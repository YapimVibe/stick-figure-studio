import {INK, TAU, cardOn, ground, paint, pineShape, place, vista} from './kit3.mjs';

/** Çıplak dallı yaşlı ağaç; oyuklu gövde. */
const oldTree = (P, bark, dark, hollow) => {
  P.poly([[-.62, 0], [-.3, .3], [-.24, 1.4], [-.34, 2.6], [-.3, 4.4], [.3, 4.4], [.28, 2.6], [.22, 1.4], [.3, .3], [.66, 0], [.3, .06], [.12, 0], [-.1, .07], [-.32, 0]], bark, {lw: .02}); for (let i = 0; i < 9; i++) { const x = -.2 + i * .05; P.line([[x, .3 + (i % 3) * .3], [x - .03, 1.2 + (i % 4) * .4], [x + .02, 2.1 + (i % 3) * .5]], dark, .016, {smooth: true}); }
  for (const [y, s, l] of [[2.5, -1, 1.0], [3.0, 1, 1.1], [3.7, -1, .8]]) { P.pipe([[s * .16, y], [s * .55, y + .28], [s * l, y + .3]], bark, .13, {smooth: true}); P.pipe([[s * .6, y + .27], [s * .75, y + .55]], bark, .06); P.pipe([[s * .85, y + .3], [s * (l + .1), y + .1]], bark, .05); }
  if (hollow) { P.ell(0, 1.95, .16, .22, '#0d1420', {lw: .02}); for (const s of [-1, 1]) { P.ell(s * .065, 1.97, .045, .055, '#ffe066', {lw: .008}); P.ell(s * .065 + .01, 1.965, .014, .035, INK, {ink: 0}); } }
};

export default place('forest-night', d => {
  const {box, cyl, soft, rod, ball, lathe, tube, card, torus} = d;
  vista(d, 'orman', P => {
    P.rect(0, -4, 22, 17, P.vgrad(1, 9, '#4a7fa0', '#2a4d7c', '#16264e'), {ink: 0}); for (let i = 0; i < 90; i++) P.ell(P.U(-9, 9), P.U(3.4, 11), P.U(.012, .035), P.U(.012, .035), '#fdf6d8', {ink: 0});
    P.glow(-.1, 4.7, 3.6, '200,226,255', .75); P.ell(-.1, 4.7, 1.15, 1.15, '#fdf6d8', {lw: .02, ink: '#c9d6d8'}); for (const [x, y, r] of [[-.45, 5.0, .2], [.3, 5.15, .13], [.15, 4.4, .26], [-.55, 4.4, .1]]) P.ell(x, y, r, r * .9, '#e3dfc4', {ink: 0}); for (const [x, y, w] of [[-1.3, 4.55, 1.5], [1.6, 5.4, 1.2]]) P.ell(x, y, w, .1, '#6f8fb4cc', {ink: 0});
    [['#3a6488', 2.0, 2.2, 26, 1.0], ['#2c5070', 1.1, 2.6, 20, 1.2], ['#1f3c56', .1, 3.0, 16, 1.5]].forEach(([c, y, h, n, gap], r) => { for (let i = 0; i < n; i++) pineShape(P, -11 + i * 22 / n + P.U(-.3, .3) + r * .3, y + P.U(-.3, .2), h * P.U(.75, 1.25), c, {trunk: c, lw: .012, ink: '#182c44'}); P.rect(0, -4, 22, 4 + y + .3, c, {ink: 0}); P.glow(0, y + .35, 3.4, '150,196,220', .28, 3); });
  });
  d.floor(ground('orman', 2.4, 180, P => { P.fill('#5b7a55'); P.speck(900, ['#76966a', '#465f46', '#8aa874'], .01, .04); for (let i = 0; i < 46; i++) { const x = P.U(-1.15, 1.1), y = P.U(.05, 2.3); P.poly([[x, y], [x + .06, y + .05], [x + .13, y + .01], [x + .06, y - .03]], P.pick(['#8a6a3f', '#a07a44', '#6d8a58']), {lw: .007, ink: '#33463a'}); } }), {dep: 20, z: -1, w: 26});
  // Ağaç kulisleri: derinlik için üç sıra
  const t1 = paint('orman-tree1', 2.6, 4.5, 200, P => oldTree(P, '#6d5a5c', '#473a44', true)), t2 = paint('orman-tree2', 2.6, 4.5, 170, P => oldTree(P, '#54505e', '#383747', false));
  for (const [m, x, z, h, f] of [[t2, 1.25, -5.6, 5.2, 1], [t2, -1.35, -5.2, 5.0, -1], [t2, -3.3, -4.4, 5, 1], [t2, 3.2, -4.6, 5, -1], [t1, -1.95, -3.1, 4.9, -1], [t1, 2.05, -3.3, 5.0, 1]]) { const c = card(m, x, -.05, z, h * .578, h); c.scale.x = f; }
  const leaves = paint('orman-canopy', 3, 1.4, 150, P => { for (let i = 0; i < 70; i++) { const a = P.U(0, TAU), q = Math.sqrt(P.r()); P.ell(Math.cos(a) * q * 1.3, .72 + Math.sin(a) * q * .55, .2, .13, P.pick(['#3f6e58', '#34604f', '#4d8062', '#2b5246']), {rot: P.U(0, 3), lw: .012, ink: '#152a2e'}); } });
  for (const [i, [x, y, z, s]] of [[-2.3, 3.5, -2.8, 1.1], [2.4, 3.55, -2.9, 1.1], [-1.2, 4.1, -3.4, 1], [1.3, 4.2, -3.5, 1.1]].entries()) { const m = card(leaves, x, y, z, 3 * s, 1.4 * s); d.tick(t => { m.rotation.z = Math.sin(t * .7 + i * 1.6) * .02; }); }
  // Dalda baykuş: teyzenin baş üstünde
  tube('#6d5a5c', [[-2.0, 2.55, -2.85], [-1.4, 2.62, -2.75], [-.55, 2.5, -2.7]], .06); for (const x of [-.72, -.58]) card(paint('orman-twig', .4, .4, 180, P => { P.ell(.0, .2, .14, .07, '#4d8062', {rot: .6}); }), x, 2.42, -2.66, .3, .3);
  const owl = paint('orman-owl', .8, .9, 320, P => { P.poly([[-.24, .08], [-.31, .4], [-.27, .72], [-.31, .86], [-.14, .78], [.14, .78], [.31, .86], [.27, .72], [.31, .4], [.24, .08]], '#b98a5a', {smooth: false}); P.ell(0, .3, .18, .22, '#ecd2a0', {lw: .01}); for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - j % 2; i++) P.line([[-.1 + i * .1 + (j % 2) * .05 - .025, .4 - j * .09], [-.1 + i * .1 + (j % 2) * .05, .37 - j * .09], [-.1 + i * .1 + (j % 2) * .05 + .025, .4 - j * .09]], '#8a5f38', .012); for (const s of [-1, 1]) { P.ell(s * .12, .6, .125, .125, '#fff6dc'); P.ell(s * .12, .6, .08, .08, '#f6b02c', {lw: .01}); P.ell(s * .12, .6, .042, .042, INK, {ink: 0}); P.ell(s * .12 + .015, .62, .013, .013, '#fff', {ink: 0}); P.poly([[s * .24, .52], [s * .34, .3], [s * .24, .12]], '#96683f', {smooth: true}); for (const k of [-.03, .03]) P.ell(s * .1 + k, .07, .03, .04, '#f2a63a', {lw: .009}); } P.poly([[-.04, .56], [.04, .56], [0, .47]], '#f2a63a', {lw: .01}); });
  const o = card(owl, -1.12, 2.6, -2.68, .62, .7); d.tick(t => { o.rotation.z = Math.sin(t * .8) * .05; o.scale.y = 1 + Math.sin(t * 2) * .012; });

  // Kamp ateşi: oyuncuların arasında, titrek ışık halkasıyla
  const fx = .03, fz = -1.75; for (let i = 0; i < 9; i++) { const a = i * TAU / 9; ball(['#8a8c98', '#767886', '#9a9ca6'][i % 3], fx + Math.cos(a) * .43, .07, fz + Math.sin(a) * .36, .13, .1, .11); }
  for (const a of [.3, 1.4, 2.5]) { rod('#8a5636', [fx - Math.cos(a) * .36, .1, fz - Math.sin(a) * .3], [fx + Math.cos(a) * .36, .22, fz + Math.sin(a) * .3], .06); }
  const flame = (k, c, w) => paint('orman-flame' + k, .8, 1.1, 260, P => P.poly([[-.24 * w, .02], [-.33 * w, .28], [-.2 * w, .46], [-.24 * w, .72 * w], [-.06 * w, .56], [.02, 1.04 * w], [.17 * w, .6], [.3 * w, .5], [.33 * w, .24], [.22 * w, .02]], c, {smooth: true, lw: k ? .001 : .016, ink: k ? c : INK}));
  [[flame(0, '#f0642c', 1), 0], [flame(1, '#ffab33', .76), .01], [flame(2, '#fff0a0', .48), .02]].forEach(([m, z], i) => { const f = card(m, fx, .16, fz + z, .92, 1.16, {lit: false, shadow: false}); f.material.color.setScalar(1.0); d.tick(t => { f.scale.set(1 + .08 * Math.sin(t * 11 + i * 2), 1 + .13 * Math.sin(t * 8.3 + i * 1.4) + .05 * Math.sin(t * 17), 1); f.rotation.z = Math.sin(t * 5 + i) * .05; }); });
  const h1 = d.halo('#ff9a40', fx, .75, fz - .25, 3.4, 3.0, .5), h2 = d.halo('#ff9540', fx, .02, fz + .35, 5.6, 4.6, .62); h2.rotation.x = -Math.PI / 2; d.tick(t => { const k = 1 + .08 * Math.sin(t * 9) + .05 * Math.sin(t * 13.7); h1.material.opacity = .46 * k; h2.material.opacity = .6 * k; });
  for (let i = 0; i < 9; i++) { const s = d.bulb('#ffb040', fx, 1, fz, .014, 1.7); d.tick(t => { const u = (t * .45 + i * .317) % 1; s.position.set(fx + Math.sin(i * 2.7 + u * 4) * .28, .7 + u * 2.1, fz); s.scale.setScalar(.018 * (1 - u) + .001); }); }
  // Kütük oturak ve çubukta lokum
  for (const [x, z, r] of [[-.72, -2.15, .5], [.92, -2.2, -.45]]) d.sub(x, .17, z, () => { const m = cyl('#8a6248', 0, 0, 0, .17, .17, .8, 24); m.rotation.z = Math.PI / 2; for (const s of [-1, 1]) { const e = cyl('#e0b684', s * .401, 0, 0, .15, .15, .01, 24); e.rotation.z = Math.PI / 2; } }, {ry: r});
  rod('#8a6248', [-.5, .04, -1.7], [-.12, .82, -1.72], .013); soft('#fff6ea', -.12, .84, -1.72, .09, .11, .09, .035);

  // Işıklı çadır: kralın arkasında
  d.sub(1.62, 0, -2.75, () => {
    card(paint('orman-tent', 2.6, 2.3, 230, P => { const f = [[-1.15, 0], [0, 1.95], [1.15, 0]]; P.poly(f, '#ef9a3c', {lw: .02}); P.clipPoly(f, () => { P.glow(0, .5, 1.3, '255,240,160', .95); for (const s of [-1, 1]) P.poly([[s * 1.2, 0], [s * .1, 1.95], [s * .62, 0]], '#d8672e', {lw: .014}); }); P.poly([[-.42, 0], [0, 1.45], [.42, 0]], '#fff0a8', {lw: .016}); P.poly([[-.42, 0], [0, 1.45], [-.03, .7], [-.2, .0]], '#c9502a', {smooth: false}); P.poly([[.42, 0], [0, 1.45], [.03, .7], [.2, 0]], '#c9502a'); P.line([[-.06, 2.12], [0, 1.95], [.06, 2.12]], '#5a3d2b', .035); for (const s of [-1, 1]) P.line([[s * 1.12, .06], [s * 1.28, 0]], '#e9d9b0', .016); }), 0, 0, 0, 2.6, 2.3); d.halo('#ffca6a', 0, .75, .1, 3, 2.4, .4);
  });
  // Eğreltiler, ışıldayan mantarlar, çalıdaki gözler
  const fern = paint('orman-fern', 1.2, .9, 200, P => { for (let i = 0; i < 7; i++) { const a = Math.PI * (.12 + i * .127), l = .42 + (i % 3) * .1; for (let k = 1; k < 7; k++) { const u = k / 6, x = Math.cos(a) * l * u, y = Math.sin(a) * l * u * 1.2 - u * u * .1; for (const s of [-1, 1]) P.ell(x + s * .03, y + .02, .06 * (1.2 - u), .022, i % 2 ? '#4f8a6a' : '#5f9c74', {rot: a + s * .9, lw: .007, ink: '#1c3a38'}); } } });
  for (const [x, z, s] of [[-2.5, -1.9, 1.3], [-1.35, -2.4, .95], [2.6, -1.75, 1.2], [.6, -3.6, 1.1], [-.35, -3.4, 1.1]]) card(fern, x, 0, z, 1.2 * s, .9 * s);
  const shroom = (x, z, s, c, g) => d.sub(x, 0, z, () => { lathe('#f6ecd8', [[0, 0], [.07, 0], [.045, .16], [.05, .26], [0, .27]], 0, 0, 0); lathe(c, [[.0, .22], [.19, .22], [.2, .27], [.13, .38], [0, .42]], 0, 0, 0); for (const [a, r, y] of [[.9, .12, .36], [1.9, .15, .31], [2.6, .08, .39]]) ball('#fff6e2', Math.cos(a) * r, y, Math.sin(a) * r, .026); d.halo(g, 0, .3, .22, 1.1, .9, .4); }, {s});
  shroom(-1.75, -1.35, 1.25, '#e4485c', '#ff8a8a'); shroom(-2.02, -1.2, .85, '#e4485c', '#ff8a8a'); shroom(1.95, -1.3, 1.1, '#46b4c4', '#7af0ff'); shroom(2.2, -1.1, .75, '#46b4c4', '#7af0ff');
  const eyes = d.sub(.62, .62, -3.7, () => { for (const s of [-1, 1]) { const e = d.bulb('#ffe873', s * .1, 0, 0, .055, 1.5); e.scale.set(.05, .065, .02); const p = d.bulb('#10141c', s * .1, 0, .025, .02, 1); p.scale.set(.014, .045, .012); } }); d.tick(t => { eyes.scale.y = (t * .37 % 1) > .93 ? .1 : 1; });
  // Ateş böcekleri
  for (let i = 0; i < 16; i++) { const x0 = -2.4 + (i * 1.37 % 4.8), y0 = 1.9 + (i * .73 % 1.5), z0 = -1.4 - (i * .61 % 2), b = d.bulb('#d9ff7a', x0, y0, z0, .02, 1.8), h = d.halo('#c8ff70', x0, y0, z0, .34, .34, .55); d.tick(t => { const x = x0 + Math.sin(t * .5 + i * 1.9) * .3, y = y0 + Math.sin(t * .8 + i) * .16, k = .35 + .65 * Math.max(0, Math.sin(t * 1.9 + i * 2.3)); b.position.set(x, y, z0); h.position.set(x, y, z0 + .01); h.material.opacity = .6 * k; b.scale.setScalar(.012 + .012 * k); }); }
  // Yer sisi
  for (const [x, z, w] of [[-1.6, -3.9, 5], [1.8, -4.3, 5.4]]) { const m = d.halo('#8fc4e0', x, .55, z, w, 1.3, .34); d.tick(t => { m.position.x = x + Math.sin(t * .2 + x) * .3; }); }
}, {sun: [2.6, 6, 3.6], lit: [.82, .92, 1.16], shade: [.46, .53, .78], bounce: [.02, .03, .05]});
