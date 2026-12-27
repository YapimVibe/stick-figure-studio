import {INK, TAU, cardOn, cloudShape, ground, paint, place, teaGlass, vista, woodChair} from './kit3.mjs';

export const garments = {
  shirt: (P, x, y, c) => { P.poly([[x - .2, y], [x - .32, y - .2], [x - .22, y - .26], [x - .17, y - .18], [x - .17, y - .6], [x + .17, y - .6], [x + .17, y - .18], [x + .22, y - .26], [x + .32, y - .2], [x + .2, y], [x + .07, y - .05], [x - .07, y - .05]], c); P.line([[x, y - .06], [x, y - .56]], INK, .008); for (const k of [.18, .3, .42]) P.ell(x + .025, y - k, .012, .012, INK, {ink: 0}); },
  sock: (P, x, y, c) => { P.poly([[x - .06, y], [x - .06, y - .2], [x - .15, y - .27], [x - .13, y - .34], [x, y - .33], [x + .06, y - .24], [x + .06, y]], c, {}); P.rect(x, y - .05, .12, .05, '#fff', {lw: .008}); P.poly([[x - .15, y - .27], [x - .13, y - .34], [x - .06, y - .335], [x - .08, y - .24]], '#fff', {lw: .008}); },
  trunks: (P, x, y, c) => { const q = [[x - .2, y], [x + .2, y], [x + .24, y - .36], [x + .04, y - .37], [x, y - .22], [x - .04, y - .37], [x - .24, y - .36]]; P.poly(q, c); for (const [a, b] of [[-.12, .12], [.1, .1], [-.13, .28], [.13, .27], [0, .15]]) P.ell(x + a, y - b, .03, .028, '#e4485c', {lw: .006}); P.rect(x, y - .05, .4, .05, '#fff', {lw: .008}); },
  towel: (P, x, y, c) => { P.rect(x, y - .62, .4, .62, c); for (const k of [.12, .24, .5]) P.rect(x, y - k, .4, .045, '#fff6e6', {ink: 0}); },
};
/** İp üzerinde sallanan çamaşırlar. */
export function clothesline(d, key, y, z, x0, x1, items) {
  d.tube('#efe6d2', [[x0, y + .06, z], [(x0 + x1) / 2, y - .02, z], [x1, y + .06, z]], .01);
  items.forEach(([kind, x, c], i) => {
    const m = d.card(paint(`${key}-${kind}${c}`, .7, .76, 260, P => { garments[kind](P, 0, .7, c); for (const s of kind === 'sock' ? [0] : [-.13, .13]) P.rect(s, .66, .03, .1, '#d9964e', {lw: .007}); }), x, y - .7, z + .015, .7, .76, {pivot: .7});
    d.tick(t => { m.rotation.z = Math.sin(t * 1.3 + x * 1.4) * .035; m.rotation.x = Math.sin(t * 1.7 + i) * .09; });
  });
}

/** Karşı apartman cephesi. */
function flats(P, w, h, wall, seed) {
  P.plaster(wall); const cols = 3, cw = w / cols, fh = 1.62;
  for (let j = 0; j < Math.floor(h / fh); j++) for (let i = 0; i < cols; i++) {
    const x = -w / 2 + (i + .5) * cw, y = j * fh, k = (i * 3 + j * 5 + seed) % 7;
    P.rect(x - .26, y + .42, .62, .92, '#fff5e2', {lw: .02}); P.rect(x - .26, y + .47, .52, .82, k % 3 ? '#8fb6c4' : '#ffd98a', {lw: .015}); P.line([[x - .26, y + .47], [x - .26, y + 1.29]], '#fff5e2', .03); if (k % 2) P.poly([[x - .52, y + 1.29], [x - .26, y + 1.29], [x - .44, y + .6], [x - .52, y + .5]], '#f6c9b0', {lw: .01});
    if (k % 3 === 0) { P.rect(x + .34, y + .95, .34, .24, '#eee8da', {lw: .014}); P.ell(x + .34, y + 1.07, .08, .08, '#c9c2b2', {lw: .012}); }
    if (k % 3 === 1) { P.ell(x + .38, y + .98, .17, .17, '#e6e2d6', {lw: .015}); P.line([[x + .38, y + .98], [x + .5, y + 1.1]], INK, .016); }
    P.rect(x, y + .02, cw * .94, .09, '#d9c4a4', {lw: .014}); for (let b = 0; b < 12; b++) P.line([[x - cw * .45 + b * cw * .082, y + .1], [x - cw * .45 + b * cw * .082, y + .46]], '#4b545c', .02); P.line([[x - cw * .47, y + .47], [x + cw * .47, y + .47]], '#4b545c', .04);
    if (k % 4 === 0) ['#e4675a', '#fff', '#5a9ab0', '#f2c14e'].forEach((c, q) => P.rect(x - .4 + q * .25, y + .16, .19, .3, c, {lw: .012})); if (k % 4 === 2) for (let q = 0; q < 6; q++) { P.ell(x - .4 + q * .16, y + .52, .1, .09, '#7ba565', {lw: .01}); P.ell(x - .4 + q * .16, y + .56, .04, .04, '#e4485c', {ink: 0}); }
  }
}

export default place('balcony', d => {
  const {box, cyl, soft, rod, ball, lathe, tube, card, torus} = d;
  vista(d, 'balkon', P => {
    P.rect(0, -4, 22, 17, P.vgrad(1, 9, '#fbe6bf', '#a9d5df', '#6fb4d2'), {ink: 0}); cloudShape(P, -1.2, 6.3, .95); cloudShape(P, 3.4, 5.2, .8); cloudShape(P, 7, 6.9, .9);
    P.ell(4.8, 2.0, 4.6, 1.5, '#a4bfa6', {ink: 0}); P.rect(2, -4, 22, 6.2, '#93b19a', {ink: 0});
    for (let i = 0; i < 26; i++) { const x = -5 + i * .56, y = P.U(1.1, 2.4), h = P.U(.7, 1.6); P.rect(x, y - 3, .58, 3 + h * .5, P.pick(['#e9b88a', '#e2a07c', '#f0d6a8', '#cfd4c0', '#d9907a']), {lw: .018}); P.poly([[x - .34, y + h * .5], [x, y + h * .5 + .22], [x + .34, y + h * .5]], '#b5553c', {lw: .018}); for (const k of [-.13, .13]) P.rect(x + k, y + h * .5 - .34, .13, .18, '#fff1c4', {lw: .012}); }
  });
  // Karşı apartmanlar: solda büyük, sağda sokağın öbür yanı
  d.wall(paint('balkon-flats', 5.2, 6.5, 130, P => flats(P, 5.2, 6.5, '#d98f62', 1)), -2.6, -1.3, -7, 5.4, 6.8); box('#b5553c', -2.6, 5.5, -7, 5.8, .24, .5);
  d.wall(paint('balkon-flats2', 4.0, 5, 130, P => flats(P, 4, 5, '#c9b98c', 4)), 3.7, -2.2, -8.6, 5.2, 6.2); box('#b5553c', 3.7, 4.05, -8.6, 5.6, .22, .5);
  for (const [x, y] of [[-3.7, 5.6], [-2.2, 5.6], [-1.0, 5.6]]) { rod('#5b616b', [x, y, -6.8], [x, y + .8, -6.8], .03); for (const k of [.45, .62, .78]) rod('#5b616b', [x - .3 + k * .15, y + k, -6.8], [x + .3 - k * .15, y + k, -6.8], .02); }

  d.floor(ground('balkon', 1.2, 240, P => P.tiles(0, 0, 1.2, 1.2, .3, .3, ['#c8744e', '#bd6a46', '#d18058', '#c26f4a'], '#7f4630', {gap: .012})), {dep: 9.2, z: 3.05});
  soft('#efe1c6', 0, .06, -1.62, 12, .18, .26, .03);
  // Ferforje korkuluk ve sardunyalı saksılıklar
  soft('#2f3a40', 0, 1.06, -1.62, 12, .07, .1, .025); soft('#2f3a40', 0, .24, -1.62, 12, .04, .05, .015);
  for (let i = 0; i < 41; i++) { const x = -3.6 + i * .18; if (i % 4 === 2) { const c = torus('#2f3a40', x, .64, -1.62, .068, .013); c.scale.y = 2.2; } else rod('#2f3a40', [x, .16, -1.62], [x, 1.04, -1.62], .014); }
  const geranium = k => paint('balkon-geranium' + k, 1.2, .75, 260, P => {
    for (let i = 0; i < 22; i++) P.ell(P.U(-.5, .5), P.U(.12, .42), .1, .075, P.pick(['#5e9a54', '#7ab368', '#4b8248']), {rot: P.U(0, 3), lw: .009});
    for (let i = 0; i < 9; i++) { const x = -.46 + i * .115, y = .42 + (i * 7 % 5) * .045, c = k ? ['#f28fa6', '#fff0ea'][i % 2] : ['#e23c4c', '#f0664e'][i % 2]; for (let q = 0; q < 6; q++) P.ell(x + Math.cos(q * TAU / 6) * .045, y + Math.sin(q * TAU / 6) * .042, .038, .036, c, {lw: .007}); P.ell(x, y, .028, .028, '#ffd96a', {ink: 0}); }
  });
  for (const [x, k] of [[-1.1, 0], [1.22, 1], [2.6, 0], [-2.5, 1]]) { soft('#b5553c', x, .9, -1.45, 1.05, .24, .24, .03); soft('#c96a4c', x, 1.03, -1.45, 1.1, .05, .28, .02); card(geranium(k), x, .97, -1.4, 1.16, .72); }

  // Çamaşır ipi: baş üstü bandı doldurur
  clothesline(d, 'balkon', 3.02, -1.75, -3.2, 3.2, [['towel', -2.5, '#5aa6b8'], ['shirt', -1.75, '#f2c14e'], ['sock', -1.27, '#e4675a'], ['trunks', -.78, '#fff6ea'], ['shirt', -.16, '#7fb8c4'], ['sock', .3, '#6a9a5a'], ['sock', .55, '#e4675a'], ['towel', 1.02, '#e98a5a'], ['shirt', 1.66, '#fff6ea'], ['trunks', 2.3, '#a9d6d0']]);
  // Çizgili tente
  const awn = card(paint('balkon-awn', 8, 1.2, 110, P => { for (let i = 0; i < 32; i++) { const x = -3.875 + i * .25, c = i % 2 ? '#fff3da' : '#3f8a7c'; P.rect(x, .16, .25, 1.04, c, {ink: 0}); P.ell(x, .17, .125, .14, c, {lw: .016}); P.rect(x, .17, .24, .4, c, {ink: 0}); } P.line([[-4, .3], [4, .3]], '#ffffff66', .02); }), 0, 3.42, -1.55, 8, 1.2); awn.rotation.x = -.35;
  // Kedi: korkulukta, iki oyuncunun arasında
  const tail = card(paint('balkon-tail', .4, .5, 260, P => P.pipe([[.05, .46], [.06, .28], [-.06, .16], [.04, .05]], '#e8943a', .06, {smooth: true})), .3, .62, -1.55, .4, .5, {pivot: .46}); d.tick(t => { tail.rotation.z = Math.sin(t * 2.1) * .22; });
  cardOn(d, 'balkon-cat', .7, .62, 320, P => {
    P.poly([[-.24, .02], [-.25, .2], [-.1, .32], [.12, .3], [.26, .16], [.27, .02]], '#e8943a', {smooth: true}); P.rect(0, .0, .5, .04, '#e8943a', {ink: 0}); for (const x of [.02, .1, .18]) P.line([[x, .28 - x * .3], [x + .02, .16]], '#b5622a', .02);
    P.poly([[-.28, .42], [-.3, .58], [-.2, .52]], '#e8943a'); P.poly([[-.04, .42], [-.02, .58], [-.12, .52]], '#e8943a'); P.ell(-.16, .38, .155, .14, '#e8943a'); P.ell(-.16, .33, .075, .05, '#fff3df', {ink: 0}); for (const s of [-1, 1]) { P.line([[-.16 + s * .035, .41], [-.16 + s * .07, .395], [-.16 + s * .1, .41]], INK, .013, {smooth: true}); P.line([[-.16 + s * .05, .34], [-.16 + s * .2, .35]], INK, .006); } P.poly([[-.18, .36], [-.14, .36], [-.16, .335]], '#d8573f', {lw: .006}); for (const x of [-.16, -.06]) P.ell(x, .03, .05, .035, '#fff3df', {lw: .01});
  }, .06, 1.09, -1.6);
  // Çanak anten, çay masası, sulama kabı
  d.sub(1.98, 1.1, -1.62, () => { rod('#5b616b', [0, 0, 0], [0, .42, 0], .03); const dish = lathe('#e9e4d6', [[0, 0], [.2, .03], [.36, .11], [.43, .17]], 0, .55, .02); dish.rotation.set(1.15, 0, -.5); rod('#5b616b', [0, .52, .05], [.12, .74, .4], .015); ball('#d8573f', .12, .74, .4, .045); });
  d.sub(-2.0, 0, -1.02, () => { cyl('#fff6e6', 0, .56, 0, .32, .32, .04, 36); cyl('#2f3a40', 0, .28, 0, .025, .025, .54); cyl('#2f3a40', 0, .02, 0, .2, .22, .03); cardOn(d, 'balkon-tea', .5, .3, 380, P => { teaGlass(P, -.12, 0, .22); P.ell(.1, .025, .11, .02, '#fff'); P.ell(.1, .055, .05, .03, '#d9964e', {lw: .007}); P.ell(.04, .05, .04, .03, '#d9964e', {lw: .007}); }, 0, .585, .05); });
  woodChair(d, -2.55, -1.1, {ry: 1.0, wood: '#3f8a7c', seat: '#f2c14e'});
  d.sub(2.05, 0, -.95, () => { lathe('#5aa6b8', [[0, 0], [.15, 0], [.16, .24], [.1, .27], [.1, .25], [0, .24]], 0, 0, 0); rod('#5aa6b8', [-.13, .08, 0], [-.34, .3, 0], .022); lathe('#5aa6b8', [[.02, 0], [.06, .05], [0, .05]], -.36, .31, 0).rotation.z = .8; torus('#5aa6b8', .13, .18, 0, .09, .016); });
}, {sun: [-3.4, 6.2, 4.2]});
