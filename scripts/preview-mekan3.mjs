#!/usr/bin/env node
// Mekân önizleme: gerçek hibrit hat (StageLayer oyuncular, sahne kamerası, mürekkep, lens, grade) ile kare ve kontakt sayfası.
//   flock /tmp/sfs-render.lock node scripts/preview-mekan3.mjs <tur> [--only gym,beach] [--shots wide,close] [--ref] [--light night] [--keep] [--t 0.5]
// Tek kareler /tmp/sfs-mekan3/<tur>/ altına, kontakt sayfaları --keep ile docs/gece/mekan3/ altına yazılır.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {createRequire} from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const hybrid = path.join(root, 'hybrid');
const src = path.join(hybrid, 'src');
const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf('--' + name); return i < 0 ? fallback : args[i + 1]; };
const round = args[0] && !args[0].startsWith('--') ? args[0] : 'deneme';
const NEW = ['bathroom', 'balcony', 'rooftop', 'barber-shop', 'coffee-house', 'wedding-hall', 'bazaar', 'village-square', 'gym',
  'restaurant', 'police-station', 'bus-interior', 'plane-cabin', 'beach', 'mountain-snow', 'desert', 'forest-night',
  'genie-lamp-interior', 'spaceship-bridge', 'inside-fridge', 'stadium'];
const REF = ['living-room', 'kitchen', 'classroom', 'city-street'];
const ids = opt('only')?.split(',') ?? (args.includes('--ref') ? REF : NEW);
// medium-1 ikinci oyuncuya bakar: gerçek bölümlerde kamera iki oyuncu arasında gidip gelir.
const SHOTS = {
  wide: {type: 'wide'}, 'two-shot': {type: 'two-shot', actors: [0, 1]},
  medium: {type: 'medium', actor: 0}, 'medium-1': {type: 'medium', actor: 1},
  close: {type: 'close', actor: 0}, 'close-1': {type: 'close', actor: 1},
};
const shots = opt('shots')?.split(',') ?? Object.keys(SHOTS);
const light = opt('light', 'day');
const time = Number(opt('t', .5));
const work = path.join('/tmp/sfs-mekan3', round);
const outDir = path.join(root, 'docs/gece/mekan3');
fs.mkdirSync(work, {recursive: true});

const q = p => JSON.stringify(path.join(src, p));
const entry = path.join(work, 'entry.ts');
fs.writeFileSync(entry, `
import * as THREE from 'three';
import {EffectComposer, RenderPass, EffectPass, BloomEffect, BlendFunction, ToneMappingEffect, ToneMappingMode} from 'postprocessing';
import Legacy from ${q('generated/legacy.mjs')};
${ids.map((id, i) => `import l${i} from ${q('library/locations/' + (id === 'city-street' ? 'street' : id) + '.mjs')};`).join('\n')}
const locations = [${ids.map((_, i) => 'l' + i)}];
import {StageLayer} from ${q('hybrid/StageLayer.ts')};
import {CAMERA_FOV, frameShot, positionStageCamera} from ${q('hybrid/camera.mjs')};
import {LIGHTING_PRESETS} from ${q('hybrid/scene-config.mjs')};
import {InkPass, noInkFallback, NOINK} from ${q('bridge/ink.ts')};
import {LensBlur} from ${q('bridge/lensblur.ts')};
import {GradeEffect, GRADES, GRADE_STRENGTH, gradeFor} from ${q('bridge/grade.ts')};
const W = 720, H = 1280;
const canvas = document.createElement('canvas'); document.body.appendChild(canvas);
const renderer = new THREE.WebGLRenderer({canvas, antialias: false, stencil: false, preserveDrawingBuffer: true});
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
const plan = Legacy.StickScene.compile({duration: 4, tables: {}, props: [], actions: [{actor: 0, action: 'nod', duration: 1}], actors: [
  {x: -400, flip: 1, style: {character: 'teyze', mood: 'saskin'}},
  {x: 450, flip: -1, style: {character: 'kral', mood: 'gurur'}},
]});
(window as any).gpu = () => { const g = renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; };
let stage: any;
(window as any).build = (id: string, preset: string, t: number) => {
  const def: any = locations.find((l: any) => l.id === id);
  if (!def) throw new Error('missing ' + id);
  const built = def.build(THREE), scene = new THREE.Scene(), light = (LIGHTING_PRESETS as any)[preset];
  scene.background = new THREE.Color(light.background); scene.add(built.group);
  if (built.floorY !== 0 || !(built.stage.width > 0)) throw new Error('contract ' + id);
  const layer = new StageLayer(plan); scene.add(layer.root);
  const state = layer.update(t); built.update?.(0); built.update?.(t); noInkFallback(built.group);
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, W / H, .12, 90); camera.layers.enable(NOINK);
  const mode = light.grade === 'golden' ? 'golden' : 'day';
  const ink = new InkPass(scene, camera), lens = new LensBlur({maxCoC: 18, nearScale: 1.15});
  const grade = new GradeEffect(GRADES[mode], GRADE_STRENGTH[mode]); gradeFor(grade, mode); lens.cInf = 6;
  const bloom = new BloomEffect({blendFunction: BlendFunction.ADD, intensity: .32, luminanceThreshold: 1.05, luminanceSmoothing: .18, mipmapBlur: true, levels: 5, radius: .55});
  const composer = new EffectComposer(renderer, {multisampling: 0, frameBufferType: THREE.HalfFloatType});
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(ink);
  composer.addPass(new EffectPass(camera, lens.pre)); composer.addPass(new EffectPass(camera, lens.main));
  composer.addPass(new EffectPass(camera, bloom, new ToneMappingEffect({mode: ToneMappingMode.NEUTRAL}), grade));
  composer.setSize(W, H, false);
  stage = {composer, camera, state, lens, t};
  let meshes = 0; built.group.traverse((o: any) => { if (o.isMesh) meshes++; });
  // Sahne şeridi boş kalmalı: z > -0.55 içinde alçak eşya dışında bir şey oyuncunun önüne geçemez.
  const box = new THREE.Box3(), bad: string[] = []; built.group.updateMatrixWorld(true);
  built.group.traverse((o: any) => { if (!o.isMesh) return; box.setFromObject(o);
    if (box.max.z > -.3 && box.max.y > .45 && box.min.y < 2.6 && box.min.x < 1.9 && box.max.x > -1.9) bad.push([box.min, box.max].map(v => v.toArray().map((n: number) => n.toFixed(2)).join(',')).join(' .. ')); });
  return {meshes, bad, animated: Boolean(built.update)};
};
(window as any).shoot = (shot: any) => {
  const {composer, camera, state, lens, t} = stage;
  const frame = {...frameShot(shot, state), shakeX: 0, shakeY: 0, roll: 0};
  lens.focus = positionStageCamera(camera, frame, t, new THREE.Vector3());
  composer.render(0); return canvas.toDataURL('image/png');
};
`);
const require = createRequire(path.join(hybrid, 'package.json'));
await require('esbuild').build({absWorkingDir: hybrid, entryPoints: [entry], bundle: true, format: 'iife', outfile: path.join(work, 'preview.js'),
  platform: 'browser', target: 'es2022', nodePaths: [path.join(hybrid, 'node_modules')], logLevel: 'error', tsconfigRaw: '{}'});
const html = path.join(work, 'preview.html');
fs.writeFileSync(html, '<!doctype html><meta charset="utf-8"><body><script src="./preview.js"></script>');

const chrome = process.env.CHROME || (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
const env = {...process.env, __NV_PRIME_RENDER_OFFLOAD: '1', __GLX_VENDOR_LIBRARY_NAME: 'nvidia'};
const browser = await chromium.launch({executablePath: chrome, env, args: ['--use-gl=angle', '--use-angle=gl-egl', '--enable-gpu', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files']});
const cells = [];
let failed = 0;
for (const [i, name] of ids.entries()) {
  const page = await browser.newPage({viewport: {width: 720, height: 1280}});
  page.on('pageerror', e => { failed++; console.error(name, 'pageerror', e.message); });
  page.on('console', m => { if (m.type() === 'error') { failed++; console.error(name, m.text().slice(0, 900)); } });
  try {
    await page.goto('file://' + html);
    if (!i) console.log('gpu', await page.evaluate(() => window.gpu()));
    const t0 = Date.now();
    const info = await page.evaluate(a => window.build(...a), ['location.' + name, light, time]);
    for (const shot of shots) {
      const url = await page.evaluate(s => window.shoot(s), SHOTS[shot]);
      const file = path.join(work, `${name}-${shot}.png`);
      fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
      cells.push({name, shot, file});
    }
    console.log(name, info.meshes, 'mesh', info.animated ? 'canlı' : '', Date.now() - t0, 'ms', info.bad.length ? 'SAHNE ŞERİDİNDE: ' + info.bad.join(' | ') : '');
  } catch (e) { failed++; console.error(name, 'HATA', e.message.slice(0, 700)); }
  await page.close();
}
// Kontakt sayfaları (etiketsiz: "yazı olmadan anlaşılıyor mu" sınaması için sıra listesi konsola yazılır).
async function sheet(name, list, cols, w) {
  if (!list.length) return;
  const page = await browser.newPage({viewport: {width: cols * (w + 6), height: 800}});
  const h = Math.round(w * 16 / 9), p = path.join(work, `sheet-${name}.html`);
  fs.writeFileSync(p, `<body style="margin:0;background:#2a2420;display:grid;gap:6px;grid-template-columns:repeat(${cols},${w}px)">${list.map(c => `<img src="file://${c.file}" width=${w} height=${h}>`).join('')}`);
  await page.goto('file://' + p);
  const jpg = path.join(args.includes('--keep') ? outDir : work, `${round}-${name}.jpg`);
  await page.screenshot({path: jpg, fullPage: true, type: 'jpeg', quality: 88}); await page.close();
  console.log('sayfa', jpg);
}
if (opt('sheet', 'shot') === 'shot') for (const shot of shots) await sheet(shot, cells.filter(c => c.shot === shot), Math.min(7, ids.length), 270);
else await sheet(opt('sheet'), cells, shots.length, 330);
await browser.close();
if (failed) { console.error('hata sayısı', failed); process.exit(1); }
