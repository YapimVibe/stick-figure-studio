// Check the shipped renderer as well as its joint data. A correct ankle
// position alone does not guarantee a planted shoe after mirroring.
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const page=await browser.newPage({offline:true}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>errors.push(r.url()));
  await page.goto(pathToFileURL(path.resolve(__dirname,'../template/web/index.html')).href+'?render=1');
  await page.addScriptTag({path:path.resolve(__dirname,'../../../../Stick-Figure-Director-Rig/director-rig.js')});
  const report=await page.evaluate(async()=>{
   await document.fonts.ready;
   const check=(ok,msg)=>{if(!ok)throw Error(msg)};
   const near=(a,b,eps=1e-6)=>check(Math.abs(a-b)<eps,a+' vs '+b);
   const length=([x,y],[a,b])=>Math.hypot(x-a,y-b);
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
   canvas.width=270;canvas.height=480;ctx.scale(.25,.25);
   const stats={poses:0,draws:0,soles:0,clasps:0,coins:0,maxSlip:0};
   const outline=[];
   for(const [method,expected] of [['moveTo',-22],['lineTo',42]]){
    const original=ctx[method];
    ctx[method]=function(x,y){
     if(x===expected&&y===16){
      const p=this.getTransform().transformPoint({x,y});
      outline.push([p.x*4,p.y*4]);
     }
     return original.call(this,x,y);
    };
   }
   function render(shot,t,scene){
    outline.length=0;
    const state=shot.draw(ctx,t,scene);
    near(ctx.getTransform().a,.25);near(ctx.getTransform().e,0);
    stats.draws++;
    return state;
   }
   const cases={K09:{burst:1.22},K11:{hidden:1.7,clear:3.21},K14:{check:2.7},
    K16:{toss1:1.02,catch2:2.9},K17:{clasp:1.23,restore:2.34,release:4.12}};
   for(const [id,at] of Object.entries(cases)){
    check(!StickChannels.compile(id).sample(0).performance,'Changed overlay default');
    for(const flip of [-1,1]){
     const opts={performance:{flip},borderX:flip===1?403:677};
     if(flip===-1)Object.assign(opts,{at,duration:5});
     const shot=StickChannels.compile(id,opts),{duration,cues}=shot;
     if(flip<0)for(const [key,t] of Object.entries(at))near(t,cues[key]);
     const pose=t=>shot.sample(t).performance;
     let previous;
     for(let j=0;j<=900;j++){
      const t=duration*j/900,p=pose(t);
      for(const [i,m] of p.actors.entries()){
       stats.poses++;
       const {arms,legs,face}=m.pose;
       check(face.acting.every(Number.isFinite)&&face.look.every(Number.isFinite),'Invalid face');
       check(legs.L.contact||legs.R.contact,'Lost support');
       for(const k of ['L','R']){
        const arm=arms[k],leg=legs[k];
        near(length(arm.root,arm.joint),140);near(length(arm.joint,arm.end),130);
        near(length(leg.root,leg.joint),155);near(length(leg.joint,leg.end),155);
        if(previous){
         const last=previous.actors[i].pose;
         check(length(arm.end,last.arms[k].end)<35&&length(leg.end,last.legs[k].end)<35,id+' limb jump at '+t);
         check(length(face.look,last.face.look)<.19,id+' eye jump at '+t);
        }
       }
      }
      if(id==='K17'){
       const [a,b]=p.actors;
       const heads=p.actors.map(({pose:{hip,lean},x,y,s,flip})=>
         [x+flip*s*(hip[0]+465*Math.sin(lean))/1000,y+s*(hip[1]-465*Math.cos(lean))/1000]);
       check(length(...heads)>.4*a.s,'Heads collide');
       if(p.linked){
        for(const m of [a,b]){
         const [x,y]=m.pose.arms.R.end;
         near(length([m.x+m.s*x*m.flip/1000,m.y+y*m.s/1000],p.anchor),0);
        }
        stats.clasps++;
       }
      }
      if(id==='K16'){
       check(p.coins.length===3,'Coin lost');
       for(const [i,coin] of p.coins.entries()){
        const owner=t<cues.departures[i]-1e-9?0:t<cues.arrivals[i]-1e-9?null:1;
        check(owner===coin.owner,'Wrong ownership at '+t);
        if(owner!==null){
         const m=p.actors[owner],[x,y]=m.pose.arms.R.end;
         near(coin.center[0],m.x+m.flip*m.s*(x+24)/1000);
         near(coin.center[1],m.y+m.s*(y-42-28*(owner?i:2-i))/1000);
        }
        stats.coins++;
       }
      }
      previous=p;
     }
     const locks=new Map();
     for(let j=0;j<=shot.frames;j++){
      const frame=render(shot,j/30);
      check(outline.length===4*frame.cast.length,id+' missing sole contour');
      for(const [i,m] of frame.cast.entries()){
       for(const k of ['L','R']){
        const leg=m.legs[k];
        for(const edge of ['heel','toe']){
         const [x,y]=outline.shift(),key=i+k+edge;
         check(y<=m.y+.001,id+' shoe below ground '+y+' vs '+m.y);
         if(leg.contact==='sole'||leg.contact===edge){
          near(y,m.y,.001);stats.soles++;
          if(locks.has(key))stats.maxSlip=Math.max(stats.maxSlip,Math.abs(locks.get(key)-x));
          locks.set(key,x);
         }else locks.delete(key);
        }
       }
       if(id==='K17'&&frame.performance.linked)near(length(m.world(m.arms.R.end),frame.performance.anchor),0);
      }
     }
     const snap=(clip,t)=>{render(clip,t);return canvas.toDataURL()};
     const sampleTime=duration*.526,original=snap(shot,sampleTime);
     for(const t of [duration,0,.37*duration,.74*duration])render(shot,t);
     check(original===snap(shot,sampleTime),id+' reverse seek changed pixels');
     if(id==='K11'){
      const empty=StickChannels.compile(id,{...opts,performance:{flip,drawActor:()=>null}});
      for(const t of [cues.hidden,(cues.hidden+cues.clear)/2,cues.clear]){
       check(snap(shot,t)===snap(empty,t),'Actor visible through cover at '+t);
      }
      check(snap(shot,duration)!==snap(empty,duration),'Actor never emerged');
      near(pose(cues.land).actors[0].pose.legs.R.heel[1],0);
     }
     if(id==='K14'){
      const m=render(shot,cues.check).cast[0];
      const boots=['L','R'].map(k=>m.world(m.legs[k].end)[0]-opts.borderX);
      check(boots[0]*boots[1]<0&&m.face.look[1]>.7,'Did not inspect the border');
      const final=render(shot,duration).cast[0];
      check(flip*(final.x-opts.borderX)>160,'Border never crossed');
     }
     if(id==='K09'){
      const before=pose(cues.burst).actors[0].pose,after=pose(cues.shield).actors[0].pose;
      check(before.face.blink===0&&after.face.blink>.95&&after.hip[1]>before.hip[1]+40,'Incorrect recoil');
      check(after.arms.R.end[1]<after.hip[1]-400,'No protective arm');
     }
     if(id==='K16'){
      for(let i=0;i<3;i++){
       const start=cues.departures[i],end=cues.arrivals[i],h=1e-6;
       const coin=t=>pose(t).coins[i];
       check(coin(start).owner===null&&coin(end).owner===1,'Incorrect transfer cue');
       check(length(coin(end-h).center,coin(end).center)<.005,'Discontinuous catch');
       for(const k of [0,1]){
        const a=coin(start-h).center[k],b=coin(start).center[k],c=coin(start+h).center[k];
        near((b-a)/h,(c-b)/h,.12);
       }
       if(flip===1){
        const a=coin(start).center,b=coin(end).center,m=coin((start+end)/2).center;
        near(m[0],(a[0]+b[0])/2);near(m[1],(a[1]+b[1])/2-222);
       }
      }
     }
     if(id==='K17'){
      check(!pose(cues.clasp-.01).linked&&pose(cues.clasp).linked&&pose(cues.release).linked&&
       !pose(cues.release+.01).linked,'Invalid clasp interval');
      near(shot.sample(cues.restore).color,0);near(shot.sample(duration).color,1);
      const end=render(shot,duration).cast;
      check(length(...end.map(m=>m.world(m.arms.R.end)))>180,'Hands failed to release');
     }
     const custom=StickChannels.compile(id,{performance:{flip,drawActor:drawDirectedStick}});
     render(custom,1,(c,t,q)=>{near(t,q.source);c.translate(77,20)});
    }
   }
   // Chromium rounds Canvas transforms to single precision. Measure in portrait pixels.
   check(stats.maxSlip<.001,'Planted sole slid '+stats.maxSlip);
   for(const [id,opts] of [['K11',{performance:{flip:0}}],['K09',{at:{burst:8}}],
    ['K17',{at:{clasp:2,release:1}}],['K14',{borderX:3}],['K06',{}],['K16',{at:{foo:.7}}]]){
    let rejected=false;
    try{StickChannels.compile(id,{performance:true,...opts})}catch(e){rejected=e instanceof RangeError}
    check(rejected,'Bad performance accepted for '+id);
   }
   return stats;
  });
  assert.deepEqual(errors,[]);
  console.log(report);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
