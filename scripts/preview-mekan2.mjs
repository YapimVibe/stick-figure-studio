#!/usr/bin/env node
// Render extra comedy locations at hybrid 9:16 camera framing into contact sheets.
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {createRequire} from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const hybrid = path.join(root, 'hybrid');
const outDir = path.join(root, 'docs/gece/mekan2');
const round = process.argv[2] || 'tur1';
const chrome = process.env.CHROME || (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
const require = createRequire(path.join(hybrid, 'package.json'));
const esbuild = require('esbuild');

const SCALE = 0.00216;
const FOV = 39;
const SHOTS = [
  {name: 'wide', height: 2050, cy: -670, cx: 0},
  {name: 'medium', height: 1650, cy: -535, cx: 0},
  {name: 'close', height: 930, cy: -606.9, cx: -180},
  {name: 'two-shot', height: 1680, cy: -575, cx: 0},
];

fs.mkdirSync(outDir, {recursive: true});
const work = path.join('/tmp/sfs-mekan2', round);
fs.mkdirSync(work, {recursive: true});

const entry = path.join(work, 'entry.js');
fs.writeFileSync(entry, `
import * as THREE from 'three';
import locations from ${JSON.stringify(path.join(hybrid, 'src/library/locations/index-extra.ts'))};

const SCALE = ${SCALE};
const FOV = ${FOV};
const canvas = document.createElement('canvas');
canvas.width = 720; canvas.height = 1280;
document.body.appendChild(canvas);
const renderer = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
renderer.setSize(720, 1280, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

function figure(color, x) {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({color});
  const ink = new THREE.MeshBasicMaterial({color: '#1a1418'});
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), mat);
  head.position.set(0, 1.86, 0);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.72, 8), ink);
  body.position.set(0, 1.28, 0);
  const hip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), ink);
  hip.position.set(0, 0.92, 0);
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), ink);
    leg.position.set(side * 0.09, 0.46, 0);
    g.add(leg);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.62, 8), ink);
    arm.position.set(side * 0.22, 1.32, 0);
    arm.rotation.z = side * 0.35;
    g.add(arm);
  }
  g.add(head, body, hip);
  g.position.set(x, 0, 0.075);
  return g;
}

function applyShot(camera, shot) {
  const focus = new THREE.Vector3(shot.cx * SCALE, -shot.cy * SCALE, 0);
  const dist = (shot.height * SCALE) / (2 * Math.tan(FOV * Math.PI / 360));
  camera.position.set(focus.x, focus.y + 0.08 + dist * 0.035, dist);
  camera.fov = FOV;
  camera.aspect = 9 / 16;
  camera.near = 0.12;
  camera.far = 90;
  camera.lookAt(focus);
  camera.updateProjectionMatrix();
}

window.__mekan2 = {
  ids: locations.map(l => l.id),
  render(id, shot) {
    const def = locations.find(l => l.id === id);
    if (!def) throw new Error('missing ' + id);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#e4c79f');
    const built = def.build(THREE);
    scene.add(built.group);
    for (const light of built.lights ?? []) scene.add(light);
    scene.add(figure('#c45a4a', -0.42));
    scene.add(figure('#3d7a78', 0.48));
    const camera = new THREE.PerspectiveCamera(FOV, 9 / 16, 0.12, 90);
    applyShot(camera, shot);
    renderer.render(scene, camera);
    return canvas.toDataURL('image/png');
  }
};
`);

const bundlePath = path.join(work, 'preview.js');
await esbuild.build({
  absWorkingDir: hybrid,
  entryPoints: [entry],
  bundle: true,
  format: 'iife',
  outfile: bundlePath,
  platform: 'browser',
  target: 'es2022',
  nodePaths: [path.join(hybrid, 'node_modules')],
  logLevel: 'warning',
});

const htmlPath = path.join(work, 'preview.html');
fs.writeFileSync(htmlPath, `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#111}</style></head><body><script src="./preview.js"></script></body></html>`);

const browser = await chromium.launch({
  executablePath: chrome,
  args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'],
});
const page = await browser.newPage({viewport: {width: 720, height: 1280}});
page.on('pageerror', err => console.error('pageerror', err));
page.on('console', msg => {
  if (msg.type() === 'error') console.error('console', msg.text());
});
await page.goto('file://' + htmlPath, {waitUntil: 'load'});
await page.waitForFunction(() => window.__mekan2 && window.__mekan2.ids.length === 8, null, {timeout: 20000});

const ids = await page.evaluate(() => window.__mekan2.ids);
const frames = [];
for (const id of ids) {
  for (const shot of SHOTS) {
    const dataUrl = await page.evaluate(({id, shot}) => window.__mekan2.render(id, shot), {id, shot});
    const slug = id.replace('location.', '');
    const file = path.join(outDir, `${round}-${slug}-${shot.name}.png`);
    fs.writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
    frames.push({id, shot: shot.name, file});
    console.log('wrote', path.relative(root, file));
  }
}
await browser.close();

function sheet(name, files, cols) {
  const scaled = [];
  for (const [i, file] of files.entries()) {
    const small = path.join(work, `${name}-${i}.png`);
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', file, '-vf', 'scale=240:426', small], {stdio: 'inherit'});
    if (r.status !== 0) throw new Error('scale failed ' + file);
    scaled.push(small);
  }
  const inputs = scaled.flatMap(f => ['-i', f]);
  const n = scaled.length;
  const rows = Math.ceil(n / cols);
  const layout = scaled.map((_, i) => `${(i % cols) * 246}_${Math.floor(i / cols) * 432}`).join('|');
  const filter = `${scaled.map((_, i) => `[${i}:v]`).join('')}xstack=inputs=${n}:layout=${layout}:fill=0x2a2420`;
  const out = path.join(outDir, `${round}-${name}.png`);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', filter, '-frames:v', '1', out], {stdio: 'inherit'});
  if (r.status !== 0) throw new Error('ffmpeg xstack failed for ' + name);
  console.log('sheet', path.relative(root, out), `${cols}x${rows}`);
  return out;
}

sheet('wide', frames.filter(f => f.shot === 'wide').map(f => f.file), 4);
sheet('medium', frames.filter(f => f.shot === 'medium').map(f => f.file), 4);
sheet('close', frames.filter(f => f.shot === 'close').map(f => f.file), 4);
sheet('two-shot', frames.filter(f => f.shot === 'two-shot').map(f => f.file), 4);
sheet('all', frames.map(f => f.file), 8);

fs.writeFileSync(path.join(outDir, `${round}-manifest.json`), JSON.stringify({
  round,
  ids,
  frames: frames.map(f => ({...f, file: path.relative(root, f.file)})),
}, null, 2) + '\n');
console.log('done', round);
