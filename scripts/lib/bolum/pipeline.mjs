import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {compileEpisodeFile} from './compiler.mjs';
import {loadCatalog, resolveComicItem} from './engine-catalog.mjs';
import {repoRoot} from './engine-catalog.mjs';
import {validateEpisode} from './validate.mjs';

function run(cmd, args, opts = {}) {
  const result = spawnSync(cmd, args, {cwd: repoRoot, stdio: 'inherit', ...opts});
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${cmd} ${args.join(' ')} exited ${result.status}`);
}

const RENDER_LOCK = '/tmp/sfs-render.lock';

/** True when this command was itself started under `flock`: waiting for the same lock would never end. */
export function lockHeldByParent(lock = RENDER_LOCK) {
  try {
    for (let pid = process.ppid; pid > 1;) {
      const [command, ...args] = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0');
      if (path.basename(command) === 'flock' && args.includes(lock)) return true;
      pid = Number(fs.readFileSync(`/proc/${pid}/stat`, 'utf8').replace(/^.*\) /s, '').split(' ')[1]);
    }
  } catch { /* No /proc here: take the lock as usual. */ }
  return false;
}

function slug(value) {
  return String(value ?? 'bolum')
    .toLocaleLowerCase('tr-TR')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'bolum';
}

function latestVideo(projectDir) {
  const outRoot = path.join(projectDir, 'hybrid-out');
  if (!fs.existsSync(outRoot)) return null;
  const stamps = fs.readdirSync(outRoot).filter(name => fs.existsSync(path.join(outRoot, name, 'hybrid.mp4'))).sort();
  if (!stamps.length) return null;
  return path.join(outRoot, stamps.at(-1), 'hybrid.mp4');
}

export function lintCompiled(config, catalog = loadCatalog()) {
  const findings = [];
  const plan = config.plan ?? {};
  for (const [index, prop] of (plan.props ?? []).entries()) {
    const comic = resolveComicItem(prop.comicItem ?? prop.item, catalog);
    if (!comic) findings.push(`ENVELOPE_FALLBACK: Prop ${prop.id ?? index + 1} comic çizimine bağlanmadı (${prop.item})`);
  }
  const actors = plan.actors ?? [];
  for (const [index, actor] of actors.entries()) {
    if (!Number.isFinite(actor.x) || Math.abs(actor.x) > 1100) {
      findings.push(`CLIPPED_ACTOR: Oyuncu ${index} geniş planda kadraj dışına taşıyor (${actor.x})`);
    }
  }
  const signatures = new Map();
  for (const [index, actor] of actors.entries()) {
    const style = actor.style ?? {};
    const signature = JSON.stringify([style.character, style.outfit, style.build, style.hat, style.hair, style.glasses, style.face]);
    if (!signatures.has(signature)) signatures.set(signature, index);
    else findings.push(`IDENTICAL_CHARACTERS: Oyuncu ${signatures.get(signature)} ve ${index} aynı görünümü kullanıyor`);
  }
  for (const warning of config.stagingWarnings ?? []) findings.push(`STAGING: ${warning}`);
  return findings;
}

export function runPipeline(beatFile, options = {}) {
  const input = path.resolve(beatFile);
  if (!fs.existsSync(input)) throw new Error(`Beat sheet yok: ${beatFile}`);
  const source = JSON.parse(fs.readFileSync(input, 'utf8'));
  const checked = validateEpisode(source);
  if (!checked.ok) {
    const error = new Error(`Bölüm doğrulanamadı (${checked.errors.length} hata):\n- ${checked.errors.join('\n- ')}`);
    error.errors = checked.errors;
    throw error;
  }

  const project = options.project ?? `bolum-${slug(source.id ?? path.basename(input, '.beat.json'))}`;
  const projectDir = path.join(repoRoot, 'projects', project);
  fs.mkdirSync(projectDir, {recursive: true});
  const config = compileEpisodeFile(input);
  if (options.resolution) config.resolution = options.resolution;
  const configPath = path.join(projectDir, 'config.json');
  const hybridPath = path.join(projectDir, 'hybrid.json');
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n');
  fs.writeFileSync(hybridPath, JSON.stringify(config, null, 2) + '\n');
  if (config.sound) {
    fs.writeFileSync(path.join(projectDir, 'ses-overrides.json'), JSON.stringify(config.sound, null, 2) + '\n');
  }

  const lintFindings = lintCompiled(config);
  const lint = spawnSync(process.execPath, ['scripts/lint-sahne.mjs', hybridPath], {cwd: repoRoot, encoding: 'utf8'});
  const lintText = `${lint.stdout ?? ''}${lint.stderr ?? ''}`;
  if (lintText.trim()) process.stdout.write(lintText.endsWith('\n') ? lintText : `${lintText}\n`);
  const legacyOnly = lint.status !== 0 && lintText.split('\n').filter(Boolean).every(line =>
    line.startsWith('ENVELOPE_FALLBACK') && resolveComicItem(line.match(/\((.*)\)\s*$/)?.[1], loadCatalog()));
  if (lintFindings.length) {
    for (const finding of lintFindings) console.warn(finding);
  }
  if (lint.status !== 0 && !legacyOnly) {
    throw new Error('Sahne lint başarısız.');
  }
  if (lintFindings.some(finding => finding.startsWith('CLIPPED_ACTOR') || finding.startsWith('IDENTICAL_CHARACTERS'))) {
    throw new Error('Bölüm lint başarısız.');
  }

  const result = {project, projectDir, configPath, hybridPath, lintFindings, video: null, sound: null};
  if (options.compileOnly) return result;

  const render = [process.execPath, 'scripts/hybrid-studio.mjs', 'render', project];
  if (lockHeldByParent()) run(render[0], render.slice(1));
  else run('flock', [RENDER_LOCK, ...render]);
  result.video = latestVideo(projectDir);
  if (!result.video) throw new Error('Render hybrid.mp4 üretmedi.');

  if (!options.noSound) {
    const mixArgs = ['scripts/ses.mjs', 'mix', '--project', project];
    if (config.sound) mixArgs.push('--overrides', path.join(projectDir, 'ses-overrides.json'));
    run(process.execPath, mixArgs);
    result.sound = path.join(path.dirname(result.video), 'hybrid-ses.mp4');
  }
  return result;
}
