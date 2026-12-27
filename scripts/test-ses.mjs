import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {compileEpisode} from './lib/bolum/compiler.mjs';
import {deriveCueSheet, voiceForCaption} from './lib/ses/cues.mjs';
import {measureSeam, peakOf, rmsOf, spectralCentroid} from './lib/ses/dsp.mjs';
import {normalizeLoudness} from './lib/ses/loudness.mjs';
import {mixCueSheet} from './lib/ses/mix.mjs';
import {MUSIC_NAMES, renderMusic} from './lib/ses/music.mjs';
import {SFX_NAMES, renderSfx, talkBlip} from './lib/ses/sfx.mjs';
import {readWav, writeWav} from './lib/ses/wav.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

for (const name of SFX_NAMES) {
  const buf = renderSfx(name);
  assert.ok(buf.l.length > 100, `${name} çok kısa`);
  assert.ok(rmsOf(buf) > 0.005, `${name} sessiz`);
  assert.ok(peakOf(buf) <= 1.01, `${name} tepe ${peakOf(buf)}`);
}

const up = renderSfx('slideWhistleUp');
const down = renderSfx('slideWhistleDown');
assert.ok(spectralCentroid(up, 0.32, 0.08) > spectralCentroid(up, 0.02, 0.08), 'slide up yükselmiyor');
assert.ok(spectralCentroid(down, 0.32, 0.08) < spectralCentroid(down, 0.02, 0.08), 'slide down inmiyor');
assert.ok(spectralCentroid(renderSfx('thud'), 0.01, 0.08) < spectralCentroid(renderSfx('ding'), 0.01, 0.08), 'thud ding kadar tiz');

const a0 = talkBlip({pitch: 196});
const a1 = talkBlip({pitch: 294});
assert.ok(spectralCentroid(a1, 0.01, 0.05) > spectralCentroid(a0, 0.01, 0.05), 'karakter perdeleri ayrışmıyor');

for (const name of MUSIC_NAMES) {
  const bed = renderMusic(name);
  assert.ok(rmsOf(bed) > 0.01, `${name} sessiz`);
  assert.ok(measureSeam(bed) < 0.08, `${name} loop dikişi ${measureSeam(bed)}`);
}

const wavFile = path.join(os.tmpdir(), `ses-test-${process.pid}.wav`);
writeWav(wavFile, renderSfx('pop'));
const roundtrip = readWav(wavFile);
assert.equal(roundtrip.sr, 48000);
assert.ok(rmsOf(roundtrip) > 0.01);
fs.unlinkSync(wavFile);

assert.equal(voiceForCaption('Berk hemen özür diliyor.', 0).id, 'narrator');
assert.equal(voiceForCaption('telefon fısıldıyor: Ölüyorum.', 0).id, 'whisper');
assert.notEqual(voiceForCaption('Kerem yine tutamadı kendini: Yüzme biliyorum, dedi.', 0).pitch, voiceForCaption('Yan şezlongdaki adam milli takım antrenörüydü.', 1).pitch);

const compiled = compileEpisode({
  id: 'ses-test',
  lighting: 'night',
  cast: [{x: -400}, {x: 300, flip: -1}],
  beats: [
    {duration: 2, caption: 'Saat gece bir.', actions: [{action: 'wait', actor: 0}], camera: {type: 'close'}},
    {duration: 2.2, caption: 'Kablo zıpladı.', punchline: true, actions: [{action: 'gag', motion: 'jawDrop', actor: 1}], camera: {type: 'close'}},
    {duration: 2, caption: 'Berk yürüdü.', actions: [{action: 'walk', actor: 0, to: -200}], camera: {type: 'wide'}},
  ],
});
const sheet = deriveCueSheet(compiled);
assert.ok(sheet.cues.some(c => c.sfx === 'whooshCut'), 'kamera kesmesi yok');
assert.ok(sheet.cues.some(c => c.sfx === 'gasp' || c.motion === 'jawDrop'), 'gag cue yok');
assert.ok(sheet.cues.some(c => c.sfx === 'talkBlip'), 'talk blip yok');
assert.ok(sheet.cues.some(c => c.sfx === 'footsteps'), 'yürüyüş yok');

const overridden = deriveCueSheet(compiled, {mute: ['whooshCut'], cues: [{t: 0.1, sfx: 'ding', gain: 0.5}]});
assert.equal(overridden.cues.filter(c => c.sfx === 'whooshCut').length, 0);
assert.ok(overridden.cues.some(c => c.sfx === 'ding' && c.reason === 'override'));

const mixed = mixCueSheet(compiled, sheet);
assert.ok(peakOf(mixed.mix) <= 0.9, `mix tepe ${peakOf(mixed.mix)}`);
assert.ok(rmsOf(mixed.mix) > 0.01, 'mix sessiz');
assert.equal(mixed.music, 'bed-night');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ses-mix-'));
const raw = path.join(tmp, 'raw.wav');
const norm = path.join(tmp, 'norm.wav');
writeWav(raw, mixed.mix);
const loud = normalizeLoudness(raw, norm, -14);
assert.ok(loud.after.max_volume < 0, `kırpılma ${loud.after.max_volume}`);
assert.ok(Math.abs(loud.after.integrated_lufs + 14) < 2.2, `LUFS ${loud.after.integrated_lufs}`);
assert.ok(mixed.stems.music, 'müzik kökü yok');
fs.rmSync(tmp, {recursive: true, force: true});

const k16 = path.join(root, 'projects/bolum-k16-01/config.json');
if (fs.existsSync(k16)) {
  const live = deriveCueSheet(JSON.parse(fs.readFileSync(k16, 'utf8')));
  assert.ok(live.cues.length > 40, `K16 cue az: ${live.cues.length}`);
  assert.ok(live.duration >= 45);
}

console.log(`Ses checks passed. SFX ${SFX_NAMES.length}, beds ${MUSIC_NAMES.length}, sample cues ${sheet.cues.length}.`);
