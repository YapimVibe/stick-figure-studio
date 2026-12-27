import {INK, TAU, bottle, ground, paint, place, shell} from './kit3.mjs';

export default place('bathroom', d => {
  const {box, cyl, soft, rod, lathe, card, tube, ball, torus} = d;
  shell(d, 'bath', P => {
    P.tiles(0, 0, 10, 5.4, .2, .2, (i, j) => j === 16 ? ((i % 2) ? '#f2a65a' : '#fbf4e4') : j < 16 ? ['#74bdb9', '#7cc4bf', '#6bb4b1', '#84c9c4'][Math.floor(P.r() * 4)] : ['#f4f1e6', '#efece0', '#f8f5ec'][Math.floor(P.r() * 3)], '#4f8f8f');
    // Buzlu cam pencere (sol üst) ve lavabo aynası (sağ)
    P.rect(1.02, 1.62, 1.12, 1.5, '#fbf6ea', {r: .56}); P.rect(1.02, 1.7, .96, 1.34, P.vgrad(1.7, 3, '#a9cfd4', '#e4f4f4'), {r: .48, lw: .012});
    P.clip(() => { P.g.beginPath(); P.g.roundRect(P.X(.54), P.Y(3.04), .96 * P.ppm, 1.34 * P.ppm, .48 * P.ppm); }, () => {
      P.poly([[.5, 1.9], [1.5, 3], [1.5, 2.72], [.5, 1.62]], '#ffffff88', {ink: 0}); P.poly([[.5, 2.2], [1.3, 3.08], [1.2, 3.08], [.5, 2.32]], '#ffffff88', {ink: 0});
      P.rect(.72, 1.7, .24, 1.0, '#8fbfc0', {ink: 0}); });
    // Havluluk
    P.rect(2.42, 2.42, 1.0, .05, '#d9a441');
  }, {side: '#8cc9c4', skirt: '#f4efe2'});
  d.floor(ground('bath', 1.2, 280, P => P.tiles(0, 0, 1.2, 1.2, .3, .3, (i, j) => (i + j) % 2 ? '#fbf5e8' : '#e88b6a', '#a9705d', {gap: .008})), {});

  // Küvet: ayaklı, köpüklü; duş perdesi ve süzgeç baş hizasının üstünde
  d.sub(-1.35, 0, -2.75, () => {
    soft('#fdfaf3', 0, .52, 0, 1.95, .56, .78, .2); soft('#ffffff', 0, .8, 0, 2.08, .09, .9, .045);
    for (const s of [-1, 1]) for (const z of [-.26, .3]) { ball('#d9a441', s * .74, .12, z, .09, .13, .09); }
    for (let i = 0; i < 22; i++) { const x = -.85 + (i % 11) * .17, z = i > 10 ? .16 : -.12; ball(i % 5 ? '#ffffff' : '#dff2f5', x, .9 + Math.sin(i * 2.4) * .05, z, .13 + (i % 3) * .03); }
  });
  const duck = d.sub(-.62, .96, -2.42, () => {
    ball('#ffcf33', 0, .06, 0, .15, .11, .12); ball('#ffcf33', .08, .2, 0, .085); ball('#f0842c', .17, .19, 0, .05, .025, .04); ball(INK, .12, .23, .068, .014); ball('#f2b81f', -.03, .1, .09, .07, .05, .04);
  });
  d.tick(t => { duck.position.y = .96 + Math.sin(t * 1.7) * .02; duck.rotation.z = Math.sin(t * 1.3) * .08; });
  const curtain = paint('bath-curtain', 1, 2.1, 260, P => {
    const pts = [[-.46, 2.06], [.46, 2.06], [.49, .06], [.36, .1], [.25, .03], [.1, .1], [-.05, .03], [-.2, .1], [-.34, .03], [-.49, .08]];
    P.poly(pts, '#fff6e2'); P.clipPoly(pts, () => {
      for (let j = 0; j < 8; j++) for (let i = 0; i < 5; i++) { const x = -.4 + i * .2 + (j % 2) * .1, y = .18 + j * .26; P.ell(x, y, .062, .06, ['#ef6f6c', '#3f9fb5', '#f2b134'][(i + j) % 3], {ink: 0}); P.ell(x, y, .022, .021, '#fff6e2', {ink: 0}); }
      for (let i = 0; i < 6; i++) P.line([[-.4 + i * .16, 2.05], [-.41 + i * .165, .05]], '#c9a98a88', .022);
    });
  });
  tube('#d9a441', [[-2.6, 3.02, -2.32], [-1.4, 3.02, -2.3], [-.36, 3.02, -2.32], [-.3, 3.02, -2.7], [-.3, 3.02, -3.45]], .024);
  for (let i = 0; i < 6; i++) torus('#d9a441', -2.42 + i * .16, 2.99, -2.31, .04, .008, {ry: Math.PI / 2});
  card(curtain, -2.04, .96, -2.32, .92, 2.04);
  tube('#d9a441', [[-1.02, .95, -3.42], [-1.02, 2.2, -3.42], [-1.02, 2.86, -3.38], [-1.02, 2.92, -3.1], [-1.02, 2.8, -2.95]], .03);
  lathe('#e5b352', [[.02, .12], [.06, .1], [.2, 0], [0, 0]], -1.02, 2.68, -2.95);
  for (const s of [-1, 1]) { ball('#e5b352', -1.02 + s * .13, 1.32, -3.36, .055); rod('#e5b352', [-1.02, 1.32, -3.4], [-1.02 + s * .13, 1.32, -3.38], .025); }
  const drops = paint('bath-drops', .5, 1.7, 220, P => { for (let i = 0; i < 26; i++) { const x = P.U(-.17, .17), y = P.U(.05, 1.6); P.line([[x, y], [x * .97, y + .09]], '#4fb0d8', .016); } });
  drops.repeat.set(1, 1); const rain = card(drops, -1.02, .98, -2.94, .5, 1.68, {shadow: false}); d.tick(t => { drops.offset.y = (t * 1.6) % 1; rain.visible = true; });

  // Alafranga tuvalet, duvara asılı rezervuar ve zincir: iki oyuncunun tam arasında
  d.sub(-.02, 0, -2.95, () => {
    lathe('#fffdf6', [[.17, 0], [.2, .04], [.13, .16], [.15, .28], [.27, .42], [.29, .47], [0, .47]], 0, 0, .12).scale.z = 1.18;
    const seat = torus('#b9713f', 0, .5, .14, .235, .045, {rx: Math.PI / 2}); seat.scale.y = 1.2;
    d.mesh(new d.T.CylinderGeometry(.27, .27, .045, 32), '#b9713f', 0, .84, -.2).rotation.x = Math.PI / 2 - .12;
    ball('#8fd0e6', 0, .47, .14, .19, .01, .23);
  });
  soft('#fffdf6', -.02, 2.52, -3.32, .74, .42, .28, .05); soft('#ffffff', -.02, 2.75, -3.32, .8, .06, .33, .03); rod('#d9a441', [-.02, .55, -3.4], [-.02, 2.32, -3.4], .036);
  const chain = d.sub(.28, 2.5, -3.14, () => { rod('#8b6a35', [0, 0, 0], [0, -.72, 0], .009); lathe('#c8573e', [[0, 0], [.045, .02], [.03, .1], [.045, .17], [.0, .19]], 0, -.9, 0); });
  d.tick(t => { chain.rotation.z = Math.sin(t * 1.5) * .06; });
  // Tuvalet kâğıdı ve fırça
  cyl('#fffdf6', .44, 1.02, -3.36, .09, .09, .16).rotation.z = Math.PI / 2; card(paint('bath-paper', .2, .34, 220, P => { P.poly([[-.075, .33], [.075, .33], [.075, .05], [.03, .02], [-.03, .06], [-.075, .03]], '#fffdf6', {lw: .01}); P.line([[-.07, .18], [.07, .18]], '#c9bfb0', .006, {dash: [.02, .02]}); }), .44, .7, -3.26, .2, .34);
  cyl('#ef6f6c', -.44, .13, -3.1, .09, .1, .26); rod('#ffffff', [-.44, .2, -3.1], [-.44, .62, -3.1], .02);

  // Lavabo dolabı, armatür, diş fırçaları; ayna lambaları
  soft('#f2a65a', 1.02, .42, -3.1, 1.06, .82, .62, .04); for (const s of [-1, 1]) { soft('#f7ba78', 1.02 + s * .26, .42, -2.77, .46, .62, .04, .02); ball('#fdfaf3', 1.02 + s * .08, .46, -2.72, .03); }
  soft('#fffdf6', 1.02, .92, -3.08, 1.2, .18, .74, .06); lathe('#ffffff', [[0, 0], [.22, .02], [.34, .12], [.36, .16], [.31, .15], [0, .04]], 1.02, .92, -3.0);
  tube('#d9a441', [[1.02, 1.0, -3.32], [1.02, 1.3, -3.32], [1.02, 1.36, -3.2], [1.02, 1.26, -3.08]], .028); for (const s of [-1, 1]) { cyl('#d9a441', 1.02 + s * .16, 1.06, -3.32, .03, .04, .12); ball('#fffdf6', 1.02 + s * .16, 1.14, -3.32, .045); }
  for (const s of [-1, 1]) { lathe('#ffffff', [[.05, 0], [.1, .08], [.09, .2], [.05, .24]], 1.02 + s * .72, 2.5, -3.3); d.bulb('#fff0c8', 1.02 + s * .72, 2.6, -3.3, .085, 1.5); d.halo('#ffe3a0', 1.02 + s * .72, 2.6, -3.15, .9, .9, .3); }
  card(paint('bath-brushes', .4, .4, 380, P => { for (const [a, c, k] of [[-.04, '#ef6f6c', -.07], [.04, '#3f9fb5', .08]]) { P.pipe([[a, .1], [a + k, .34]], c, .018); P.rect(a + k * 1.05, .31, .045, .06, '#ffffff', {lw: .007}); } P.rect(0, 0, .15, .18, '#7cc4bf', {r: .02}); }), .62, 1.01, -2.95, .4, .4);
  card(paint('bath-soap', .5, .5, 380, P => { bottle(P, .1, 0, .3, '#ef6f6c', {label: '#fff6e2', w: .13}); P.pipe([[.1, .3], [.1, .37], [.02, .37]], '#fdfaf3', .02); P.rect(-.12, 0, .2, .05, '#fffdf6', {r: .02}); P.rect(-.12, .05, .15, .07, '#f7a9b8', {r: .03}); }), 1.44, 1.01, -2.95, .5, .5);
  const towel = (key, a, b) => paint('bath-towel' + key, .5, .9, 240, P => { P.poly([[-.2, .88], [.2, .88], [.22, .06], [-.22, .06]], a); for (const y of [.16, .24, .66]) P.rect(0, y, .41, .05, b, {ink: 0}); for (let i = 0; i < 9; i++) P.line([[-.2 + i * .05, .06], [-.2 + i * .05, .015]], a, .012); });
  card(towel(1, '#ef6f6c', '#fff6e2'), 2.2, 1.62, -3.4, .46, .84); card(towel(2, '#fff6e2', '#3f9fb5'), 2.66, 1.62, -3.4, .46, .84);
  // Hasır sepet, tartı, paspas ve uçuşan baloncuklar
  lathe('#d8a866', [[.2, 0], [.27, .3], [.25, .62], [.28, .64], [0, .7]], 2.3, 0, -2.6); for (const y of [.18, .38, .56]) torus('#a8763d', 2.3, y, -2.6, .265, .014, {rx: Math.PI / 2});
  d.decal(paint('bath-mat', 1.5, .8, 200, P => { P.rect(0, .03, 1.44, .74, '#3f9fb5', {r: .3}); P.rect(0, .12, 1.22, .56, '#8fd0d8', {r: .24, lw: .008, ink: '#2b7688'}); P.at(0, .4, 1, () => { P.ell(0, 0, .16, .11, '#fff6e2', {ink: 0}); for (const [x, y] of [[-.18, .1], [-.07, .18], [.07, .18], [.18, .1]]) P.ell(x, y, .045, .05, '#fff6e2', {ink: 0}); }); }), .05, -1.55, 1.7, .86);
  const bubble = paint('bath-bubble', .3, .3, 300, P => { P.ell(0, .15, .13, .13, '#e6fbff', {ink: '#4c98ad', lw: .012}); P.ell(-.045, .2, .035, .025, '#ffffff', {ink: 0}); P.ell(.05, .1, .02, .02, '#bfe7f2', {ink: 0}); });
  for (let i = 0; i < 9; i++) {
    const x0 = -2.0 + i * .31, s = .09 + (i % 4) * .035, m = card(bubble, x0, 1.5, -2.2 - (i % 3) * .3, s, s, {shadow: false});
    d.tick(t => { const u = (t * .11 + i * .137) % 1; m.position.y = 1.0 + u * 2.4; m.position.x = x0 + Math.sin(t * 1.1 + i * TAU / 5) * .08; m.scale.setScalar(u > .95 ? 1 + (u - .95) * 6 : 1); });
  }
});
