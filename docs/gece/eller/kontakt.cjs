// El kontakt sayfaları.
//   flock /tmp/sfs-render.lock node docs/gece/eller/kontakt.cjs <önek> [sayfa ...]
// Çıktı: docs/gece/eller/<önek>-<sayfa>.jpg
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../..');
// EL_ROOT: karşılaştırma için motorun başka bir kopyası.
const {openEngine}=require(path.join(process.env.EL_ROOT??root,'Stick-Figure-Director-Rig/kontakt.cjs'));
const pages={
  // Yeni poz seti; eski motorda yoktur.
  pozlar:()=>{if(typeof StickHands==='undefined')return false;
    const N=StickHands.poses,C=['#f6f2ea','#f6f2ea','#ffe0cc','#e2473f'];
    sheet(N.length,3,230,230,(c,i,w,h)=>{const n=N[i%N.length],r=Math.floor(i/N.length);
      c.translate(w/2-(r===2?14:0),h/2+22);c.scale(1,1);if(r===1)c.scale(-1,1);if(r===2)c.rotate(Math.PI/2);
      line(c,0,150,0,26,59,INK);line(c,0,150,0,32,43,['#2f4a7a','#a2432f','#4d8f63'][r]);
      if(n==='grip')line(c,-80,0,80,0,34,INK),line(c,-80,0,80,0,18,'#b9793f');
      StickHands.pose(c,n,{skin:C[r]});c.setTransform(1,0,0,1,0,0);if(!r)label(c,n,(i%N.length+.5)*w,h-10,20)},pastel)},
  esya:()=>{const N=['baba','bakkal','polis','itfaiyeci','berber','gelin','korsan','iskadini','cayci','guvenlik','spiker','kapici','komsu_teyze','influencer','viking','kraliyet_kadini','muzisyen','taksici','cocuk_kiz','cocuk_ikiz','kurye','hemsire','muhtar','nine2','ninja','cocuk','astronot','hirsiz','fotografci','ergen'];
    sheet(6,5,330,300,(c,i,w,h)=>{const n=N[i];focus(c,w,h,g=>drawStick(g,{character:n,x:540,y:1500,s:1000,t:.7,shadow:false}),[660,1130],620);label(c,n,w/2,h-10,16)},pastel)},
  // Aynı poz gerçek karakterde: ön, yan, arka; büyük kesit.
  acilar:()=>{if(typeof StickHands==='undefined')return false;const P=['relaxed','open','point','thumbUp','fist','pinch'],V=['front','side','back'],N=['patron','teyze','genc'];
    sheet(6,3,330,300,(c,i,w,h)=>{const p=P[i%6],v=V[Math.floor(i/6)],down=p==='relaxed',o={character:N[Math.floor(i/6)],view:v,x:540,y:1500,s:1000,t:.7,shadow:false,...(down?{}:{handPose:{R:p},arms:{L:[.35,-.15],R:v==='side'?{ik:[.34,-.30]}:[1.5,.75]}})};
      let e;drawStick(document.createElement('canvas').getContext('2d'),{...o,hand(x,k,q){const m=x.getTransform();if(k==='R')e=[m.a*q[0]+m.c*q[1]+m.e,m.b*q[0]+m.d*q[1]+m.f]}});
      focus(c,w,h,g=>drawStick(g,o),e,420);c.setTransform(1,0,0,1,0,0);label(c,p+' · '+v,(i%6+.5)*w,(Math.floor(i/6)+1)*h-10,16)},pastel)},
  jest:()=>{const N=GagMotions.names,M=['memur','teyze','patron','ogrenci','ciftci','kiz','nine','genc'];
    sheet(6,Math.ceil(N.length/6),330,360,(c,i,w,h)=>{const n=N[i];if(!n)return;const p=gag(n,M[i%8]);whole(c,w,h,p.plan,p.t);label(c,n,w/2,h-10,16)},pastel)},
  'jest-yakin':()=>{const N=['point','wave','facepalm','surpriseJump','beg','victoryDance','shrug','jawDrop','sobbing','freeze','stompAngry','panicRun'],M=['memur','teyze','patron','ogrenci','ciftci','kiz'];
    sheet(4,3,420,380,(c,i,w,h)=>{const p=gag(N[i],M[i%6]);focus(c,w,h,(g,drawActor)=>p.plan.draw(g,p.t,{...bare,drawActor}),'R',380);label(c,N[i],w/2,h-10,18)},pastel)},
  etkilesim:()=>{const N=[['slapBonk',.72],['slapBonk',.98],['hug',1.3],['highFiveMiss',.5],['highFiveMiss',1.0],['dragArm',1.0],['whisper',1.2],['tugOfWar',1.2],['hide',2.3],['sitEat',1.3],['plugSocket',.95],['chase',1.3]],M=[['patron','memur'],['kral','romali'],['teyze','patron'],['teyze','genc'],['ciftci','ogrenci'],['nine','doktor']];
    sheet(4,3,470,470,(c,i,w,h)=>{const [n,t]=N[i],[a,b]=M[(i*5)%6];
      const plan=StickScene.compile({actors:[{x:0,style:{character:a}},{x:600,flip:-1,style:{character:b}}],actions:[{action:'interaction',motion:n,actor:0,to:1}]});
      whole(c,w,h,plan,t);label(c,n+' '+t,w/2,h-10,16)},pastel)},
  gorunum:()=>{const V=['front','side','back'],R=[{},{expression:'happy',arms:{L:[.35,-.15],R:[2.3,.5]}},{character:'polis'},{gait:'walk'}];
    sheet(6,4,280,330,(c,i,w,h)=>{const v=V[i%3],r=R[Math.floor(i/6)],n=i%6<3?'patron':'teyze';drawStick(c,{character:n,...r,view:v,x:r.gait?w/2-80:w/2,y:h-40,s:270,t:.33});label(c,v,w/2,h-10,15)},pastel)},
  sahne:()=>{const cells=[];
    const plan=StickScene.compile({actors:[{x:0,style:{character:'bakkal',held:'none'}},{x:1100,flip:-1,style:{character:'gelin',held:'none'}}],tables:{a:420},props:[{id:'p',item:'letter',table:'a',weight:.3}],
      actions:[{action:'walk',to:'a'},{action:'take',prop:'p'},{action:'inspect'},{action:'walk',meet:1},{action:'give',to:1},{actor:1,action:'inspect',expression:'shock'},{actor:0,action:'explain',duration:1.4},{actor:0,action:'wave',duration:1.6},{actor:0,action:'shrug',duration:1.2}]});
    const at=[.06,.17,.24,.32,.5,.58,.66,.76,.88,.96];
    for(const u of at)cells.push(['sahne '+u,(c,w,h)=>whole(c,w,h,plan,u*plan.duration)]);
    for(const [a,t] of [['phone',1.2],['stamp',.9],['gavel',.9]])cells.push([a,(c,w,h)=>focus(c,w,h,(g,drawActor)=>StickDeskArt.draw(g,{x:300,y:1500,s:900,t,physics:{action:a}},{drawActor}),'R',760)]);
    for(const [n,t] of [['duel',.9],['exchange',.9],['lantern',1.6]])cells.push([n,(c,w,h)=>{c.translate(w*.2,h*.86);StickStage.draw(c,{x:0,y:0,s:w*.75,sequence:n,t})}]);
    const cast=StickCast.compile({count:2,turns:[{actor:0,to:1,start:.2,duration:3,action:'point'},{actor:1,to:0,start:3.4,duration:2}]});
    cells.push(['konuşma',(c,w,h)=>{c.scale(w/1080,w/1080);StickCast.draw(c,cast,1.6,{y:1000,s:760})}]);
    const meet=StickSocial.compile(['shake','hug','pat','explain'].map(action=>({action})));
    for(const [n,u] of [['tokalaş',.1],['sarıl',.35],['omuz',.6],['anlat',.88]])cells.push([n,(c,w,h)=>{c.translate(w*.25,h*.86);StickMeet.draw(c,meet,u*meet.duration,{s:w*.8})}]);
    for(const [n,t] of [['write',1.2],['hold',1.6]])cells.push([n,(c,w,h)=>{const q=StickAct[n](t);c.translate(w*.12,h*1.02);c.scale(w/900,w/900);
      drawStick(c,{x:220,y:0,s:1000,acting:q,hat:'none',shadow:false,hand:StickProps.grip(q,t)})}]);
    let k=0;while(k<4&&!(StickSequence.pose({sequence:'trip',t:k,x:0,y:0,s:1}).open>.99))k+=.05;
    cells.push(['yere kapan',(c,w,h)=>{const s=w*.8,o={sequence:'trip',t:k+.1,y:h*.9,s,hat:'none'};drawStick(c,{...o,x:w/2-StickSequence.pose({...o,x:0}).x})}]);
    sheet(6,4,330,360,(c,i,w,h)=>{const e=cells[i];if(!e)return;try{c.save();e[1](c,w,h);c.restore()}catch(x){c.restore();label(c,String(x.message).slice(0,40),w/2,h/2,12)}label(c,e[0],w/2,h-10,15)},pastel)},
  canli:()=>{const N=['sarjAleti','telefon','buzdolabi','corap','lamba','terlik','kedi','kopek','keci','cin','uzayliStajyer','magaraBaba','bebek','robot','yatakAltiCanavar','magaraCocuk'],G=['point','wave','surpriseJump','facepalm'];
    sheet(8,2,280,320,(c,i,w,h)=>{const n=N[i],p=gag(G[i%4],n);whole(c,w,h,p.plan,p.t);label(c,n+' · '+G[i%4],w/2,h-10,14)},pastel)},
  // Gerçek telefon boyu: 360 px geniş ekranda karakterin yaklaşık yüksekliği.
  telefon:()=>{const G=['point','wave','facepalm','surpriseJump','beg','victoryDance','shrug','stompAngry'],M=['memur','teyze','patron','ogrenci','ciftci','kiz','nine','genc'],N=['baba','bakkal','polis','itfaiyeci','gelin','korsan','iskadini','cayci'];
    sheet(8,4,150,190,(c,i,w,h)=>{const r=Math.floor(i/8);if(r===0){const p=gag(G[i],M[i]);whole(c,w,h,p.plan,p.t)}else if(r===1)drawStick(c,{character:N[i-8],x:w/2,y:h-14,s:140,t:.7});else if(r===3){drawStick(c,{character:['patron','teyze','genc','kiz'][(i-24)>>1],view:i%2?'back':'side',x:w/2,y:h-14,s:140,t:.7,expression:'happy',arms:{L:[.4,-.1],R:[2.4,.3]}})}else{const k=i-16,p=gag(G[k],['kedi','sarjAleti','cin','telefon','kopek','robot','bebek','lamba'][k]);whole(c,w,h,p.plan,p.t)}},pastel)}
};
module.exports={pages};
if(require.main===module)(async()=>{
  const [prefix='son',...only]=process.argv.slice(2);
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try{
    await Promise.all((only.length?only:Object.keys(pages)).map(async name=>{
      const page=await openEngine(browser);
      await page.evaluate(()=>{
        window.bare={drawSet(){},drawTable(){}};
        window.gag=(motion,character)=>{const plan=StickScene.compile({actors:[{x:0,style:{character}}],actions:[{action:'gag',motion,actor:0}]});
          let t=plan.duration*.45;try{t=GagMotions.peak?.(motion)??t}catch{}return {plan,t:t<plan.duration?t:plan.duration*.45}};
        // Draw once on a probe canvas to learn the outline and the hands.
        window.probe=draw=>{const v=document.createElement('canvas');v.width=1080;v.height=1920;const g=v.getContext('2d'),out={L:[],R:[]};
          draw(g,(q,o)=>drawStick(q,{...o,shadow:false,hand(x,k,e,...a){const n=x.getTransform();out[k].push([n.a*e[0]+n.c*e[1]+n.e,n.b*e[0]+n.d*e[1]+n.f]);o.hand?.(x,k,e,...a)}}));
          const d=g.getImageData(0,0,1080,1920).data;let x0=1e9,x1=-1,y0=1e9,y1=-1;for(let y=0;y<1920;y+=4)for(let x=0;x<1080;x+=4)if(d[(y*1080+x)*4+3]>150){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
          return {...out,box:[x0,y0,x1,y1]}};
        // Crop around a point, or around hand `at` of the first actor.
        window.focus=(c,w,h,draw,at,width)=>{const p=typeof at==='string'?probe(draw)[at][0]:at;
          c.scale(w/width,w/width);c.translate(width/2-p[0],width*h/w/2-p[1]);draw(c,drawStick)};
        window.whole=(c,w,h,plan,t)=>{const [x0,y0,x1,y1]=probe((g,drawActor)=>plan.draw(g,t,{...bare,drawActor})).box,z=Math.min((w-24)/(x1-x0),(h-50)/(y1-y0));
          c.save();c.translate(w/2-z*(x0+x1)/2,h-32-z*y1);c.scale(z,z);plan.draw(c,t,bare);c.restore()};
      });
      const ok=await page.evaluate(pages[name]);
      if(ok===false){console.log('atlandı',name);return page.close()}
      const data=await page.evaluate(()=>document.querySelector('#sheet').toDataURL('image/jpeg',.9));
      const file=path.join(__dirname,prefix+'-'+name+'.jpg');fs.writeFileSync(file,Buffer.from(data.split(',')[1],'base64'));console.log(file);await page.close();
    }));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
