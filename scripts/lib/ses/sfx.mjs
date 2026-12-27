import {
  applyGain, fade, hashSeed, mulberry32, overlay, peakOf, renderNoise, renderTone, silence,
} from './dsp.mjs';

function rngFor(name, extra = 0) {
  return mulberry32(hashSeed(name) + extra);
}

function finish(buf, target = 0.62) {
  fade(buf, 0.003, 0.018);
  const peak = peakOf(buf);
  if (peak > 1e-6) applyGain(buf, target / peak);
  return buf;
}

export function boing(opts = {}) {
  const rng = rngFor('boing', opts.seed ?? 0);
  const dur = opts.dur ?? 0.42;
  const buf = silence(dur);
  overlay(buf, renderTone({
    dur, freq: t => 170 + 520 * Math.exp(-t * 9) + 18 * Math.sin(2 * Math.PI * 14 * t),
    gain: 0.42, attack: 0.004, decay: 0.08, sustain: 0.35, release: 0.16, wave: 'sine',
  }));
  overlay(buf, renderTone({
    dur, freq: t => 340 + 180 * Math.exp(-t * 11),
    gain: 0.12, attack: 0.003, decay: 0.06, sustain: 0.2, release: 0.12, wave: 'tri',
  }));
  overlay(buf, renderNoise({dur: 0.03, gain: 0.08, hp: 800, rng, attack: 0.001, decay: 0.01, sustain: 0.1, release: 0.01}));
  return finish(buf);
}

export function pop(opts = {}) {
  const rng = rngFor('pop', opts.seed ?? 0);
  const dur = opts.dur ?? 0.11;
  const buf = silence(dur);
  overlay(buf, renderNoise({dur: 0.018, gain: 0.28, hp: 600, lp: 6000, rng, attack: 0.0008, decay: 0.008, sustain: 0.05, release: 0.008}));
  overlay(buf, renderTone({
    dur, freq: t => 520 * Math.exp(-t * 18) + 140,
    gain: 0.38, attack: 0.001, decay: 0.03, sustain: 0.12, release: 0.05,
  }));
  return finish(buf);
}

export function slideWhistle(dir = 1, opts = {}) {
  const up = dir >= 0;
  const dur = opts.dur ?? 0.48;
  const buf = silence(dur);
  overlay(buf, renderTone({
    dur,
    freq: t => {
      const u = t / dur;
      return up ? 420 + 980 * u * u : 1380 - 960 * u;
    },
    gain: 0.28, attack: 0.02, decay: 0.05, sustain: 0.85, release: 0.08,
    vibratoHz: 6.5, vibratoDepth: 0.018, wave: 'sine',
  }));
  overlay(buf, renderTone({
    dur,
    freq: t => {
      const u = t / dur;
      return (up ? 420 + 980 * u * u : 1380 - 960 * u) * 2.01;
    },
    gain: 0.05, attack: 0.03, decay: 0.05, sustain: 0.6, release: 0.08,
  }));
  overlay(buf, renderNoise({
    dur, gain: 0.035, hp: 1800, lp: 7000, rng: rngFor(up ? 'whistle-up' : 'whistle-down'),
    attack: 0.03, decay: 0.05, sustain: 0.5, release: 0.08,
  }));
  return finish(buf);
}

export function slideWhistleUp(opts = {}) {
  return slideWhistle(1, opts);
}

export function slideWhistleDown(opts = {}) {
  return slideWhistle(-1, opts);
}

export function slip(opts = {}) {
  const rng = rngFor('slip', opts.seed ?? 0);
  const dur = opts.dur ?? 0.38;
  const buf = silence(dur);
  overlay(buf, renderTone({
    dur, freq: t => 980 * Math.exp(-t * 4.2) + 140,
    gain: 0.22, attack: 0.01, decay: 0.08, sustain: 0.4, release: 0.1, wave: 'tri',
  }));
  overlay(buf, renderNoise({
    dur, gain: 0.16, color: 'pink', bp: t => 1800 - 1100 * (t / dur), q: 1.4, rng,
    attack: 0.01, decay: 0.08, sustain: 0.45, release: 0.1,
  }));
  return finish(buf);
}

export function thud(opts = {}) {
  const rng = rngFor('thud', opts.seed ?? 0);
  const dur = opts.dur ?? 0.28;
  const buf = silence(dur);
  overlay(buf, renderTone({
    dur, freq: t => 78 * Math.exp(-t * 6) + 38,
    gain: 0.62, attack: 0.002, decay: 0.05, sustain: 0.18, release: 0.14,
  }));
  overlay(buf, renderNoise({
    dur: 0.09, gain: 0.22, color: 'brown', lp: 180, rng,
    attack: 0.001, decay: 0.03, sustain: 0.1, release: 0.04,
  }));
  return finish(buf);
}

export function fall(opts = {}) {
  const buf = silence(opts.dur ?? 0.72);
  overlay(buf, slip({dur: 0.28}), 0, 0.7);
  overlay(buf, thud({dur: 0.32}), 0.26, 1);
  overlay(buf, thud({dur: 0.18, seed: 3}), 0.48, 0.35);
  return finish(buf);
}

export function recordScratch(opts = {}) {
  const rng = rngFor('scratch', opts.seed ?? 0);
  const dur = opts.dur ?? 0.42;
  const buf = silence(dur);
  overlay(buf, renderNoise({
    dur, gain: 0.34, color: 'white',
    bp: t => 900 + 1600 * Math.abs(Math.sin(t * 38)) + 400 * Math.sin(t * 11),
    q: 2.4, rng, attack: 0.004, decay: 0.04, sustain: 0.8, release: 0.06,
  }));
  overlay(buf, renderTone({
    dur, freq: t => 220 + 80 * Math.sin(t * 50),
    gain: 0.08, attack: 0.004, decay: 0.04, sustain: 0.5, release: 0.06, wave: 'saw',
  }));
  return finish(buf);
}

export function ding(opts = {}) {
  const dur = opts.dur ?? 0.7;
  const buf = silence(dur);
  const partials = [
    [880, 0.28, 0.55],
    [1764, 0.12, 0.32],
    [2640, 0.07, 0.22],
    [3528, 0.04, 0.14],
  ];
  for (const [freq, gain, tau] of partials) {
    overlay(buf, renderTone({
      dur, freq, gain, attack: 0.002, decay: tau * 0.35, sustain: 0.25, release: tau,
    }));
  }
  return finish(buf);
}

export function whooshCut(opts = {}) {
  const rng = rngFor('whoosh', opts.seed ?? 0);
  const dur = opts.dur ?? 0.22;
  const buf = silence(dur);
  overlay(buf, renderNoise({
    dur, gain: 0.28, color: 'pink',
    hp: t => 200 + 2400 * (t / dur),
    lp: t => 900 + 5200 * (t / dur),
    rng, attack: 0.02, decay: 0.04, sustain: 0.7, release: 0.08, pan: -0.35,
  }));
  overlay(buf, renderNoise({
    dur, gain: 0.22, color: 'white',
    bp: t => 600 + 2800 * (t / dur), q: 0.9, rng: rngFor('whoosh-b'),
    attack: 0.03, decay: 0.04, sustain: 0.65, release: 0.07, pan: 0.4,
  }));
  return finish(buf);
}

export function footstep(opts = {}) {
  const rng = rngFor('step', opts.seed ?? 0);
  const dur = opts.dur ?? 0.09;
  const buf = silence(dur);
  overlay(buf, renderNoise({
    dur, gain: 0.2, color: 'brown', lp: 420, hp: 60, rng,
    attack: 0.002, decay: 0.02, sustain: 0.15, release: 0.04,
  }));
  overlay(buf, renderTone({
    dur, freq: 92, gain: 0.16, attack: 0.002, decay: 0.02, sustain: 0.1, release: 0.04,
  }));
  return finish(buf);
}

export function footsteps(opts = {}) {
  const count = opts.count ?? 6;
  const gap = opts.gap ?? 0.28;
  const buf = silence((count - 1) * gap + 0.12);
  for (let i = 0; i < count; i++) overlay(buf, footstep({seed: i}), i * gap, i % 2 ? 0.9 : 1, i % 2 ? 0.12 : -0.12);
  return buf;
}

export function tiptoe(opts = {}) {
  const rng = rngFor('tiptoe', opts.seed ?? 0);
  const dur = opts.dur ?? 0.07;
  const buf = silence(dur);
  overlay(buf, renderNoise({
    dur, gain: 0.09, color: 'pink', hp: 700, lp: 2800, rng,
    attack: 0.003, decay: 0.015, sustain: 0.12, release: 0.03,
  }));
  overlay(buf, renderTone({
    dur, freq: 210, gain: 0.05, attack: 0.003, decay: 0.015, sustain: 0.08, release: 0.03,
  }));
  return finish(buf, 0.38);
}

export function tiptoeRun(opts = {}) {
  const count = opts.count ?? 7;
  const gap = opts.gap ?? 0.2;
  const buf = silence((count - 1) * gap + 0.1);
  for (let i = 0; i < count; i++) overlay(buf, tiptoe({seed: i + 2}), i * gap, 1, i % 2 ? 0.08 : -0.08);
  return buf;
}

export function sadTrombone(opts = {}) {
  const notes = opts.notes ?? [233.08, 220.0, 207.65, 196.0];
  const step = opts.step ?? 0.28;
  const buf = silence(notes.length * step + 0.12);
  notes.forEach((freq, i) => {
    overlay(buf, renderTone({
      dur: step + 0.08,
      freq: t => freq * (1 - 0.035 * (t / (step + 0.08))),
      gain: 0.26, attack: 0.03, decay: 0.05, sustain: 0.75, release: 0.1,
      wave: 'saw', vibratoHz: 5.2, vibratoDepth: 0.012,
    }), i * step);
    overlay(buf, renderTone({
      dur: step + 0.08, freq: freq * 0.5, gain: 0.08,
      attack: 0.03, decay: 0.05, sustain: 0.6, release: 0.1, wave: 'tri',
    }), i * step);
  });
  return finish(buf);
}

export function sparkle(opts = {}) {
  const notes = [1318.5, 1568, 1975.5, 2637];
  const buf = silence(opts.dur ?? 0.55);
  notes.forEach((freq, i) => {
    overlay(buf, renderTone({
      dur: 0.22, freq, gain: 0.12, attack: 0.002, decay: 0.05, sustain: 0.2, release: 0.12,
    }), i * 0.07, 1, (i - 1.5) * 0.18);
  });
  return finish(buf);
}

export function door(opts = {}) {
  const rng = rngFor('door', opts.seed ?? 0);
  const dur = opts.dur ?? 0.7;
  const buf = silence(dur);
  overlay(buf, renderNoise({
    dur: 0.42, gain: 0.12, color: 'pink', bp: t => 280 + 90 * Math.sin(t * 18), q: 3.2, rng,
    attack: 0.04, decay: 0.08, sustain: 0.6, release: 0.1,
  }));
  overlay(buf, renderTone({
    dur: 0.42, freq: t => 140 + 30 * Math.sin(t * 14),
    gain: 0.08, attack: 0.04, decay: 0.08, sustain: 0.5, release: 0.1, wave: 'saw',
  }));
  overlay(buf, pop({seed: 9}), 0.46, 0.7);
  overlay(buf, thud({dur: 0.16, seed: 4}), 0.48, 0.45);
  return finish(buf);
}

export function snore(opts = {}) {
  const rng = rngFor('snore', opts.seed ?? 0);
  const cycles = opts.cycles ?? 2;
  const cycle = 1.15;
  const buf = silence(cycles * cycle);
  for (let c = 0; c < cycles; c++) {
    const at = c * cycle;
    overlay(buf, renderNoise({
      dur: 0.62, gain: 0.16, color: 'brown', lp: t => 280 + 220 * (t / 0.62), hp: 70, rng,
      attack: 0.12, decay: 0.1, sustain: 0.7, release: 0.12,
    }), at);
    overlay(buf, renderTone({
      dur: 0.62, freq: t => 78 + 18 * (t / 0.62),
      gain: 0.1, attack: 0.12, decay: 0.1, sustain: 0.55, release: 0.12, wave: 'tri', noise: 0.15, rng,
    }), at);
    overlay(buf, renderNoise({
      dur: 0.38, gain: 0.1, color: 'pink', lp: 500, rng,
      attack: 0.04, decay: 0.08, sustain: 0.4, release: 0.12,
    }), at + 0.68);
  }
  return finish(buf);
}

export function talkBlip(opts = {}) {
  const pitch = opts.pitch ?? 220;
  const dur = opts.dur ?? 0.07;
  const rng = rngFor('talk', Math.round(pitch) + (opts.seed ?? 0));
  const buf = silence(dur);
  overlay(buf, renderTone({
    dur, freq: t => pitch * (1.04 - 0.12 * (t / dur)),
    gain: 0.28, attack: 0.012, decay: 0.018, sustain: 0.5, release: 0.03, wave: 'tri',
  }));
  overlay(buf, renderTone({
    dur, freq: t => pitch * 2.02 * (1.02 - 0.08 * (t / dur)),
    gain: 0.06, attack: 0.012, decay: 0.014, sustain: 0.28, release: 0.024,
  }));
  overlay(buf, renderNoise({
    dur, gain: 0.018, hp: 900, lp: 2800, rng,
    attack: 0.01, decay: 0.014, sustain: 0.25, release: 0.024,
  }));
  return finish(buf, 0.48);
}

export function whistle(opts = {}) {
  const dur = opts.dur ?? 0.38;
  const buf = silence(dur);
  overlay(buf, renderTone({
    dur, freq: t => (t < 0.16 ? 1860 : 1480),
    gain: 0.22, attack: 0.01, decay: 0.03, sustain: 0.85, release: 0.06, vibratoHz: 8, vibratoDepth: 0.01,
  }));
  return finish(buf);
}

export function splash(opts = {}) {
  const rng = rngFor('splash', opts.seed ?? 0);
  const dur = opts.dur ?? 0.55;
  const buf = silence(dur);
  overlay(buf, renderNoise({
    dur, gain: 0.28, color: 'white', hp: 400, lp: t => 5000 * Math.exp(-t * 3) + 600, rng,
    attack: 0.004, decay: 0.08, sustain: 0.25, release: 0.22,
  }));
  overlay(buf, renderTone({
    dur: 0.2, freq: t => 240 * Math.exp(-t * 8) + 90,
    gain: 0.16, attack: 0.003, decay: 0.04, sustain: 0.2, release: 0.1,
  }));
  return finish(buf);
}

export function crowd(opts = {}) {
  const rng = rngFor('crowd', opts.seed ?? 0);
  const dur = opts.dur ?? 1.1;
  const buf = silence(dur);
  overlay(buf, renderNoise({
    dur, gain: 0.16, color: 'pink', hp: 300, lp: 2400, rng,
    attack: 0.08, decay: 0.1, sustain: 0.75, release: 0.25,
  }));
  for (let i = 0; i < 9; i++) {
    overlay(buf, renderTone({
      dur: 0.18, freq: 420 + rng() * 380, gain: 0.05,
      attack: 0.02, decay: 0.04, sustain: 0.4, release: 0.08, wave: 'tri',
    }), 0.08 + i * 0.1, 1, rng() * 1.2 - 0.6);
  }
  return finish(buf);
}

export function gasp(opts = {}) {
  const rng = rngFor('gasp', opts.seed ?? 0);
  const dur = opts.dur ?? 0.28;
  const buf = silence(dur);
  overlay(buf, renderNoise({
    dur, gain: 0.18, color: 'pink', hp: 600, lp: t => 1400 + 2200 * (t / dur), rng,
    attack: 0.03, decay: 0.05, sustain: 0.6, release: 0.08,
  }));
  overlay(buf, renderTone({
    dur, freq: t => 380 + 220 * (t / dur),
    gain: 0.08, attack: 0.03, decay: 0.05, sustain: 0.4, release: 0.08, wave: 'sine', noise: 0.2, rng,
  }));
  return finish(buf);
}

export function gulp(opts = {}) {
  const buf = silence(0.22);
  overlay(buf, renderTone({
    dur: 0.18, freq: t => 280 * Math.exp(-t * 7) + 90,
    gain: 0.22, attack: 0.01, decay: 0.04, sustain: 0.3, release: 0.08, wave: 'sine',
  }));
  overlay(buf, pop({seed: 11}), 0.08, 0.35);
  return finish(buf);
}

export const SFX = {
  boing, pop, slideWhistleUp, slideWhistleDown, slip, thud, fall, recordScratch, ding,
  whooshCut, footstep, footsteps, tiptoe, tiptoeRun, sadTrombone, sparkle, door, snore,
  talkBlip, whistle, splash, crowd, gasp, gulp,
};

export const SFX_NAMES = Object.keys(SFX);

export function renderSfx(name, opts = {}) {
  const fn = SFX[name];
  if (!fn) throw new RangeError(`Bilinmeyen SFX: ${name}`);
  const buf = fn(opts);
  if (name === 'footsteps' || name === 'tiptoeRun') {
    const peak = peakOf(buf);
    if (peak > 1e-6) applyGain(buf, (name === 'tiptoeRun' ? 0.38 : 0.55) / peak);
  }
  return buf;
}
