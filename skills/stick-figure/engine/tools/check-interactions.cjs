// StickInteractions: real contacts, falls, travel, clean joins and seeking.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const {openEngine}=require(path.resolve(__dirname,'../../../../Stick-Figure-Director-Rig/kontakt.cjs'));
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try{
    const page=await openEngine(browser),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const report=await page.evaluate(()=>{
      const problems=[],check=(ok,msg)=>{if(!ok&&problems.length<60&&!problems.includes(msg))problems.push(msg)};
      const dist=([x,y],[a,b])=>Math.hypot(x-a,y-b),I=StickInteractions;
      const make=(name,who=['teyze','genc'],gap=760,flip=1)=>StickScene.compile({actors:I.solo(name)?[{x:0,flip,style:{character:who[0]}}]:[{x:0,flip,style:{character:who[0]}},{x:flip*gap,flip:-flip,style:{character:who[1]}}],
        actions:[{id:'i',action:'interaction',motion:name,to:I.solo(name)?undefined:1}]});
      // Skull centre of the drawn body, from the same rig the wardrobe draws.
      const head=a=>{
        const p=a.pose,m={h:-p.hip[1]/1000,lean:p.lean,lie:p.lie,stretch:p.stretch,legs:{},arms:{}};
        for(const [k,s] of [['L',-1],['R',1]]){m.legs[k]={root:[s*.032,-.3],joint:[s*.04,-.15],end:[s*.055,0],angle:0};m.arms[k]={root:[s*.073,-.535],joint:[s*.073,-.4],end:[s*.1,-.3],angle:0}}
        const r=StickWardrobe.rig({character:a.style.character,sequence:'sceneActor'},m),v=320*r.torso+145,k=a.scale??1;
        return [a.x+k*a.flip*(p.hip[0]+v*Math.sin(p.lean)),(a.y??0)-k*(r.h*1000+v*Math.cos(p.lean))];
      };
      const hand=(a,k)=>[a.x+a.flip*(a.scale??1)*a.pose.arms[k].end[0],(a.y??0)+(a.scale??1)*a.pose.arms[k].end[1]];
      let frames=0,jump={};
      for(const name of I.names)for(const [who,gap,flip] of [[['teyze','genc'],760,1],[['patron','ogrenci'],420,-1],[['nine','doktor'],1200,1]]){
        const s=make(name,who,gap,flip),tag=name+' '+gap,n=Math.round(s.duration*120);let before;
        for(let i=0;i<=n;i++){
          const q=s.sample(i/120);frames++;
          for(const [j,a] of q.actors.entries()){
            for(const k of ['L','R']){
              const l=a.pose.legs[k],m=a.pose.arms[k],r=a.pose.armLength?.[k]??1;
              check([...m.end,...m.joint,...l.end,...l.joint].every(Number.isFinite),tag+' not finite');
              check(Math.abs(dist(l.root,l.joint)-155)<.001&&Math.abs(dist(l.joint,l.end)-155)<.001,tag+' leg length');
              check(Math.abs(dist(m.root,m.joint)-140*r)<.001&&Math.abs(dist(m.joint,m.end)-130*r)<.001,tag+' arm length');
              check(l.end[1]<8,tag+' foot under the floor');
              check(m.end[1]<-20,tag+' hand under the floor');
            }
            if(before){const d=Math.hypot(a.x-before[j].x,a.pose.hip[1]-before[j].pose.hip[1]),e=dist(head(a),head(before[j]))*(a.flip===before[j].flip?1:0);
              const t=(i/120).toFixed(2);if(d>(jump[name]?.[0]??0))jump[name]=[Math.round(d),t,j,gap];
              check(d<62,tag+' body jumps '+Math.round(d)+' at '+t+' actor '+j);check(e<150,tag+' head jumps '+Math.round(e)+' at '+t+' actor '+j)}
          }
          before=q.actors;
        }
        for(const t of [0,s.duration])for(const [j,a] of s.sample(t).actors.entries()){
          check(Math.abs(a.x-(j?flip*gap:0))<.01&&a.flip===(j?-flip:flip)&&Math.abs(a.y??0)<.01,tag+' does not return to its mark at '+t);
          check(Math.abs(a.pose.hip[1]+326)<6&&Math.abs(a.pose.lean)<.06,tag+' does not start or end standing');
        }
        const direct=JSON.stringify(s.sample(s.duration*.61).actors);s.sample(.1);check(direct===JSON.stringify(s.sample(s.duration*.61).actors),tag+' depends on order');
        // What makes each action itself.
        const cue=c=>s.sample(s.cues['i.'+c]),all=Array.from({length:91},(_,i)=>s.sample(s.duration*i/90));
        const low=(j,at)=>all.filter(q=>-head(q.actors[j])[1]<at).length/91,reach=j=>Math.max(...all.map(q=>Math.abs(q.actors[j].x-(j?flip*gap:0))));
        const min=f=>Math.min(...all.map(f));
        if(name==='slapBonk')check(dist(hand(s.sample(.98).actors[0],'R'),head(s.sample(.975).actors[1]))<330,tag+' slap misses');
        if(name==='pushFall')check(low(1,330)>.2&&reach(1)>450,tag+' nobody falls');
        if(name==='slipperThrow'){
          check(low(1,330)>.18,tag+' target stays up');
          const hit=s.sample(1.375),p=hit.interactions.find(p=>p.art==='slipper');check(p&&dist([p.x,p.y],head(hit.actors[1]))<260,tag+' slipper misses the face');
          const held=s.sample(.8);check(dist([held.interactions.find(p=>p.art==='slipper').x,held.interactions.find(p=>p.art==='slipper').y],hand(held.actors[0],'R'))<1,tag+' slipper not in hand');
        }
        if(name==='highFiveMiss')check(low(0,330)>.2&&low(1,330)===0,tag+' wrong person falls');
        if(name==='hug')check(min(q=>Math.abs(q.actors[0].x-q.actors[1].x))<330&&min(q=>q.actors[1].pose.hip[1])<-370,tag+' no embrace');
        if(name==='handshake'){
          for(const t of [1,1.4,1.9,2.3]){const q=s.sample(t);check(dist(hand(q.actors[0],'R'),hand(q.actors[1],'R'))<40,tag+' hands do not meet at '+t)}
          check(min(q=>Math.abs(q.actors[0].x-q.actors[1].x))<=Math.min(gap,510),tag+' nobody walks up');
        }
        if(name==='dragArm')for(const t of [.7,1,1.6,2.2,2.7]){const q=s.sample(t);check(dist(hand(q.actors[0],'R'),hand(q.actors[1],'R'))<2,tag+' grip breaks at '+t)}
        if(name==='dragArm')check(low(1,360)>.25,tag+' victim is not dragged');
        if(name==='tugOfWar')for(const t of [.7,1.2,1.8,2.4]){const q=s.sample(t),p=q.interactions.find(p=>p.art==='rope');check(dist(p.a,hand(q.actors[0],'R'))<1&&dist(p.b,hand(q.actors[1],'R'))<1&&Math.abs(q.actors[0].pose.lean)>.4,tag+' rope or lean at '+t)}
        if(name==='carryBack')check(Math.max(...all.map(q=>-q.actors[1].pose.hip[1]))>430&&low(0,340)>.12,tag+' no ride');
        if(name==='chase'||name==='runCircles')check(reach(0)>560,tag+' nobody runs');
        if(name==='plugSocket'){const q=s.sample(1.5),p=q.interactions.find(p=>p.art==='plug');check(dist([p.x,p.y],hand(q.actors[0],'R'))<110&&low(0,330)>.14,tag+' plug or blast')}
        if(name==='packSuitcase')check(min(q=>q.actors[0].pose.hip[1])<-650&&low(0,330)>.1,tag+' no burst');
        if(name==='sleepJolt')check(low(0,420)>.25&&min(q=>q.actors[0].pose.hip[1])<-700,tag+' no jolt');
      }
      // Every body family draws, inside the box the fixed camera reserves.
      const canvas=document.createElement('canvas');canvas.width=270;canvas.height=480;const c=canvas.getContext('2d');
      for(const name of I.names)for(const who of [['terlik','telefon'],['kral','kiz'],[undefined,undefined]]){
        const s=make(name,who);for(let i=0;i<=12;i++){c.setTransform(.25,0,0,.25,0,0);const q=s.draw(c,s.duration*i/12,{drawActor:drawDirectedStick});
          const k=s.camera(0);for(const a of q.actors)check(Math.abs(a.x-k.cx)*k.z<540,name+' leaves the frame')}
      }
      const bad=f=>{try{f();return false}catch(e){return e instanceof RangeError}};
      check(bad(()=>StickScene.compile({actors:[{x:0}],actions:[{action:'interaction',motion:'hug'}]})),'a hug needs a partner');
      check(bad(()=>StickScene.compile({actors:[{x:0}],actions:[{action:'interaction',motion:'none'}]})),'unknown names must fail');
      return {problems,frames,clips:I.names.length,jump};
    });
    assert.deepEqual(errors,[]);
    assert.deepEqual(report.problems,[],JSON.stringify(report.jump));
    console.log('Interactions',report.clips,'clips',report.frames,'frames ok');
  }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
