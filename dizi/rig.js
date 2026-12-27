// Canvas 2D • diyalog portreleri. Yerel çizim birimi ≈ yüz genişliğinin 1/230'u.
(function (root) {
  'use strict';
  const ink = '#28192e',
    ivory = '#fff1d6',
    gold = '#ffce69';
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const sides = [-1, 1];
  const tones = {
    bal: ['#ffd6a0', '#ecaa7e', '#bc6758'],
    bugday: ['#f9bb82', '#d98963', '#a35349'],
    esmer: ['#eaa574', '#ba6c52', '#843e40'],
    gul: ['#ffe1bf', '#f4b597', '#c9786d'],
  };
  // Yüz, saç, renk, ten, giysi, kumaş, vurgu, kişiye özgü ayrıntılar.
  function role(face, hair, color, skin, outfit, cloth, accent, traits = {}) {
    return { face, hair, color, skin, outfit, cloth, accent, ...traits };
  }
  const CAST = {
    Ferit: role('square', 'part', '#392634', 'bugday', 'suit', '#245369', '#d8593e', {
      beard: 'anchor',
      nose: 'bulb',
      build: 1.1,
      eyeHeight: 28,
    }),
    Hasan: role('pear', 'bald', '#76606a', 'bal', 'vest', '#78414a', '#efcf99', {
      beard: 'walrus',
      old: true,
      build: 1.14,
    }),
    Elif: role('heart', 'wave', '#813438', 'gul', 'blouse', '#178e8b', '#ffe8b7', {
      lashes: true,
      freckles: true,
      eyeHeight: 33,
    }),
    Merve: role('oval', 'bun', '#392237', 'bal', 'jacket', '#ab4262', '#ffc361', {
      lashes: true,
      glasses: 'round',
    }),
    Cem: role('long', 'curls', '#2c2032', 'esmer', 'hoodie', '#465699', '#ffc966', {
      glasses: 'square',
      beard: 'shade',
      build: 0.91,
    }),
    Nermin: role('round', 'part', '#786373', 'bal', 'cardigan', '#32637b', '#ffcf69', {
      scarf: '#bd4256',
      old: true,
      lashes: true,
      build: 1.06,
    }),
    Bora: role('square', 'crop', '#272030', 'esmer', 'work', '#246a65', '#fcaf47', {
      beard: 'full',
      hat: 'cap',
      build: 1.13,
      eyeHeight: 27,
    }),
    Derya: role('heart', 'bob', '#362030', 'bugday', 'stripe', '#e48835', '#126965', {
      lashes: true,
      band: true,
      build: 0.94,
    }),
    Orhan: role('long', 'brush', '#43313b', 'bal', 'suit', '#543555', '#2db4a1', {
      beard: 'pencil',
      old: true,
      glasses: 'square',
    }),
    Zeynep: role('oval', 'wave', '#372336', 'esmer', 'jacket', '#257b80', '#e8a767', {
      lashes: true,
      scarf: '#e39146',
    }),
    Ali: role('round', 'tuft', '#552836', 'bal', 'hoodie', '#ba4835', '#ffc94e', {
      freckles: true,
      build: 0.89,
      eyeWidth: 31,
      eyeHeight: 35,
    }),
    Sevgi: role('pear', 'bun', '#a98e8b', 'gul', 'cardigan', '#814a74', '#60bbac', {
      lashes: true,
      old: true,
      glasses: 'round',
      build: 1.08,
    }),
    Vedat: role('pear', 'crop', '#47303b', 'bugday', 'work', '#355178', '#e06844', {
      hat: 'flat',
      beard: 'pencil',
      nose: 'bulb',
      eyeWidth: 24,
      eyeHeight: 26,
    }),
    Naz: role('long', 'bob', '#993e31', 'gul', 'stripe', '#26758f', '#c85356', {
      lashes: true,
      glasses: 'square',
      build: 0.93,
    }),
    Efe: role('oval', 'tuft', '#302032', 'bugday', 'jacket', '#49658f', '#f87d40', { beard: 'shade' }),
    Lale: role('round', 'curls', '#4d2433', 'bugday', 'blouse', '#b94b64', '#f7c757', {
      lashes: true,
      freckles: true,
    }),
  };
  const aliases = { R: 'Ferit', N: 'Hasan', S: 'Elif', K: 'Merve' };
  // Kapak yüksekliği, kaş açısı, kaş kalkışı, gülümseme, iris, asimetri
  const MOODS = {
    calm: [-0.86, 0.06, 0, 0.25, 1, 0],
    angry: [-0.43, -0.39, -2, -0.6, 0.93, 0],
    smug: [-0.11, 0.15, 3, 0.65, 1, 8],
    sly: [-0.25, -0.13, 1, 0.8, 0.96, 12],
    sad: [-0.46, 0.38, 2, -0.8, 1.04, 0],
    shock: [-1, 0.18, 11, -0.3, 0.6, 0],
    panic: [-1, 0.4, 10, -0.65, 0.72, 0],
    plead: [-1, 0.34, 5, -0.36, 1.24, 0],
    happy: [-0.96, 0.14, 6, 1, 1.05, 0],
    nervous: [-0.72, 0.28, 3, 0.12, 0.81, 5],
    cry: [-0.42, 0.47, 3, -1, 1.1, 0],
    surprised: [-1, 0.1, 10, 0, 0.85, 0],
    doubt: [-0.48, -0.15, 0, -0.24, 0.95, 14],
    bored: [0.01, 0.03, -3, -0.08, 1, 0],
    laugh: [-1, 0.13, 6, 1, 1, 0],
    stunned: [-1, 0, 4, 0, 0.46, 0],
  };

  function brushes(c) {
    function paint(shape, fill, w = 0, stroke = ink) {
      const p = typeof shape === 'string' ? new Path2D(shape) : shape;
      if (fill) {
        c.fillStyle = fill;
        c.fill(p);
      }
      if (w) {
        c.strokeStyle = stroke;
        c.lineWidth = w;
        c.stroke(p);
      }
      return p;
    }
    function oval(x, y, a, b, f, w = 0, r = 0) {
      const p = new Path2D();
      p.ellipse(x, y, a, b, r, 0, Math.PI * 2);
      return paint(p, f, w);
    }
    function box(x, y, a, b, r, f, w = 0) {
      const p = new Path2D();
      p.roundRect(x, y, a, b, r);
      return paint(p, f, w);
    }
    function grad(y, end, ...colors) {
      const g = c.createLinearGradient(0, y, 0, end);
      colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
      return g;
    }
    function at(x, y, r, draw, s = 1, h = 1) {
      c.save();
      c.translate(x, y);
      c.rotate(r);
      c.scale(s, h);
      try {
        draw();
      } finally {
        c.restore();
      }
    }
    function clip(p, draw) {
      c.save();
      c.clip(p);
      try {
        draw();
      } finally {
        c.restore();
      }
    }
    return { c, paint, oval, box, grad, at, clip, line: (p, w = 4, col = ink) => paint(p, null, w, col) };
  }

  // Her yüzün sağ yarısını tepeden çeneye çizip yansıt.
  const faces = {
    square: 'M0 -118 C94 -118 116 -74 116 -12 L116 40 Q116 114 36 114 H0',
    pear: 'M0 -125 Q106 -124 108 -26 C109 21 136 34 116 79 Q98 121 0 121',
    round: 'M0 -116 C78 -116 119 -69 119 4 C119 86 71 116 0 116',
    heart: 'M0 -118 Q117 -121 115 -6 Q114 72 73 93 Q30 116 0 116',
    oval: 'M0 -123 C82 -123 110 -72 110 1 Q110 119 0 119',
    long: 'M0 -132 Q106 -131 106 -35 L106 27 Q106 129 0 129',
  };
  function silhouette(face) {
    const p = new Path2D(faces[face]);
    const reverse = new Path2D();
    reverse.addPath(p, new DOMMatrix([-1, 0, 0, 1, 0, 0]));
    p.addPath(reverse);
    return p;
  }
  function eye(b, k, o, s) {
    const { oval, at, grad, paint, line, clip } = b;
    const [lid, angle, lift, , size, asym] = MOODS[o.mood];
    const rx = k.eyeWidth ?? (k.old ? 24 : k.glasses ? 25 : 28);
    const ry = k.eyeHeight ?? (k.old ? 26 : k.glasses ? 27 : 31);
    const [dx, dy] = o.look;
    const shut = o.blink,
      laugh = o.mood === 'laugh';
    const h = mix(lid - asym * s * 0.018, 0.19, shut) * ry;
    const slope = (o.mood === 'angry' ? -0.36 : angle * 0.43) * s * (1 - shut);
    const edge = 'M-34 ' + (h - 34 * slope) + ' Q0 ' + (h - 5) + ' 34 ' + (h + 34 * slope);
    at(s * 48, 6, 0, () => {
      if (shut > 0.92 || laugh) {
        line(laugh ? 'M-25 5Q0 -22 25 5' : 'M-25 2Q0 15 25 2', 5);
      } else {
        const white = oval(
          0,
          shut * ry * 0.19,
          rx,
          ry * (1 - shut),
          grad(-ry, ry, '#dac8da', '#fff8ed', '#fff7e8'),
        );
        clip(white, () => {
          at(dx * rx * 0.53 - s * 1.8, dy * ry * 0.48 + 3, 0, () => {
            const r = rx * 0.59 * size;
            oval(0, 0, r, r * 1.13, grad(-r, r, '#28172b', '#58303a', '#ac6041'), 2.8);
            oval(0, -2, r * 0.7, r * 0.87, '#211528');
            oval(-r * 0.38, -r * 0.5, r * 0.29, r * 0.29, '#fffdf3');
            oval(r * 0.44, r * 0.38, r * 0.13, r * 0.13, '#ffdfa4');
          });
          paint(edge + 'V-65H-34Z', grad(-ry, h, ...o.tone.slice(0, 2)), 4.5);
        });
        line(white, 4.5);
        if (k.lashes && shut < 0.4)
          at(
            0,
            0,
            0,
            () => {
              const y = Math.min(14, Math.max(-19, h + 21 * slope * s));
              const x = rx * Math.sqrt(1 - (y / ry) ** 2) - 2;
              line('M' + x + ' ' + y + 'l11 -12 M' + (x - 5) + ' ' + (y - 6) + 'l9 -12', 3.6);
            },
            s,
            1,
          );
      }
      if (k.old) line('M-17 34q14 7 29 2', 2.5, '#7f3f4680');
      const rise = lift + s * asym * 0.65;
      const y = -ry - (k.glasses ? 25 : 15) - (k.hat ? rise * 0.56 : rise);
      at(
        0,
        y,
        (s * angle + asym * 0.016) * (k.glasses ? 0.65 : 1),
        () => {
          paint('M-30 0Q-28 -8 -8 -8 Q17 -8 32 2 Q36 8 26 7 Q1 1 -20 8 Q-32 10 -30 0Z', k.color, 2.7);
        },
        s * (k.lashes ? 0.92 : 1.07),
        k.lashes ? 0.64 : 1,
      );
      if (['plead', 'cry'].includes(o.mood)) {
        oval(-7, ry - 5, 12, 4, '#c8f4ffdc');
        if (o.mood === 'cry') paint('M-11 29Q-12 48 -17 59Q-16 71 -5 66Q1 62 -4 54L-3 29', '#9fdcf7', 2);
      }
    });
  }
  function mouth(b, k, o) {
    const { at, oval, paint, clip, line, box } = b;
    const [, , , smile, , asym] = MOODS[o.mood];
    const round = o.viseme === 'round',
      teeth = o.viseme === 'teeth' || (!o.speaking && !o.viseme && o.mood === 'nervous');
    const open = o.viseme === 'closed' ? 0 : teeth ? 0.32 : o.open;
    const r = round ? 13 : o.viseme === 'wide' ? 32 : 21 + Math.abs(smile) * 4 + open * 3;
    const y = k.beard === 'walrus' ? 93 : k.beard === 'pencil' ? 82 : 74;
    at(asym * 0.55, y, -asym * 0.012, () => {
      if (open < 0.035) {
        line('M-' + r + ' 0Q0 ' + smile * 22 + ' ' + r + ' ' + -asym * 0.56, 4.7);
        if (asym) line('M22 -9l8 5', 3);
        return;
      }
      const h = open * (round ? 22 : 20);
      const p = paint(
        `M${-r} ${-h * 0.47} Q${-r} ${-h} 0 ${-h + smile * 3} Q${r} ${-h} ${r} ${-h * 0.47} Q${r} ${h * 1.2} 0 ${h * 1.2} Q${-r} ${h * 1.2} ${-r} ${-h * 0.47}Z`,
        teeth ? ivory : '#581932',
      );
      clip(p, () => {
        if (teeth) line('M-36 0H36', 1.8, '#b99384');
        else {
          if (!round) box(-34, -32, 68, 32 - h * 0.3, 5, ivory, 2.7);
          oval(3, h * 1.19, r * 0.69, h * 0.46, '#fa6a7c', 2);
        }
      });
      line(p, 4.3);
    });
  }
  function hair(b, k) {
    const { paint, at, line, oval, grad } = b;
    const f = grad(-159, 5, k.color, k.color, '#27182c'),
      shine = '#ffe0b835';
    if (k.scarf) {
      paint('M-118 -10Q-96 -60 -52 -78Q-16 -56 114 -57V-142H-118Z', k.color, 4);
      line('M-38 -87Q-14 -67 33 -66', 4, shine);
    } else if (k.hat || k.hair === 'crop') {
      paint('M-109 12Q-129 -74 -90 -101Q-12 -156 91 -94Q128 -67 109 12L91 -57Q43 -48 -64 -72L-89 -52Z', f, 5);
    } else if (k.hair === 'bald') {
      for (const s of sides)
        at(
          0,
          0,
          0,
          () => {
            paint('M109 18Q90 -7 91 -50L97 -43L100 -74Q118 -49 109 18Z', k.color, 4);
            line('M103 -41L105 -17', 3, shine);
          },
          s,
          1,
        );
      oval(-41, -94, 26, 7, '#fff5c680', 0, -0.32);
      oval(-76, -78, 5, 4, '#fff5c680');
    } else if (k.hair === 'curls') {
      paint(
        'M-112 11Q-128 -11 -123 -43C-158 -57 -141 -103 -115 -103C-129 -144 -84 -163 -58 -149C-37 -181 21 -176 30 -153C68 -174 110 -149 104 -120C143 -126 156 -73 125 -56Q131 -22 108 6L95 -62Q60 -44 35 -76Q-2 -50 -34 -78Q-63 -51 -92 -64Z',
        f,
        5,
      );
      line('M-115 -103Q-99 -107 -84 -95M-58 -149Q-64 -129 -49 -121M104 -120Q83 -119 79 -100M35 -76L40 -89', 4);
      line(
        'M-105 -121Q-92 -139 -66 -126 M-39 -144Q-13 -162 7 -143T58 -139 M-56 -101Q-34 -114 -15 -100T24 -98',
        7,
        shine,
      );
    } else if (k.hair === 'brush') {
      paint(
        'M-107 8Q-125 -28 -111 -83C-107 -126 -72 -157 -26 -150Q-49 -163 -35 -172Q-12 -156 19 -158C88 -164 134 -99 108 5L84 -60Q60 -92 14 -80L-19 -86Q-74 -99 -86 -48Z',
        f,
        5,
      );
      for (const s of sides)
        at(
          0,
          0,
          0,
          () => {
            paint('M109 6L85 -56Q79 -68 64 -76Q88 -72 100 -86Q116 -58 109 6Z', '#ad9393', 4);
          },
          s,
          1,
        );
      line('M-92 -91Q-81 -129 -36 -132M-69 -96Q-44 -124 -5 -112M13 -134Q60 -147 87 -106', 5, shine);
    } else if (k.hair === 'tuft') {
      paint(
        'M-110 4Q-136 -39 -115 -87L-140 -81Q-127 -117 -85 -123L-102 -143Q-64 -151 -42 -138Q-14 -170 41 -161L26 -142Q125 -145 121 -68L109 3L86 -70Q35 -56 9 -84Q-34 -65 -81 -72L-63 -82Q-99 -76 -110 4Z',
        f,
        5,
      );
      line('M-95 -104Q-63 -119 -41 -111Q-6 -140 35 -125M23 -105Q66 -85 90 -95', 6, shine);
    } else if (k.hair === 'wave' || k.hair === 'bob' || k.hair === 'bun') {
      paint(
        'M-111 9C-146 -57 -105 -134 -40 -136Q-6 -151 34 -132C105 -142 141 -58 109 16L91 -42Q29 -62 -35 -91Q-55 -57 -94 -47Z',
        f,
        5,
      );
      paint('M-40 -113Q3 -75 78 -72Q36 -65 -40 -113 M-101 -73Q-86 -113 -49 -114Q-80 -96 -101 -73', shine);
      line('M-35 -91Q-29 -108 -11 -116', 3.5);
      if (k.band) {
        paint('M-118 -28C-133 -175 139 -175 116 -28C103 -149 -99 -149 -118 -28Z', k.accent, 4);
        oval(80, -94, 14, 12, gold, 4);
      }
    } else {
      paint(
        'M-111 14Q-142 -99 -72 -116Q-7 -154 70 -135Q97 -132 118 -148Q130 -111 109 -90Q125 -66 110 7L88 -66Q-2 -62 -68 -85L-89 -56Z',
        f,
        5,
      );
      line('M-68 -85Q-54 -101 -49 -108M109 -90Q100 -77 88 -66', 4);
      line('M-40 -107C-8 -132 57 -98 94 -118M-36 -94Q22 -83 65 -94', 5, shine);
      if (k.old)
        for (const s of sides)
          at(0, 0, 0, () => paint('M110 7L88 -66L106 -81Q116 -56 110 7Z', '#a9969b', 4), s, 1);
    }
    if (k.hat) {
      paint(
        k.hat === 'cap'
          ? 'M-121 -74Q-120 -174 0 -174Q120 -174 121 -74Z'
          : 'M-131 -78C-151 -116 -55 -166 40 -162Q126 -151 126 -77Z',
        k.cloth,
        5,
      );
      line('M-20 -157Q15 -130 16 -85', 3, '#2a18395e');
      paint('M-116 -73Q-50 -108 116 -79Q158 -70 150 -57Q141 -50 91 -56Q-38 -78 -116 -73Z', k.accent, 5);
      if (k.hat === 'cap') oval(-26, -116, 18, 17, k.accent, 3);
    }
  }
  function face(b, k, o) {
    const { paint, at, oval, line, grad, clip, box, c } = b;
    const [light, skin, dark] = o.tone;
    if (k.scarf) {
      paint('M-146 9C-151 -210 154 -211 146 9Q142 149 0 150Q-146 149 -146 9Z', k.scarf, 6);
      for (let i = 0; i < 14; i++) {
        const a = (i * Math.PI) / 7;
        at(Math.cos(a) * 130, Math.sin(a) * 134 - 4, a, () => {
          for (let j = 0; j < 5; j++) at(0, 0, j * 1.257, () => oval(5, 0, 4, 3, ivory));
          oval(0, 0, 3, 3, gold);
        });
      }
      paint('M0 150Q-51 147 -70 197Q-31 192 0 162Q19 203 62 210Q55 170 0 150Z', k.scarf, 5);
      oval(0, 150, 21, 16, k.scarf, 5);
      oval(0, 149, 8, 8, gold, 3);
    } else
      for (const s of sides)
        at(
          0,
          0,
          0,
          () => {
            oval(111, 15, 24, 31, skin, 5);
            line('M117 7Q135 5 122 26', 3, dark);
            if (k.lashes) oval(119, 47, 9, 12, gold, 3);
          },
          s,
          1,
        );
    const p = paint(silhouette(k.face), grad(-106, 131, light, skin, skin, dark));
    clip(p, () => {
      paint('M-126 7Q-99 109 0 103Q101 105 128 3V142H-126Z', '#7329462e');
      if (k.beard === 'shade' || k.beard === 'full') {
        paint(
          'M-119 -12Q-91 60 -41 47Q0 35 41 47Q96 59 119 -12V136H-119Z',
          k.beard === 'full' ? k.color : '#46203666',
        );
        if (k.beard === 'shade')
          for (let x = -91; x < 95; x += 10) line(`M${x} ${101 - x * x * 0.004}l2 4`, 2, '#28192e85');
      }
      if (k.old) line('M-33 -75q29 -6 61 0M-22 -84q31 -6 62 0', 2.5, '#8c413e6e');
      for (const s of sides)
        at(
          77 * s,
          48,
          0,
          () => {
            const g = c.createRadialGradient(0, 0, 0, 0, 0, 37);
            g.addColorStop(0, '#ee585675');
            g.addColorStop(1, '#e74d4600');
            if (k.beard !== 'full') oval(0, 0, 38, 38, g);
            if (k.freckles)
              for (const [x, y] of [
                [-12, 0],
                [0, -5],
                [9, 4],
                [-3, 7],
              ])
                oval(x, y, 2.1, 2.2, '#82343e99');
            if (k.old) line('M-5 10q-6 10 1 20', 2.6, '#7a343e80');
          },
          s,
          0.6,
        );
      if (k.scarf) hair(b, k);
    });
    line(p, 5.5);
    if (!k.scarf) hair(b, k);
    at(o.yaw * 15, 0, 0, () => {
      if (k.beard === 'anchor') paint('M-46 75Q-46 43 0 48Q48 44 46 76Q44 110 0 111Q-46 111 -46 75Z', k.color, 4);
      if (k.beard === 'anchor' || k.beard === 'full') oval(0, 75, 36, 23, skin);
      for (const s of sides) eye(b, k, o, s);
      if (k.glasses) {
        for (const s of sides)
          at(
            48 * s,
            6,
            0,
            () => {
              line('M40 -8L63 -16', 6);
              if (k.glasses === 'round') oval(0, 0, 41, 40, '#fff8dc17', 6);
              else box(-41, -35, 82, 72, 21, '#fff8dc17', 6);
              line('M-29 -16l8 -8', 3, '#fff5dd9c');
            },
            s,
            1,
          );
        line('M-7 4Q0 -3 7 4', 5);
      }
      mouth(b, k, o);
      if (k.beard === 'walrus' || k.beard === 'pencil') {
        for (const s of sides)
          at(
            0,
            48,
            0,
            () => {
              paint('M0 4Q39 -7 73 26L47 25L55 31Q21 31 0 20Z', k.color, 4);
              line('M11 10Q31 6 47 17', 3, '#ffdfbc44');
            },
            s * (k.beard === 'walrus' ? 1 : 0.77),
            k.beard === 'walrus' ? 0.86 : 0.59,
          );
      }
      if (k.nose === 'bulb' || k.beard === 'walrus') {
        paint('M-17 42C-12 20 10 20 17 42C25 59 -24 59 -17 42Z', grad(29, 53, light, dark), 4);
        oval(-4, 35, 6, 3, '#fff0b69e');
      } else if (k.old || k.scarf) oval(0, 43, 10, 9, skin, 3.5);
      else line('M-2 35Q10 46 0 47H-4', 3.2, '#793949');
      if (o.mood === 'panic' || o.mood === 'nervous') paint('M-96 -27Q-116 0 -97 2Q-81 1 -96 -27Z', '#93dcf6', 3);
    });
  }
  function backHair(b, k) {
    const { paint, oval, line } = b;
    if (k.scarf) paint('M-146 5L-157 216Q0 173 157 216L146 5Z', k.scarf, 5);
    else if (k.hair === 'bun') {
      oval(37, -132, 64, 55, k.color, 5);
      line('M-5 -153Q17 -184 59 -165', 6, '#ffdfbf40');
    } else if (k.hair === 'wave' || k.hair === 'bob') {
      paint(
        k.hair === 'wave'
          ? 'M-117 -67Q-143 1 -136 60C-168 89 -130 121 -151 162Q-180 235 -111 221L125 221Q175 218 141 144Q156 121 132 71Q145 7 109 -67Z'
          : 'M-122 -41L-144 105Q0 159 144 105L118 -48Z',
        k.color,
        5,
      );
    }
  }
  function body(b, k) {
    const { paint, line, box, oval, grad, at, clip } = b;
    const { cloth, accent, outfit } = k;
    const suit = outfit === 'suit',
      vest = outfit === 'vest',
      hoodie = outfit === 'hoodie';
    at(
      0,
      0,
      0,
      () => {
        const p = paint(
          'M-137 650L-134 217Q-136 154 -93 138Q-46 119 0 119Q46 119 93 138Q136 154 134 217L137 650Z',
          grad(100, 520, cloth, cloth, '#30213b'),
          5,
        );
        clip(p, () => {
          paint(
            'M-145 183Q-80 204 -92 349L-67 326L-92 378L-98 620H-145 M140 164Q82 223 97 330L64 310L94 365V620H147',
            '#190e303d',
          );
          if (suit || vest) {
            paint('M-72 119L0 302L72 119Z', ivory, 4);
            paint('M-17 154H17L10 181L20 264L0 303L-20 264L-10 181Z', accent, 4);
            line('M-10 181H10', 3);
            for (const s of sides)
              at(
                0,
                0,
                0,
                () => {
                  paint('M0 145L43 117L62 136L30 175Z', '#fff9e7', 4);
                  if (suit) {
                    paint('M55 125L96 155L73 175L87 193L0 308Z', cloth, 4);
                    line('M58 139L85 155L66 174', 3, '#ffefd434');
                  } else line('M48 158L0 294', 6, accent);
                },
                s,
                1,
              );
            line('M0 301L-7 421V650', 4);
            line('M48 256l46 -5', 13, ink);
            line('M48 255l46 -5', 7, ivory);
          } else if (hoodie) {
            paint('M-86 136Q-83 180 0 215Q80 182 87 134L50 115H-60Z', cloth, 5);
            paint('M-62 130L0 195L62 130Z', '#302139', 4);
            paint('M-70 455L-40 369H40L70 455Z', cloth, 4);
            line('M-37 196L-31 280M36 198L31 255', 6, ivory);
            box(-36, 269, 10, 24, 4, accent, 3);
            box(26, 247, 10, 24, 4, accent, 3);
          } else if (outfit === 'work') {
            line('M0 167V640', 5);
            for (const s of sides)
              at(
                0,
                0,
                0,
                () => {
                  paint('M0 149L44 118L78 151L46 189Z', accent, 4);
                  box(23, 223, 63, 71, 7, cloth, 4);
                  paint('M23 223H86V241L56 252L23 241Z', accent, 4);
                  oval(55, 240, 4, 4, gold, 2);
                },
                s,
                1,
              );
          } else if (outfit === 'blouse') {
            paint('M-77 117Q-82 193 0 173Q82 193 77 117Z', accent, 4);
            line('M0 166V640', 3);
            for (let i = 0; i < 4; i++)
              for (const s of sides)
                at(s * 54, 220 + i * 62, i * 0.7, () => {
                  for (let j = 0; j < 5; j++) at(0, 0, j * 1.257, () => oval(7, 0, 6, 3, accent));
                  oval(0, 0, 3, 3, ivory);
                });
          } else {
            const inner = paint('M-55 120L-46 200L-64 620H64L46 200L55 120Z', ivory, 4);
            if (outfit === 'stripe')
              clip(inner, () => {
                for (let y = 202; y < 620; y += 35) line(`M-70 ${y}q70 12 140 0`, 8, accent);
              });
            for (const s of sides)
              at(
                0,
                0,
                0,
                () => {
                  if (outfit === 'jacket') {
                    paint('M52 127L91 149L66 181L82 201L51 304L44 192Z', cloth, 4);
                    line('M56 144L79 151L58 179', 3, '#ffebd555');
                  } else line('M56 134L52 201L67 620', 6, accent);
                },
                s,
                1,
              );
            line('M-38 143Q0 216 38 143', 3);
            oval(0, 183, 10, 13, accent, 3);
          }
          if (!hoodie && outfit !== 'stripe')
            for (let y = suit || vest ? 335 : 212; y < 528; y += 62) {
              const x = outfit === 'jacket' || outfit === 'cardigan' ? 68 : outfit === 'work' ? 9 : 3;
              oval(x, y, 7, 7, gold, 3);
              oval(x - 2, y - 2, 2, 2, ivory);
            }
          paint('M-137 140Q0 190 137 140V91H-137Z', '#3c193541');
        });
      },
      k.build ?? 1,
      1,
    );
    paint('M-37 68H37V133Q0 166 -37 133Z', grad(90, 155, tones[k.skin][2], tones[k.skin][1]), 4.5);
    if (hoodie) line('M-39 140Q0 174 39 140', 6, k.accent);
  }
  // Sağ yarıda düşeyden dışa açılar (derece). Aynalama tüm zinciri kapsar.
  const rest = [13, -8, 'relax'],
    desk = [41, -83, 'fist'],
    waist = [48, -56, 'fist'];
  const offer = [27, 133, 'offer', 1.49],
    raise = [58, 172, 'palm'];
  const POSES = {
    rest: [rest, rest],
    stop: [rest, raise],
    point: [desk, [34, 137, 'index', 1.36]],
    akimbo: [waist, waist],
    shrug: [offer, offer],
    up: [
      [114, 183, 'palm'],
      [114, 183, 'palm'],
    ],
    plead: [
      [23, -126, 'offer', -1.09],
      [23, -126, 'offer', -1.09],
    ],
    finger: [desk, [53, 187, 'index', 0.07]],
    hold: [
      [42, -104, 'fist'],
      [42, -104, 'fist'],
    ],
    keyhold: [desk, [51, 186, 'fist']],
    phone: [rest, [110, 206, 'fist']],
    open: [
      [49, 144, 'palm'],
      [49, 144, 'palm'],
    ],
    rail: [offer, desk],
    desk: [desk, desk],
    explain: [desk, offer],
    wave: [waist, [69, 170, 'palm']],
    yes: [rest, [45, 181, 'thumb']],
    insist: [waist, [49, 168, 'fist']],
    welcome: [offer, raise],
    cheer: [
      [104, 179, 'fist'],
      [104, 179, 'fist'],
    ],
  };
  const rad = Math.PI / 180;
  function joint(k, s, angles) {
    const [upper, lower] = angles.map((a) => a * rad);
    const shoulder = [108 * (k.build ?? 1), 181];
    const step = ([x, y], a, l) => [x + l * Math.sin(a), y + l * Math.cos(a)];
    const elbow = step(shoulder, upper, 109);
    const wrist = step(elbow, lower, 112);
    return { s, shoulder, elbow, wrist, upper, lower };
  }
  function pose(k, o, i) {
    const get = (name) => {
      const spec = POSES[name][i];
      if (name !== 'plead') return spec;
      // Parmak uçları, dar veya geniş gövdede de göğsün ortasında buluşur.
      const { upper, lower } = reach(k, sides[i], 75, 225);
      return [upper / rad, lower / rad, spec[2], spec[3]];
    };
    const to = get(o.arms ?? 'rest'),
      from = get(o.previousArms ?? o.arms ?? 'rest');
    const u = clamp(o.poseMix ?? 1),
      t = u * u * (3 - 2 * u);
    const angles = [0, 1].map((j) => mix(from[j], to[j], t));
    const hand = t < 0.5 ? from[2] : to[2];
    const offset = (a) =>
      a[3] == null ? 0 : Math.atan2(Math.sin(a[3] + a[1] * rad - Math.PI), Math.cos(a[3] + a[1] * rad - Math.PI));
    return {
      ...joint(k, sides[i], angles),
      hand,
      angle: Math.PI - angles[1] * rad + mix(offset(from), offset(to), t),
    };
  }
  function sleeve(b, k, a) {
    const { at, paint, oval, line, grad } = b;
    const cloth = k.outfit === 'vest' ? '#f6e2c2' : k.cloth;
    // Çakışan uçları tek dış konturla birleştir. Önkol dirsekte daralır.
    const upper = 'M-29 0C-29 -39 29 -39 29 0L26 109A26 26 0 0 1 -26 109Z';
    const lower = 'M-26 0A26 26 0 0 1 26 0L21 108L-21 108Z';
    const segment = (start, ang, shape, w) => {
      at(...start, -ang, () => {
        if (w) line(shape, w);
        else {
          paint(shape, cloth);
          paint(shape, grad(-26, 120, '#ffffff13', '#ffffff00', '#1c0c2a29'));
          paint(
            shape === upper ? 'M-24 2Q-25 -14 -10 -19Q-18 -11 -17 2L-17 80Z' : 'M-20 11L-17 88L-12 84Z',
            '#fff4d51c',
          );
        }
      });
    };
    for (const w of [9, 0]) {
      segment(a.shoulder, a.upper, upper, w);
      segment(a.elbow, a.lower, lower, w);
    }
    at(...a.elbow, -a.lower, () => {
      if (Math.abs(Math.sin((a.upper - a.lower) / 2)) > 0.39)
        line(Math.sin(a.lower - a.upper) > 0 ? 'M-26 17Q-25 7 -20 4' : 'M26 17Q25 7 20 4', 3.6);
      paint('M-23 91Q0 96 23 91L23 111Q0 116 -23 111Z', k.outfit === 'suit' ? ivory : cloth, 4);
      if (k.outfit === 'hoodie' || k.outfit === 'work') line('M-19 100Q0 104 19 100', 4, k.accent);
      else oval(13, 102, 3.6, 3.6, gold, 2);
    });
  }
  function hand(b, o, type) {
    const { paint, line, grad, clip, oval } = b;
    const [light, skin, dark] = o.tone;
    const f = grad(-60, 8, light, skin, skin, dark);
    if (type === 'palm') {
      const p = paint(
        'M-15 2Q-22 -2 -26 -17L-38 -33C-45 -45 -34 -51 -26 -43L-20 -37L-26 -63C-29 -77 -14 -79 -12 -67L-8 -49L-9 -75C-10 -88 6 -88 6 -75L6 -50L10 -71C12 -82 26 -80 24 -66L20 -44L25 -56C30 -65 41 -60 37 -48L29 -22Q25 -6 15 2Z',
        f,
        4,
      );
      clip(p, () => paint('M-33 -36Q-17 -36 -11 -20Q-5 -8 19 -12L18 8H-25Z', '#c34e432b'));
      line('M-22 -33Q-7 -30 -6 -17M-4 -38Q7 -34 19 -39', 2.6, dark);
    } else if (type === 'offer') {
      paint(
        'M-16 3Q-26 -6 -23 -24L-7 -44L-7 -64Q-6 -73 1 -69Q7 -75 13 -68C23 -67 21 -55 23 -46Q27 -32 23 -16Q22 -6 16 2Z',
        f,
        4,
      );
      line('M1 -69L2 -47M13 -68L13 -48', 2.8);
      paint('M-18 0Q-33 -14 -32 -26L-30 -42C-27 -54 -15 -50 -16 -40L-17 -30Q-7 -24 -6 -17', skin, 3.8);
    } else if (type === 'relax') {
      paint('M-15 2Q-22 -11 -19 -27L-15 -46C-13 -56 -4 -57 0 -51Q7 -61 14 -51Q25 -47 24 -29Q25 -13 15 2Z', f, 4);
      line('M0 -51L-1 -36M14 -51L13 -34', 3);
      paint('M-18 -10Q-27 -34 -18 -39Q-12 -43 -9 -36L-7 -23', skin, 3.6);
    } else {
      const finger = type === 'index';
      if (type === 'thumb') {
        paint(
          'M-15 2Q-32 -3 -30 -25Q-29 -33 -20 -43L-16 -65C-13 -78 1 -75 0 -62L-2 -43L16 -44Q29 -44 25 -32Q32 -28 27 -19Q31 -11 23 -5L15 2Z',
          f,
          4,
        );
        line('M25 -32L6 -32M27 -19L6 -19M23 -5L8 -6', 3.1);
        line('M-4 -42Q-10 -37 -5 -32', 2.4, dark);
        return;
      }
      paint(
        finger
          ? 'M-15 2Q-30 -6 -25 -35L-24 -75C-24 -89 -6 -89 -6 -74L-5 -50Q5 -55 11 -47Q22 -50 24 -38Q33 -35 27 -13Q25 -3 15 2Z'
          : 'M-15 2Q-29 -8 -24 -34Q-23 -48 -10 -47Q-3 -56 8 -49Q22 -52 23 -41Q33 -39 27 -14Q25 -4 15 2Z',
        f,
        4,
      );
      line('M-5 -48L-5 -36M11 -46L10 -32M24 -38L22 -26', 3);
      paint('M-22 -11Q-32 -33 -14 -37L2 -35Q17 -32 9 -22Q6 -18 -8 -21L-10 -15', skin, 4);
      oval(-13, -31, 5, 2, '#fff1bb62');
    }
  }
  function arms(b, k, o) {
    const doc = documents.includes(o.prop);
    const pair = sides.map((s, i) => (doc ? reach(k, s, 113, 265) : pose(k, o, i)));
    if (o.prop === 'phone') {
      const tilt = o.tilt ?? 0;
      pair[1] = reach(
        k,
        1,
        151 * Math.cos(tilt) + 44 * Math.sin(tilt) + (o.headX ?? 0) / 1.8,
        92 + 151 * Math.sin(tilt) - 44 * Math.cos(tilt),
      );
    } else if (o.prop && !doc) pair[1] = joint(k, 1, [58, 189]);
    for (const a of pair)
      b.at(
        0,
        0,
        0,
        () => {
          sleeve(b, k, a);
          if (!doc) {
            if (o.prop && a.s === 1) held(b, o, a);
            else b.at(...a.wrist, a.angle, () => hand(b, o, a.hand));
          }
        },
        a.s,
        1,
      );
    if (doc) documentProp(b, o, pair);
  }
  // İki kemik için dış dirsek çözümü. Sabit belgeyi oyuncunun enine göre esnetme.
  function reach(k, s, x, y) {
    const dx = x - 108 * (k.build ?? 1),
      dy = y - 181,
      d = Math.hypot(dx, dy);
    if (d <= 3 || d >= 221) throw new RangeError('Bilek hedefi erişim dışında');
    const dir = Math.atan2(dx, dy);
    const bend = Math.sign(dy) || 1;
    const upper = dir + bend * Math.acos((d * d + 109 ** 2 - 112 ** 2) / (218 * d));
    const lower = dir - bend * Math.acos((d * d + 112 ** 2 - 109 ** 2) / (224 * d));
    return joint(k, s, [upper / rad, lower / rad]);
  }
  const documents = ['paper', 'folder', 'folder2', 'contract', 'ledger'];
  const PROPS = [...documents, 'phone', 'keys', 'tea', 'bread'];
  function documentProp(b, o, pair) {
    const { box, oval, line, paint, at, grad } = b;
    const plain = o.prop === 'paper' || o.prop === 'contract';
    const ledger = o.prop === 'ledger';
    const base = plain ? ivory : o.prop === 'folder2' ? '#278479' : ledger ? '#653753' : '#ac3946';
    for (const a of pair) oval(a.s * 96, 250, 25, 28, o.tone[1], 4);
    if (!plain && !ledger) {
      paint('M-97 199V170Q-97 162 -89 162H-28L-15 175H94V199Z', base, 4);
      box(-89, 172, 161, 30, 4, ivory, 3);
    }
    box(-99, 179, 198, 148, 7, base, 5);
    if (ledger) {
      box(-93, 184, 16, 138, 5, '#39283d', 2);
      for (const y of [201, 218, 289, 306]) line('M-93 ' + y + 'h16', 4, gold);
      line('M80 182V324', 6, gold);
    }
    if (!plain) {
      line('M-82 183V323', 4, '#46203a75');
      box(-62, 204, 129, 55, 4, ivory, 3);
      line('M-40 223H45M-23 239H24', 5);
      line('M-65 304H73', 3, gold);
    } else {
      line('M-49 201H49', 6);
      line('M-65 220H65M-65 233H58M-65 246H16M-65 259H65', 3, '#af8976');
      if (o.prop === 'contract') {
        oval(-39, 292, 18, 18, '#be5955');
        oval(-39, 292, 14, 14, ivory);
        oval(-39, 292, 11, 11, '#be5955');
        line('M5 301Q43 259 19 300Q48 278 45 296L69 291', 3, '#465681');
      } else line('M-65 277H65M-65 290H36', 3, '#af8976');
    }
    for (const a of pair)
      at(
        a.s * 99,
        250,
        0,
        () => {
          paint(
            'M8 21Q21 11 17 -1Q12 -19 -9 -19L-25 -16C-42 -13 -36 3 -24 3L-12 2Q-12 13 -3 16',
            grad(-17, 18, ...o.tone),
            4,
          );
          line('M-26 -9L-19 -10', 3, '#fff2c370');
        },
        a.s,
        1,
      );
  }
  function held(b, o, a) {
    const { at, box, paint, oval, line, grad } = b;
    const f = grad(-46, 5, ...o.tone);
    const phone = o.prop === 'phone',
      tea = o.prop === 'tea';
    at(...a.wrist, phone ? -0.15 : 0, () => {
      oval(0, -19, 25, 29, f, 4);
      if (phone) {
        box(-40, -94, 54, 104, 10, '#394568', 5);
        box(-34, -87, 28, 29, 7, '#20203c', 2);
        for (const [x, y] of [
          [-26, -78],
          [-15, -68],
        ])
          oval(x, y, 5, 5, '#6ba1bf', 2);
        line('M6 -77V-46', 3, '#8195bc');
      } else if (tea) {
        paint('M-30 -67Q-17 -44 -28 -19Q-40 16 0 15Q40 16 28 -19Q17 -44 30 -67Z', '#ffd6a4', 4);
        paint(
          'M-23 -53Q-17 -42 -25 -16Q-34 11 0 11Q34 11 25 -16Q17 -42 23 -53Z',
          grad(-53, 10, '#b83913', '#662031'),
          2,
        );
        oval(0, -67, 30, 5, ivory, 3);
        line('M-16 -50L-17 -39', 4, ivory);
      } else if (o.prop === 'keys') {
        at(-28, -8, 0.14 * Math.sin(o.t * 4), () => {
          paint('M-12 18L-33 73L-18 80L-13 70L-19 65L-7 61L0 21Z', gold, 4);
          paint('M0 21L15 86L35 81L33 70L24 72L22 60L28 58L25 49L20 50L13 16Z', '#bfcee1', 4);
          oval(0, 0, 21, 22, null, 9);
          line(oval(0, 0, 21, 22), 4, '#ced6de');
        });
      } else {
        box(-23, -130, 51, 135, 25, '#eaa247', 4);
        line('M-12 -102l26 10M-13 -79l29 10', 6, '#a85130');
        paint('M-40 -52L-20 -45L0 -51L19 -45L39 -52L30 57H-29Z', '#e5b578', 4);
        line('M-25 -31L-20 43L18 47', 3, '#aa744f');
      }
      if (phone || tea || o.prop === 'bread') {
        const x = phone ? 14 : tea ? 25 : 32;
        at(x, -15, 0, () => {
          paint('M-12 20Q6 22 13 10Q22 -8 10 -20Q7 -27 -11 -26Q-22 -24 -18 -14Q-27 -8 -19 0Q-22 9 -13 12Z', f, 4);
          line('M-18 -14L-1 -14M-19 0L-5 0', 3);
        });
      } else {
        hand(b, o, 'fist');
        line('M-43 -20Q-31 -37 -16 -26', 8);
        line('M-43 -20Q-31 -37 -16 -26', 3.6, '#ced6de');
      }
    });
  }
  function person(c, who, options = {}) {
    const name = Object.hasOwn(aliases, who) ? aliases[who] : who;
    if (!Object.hasOwn(CAST, name)) throw new Error('Karakter bulunamadı: ' + who);
    const k = { ...CAST[name], ...options.style };
    for (const [value, choices] of [
      [options.mood, MOODS],
      [options.arms, POSES],
      [options.previousArms, POSES],
      [k.skin, tones],
      [k.face, faces],
    ]) {
      if (value != null && !Object.hasOwn(choices, value)) throw new Error('Tanımsız seçenek: ' + value);
    }
    const t = options.t ?? 0,
      phase = (t + name.charCodeAt(0) * 0.37) % 3.77;
    if (options.prop && !PROPS.includes(options.prop)) throw new Error('Eşya bulunamadı: ' + options.prop);
    const limit = (x) => Math.max(-1, Math.min(1, x));
    const o = {
      ...options,
      t,
      tone: tones[k.skin],
      look: (options.look ?? [0, 0]).map(limit),
      mood: options.mood ?? 'calm',
      yaw: limit(options.yaw ?? 0),
      speaking: options.open != null,
      open: clamp(options.open ?? { shock: 0.78, panic: 0.45, laugh: 0.85, surprised: 0.34 }[options.mood] ?? 0),
      blink: clamp(options.blink ?? (options.noBlink || phase > 0.15 ? 0 : Math.sin((phase * Math.PI) / 0.15))),
    };
    const b = brushes(c);
    const breath = options.still ? 0 : Math.sin(t * 2.2 + name.length) * 2;
    b.at(
      0,
      breath,
      0,
      () => {
        c.lineJoin = c.lineCap = 'round';
        const head = (draw) =>
          b.at((o.headX ?? 0) / 1.8, 92, o.tilt ?? 0, () => b.at(0, -92, 0, () => draw(b, k, o)));
        head(backHair);
        body(b, k);
        head(face);
        arms(b, k, o);
      },
      1.8,
      1.8,
    );
  }
  const api = { person, draw: person, CAST, MOODS, POSES, PROPS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DiziRig = api;
})(globalThis);
