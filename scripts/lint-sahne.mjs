import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {STAGING_LIMITS, isObjectActor} from '../hybrid/src/hybrid/staging.mjs';
import {resolveComicItem} from './lib/bolum/engine-catalog.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const input = process.argv[2];
if (!input) throw new Error('Kullanım: node scripts/lint-sahne.mjs <project>');
const candidate = path.resolve(input);
const file = fs.existsSync(candidate) && fs.statSync(candidate).isFile()
  ? candidate : path.join(root, 'projects', input, 'hybrid.json');
if (!fs.existsSync(file)) throw new Error(`Sahne bulunamadı: ${input}`);
const scene = JSON.parse(fs.readFileSync(file, 'utf8'));
const plan = scene.plan ?? scene;
const findings = [];
const flag = (code, message, detail = '') => findings.push({code, message, detail});

for (const [index, prop] of (plan.props ?? []).entries()) {
  const raw = prop.comicItem ?? prop.item ?? prop.prop ?? prop.type ?? prop.kind;
  if (!resolveComicItem(raw)) {
    flag('ENVELOPE_FALLBACK', `Prop ${prop.id ?? index + 1} envelope fallback kullanıyor`, String(raw ?? 'tanımsız'));
  }
}

const actors = plan.actors ?? [];
for (const [index, actor] of actors.entries()) {
  if (!Number.isFinite(actor.x) || Math.abs(actor.x) > 1100) flag('CLIPPED_ACTOR', `Oyuncu ${index} geniş planda kadraj dışına taşıyor`, String(actor.x));
}
// A hand-over needs the pair within arm's reach (640-730), whatever their size.
const handOver = new Set((plan.actions ?? []).flatMap(block => block.parallel ?? [block])
  .filter(command => command.action === 'give').map(command => [command.actor ?? 0, command.to].sort().join()));
const sorted = actors.map((actor, index) => ({actor, index})).sort((a, b) => (a.actor.x ?? 0) - (b.actor.x ?? 0));
for (let i = 1; i < sorted.length; i++) {
  const left = sorted[i - 1], right = sorted[i];
  const gap = Math.abs((right.actor.x ?? 0) - (left.actor.x ?? 0));
  const required = isObjectActor(left.actor) || isObjectActor(right.actor) ? STAGING_LIMITS.objectGap : STAGING_LIMITS.humanGap;
  if (gap < required && !(gap >= 640 && handOver.has([left.index, right.index].sort().join()))) flag('OVERLAP_ACTORS', `Oyuncu ${left.index} ve ${right.index} birbirine çok yakın`, `${Math.round(gap)} < ${required}`);
}

let cursor = 0, activeUntil = 0;
const timeline = scene.beats ?? scene.beatTimeline ?? scene.plan?.beatTimeline ?? [];
const still = until => {
  if (until - activeUntil > 3) flag('STATIC_STRETCH', '3 saniyeden uzun statik bölüm', `${activeUntil.toFixed(2)}-${until.toFixed(2)}s`);
};
for (const beat of timeline) {
  const duration = Number.isFinite(beat.duration) ? beat.duration : 2.5;
  if ((beat.actions ?? [beat]).some(command => command?.action && command.action !== 'wait')) {
    still(cursor);
    activeUntil = cursor + duration;
  }
  cursor += duration;
}
still(cursor);
const signatures = new Map();
for (const [index, actor] of actors.entries()) {
  const style = actor.style ?? actor;
  const signature = JSON.stringify([style.character, style.outfit, style.build, style.hat, style.hair, style.glasses]);
  if (!signatures.has(signature)) signatures.set(signature, index);
  else flag('IDENTICAL_CHARACTERS', `Oyuncu ${signatures.get(signature)} ve ${index} aynı karakter görünümünü kullanıyor`);
}

for (const finding of findings) console.warn(`${finding.code}: ${finding.message}${finding.detail ? ` (${finding.detail})` : ''}`);
if (!findings.length) console.log(`Lint passed: ${path.relative(root, file)}`);
process.exitCode = findings.length ? 1 : 0;
