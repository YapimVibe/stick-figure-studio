import {INK, TAU, bottle, ground, paint, place, shell} from './kit3.mjs';

/** Neon girya: yuvarlak gövde + kalın kulp. */
function neonKettle(P, x, y, s, color) {
  P.at(x, y, s, () => {
    for (const [w, c, blur] of [[.055, color, 26], [.018, '#fff8ea', 0]]) {
      P.g.shadowColor = color; P.g.shadowBlur = blur;
      P.ell(0, -.12, .34, .32, null, {ink: c, lw: w}); P.line([[-.19, .13], [-.25, .42], [-.14, .54], [.14, .54], [.25, .42], [.19, .13]], c, w, {smooth: true}); P.line([[-.09, .19], [-.13, .36], [-.07, .42], [.07, .42], [.13, .36], [.09, .19]], c, w, {smooth: true});
      P.line([[-.14, -.12], [.14, -.12]], c, w); for (const k of [-1, 1]) P.line([[k * .14, -.22], [k * .14, -.02]], c, w);
    }
    P.g.shadowBlur = 0;
  });
}

export default place('gym', d => {
  const {box, cyl, soft, rod, ball, lathe, tube, card, torus} = d;
  const bricks = ['#8a5a55', '#93625a', '#7f524f', '#9a6a60'];
  shell(d, 'gym', P => {
    P.tiles(0, 1.9, 10, 3.5, .34, .125, bricks, '#5d4144', {brick: true, gap: .012});
    P.rect(0, 0, 10, 2.0, '#3d4453', {ink: 0});
    // Boydan boya ayna: karşı pencereler ve aletlerin yansıması
    for (let i = -3; i <= 3; i++) {
      const x = i * 1.5; P.rect(x, .3, 1.46, 1.82, P.vgrad(.3, 2.1, '#6f8492', '#b9d0d6'), {lw: .016});
      P.clipRect(x, .3, 1.46, 1.82, () => {
        P.rect(x, .3, 1.46, .5, '#5b6b79', {ink: 0}); P.rect(x - .3, 1.12, .5, .74, '#e2f0ee', {lw: .008, ink: '#8ba0a8'}); P.rect(x + .3, 1.12, .5, .74, '#e2f0ee', {lw: .008, ink: '#8ba0a8'});
        if (i % 2) { P.rect(x, .78, .9, .07, '#4c5a68', {ink: 0}); for (const s of [-1, 1]) P.ell(x + s * .4, .82, .07, .2, '#4c5a68', {ink: 0}); }
        P.poly([[x - .73, .7], [x + .2, 2.12], [x + .42, 2.12], [x - .73, .38]], '#ffffff55', {ink: 0}); P.poly([[x - .1, .3], [x + .73, 1.55], [x + .73, 1.42], [x, .3]], '#ffffff44', {ink: 0});
      });
    }
    P.rect(0, 2.12, 10, .07, '#c9cdd0', {lw: .012}); P.rect(0, 3.95, 10, .3, '#f2b632', {ink: 0});
    for (let i = 0; i < 26; i++) P.poly([[-5 + i * .4, 3.95], [-4.8 + i * .4, 3.95], [-4.66 + i * .4, 4.25], [-4.86 + i * .4, 4.25]], '#2e333f', {ink: 0});
    P.rect(0, 4.25, 10, 1.2, '#4a5162', {ink: 0});
    // Neon pano
    P.glow(-.95, 3.0, 1.1, '255,120,60', .5); neonKettle(P, -.95, 2.94, 1.0, '#ff8a3c');
    P.glow(1.0, 3.0, 1.2, '70,210,230', .45);
    const c = '#3fd6e8'; P.g.shadowColor = c; P.g.shadowBlur = 24;
    for (const [w, col] of [[.05, c], [.018, '#f2ffff']]) { P.line([[.62, 3.0], [1.38, 3.0]], col, w); for (const s of [-1, 1]) { P.rect(1.0 + s * .44, 2.68, .12, .64, null, {r: .05, ink: col, lw: w}); P.rect(1.0 + s * .62, 2.78, .12, .44, null, {r: .05, ink: col, lw: w}); } P.g.shadowBlur = 0; }
  }, {side: '#6e6a78', skirt: '#23262e', ppm: 190});
  d.floor(ground('gym', 2, 220, P => {
    P.fill('#565b66'); P.speck(1800, ['#8d96a3', '#3c404a', '#d8a93a', '#6c7480'], .006, .018);
    for (const k of [-1, 0, 1]) { P.line([[k, 0], [k, 2]], '#30333c', .012); P.line([[-1, k + 1], [1, k + 1]], '#30333c', .012); }
  }), {});
  d.decal(paint('gym-stripe', 6, .16, 120, P => { P.fill('#f2b632'); for (let i = 0; i < 24; i++) P.poly([[-3 + i * .25, 0], [-2.88 + i * .25, 0], [-2.76 + i * .25, .16], [-2.88 + i * .25, .16]], '#2e333f', {ink: 0}); }), 0, .78, 7, .16);

  // Güç kafesi + yüklü halter (kralın arkasında, barı baş üstünde)
  const steel = '#39404d', plates = ['#d8402f', '#2f6fb8', '#f2b632'];
  const plate = (x, y, z, r, color, w = .07) => { const m = cyl(color, x, y, z, r, r, w, 32); m.rotation.z = Math.PI / 2; const h = cyl('#e7e4dc', x, y, z, r * .3, r * .3, w + .015, 20); h.rotation.z = Math.PI / 2; };
  d.sub(1.12, 0, -2.45, () => {
    for (const s of [-1, 1]) { for (const z of [-.4, .4]) soft(steel, s * .72, 1.45, z, .1, 2.9, .1, .015); soft(steel, s * .72, .05, 0, .12, .1, 1.05, .02); soft(steel, s * .72, 2.86, 0, .1, .1, .9, .015); }
    soft('#f2b632', 0, 2.86, .4, 1.54, .1, .1, .015); soft(steel, 0, 2.86, -.4, 1.54, .1, .1, .015);
    rod('#cfd4d6', [-1.22, 2.36, .48], [1.22, 2.36, .48], .026);
    for (const s of [-1, 1]) { [[.86, .33, 0], [.94, .33, 1], [1.02, .26, 2], [1.09, .19, 0]].forEach(([x, r, c]) => plate(s * x, 2.36, .48, r, plates[c])); soft('#f2b632', s * .72, 2.28, .5, .13, .1, .14, .02); }
  });
  // Dambıl rafı: iki oyuncunun arasında
  d.sub(-.18, 0, -2.75, () => {
    for (const s of [-1, 1]) { soft(steel, s * .62, .55, 0, .08, 1.1, .5, .015); }
    [[.34, 0], [.68, 1], [1.02, 2]].forEach(([y, row]) => {
      const shelf = soft(steel, 0, y, .02, 1.24, .05, .42, .015); shelf.rotation.x = .16;
      for (let i = 0; i < 3; i++) { const x = -.4 + i * .4, r = .115 - row * .015; for (const s of [-1, 1]) { const m = cyl(plates[(i + row) % 3], x + s * .115, y + .14, .06, r, r, .1, 10); m.rotation.z = Math.PI / 2; } rod('#cfd4d6', [x - .1, y + .14, .06], [x + .1, y + .14, .06], .024); }
    });
  });
  // Kum torbası: zincirle asılı, hafif sallanır
  const bag = d.sub(-1.98, 3.7, -2.05, () => {
    for (const s of [-1, 1]) rod('#cfd4d6', [0, 0, 0], [s * .16, -.85, 0], .014); rod('#cfd4d6', [0, 1.4, 0], [0, 0, 0], .018);
    lathe('#c23a30', [[0, -2.3], [.24, -2.27], [.28, -2.15], [.28, -.98], [.24, -.86], [0, -.84]], 0, 0, 0); cyl('#f1e7d2', 0, -1.55, 0, .287, .287, .3, 32); cyl('#2a2d36', 0, -2.12, 0, .286, .286, .07, 32); cyl('#2a2d36', 0, -1.0, 0, .286, .286, .07, 32);
  });
  d.tick(t => { bag.rotation.z = Math.sin(t * 1.4) * .035; bag.rotation.x = Math.sin(t * 1.1 + 1) * .02; });
  // Koşu bandı (sol), pilates topu, girya, su sebili
  d.sub(-1.35, 0, -2.75, () => {
    soft('#2f343f', 0, .13, .1, .78, .18, 1.7, .05); soft('#171a20', 0, .225, .1, .58, .02, 1.6, .008); for (const s of [-1, 1]) { rod('#cfd4d6', [s * .38, .2, -.62], [s * .38, 1.28, -.78], .035); rod('#2f343f', [s * .38, 1.0, -.74], [s * .38, 1.0, -.2], .03); }
    const con = soft('#2f343f', 0, 1.38, -.8, .84, .42, .1, .04); con.rotation.x = -.25;
    const scr = d.view(paint('gym-screen', .5, .26, 300, P => { P.fill('#0f2b33'); P.line([[-.22, .1], [-.1, .1], [-.06, .2], [0, .04], [.05, .14], [.22, .14]], '#6bf2b8', .014); P.text('12.4', .12, .18, .06, '#ffd45a'); }), 0, 1.28, -.725, .5, .26, {gain: 1.1}); scr.rotation.x = -.25;
  });
  const kettle = (x, z, r, c) => { ball(c, x, r * .95, z, r, r * .95, r); torus('#2f343f', x, r * 1.9, z, r * .55, r * .17, {}); };
  kettle(2.15, -1.55, .17, '#2f6fb8'); kettle(1.78, -1.35, .14, '#d8402f'); kettle(-.62, -1.6, .15, '#f2b632');
  ball('#7ac0b8', 2.4, .42, -2.35, .42);
  plate(.62, .2, -1.55, .2, '#2f6fb8', .06); plate(.72, .16, -1.45, .16, '#d8402f', .05);
  card(paint('gym-water', .4, .5, 340, P => { bottle(P, -.08, 0, .34, '#5cc3dc', {label: '#ffffff', cap: '#d8402f', w: .13}); P.poly([[.03, 0], [.17, 0], [.17, .1], [.03, .1]], '#f6efe0'); P.line([[.05, .05], [.15, .05]], '#d8402f', .02); }), .28, 0, -1.25, .4, .5);
  // Tavandan jimnastik halkaları
  for (const s of [-1, 1]) { rod('#e6d3a8', [s * .24 - .05, 5.2, -2.2], [s * .24 - .05, 3.02, -2.2], .014); torus('#c98a4a', s * .24 - .05, 2.86, -2.2, .15, .024); }
}, {shade: [.76, .73, .86]});
