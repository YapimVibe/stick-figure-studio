// Side/back contact sheets for living objects and creatures.
//   flock /tmp/sfs-render.lock node docs/gece/yan-esya/kontakt.cjs [page ...]
// Output: docs/gece/yan-esya/<page>.jpg
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../..');
const {openEngine}=require(path.join(root,'Stick-Figure-Director-Rig/kontakt.cjs'));
const out=__dirname;
const pages={
  esya:()=>{const N=StickObjects.names,V=['front','side','back'];
    sheet(3,N.length,210,250,(c,i,w,h)=>{const n=N[Math.floor(i/3)],v=V[i%3];
      drawStick(c,{character:n,view:v,x:w/2,y:h-30,s:176,t:.45,mood:'happy'});
      if(!(i%3))label(c,n,w/2,16,13);label(c,v,w/2,h-8,12)},pastel)},
  yaratik:()=>{const N=StickCreatures.names,V=['front','side','back'];
    sheet(3,N.length,210,250,(c,i,w,h)=>{const n=N[Math.floor(i/3)],v=V[i%3];
      drawStick(c,{character:n,view:v,x:w/2,y:h-30,s:176,t:.45,mood:'happy'});
      if(!(i%3))label(c,n,w/2,16,13);label(c,v,w/2,h-8,12)},pastel)},
  yakin:()=>{const R=[['telefon','side'],['buzdolabi','side'],['caydanlik','side'],['supurge','back'],['kedi','side'],['kopek','back'],['balik','back'],['keci','back'],['guvercin','back'],['cin','side'],['robot','back'],['magaraBaba','side']];
    sheet(4,3,280,320,(c,i,w,h)=>{const [n,v]=R[i];drawStick(c,{character:n,view:v,x:w/2,y:h-26,s:230,t:.45,mood:'happy'});label(c,n+' '+v,w/2,h-8,14)},pastel)},
  yuruyus:()=>{const N=['telefon','buzdolabi','kedi','kopek','balik','robot','cin','magaraBaba'];
    sheet(8,N.length,180,210,(c,i,w,h)=>{const n=N[Math.floor(i/8)],k=i%8;
      const plan=StickScene.compile({actors:[{x:0,style:{character:n,view:'side'}}],actions:[{action:'walk',to:700}]});
      frame(c,plan,plan.duration*(.08+.1*k),w,h,{scale:.15});if(!k)label(c,n,w/2,16,13)},pastel)},
  gag:()=>{const R=[['telefon','bow'],['buzdolabi','knockDoor'],['kedi','phoneScroll'],['kopek','sweepFloor'],['cin','pray'],['robot','sleepStanding'],['balik','pray'],['magaraAnne','bow']];
    sheet(6,R.length,200,230,(c,i,w,h)=>{const [n,g]=R[Math.floor(i/6)],k=i%6;
      const plan=StickScene.compile({actors:[{x:0,style:{character:n}}],actions:[{action:'gag',motion:g}]});
      frame(c,plan,plan.duration*[.15,.3,.45,.6,.75,.9][k],w,h,{scale:.145});
      if(!k)label(c,n+' '+g,w/2,16,13)},pastel)},
  tasima:()=>{const N=['sarjAleti','telefon','kedi','kopek','cin','robot','magaraBaba','balik'],V=['side','back'];
    sheet(2,N.length,250,290,(c,i,w,h)=>{const n=N[Math.floor(i/2)],v=V[i%2];
      drawStick(c,{character:n,view:v,carry:'bavul',x:w/2,y:h-28,s:196,t:.5,mood:'happy'});
      label(c,n+' '+v,w/2,h-8,13)},pastel)},
  donus:()=>{const V=[{at:.1,view:'side'},{at:.7,view:'back'},{at:1.3,view:'front'}],N=['telefon','kedi','kopek','caydanlik'];
    sheet(12,N.length,140,180,(c,i,w,h)=>{const n=N[Math.floor(i/12)],t=.05+(i%12)*.12;
      drawStick(c,{character:n,views:V,time:t,x:w/2,y:h-18,s:128,t,mood:'happy'});
      label(c,t.toFixed(2),w/2,h-4,11)},i=>pastel(Math.floor(i/12)))},
  yon:()=>{sheet(4,2,240,280,(c,i,w,h)=>{const n=i<4?'telefon':'kopek',back=i%2;
      const plan=StickScene.compile({actors:[{x:0,style:{character:n,view:{view:'side',heading:back?-1:1}}}],actions:[{action:'walk',to:back?-700:700}]});
      frame(c,plan,plan.duration*(.22+.18*(i%4>1?1:0)),w,h,{scale:.18});
      label(c,(back?'geri ':'ileri ')+n,w/2,h-8,13)},pastel)},
  magara:()=>{const N=['magaraBaba','magaraAnne','magaraCocuk'],V=['front','side','back'];
    sheet(3,3,250,290,(c,i,w,h)=>{const n=N[Math.floor(i/3)],v=V[i%3];
      drawStick(c,{character:n,view:v,x:w/2,y:h-28,s:206,t:.45,mood:'happy'});
      label(c,n+' '+v,w/2,h-8,13)},pastel)}
};
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'});
  try{
    const page=await openEngine(browser);
    await page.evaluate(()=>{
      const off=document.createElement('canvas'),none=()=>{};
      window.frame=(c,plan,time,w,h,{scale,mid,floor=22}={})=>{
        off.width=w;off.height=h;const o=off.getContext('2d'),k=plan.camera(time);
        const m=mid??plan.sample(time).actors[0].x;
        o.setTransform(scale,0,0,scale,w/2-m*scale,h-floor);
        o.translate(k.cx,k.cy);o.scale(1/k.z,1/k.z);o.translate(-540,-960);
        plan.draw(o,time,{drawSet:none,drawActor:(x,q)=>drawDirectedStick(x,q)});
        o.setTransform(1,0,0,1,0,0);
        c.fillStyle='rgba(60,40,20,.35)';c.fillRect(0,h-floor,w,2);c.drawImage(off,0,0);
      };
    });
    for(const name of process.argv.length>2?process.argv.slice(2):Object.keys(pages)){
      if(!pages[name])throw Error('Unknown page '+name);
      await page.evaluate(pages[name]);
      const data=await page.evaluate(()=>document.querySelector('#sheet').toDataURL('image/jpeg',.88));
      fs.writeFileSync(path.join(out,name+'.jpg'),Buffer.from(data.split(',')[1],'base64'));
      console.log(path.join(out,name+'.jpg'));
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
