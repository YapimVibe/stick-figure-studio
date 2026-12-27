import {INK, TAU, cardOn, ground, paint, place, roundTable, shell} from './kit3.mjs';

const rose = (P, x, y, r, c, c2) => { P.ell(x, y, r, r * .94, c, {lw: .01}); for (const [k, a] of [[.68, .4], [.42, 2.2], [.2, 4]]) P.ell(x + Math.cos(a) * r * .12, y + Math.sin(a) * r * .12, r * k, r * k * .9, null, {ink: c2, lw: .012}); };
const bouquet = key => paint('dugun-rose-' + key, 1, .8, 300, P => {
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12, x = Math.cos(a) * .36, y = .4 + Math.sin(a) * .28; P.at(x, y, 1, () => P.poly([[-.03, -.07], [.09, 0], [-.03, .07], [-.1, 0]], i % 2 ? '#7fa06c' : '#98b581', {smooth: true, lw: .009}), a); }
  const cols = [['#f6b6bd', '#c97684'], ['#fff5ea', '#d8b9a0'], ['#e98797', '#b34a5f'], ['#fbd9c6', '#d59a80']];
  [[-.22, .36, .13], [.2, .42, .14], [-.02, .22, .12], [.0, .5, .14], [-.18, .56, .1], [.24, .2, .1], [-.3, .2, .08], [.33, .58, .08]].forEach(([x, y, r], i) => rose(P, x, y, r, ...cols[(i + key) % 4]));
});

export default place('wedding-hall', d => {
  const {box, cyl, soft, rod, ball, lathe, tube, card, torus} = d;
  shell(d, 'dugun', P => {
    P.fill('#f7e3d6');
    // Büzgülü tül fon ve ortadan toplanmış kumaş
    for (let i = 0; i < 40; i++) { const x = -5 + i * .25; P.rect(x + .125, 0, .25, 5.4, P.hgrad(x, x + .25, '#fdf2e8', '#efd0c4', '#fdf2e8'), {ink: 0}); P.line([[x, 0], [x, 5.4]], '#d9ab9f', .01); }
    for (let i = 0; i < 6; i++) { const x = -4.6 + i * 1.84; P.poly([[x - .92, 4.2], [x - .92, 3.72], [x - .45, 3.4], [x, 3.3], [x + .45, 3.4], [x + .92, 3.72], [x + .92, 4.2]], '#f3b9bb', {smooth: false}); for (const k of [.12, .26]) P.line([[x - .86, 3.82 + k], [x, 3.4 + k], [x + .86, 3.82 + k]], '#d98d95', .012, {smooth: true}); }
    P.rect(0, 4.1, 10, 1.3, '#fbeee2', {ink: 0}); P.rect(0, 4.08, 10, .1, '#dcae52'); P.rect(0, 0, 10, .5, '#fbf1e6', {ink: 0}); P.rect(0, .48, 10, .05, '#dcae52', {lw: .01});
  }, {side: '#f3dccd', skirt: '#dcae52'});
  d.floor(ground('dugun', 1.6, 240, P => { P.tiles(0, 0, 1.6, 1.6, .8, .8, ['#efe1cf', '#e8d7c3', '#f3e7d7'], '#cdb193', {gap: .01}); for (const x of [-.8, 0, .8]) for (const y of [0, .8, 1.6]) P.poly([[x - .13, y], [x, y + .13], [x + .13, y], [x, y - .13]], '#c98f8a', {lw: .008, ink: '#a06a66'}); }), {});
  // Kırmızı halı: podyumdan izleyiciye
  d.decal(paint('dugun-carpet', 1.5, 7, 130, P => { P.fill('#b8283c'); for (const s of [-1, 1]) { P.rect(s * .66, 0, .06, 7, '#e8bf62', {ink: 0}); P.rect(s * .56, 0, .015, 7, '#e8bf62', {ink: 0}); } P.speck(500, ['#00000014', '#ffffff14'], .01, .03); for (let i = 0; i < 46; i++) P.ell(P.U(-.7, .7), P.U(0, 7), .035, .022, P.pick(['#fff0ea', '#f7b3bd', '#ffd9d2']), {rot: P.U(0, 3), lw: .006, ink: '#a8606a'}); }), .04, 1.0, 1.35, 7);

  // Ledli perde: sıcak ışık damlaları
  for (let i = 0; i < 15; i++) for (let j = 0; j < 5; j++) { const x = -2.66 + i * .38, b = d.bulb('#ffe6a6', x, 3.18 - j * .42 - (i % 2) * .18, -3.4, .026, 1.7); if (Math.abs(x) < 1 && j > 2) b.visible = false; if ((i + j) % 3 === 0) d.tick(t => b.scale.setScalar(.026 * (1 + .35 * Math.sin(t * 3 + i * 1.7 + j)))); }

  // Podyum ve çiçekli kemer: iki oyuncunun baş üstünden geçer
  soft('#fbf1e6', .04, .09, -2.95, 3.3, .18, 1.0, .03); soft('#dcae52', .04, .19, -2.95, 3.34, .03, 1.04, .01);
  const arch = a => [.04 + Math.cos(a) * 1.28, 1.72 + Math.sin(a) * 1.42];
  tube('#dcae52', [[-1.24, .2, -2.95], [-1.24, 1.72, -2.95], ...Array.from({length: 9}, (_, i) => { const [x, y] = arch(Math.PI - (i + 1) * Math.PI / 10); return [x, y, -2.95]; }), [1.32, 1.72, -2.95], [1.32, .2, -2.95]], .035);
  for (let i = 0; i < 15; i++) { const a = Math.PI + .22 - i * (Math.PI + .44) / 14, [x, y] = arch(a), s = .62 + .16 * Math.sin(i * 2.1); card(bouquet(i % 4), x, y - .3 * s, -2.86 + (i % 3) * .05, s, s * .8, {rz: (i % 5 - 2) * .25, pivot: .3}); }
  for (const s of [-1, 1]) for (let j = 0; j < 3; j++) card(bouquet(j + 1), .04 + s * (1.3 + (j % 2) * .05), .16 + j * .42, -2.84, .62, .5);

  // Gelin-damat koltuğu: taçlı beyaz-altın
  d.sub(.04, .2, -2.95, () => {
    soft('#dcae52', 0, .42, .02, 1.12, .12, .56, .05); soft('#fffaf2', 0, .52, .04, 1.02, .16, .5, .07);
    d.slab('#dcae52', [[-.58, 0], [-.6, .7], [-.42, .92], [-.2, .96], [0, 1.16], [.2, .96], [.42, .92], [.6, .7], [.58, 0]], 0, .5, -.24, .1, {smooth: true}); d.slab('#fffaf2', [[-.46, .06], [-.48, .64], [-.32, .8], [0, .94], [.32, .8], [.48, .64], [.46, .06]], 0, .54, -.17, .08, {smooth: true});
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - (j % 2); i++) ball('#dcae52', -.3 + i * .2 + (j % 2) * .1, .74 + j * .19, -.12, .02);
    for (const s of [-1, 1]) { tube('#dcae52', [[s * .55, .4, .26], [s * .6, .66, .24], [s * .6, .76, .05], [s * .56, .86, -.16]], .04); rod('#dcae52', [s * .48, 0, .24], [s * .48, .4, .22], .032); }
  });
  // Kat kat pasta: üstünde gelin ve damat, koltuğun önünde
  d.sub(.04, 0, -1.9, () => {
    cyl('#fffaf2', 0, .34, 0, .42, .5, .68, 40); cyl('#f3b9bb', 0, .665, 0, .45, .45, .05, 40); torus('#dcae52', 0, .08, 0, .49, .02, {rx: Math.PI / 2});
    [[.36, .69, .24], [.26, .93, .22], [.17, 1.15, .2]].forEach(([r, y, h], k) => { cyl(k % 2 ? '#fbd9d2' : '#fffaf2', 0, y + h / 2, 0, r, r, h, 40); for (let i = 0; i < 14; i++) { const a = i * TAU / 14; ball(k % 2 ? '#fffaf2' : '#e98797', Math.cos(a) * r, y + .02, Math.sin(a) * r, .035); if (i % 2) ball('#dcae52', Math.cos(a) * r, y + h * .75, Math.sin(a) * r, .014); } });
    cardOn(d, 'dugun-topper', .4, .4, 460, P => { P.poly([[-.17, .01], [-.12, .16], [-.05, .16], [-.01, .01]], '#fffdf8', {lw: .009}); P.ell(-.085, .215, .05, .054, '#f7f1ea', {lw: .009}); P.poly([[-.14, .24], [-.085, .3], [-.03, .24], [-.03, .27], [-.085, .32], [-.17, .22], [-.17, .08]], '#ffffff', {lw: .007}); P.poly([[.02, .01], [.03, .16], [.13, .16], [.14, .01]], '#2b2d3a', {lw: .009}); P.ell(.08, .215, .05, .054, '#f7f1ea', {lw: .009}); P.rect(.08, .255, .09, .07, '#2b2d3a', {lw: .007}); P.rect(.08, .25, .13, .014, '#2b2d3a', {lw: .005}); P.ell(-.02, .13, .02, .018, '#d8402f', {lw: .005}); for (const s of [-1, 1]) { P.ell(-.085 + s * .018, .215, .006, .009, INK, {ink: 0}); P.ell(.08 + s * .018, .215, .006, .009, INK, {ink: 0}); } }, 0, 1.35, .02);
  });

  // Kristal avize
  d.sub(.04, 3.52, -1.9, () => {
    rod('#dcae52', [0, .2, 0], [0, 3, 0], .016); lathe('#dcae52', [[0, -.1], [.06, 0], [.05, .1], [.12, .16], [.03, .24], [0, .26]], 0, 0, 0); torus('#dcae52', 0, .02, 0, .52, .02, {rx: Math.PI / 2});
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8, x = Math.cos(a) * .52, z = Math.sin(a) * .52; rod('#dcae52', [0, .06, 0], [x, .02, z], .013); cyl('#fffaf2', x, .1, z, .02, .02, .13); d.bulb('#ffe9ae', x, .2, z, .032, 1.8); ball('#dff0f4', x, -.07, z, .025, .05, .025); ball('#dff0f4', x * .55, -.12, z * .55, .024, .05, .024); }
  }); d.halo('#ffdf9a', .04, 3.62, -1.7, 2.4, 1.5, .4);
  // Kalp balon demetleri
  const heart = [[0, -.2], [-.2, .0], [-.21, .14], [-.12, .21], [0, .12], [.12, .21], [.21, .14], [.2, .0]];
  for (const [i, [x, y, c, s]] of [[-1.85, 2.72, '#e4485c', 1.2], [-2.2, 2.35, '#f7a9b5', 1], [-1.62, 2.28, '#fff2ea', .9], [1.95, 2.75, '#e4485c', 1.2], [2.3, 2.38, '#fff2ea', 1], [1.72, 2.3, '#f7a9b5', .9]].entries()) {
    const g = d.sub(x, y, -2.35, () => { card(paint('dugun-heart' + c, .6, .6, 240, P => { P.at(0, .32, 1.15, () => { P.poly(heart, c, {smooth: true}); P.ell(-.1, .1, .04, .03, '#ffffffcc', {ink: 0}); }); P.poly([[-.025, .05], [.025, .05], [0, .1]], c, {lw: .008}); }), 0, -.3, 0, .6 * s, .6 * s); rod('#c9a27a', [0, -.26, 0], [(x < 0 ? -1.95 : 2.05) - x, -1.55, .1], .005); }); d.tick(t => { g.position.y = y + Math.sin(t * .9 + i * 1.3) * .035; g.rotation.z = Math.sin(t * .7 + i) * .05; });
  }
  // Misafir masaları
  for (const s of [-1, 1]) {
    const x = s * 2.1, z = -1.75, h = roundTable(d, x, z, {r: .55, h: .76, cloth: '#fffaf2', drop: .72}); const band = d.mesh(new d.T.CylinderGeometry(.585, .6, .12, 48, 1, true), '#f3b9bb', x, h - .3, z, null, {side: 1}); band.scale.setScalar(1.02);
    lathe('#dcae52', [[.09, 0], [.03, .05], [.025, .34], [.08, .4], [0, .41]], x, h, z); card(bouquet(s > 0 ? 1 : 2), x, h + .3, z + .04, .66, .53);
    for (const k of [-1, 1]) cardOn(d, 'dugun-chair', .5, 1.1, 220, P => { P.rect(0, .02, .4, .5, '#fffaf2', {r: .03}); P.rect(0, .5, .4, .56, '#fffaf2', {r: .1}); P.rect(0, .62, .42, .12, '#e98797', {lw: .01}); P.poly([[0, .68], [-.15, .8], [-.17, .6], [0, .68], [.15, .8], [.17, .6]], '#e98797', {lw: .01}); P.ell(0, .69, .035, .04, '#d0687a', {lw: .009}); }, x + k * .56, 0, z - .42);
  }
}, {lit: [1.3, 1.22, 1.13], shade: [.86, .76, .8]});
