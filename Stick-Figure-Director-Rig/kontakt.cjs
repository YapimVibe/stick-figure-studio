// Karakter kontakt sayfaları: node Stick-Figure-Director-Rig/kontakt.cjs [sayfa ...]
// Çıktı: docs/gece/karakter/<sayfa>.png
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),web=path.join(root,'skills/stick-figure/engine/template/web');
const out=path.join(root,'docs/gece/karakter');

async function openEngine(browser){
  const html=fs.readFileSync(path.join(web,'index.html'),'utf8'),skip=new Set(['env.js','words.js','warp.js','shots.js','main.js']);
  const page=await browser.newPage({viewport:{width:1200,height:900}});
  page.on('pageerror',e=>{throw e});
  await page.setContent('<canvas id="sheet"></canvas>');
  // Birlikte çalışan ajanların yarım dosyaları sayfayı düşürmesin.
  for(const file of [...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]))
    if(!skip.has(file)&&fs.existsSync(path.join(web,file)))await page.addScriptTag({content:fs.readFileSync(path.join(web,file),'utf8')});
  await page.addScriptTag({content:fs.readFileSync(path.join(__dirname,'director-rig.js'),'utf8')});
  await page.evaluate(()=>{
    window.sheet=(cols,rows,w,h,cell,bg='#e9dcc0')=>{
      const v=document.querySelector('#sheet');v.width=cols*w;v.height=rows*h;const c=v.getContext('2d');
      c.fillStyle='#fff';c.fillRect(0,0,v.width,v.height);
      for(let i=0;i<cols*rows;i++){
        c.save();c.translate(i%cols*w,Math.floor(i/cols)*h);c.beginPath();c.rect(3,3,w-6,h-6);c.clip();
        c.fillStyle=typeof bg==='function'?bg(i):bg;c.fillRect(0,0,w,h);cell(c,i,w,h);c.restore();
      }
    };
    window.label=(c,s,x,y,size=22)=>{c.save();c.font=`700 ${size}px sans-serif`;c.textAlign='center';c.lineWidth=6;c.strokeStyle='#fff';c.lineJoin='round';c.strokeText(s,x,y);c.fillStyle='#221c22';c.fillText(s,x,y);c.restore()};
    window.pastel=i=>['#f6dfa8','#cfe6df','#f3cfc2','#d6dcf2','#e3e8bf'][i%5];
  });
  return page;
}
const pages={
  ifadeler:()=>{
    const N=StickExpressions.names,look=['memur','teyze','ogrenci','ciftci'];
    sheet(6,4,300,330,(c,i,w,h)=>{const n=N[i];if(!n)return;
      drawStick(c,{hair:{type:'short',color:'#6b4a35'},cols:['#d9653f','#d9653f'],belt:false,x:w/2,y:h+215,s:480,t:.35+i*.04,shadow:false,expression:n});
      label(c,n,w/2,h-14)},pastel)},
  'ifadeler-karakterli':()=>{
    const N=StickExpressions.names,look=['memur','teyze','magara','kiz','kral','dede'];
    sheet(6,4,300,330,(c,i,w,h)=>{const n=N[i];if(!n)return;
      c.save();const o={character:look[(i+Math.floor(i/6))%6],x:w/2,y:h+180,s:440,t:.35+i*.04,shadow:false,expression:n};
      const B=['kiz'].includes(o.character)?-120:['teyze'].includes(o.character)?-90:0;o.y+=B;drawStick(c,o);c.restore();label(c,n,w/2,h-14)},pastel)},
  'ifadeler-telefon':()=>{
    // 1080 karede orta plan karakterin 360 px telefondaki gerçek boyu.
    const N=StickExpressions.names;
    sheet(8,3,130,190,(c,i,w,h)=>{const n=N[i];if(!n)return;
      drawStick(c,{character:['patron','teyze','genc'][i%3],x:w/2,y:h-24,s:125,t:.35+i*.04,expression:n});label(c,n,w/2,h-7,13)},pastel)},
  karakterler:()=>{
    const N=StickWardrobe.characters,E=['really','happy','proud','thinking','sly','evil','laugh','sleepy','proud','happy','surprised','happy','sly','happy','proud','calm','really','surprised','happy','pleading'];
    sheet(5,4,330,430,(c,i,w,h)=>{const n=N[i];if(!n)return;drawStick(c,{character:n,x:w/2,y:h-52,s:300,t:.7,expression:E[i]});label(c,n,w/2,h-14)},pastel)},
  kiyafetler:()=>{
    const N=StickWardrobe.outfits;
    sheet(6,3,300,420,(c,i,w,h)=>{const n=N[i];if(!n)return;drawStick(c,{outfit:n,hair:'side',x:w/2,y:h-52,s:345,t:.7,mood:'happy',arms:{L:[.5,-.2],R:[.6,.2]}});label(c,n,w/2,h-14)},pastel)},
  sac:()=>{
    const N=StickWardrobe.hairs,C=['#5a4338','#a8642f','#3f2f2b','#d9a441','#c2502f','#8d8a88'];
    sheet(6,3,280,320,(c,i,w,h)=>{const n=N[i];if(!n)return;drawStick(c,{hair:{type:n,color:C[i%6]},outfit:'tee',x:w/2,y:h+150,s:410,t:.7,mood:'happy',shadow:false});label(c,n,w/2,h-14)},pastel)},
  sapkalar:()=>{
    const N=StickWardrobe.hats,H=['long','messy','curly','bob','short','bun'];
    sheet(7,3,270,350,(c,i,w,h)=>{const n=N[i];if(!n)return;drawStick(c,{hat:n,hair:H[i%6],outfit:'tee',x:w/2,y:h+110,s:370,t:.7,expression:i%2?'surprised':'happy',shadow:false});label(c,n,w/2,h-14)},pastel)},
  yuz:()=>{
    const b=StickWardrobe.beards,g=StickWardrobe.glasses,rows=[...b.map(x=>({beard:x})),...g.map(x=>({glasses:x})),{nose:'button'},{nose:'big'},{nose:'long'},{beard:'full',expression:'laugh'},{beard:'walrus',expression:'shock'}];
    sheet(6,3,280,320,(c,i,w,h)=>{const n=rows[i];if(!n)return;drawStick(c,{hair:'short',outfit:'tee',...n,x:w/2,y:h+130,s:410,t:.7,shadow:false});label(c,Object.values(n).join(' '),w/2,h-14)},pastel)},
  beden:()=>{
    const N=StickWardrobe.builds;
    sheet(7,3,250,440,(c,i,w,h)=>{const n=N[i%7],r=Math.floor(i/7);const o={build:n,outfit:['tee','suit','farmer'][r],hair:'side',x:w/2,y:h-50,s:320,mood:'happy',t:.7};
      if(r===1)Object.assign(o,{gait:'walk',x:w/2-90,t:.62});
      if(r===2)Object.assign(o,{arms:{L:[2.5,.3],R:[2.5,.3]},expression:'laugh'});
      drawStick(c,o);label(c,n,w/2,h-14)},pastel)},
  yuruyus:()=>{
    const N=['kral','teyze','asker','doktor','romali','magara','ogrenci','nine'];
    sheet(8,8,220,300,(c,i,w,h)=>{const r=Math.floor(i/8),k=i%8,t=.9+k*.115;const o={character:N[r],gait:r===6?'run':'walk',s:215,t,x:0,y:h-24};
      const m=StickMotion.pose(o);c.translate(w/2-m.x,0);drawStick(c,o)},pastel)},
  sahne:()=>{
    const plan=StickScene.compile(window.testPlan);
    sheet(6,4,270,480,(c,i,w,h)=>{const t=plan.duration*(i+.5)/24;c.scale(.25,.25);plan.draw(c,t,{drawActor:drawDirectedStick});label(c,t.toFixed(1),540,1880,80)})},
  gag:()=>{
    const G=GagMotions.names,N=['memur','teyze','kral','ogrenci','ciftci','nine','patron','kiz'];
    sheet(8,G.length,210,270,(c,i,w,h)=>{const r=Math.floor(i/8),k=i%8,plan=StickScene.compile({actors:[{x:0,style:{character:N[r%8]}}],actions:[{action:'gag',motion:G[r]}]});
      const s=plan.sample(plan.duration*(k+.5)/8);c.translate(w/2,h-22);c.scale(.2,.2);
      drawDirectedStick(c,{hat:'none',belt:false,...s.actors[0].style,x:s.actors[0].x,y:0,s:1000,t:s.source,sequence:'sceneActor',physics:{pose:s.actors[0].pose}});c.setTransform(1,0,0,1,0,0);
      if(!k)label(c,G[r],w/2,Math.floor(i/8)*h+24,18)},pastel)},
  masa:()=>{
    const A=['cards','dial','phone','circle','gavel','stamp'],N=['ogrenci','doktor','teyze','profesor','hakim','memur'];
    sheet(6,6,250,300,(c,i,w,h)=>{const r=Math.floor(i/6),k=i%6,plan=StickScene.compile({actors:[{x:0,style:{character:N[r]}}],actions:[{action:A[r]}]});
      c.translate(-55,-60);c.scale(.25,.25);plan.draw(c,plan.duration*(k+.5)/6,{drawActor:drawDirectedStick})})},
  gecis:()=>{
    const faces=[{at:0,pose:'blank'},{at:.2,pose:'shock',blend:.3},{at:.9,pose:'laugh',blend:.3}];
    sheet(8,2,250,300,(c,i,w,h)=>{const t=.12+i*.075;drawStick(c,{character:'memur',x:w/2,y:h+205,s:430,t,faces,shadow:false});label(c,t.toFixed(2),w/2,h-14)},pastel)}
};
const testPlan={actors:[{x:-615,style:{character:'ogrenci',mood:'happy'}},{x:1475,flip:-1,style:{character:'kral'}}],tables:{start:320,finish:750},
  props:[{id:'letter',item:'letter',table:'start',weight:.25}],actions:[{id:'go',action:'walk',to:'start',watch:'letter'},{id:'get',action:'take',prop:'letter'},{id:'look',action:'inspect',expression:'shock'},
  {id:'meet',action:'walk',meet:1,text:'Kralım, bu size!'},{id:'give',action:'give',to:1},{parallel:[{action:'walk',to:-155},{actor:1,action:'inspect',expression:'furious'}]},{actor:1,action:'walk',to:'finish'},{actor:1,action:'place',table:'finish'},{parallel:[{actor:1,action:'wave',expression:'laugh'},{action:'shrug',expression:'really'}]}],follow:true};
module.exports={openEngine,testPlan};
if(require.main===module)(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try{
    const page=await openEngine(browser);await page.evaluate(p=>{window.testPlan=p},testPlan);
    const names=process.argv.slice(2).length?process.argv.slice(2):Object.keys(pages);
    for(const name of names){
      if(!pages[name])throw Error('Bilinmeyen sayfa '+name);
      await page.evaluate(pages[name]);
      const data=await page.evaluate(()=>document.querySelector('#sheet').toDataURL('image/png'));
      fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));console.log('docs/gece/karakter/'+name+'.png');
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
