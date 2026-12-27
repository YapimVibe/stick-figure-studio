const {readdirSync} = require('node:fs');
const {spawnSync} = require('node:child_process');
const tools = 'skills/stick-figure/engine/tools/';
const tests = readdirSync(tools).filter(f=>/^check-.*\.cjs$/.test(f)).map(f=>tools+f);
// The files are independent. `node scripts/test.cjs 2/3` runs every third one, so shards can run side by side.
const [shard,of] = (process.argv[2] ?? '1/1').split('/').map(Number);
if (!(Number.isInteger(shard) && Number.isInteger(of) && shard >= 1 && shard <= of)) throw RangeError('Kullanım: node scripts/test.cjs [parça/toplam]');
const files = ['scripts/smoke.cjs','Stick-Figure-Director-Rig/test.cjs',...tests,'hareket-prova/gece/kontrol.cjs'];
for (const file of files.filter((_,i)=>i%of===shard-1)) {
  console.log(file);
  const run = spawnSync(process.execPath,[file],{stdio:'inherit'});
  if (run.error) throw run.error;
  if (run.status !== 0) process.exit(run.status ?? 1);
}
