// Test both mirrored placements and the actual shoe, hand and prop transforms.
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const page=await browser.newPage({offline:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>errors.push(r.url()));
  const local=file=>pathToFileURL(path.resolve(__dirname,file)).href;
  await page.goto(local('../template/web/index.html'));
  const report=await page.evaluate(()=>{
    const check=(ok,msg)=>{if(!ok)throw Error(msg)};
    const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    const statistics={samples:0,held:0,maxSlip:0,maxWristStep:0,maxElbowStep:0};
    for(const bad of [{steps:0},{steps:1.2},{steps:6},{height:400},{hold:5},{weight:NaN},{item:'unknown'}]){
      let failed=false;
      try{StickPickup.plan(bad)}catch(e){failed=e instanceof RangeError}
      check(failed,'Accepted '+JSON.stringify(bad));
    }
    for(const steps of [1,2,3,4,5])for(const weight of [.5,1,1.5])for(const height of [410,430,450]){
      const physics={steps,weight,height,hold:[0,.7,4][steps%3]};
      const {frames,cues}=StickPickup.plan(physics);
      const at=t=>StickSequence.pose({x:0,y:0,s:1000,t,sequence:'pickup',physics});
      let previous;
      const anchors={};
      for(let j=0;j<frames*3;j++){
        const t=j/90,m=at(t),{socket,tableY,angle,owner}=m.props;
        statistics.samples++;
        const wrist=m.world(m.arms.R.end),elbow=m.world(m.arms.R.joint);
        if(previous){
          statistics.maxWristStep=Math.max(statistics.maxWristStep,dist(previous.wrist,wrist));
          statistics.maxElbowStep=Math.max(statistics.maxElbowStep,dist(previous.elbow,elbow));
        }
        previous={wrist,elbow};
        check(Object.values(m.legs).some(l=>l.contact),'Airborne during walk');
        for(const k of ['L','R']){
          for(const [l,a,b] of [[m.legs[k],155,155],[m.arms[k],140,130]]){
            check(Math.abs(dist(l.root,l.joint)*1000-a)<1e-6&&Math.abs(dist(l.joint,l.end)*1000-b)<1e-6,'Bone length');
          }
          const leg=m.legs[k],r=leg.angle+m.lean;
          const [x,y]=m.world(leg.end);
          for(const d of [-27.5,52.5]){
            const p=[x+d*Math.cos(r)-20*Math.sin(r),y+d*Math.sin(r)+20*Math.cos(r)];
            check(p[1]<1e-6,'Shoe below floor');
            const id=k+d;
            if(Math.abs(p[1])<1e-6&&leg.contact){
              if(anchors[id])statistics.maxSlip=Math.max(statistics.maxSlip,dist(p,anchors[id]));
              else anchors[id]=p;
            }else delete anchors[id];
          }
        }
        if(owner!=='table'){
          statistics.held++;
          check(dist(socket,wrist)<1e-6,'Broken grip');
        }
        if(owner!=='hand')check(Math.abs(socket[1]+72-tableY)<1e-7&&angle===0&&socket[0]===264,'Table contact');
        if(t>cues.release+.5)check(dist(socket,wrist)>80,'Hand failed to separate');
      }
      for(const t of [cues.heel,cues.contact,cues.lift,cues.land,cues.release]){
        const a=at(t-1e-6),b=at(t+1e-6);
        for(const k of ['L','R'])for(const g of ['arms','legs'])for(const point of ['root','joint','end'])
          check(dist(a.world(a[g][k][point]),b.world(b[g][k][point]))<.01,'Pose jump at '+t);
      }
    }
    // These probes observe coordinates after the real canvas transforms.
    const c=document.createElement('canvas').getContext('2d');
    const xy=(x=0,y=0)=>{const p=c.getTransform().transformPoint({x,y});return [p.x,p.y]};
    let probe,hand,soles;
    const arc=c.arc.bind(c),move=c.moveTo.bind(c),lineTo=c.lineTo.bind(c);
    c.arc=(x,y,r,...rest)=>{if(x===-6&&y===0&&r===26)hand=xy();arc(x,y,r,...rest)};
    c.moveTo=(x,y)=>{if(x===-22&&y===16)soles.push(xy(x,y));move(x,y)};
    c.lineTo=(x,y)=>{if(x===42&&y===16)soles.push(xy(x,y));lineTo(x,y)};
    for(const flip of [-1,1])for(const item of ['letter','vial','parcel']){
      const physics={item},plan=StickPickup.plan(physics);
      const sample=f=>{
        probe=hand=null;soles=[];
        const t=f/30,m=StickPickup.draw(c,{x:413,y:832,s:720,t,flip,physics},{
          drawObject(ctx,state){probe=xy();StickPickup.object(ctx,state)}
        });
        check(soles.length===4&&Math.abs(Math.max(...soles.map(p=>p[1]))-832)<.002,'Visible soles');
        check(hand&&dist(hand,m.world(m.arms.R.end))<.002,'Hand transform');
        if(m.props.owner!=='table')check(dist(probe,hand)<.002,'Canvas grip');
        return JSON.stringify([soles,hand,probe]);
      };
      const all=Array.from({length:plan.frames},(_,f)=>sample(f));
      for(let f=all.length-1;f>=0;f-=7)check(sample(f)===all[f],'Order dependent');
    }
    return statistics;
  });
  console.log(report);
  assert.ok(report.maxSlip<.001&&report.maxWristStep<25&&report.maxElbowStep<17);
  await page.goto(local('../../../../hareket-prova/tezgah/index.html'));
  await page.locator('button[name=toggle]').click();
  for(const item of ['vial','parcel','letter']){
    await page.selectOption('[name=propName]',item);
    assert.equal(+(await page.inputValue('[name=weight]')),({letter:.6,vial:.9,parcel:1.45})[item]);
  }
  await page.locator('[name=mirror]').check();
  await page.locator('[name=camera]').uncheck();
  await page.selectOption('[name=steps]','5');
  assert.equal(await page.evaluate(()=>TOTAL_FRAMES),211);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
