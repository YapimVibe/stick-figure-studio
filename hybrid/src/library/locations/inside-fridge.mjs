import {INK, TAU, ground, paint, place} from './kit3.mjs';

export default place('inside-fridge', d => {
  const {box, cyl, soft, rod, ball, lathe, tube, card, torus} = d;
  // Beyaz plastik iç gövde: yatay oluklar, buz tutmuş köşeler, havalandırma ızgarası
  d.wall(paint('dolap-wall', 10, 6.4, 170, P => {
    P.rect(0, 0, 10, 6.4, P.vgrad(0, 6, '#7fb0c8', '#9cc6d8', '#c2dfe8'), {ink: 0}); for (let i = 0; i < 9; i++) { P.rect(0, .5 + i * .72, 10, .06, '#6f9fb8', {ink: 0}); P.rect(0, .56 + i * .72, 10, .03, '#c9e4ec', {ink: 0}); }
    P.rect(.05, 2.55, .9, .7, '#a9cbd8', {r: .06}); for (let i = 0; i < 5; i++) P.rect(.05, 2.63 + i * .115, .72, .05, '#54809a', {r: .02, lw: .009});
    for (let i = 0; i < 80; i++) { const s = P.pick([-1, 1]), x = s * P.U(1.5, 4.6), y = P.r() ** 2 * 5; P.glow(x, y, P.U(.15, .5), '255,255,255', .32); } for (let i = 0; i < 26; i++) { const x = P.U(-3.6, 3.6), y = P.U(.6, 4.2), r = P.U(.05, .1); for (let k = 0; k < 3; k++) P.line([[x - Math.cos(k * Math.PI / 3) * r, y - Math.sin(k * Math.PI / 3) * r], [x + Math.cos(k * Math.PI / 3) * r, y + Math.sin(k * Math.PI / 3) * r]], '#ffffff', .014); }
  }), 0, 0, -3.7, 10, 6.4);
  for (const s of [-1, 1]) { box('#a5c9d8', s * 4.3, 3.2, .6, .2, 6.4, 8.8).castShadow = false; for (let i = 0; i < 3; i++) soft('#e9f4f7', s * 4.12, 1.1 + i * 1.5, -.6, .16, .12, 6, .04); }
  // Üst raf: cam tabla + altından görünen lamba
  const glass = new d.T.Mesh(new d.T.BoxGeometry(8.6, .07, 2.3), new d.T.MeshBasicMaterial({color: '#cdeff5', transparent: true, opacity: .42, depthWrite: false})); glass.position.set(0, 3.72, -2.5); glass.layers.set(3); d.group.add(glass); soft('#f4fafb', 0, 3.72, -1.34, 8.6, .15, .1, .04); soft('#8fb4c2', 0, 3.63, -1.33, 8.6, .04, .1, .01);
  d.sub(.05, 3.42, -3.3, () => { soft('#eef6f8', 0, .1, 0, .7, .12, .5, .04); d.bulb('#fff6cf', 0, -.06, .1, .17, 1.7); d.halo('#fff0b8', 0, -.1, .3, 3.2, 2.4, .6); });
  // Üst rafta: yumurtalık, tabakta pasta dilimi, salam (alttan/önden görünür)
  for (let i = 0; i < 6; i++) { const e = ball(i % 2 ? '#f6dcc0' : '#fff6e8', -1.9 + i * .34, 4.02, -1.9, .16, .22, .16); }  soft('#7ab8c8', -1.05, 3.85, -1.9, 2.2, .16, .44, .04);
  d.sub(1.35, 3.78, -2.0, () => { lathe('#fffaf0', [[0, 0], [.5, .02], [.62, .08], [0, .06]], 0, 0, 0); d.slab('#e98a8f', [[-.36, 0], [.38, 0], [.38, .42], [-.36, .3]], 0, .08, 0, .4); ball('#d8303c', .16, .62, 0, .11); });

  // Dev süt kutusu: teyzenin arkasında, etiketi baş üstünde
  d.sub(-1.42, 0, -2.75, () => {
    const front = paint('dolap-milk', 1.3, 2.62, 230, P => { P.rect(0, 0, 1.3, 2.62, '#fdfdf8', {ink: 0}); P.rect(0, 0, 1.3, .62, '#3f8fd0', {lw: .016}); for (const [x, y, w, h, r] of [[-.42, 1.0, .22, .16, .3], [.4, 1.25, .26, .2, 1], [-.1, .88, .16, .1, 0], [.36, .8, .16, .1, .2], [-.5, 1.52, .14, .2, 0]]) P.ell(x, y, w, h, '#33343e', {rot: r, ink: 0}); P.rect(0, 1.72, 1.3, .74, '#3f8fd0', {lw: .016}); P.text('SÜT', 0, 1.88, .52, '#ffffff', {ink: '#1f4f80', lw: .05}); P.text('1 LT', .42, .2, .2, '#ffffff'); P.rect(0, 0, 1.3, 2.62, null, {ink: INK, lw: .02}); });
    box('#e6e9e2', 0, 1.31, -.42, 1.3, 2.62, .84); d.wall(front, 0, 0, .005, 1.3, 2.62); d.slab('#f6f7f0', [[-.42, 0], [0, .52], [.42, 0]], 0, 2.62, -.42, 1.3).rotation.y = Math.PI / 2; soft('#3f8fd0', 0, 3.2, -.42, 1.3, .3, .08, .02); cyl('#e4485c', .1, 2.98, -.08, .17, .17, .16, 28).rotation.x = .9;
  }, {ry: .12});
  // Ketçap ve hardal: kralın arkasında; turşu kavanozu yanında
  d.sub(.42, 0, -2.95, () => { lathe('#d8302c', [[0, 0], [.36, .02], [.38, .2], [.38, 1.55], [.3, 1.95], [.17, 2.2], [0, 2.22]], 0, 0, 0); lathe('#fff6e2', [[.19, 0], [.19, .2], [.07, .62], [.05, .72], [0, .73]], 0, 2.18, 0); card(paint('dolap-ketchup', .74, .84, 260, P => { P.rect(0, .02, .7, .8, '#fff6e2', {r: .1}); P.ell(0, .5, .19, .17, '#e4483c'); for (let i = 0; i < 5; i++) P.poly([[0, .62], [Math.cos(.5 + i * .55) * .14, .64 + Math.sin(.5 + i * .55) * .09], [.03, .65]], '#5b9a4a', {lw: .008}); P.text('KETÇAP', 0, .13, .15, '#c22a26'); }), 0, .75, .385, .72, .82); });
  d.sub(1.72, 0, -2.6, () => {
    const jarG = lathe('#a8cb74', [[0, 0], [.52, .02], [.58, .12], [.58, 1.75], [.48, 1.95], [.46, 2.05], [0, 2.06]], 0, 0, 0); lathe('#e0a63a', [[0, 0], [.52, 0], [.53, .24], [.5, .28], [0, .29]], 0, 2.02, 0); for (let i = 0; i < 16; i++) soft('#c98a26', Math.cos(i * TAU / 16) * .525, 2.15, Math.sin(i * TAU / 16) * .525, .03, .2, .03, .008);
    card(paint('dolap-pickle', 1.1, 1.9, 220, P => { P.rect(0, .02, 1.08, 1.84, '#b5d482', {r: .14, ink: 0}); for (const [x, y, r] of [[-.28, .5, .1], [.02, .46, -.08], [.3, .52, .06], [-.16, 1.2, -.12], [.2, 1.24, .1]]) P.at(x, y, 1, () => { P.ell(0, 0, .13, .38, '#6d9a3c', {}); P.ell(-.04, .08, .03, .2, '#9cc466', {ink: 0}); for (const [a, b] of [[.05, .2], [-.05, -.12], [.06, -.05], [.03, -.24]]) P.ell(a, b, .016, .016, '#48702a', {ink: 0}); }, r); P.ell(.4, .98, .08, .08, '#d8302c'); P.rect(0, .72, .9, .42, '#fff6e2', {r: .04}); P.text('TURŞU', 0, .85, .22, '#48702a'); P.line([[-.44, .25], [-.44, 1.6]], '#ffffffcc', .05); }), 0, .06, .57, 1.02, 1.78);
  });
  // Delikli peynir + dev domates + brokoli: oyuncuların arasında
  d.sub(-.2, 0, -1.95, () => {
    const holes = [[-.3, .22, .1], [.05, .42, .12], [.32, .18, .08], [.36, .55, .07], [-.05, .13, .06]]; const face = paint('dolap-cheese', 1.24, .95, 260, P => { const q = [[-.6, .02], [.6, .02], [.6, .88], [-.6, .34]]; P.poly(q, '#ffcf4a', {lw: .018}); for (const [x, y, r] of holes) { P.ell(x, y, r, r, '#e0a42c', {lw: .013}); P.ell(x + r * .2, y - r * .2, r * .7, r * .7, '#c98a1c', {ink: 0}); } }); card(face, 0, 0, .3, 1.24, .95); d.slab('#f2b832', [[-.6, 0], [.6, 0], [.6, .86], [-.6, .32]], 0, 0, 0, .56);
  });
  d.sub(.6, 0, -1.55, () => { const t = ball('#e2382c', 0, .3, 0, .36, .31, .34); for (let i = 0; i < 6; i++) { const l = ball('#5b9a4a', Math.cos(i * TAU / 6) * .12, .6, Math.sin(i * TAU / 6) * .12, .13, .02, .045); l.rotation.y = -i * TAU / 6; } rod('#48803a', [0, .58, 0], [.04, .74, .02], .025); ball('#ff8a78', -.14, .42, .26, .06, .08, .03); });
  card(paint('dolap-broccoli', 1.1, 1.1, 220, P => { P.poly([[-.14, .02], [-.1, .4], [-.3, .6], [.3, .6], [.1, .4], [.14, .02]], '#a9cf7a'); for (const [x, y, r] of [[-.32, .66, .2], [.32, .66, .2], [-.14, .84, .22], [.16, .85, .21], [0, .64, .22]]) { P.ell(x, y, r, r * .92, '#4f9a48'); for (let i = 0; i < 7; i++) P.ell(x + P.U(-.6, .6) * r, y + P.U(-.5, .6) * r, .035, .03, '#7cc068', {ink: 0}); } }), -2.35, 0, -1.7, 1.05, 1.05);
  // Sosis zinciri ve üzüm: raftan sarkar
  rod('#8a4030', [-.47, 3.56, -2.35], [-.47, 4.3, -2.35], .02);
  for (const [i, [x, y, r]] of [[-.42, 3.42, .5], [-.3, 3.1, -.25], [-.42, 2.78, .4]].entries()) { const m = d.mesh(new d.T.CapsuleGeometry(.085, .2, 8, 16), '#c9604a', x, y, -2.35); m.rotation.z = r; rod('#8a4030', [x + (i % 2 ? .05 : -.02), y - .19, -2.35], [x + (i % 2 ? .0 : .03), y - .13, -2.35], .02); }
  // Yarım limon ve buz küpleri
  d.sub(2.28, 0, -1.25, () => { ball('#ffdc3c', 0, .24, -.06, .26, .25, .2); card(paint('dolap-lemon', .56, .56, 260, P => { P.ell(0, .28, .25, .25, '#ffdc3c'); P.ell(0, .28, .215, .215, '#fff8dc', {ink: 0}); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .2; P.poly([[Math.cos(a) * .03, .28 + Math.sin(a) * .03], [Math.cos(a - .32) * .19, .28 + Math.sin(a - .32) * .19], [Math.cos(a + .32) * .19, .28 + Math.sin(a + .32) * .19]], '#ffe56a', {lw: .007, ink: '#e0b020'}); } }), 0, -.02, .1, .54, .54); });
  for (const [x, z, s, r] of [[-1.62, -1.1, .24, .4], [-1.32, -1.3, .18, .9], [1.7, .95, .15, .3]]) { const m = soft('#c4ecf6', x, s / 2, z, s, s, s, .035); m.rotation.y = r; ball('#ffffff', x - s * .2, s * .72, z + s * .5, s * .11); }
  // Zemin: temperli cam raf, buz desenli
  d.floor(ground('dolap', 2.4, 180, P => { P.rect(0, 0, 2.4, 2.4, '#8fc4d6', {ink: 0}); for (let i = 0; i < 14; i++) P.glow(P.U(-1, 1), P.U(.2, 2.2), P.U(.15, .4), '255,255,255', .4, 1.6); for (let i = 0; i < 6; i++) { const x = P.U(-1, .6), y = P.U(.2, 2); P.line([[x, y], [x + .4, y + .34]], '#ffffffaa', .035); P.line([[x + .12, y - .02], [x + .36, y + .18]], '#ffffff99', .016); } P.line([[-1.2, 0], [1.2, 0]], '#4f8ba3', .02); P.line([[-1.2, 0], [-1.2, 2.4]], '#4f8ba3', .02); }), {});
  // Soğuk buhar: arkada süzülür
  for (const [i, [x, z, w]] of [[-1.8, -1.9, 3.2], [1.4, -1.7, 3.4], [0, -3.0, 4.4]].entries()) { const m = d.halo('#ffffff', x, .3, z, w, .8, .26); d.tick(t => { m.position.x = x + Math.sin(t * .35 + i * 2) * .35; m.material.opacity = .2 + .07 * Math.sin(t * .8 + i); }); }
  const flake = paint('dolap-flake', .3, .3, 260, P => { for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; P.line([[-Math.cos(a) * .12, .15 - Math.sin(a) * .12], [Math.cos(a) * .12, .15 + Math.sin(a) * .12]], '#6fa8c4', .036); } for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; P.line([[-Math.cos(a) * .12, .15 - Math.sin(a) * .12], [Math.cos(a) * .12, .15 + Math.sin(a) * .12]], '#ffffff', .02); } });
  for (let i = 0; i < 10; i++) { const x0 = -2.2 + (i * 1.7 % 4.4), m = card(flake, x0, 3, -1.3 - (i % 3) * .4, .16, .16, {shadow: false}); d.tick(t => { const u = (t * .09 + i * .23) % 1; m.position.set(x0 + Math.sin(t * .8 + i) * .12, 3.5 - u * 3.4, m.position.z); m.rotation.z = t * .5 + i; }); }
}, {lit: [1.2, 1.23, 1.25], shade: [.74, .84, .96], bounce: [.03, .05, .06]});
