import {INK, TAU, cardOn, cloudShape, ground, paint, pineShape, place, vista} from './kit3.mjs';

/** Karlı zirve: kaya gövdesi, zikzak kar örtüsü, gölge yüzü. */
function peak(P, x, base, w, h, rock, shade) {
  const L = [x - w / 2, base], R = [x + w / 2, base], T = [x, base + h]; P.poly([L, [x - w * .27, base + h * .5], [x - w * .1, base + h * .8], T, [x + w * .13, base + h * .72], [x + w * .3, base + h * .4], R], rock, {lw: .03});
  P.poly([T, [x + w * .13, base + h * .72], [x + w * .3, base + h * .4], R, [x + w * .12, base], [x + w * .05, base + h * .45], [x - w * .02, base + h * .7]], shade, {ink: 0});
  P.poly([T, [x + w * .13, base + h * .72], [x + w * .2, base + h * .58], [x + w * .11, base + h * .62], [x + w * .07, base + h * .46], [x, base + h * .62], [x - w * .06, base + h * .45], [x - w * .12, base + h * .6], [x - w * .22, base + h * .52], [x - w * .15, base + h * .7], [x - w * .1, base + h * .8]], '#ffffff', {lw: .024});
  P.poly([T, [x + w * .13, base + h * .72], [x + w * .2, base + h * .58], [x + w * .11, base + h * .62], [x + w * .05, base + h * .75]], '#cfe0f2', {ink: 0});
}

export default place('mountain-snow', d => {
  const {box, cyl, soft, rod, ball, lathe, tube, card, torus} = d;
  vista(d, 'kar', P => {
    P.rect(0, -4, 22, 17, P.vgrad(2, 9, '#e6f2f8', '#9fd0ea', '#4f9fd6'), {ink: 0}); cloudShape(P, -4.6, 6.6, .9); cloudShape(P, 3.0, 6.9, .8); cloudShape(P, 8, 5.4, 1.1);
    peak(P, -5.6, 1.2, 6, 4.6, '#8fa9c6', '#7893b4'); peak(P, 5.2, 1.2, 6.4, 4.9, '#8fa9c6', '#7893b4'); peak(P, 1.6, 1.0, 5.4, 4.2, '#7f9bbd', '#6685aa'); peak(P, -1.7, .8, 5.6, 5.4, '#6f8db3', '#58779f');
    P.poly([[-11, -4], [-11, 2.0], [-7, 2.6], [-3, 1.7], [1, 2.2], [5, 1.6], [9, 2.4], [11, 2], [11, -4]], '#e9f3fa', {smooth: true, lw: .022, ink: '#7f9cbc'}); for (let i = 0; i < 30; i++) { const x = -9.6 + i * .68, y = 1.5 + .3 * Math.sin(i * 1.9); pineShape(P, x, y, P.U(.8, 1.35), ['#4f7f86', '#5c8d90'][i % 2], {snow: '#ffffff', lw: .014, ink: '#2f4f5c'}); }
    P.poly([[-11, -4], [-11, .9], [-6, 1.4], [-1, .7], [4, 1.3], [11, .8], [11, -4]], '#f6fafd', {smooth: true, ink: 0}); P.line([[-1.6, 1.1], [-.9, .6], [-1.4, .1], [-.5, -.4]], '#c9dcec', .03, {smooth: true}); P.line([[-1.4, 1.1], [-.7, .6], [-1.2, .1], [-.3, -.4]], '#c9dcec', .03, {smooth: true});
  });
  d.floor(ground('kar', 3, 150, P => { P.fill('#eaf2f9'); for (let i = 0; i < 16; i++) P.glow(P.U(-1.2, 1.2), P.U(.3, 2.7), P.U(.2, .45), '190,212,234', .4, 1.7); P.speck(420, ['#ffffff', '#bcd3e8'], .008, .022); }), {dep: 20, z: -1, w: 26});
  for (const [x, z, a, b] of [[-3.4, -4.2, 2.2, .55], [3.4, -4.4, 2.4, .6], [0, -5.2, 3, .5], [-2.4, -2.6, .75, .2], [2.6, -1.7, .6, .17]]) ball('#f8fcff', x, 0, z, a, b, 1.0);

  // Dağ evi: kralın arkasında, ışıklı penceresi ve kar yüklü çatısı baş üstünde
  d.sub(1.62, 0, -3.7, () => {
    const logs = paint('kar-logs', 2.8, 2.0, 200, P => { P.fill('#8a5636'); for (let j = 0; j < 9; j++) { P.rect(0, j * .225, 2.8, .225, ['#a3683f', '#96603a', '#ae7246'][j % 3], {lw: .014}); for (let k = 0; k < 3; k++) { const x = P.U(-1.3, .8); P.line([[x, .06 + j * .225], [x + .5, .06 + j * .225]], '#6d4026', .008); } P.ell(-1.32, .11 + j * .225, .09, .1, '#d9a670', {lw: .012}); P.ell(1.32, .11 + j * .225, .09, .1, '#d9a670', {lw: .012}); }
      P.rect(-.62, .0, .76, 1.5, '#5a3522'); P.rect(-.62, 0, .64, 1.42, '#b8433a', {lw: .012}); P.ell(-.42, .7, .035, .035, '#f2c14e', {lw: .009}); P.ell(-.62, 1.08, .15, .15, '#4f8a52', {lw: .012}); P.ell(-.62, 1.08, .08, .08, '#b8433a', {lw: .01}); P.poly([[-.62, .98], [-.7, .88], [-.54, .88]], '#e4485c', {lw: .008}); P.rect(.58, .72, .92, .82, '#fff6e2'); P.rect(.58, .78, .8, .7, '#ffd672', {lw: .014}); P.glow(.58, 1.1, .45, '255,246,200', .9); P.line([[.58, .78], [.58, 1.48]], '#fff6e2', .04); P.line([[.18, 1.13], [.98, 1.13]], '#fff6e2', .04); P.poly([[.1, .74], [.1, .84], [.3, .88], [.6, .82], [.85, .9], [1.06, .83], [1.06, .74]], '#ffffff', {smooth: false, lw: .012}); });
    box('#8a5636', 0, 1.0, -.6, 2.8, 2.0, 1.15); d.wall(logs, 0, 0, .0, 2.8, 2.0); d.slab('#a3683f', [[-1.4, 0], [0, 1.15], [1.4, 0]], 0, 2.0, -.06, .1); torus('#fff6e2', 0, 2.42, .02, .17, .03); d.lit(new d.T.CircleGeometry(.16, 24), '#ffd672', 0, 2.42, .01, 1.15);
    for (const s of [-1, 1]) { const r = soft('#ffffff', s * .82, 2.72, -.42, 2.12, .3, 1.75, .13); r.rotation.z = -s * .69; const u = soft('#7a4a30', s * .86, 2.52, -.42, 2.06, .08, 1.6, .02); u.rotation.z = -s * .69; }
    for (let i = 0; i < 9; i++) { const s = i < 5 ? -1 : 1, k = (i % 5) * .3 + .35, m = d.mesh(new d.T.ConeGeometry(.035, .2 + (i % 3) * .09, 8), '#cfe8f8', s * k * 1.05, 3.02 - k * .84 - .17, .46); m.rotation.x = Math.PI; }
    box('#a85a45', .82, 3.0, -.8, .36, 1.1, .36); soft('#ffffff', .82, 3.6, -.8, .48, .16, .48, .07);
  });
  const puff = paint('kar-puff', .6, .6, 160, P => P.ell(0, .3, .24, .22, '#f2f6fa', {ink: '#8fa6bd'})); for (let i = 0; i < 4; i++) { const m = card(puff, 2.44, 3.7, -4.4, .5, .5, {shadow: false}); d.tick(t => { const u = (t * .18 + i / 4) % 1; m.position.set(2.44 + Math.sin(u * 4) * .12 - u * .4, 3.6 + u * 1.5, -4.4); m.scale.setScalar(.4 + u * 1.2); m.visible = u < .95; }); }

  // Teleferik: baş üstünden geçen koltuklar
  tube('#3a434f', [[-8, 5.5, -5.2], [-3, 4.05, -5.0], [1.2, 4.35, -5.0], [8, 6.2, -5.4]], .022);
  const lineY = x => 4.12 + .045 * (x + 1.4) ** 2 - .02 * Math.max(0, x) ** 2 * .3;
  for (let i = 0; i < 3; i++) { const g = d.sub(0, 0, -4.98, () => { rod('#3a434f', [0, 0, 0], [0, -.62, 0], .022); soft('#d8402f', 0, -.98, -.08, .78, .34, .06, .03); soft('#d8402f', 0, -1.16, .1, .78, .07, .34, .03); for (const s of [-1, 1]) tube('#3a434f', [[0, -.6, 0], [s * .38, -.68, 0], [s * .41, -1.0, .1], [s * .38, -1.18, .2]], .02); }); d.tick(t => { const x = -4.5 + ((t * .22 + i * 3 + 2.6) % 9); g.position.x = x; g.position.y = lineY(x); g.rotation.z = Math.sin(t * 1.3 + i) * .05; }); }

  // Büyük çamlar: teyzenin arkasında
  const pine = k => paint('kar-pine' + k, 2.6, 4, 170, P => pineShape(P, 0, 0, 3.9, ['#3f7a68', '#4a8a70'][k], {snow: '#ffffff', lw: .018}));
  for (const [x, z, h, k] of [[-1.75, -3.3, 3.7, 0], [-2.9, -3.0, 3.2, 1], [-.72, -4.4, 3.2, 1], [3.3, -2.8, 2.9, 0], [-4.2, -4, 4, 0], [4.6, -3.8, 3.8, 1]]) card(pine(k), x, -.05, z, h * .65, h);

  // Kardan adam: oyuncuların arasında
  d.sub(.02, 0, -1.9, () => {
    ball('#ffffff', 0, .42, 0, .5, .46, .48); ball('#ffffff', 0, 1.02, 0, .37, .35, .36); ball('#ffffff', 0, 1.52, 0, .28, .27, .27); torus('#d8402f', 0, 1.3, 0, .235, .062, {rx: Math.PI / 2}); const sc = d.sub(.16, 1.28, .22, () => { soft('#d8402f', 0, -.2, 0, .13, .42, .05, .02); for (const y of [-.12, -.26]) soft('#fff6e2', 0, y, .012, .132, .05, .045, .01); }); d.tick(t => { sc.rotation.z = .12 + Math.sin(t * 1.9) * .1; });
    const n = d.mesh(new d.T.ConeGeometry(.05, .34, 14), '#ee7f2e', .02, 1.52, .4); n.rotation.x = Math.PI / 2; for (const s of [-1, 1]) ball(INK, s * .1, 1.61, .245, .032); for (let i = 0; i < 5; i++) { const a = -.6 + i * .3; ball(INK, Math.sin(a) * .15, 1.43 - Math.cos(a) * .035, .235, .017); } for (const y of [.9, 1.06, 1.2]) ball(INK, 0, y, .345, .03);
    cyl('#2b2d38', 0, 1.76, 0, .32, .32, .04, 32); cyl('#2b2d38', 0, 1.97, 0, .2, .21, .4, 32); cyl('#d8402f', 0, 1.82, 0, .213, .215, .08, 32); for (const s of [-1, 1]) { rod('#6d4430', [s * .33, 1.08, 0], [s * .72, 1.38, .05], .022); rod('#6d4430', [s * .58, 1.28, .03], [s * .62, 1.46, .05], .014); rod('#6d4430', [s * .6, 1.29, .03], [s * .76, 1.26, .05], .013); }
  });
  // Kara saplı kayaklar ve kızak
  d.sub(-2.0, 0, -1.7, () => { for (const [x, r, c] of [[-.12, .09, '#e4485c'], [.12, -.07, '#e4485c']]) { const s = d.sub(x, 0, 0, () => { soft(c, 0, .95, 0, .11, 1.9, .035, .015); soft(c, 0, 1.95, .05, .11, .2, .03, .012).rotation.x = .55; soft('#fff6e2', 0, .9, .022, .112, .3, .02, .008); }); s.rotation.z = r; } for (const x of [-.36, .38]) { rod('#3a434f', [x, 0, .1], [x * 1.1, 1.35, .05], .016); ball('#f2c14e', x * 1.1, 1.38, .05, .035); torus('#3a434f', x * 1.01, .15, .1, .07, .01, {rx: Math.PI / 2}); } });
  d.sub(1.98, 0, -1.55, () => { for (const s of [-1, 1]) tube('#d8402f', [[-.55, .05, s * .2], [.4, .05, s * .2], [.62, .14, s * .2], [.64, .32, s * .2], [.5, .36, s * .2]], .022); for (let i = 0; i < 4; i++) soft('#b47443', -.02, .24, -.18 + i * .12, 1.0, .035, .09, .012); for (const x of [-.35, .25]) for (const s of [-1, 1]) rod('#d8402f', [x, .05, s * .2], [x, .23, s * .17], .016); tube('#f2c14e', [[.55, .34, 0], [.8, .1, .1], [1.0, .03, .3]], .012); }, {ry: .45});
  cardOn(d, 'kar-sign', .9, 1.3, 220, P => { P.rect(0, 0, .09, 1.1, '#8a5636'); P.poly([[-.36, .66], [.26, .66], [.4, .8], [.26, .94], [-.36, .94]], '#b47443'); P.text('ZİRVE', -.05, .75, .15, '#fff6e2'); P.poly([[-.38, .92], [-.36, 1.0], [-.1, 1.03], [.2, 1.0], [.3, .92]], '#ffffff', {smooth: false, lw: .012}); P.ell(0, 1.12, .1, .05, '#ffffff'); }, .92, 0, -2.5);
  d.decal(paint('kar-tracks', 1, 4, 90, P => { for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1; P.ell(s * .16, .25 + i * .38, .07, .13, '#b9cfe4', {ink: '#93b0cc', lw: .012}); } }), -.35, 1.2, .8, 3.0, {ry: .5});
  // Kar yağışı: yalnız oyuncuların arkasında üç katman
  const flakes = paint('kar-flakes', 4, 4, 90, P => { for (let i = 0; i < 60; i++) P.ell(P.U(-1.95, 1.95), P.U(.05, 3.95), P.U(.02, .045), P.U(.02, .045), '#ffffff', {ink: 0}); });
  for (let i = 0; i < 3; i++) { const map = flakes.clone(); map.repeat.set(2.2, 1.6); map.needsUpdate = true; card(map, 0, 0, -.9 - i * 1.5, 10, 6.6, {lit: false, shadow: false}); d.tick(t => { map.offset.y = (t * (.09 - i * .015) + i * .31) % 1; map.offset.x = Math.sin(t * .4 + i) * .025 + i * .17; }); }
}, {sun: [-3.4, 6, 4.8], lit: [1.24, 1.25, 1.24], shade: [.72, .82, .98], bounce: [.03, .04, .06]});
