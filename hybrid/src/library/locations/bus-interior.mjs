import {INK, TAU, ground, paint, place} from './kit3.mjs';

export default place('bus-interior', d => {
  const {box, cyl, soft, rod, ball, tube, card, torus} = d;
  const Z = -2.35, W = 7.2;
  // Camların arkasında akan şehir (dikişsiz tekrar)
  const city = paint('bus-city', 8, 2.4, 150, P => {
    P.rect(0, 0, 8, 2.4, P.vgrad(2.4, .4, '#8fcbe0', '#dcefe4'), {ink: 0});
    for (const [x, y, s] of [[-3, 1.9, .3], [-.6, 2.1, .24], [2.2, 1.95, .32]]) for (const [a, b, k] of [[-.8, 0, .4], [0, .2, .6], [.8, 0, .4]]) P.ell(x + a * s, y + b * s, s * k * 1.5, s * k, '#ffffff', {ink: 0});
    for (let i = 0; i < 9; i++) P.rect(-3.6 + i * .9, .3, .86, .7 + (i * 7 % 5) * .16, ['#b4c6ca', '#a7bbc2'][i % 2], {ink: 0});
    const cols = ['#e9a56a', '#d9736a', '#f0cf86', '#7fb0a6', '#c98f8a', '#9fb4c9', '#e6bd8a', '#c7805a'];
    for (let i = 0; i < 8; i++) { const x = -3.5 + i, h = 1.05 + (i * 5 % 4) * .22; P.rect(x, .3, .94, h, cols[i]); P.rect(x, .3 + h - .02, 1.0, .07, '#8a5a48', {lw: .01}); for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) if (.72 + j * .3 < h + .1) P.rect(x - .28 + k * .28, .68 + j * .3, .15, .19, '#eaf4ee', {lw: .008}); P.poly([[x - .44, .62], [x + .44, .62], [x + .5, .5], [x - .5, .5]], i % 2 ? '#c9402f' : '#3f8a7c', {lw: .009}); }
    P.rect(0, 0, 8, .32, '#8b8f94', {ink: 0}); P.rect(0, .3, 8, .05, '#d8d2c4', {lw: .009});
    for (const x of [-2.6, .4, 3.0]) { P.line([[x, .3], [x, .78]], '#6b4630', .06); P.ell(x, .98, .28, .3, '#7fae6a'); P.ell(x - .08, 1.06, .1, .1, '#a4cb86', {ink: 0}); }
    for (const [x, c] of [[-1.3, '#e0b030'], [1.7, '#4a86b8']]) { P.poly([[x - .4, .12], [x - .4, .3], [x - .24, .34], [x - .14, .48], [x + .16, .48], [x + .28, .34], [x + .42, .28], [x + .42, .12]], c, {lw: .012}); P.rect(x, .33, .22, .11, '#e6f3f2', {lw: .008}); for (const s of [-.23, .24]) P.ell(x + s, .11, .08, .08, '#2b2a30', {lw: .01}); }
  });
  city.repeat.set(.9, 1); d.view(city, 0, .78, Z - .7, 8.6, 2.5, {gain: 1.02}); d.tick(t => { city.offset.x = (t * .11) % 1; });

  // Otobüs yan duvarı: üç büyük pencere boşluklu tek parça, altta koltuk hizası kaplaması
  const wins = [-2.42, -.82, .82, 2.42];
  const wall = paint('bus-wall', W, 3.5, 230, P => {
    P.plaster('#e6e1d0'); P.rect(0, 0, W, 1.02, '#4f7f94', {ink: 0}); P.speck(900, ['#6f9fb2', '#3d687c'], .008, .02, [-W / 2, 0, W / 2, 1.0]); P.rect(0, 1.0, W, .06, '#c9ced0', {lw: .01});
    for (const x of wins) { P.g.save(); P.g.globalCompositeOperation = 'destination-out'; P.rect(x, 1.2, 1.44, 1.22, '#000', {r: .16, ink: 0}); P.g.restore(); P.rect(x, 1.2, 1.44, 1.22, null, {r: .16, ink: '#2b2d35', lw: .075}); P.rect(x, 1.2, 1.44, 1.22, null, {r: .16, ink: '#59606a', lw: .03}); P.line([[x - .7, 2.02], [x + .7, 2.02]], '#2b2d35', .04); P.rect(x + .2, 1.98, .16, .06, '#c9ced0', {lw: .008}); P.poly([[x - .6, 1.3], [x - .1, 1.95], [x + .06, 1.95], [x - .44, 1.3]], '#ffffff99', {ink: 0}); }
    // Üst bant: hat haritası ve reklam panoları
    P.rect(0, 2.56, W, .72, '#f3eddc', {lw: .012});
    P.rect(-.95, 2.64, 1.5, .5, '#fffaf0', {r: .04, lw: .012}); P.line([[-1.58, 2.86], [-.32, 2.86]], '#d8402f', .045); for (let i = 0; i < 6; i++) { P.ell(-1.55 + i * .245, 2.86, .036, .036, '#fffaf0', {lw: .014}); P.at(-1.55 + i * .245, 2.93, 1, () => P.line([[0, 0], [.1, .1]], '#6a6a70', .014)); P.line([[-1.6 + i * .245, 2.77], [-1.5 + i * .245, 2.77]], '#6a6a70', .014); } P.ell(-.81, 2.86, .055, .055, '#f2b632', {lw: .014});
    P.rect(.95, 2.64, 1.5, .5, '#f2b632', {r: .04, lw: .012}); P.ell(.5, 2.88, .16, .16, '#fff6dc', {lw: .012}); P.ell(.5, 2.88, .09, .09, '#7a3a22', {lw: .009}); P.text('ÇAY MOLASI', 1.18, 2.92, .15, '#7a2a20'); P.text('her durakta!', 1.18, 2.75, .12, '#7a2a20', {weight: 700});
    P.rect(2.65, 2.64, 1.2, .5, '#7fc0b4', {r: .04, lw: .012}); P.rect(-2.65, 2.64, 1.2, .5, '#e98a6a', {r: .04, lw: .012});
  });
  const w = card(wall, 0, 0, Z, W, 3.5, {shadow: false}); w.castShadow = false;
  // Tavan: ışık şeritli; önü açık kesit alın paneli kadrajın üstünü kapatır
  soft('#efe9da', 0, 3.42, Z + .8, 10, .12, 1.75, .03).castShadow = false; for (const x of [-2.3, 0, 2.3]) { d.lit(new d.T.BoxGeometry(1.8, .03, .22), '#fff6da', x, 3.345, Z + 1.0, 1.35); }
  box('#d8573f', 0, 5.4, -.75, 14, 3.9, .1).castShadow = false; box('#f3eddc', 0, 3.62, -.72, 14, .16, .12).castShadow = false; box('#f3eddc', 0, 4.25, -.71, 14, .1, .1).castShadow = false;
  for (const s of [-1, 1]) { box('#d9d3c2', s * 3.6, 2, -1.2, .12, 4, 2.6).castShadow = false; box('#d8573f', s * 5.4, 2.5, -.75, 3.6, 5, .1).castShadow = false; }
  // LED durak tabelası
  soft('#24262d', .05, 3.18, -1.2, 1.5, .25, .08, .03);
  const led = paint('bus-led', 3, .2, 260, P => { P.fill('#1a1512'); P.text('SONRAKİ DURAK: ÇARŞI  •  42', 0, .05, .15, '#ffb02e', {weight: 700}); }); led.repeat.set(.5, 1); d.view(led, .05, 3.085, -1.15, 1.42, .185, {gain: 1.25}); d.tick(t => { led.offset.x = (t * .12) % 1; });

  d.floor(ground('bus', 1, 260, P => { P.fill('#6d7278'); P.speck(420, ['#8d949a', '#565b61', '#a9a48c'], .006, .016); for (let i = 0; i < 10; i++) P.line([[-.45 + i * .1, 0], [-.45 + i * .1, 1]], '#50555c', .014); }), {});
  for (const z of [-.95, 1.3]) d.decal(paint('bus-edge', 4, .12, 120, P => { P.fill('#f2c230'); P.line([[-2, .02], [2, .02]], INK, .016); P.line([[-2, .1], [2, .1]], INK, .016); }), 0, z, 9, .1);

  // Yandan koltuklar: desenli kumaş, tutamaklı arkalık
  const fabric = paint('bus-fabric', .5, .5, 200, P => { P.fill('#d8573f'); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = -.19 + i * .125, y = .06 + j * .125; if ((i + j) % 2) P.ell(x, y, .032, .032, '#f2b632', {ink: 0}); else P.rect(x, y - .03, .05, .05, '#8f2f2a', {ink: 0}); } });
  const seat = x => d.sub(x, 0, -1.78, () => {
    const cushion = soft('#ffffff', .06, .5, 0, .56, .15, .74, .06), back = soft('#ffffff', -.24, .92, 0, .15, .8, .74, .06); for (const m of [cushion, back]) m.material = d.material('#ffffff', fabric); back.rotation.z = .12;
    soft('#3d4650', .04, .4, 0, .54, .06, .7, .02); soft('#3d4650', -.35, .92, 0, .05, .78, .7, .02).rotation.z = .12; rod('#3d4650', [0, 0, .2], [0, .4, .2], .035); rod('#3d4650', [0, 0, -.2], [0, .4, -.2], .035); soft('#3d4650', .02, .03, 0, .42, .06, .56, .02);
    tube('#f2c230', [[-.33, 1.24, .3], [-.36, 1.42, .28], [-.36, 1.45, 0], [-.36, 1.42, -.28], [-.33, 1.24, -.3]], .024);
  });
  for (const x of [-2.55, -1.62, .02, 1.05, 2.0]) seat(x);
  // Sarı direkler, tavan borusu ve sallanan tutamaklar
  const y0 = 2.72; rod('#f2c230', [-4, y0, -1.28], [4, y0, -1.28], .034); for (const x of [-2.2, -.42, .56, 2.35]) { rod('#f2c230', [x, 0, -1.28], [x, 3.36, -1.28], .032); cyl('#c9a020', x, .03, -1.28, .06, .07, .06); }
  for (const [i, x] of [-1.72, -1.3, -.86, .06, .92, 1.34, 1.78].entries()) {
    const g = d.sub(x, y0, -1.28, () => { torus('#2f333c', 0, 0, 0, .048, .016, {ry: Math.PI / 2}); soft('#2f333c', 0, -.17, 0, .045, .28, .022, .008); tube('#f6efdc', [[0, -.3, 0], [-.095, -.46, 0], [-.075, -.5, 0], [.075, -.5, 0], [.095, -.46, 0]], .02, true); });
    d.tick(t => { g.rotation.z = Math.sin(t * 2.1 + i * .35) * .16 + Math.sin(t * 5.3 + i) * .03; });
  }
  // Kırmızı DUR düğmesi ve bilet okuyucu
  for (const x of [-.42, .56]) { soft('#d8402f', x, 1.5, -1.22, .13, .2, .09, .03); d.bulb('#ffe9d0', x, 1.53, -1.165, .032, 1.1); }
  d.sub(.56, 1.95, -1.22, () => { soft('#3f8a9c', 0, 0, 0, .26, .36, .12, .04); d.view(paint('bus-reader', .2, .24, 300, P => { P.fill('#d8f2dc'); P.line([[-.05, .12], [-.015, .07], [.06, .17]], '#2f9a58', .024); }), 0, -.08, .065, .19, .2, {gain: 1.1}); });
}, {sun: [-2.2, 3.4, 5.4], shade: [.82, .8, .88]});
