const {readdirSync} = require('node:fs');
const {spawnSync} = require('node:child_process');
const tools = 'skills/stick-figure/engine/tools/';
const tests = readdirSync(tools).filter(f=>/^check-.*\.cjs$/.test(f)).map(f=>tools+f);
for (const file of ['scripts/smoke.cjs','Stick-Figure-Director-Rig/test.cjs',...tests,'hareket-prova/gece/kontrol.cjs']) {
  console.log(file);
  const run = spawnSync(process.execPath,[file],{stdio:'inherit'});
  if (run.error) throw run.error;
  if (run.status !== 0) process.exit(run.status ?? 1);
}
