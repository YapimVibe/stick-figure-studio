// Tekil kareler üzerinde sözleşme ve tekrar üretilebilirlik denetimi.
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
try {
  const page = await browser.newPage();
  await page.addScriptTag({ path: fileURLToPath(new URL('./rig.js', import.meta.url)) });
  const count = await page.evaluate(() => {
    const { person, CAST, MOODS, POSES, PROPS } = DiziRig;
    const cv = document.createElement('canvas');
    cv.width = 360;
    cv.height = 336;
    const c = cv.getContext('2d', { willReadFrequently: true });
    let n = 0;
    function assert(ok, msg) {
      if (!ok) throw Error(msg);
    }
    function draw(who, o) {
      c.resetTransform();
      c.clearRect(0, 0, cv.width, cv.height);
      c.translate(180, 100);
      c.scale(0.26, 0.26);
      c.lineCap = 'butt';
      const before = c.getTransform().toString();
      person(c, who, o);
      assert(c.lineCap === 'butt' && c.getTransform().toString() === before, 'Canvas durumu değişti');
      n++;
    }
    function frame(who, o) {
      draw(who, o);
      return cv.toDataURL();
    }
    const opts = { t: 2.6, arms: 'wave', previousArms: 'rest', poseMix: 0.4, open: 0.73, tilt: -0.08 };
    const first = frame('S', opts);
    for (const who of Object.keys(CAST)) {
      for (const mood of Object.keys(MOODS)) draw(who, { mood, t: 0.5 });
      for (const arms of Object.keys(POSES)) draw(who, { arms, open: 0.75 });
      for (const prop of PROPS) draw(who, { prop, tilt: -0.14 });
    }
    assert(first === frame('Elif', opts), 'Sırasız çizim veya S eşlemesi değişti');
    for (const [id, name] of Object.entries({ R: 'Ferit', N: 'Hasan', K: 'Merve' })) {
      assert(frame(id, opts) === frame(name, opts), id + ' eşlemesi');
    }
    const fixed = { noBlink: true, still: true };
    const baseline = frame('Ferit', fixed);
    assert(baseline === frame('Ferit', { ...fixed, t: 12 }), 'Sabit poz kaydı');
    for (const o of [
      { open: 0.7 },
      { blink: 1 },
      { look: [-1, 0.4] },
      { style: { face: 'round', hair: 'bald' } },
      { arms: 'up' },
    ]) {
      assert(baseline !== frame('Ferit', { ...fixed, ...o }), 'Etkisiz parametre ' + JSON.stringify(o));
    }
    const closed = frame('Nermin', { mood: 'shock', open: 0 });
    assert(closed === frame('Nermin', { mood: 'shock', viseme: 'closed' }), 'Konuşma kapanışı');
    const visemes = ['neutral', 'round', 'wide', 'teeth', 'closed'];
    assert(new Set(visemes.map((viseme) => frame('Cem', { open: 0.8, viseme }))).size === 5, 'Ağız biçimleri');
    const trans = { previousArms: 'akimbo', arms: 'finger' };
    for (const [poseMix, arms] of [
      [0, 'akimbo'],
      [1, 'finger'],
    ]) {
      assert(frame('Hasan', { ...trans, poseMix }) === frame('Hasan', { arms }), 'Poz geçiş ucu');
    }
    return n;
  });
  console.log(count + ' çizim tamamlandı.');
} finally {
  await browser.close();
}
