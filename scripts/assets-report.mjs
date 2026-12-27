#!/usr/bin/env node
// Which catalogue assets do the episodes really use, and which names have no record?
// Usage: node scripts/assets-report.mjs [--summary]
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'asset-library/catalog.json'), 'utf8')).assets;
const list = value => value == null ? [] : Array.isArray(value) ? value : [value];

// Catalogue ids look like motion.gag-freeze, character.stick-teyze or prop.comic-elma.
const PREFIX = {
  location: [''],
  character: ['stick-', 'object-', 'creature-', ''],
  motion: ['gag-', 'interaction-', 'stick-', ''],
  prop: ['comic-', 'stick-', ''],
  effect: ['comic-', 'stick-', ''],
};
// Records use kebab-case, the engine camelCase; compare them without either.
const plain = value => value.toLowerCase().replaceAll('-', '');
const index = new Map(catalog.map(asset => [plain(asset.id.replace(/^([a-z]+)\d*\./, '$1.')), asset.id]));
function find(kind, name) {
  const key = String(name).replace(new RegExp(`^${kind}\\.`), '');
  for (const prefix of PREFIX[kind]) {
    const id = index.get(plain(`${kind}.${prefix}${key}`));
    if (id) return id;
  }
}

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, {withFileTypes: true}).flatMap(entry => {
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? (entry.name === 'node_modules' ? [] : walk(file)) : [file];
  });
}

const usage = new Map(), unknown = new Map();
function add(kind, name, file) {
  if (!name) return;
  const id = find(kind, name);
  if (!id) {
    const key = `${kind}.${String(name).replace(/^[a-z]+\./, '')}`;
    if (!unknown.has(key)) unknown.set(key, new Set());
    unknown.get(key).add(file);
    return;
  }
  const row = usage.get(id) ?? {count: 0, files: new Set()};
  row.count++;
  row.files.add(file);
  usage.set(id, row);
}

const flatten = action => [action, ...list(action.parallel).flatMap(flatten)];
// Compiled hybrid.json files repeat their beat sheet, so only the sources and
// the hand-written scenes without a sheet are read.
const files = [...walk(path.join(root, 'hybrid/bolumler')), ...walk(path.join(root, 'projects'))]
  .filter(file => /\.beat\.json$/.test(file) || path.basename(file) === 'hybrid.json');
let scanned = 0;
for (const file of files) {
  let data;
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { continue; }
  if (!file.endsWith('.beat.json') && data.beatTimeline) continue;
  scanned++;
  const name = path.relative(root, file);
  const beats = list(data.beats);
  for (const actor of list(data.cast ?? data.plan?.actors)) add('character', (actor.style ?? actor).character, name);
  for (const place of [data.location, ...list(data.locationCues).map(cue => cue.location), ...beats.map(beat => beat.location)]) add('location', place, name);
  for (const action of [...beats.flatMap(beat => list(beat.actions)), ...list(data.plan?.actions)].flatMap(flatten)) add('motion', action.motion, name);
  for (const fx of [...list(data.fxCues), ...beats.flatMap(beat => list(beat.fx))]) add('effect', typeof fx === 'string' ? fx : fx.type, name);
  for (const prop of list(data.props ?? data.plan?.props)) add('prop', prop.comicItem ?? prop.item ?? prop.type, name);
}

const report = {
  scannedFiles: scanned,
  catalogAssets: catalog.length,
  usedAssets: usage.size,
  unusedAssets: catalog.filter(asset => !usage.has(asset.id)).map(asset => asset.id),
  repeatedAssets: [...usage].filter(([, row]) => row.files.size > 1).map(([id, row]) => ({id, count: row.count, files: [...row.files]})),
  unknown: [...unknown].map(([id, where]) => ({id, files: [...where]})),
};
if (process.argv.includes('--summary')) {
  console.log(`Taranan ${scanned} dosya, kullanılan ${usage.size}/${catalog.length} varlık, tekrar kullanılan ${report.repeatedAssets.length}, eşleşmeyen ${report.unknown.length}.`);
} else console.log(JSON.stringify(report, null, 2));
