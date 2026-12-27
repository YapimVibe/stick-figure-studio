import {
  SR, applyGain, crossfadeLoop, hashSeed, karplus, mulberry32, overlay, renderNoise,
  renderTone, silence, tileTo,
} from './dsp.mjs';

const BEDS = {
  'bed-night': {bpm: 84, bars: 8, root: 57, scale: [0, 3, 5, 7, 10], mood: 'night'},
  'bed-day': {bpm: 108, bars: 8, root: 60, scale: [0, 2, 4, 7, 9], mood: 'day'},
  'bed-evening': {bpm: 76, bars: 8, root: 55, scale: [0, 2, 3, 7, 8], mood: 'evening'},
};

function midiHz(m) {
  return 440 * 2 ** ((m - 69) / 12);
}

function renderBed(name) {
  const spec = BEDS[name];
  if (!spec) throw new RangeError(`Bilinmeyen müzik yatağı: ${name}`);
  const rng = mulberry32(hashSeed(name));
  const beat = 60 / spec.bpm;
  const dur = spec.bars * 4 * beat;
  const buf = silence(dur);
  const padGain = spec.mood === 'night' ? 0.045 : spec.mood === 'evening' ? 0.05 : 0.04;
  overlay(buf, renderTone({
    dur, freq: midiHz(spec.root - 12), gain: padGain, attack: 0.4, decay: 0.3, sustain: 0.85, release: 0.5, wave: 'sine',
  }));
  overlay(buf, renderTone({
    dur, freq: midiHz(spec.root - 12) * 1.003, gain: padGain * 0.7, attack: 0.5, decay: 0.3, sustain: 0.8, release: 0.5, pan: 0.2,
  }));
  overlay(buf, renderTone({
    dur, freq: midiHz(spec.root + spec.scale[2]), gain: padGain * 0.45, attack: 0.6, decay: 0.4, sustain: 0.7, release: 0.5, pan: -0.25, wave: 'tri',
  }));

  const steps = spec.bars * 8;
  const stepDur = beat / 2;
  for (let i = 0; i < steps; i++) {
    const t = i * stepDur;
    const degree = spec.scale[Math.floor(rng() * spec.scale.length)];
    const oct = rng() > 0.72 ? 12 : 0;
    const note = spec.root + degree + oct;
    const sparse = spec.mood === 'night' ? 0.42 : spec.mood === 'evening' ? 0.5 : 0.28;
    if (rng() < sparse) continue;
    const pluck = karplus(midiHz(note), Math.min(1.4, dur - t + 0.2), SR, spec.mood === 'day' ? 0.982 : 0.988, rng);
    applyGain(pluck, spec.mood === 'day' ? 0.16 : 0.12);
    overlay(buf, pluck, t, 1, rng() * 0.5 - 0.25);
    if (spec.mood === 'day' && i % 2 === 0) {
      overlay(buf, renderTone({
        dur: 0.12, freq: midiHz(spec.root - 24), gain: 0.07,
        attack: 0.004, decay: 0.04, sustain: 0.2, release: 0.06,
      }), t);
    }
    if (spec.mood !== 'night' && i % 2 === 1) {
      overlay(buf, renderNoise({
        dur: 0.05, gain: spec.mood === 'day' ? 0.035 : 0.02, hp: 4000, lp: 9000, rng,
        attack: 0.002, decay: 0.01, sustain: 0.2, release: 0.02,
      }), t, 1, 0.3);
    }
  }
  if (spec.mood === 'evening') {
    overlay(buf, renderTone({
      dur, freq: midiHz(spec.root + 7), gain: 0.02, attack: 1.2, decay: 0.4, sustain: 0.7, release: 0.8, wave: 'sine', pan: 0.15,
    }));
  }
  return crossfadeLoop(buf, 0.06);
}

const cache = new Map();

export const MUSIC_NAMES = Object.keys(BEDS);

export function renderMusic(name) {
  if (!cache.has(name)) cache.set(name, renderBed(name));
  const src = cache.get(name);
  return {sr: src.sr, l: src.l.slice(), r: src.r.slice()};
}

export function musicForEpisode(config) {
  const lighting = config.lighting ?? config.lightingCues?.[0]?.preset ?? 'day';
  if (lighting === 'night' || lighting === 'dramatic') return 'bed-night';
  if (lighting === 'evening') return 'bed-evening';
  return 'bed-day';
}

export function loopMusic(name, seconds) {
  return tileTo(renderMusic(name), seconds);
}
