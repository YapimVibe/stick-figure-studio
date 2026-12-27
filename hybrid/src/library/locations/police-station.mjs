import {INK, TAU, ground, paint, person, place, shell, woodChair} from './kit3.mjs';

export default place('police-station', d => {
  const {box, cyl, soft, rod, ball, lathe, tube, card} = d;
  const cx = -1.35, cw = 2.1; // nezarethane açıklığı
  shell(d, 'police', P => {
    P.plaster('#d5dccf'); P.rect(0, 0, 10, 1.25, '#4a6f92', {ink: 0}); P.rect(0, 1.25, 10, .1, '#f1ead8'); P.rect(0, 3.62, 10, .42, '#2f5480', {ink: 0});
    P.text('KARAKOL', 1.2, 3.72, .25, '#f6efdc'); for (let i = 0; i < 26; i++) P.rect(-4.9 + i * .4, 3.5, .2, .11, i % 2 ? '#2f5480' : '#f1ead8', {ink: 0});
    // Boy ölçme çizgileri (sabıka fotoğrafı duvarı)
    P.rect(.12, .9, .72, 2.5, '#f7f1e2'); for (let i = 0; i < 12; i++) { const y = 1.0 + i * .2; P.line([[-.22, y], [i % 2 ? .1 : .46, y]], INK, i % 2 ? .01 : .018); if (!(i % 2)) P.text(String(100 + i * 10), .26, y + .035, .12, INK); }
    // Kanıt panosu: fotoğraflar, harita, kırmızı ip
    P.rect(1.42, 1.72, 1.56, 1.6, '#7b4a2c'); P.rect(1.42, 1.79, 1.42, 1.46, '#cf9a5e', {lw: .01}); P.clipRect(1.42, 1.79, 1.42, 1.46, () => P.speck(500, ['#a8713c66', '#efc48a66'], .008, .02, [.7, 1.8, 2.15, 3.25]));
    P.rect(1.42, 2.28, .52, .42, '#cfe3c8', {lw: .01}); P.line([[1.2, 2.4], [1.36, 2.5], [1.5, 2.44], [1.66, 2.62]], '#4a8fb8', .03, {smooth: true}); P.line([[1.3, 2.68], [1.4, 2.48], [1.58, 2.3]], '#c9a06a', .016, {smooth: true}); P.text('×', 1.55, 2.5, .13, '#c9302c');
    const spots = [[.92, 2.84, -.06, '#3b2a2a'], [1.42, 2.92, .04, '#c98b35'], [1.92, 2.8, -.03, '#8c3f2a'], [.95, 2.0, .05, '#55585f'], [1.9, 1.98, .07, '#1f2a3a'], [1.42, 1.92, -.05, '#7a5a9a']];
    spots.forEach(([x, y, rot, hair], i) => P.at(x, y, 1, () => { P.rect(0, -.05, .3, .36, '#fffaf0', {lw: .008}); P.rect(0, .02, .25, .26, '#b9ccd2', {lw: .005}); P.clipRect(0, .02, .25, .26, () => person(P, 0, .0, .29, {shirt: ['#c4574a', '#4a7f8c', '#d8a040'][i % 3], hair, lw: .006})); if (i === 1) P.text('?', .08, .02, .16, '#c9302c'); }, rot));
    for (const [a, b] of [[0, 1], [1, 2], [0, 3], [2, 4], [3, 5], [1, 5]]) P.line([[spots[a][0], spots[a][1] + .3], [spots[b][0], spots[b][1] + .3]], '#d32f2a', .013);
    for (const s of spots) P.ell(s[0], s[1] + .3, .022, .022, '#d32f2a', {lw: .005});
    P.rect(2.75, 1.9, .7, .95, '#f6e8c6', {lw: .012}); P.text('ARANIYOR', 2.75, 2.7, .115, '#8c2f28'); P.rect(2.75, 2.16, .46, .46, '#dcc596', {lw: .008}); P.clipRect(2.75, 2.16, .46, .46, () => person(P, 2.75, 2.12, .5, {hat: '#4a3024', shirt: '#4d5a66'})); P.text('ÖDÜL: 5 ÇAY', 2.75, 2.0, .08, INK);
  }, {side: '#bcc8bf', skirt: '#2c4260'});
  d.floor(ground('police', 1.6, 220, P => { P.tiles(0, 0, 1.6, 1.6, .4, .4, (i, j) => (i + j) % 2 ? '#b3ab97' : '#8f9a98', '#6f736e', {gap: .006}); P.speck(400, ['#ffffff33', '#5a5a5a22'], .005, .014); }), {});

  // Nezarethane: içi boyalı derin oda, önünde gerçek parmaklık
  d.wall(paint('police-cell', cw, 3, 260, P => {
    P.tiles(0, 0, cw, 3, .42, .2, ['#6e7378', '#787d81', '#666b71', '#7f8487'], '#4a4d54', {brick: true, gap: .014});
    P.rect(0, 0, cw, .32, '#4b4c55', {ink: 0}); P.rect(.42, 2.05, .62, .5, '#26365a', {lw: .02}); P.ell(.55, 2.38, .09, .09, '#fff2c0', {ink: 0}); for (const x of [.22, .36, .5, .64]) P.line([[x, 2.05], [x, 2.55]], INK, .022);
    P.poly([[.14, 2.05], [.7, 2.05], [.2, .3], [-.7, .3]], '#cfe0ff22', {ink: 0});
    for (let k = 0; k < 3; k++) { for (let i = 0; i < 4; i++) P.line([[-.78 + k * .3 + i * .045, 1.78], [-.79 + k * .3 + i * .045, 1.96]], '#e8e4d8', .011); P.line([[-.81 + k * .3, 1.8], [-.61 + k * .3, 1.95]], '#e8e4d8', .011); }
    P.rect(-.1, .5, 1.7, .1, '#5b4636'); P.rect(-.1, .6, 1.64, .12, '#c9cfc7', {r: .04}); P.rect(-.72, .72, .4, .14, '#f1ead8', {r: .06}); for (const x of [-.86, .66]) P.line([[x, .55], [x + .1, 1.4]], '#33343c', .02);
    P.line([[-1.05, 0], [-1.05, 3]], '#2a2b33', .05); P.line([[1.05, 0], [1.05, 3]], '#2a2b33', .05);
  }), cx, 0, -3.44, cw, 3);
  // Tutuklu: çizgili tulum, somurtuk
  card(paint('police-prisoner', .8, 1.5, 260, P => {
    const body = [[-.28, .02], [-.3, .5], [-.24, .86], [.24, .86], [.3, .5], [.28, .02], [.06, .02], [0, .3], [-.06, .02]];
    P.poly(body, '#f6f1e6'); P.clipPoly(body, () => { for (let i = 0; i < 8; i++) P.rect(0, .04 + i * .115, .8, .055, '#3a3d48', {ink: 0}); }); P.poly(body, null, {ink: INK});
    P.ell(0, 1.12, .23, .25, '#f7f1ea'); P.ell(0, 1.24, .235, .15, '#f6f1e6', {from: 0, to: Math.PI, close: true}); P.rect(0, 1.26, .47, .05, '#3a3d48', {ink: 0}); for (const s of [-1, 1]) { P.ell(s * .08, 1.12, .045, .05, '#fff', {lw: .008}); P.ell(s * .08, 1.105, .018, .022, INK, {ink: 0}); P.line([[s * .03, 1.18], [s * .13, 1.2]], INK, .016); } P.line([[-.07, .97], [0, 1.0], [.07, .97]], INK, .014, {smooth: true}); P.speck(30, ['#3a2a2a88'], .005, .01, [-.13, .9, .13, 1.0]);
  }), cx - .62, .0, -3.3, .8, 1.5);
  soft('#33404f', cx, 3.0, -2.95, cw + .24, .2, .24, .03); soft('#33404f', cx, .06, -2.95, cw + .24, .12, .2, .02);
  for (const s of [-1, 1]) soft('#33404f', cx + s * (cw / 2 + .05), 1.5, -2.95, .14, 3.05, .22, .02);
  for (let i = 0; i < 11; i++) rod('#566476', [cx - .95 + i * .19, .1, -2.95], [cx - .95 + i * .19, 2.92, -2.95], .026);
  for (const y of [.95, 2.2]) soft('#33404f', cx, y, -2.95, cw, .08, .06, .015);
  soft('#c99a3a', cx + .78, 1.16, -2.88, .2, .3, .1, .02); ball(INK, cx + .78, 1.18, -2.82, .025);
  for (const s of [-1, 1]) card(paint('police-hand', .16, .14, 300, P => { P.rect(0, .02, .13, .1, '#f7f1ea', {r: .04}); for (const x of [-.02, .02]) P.line([[x, .03], [x, .08]], INK, .008); }), cx - .62 + s * .27, 1.42, -2.9, .16, .14);

  // Tepe lambası: dönen mavi-kırmızı
  soft('#2a2f3a', -.02, 3.16, -3.0, .72, .1, .28, .03);
  const blue = d.bulb('#3d8bff', -.2, 3.28, -3.0, .13, 1.6), red = d.bulb('#ff4a3a', .16, 3.28, -3.0, .13, 1.6);
  const hb = d.halo('#4b95ff', -.2, 3.28, -2.85, 1.9, 1.9, .5), hr = d.halo('#ff5a40', .16, 3.28, -2.85, 1.9, 1.9, .5);
  d.tick(t => { const k = .5 + .5 * Math.sin(t * 7); hb.material.opacity = .12 + .5 * k; hr.material.opacity = .12 + .5 * (1 - k); blue.scale.setScalar(.12 + .02 * k); red.scale.setScalar(.12 + .02 * (1 - k)); });

  // Komiser masası: telefon, daktilo, dosyalar, masa lambası
  d.sub(1.28, 0, -2.35, () => {
    soft('#8a5a38', 0, .42, 0, 1.75, .8, .62, .03); soft('#a87048', 0, .85, 0, 1.9, .08, .76, .03); for (const s of [-1, 1]) { soft('#9a6540', s * .52, .46, .32, .6, .6, .03, .02); ball('#e0b04c', s * .52, .5, .35, .025); }
    soft('#3f7f6f', -.05, .9, .05, .8, .015, .46, .006);
    card(paint('police-type', .7, .5, 300, P => { P.poly([[-.28, .02], [.28, .02], [.24, .2], [.16, .27], [-.16, .27], [-.24, .2]], '#3c4654', {}); P.rect(0, .25, .6, .07, '#242a34', {r: .03}); P.rect(0, .3, .34, .19, '#fffaf0', {lw: .008}); for (let i = 0; i < 4; i++) P.line([[-.13, .45 - i * .035], [.1 - (i % 2) * .06, .45 - i * .035]], '#6c7078', .008); for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) P.ell(-.19 + i * .054, .06 + j * .045, .017, .015, '#f1ead8', {lw: .004}); }), -.1, .89, .1, .7, .5);
    lathe('#2f7a55', [[.03, .16], [.2, 0], [.18, 0], [.02, .13]], -.66, 1.22, -.05); rod('#d9a441', [-.66, .9, -.05], [-.66, 1.34, -.05], .018); cyl('#d9a441', -.66, .9, -.05, .09, .1, .03); d.halo('#ffe2a0', -.66, 1.12, .1, .7, .5, .45);
    d.sub(.52, .9, .1, () => { soft('#c22f2a', 0, .06, 0, .3, .12, .24, .04); tube('#c22f2a', [[-.17, .16, 0], [-.1, .2, 0], [.1, .2, 0], [.17, .16, 0]], .035); cyl('#f1ead8', 0, .1, .12, .07, .07, .02).rotation.x = Math.PI / 2; });
    for (let i = 0; i < 6; i++) soft(['#e3c27a', '#d8a86a', '#efd9a0'][i % 3], .74 + (i % 2) * .015, .91 + i * .04, -.12, .32, .034, .26, .008);
  });
  // Dosya dolabı ve vantilatör
  d.sub(2.55, 0, -3.1, () => { soft('#7d8f8a', 0, .75, 0, .72, 1.5, .6, .02); for (let i = 0; i < 4; i++) { soft('#93a5a0', 0, .2 + i * .36, .3, .62, .32, .03, .01); soft('#e9e2cf', 0, .26 + i * .36, .325, .18, .07, .01, .004); soft('#33404f', 0, .13 + i * .36, .33, .2, .03, .03, .008); } });
  woodChair(d, -.02, -1.9, {ry: -.35, wood: '#5b4636', seat: '#4a6f92'});
  // Zincirli top: yerde
  ball('#2f323c', .42, .17, -1.35, .17); for (let i = 0; i < 6; i++) d.torus('#6b7280', .22 - i * .075, .03, -1.3 + Math.sin(i) * .04, .035, .011, {rx: i % 2 ? Math.PI / 2 : .3});
}, {shade: [.74, .76, .9], lit: [1.3, 1.27, 1.22]});
