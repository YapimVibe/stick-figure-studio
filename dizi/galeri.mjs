// Statik kontrol sayfaları. Tüm hücreler doğrudan yayın API'si ile çizilir.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(process.argv[2] ?? path.join(here, 'galeri'));
await mkdir(out, { recursive: true });
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});

try {
  const page = await browser.newPage();
  await page.setContent('<canvas></canvas>');
  await page.addScriptTag({ path: path.join(here, 'rig.js') });
  const { cast, moods, poses, props } = await page.evaluate(() => ({
    cast: Object.keys(DiziRig.CAST),
    moods: Object.keys(DiziRig.MOODS),
    poses: Object.keys(DiziRig.POSES),
    props: DiziRig.PROPS,
  }));

  async function sheet(name, cols, w, h, cells) {
    const url = await page.evaluate(
      ({ cols, w, h, cells }) => {
        const cv = document.querySelector('canvas'),
          c = cv.getContext('2d');
        cv.width = w * cols;
        cv.height = h * Math.ceil(cells.length / cols);
        c.fillStyle = '#251d32';
        c.fillRect(0, 0, cv.width, cv.height);
        cells.forEach(({ who, label, s = 0.48, x = 0, y = 178, o }, i) => {
          c.save();
          c.translate((i % cols) * w, Math.floor(i / cols) * h);
          c.beginPath();
          c.rect(2, 2, w - 4, h - 4);
          c.clip();
          const g = c.createLinearGradient(0, 0, 0, h);
          const warm = (i + Math.floor(i / cols)) % 2;
          g.addColorStop(0, warm ? '#764c5a' : '#394261');
          g.addColorStop(0.45, warm ? '#f4c392' : '#b6cec4');
          g.addColorStop(1, warm ? '#90525b' : '#495079');
          c.fillStyle = g;
          c.fillRect(0, 0, w, h);
          c.save();
          c.translate(w / 2 + x, y);
          c.scale(s, s);
          DiziRig.person(c, who, { t: 1.2, noBlink: true, look: [i % 2 ? -0.52 : 0.52, 0.02], ...o });
          c.restore();
          c.fillStyle = '#231c31';
          c.fillRect(0, h - 41, w, 41);
          c.fillStyle = '#ffedc8';
          c.font = '600 21px sans-serif';
          c.textAlign = 'center';
          c.fillText(label, w / 2, h - 13);
          c.restore();
        });
        return cv.toDataURL('image/jpeg', 0.96);
      },
      { cols, w, h, cells },
    );
    await writeFile(path.join(out, name + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
    console.log(name + '.jpg');
  }

  const acting = [
    ['smug', 'finger'],
    ['doubt', 'desk'],
    ['happy', 'wave'],
    ['angry', 'phone', 'phone'],
    ['bored', 'akimbo'],
    ['sly', 'stop'],
    ['calm', 'desk', 'bread'],
    ['surprised', 'open'],
    ['sad', 'desk', 'tea'],
    ['angry', 'akimbo'],
    ['panic', 'up'],
    ['happy', 'hold', 'contract'],
    ['sly', 'keyhold', 'keys'],
    ['nervous', 'plead'],
    ['calm', 'yes'],
    ['laugh', 'desk'],
  ];
  await sheet(
    'karakterler',
    4,
    492,
    564,
    cast.map((who, i) => {
      const [mood, arms, prop] = acting[i];
      return {
        who,
        label: who,
        s: arms === 'open' ? 0.41 : 0.47,
        o: { mood, arms, prop, tilt: ((i % 3) - 1) * 0.04 },
      };
    }),
  );
  for (const who of ['Ferit', 'Elif']) {
    await sheet(
      'ifadeler-' + who,
      4,
      370,
      421,
      moods.map((mood) => ({
        who,
        label: mood,
        s: 0.68,
        y: 198,
        o: { mood },
      })),
    );
  }
  await sheet(
    'pozlar',
    4,
    530,
    540,
    poses.map((arms, i) => ({
      who: ['Bora', 'Nermin', 'Elif', 'Cem'][i % 4],
      label: arms,
      s: 0.365,
      y: 136,
      o: { arms },
    })),
  );
  await sheet(
    'esyalar',
    3,
    490,
    555,
    props.map((prop, i) => ({
      who: cast[i],
      label: prop,
      o: { prop, arms: 'desk' },
    })),
  );
  const details = [
    ['stop', 220, 153],
    ['finger', 192, 160],
    ['explain', 239, 242],
    ['desk', 124, 274],
    ['point', 273, 191],
    ['yes', 175, 175],
    ['rest', 120, 396],
    ['akimbo', 152, 275],
    ['phone', 172, 60],
    ['keys', 181, 166],
    ['tea', 183, 172],
    ['contract', 130, 234],
  ];
  await sheet(
    'eller',
    4,
    450,
    480,
    details.map(([id, cx, cy], i) => ({
      who: ['Elif', 'Hasan', 'Cem'][i % 3],
      label: id,
      s: 0.9,
      x: -cx * 1.62,
      y: 220 - cy * 1.62,
      o: props.includes(id) ? { prop: id } : { arms: id },
    })),
  );
  await sheet(
    'konusma-bakis',
    5,
    332,
    367,
    [
      ...['neutral', 'wide', 'round', 'teeth', 'closed'].map((viseme) => ({
        who: 'Derya',
        label: viseme,
        o: { viseme, open: 0.85 },
      })),
      ...[0, 0.25, 0.5, 0.75, 1].map((blink) => ({
        who: 'Merve',
        label: 'blink ' + blink,
        o: { blink, look: [0, 0] },
      })),
      ...[
        [-1, 0],
        [0, -1],
        [0, 0],
        [0, 1],
        [1, 0],
      ].map((look) => ({ who: 'Ali', label: 'look ' + look, o: { look } })),
    ].map((cell) => ({ ...cell, s: 0.55, y: 181 })),
  );
} finally {
  await browser.close();
}
