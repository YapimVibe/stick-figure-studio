#!/usr/bin/env node
// Offline gallery: draws whatever library modules exist and writes docs/galeri/index.html.
// Missing character/motion/location files are skipped so this can be re-run later.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {chromium} from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const web = path.join(root, 'skills/stick-figure/engine/template/web');
const outDir = path.join(root, 'docs/galeri');
const chrome = process.env.CHROME || (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);

const exists = p => fs.existsSync(p);
const read = p => fs.readFileSync(p, 'utf8');

function optionalScripts() {
  // The player page owns the load order, so new modules (faces.js, views.js)
  // cannot be forgotten here. main.js would start a player.
  const files = [...read(path.join(web, 'index.html')).matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  return files.filter(f => f !== 'main.js' && exists(path.join(web, f)));
}

function locationModules() {
  const dir = path.join(root, 'hybrid/src/library/locations');
  if (!exists(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith('.mjs') || f.endsWith('.js'));
}

async function renderCards(page) {
  return page.evaluate(async () => {
    const cards = [];
    const missing = [];
    const W = 360, H = 420;

    function canvas() {
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      return c;
    }
    function bg(ctx, color = '#f4efe4') {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#e7dcc8';
      ctx.fillRect(0, H - 70, W, 70);
    }
    function push(section, id, title, canvasEl, note = '') {
      cards.push({section, id, title, note, png: canvasEl.toDataURL('image/png')});
    }

    // Characters
    if (typeof drawStick === 'function') {
      const pal = typeof PAL !== 'undefined' ? PAL : {red: ['#e0392f', '#f6f1e8']};
      const wardrobe = typeof StickWardrobe !== 'undefined' ? StickWardrobe : null;
      const looks = wardrobe?.characters || Object.keys(pal);
      for (const look of looks) {
        const c = canvas(), ctx = c.getContext('2d');
        bg(ctx);
        const opts = {x: 180, y: 370, s: wardrobe ? 275 : 280, t: .7, hat: 'none', belt: false};
        try {
          if (wardrobe) drawStick(ctx, {...opts, character: look});
          else drawStick(ctx, {...opts, face: {eyes: 'normal', mouth: 'smile'}, cols: pal[look] || pal.red});
          push('karakter', 'character.' + look, String(look), c, wardrobe ? 'wardrobe' : 'drawStick');
        } catch (err) {
          missing.push('karakter ' + look + ': ' + err.message);
        }
      }
    } else missing.push('karakter: chars.js / drawStick yok');

    // Expressions
    const exprApi = typeof StickExpressions !== 'undefined' ? StickExpressions : null;
    const exprNames = exprApi?.names || exprApi?.ids || exprApi?.list || (typeof StickAct !== 'undefined' ? StickAct.expressions : ['calm', 'angry', 'surprise', 'joy', 'sad']);
    if (typeof drawStick === 'function') {
      for (const name of exprNames.slice(0, 16)) {
        const c = canvas(), ctx = c.getContext('2d');
        bg(ctx, '#fff7ea');
        let face = {eyes: 'normal', mouth: 'smile'};
        try {
          if (typeof StickAct !== 'undefined') face = StickAct.face(0, [[0, name, 0]]);
        } catch {
          face = {eyes: 'normal', mouth: 'smile'};
        }
        try {
          drawStick(ctx, {x: 180, y: 340, s: 300, t: .2, hat: 'none', belt: false, face, cols: (typeof PAL !== 'undefined' ? PAL.blue : ['#2f63c9', '#f6f1e8'])});
          push('ifade', 'expression.' + name, String(name), c, exprApi ? 'expressions.js' : 'StickAct');
        } catch (err) {
          missing.push('ifade ' + name + ': ' + err.message);
        }
      }
    } else missing.push('ifade: drawStick yok');

    // Motions
    const gags = typeof GagMotions !== 'undefined' ? GagMotions
      : typeof StickGagMotions !== 'undefined' ? StickGagMotions
      : typeof StickGags !== 'undefined' ? StickGags : null;
    const gagNames = gags?.names || gags?.ids || gags?.list;
    if (gagNames?.length && typeof StickScene !== 'undefined' && typeof drawStick === 'function') {
      for (const name of gagNames.slice(0, 16)) {
        const c = canvas(), ctx = c.getContext('2d');
        bg(ctx, '#eef6ff');
        try {
          // Gags need a full scene pose, so StickScene plays a middle frame.
          const plan = StickScene.compile({actors: [{x: 0}], actions: [{action: 'gag', motion: name}]});
          const base = ctx.getTransform();
          plan.draw(ctx, plan.duration * .45, {drawSet() {}, drawTable() {}, drawObject() {}, drawActor(g, o) {
            g.save(); g.setTransform(base); g.translate(180, 350); g.scale(.27, .27); g.translate(-o.x, 0);
            drawStick(g, o); g.restore();
          }});
          push('hareket', 'motion.' + name, String(name), c, 'GagMotions');
        } catch (err) {
          missing.push('hareket ' + name + ': ' + err.message);
        }
      }
    } else if (typeof StickMotion !== 'undefined' && typeof drawStick === 'function') {
      missing.push('hareket: gag-motions.js yok, motor yürüyüş/koşu kareleri kullanıldı');
      for (const gait of ['walk', 'run']) {
        const c = canvas(), ctx = c.getContext('2d');
        bg(ctx, '#eef6ff');
        try {
          drawStick(ctx, {x: 180, y: 340, s: 280, t: .35, gait, hat: 'none', belt: false});
          push('hareket', 'motion.engine-' + gait, gait, c, 'StickMotion');
        } catch (err) {
          missing.push('hareket ' + gait + ': ' + err.message);
        }
      }
      const c = canvas(), ctx = c.getContext('2d');
      bg(ctx, '#eef6ff');
      try {
        drawStick(ctx, {x: 180, y: 340, s: 280, hat: 'none', belt: false, ...(typeof POSE !== 'undefined' ? POSE.idle : {})});
        push('hareket', 'motion.engine-idle', 'idle', c, 'POSE.idle');
      } catch (err) {
        missing.push('hareket idle: ' + err.message);
      }
    } else missing.push('hareket: gait API yok');

    // Props
    if (typeof StickComicProps !== 'undefined') {
      for (const id of StickComicProps.ids) {
        const c = canvas(), ctx = c.getContext('2d');
        bg(ctx, '#fffdf8');
        const handheld = StickComicProps.meta(id).handheld;
        const bulky = ['bed', 'fridge', 'guitar', 'door', 'elevator', 'car', 'table', 'window', 'broom', 'safe', 'chair'].includes(id);
        StickComicProps.draw(ctx, id, {
          x: 180, y: handheld ? 210 : 330, s: bulky ? 1.05 : 1.45,
          anchor: handheld ? 'center' : 'base', shadow: true,
          face: StickComicProps.canFace(id) && ['fridge', 'phone', 'teapot', 'suitcase', 'clock', 'door', 'laptop'].includes(id) ? 'rebel' : false,
        });
        const g = StickComicProps.grip(id, {x: 180, y: handheld ? 210 : 330, s: bulky ? 1.05 : 1.45, anchor: handheld ? 'center' : 'base'});
        ctx.beginPath(); ctx.arc(g[0], g[1], 5, 0, Math.PI * 2);
        ctx.fillStyle = '#e0392f'; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = '#221c22'; ctx.stroke();
        push('eşya', 'prop.comic-' + id, id, c, StickComicProps.canFace(id) ? 'yüz takılabilir' : 'tutma noktası');
      }
    } else missing.push('eşya: props-comic.js yok');

    // FX
    if (typeof StickComicFx !== 'undefined') {
      const fx = [
        ['dust', ctx => StickComicFx.dust(ctx, {x: 180, y: 250, s: 1.4, t: .18})],
        ['speedLines', ctx => StickComicFx.speedLines(ctx, {x: 220, y: 200, s: 1.5, t: .2, dir: 0})],
        ['impactStar', ctx => StickComicFx.impactStar(ctx, {x: 180, y: 200, s: 1.6, t: .2})],
        ['sweat', ctx => StickComicFx.sweat(ctx, {x: 180, y: 200, s: 1.8})],
        ['heart', ctx => StickComicFx.heart(ctx, {x: 180, y: 210, s: 1.8, t: .2})],
        ['question', ctx => StickComicFx.question(ctx, {x: 180, y: 200, s: 1.4, t: .2})],
        ['bang', ctx => StickComicFx.bang(ctx, {x: 180, y: 200, s: 1.4, t: .2})],
        ['smoke', ctx => StickComicFx.smoke(ctx, {x: 180, y: 280, s: 1.4, t: .4})],
        ['confetti', ctx => StickComicFx.confetti(ctx, {x: 180, y: 80, s: 1.1, t: .5})],
        ['angerSteam', ctx => StickComicFx.angerSteam(ctx, {x: 180, y: 210, s: 1.6, t: .3})],
        ['sparkle', ctx => StickComicFx.sparkle(ctx, {x: 180, y: 200, s: 1.5, t: .25})],
        ['vignette', ctx => { ctx.fillStyle = '#f2c14a'; ctx.fillRect(0, 0, 360, 420); StickComicFx.vignette(ctx, {w: 360, h: 420, amount: .62}); }],
      ];
      for (const [name, paint] of fx) {
        const c = canvas(), ctx = c.getContext('2d');
        bg(ctx, '#f7f1ff');
        paint(ctx);
        push('efekt', 'effect.comic-' + name, name, c);
      }
    } else missing.push('efekt: fx-comic.js yok');

    return {cards, missing};
  });
}

async function locationCards(page, files) {
  const skip = new Set(['kit.mjs', 'preview.mjs', 'index.ts']);
  const names = files.filter(f => !skip.has(f)).map(f => f.replace(/\.(mjs|js)$/, ''));
  return page.evaluate(names => {
    const cards = [];
    for (const name of names) {
      const c = document.createElement('canvas');
      c.width = 360; c.height = 420;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#d9c7a4'; ctx.fillRect(0, 0, 360, 420);
      ctx.fillStyle = '#8aa0b8'; ctx.fillRect(0, 0, 360, 180);
      ctx.fillStyle = '#c4b08a'; ctx.fillRect(0, 250, 360, 170);
      ctx.fillStyle = '#221c22';
      ctx.font = '700 22px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(name, 180, 220);
      ctx.font = '14px sans-serif';
      ctx.fillText('location.' + name, 180, 248);
      cards.push({
        section: 'mekân', id: 'location.' + name, title: name,
        note: '3D modül kayıtlı; kare sahne bağından sonra yenilenir',
        png: c.toDataURL('image/png'),
      });
    }
    return cards;
  }, names);
}

function htmlPage({cards, missing, locations}) {
  const sections = ['karakter', 'ifade', 'hareket', 'eşya', 'efekt', 'mekân'];
  const by = Object.fromEntries(sections.map(s => [s, cards.filter(c => c.section === s)]));
  const locNote = locations.length
    ? `Mekân modülleri: ${locations.filter(f => !['kit.mjs', 'preview.mjs', 'index.ts'].includes(f)).join(', ')}. 3D kare sahne bağından sonra aynı komutla yenilenir.`
    : 'Mekân: hybrid/src/library/locations henüz yok, atlandı.';
  const body = sections.map(sec => {
    const items = by[sec] || [];
    if (!items.length) return `<section><h2>${sec}</h2><p class="miss">Bu bölüm için kare yok.</p></section>`;
    return `<section><h2>${sec} · ${items.length}</h2><div class="grid">${items.map(c => `
      <figure><img src="${c.png}" alt="${c.title}"><figcaption><strong>${c.title}</strong><span>${c.id}</span><em>${c.note || ''}</em></figcaption></figure>`).join('')}</div></section>`;
  }).join('\n');
  return `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Stick Figure Studio · Galeri</title>
<style>
body{margin:0;background:#141b22;color:#f4efe4;font:16px/1.45 system-ui,sans-serif}
header,main{max-width:1200px;margin:auto;padding:24px}
h1{margin:.2em 0} h2{margin:1.4em 0 .6em;color:#9fe7d6}
.miss,header p,figcaption span,figcaption em{color:#b7c2c8}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:14px}
figure{margin:0;background:#1e2b35;border-radius:12px;overflow:hidden}
img{width:100%;display:block;background:#f4efe4}
figcaption{padding:10px 12px 12px;display:flex;flex-direction:column;gap:2px}
figcaption em{font-style:normal;font-size:.85em}
</style></head>
<body>
<header>
<h1>Kütüphane galerisi</h1>
<p>Çevrimdışı kareler. Eksik ajan dosyaları atlanır; <code>node scripts/gallery.mjs</code> yeniden çalıştırılabilir.</p>
<p>${locNote}</p>
${missing.length ? `<p class="miss">${missing.map(m => m.replace(/</g, '')).join(' · ')}</p>` : ''}
</header>
<main>
${body}
</main>
</body></html>`;
}

async function contactSheet(page, kind) {
  return page.evaluate(kind => {
    const cols = kind === 'fx' ? 4 : 6;
    const cellW = 220, cellH = 240;
    const ids = kind === 'fx'
      ? ['dust', 'speedLines', 'impactStar', 'sweat', 'heart', 'question', 'bang', 'smoke', 'confetti', 'angerSteam', 'sparkle', 'vignette']
      : kind === 'face'
        ? StickComicProps.faceable
        : StickComicProps.ids;
    const rows = Math.ceil(ids.length / cols);
    const c = document.createElement('canvas');
    c.width = cols * cellW; c.height = rows * cellH + 36;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#efe6d4'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#221c22'; ctx.font = '700 20px sans-serif';
    ctx.fillText(kind === 'fx' ? 'fx-comic' : kind === 'face' ? 'isyan yüzleri' : 'props-comic', 12, 24);
    ids.forEach((id, i) => {
      const x = (i % cols) * cellW, y = 36 + Math.floor(i / cols) * cellH;
      ctx.fillStyle = i % 2 ? '#f7f1e4' : '#fffdf8';
      ctx.fillRect(x, y, cellW, cellH);
      ctx.save();
      ctx.beginPath(); ctx.rect(x, y, cellW, cellH); ctx.clip();
      if (kind === 'fx') {
        const ox = x + cellW / 2, oy = y + 120;
        const api = StickComicFx[id] || StickComicFx.mark;
        if (id === 'vignette') {
          ctx.fillStyle = '#f2c14a'; ctx.fillRect(x, y, cellW, cellH);
          const g = ctx.createRadialGradient(ox, oy, 28, ox, oy, 120);
          g.addColorStop(0, 'rgba(8,4,12,0)');
          g.addColorStop(1, 'rgba(8,4,12,.72)');
          ctx.fillStyle = g; ctx.fillRect(x, y, cellW, cellH);
        } else if (id === 'question') StickComicFx.question(ctx, {x: ox, y: oy, s: 1.3, t: .2});
        else if (id === 'bang') StickComicFx.bang(ctx, {x: ox, y: oy, s: 1.3, t: .2});
        else if (id === 'dust') StickComicFx.dust(ctx, {x: ox, y: oy + 30, s: 1.2, t: .16});
        else if (id === 'speedLines') StickComicFx.speedLines(ctx, {x: ox + 30, y: oy, s: 1.2, t: .2});
        else if (id === 'impactStar') StickComicFx.impactStar(ctx, {x: ox, y: oy, s: 1.3, t: .2});
        else if (id === 'sweat') StickComicFx.sweat(ctx, {x: ox, y: oy, s: 1.6});
        else if (id === 'heart') StickComicFx.heart(ctx, {x: ox, y: oy, s: 1.6, t: .2});
        else if (id === 'smoke') StickComicFx.smoke(ctx, {x: ox, y: oy + 40, s: 1.2, t: .35});
        else if (id === 'confetti') StickComicFx.confetti(ctx, {x: ox, y: y + 20, s: .9, t: .4});
        else if (id === 'angerSteam') StickComicFx.angerSteam(ctx, {x: ox, y: oy, s: 1.4, t: .25});
        else if (id === 'sparkle') StickComicFx.sparkle(ctx, {x: ox, y: oy, s: 1.3, t: .2});
        else api(ctx, {x: ox, y: oy, s: 1.2, t: .2});
      } else {
        const meta = StickComicProps.meta(id);
        const bulky = ['bed', 'fridge', 'guitar', 'chair', 'door', 'elevator', 'car', 'table', 'window', 'broom', 'safe', 'lamp'];
        const s = bulky.includes(id) ? .78 : 1.15;
        StickComicProps.draw(ctx, id, {
          x: x + cellW / 2,
          y: y + (meta.handheld ? 118 : 188),
          s, anchor: meta.handheld ? 'center' : 'base',
          face: kind === 'face' ? 'angry' : false,
          open: id === 'pizza' || id === 'book' ? 0 : undefined,
        });
        const g = StickComicProps.grip(id, {
          x: x + cellW / 2,
          y: y + (meta.handheld ? 118 : 188),
          s, anchor: meta.handheld ? 'center' : 'base',
        });
        ctx.beginPath(); ctx.arc(g[0], g[1], 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#e0392f'; ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = '#221c22'; ctx.font = '600 13px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(id, x + cellW / 2, y + cellH - 10);
      ctx.textAlign = 'left';
    });
    return c.toDataURL('image/png');
  }, kind);
}

async function main() {
  fs.mkdirSync(outDir, {recursive: true});
  const scripts = optionalScripts();
  const locations = locationModules();
  const browser = await chromium.launch({
    ...(chrome ? {executablePath: chrome} : {}),
    args: ['--allow-file-access-from-files'],
  });
  try {
    const page = await browser.newPage({viewport: {width: 1400, height: 900}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.setContent('<!doctype html><html><body></body></html>');
    for (const file of scripts) {
      await page.addScriptTag({content: read(path.join(web, file))});
    }
    const rig = path.join(root, 'Stick-Figure-Director-Rig/director-rig.js');
    if (exists(rig) && scripts.includes('chars.js')) await page.addScriptTag({content: read(rig)});
    if (errors.length) throw new Error(errors.join('\n'));

    const probe = await page.evaluate(() => ({
      props: typeof StickComicProps !== 'undefined' ? StickComicProps.ids.length : 0,
      fx: typeof StickComicFx !== 'undefined',
    }));
    if (probe.props < 60) throw new Error('props-comic.js 60 eşya yüklemedi: ' + probe.props);

    const rendered = await renderCards(page);
    if (locations.length) rendered.cards.push(...await locationCards(page, locations));
    else rendered.missing.push('mekân: locations klasörü yok');
    if (!scripts.includes('wardrobe.js')) rendered.missing.push('karakter: wardrobe.js yok');
    if (!scripts.includes('expressions.js')) rendered.missing.push('ifade: expressions.js yok');
    if (!scripts.includes('gag-motions.js')) rendered.missing.push('hareket: gag-motions.js yok');

    const html = htmlPage({...rendered, locations});
    fs.writeFileSync(path.join(outDir, 'index.html'), html);

    for (const kind of ['props', 'face', 'fx']) {
      const data = await contactSheet(page, kind);
      fs.writeFileSync(path.join(outDir, `kontakt-${kind}.png`), Buffer.from(data.split(',')[1], 'base64'));
    }
    console.log(`galeri: ${rendered.cards.length} kare -> ${path.relative(root, path.join(outDir, 'index.html'))}`);
    console.log('kontakt: docs/galeri/kontakt-props.png, kontakt-face.png, kontakt-fx.png');
    if (rendered.missing.length) console.log('atlanan:', rendered.missing.join(' | '));
  } finally {
    await browser.close();
  }
}

main().catch(err => { console.error(err); process.exitCode = 1; });
