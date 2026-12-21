// Run against an actual template checkout with Playwright available.
const {chromium}=require('playwright');
const path=require('node:path');
const web=path.resolve(__dirname,'../template/web');
(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
 try{
  const p=await browser.newPage();
  for(const n of ['lib','locomotion','acting','sequence','daily','vendor/matter.min','rigid','flow','harbor','harbor-art','chars'])
    await p.addScriptTag({path:path.join(web,n+'.js')});
  console.table(await p.evaluate(()=>{
    const H=StickHarbor,c=document.createElement('canvas').getContext('2d');
    const dist=([x,y],[a,b])=>Math.hypot(x-a,y-b);
    let where='gait',feet,hands;
    const check=(ok,msg)=>{if(!ok)throw Error(where+' '+msg)};
    const near=(p,q)=>check(dist(p,q)<.002,'Miss '+p+' '+q);
    const pos=(x,y)=>{const p=c.getTransform().transformPoint({x,y});return [p.x,p.y]};
    for(const fn of ['moveTo','lineTo','ellipse']){
      const original=c[fn].bind(c);
      c[fn]=(x,y,...args)=>{
        if(fn==='ellipse'&&args[0]===26&&args[1]===26)hands.push(pos(x,y));
        if(fn==='moveTo'&&x<=-18&&y===16)feet.push([pos(x,y)]);
        if(fn==='lineTo'&&x>=18&&y===16)feet.at(-1).push(pos(x,y));
        return original(x,y,...args);
      };
    }
    for(const steps of [1,2,3,6]){
      const t0=(steps*.5-.16)/.96,dt=.32/2.44;
      for(const t of [t0,t0+dt]){
        const pose=StickSequence.pose({sequence:'accelerate',x:0,y:0,t,s:1000,physics:{walkSteps:steps}});
        near(pose.world([0,-.3]),StickFlow.gait(t,steps).hip);
        const a=StickFlow.gait(t-1e-6,steps),b=StickFlow.gait(t+1e-6,steps);
        check(dist(a.hip,b.hip)<.004,'Discontinuous root');
        for(const k of ['L','R'])for(const name of ['arms','legs'])
          check(dist(a[name][k].end,b[name][k].end)<.015,'Discontinuous limb');
      }
    }
    const report=[];
    for(const [sequence,count] of Object.entries(H.frames)){
      const [key,min,max,,base]=H.settings[sequence];
      const grab=()=>{const take=H.take(sequence);return JSON.stringify([take.sample?.(2.75),take.sample?.(.3),take.events])};
      const first=grab();
      let frames=0,poses=0,supports=0,maxStep=0;
      for(const v of [min,max,base]){
        const physics={[key]:v},take=H.take(sequence,physics);
        if(sequence==='drop'){
          const end=take.sample(10);
          check(end.filter(b=>b.parent==='glass').length===(v===min?0:6),'Glass threshold');
          check(end.some(b=>b.id==='metal')&&end.some(b=>b.id==='wood'),'Solid prop lost');
        }
        if(sequence==='rush')check(['hip','head'].every(id=>take.events.some(e=>e.id===id)),'Incomplete landing');
        for(const flip of [-1,1]){
          const scale=flip===1?.84:.65,opts={sequence,x:562,y:1000,s:1000*scale,flip,physics};
          const stage=([x,y])=>[opts.x+flip*x*scale,opts.y+y*scale];
          const lock=new Map();
          let prev,agents=new Map();
          const rate=['drop','sail','crowd'].includes(sequence)?1:3;
          for(let i=0;i<count*rate;i++){
            frames++;where=[sequence,v,flip,i/rate].join(' ');
            const t=i/(rate*30);
            feet=[];hands=[];
            const {cast,state:a}=drawHarbor(c,{...opts,t},{debug:i%11===0});
            check(c.getTransform().isIdentity,'Leaked camera');
            if(sequence==='drop'){
              for(const b of a.filter(b=>b.art)){
                const h=(Math.abs(b.w*Math.sin(b.angle))+Math.abs(b.h*Math.cos(b.angle)))/2;
                check(b.y+h<5,'Prop through floor '+b.id);
              }
            }
            if(sequence==='sail'){
              near(a.cloth[0],[0,0]);near(a.cloth[7],[273,0]);near(a.rope[0],[0,0]);
              for(let k=1;k<a.rope.length;k++)check(Math.abs(dist(a.rope[k],a.rope[k-1])-38)<2.7,'Rope length');
              for(const pt of a.cloth)check(pt.every(Number.isFinite),'Invalid cloth');
              if(i===36&&v===base)check(a.cloth.at(-1)[0]>360&&a.rope.at(-1)[0]>80,'Missing wind');
            }
            if(sequence==='crowd'){
              check(cast.length===v,'Actor count');
              const lanes=[];
              for(const q of a){
                const x=q.x*q.flip;
                check((lanes[q.lane]??Infinity)-x>=q.s*.55-.001,'Lane overlap');
                lanes[q.lane]=x;
                const prior=agents.get(q.id);
                if(prior)check(Math.abs((q.phase-prior.phase)*q.s*(q.gait==='run'?650:360)/800-(x-prior.x))<.001,'Foot phase');
                agents.set(q.id,{x,phase:q.phase});
              }
              poses+=cast.length;
              continue;
            }
            if(!cast.length)continue;
            poses++;
            const m=cast[0],head=m.world([0,-.765]),pts=[head];
            check(head[1]<=-198.49,'Head through floor');
            check(feet.length===2&&hands.length===2,'Missing shoe or palm paths');
            for(const [j,k] of ['L','R'].entries()){
              const leg=m.legs[k],arm=m.arms[k];
              near(hands[j],stage(m.world(arm.end)));
              for(const [l,u,w] of [[leg,155,155],[arm,140,130]]){
                const [a,b,d]=[l.root,l.joint,l.end].map(m.world);
                check(Math.abs(dist(a,b)-u)<.001&&Math.abs(dist(b,d)-w)<.001,'Stretch');
                check(b[1]<=-13.99,'Joint through floor');
                pts.push(b,d);
              }
              check(m.world(arm.end)[1]<=-29.99,'Palm through floor');
              check(feet[j].length===2&&feet[j].every(p=>p[1]<=opts.y+.002),'Shoe through floor');
              const mode=leg.contact;
              const slot=k+mode;
              if(mode){
                supports++;
                const pt=feet[j][mode==='toe'?1:0];
                check(Math.abs(pt[1]-stage([0,mode==='step'?-115:0])[1])<.002,'Missing support');
                if(lock.has(slot))near(pt,lock.get(slot));
                lock.set(slot,pt);
              }
              for(const other of ['step','toe','heel','sole'])if(mode!==other)lock.delete(k+other);
            }
            if(sequence==='rush'){
              check(dist(head,a.ball)>=284.49,'Ball inside head');
              if(i===50*rate)check(Math.abs(dist(head,a.ball)-284.5)<.01,'Missed strike');
              if(t>3.3)check(Math.abs(head[1]+199)<.03,'Head not settled');
            }
            if(sequence==='gate'&&a.grip===1)near(hands[1],stage(a.handle));
            if(sequence==='chair'&&a.seat.loaded)check(Math.abs(m.world([0,-.3])[1]+a.seat.bottom-a.seat.y)<.001,'Seat gap');
            if(sequence==='board'){
              check(m.legs.L.contact||m.legs.R.contact,'Lost both feet');
              check(dist(head,[528,-758])>210&&dist(head,[420,-643])>212,'Cabin overlap');
              if(a.grip===1){near(hands[0],stage([416,-615]));near(hands[1],stage([405,-538]))}
            }
            if(prev)for(const [k,p] of pts.entries())maxStep=Math.max(maxStep,dist(p,prev[k]));
            prev=pts;
          }
        }
      }
      check(maxStep<50,'Abrupt motion '+maxStep);
      check(first===grab(),'Different state after re-bake');
      report.push({sequence,frames,poses,supports,maxStep:maxStep.toFixed(2)});
    }
    return report;
  }));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
