import {INK, TAU, cardOn, ground, paint, place, vista} from './kit3.mjs';
import {clothesline} from './balcony.mjs';

export default place('rooftop', d => {
  const {box, cyl, soft, rod, ball, lathe, tube, card, torus} = d;
  // Gün batımı: güneş, alçak bulutlar ve aşağıda kalan çatılar denizi
  vista(d, 'cati', P => {
    P.rect(0, -4, 22, 17, P.vgrad(1.4, 8.6, '#ffd58a', '#f79a6c', '#c9708a', '#6a5a94'), {ink: 0}); P.glow(-.1, 3.2, 4.2, '255,236,170', .9); P.ell(-.1, 3.25, .95, .95, '#fff0b8', {ink: 0});
    for (const [x, y, w] of [[-4, 4.9, 2.6], [3.6, 5.3, 3.1], [1.2, 4.15, 1.8], [-2.2, 6.0, 1.9], [5.6, 3.9, 2]]) { P.ell(x, y, w, .13, '#ffe3b0cc', {ink: 0}); P.ell(x + .4, y + .12, w * .6, .13, '#ffc9a0cc', {ink: 0}); }
    for (let row = 0; row < 3; row++) { const col = ['#b8708a', '#8f5a82', '#5f4672'][row], base = [2.6, 2.0, 1.3][row]; for (let i = 0; i < 24; i++) { const x = -10.6 + i * .92 + row * .3, h = P.U(.1, 1.3 - row * .25) + ((i * 7 + row) % 6 === 0 ? .9 : 0), w = P.U(.7, 1.0); P.rect(x, -4, w, 4 + base + h, col, {lw: .02, ink: '#3c2c4c'}); if (row > 0) for (let k = 0; k < 8; k++) if (P.r() > .4) P.rect(x + P.U(-.3, .3) * w, base + h - .35 - Math.floor(k / 2) * .34, .1, .14, '#ffdf8e', {ink: 0}); if ((i + row) % 4 === 0) { P.line([[x, base + h], [x, base + h + .5]], '#3c2c4c', .035); P.line([[x - .18, base + h + .36], [x + .18, base + h + .36]], '#3c2c4c', .025); } if ((i + row) % 5 === 2) { P.poly([[x - .28, base + h], [x - .28, base + h + .34], [x, base + h + .5], [x + .28, base + h + .34], [x + .28, base + h]], col, {lw: .02, ink: '#3c2c4c'}); } } }
  });
  // Komşu çatı ve kendi zeminimiz
  d.floor(ground('cati', 2, 200, P => { P.fill('#8b7d80'); P.speck(2600, ['#a59698', '#6f6268', '#c4b2a8', '#5e5359'], .008, .024); for (const x of [-.5, .5]) { P.rect(x - .02, 0, .1, 2, '#6b5f66', {ink: 0}); P.line([[x + .03, 0], [x + .03, 2]], '#4a4049', .012); } }), {dep: 11, z: 2});
  const br = paint('cati-brick', 2, 1, 200, P => P.tiles(0, 0, 2, 1, .25, .125, ['#b5654c', '#a85a45', '#c07256', '#9c5242'], '#6d4038', {brick: true, gap: .014})).clone(); br.repeat.set(5, .8); br.needsUpdate = true;
  box('#ffffff', 0, .4, -3.35, 10, .8, .24, br); soft('#dcc8ae', 0, .85, -3.35, 10.2, .12, .38, .03);
  const chim = br.clone(); chim.repeat.set(.45, 1.6); chim.needsUpdate = true;
  for (const s of [-1, 1]) { box('#a85a45', s * 4.4, .4, 0, .24, .8, 7); }

  // Güneş enerjisi: panel + yatay su tankı (teyzenin baş üstünde)
  d.sub(-1.28, 0, -2.75, () => {
    const leg = '#6d7680'; for (const s of [-1, 1]) { rod(leg, [s * .72, 0, -.3], [s * .72, 2.55, -.3], .035); rod(leg, [s * .72, 0, .55], [s * .72, 2.5, -.25], .03); rod(leg, [s * .72, .9, -.3], [s * .72, .95, .22], .025); }
    const pan = d.sub(0, 1.45, .2, () => { soft('#c9ced2', 0, 0, 0, 1.52, 1.85, .09, .02); d.wall(paint('cati-solar', 1.4, 1.72, 220, P => { P.rect(0, 0, 1.4, 1.72, P.vgrad(0, 1.72, '#233a66', '#3f6aa6'), {ink: 0}); for (let i = 0; i < 9; i++) P.line([[-.62 + i * .155, 0], [-.62 + i * .155, 1.72]], '#a9c4e0', .012); for (const y of [.57, 1.15]) P.line([[-.7, y], [.7, y]], '#a9c4e0', .016); P.poly([[-.7, .5], [.2, 1.72], [.55, 1.72], [-.7, .05]], '#ffd9a055', {ink: 0}); }), 0, -.86, .05, 1.4, 1.72); }); pan.rotation.x = -.42;
    const tank = cyl('#e9e2d4', 0, 2.78, -.28, .3, .3, 1.75, 32); tank.rotation.z = Math.PI / 2; for (const x of [-.6, 0, .6]) { torus('#a9b0b4', x, 2.78, -.28, .305, .018, {ry: Math.PI / 2}); } for (const s of [-1, 1]) ball('#d8d0c0', s * .87, 2.78, -.28, .1, .29, .29); tube('#c9ced2', [[-.7, 2.5, -.2], [-.86, 2.2, -.1], [-.84, 1.2, .2], [-.8, .3, .6]], .022);
  });
  // Merdiven kulesi: kapı, üstünde anten ormanı (kralın arkasında)
  d.sub(1.42, 0, -2.75, () => {
    const pl = paint('cati-hut', 1.9, 2.55, 210, P => { P.plaster('#e2c39a'); P.speck(60, ['#c49a70'], .03, .1); P.rect(0, 0, 1.9, .3, '#b98a66', {ink: 0}); P.poly([[-.95, 2.55], [-.6, 2.55], [-.72, 2.1], [-.9, 1.9]], '#c99f76', {ink: 0}); P.rect(-.1, 0, 1.06, 2.06, '#6d4a3a'); P.rect(-.1, 0, .92, 1.98, '#4f8a86', {lw: .016}); for (const y of [.2, 1.08]) P.rect(-.1, y, .66, .7, '#5f9c97', {lw: .012}); P.ell(.24, .98, .04, .04, '#f2c14e'); P.rect(.68, 1.3, .22, .3, '#c9ced2', {lw: .012}); P.poly([[.68, 1.36], [.62, 1.45], [.68, 1.44], [.66, 1.54], [.74, 1.44], [.69, 1.45]], '#f2b632', {lw: .006}); });
    box('#d6b58c', 0, 1.27, -.3, 1.9, 2.54, .9); d.wall(pl, 0, 0, .16, 1.9, 2.55); soft('#b5553c', 0, 2.62, -.25, 2.16, .14, 1.24, .03);
    const lamp = d.bulb('#ffe9ae', -.1, 2.28, .26, .075, 1.7); d.halo('#ffd98a', -.1, 2.2, .3, 1.4, 1.2, .45);
    for (const [x, h, k] of [[-.72, 1.15, 0], [-.1, 1.5, 1], [.62, 1.2, 0]]) { rod('#4a505a', [x, 2.68, -.2], [x, 2.68 + h, -.2], .022); for (let i = 0; i < 5; i++) { const y = 2.68 + h - .08 - i * .11, w = .16 + i * .055; rod('#4a505a', [x - w, y, -.2], [x + w, y, -.2], .012); } }
    const dish = lathe('#e9e4d6', [[0, 0], [.18, .03], [.34, .1], [.4, .16]], .3, 3.0, .1); dish.rotation.set(1.2, 0, .45); rod('#4a505a', [.3, 2.68, 0], [.3, 3.0, .05], .03); rod('#4a505a', [.3, 3.0, .1], [.18, 3.2, .45], .013); ball('#d8573f', .18, 3.2, .45, .04);
  });
  // Baca + duman, bacada güvercinler: ortada
  d.sub(-.02, 0, -3.0, () => { box('#ffffff', 0, .85, 0, .52, 1.7, .5, chim); soft('#dcc8ae', 0, 1.73, 0, .68, .12, .64, .02); cyl('#b5553c', 0, 1.92, 0, .13, .15, .28); lathe('#8b9196', [[.05, 0], [.22, .02], [.02, .14], [0, .14]], 0, 2.14, 0); });
  const puff = paint('cati-puff', .7, .6, 180, P => { for (const [x, y, r] of [[-.14, .24, .17], [.1, .2, .16], [.02, .36, .19]]) P.ell(x, y, r, r, '#f6e3d6', {lw: .014, ink: '#8f6a72'}); for (const [x, y, r] of [[-.12, .25, .14], [.09, .22, .13], [.02, .35, .16]]) P.ell(x, y, r, r, '#f6e3d6', {ink: 0}); });
  for (let i = 0; i < 4; i++) { const m = card(puff, 0, 2.3, -3.0 - i * .02, .6, .5, {shadow: false}); d.tick(t => { const u = (t * .16 + i / 4) % 1; m.position.set(Math.sin(u * 5) * .1 + u * .35, 2.2 + u * 1.7, -3.0); m.scale.setScalar(.45 + u * 1.1); m.visible = u < .96; }); }
  const pigeon = paint('cati-pigeon', .5, .4, 320, P => { P.poly([[-.22, .14], [-.08, .22], [.06, .24], [.14, .14], [.06, .04], [-.08, .04]], '#8f9bb0', {smooth: true}); P.poly([[-.24, .16], [-.02, .19], [.04, .12], [-.1, .08]], '#6f7a92', {smooth: true, lw: .009}); P.ell(.12, .27, .065, .065, '#7a8aa6'); P.poly([[.18, .28], [.24, .26], [.18, .24]], '#f2a63a', {lw: .007}); P.ell(.14, .285, .014, .014, '#e4485c', {lw: .006}); P.line([[.0, .05], [.0, 0]], '#d8573f', .012); P.line([[.05, .05], [.05, 0]], '#d8573f', .012); P.rect(.1, .2, .09, .025, '#6aa88a', {ink: 0}); });
  for (const [i, [x, y, z, f]] of [[-.42, .91, -3.25, 1], [.52, .91, -3.25, -1], [.8, .91, -3.2, 1], [-2.3, .91, -3.25, 1]].entries()) { const m = card(pigeon, x, y, z, .42, .34); m.scale.x = f; d.tick(t => { const k = Math.max(0, Math.sin(t * 2.2 + i * 2)); m.position.y = y + (k > .9 ? (k - .9) * .5 : 0); }); }
  // Çamaşır ipi + klima fanı + çanak + havalandırma borusu
  clothesline(d, 'cati', 2.05, -2.05, -.62, .62, [['sock', -.34, '#f2c14e'], ['trunks', .08, '#fff6ea'], ['sock', .46, '#e4675a']]); rod('#6d4a3a', [-.64, 0, -2.05], [-.64, 2.2, -2.05], .03); rod('#6d4a3a', [.64, 0, -2.05], [.64, 2.2, -2.05], .03);
  d.sub(2.35, 0, -1.75, () => { soft('#d9d3c6', 0, .42, 0, .86, .68, .42, .03); torus('#59606a', -.1, .44, .22, .24, .018); for (const y of [.36, .52]) rod('#59606a', [-.33, y, .235], [.13, y, .235], .008); const fan = d.sub(-.1, .44, .2, () => { for (let i = 0; i < 4; i++) { const b = soft('#4a505a', Math.cos(i * TAU / 4) * .11, Math.sin(i * TAU / 4) * .11, 0, .2, .09, .02, .008); b.rotation.z = i * TAU / 4; } }); d.tick(t => { fan.rotation.z = t * 9; }); for (const s of [-1, 1]) soft('#59606a', s * .32, .05, 0, .1, .1, .4, .01); });
  d.sub(-2.35, 0, -1.7, () => { cyl('#a9b0b4', 0, .32, 0, .1, .12, .64); tube('#a9b0b4', [[0, .6, 0], [0, .82, .02], [.1, .92, .06], [.24, .84, .1]], .1); });
  // Işık zinciri: baş üstünden geçer
  for (let i = 0; i < 17; i++) { const u = i / 16, x = -3 + u * 6, y = 3.5 - Math.sin(u * Math.PI * 2 % Math.PI) * .32; d.bulb(['#ffe39a', '#ff9d6a', '#ffe39a', '#8fd8d0'][i % 4], x, y - .06, -1.95, .042, 1.7); }
  tube('#3a3038', Array.from({length: 33}, (_, i) => { const u = i / 32; return [-3 + u * 6, 3.5 - Math.sin(u * Math.PI * 2 % Math.PI) * .32, -1.95]; }), .009);
}, {sun: [-3.0, 4.6, 5.2], lit: [1.42, 1.16, 1.0], shade: [.86, .64, .78]});
