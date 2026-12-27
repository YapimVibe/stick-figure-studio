// Comic FX helpers. All times are seconds; drawings are deterministic from t/seed.
const StickComicFx = (() => {
  'use strict';
  const ink = typeof INK !== 'undefined' ? INK : '#221c22';
  const TAU0 = typeof TAU !== 'undefined' ? TAU : Math.PI * 2;
  const clamp0 = typeof clamp === 'function' ? clamp : (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp0 = typeof lerp === 'function' ? lerp : (a, b, t) => a + (b - a) * t;
  const rng0 = typeof rng === 'function' ? rng : (seed => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; });

  function puffCloud(c, x, y, r, seed, fill, alpha) {
    if (alpha <= 0 || r <= 0) return;
    const R = rng0(seed);
    const blobs = [];
    for (let i = 0; i < 7; i++) {
      const a = R() * TAU0, d = r * (.18 + R() * .55);
      blobs.push([x + Math.cos(a) * d, y + Math.sin(a) * d * .62, r * (.32 + R() * .28)]);
    }
    c.save();
    c.globalAlpha = alpha;
    c.beginPath();
    blobs.forEach(b => { c.moveTo(b[0] + b[2], b[1]); c.arc(b[0], b[1], b[2], 0, TAU0); });
    c.lineWidth = Math.max(3, r * .11);
    c.strokeStyle = ink;
    c.lineJoin = 'round';
    c.stroke();
    c.beginPath();
    blobs.forEach(b => { c.moveTo(b[0] + b[2], b[1]); c.arc(b[0], b[1], b[2], 0, TAU0); });
    c.fillStyle = fill;
    c.fill();
    c.beginPath();
    blobs.forEach(b => { c.moveTo(b[0] + b[2] * .55, b[1] - b[2] * .22); c.arc(b[0] - b[2] * .08, b[1] - b[2] * .22, b[2] * .42, 0, TAU0); });
    c.fillStyle = 'rgba(255,255,255,.5)';
    c.fill();
    c.restore();
  }

  function dust(c, o = {}) {
    const x = o.x ?? 0, y = o.y ?? 0, s = o.s ?? 1, t = o.t ?? 0;
    const n = o.count ?? 5, seed = o.seed ?? 11, alpha = o.alpha ?? 1;
    const spread = (o.spread ?? 70) * s, rise = (o.rise ?? 36) * s;
    const life = o.life ?? .55;
    const u = clamp0(t / life);
    if (u >= 1 || alpha <= 0) return;
    for (let i = 0; i < n; i++) {
      const R = rng0(seed + i * 17);
      const px = x + (R() - .5) * spread * (.4 + u);
      const py = y - rise * u * (.4 + R()) - R() * 8 * s;
      const r = (10 + R() * 16) * s * (0.7 + u * .8);
      puffCloud(c, px, py, r, seed + i, o.color ?? '#efe6d4', alpha * (1 - u) * (.7 + R() * .3));
    }
  }

  function speedLines(c, o = {}) {
    const x = o.x ?? 0, y = o.y ?? 0, s = o.s ?? 1, t = o.t ?? 0;
    const dir = o.dir ?? 0, n = o.count ?? 9, len = (o.len ?? 90) * s;
    const spread = o.spread ?? .9, alpha = o.alpha ?? 1;
    if (alpha <= 0) return;
    c.save();
    c.translate(x, y);
    c.rotate(dir);
    c.globalAlpha = alpha;
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const k = n === 1 ? .5 : i / (n - 1);
      const yy = (k - .5) * spread * 80 * s;
      const wobble = Math.sin(t * 18 + i * 1.7) * 3 * s;
      const L = len * (.55 + ((i * 37) % 10) / 18);
      c.beginPath();
      c.moveTo(-L, yy + wobble);
      c.lineTo(-8 * s, yy * .35);
      c.lineWidth = (2.2 + (i % 3)) * s;
      c.strokeStyle = o.color ?? 'rgba(34,28,34,.78)';
      c.stroke();
    }
    c.restore();
  }

  function impactStar(c, o = {}) {
    const x = o.x ?? 0, y = o.y ?? 0, s = o.s ?? 1, t = o.t ?? 0;
    const n = o.n ?? 11, seed = o.seed ?? 5, inner = o.inner ?? .52;
    const pop = o.pop ?? (0.72 + .28 * Math.min(1, t * 8));
    const r = (o.r ?? 46) * s * pop;
    const fill = o.color ?? '#ffd23a';
    const R = rng0(seed);
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const a = i / (n * 2) * TAU0 + (o.rot ?? 0);
      const rr = i % 2 ? r * inner * (.85 + R() * .3) : r * (.8 + R() * .4);
      pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
    }
    c.save();
    c.globalAlpha = o.alpha ?? 1;
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    c.lineWidth = Math.max(4, r * .08);
    c.strokeStyle = ink;
    c.lineJoin = 'round';
    c.stroke();
    c.restore();
  }

  function sweat(c, o = {}) {
    const x = o.x ?? 0, y = o.y ?? 0, s = (o.s ?? 1) * (o.size ?? 18);
    const a = o.alpha ?? 1;
    if (a <= 0) return;
    c.save();
    c.globalAlpha = a;
    c.beginPath();
    c.moveTo(x, y - s);
    c.quadraticCurveTo(x + s * .72, y, x, y + s * .58);
    c.quadraticCurveTo(x - s * .72, y, x, y - s);
    c.fillStyle = o.color ?? '#8fd8ff';
    c.fill();
    c.lineWidth = Math.max(2.4, s * .16);
    c.strokeStyle = ink;
    c.stroke();
    c.beginPath();
    c.arc(x - s * .14, y + s * .04, s * .14, 0, TAU0);
    c.fillStyle = '#fff';
    c.fill();
    c.restore();
  }

  function heart(c, o = {}) {
    const x = o.x ?? 0, y = o.y ?? 0, s = (o.s ?? 1) * (o.size ?? 22);
    const beat = 1 + .08 * Math.sin((o.t ?? 0) * 8);
    c.save();
    c.translate(x, y);
    c.scale(beat, beat);
    c.globalAlpha = o.alpha ?? 1;
    c.beginPath();
    c.moveTo(0, s * .35);
    c.bezierCurveTo(-s * 1.15, -s * .15, -s * .55, -s * 1.05, 0, -s * .38);
    c.bezierCurveTo(s * .55, -s * 1.05, s * 1.15, -s * .15, 0, s * .35);
    c.closePath();
    c.fillStyle = o.color ?? '#ef4d6a';
    c.fill();
    c.lineWidth = Math.max(3, s * .14);
    c.strokeStyle = ink;
    c.lineJoin = 'round';
    c.stroke();
    c.beginPath();
    c.ellipse(-s * .28, -s * .28, s * .16, s * .1, -.5, 0, TAU0);
    c.fillStyle = 'rgba(255,255,255,.55)';
    c.fill();
    c.restore();
  }

  function mark(c, o = {}) {
    const x = o.x ?? 0, y = o.y ?? 0, s = o.s ?? 1;
    const kind = o.kind ?? o.mark ?? '?';
    const bounce = Math.sin((o.t ?? 0) * 10) * 4 * s;
    const size = (o.size ?? 54) * s;
    c.save();
    c.translate(x, y + bounce);
    c.globalAlpha = o.alpha ?? 1;
    c.font = `700 ${size}px Poppins, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = Math.max(8, size * .16);
    c.strokeStyle = ink;
    c.strokeText(kind, 0, 0);
    c.fillStyle = o.color ?? (kind === '!' ? '#ff5a3a' : '#ffe14d');
    c.fillText(kind, 0, 0);
    c.restore();
  }

  function smoke(c, o = {}) {
    const x = o.x ?? 0, y = o.y ?? 0, s = o.s ?? 1, t = o.t ?? 0;
    const n = o.count ?? 4, seed = o.seed ?? 21, alpha = o.alpha ?? 1;
    for (let i = 0; i < n; i++) {
      const u = ((t * .55 + i / n) % 1);
      const px = x + Math.sin(t * 2 + i) * 10 * s + (i - n / 2) * 8 * s;
      const py = y - u * (70 + i * 8) * s;
      const r = (12 + u * 22) * s;
      puffCloud(c, px, py, r, seed + i * 9, o.color ?? '#d9d3c8', alpha * (1 - u) * .9);
    }
  }

  function confetti(c, o = {}) {
    const x = o.x ?? 0, y = o.y ?? 0, s = o.s ?? 1, t = o.t ?? 0;
    const n = o.count ?? 28, seed = o.seed ?? 4, alpha = o.alpha ?? 1;
    const colors = o.colors ?? ['#ff5a3a', '#ffd23a', '#3fa35b', '#2f63c9', '#ef4d6a', '#fff'];
    c.save();
    c.globalAlpha = alpha;
    for (let i = 0; i < n; i++) {
      const R = rng0(seed + i * 13);
      const px = x + (R() - .5) * 220 * s + Math.sin(t * 3 + i) * 10 * s;
      const py = y + ((t * (80 + R() * 90) + R() * 160) % 260) * s - 40 * s;
      const w = (6 + R() * 8) * s, h = (10 + R() * 10) * s;
      c.save();
      c.translate(px, py);
      c.rotate(t * (2 + R() * 4) + R() * TAU0);
      c.fillStyle = colors[i % colors.length];
      c.fillRect(-w / 2, -h / 2, w, h);
      c.lineWidth = 2 * s;
      c.strokeStyle = ink;
      c.strokeRect(-w / 2, -h / 2, w, h);
      c.restore();
    }
    c.restore();
  }

  function angerSteam(c, o = {}) {
    const x = o.x ?? 0, y = o.y ?? 0, s = o.s ?? 1, t = o.t ?? 0;
    const a = o.alpha ?? 1;
    c.save();
    c.globalAlpha = a;
    for (const side of [-1, 1]) {
      const px = x + side * 30 * s;
      const lift = Math.abs(Math.sin(t * 10 + side)) * 10 * s;
      puffCloud(c, px, y - 22 * s - lift, (20 + 3 * Math.sin(t * 14 + side)) * s, 30 + side, '#fff6ea', a);
      puffCloud(c, px + side * 8 * s, y - 40 * s - lift, 12 * s, 40 + side, '#f4efe6', a * .85);
      c.strokeStyle = '#e24b4b';
      c.lineWidth = 4.2 * s;
      c.lineCap = 'round';
      const cy = y + 8 * s;
      c.beginPath();
      c.moveTo(px - 9 * s, cy - 7 * s); c.lineTo(px + 9 * s, cy + 7 * s);
      c.moveTo(px + 9 * s, cy - 7 * s); c.lineTo(px - 9 * s, cy + 7 * s);
      c.stroke();
    }
    c.restore();
  }

  function sparkle(c, o = {}) {
    const x = o.x ?? 0, y = o.y ?? 0, s = o.s ?? 1, t = o.t ?? 0;
    const n = o.count ?? 5, seed = o.seed ?? 8, alpha = o.alpha ?? 1;
    c.save();
    c.globalAlpha = alpha;
    for (let i = 0; i < n; i++) {
      const R = rng0(seed + i * 5);
      const px = x + (R() - .5) * 90 * s;
      const py = y + (R() - .5) * 70 * s;
      const tw = .45 + .55 * Math.abs(Math.sin(t * 7 + i));
      const r = (8 + R() * 10) * s * tw;
      c.beginPath();
      c.moveTo(px, py - r);
      c.quadraticCurveTo(px, py, px + r, py);
      c.quadraticCurveTo(px, py, px, py + r);
      c.quadraticCurveTo(px, py, px - r, py);
      c.quadraticCurveTo(px, py, px, py - r);
      c.fillStyle = o.color ?? '#fff6c4';
      c.fill();
      c.lineWidth = Math.max(1.5, r * .1);
      c.strokeStyle = 'rgba(255,210,80,.95)';
      c.stroke();
    }
    c.restore();
  }

  function vignette(c, o = {}) {
    const w = o.w ?? o.width ?? c.canvas.width;
    const h = o.h ?? o.height ?? c.canvas.height;
    const amount = o.amount ?? .45;
    const cx = o.x ?? w / 2, cy = o.y ?? h / 2;
    const inner = o.inner ?? Math.min(w, h) * .28;
    const outer = o.outer ?? Math.max(w, h) * .72;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    const g = c.createRadialGradient(cx, cy, inner, cx, cy, outer);
    g.addColorStop(0, 'rgba(8,4,12,0)');
    g.addColorStop(1, `rgba(8,4,12,${amount})`);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.restore();
  }

  function screenShake(t, amp = 8, freq = 1, seed = 0) {
    if (typeof globalThis.shake === 'function') return globalThis.shake(t, amp, freq, seed);
    const a = amp;
    return [
      a * (Math.sin(t * 13.1 * freq + seed) * .6 + Math.sin(t * 7.3 * freq + 1.3 + seed) * .4),
      a * (Math.sin(t * 11.7 * freq + 2.1 + seed) * .6 + Math.sin(t * 5.9 * freq + .4 + seed) * .4),
    ];
  }

  function applyShake(c, o = {}) {
    const [dx, dy] = screenShake(o.t ?? 0, o.amp ?? 8, o.freq ?? 1, o.seed ?? 0);
    c.translate(dx, dy);
    return [dx, dy];
  }

  function fire(c, o = {}) {
    const x = o.x ?? 0, y = o.y ?? 0, s = o.s ?? 1, t = o.t ?? 0;
    const n = o.count ?? 5, seed = o.seed ?? 7, alpha = o.alpha ?? 1;
    if (alpha <= 0) return;
    const R = rng0(seed);
    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y);
    for (let i = 0; i < n; i++) {
      const wobble = Math.sin(t * 11 + i * 1.7) * 6 * s;
      const h = (28 + R() * 26) * s * (.82 + .18 * Math.sin(t * 9 + i));
      const w = (10 + R() * 8) * s;
      const px = (i - (n - 1) / 2) * 11 * s + wobble * .3;
      c.beginPath();
      c.moveTo(px, 4 * s);
      c.quadraticCurveTo(px - w, -h * .35, px + wobble * .2, -h);
      c.quadraticCurveTo(px + w, -h * .35, px, 4 * s);
      c.closePath();
      c.fillStyle = i % 2 ? '#ffb13a' : '#f25a2a';
      c.fill();
      c.lineWidth = Math.max(2, 2.4 * s);
      c.strokeStyle = ink;
      c.stroke();
      c.beginPath();
      c.moveTo(px, 2 * s);
      c.quadraticCurveTo(px - w * .4, -h * .28, px, -h * .55);
      c.quadraticCurveTo(px + w * .4, -h * .28, px, 2 * s);
      c.fillStyle = '#ffe27a';
      c.fill();
    }
    c.restore();
  }

  return Object.freeze({
    dust, speedLines, impactStar, sweat, heart, mark, smoke, confetti,
    angerSteam, sparkle, vignette, shake: screenShake, applyShake, fire,
    question: (c, o = {}) => mark(c, { ...o, kind: '?' }),
    bang: (c, o = {}) => mark(c, { ...o, kind: '!' }),
  });
})();
