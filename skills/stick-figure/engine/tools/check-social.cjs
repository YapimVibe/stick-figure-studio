const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const url=f=>pathToFileURL(path.resolve(__dirname,f)).href;
const {compile}=require('../template/web/social-plan.js');
for(const input of [[],['wrong'],['wave','enter'],[{action:'enter',actor:1}],
  [{action:'wave',speed:0}],[{action:'bow',actor:2}],[{action:'shake',beats:[]}],
  [{action:'ask',beats:[[1,.2,80]]}],[{action:'ask',beats:[[0,.3,35]]}]]){
  assert.throws(()=>compile(input),RangeError);
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const p=await browser.newPage({offline:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('requestfailed',r=>errors.push(r.url()));
  await p.goto(url('../template/web/index.html'));
  const report=await p.evaluate(()=>{
    const check=(ok,msg)=>{if(!ok)throw Error(msg)};
    const dist=([x,y],[a,b])=>Math.hypot(x-a,y-b);
    const S=StickSocial,G=S.gap;
    const stats={samples:0,joins:0,contacts:0,maxSlip:0,maxContact:0,maxTravel:0};
    const near=(a,b)=>{stats.contacts++;stats.maxContact=Math.max(stats.maxContact,dist(a,b))};
    const points=m=>[m.hip,...[m.legs.L,m.legs.R,m.arms.L,m.arms.R].flatMap(l=>[l.root,l.joint,l.end])];
    const lists=[...Object.values(S.presets)];
    for(const actor of [0,1])for(const speed of [.65,1,1.5])
      lists.push(Object.keys(S.lengths).map(action=>({action,actor:action==='enter'?0:actor,speed})));
    for(const actions of lists){
      const plan=S.compile(actions);
      const anchors={};
      let prev;
      for(let j=0;j<=plan.frames*4;j++){
        const {clip:{action,actor},frame:f,pair,door}=S.sample(plan,j/120);
        stats.samples++;
        const all=pair.flatMap(points);
        if(prev)all.forEach((q,i)=>stats.maxTravel=Math.max(stats.maxTravel,dist(q,prev[i])));
        prev=all;
        const heads=pair.map(m=>m.hip[0]+465*Math.sin(m.lean));
        // In the hug one cheek is behind the other. Eyes must stay visible.
        check(G-heads[0]-heads[1]>(action==='hug'?300:397),'Head overlap '+action);
        for(const [id,m] of pair.entries()){
          check(Object.values(m.legs).some(l=>l.contact),'No support '+action);
          check(m.face.acting.every(Number.isFinite),'Expression');
          for(const k of ['L','R']){
            const leg=m.legs[k],r=leg.rotation;
            for(const [l,a,b] of [[leg,155,155],[m.arms[k],140,130]]){
              check(Math.abs(dist(l.root,l.joint)-a)<1e-5&&Math.abs(dist(l.joint,l.end)-b)<1e-5,'Length '+action);
              const turn=(l.joint[0]-l.root[0])*(l.end[1]-l.root[1])-(l.joint[1]-l.root[1])*(l.end[0]-l.root[0]);
              check((l===leg?turn:-turn)>0,'Reversed joint '+action);
            }
            for(const d of [-27.5,52.5]){
              const key=id+k+d;
              const x=leg.end[0]+d*Math.cos(r)-20*Math.sin(r),y=leg.end[1]+d*Math.sin(r)+20*Math.cos(r);
              check(y<1e-5,'Through floor '+action);
              if(leg.contact&&Math.abs(y)<1e-5){
                anchors[key]??=x;
                stats.maxSlip=Math.max(stats.maxSlip,Math.abs(anchors[key]-x));
              }else delete anchors[key];
            }
          }
        }
        const [a,b]=pair.map(m=>m.arms.R.end);
        if(action==='enter'){
          if(f>=37&&f<=55)near(a,door.handle);
          if(f>=67&&f<=127)check(Math.abs(door.opened-1)<1e-6,'Closed too soon');
        }
        for(const [name,on,off,width] of [['shake',19,49,0],['bump',21,24,58],['five',20,23,36]]){
          if(action===name&&f>=on&&f<=off)near(a,[G-b[0]-width,b[1]]);
        }
        const hug=action==='hug';
        if((hug&&f>=36&&f<=68)||(action==='pat'&&((f>=37&&f<=39)||(f>=54&&f<=56)))){
          for(const i of hug?[0,1]:[actor]){
            const other=pair[1-i],x=hug?-33:87,y=hug?(i===actor?-218:-126):-240;
            const c=Math.cos(other.lean),s=Math.sin(other.lean);
            near(pair[i].arms.R.end,[G-other.hip[0]-x*c+y*s,other.hip[1]+x*s+y*c]);
          }
        }
      }
      for(const clip of plan.clips.slice(1)){
        const before=S.sample(plan,(clip.start-1e-6)/30).pair.flatMap(points);
        const after=S.sample(plan,clip.start/30).pair.flatMap(points);
        check(before.every((v,i)=>dist(v,after[i])<.001),'Jump entering '+clip.action);
        stats.joins++;
      }
    }
    const custom=S.compile([{action:'ask',actor:1,beats:[[.37,.12,46]]}]);
    const m=S.sample(custom,.37);
    check(Math.abs(m.pair[1].face.acting[8]-46)<.001&&m.pair[0].face.acting[8]===0,'Wrong mouth');
    return stats;
  });
  console.log(report);
  assert.ok(report.maxSlip<.001&&report.maxContact<.001&&report.maxTravel<36);
  const dir='../../../../hareket-prova/bulusma/';
  let reference;
  for(const mode of ['sabit','sahne']){
    await p.goto(url(dir+mode+'/web/index.html'));
    const drawn=await p.evaluate(()=>{
      const frames=[];
      for(let f=0;f<TOTAL_FRAMES;f+=3){
        const {cast}=renderFrame(f);
        for(const m of cast)for(const k of ['L','R'])for(const l of [m.arms[k],m.legs[k]])
          frames.push(m.world(l.joint),m.world(l.end));
      }
      return frames;
    });
    if(reference)assert.ok(JSON.stringify(drawn)===JSON.stringify(reference),'Mismatched cameras');
    reference=drawn;
  }
  console.log('Camera samples',reference.length);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
