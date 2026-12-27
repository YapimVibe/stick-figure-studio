export const SR = 48000;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(text) {
  let h = 2166136261;
  for (const ch of String(text)) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function silence(seconds, sr = SR) {
  const n = Math.max(1, Math.ceil(seconds * sr));
  return {sr, l: new Float32Array(n), r: new Float32Array(n)};
}

export function durationOf(buf) {
  return buf.l.length / buf.sr;
}

export function peakOf(buf) {
  let p = 0;
  for (let i = 0; i < buf.l.length; i++) {
    const a = Math.abs(buf.l[i]);
    const b = Math.abs(buf.r[i]);
    if (a > p) p = a;
    if (b > p) p = b;
  }
  return p;
}

export function rmsOf(buf) {
  let s = 0;
  const n = buf.l.length;
  for (let i = 0; i < n; i++) s += buf.l[i] * buf.l[i] + buf.r[i] * buf.r[i];
  return Math.sqrt(s / Math.max(1, n * 2));
}

export function applyGain(buf, gain) {
  for (let i = 0; i < buf.l.length; i++) {
    buf.l[i] *= gain;
    buf.r[i] *= gain;
  }
  return buf;
}

export function fade(buf, fadeIn = 0.004, fadeOut = 0.012) {
  const n = buf.l.length;
  const a = Math.min(n, Math.round(fadeIn * buf.sr));
  const b = Math.min(n, Math.round(fadeOut * buf.sr));
  for (let i = 0; i < a; i++) {
    const g = i / a;
    buf.l[i] *= g;
    buf.r[i] *= g;
  }
  for (let i = 0; i < b; i++) {
    const g = i / b;
    const j = n - 1 - i;
    buf.l[j] *= g;
    buf.r[j] *= g;
  }
  return buf;
}

export function panGains(pan) {
  const p = Math.max(-1, Math.min(1, pan));
  const angle = (p + 1) * Math.PI / 4;
  return [Math.cos(angle), Math.sin(angle)];
}

export function mixInto(dest, src, atSec, gain = 1, pan = 0) {
  const [gl, gr] = panGains(pan);
  const start = Math.round(atSec * dest.sr);
  const n = src.l.length;
  for (let i = 0; i < n; i++) {
    const j = start + i;
    if (j < 0 || j >= dest.l.length) continue;
    dest.l[j] += src.l[i] * gain * gl;
    dest.r[j] += src.r[i] * gain * gr;
  }
  return dest;
}

export function concat(buffers, gapSec = 0.18) {
  const sr = buffers[0]?.sr ?? SR;
  const gap = Math.round(gapSec * sr);
  let total = 0;
  for (const buf of buffers) total += buf.l.length + gap;
  const out = {sr, l: new Float32Array(total), r: new Float32Array(total)};
  let cursor = 0;
  for (const buf of buffers) {
    out.l.set(buf.l, cursor);
    out.r.set(buf.r, cursor);
    cursor += buf.l.length + gap;
  }
  return out;
}

export function envADSR(t, dur, a, d, s, r) {
  if (t < 0 || t > dur) return 0;
  if (t < a) return a <= 0 ? 1 : t / a;
  if (t < a + d) return 1 - (1 - s) * ((t - a) / Math.max(1e-6, d));
  if (t > dur - r) return s * Math.max(0, (dur - t) / Math.max(1e-6, r));
  return s;
}

export function expDecay(t, tau) {
  return Math.exp(-t / Math.max(1e-5, tau));
}

function sweepLp(sr) {
  let y = 0;
  return (sample, cutoff) => {
    const x = Math.exp(-2 * Math.PI * Math.max(20, cutoff) / sr);
    y = (1 - x) * sample + x * y;
    return y;
  };
}

function sweepHp(sr) {
  let prevX = 0;
  let prevY = 0;
  return (sample, cutoff) => {
    const x = Math.exp(-2 * Math.PI * Math.max(20, cutoff) / sr);
    const y = x * (prevY + sample - prevX);
    prevX = sample;
    prevY = y;
    return y;
  };
}

function sweepBp(sr, q) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (sample, freq) => {
    const w0 = 2 * Math.PI * Math.max(40, freq) / sr;
    const alpha = Math.sin(w0) / (2 * q);
    const b0 = alpha;
    const b2 = -alpha;
    const a0 = 1 + alpha;
    const a1 = -2 * Math.cos(w0);
    const a2 = 1 - alpha;
    const y = (b0 / a0) * sample + (b2 / a0) * x2 - (a1 / a0) * y1 - (a2 / a0) * y2;
    x2 = x1;
    x1 = sample;
    y2 = y1;
    y1 = y;
    return y;
  };
}

export function renderTone({
  dur, sr = SR, freq, gain = 0.3, pan = 0, wave = 'sine',
  attack = 0.004, decay = 0.04, sustain = 0.7, release = 0.05,
  vibratoHz = 0, vibratoDepth = 0, noise = 0, rng = Math.random,
}) {
  const buf = silence(dur, sr);
  const [gl, gr] = panGains(pan);
  let phase = 0;
  const n = buf.l.length;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const f = typeof freq === 'function' ? freq(t) : freq;
    const vib = vibratoHz ? 1 + vibratoDepth * Math.sin(2 * Math.PI * vibratoHz * t) : 1;
    phase += 2 * Math.PI * f * vib / sr;
    let s;
    if (wave === 'saw') s = 2 * ((phase / (2 * Math.PI)) % 1) - 1;
    else if (wave === 'square') s = Math.sin(phase) >= 0 ? 1 : -1;
    else if (wave === 'tri') s = 2 * Math.abs(2 * ((phase / (2 * Math.PI)) % 1) - 1) - 1;
    else s = Math.sin(phase);
    if (noise) s = s * (1 - noise) + (rng() * 2 - 1) * noise;
    const e = envADSR(t, dur, attack, decay, sustain, release) * gain;
    buf.l[i] = s * e * gl;
    buf.r[i] = s * e * gr;
  }
  return buf;
}

export function renderNoise({
  dur, sr = SR, gain = 0.2, pan = 0, color = 'white',
  attack = 0.002, decay = 0.03, sustain = 0.5, release = 0.04,
  lp = 0, hp = 0, bp = 0, q = 1.2, rng = Math.random,
}) {
  const buf = silence(dur, sr);
  const [gl, gr] = panGains(pan);
  const lpF = lp ? sweepLp(sr) : null;
  const hpF = hp ? sweepHp(sr) : null;
  const bpF = bp ? sweepBp(sr, q) : null;
  let brown = 0;
  const n = buf.l.length;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    let s = rng() * 2 - 1;
    if (color === 'brown') {
      brown = (brown + 0.02 * s) / 1.02;
      s = brown * 3.5;
    } else if (color === 'pink') {
      brown = 0.98 * brown + 0.02 * s;
      s = 0.6 * s + 0.8 * brown;
    }
    if (hpF) s = hpF(s, typeof hp === 'function' ? hp(t) : hp);
    if (lpF) s = lpF(s, typeof lp === 'function' ? lp(t) : lp);
    if (bpF) s = bpF(s, typeof bp === 'function' ? bp(t) : bp);
    const e = envADSR(t, dur, attack, decay, sustain, release) * gain;
    buf.l[i] = s * e * gl;
    buf.r[i] = s * e * gr;
  }
  return buf;
}

export function overlay(dest, src, atSec = 0, gain = 1, pan = 0) {
  return mixInto(dest, src, atSec, gain, pan);
}

export function karplus(freq, dur, sr = SR, decay = 0.986, rng = Math.random) {
  const n = Math.max(2, Math.round(sr / freq));
  const buf = silence(dur, sr);
  const ring = new Float32Array(n);
  for (let i = 0; i < n; i++) ring[i] = rng() * 2 - 1;
  let idx = 0;
  for (let i = 0; i < buf.l.length; i++) {
    const next = (idx + 1) % n;
    const sample = ring[idx];
    ring[idx] = decay * 0.5 * (ring[idx] + ring[next]);
    idx = next;
    const t = i / sr;
    const e = Math.min(1, t / 0.004) * expDecay(t, dur * 0.55);
    buf.l[i] = sample * e * 0.7;
    buf.r[i] = sample * e * 0.7;
  }
  return buf;
}

export function lookAheadLimit(buf, ceiling = 0.89, lookMs = 4) {
  const look = Math.max(1, Math.round(lookMs * buf.sr / 1000));
  const n = buf.l.length;
  const env = new Float32Array(n);
  for (let i = 0; i < n; i++) env[i] = Math.max(Math.abs(buf.l[i]), Math.abs(buf.r[i]));
  const peakWin = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let p = 0;
    const end = Math.min(n, i + look);
    for (let j = i; j < end; j++) if (env[j] > p) p = env[j];
    peakWin[i] = p;
  }
  let gain = 1;
  const attack = Math.exp(-1 / (0.0015 * buf.sr));
  const release = Math.exp(-1 / (0.08 * buf.sr));
  for (let i = 0; i < n; i++) {
    const needed = peakWin[i] > ceiling ? ceiling / peakWin[i] : 1;
    if (needed < gain) gain = needed + (gain - needed) * attack;
    else gain = needed + (gain - needed) * release;
    buf.l[i] *= gain;
    buf.r[i] *= gain;
  }
  return buf;
}

export function measureSeam(buf, windowSec = 0.02) {
  const n = Math.min(buf.l.length, Math.round(windowSec * buf.sr));
  let d = 0;
  for (let i = 0; i < n; i++) {
    const a = buf.l[i] - buf.l[buf.l.length - n + i];
    const b = buf.r[i] - buf.r[buf.r.length - n + i];
    d += a * a + b * b;
  }
  return Math.sqrt(d / Math.max(1, n * 2));
}

export function crossfadeLoop(buf, fadeSec = 0.04) {
  const n = buf.l.length;
  const f = Math.min(Math.floor(n / 4), Math.round(fadeSec * buf.sr));
  for (let i = 0; i < f; i++) {
    const g = i / f;
    const j = n - f + i;
    buf.l[j] = buf.l[j] * (1 - g) + buf.l[i] * g;
    buf.r[j] = buf.r[j] * (1 - g) + buf.r[i] * g;
  }
  return buf;
}

export function tileTo(src, seconds) {
  const out = silence(seconds, src.sr);
  let cursor = 0;
  while (cursor < out.l.length) {
    const n = Math.min(src.l.length, out.l.length - cursor);
    out.l.set(src.l.subarray(0, n), cursor);
    out.r.set(src.r.subarray(0, n), cursor);
    cursor += src.l.length;
  }
  return out;
}

export function spectralCentroid(buf, startSec = 0, durSec = 0.08) {
  const sr = buf.sr;
  const start = Math.max(0, Math.round(startSec * sr));
  const n = Math.min(buf.l.length - start, Math.round(durSec * sr));
  if (n < 16) return 0;
  let num = 0;
  let den = 0;
  const bins = Math.min(512, Math.floor(n / 2));
  for (let k = 1; k < bins; k++) {
    let re = 0, im = 0;
    const w = 2 * Math.PI * k / n;
    for (let i = 0; i < n; i++) {
      const s = 0.5 * (buf.l[start + i] + buf.r[start + i]);
      re += s * Math.cos(w * i);
      im -= s * Math.sin(w * i);
    }
    const mag = Math.hypot(re, im);
    const freq = k * sr / n;
    num += freq * mag;
    den += mag;
  }
  return den ? num / den : 0;
}
