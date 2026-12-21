const {spawnSync} = require('node:child_process');
function node(...args) {
  const child = spawnSync(process.execPath, args, {stdio:'inherit'});
  if (child.error) throw child.error;
  if (child.status !== 0) process.exit(child.status ?? 1);
}
if (+process.versions.node.split('.')[0] < 20) throw Error('Node.js 20+ gerekli.');
node(process.env.npm_execpath, 'ci', '--ignore-scripts', '--no-fund', '--no-audit');
if (!process.env.CHROME) node('node_modules/playwright/cli.js','install','chromium','--only-shell');
node('scripts/smoke.cjs');
if (spawnSync('ffmpeg',['-version']).status !== 0) {
  console.warn('Önizleme hazır. MP4 için FFmpeg kurup PATH içine ekleyin.');
}
