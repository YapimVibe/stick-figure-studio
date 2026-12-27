import {INK, TAU, cardOn, ground, paint, person, place} from './kit3.mjs';

/** Kilim: bantlı geometrik motif. */
function kilim(P, x, y, w, h, pal) {
  P.rect(x, y, w, h, pal[0]); P.rect(x, y + .05, w - .1, h - .1, pal[1], {lw: .008}); P.rect(x, y + .11, w - .22, h - .22, pal[0], {lw: .008});
  const n = Math.max(1, Math.round((h - .3) / .36)), s = (h - .3) / n;
  for (let j = 0; j < n; j++) { const cy = y + .15 + (j + .5) * s; for (const [k, c] of [[.46, pal[2]], [.31, pal[1]], [.17, pal[3]]]) P.poly([[x - (w - .24) * k, cy], [x, cy + s * k], [x + (w - .24) * k, cy], [x, cy - s * k]], c, {lw: .007}); for (const a of [-1, 1]) for (const b of [-1, 1]) P.poly([[x + a * (w * .36), cy + b * s * .36], [x + a * (w * .36 - .07), cy + b * s * .36], [x + a * (w * .36), cy + b * s * .2]], pal[3], {lw: .006}); }
  for (let i = 0; i <= Math.round(w / .05); i++) { const a = x - w / 2 + i * .05; P.line([[a, y], [a, y - .06]], '#f3e2bf', .012); }
}

export default place('bazaar', d => {
  const {box, cyl, soft, rod, ball, lathe, tube, card, torus} = d;
  // Derin fon: kemerli kapalı çarşı koridoru, tek nokta perspektifi
  d.wall(paint('carsi-hall', 5, 5.6, 210, P => {
    P.fill('#c99b5e'); const vx = .02, vy = 1.45;
    for (let k = 0; k < 6; k++) {
      const s = Math.pow(.72, k), w = 1.7 * s, spring = vy + .75 * s, rise = 1.75 * s, base = vy - 1.45 * s, a = 1 - k * .08;
      const arch = [[vx - w, base], [vx - w, spring], ...Array.from({length: 17}, (_, i) => [vx - Math.cos(i * Math.PI / 16) * w, spring + Math.sin(i * Math.PI / 16) * rise]), [vx + w, spring], [vx + w, base]];
      P.poly(arch, ['#e9c587', '#ddb374', '#cfa163', '#e2bd80', '#f0d29a', '#fdeec4'][k], {lw: .016 * s + .006});
      // kemer taşları: kırmızı-krem
      if (k < 5) for (let i = 0; i < 16; i++) { const t0 = i * Math.PI / 16, t1 = (i + 1) * Math.PI / 16, q = 1.0, r = .86; P.poly([[vx - Math.cos(t0) * w * q, spring + Math.sin(t0) * rise * q], [vx - Math.cos(t1) * w * q, spring + Math.sin(t1) * rise * q], [vx - Math.cos(t1) * w * r, spring + Math.sin(t1) * rise * r], [vx - Math.cos(t0) * w * r, spring + Math.sin(t0) * rise * r]], i % 2 ? '#b5503a' : '#f2dcae', {lw: .009 * s + .003}); }
      if (k < 5) for (const side of [-1, 1]) { // yan dükkânlar: tente + raf
        const x0 = vx + side * w * .98, x1 = vx + side * w * .72; P.poly([[x0, base], [x0, spring], [x1, vy + (spring - vy) * .74], [x1, vy + (base - vy) * .74]], '#8a5636', {lw: .008}); P.poly([[x0, spring * .97], [x0 - side * w * .1, spring * .97 - .32 * s], [x1 - side * w * .06, vy + (spring - vy) * .74 - .24 * s], [x1, vy + (spring - vy) * .72]], ['#c9402f', '#3a8a86', '#e0a030'][(k + (side > 0)) % 3], {lw: .009});
        for (let i = 0; i < 5; i++) P.ell(x0 - side * w * (.05 + i * .045), vy - .5 * s + (i % 3) * .3 * s, .06 * s, .1 * s, ['#e0a030', '#c9402f', '#3a8a86', '#f2dcae', '#7a4a8a'][(i + k) % 5], {lw: .006}); }
      if (k > 0) P.ell(vx, spring + rise * .55, .07 * s, .11 * s, '#ffe9a0', {lw: .008}), P.glow(vx, spring + rise * .5, .5 * s, '255,226,150', .7);
    }
    P.poly([[vx - 1.66, 0], [vx - .3, vy - .24], [vx + .3, vy - .24], [vx + 1.66, 0]], '#d9b98a', {ink: 0});
    for (const [x, y, h, shirt, hair] of [[-.34, .86, .62, '#3a6f8a', '#2b211f'], [.42, .98, .5, '#b5503a', '#5a3a22'], [.1, 1.08, .36, '#5a7a4a', '#1f1a22']]) person(P, x, y, h, {shirt, hair, lw: .009});
    P.glow(vx, vy + .4, 1.0, '255,240,190', .55);
  }), .02, 0, -5.4, 5.6, 6.27);
  // Ön kemer duvarı: iki dükkânı ayıran taş cephe
  const jamb = 1.0, arc = Array.from({length: 21}, (_, i) => [Math.cos(Math.PI - i * Math.PI / 20) * jamb, 2.55 + Math.sin(i * Math.PI / 20) * 1.1]);
  d.slab('#ffffff', [[-7, 0], [-7, 9], [7, 9], [7, 0], [jamb, 0], ...arc.slice().reverse(), [-jamb, 0]], .02, 0, -3.62, .3, {map: (() => { const m = paint('carsi-stone', 2, 2, 200, P => { P.tiles(0, 0, 2, 2, .5, .25, ['#d9ae74', '#cfa268', '#e2ba82', '#c99b61'], '#9a7044', {brick: true, gap: .014}); }).clone(); m.repeat.set(.5, .5); m.needsUpdate = true; return m; })()});
  for (let i = 0; i < 18; i++) { const a = (i + .5) * Math.PI / 18, m = box(i % 2 ? '#b5503a' : '#f2dcae', .02 - Math.cos(a) * 1.1, 2.55 + Math.sin(a) * 1.21, -3.43, .2, .235, .08); m.rotation.z = -a + Math.PI / 2 + Math.PI / 2; m.rotation.z = Math.atan2(Math.sin(a) * 1.1, -Math.cos(a)) ; }
  d.floor(ground('carsi', 2, 220, P => { P.tiles(0, 0, 2, 2, .5, .4, ['#b98f62', '#ad8458', '#c49a6c', '#a57c52'], '#6f5038', {brick: true, gap: .016}); P.speck(300, ['#fff2cc22', '#4a302022'], .01, .05); }), {});

  // Sağ dükkân: asılı kilimler (kralın arkası ve üstü), altta rulo halılar
  const pals = [['#a8322f', '#f0d9a6', '#24506b', '#e0a030'], ['#24506b', '#f0d9a6', '#a8322f', '#e0a030'], ['#d98f2e', '#fff0cf', '#7a2f3a', '#2f7a70'], ['#2f6f64', '#f6dfb0', '#c9402f', '#e8b84a']];
  rod('#6d4028', [.92, 3.42, -3.2], [3.3, 3.42, -3.2], .035);
  [[1.32, 0, .8, 2.35], [2.12, 2, .72, 2.1], [2.88, 1, .74, 2.35]].forEach(([x, p, w, h], i) => { const m = card(paint('carsi-kilim' + p, w + .06, h + .1, 240, P => kilim(P, 0, .07, w, h, pals[p])), x, 3.44 - h, -3.24 + i * .04, w + .06, h + .1); m.rotation.y = -.05; });
  d.sub(1.95, 0, -2.45, () => { [[-.46, .16, 0], [-.1, .16, 1], [.28, .16, 2], [-.28, .44, 3], [.1, .44, 0], [-.1, .72, 2]].forEach(([x, y, p]) => { const m = cyl(pals[p][0], x, y, 0, .17, .17, 1.0, 24); m.rotation.x = Math.PI / 2; const e = card(paint('carsi-roll' + p, .36, .36, 260, P => { P.ell(0, .18, .165, .165, pals[p][0]); for (let k = 1; k < 5; k++) P.ell(.004 * k, .18, .165 - k * .032, .165 - k * .032, k % 2 ? pals[p][1] : pals[p][3], {lw: .007}); }), x, y - .18, .51, .36, .36); }); });
  // Sol dükkân: tente, baharat çuvalları, asılı biberler
  const awn = paint('carsi-awn', 2.6, 1, 180, P => { for (let i = 0; i < 13; i++) { P.rect(-1.2 + i * .2, .14, .2, .86, i % 2 ? '#fff0d2' : '#c9402f', {ink: 0}); P.ell(-1.2 + i * .2, .14, .1, .12, i % 2 ? '#fff0d2' : '#c9402f', {lw: .012}); P.rect(-1.2 + i * .2, .14, .196, .5, i % 2 ? '#fff0d2' : '#c9402f', {ink: 0}); } P.line([[-1.3, .99], [1.3, .99]], INK, .02); });
  const aw = card(awn, -2.35, 2.62, -2.55, 2.4, .92); aw.rotation.x = .75; for (const x of [-1.2]) rod('#6d4028', [x, 0, -2.3], [x, 2.7, -2.3], .035);
  d.wall(paint('carsi-shelf', 2.0, 2.4, 230, P => { P.fill('#6b3f28'); for (let j = 0; j < 4; j++) { const y = .1 + j * .56; P.rect(0, y, 2, .05, '#a66a3e', {lw: .01}); for (let i = 0; i < 7; i++) { const x = -.86 + i * .285; if (j % 2) { P.rect(x, y + .05, .2, .34, '#e8efe6', {r: .03, lw: .01}); P.rect(x, y + .06, .17, .22, ['#d8402f', '#e8a030', '#8a5a2a', '#6d9a4a', '#f0d070'][(i + j) % 5], {ink: 0}); P.rect(x, y + .37, .19, .06, '#d9a441', {lw: .008}); } else { P.poly([[x - .1, y + .05], [x - .12, y + .24], [x - .05, y + .34], [x + .05, y + .34], [x + .12, y + .24], [x + .1, y + .05]], ['#c77b3c', '#d9964e', '#b5652c'][i % 3], {lw: .01}); P.rect(x, y + .34, .06, .07, '#d9a441', {lw: .008}); P.line([[x - .06, y + .1], [x - .07, y + .24]], '#ffe0a8', .014); } } } }), -2.05, .75, -3.44, 1.9, 2.28);
  const spices = ['#d8402f', '#e8a02c', '#7a4a26', '#6d9a4a', '#c9602a', '#f0cc52'];
  const sack = (x, z, r, c, h = .5) => { lathe('#d8b98a', [[0, 0], [r * .92, .01], [r * 1.08, h * .4], [r, h * .84], [r * 1.12, h * .92], [r * 1.12, h], [r * .94, h], [0, h * .9]], x, 0, z); d.mesh(new d.T.ConeGeometry(r * .96, r * 1.15, 32), c, x, h * .92 + r * .56, z); };
  [[-.5, -2.35, .25, 0], [.06, -2.5, .25, 1], [-1.72, -1.75, .27, 3], [-2.3, -1.65, .27, 1], [-1.12, -2.1, .25, 5], [.56, -2.3, .23, 2], [-.22, -1.75, .22, 4], [.36, -1.72, .22, 5]].forEach(([x, z, r, c], i) => sack(x, z, r, spices[c], .42 + (i % 3) * .05));
  cardOn(d, 'carsi-scoop', .5, .4, 260, P => { P.at(0, .1, 1, () => { P.pipe([[.05, 0], [.22, .1]], '#b47443', .035); P.poly([[.08, .04], [-.04, .08], [-.16, .02], [-.14, -.06], [0, -.05]], '#c99a5a', {smooth: true}); }, .5); }, .06, .72, -2.38);
  for (const [i, x] of [-1.5, -1.36, -.98].entries()) card(paint('carsi-pepper' + i % 2, .3, .9, 220, P => { P.line([[0, .02], [0, .9]], '#8a6a3a', .014); for (let k = 0; k < 9; k++) { const y = .8 - k * .085, s = k % 2 ? 1 : -1; if (i % 2) P.ell(s * .045, y, .05, .055, '#f3e6cc', {lw: .009}); else P.poly([[0, y + .03], [s * .1, y + .01], [s * .11, y - .1], [s * .04, y - .05]], '#c9302c', {smooth: true, lw: .009}); } }), x, 1.95 + (i % 2) * .1, -2.26, .3, .9);

  // Mozaik camlı lambalar: baş üstü bandın tamamı
  const glassy = (key, a, b, c) => paint('carsi-lamp-' + key, 1, .5, 256, P => { P.fill(a); for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) P.poly([[-.5 + i / 12 + (j % 2) / 24, .07 + j * .12], [-.5 + (i + .5) / 12 + (j % 2) / 24, .125 + j * .12], [-.5 + (i + 1) / 12 + (j % 2) / 24, .07 + j * .12], [-.5 + (i + .5) / 12 + (j % 2) / 24, .015 + j * .12]], (i + j) % 2 ? b : c, {lw: .008, ink: '#3a2418'}); });
  const kinds = [['r', '#d8402f', '#ffd36a', '#fff0c8'], ['b', '#2f7fb8', '#9fe0e8', '#fff0c8'], ['g', '#3a9a6a', '#ffd36a', '#c8f0c0'], ['o', '#ec8a2c', '#fff0c8', '#d8402f'], ['p', '#8a4a9a', '#f6b8d8', '#ffd36a']];
  [[-1.75, 2.62, -1.7, .17, 1], [-1.2, 3.02, -2.0, .2, 0], [-.72, 2.62, -1.8, .16, 2], [-.3, 3.12, -2.2, .19, 3], [.2, 2.72, -1.8, .17, 4], [.62, 3.16, -2.1, .2, 1], [1.02, 2.76, -1.75, .17, 0], [1.5, 3.1, -2.0, .19, 2], [1.95, 2.66, -1.75, .17, 3]].forEach(([x, y, z, r, k], i) => {
    const g = d.sub(x, 5.4, z, () => { const h = 5.4 - y; rod('#4a3020', [0, 0, 0], [0, -h + r, 0], .009); const m = d.lit(new d.T.SphereGeometry(r, 28, 18), '#ffffff', 0, -h, 0, 1.18); m.material.map = glassy(...kinds[k]); m.scale.y = 1.08; cyl('#d9a441', 0, -h + r * 1.05, 0, r * .28, r * .5, r * .35); cyl('#d9a441', 0, -h - r * 1.05, 0, r * .42, r * .16, r * .28); d.halo(kinds[k][1], 0, -h, .06, r * 6.4, r * 6.4, .3); });
    d.tick(t => { g.rotation.z = Math.sin(t * .8 + i * 1.9) * .008; });
  });
  // Bakır işler: sol önde ibrik, tepsi
  d.sub(-2.35, 0, -2.6, () => { soft('#8a5636', 0, .36, 0, .1, .7, .1, .01); });
}, {lit: [1.38, 1.24, 1.06], shade: [.82, .7, .7]});
