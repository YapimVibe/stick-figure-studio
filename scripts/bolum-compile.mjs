#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {compileEpisodeFile} from './lib/bolum/compiler.mjs';
import {validateEpisode} from './lib/bolum/validate.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2).filter(arg => arg !== '--validate');
const validateOnly = process.argv.includes('--validate');
const [input, output] = args;
if (!input) {
  throw new Error('Kullanım: node scripts/bolum-compile.mjs <beat.json> [config.json] [--validate]');
}
const source = JSON.parse(fs.readFileSync(path.resolve(input), 'utf8'));
const checked = validateEpisode(source);
if (!checked.ok) {
  console.error(`Bölüm doğrulanamadı (${checked.errors.length} hata):`);
  for (const error of checked.errors) console.error(`- ${error}`);
  process.exit(1);
}
if (validateOnly) {
  console.log(`Geçerli: ${path.relative(root, path.resolve(input))}`);
  process.exit(0);
}
if (!output) throw new Error('Kullanım: node scripts/bolum-compile.mjs <beat.json> <config.json>');
const config = compileEpisodeFile(path.resolve(input));
fs.mkdirSync(path.dirname(path.resolve(output)), {recursive: true});
fs.writeFileSync(path.resolve(output), JSON.stringify(config, null, 2) + '\n');
console.log(`Compiled ${path.relative(root, path.resolve(output))} (${config.plan.duration.toFixed(2)}s, ${config.plan.actions.length} beat, ${config.captions.length} caption)`);
