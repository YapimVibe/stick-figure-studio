// Parametric comic props. Local units are pixels at s=1, +Y down.
// Origin is the floor/base unless anchor:'grip' puts the hold point at x,y.
const StickComicProps = (() => {
  'use strict';
  const INK0 = typeof INK !== 'undefined' ? INK : '#221c22';
  const TAU0 = typeof TAU !== 'undefined' ? TAU : Math.PI * 2;
  const clamp0 = typeof clamp === 'function' ? clamp : (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  const IDS = [
    'phone', 'charger', 'slipper', 'suitcase', 'cash', 'pouch', 'coin', 'clock',
    'newspaper', 'letter', 'key', 'pan', 'lid', 'cup', 'pizza', 'mic', 'magnifier',
    'book', 'scissors', 'umbrella', 'bucket', 'chair', 'lamp', 'calendar', 'drum',
    'guitar', 'teapot', 'basket', 'bed', 'fridge',
    'door', 'paper', 'table', 'window', 'pen', 'button', 'stamp', 'folder', 'safe',
    'bag', 'elevator', 'car', 'pillow', 'gavel', 'sock', 'pot', 'bread', 'plate',
    'knife', 'spoon', 'camera', 'flashlight', 'whistle', 'flag', 'ball', 'laptop',
    'remote', 'drill', 'broom', 'briefcase',
    'map', 'bell', 'medal', 'radio', 'headphones', 'armchair', 'hammer',
    'binoculars', 'blanket', 'oilcan', 'kask', 'shelf',
  ];

  const FACEABLE = new Set([
    'phone', 'charger', 'suitcase', 'pouch', 'clock', 'newspaper', 'letter', 'pan',
    'lid', 'pizza', 'book', 'umbrella', 'bucket', 'chair', 'lamp', 'calendar',
    'drum', 'guitar', 'teapot', 'basket', 'bed', 'fridge',
    'door', 'folder', 'safe', 'bag', 'elevator', 'car', 'pillow', 'pot', 'laptop',
    'remote', 'briefcase', 'window', 'table',
    'map', 'radio', 'armchair', 'blanket', 'shelf',
  ]);

  const META = {
    phone:     { grip: [0, 18], face: [0, -8, 28], box: [-38, -78, 76, 150], handheld: true },
    charger:   { grip: [0, 8], face: [0, -6, 22], box: [-70, -52, 150, 90], handheld: true },
    slipper:   { grip: [8, -6], face: [18, -18, 16], box: [-78, -42, 156, 58], handheld: true },
    suitcase:  { grip: [0, -78], face: [0, -8, 32], box: [-78, -92, 156, 150], handheld: true },
    cash:      { grip: [0, 4], face: [0, -4, 18], box: [-52, -28, 104, 52], handheld: true },
    pouch:     { grip: [0, -46], face: [0, -6, 24], box: [-48, -62, 96, 92], handheld: true },
    coin:      { grip: [0, 0], face: [0, 0, 16], box: [-28, -28, 56, 56], handheld: true },
    clock:     { grip: [0, -58], face: [0, -6, 22], box: [-48, -74, 96, 92], handheld: true },
    newspaper: { grip: [0, 8], face: [0, -6, 26], box: [-70, -52, 140, 96], handheld: true },
    letter:    { grip: [0, 6], face: [0, -2, 20], box: [-62, -40, 124, 78], handheld: true },
    key:       { grip: [-28, 0], face: [-28, 0, 14], box: [-52, -22, 118, 44], handheld: true },
    pan:       { grip: [78, 0], face: [-8, 0, 26], box: [-62, -28, 168, 56], handheld: true },
    lid:       { grip: [0, -18], face: [0, 4, 22], box: [-52, -28, 104, 56], handheld: true },
    cup:       { grip: [38, -8], face: [-4, -18, 20], box: [-42, -62, 96, 78], handheld: true },
    pizza:     { grip: [0, 8], face: [0, -4, 28], box: [-72, -52, 144, 96], handheld: true },
    mic:       { grip: [0, 28], face: [0, -28, 18], box: [-28, -72, 56, 130], handheld: true },
    magnifier: { grip: [20, 48], face: [-8, -22, 20], box: [-48, -60, 96, 140], handheld: true },
    book:      { grip: [0, 10], face: [0, -6, 24], box: [-58, -46, 116, 86], handheld: true },
    scissors:  { grip: [0, 36], face: [10, -18, 16], box: [-48, -80, 96, 140], handheld: true },
    umbrella:  { grip: [0, 52], face: [0, -18, 26], box: [-78, -78, 156, 160], handheld: true },
    bucket:    { grip: [0, -58], face: [0, -8, 24], box: [-52, -72, 104, 108], handheld: true },
    chair:     { grip: [0, -108], face: [0, -78, 20], box: [-52, -128, 104, 160], handheld: false },
    lamp:      { grip: [0, -28], face: [0, -78, 22], box: [-48, -128, 96, 150], handheld: false },
    calendar:  { grip: [0, -62], face: [0, -8, 24], box: [-52, -78, 104, 112], handheld: true },
    drum:      { grip: [42, -8], face: [0, -6, 24], box: [-58, -42, 116, 78], handheld: true },
    guitar:    { grip: [0, 18], face: [0, 22, 20], box: [-50, -134, 100, 200], handheld: true },
    teapot:    { grip: [52, -8], face: [-4, -8, 22], box: [-62, -62, 130, 92], handheld: true },
    basket:    { grip: [0, -52], face: [0, -8, 22], box: [-58, -68, 116, 96], handheld: true },
    bed:       { grip: [-70, -18], face: [28, -22, 20], box: [-110, -62, 220, 86], handheld: false },
    fridge:    { grip: [38, -40], face: [0, -108, 26], box: [-52, -148, 104, 176], handheld: false },
    door:      { grip: [28, -70], face: [0, -88, 24], box: [-48, -168, 96, 176], handheld: false },
    paper:     { grip: [0, 8], face: [0, -4, 18], box: [-46, -58, 92, 116], handheld: true },
    table:     { grip: [0, -70], face: [0, -48, 18], box: [-86, -78, 172, 96], handheld: false },
    window:    { grip: [0, -8], face: [0, -18, 20], box: [-52, -72, 104, 120], handheld: false },
    pen:       { grip: [0, 18], face: [0, -8, 12], box: [-14, -78, 28, 120], handheld: true },
    button:    { grip: [0, 8], face: [0, -4, 16], box: [-36, -36, 72, 72], handheld: true },
    stamp:     { grip: [0, -36], face: [0, 12, 16], box: [-38, -72, 76, 108], handheld: true },
    folder:    { grip: [0, 6], face: [0, -4, 20], box: [-58, -44, 116, 84], handheld: true },
    safe:      { grip: [28, -8], face: [0, -18, 22], box: [-52, -58, 104, 96], handheld: false },
    bag:       { grip: [0, -48], face: [0, 4, 20], box: [-46, -62, 92, 100], handheld: true },
    elevator:  { grip: [0, -20], face: [0, -48, 22], box: [-58, -148, 116, 176], handheld: false },
    car:       { grip: [-8, -8], face: [18, -28, 16], box: [-88, -52, 176, 78], handheld: false },
    pillow:    { grip: [0, 4], face: [0, -2, 20], box: [-66, -32, 132, 60], handheld: true },
    gavel:     { grip: [8, 28], face: [0, -28, 14], box: [-48, -52, 96, 110], handheld: true },
    sock:      { grip: [0, -28], face: [8, 8, 14], box: [-28, -58, 62, 92], handheld: true },
    pot:       { grip: [48, -4], face: [0, -4, 20], box: [-58, -48, 116, 78], handheld: true },
    bread:     { grip: [0, 6], face: [0, -4, 18], box: [-58, -32, 116, 52], handheld: true },
    plate:     { grip: [0, 4], face: [0, 0, 18], box: [-52, -22, 104, 40], handheld: true },
    knife:     { grip: [-32, 0], face: [10, 0, 12], box: [-56, -18, 128, 36], handheld: true },
    spoon:     { grip: [0, 28], face: [0, -28, 12], box: [-26, -48, 52, 108], handheld: true },
    camera:    { grip: [0, 8], face: [0, -4, 16], box: [-52, -36, 104, 68], handheld: true },
    flashlight:{ grip: [0, 16], face: [0, -18, 12], box: [-22, -62, 44, 108], handheld: true },
    whistle:   { grip: [-22, 0], face: [10, 0, 12], box: [-48, -28, 96, 52], handheld: true },
    flag:      { grip: [0, 28], face: [18, -28, 14], box: [-18, -78, 78, 130], handheld: true },
    ball:      { grip: [0, 0], face: [0, 0, 16], box: [-32, -32, 64, 64], handheld: true },
    laptop:    { grip: [0, 18], face: [0, -28, 18], box: [-62, -62, 124, 92], handheld: true },
    remote:    { grip: [0, 16], face: [0, -8, 14], box: [-22, -52, 44, 96], handheld: true },
    drill:     { grip: [-8, 18], face: [8, -8, 14], box: [-48, -42, 118, 88], handheld: true },
    broom:     { grip: [0, 8], face: [0, -48, 14], box: [-36, -118, 72, 168], handheld: true },
    briefcase: { grip: [0, -42], face: [0, -4, 18], box: [-58, -52, 116, 88], handheld: true },
    map:       { grip: [0, 8], face: [0, -4, 18], box: [-62, -42, 124, 84], handheld: true },
    bell:      { grip: [0, -28], face: [0, 4, 14], box: [-28, -48, 56, 78], handheld: true },
    medal:     { grip: [0, -22], face: [0, 8, 12], box: [-22, -42, 44, 78], handheld: true },
    radio:     { grip: [0, 10], face: [0, -6, 16], box: [-42, -38, 84, 72], handheld: true },
    headphones:{ grip: [0, 8], face: [0, -8, 14], box: [-40, -42, 80, 78], handheld: true },
    armchair:  { grip: [0, -70], face: [0, -48, 18], box: [-62, -108, 124, 128], handheld: false },
    hammer:    { grip: [0, 36], face: [10, -22, 14], box: [-36, -62, 96, 128], handheld: true },
    binoculars:{ grip: [0, 10], face: [0, -4, 14], box: [-40, -28, 80, 52], handheld: true },
    blanket:   { grip: [0, 4], face: [0, -2, 16], box: [-58, -28, 116, 52], handheld: true },
    oilcan:    { grip: [22, 8], face: [-4, -4, 14], box: [-36, -48, 92, 78], handheld: true },
    kask:      { grip: [0, 8], face: [0, -6, 16], box: [-40, -42, 80, 70], handheld: true },
    shelf:     { grip: [0, -20], face: [0, -28, 16], box: [-62, -78, 124, 96], handheld: false },
  };

  function rr(c, x, y, w, h, r) {
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, r);
    else c.rect(x, y, w, h);
  }
  function ell(c, x, y, rx, ry, rot = 0) {
    c.beginPath();
    c.ellipse(x, y, Math.max(.2, rx), Math.max(.2, ry), rot, 0, TAU0);
  }
  function paint(c, fill, lw, ink) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (lw > 0) {
      c.lineWidth = lw;
      c.strokeStyle = ink;
      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.stroke();
    }
  }
  function box(c, x, y, w, h, fill, r, lw, ink) { rr(c, x, y, w, h, r); paint(c, fill, lw, ink); }
  function oval(c, x, y, rx, ry, fill, lw, ink, rot = 0) { ell(c, x, y, rx, ry, rot); paint(c, fill, lw, ink); }
  function poly(c, pts, fill, lw, ink) {
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
    paint(c, fill, lw, ink);
  }
  function stroke(c, x1, y1, x2, y2, lw, col) {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
    c.lineWidth = lw; c.strokeStyle = col; c.lineCap = 'round'; c.stroke();
  }
  function cel(c, pathFn, box4, amt) {
    c.save(); pathFn(); c.clip();
    c.fillStyle = `rgba(28,10,36,${amt})`;
    c.fillRect(box4[0] + box4[2] * .52, box4[1] - 2, box4[2] * .55, box4[3] + 4);
    c.restore();
  }
  function gloss(c, x, y, rx, ry, rot = -.4) {
    ell(c, x, y, rx, ry, rot);
    c.fillStyle = 'rgba(255,255,255,.38)';
    c.fill();
  }
  function shadow(c, w, y = 6) {
    ell(c, 0, y, w * .46, Math.max(5, w * .08));
    c.fillStyle = 'rgba(40,20,30,.22)';
    c.fill();
  }

  function drawFace(c, x, y, r, expr, o, ink) {
    const e = expr || 'angry';
    const look = o.look || [0, 0];
    const blink = clamp0(o.blink || 0);
    c.save();
    c.translate(x, y);
    const eyeY = -r * .12, eyeX = r * .38, er = r * .22;
    for (const side of [-1, 1]) {
      const ex = side * eyeX, ey = eyeY;
      c.lineWidth = Math.max(2.2, r * .08);
      c.strokeStyle = ink;
      c.lineCap = 'round';
      if (e === 'happy' || e === 'joy') {
        c.beginPath(); c.arc(ex, ey + er * .2, er * .85, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
        continue;
      }
      if (e === 'sleepy') {
        stroke(c, ex - er, ey, ex + er, ey, Math.max(2.2, r * .08), ink);
        continue;
      }
      const wide = e === 'shock' || e === 'surprise' ? 1.25 : 1;
      oval(c, ex, ey, er * wide, er * wide * (1 - blink * .9), '#fff', Math.max(2, r * .07), ink);
      const px = ex + look[0] * er * .4, py = ey + look[1] * er * .4;
      oval(c, px, py, er * .42, er * .42, ink, 0, ink);
      oval(c, px - er * .12, py - er * .12, er * .12, er * .12, '#fff', 0, ink);
    }
    const browY = eyeY - r * .38;
    c.lineWidth = Math.max(2.4, r * .09);
    c.strokeStyle = ink;
    for (const side of [-1, 1]) {
      const slope = e === 'angry' || e === 'rebel' ? side * .55 : e === 'sad' ? -side * .4 : e === 'shock' ? -side * .15 : side * .08;
      c.save(); c.translate(side * eyeX, browY); c.rotate(slope);
      c.beginPath(); c.moveTo(-r * .22, 0); c.quadraticCurveTo(0, -r * .08, r * .22, 0); c.stroke();
      c.restore();
    }
    const my = r * .38;
    c.lineWidth = Math.max(2.4, r * .09);
    if (e === 'happy' || e === 'joy') { c.beginPath(); c.arc(0, my - r * .18, r * .28, .4, Math.PI - .4); c.stroke(); }
    else if (e === 'shock' || e === 'surprise') oval(c, 0, my, r * .16, r * .2, '#5a1e24', Math.max(2, r * .07), ink);
    else if (e === 'sad') { c.beginPath(); c.arc(0, my + r * .22, r * .24, Math.PI + .5, -.5); c.stroke(); }
    else if (e === 'smug') { c.beginPath(); c.moveTo(-r * .22, my); c.quadraticCurveTo(r * .05, my + r * .12, r * .28, my - r * .1); c.stroke(); }
    else if (e === 'sleepy') stroke(c, -r * .16, my, r * .16, my, Math.max(2.2, r * .08), ink);
    else { c.beginPath(); c.arc(0, my + r * .2, r * .26, Math.PI + .45, -.45); c.stroke(); }
    if (e === 'rebel' || e === 'angry') {
      c.fillStyle = 'rgba(240,90,80,.28)';
      ell(c, -r * .55, r * .12, r * .16, r * .1); c.fill();
      ell(c, r * .55, r * .12, r * .16, r * .1); c.fill();
    }
    c.restore();
  }

  function maybeFace(c, id, o, ink) {
    if (!o.face || !FACEABLE.has(id)) return;
    const f = META[id].face;
    const expr = typeof o.face === 'string' ? o.face : (o.expression || 'angry');
    drawFace(c, f[0], f[1], f[2] * (o.faceScale || 1), expr, o, ink);
  }

  const draw = {
    phone(c, o, ink, lw, shade) {
      const col = o.color || '#2b3344', acc = o.accent || '#7ad0ff';
      const body = () => rr(c, -32, -70, 64, 128, 12);
      box(c, -32, -70, 64, 128, col, 12, lw, ink);
      cel(c, body, [-32, -70, 64, 128], shade);
      box(c, -24, -54, 48, 88, o.screen === false ? '#1a1f2a' : acc, 6, lw * .7, ink);
      if (o.screen !== false) {
        box(c, -18, -46, 22, 8, '#fff8', 2, 0, ink);
        box(c, -18, -32, 36, 6, '#ffffffaa', 2, 0, ink);
        box(c, -18, -20, 28, 6, '#ffffff88', 2, 0, ink);
      }
      oval(c, 0, -62, 5, 3, '#111', lw * .4, ink);
      oval(c, 0, 46, 8, 8, '#d9dee8', lw * .55, ink);
      if (o.crack) {
        stroke(c, -10, -40, 8, -8, 2.2, '#e8f6ff');
        stroke(c, 8, -8, -4, 18, 2.2, '#e8f6ff');
      }
      gloss(c, -14, -58, 10, 4);
    },
    charger(c, o, ink, lw, shade) {
      const col = o.color || '#f2f0ea', acc = o.accent || '#3a3a44';
      const body = () => rr(c, -28, -28, 56, 48, 8);
      box(c, -28, -28, 56, 48, col, 8, lw, ink);
      cel(c, body, [-28, -28, 56, 48], shade);
      box(c, -10, -40, 8, 14, acc, 2, lw * .55, ink);
      box(c, 4, -40, 8, 14, acc, 2, lw * .55, ink);
      const cable = o.cable ?? 1;
      c.beginPath();
      c.moveTo(28, 4);
      c.bezierCurveTo(48, 4, 52 + 20 * cable, 18, 62 + 18 * cable, 8);
      c.lineWidth = 6; c.strokeStyle = ink; c.stroke();
      c.beginPath();
      c.moveTo(28, 4);
      c.bezierCurveTo(48, 4, 52 + 20 * cable, 18, 62 + 18 * cable, 8);
      c.lineWidth = 3.2; c.strokeStyle = acc; c.stroke();
      box(c, 70 + 16 * cable, 0, 18, 14, '#d8dbe2', 3, lw * .6, ink);
      gloss(c, -12, -16, 10, 4);
    },
    slipper(c, o, ink, lw, shade) {
      const col = o.color || '#e07a4a', acc = o.accent || '#f3d2b0';
      const pair = o.pair !== false;
      function one(dx, dy, flip) {
        c.save(); c.translate(dx, dy); c.scale(flip, 1);
        const sole = () => {
          c.beginPath();
          c.moveTo(-40, 10);
          c.quadraticCurveTo(-48, 18, -28, 22);
          c.quadraticCurveTo(8, 26, 42, 18);
          c.quadraticCurveTo(54, 12, 46, 4);
          c.quadraticCurveTo(20, 10, -40, 10);
          c.closePath();
        };
        sole(); paint(c, '#5a3324', lw, ink);
        const upper = () => {
          c.beginPath();
          c.moveTo(-38, 8);
          c.quadraticCurveTo(-46, -6, -22, -16);
          c.quadraticCurveTo(4, -24, 28, -14);
          c.quadraticCurveTo(48, -4, 44, 8);
          c.quadraticCurveTo(10, 14, -38, 8);
          c.closePath();
        };
        upper(); paint(c, col, lw, ink);
        cel(c, upper, [-46, -24, 96, 40], shade);
        c.beginPath();
        c.moveTo(-8, -16);
        c.quadraticCurveTo(10, -28, 30, -14);
        c.quadraticCurveTo(18, -8, -4, -10);
        c.closePath();
        paint(c, acc, lw * .7, ink);
        oval(c, -18, -4, 10, 7, '#c45a32', lw * .45, ink);
        gloss(c, -8, -12, 12, 4);
        c.restore();
      }
      if (pair) { one(-36, 10, 1); one(38, -8, -1); }
      else one(0, 0, 1);
    },
    suitcase(c, o, ink, lw, shade) {
      const col = o.color || '#c4533a', acc = o.accent || '#f0c14a';
      const open = clamp0(o.open || 0);
      const body = () => rr(c, -70, -48, 140, 96, 12);
      box(c, -70, -48, 140, 96, col, 12, lw, ink);
      cel(c, body, [-70, -48, 140, 96], shade);
      box(c, -70, -8, 140, 10, acc, 2, lw * .55, ink);
      box(c, -18, -78, 36, 32, acc, 8, lw, ink);
      box(c, -10, -70, 20, 16, col, 4, 0, ink);
      oval(c, -48, 52, 8, 8, '#2a2a32', lw * .5, ink);
      oval(c, 48, 52, 8, 8, '#2a2a32', lw * .5, ink);
      if (open > 0) {
        c.save(); c.translate(0, -48); c.rotate(-open * 1.1);
        box(c, -70, -70, 140, 70, '#a33d2c', 10, lw, ink);
        c.restore();
      }
      gloss(c, -40, -32, 16, 6);
    },
    cash(c, o, ink, lw, shade) {
      const n = Math.max(5, Math.min(9, o.bills ?? 7));
      const col = o.color || '#86d47a', acc = o.accent || '#f3f7d2';
      for (let i = 0; i < n; i++) {
        const y = 14 - i * 5.2;
        box(c, -54 + (i % 2) * 3, y - 8, 108, 12, i === n - 1 ? col : '#63b56a', 2, lw * .55, ink);
      }
      const topY = 14 - (n - 1) * 5.2;
      box(c, -54, topY - 10, 108, 18, col, 2, lw * .7, ink);
      cel(c, () => rr(c, -54, topY - 10, 108, 18, 2), [-54, topY - 10, 108, 18], shade);
      oval(c, 0, topY - 1, 14, 7, acc, lw * .45, ink);
      stroke(c, -40, topY - 1, -22, topY - 1, 2, '#3f7d45');
      stroke(c, 22, topY - 1, 40, topY - 1, 2, '#3f7d45');
      box(c, -12, topY - 16, 24, 16 + n * 5.2, '#f0d36a', 2, lw * .6, ink);
    },
    pouch(c, o, ink, lw, shade) {
      const col = o.color || '#c9a15a', acc = o.accent || '#8a5a28';
      const body = () => { c.beginPath(); c.moveTo(-40, -8); c.quadraticCurveTo(-48, 28, 0, 32); c.quadraticCurveTo(48, 28, 40, -8); c.quadraticCurveTo(20, -28, 0, -22); c.quadraticCurveTo(-20, -28, -40, -8); c.closePath(); };
      body(); paint(c, col, lw, ink);
      cel(c, body, [-48, -28, 96, 62], shade);
      const open = clamp0(o.open || 0);
      oval(c, 0, -28 - open * 6, 22 + open * 6, 10, acc, lw * .7, ink);
      stroke(c, -16, -34, 16, -34, 5, acc);
      gloss(c, -16, -4, 10, 5);
    },
    coin(c, o, ink, lw, shade) {
      const spin = o.spin ?? 1;
      const col = o.color || '#f0c43a', acc = o.accent || '#ffe58a';
      c.save(); c.scale(Math.max(.18, Math.abs(spin)), 1);
      oval(c, 0, 0, 24, 24, col, lw, ink);
      cel(c, () => ell(c, 0, 0, 24, 24), [-24, -24, 48, 48], shade);
      oval(c, 0, 0, 16, 16, acc, lw * .55, ink);
      poly(c, [[0, -9], [3, -2], [10, -2], [4, 2], [6, 9], [0, 5], [-6, 9], [-4, 2], [-10, -2], [-3, -2]], '#e0a020', lw * .4, ink);
      gloss(c, -8, -8, 6, 3);
      c.restore();
    },
    clock(c, o, ink, lw, shade) {
      const col = o.color || '#f4efe4', acc = o.accent || '#d94b4b';
      c.beginPath(); c.arc(-22, -42, 12, Math.PI, 0); c.closePath(); paint(c, acc, lw, ink);
      c.beginPath(); c.arc(22, -42, 12, Math.PI, 0); c.closePath(); paint(c, acc, lw, ink);
      stroke(c, 0, -50, 0, -58, 4, acc);
      oval(c, 0, -60, 5, 5, acc, lw * .5, ink);
      const body = () => ell(c, 0, -6, 40, 40);
      oval(c, 0, -6, 40, 40, col, lw, ink);
      cel(c, body, [-40, -46, 80, 80], shade);
      oval(c, 0, -6, 30, 30, '#fffdf6', lw * .6, ink);
      if (!o.face) {
        const h = o.hours ?? 10, m = o.minutes ?? 10;
        const ha = (h % 12 + m / 60) / 12 * TAU0 - Math.PI / 2;
        const ma = m / 60 * TAU0 - Math.PI / 2;
        stroke(c, 0, -6, Math.cos(ha) * 14, -6 + Math.sin(ha) * 14, 4.2, ink);
        stroke(c, 0, -6, Math.cos(ma) * 22, -6 + Math.sin(ma) * 22, 3, acc);
        oval(c, 0, -6, 3.5, 3.5, ink, 0, ink);
      }
      box(c, -12, 32, 8, 12, acc, 2, lw * .5, ink);
      box(c, 4, 32, 8, 12, acc, 2, lw * .5, ink);
    },
    newspaper(c, o, ink, lw, shade) {
      const col = o.color || '#f4efe3', acc = o.accent || '#2b3344';
      const folded = o.folded ?? .45;
      poly(c, [[-64, -40], [8, -48], [66, -36], [60, 40], [-58, 36]], col, lw, ink);
      cel(c, () => { c.beginPath(); c.moveTo(-64, -40); c.lineTo(66, -36); c.lineTo(60, 40); c.lineTo(-58, 36); c.closePath(); }, [-64, -48, 130, 88], shade);
      stroke(c, 6, -46, 2, 38, 3, '#cfc6b4');
      box(c, -54, -32, 48, 10, acc, 1, 0, ink);
      for (let i = 0; i < 4; i++) stroke(c, -52, -12 + i * 10, -8, -14 + i * 10, 2.2, '#8a8478');
      for (let i = 0; i < 4; i++) stroke(c, 16, -10 + i * 10, 50, -8 + i * 10, 2.2, '#8a8478');
      if (folded > 0) poly(c, [[66, -36], [66 - 26 * folded, -40], [60, -36 + 22 * folded]], '#e6dece', lw * .55, ink);
    },
    letter(c, o, ink, lw, shade) {
      const col = o.color || '#f7f1e2', acc = o.accent || '#c4533a';
      const body = () => rr(c, -56, -34, 112, 68, 4);
      box(c, -56, -34, 112, 68, col, 4, lw, ink);
      cel(c, body, [-56, -34, 112, 68], shade);
      const open = clamp0(o.open || 0);
      if (o.sealed !== false && open < .2) {
        poly(c, [[-56, -34], [0, 6], [56, -34]], '#efe6d2', lw * .7, ink);
        oval(c, 0, 4, 10, 10, acc, lw * .55, ink);
      } else {
        c.save(); c.translate(0, -34); c.rotate(-open * 1.2);
        poly(c, [[-56, 0], [0, -32], [56, 0]], '#efe6d2', lw * .7, ink);
        c.restore();
        box(c, -40, -18, 80, 40, '#fffdf8', 2, lw * .45, ink);
      }
    },
    key(c, o, ink, lw, shade) {
      const col = o.color || '#f0c43a', acc = o.accent || '#c9a227';
      const bow = () => ell(c, -30, 0, 20, 20);
      oval(c, -30, 0, 20, 20, col, lw, ink);
      cel(c, bow, [-50, -20, 40, 40], shade);
      oval(c, -30, 0, 9, 9, '#fff6d0', lw * .6, ink);
      oval(c, -30, 0, 4.5, 4.5, '#efe6c4', lw * .4, ink);
      box(c, -12, -7, 18, 14, acc, 3, lw * .7, ink);
      const shaft = () => rr(c, 4, -6, 52, 12, 3);
      box(c, 4, -6, 52, 12, col, 3, lw, ink);
      cel(c, shaft, [4, -6, 52, 12], shade);
      poly(c, [[44, 6], [44, 22], [56, 22], [56, 6]], col, lw * .75, ink);
      poly(c, [[26, 6], [26, 18], [38, 18], [38, 6]], col, lw * .75, ink);
      gloss(c, -38, -8, 7, 3.5);
    },
    pan(c, o, ink, lw, shade) {
      const col = o.color || '#4a5564', acc = o.accent || '#2b3344';
      const body = () => ell(c, -10, 0, 48, 22);
      oval(c, -10, 4, 48, 18, acc, lw, ink);
      oval(c, -10, 0, 48, 22, col, lw, ink);
      cel(c, body, [-58, -22, 96, 44], shade);
      oval(c, -10, -2, 36, 14, '#6b7686', lw * .5, ink);
      box(c, 36, -8, 62, 16, '#c9a15a', 6, lw, ink);
      if ((o.fill ?? 0) > 0) oval(c, -10, -2, 28 * o.fill, 10 * o.fill, o.accent || '#e8b84a', 0, ink);
      gloss(c, -28, -8, 12, 4);
    },
    lid(c, o, ink, lw, shade) {
      const col = o.color || '#c0c6d0', acc = o.accent || '#8b93a0';
      const tilt = o.lidTilt ?? 0;
      c.save(); c.rotate(tilt);
      const body = () => ell(c, 0, 4, 46, 16);
      oval(c, 0, 8, 46, 14, acc, lw, ink);
      oval(c, 0, 2, 46, 16, col, lw, ink);
      cel(c, body, [-46, -14, 92, 32], shade);
      oval(c, 0, -12, 10, 8, acc, lw * .7, ink);
      gloss(c, -16, -2, 12, 4);
      c.restore();
    },
    cup(c, o, ink, lw, shade) {
      const col = o.color || '#f2f0ea', acc = o.accent || '#d94b4b';
      const fill = clamp0(o.fill ?? o.liquid ?? .55);
      const handle = () => {
        c.beginPath();
        c.moveTo(28, -34);
        c.bezierCurveTo(62, -36, 68, -8, 62, 8);
        c.bezierCurveTo(56, 24, 30, 22, 28, 8);
        c.bezierCurveTo(42, 10, 48, 4, 48, -8);
        c.bezierCurveTo(48, -22, 40, -24, 28, -22);
        c.closePath();
      };
      handle(); paint(c, col, lw, ink);
      cel(c, handle, [28, -36, 42, 60], shade);
      const body = () => rr(c, -32, -48, 64, 62, 8);
      box(c, -32, -48, 64, 62, col, 8, lw, ink);
      cel(c, body, [-32, -48, 64, 62], shade);
      oval(c, 0, -48, 32, 10, '#fff', lw * .6, ink);
      if (fill > 0) {
        c.save(); body(); c.clip();
        c.fillStyle = acc; c.fillRect(-32, 14 - fill * 50, 64, 60);
        c.restore();
        oval(c, 0, 14 - fill * 50, 28, 7, acc, 0, ink);
      }
      gloss(c, -16, -28, 8, 14, 0);
    },
    pizza(c, o, ink, lw, shade) {
      const col = o.color || '#efd7a0', acc = o.accent || '#c4533a';
      const open = clamp0(o.open ?? .18);
      box(c, -70, -8, 140, 42, '#d7b57a', 5, lw, ink);
      if (open > 0) {
        oval(c, 0, 6, 46, 16, '#f0c43a', lw * .5, ink);
        oval(c, -14, 4, 6, 5, acc, 0, ink);
        oval(c, 12, 8, 5, 4, '#6fbf73', 0, ink);
      }
      c.save(); c.translate(0, -8); c.rotate(-open * .9);
      const lid = () => rr(c, -70, -36, 140, 36, 5);
      box(c, -70, -36, 140, 36, col, 5, lw, ink);
      cel(c, lid, [-70, -36, 140, 36], shade);
      box(c, -70, -18, 140, 8, acc, 0, 0, ink);
      oval(c, 0, -22, 16, 8, '#f0c43a', lw * .4, ink);
      oval(c, -6, -23, 3, 2.4, acc, 0, ink);
      oval(c, 7, -20, 2.6, 2.2, '#6fbf73', 0, ink);
      c.restore();
    },
    mic(c, o, ink, lw, shade) {
      const col = o.color || '#2b3344', acc = o.accent || '#c0c6d0';
      box(c, -10, -8, 20, 62, col, 6, lw, ink);
      const head = () => ell(c, 0, -32, 22, 28);
      oval(c, 0, -32, 22, 28, acc, lw, ink);
      cel(c, head, [-22, -60, 44, 56], shade);
      for (let i = -2; i <= 2; i++) stroke(c, -14, -32 + i * 7, 14, -32 + i * 7, 2, ink);
      oval(c, 0, 56, 12, 6, col, lw * .6, ink);
      gloss(c, -8, -44, 6, 8);
    },
    magnifier(c, o, ink, lw, shade) {
      const col = o.color || '#c9a15a', acc = o.accent || '#9ad7f2';
      box(c, 10, 10, 18, 68, col, 6, lw, ink);
      box(c, 4, 2, 22, 16, col, 4, lw * .7, ink);
      const lens = () => ell(c, -8, -22, 34, 34);
      oval(c, -8, -22, 34, 34, acc, lw + 1, ink);
      cel(c, lens, [-42, -56, 68, 68], shade * .6);
      oval(c, -8, -22, 24, 24, '#d8f4ffaa', lw * .45, ink);
      gloss(c, -20, -34, 8, 5);
    },
    book(c, o, ink, lw, shade) {
      const col = o.color || '#3d6cb3', acc = o.accent || '#f3efe4';
      const open = clamp0(o.open || 0);
      if (open < .15) {
        box(c, -42, -34, 92, 68, '#efe6d2', 3, lw, ink);
        const body = () => rr(c, -50, -38, 88, 72, 4);
        box(c, -50, -38, 88, 72, col, 4, lw, ink);
        cel(c, body, [-50, -38, 88, 72], shade);
        box(c, -50, -38, 14, 72, '#2b4e86', 2, lw * .55, ink);
        box(c, -26, -16, 46, 8, acc, 2, 0, ink);
        for (let i = 0; i < 4; i++) stroke(c, 40, -28 + i * 14, 48, -28 + i * 14, 1.6, '#cfc6b4');
        gloss(c, -22, -26, 12, 4);
      } else {
        poly(c, [[0, -30], [-58, -18], [-58, 34], [0, 22]], acc, lw, ink);
        poly(c, [[0, -30], [58, -18], [58, 34], [0, 22]], '#fffdf6', lw, ink);
        stroke(c, 0, -30, 0, 22, lw, ink);
      }
    },
    scissors(c, o, ink, lw, shade) {
      const col = o.color || '#d5dbe4', acc = o.accent || '#d94b4b';
      const blade = o.blade ?? o.open ?? .28;
      function half(sign) {
        c.save(); c.rotate(sign * blade);
        poly(c, [
          [sign * 1, 6], [sign * 7, -8], [sign * 12, -64], [sign * 5, -76],
          [sign * -1, -68], [sign * -4, -8], [sign * -2, 6],
        ], col, lw, ink);
        stroke(c, sign * 3, -12, sign * 6, -64, 2.2, '#eef3f8');
        box(c, sign * 6 - 5, 8, 12, 18, acc, 3, lw * .55, ink);
        c.beginPath();
        c.ellipse(sign * 22, 40, 15, 17, sign * .35, 0, TAU0);
        paint(c, acc, lw, ink);
        c.beginPath();
        c.ellipse(sign * 22, 40, 7.5, 9, sign * .35, 0, TAU0);
        paint(c, '#f4efe4', lw * .55, ink);
        c.restore();
      }
      half(-1); half(1);
      oval(c, 0, 6, 7, 7, '#f0c43a', lw * .6, ink);
      oval(c, 0, 6, 2.6, 2.6, ink, 0, ink);
    },
    umbrella(c, o, ink, lw, shade) {
      const col = o.color || '#d94b4b', acc = o.accent || '#f3efe4';
      const open = o.open ?? 1;
      stroke(c, 0, -18, 0, 62, 6, ink);
      c.beginPath(); c.moveTo(0, 62); c.quadraticCurveTo(0, 82, 16, 78);
      c.lineWidth = 6; c.strokeStyle = ink; c.stroke();
      if (open > .2) {
        const canopy = () => {
          c.beginPath();
          c.moveTo(-72 * open, -6);
          c.quadraticCurveTo(-36 * open, -70 * open, 0, -74 * open);
          c.quadraticCurveTo(36 * open, -70 * open, 72 * open, -6);
          c.quadraticCurveTo(48 * open, 8, 24 * open, -4);
          c.quadraticCurveTo(0, 10, -24 * open, -4);
          c.quadraticCurveTo(-48 * open, 8, -72 * open, -6);
          c.closePath();
        };
        canopy(); paint(c, col, lw, ink);
        cel(c, canopy, [-72, -74, 144, 84], shade);
        stroke(c, 0, -74 * open, 0, -6, 3, acc);
        stroke(c, -36 * open, -40 * open, -24 * open, -4, 2.4, acc);
        stroke(c, 36 * open, -40 * open, 24 * open, -4, 2.4, acc);
      } else {
        box(c, -8, -48, 16, 70, col, 6, lw, ink);
      }
    },
    bucket(c, o, ink, lw, shade) {
      const col = o.color || '#5aa0c9', acc = o.accent || '#d8f0ff';
      const fill = clamp0(o.fill ?? o.liquid ?? 0);
      c.beginPath(); c.moveTo(-38, -34); c.quadraticCurveTo(0, -78, 38, -34); c.lineWidth = lw + 1; c.strokeStyle = ink; c.stroke();
      c.beginPath(); c.moveTo(-38, -34); c.quadraticCurveTo(0, -74, 38, -34); c.lineWidth = 4; c.strokeStyle = '#d8eef8'; c.stroke();
      const body = () => { c.beginPath(); c.moveTo(-40, -36); c.lineTo(-32, 32); c.lineTo(32, 32); c.lineTo(40, -36); c.closePath(); };
      body(); paint(c, col, lw, ink);
      cel(c, body, [-40, -36, 80, 68], shade);
      oval(c, 0, -36, 40, 10, acc, lw * .6, ink);
      if (fill > 0) {
        c.save(); body(); c.clip();
        c.fillStyle = '#4aa3d8'; c.fillRect(-40, 32 - fill * 56, 80, 60);
        c.restore();
      }
    },
    chair(c, o, ink, lw, shade) {
      const col = o.color || '#d09245', acc = o.accent || '#8a5424';
      box(c, -36, -118, 12, 78, acc, 3, lw, ink);
      box(c, 24, -118, 12, 78, acc, 3, lw, ink);
      box(c, -40, -124, 80, 16, col, 4, lw, ink);
      box(c, -34, -100, 68, 12, col, 3, lw * .7, ink);
      box(c, -34, -78, 68, 12, col, 3, lw * .7, ink);
      const seat = () => rr(c, -46, -42, 92, 18, 4);
      box(c, -46, -42, 92, 18, col, 4, lw, ink);
      cel(c, seat, [-46, -42, 92, 18], shade);
      box(c, -40, -24, 12, 52, acc, 3, lw, ink);
      box(c, 28, -24, 12, 52, acc, 3, lw, ink);
    },
    lamp(c, o, ink, lw, shade) {
      const col = o.color || '#f0c43a', acc = o.accent || '#5a4632';
      const on = o.on !== false && o.glow !== false;
      box(c, -28, 18, 56, 12, acc, 4, lw, ink);
      box(c, -6, -48, 12, 68, acc, 3, lw, ink);
      const shadeP = () => { c.beginPath(); c.moveTo(-36, -48); c.lineTo(-22, -92); c.lineTo(22, -92); c.lineTo(36, -48); c.closePath(); };
      shadeP(); paint(c, col, lw, ink);
      cel(c, shadeP, [-36, -92, 72, 44], shade);
      if (on) {
        c.save(); c.globalAlpha = .35;
        oval(c, 0, -20, 40, 18, '#ffe58a', 0, ink);
        c.restore();
      }
    },
    calendar(c, o, ink, lw, shade) {
      const col = o.color || '#f7f1e2', acc = o.accent || '#d94b4b';
      const day = o.day ?? 17;
      oval(c, -22, -62, 6, 8, '#8b93a0', lw * .5, ink);
      oval(c, 22, -62, 6, 8, '#8b93a0', lw * .5, ink);
      const body = () => rr(c, -46, -54, 92, 86, 6);
      box(c, -46, -54, 92, 86, col, 6, lw, ink);
      cel(c, body, [-46, -54, 92, 86], shade);
      box(c, -46, -54, 92, 22, acc, 6, lw * .6, ink);
      if (!o.face) {
        c.fillStyle = ink;
        c.font = '700 28px Poppins, sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(String(day), 0, 6);
      }
    },
    drum(c, o, ink, lw, shade) {
      const col = o.color || '#d94b4b', acc = o.accent || '#f3efe4';
      const body = () => rr(c, -50, -18, 100, 40, 8);
      box(c, -50, -18, 100, 40, col, 8, lw, ink);
      cel(c, body, [-50, -18, 100, 40], shade);
      oval(c, 0, -18, 50, 16, acc, lw, ink);
      oval(c, 0, 22, 50, 12, '#b33d32', lw * .6, ink);
      stroke(c, -28, -40, -8, -18, 4, '#c9a15a');
      stroke(c, 30, -42, 10, -18, 4, '#c9a15a');
    },
    guitar(c, o, ink, lw, shade) {
      const col = o.color || '#d0893a', acc = o.accent || '#5a3324';
      box(c, -7, -112, 14, 78, acc, 3, lw, ink);
      poly(c, [[-16, -112], [-20, -128], [-8, -124], [0, -132], [8, -124], [20, -128], [16, -112]], acc, lw, ink);
      const body = () => {
        c.beginPath();
        c.moveTo(0, -36);
        c.bezierCurveTo(34, -34, 40, -8, 28, 8);
        c.bezierCurveTo(46, 18, 48, 52, 0, 62);
        c.bezierCurveTo(-48, 52, -46, 18, -28, 8);
        c.bezierCurveTo(-40, -8, -34, -34, 0, -36);
        c.closePath();
      };
      body(); paint(c, col, lw, ink);
      cel(c, body, [-48, -36, 96, 98], shade);
      oval(c, 0, 10, 13, 13, '#2a1a12', lw * .55, ink);
      box(c, -16, 40, 32, 8, acc, 2, lw * .45, ink);
      for (let i = -2; i <= 2; i++) stroke(c, i * 2.4, -112, i * 2.4, 40, 1.2, '#efe6d2');
    },
    teapot(c, o, ink, lw, shade) {
      const col = o.color || '#e8e2d4', acc = o.accent || '#d94b4b';
      c.beginPath(); c.arc(46, -6, 20, -1.2, 1.2); c.lineWidth = lw + 3; c.strokeStyle = ink; c.stroke();
      c.beginPath(); c.arc(46, -6, 20, -1.2, 1.2); c.lineWidth = lw; c.strokeStyle = col; c.stroke();
      const body = () => ell(c, -4, 0, 42, 32);
      oval(c, -4, 0, 42, 32, col, lw, ink);
      cel(c, body, [-46, -32, 84, 64], shade);
      poly(c, [[-40, -8], [-62, -18], [-58, -4], [-38, 4]], col, lw * .7, ink);
      oval(c, -4, -30, 16, 8, acc, lw * .6, ink);
      oval(c, -4, -40, 6, 6, acc, lw * .5, ink);
      if (o.steam !== false) {
        c.beginPath(); c.moveTo(-8, -48); c.quadraticCurveTo(-16, -62, -6, -74);
        c.lineWidth = 3; c.strokeStyle = '#ffffffaa'; c.stroke();
      }
      gloss(c, -20, -10, 10, 6);
    },
    basket(c, o, ink, lw, shade) {
      const col = o.color || '#d2a15a', acc = o.accent || '#a87432';
      c.beginPath(); c.arc(0, -28, 36, Math.PI, 0); c.lineWidth = lw + 1; c.strokeStyle = ink; c.stroke();
      const body = () => { c.beginPath(); c.moveTo(-50, -22); c.lineTo(-40, 28); c.lineTo(40, 28); c.lineTo(50, -22); c.closePath(); };
      body(); paint(c, col, lw, ink);
      cel(c, body, [-50, -22, 100, 50], shade);
      for (let i = 0; i < 4; i++) stroke(c, -46 + i * 2, -10 + i * 10, 46 - i * 2, -10 + i * 10, 2.4, acc);
      oval(c, 0, -22, 50, 10, '#e8c98a', lw * .55, ink);
      if (o.contents) {
        oval(c, -10, -28, 12, 10, '#d94b4b', lw * .4, ink);
        oval(c, 12, -30, 10, 9, '#6fbf73', lw * .4, ink);
      }
    },
    bed(c, o, ink, lw, shade) {
      const col = o.color || '#d9e6f5', acc = o.accent || '#c4533a';
      const messy = o.messy ?? .3;
      box(c, -100, 8, 16, 28, '#8a5424', 3, lw, ink);
      box(c, 84, 8, 16, 28, '#8a5424', 3, lw, ink);
      const mat = () => rr(c, -104, -18, 208, 32, 8);
      box(c, -104, -18, 208, 32, col, 8, lw, ink);
      cel(c, mat, [-104, -18, 208, 32], shade);
      box(c, -96, -40, 52, 24, '#fff', 8, lw, ink);
      box(c, -20, -28 - messy * 8, 110, 22 + messy * 6, acc, 8, lw, ink);
    },
    fridge(c, o, ink, lw, shade) {
      const col = o.color || '#e8eef4', acc = o.accent || '#8b93a0';
      const door = clamp0(o.door ?? o.open ?? 0);
      const body = () => rr(c, -46, -140, 92, 168, 8);
      box(c, -46, -140, 92, 168, col, 8, lw, ink);
      cel(c, body, [-46, -140, 92, 168], shade);
      stroke(c, -46, -78, 46, -78, lw * .7, ink);
      box(c, 28, -120, 8, 28, acc, 3, lw * .5, ink);
      box(c, 28, -58, 8, 36, acc, 3, lw * .5, ink);
      if (door > 0) {
        c.save(); c.translate(-46, 0); c.rotate(-door * 1.05);
        box(c, 0, -140, 92, 168, '#d5dee8', 8, lw, ink);
        c.restore();
        box(c, -40, -130, 70, 50, '#9ad7f2', 4, 0, ink);
      }
      gloss(c, -24, -120, 10, 16, 0);
    },
    door(c, o, ink, lw, shade) {
      const col = o.color || '#c9844a', acc = o.accent || '#8a5424';
      const open = clamp0(o.open ?? o.door ?? 0);
      box(c, -46, -160, 92, 168, acc, 4, lw, ink);
      if (open > .05) {
        box(c, -40, -154, 80, 156, '#3a2a28', 2, 0, ink);
        c.save(); c.translate(-40, 0); c.rotate(-open * 1.05);
        const leaf = () => rr(c, 0, -154, 80, 156, 3);
        box(c, 0, -154, 80, 156, col, 3, lw, ink);
        cel(c, leaf, [0, -154, 80, 156], shade);
        box(c, 10, -140, 60, 52, '#d9a066', 3, lw * .55, ink);
        box(c, 10, -76, 60, 62, '#d9a066', 3, lw * .55, ink);
        oval(c, 66, -70, 6, 6, '#f0c43a', lw * .5, ink);
        c.restore();
      } else {
        const leaf = () => rr(c, -40, -154, 80, 156, 3);
        box(c, -40, -154, 80, 156, col, 3, lw, ink);
        cel(c, leaf, [-40, -154, 80, 156], shade);
        box(c, -30, -140, 60, 52, '#d9a066', 3, lw * .55, ink);
        box(c, -30, -76, 60, 62, '#d9a066', 3, lw * .55, ink);
        oval(c, 28, -70, 6, 6, '#f0c43a', lw * .5, ink);
        gloss(c, -18, -132, 10, 16, 0);
      }
    },
    paper(c, o, ink, lw, shade) {
      const col = o.color || '#f7f1e2', acc = o.accent || '#8a8478';
      const body = () => rr(c, -40, -52, 80, 104, 3);
      box(c, -40, -52, 80, 104, col, 3, lw, ink);
      cel(c, body, [-40, -52, 80, 104], shade);
      box(c, -28, -40, 36, 8, '#2b3344', 1, 0, ink);
      for (let i = 0; i < 6; i++) stroke(c, -28, -22 + i * 12, 28, -22 + i * 12, 2.2, acc);
      if (o.stamp !== false) oval(c, 18, 32, 12, 12, '#d94b4b', lw * .45, ink);
    },
    table(c, o, ink, lw, shade) {
      const col = o.color || '#d09245', acc = o.accent || '#8a5424';
      box(c, -62, -36, 12, 48, acc, 3, lw * .7, ink);
      box(c, 50, -36, 12, 48, acc, 3, lw * .7, ink);
      const top = () => rr(c, -82, -70, 164, 28, 5);
      box(c, -82, -70, 164, 28, col, 5, lw, ink);
      cel(c, top, [-82, -70, 164, 28], shade);
      box(c, -72, -42, 16, 54, acc, 3, lw, ink);
      box(c, 56, -42, 16, 54, acc, 3, lw, ink);
      box(c, -56, -28, 112, 10, acc, 2, lw * .5, ink);
      gloss(c, -40, -62, 18, 4);
    },
    window(c, o, ink, lw, shade) {
      const col = o.color || '#8ec8e8', acc = o.accent || '#8a5424';
      const open = clamp0(o.open || 0);
      box(c, -50, -68, 100, 112, acc, 4, lw, ink);
      box(c, -42, -60, 84, 96, col, 2, lw * .6, ink);
      cel(c, () => rr(c, -42, -60, 84, 96, 2), [-42, -60, 84, 96], shade * .5);
      stroke(c, 0, -60, 0, 36, lw * .7, acc);
      stroke(c, -42, -12, 42, -12, lw * .7, acc);
      if (open > 0) {
        c.save(); c.translate(-42, 0); c.rotate(-open * .9);
        box(c, 0, -60, 42, 96, '#a8d8f0', 2, lw * .6, ink);
        c.restore();
      }
      gloss(c, -24, -44, 10, 14, 0);
    },
    pen(c, o, ink, lw, shade) {
      const col = o.color || '#2b3344', acc = o.accent || '#f0c43a';
      box(c, -7, -52, 14, 82, col, 5, lw, ink);
      cel(c, () => rr(c, -7, -52, 14, 82, 5), [-7, -52, 14, 82], shade);
      poly(c, [[-7, 30], [7, 30], [0, 56]], '#d5dbe4', lw * .7, ink);
      poly(c, [[-2, 46], [2, 46], [0, 56]], ink, 0, ink);
      box(c, -7, -66, 14, 16, acc, 4, lw * .7, ink);
      box(c, 5, -42, 6, 30, acc, 2, lw * .45, ink);
      gloss(c, -2, -30, 2.5, 12, 0);
    },
    button(c, o, ink, lw, shade) {
      const col = o.color || '#d94b4b', acc = o.accent || '#f0c43a';
      const on = o.on !== false;
      box(c, -32, -32, 64, 64, '#c0c6d0', 8, lw, ink);
      cel(c, () => rr(c, -32, -32, 64, 64, 8), [-32, -32, 64, 64], shade);
      oval(c, 0, 6, 22, 8, '#8b93a0', lw * .5, ink);
      const cap = () => ell(c, 0, -4, 20, 18);
      oval(c, 0, -4, 20, 18, on ? col : '#8b93a0', lw, ink);
      cel(c, cap, [-20, -22, 40, 36], shade);
      oval(c, 0, -8, 10, 8, on ? acc : '#c0c6d0', lw * .4, ink);
      gloss(c, -6, -12, 6, 3);
    },
    stamp(c, o, ink, lw, shade) {
      const col = o.color || '#8a5424', acc = o.accent || '#d94b4b';
      box(c, -12, -66, 24, 34, col, 5, lw, ink);
      cel(c, () => rr(c, -12, -66, 24, 34, 5), [-12, -66, 24, 34], shade);
      const head = () => rr(c, -32, -34, 64, 26, 5);
      box(c, -32, -34, 64, 26, '#c9a15a', 5, lw, ink);
      cel(c, head, [-32, -34, 64, 26], shade);
      box(c, -28, -10, 56, 20, acc, 4, lw * .7, ink);
      oval(c, 0, 2, 14, 6, '#f3d2b0', lw * .35, ink);
      gloss(c, -6, -58, 5, 8, 0);
    },
    folder(c, o, ink, lw, shade) {
      const col = o.color || '#e0b14a', acc = o.accent || '#c4533a';
      poly(c, [[-52, -18], [-52, -36], [-18, -36], [-10, -28], [52, -28], [52, -18]], col, lw, ink);
      const body = () => rr(c, -54, -22, 108, 62, 4);
      box(c, -54, -22, 108, 62, col, 4, lw, ink);
      cel(c, body, [-54, -22, 108, 62], shade);
      box(c, -40, -8, 50, 8, acc, 2, 0, ink);
      if ((o.open || 0) > .2) box(c, -36, -16, 72, 40, '#f7f1e2', 2, lw * .45, ink);
    },
    safe(c, o, ink, lw, shade) {
      const col = o.color || '#5a6570', acc = o.accent || '#f0c43a';
      const open = clamp0(o.open ?? o.door ?? 0);
      const body = () => rr(c, -48, -52, 96, 88, 8);
      box(c, -48, -52, 96, 88, col, 8, lw, ink);
      cel(c, body, [-48, -52, 96, 88], shade);
      if (open > 0) {
        box(c, -36, -40, 60, 64, '#2b3344', 4, 0, ink);
        c.save(); c.translate(-48, 0); c.rotate(-open * 1.1);
        box(c, 0, -52, 96, 88, '#6b7686', 8, lw, ink);
        oval(c, 48, -8, 14, 14, acc, lw * .6, ink);
        c.restore();
      } else {
        box(c, -36, -40, 72, 64, '#6b7686', 6, lw * .6, ink);
        oval(c, 8, -8, 16, 16, acc, lw * .6, ink);
        oval(c, 8, -8, 6, 6, '#2b3344', lw * .4, ink);
        stroke(c, 8, -8, 8, -20, 3, ink);
      }
    },
    bag(c, o, ink, lw, shade) {
      const col = o.color || '#f2f0ea', acc = o.accent || '#d94b4b';
      c.beginPath(); c.moveTo(-18, -28); c.quadraticCurveTo(-18, -58, 0, -58); c.quadraticCurveTo(18, -58, 18, -28);
      c.lineWidth = lw; c.strokeStyle = ink; c.stroke();
      const body = () => { c.beginPath(); c.moveTo(-40, -28); c.lineTo(-34, 36); c.lineTo(34, 36); c.lineTo(40, -28); c.closePath(); };
      body(); paint(c, col, lw, ink);
      cel(c, body, [-40, -28, 80, 64], shade);
      box(c, -40, -28, 80, 10, acc, 2, lw * .5, ink);
    },
    elevator(c, o, ink, lw, shade) {
      const col = o.color || '#c0c6d0', acc = o.accent || '#d94b4b';
      const open = clamp0(o.open ?? o.door ?? 0);
      const body = () => rr(c, -54, -140, 108, 168, 6);
      box(c, -54, -140, 108, 168, col, 6, lw, ink);
      cel(c, body, [-54, -140, 108, 168], shade);
      box(c, -18, -132, 36, 14, '#2b3344', 3, lw * .5, ink);
      if (open > 0) {
        box(c, -40, -110, 80, 128, '#3a3a44', 2, 0, ink);
        box(c, -40, -110, 40 * (1 - open), 128, '#d5dee8', 2, lw * .6, ink);
        box(c, 40 * open, -110, 40 * (1 - open), 128, '#d5dee8', 2, lw * .6, ink);
      } else {
        box(c, -40, -110, 38, 128, '#d5dee8', 2, lw * .6, ink);
        box(c, 2, -110, 38, 128, '#d5dee8', 2, lw * .6, ink);
      }
      oval(c, 40, -20, 7, 7, acc, lw * .45, ink);
    },
    car(c, o, ink, lw, shade) {
      const col = o.color || '#3d6cb3', acc = o.accent || '#9ad7f2';
      const body = () => {
        c.beginPath();
        c.moveTo(-80, 8);
        c.lineTo(-70, -8);
        c.lineTo(-40, -8);
        c.lineTo(-22, -36);
        c.lineTo(36, -36);
        c.lineTo(58, -8);
        c.lineTo(80, -4);
        c.lineTo(80, 12);
        c.lineTo(-80, 12);
        c.closePath();
      };
      body(); paint(c, col, lw, ink);
      cel(c, body, [-80, -36, 160, 48], shade);
      poly(c, [[-18, -10], [-8, -30], [30, -30], [46, -10]], acc, lw * .55, ink);
      oval(c, -48, 16, 14, 14, '#2a2a32', lw * .6, ink);
      oval(c, 48, 16, 14, 14, '#2a2a32', lw * .6, ink);
      oval(c, -48, 16, 6, 6, '#c0c6d0', 0, ink);
      oval(c, 48, 16, 6, 6, '#c0c6d0', 0, ink);
      gloss(c, -50, -4, 12, 4);
    },
    pillow(c, o, ink, lw, shade) {
      const col = o.color || '#f7f1e2', acc = o.accent || '#d9e6f5';
      const body = () => {
        c.beginPath();
        c.moveTo(-48, -8);
        c.quadraticCurveTo(-62, -22, -50, -28);
        c.quadraticCurveTo(-20, -18, 0, -22);
        c.quadraticCurveTo(22, -18, 50, -28);
        c.quadraticCurveTo(62, -22, 48, -8);
        c.quadraticCurveTo(60, 8, 50, 24);
        c.quadraticCurveTo(22, 14, 0, 18);
        c.quadraticCurveTo(-20, 14, -50, 24);
        c.quadraticCurveTo(-62, 8, -48, -8);
        c.closePath();
      };
      body(); paint(c, col, lw, ink);
      cel(c, body, [-62, -28, 124, 54], shade);
      stroke(c, -22, -4, 22, -4, 2.4, acc);
      gloss(c, -16, -12, 12, 5);
    },
    gavel(c, o, ink, lw, shade) {
      const col = o.color || '#8a5424', acc = o.accent || '#c9a15a';
      box(c, -6, -8, 12, 62, acc, 4, lw, ink);
      const head = () => rr(c, -40, -42, 80, 32, 8);
      box(c, -40, -42, 80, 32, col, 8, lw, ink);
      cel(c, head, [-40, -42, 80, 32], shade);
      box(c, -40, -34, 12, 16, acc, 3, lw * .5, ink);
      box(c, 28, -34, 12, 16, acc, 3, lw * .5, ink);
    },
    sock(c, o, ink, lw, shade) {
      const col = o.color || '#f2f0ea', acc = o.accent || '#3d6cb3';
      const body = () => {
        c.beginPath();
        c.moveTo(-12, -50);
        c.lineTo(12, -50);
        c.lineTo(14, 4);
        c.quadraticCurveTo(28, 10, 30, 22);
        c.quadraticCurveTo(18, 32, -8, 24);
        c.quadraticCurveTo(-18, 10, -14, 4);
        c.closePath();
      };
      body(); paint(c, col, lw, ink);
      cel(c, body, [-18, -50, 50, 82], shade);
      box(c, -12, -50, 24, 12, acc, 3, lw * .55, ink);
      stroke(c, -8, -28, 8, -28, 2.2, acc);
    },
    pot(c, o, ink, lw, shade) {
      const col = o.color || '#8b93a0', acc = o.accent || '#5a6570';
      const fill = clamp0(o.fill ?? 0);
      box(c, -50, -8, 16, 12, acc, 4, lw * .7, ink);
      box(c, 34, -8, 16, 12, acc, 4, lw * .7, ink);
      const body = () => { c.beginPath(); c.moveTo(-40, -22); c.lineTo(-34, 22); c.lineTo(34, 22); c.lineTo(40, -22); c.closePath(); };
      body(); paint(c, col, lw, ink);
      cel(c, body, [-40, -22, 80, 44], shade);
      oval(c, 0, -22, 40, 10, '#c0c6d0', lw * .6, ink);
      if (fill > 0) oval(c, 0, -20, 30 * fill, 7 * fill, o.accent || '#e8b84a', 0, ink);
      if (o.lid) oval(c, 0, -30, 36, 8, acc, lw * .6, ink);
    },
    bread(c, o, ink, lw, shade) {
      const col = o.color || '#e0b14a', acc = o.accent || '#c9844a';
      const body = () => {
        c.beginPath();
        c.moveTo(-54, 12);
        c.quadraticCurveTo(-58, -4, -42, -16);
        c.quadraticCurveTo(-20, -28, 8, -24);
        c.quadraticCurveTo(36, -26, 52, -10);
        c.quadraticCurveTo(60, 2, 54, 12);
        c.quadraticCurveTo(18, 22, -54, 12);
        c.closePath();
      };
      body(); paint(c, col, lw, ink);
      cel(c, body, [-58, -28, 118, 50], shade);
      oval(c, 0, 12, 50, 8, '#f0d48a', lw * .4, ink);
      stroke(c, -28, -14, -20, 8, 2.8, acc);
      stroke(c, -8, -20, -2, 8, 2.8, acc);
      stroke(c, 12, -18, 18, 6, 2.8, acc);
      stroke(c, 30, -12, 34, 4, 2.8, acc);
    },
    plate(c, o, ink, lw, shade) {
      const col = o.color || '#f2f0ea', acc = o.accent || '#d5dbe4';
      oval(c, 0, 6, 50, 16, '#c0c6d0', lw, ink);
      const body = () => ell(c, 0, 0, 48, 16);
      oval(c, 0, 0, 48, 16, col, lw, ink);
      cel(c, body, [-48, -16, 96, 32], shade);
      oval(c, 0, -1, 34, 10, acc, lw * .45, ink);
      oval(c, 0, -1, 22, 6, '#fffdf8', lw * .35, ink);
      gloss(c, -16, -6, 10, 3);
    },
    knife(c, o, ink, lw, shade) {
      const col = o.color || '#d5dbe4', acc = o.accent || '#8a5424';
      box(c, -52, -9, 40, 18, acc, 5, lw, ink);
      box(c, -16, -11, 8, 22, '#c9a15a', 2, lw * .55, ink);
      poly(c, [[-8, -10], [52, -8], [68, 0], [50, 10], [-8, 9]], col, lw, ink);
      stroke(c, -2, -3, 54, -1, 2.2, '#eef3f8');
    },
    spoon(c, o, ink, lw, shade) {
      const col = o.color || '#d5dbe4';
      box(c, -6, 2, 12, 54, col, 4, lw, ink);
      const bowl = () => ell(c, 0, -28, 22, 16);
      oval(c, 0, -28, 22, 16, col, lw, ink);
      cel(c, bowl, [-22, -44, 44, 32], shade);
      oval(c, 0, -28, 13, 8, '#eef3f8', lw * .4, ink);
      box(c, -7, -14, 14, 14, col, 3, lw * .5, ink);
    },
    camera(c, o, ink, lw, shade) {
      const col = o.color || '#2b3344', acc = o.accent || '#c0c6d0';
      const body = () => rr(c, -46, -24, 92, 52, 8);
      box(c, -46, -24, 92, 52, col, 8, lw, ink);
      cel(c, body, [-46, -24, 92, 52], shade);
      box(c, -16, -36, 28, 14, acc, 3, lw * .55, ink);
      oval(c, 0, 2, 18, 18, '#1a1f2a', lw, ink);
      oval(c, 0, 2, 10, 10, '#7ad0ff', lw * .5, ink);
      oval(c, 30, -12, 5, 5, '#f0c43a', lw * .4, ink);
      gloss(c, -6, -6, 5, 4);
    },
    flashlight(c, o, ink, lw, shade) {
      const col = o.color || '#f0c43a', acc = o.accent || '#2b3344';
      const on = o.on !== false;
      box(c, -12, -8, 24, 52, col, 6, lw, ink);
      cel(c, () => rr(c, -12, -8, 24, 52, 6), [-12, -8, 24, 52], shade);
      poly(c, [[-16, -8], [16, -8], [20, -36], [-20, -36]], acc, lw, ink);
      oval(c, 0, -36, 20, 8, on ? '#ffe58a' : '#8b93a0', lw * .6, ink);
      if (on) {
        c.save(); c.globalAlpha = .42;
        poly(c, [[-18, -40], [18, -40], [38, -82], [-38, -82]], '#ffe58a', lw * .35, ink);
        c.restore();
      }
    },
    whistle(c, o, ink, lw, shade) {
      const col = o.color || '#d5dbe4', acc = o.accent || '#2b3344';
      oval(c, -34, 0, 8, 8, '#f0c43a', lw * .55, ink);
      box(c, -30, -7, 22, 14, acc, 3, lw * .7, ink);
      const body = () => {
        c.beginPath();
        c.moveTo(-10, -14);
        c.lineTo(18, -14);
        c.quadraticCurveTo(40, -14, 40, 0);
        c.quadraticCurveTo(40, 16, 18, 16);
        c.lineTo(-10, 16);
        c.quadraticCurveTo(-18, 16, -18, 0);
        c.quadraticCurveTo(-18, -14, -10, -14);
        c.closePath();
      };
      body(); paint(c, col, lw, ink);
      cel(c, body, [-18, -16, 58, 32], shade);
      oval(c, 16, -2, 9, 7, acc, lw * .5, ink);
      oval(c, 16, -2, 4, 3, '#f4efe4', 0, ink);
      gloss(c, 4, -8, 8, 3);
    },
    flag(c, o, ink, lw, shade) {
      const col = o.color || '#f0c43a', acc = o.accent || '#d94b4b';
      stroke(c, -8, -70, -8, 48, 6, ink);
      const cloth = () => {
        c.beginPath();
        c.moveTo(-6, -68);
        c.quadraticCurveTo(28, -60, 52, -68);
        c.lineTo(52, -22);
        c.quadraticCurveTo(28, -14, -6, -22);
        c.closePath();
      };
      cloth(); paint(c, col, lw, ink);
      cel(c, cloth, [-6, -68, 58, 54], shade);
      poly(c, [[-6, -68], [22, -45], [-6, -22]], acc, lw * .55, ink);
    },
    ball(c, o, ink, lw, shade) {
      const col = o.color || '#f4efe4', acc = o.accent || '#2b3344';
      const spin = o.spin ?? 1;
      c.save(); c.scale(Math.max(.2, Math.abs(spin)), 1);
      oval(c, 0, 0, 28, 28, col, lw, ink);
      cel(c, () => ell(c, 0, 0, 28, 28), [-28, -28, 56, 56], shade);
      poly(c, [[0, -10], [9, -3], [6, 8], [-6, 8], [-9, -3]], acc, lw * .45, ink);
      stroke(c, 0, -10, 0, -26, 2.2, acc);
      stroke(c, 9, -3, 24, -10, 2.2, acc);
      stroke(c, -9, -3, -24, -10, 2.2, acc);
      gloss(c, -10, -10, 7, 4);
      c.restore();
    },
    laptop(c, o, ink, lw, shade) {
      const col = o.color || '#c0c6d0', acc = o.accent || '#7ad0ff';
      const open = o.open ?? .85;
      box(c, -56, 8, 112, 16, col, 4, lw, ink);
      c.save(); c.translate(0, 8); c.rotate(-open * .15);
      const lid = () => rr(c, -52, -62, 104, 62, 5);
      box(c, -52, -62, 104, 62, '#2b3344', 5, lw, ink);
      cel(c, lid, [-52, -62, 104, 62], shade);
      box(c, -44, -54, 88, 46, acc, 3, lw * .5, ink);
      c.restore();
    },
    remote(c, o, ink, lw, shade) {
      const col = o.color || '#2b3344', acc = o.accent || '#d94b4b';
      const body = () => rr(c, -16, -46, 32, 88, 8);
      box(c, -16, -46, 32, 88, col, 8, lw, ink);
      cel(c, body, [-16, -46, 32, 88], shade);
      oval(c, 0, -28, 8, 8, acc, lw * .5, ink);
      for (let r = 0; r < 3; r++) for (let k = -1; k <= 1; k++) {
        oval(c, k * 8, -8 + r * 14, 3.4, 3.4, '#8b93a0', lw * .3, ink);
      }
    },
    drill(c, o, ink, lw, shade) {
      const col = o.color || '#f0c43a', acc = o.accent || '#2b3344';
      const body = () => rr(c, -28, -22, 52, 36, 8);
      box(c, -28, -22, 52, 36, col, 8, lw, ink);
      cel(c, body, [-28, -22, 52, 36], shade);
      box(c, -10, 12, 20, 28, acc, 5, lw, ink);
      box(c, 22, -10, 28, 14, '#8b93a0', 3, lw * .6, ink);
      poly(c, [[50, -6], [68, 0], [50, 6]], '#d5dbe4', lw * .55, ink);
      oval(c, -8, -4, 6, 6, acc, lw * .4, ink);
    },
    broom(c, o, ink, lw, shade) {
      const col = o.color || '#d2a15a', acc = o.accent || '#8a5424';
      box(c, -5, -110, 10, 108, acc, 3, lw, ink);
      const head = () => {
        c.beginPath();
        c.moveTo(-28, 0);
        c.lineTo(28, 0);
        c.lineTo(32, 36);
        c.lineTo(-32, 36);
        c.closePath();
      };
      head(); paint(c, col, lw, ink);
      cel(c, head, [-32, 0, 64, 36], shade);
      for (let i = -3; i <= 3; i++) stroke(c, i * 8, 4, i * 9, 34, 2, acc);
    },
    briefcase(c, o, ink, lw, shade) {
      const col = o.color || '#5a3324', acc = o.accent || '#f0c43a';
      box(c, -16, -48, 32, 16, acc, 6, lw, ink);
      const body = () => rr(c, -52, -34, 104, 68, 6);
      box(c, -52, -34, 104, 68, col, 6, lw, ink);
      cel(c, body, [-52, -34, 104, 68], shade);
      box(c, -52, -6, 104, 8, acc, 1, lw * .45, ink);
      box(c, -8, -10, 16, 12, acc, 2, lw * .5, ink);
    },
    map(c, o, ink, lw, shade) {
      const col = o.color || '#f4e6b8', acc = o.accent || '#3f8f62';
      const open = o.open ?? .85;
      const sheet = () => {
        c.beginPath();
        c.moveTo(-56, -26);
        c.lineTo(-18, -34);
        c.lineTo(18, -28);
        c.lineTo(56, -32);
        c.lineTo(52, 28);
        c.lineTo(16, 32);
        c.lineTo(-20, 26);
        c.lineTo(-54, 30);
        c.closePath();
      };
      sheet(); paint(c, col, lw, ink);
      cel(c, sheet, [-56, -34, 112, 66], shade);
      c.save(); sheet(); c.clip();
      oval(c, -28, 8, 16, 12, '#7ec4e0', 0, ink);
      oval(c, 22, -8, 18, 11, '#7ec4e0', 0, ink);
      const land = () => {
        c.beginPath();
        c.moveTo(-40, -8);
        c.quadraticCurveTo(-22, -22, -4, -10);
        c.quadraticCurveTo(10, -2, 8, 12);
        c.quadraticCurveTo(-8, 22, -28, 14);
        c.quadraticCurveTo(-44, 6, -40, -8);
        c.closePath();
      };
      land(); paint(c, acc, lw * .45, ink);
      c.beginPath();
      c.moveTo(14, 4);
      c.quadraticCurveTo(28, -2, 40, 10);
      c.quadraticCurveTo(34, 20, 18, 16);
      c.closePath();
      paint(c, acc, lw * .4, ink);
      c.setLineDash([4, 3]);
      stroke(c, -30, 2, 6, -6, 2.2, '#c45a3a');
      stroke(c, 6, -6, 28, 8, 2.2, '#c45a3a');
      c.setLineDash([]);
      oval(c, 28, 8, 4.5, 4.5, '#d94b4b', lw * .35, ink);
      stroke(c, -18, -34, -20, 30, 1.6, '#c9b27a');
      stroke(c, 18, -30, 16, 32, 1.6, '#c9b27a');
      c.restore();
      stroke(c, 38, -18, 38, -6, 2, ink);
      stroke(c, 32, -12, 44, -12, 2, ink);
      if (open < .5) box(c, -10, -8, 20, 16, '#e8d39a', 3, lw * .45, ink);
    },
    bell(c, o, ink, lw, shade) {
      const col = o.color || '#f0c43a', acc = o.accent || '#c45a2a';
      box(c, -5, -40, 10, 16, acc, 3, lw * .6, ink);
      const body = () => {
        c.beginPath();
        c.moveTo(-8, -24);
        c.quadraticCurveTo(-26, -8, -22, 16);
        c.lineTo(22, 16);
        c.quadraticCurveTo(26, -8, 8, -24);
        c.closePath();
      };
      body(); paint(c, col, lw, ink);
      cel(c, body, [-26, -24, 52, 40], shade);
      oval(c, 0, 18, 6, 6, acc, lw * .45, ink);
      stroke(c, -18, 16, 18, 16, 3, ink);
    },
    medal(c, o, ink, lw, shade) {
      const col = o.color || '#f0c43a', acc = o.accent || '#d94b4b';
      poly(c, [[-10, -36], [0, -18], [10, -36], [4, -8], [-4, -8]], acc, lw * .5, ink);
      oval(c, 0, 10, 18, 18, col, lw, ink);
      oval(c, 0, 10, 10, 10, '#fff4c4', lw * .4, ink);
      gloss(c, -6, 4, 5, 3);
    },
    radio(c, o, ink, lw, shade) {
      const col = o.color || '#3f4a5c', acc = o.accent || '#f0c43a';
      stroke(c, 18, -22, 28, -36, 3, ink);
      const body = () => rr(c, -36, -22, 72, 48, 8);
      box(c, -36, -22, 72, 48, col, 8, lw, ink);
      cel(c, body, [-36, -22, 72, 48], shade);
      oval(c, -12, 2, 12, 12, '#d9dee6', lw * .45, ink);
      box(c, 8, -10, 20, 10, acc, 2, lw * .4, ink);
      for (const y of [6, 14]) stroke(c, 8, y, 28, y, 2, '#c5ccd6');
    },
    headphones(c, o, ink, lw, shade) {
      const col = o.color || '#2b3344', acc = o.accent || '#d94b4b';
      c.beginPath(); c.arc(0, -4, 28, Math.PI * 1.05, Math.PI * 1.95); 
      c.lineWidth = lw + 4; c.strokeStyle = ink; c.stroke();
      c.lineWidth = lw; c.strokeStyle = col; c.stroke();
      box(c, -38, -8, 16, 28, acc, 6, lw, ink);
      box(c, 22, -8, 16, 28, acc, 6, lw, ink);
    },
    armchair(c, o, ink, lw, shade) {
      const col = o.color || '#c45a4a', acc = o.accent || '#8a3a32';
      box(c, -50, -28, 100, 36, col, 10, lw, ink);
      box(c, -58, -8, 18, 36, acc, 6, lw, ink);
      box(c, 40, -8, 18, 36, acc, 6, lw, ink);
      box(c, -46, -78, 92, 54, col, 12, lw, ink);
      cel(c, () => rr(c, -46, -78, 92, 54, 12), [-46, -78, 92, 54], shade);
      box(c, -40, 26, 12, 16, '#5a3324', 3, lw * .5, ink);
      box(c, 28, 26, 12, 16, '#5a3324', 3, lw * .5, ink);
    },
    hammer(c, o, ink, lw, shade) {
      const col = o.color || '#8a5a34', acc = o.accent || '#8b93a0';
      box(c, -7, -6, 14, 78, col, 4, lw, ink);
      cel(c, () => rr(c, -7, -6, 14, 78, 4), [-7, -6, 14, 78], shade);
      box(c, -30, -48, 68, 30, acc, 5, lw, ink);
      cel(c, () => rr(c, -30, -48, 68, 30, 5), [-30, -48, 68, 30], shade);
      box(c, 28, -42, 20, 18, '#d5dbe4', 4, lw * .55, ink);
      box(c, -34, -42, 12, 18, '#6d7582', 3, lw * .45, ink);
    },
    binoculars(c, o, ink, lw, shade) {
      const col = o.color || '#3f4a5c', acc = o.accent || '#7ad0ff';
      box(c, -8, -8, 16, 16, col, 3, lw * .6, ink);
      oval(c, -18, 0, 16, 14, col, lw, ink);
      oval(c, 18, 0, 16, 14, col, lw, ink);
      oval(c, -18, 0, 8, 7, acc, lw * .4, ink);
      oval(c, 18, 0, 8, 7, acc, lw * .4, ink);
    },
    blanket(c, o, ink, lw, shade) {
      const col = o.color || '#6a8fbf', acc = o.accent || '#f3e2b0';
      const cloth = () => {
        c.beginPath();
        c.moveTo(-52, -16);
        c.quadraticCurveTo(-20, -26, 10, -14);
        c.quadraticCurveTo(40, -4, 52, -18);
        c.lineTo(48, 18);
        c.quadraticCurveTo(10, 26, -48, 16);
        c.closePath();
      };
      cloth(); paint(c, col, lw, ink);
      cel(c, cloth, [-52, -26, 104, 52], shade);
      stroke(c, -30, -4, 28, 4, 3, acc);
      stroke(c, -24, 8, 22, 12, 2.4, acc);
    },
    oilcan(c, o, ink, lw, shade) {
      const col = o.color || '#d9a441', acc = o.accent || '#c45a2a';
      const body = () => rr(c, -28, -22, 52, 44, 8);
      box(c, -28, -22, 52, 44, col, 8, lw, ink);
      cel(c, body, [-28, -22, 52, 44], shade);
      box(c, -8, -36, 16, 16, acc, 3, lw * .5, ink);
      stroke(c, 22, -8, 48, -22, 5, ink);
      stroke(c, 22, -8, 48, -22, 2.4, acc);
      oval(c, 50, -24, 4, 4, acc, lw * .35, ink);
    },
    kask(c, o, ink, lw, shade) {
      const col = o.color || '#f0c43a', acc = o.accent || '#d94b4b';
      const dome = () => {
        c.beginPath();
        c.moveTo(-32, 8);
        c.quadraticCurveTo(-34, -34, 0, -36);
        c.quadraticCurveTo(34, -34, 32, 8);
        c.closePath();
      };
      dome(); paint(c, col, lw, ink);
      cel(c, dome, [-34, -36, 68, 44], shade);
      box(c, -36, 4, 72, 12, acc, 4, lw * .55, ink);
      stroke(c, -10, -20, 10, -20, 3, acc);
    },
    shelf(c, o, ink, lw, shade) {
      const col = o.color || '#c4a06a', acc = o.accent || '#8a5a34';
      box(c, -54, -70, 10, 88, acc, 2, lw, ink);
      box(c, 44, -70, 10, 88, acc, 2, lw, ink);
      for (const y of [-62, -28, 6]) {
        box(c, -56, y, 112, 10, col, 2, lw * .7, ink);
      }
      box(c, -28, -56, 22, 26, '#d94b4b', 3, lw * .45, ink);
      box(c, 8, -22, 26, 26, '#6a8fbf', 3, lw * .45, ink);
    },
  };

  function resolve(id) {
    if (!META[id]) throw Error('Unknown comic prop: ' + id);
    return META[id];
  }

  function localToWorld(lx, ly, o) {
    const s = o.s ?? 1, flip = o.flip ?? 1, rot = o.rot ?? 0;
    const x = o.x ?? 0, y = o.y ?? 0;
    const meta = resolve(o.id);
    let px = lx, py = ly;
    if ((o.anchor || (meta.handheld ? 'grip' : 'base')) === 'grip') {
      px -= meta.grip[0];
      py -= meta.grip[1];
    }
    const fx = px * s * flip, fy = py * s;
    const c = Math.cos(rot), sn = Math.sin(rot);
    return [x + fx * c - fy * sn, y + fx * sn + fy * c];
  }

  function pose(id, opt = {}) {
    const o = { ...opt, id };
    const meta = resolve(id);
    const grip = localToWorld(meta.grip[0], meta.grip[1], o);
    const face = localToWorld(meta.face[0], meta.face[1], o);
    const [x0, y0, w, h] = meta.box;
    const corners = [[x0, y0], [x0 + w, y0], [x0, y0 + h], [x0 + w, y0 + h]].map(([a, b]) => localToWorld(a, b, o));
    const xs = corners.map(p => p[0]), ys = corners.map(p => p[1]);
    return {
      id, grip, face, faceR: meta.face[2] * (o.s ?? 1),
      canFace: FACEABLE.has(id),
      bounds: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
    };
  }

  function drawProp(c, id, opt = {}) {
    const meta = resolve(id);
    const o = { s: 1, flip: 1, rot: 0, x: 0, y: 0, shade: .18, lw: 7, alpha: 1, shadow: true, ...opt, id };
    const ink = o.ink || INK0;
    const lw = o.lw;
    c.save();
    c.globalAlpha = o.alpha;
    c.translate(o.x, o.y);
    c.rotate(o.rot);
    c.scale((o.flip ?? 1) * o.s, o.s);
    const anchor = o.anchor || (meta.handheld ? 'grip' : 'base');
    if (anchor === 'grip') c.translate(-meta.grip[0], -meta.grip[1]);
    if (o.shadow !== false && !meta.handheld) shadow(c, meta.box[2], meta.box[1] + meta.box[3] + 4);
    if (o.shadow !== false && meta.handheld && anchor !== 'grip') shadow(c, meta.box[2] * .7, 10);
    draw[id](c, o, ink, lw, o.shade);
    maybeFace(c, id, o, ink);
    if (o.debug) {
      oval(c, meta.grip[0], meta.grip[1], 5, 5, '#ff3a3a', 2, ink);
    }
    c.restore();
    return pose(id, o);
  }

  function grip(id, opt = {}) { return pose(id, opt).grip; }
  function faceAt(id, opt = {}) { const p = pose(id, opt); return { x: p.face[0], y: p.face[1], r: p.faceR }; }

  function extend(pack) {
    if (!pack || !Array.isArray(pack.ids)) throw Error('Comic prop pack missing ids');
    for (const id of pack.ids) {
      if (!id || META[id] || typeof pack.draw?.[id] !== 'function' || !pack.meta?.[id])
        throw Error('Bad comic prop pack entry: ' + id);
      IDS.push(id);
      META[id] = pack.meta[id];
      draw[id] = pack.draw[id];
      if ((pack.faceable || []).includes(id)) FACEABLE.add(id);
    }
    return IDS.length;
  }

  return Object.freeze({
    get ids() { return IDS.slice(); },
    get faceable() { return [...FACEABLE]; },
    draw: drawProp,
    pose,
    grip,
    faceAt,
    canFace: id => FACEABLE.has(id),
    meta: id => ({ ...resolve(id), faceable: FACEABLE.has(id) }),
    extend,
  });
})();
