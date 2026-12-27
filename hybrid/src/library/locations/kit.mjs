import {beam, ctex, planks, rep} from '../../bridge/paint.ts';
import {NOINK, noInkFallback} from '../../bridge/ink.ts';
import {twoTone} from '../../bridge/shade.ts';

export const BACK = -3.55;
export const WOOD = '#795749';
export const LINEN = '#d9c2a4';
export const METAL = '#625b57';

export function location(id, decorate, {outdoors = false, dark = false} = {}) {
  return {
    id: 'location.' + id,
    build(T) {
      const group = new T.Group();
      group.name = this.id;
      const materials = new Map();
      const cube = new T.BoxGeometry(1, 1, 1);
      const round = new T.SphereGeometry(1, 20, 12);
      const stone = new T.IcosahedronGeometry(1, 1);
      const sun = new T.DirectionalLight('#ffe8bf', 2.1);
      sun.position.set(outdoors ? -5 : -2.8, outdoors ? 8 : 5.4, 4.5);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      Object.assign(sun.shadow.camera, {left: -8, right: 8, top: 8, bottom: -8, far: 35});
      sun.shadow.normalBias = .025;
      sun.shadow.bias = -.0002;
      const fill = new T.HemisphereLight('#efe4d6', '#a88272', .8);
      const tones = {
        uLitCol: {value: new T.Vector3(...(dark ? [1.29, 1.08, .95] : [1.48, 1.37, 1.24]))},
        uShadeCol: {value: new T.Vector3(...(dark ? [.64, .56, .65] : [.79, .74, .80]))},
        uShadeLift: {value: new T.Vector3(.008, .006, .006)},
        uLambert: {value: .23},
        uSideK: {value: .89},
        uTerm: {value: .31},
        uBounce: {value: new T.Vector3(.06, .045, .035)},
        uSat: {value: .85},
      };

      function material(color, map = null) {
        const key = color + (map?.uuid ?? '');
        if (!materials.has(key)) {
          const mat = twoTone(new T.MeshLambertMaterial({color, map}));
          const compile = mat.onBeforeCompile;
          mat.onBeforeCompile = (shader, renderer) => {
            compile(shader, renderer);
            Object.assign(shader.uniforms, tones);
          };
          materials.set(key, mat);
        }
        return materials.get(key);
      }

      function mesh(geo, color, x, y, z, w, h, d, map) {
        const obj = new T.Mesh(geo, material(color, map));
        obj.position.set(x, y, z);
        obj.scale.set(w, h, d);
        obj.castShadow = obj.receiveShadow = true;
        group.add(obj);
        return obj;
      }
      const box = (color, x, y, z, w, h, d, map) => mesh(cube, color, x, y, z, w, h, d, map);
      const ball = (color, x, y, z, w, h, d) => mesh(round, color, x, y, z, w, h, d);
      const rock = (color, x, y, z, w, h, d) => mesh(stone, color, x, y, z, w, h, d);
      function cylinder(color, x, y, z, top, bottom, height, sides = 20) {
        return mesh(new T.CylinderGeometry(top, bottom, height, sides), color, x, y, z, 1, 1, 1);
      }
      function rod(color, a, b, radius) {
        const start = new T.Vector3(...a);
        const end = new T.Vector3(...b);
        const axis = end.clone().sub(start);
        const p = start.lerp(end, .5);
        const obj = cylinder(color, p.x, p.y, p.z, radius, radius, axis.length(), 10);
        obj.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize());
        return obj;
      }
      function panel(map, x, y, z, w, h, color = '#ffffff', angle = 0) {
        const obj = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map, color, toneMapped: false}));
        obj.position.set(x, y, z);
        obj.rotation.y = angle;
        obj.layers.set(NOINK);
        group.add(obj);
        return obj;
      }
      group.add(sun, sun.target, fill);
      const extras = decorate({T, group, box, ball, rock, cylinder, rod, panel, mesh});
      noInkFallback(group);
      return {
        group,
        lights: [sun, fill],
        floorY: 0,
        stage: {width: 4.1, depth: 2.2},
        ...(extras?.update ? {update: extras.update} : {}),
      };
    },
  };
}

export function floor({box}, color, map, z = 0, width = 25, depth = 30) {
  box(color, 0, -.09, z, width, .18, depth, map).castShadow = false;
}

function plaster(color) {
  return ctex('loc-plaster-' + color, 512, 512, (g, random) => {
    g.fillStyle = color;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 22000; i++) {
      g.fillStyle = i % 2 ? '#fff1d51a' : '#412c3210';
      g.fillRect(random() * 512, random() * 512, 1 + random() * 3, 1 + random() * 2);
    }
  });
}

export function tiles(color, grout, count = 8) {
  return ctex('loc-tiles-' + color + grout + count, 512, 512, (g, random) => {
    const size = 512 / count;
    g.fillStyle = grout;
    g.fillRect(0, 0, 512, 512);
    for (let j = 0; j < count; j++) for (let i = 0; i < count; i++) {
      g.fillStyle = color;
      g.fillRect(i * size + 1, j * size + 1, size - 2, size - 2);
      g.fillStyle = 'rgba(255,249,225,' + random() * .11 + ')';
      g.fillRect(i * size + 2, j * size + 2, size - 4, size - 4);
    }
  });
}

export function room(d, wall, trim, floorMap = rep(planks(), 1.6, 1.3), floorColor = '#e6d4c7') {
  const {box} = d;
  const map = rep(plaster(wall), 3, 2);
  floor(d, floorColor, floorMap);
  box('#fff8ed', 0, 6, BACK - .09, 14, 12, .18, rep(plaster(wall), 4.2, 3.6)).castShadow = false;
  for (const side of [-1, 1]) {
    box('#fff8ed', side * 4.9, 3.3, .3, .18, 6.6, 7.8, map).castShadow = false;
    box(trim, side * 4.78, .12, .3, .09, .24, 7.8);
    box(trim, side * 4.78, 4.32, .3, .1, .16, 7.8);
  }
  box(trim, 0, .12, BACK + .051, 9.8, .24, .11);
  box(trim, 0, 4.32, BACK + .051, 9.8, .16, .11);
  box(wall, 0, 4.49, BACK + .056, 9.8, .19, .12);
}

export function windowView({box, panel}, x, y, w, h, variant = 'garden') {
  const view = ctex('loc-window-' + variant, 400, 320, (g, random) => {
    const sky = g.createLinearGradient(0, 0, 0, 320);
    sky.addColorStop(0, variant === 'evening' ? '#9da8bc' : '#9eb7bd');
    sky.addColorStop(1, '#e7d4ae');
    g.fillStyle = sky;
    g.fillRect(0, 0, 400, 320);
    for (let i = 0; i < 15; i++) {
      const start = i * 31 - 20;
      const top = 177 + random() * 99;
      g.fillStyle = ['#acb5a5', '#8faaa2', '#bac1ad'][i % 3];
      if (variant === 'city') {
        g.fillRect(start, top, 32, 320 - top);
        g.fillStyle = '#e0d0ae';
        for (let j = 0; j < 4; j++) g.fillRect(start + 10, top + 9 + j * 19, 7, 9);
      } else {
        g.beginPath();
        g.ellipse(start, 327, 41, 340 - top, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
  const z = BACK + .14;
  box(WOOD, x, y, z, w + .16, h + .16, .16);
  panel(view, x, y, z + .083, w, h);
  box(LINEN, x, y, z + .11, .052, h, .07);
  box(LINEN, x, y + h * .17, z + .11, w, .052, .07);
  box(WOOD, x, y - h / 2 - .075, z + .11, w + .27, .1, .34);
}

export function rug({box}, x, z, w, depth, color, border) {
  const weave = ctex('loc-rug-' + color + border, 512, 512, (g) => {
    g.fillStyle = border;
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = color;
    g.fillRect(16, 17, 480, 478);
    g.strokeStyle = border;
    g.lineWidth = 2;
    g.strokeRect(23, 24, 466, 464);
    g.strokeStyle = '#fff1c727';
    for (let i = 0; i < 512; i += 4) {
      g.beginPath();
      g.moveTo(0, i);
      g.lineTo(512, i);
      g.stroke();
    }
  });
  const mat = box('#ffffff', x, .006, z, w, .012, depth, weave);
  mat.castShadow = false;
}

export function plant({ball, cylinder, rod}, x, y, z, size = 1) {
  cylinder('#ab755c', x, y + size * .15, z, size * .18, size * .13, size * .3);
  cylinder('#c18b70', x, y + size * .29, z, size * .194, size * .19, size * .055);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.399;
    const dx = Math.cos(a) * size * .24;
    const dz = Math.sin(a) * size * .24;
    const h = size * (.51 + (i % 4) * .13);
    rod('#65745c', [x, y + size * .27, z], [x + dx, y + h, z + dz], size * .013);
    const leaf = ball(['#75865e', '#566c52', '#8f9466'][i % 3], x + dx, y + h, z + dz, size * .21, size * .042, size * .091);
    leaf.rotation.set(0, -a, .46, 'YXZ');
  }
}

export function lamp({box, cylinder, ball}, x, y, z, size = 1) {
  cylinder(METAL, x, y + size * .033, z, .23 * size, .25 * size, .066 * size);
  box(METAL, x, y + size * .86, z, .058 * size, 1.7 * size, .058 * size);
  cylinder('#d2aa73', x, y + size * 1.74, z, .18 * size, .34 * size, .38 * size);
  ball('#e1c7a0', x, y + size * 1.56, z, .26 * size, .039 * size, .26 * size);
}

export function pendant({cylinder, ball}, x, y, z, scale = 1, color = '#a5785d') {
  cylinder(METAL, x, y + 1.27, z, .02, .02, 2.55);
  cylinder(color, x, y, z, .16 * scale, .34 * scale, .24 * scale);
  ball('#e2c8a4', x, y - .122 * scale, z, .29 * scale, .038 * scale, .29 * scale);
}

export function books({box}, x, y, z, count = 5) {
  for (let i = 0; i < count; i++) {
    const h = .19 + (i % 3) * .065;
    box(['#895850', '#65796e', '#b89566', '#766979'][i % 4], x + i * .093, y + h / 2, z, .081, h, .19);
    box(LINEN, x + i * .093, y + h * .74, z + .098, .055, .016, .009);
  }
}

export function shelf(d, x, z, w = 1.19, h = 2) {
  const {box} = d;
  box('#eed6bd', x, h / 2, z - .16, w, h, .09, beam());
  for (const side of [-1, 1]) box(WOOD, x + side * w / 2, h / 2, z, .085, h, .41);
  for (const y of [.12, h * .35, h * .65, h]) {
    box(WOOD, x, y, z, w, .074, .42);
    if (y < h) books(d, x - w * .39, y + .039, z + .09, Math.floor(w / .16));
  }
}

export function cabinet({box}, x, z, w, h, depth, color, counter = WOOD, y = 0) {
  box(color, x, y + h / 2, z, w, h, depth);
  box(counter, x, y + h, z, w + .08, .073, depth + .085);
  box(color, x, y + h * .52, z + depth / 2, w * .88, h * .82, .04);
  box(METAL, x, y + h * .81, z + depth / 2 + .036, w * .28, .037, .046);
}

export function art({panel, box}, x, y, w, h, palette = ['#d9c2a0', '#9c9a79', '#818e80', '#ae8570']) {
  const map = ctex('loc-art-' + palette.join(''), 320, 240, (g, r) => {
    g.fillStyle = palette[0];
    g.fillRect(0, 0, 320, 240);
    g.fillStyle = palette[3];
    g.beginPath();
    g.arc(222, 66, 24, 0, 7);
    g.fill();
    for (let j = 1; j < 4; j++) {
      g.fillStyle = palette[j];
      g.beginPath();
      g.moveTo(0, 95 + j * 28);
      for (let i = 0; i < 4; i++) g.quadraticCurveTo(i * 80 + 40, 45 + r() * 80 + j * 24, (i + 1) * 80, 87 + j * 30);
      g.lineTo(320, 240);
      g.lineTo(0, 240);
      g.fill();
    }
  });
  box(WOOD, x, y, BACK + .07, w + .09, h + .09, .1);
  panel(map, x, y, BACK + .125, w, h);
}

export function skyline({panel}, variant = 'park') {
  const map = ctex('loc-skyline-' + variant, 1024, 768, (g, r) => {
    const sky = g.createLinearGradient(0, 90, 0, 768);
    sky.addColorStop(0, '#7fa8bb');
    sky.addColorStop(.62, '#b0caca');
    sky.addColorStop(1, '#f4d8a8');
    g.fillStyle = sky;
    g.fillRect(0, 0, 1024, 768);
    for (const [x, y, w] of [[90,295,95],[370,345,88],[670,280,112],[950,323,91]]) {
      g.fillStyle = '#f8e5c188';
      g.beginPath();
      g.ellipse(x, y, w, 11, -.05, 0, Math.PI * 2);
      g.ellipse(x + 22, y - 8, w * .53, 18, -.04, 0, Math.PI * 2);
      g.fill();
    }
    for (let row = 0; row < 2; row++) {
      g.fillStyle = ['#a2afa0', '#879d8c'][row];
      g.beginPath();
      g.moveTo(0, 630);
      for (let x = 0; x < 1024; x += 64) {
        g.quadraticCurveTo(x + 32, 530 + row * 49 + r() * 90, x + 64, 610 + row * 52 + r() * 32);
      }
      g.lineTo(1024, 768);
      g.lineTo(0, 768);
      g.fill();
    }
  });
  panel(map, 0, 6.5, -9, 32, 15);
}
