// ---------- core helpers ----------
const W = 1080, H = 1920, FPS = 30;
const INK = '#221c22';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, v) => clamp((v - a) / (b - a));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeIn = t => t * t * t;
const backOut = t => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const elastic = t => t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * (2 * Math.PI) / 3) + 1;
const TAU = Math.PI * 2;

// keyframes: [[t, v], ...] (v number or array), easing per segment
function kf(t, keys, fn = ease) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i], [t1, v1] = keys[i + 1];
    if (t <= t1) {
      const e = (keys[i + 1][2] || fn)(inv(t0, t1, t));
      if (Array.isArray(v0)) return v0.map((x, j) => lerp(x, v1[j], e));
      return lerp(v0, v1, e);
    }
  }
  return keys[keys.length - 1][1];
}
// deterministic pseudo random
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
function shake(t, amp, freq = 1, seed = 0) {
  return [amp * (Math.sin(t * 13.1 * freq + seed) * .6 + Math.sin(t * 7.3 * freq + 1.3 + seed) * .4),
          amp * (Math.sin(t * 11.7 * freq + 2.1 + seed) * .6 + Math.sin(t * 5.9 * freq + .4 + seed) * .4)];
}

// ---------- drawing primitives ----------
function path(ctx, pts, close = true) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (close) ctx.closePath();
}
function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
function fillStroke(ctx, fill, lw = 6, stroke = INK) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw > 0) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
}
function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.01, r), 0, TAU); }
function ellipse(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(.01, rx), Math.max(.01, ry), rot, 0, TAU); }
function line(ctx, x1, y1, x2, y2, lw, col = INK) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.stroke();
}
function shadeShape(ctx, drawPath, side = 1, amt = .16, w = .45, bbox) {
  // darken one side of a shape (cel shading)
  ctx.save(); drawPath(); ctx.clip();
  const [x, y, bw, bh] = bbox;
  ctx.fillStyle = `rgba(30,10,40,${amt})`;
  if (side > 0) ctx.fillRect(x + bw * (1 - w), y, bw * w + 2, bh); else ctx.fillRect(x - 2, y, bw * w, bh);
  ctx.restore();
}
function cloudShape(ctx, x, y, s, seed = 1) {
  const r = rng(seed); ctx.beginPath();
  const bumps = [[-1.1, .15, .45], [-.55, -.2, .62], [.1, -.38, .72], [.75, -.12, .55], [1.2, .18, .4]];
  bumps.forEach(([bx, by, br]) => { const k = .85 + r() * .3; ctx.moveTo(x + (bx + br * k) * s, y + by * s); ctx.arc(x + bx * s, y + by * s, br * k * s, 0, TAU); });
  ctx.rect(x - 1.3 * s, y + .05 * s, 2.6 * s, .4 * s);
}
function drawCloud(ctx, x, y, s, seed = 1, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha;
  // outline pass
  cloudShape(ctx, x, y, s, seed); ctx.lineWidth = Math.max(3, s * .05); ctx.strokeStyle = 'rgba(70,120,170,.55)'; ctx.stroke();
  cloudShape(ctx, x, y, s, seed); ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.save(); cloudShape(ctx, x, y, s, seed); ctx.clip();
  ctx.fillStyle = '#d6e8f7'; ctx.fillRect(x - 1.5 * s, y + .12 * s, 3 * s, .5 * s);
  ctx.restore(); ctx.restore();
}
// cartoon puff (smoke / dust)
function puff(ctx, x, y, r, t, col = '#f3efe6', seed = 3, alpha = 1) {
  if (alpha <= 0) return;
  const R = rng(seed); ctx.save(); ctx.globalAlpha = alpha;
  const blobs = [];
  for (let i = 0; i < 6; i++) { const a = R() * TAU; const d = r * (.3 + R() * .5); blobs.push([x + Math.cos(a) * d, y + Math.sin(a) * d * .7, r * (.35 + R() * .3)]); }
  ctx.beginPath(); blobs.forEach(b => { ctx.moveTo(b[0] + b[2], b[1]); ctx.arc(b[0], b[1], b[2], 0, TAU); });
  ctx.lineWidth = r * .12; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); blobs.forEach(b => { ctx.moveTo(b[0] + b[2], b[1]); ctx.arc(b[0], b[1], b[2], 0, TAU); }); ctx.fillStyle = col; ctx.fill();
  ctx.beginPath(); blobs.forEach(b => { ctx.moveTo(b[0] + b[2] * .6, b[1] - b[2] * .25); ctx.arc(b[0] - b[2] * .1, b[1] - b[2] * .25, b[2] * .5, 0, TAU); });
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill();
  ctx.restore();
}
// comic impact star
function burst(ctx, x, y, r, n = 11, fill = '#ffd23a', seed = 5, inner = .55) {
  const R = rng(seed); const pts = [];
  for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU; const rr = i % 2 ? r * inner * (.85 + R() * .3) : r * (.8 + R() * .4); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  path(ctx, pts); fillStroke(ctx, fill, r * .07);
}
function star5(ctx, x, y, r, rot = 0, fill = '#ffe14d') {
  const pts = []; for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? r * .45 : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  path(ctx, pts); fillStroke(ctx, fill, r * .18);
}
function sweat(ctx, x, y, s, a = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.beginPath();
  ctx.moveTo(x, y - s); ctx.quadraticCurveTo(x + s * .7, y, x, y + s * .55); ctx.quadraticCurveTo(x - s * .7, y, x, y - s);
  fillStroke(ctx, '#8fd8ff', s * .16); circle(ctx, x - s * .12, y + s * .05, s * .14); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
}
function text(ctx, str, x, y, size, fill = '#fff', stroke = INK, sw = 0, font = 'Poppins', weight = 700, align = 'center') {
  ctx.font = `${weight} ${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (sw) { ctx.lineWidth = sw; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.strokeText(str, x, y); }
  ctx.fillStyle = fill; ctx.fillText(str, x, y);
}

// ---------- hands ----------
// One chunky cartoon hand for every body: a rounded palm, three fingers and a
// thumb in a single silhouette. Units are 1/1000 of the body, the origin is the
// contact point, fingers point to -y and a held handle lies along local x.
// The body renderer wraps its hand hook in `on`, so any caller gets the skin,
// size, wrist direction and thumb side of the arm that is being drawn.
const StickHands = (() => {
  const { sin, cos, atan2, abs, tanh, PI, max } = Math;
  const SKIN = '#f6f2ea', EDGE = 11, soft = u => (u = clamp(u), u * u * (3 - 2 * u));
  const near = (a, p) => a - p * Math.round(a / p);
  // grip 0 open .. 1 closed; spread fans the fingers; thumb 1 sticks out.
  const set = {
    relaxed: { grip: .46 }, open: { grip: 0, spread: 1 }, flat: { grip: 0, spread: 0 }, fist: { grip: 1 },
    point: { grip: 1, point: 1 }, thumbUp: { grip: 1, thumb: 1 }, grip: { grip: 1 }, pinch: { grip: .7, pinch: 1 },
    face: { grip: .08, spread: .35 }
  };
  const alias = { wave: 'open', yumruk: 'fist', isaret: 'point', onay: 'thumbUp', thumb: 'thumbUp', tut: 'grip', cimdik: 'pinch', yuz: 'face', rahat: 'relaxed', acik: 'open', duz: 'flat' };
  const named = n => {
    const k = alias[n] ?? n;
    if (!Object.hasOwn(set, k)) throw RangeError('Unknown hand pose ' + n);
    return set[k];
  };
  // Every shape is one Path2D: ink stroke first, then the fill, so overlapping
  // parts melt into a single silhouette. Canvas mocks draw on the context.
  function paint(c, list, fill, ink, edge = EDGE) {
    const p = typeof Path2D === 'function' ? new Path2D() : null, q = p ?? c;
    if (!p) c.beginPath();
    for (const [x, y, u, v, r] of list) {
      const a = atan2(v - y, u - x);
      q.moveTo(x - sin(a) * r, y + cos(a) * r);
      q.arc(x, y, r, a + PI / 2, a + PI * 1.5); q.arc(u, v, r, a - PI / 2, a + PI / 2); q.closePath();
    }
    c.lineWidth = 2 * edge; c.strokeStyle = ink; c.lineJoin = 'round';
    if (edge) p ? c.stroke(p) : c.stroke();
    c.fillStyle = fill; p ? c.fill(p) : c.fill();
  }
  function crease(c, build, w, ink) {
    const p = typeof Path2D === 'function' ? new Path2D() : null;
    if (!p) c.beginPath();
    build(p ?? c);
    c.lineWidth = w; c.strokeStyle = ink; c.lineCap = c.lineJoin = 'round'; p ? c.stroke(p) : c.stroke();
  }
  const seam = (c, x, y, u, v, w, ink) => crease(c, q => { q.moveTo(x, y); q.lineTo(u, v); }, w, ink);
  let arm = null;
  const matrix = c => c.getTransform?.();
  const push = (m, x, y) => [m.a * x + m.c * y, m.b * x + m.d * y];
  const pull = (m, [x, y]) => { const d = m.a * m.d - m.b * m.c || 1; return [(m.d * x - m.c * y) / d, (m.a * y - m.b * x) / d]; };
  function on(c, o, fn) {
    const old = arm, m = matrix(c);
    arm = { ...o };
    if (m && o.joint) {
      arm.aim = push(m, o.end[0] - o.joint[0], o.end[1] - o.joint[1]);
      // Thumbs lead: up, and towards the body in front view, forward in profile.
      const q = clamp(o.side3 ?? 0), i = push(m, lerp(-(o.side ?? 1), 1, q), 0), n = Math.hypot(...i) || 1;
      arm.lead = [i[0] / n * 1.7, i[1] / n * 1.7 - 1];
    }
    try { return fn(); } finally { arm = old; }
  }
  // Follow the requested direction as far as a wrist can bend from the forearm.
  function wrist(turn, along, g) {
    const d = near(turn - along, TAU), f = near(turn - along, PI);
    const free = .85 * tanh(d / .85) * (1 - soft((abs(d) - 1.7) / 1.1));
    const held = 1.0 * tanh(f / 1.0) * (1 - soft((abs(f) - 1.05) / .5));
    return along + lerp(free, held, soft((g - .45) / .3));
  }
  function draw(c, { grip = .9, turn = null, point = 0, thumb = 0, pinch = 0, spread, layer, skin, pose, free = false, core } = {}) {
    if (pose ?? arm?.pose) ({ grip = grip, point = 0, thumb = 0, pinch = 0, spread } = named(pose ?? arm.pose));
    if (arm?.held && !layer) { grip = arm.held.grip ?? 1; turn = arm.held.turn ?? turn; layer = arm.held.layer; point = thumb = spread = 0; pinch = arm.held.pinch ?? 0; }
    const ink = arm?.sil ?? INK, fill = arm?.sil ?? skin ?? arm?.skin ?? SKIN, g = clamp(max(grip, point, thumb)), m = matrix(c);
    let phi = turn ?? 0, side = -1;
    if (arm?.aim && m) {
      const [x, y] = pull(m, arm.aim), along = atan2(x, -y);
      phi = free ? turn : wrist(turn ?? along, along, g);
      const l = pull(m, arm.lead), n = Math.hypot(...l) || 1;
      side = clamp((cos(phi) * l[0] + sin(phi) * l[1]) / n * 3.2, -1, 1);
    }
    const back = !!arm?.back, z = arm?.size ?? 1, open = 1 - g, fan = (spread ?? soft((.4 - g) / .35)) * open;
    c.save();
    c.rotate(phi); c.scale(z, z);
    const fingers = [], body = [[-13, 7, 13, 7, 27]], lead = [];
    for (let i = -1; i <= 1; i++) {
      const a = i * (.05 + .27 * fan), curled = clamp(1.15 * g - .06 * (1 + i * side)), len = lerp(i ? 49 : 58, i ? 19 : 22, curled);
      const x = i * (19.5 + 1.5 * open), w = pinch * clamp(i * side * 4);
      fingers.push([x, -6, lerp(x + sin(a) * len, side * 25, w), lerp(-6 - cos(a) * len, -66, w), 13.5]);
    }
    if (point > .01) lead.push([side * 13, -8, side * 11, -10 - 78 * point, 15]);
    // Thumb: beside an open palm, across a fist, or up on its own.
    const shut = soft((g - .56) / .26) * (1 - thumb) * (1 - pinch), out = 1 - shut;
    let T = [side * 21, lerp(16, 15, out), lerp(-side * 7, side * 50, out), lerp(7, -15, out), 13];
    if (thumb) T = T.map((v, i) => lerp(v, [side * 16, 2, side * 66, -7, 15][i], thumb));
    if (pinch) T = T.map((v, i) => lerp(v, [side * 27, 12, side * 47, -52, 12.5][i], pinch));
    // `back` is the part behind a held object, `front` the part before it.
    const all = layer === 'back' ? [...body, ...fingers] : layer === 'front' ? [...body, T] : [...body, ...fingers, ...lead, T];
    paint(c, all, fill, ink);
    // The heart of the palm sits on the contact point, whatever the pose.
    if (core) { c.save(); c.scale(1 / z, 1 / z); c.rotate(-phi); core(c); c.restore(); } else circle(c, -6, 0, 26);
    c.fillStyle = fill; c.fill();
    if (!arm?.sil && layer !== 'back') {
      // Two short knuckle lines, only once the fingers fold.
      const fold = soft((g - .52) / .3), w = 7;
      if (fold > .45 && layer !== 'front') for (const x of [-10, 10]) {
        const q = fold * (1 - (x * side > 0 ? max(point, pinch) : 0));
        if (q > .05) seam(c, x, -35, x, -35 + 19 * q, w * (.4 + .6 * q), ink);
      }
      if (pinch > .05) seam(c, side * 37, -58, side * 28, -10, w * pinch, ink);
      if (shut > .05 && !back) {
        // The folded thumb is one open line, so the root stays part of the palm.
        const [x, y, u, v, r] = T, a = atan2(v - y, u - x), s = side < 0 ? -1 : 1, n = [-sin(a) * r, cos(a) * r];
        crease(c, q => {
          q.moveTo(x + cos(a) * 4 + s * n[0], y + sin(a) * 4 + s * n[1]); q.lineTo(u + s * n[0], v + s * n[1]);
          q.arc(u, v, r, a + s * PI / 2, a - s * PI / 2, s > 0);
          q.lineTo(lerp(u, x, .8) - s * n[0], lerp(v, y, .8) - s * n[1]);
        }, w * shut, ink);
      }
    }
    c.restore();
  }
  // Draw a hand at the end of an arm that has no hook of its own.
  function at(c, end, lean = 0, o = {}) {
    c.save(); c.translate(...end); c.rotate(-lean); c.scale(.001, .001);
    draw(c, { grip: .46, ...o }); c.restore();
  }
  // Edge-on palm for floors and trays: the underside stays 30 below the wrist.
  function slab(c, reach = 1, up = false) {
    const fill = arm?.sil ?? arm?.skin ?? SKIN, ink = arm?.sil ?? INK, s = up ? -1 : 1;
    const fingers = [[0, s * 5, 56 * reach, s * 5.5, 13.5], [8, 0, 8 + 22 * reach, -s * (4 + 14 * reach), 11]];
    paint(c, fingers, fill, ink);
    ellipse(c, 0, 0, 26, 26); fillStroke(c, fill, 8, ink);
    paint(c, fingers, fill, ink, 0);
  }
  // Three finger pads over an edge; the hand itself is behind it.
  function peek(c, skin) {
    const fill = skin ?? arm?.skin ?? SKIN;
    paint(c, [-29, 0, 29].map(x => [x, -12, x, 14, 13.5]), fill, INK);
  }
  return Object.freeze({ poses: Object.freeze(Object.keys(set)), on, draw, at, slab, peek, pose: (c, pose, o) => draw(c, { ...o, pose }), get arm() { return arm; } });
})();
