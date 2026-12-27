import {INK, TAU, bottle, ground, paint, place, shell} from './kit3.mjs';

/** Hazır saç modeli afişi: baş + farklı saç/bıyık. */
function hairPoster(P, x, y, w, h, bg, style) {
  P.rect(x, y, w, h, '#f7ecd4'); P.rect(x, y + .05, w - .08, h - .1, bg, {lw: .007});
  const cy = y + h * .47, R = w * .23;
  P.poly([[x - R * 1.4, y + .05], [x - R * .9, cy - R], [x + R * .9, cy - R], [x + R * 1.4, y + .05]], '#3c4a63', {lw: .008});
  P.ell(x, cy, R, R * 1.2, '#f3cfa4', {lw: .009});
  const hair = ['#2b1c1a', '#8a4a22', '#1f1a22', '#c98b35'][style % 4];
  if (style === 0) P.poly([[x - R * 1.1, cy + R * .3], [x - R * 1.2, cy + R * 1.5], [x - R * .2, cy + R * 2.1], [x + R * 1.5, cy + R * 1.7], [x + R * 1.1, cy + R * .3], [x + R * .4, cy + R * .9], [x - R * .8, cy + R * .8]], hair, {smooth: true, lw: .009});
  if (style === 1) for (let i = 0; i < 9; i++) P.ell(x + Math.cos(i * Math.PI / 8) * R * 1.05, cy + R * .4 + Math.sin(i * Math.PI / 8) * R * 1.15, R * .42, R * .42, hair, {lw: .007});
  if (style === 2) P.poly([[x - R, cy + R * .4], [x - R * .9, cy + R * 1.3], [x - R * .25, cy + R * 2.5], [x + R * .25, cy + R * 2.5], [x + R * .9, cy + R * 1.3], [x + R, cy + R * .4], [x + R * .5, cy + R * 1], [x - R * .5, cy + R * 1]], hair, {lw: .009});
  if (style === 3) P.ell(x, cy + R * .55, R * 1.05, R * .95, hair, {from: 0, to: Math.PI, close: true, lw: .009});
  for (const s of [-1, 1]) P.ell(x + s * R * .4, cy + R * .1, R * .11, R * .14, INK, {ink: 0});
  P.poly([[x, cy - R * .3], [x - R * .8, cy - R * .6], [x - R * .3, cy - R * .62], [x, cy - R * .48], [x + R * .3, cy - R * .62], [x + R * .8, cy - R * .6]], hair, {smooth: true, lw: .006});
}

/** Aynanın içi: karşı duvar, vitrin camı ve parlama çizgileri. */
function mirror(P, x, y, w, h) {
  P.rect(x, y, w, h, P.vgrad(y, y + h, '#9fc0c4', '#d7ecec'), {lw: .012});
  P.clipRect(x, y, w, h, () => {
    P.rect(x, y, w, h * .3, '#8fb0b0', {ink: 0});
    P.rect(x + w * .16, y + h * .3, w * .46, h * .52, '#e9f6f2', {lw: .007, ink: '#6f8f92'});
    P.line([[x + w * .16, y + h * .3], [x + w * .16, y + h * .82]], '#6f8f92', .012);
    P.rect(x - w * .28, y + h * .1, w * .2, h * .66, '#a98a74', {lw: .007, ink: '#6f8f92'});
    P.poly([[x - w * .5, y + h * .38], [x + w * .1, y + h], [x + w * .28, y + h], [x - w * .5, y + h * .2]], '#ffffff66', {ink: 0});
    P.poly([[x - w * .5, y + h * .12], [x + w * .36, y + h], [x + w * .41, y + h], [x - w * .5, y + h * .06]], '#ffffff66', {ink: 0});
  });
}

export default place('barber-shop', d => {
  const {box, cyl, soft, rod, lathe, card, torus} = d;
  shell(d, 'barber', P => {
    P.plaster('#f1dfbd');
    for (let i = 0; i < 26; i++) P.rect(-4.9 + i * .4, 1.1, .17, 4.3, '#e2c49a88', {ink: 0});
    P.rect(0, 0, 10, 1.12, '#2f7f7c', {ink: 0});
    for (let i = 0; i < 21; i++) P.rect(-5 + i * .5, .28, .4, .7, '#3b9490', {r: .02, lw: .01, ink: '#17494a'});
    P.rect(0, 1.1, 10, .09, '#f6ead0'); P.rect(0, 3.98, 10, .12, '#b8372f');
    P.rect(0, 4.1, 10, 1.3, '#c9e0da', {ink: 0});
    for (const x of [-.95, .95]) { P.rect(x, 1.36, 1.34, 1.74, '#8a4b2c', {r: .1}); mirror(P, x, 1.46, 1.14, 1.52); }
    [-1.42, -.94, -.46, .46, .94, 1.42].forEach((x, i) => hairPoster(P, x, 3.27, .42, .58, ['#f0b74c', '#7cc0b8', '#e98a6a'][i % 3], [0, 2, 1, 3, 1, 0][i]));
    // Sol: ters yazılı vitrin camı. Sağ: havlu rafı.
    P.rect(-2.55, 1.35, 1.35, 1.95, '#8a4b2c'); P.rect(-2.55, 1.45, 1.17, 1.75, P.vgrad(1.4, 3.2, '#f4dfae', '#9bcfe0'), {lw: .01});
    P.at(-2.55, 2.35, 1, () => P.text('BERBER', 0, 0, .25, '#b8372f', {ink: '#fff3d6', lw: .03}), 0, -1);
    P.rect(2.35, 1.4, 1.0, 2.0, '#9a5a35'); P.rect(2.35, 1.48, .86, 1.84, '#5f3523', {lw: .01});
    for (let j = 0; j < 3; j++) { P.rect(2.35, 1.48 + j * .62, .86, .05, '#b87646', {lw: .01}); for (let i = 0; i < 6; i++) P.ell(2.02 + (i % 4) * .22 + (i > 3 ? .11 : 0), 1.65 + j * .62 + (i > 3 ? .2 : 0), .1, .1, ['#fff7ea', '#f2b9a8', '#a9d6d0'][(i + j) % 3], {lw: .01}); }
  }, {side: '#e8d2ab', skirt: '#1f5654'});
  d.floor(ground('barber', 1.6, 256, P => {
    P.tiles(0, 0, 1.6, 1.6, .4, .4, (i, j) => (i + j) % 2 ? '#e6dac2' : '#4a4e58', '#35303a', {gap: .006});
  }), {});

  // Aynaların çevresindeki ampuller
  for (const x of [-.95, .95]) {
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) d.bulb('#ffe9b0', x + s * .62, 1.52 + i * .36, -3.43, .05, 1.35);
    for (const dx of [-.31, 0, .31]) d.bulb('#ffe9b0', x + dx, 3.04, -3.43, .05, 1.35);
    d.halo('#ffd98a', x, 2.3, -3.4, 2.5, 2.7, .13);
  }
  // Mermer tezgâh ve üstündeki şişeler, tarak kavanozu, fön
  box('#9a5a35', 0, .52, -3.24, 5.9, 1.0, .42);
  for (const x of [-2.2, -1.45, -.7, .7, 1.45, 2.2]) { soft('#b87646', x, .56, -3.02, .62, .74, .05, .02); d.ball('#f2c14e', x, .8, -2.98, .035); }
  soft('#f7f1e6', 0, 1.08, -3.2, 6.0, .1, .56, .03);
  const kit = paint('barber-tools', 2, .6, 380, P => {
    bottle(P, -.88, 0, .46, '#3aa0a8', {label: '#fff1c4'}); bottle(P, -.7, 0, .38, '#e5a02c', {cap: '#7a2a28'}); bottle(P, -.53, 0, .5, '#b83a4a');
    P.rect(-.3, 0, .17, .25, '#bfe6e8', {r: .02, lw: .01}); P.rect(-.3, .01, .14, .15, '#4aa3c9', {ink: 0});
    for (const [a, c] of [[-.34, '#2c2c34'], [-.29, '#d8573f'], [-.25, '#2c2c34']]) P.pipe([[a, .05], [a + (a + .3) * .7, .42]], c, .02);
    P.poly([[-.05, .2], [.2, .2], [.24, .32], [.2, .43], [-.05, .41]], '#d8573f', {r: .02}); P.poly([[.06, .22], [.13, .22], [.17, 0], [.07, 0]], '#8e2f28');
    P.rect(.47, 0, .24, .12, '#f7f1e6', {r: .03}); P.ell(.47, .17, .12, .09, '#ffffff', {lw: .01}); P.pipe([[.5, .22], [.58, .42]], '#9a5a35', .04);
    bottle(P, .74, 0, .42, '#5b8f4e', {label: '#ffffff'}); bottle(P, .9, 0, .33, '#7d5aa0');
  });
  card(kit, -1.05, 1.13, -3.08, 2, .6); card(kit, 1.1, 1.13, -3.08, 2, .6);

  // Döner berber direği: iki aynanın arasında, baş hizasının üstünde
  const stripes = paint('barber-stripes', .6, .6, 300, P => {
    P.fill('#fbf6ea');
    for (const [k, c] of [[-1, '#c9302c'], [0, '#2b5fa8'], [1, '#c9302c'], [2, '#2b5fa8'], [-2, '#2b5fa8']]) P.poly([[-.3, k * .3 - .05], [.3, k * .3 + .55], [.3, k * .3 + .67], [-.3, k * .3 + .07]], c, {ink: 0});
  });
  stripes.repeat.set(1, 1.6);
  const pole = cyl('#ffffff', 0, 2.38, -3.2, .115, .115, .92, 28, stripes);
  for (const y of [1.9, 2.86]) { cyl('#e2b24c', 0, y, -3.2, .15, .15, .09); }
  d.ball('#f6e7c0', 0, 3.0, -3.2, .13); cyl('#e2b24c', 0, 1.82, -3.2, .06, .12, .1);
  d.tick(t => { pole.rotation.y = 0; stripes.offset.y = -(t * .28) % 1; });

  // İmza: kırmızı deri koltuk, tam ortada
  d.sub(.04, 0, -1.95, () => {
    lathe('#cfd4d6', [[.0, 0], [.36, 0], [.36, .05], [.12, .1], [.08, .16], [.08, .5], [.2, .55], [0, .56]], 0, 0, 0);
    soft('#c8312e', 0, .68, 0, .74, .2, .66, .08); soft('#d8d8d6', 0, .56, 0, .7, .06, .6, .03);
    soft('#c8312e', 0, 1.18, -.3, .66, .84, .18, .08); soft('#a82424', 0, 1.18, -.2, .48, .6, .06, .03);
    for (const y of [1.0, 1.3]) for (const x of [-.13, .13]) d.ball('#f0c46a', x, y, -.16, .022);
    soft('#c8312e', 0, 1.74, -.28, .4, .2, .16, .07); for (const s of [-1, 1]) rod('#cfd4d6', [s * .1, 1.55, -.32], [s * .1, 1.7, -.32], .02);
    for (const s of [-1, 1]) { rod('#cfd4d6', [s * .4, .6, .2], [s * .4, .92, .2], .025); rod('#cfd4d6', [s * .4, .6, -.24], [s * .4, .92, -.24], .025); soft('#f3ead8', s * .4, .96, -.02, .12, .08, .58, .04); }
    rod('#cfd4d6', [-.2, .58, .28], [-.2, .24, .56], .022); rod('#cfd4d6', [.2, .58, .28], [.2, .24, .56], .022); soft('#8b9196', 0, .22, .58, .56, .05, .2, .02);
    card(paint('barber-cape', .7, .8, 260, P => { P.poly([[-.3, .78], [.3, .78], [.34, .06], [.2, .1], [.08, .03], [-.06, .1], [-.2, .03], [-.34, .1]], '#fdfaf2'); for (let i = 0; i < 6; i++) P.line([[-.26 + i * .1, .7], [-.28 + i * .11, .14]], '#7fb7c4', .02); }), .4, .32, .12, .5, .62, {ry: 1.2});
  }, {ry: .32});
  torus('#cfd4d6', 0, .03, -1.95, .37, .02, {rx: Math.PI / 2});
  // Askı ve bekleme koltuğu
  rod('#5b3423', [-2.3, 0, -2.5], [-2.3, 2.0, -2.5], .035); for (const s of [-1, 1]) rod('#5b3423', [-2.3, 1.85, -2.5], [-2.3 + s * .2, 2.05, -2.45], .025);
  card(paint('barber-apron', .6, .9, 240, P => { P.poly([[-.12, .88], [.12, .88], [.26, .5], [.24, .04], [-.24, .04], [-.26, .5]], '#2f7f7c'); P.rect(0, .2, .26, .2, '#266462', {lw: .01}); P.pipe([[.05, .3], [.08, .5]], '#d8573f', .02); }), -2.2, 1.0, -2.4, .62, .95);
  for (const z of [-2.2]) { soft('#c8312e', 2.25, .46, z, .72, .16, .62, .06); soft('#c8312e', 2.25, .86, z - .28, .72, .6, .12, .05); for (const s of [-1, 1]) rod('#cfd4d6', [2.25 + s * .32, 0, z + .22], [2.25 + s * .32, .8, z + .22], .022); }
  // Yerde kesilmiş saçlar
  const hair = paint('barber-hair', .8, .5, 220, P => { for (let i = 0; i < 16; i++) { const x = P.U(-.28, .28), y = P.U(.12, .38), a = P.U(0, TAU), k = P.U(.05, .1); P.line([[x, y], [x + Math.cos(a) * k, y + Math.sin(a) * k * .7], [x + Math.cos(a + 1.3) * k * 1.4, y + Math.sin(a + 1.3) * k]], ['#3a221b', '#8a4a22', '#241a20'][i % 3], .018, {smooth: true}); } });
  for (const [x, z, a] of [[.5, -1.1, 0], [-.35, -.9, 1.2], [.05, .95, 2], [-1.5, 1.0, .4], [1.5, .8, 1]]) d.decal(hair, x, z, .7, .44, {ry: a});
});
