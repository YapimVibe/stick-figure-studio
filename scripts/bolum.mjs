#!/usr/bin/env node
import {runPipeline} from './lib/bolum/pipeline.mjs';

const args = process.argv.slice(2);
const flags = new Set(args.filter(arg => arg.startsWith('--')));
const positional = args.filter(arg => !arg.startsWith('--'));
const file = positional[0];
if (!file || flags.has('--help')) {
  console.log(`Kullanım: npm run bolum -- <beat.json> [--compile-only] [--no-sound] [--720p] [--project ad]
Tek komut: doğrula, derle, lint, kilitleyerek render et, ses ekle.`);
  process.exit(file ? 0 : 1);
}

try {
  const result = runPipeline(file, {
    compileOnly: flags.has('--compile-only'),
    noSound: flags.has('--no-sound'),
    resolution: flags.has('--720p') ? '720p' : undefined,
    project: positional[1],
  });
  console.log(`Bölüm hazır: ${result.project}`);
  console.log(`config: ${result.configPath}`);
  if (result.video) console.log(`video: ${result.video}`);
  if (result.sound) console.log(`ses: ${result.sound}`);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
