// Mekân 3 alet takımı: metre ölçekli tuval ressamı + 3B gövde yardımcıları.
// Kadraj kuralı (sahne kamerası): oyuncular x≈-0.9 ve 0.97'de, z≈0.08'de durur. Yakın planda yalnız baş üstü
// (arka duvarda y 2.1–3.3) ve iki yandaki şeritler görünür; imza eşyaları oraya ve iki oyuncunun arasına (x≈0) konur.
// z > -0.3 şeridinde yerden 0.45 m'den yüksek hiçbir şey olmaz: oyuncunun önü hep boştur.
import {ctex, rep} from '../../bridge/paint.ts';
import {NOINK, noInkFallback} from '../../bridge/ink.ts';
import {twoTone} from '../../bridge/shade.ts';

export const INK = '#1d1519';
export const TAU = Math.PI * 2;
export {rep};

/** Metre ölçekli ressam. x: ortadan sağa, y: tabandan yukarı. rect(x, y): x orta, y ALT kenar. */
function painter(g, w, h, ppm, r) {
  const X = x => (x + w / 2) * ppm;
  const Y = y => (h - y) * ppm;
  const LW = .014;
  const finish = (fill, o = {}) => {
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (o.ink !== 0 && (o.ink || o.lw !== undefined || fill)) {
      if (o.ink === undefined && o.lw === 0) return;
      g.strokeStyle = o.ink || INK; g.lineWidth = (o.lw ?? LW) * ppm; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke();
    }
  };
  const track = (pts, smooth, close) => {
    g.beginPath();
    const q = pts.map(([a, b]) => [X(a), Y(b)]);
    if (!smooth) {
      g.moveTo(...q[0]);
      for (let i = 1; i < q.length; i++) g.lineTo(...q[i]);
    } else if (close) {
      const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      g.moveTo(...mid(q[q.length - 1], q[0]));
      for (let i = 0; i < q.length; i++) g.quadraticCurveTo(...q[i], ...mid(q[i], q[(i + 1) % q.length]));
    } else {
      g.moveTo(...q[0]);
      for (let i = 1; i < q.length - 1; i++) {
        const end = i === q.length - 2 ? q[i + 1] : [(q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2];
        g.quadraticCurveTo(...q[i], ...end);
      }
      if (q.length === 2) g.lineTo(...q[1]);
    }
    if (close) g.closePath();
  };
  const P = {
    g, w, h, ppm, r, X, Y,
    U: (a, b) => a + (b - a) * r(),
    pick: list => list[Math.floor(r() * list.length) % list.length],
    fill(color) { g.fillStyle = color; g.fillRect(0, 0, w * ppm, h * ppm); },
    vgrad(y0, y1, ...colors) {
      const gr = g.createLinearGradient(0, Y(y0), 0, Y(y1));
      colors.forEach((c, i) => gr.addColorStop(i / (colors.length - 1), c));
      return gr;
    },
    hgrad(x0, x1, ...colors) {
      const gr = g.createLinearGradient(X(x0), 0, X(x1), 0);
      colors.forEach((c, i) => gr.addColorStop(i / (colors.length - 1), c));
      return gr;
    },
    rect(x, y, rw, rh, fill, o = {}) {
      g.beginPath();
      const k = Math.min(o.r ?? 0, rw / 2, rh / 2) * ppm;
      g.roundRect(X(x - rw / 2), Y(y + rh), rw * ppm, rh * ppm, k);
      finish(fill, o);
    },
    ell(x, y, rx, ry, fill, o = {}) {
      g.beginPath(); g.ellipse(X(x), Y(y), rx * ppm, ry * ppm, -(o.rot ?? 0), -(o.to ?? TAU), -(o.from ?? 0));
      if (o.close) g.closePath();
      finish(fill, o);
    },
    poly(pts, fill, o = {}) { track(pts, o.smooth, true); finish(fill, o); },
    line(pts, color = INK, lw = LW, o = {}) {
      track(pts, o.smooth, false);
      g.strokeStyle = color; g.lineWidth = lw * ppm; g.lineCap = o.cap ?? 'round'; g.lineJoin = 'round';
      if (o.dash) g.setLineDash(o.dash.map(v => v * ppm));
      g.stroke(); g.setLineDash([]);
    },
    /** Mürekkep kenarlı kalın çizgi: boru, kol, dal, ip. */
    pipe(pts, color, lw, o = {}) {
      P.line(pts, o.ink ?? INK, lw + LW * 2, o);
      P.line(pts, color, lw, o);
    },
    text(str, x, y, size, color, o = {}) {
      g.font = `${o.weight ?? 900} ${size * ppm}px ${o.font ?? 'Arial, sans-serif'}`;
      g.textAlign = o.align ?? 'center'; g.textBaseline = 'alphabetic';
      if (o.ink) { g.strokeStyle = o.ink; g.lineWidth = (o.lw ?? .02) * ppm; g.lineJoin = 'round'; g.strokeText(str, X(x), Y(y)); }
      g.fillStyle = color; g.fillText(str, X(x), Y(y));
    },
    glow(x, y, radius, rgb, a = .6, sx = 1) {
      g.save(); g.translate(X(x), Y(y)); g.scale(sx, 1);
      const R = radius * ppm, gr = g.createRadialGradient(0, 0, 0, 0, 0, R);
      gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(.45, `rgba(${rgb},${a * .38})`); gr.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = gr; g.fillRect(-R, -R, R * 2, R * 2); g.restore();
    },
    /** fn içinde (0,0) yerel merkezdir; ölçek ve dönme uygulanır. */
    at(x, y, scale, fn, rot = 0, flip = 1) {
      g.save(); g.translate(X(x), Y(y)); g.rotate(-rot); g.scale(scale * flip, scale); g.translate(-X(0), -Y(0)); fn(P); g.restore();
    },
    clip(shape, fn) { g.save(); shape(); g.clip(); fn(P); g.restore(); },
    clipRect(x, y, rw, rh, fn) { P.clip(() => { g.beginPath(); g.rect(X(x - rw / 2), Y(y + rh), rw * ppm, rh * ppm); }, fn); },
    clipEll(x, y, rx, ry, fn) { P.clip(() => { g.beginPath(); g.ellipse(X(x), Y(y), rx * ppm, ry * ppm, 0, 0, TAU); }, fn); },
    clipPoly(pts, fn, smooth) { P.clip(() => track(pts, smooth, true), fn); },
    speck(n, colors, lo, hi, box = [-w / 2, 0, w / 2, h]) {
      for (let i = 0; i < n; i++) {
        g.fillStyle = colors[Math.floor(r() * colors.length)];
        const s = P.U(lo, hi) * ppm;
        g.fillRect(X(P.U(box[0], box[2])), Y(P.U(box[1], box[3])), s, s * P.U(.5, 1));
      }
    },
    plaster(color) { P.fill(color); P.speck(w * h * 900, ['#fff6df1c', '#3a26300f'], .004, .02); },
    /** Fayans: satır satır hafif ton farkı, parlak üst köşe, derz. */
    tiles(x, y, tw, th, sx, sy, colors, grout, o = {}) {
      g.fillStyle = grout; g.fillRect(X(x - tw / 2), Y(y + th), tw * ppm, th * ppm);
      const nx = Math.round(tw / sx), ny = Math.round(th / sy), gap = o.gap ?? .008;
      for (let j = 0; j < ny; j++) for (let i = -1; i <= nx; i++) {
        const off = o.brick && j % 2 ? sx / 2 : 0, left = x - tw / 2 + i * sx + off;
        const a = Math.max(left, x - tw / 2), b = Math.min(left + sx, x + tw / 2);
        if (b - a < gap * 2) continue;
        g.fillStyle = typeof colors === 'function' ? colors(i, j) : colors[Math.floor(r() * colors.length)];
        g.fillRect(X(a + gap / 2), Y(y + (j + 1) * sy - gap / 2), (b - a - gap) * ppm, (sy - gap) * ppm);
        g.fillStyle = `rgba(255,255,255,${.05 + r() * .12})`;
        g.fillRect(X(a + gap / 2), Y(y + (j + 1) * sy - gap / 2), (b - a - gap) * ppm, sy * .13 * ppm);
      }
    },
  };
  return P;
}

/** Metre ölçekli tuval dokusu. */
export function paint(key, w, h, ppm, fn) {
  const W = Math.round(w * ppm), H = Math.round(h * ppm);
  return ctex(`m3-${key}`, W, H, (g, r) => { for (let i = 0; i < 7; i++) r(); fn(painter(g, w, h, W / w, r)); });
}

const V = (T, [x, y]) => new T.Vector2(x, y);

/** Mekân sözleşmesi: {id, build(THREE) -> {group, lights, floorY, stage, update?}}. */
export function place(id, decorate, o = {}) {
  return {
    id: 'location.' + id,
    build(T) {
      const group = new T.Group();
      group.name = this.id;
      const ticks = [];
      const materials = new Map();
      const v3 = a => ({value: new T.Vector3(...a)});
      const tones = {
        uLitCol: v3(o.lit ?? [1.34, 1.27, 1.17]), uShadeCol: v3(o.shade ?? [.80, .74, .82]), uShadeLift: v3([.008, .006, .008]),
        uLambert: {value: .22}, uSideK: {value: .9}, uTerm: {value: .3}, uBounce: v3(o.bounce ?? [.06, .045, .035]), uSat: {value: o.sat ?? .88},
      };
      const sun = new T.DirectionalLight('#ffe8bf', 2.1);
      sun.position.set(...(o.sun ?? [-2.6, 5.6, 4.6]));
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      Object.assign(sun.shadow.camera, {left: -8, right: 8, top: 8, bottom: -8, far: 35});
      sun.shadow.normalBias = .025; sun.shadow.bias = -.0002;
      const fill = new T.HemisphereLight('#efe4d6', '#a88272', .8);
      group.add(sun, sun.target, fill);

      function material(color, map = null, opts = {}) {
        const key = [color, map?.uuid, opts.cut, opts.side].join('|');
        if (!materials.has(key)) {
          const mat = twoTone(new T.MeshLambertMaterial({color, map, ...(opts.cut ? {alphaTest: .5} : {}), ...(opts.side || opts.cut ? {side: T.DoubleSide} : {})}));
          const compile = mat.onBeforeCompile;
          mat.onBeforeCompile = (shader, renderer) => { compile(shader, renderer); Object.assign(shader.uniforms, tones); };
          materials.set(key, mat);
        }
        return materials.get(key);
      }
      let parent = group;
      function mesh(geo, color, x = 0, y = 0, z = 0, map = null, opts = {}) {
        const m = new T.Mesh(geo, material(color, map, opts));
        m.position.set(x, y, z);
        m.castShadow = opts.shadow !== false; m.receiveShadow = true;
        parent.add(m);
        return m;
      }
      const cube = new T.BoxGeometry(1, 1, 1), round = new T.SphereGeometry(1, 24, 16);
      const d = {
        T, group, mesh, ticks, material,
        tick(fn) { ticks.push(fn); },
        /** Alt grup: fn içindeki her şey ortak taşınır/döner. */
        sub(x, y, z, fn, {ry = 0, rz = 0, rx = 0, s = 1} = {}) {
          const g = new T.Group(), old = parent;
          g.position.set(x, y, z); g.rotation.set(rx, ry, rz); g.scale.setScalar(s);
          old.add(g); parent = g;
          try { fn(g); } finally { parent = old; }
          return g;
        },
        box(color, x, y, z, w, h, dep, map) { const m = mesh(cube, color, x, y, z, map); m.scale.set(w, h, dep); return m; },
        ball(color, x, y, z, w, h = w, dep = w) { const m = mesh(round, color, x, y, z); m.scale.set(w, h, dep); return m; },
        cyl(color, x, y, z, top, bottom, h, sides = 24, map = null) { return mesh(new T.CylinderGeometry(top, bottom, h, sides), color, x, y, z, map); },
        rod(color, a, b, radius, radius2 = radius) {
          const s = new T.Vector3(...a), e = new T.Vector3(...b), axis = e.clone().sub(s), p = s.clone().lerp(e, .5);
          const m = mesh(new T.CylinderGeometry(radius2, radius, axis.length(), 12), color, p.x, p.y, p.z);
          m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize());
          return m;
        },
        tube(color, pts, radius, closed = false) {
          const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), closed);
          return mesh(new T.TubeGeometry(curve, Math.max(16, pts.length * 8), radius, 10, closed), color);
        },
        torus(color, x, y, z, R, radius, {rx = 0, ry = 0, arc = TAU} = {}) {
          const m = mesh(new T.TorusGeometry(R, radius, 12, 40, arc), color, x, y, z); m.rotation.set(rx, ry, 0); return m;
        },
        /** Döner gövde: pts = [[yarıçap, y], ...] alttan üste. */
        lathe(color, pts, x, y, z, {seg = 32, map = null} = {}) {
          return mesh(new T.LatheGeometry(pts.map(p => V(T, p)), seg), color, x, y, z, map, {side: 1});
        },
        /** Köşeleri yumuşak kutu. */
        soft(color, x, y, z, w, h, dep, rad = .06) {
          const k = Math.min(rad, w / 2.05, h / 2.05, dep / 2.05), s = new T.Shape(), a = w / 2 - k, b = h / 2 - k;
          s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath();
          const geo = new T.ExtrudeGeometry(s, {depth: dep - 2 * k, bevelEnabled: true, bevelThickness: k, bevelSize: k, bevelSegments: 4, steps: 1});
          geo.translate(0, 0, -(dep - 2 * k) / 2); geo.computeVertexNormals();
          return mesh(geo, color, x, y, z);
        },
        /** Kalınlaştırılmış düz şekil: pts [[x,y]...] */
        slab(color, pts, x, y, z, depth, {smooth = false, map = null, holes = []} = {}) {
          const s = smooth ? new T.Shape(new T.SplineCurve([...pts, pts[0]].map(p => V(T, p))).getPoints(pts.length * 6)) : new T.Shape(pts.map(p => V(T, p)));
          for (const hole of holes) s.holes.push(new T.Path(hole.map(p => V(T, p))));
          const geo = new T.ExtrudeGeometry(s, {depth, bevelEnabled: false}); geo.translate(0, 0, -depth / 2);
          return mesh(geo, color, x, y, z, map);
        },
        /** Boyalı yüzey (duvar, pano): ışık ve gölge alır. y = alt kenar. */
        wall(map, x, y, z, w, h, {ry = 0, rx = 0, color = '#ffffff', ink = false} = {}) {
          const m = mesh(new T.PlaneGeometry(w, h), color, x, y + h / 2, z, map, {shadow: false});
          m.rotation.set(rx, ry, 0); if (!ink) m.layers.set(NOINK);
          return m;
        },
        /** Kesme karton: saydam zeminli boyalı figür; oyuncularla aynı 2B dil. y = alt kenar. */
        card(map, x, y, z, w, h, {ry = 0, rz = 0, color = '#ffffff', shadow = true, lit = true, pivot = 0} = {}) {
          const geo = new T.PlaneGeometry(w, h); geo.translate(0, h / 2 - pivot, 0);
          const m = lit ? mesh(geo, color, x, y + pivot, z, map, {cut: 1, shadow})
            : new T.Mesh(geo, new T.MeshBasicMaterial({map, color, alphaTest: .5, side: T.DoubleSide}));
          if (!lit) { m.position.set(x, y + pivot, z); parent.add(m); }
          m.rotation.set(0, ry, rz); m.layers.set(NOINK);
          return m;
        },
        /** Işıksız manzara (gök, ekran, vitray). gain > 1 bloom verir. */
        view(map, x, y, z, w, h, {gain = 1, ry = 0, color = '#ffffff'} = {}) {
          const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map, color: new T.Color(color).multiplyScalar(gain)}));
          m.position.set(x, y + h / 2, z); m.rotation.y = ry; m.layers.set(NOINK); parent.add(m);
          return m;
        },
        /** Kendi ışıyan gövde (ampul, neon). */
        lit(geo, color, x, y, z, gain = 1.5) {
          const m = new T.Mesh(geo, new T.MeshBasicMaterial({color: new T.Color(color).multiplyScalar(gain)}));
          m.position.set(x, y, z); parent.add(m); return m;
        },
        bulb(color, x, y, z, radius, gain = 1.6) { const m = d.lit(round, color, x, y, z, gain); m.scale.setScalar(radius); return m; },
        /** Yumuşak ışık halesi (toplamalı). */
        halo(color, x, y, z, w, h = w, a = .5) {
          const map = ctex('m3-halo', 128, 128, g => {
            const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
            for (const [k, v] of [[0, 1], [.25, .55], [.55, .16], [1, 0]]) gr.addColorStop(k, `rgba(255,255,255,${v})`);
            g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
          });
          const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map, color, transparent: true, opacity: a, depthWrite: false, blending: T.AdditiveBlending}));
          m.position.set(x, y, z); m.layers.set(NOINK); parent.add(m); return m;
        },
        floor(map, {w = 16, dep = 14, z = 2, x = 0, color = '#ffffff', y = 0} = {}) {
          const m = mesh(new T.PlaneGeometry(w, dep), color, x, y, z, map, {shadow: false});
          m.rotation.x = -Math.PI / 2; return m;
        },
        /** Yere serili ince desen: halı, su birikintisi, çizgi. */
        decal(map, x, z, w, dep, {y = .008, ry = 0} = {}) {
          const m = mesh(new T.PlaneGeometry(w, dep), '#ffffff', x, y, z, map, {cut: 1, shadow: false});
          m.rotation.set(-Math.PI / 2, 0, ry); m.layers.set(NOINK); return m;
        },
      };
      decorate(d);
      noInkFallback(group);
      return {
        group, lights: [sun, fill], floorY: 0, stage: {width: 4.1, depth: 2.2},
        ...(ticks.length ? {update: t => { for (const f of ticks) f(t); }} : {}),
      };
    },
  };
}

/** Kapalı oda kabuğu: boyalı arka duvar, yan duvarlar, süpürgelik. back(P) duvarın tamamını metre ölçeğinde boyar. */
export function shell(d, key, back, {z = -3.5, w = 10, h = 5.4, side = '#cdb9a0', top = null, skirt = '#6d5245', ppm = 210, half = 4.6} = {}) {
  d.wall(paint(key + '-wall', w, h, ppm, back), 0, 0, z, w, h);
  d.box(top ?? side, 0, h + 3.5, z - .02, 16, 7, .04).castShadow = false;
  for (const s of [-1, 1]) {
    d.box(side, s * half, 3.5, z + 4.5, .16, 7, 9).castShadow = false;
    if (skirt) d.box(skirt, s * (half - .1), .11, z + 4.5, .06, .22, 9);
  }
  if (skirt) d.box(skirt, 0, .11, z + .03, half * 2, .22, .06);
}

/** Dış mekân göğü: çok uzakta, ışıksız ve büyük. */
export function sky(d, key, fn, {z = -16, w = 34, h = 26, y = -6, ppm = 46, gain = 1} = {}) {
  return d.view(paint(key + '-sky', w, h, ppm, fn), 0, y, z, w, h, {gain});
}

/** Tekrarlı zemin dokusu (metre başına bir karo). */
export const ground = (key, size, ppm, fn, w = 16, dep = 14) => rep(paint(key + '-floor', size, size, ppm, fn), w / size, dep / size);

export const planks = (P, colors, seam = '#3b2419', width = .2) => {
  const n = Math.round(P.h / width);
  for (let i = 0; i < n; i++) {
    const y = i * P.h / n, hh = P.h / n;
    P.rect(0, y, P.w, hh, P.pick(colors), {ink: 0});
    for (let k = 0; k < 4; k++) { const a = y + P.U(.15, .85) * hh; P.line([[-P.w / 2, a], [-P.w / 6, a + P.U(-.01, .01)], [P.w / 6, a + P.U(-.01, .01)], [P.w / 2, a]], '#3a1d1030', .005, {smooth: true}); }
    P.line([[-P.w / 2, y], [P.w / 2, y]], seam, .012);
    const x = P.U(-P.w / 2, P.w / 2); P.line([[x, y], [x, y + hh]], seam, .01);
    for (const s of [-.03, .03]) P.ell(x + s, y + hh / 2, .006, .006, seam, {ink: 0});
  }
};

// ---- Ressam eşyaları: duvar resminde ve kartonda ortak kullanılır. (x, y) = tabanın ortası, h = boy. ----
export function bottle(P, x, y, h, color, {label = '#f6ead0', cap = '#3a2e33', w = h * .3, level = 0} = {}) {
  const a = w / 2, n = a * .36;
  const pts = [[x - a, y], [x - a, y + h * .56], [x - n, y + h * .74], [x - n, y + h * .93], [x + n, y + h * .93], [x + n, y + h * .74], [x + a, y + h * .56], [x + a, y]];
  P.poly(pts, color, {lw: .011});
  if (level) P.rect(x, y + .008, w * .82, h * level, '#ffffff30', {ink: 0});
  if (label) P.rect(x, y + h * .14, w * .92, h * .26, label, {lw: .007});
  P.rect(x, y + h * .9, n * 2.5, h * .1, cap, {lw: .009});
  P.line([[x - a * .55, y + h * .12], [x - a * .55, y + h * .52]], '#ffffff90', w * .1);
}
export function jar(P, x, y, w, h, color, {lid = '#8c5a3c', glass = '#dfeef0', fillTo = .72, label} = {}) {
  P.rect(x, y, w, h * .86, glass, {r: w * .16, lw: .011});
  P.rect(x, y + .008, w * .88, h * fillTo * .86, color, {r: w * .12, ink: 0});
  P.rect(x, y + h * .84, w * .92, h * .16, lid, {r: .01, lw: .011});
  if (label) P.rect(x, y + h * .2, w * .7, h * .3, label, {lw: .006});
  P.line([[x - w * .32, y + h * .15], [x - w * .32, y + h * .68]], '#ffffffa0', w * .07);
}
export function teaGlass(P, x, y, h) {
  const w = h * .5;
  P.ell(x, y + h * .03, w * .95, h * .09, '#f3efe6', {lw: .008});
  P.poly([[x - w * .38, y + h * .08], [x - w * .3, y + h * .5], [x - w * .46, y + h], [x + w * .46, y + h], [x + w * .3, y + h * .5], [x + w * .38, y + h * .08]], '#e9f3f3', {smooth: false, lw: .008});
  P.poly([[x - w * .34, y + h * .1], [x - w * .27, y + h * .5], [x - w * .4, y + h * .84], [x + w * .4, y + h * .84], [x + w * .27, y + h * .5], [x + w * .34, y + h * .1]], '#b8411f', {ink: 0});
  P.line([[x - w * .2, y + h * .2], [x - w * .2, y + h * .75]], '#ffd0a0', w * .08);
}
export function cloudShape(P, x, y, s, color = '#ffffff', shade = '#cfdfe8') {
  const puffs = [[-.9, 0, .42], [-.4, .28, .55], [.25, .36, .62], [.85, .08, .46], [0, -.02, .6]];
  for (const [a, b, k] of puffs) P.ell(x + a * s, y + b * s - .06 * s, k * s, k * s * .72, shade, {ink: 0});
  for (const [a, b, k] of puffs) P.ell(x + a * s, y + b * s + .04 * s, k * s * .95, k * s * .66, color, {ink: 0});
}
export function pineShape(P, x, y, h, green, {snow = null, trunk = '#5a3d2b', lw = .014, ink} = {}) {
  P.rect(x, y, h * .08, h * .16, trunk, {lw, ink});
  for (let i = 0; i < 4; i++) {
    const b = y + h * (.12 + i * .2), t = b + h * .34, w = h * (.29 - i * .055);
    const pts = [[x - w, b], [x - w * .6, b + h * .045], [x - w * .32, b - h * .012], [x, b + h * .04], [x + w * .32, b - h * .012], [x + w * .6, b + h * .045], [x + w, b], [x + w * .1, t], [x - w * .1, t]];
    P.poly(pts, green, {lw, ink});
    if (snow) P.poly([[x - w * .1, t], [x + w * .1, t], [x + w * .66, b + (t - b) * .42], [x + w * .34, b + (t - b) * .5], [x + w * .1, b + (t - b) * .36], [x - w * .2, b + (t - b) * .54], [x - w * .62, b + (t - b) * .4]], snow, {lw: lw * .7, ink});
  }
}
/** Uzak seyirci / müşteri: küçük mürekkepli gövde ve baş. */
export function person(P, x, y, h, {shirt = '#c4574a', skin = '#f7f1ea', hair = '#3b2a2a', arms = 0, lw = .012, hat} = {}) {
  const k = h;
  if (arms) for (const s of [-1, 1]) P.pipe([[x + s * k * .2, y + k * .38], [x + s * k * .36, y + k * (.55 + arms * .1)], [x + s * k * .33, y + k * (.8 + arms * .1)]], shirt, k * .1, {smooth: true});
  P.poly([[x - k * .3, y], [x - k * .26, y + k * .4], [x, y + k * .52], [x + k * .26, y + k * .4], [x + k * .3, y]], shirt, {lw});
  P.ell(x, y + k * .72, k * .23, k * .26, skin, {lw});
  P.ell(x, y + k * .8, k * .235, k * .19, hair, {from: 0, to: Math.PI, close: true, lw});
  if (hat) P.rect(x, y + k * .84, k * .5, k * .16, hat, {r: .02, lw});
  for (const s of [-1, 1]) P.ell(x + s * k * .08, y + k * .7, k * .025, k * .035, INK, {ink: 0});
  P.line([[x - k * .06, y + k * .59], [x, y + k * .56], [x + k * .06, y + k * .59]], INK, k * .02, {smooth: true});
}

// ---- Ortak 3B mobilya ----
/** Ahşap kahve sandalyesi; ry=0 iken arkası arka duvara bakar. */
export function woodChair(d, x, z, {ry = 0, wood = '#a5653a', seat = '#d8b06a', s = 1} = {}) {
  return d.sub(x, 0, z, () => {
    for (const a of [-1, 1]) {
      d.rod(wood, [a * .19, 0, .19], [a * .18, .46, .17], .022); d.rod(wood, [a * .2, 0, -.2], [a * .18, .46, -.17], .022);
      d.rod(wood, [a * .18, .46, -.17], [a * .2, .98, -.24], .022); d.rod(wood, [a * .19, .2, -.18], [a * .185, .2, .18], .013);
    }
    d.soft(wood, 0, .47, 0, .44, .05, .42, .02); d.soft(seat, 0, .5, 0, .36, .03, .34, .014);
    d.soft(wood, 0, .94, -.235, .46, .12, .035, .016); d.soft(wood, 0, .74, -.205, .4, .07, .03, .014);
    d.rod(wood, [-.19, .24, .18], [.19, .24, .18], .013);
  }, {ry, s});
}
/** Yuvarlak masa; örtü verilirse etekli. Üst yüzey yüksekliğini döndürür. */
export function roundTable(d, x, z, {r = .46, h = .74, top = '#b47443', leg = '#4c3a34', cloth = null, map = null, drop = .3} = {}) {
  d.cyl(leg, x, h / 2, z, .035, .035, h, 12); d.cyl(leg, x, .025, z, .08, r * .46, .05);
  if (cloth) {
    const pts = []; for (let i = 0; i <= 64; i++) pts.push(i);
    const geo = new d.T.CylinderGeometry(r * 1.02, r * 1.12, drop, 64, 1, true), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + Math.sin(a * 12) * .06; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    geo.computeVertexNormals(); d.mesh(geo, cloth, x, h - drop / 2, z, map?.side ?? null, {side: 1});
    const lid = d.mesh(new d.T.CircleGeometry(r * 1.02, 48), cloth, x, h, z, map?.top ?? null); lid.rotation.x = -Math.PI / 2;
  } else { d.cyl(top, x, h - .02, z, r, r * .97, .05, 40); }
  return h + (cloth ? .002 : .005);
}
/** Kartonları masaya/tezgâha dizmek için kısa yol. */
export const cardOn = (d, key, w, h, ppm, fn, x, y, z, o) => d.card(paint(key, w, h, ppm, fn), x, y, z, w, h, o);
/** Dış mekân fonu z=-16'da; fn içinde y doğrudan DÜNYA yüksekliğidir. Ufuk çizgisi y≈2.2'de oturur. */
export function vista(d, key, fn, {z = -16, w = 22, h = 17, low = -4, ppm = 92, gain = 1} = {}) {
  const map = paint(key + '-vista', w, h, ppm, P => { const Y = P.Y; P.g.save(); P.g.translate(0, low * P.ppm); P.top = h + low; P.low = low; fn(P); P.g.restore(); P.Y = Y; });
  return d.view(map, 0, low, z, w, h, {gain});
}
/** Sırt/tepe çizgisi: dalgalı üst kenarlı katman. */
export function ridge(P, y, amp, fill, {n = 9, low = -4, sharp = false, seed = 1, ink = 0, lw} = {}) {
  const pts = [[-P.w / 2 - .5, low]];
  for (let i = 0; i <= n; i++) pts.push([-P.w / 2 + i * P.w / n, y + amp * Math.sin(i * 2.4 + seed) * .6 + amp * Math.sin(i * 1.1 + seed * 2) * .4]);
  pts.push([P.w / 2 + .5, low]);
  P.poly(pts, fill, {smooth: !sharp, ink, lw}); return pts;
}
