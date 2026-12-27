import {INK, TAU, ground, jar, paint, place, planks, roundTable, shell, teaGlass, woodChair, cardOn} from './kit3.mjs';

export default place('coffee-house', d => {
  const {box, cyl, soft, rod, ball, lathe, tube, card, torus} = d;
  shell(d, 'kahve', P => {
    P.plaster('#e5bf7c'); P.rect(0, 0, 10, 1.32, '#4f7d63', {ink: 0}); for (let i = 0; i < 34; i++) P.line([[-5 + i * .3, 0], [-5 + i * .3, 1.3]], '#2d5140', .014); P.rect(0, 1.3, 10, .09, '#7a452a');
    // Sol: tül perdeli vitrin camı
    P.rect(-2.35, 1.5, 1.2, 1.9, '#7a452a'); P.rect(-2.35, 1.6, 1.02, 1.7, P.vgrad(1.6, 3.3, '#f3dba2', '#8fc1cf'), {lw: .01}); P.line([[-2.35, 1.6], [-2.35, 3.3]], '#7a452a', .05); P.rect(-2.35, 1.6, 1.02, .72, '#fff8e8dd', {lw: .01}); for (let i = 0; i < 9; i++) P.ell(-2.8 + i * .115, 1.62, .05, .04, '#fff8e8', {lw: .006});
    // Duvar saati ve sarkacı: ortada
    P.rect(-.12, 2.08, .36, 1.02, '#7a452a', {r: .04}); P.poly([[-.34, 3.08], [-.12, 3.3], [.1, 3.08]], '#7a452a'); P.ell(-.12, 2.86, .145, .145, '#fff6df'); for (let i = 0; i < 12; i++) P.line([[-.12 + Math.sin(i * TAU / 12) * .115, 2.86 + Math.cos(i * TAU / 12) * .115], [-.12 + Math.sin(i * TAU / 12) * .13, 2.86 + Math.cos(i * TAU / 12) * .13]], INK, .008); P.line([[-.12, 2.86], [-.05, 2.92]], INK, .015); P.line([[-.12, 2.86], [-.13, 2.97]], INK, .011); P.rect(-.12, 2.14, .24, .5, '#3b2219', {lw: .01});
    // Çay ocağı nişi ve bardak rafları: kralın baş üstünde
    P.rect(1.42, 1.36, 2.5, 1.86, '#7a452a'); P.rect(1.42, 1.43, 2.36, 1.72, '#b9d3c4', {lw: .012}); P.clipRect(1.42, 1.43, 2.36, 1.72, () => P.tiles(1.42, 1.43, 2.36, 1.72, .17, .17, ['#cfe0cf', '#c3d8c9', '#dbe7d6'], '#8fb0a0'));
    for (const y of [2.02, 2.56]) { P.rect(1.42, y, 2.36, .06, '#9a5a35'); }
    for (let i = 0; i < 12; i++) teaGlass(P, .38 + i * .19, 2.62, .3);
    for (let i = 0; i < 5; i++) { for (let k = 0; k < 4; k++) P.ell(.42 + i * .2, 2.1 + k * .035, .085, .022, k % 2 ? '#c9402f' : '#fff6e4', {lw: .007}); }
    jar(P, 1.52, 2.08, .24, .36, '#fff3dc', {label: '#c9402f'}); jar(P, 1.82, 2.08, .24, .4, '#5a2c1a', {label: '#f1d9a0'}); jar(P, 2.12, 2.08, .24, .33, '#d99a32', {label: '#fff6e4'}); jar(P, 2.4, 2.08, .22, .38, '#7a9a4c', {label: '#fff6e4'});
    for (let i = 0; i < 6; i++) P.line([[.2 + i * .06, 3.36], [.2 + i * .06, 3.36]], INK, .01);
    P.rect(1.42, 3.28, 2.5, .36, '#4f7d63', {r: .03}); P.text('ÇAY OCAĞI', 1.42, 3.37, .22, '#ffeec2');
    // Çerçeveli manzara
    P.rect(-2.5, 3.6, 0, 0, null, {ink: 0});
  }, {side: '#dcb270', skirt: '#4a2a1c'});
  d.floor(ground('kahve', 1.8, 240, P => planks(P, ['#a96f44', '#9d663d', '#b57b4d', '#94603a'], '#4b2d1c', .2)), {});

  // Köşede tüplü televizyon: maç yayını, teyzenin baş üstünde
  const pitch = paint('kahve-tv', 1, .72, 300, P => {
    P.fill('#4fa04a'); for (let i = 0; i < 5; i++) P.rect(-.4 + i * .2, 0, .1, .72, '#5cb056', {ink: 0}); P.line([[-.5, .12], [.5, .12]], '#f4f7ee', .012); P.line([[0, .12], [0, .6]], '#f4f7ee', .012); P.ell(0, .34, .13, .1, null, {ink: '#f4f7ee', lw: .012}); P.rect(0, .58, 1, .14, '#7b8794', {ink: 0}); P.speck(160, ['#e9584a', '#f2c94c', '#fff', '#3c6fb8'], .01, .02, [-.5, .6, .5, .72]);
    for (const [x, y, c] of [[-.3, .3, '#d8402f'], [-.12, .18, '#d8402f'], [.12, .36, '#fff'], [.32, .24, '#fff'], [.22, .46, '#d8402f']]) { P.ell(x, y + .09, .022, .024, '#f3d3b0', {lw: .005}); P.rect(x, y, .045, .07, c, {lw: .005}); P.line([[x - .012, y], [x - .02, y - .04]], INK, .008); P.line([[x + .012, y], [x + .025, y - .035]], INK, .008); }
    P.rect(-.33, .6, .26, .08, '#1d2a44', {lw: .004}); P.text('2-1', -.33, .615, .06, '#fff');
  });
  d.sub(-1.02, 2.28, -3.05, () => {
    soft('#6d4630', 0, .44, 0, 1.16, .86, .62, .05); soft('#2b2a30', -.08, .46, .3, .92, .72, .06, .04); d.view(pitch, -.08, .16, .345, .8, .6, {gain: 1.05});
    for (const y of [.62, .42]) cyl('#e8d9b0', .47, y, .33, .045, .045, .04).rotation.x = Math.PI / 2; for (let i = 0; i < 4; i++) soft('#3a251b', .47, .2 + i * .035, .32, .12, .014, .02, .005);
    rod('#c9ced2', [.1, .86, 0], [.42, 1.36, .05], .012); rod('#c9ced2', [-.05, .86, 0], [-.4, 1.3, .05], .012); soft('#7a452a', 0, -.03, -.02, 1.3, .07, .74, .02); for (const s of [-1, 1]) rod('#4a2a1c', [s * .5, -.06, .2], [s * .5, -.42, -.42], .025);
  });
  const ballDot = d.bulb('#ffffff', -1.0, 2.62, -2.69, .016, 1.1); d.tick(t => { ballDot.position.x = -1.1 + Math.sin(t * 1.9) * .26; ballDot.position.y = 2.66 + Math.abs(Math.sin(t * 3.8)) * .12; });

  // Tezgâh ve pirinç semaver: iki oyuncunun arasında
  soft('#7a452a', 1.2, .5, -3.02, 3.0, 1.0, .6, .03); soft('#e9dcc0', 1.2, 1.04, -3.0, 3.12, .09, .74, .03); for (let i = 0; i < 5; i++) soft('#96593a', .02 + i * .6, .52, -2.7, .5, .74, .04, .02);
  d.sub(.08, 1.08, -2.92, () => {
    const br = '#dba23a'; cyl('#7a5a2a', 0, .03, 0, .26, .28, .06); lathe(br, [[.2, .04], [.13, .14], [.16, .2], [.29, .36], [.31, .52], [.27, .7], [.2, .78], [.22, .8], [0, .84]], 0, 0, 0);
    for (const y of [.4, .66]) torus('#b67c22', 0, y, 0, .295, .016, {rx: Math.PI / 2}); for (const s of [-1, 1]) torus(br, s * .33, .56, 0, .09, .02);
    tube(br, [[0, .3, .28], [0, .29, .38], [0, .22, .42]], .026); rod('#7a2a20', [-.07, .36, .36], [.07, .36, .36], .017); cyl(br, 0, .88, 0, .12, .14, .08);
    lathe('#f6efe0', [[.1, 0], [.17, .08], [.16, .2], [.09, .26], [.1, .28], [0, .33]], 0, .92, 0); tube('#f6efe0', [[.14, 1.0, 0], [.24, 1.06, 0], [.28, 1.16, 0]], .022); torus('#f6efe0', -.18, 1.05, 0, .07, .016); ball('#c9402f', 0, 1.27, 0, .03);
  });
  const steam = paint('kahve-steam', .4, .8, 160, P => { for (const [x, k] of [[-.08, 1], [.07, -1]]) P.line([[x, .06], [x + .07 * k, .24], [x - .06 * k, .44], [x + .05 * k, .72]], '#fffaf0', .035, {smooth: true}); });
  for (let i = 0; i < 2; i++) { const m = card(steam, .02 + i * .1, 2.36, -2.86, .34, .62, {shadow: false}); d.tick(t => { const u = (t * .4 + i * .5) % 1; m.position.y = 2.32 + u * .5; m.scale.setScalar(.6 + u * .5); m.visible = u < .92; }); }
  cardOn(d, 'kahve-tray', 1.1, .5, 300, P => { P.rect(0, .03, 1.0, .04, '#c9ced2', {r: .02}); for (let i = 0; i < 5; i++) teaGlass(P, -.38 + i * .19, .07, .27); }, 1.1, 1.08, -2.8); cardOn(d, 'kahve-sugar', .5, .4, 300, P => { P.rect(0, 0, .3, .2, '#c9402f', {r: .02}); P.rect(0, .06, .26, .08, '#ffeec2', {lw: .006}); for (const x of [-.08, 0, .08]) P.rect(x, .2, .07, .06, '#fff', {lw: .007}); }, 2.0, 1.08, -2.8);

  // Çuha masa: okey ıstakaları, çaylar (alçak, arka planda) ve hasır iskemleler
  const felt = roundTable(d, .06, -1.62, {r: .5, h: .7, top: '#3f8a5c', leg: '#5a3522'}); torus('#7a452a', .06, .69, -1.62, .5, .028, {rx: Math.PI / 2});
  cardOn(d, 'kahve-okey', .8, .24, 420, P => { P.poly([[-.36, 0], [.36, 0], [.33, .07], [-.33, .07]], '#9a5a35', {lw: .009}); for (let i = 0; i < 9; i++) { P.rect(-.28 + i * .07, .05, .062, .11, '#fff8e8', {r: .008, lw: .007}); P.text(String((i * 5) % 13 + 1), -.28 + i * .07, .085, .055, ['#c9302c', '#2f6fb8', '#2a2a2a', '#d89020'][i % 4]); } }, .06, felt, -1.48, {rx: 0});
  cardOn(d, 'kahve-tea1', .24, .24, 420, P => teaGlass(P, 0, 0, .21), -.25, felt, -1.6); cardOn(d, 'kahve-tea2', .24, .24, 420, P => teaGlass(P, 0, 0, .21), .37, felt, -1.66);
  woodChair(d, -.62, -1.85, {ry: 1.1}); woodChair(d, .74, -1.9, {ry: -1.1}); woodChair(d, .1, -2.35, {ry: .06});
  // Solda tavla masası
  const tb = roundTable(d, -2.05, -1.75, {r: .44, h: .7, top: '#b47443'}); d.sub(-2.05, tb, -1.75, () => { soft('#7a452a', 0, .03, .05, .62, .06, .42, .01); const lid = d.wall(paint('kahve-tavla', .6, .42, 260, P => { P.rect(0, 0, .6, .42, '#7a452a'); P.rect(0, .03, .54, .36, '#e9c987', {lw: .006}); for (let i = 0; i < 12; i++) { const x = -.247 + i * .045; P.poly([[x - .02, .03], [x + .02, .03], [x, .18]], i % 2 ? '#a5402c' : '#3a241a', {ink: 0}); P.poly([[x - .02, .39], [x + .02, .39], [x, .24]], i % 2 ? '#3a241a' : '#a5402c', {ink: 0}); } for (const [x, y, c] of [[-.2, .06, 1], [-.2, .1, 1], [.1, .06, 0], [.1, .1, 0], [.1, .14, 0], [.2, .35, 1]]) P.ell(x, y, .02, .018, c ? '#fff8e8' : '#c9302c', {lw: .005}); }), 0, .06, -.16, .6, .42, {rx: -.25}); lid.position.y = .26; });
  woodChair(d, -2.6, -1.5, {ry: 1.4}); woodChair(d, 2.2, -1.75, {ry: -.8});
  // Sarkan lambalar
  for (const [x, z] of [[-.35, -1.5], [1.15, -1.7]]) { rod('#33241f', [x, 6, z], [x, 3.72, z], .012); lathe('#3f7a5c', [[.05, .2], [.1, .16], [.3, 0], [.28, 0], [.04, .14]], x, 3.52, z); d.bulb('#ffe7a8', x, 3.54, z, .075, 1.6); d.halo('#ffdf9a', x, 3.45, z + .1, 1.3, 1.1, .35); }
}, {lit: [1.36, 1.25, 1.1], shade: [.82, .72, .74]});
