import {INK, TAU, ground, paint, place} from './kit3.mjs';

export default place('spaceship-bridge', d => {
  const {box, cyl, soft, rod, ball, lathe, tube, card, torus} = d;
  const hull = '#5f7291', hull2 = '#7b8fae', dark = '#2c3850', or = '#f08a3c';
  // Uzay: halkalı gezegen teyzenin üstünde, mavi gezegen kralın üstünde
  d.view(paint('uzay-view', 14, 11, 130, P => {
    P.rect(0, 0, 14, 11, P.vgrad(0, 11, '#1c1c4a', '#141638', '#0d1028'), {ink: 0}); P.glow(.6, 7.2, 4.4, '160,70,170', .6, 1.4); P.glow(-3.4, 4.6, 3.6, '40,130,180', .55, 1.5); P.glow(2.4, 4.6, 2.6, '230,110,120', .4, 1.6);
    for (let i = 0; i < 420; i++) { const r = P.r() ** 3 * .035 + .008; P.ell(P.U(-7, 7), P.U(0, 11), r, r, P.pick(['#ffffff', '#ffe9b8', '#bfe2ff']), {ink: 0}); } for (const [x, y] of [[-.2, 7.6], [1.1, 5.2], [-3.4, 7.8], [3.6, 7.9]]) { P.line([[x - .13, y], [x + .13, y]], '#ffffff', .016); P.line([[x, y - .13], [x, y + .13]], '#ffffff', .016); P.glow(x, y, .22, '255,255,255', .7); }
    const ring = (from, to) => { for (const [k, c, w] of [[1.86, '#f6cf8a', .13], [1.6, '#e59a5a', .1], [1.42, '#fbe3b4', .05]]) { P.g.save(); P.g.translate(P.X(-1.55), P.Y(6.35)); P.g.rotate(-.32); P.g.scale(1, .27); P.g.beginPath(); P.g.arc(0, 0, k * .92 * P.ppm, from, to); P.g.restore(); P.g.strokeStyle = c; P.g.lineWidth = w * P.ppm; P.g.stroke(); } };
    ring(Math.PI, TAU); P.ell(-1.55, 6.35, .98, .98, '#ee8f5a', {lw: .02}); P.clipEll(-1.55, 6.35, .97, .97, () => { for (const [y, h, c] of [[6.95, .16, '#f8c48a'], [6.55, .22, '#d9693f'], [6.2, .13, '#f8c48a'], [5.85, .22, '#d9693f'], [5.5, .14, '#f3a86e']]) P.ell(-1.55, y, 1.15, h, c, {ink: 0, rot: .3}); P.ell(-1.0, 5.85, 1.0, 1.2, '#7a2a4a44', {ink: 0}); P.ell(-1.8, 6.7, .5, .3, '#ffffff33', {ink: 0}); }); ring(0, Math.PI);
    P.ell(1.95, 6.5, .72, .72, '#3f9ad0', {lw: .02}); P.clipEll(1.95, 6.5, .71, .71, () => { for (const [x, y, w, h] of [[1.6, 6.75, .34, .22], [2.2, 6.3, .3, .34], [1.75, 6.1, .2, .12]]) P.ell(x, y, w, h, '#6fbf72', {lw: .012, rot: .4}); for (const [x, y, w] of [[1.8, 6.95, .4], [2.1, 6.55, .32], [1.8, 6.35, .3]]) P.ell(x, y, w, .055, '#ffffffdd', {ink: 0}); P.ell(2.35, 6.2, .75, .9, '#10183c66', {ink: 0}); }); P.ell(.75, 7.35, .2, .2, '#cfd2dc', {lw: .014}); for (const [x, y] of [[.7, 7.4], [.82, 7.29]]) P.ell(x, y, .045, .04, '#a4a8b8', {ink: 0});
  }), 0, -2.9, -6.2, 14, 11);
  // Kayan yıldız çizgileri
  for (let i = 0; i < 9; i++) { const s = d.lit(new d.T.BoxGeometry(.5, .012, .012), '#dff0ff', 0, 0, -6.0, 1.3); d.tick(t => { const u = (t * (.18 + (i % 3) * .05) + i * .37) % 1; s.position.set(4.5 - u * 9, 1.6 + (i * .61 % 2.9), -6); }); }

  // Gövde: üç panelli panoramik cam açıklığı
  const pane = (x0, x1, t0, t1) => [[x0, 1.42], [x1, 1.42], [x1, t1], [x0, t0]];
  const metal = paint('uzay-hull', 2, 2, 180, P => { P.fill('#7e93b3'); P.speck(400, ['#ffffff16', '#2c385022'], .01, .05); for (const k of [-1, 0]) { P.line([[k, 0], [k, 2]], '#46587a', .016); P.line([[-1, k + 1], [1, k + 1]], '#46587a', .016); } for (const x of [-.92, -.08, .08, .92]) for (const y of [.08, .92, 1.08, 1.92]) P.ell(x, y, .022, .022, '#c5d2e4', {lw: .006}); }).clone(); metal.repeat.set(.5, .5); metal.needsUpdate = true;
  d.slab('#ffffff', [[-7, 0], [-7, 10], [7, 10], [7, 0]], 0, 0, -3.3, .3, {map: metal, holes: [pane(-3.4, -1.02 - .85, 3.0, 3.42), pane(-1.7, 1.7, 3.62, 3.62), pane(1.87, 3.4, 3.42, 3.0)].map((q, i) => i === 1 ? [[-1.7, 1.42], [1.7, 1.42], [1.7, 3.3], [1.38, 3.62], [-1.38, 3.62], [-1.7, 3.3]] : q)});
  tube(or, [[-1.76, 1.36, -3.13], [1.76, 1.36, -3.13], [1.76, 3.32, -3.13], [1.41, 3.68, -3.13], [-1.41, 3.68, -3.13], [-1.76, 3.32, -3.13]].flatMap((p, i, a) => { const q = a[(i + 1) % a.length]; return [0, .33, .66].map(u => p.map((v, k) => v + (q[k] - v) * u)); }), .045, true);
  rod(dark, [.03, 1.4, -3.2], [.03, 3.64, -3.2], .035);
  // Tavan kirişleri ve ışık çubukları
  soft(hull, 0, 4.02, -2.7, 9, .34, 1.1, .08); d.lit(new d.T.BoxGeometry(2.6, .05, .08), '#bff4ff', 0, 3.86, -2.13, 1.5); d.halo('#8fe8ff', 0, 3.8, -2.05, 4.2, .9, .4); for (const x of [-2.1, 2.1]) { d.lit(new d.T.BoxGeometry(.7, .05, .08), '#ffb870', x, 3.86, -2.13, 1.5); }
  for (const s of [-1, 1]) { const r = soft(hull2, s * 2.62, 2.1, -2.55, .3, 4.3, .5, .08); r.rotation.z = s * .1; for (let i = 0; i < 5; i++) d.lit(new d.T.BoxGeometry(.14, .05, .03), i % 2 ? '#7af0ff' : '#ffb04a', s * (2.62 - (1.0 + i * .5 - 2.1) * .1), 1.0 + i * .5, -2.285, 1.4); }

  // Kumanda masaları: ekranlar ve yanıp sönen düğmeler
  const panel = k => paint('uzay-panel' + k, 1.9, .62, 300, P => {
    P.fill('#33415c'); P.rect(0, .02, 1.86, .58, '#3d4d6c', {r: .04}); const g = ['#6ff0c0', '#7ad8ff'][k], sx = k ? .55 : -.55;
    P.rect(sx, .1, .66, .42, '#0e2a34', {r: .04}); for (let i = 1; i < 6; i++) { P.line([[sx - .33 + i * .11, .1], [sx - .33 + i * .11, .52]], '#1f5560', .006); if (i < 4) P.line([[sx - .33, .1 + i * .105], [sx + .33, .1 + i * .105]], '#1f5560', .006); } if (k) { P.ell(sx, .31, .16, .16, null, {ink: g, lw: .012}); P.ell(sx, .31, .08, .08, null, {ink: g, lw: .009}); P.line([[sx, .31], [sx + .13, .4]], g, .014); P.ell(sx + .07, .25, .017, .017, '#ff7a5a', {ink: 0}); } else P.line([[-.85, .2], [-.72, .28], [-.64, .24], [-.56, .42], [-.46, .22], [-.36, .36], [-.25, .33]], g, .017);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) P.rect(-sx * .72 - .42 + i * .14, .12 + j * .15, .095, .09, ['#f0643c', '#ffc94a', '#5fe0b0', '#7ab8ff', '#e9edf4'][(i * 2 + j + k) % 5], {r: .02, lw: .009});
  });
  for (const s of [-1, 1]) d.sub(s * 1.42, 0, -2.5, () => {
    soft(hull, 0, .46, -.1, 1.86, .92, .6, .06); soft(dark, 0, .06, .02, 1.7, .12, .6, .03); soft(or, 0, .78, .215, 1.86, .06, .03, .01); for (const x of [-.55, 0, .55]) soft(hull2, x, .42, .215, .46, .5, .04, .03);
    const top = soft(hull2, 0, 1.06, -.06, 1.98, .08, .78, .03); top.rotation.x = .62; const p = d.view(panel(s > 0 ? 1 : 0), 0, .78, .045, 1.84, .6, {gain: 1.12}); p.position.set(0, 1.1, -.02); p.rotation.x = -Math.PI / 2 + .62 + Math.PI / 5.2; d.halo(s > 0 ? '#7ad8ff' : '#6ff0c0', 0, 1.2, .3, 2.2, 1.0, .22);
    rod('#d5dbe6', [s * -.3, 1.2, .14], [s * -.34, 1.44, .2], .018); ball('#f0443c', s * -.34, 1.47, .21, .055);
    for (let i = 0; i < 3; i++) { const b = d.bulb(['#ff5a4a', '#ffd04a', '#6ff0a0'][i], -.6 + i * .6, 1.4, -.34, .04, 1.6); d.tick(t => b.scale.setScalar((t * 1.3 + i * .33 + s * .2) % 1 < .5 ? .048 : .026)); }
  }, {ry: -s * .28});

  // Hologram masası: dönen gezegen, oyuncuların arasında
  d.sub(.03, 0, -1.95, () => {
    lathe(hull, [[.46, 0], [.42, .08], [.2, .2], [.18, .5], [.36, .68], [.4, .76], [0, .78]], 0, 0, 0); torus(or, 0, .76, 0, .4, .025, {rx: Math.PI / 2}); torus('#7af0ff', 0, .1, 0, .43, .014, {rx: Math.PI / 2}); const lens = d.lit(new d.T.CylinderGeometry(.3, .3, .02, 32), '#8ff4ff', 0, .79, 0, 1.4);
    const cone = new d.T.Mesh(new d.T.CylinderGeometry(.5, .26, .62, 40, 1, true), new d.T.MeshBasicMaterial({color: '#56d8f0', transparent: true, opacity: .18, depthWrite: false, side: d.T.DoubleSide})); cone.position.y = 1.1; cone.layers.set(3); lens.parent.add(cone);
    const globe = paint('uzay-holo', 2, 1, 200, P => { P.fill('#39b8d8'); for (let i = 0; i < 12; i++) P.line([[-1 + i / 6, 0], [-1 + i / 6, 1]], '#a8f6ff', .014); for (let j = 1; j < 6; j++) P.line([[-1, j / 6], [1, j / 6]], '#a8f6ff', .014); for (const [x, y, w, h] of [[-.6, .55, .25, .2], [-.3, .35, .13, .16], [.2, .6, .3, .16], [.6, .35, .18, .13], [.86, .62, .1, .14]]) P.ell(x, y, w, h, '#c8fff0', {lw: .012, ink: '#1f8aa8'}); });
    const m = d.lit(new d.T.SphereGeometry(.34, 32, 20), '#ffffff', 0, 1.5, 0, 1.15); m.material.map = globe; m.rotation.z = .3; const r1 = torus('#ffc94a', 0, 1.5, 0, .5, .012, {rx: 1.3}); const sat = d.bulb('#ffc94a', .5, 1.5, 0, .04, 1.5); d.halo('#6ae8ff', 0, 1.45, .1, 2.0, 2.0, .42); d.tick(t => { m.rotation.y = t * .6; r1.rotation.z = t * .4; sat.position.set(Math.cos(t * 1.2) * .5, 1.5 + Math.sin(t * 1.2) * .13, Math.sin(t * 1.2) * .48); });
  });
  // Kaptan koltuğu: sağ arka
  const seat = (x, z, ry) => d.sub(x, 0, z, () => { cyl(dark, 0, .05, 0, .3, .34, .08); cyl('#aab6c8', 0, .28, 0, .06, .06, .42); soft(or, 0, .55, .02, .62, .16, .58, .07); soft(or, 0, 1.05, -.25, .6, .92, .16, .08); soft('#fff3dc', 0, 1.1, -.155, .34, .62, .03, .02); soft(dark, 0, 1.6, -.26, .36, .22, .13, .05); for (const s of [-1, 1]) { soft(dark, s * .37, .78, -.02, .13, .08, .5, .03); d.lit(new d.T.BoxGeometry(.07, .02, .16), '#7af0ff', s * .37, .83, .12, 1.4); } }, {ry});
  seat(2.12, -1.6, -.5); seat(-2.12, -1.6, .5);
  d.floor(ground('uzay', 1.6, 220, P => { P.fill('#46546f'); for (const [x, y] of [[-.4, .4], [.4, .4], [-.4, 1.2], [.4, 1.2]]) { P.rect(x, y - .385, .77, .77, '#56667f', {r: .06, lw: .014, ink: '#2c3850'}); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) P.ell(x - .26 + i * .13, y - .26 + j * .13, .028, .016, '#6d7f9b', {ink: 0, rot: (i + j) % 2 ? .7 : -.7}); } }), {});
  for (const s of [-1, 1]) { d.lit(new d.T.BoxGeometry(.05, .014, 8), '#6ae8ff', s * 1.72, .01, 1.0, 1.4); const g = d.halo('#4ad0f0', s * 1.72, .02, 1.0, 1.1, 9, .3); g.rotation.x = -Math.PI / 2; }
}, {lit: [1.16, 1.2, 1.3], shade: [.6, .66, .92], bounce: [.03, .05, .08]});
