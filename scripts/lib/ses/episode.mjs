import fs from 'node:fs';
import path from 'node:path';

export function latestHybridVideo(projectDir) {
  const outRoot = path.join(projectDir, 'hybrid-out');
  if (!fs.existsSync(outRoot)) throw new Error(`hybrid-out yok: ${outRoot}`);
  const stamps = fs.readdirSync(outRoot).filter(name => fs.existsSync(path.join(outRoot, name, 'hybrid.mp4'))).sort();
  if (!stamps.length) throw new Error(`hybrid.mp4 yok: ${outRoot}`);
  const stamp = stamps.at(-1);
  return {stamp, video: path.join(outRoot, stamp, 'hybrid.mp4'), dir: path.join(outRoot, stamp)};
}

export function loadEpisodeConfig(projectDir, explicit) {
  const candidates = [
    explicit,
    path.join(projectDir, 'config.json'),
    path.join(projectDir, 'hybrid.json'),
  ].filter(Boolean);
  for (const file of candidates) {
    if (fs.existsSync(file)) return {file, config: JSON.parse(fs.readFileSync(file, 'utf8'))};
  }
  throw new Error(`Bölüm config yok: ${projectDir}`);
}

export function findOverrides(projectDir, explicit) {
  const candidates = [explicit, path.join(projectDir, 'ses-overrides.json')].filter(Boolean);
  for (const file of candidates) {
    if (fs.existsSync(file)) return {file, overrides: JSON.parse(fs.readFileSync(file, 'utf8'))};
  }
  return {file: null, overrides: {}};
}
