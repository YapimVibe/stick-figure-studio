import {INK, TAU, bottle, cardOn, ground, paint, place, roundTable, shell, woodChair} from './kit3.mjs';

const wineGlass = (P, x, y, h, wine = '#9c2338') => {
  const w = h * .2; P.rect(x, y, h * .3, .012, '#eef5f5', {lw: .007}); P.line([[x, y], [x, y + h * .5]], INK, .022); P.line([[x, y], [x, y + h * .5]], '#eef5f5', .009);
  P.poly([[x - w, y + h], [x - w * 1.05, y + h * .7], [x - w * .4, y + h * .48], [x + w * .4, y + h * .48], [x + w * 1.05, y + h * .7], [x + w, y + h]], '#eef7f7', {lw: .008}); P.poly([[x - w * .98, y + h * .78], [x - w * .95, y + h * .68], [x - w * .35, y + h * .5], [x + w * .35, y + h * .5], [x + w * .95, y + h * .68], [x + w * .98, y + h * .78]], wine, {ink: 0});
};

export default place('restaurant', d => {
  const {box, cyl, soft, rod, ball, lathe, tube, card, torus} = d;
  shell(d, 'rest', P => {
    P.plaster('#2f5a55'); for (let i = 0; i < 40; i++) P.rect(-4.95 + i * .25, 1.2, .02, 4.2, '#3b6c66', {ink: 0}); P.rect(0, 0, 10, 1.15, '#6d2f2b', {ink: 0}); for (let i = 0; i < 17; i++) P.rect(-4.7 + i * .6, .2, .5, .78, '#803a33', {r: .02, lw: .01, ink: '#3f1a19'}); P.rect(0, 1.13, 10, .09, '#d6a24c'); P.rect(0, 3.95, 10, .12, '#d6a24c');
    // Kara tahta menü: teyzenin baş üstünde
    P.rect(-1.0, 2.1, 1.16, 1.24, '#b0713c', {r: .03}); P.rect(-1.0, 2.17, 1.02, 1.1, '#2b3230', {lw: .01}); P.speck(220, ['#ffffff10'], .02, .09, [-1.5, 2.2, -.5, 3.2]); P.text('MENÜ', -1.0, 3.03, .19, '#fff3d8', {font: 'Georgia, serif'}); P.line([[-1.38, 2.98], [-.62, 2.98]], '#e9a23b', .012);
    [['Çorba', '40'], ['Makarna', '95'], ['Köfte', '120'], ['Tatlı', '60']].forEach(([a, b], i) => { const y = 2.8 - i * .155; P.text(a, -1.42, y, .115, ['#fff3d8', '#ffd9a0', '#bfe3d3', '#f6b8a8'][i], {align: 'left', font: 'Georgia, serif', weight: 700}); P.line([[-1.0, y + .015], [-.8, y + .015]], '#ffffff55', .008, {dash: [.012, .025]}); P.text(b, -.58, y, .11, '#fff3d8', {align: 'right', font: 'Georgia, serif', weight: 700}); });
    // Şarap rafı: baklava gözler
    P.rect(-2.45, 1.3, 1.2, 2.1, '#8a5230'); P.rect(-2.45, 1.37, 1.08, 1.96, '#3a211a', {lw: .01}); P.clipRect(-2.45, 1.37, 1.08, 1.96, () => { for (let j = 0; j < 8; j++) for (let i = 0; i < 5; i++) { const x = -2.98 + i * .27 + (j % 2) * .135, y = 1.42 + j * .27; P.ell(x, y + .09, .085, .085, ['#2f5a3a', '#6b1f2c', '#33402a', '#7a5a22'][(i * 3 + j) % 4], {lw: .01}); P.ell(x, y + .09, .035, .035, '#d8b26a', {lw: .007}); } for (let i = -8; i < 9; i++) { P.line([[-2.45 + i * .27 - 1, .37], [-2.45 + i * .27 + 2, 4.37]], '#a86a3e', .025); P.line([[-2.45 + i * .27 + 1, .37], [-2.45 + i * .27 - 2, 4.37]], '#a86a3e', .025); } });
    // Aplik ışık lekeleri
    for (const x of [-.12, 2.62]) P.glow(x, 2.7, .75, '255,214,140', .6);
  }, {side: '#2f5a55', skirt: '#3f1a19'});
  d.floor(ground('rest', 1.6, 250, P => {
    P.fill('#6b3f2a'); const L = .4, W = .1; // balıksırtı parke
    for (let j = -2; j < 18; j++) for (let i = -2; i < 6; i++) { const x = -.8 + i * L + (j % 4) * W, y = j * W; P.rect(x + L / 2, y, L, W, P.pick(['#a06a42', '#93603b', '#ab744a']), {lw: .006, ink: '#4a2a1c'}); P.rect(x + L + W / 2, y + W - L, W, L, P.pick(['#8c5936', '#9a6540', '#a56e45']), {lw: .006, ink: '#4a2a1c'}); }
  }), {});

  // Açık mutfak penceresi: aşçı, asılı tavalar, alevli tava, sipariş fişleri (kralın arkasında)
  const kw = 1.86, kx = 1.18;
  d.wall(paint('rest-kitchen', kw, 1.9, 300, P => {
    P.tiles(0, 0, kw, 1.9, .155, .155, ['#f3ead8', '#ece1cb', '#f8f1e2'], '#b9ab92'); P.rect(0, 1.42, kw, .05, '#8b9196'); 
    for (const [x, r, c] of [[-.68, .14, '#4b5058'], [-.34, .11, '#c77b3c'], [.62, .15, '#4b5058'], [.32, .1, '#c77b3c']]) { P.line([[x, 1.42], [x, 1.42 - .16]], INK, .03); P.ell(x, 1.24 - r, r, r, c); P.ell(x, 1.24 - r, r * .72, r * .72, '#ffffff22', {ink: 0}); }
    P.rect(0, 0, kw, .42, '#aab1b3', {lw: .012}); P.rect(0, .38, kw, .06, '#dfe4e2', {lw: .01});
  }), kx, 1.3, -3.44, kw, 1.9);
  card(paint('rest-chef', 1.2, 1.8, 260, P => {
    P.poly([[-.36, .1], [-.32, .62], [-.12, .74], [.12, .74], [.32, .62], [.36, .1]], '#fffaf0', {}); for (const y of [.28, .42, .56]) for (const x of [-.07, .07]) P.ell(x, y, .018, .018, INK, {ink: 0}); P.poly([[-.12, .74], [.12, .74], [.05, .62], [-.05, .62]], '#d8402f', {lw: .01});
    P.pipe([[.3, .56], [.44, .42], [.4, .3]], '#fffaf0', .12, {smooth: true}); P.ell(0, .94, .21, .23, '#f7f1ea');
    P.poly([[-.2, 1.08], [-.28, 1.26], [-.24, 1.42], [-.1, 1.44], [0, 1.52], [.12, 1.44], [.26, 1.4], [.28, 1.24], [.2, 1.08]], '#fffaf0', {smooth: true}); P.rect(0, 1.03, .42, .12, '#fffaf0', {r: .02});
    for (const s of [-1, 1]) { P.ell(s * .08, .96, .02, .028, INK, {ink: 0}); P.ell(s * .14, .9, .035, .022, '#f4a7a0', {ink: 0}); } P.poly([[0, .88], [-.1, .9], [-.18, .84], [-.08, .83], [0, .86], [.08, .83], [.18, .84], [.1, .9]], '#3a2622', {smooth: true, lw: .008}); P.ell(0, .91, .035, .03, '#f3c9a8', {lw: .008});
  }), .82, 1.38, -3.3, 1.2, 1.8);
  const pan = d.sub(1.42, 1.9, -3.2, () => { lathe('#3a3e46', [[0, 0], [.17, .0], [.22, .07], [.2, .07], [0, .02]], 0, 0, 0); rod('#3a3e46', [-.2, .05, 0], [-.46, .1, .02], .022); });
  const flame = card(paint('rest-flame', .5, .6, 260, P => { P.poly([[-.18, .02], [-.22, .2], [-.12, .3], [-.13, .46], [0, .36], [.05, .56], [.13, .34], [.21, .26], [.18, .02]], '#f0742c', {smooth: true}); P.poly([[-.09, .03], [-.1, .16], [0, .3], [.1, .16], [.09, .03]], '#ffd34d', {smooth: true, ink: 0}); }), 1.42, 1.94, -3.18, .46, .56, {lit: false, shadow: false});
  d.halo('#ffa040', 1.42, 2.15, -3.1, 1.1, 1.1, .35); d.tick(t => { flame.scale.set(1 + .08 * Math.sin(t * 13), 1 + .16 * Math.sin(t * 9 + 1), 1); pan.position.y = 1.9 + Math.max(0, Math.sin(t * 2.6)) * .05; flame.position.y = pan.position.y + .04; });
  soft('#d6a24c', kx, 3.2, -3.36, kw + .24, .12, .26, .02); for (const s of [-1, 1]) soft('#d6a24c', kx + s * (kw / 2 + .06), 2.25, -3.36, .12, 2.0, .26, .02); soft('#e9e2d2', kx, 1.32, -3.22, kw + .3, .1, .62, .03);
  soft('#c9ced2', kx, 3.06, -3.22, kw, .03, .03, .01); cardOn(d, 'rest-tickets', 1.2, .4, 280, P => { for (let i = 0; i < 5; i++) { P.at(-.45 + i * .22, .38, 1, () => { P.rect(0, -.26, .14, .26, i % 2 ? '#fffaf0' : '#ffe9a8', {lw: .008}); for (let k = 0; k < 3; k++) P.line([[-.04, -.07 - k * .055], [.04, -.07 - k * .055]], '#6c6c6c', .008); }, (i % 3 - 1) * .08); } }, kx + .1, 2.68, -3.08);
  cardOn(d, 'rest-pass', 1.8, .3, 300, P => { for (const [x, c] of [[-.62, '#e9a23b'], [.02, '#c9402f'], [.64, '#6d9a4a']]) { P.ell(x, .035, .22, .035, '#fffaf0'); P.ell(x, .07, .13, .06, c, {from: 0, to: Math.PI, close: true, lw: .009}); P.ell(x + .04, .12, .03, .02, '#5b8f4e', {lw: .006}); } }, kx, 1.37, -2.98);
  // Isı lambaları ve aplikler
  for (const x of [-.12, 2.62]) { soft('#d6a24c', x, 2.42, -3.44, .1, .3, .06, .02); lathe('#fff1cf', [[.07, 0], [.13, .22], [.12, .22], [.06, 0]], x, 2.52, -3.32); d.bulb('#ffe7a8', x, 2.62, -3.32, .07, 1.5); d.halo('#ffdc90', x, 2.68, -3.2, 1.3, 1.3, .35); }

  // Kareli örtülü masa: mumlu şişe, makarna, kadehler — oyuncuların arasında
  const check = (key, n) => paint(key, 1, 1, 256, P => { const s = 1 / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) P.rect(-.5 + (i + .5) * s, j * s, s, s, (i % 2) + (j % 2) === 0 ? '#fff6e6' : (i % 2) + (j % 2) === 1 ? '#e58073' : '#c9302c', {ink: 0}); });
  const side = check('rest-check', 4).clone(); side.repeat.set(5, .6); side.needsUpdate = true; const map = {top: check('rest-check-top', 10), side};
  const top = roundTable(d, .04, -1.75, {r: .52, h: .78, cloth: '#ffffff', map, drop: .34});
  cardOn(d, 'rest-candle', .3, .72, 360, P => { bottle(P, 0, 0, .42, '#3f6b45', {label: '#f3e2b8', cap: '#3f6b45', w: .17}); P.poly([[-.05, .4], [-.06, .3], [-.03, .33], [0, .26], [.03, .34], [.06, .3], [.05, .4]], '#fff6e0', {lw: .008}); P.rect(0, .4, .05, .16, '#fff6e0', {lw: .009}); P.line([[0, .56], [0, .59]], INK, .01); }, .04, top, -1.78);
  const candle = card(paint('rest-cflame', .12, .18, 400, P => { P.poly([[0, .17], [-.04, .07], [0, .01], [.04, .07]], '#ff9d2e', {smooth: true, lw: .007}); P.ell(0, .06, .014, .03, '#fff2b0', {ink: 0}); }), .04, top + .57, -1.77, .12, .18, {lit: false, shadow: false}); const ch = d.halo('#ffc860', .04, top + .66, -1.72, .95, .95, .5);
  d.tick(t => { candle.scale.set(1 + .1 * Math.sin(t * 11), 1 + .12 * Math.sin(t * 7.3), 1); ch.material.opacity = .45 + .08 * Math.sin(t * 9) * Math.sin(t * 3.1); });
  cardOn(d, 'rest-pasta', .46, .3, 380, P => { P.ell(0, .035, .21, .032, '#fffaf0'); P.ell(0, .07, .15, .085, '#f1c45e', {from: 0, to: Math.PI, close: true}); for (let i = 0; i < 6; i++) P.line([[-.12 + i * .04, .08], [-.09 + i * .04, .13], [-.05 + i * .035, .08]], '#c98f2c', .009, {smooth: true}); P.ell(0, .155, .06, .035, '#c9302c', {lw: .008}); P.ell(-.05, .18, .025, .025, '#7a3a26', {lw: .007}); P.ell(.04, .185, .026, .026, '#7a3a26', {lw: .007}); }, -.06, top, -1.42);
  cardOn(d, 'rest-g1', .2, .34, 400, P => wineGlass(P, 0, .01, .3), -.3, top, -1.7); cardOn(d, 'rest-g2', .2, .34, 400, P => wineGlass(P, 0, .01, .3, '#e8d27a'), .36, top, -1.7);
  const chairs = {wood: '#4f2b20', seat: '#b8372f'}; woodChair(d, -.62, -2.0, {ry: 1.0, ...chairs}); woodChair(d, .72, -2.05, {ry: -1.0, ...chairs});
  for (const [x, z] of [[-2.15, -1.95], [2.25, -1.8]]) { const h = roundTable(d, x, z, {r: .5, h: .78, cloth: '#ffffff', map, drop: .34}); cardOn(d, 'rest-vase', .4, .6, 320, P => { P.rect(0, 0, .11, .2, '#dbe9e6', {r: .03}); for (const [a, b, c] of [[-.08, .42, '#d8402f'], [.02, .48, '#f2c14e'], [.1, .4, '#f6a6a0']]) { P.line([[0, .18], [a, b]], '#4a7a48', .014); P.ell(a, b, .045, .045, c, {lw: .009}); P.ell(a, b, .015, .015, '#fff2c0', {ink: 0}); } }, x, h, z); woodChair(d, x + (x < 0 ? .62 : -.62), z - .3, {ry: x < 0 ? -.9 : .9, ...chairs}); }
  // Cam küre sarkıtlar
  for (const [x, z] of [[-1.0, -1.9], [.05, -1.75], [1.15, -1.9]]) { rod('#2a211f', [x, 6, z], [x, 3.62, z], .011); cyl('#d6a24c', x, 3.6, z, .05, .07, .09); d.bulb('#ffeec0', x, 3.44, z, .15, 1.25); d.halo('#ffdf9a', x, 3.44, z + .1, 1.2, 1.2, .3); }
}, {lit: [1.36, 1.24, 1.08], shade: [.8, .68, .74]});
