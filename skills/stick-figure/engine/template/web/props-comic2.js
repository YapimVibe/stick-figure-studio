// Extra comic props. Registers into StickComicProps after props-comic.js.
// Local units match props-comic.js: pixels at s=1, +Y down.
(() => {
  'use strict';
  if (typeof StickComicProps === 'undefined' || typeof StickComicProps.extend !== 'function') return;

  const TAU0 = typeof TAU !== 'undefined' ? TAU : Math.PI * 2;
  const clamp0 = typeof clamp === 'function' ? clamp : (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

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
      c.lineWidth = lw; c.strokeStyle = ink;
      c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke();
    }
  }
  function box(c, x, y, w, h, fill, r, lw, ink) { rr(c, x, y, w, h, r); paint(c, fill, lw, ink); }
  function oval(c, x, y, rx, ry, fill, lw, ink, rot = 0) { ell(c, x, y, rx, ry, rot); paint(c, fill, lw, ink); }
  function poly(c, pts, fill, lw, ink) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath(); paint(c, fill, lw, ink);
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
    c.fillStyle = 'rgba(255,255,255,.38)'; c.fill();
  }
  function steam(c, x, y, t, ink) {
    const k = (t || 0) * 2;
    c.save(); c.globalAlpha = .55; c.strokeStyle = ink; c.lineWidth = 2.4; c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const ox = x + (i - 1) * 10;
      c.beginPath();
      c.moveTo(ox, y);
      c.quadraticCurveTo(ox + 6 * Math.sin(k + i), y - 12, ox, y - 22);
      c.stroke();
    }
    c.restore();
  }
  function wheel(c, x, y, r, ink, lw, hub = '#d9dee6') {
    oval(c, x, y, r, r, '#2a2a32', lw, ink);
    oval(c, x, y, r * .42, r * .42, hub, lw * .45, ink);
  }

  const IDS = [
    'simit', 'cay', 'doner', 'baklava', 'karpuz', 'ayran', 'kebap', 'lahmacun', 'borek', 'dondurma',
    'kahve', 'gazoz', 'sise', 'elma', 'muz', 'peynir', 'balikizgara', 'tost', 'yumurta', 'lokum',
    'utu', 'sabun', 'disfircasi', 'tuvaletkagidi', 'sunger', 'aski', 'ayna', 'mum', 'copkutusu', 'havlu',
    'catal', 'vazo',
    'tornavida', 'ingiliz', 'testere', 'pense', 'metre', 'boyafircasi', 'kurek', 'balta', 'halat', 'merdiven',
    'scooter', 'bisiklet', 'otobus', 'ucak', 'tekne', 'kamyon', 'motosiklet',
    'keman', 'piyano', 'zurna', 'ney', 'saz', 'korna',
    'zimba', 'hesap', 'pano', 'yazici', 'klavye', 'mouse',
    'sirtcantasi', 'cetvel', 'silgi', 'tahta', 'kure', 'karne',
    'yuzuk', 'buket', 'dugunpastasi', 'kadeh', 'mendil', 'altin',
    'stetoskop', 'siringa', 'bandaj', 'ilac', 'termometre', 'sedye',
    'kemik', 'tasma', 'mamakabi', 'kafes',
    'cuzdan', 'kumbara', 'elmas', 'kulce', 'hazine', 'makbuz',
    'tablet', 'usb', 'pil', 'televizyon', 'uydu',
    'yagsisesi', 'yangintupu', 'baston', 'pankart', 'testi', 'kilit', 'terazi', 'kalkan', 'cansimidi', 'kimlik',
  ];

  const FACEABLE = [
    'doner', 'karpuz', 'ayran', 'kahve', 'utu', 'copkutusu', 'ayna', 'otobus', 'ucak', 'tekne',
    'kamyon', 'piyano', 'yazici', 'sirtcantasi', 'tahta', 'dugunpastasi', 'sedye', 'kafes',
    'kumbara', 'hazine', 'televizyon', 'yangintupu', 'testi', 'cansimidi',
  ];

  const META = {
    simit:        { grip: [26, 10], face: [0, 0, 16], box: [-42, -42, 84, 84], handheld: true },
    cay:          { grip: [0, 8], face: [0, -6, 14], box: [-36, -62, 72, 92], handheld: true },
    doner:        { grip: [0, 32], face: [0, -4, 18], box: [-40, -52, 80, 100], handheld: true },
    baklava:      { grip: [0, 10], face: [0, -4, 16], box: [-56, -32, 112, 62], handheld: true },
    karpuz:       { grip: [0, 10], face: [0, -6, 20], box: [-58, -42, 116, 78], handheld: true },
    ayran:        { grip: [0, 10], face: [0, -8, 16], box: [-32, -58, 64, 92], handheld: true },
    kebap:        { grip: [0, 46], face: [0, -18, 14], box: [-28, -78, 56, 148], handheld: true },
    lahmacun:     { grip: [0, 8], face: [0, -2, 18], box: [-58, -28, 116, 52], handheld: true },
    borek:        { grip: [0, 8], face: [0, -4, 16], box: [-52, -28, 104, 54], handheld: true },
    dondurma:     { grip: [0, 36], face: [0, -22, 16], box: [-32, -72, 64, 128], handheld: true },
    kahve:        { grip: [22, -4], face: [0, -10, 14], box: [-40, -52, 80, 78], handheld: true },
    gazoz:        { grip: [0, 18], face: [0, -8, 14], box: [-22, -68, 44, 112], handheld: true },
    sise:         { grip: [0, 16], face: [0, -6, 14], box: [-20, -70, 40, 112], handheld: true },
    elma:         { grip: [0, 8], face: [0, 0, 16], box: [-36, -42, 72, 78], handheld: true },
    muz:          { grip: [-8, 18], face: [4, -6, 14], box: [-48, -42, 96, 78], handheld: true },
    peynir:       { grip: [0, 8], face: [0, -2, 14], box: [-48, -32, 96, 58], handheld: true },
    balikizgara:  { grip: [-28, 4], face: [8, -2, 14], box: [-62, -28, 124, 52], handheld: true },
    tost:         { grip: [0, 8], face: [0, -2, 16], box: [-48, -32, 96, 58], handheld: true },
    yumurta:      { grip: [0, 8], face: [0, 0, 12], box: [-28, -36, 56, 64], handheld: true },
    lokum:        { grip: [0, 6], face: [0, -2, 12], box: [-42, -22, 84, 42], handheld: true },
    utu:          { grip: [8, -22], face: [0, 4, 16], box: [-52, -42, 104, 72], handheld: true },
    sabun:        { grip: [0, 4], face: [0, 0, 12], box: [-36, -18, 72, 36], handheld: true },
    disfircasi:   { grip: [0, 28], face: [0, -28, 12], box: [-16, -62, 32, 112], handheld: true },
    tuvaletkagidi:{ grip: [0, 0], face: [0, 0, 16], box: [-32, -32, 64, 64], handheld: true },
    sunger:       { grip: [0, 4], face: [0, 0, 14], box: [-40, -22, 80, 42], handheld: true },
    aski:         { grip: [0, -28], face: [0, 4, 14], box: [-48, -48, 96, 78], handheld: true },
    ayna:         { grip: [0, 42], face: [0, -8, 18], box: [-36, -62, 72, 128], handheld: true },
    mum:          { grip: [0, 22], face: [0, -8, 12], box: [-18, -62, 36, 100], handheld: true },
    copkutusu:    { grip: [0, -48], face: [0, -8, 18], box: [-40, -62, 80, 108], handheld: false },
    havlu:        { grip: [0, 6], face: [0, -2, 14], box: [-48, -22, 96, 44], handheld: true },
    catal:        { grip: [0, 32], face: [0, -28, 12], box: [-18, -58, 36, 112], handheld: true },
    vazo:         { grip: [0, 8], face: [0, -8, 16], box: [-32, -62, 64, 100], handheld: true },
    tornavida:    { grip: [0, 28], face: [0, -22, 12], box: [-16, -62, 32, 112], handheld: true },
    ingiliz:      { grip: [0, 34], face: [8, -22, 12], box: [-32, -62, 70, 118], handheld: true },
    testere:      { grip: [-36, 8], face: [8, -4, 12], box: [-58, -28, 124, 52], handheld: true },
    pense:        { grip: [0, 32], face: [0, -18, 12], box: [-28, -58, 56, 112], handheld: true },
    metre:        { grip: [0, 8], face: [0, 0, 14], box: [-36, -28, 72, 52], handheld: true },
    boyafircasi:  { grip: [0, 28], face: [0, -22, 12], box: [-18, -62, 36, 112], handheld: true },
    kurek:        { grip: [0, 8], face: [0, -42, 12], box: [-28, -78, 56, 148], handheld: true },
    balta:        { grip: [0, 36], face: [12, -22, 12], box: [-28, -62, 86, 124], handheld: true },
    halat:        { grip: [0, 8], face: [0, 0, 14], box: [-36, -28, 72, 52], handheld: true },
    merdiven:     { grip: [0, -20], face: [0, -48, 14], box: [-36, -118, 72, 148], handheld: false },
    scooter:      { grip: [32, -52], face: [0, -18, 14], box: [-72, -88, 144, 124], handheld: false },
    bisiklet:     { grip: [36, -48], face: [0, -18, 14], box: [-82, -82, 164, 124], handheld: false },
    otobus:       { grip: [-8, -8], face: [22, -22, 16], box: [-92, -52, 184, 82], handheld: false },
    ucak:         { grip: [0, 8], face: [18, -8, 14], box: [-100, -62, 200, 112], handheld: false },
    tekne:        { grip: [0, -8], face: [8, -18, 14], box: [-78, -52, 156, 82], handheld: false },
    kamyon:       { grip: [-28, -8], face: [28, -22, 14], box: [-92, -52, 184, 82], handheld: false },
    motosiklet:   { grip: [32, -32], face: [0, -12, 14], box: [-78, -68, 156, 108], handheld: false },
    keman:        { grip: [0, -48], face: [0, 10, 16], box: [-40, -98, 80, 176], handheld: true },
    piyano:       { grip: [0, -8], face: [0, -28, 16], box: [-72, -62, 144, 92], handheld: false },
    zurna:        { grip: [0, 28], face: [0, -22, 12], box: [-22, -72, 44, 128], handheld: true },
    ney:          { grip: [0, 18], face: [0, -8, 10], box: [-12, -78, 24, 140], handheld: true },
    saz:          { grip: [0, -62], face: [0, 22, 16], box: [-44, -128, 88, 210], handheld: true },
    korna:        { grip: [-28, 8], face: [8, -4, 12], box: [-48, -28, 96, 52], handheld: true },
    zimba:        { grip: [0, 8], face: [0, -4, 12], box: [-42, -22, 84, 42], handheld: true },
    hesap:        { grip: [0, 10], face: [0, -8, 14], box: [-32, -48, 64, 88], handheld: true },
    pano:         { grip: [0, 8], face: [0, -4, 16], box: [-42, -58, 84, 108], handheld: true },
    yazici:       { grip: [0, -8], face: [0, -8, 16], box: [-52, -42, 104, 72], handheld: false },
    klavye:       { grip: [0, 8], face: [0, 0, 14], box: [-62, -22, 124, 42], handheld: true },
    mouse:        { grip: [0, 6], face: [0, -2, 12], box: [-22, -28, 44, 52], handheld: true },
    sirtcantasi:  { grip: [0, -42], face: [0, -4, 18], box: [-42, -58, 84, 108], handheld: true },
    cetvel:       { grip: [0, 0], face: [0, 0, 10], box: [-62, -12, 124, 24], handheld: true },
    silgi:        { grip: [0, 4], face: [0, 0, 10], box: [-28, -14, 56, 28], handheld: true },
    tahta:        { grip: [0, -8], face: [0, -18, 16], box: [-62, -52, 124, 88], handheld: false },
    kure:         { grip: [0, 28], face: [0, -8, 16], box: [-36, -52, 72, 100], handheld: true },
    karne:        { grip: [0, 8], face: [0, -4, 16], box: [-42, -52, 84, 96], handheld: true },
    yuzuk:        { grip: [0, 10], face: [0, -10, 12], box: [-28, -34, 56, 60], handheld: true },
    buket:        { grip: [0, 32], face: [0, -18, 16], box: [-42, -62, 84, 118], handheld: true },
    dugunpastasi: { grip: [0, -8], face: [0, -28, 16], box: [-48, -72, 96, 108], handheld: false },
    kadeh:        { grip: [0, 28], face: [0, -18, 12], box: [-22, -62, 44, 112], handheld: true },
    mendil:       { grip: [0, 8], face: [0, -2, 12], box: [-36, -28, 72, 52], handheld: true },
    altin:        { grip: [0, 0], face: [0, 0, 12], box: [-28, -28, 56, 56], handheld: true },
    stetoskop:    { grip: [0, 22], face: [0, -8, 12], box: [-36, -42, 72, 92], handheld: true },
    siringa:      { grip: [0, 18], face: [0, -18, 10], box: [-16, -62, 32, 112], handheld: true },
    bandaj:       { grip: [0, 4], face: [0, 0, 12], box: [-32, -22, 64, 42], handheld: true },
    ilac:         { grip: [0, 8], face: [0, -4, 12], box: [-22, -42, 44, 72], handheld: true },
    termometre:   { grip: [0, 22], face: [0, -18, 10], box: [-12, -62, 24, 108], handheld: true },
    sedye:        { grip: [0, -8], face: [0, -8, 14], box: [-78, -28, 156, 52], handheld: false },
    kemik:        { grip: [0, 0], face: [0, 0, 12], box: [-48, -18, 96, 36], handheld: true },
    tasma:        { grip: [0, 8], face: [0, 0, 12], box: [-36, -22, 72, 42], handheld: true },
    mamakabi:     { grip: [0, -8], face: [0, 0, 14], box: [-36, -22, 72, 42], handheld: true },
    kafes:        { grip: [0, -8], face: [0, -8, 16], box: [-42, -62, 84, 108], handheld: false },
    cuzdan:       { grip: [0, 6], face: [0, -2, 14], box: [-42, -28, 84, 52], handheld: true },
    kumbara:      { grip: [0, -8], face: [4, -4, 16], box: [-52, -48, 108, 88], handheld: true },
    elmas:        { grip: [0, 8], face: [0, -2, 12], box: [-28, -28, 56, 52], handheld: true },
    kulce:        { grip: [0, 4], face: [0, 0, 12], box: [-42, -18, 84, 36], handheld: true },
    hazine:       { grip: [0, -42], face: [0, -4, 18], box: [-52, -52, 104, 92], handheld: true },
    makbuz:       { grip: [0, 8], face: [0, -4, 14], box: [-32, -52, 64, 96], handheld: true },
    tablet:       { grip: [0, 10], face: [0, -4, 16], box: [-52, -40, 104, 78], handheld: true },
    usb:          { grip: [0, 10], face: [0, -2, 10], box: [-16, -32, 32, 58], handheld: true },
    pil:          { grip: [0, 8], face: [0, 0, 12], box: [-18, -36, 36, 64], handheld: true },
    televizyon:   { grip: [0, -8], face: [0, -18, 18], box: [-72, -52, 144, 96], handheld: false },
    uydu:         { grip: [0, 18], face: [0, -8, 14], box: [-42, -48, 84, 92], handheld: true },
    yagsisesi:    { grip: [18, 8], face: [0, -4, 14], box: [-36, -58, 78, 96], handheld: true },
    yangintupu:   { grip: [0, -8], face: [0, -8, 16], box: [-28, -72, 56, 128], handheld: true },
    baston:       { grip: [8, -28], face: [0, 8, 10], box: [-22, -62, 36, 128], handheld: true },
    pankart:      { grip: [0, 42], face: [0, -8, 16], box: [-52, -52, 104, 118], handheld: true },
    testi:        { grip: [22, -4], face: [0, -4, 16], box: [-42, -58, 84, 96], handheld: true },
    kilit:        { grip: [0, 18], face: [0, 8, 12], box: [-28, -42, 56, 78], handheld: true },
    terazi:       { grip: [0, -8], face: [0, -28, 14], box: [-52, -62, 104, 100], handheld: false },
    kalkan:       { grip: [0, 8], face: [0, -4, 16], box: [-42, -52, 84, 100], handheld: true },
    cansimidi:    { grip: [28, 0], face: [0, 0, 16], box: [-42, -42, 84, 84], handheld: true },
    kimlik:       { grip: [0, 6], face: [0, -2, 12], box: [-42, -26, 84, 50], handheld: true },
  };

  const draw = {
    simit(c, o, ink, lw, shade) {
      const col = o.color || '#d4923a', acc = o.accent || '#f3d7a0';
      oval(c, 0, 0, 34, 34, col, lw, ink);
      cel(c, () => ell(c, 0, 0, 34, 34), [-34, -34, 68, 68], shade);
      oval(c, 0, 0, 14, 14, '#f4efe4', lw * .7, ink);
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * TAU0;
        oval(c, Math.cos(a) * 24, Math.sin(a) * 24, 2.4, 1.6, acc, 0, ink, a);
      }
      gloss(c, -12, -14, 8, 4);
    },
    cay(c, o, ink, lw, shade) {
      const col = o.color || '#c45a2a', acc = o.accent || '#f4efe4';
      steam(c, 0, -48, o.t, ink);
      const glass = () => {
        c.beginPath();
        c.moveTo(-16, -42); c.lineTo(-10, -8); c.quadraticCurveTo(-18, 8, -20, 22);
        c.lineTo(20, 22); c.quadraticCurveTo(18, 8, 10, -8); c.lineTo(16, -42); c.closePath();
      };
      glass(); paint(c, acc, lw, ink);
      c.save(); glass(); c.clip();
      c.fillStyle = col; c.fillRect(-22, -18, 44, 42);
      c.restore();
      oval(c, 0, 26, 26, 6, '#e8dcc8', lw * .55, ink);
      gloss(c, -8, -28, 5, 10);
    },
    doner(c, o, ink, lw, shade) {
      const col = o.color || '#f0d7a2', acc = o.accent || '#c45a32';
      const wrap = () => {
        c.beginPath();
        c.moveTo(-28, -18); c.quadraticCurveTo(-32, 8, -16, 42);
        c.lineTo(16, 42); c.quadraticCurveTo(32, 8, 28, -18); c.closePath();
      };
      wrap(); paint(c, col, lw, ink);
      cel(c, wrap, [-32, -18, 64, 60], shade);
      stroke(c, -18, 8, 18, 14, 3, '#e0c48a');
      stroke(c, -16, 22, 16, 26, 2.4, '#e0c48a');
      oval(c, -10, -22, 14, 10, acc, lw * .55, ink);
      oval(c, 8, -26, 13, 11, '#8a3a22', lw * .55, ink);
      oval(c, 0, -32, 12, 9, acc, lw * .5, ink);
      oval(c, -6, -18, 8, 5, '#6aaa4a', lw * .35, ink);
      oval(c, 10, -16, 7, 4, '#d94b4b', lw * .3, ink);
    },
    baklava(c, o, ink, lw, shade) {
      const col = o.color || '#e0b15a', acc = o.accent || '#6aaa4a';
      oval(c, 0, 8, 50, 16, '#f4efe4', lw, ink);
      for (const [x, y] of [[-24, -4], [0, -8], [24, -4]]) {
        poly(c, [[x, y - 16], [x + 16, y], [x, y + 16], [x - 16, y]], col, lw * .65, ink);
        stroke(c, x - 8, y - 4, x + 8, y - 4, 1.8, '#c4923a');
        stroke(c, x - 8, y + 4, x + 8, y + 4, 1.8, '#c4923a');
        oval(c, x, y, 4.5, 4.5, acc, lw * .3, ink);
      }
      cel(c, () => ell(c, 0, 8, 50, 16), [-50, -8, 100, 32], shade);
    },
    karpuz(c, o, ink, lw, shade) {
      const slice = o.open !== 0;
      if (slice) {
        const rind = () => { c.beginPath(); c.moveTo(-50, 18); c.quadraticCurveTo(0, -48, 50, 18); c.closePath(); };
        rind(); paint(c, '#3f8f42', lw, ink);
        c.save(); rind(); c.clip();
        c.beginPath(); c.moveTo(-40, 16); c.quadraticCurveTo(0, -34, 40, 16); c.closePath();
        paint(c, '#e24b55', 0, ink);
        for (const [x, y] of [[-12, 2], [8, -4], [0, 10], [18, 8]]) oval(c, x, y, 2.2, 3.2, '#2a1a18', 0, ink);
        c.restore();
      } else {
        oval(c, 0, 0, 48, 32, '#3f8f42', lw, ink);
        cel(c, () => ell(c, 0, 0, 48, 32), [-48, -32, 96, 64], shade);
        for (const x of [-24, -8, 8, 24]) stroke(c, x, -26, x * .7, 26, 3, '#2f6d34');
      }
    },
    ayran(c, o, ink, lw, shade) {
      const col = o.color || '#f7f4ea', acc = o.accent || '#d94b4b';
      box(c, -22, -42, 44, 72, col, 8, lw, ink);
      cel(c, () => rr(c, -22, -42, 44, 72, 8), [-22, -42, 44, 72], shade);
      oval(c, 0, -42, 22, 8, '#fff', lw * .6, ink);
      oval(c, 0, -44, 16, 5, '#fff8', 0, ink);
      box(c, -22, -8, 44, 14, acc, 2, lw * .45, ink);
      gloss(c, -10, -22, 6, 12);
    },
    kebap(c, o, ink, lw, shade) {
      stroke(c, 0, -68, 0, 62, 6, '#c4a06a');
      poly(c, [[-4, -68], [4, -68], [0, -76]], '#d9dee6', lw * .4, ink);
      const bits = [[-42, '#c45a32'], [-24, '#f0d7a2'], [-8, '#8a3a22'], [10, '#d4783a'], [26, '#6aaa4a']];
      bits.forEach(([y, col]) => {
        oval(c, 0, y, 18, 10, col, lw * .65, ink);
      });
      cel(c, () => ell(c, 0, -8, 18, 10), [-18, -18, 36, 20], shade);
    },
    lahmacun(c, o, ink, lw, shade) {
      oval(c, 0, 0, 50, 20, '#e8c98a', lw, ink);
      cel(c, () => ell(c, 0, 0, 50, 20), [-50, -20, 100, 40], shade);
      oval(c, 0, 0, 40, 14, '#c45a32', lw * .4, ink);
      for (const [x, y] of [[-16, -2], [4, 4], [18, -4], [-4, 6]]) oval(c, x, y, 4, 2.4, '#6aaa4a', 0, ink);
    },
    borek(c, o, ink, lw, shade) {
      const col = o.color || '#e8c06a';
      poly(c, [[-44, 16], [0, -22], [44, 16]], col, lw, ink);
      cel(c, () => { c.beginPath(); c.moveTo(-44, 16); c.lineTo(0, -22); c.lineTo(44, 16); c.closePath(); }, [-44, -22, 88, 38], shade);
      stroke(c, -20, 8, 20, 8, 2.4, '#c4923a');
      stroke(c, -10, 0, 10, 0, 2.2, '#c4923a');
    },
    dondurma(c, o, ink, lw, shade) {
      poly(c, [[-16, 8], [16, 8], [0, 52]], '#e0b15a', lw, ink);
      stroke(c, -8, 22, 8, 22, 2, '#c4923a');
      stroke(c, -5, 34, 5, 34, 2, '#c4923a');
      oval(c, 0, -8, 22, 20, o.color || '#f4a0b8', lw, ink);
      oval(c, -8, -28, 16, 14, o.accent || '#f7f4ea', lw * .7, ink);
      oval(c, 10, -26, 14, 13, '#8ad0f0', lw * .7, ink);
      cel(c, () => ell(c, 0, -8, 22, 20), [-22, -28, 44, 40], shade);
    },
    kahve(c, o, ink, lw, shade) {
      steam(c, 0, -28, o.t, ink);
      oval(c, 0, 16, 28, 7, '#e8dcc8', lw * .55, ink);
      const cup = () => { c.beginPath(); c.moveTo(-18, -18); c.lineTo(-14, 12); c.quadraticCurveTo(0, 18, 14, 12); c.lineTo(18, -18); c.closePath(); };
      cup(); paint(c, o.color || '#f4efe4', lw, ink);
      c.save(); cup(); c.clip(); c.fillStyle = '#5a3324'; c.fillRect(-20, -8, 40, 28); c.restore();
      c.beginPath(); c.arc(22, -2, 10, -1.1, 1.1); c.lineWidth = lw; c.strokeStyle = ink; c.stroke();
      gloss(c, -8, -12, 5, 6);
    },
    gazoz(c, o, ink, lw, shade) {
      const col = o.color || '#3f8f62';
      box(c, -8, -58, 16, 14, '#d94b4b', 3, lw * .6, ink);
      const body = () => rr(c, -16, -44, 32, 78, 8);
      box(c, -16, -44, 32, 78, col, 8, lw, ink);
      cel(c, body, [-16, -44, 32, 78], shade);
      box(c, -16, -8, 32, 16, '#f4efe4', 2, lw * .4, ink);
      oval(c, -4, -22, 3, 3, '#fff8', 0, ink);
      oval(c, 5, -14, 2.4, 2.4, '#fff8', 0, ink);
      gloss(c, -8, -28, 4, 12);
    },
    sise(c, o, ink, lw, shade) {
      box(c, -7, -60, 14, 16, '#7ad0ff', 3, lw * .55, ink);
      const body = () => rr(c, -14, -44, 28, 78, 8);
      box(c, -14, -44, 28, 78, o.color || '#b9e4f5', 8, lw, ink);
      cel(c, body, [-14, -44, 28, 78], shade);
      c.save(); body(); c.clip(); c.fillStyle = '#7ec4e0'; c.fillRect(-16, -8, 32, 44); c.restore();
      gloss(c, -6, -28, 4, 12);
    },
    elma(c, o, ink, lw, shade) {
      oval(c, 0, 4, 28, 30, o.color || '#d94b4b', lw, ink);
      cel(c, () => ell(c, 0, 4, 28, 30), [-28, -26, 56, 60], shade);
      stroke(c, 0, -24, 2, -36, 3.2, '#6a4328');
      oval(c, 10, -32, 10, 5, '#6aaa4a', lw * .4, ink, -.4);
      gloss(c, -10, -8, 7, 5);
    },
    muz(c, o, ink, lw, shade) {
      const col = o.color || '#f0d24a';
      c.beginPath();
      c.moveTo(-36, 16); c.quadraticCurveTo(-8, -36, 38, -8);
      c.quadraticCurveTo(8, -8, -22, 22); c.closePath();
      paint(c, col, lw, ink);
      cel(c, () => { c.beginPath(); c.moveTo(-36, 16); c.quadraticCurveTo(-8, -36, 38, -8); c.quadraticCurveTo(8, -8, -22, 22); c.closePath(); }, [-40, -36, 82, 60], shade);
      oval(c, 38, -10, 5, 4, '#6a4328', lw * .4, ink);
      oval(c, -34, 18, 5, 4, '#6a4328', lw * .4, ink);
    },
    peynir(c, o, ink, lw, shade) {
      poly(c, [[-40, 16], [-28, -18], [40, -8], [36, 18]], o.color || '#f0d24a', lw, ink);
      cel(c, () => { c.beginPath(); c.moveTo(-40, 16); c.lineTo(-28, -18); c.lineTo(40, -8); c.lineTo(36, 18); c.closePath(); }, [-40, -18, 80, 36], shade);
      oval(c, -8, 2, 6, 5, '#e0b84a', lw * .35, ink);
      oval(c, 14, 4, 5, 4, '#e0b84a', lw * .35, ink);
      oval(c, 4, -6, 4, 3.2, '#e0b84a', lw * .3, ink);
    },
    balikizgara(c, o, ink, lw, shade) {
      const col = o.color || '#7aa0b8';
      oval(c, 4, 0, 42, 16, col, lw, ink);
      cel(c, () => ell(c, 4, 0, 42, 16), [-38, -16, 84, 32], shade);
      poly(c, [[-38, 0], [-56, -14], [-56, 14]], col, lw * .7, ink);
      oval(c, 28, -4, 3.2, 3.2, ink, 0, ink);
      stroke(c, -8, -8, 18, 8, 2, '#5a7a90');
      stroke(c, 4, -10, 22, 6, 2, '#5a7a90');
    },
    tost(c, o, ink, lw, shade) {
      box(c, -40, -18, 80, 36, o.color || '#e8c06a', 6, lw, ink);
      cel(c, () => rr(c, -40, -18, 80, 36, 6), [-40, -18, 80, 36], shade);
      box(c, -32, -8, 64, 8, '#f0d24a', 2, lw * .35, ink);
      box(c, -32, 2, 64, 6, '#d94b4b', 2, lw * .3, ink);
      stroke(c, -28, -14, 28, 14, 2.2, '#c4923a');
    },
    yumurta(c, o, ink, lw, shade) {
      oval(c, 0, 2, 20, 28, o.color || '#f7f1e4', lw, ink);
      cel(c, () => ell(c, 0, 2, 20, 28), [-20, -26, 40, 56], shade);
      gloss(c, -6, -10, 6, 8);
    },
    lokum(c, o, ink, lw, shade) {
      const cols = [o.color || '#f4a0b8', '#f7f4ea', '#f0d24a'];
      cols.forEach((col, i) => box(c, -36 + i * 24, -12, 22, 24, col, 4, lw * .7, ink));
      for (let i = 0; i < 8; i++) oval(c, -28 + (i % 4) * 8, -4 + Math.floor(i / 4) * 10, 1.4, 1.4, '#fff', 0, ink);
    },
    utu(c, o, ink, lw, shade) {
      const col = o.color || '#d94b4b';
      box(c, -8, -36, 28, 16, '#3f4a5c', 6, lw, ink);
      const body = () => { c.beginPath(); c.moveTo(-42, 16); c.lineTo(-28, -16); c.lineTo(28, -16); c.lineTo(44, 16); c.closePath(); };
      body(); paint(c, col, lw, ink);
      cel(c, body, [-42, -16, 86, 32], shade);
      box(c, -40, 14, 82, 8, '#d9dee6', 2, lw * .5, ink);
    },
    sabun(c, o, ink, lw, shade) {
      box(c, -30, -12, 60, 24, o.color || '#f4a0c8', 10, lw, ink);
      cel(c, () => rr(c, -30, -12, 60, 24, 10), [-30, -12, 60, 24], shade);
      gloss(c, -10, -4, 10, 4);
    },
    disfircasi(c, o, ink, lw, shade) {
      box(c, -6, -8, 12, 52, o.color || '#7ad0ff', 4, lw, ink);
      box(c, -10, -48, 20, 42, '#f4efe4', 4, lw, ink);
      for (let i = 0; i < 4; i++) stroke(c, -6, -42 + i * 8, 6, -42 + i * 8, 2.4, o.accent || '#d94b4b');
    },
    tuvaletkagidi(c, o, ink, lw, shade) {
      oval(c, 0, 0, 26, 26, o.color || '#f7f4ea', lw, ink);
      cel(c, () => ell(c, 0, 0, 26, 26), [-26, -26, 52, 52], shade);
      oval(c, 0, 0, 10, 10, '#e8dcc8', lw * .55, ink);
      stroke(c, 18, 16, 28, 28, 6, '#f7f4ea');
    },
    sunger(c, o, ink, lw, shade) {
      box(c, -34, -14, 68, 28, o.color || '#f0d24a', 6, lw, ink);
      cel(c, () => rr(c, -34, -14, 68, 28, 6), [-34, -14, 68, 28], shade);
      box(c, -34, 2, 68, 12, o.accent || '#6aaa4a', 4, lw * .45, ink);
      for (const [x, y] of [[-16, -6], [0, -4], [14, -8], [8, 0]]) oval(c, x, y, 2.2, 2.2, '#e0b84a', 0, ink);
    },
    aski(c, o, ink, lw, shade) {
      c.beginPath(); c.arc(0, -28, 10, Math.PI, 0); c.lineWidth = lw; c.strokeStyle = ink; c.stroke();
      poly(c, [[0, -18], [-40, 16], [40, 16]], o.color || '#c4a06a', lw, ink);
      stroke(c, -28, 16, 28, 16, 4, ink);
    },
    ayna(c, o, ink, lw, shade) {
      box(c, -6, 22, 12, 36, '#c4a06a', 3, lw, ink);
      oval(c, 0, -8, 28, 36, o.color || '#c9a15a', lw, ink);
      oval(c, 0, -8, 20, 28, '#b9e4f5', lw * .55, ink);
      gloss(c, -8, -18, 6, 10);
    },
    mum(c, o, ink, lw, shade) {
      box(c, -10, -18, 20, 48, o.color || '#f7f1e4', 4, lw, ink);
      stroke(c, 0, -18, 0, -28, 2.4, ink);
      oval(c, 0, -38, 7, 12, '#f0a03a', lw * .5, ink);
      oval(c, 0, -36, 3, 6, '#ffe58a', 0, ink);
    },
    copkutusu(c, o, ink, lw, shade) {
      box(c, -28, -36, 56, 16, o.accent || '#6d7582', 4, lw, ink);
      const body = () => { c.beginPath(); c.moveTo(-26, -20); c.lineTo(-30, 40); c.lineTo(30, 40); c.lineTo(26, -20); c.closePath(); };
      body(); paint(c, o.color || '#8b93a0', lw, ink);
      cel(c, body, [-30, -20, 60, 60], shade);
      stroke(c, -10, -28, 10, -28, 3, ink);
    },
    havlu(c, o, ink, lw, shade) {
      box(c, -42, -14, 84, 28, o.color || '#7ad0ff', 6, lw, ink);
      cel(c, () => rr(c, -42, -14, 84, 28, 6), [-42, -14, 84, 28], shade);
      stroke(c, -30, -4, 30, -4, 3, o.accent || '#f4efe4');
      stroke(c, -30, 6, 30, 6, 3, o.accent || '#f4efe4');
    },
    catal(c, o, ink, lw, shade) {
      box(c, -5, -8, 10, 52, '#d9dee6', 3, lw, ink);
      for (const x of [-10, -3, 4, 11]) stroke(c, x, -8, x, -42, 3.2, ink);
      stroke(c, -10, -8, 11, -8, 3.2, ink);
    },
    vazo(c, o, ink, lw, shade) {
      const body = () => { c.beginPath(); c.moveTo(-12, -28); c.quadraticCurveTo(-28, 0, -18, 32); c.lineTo(18, 32); c.quadraticCurveTo(28, 0, 12, -28); c.closePath(); };
      body(); paint(c, o.color || '#6a8fbf', lw, ink);
      cel(c, body, [-28, -28, 56, 60], shade);
      oval(c, 0, -28, 14, 6, '#8fb0d4', lw * .5, ink);
      oval(c, -8, -42, 8, 8, '#d94b4b', lw * .4, ink);
      oval(c, 8, -46, 7, 7, '#f0d24a', lw * .4, ink);
    },
    tornavida(c, o, ink, lw, shade) {
      box(c, -8, -4, 16, 48, o.color || '#d94b4b', 5, lw, ink);
      box(c, -4, -48, 8, 46, '#d9dee6', 2, lw * .6, ink);
      poly(c, [[-5, -48], [5, -48], [3, -56], [-3, -56]], '#8b93a0', lw * .4, ink);
    },
    ingiliz(c, o, ink, lw, shade) {
      box(c, -8, -4, 16, 56, o.color || '#8b93a0', 4, lw, ink);
      cel(c, () => rr(c, -8, -4, 16, 56, 4), [-8, -4, 16, 56], shade);
      poly(c, [[-20, -18], [-20, -48], [-6, -48], [-6, -32], [8, -32], [8, -52], [22, -52], [22, -18], [8, -18], [8, -8], [-6, -8], [-6, -18]], '#d9dee6', lw, ink);
      oval(c, 0, 10, 5, 5, '#3f4a5c', lw * .4, ink);
    },
    testere(c, o, ink, lw, shade) {
      box(c, -50, -8, 28, 22, o.color || '#c4a06a', 4, lw, ink);
      poly(c, [[-22, -10], [52, -10], [52, 8], [-22, 8]], '#d9dee6', lw, ink);
      for (let i = 0; i < 8; i++) poly(c, [[-16 + i * 8, 8], [-12 + i * 8, 16], [-8 + i * 8, 8]], '#d9dee6', lw * .35, ink);
    },
    pense(c, o, ink, lw, shade) {
      stroke(c, -10, 42, -4, -8, 8, o.color || '#d94b4b');
      stroke(c, 10, 42, 4, -8, 8, o.color || '#d94b4b');
      stroke(c, -10, 42, -4, -8, 4, ink);
      stroke(c, 10, 42, 4, -8, 4, ink);
      poly(c, [[-10, -8], [10, -8], [6, -42], [-6, -42]], '#d9dee6', lw, ink);
      oval(c, 0, -4, 5, 5, '#3f4a5c', lw * .4, ink);
    },
    metre(c, o, ink, lw, shade) {
      box(c, -28, -18, 48, 36, o.color || '#f0d24a', 8, lw, ink);
      oval(c, -4, 0, 10, 10, '#f4efe4', lw * .5, ink);
      box(c, 16, -6, 28, 12, '#f7f1e4', 2, lw * .5, ink);
      for (let i = 0; i < 4; i++) stroke(c, 20 + i * 6, -6, 20 + i * 6, -1, 1.6, ink);
    },
    boyafircasi(c, o, ink, lw, shade) {
      box(c, -6, -4, 12, 48, o.color || '#c4a06a', 3, lw, ink);
      box(c, -12, -22, 24, 20, '#d9dee6', 2, lw * .6, ink);
      box(c, -14, -48, 28, 28, o.accent || '#d94b4b', 4, lw, ink);
    },
    kurek(c, o, ink, lw, shade) {
      box(c, -5, -28, 10, 78, '#c4a06a', 3, lw, ink);
      poly(c, [[-22, -28], [22, -28], [16, -62], [-16, -62]], o.color || '#8b93a0', lw, ink);
    },
    balta(c, o, ink, lw, shade) {
      box(c, -6, -6, 12, 64, '#c4a06a', 3, lw, ink);
      const head = () => {
        c.beginPath();
        c.moveTo(-10, -18); c.lineTo(-8, -48); c.quadraticCurveTo(18, -56, 42, -36);
        c.quadraticCurveTo(28, -22, 18, -8); c.lineTo(-10, -8); c.closePath();
      };
      head(); paint(c, o.color || '#8b93a0', lw, ink);
      cel(c, head, [-10, -56, 52, 48], shade);
      stroke(c, 28, -40, 34, -22, 2.4, '#d9dee6');
    },
    halat(c, o, ink, lw, shade) {
      c.beginPath(); c.arc(0, 0, 22, 0, TAU0); c.lineWidth = 12; c.strokeStyle = o.color || '#c4a06a'; c.stroke();
      c.beginPath(); c.arc(0, 0, 22, 0, TAU0); c.lineWidth = lw; c.strokeStyle = ink; c.stroke();
      c.beginPath(); c.arc(0, 0, 10, 0, TAU0); c.lineWidth = 8; c.strokeStyle = o.color || '#c4a06a'; c.stroke();
    },
    merdiven(c, o, ink, lw, shade) {
      box(c, -28, -108, 8, 128, o.color || '#c4a06a', 2, lw, ink);
      box(c, 20, -108, 8, 128, o.color || '#c4a06a', 2, lw, ink);
      for (const y of [-92, -68, -44, -20, 4]) box(c, -26, y, 52, 8, o.accent || '#e0b15a', 2, lw * .55, ink);
    },
    scooter(c, o, ink, lw, shade) {
      wheel(c, -38, 26, 20, ink, lw);
      wheel(c, 42, 26, 20, ink, lw);
      box(c, -34, 8, 74, 12, o.color || '#d94b4b', 5, lw, ink);
      stroke(c, 32, 8, 36, -52, 7, ink);
      stroke(c, 18, -52, 54, -52, 7, ink);
      box(c, 28, -62, 18, 12, '#3f4a5c', 3, lw * .5, ink);
      box(c, -18, -2, 22, 10, o.accent || '#f0c43a', 3, lw * .4, ink);
    },
    bisiklet(c, o, ink, lw, shade) {
      wheel(c, -46, 26, 26, ink, lw);
      wheel(c, 46, 26, 26, ink, lw);
      stroke(c, -46, 26, -10, -22, 6, ink);
      stroke(c, -10, -22, 32, 26, 6, ink);
      stroke(c, -10, -22, 22, -22, 6, ink);
      stroke(c, 22, -22, 46, 26, 6, ink);
      stroke(c, 22, -22, 32, -48, 6, ink);
      stroke(c, 18, -48, 50, -48, 6, ink);
      box(c, -22, -30, 26, 10, o.color || '#3f8f62', 3, lw * .5, ink);
      oval(c, -10, 26, 6, 6, '#d9dee6', lw * .4, ink);
    },
    otobus(c, o, ink, lw, shade) {
      const body = () => rr(c, -84, -36, 168, 52, 10);
      box(c, -84, -36, 168, 52, o.color || '#f0c43a', 10, lw, ink);
      cel(c, body, [-84, -36, 168, 52], shade);
      for (const x of [-62, -28, 6, 40]) box(c, x, -28, 26, 20, '#b9e4f5', 3, lw * .45, ink);
      box(c, 58, -28, 18, 28, '#b9e4f5', 3, lw * .45, ink);
      wheel(c, -48, 22, 12, ink, lw);
      wheel(c, 48, 22, 12, ink, lw);
    },
    ucak(c, o, ink, lw, shade) {
      poly(c, [[-8, 0], [-36, -48], [34, -8]], o.accent || '#d94b4b', lw, ink);
      poly(c, [[-8, 6], [-28, 46], [32, 12]], o.accent || '#d94b4b', lw, ink);
      const body = () => {
        c.beginPath();
        c.moveTo(-72, 2); c.quadraticCurveTo(-80, -10, -50, -14);
        c.lineTo(46, -14); c.quadraticCurveTo(82, -8, 86, 4);
        c.quadraticCurveTo(72, 16, 38, 16); c.lineTo(-48, 16);
        c.quadraticCurveTo(-74, 14, -72, 2); c.closePath();
      };
      body(); paint(c, o.color || '#f4efe4', lw, ink);
      cel(c, body, [-80, -14, 166, 30], shade);
      poly(c, [[-58, -10], [-82, -38], [-46, -12]], '#d94b4b', lw * .6, ink);
      poly(c, [[-62, 10], [-78, 28], [-48, 14]], '#d94b4b', lw * .5, ink);
      oval(c, 54, -2, 12, 8, '#b9e4f5', lw * .4, ink);
      for (const x of [-18, -2, 14, 30]) oval(c, x, -2, 4.5, 4.5, '#b9e4f5', lw * .3, ink);
    },
    tekne(c, o, ink, lw, shade) {
      poly(c, [[-62, 8], [62, 8], [48, 28], [-48, 28]], o.color || '#c45a32', lw, ink);
      box(c, -18, -22, 40, 30, '#f4efe4', 4, lw, ink);
      box(c, -8, -16, 16, 12, '#b9e4f5', 2, lw * .4, ink);
      stroke(c, 8, -22, 8, -42, 3, ink);
      poly(c, [[8, -42], [28, -28], [8, -22]], '#d94b4b', lw * .5, ink);
    },
    kamyon(c, o, ink, lw, shade) {
      box(c, -84, -28, 92, 44, o.color || '#6a8fbf', 6, lw, ink);
      cel(c, () => rr(c, -84, -28, 92, 44, 6), [-84, -28, 92, 44], shade);
      box(c, 10, -36, 62, 52, o.accent || '#d94b4b', 8, lw, ink);
      box(c, 28, -28, 28, 18, '#b9e4f5', 3, lw * .45, ink);
      wheel(c, -52, 22, 12, ink, lw);
      wheel(c, 42, 22, 12, ink, lw);
    },
    motosiklet(c, o, ink, lw, shade) {
      wheel(c, -42, 26, 22, ink, lw);
      wheel(c, 44, 26, 22, ink, lw);
      box(c, -22, -10, 50, 18, o.color || '#d94b4b', 6, lw, ink);
      stroke(c, 20, -10, 36, -32, 6, ink);
      stroke(c, 20, -32, 52, -32, 6, ink);
      box(c, -34, -20, 26, 12, '#3f4a5c', 3, lw * .5, ink);
      oval(c, 8, -16, 10, 8, o.accent || '#f0c43a', lw * .4, ink);
    },
    keman(c, o, ink, lw, shade) {
      const col = o.color || '#c4783a';
      const body = () => {
        c.beginPath();
        c.moveTo(0, -18);
        c.bezierCurveTo(22, -18, 28, 2, 18, 14);
        c.bezierCurveTo(30, 28, 26, 58, 0, 62);
        c.bezierCurveTo(-26, 58, -30, 28, -18, 14);
        c.bezierCurveTo(-28, 2, -22, -18, 0, -18);
        c.closePath();
      };
      body(); paint(c, col, lw, ink);
      cel(c, body, [-30, -18, 60, 80], shade);
      box(c, -5, -78, 10, 62, '#6a4328', 3, lw * .55, ink);
      box(c, -12, -90, 24, 14, '#3f2a1c', 2, lw * .5, ink);
      stroke(c, -8, 18, -8, 32, 2.2, ink);
      stroke(c, 8, 18, 8, 32, 2.2, ink);
      stroke(c, -3, -76, -3, 50, 1.5, '#f4efe4');
      stroke(c, 3, -76, 3, 50, 1.5, '#f4efe4');
    },
    piyano(c, o, ink, lw, shade) {
      box(c, -64, -42, 128, 36, o.color || '#2b2430', 4, lw, ink);
      cel(c, () => rr(c, -64, -42, 128, 36, 4), [-64, -42, 128, 36], shade);
      box(c, -68, -8, 136, 28, '#3a3038', 3, lw, ink);
      box(c, -60, 0, 120, 22, '#f7f4ea', 2, lw * .5, ink);
      for (let i = 0; i < 8; i++) box(c, -54 + i * 14, 0, 7, 12, '#221c22', 1, 0, ink);
    },
    zurna(c, o, ink, lw, shade) {
      poly(c, [[-5, -58], [5, -58], [10, 18], [-10, 18]], o.color || '#c4a06a', lw, ink);
      poly(c, [[-10, 16], [10, 16], [24, 48], [-24, 48]], o.accent || '#8a5a28', lw, ink);
      oval(c, 0, 50, 26, 8, '#c4a06a', lw * .55, ink);
      for (const y of [-36, -20, -4, 10]) oval(c, 0, y, 3, 3, ink, 0, ink);
    },
    ney(c, o, ink, lw, shade) {
      box(c, -6, -68, 12, 124, o.color || '#e0c48a', 5, lw, ink);
      for (const y of [-40, -20, 0, 20, 40]) oval(c, 0, y, 2.4, 2.4, ink, 0, ink);
    },
    saz(c, o, ink, lw, shade) {
      const body = () => {
        c.beginPath();
        c.moveTo(0, -8);
        c.quadraticCurveTo(34, 8, 30, 42);
        c.quadraticCurveTo(22, 72, 0, 74);
        c.quadraticCurveTo(-22, 72, -30, 42);
        c.quadraticCurveTo(-34, 8, 0, -8);
        c.closePath();
      };
      body(); paint(c, o.color || '#c4783a', lw, ink);
      cel(c, body, [-34, -8, 68, 82], shade);
      box(c, -4, -108, 8, 104, '#6a4328', 2, lw * .5, ink);
      box(c, -12, -120, 24, 14, '#3f2a1c', 2, lw * .5, ink);
      oval(c, 0, 36, 9, 9, '#3f2a1c', lw * .4, ink);
      stroke(c, -2, -106, -2, 58, 1.4, '#f4efe4');
      stroke(c, 2, -106, 2, 58, 1.4, '#f4efe4');
    },
    korna(c, o, ink, lw, shade) {
      box(c, -40, -8, 22, 16, o.color || '#f0c43a', 4, lw, ink);
      poly(c, [[-18, -6], [28, -22], [28, 22], [-18, 6]], o.accent || '#f0c43a', lw, ink);
      oval(c, 30, 0, 6, 16, '#e0b84a', lw * .5, ink);
    },
    zimba(c, o, ink, lw, shade) {
      box(c, -36, -4, 72, 16, o.color || '#d94b4b', 4, lw, ink);
      box(c, -36, -16, 52, 14, '#3f4a5c', 4, lw, ink);
    },
    hesap(c, o, ink, lw, shade) {
      box(c, -26, -40, 52, 72, o.color || '#3f4a5c', 8, lw, ink);
      box(c, -18, -32, 36, 16, '#b9e4f5', 3, lw * .45, ink);
      for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++)
        box(c, -18 + k * 13, -8 + r * 14, 10, 10, '#d9dee6', 2, lw * .3, ink);
    },
    pano(c, o, ink, lw, shade) {
      box(c, -34, -48, 68, 92, o.color || '#c4a06a', 4, lw, ink);
      box(c, -26, -36, 52, 72, '#f7f4ea', 2, lw * .45, ink);
      box(c, -12, -54, 24, 12, '#8b93a0', 3, lw * .5, ink);
      stroke(c, -16, -16, 16, -16, 2, '#8b93a0');
      stroke(c, -16, -4, 12, -4, 2, '#8b93a0');
    },
    yazici(c, o, ink, lw, shade) {
      box(c, -44, -18, 88, 40, o.color || '#d9dee6', 6, lw, ink);
      cel(c, () => rr(c, -44, -18, 88, 40, 6), [-44, -18, 88, 40], shade);
      box(c, -28, -32, 56, 16, '#f7f4ea', 2, lw * .5, ink);
      box(c, -20, 8, 40, 8, '#3f4a5c', 2, lw * .4, ink);
    },
    klavye(c, o, ink, lw, shade) {
      box(c, -56, -14, 112, 28, o.color || '#3f4a5c', 5, lw, ink);
      for (let r = 0; r < 2; r++) for (let k = 0; k < 8; k++)
        box(c, -50 + k * 13, -10 + r * 12, 10, 8, '#d9dee6', 1, 0, ink);
    },
    mouse(c, o, ink, lw, shade) {
      oval(c, 0, 2, 16, 22, o.color || '#d9dee6', lw, ink);
      stroke(c, 0, -18, 0, -2, 2, ink);
      oval(c, 0, -8, 3, 5, '#3f4a5c', lw * .3, ink);
    },
    sirtcantasi(c, o, ink, lw, shade) {
      box(c, -28, -28, 56, 68, o.color || '#3f8f62', 10, lw, ink);
      cel(c, () => rr(c, -28, -28, 56, 68, 10), [-28, -28, 56, 68], shade);
      box(c, -18, -8, 36, 22, o.accent || '#2f6d34', 4, lw * .5, ink);
      stroke(c, -16, -28, -22, -48, 5, ink);
      stroke(c, 16, -28, 22, -48, 5, ink);
    },
    cetvel(c, o, ink, lw, shade) {
      box(c, -56, -8, 112, 16, o.color || '#f0d24a', 2, lw, ink);
      for (let i = 0; i < 10; i++) stroke(c, -48 + i * 10, -8, -48 + i * 10, i % 2 ? -2 : 2, 1.6, ink);
    },
    silgi(c, o, ink, lw, shade) {
      box(c, -22, -10, 44, 20, o.color || '#f4a0b8', 4, lw, ink);
      box(c, -22, -10, 14, 20, '#f7f4ea', 3, lw * .4, ink);
    },
    tahta(c, o, ink, lw, shade) {
      box(c, -56, -42, 112, 72, o.color || '#2f6d4a', 4, lw, ink);
      box(c, -60, 28, 120, 8, '#c4a06a', 2, lw * .5, ink);
      stroke(c, -28, -8, 8, -8, 3, '#f7f4ea');
      stroke(c, -20, 6, 24, 6, 3, '#f7f4ea');
    },
    kure(c, o, ink, lw, shade) {
      oval(c, 0, -8, 28, 28, o.color || '#7ec4e0', lw, ink);
      cel(c, () => ell(c, 0, -8, 28, 28), [-28, -36, 56, 56], shade);
      oval(c, -6, -10, 10, 8, '#6aaa4a', 0, ink);
      oval(c, 10, 0, 8, 6, '#6aaa4a', 0, ink);
      box(c, -4, 20, 8, 16, '#c4a06a', 2, lw * .5, ink);
      box(c, -16, 34, 32, 8, '#8a5a28', 2, lw * .5, ink);
    },
    karne(c, o, ink, lw, shade) {
      box(c, -34, -44, 68, 84, o.color || '#f4efe4', 4, lw, ink);
      box(c, -34, -44, 68, 16, o.accent || '#d94b4b', 3, lw * .5, ink);
      stroke(c, -20, -12, 20, -12, 2, '#8b93a0');
      stroke(c, -20, 2, 16, 2, 2, '#8b93a0');
      stroke(c, -20, 16, 18, 16, 2, '#8b93a0');
    },
    yuzuk(c, o, ink, lw, shade) {
      c.beginPath(); c.arc(0, 8, 18, 0, TAU0); c.lineWidth = 9; c.strokeStyle = o.color || '#f0c43a'; c.stroke();
      c.beginPath(); c.arc(0, 8, 18, 0, TAU0); c.lineWidth = lw * .6; c.strokeStyle = ink; c.stroke();
      poly(c, [[0, -22], [10, -10], [0, -2], [-10, -10]], o.accent || '#7ad0ff', lw * .55, ink);
    },
    buket(c, o, ink, lw, shade) {
      stroke(c, -8, 8, -4, 48, 3, '#3f8f42');
      stroke(c, 0, 8, 0, 50, 3, '#3f8f42');
      stroke(c, 8, 8, 6, 48, 3, '#3f8f42');
      oval(c, -12, -8, 12, 12, '#d94b4b', lw * .55, ink);
      oval(c, 10, -10, 12, 12, '#f0d24a', lw * .55, ink);
      oval(c, 0, -22, 13, 13, '#f4a0b8', lw * .55, ink);
      poly(c, [[-16, 18], [16, 18], [10, 36], [-10, 36]], '#f7f4ea', lw * .5, ink);
    },
    dugunpastasi(c, o, ink, lw, shade) {
      box(c, -40, 8, 80, 24, o.color || '#f7f4ea', 4, lw, ink);
      box(c, -28, -16, 56, 24, '#f4a0b8', 4, lw, ink);
      box(c, -16, -40, 32, 24, '#f7f4ea', 4, lw, ink);
      oval(c, 0, -48, 8, 8, '#d94b4b', lw * .4, ink);
    },
    kadeh(c, o, ink, lw, shade) {
      const bowl = () => { c.beginPath(); c.moveTo(-16, -42); c.quadraticCurveTo(-18, -8, 0, -4); c.quadraticCurveTo(18, -8, 16, -42); c.closePath(); };
      bowl(); paint(c, '#e8f6ff', lw, ink);
      c.save(); bowl(); c.clip(); c.fillStyle = o.color || '#d94b6a'; c.fillRect(-18, -22, 36, 22); c.restore();
      stroke(c, 0, -4, 0, 28, 3.2, ink);
      oval(c, 0, 32, 14, 4, '#e8dcc8', lw * .5, ink);
    },
    mendil(c, o, ink, lw, shade) {
      poly(c, [[-28, -8], [0, -22], [28, -8], [18, 18], [-18, 18]], o.color || '#f7f4ea', lw, ink);
      stroke(c, -8, 0, 8, 8, 2, '#d9dee6');
    },
    altin(c, o, ink, lw, shade) {
      oval(c, 0, 0, 22, 22, o.color || '#f0c43a', lw, ink);
      oval(c, 0, 0, 14, 14, '#ffe58a', lw * .45, ink);
      gloss(c, -6, -6, 5, 3);
    },
    stetoskop(c, o, ink, lw, shade) {
      c.beginPath();
      c.moveTo(-18, -28); c.quadraticCurveTo(-28, 8, -8, 22);
      c.moveTo(18, -28); c.quadraticCurveTo(28, 8, 8, 22);
      c.lineWidth = 6; c.strokeStyle = o.color || '#3f4a5c'; c.lineCap = 'round'; c.stroke();
      oval(c, -18, -32, 6, 6, '#d94b4b', lw * .4, ink);
      oval(c, 18, -32, 6, 6, '#d94b4b', lw * .4, ink);
      stroke(c, 0, 22, 0, 32, 5, ink);
      oval(c, 0, 42, 14, 14, '#d9dee6', lw, ink);
      oval(c, 0, 42, 6, 6, '#8b93a0', lw * .35, ink);
    },
    siringa(c, o, ink, lw, shade) {
      box(c, -8, -28, 16, 52, '#e8f6ff', 3, lw, ink);
      box(c, -10, 22, 20, 8, '#d9dee6', 2, lw * .5, ink);
      stroke(c, 0, -28, 0, -52, 2.4, ink);
      box(c, -4, -8, 8, 22, o.color || '#7ad0ff', 1, 0, ink);
    },
    bandaj(c, o, ink, lw, shade) {
      oval(c, 0, 0, 24, 16, o.color || '#f7f4ea', lw, ink);
      oval(c, 0, 0, 10, 7, '#e8dcc8', lw * .45, ink);
      stroke(c, 18, 8, 30, 16, 6, '#f7f4ea');
    },
    ilac(c, o, ink, lw, shade) {
      box(c, -14, -28, 28, 52, o.color || '#f4efe4', 6, lw, ink);
      box(c, -14, -36, 28, 12, o.accent || '#d94b4b', 3, lw * .55, ink);
      oval(c, 0, 0, 6, 6, '#d94b4b', lw * .35, ink);
    },
    termometre(c, o, ink, lw, shade) {
      box(c, -6, -48, 12, 72, '#f7f4ea', 6, lw, ink);
      oval(c, 0, 28, 10, 10, '#d94b4b', lw * .55, ink);
      box(c, -2, -8, 4, 36, '#d94b4b', 1, 0, ink);
    },
    sedye(c, o, ink, lw, shade) {
      box(c, -62, -8, 124, 16, o.color || '#d9dee6', 4, lw, ink);
      stroke(c, -70, 0, -62, 0, 5, ink);
      stroke(c, 62, 0, 70, 0, 5, ink);
      stroke(c, -40, 8, -40, 22, 4, ink);
      stroke(c, 40, 8, 40, 22, 4, ink);
      box(c, -28, -14, 56, 8, o.accent || '#7ad0ff', 2, lw * .4, ink);
    },
    kemik(c, o, ink, lw, shade) {
      oval(c, -32, -6, 10, 8, o.color || '#f7f1e4', lw, ink);
      oval(c, -32, 6, 10, 8, o.color || '#f7f1e4', lw, ink);
      oval(c, 32, -6, 10, 8, o.color || '#f7f1e4', lw, ink);
      oval(c, 32, 6, 10, 8, o.color || '#f7f1e4', lw, ink);
      box(c, -28, -6, 56, 12, o.color || '#f7f1e4', 4, lw, ink);
    },
    tasma(c, o, ink, lw, shade) {
      c.beginPath(); c.ellipse(0, 0, 26, 14, 0, 0, TAU0);
      c.lineWidth = 8; c.strokeStyle = o.color || '#d94b4b'; c.stroke();
      c.lineWidth = lw * .6; c.strokeStyle = ink; c.stroke();
      oval(c, 0, 14, 6, 6, '#f0c43a', lw * .4, ink);
    },
    mamakabi(c, o, ink, lw, shade) {
      oval(c, 0, 4, 30, 12, o.color || '#d94b4b', lw, ink);
      oval(c, 0, -2, 22, 8, '#c4a06a', lw * .45, ink);
    },
    kafes(c, o, ink, lw, shade) {
      box(c, -32, -28, 64, 64, o.color || '#d9dee6', 4, lw, ink);
      for (const x of [-16, 0, 16]) stroke(c, x, -26, x, 34, 2.4, ink);
      stroke(c, -30, 0, 30, 0, 2.4, ink);
      oval(c, 0, -36, 8, 8, '#f0c43a', lw * .45, ink);
    },
    cuzdan(c, o, ink, lw, shade) {
      box(c, -34, -18, 68, 36, o.color || '#6a4328', 6, lw, ink);
      cel(c, () => rr(c, -34, -18, 68, 36, 6), [-34, -18, 68, 36], shade);
      box(c, 8, -6, 22, 12, o.accent || '#f0c43a', 2, lw * .45, ink);
    },
    kumbara(c, o, ink, lw, shade) {
      oval(c, -4, 6, 34, 24, o.color || '#f4a0b8', lw, ink);
      cel(c, () => ell(c, -4, 6, 34, 24), [-38, -18, 68, 48], shade);
      oval(c, 28, 4, 14, 10, '#f4a0b8', lw * .55, ink);
      oval(c, 34, 4, 3, 3, ink, 0, ink);
      oval(c, 40, 6, 2.2, 2.2, ink, 0, ink);
      poly(c, [[-22, -14], [-28, -32], [-8, -18]], '#f4a0b8', lw * .5, ink);
      poly(c, [[8, -16], [4, -34], [20, -18]], '#f4a0b8', lw * .5, ink);
      box(c, -10, -16, 18, 6, '#3f2a1c', 2, lw * .4, ink);
      oval(c, -20, 26, 7, 8, '#f4a0b8', lw * .4, ink);
      oval(c, 8, 26, 7, 8, '#f4a0b8', lw * .4, ink);
      oval(c, -16, 0, 3, 3, ink, 0, ink);
    },
    elmas(c, o, ink, lw, shade) {
      poly(c, [[0, -20], [20, -4], [12, 18], [-12, 18], [-20, -4]], o.color || '#7ad0ff', lw, ink);
      stroke(c, -20, -4, 20, -4, 2, ink);
      stroke(c, 0, -20, 0, 18, 2, ink);
      gloss(c, -6, -6, 5, 3);
    },
    kulce(c, o, ink, lw, shade) {
      poly(c, [[-32, 10], [-24, -10], [24, -10], [32, 10]], o.color || '#f0c43a', lw, ink);
      cel(c, () => { c.beginPath(); c.moveTo(-32, 10); c.lineTo(-24, -10); c.lineTo(24, -10); c.lineTo(32, 10); c.closePath(); }, [-32, -10, 64, 20], shade);
    },
    hazine(c, o, ink, lw, shade) {
      box(c, -44, -16, 88, 48, o.color || '#8a5a28', 6, lw, ink);
      cel(c, () => rr(c, -44, -16, 88, 48, 6), [-44, -16, 88, 48], shade);
      box(c, -44, -36, 88, 22, '#a36a32', 6, lw, ink);
      box(c, -8, -8, 16, 14, '#f0c43a', 2, lw * .5, ink);
      oval(c, -18, 8, 6, 6, '#f0c43a', 0, ink);
      oval(c, 16, 12, 5, 5, '#f0c43a', 0, ink);
    },
    makbuz(c, o, ink, lw, shade) {
      box(c, -24, -44, 48, 84, o.color || '#f7f4ea', 2, lw, ink);
      for (const y of [-24, -10, 4, 18]) stroke(c, -14, y, 14, y, 2, '#8b93a0');
      stroke(c, -14, 32, 8, 32, 2.4, '#d94b4b');
    },
    tablet(c, o, ink, lw, shade) {
      box(c, -46, -32, 92, 64, o.color || '#2b3344', 8, lw, ink);
      box(c, -38, -24, 76, 48, o.accent || '#7ad0ff', 4, lw * .5, ink);
      oval(c, 40, 0, 4, 4, '#d9dee6', lw * .3, ink);
    },
    usb(c, o, ink, lw, shade) {
      box(c, -10, -8, 20, 32, o.color || '#3f4a5c', 3, lw, ink);
      box(c, -8, -24, 16, 18, '#d9dee6', 2, lw * .5, ink);
    },
    pil(c, o, ink, lw, shade) {
      box(c, -12, -24, 24, 48, o.color || '#3f8f62', 4, lw, ink);
      box(c, -6, -32, 12, 10, '#d9dee6', 2, lw * .45, ink);
      stroke(c, -4, -4, 4, -4, 2.4, '#f7f4ea');
      stroke(c, 0, -8, 0, 0, 2.4, '#f7f4ea');
    },
    televizyon(c, o, ink, lw, shade) {
      box(c, -64, -36, 128, 68, o.color || '#2b3344', 6, lw, ink);
      box(c, -54, -28, 108, 50, o.accent || '#7ad0ff', 3, lw * .5, ink);
      box(c, -12, 32, 24, 10, '#3f4a5c', 2, lw * .45, ink);
      box(c, -28, 40, 56, 7, '#3f4a5c', 2, lw * .4, ink);
      stroke(c, -18, -36, -28, -48, 3, ink);
      stroke(c, 18, -36, 28, -48, 3, ink);
    },
    uydu(c, o, ink, lw, shade) {
      oval(c, 0, -8, 32, 18, o.color || '#d9dee6', lw, ink, -.3);
      stroke(c, 0, 4, 0, 28, 4, ink);
      box(c, -16, 26, 32, 8, '#8b93a0', 2, lw * .45, ink);
      oval(c, 10, -16, 4, 4, '#d94b4b', 0, ink);
    },
    yagsisesi(c, o, ink, lw, shade) {
      const body = () => rr(c, -22, -28, 40, 58, 10);
      box(c, -22, -28, 40, 58, o.color || '#e0b84a', 10, lw, ink);
      cel(c, body, [-22, -28, 40, 58], shade);
      box(c, -10, -42, 16, 16, '#c4a06a', 3, lw * .5, ink);
      stroke(c, 16, -18, 34, -28, 6, ink);
      stroke(c, 16, -18, 34, -28, 3, '#e0b84a');
      oval(c, 36, -30, 4, 4, '#e0b84a', lw * .3, ink);
      box(c, -16, -4, 28, 14, '#f4efe4', 2, lw * .4, ink);
    },
    yangintupu(c, o, ink, lw, shade) {
      box(c, -18, -36, 36, 80, o.color || '#d94b4b', 10, lw, ink);
      cel(c, () => rr(c, -18, -36, 36, 80, 10), [-18, -36, 36, 80], shade);
      box(c, -8, -52, 16, 18, '#3f4a5c', 3, lw * .55, ink);
      stroke(c, 8, -48, 22, -40, 4, ink);
      box(c, -18, -8, 36, 12, '#f7f4ea', 2, lw * .4, ink);
    },
    baston(c, o, ink, lw, shade) {
      stroke(c, 0, -28, 0, 52, 7, o.color || '#6a4328');
      c.beginPath(); c.arc(8, -28, 12, Math.PI, 0); c.lineWidth = 7; c.strokeStyle = o.color || '#6a4328'; c.stroke();
      c.beginPath(); c.arc(8, -28, 12, Math.PI, 0); c.lineWidth = lw * .6; c.strokeStyle = ink; c.stroke();
    },
    pankart(c, o, ink, lw, shade) {
      stroke(c, 0, -8, 0, 52, 5, '#6a4328');
      box(c, -44, -42, 88, 48, o.color || '#f7f4ea', 3, lw, ink);
      stroke(c, -28, -22, 28, -22, 3, '#d94b4b');
      stroke(c, -22, -10, 22, -10, 3, '#d94b4b');
    },
    testi(c, o, ink, lw, shade) {
      const body = () => { c.beginPath(); c.moveTo(-10, -36); c.quadraticCurveTo(-32, -8, -22, 32); c.lineTo(22, 32); c.quadraticCurveTo(32, -8, 10, -36); c.closePath(); };
      body(); paint(c, o.color || '#c4783a', lw, ink);
      cel(c, body, [-32, -36, 64, 68], shade);
      oval(c, 0, -36, 12, 6, '#a35a28', lw * .5, ink);
      c.beginPath(); c.arc(24, -4, 12, -1.2, 1.2); c.lineWidth = lw; c.strokeStyle = ink; c.stroke();
    },
    kilit(c, o, ink, lw, shade) {
      c.beginPath(); c.arc(0, -12, 14, Math.PI, 0); c.lineWidth = 7; c.strokeStyle = '#8b93a0'; c.stroke();
      c.beginPath(); c.arc(0, -12, 14, Math.PI, 0); c.lineWidth = lw * .55; c.strokeStyle = ink; c.stroke();
      box(c, -20, -8, 40, 36, o.color || '#f0c43a', 6, lw, ink);
      oval(c, 0, 8, 4, 4, ink, 0, ink);
    },
    terazi(c, o, ink, lw, shade) {
      stroke(c, 0, -28, 0, 28, 5, ink);
      stroke(c, -36, -28, 36, -28, 5, ink);
      oval(c, -36, -8, 16, 6, o.color || '#f0c43a', lw * .55, ink);
      oval(c, 36, -8, 16, 6, o.color || '#f0c43a', lw * .55, ink);
      stroke(c, -36, -28, -36, -12, 2.4, ink);
      stroke(c, 36, -28, 36, -12, 2.4, ink);
      box(c, -16, 26, 32, 8, '#8a5a28', 2, lw * .5, ink);
    },
    kalkan(c, o, ink, lw, shade) {
      const body = () => { c.beginPath(); c.moveTo(0, -42); c.lineTo(32, -22); c.lineTo(26, 22); c.quadraticCurveTo(0, 42, -26, 22); c.lineTo(-32, -22); c.closePath(); };
      body(); paint(c, o.color || '#6a8fbf', lw, ink);
      cel(c, body, [-32, -42, 64, 84], shade);
      oval(c, 0, -2, 10, 10, o.accent || '#f0c43a', lw * .45, ink);
    },
    cansimidi(c, o, ink, lw, shade) {
      oval(c, 0, 0, 34, 34, o.color || '#f7f4ea', lw, ink);
      oval(c, 0, 0, 16, 16, '#f4efe4', lw * .7, ink);
      c.save(); ell(c, 0, 0, 34, 34); c.clip();
      c.fillStyle = o.accent || '#d94b4b';
      c.fillRect(-36, -36, 18, 72); c.fillRect(18, -36, 18, 72);
      c.restore();
      oval(c, 0, 0, 34, 34, null, lw, ink);
    },
    kimlik(c, o, ink, lw, shade) {
      box(c, -36, -20, 72, 40, o.color || '#f4efe4', 4, lw, ink);
      box(c, -30, -12, 20, 24, '#b9e4f5', 2, lw * .4, ink);
      stroke(c, -4, -8, 26, -8, 2, '#8b93a0');
      stroke(c, -4, 2, 22, 2, 2, '#8b93a0');
      stroke(c, -4, 12, 18, 12, 2, '#8b93a0');
    },
  };

  StickComicProps.extend({ ids: IDS, meta: META, draw, faceable: FACEABLE });
})();
