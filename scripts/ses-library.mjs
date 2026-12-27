#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {concat} from './lib/ses/dsp.mjs';
import {MUSIC_NAMES, renderMusic} from './lib/ses/music.mjs';
import {SFX, SFX_NAMES, talkBlip} from './lib/ses/sfx.mjs';
import {writeWav} from './lib/ses/wav.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.resolve(process.argv[2] ?? path.join(root, 'projects', 'ses-library'));
fs.mkdirSync(outDir, {recursive: true});

const sfxBufs = [];
for (const name of SFX_NAMES) {
  const buf = SFX[name]();
  writeWav(path.join(outDir, `${name}.wav`), buf);
  sfxBufs.push(buf);
}
writeWav(path.join(outDir, 'talk-actor0.wav'), talkBlip({pitch: 196}));
writeWav(path.join(outDir, 'talk-actor1.wav'), talkBlip({pitch: 294}));
writeWav(path.join(outDir, 'sfx-reel.wav'), concat(sfxBufs, 0.22));

for (const name of MUSIC_NAMES) {
  writeWav(path.join(outDir, `${name}.wav`), renderMusic(name));
}

console.log(`SFX ${SFX_NAMES.length} + müzik ${MUSIC_NAMES.length} → ${outDir}`);
