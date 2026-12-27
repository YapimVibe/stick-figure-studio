#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {compileEpisodeFile, loadCatalog} from './lib/bolum/compiler.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const input = process.argv[2];
if (!input) throw new Error('Kullanım: node scripts/bolum-report.mjs <beat.json>');
const file = path.resolve(input);
if (!fs.existsSync(file)) throw new Error(`Bölüm bulunamadı: ${input}`);
const source = JSON.parse(fs.readFileSync(file, 'utf8'));
const compiled = compileEpisodeFile(file);
const catalog = loadCatalog();
const unique = values => [...new Set(values.filter(Boolean))];
const cast = (source.cast ?? []).map((actor, index) => {
  const style = actor.style ?? actor;
  return {index, character: style.character ?? 'unknown', view: style.view ?? 'front'};
});
const actions = (source.beats ?? []).flatMap(beat => beat.actions ?? []);
const report = {
  file: path.relative(root, file),
  title: compiled.title ?? source.title ?? 'İsimsiz bölüm',
  duration: Number(compiled.plan.duration.toFixed(3)),
  beats: (source.beats ?? []).length,
  cast,
  locations: unique([source.location, ...(source.locationCues ?? []).map(cue => cue.location)]),
  lighting: unique([source.lighting, ...(source.lightingCues ?? []).map(cue => cue.preset ?? cue.lighting)]),
  shots: unique((source.shots ?? []).map(shot => shot.type)),
  actions: unique(actions.map(action => action.action ?? action.type)),
  motions: unique(actions.map(action => action.motion)),
  effects: unique((source.fxCues ?? []).map(cue => cue.type)),
  props: unique((source.props ?? []).map(prop => prop.comicItem ?? prop.item ?? prop.type)),
  catalogCoverage: {
    knownCharacters: cast.filter(actor => catalog.characters.includes(actor.character)).length,
    totalCharacters: cast.length,
    knownLocations: unique([source.location, ...(source.locationCues ?? []).map(cue => cue.location)])
      .filter(location => catalog.locations.includes(location)).length,
  },
};
console.log(JSON.stringify(report, null, 2));
