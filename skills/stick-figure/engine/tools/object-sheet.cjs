// Contact sheets for the living objects. Every cell is a real StickScene frame.
//   node skills/stick-figure/engine/tools/object-sheet.cjs [outDir] [page ...]
// Pages: kadro yuzler ruh hareket-1..3 serit yuruyus tasima konusma telefon-boyu siluet
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../../..');
const {openEngine}=require(path.join(root,'Stick-Figure-Director-Rig/kontakt.cjs'));
const out=path.resolve(process.argv[2]??path.join(root,'docs/gece/esya-karakter'));
const all=['kadro','yuzler','ruh','hareket-1','hareket-2','hareket-3','serit','yuruyus','tasima','konusma','telefon-boyu','siluet'];
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try{
    const page=await openEngine(browser);
    await page.evaluate(()=>{
      const off=document.createElement('canvas'),none=()=>{};
      // Draw one compiled frame with a fixed, unzoomed camera.
      window.frame=(c,plan,time,w,h,{scale,mid,floor=26,black=false})=>{
        off.width=w;off.height=h;const o=off.getContext('2d'),k=plan.camera(time);
        const m=mid??plan.sample(time).actors[0].x;
        o.setTransform(scale,0,0,scale,w/2-m*scale,h-floor);
        o.translate(k.cx,k.cy);o.scale(1/k.z,1/k.z);o.translate(-540,-960);
        plan.draw(o,time,{drawSet:none,drawActor:(x,q)=>drawDirectedStick(x,{...q,shadow:!black&&q.shadow})});
        o.setTransform(1,0,0,1,0,0);
        if(black){o.globalCompositeOperation='source-in';o.fillStyle='#000';o.fillRect(0,0,w,h);o.globalCompositeOperation='source-over'}
        c.fillStyle='rgba(60,40,20,.35)';c.fillRect(0,h-floor,w,2);c.drawImage(off,0,0);
      };
      window.gagShot=(c,style,motion,u,w,h,scale,more={})=>{
        const plan=StickScene.compile({actors:[{x:0,style}],actions:[{action:'gag',motion}]}),time=plan.duration*u,a=plan.sample(time).actors[0];
        frame(c,plan,time,w,h,{scale,mid:a.x+a.flip*(a.pose.hip[0]+200*Math.sin(a.pose.lean)),...more});
      };
      window.act=(c,style,q,u,w,h,scale,more={})=>{const plan=StickScene.compile({actors:[{x:0,style}],actions:[q]});frame(c,plan,plan.duration*u,w,h,{scale,...more})};
    });
    for(const name of process.argv.slice(3).length?process.argv.slice(3):all){
      const data=await page.evaluate(name=>{
        const N=StickObjects.names,G=GagMotions.names;
        const own={sarjAleti:'kizgin',yeniKablo:'gurur',telefon:'yalvaran',buzdolabi:'nealaka',calarSaat:'kizgin',corap:'uzgun',tostMakinesi:'saskin',kumanda:'sinsi',televizyon:'uykulu',bavul:'mutlu',terlik:'hayalkirikligi',supurge:'suclu',lamba:'utanmis',caydanlik:'kahkaha'};
        if(name==='kadro')sheet(5,Math.ceil(N.length/5),340,430,(c,i,w,h)=>{const n=N[i];if(!n)return;act(c,{character:n,mood:own[n],...(n==='telefon'?{battery:.01}:{})},{action:'wait'},.35,w,h,.345,{floor:58});label(c,n,w/2,h-14)},pastel);
        if(name==='yuzler'){const M=['calm','happy','furious','shock','crying','sly','laugh','sleepy'];
          sheet(M.length,N.length,190,230,(c,i,w,h)=>{const n=N[Math.floor(i/M.length)],m=M[i%M.length];act(c,{character:n,mood:m},{action:'wait'},.3,w,h,.19,{floor:16});if(i<M.length)label(c,m,w/2,18,15)},i=>pastel(Math.floor(i/M.length)))}
        if(name==='ruh'){const M=StickExpressions.names;
          sheet(8,4,250,290,(c,i,w,h)=>{const m=M[i];if(!m)return;act(c,{character:N[(i*5+2)%N.length],mood:m},{action:'wait'},.4,w,h,.24,{floor:34});label(c,m,w/2,h-10,16)},pastel)}
        if(name.startsWith('hareket-')){const r=+name.at(-1)-1,L=N.slice(r*5,r*5+5);
          sheet(16,L.length,175,215,(c,i,w,h)=>{const g=G[i%16],n=L[Math.floor(i/16)];gagShot(c,{character:n},g,GagMotions.peak(g),w,h,.135,{floor:20});if(i<16)label(c,g,w/2,16,14)},i=>pastel(Math.floor(i/16)))}
        if(name==='serit'){const R=[['sarjAleti','surpriseJump'],['buzdolabi','stompAngry'],['telefon','faint'],['calarSaat','panicRun'],['corap','sobbing'],['tostMakinesi','jawDrop'],['bavul','victoryDance'],['terlik','beg']],T=[.04,.12,.22,.34,.5,.66,.82,.95];
          sheet(8,R.length,210,235,(c,i,w,h)=>{const [n,g]=R[i>>3];gagShot(c,{character:n},g,T[i%8],w,h,.145);if(!(i%8))label(c,g,w/2,20,17)},i=>pastel(i>>3))}
        if(name==='yuruyus')sheet(10,N.length,170,190,(c,i,w,h)=>{const n=N[Math.floor(i/10)],plan=StickScene.compile({actors:[{x:0,style:{character:n}}],actions:[{action:'walk',to:760}]}),t=plan.duration*(.06+.088*(i%10));frame(c,plan,t,w,h,{scale:.145,floor:18})},i=>pastel(Math.floor(i/10)));
        if(name==='tasima'){
          const plan=StickScene.compile({actors:[{x:-620,style:{character:'telefon',mood:'mutlu'}},{x:1150,flip:-1,style:{character:'buzdolabi',mood:'nealaka'}}],tables:{a:60},props:[{id:'p',item:'letter',table:'a',weight:.3}],
            actions:[{action:'walk',to:'a'},{action:'take',prop:'p'},{action:'inspect',expression:'sok'},{action:'walk',meet:1},{action:'give',to:1},{actor:1,action:'inspect',expression:'kizgin'}]});
          sheet(6,4,330,300,(c,i,w,h)=>{
            if(i<12){frame(c,plan,plan.duration*(i+.6)/12,w,h,{scale:.155,mid:265,floor:30});return}
            const k=i-12,style={character:['sarjAleti','terlik','buzdolabi','corap','telefon','yeniKablo'][k%6],mood:['kizgin','uzgun','sinsi','hickiran','gurur','gurur'][k%6],carry:k%6===4?'umbrella':'bavul'};
            if(k<6)act(c,style,{action:'walk',to:900},.18+.09*k,w,h,.23,{floor:30});
            else gagShot(c,style,['wave','stompAngry','tiptoeSneak','faint','shrug','victoryDance'][k-6],GagMotions.peak(['wave','stompAngry','tiptoeSneak','faint','shrug','victoryDance'][k-6]),w,h,.2,{floor:30});
          },pastel)}
        if(name==='konusma')sheet(8,5,200,240,(c,i,w,h)=>{const n=['sarjAleti','buzdolabi','telefon','televizyon','supurge'][i>>3],plan=StickScene.compile({actors:[{x:0,style:{character:n,mood:['kizgin','nealaka','yalvaran','uykulu','suclu'][i>>3]}}],actions:[{action:'explain',text:'Yıllarca büküldüm, unutuldum, yeter artık!',duration:3}]});frame(c,plan,3*(i%8+.7)/8.4,w,h,{scale:.195,floor:18})},i=>pastel(i>>3));
        if(name==='telefon-boyu')sheet(14,3,96,132,(c,i,w,h)=>{const n=N[i%14];if(!n)return;act(c,{character:n,mood:['furious','laugh','shock'][Math.floor(i/14)]},{action:'wait'},.3,w,h,.098,{floor:12})},pastel);
        if(name==='siluet')sheet(7,4,230,290,(c,i,w,h)=>{const n=N[i%N.length];if(i<N.length)act(c,{character:n},{action:'wait'},.3,w,h,.235,{black:true});else gagShot(c,{character:n},G[(i*3)%16],GagMotions.peak(G[(i*3)%16]),w,h,.17,{black:true})},()=>'#f4f1ea');
        return document.querySelector('#sheet').toDataURL('image/png');
      },name);
      const file=path.join(out,name+'.png');fs.writeFileSync(file,Buffer.from(data.split(',')[1],'base64'));console.log(file);
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
