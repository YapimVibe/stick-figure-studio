#!/usr/bin/env node
// Seçili kareleri gerçek hibrit çiziciden alır ve proje başına kontakt sayfası üretir.
// flock /tmp/sfs-render.lock node scripts/hybrid-frames.mjs <proje>[@t1,t2,...] ... [--every 1] [--out klasör]
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const hybrid = path.join(root, 'hybrid');
const need = createRequire(path.join(hybrid, 'package.json'));
const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(name);
  return i < 0 ? fallback : args.splice(i, 2)[1];
};
const every = Number(option('--every', 1));
const outRoot = option('--out', null);
if (!args.length || !(every > 0)) throw new Error('Kullanım: node scripts/hybrid-frames.mjs <proje>[@sn,sn] ... [--every 1] [--out klasör]');

const {bundle} = need('@remotion/bundler');
const {openBrowser, renderStill, selectComposition} = need('@remotion/renderer');
if (process.platform === 'linux') {
  process.env.__NV_PRIME_RENDER_OFFLOAD ??= '1';
  process.env.__GLX_VENDOR_LIBRARY_NAME ??= 'nvidia';
}
const built = spawnSync(process.execPath, ['scripts/build-hybrid-runtime.mjs'], {cwd: root, stdio: 'inherit'});
if (built.status !== 0) process.exit(1);
const cwd = process.cwd();
process.chdir(hybrid);
const serveUrl = await bundle({entryPoint: path.join(hybrid, 'src/hybrid/index.tsx')});
process.chdir(cwd);
const chromiumOptions = {gl: process.env.HYBRID_GL ?? (process.platform === 'linux' ? 'angle-egl' : 'angle')};
const puppeteerInstance = await openBrowser('chrome', {chromiumOptions});
let failed = false;
try {
  for (const arg of args) {
    const [name, list] = arg.split('@');
    const dir = path.join(root, 'projects', name);
    const props = JSON.parse(fs.readFileSync(path.join(dir, 'hybrid.json'), 'utf8'));
    const out = path.join(outRoot ? path.resolve(outRoot) : path.join(dir, 'kareler'), outRoot ? name : '');
    fs.mkdirSync(out, {recursive: true});
    const common = {serveUrl, puppeteerInstance, chromiumOptions, inputProps: props, timeoutInMilliseconds: 90000};
    try {
      const composition = await selectComposition({...common, id: 'HybridDelivery'});
      const last = composition.durationInFrames - 1;
      const times = list ? list.split(',').map(Number)
        : Array.from({length: Math.ceil(last / 30 / every)}, (_, i) => (i + .5) * every).filter(t => t * 30 <= last);
      const files = [];
      for (const t of times) {
        const output = path.join(out, `t${t.toFixed(2).padStart(6, '0')}.jpg`);
        await renderStill({...common, composition, isProduction: false, frame: Math.min(last, Math.round(t * 30)), output,
          imageFormat: 'jpeg', jpegQuality: 85, onBrowserLog: log => { if (log.type === 'error' && !log.text.includes('THREE.')) console.error(name, t, log.text); }});
        files.push(output);
      }
      const columns = Math.min(8, files.length);
      const inputs = files.flatMap(file => ['-i', file]);
      const labels = files.map((_, i) => `[${i}:v]scale=270:480,setsar=1,drawtext=text='${times[i].toFixed(2)}':x=6:y=6:fontsize=22:fontcolor=white:box=1:boxcolor=black@.6[v${i}]`);
      const layout = files.map((_, i) => `${(i % columns) * 270}_${Math.floor(i / columns) * 480}`).join('|');
      const graph = files.length > 1
        ? `${labels.join(';')};${files.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${files.length}:layout=${layout}:fill=black[o]`
        : labels[0].replace('[v0]', '[o]');
      const sheet = path.join(out, 'sheet.jpg');
      const made = spawnSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', graph, '-map', '[o]', '-frames:v', '1', '-q:v', '4', sheet], {encoding: 'utf8'});
      if (made.status !== 0) throw new Error(made.stderr);
      console.log(`${name}: ${files.length} kare -> ${sheet}`);
    } catch (error) {
      failed = true;
      console.error(`${name}: ${error.message}`);
    }
  }
} finally {
  await puppeteerInstance.close({silent: true});
  fs.rmSync(serveUrl, {recursive: true, force: true});
}
process.exitCode = failed ? 1 : 0;
