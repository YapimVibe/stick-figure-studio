// Face contact sheets: node skills/stick-figure/engine/tools/face-sheet.cjs [page ...]
// Output: docs/gece/yuz2/<page>.png  (FACE_OUT overrides the folder)
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../../..');
const {openEngine}=require(path.join(root,'Stick-Figure-Director-Rig/kontakt.cjs'));
const out=process.env.FACE_OUT??path.join(root,'docs/gece/yuz2');
const pages={
  // Nothing but the face: no hair, hat, beard, glasses or clothes.
  yuzler:()=>{const N=StickFaces.presets.slice(1);sheet(5,Math.ceil(N.length/5),300,330,(c,i,w,h)=>{const n=N[i];if(!n)return;
    drawStick(c,{face:{preset:n},cols:['#8d93a5','#8d93a5'],belt:false,x:w/2,y:h+215,s:480,t:.7,shadow:false});label(c,n,w/2,h-14)},pastel)},
  'yuzler-telefon':()=>{const N=StickFaces.presets.slice(1);sheet(10,Math.ceil(N.length/10),92,112,(c,i,w,h)=>{const n=N[i];if(!n)return;
    drawStick(c,{face:{preset:n},cols:['#8d93a5','#8d93a5'],belt:false,x:w/2,y:h+62,s:140,t:.7,shadow:false});label(c,n,w/2,h-5,11)},pastel)},
  karakterler:()=>{const N=StickWardrobe.characters;sheet(8,Math.ceil(N.length/8),260,320,(c,i,w,h)=>{const n=N[i];if(!n)return;
    const o={character:n,x:w/2,y:0,s:380,t:.7,shadow:false},r=StickWardrobe.rig(o,null);const top=(.32*r.torso+r.h+.145)*380;o.y=h*.60+top;drawStick(c,o);label(c,n,w/2,h-12,18)},pastel)},
  'karakterler-telefon':()=>{const N=StickWardrobe.characters;sheet(12,Math.ceil(N.length/12),96,170,(c,i,w,h)=>{const n=N[i];if(!n)return;
    drawStick(c,{character:n,x:w/2,y:h-20,s:118,t:.7});label(c,n,w/2,h-5,10)},pastel)},
  yandan:()=>{const N=StickFaces.presets.slice(1);sheet(9,Math.ceil(N.length/3),200,240,(c,i,w,h)=>{const n=N[Math.floor(i/3)];if(!n)return;
    drawStick(c,{character:n,view:['front','side','back'][i%3],build:'normal',x:w/2,y:h+160,s:345,t:.7,shadow:false});if(i%3===1)label(c,n,w/2,h-10,18)},i=>pastel(Math.floor(i/3)))},
  ifadeler:()=>{const N=StickExpressions.names.slice(StickExpressions.names.indexOf('sideEye')).filter(n=>!['calm','focus','sad','relief','effort'].includes(n));
    sheet(7,5,270,330,(c,i,w,h)=>{const n=N[i];if(!n)return;drawStick(c,{hair:{type:'short',color:'#6b4a35'},cols:['#d9653f','#d9653f'],belt:false,x:w/2,y:h+196,s:420,t:.3+(i%10)*.11,shadow:false,expression:n});label(c,n,w/2,h-12,20)},pastel)},
  'ifadeler-yandan':()=>{const N=StickExpressions.names.slice(StickExpressions.names.indexOf('sideEye')).filter(n=>!['calm','focus','sad','relief','effort'].includes(n));
    sheet(9,4,230,300,(c,i,w,h)=>{const n=N[i];if(!n)return;drawStick(c,{hair:{type:'short',color:'#6b4a35'},cols:['#d9653f','#d9653f'],belt:false,view:'side',x:w/2-14,y:h+172,s:365,t:.3+(i%10)*.11,shadow:false,expression:n});label(c,n,w/2,h-10,18)},pastel)},
  'ifadeler-telefon':()=>{const N=StickExpressions.names,L=['memur','teyze','ogrenci','ciftci','genc','kiz','hakim','sef'];
    sheet(13,Math.ceil(N.length/13),100,176,(c,i,w,h)=>{const n=N[i];if(!n)return;drawStick(c,{character:L[i%8],build:'normal',x:w/2,y:h-22,s:125,t:.3+(i%10)*.11,expression:n});label(c,n,w/2,h-6,11)},pastel)},
  'ifadeler-karakterli':()=>{const N=StickExpressions.names.slice(StickExpressions.names.indexOf('sideEye')).filter(n=>!['calm','focus','sad','relief','effort'].includes(n)),L=StickFaces.presets.slice(1);
    sheet(7,5,270,330,(c,i,w,h)=>{const n=N[i];if(!n)return;drawStick(c,{character:L[(i*7+3)%L.length],build:'normal',x:w/2,y:h+186,s:410,t:.3+(i%10)*.11,shadow:false,expression:n});label(c,L[(i*7+3)%L.length]+' · '+n,w/2,h-12,17)},pastel)},
  parcalar:()=>{const F=StickFaces,R=[...F.eyes.map(v=>['eyes',v]),...F.brows.map(v=>['brows',v]),...F.noses.map(v=>['nose',v]),...F.mouths.map(v=>['mouth',v]),...F.heads.map(v=>['head',v]),...F.ears.map(v=>['ears',v]),...F.marks.map(v=>['marks',v]),...F.irises.map(v=>['iris',v])];
    sheet(12,Math.ceil(R.length/12),170,200,(c,i,w,h)=>{const n=R[i];if(!n)return;drawStick(c,{face:{[n[0]]:n[1]},cols:['#8d93a5','#8d93a5'],belt:false,x:w/2,y:h+122,s:275,t:.7,shadow:false,mood:n[0]==='mouth'?'happy':'calm'});label(c,n.join(': '),w/2,h-8,15)},i=>pastel(['eyes','brows','nose','mouth','head','ears','marks','iris'].indexOf(R[i]?.[0])))},
  kafalar:()=>{const F=StickFaces,H=['cap','beanie','straw','helmet','crown','scarf','roman','chef','fedora','turban','judgewig','nightcap'];
    sheet(12,F.heads.length,150,190,(c,i,w,h)=>{const k=F.heads[Math.floor(i/12)],hat=H[i%12];drawStick(c,{face:{head:k},hat,hair:'messy',outfit:'tee',x:w/2,y:h+76,s:215,t:.7,shadow:false});if(i%12===0)label(c,k,w/2,h-6,15)},i=>pastel(Math.floor(i/12)))},
  saclar:()=>{const F=StickFaces,H=['short','side','messy','curly','afro','bald','combover','bun','long','bob','pigtails','slick'],B=['full','walrus','stubble','mustache','long','goatee','handlebar',null,null,null,null,'full'];
    sheet(12,F.heads.length,150,190,(c,i,w,h)=>{const k=F.heads[Math.floor(i/12)],r=Math.floor(i/12);drawStick(c,{face:{head:k},hair:{type:H[i%12],color:'#8a5a34'},beard:B[i%12],outfit:'tee',view:r%2?'side':'front',x:w/2,y:h+66,s:215,t:.7,shadow:false});if(i%12===0)label(c,k,w/2,h-6,15)},i=>pastel(Math.floor(i/12)))},
  rastgele:()=>{sheet(10,4,190,210,(c,i,w,h)=>{const k=StickWardrobe.hairs;drawStick(c,{face:{seed:i+1},hair:i%4===3?null:{type:k[(i*5)%Math.min(18,k.length)],color:['#5a4338','#a8642f','#2f2a33','#d9a441','#8d8a88'][i%5]},outfit:'tee',x:w/2,y:h+128,s:300,t:.7,shadow:false});label(c,'seed '+(i+1),w/2,h-8,15)},pastel)},
  sahne:()=>{const plan=StickScene.compile({actors:[{x:-400,style:{character:'memur',face:{mouth:'altin'}}},{x:450,flip:-1,style:{character:'teyze'}}],
      actions:[{parallel:[{action:'explain',expression:'fakeSmile'},{actor:1,action:'wait',expression:'supheli'}]},{parallel:[{actor:1,action:'wave',expression:'bagiran'},{action:'wait',expression:'ruhucikti'}]},{parallel:[{action:'shrug',expression:'masum'},{actor:1,action:'wait',expression:'gozdeviren'}]}]});
    sheet(6,2,300,360,(c,i,w,h)=>{const t=plan.duration*(i+.5)/12;c.translate(w/2-150,-70);c.scale(300/1080,300/1080);plan.draw(c,t,{drawActor:drawDirectedStick})})},
  donus:()=>{const N=['memur','kiz','profesor','teyze','patron'];sheet(12,N.length,150,200,(c,i,w,h)=>{const r=Math.floor(i/12),k=i%12;drawStick(c,{character:N[r],build:'normal',expression:['hungry','smug','kissing','holdLaugh','yelling'][r],views:[{at:0,view:'side',turn:.6},{at:.6,view:'back',turn:.6}],x:w/2,y:h+82,s:235,t:.02+k*.108,shadow:false})},i=>pastel(Math.floor(i/12)))}
};
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try{
    const page=await openEngine(browser);
    for(const name of process.argv.length>2?process.argv.slice(2):Object.keys(pages)){
      if(!pages[name])throw Error('Unknown page '+name);
      await page.evaluate(pages[name]);
      const data=await page.evaluate(()=>document.querySelector('#sheet').toDataURL('image/png'));
      fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));console.log(path.join(out,name+'.png'));
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
