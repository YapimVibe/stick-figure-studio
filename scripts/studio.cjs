const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
const engine = path.join(root,'skills/stick-figure/engine');
const [action,arg] = process.argv.slice(2);
const name = action === 'demo' ? 'demo' : arg;
if (!['new','render','demo'].includes(action) || !/^[a-z0-9][a-z0-9_-]*$/i.test(name ?? ''))
  throw Error('Örnek kullanım: npm run new -- ilk-film');
const dir = path.join(root,'projects',name);
const web = path.join(dir,'web');
if (action === 'new' || (action === 'demo' && !fs.existsSync(dir))) {
  fs.mkdirSync(path.dirname(dir),{recursive:true});
  fs.mkdirSync(dir); // Never replace an existing scene.
  fs.cpSync(path.join(engine,'template/web'),web,{
    recursive:true, filter: file => !['shots.js','words.js','warp.js'].includes(path.basename(file))
  });
  fs.copyFileSync(path.join(root,'Stick-Figure-Director-Rig/director-rig.js'),path.join(web,'director-rig.js'));
  for (const file of ['scene.js','preview.js']) fs.copyFileSync(path.join(__dirname,file),path.join(web,file));
  const index = path.join(web,'index.html');
  const html = fs.readFileSync(index,'utf8').split('<script src="words.js">')[0];
  fs.writeFileSync(index, html + '<script src="director-rig.js"></script><script src="scene.js"></script><script src="main.js"></script><script src="preview.js"></script></body></html>\n');
  console.log('Sahne',path.join(web,'scene.js'),'\nÖnizleme',index);
}
if (action !== 'new') {
  if (!fs.existsSync(path.join(web,'index.html'))) throw Error('Önce npm run new -- '+name);
  if (spawnSync('ffmpeg',['-version']).status !== 0) throw Error('FFmpeg bulunamadı. PATH ayarını kontrol edin.');
  const output = path.join(dir,name+'.mp4');
  const partial = path.join(dir,name+'.part.mp4');
  const run = spawnSync(process.execPath,[path.join(engine,'tools/render.js'),'video',partial], {cwd:dir,stdio:'inherit'});
  if (run.error) throw run.error;
  if (run.status !== 0) process.exit(run.status ?? 1);
  fs.renameSync(partial,output);
  console.log(output);
}
