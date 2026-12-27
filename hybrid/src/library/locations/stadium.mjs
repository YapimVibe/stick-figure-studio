import {INK, TAU, ground, paint, person, place, rep, vista} from './kit3.mjs';

export default place('stadium', d => {
  const {box, cyl, soft, rod, ball, lathe, tube, card, torus} = d;
  vista(d, 'stad', P => { P.rect(0, -4, 22, 17, P.vgrad(2, 10, '#5f86b8', '#35538f', '#22315f'), {ink: 0}); for (let i = 0; i < 40; i++) P.ell(P.U(-9, 9), P.U(7, 12), .02, .02, '#fff6d8', {ink: 0}); P.glow(-4.6, 7.2, 4, '220,236,255', .5); P.glow(4.6, 7.2, 4, '220,236,255', .5); });
  // Tribün: her sıra ayrı kart, Meksika dalgasıyla kalkıp iner
  const shirts = [['#d8402f', '#f6f0e2', '#d8402f', '#f2c14e'], ['#f2c14e', '#2f5fa8', '#f2c14e', '#f6f0e2']], hair = ['#2b211f', '#5a3a22', '#c98b35', '#3a2a3a', '#8a8d94'];
  const row = k => paint('stad-row' + k, 6, .95, 140, P => { for (let i = 0; i < 17; i++) { const x = -2.82 + i * .353, side = k < 3 ? 0 : 1; person(P, x, .02 + P.U(0, .05), P.U(.6, .68), {shirt: P.pick(shirts[side]), skin: P.pick(['#f7f1ea', '#f3dcc0', '#e2b48c']), hair: P.pick(hair), arms: P.r() > .62 ? P.U(.7, 1.3) : 0, lw: .014}); } for (const x of [-1.9, .85]) { const c = shirts[k < 3 ? 0 : 1]; P.rect(x, .48, .62, .1, c[0], {lw: .012}); for (let i = 0; i < 3; i++) P.rect(x - .2 + i * .2, .48, .08, .1, c[1], {ink: 0}); } });
  const maps = Array.from({length: 6}, (_, k) => row(k));
  for (let j = 0; j < 9; j++) { const y = .95 + j * .47, z = -6.1 - j * .42; box(j % 2 ? '#7d8796' : '#8f98a6', 0, y - .1, z, 17, .5, .42).castShadow = false; for (let b = -1; b <= 1; b++) { const m = card(maps[(j + b + 1) % 6], b * 5.65 + (j % 2) * .17, y + .1, z + .14, 5.7, .9, {shadow: false}); d.tick(t => { m.position.y = y + .1 + Math.max(0, Math.sin(t * 2.4 - (b * 2.1 + j * .22))) * .1 + Math.abs(Math.sin(t * 5 + j)) * .018; }); } }
  for (const x of [-2.75, 2.75]) box('#c3cad4', x, 2.7, -7.7, .3, 4.4, 3.6).rotation.x = 0; soft('#dfe4ea', 0, 5.6, -8.6, 20, .3, 4.4, .06).rotation.x = .16; for (const x of [-5, -1.9, 1.9, 5]) rod('#6d7888', [x, 4.2, -10], [x, 5.6, -7], .07);
  // Pankart ve bayraklar
  const banner = card(paint('stad-banner', 1.72, .7, 200, P => { P.poly([[-.83, .06], [-.4, .1], [0, .05], [.4, .1], [.83, .05], [.83, .62], [.4, .66], [0, .61], [-.4, .66], [-.83, .62]], '#fff6e2'); P.text('HAYDİ!', 0, .2, .37, '#d8402f', {ink: '#7a1f18', lw: .012}); }), -.02, .86, -5.72, 1.6, .65, {shadow: false}); d.tick(t => { banner.rotation.z = Math.sin(t * 1.6) * .015; });
  [['#d8402f', '#fff6e2', -.15, 3.0], ['#f2c14e', '#2f5fa8', 2.0, 2.7], ['#d8402f', '#f2c14e', -2.6, 3.0]].forEach(([a, b, x, y], i) => { const g = d.sub(x, y, -6.9, () => { rod('#8a5a38', [0, -.3, 0], [0, 1.3, 0], .022); card(paint('stad-flag' + i, 1.2, .8, 160, P => { for (let k = 0; k < 4; k++) P.poly([[-.56, .06 + k * .17], [-.2, .1 + k * .17], [.2, .03 + k * .17], [.56, .07 + k * .17], [.56, .24 + k * .17], [.2, .2 + k * .17], [-.2, .27 + k * .17], [-.56, .23 + k * .17]], k % 2 ? a : b, {lw: .012}); }), .58, .5, 0, 1.15, .77, {shadow: false}); }); d.tick(t => { g.rotation.z = Math.sin(t * 2 + i * 2) * .22; }); });
  // Skor tabelası: ortada, baş üstünde
  d.sub(.03, 0, -6.4, () => { for (const s of [-1, 1]) rod('#59636f', [s * .9, 3.2, -.2], [s * .9, 4.0, -.2], .05); soft('#232a36', 0, 4.35, 0, 2.7, 1.02, .2, .05); d.view(paint('stad-score', 2.5, .86, 200, P => { P.fill('#151a22'); P.text('EV', -.82, .6, .19, '#ffd45a'); P.text('MİSAFİR', .74, .6, .17, '#ffd45a'); P.text('2', -.82, .12, .46, '#ff6a4a'); P.text('1', .74, .12, .46, '#ff6a4a'); P.rect(0, .1, .66, .32, '#0c1016', {r: .03, ink: '#46505e', lw: .01}); P.text('89:59', 0, .18, .2, '#7af0a0'); P.text(':', 0, .5, .24, '#ffd45a'); }), 0, 3.92, .11, 2.5, .86, {gain: 1.2}); });
  // Projektör direkleri: parlayan lamba ızgaraları
  for (const s of [-1, 1]) d.sub(s * 2.55, 0, -5.5, () => { rod('#8a94a2', [0, 0, 0], [0, 4.2, 0], .075); rod('#8a94a2', [-.2, 0, 0], [0, 2.4, 0], .035); soft('#59636f', 0, 4.65, 0, 1.3, .95, .14, .03); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) d.bulb('#f4fbff', -.45 + i * .3, 4.36 + j * .29, .1, .105, 1.7); d.halo('#dff0ff', 0, 4.65, .3, 4, 3.6, .55); });

  // Reklam panoları (kurgusal, markasız)
  const ads = rep(paint('stad-ads', 8, .8, 130, P => { [['ÇAY', '#d8402f', '#fff6e2'], ['SİMİT', '#f2c14e', '#7a3a1c'], ['GAZOZ', '#2f8a80', '#fff6e2'], ['TERLİK', '#2f5fa8', '#ffe39a']].forEach(([w, a, b], i) => { P.rect(-3 + i * 2, .03, 1.94, .74, a, {lw: .02}); P.text(w, -3 + i * 2, .21, .44, b); }); }), 2, 1); const ad = d.wall(ads, 0, 0, -4.6, 16, .82); box('#3a4350', 0, .41, -4.68, 16, .84, .1);

  // Kale: direkler, üst direk baş hizasının üstünde, ip ağ
  const w = 2.0, H = 2.62, gz = -2.75, b = -1.05; for (const s of [-1, 1]) { rod('#ffffff', [s * w, 0, gz], [s * w, H, gz], .06); rod('#e4e9ec', [s * w, H, gz], [s * w * .97, H - .5, gz + b], .025); rod('#e4e9ec', [s * w * .97, H - .5, gz + b], [s * w * .97, 0, gz + b * 1.2], .025); } rod('#ffffff', [-w - .05, H, gz], [w + .05, H, gz], .06); rod('#e4e9ec', [-w * .97, .04, gz + b * 1.2], [w * .97, .04, gz + b * 1.2], .025);
  const net = (nx, ny) => { const m = paint('stad-net', .5, .5, 256, P => { P.g.clearRect(0, 0, 256, 256); for (const [a, c] of [[[[-.25, .25], [0, .5]], 0], [[[0, .5], [.25, .25]], 0], [[[.25, .25], [0, 0]], 0], [[[0, 0], [-.25, .25]], 0]]) P.line(a, '#ffffff', .03); }).clone(); m.repeat.set(nx, ny); m.needsUpdate = true; return m; };
  const back = card(net(17, 9), 0, 0, gz + b * 1.1, w * 1.94, H - .48, {shadow: false, lit: false}); back.rotation.x = .05; d.tick(t => { back.position.z = gz + b * 1.1 + Math.sin(t * 1.1) * .02; });
  const roof = new d.T.Mesh(new d.T.PlaneGeometry(w * 1.97, 1.18), new d.T.MeshBasicMaterial({map: net(17, 5), alphaTest: .5, side: d.T.DoubleSide})); roof.position.set(0, H - .25, gz + b / 2); roof.rotation.x = -Math.PI / 2 + .44; roof.layers.set(3); d.group.add(roof);

  // Çizgili çim, kale çizgisi, ceza sahası, penaltı noktası
  const grass = (k, c) => ground('stad' + k, 2, 170, P => { P.fill(c); for (let i = 0; i < 900; i++) { const x = P.U(-1, 1), y = P.U(0, 1.95); P.line([[x, y], [x + P.U(-.015, .015), y + .05]], P.pick(['#8fce6a', '#4f9a44', '#6db858']), .008); } });
  for (let i = 0; i < 9; i++) d.floor((() => { const m = grass(i % 2, i % 2 ? '#5fae4e' : '#73c05c').clone(); m.repeat.set(9, .8); m.needsUpdate = true; return m; })(), {w: 18, dep: 1.6, z: -5.2 + i * 1.6, y: 0});
  const chalk = (x, z, wd, dp) => { const m = box('#ffffff', x, .008, z, wd, .008, dp); m.castShadow = false; m.layers.set(3); };
  chalk(0, gz, 14, .1); chalk(0, -1.15, 5.6, .09); for (const s of [-1, 1]) chalk(s * 2.8, (gz - 1.15) / 2, .09, 1.65); chalk(0, 2.3, 9, .1);
  d.decal(paint('stad-spot', .4, .4, 120, P => P.ell(0, .2, .15, .15, '#ffffff', {ink: 0})), .03, .75, .4, .32);
  // Top: kale önünde, penaltıya hazır
  const football = paint('stad-ball', 2, 1, 220, P => { P.fill('#ffffff'); for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const x = -.85 + i * .4 + (j % 2) * .2, y = .16 + j * .34; P.poly(Array.from({length: 5}, (_, k) => [x + Math.cos(k * TAU / 5 + 1.57) * .085, y + Math.sin(k * TAU / 5 + 1.57) * .085]), '#22242e', {ink: 0}); for (let k = 0; k < 5; k++) P.line([[x + Math.cos(k * TAU / 5 + 1.57) * .085, y + Math.sin(k * TAU / 5 + 1.57) * .085], [x + Math.cos(k * TAU / 5 + 1.57) * .17, y + Math.sin(k * TAU / 5 + 1.57) * .17]], '#22242e', .012); } });
  const bl = d.mesh(new d.T.SphereGeometry(.2, 28, 18), '#ffffff', .06, .2, -1.45, football); d.tick(t => { bl.rotation.set(.4, Math.sin(t * .6) * .5, .2); });
  // Korner bayrağı ve su şişeleri
  for (const s of [-1, 1]) { rod('#fff6e2', [s * 2.5, 0, -2.6], [s * 2.5, 1.35, -2.6], .022); const f = card(paint('stad-corner', .5, .4, 180, P => P.poly([[-.22, .36], [.22, .2], [-.22, .04]], '#f0643c')), s * 2.5 + .2, 1.0, -2.6, .42, .34); d.tick(t => { f.rotation.y = Math.sin(t * 3 + s) * .4; }); }
}, {sun: [-3, 7, 4.4], lit: [1.3, 1.3, 1.26], shade: [.68, .76, .92], bounce: [.03, .05, .05]});
