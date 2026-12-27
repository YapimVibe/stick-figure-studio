import {INK, TAU, cloudShape, ground, paint, place} from './kit3.mjs';

export default place('plane-cabin', d => {
  const {box, cyl, soft, rod, ball, tube, card, torus, lathe} = d;
  // Yan duvarlar kameraya doğru açılır (zorlanmış perspektif): pencereler ve koltuklar yandan da okunur.
  const HW = 2.25, HB = 1.55, Z0 = -1.2, Z1 = -7.4, L = Math.hypot(Z0 - Z1, HW - HB), TH = Math.atan((HW - HB) / (Z0 - Z1));
  const wall = key => paint('ucak-wall' + key, L, 2.4, 230, P => {
    P.plaster('#d6cfbe'); P.rect(0, 0, L, .62, '#6f8aa3', {ink: 0}); P.rect(0, .6, L, .06, '#b9bfc2', {lw: .012});
    for (let i = 0; i < 6; i++) {
      const x = -L / 2 + .55 + i * 1.02; P.line([[x - .51, .62], [x - .51, 2.4]], '#b3a992', .016); P.rect(x, .94, .84, 1.18, '#f3eee0', {r: .36, lw: .02}); P.rect(x, 1.04, .64, .98, P.vgrad(1, 2, '#d8f0f6', '#3f9bd2'), {r: .29, lw: .02});
      P.clip(() => { P.g.beginPath(); P.g.roundRect(P.X(x - .32), P.Y(2.02), .64 * P.ppm, .98 * P.ppm, .29 * P.ppm); }, () => { cloudShape(P, x - .1 + (i % 3) * .1, 1.2 + (i % 2) * .08, .24); cloudShape(P, x + .2, 1.62, .12); if (i % 5 < 2) { P.poly([[x - .4, 1.22], [x + .4, 1.46], [x + .4, 1.36], [x - .4, 1.02]], '#b9c4cd', {lw: .014}); P.poly([[x + .2, 1.4], [x + .3, 1.66], [x + .36, 1.66], [x + .36, 1.44]], '#d8573f', {lw: .012}); } P.poly([[x - .26, 1.5], [x, 1.98], [x + .12, 1.98], [x - .26, 1.32]], '#ffffff77', {ink: 0}); });
      P.rect(x, 1.86, .6, .16, '#efe8d8', {r: .08, lw: .012});
    }
  });
  const cloth = ['#3f6f9c', '#35608c'];
  for (const s of [-1, 1]) d.sub(s * HW, 0, Z0, () => {
    const at = u => -s * u; // u: duvardan koridora doğru
    d.wall(wall(s), 0, 0, -L / 2, L, 2.4, {ry: -s * Math.PI / 2});
    // Baş üstü dolapları; soldaki ilk kapak açık ve bavul dolu
    for (let i = 0; i < 5; i++) {
      const z = -.62 - i * 1.22;
      if (s < 0 && i === 0) {
        soft('#b9b19f', at(.03), 2.62, z, .05, .62, 1.18, .02); soft('#efe9da', at(.32), 2.3, z, .66, .06, 1.18, .02); const lid = soft('#efe9da', at(.62), 3.02, z + .1, .5, .05, 1.0, .02); lid.rotation.z = -s * .45;
        soft('#d8573f', at(.36), 2.48, z + .28, .46, .3, .46, .05); soft('#f2b632', at(.36), 2.46, z - .22, .42, .26, .4, .05); soft('#3f8a7c', at(.36), 2.7, z + .08, .42, .13, .5, .04); for (const k of [-.1, .1]) soft('#8a2f28', at(.6), 2.48, z + .28 + k, .012, .28, .04, .004);
      } else { d.slab('#efe9da', [[0, 0], [.6, .05], [.7, .22], [.62, .56], [0, .7]].map(([x, y]) => [at(x), y]), 0, 2.28, z, 1.18); soft('#6f7a86', at(.7), 2.5, z, .05, .05, .3, .015); }
    }
    d.lit(new d.T.BoxGeometry(.06, .05, L), '#bfe2ff', at(.66), 2.22, -L / 2, 1.25);
    for (let i = 0; i < 2; i++) { const z = -.1 - i * 2.44; soft('#30343d', at(.42), 2.16, z, .52, .18, .06, .03); d.view(paint('ucak-belt', .46, .14, 320, P => { P.fill('#23262e'); P.rect(-.12, .025, .15, .09, null, {ink: '#ffd45a', lw: .012, r: .02}); P.rect(-.12, .05, .05, .04, '#ffd45a', {ink: 0}); P.line([[-.215, .07], [-.195, .07]], '#ffd45a', .014); P.ell(.11, .07, .05, .05, null, {ink: '#ff6a4a', lw: .014}); P.line([[.075, .035], [.145, .105]], '#ff6a4a', .014); P.line([[.08, .07], [.14, .07]], '#fff', .012); }), at(.42), 2.09, z + .034, .46, .14, {gain: 1.2}); }
    for (let r = 0; r < 6; r++) for (const u of [.42, 1.0]) {
      const z = -.55 - r * .92, X = at(u), col = cloth[r % 2];
      soft(col, X, .48, z + .1, .52, .16, .5, .07); soft(col, X, .94, z - .16, .52, .88, .15, .07).rotation.x = -.1; soft('#d8573f', X, .93, z - .075, .3, .46, .03, .02).rotation.x = -.1; soft('#f8f4ea', X, 1.28, z - .1, .42, .25, .1, .04).rotation.x = -.1;
      for (const k of [-.29, .29]) soft('#4f5863', X + k, .68, z + .06, .07, .07, .46, .02); soft('#4a525c', X, .2, z + .05, .42, .4, .34, .03);
      if (r < 2) { for (const k of [-1, 1]) rod('#e3c27a', [X, .575, z + .33], [X + k * .22, .64, z + .1], .02); soft('#d9dde0', X, .58, z + .34, .1, .06, .03, .01); }
    }
  }, {ry: s * TH});
  const ceil = d.mesh(new d.T.PlaneGeometry(HW * 2.4, 5.95), '#d9d3c4', 0, 3.0, Z1 + 2.975, null, {shadow: false, side: 1}); ceil.rotation.x = Math.PI / 2; box('#c4bba6', 0, 3.32, -1.5, HW * 2.4, .7, .08).castShadow = false; // tavanla kemer arasını kapatır
  for (const x of [-.42, .42]) d.lit(new d.T.BoxGeometry(.1, .03, L), '#fff1cf', x, 2.97, (Z0 + Z1) / 2, 1.3);
  // Koridor sonu: perde, ışıklı çıkış
  d.wall(paint('ucak-end', HB * 2.4, 3, 200, P => { P.plaster('#e3ddcf'); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) P.rect(s * (.1 + i * .16), 0, .16, 2.12, i % 2 ? '#b8433a' : '#cf5a4a', {lw: .01}); P.rect(0, 2.1, 1.5, .08, '#8b959f'); P.rect(0, 2.3, .74, .28, '#2f9a5a', {r: .04}); P.text('ÇIKIŞ', 0, 2.37, .18, '#f4fff4'); }), 0, 0, Z1 + .02, HB * 2.4, 3); d.halo('#7affa0', 0, 2.42, Z1 + .1, 1.6, 1, .35);

  // Ön bölme: gövde kesiti, solda acil çıkış kapısı, sağda mutfak dolapları
  const T = d.T, front = new T.Shape(); front.moveTo(-7, 0); front.lineTo(-7, 9); front.lineTo(7, 9); front.lineTo(7, 0); front.lineTo(HW, 0); front.lineTo(HW, 2.5); front.quadraticCurveTo(HW, 3.1, HW - .6, 3.12); front.lineTo(-HW + .6, 3.12); front.quadraticCurveTo(-HW, 3.1, -HW, 2.5); front.lineTo(-HW, 0); front.closePath();
  const fg = new T.ExtrudeGeometry(front, {depth: .16, bevelEnabled: false}); d.mesh(fg, '#cfc7b4', 0, 0, Z0 - .02).castShadow = false;
  tube('#d8573f', [[-HW - .1, 0, Z0 + .17], [-HW - .1, 2.4, Z0 + .17], [-HW + .1, 3.0, Z0 + .17], [-HW + .7, 3.22, Z0 + .17], [HW - .7, 3.22, Z0 + .17], [HW - .1, 3.0, Z0 + .17], [HW + .1, 2.4, Z0 + .17], [HW + .1, 0, Z0 + .17]], .035);
  d.wall(paint('ucak-front', 14, .7, 150, P => { P.rect(0, 0, 14, .7, '#d8573f', {ink: 0}); P.rect(0, .1, 14, .06, '#fbf4e4', {ink: 0}); P.rect(0, .22, 14, .03, '#fbf4e4', {ink: 0}); }), 0, 3.5, Z0 + .15, 14, .7);
  d.sub(-3.05, 0, Z0 + .2, () => { soft('#f8f4ea', 0, 1.15, 0, 1.1, 2.3, .1, .05); torus('#8b959f', 0, 1.6, .06, .2, .03); d.view(paint('ucak-door', .4, .4, 200, P => { P.fill('#7cc4e6'); cloudShape(P, 0, .16, .16); }), 0, 1.44, .055, .32, .32); soft('#d8402f', 0, 1.05, .08, .62, .1, .08, .03); });
  d.sub(3.05, 0, Z0 + .2, () => { for (let j = 0; j < 4; j++) for (const s of [-1, 1]) { soft('#c9d0d4', s * .28, .32 + j * .58, 0, .52, .54, .14, .03); soft('#8b959f', s * .28, .5 + j * .58, .09, .2, .04, .04, .01); } });

  // Servis arabası: koridorun başında, oyuncuların arasında, alçak
  const cart = d.sub(.02, 0, -2.0, () => {
    soft('#c9d0d4', 0, .5, 0, .44, .82, .52, .03); soft('#e9edee', 0, .93, 0, .5, .05, .58, .02); for (const y of [.32, .56, .78]) { soft('#aeb8be', 0, y, .265, .38, .19, .02, .01); } for (const s of [-1, 1]) { ball('#2b2d35', s * .17, .05, .18, .05); }
    card(paint('ucak-drinks', .5, .4, 400, P => { for (const [x, h, c] of [[-.18, .28, '#e98a2c'], [-.08, .3, '#d8402f'], [.02, .25, '#5b9a4e']]) { P.rect(x, 0, .085, h, c, {lw: .01}); P.poly([[x - .042, h], [x, h + .05], [x + .042, h]], '#fff6e4', {lw: .009}); P.rect(x, h * .35, .085, h * .3, '#fff6e4', {lw: .007}); } for (let i = 0; i < 4; i++) P.poly([[.1, i * .035], [.115, .09 + i * .035], [.215, .09 + i * .035], [.2, i * .035]], '#ffffff', {lw: .008}); }), 0, .955, .1, .5, .4);
  });
  d.tick(t => { cart.position.z = -2.0 + Math.sin(t * .9) * .05; cart.rotation.z = Math.sin(t * 6.1) * .006; }); // hafif türbülans
  d.floor(ground('ucak', 1, 240, P => { P.fill('#4b5a70'); P.speck(900, ['#5d6e86', '#3e4b5f', '#d8573f55'], .008, .02); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) P.poly([[-.375 + i * .25, .06 + j * .25], [-.315 + i * .25, .12 + j * .25], [-.375 + i * .25, .18 + j * .25], [-.435 + i * .25, .12 + j * .25]], (i + j) % 2 ? '#8fa3b5' : '#d8a05a', {ink: 0}); }), {});
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) d.lit(new T.BoxGeometry(.05, .012, .22), '#fff0c0', s * .3, .012, 1.6 - i * .75, 1.2);
}, {sun: [-1.4, 3.6, 6], lit: [1.24, 1.19, 1.12], shade: [.8, .79, .88]});
