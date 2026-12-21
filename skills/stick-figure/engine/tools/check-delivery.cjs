const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const url=f=>pathToFileURL(path.resolve(__dirname,f)).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const page=await browser.newPage({offline:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>errors.push(r.url()));
  await page.goto(url('../template/web/index.html'));
  const results=await page.evaluate(()=>{
    const check=(ok,msg)=>{if(!ok)throw Error(msg)};
    const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    const stats={samples:0,shared:0,slip:0,handError:0,largestStep:0};
    for(const bad of [{steps:1},{steps:2.5},{steps:9},{delay:-1},{delay:NaN},{delay:1.1},{item:'missing'}]){
      let failed=false;
      try{StickDelivery.plan(bad)}catch(e){failed=e instanceof RangeError}
      check(failed,'Accepted invalid plan');
    }
    for(const steps of [2,3,4,5,6,7,8])for(const item of ['letter','parcel','vial'])for(const heavy of [true,false]){
      const physics={steps,item,weight:heavy?1.5:.5,delay:heavy?0:1,height:heavy?410:450};
      const {frames,cues,receiverX,span}=StickDelivery.plan(physics);
      const anchors={};
      let prev;
      function sample(t){
        const {a,b,props:p}=StickDelivery.sample(t,physics);
        const wrist=b.arms.R.end;
        const far=[receiverX-wrist[0],wrist[1]];
        stats.samples++;
        check(Math.abs(dist(p.socket,p.far)-span)<1e-5,'Deformed object');
        if(t<cues.lift)check(Math.abs(p.socket[1]+72-p.tableY)<1e-6,'Prop left table early');
        if(t>=cues.touch&&t<=cues.release)stats.handError=Math.max(stats.handError,dist(a.arms.R.end,p.socket));
        if(t>=cues.contact)stats.handError=Math.max(stats.handError,dist(far,p.far));
        if(t>=cues.contact&&t<cues.release){
          stats.shared++;
          check(p.owner==='both'&&(a.props.grip>.999||b.props.grip>.999),'Released before loaded');
        }
        if(t>cues.release+.48)check(dist(a.arms.R.end,p.socket)>135,'Sender followed prop');
        const points=[p.socket,p.far];
        for(const [id,person] of Object.entries({a,b})){
          check(Object.values(person.legs).some(v=>v.contact),'No support');
          for(const k of ['L','R']){
            const leg=person.legs[k];
            for(const [limb,upper,lower] of [[leg,155,155],[person.arms[k],140,130]]){
              points.push(limb.root,limb.joint,limb.end);
              check(Math.abs(dist(limb.root,limb.joint)-upper)<.0001&&
                Math.abs(dist(limb.joint,limb.end)-lower)<.0001,'Stretched limb');
            }
            const r=leg.rotation;
            for(const d of [-27.5,52.5]){
              const key=id+k+d;
              const x=leg.end[0]+d*Math.cos(r)-20*Math.sin(r),y=leg.end[1]+d*Math.sin(r)+20*Math.cos(r);
              check(y<.0001,'Floor penetration');
              if(Math.abs(y)<.0001&&leg.contact){
                anchors[key]??=x;
                stats.slip=Math.max(stats.slip,Math.abs(anchors[key]-x));
              }else delete anchors[key];
            }
          }
        }
        return points;
      }
      for(let j=0;j<frames*3;j++){
        const points=sample(j/90);
        if(prev)for(let k=0;k<points.length;k++)stats.largestStep=Math.max(stats.largestStep,dist(prev[k],points[k]));
        prev=points;
      }
      for(const t of Object.values(cues)){
        for(const k of Object.keys(anchors))delete anchors[k];
        const before=sample(t-1e-6),after=sample(t+1e-6);
        check(before.every((pt,i)=>dist(pt,after[i])<.01),'Jump at cue '+t);
      }
    }
    // Measure the actual hand and object transforms in both viewing directions.
    const ctx=document.createElement('canvas').getContext('2d');
    const point=(x=0)=>{const pt=ctx.getTransform().transformPoint({x,y:0});return [pt.x,pt.y]};
    const arc=ctx.arc.bind(ctx);
    let palms,sockets;
    ctx.arc=(x,y,r,...args)=>{if(x===-6&&y===0&&r===26)palms.push(point());arc(x,y,r,...args)};
    for(const item of ['letter','parcel','vial'])for(const flip of [-1,1]){
      const physics={item,steps:3};
      const {cues,frames,span}=StickDelivery.plan(physics);
      function draw(f){
        const t=f/30;
        palms=[];sockets=[];
        StickDelivery.draw(ctx,{x:726,y:1108,s:523,flip,t,physics},{
          drawObject(c,p){sockets=[point(),point(span)];StickPickup.object(c,p)}
        });
        check(palms.length===2,'Missing visible hand');
        if(t>=cues.touch&&t<=cues.release)check(dist(palms[0],sockets[0])<.001,'Sender socket');
        if(t>=cues.contact)check(dist(palms[1],sockets[1])<.001,'Receiver socket');
        return JSON.stringify([palms,sockets]);
      }
      const record=Array.from({length:frames},(_,f)=>draw(f));
      for(let f=frames-1;f>=0;f-=9)check(record[f]===draw(f),'Seek drift');
    }
    return stats;
  });
  console.log(results);
  assert.ok(results.handError<.001&&results.slip<.001&&results.largestStep<25);
  const gallery='../../../../hareket-prova/teslim/';
  await page.goto(url(gallery+'index.html'));
  await page.locator('[name=toggle]').click();
  await page.selectOption('[name=propName]','parcel');
  await page.selectOption('[name=steps]','8');
  await page.locator('[name=mirror]').check();
  await page.locator('[name=camera]').uncheck();
  assert.equal(await page.inputValue('[name=weight]'),'1.45');
  assert.equal(await page.locator('canvas').getAttribute('width'),'1920');
  let reference;
  for(const mode of ['sabit','sahne']){
    await page.goto(url(gallery+mode+'/web/index.html'));
    const data=await page.evaluate(()=>{
      const actor=window.drawDirectedStick,points=[];
      window.drawDirectedStick=(c,o)=>{
        const m=actor(c,o);
        for(const k of ['L','R'])for(const limb of [m.legs[k],m.arms[k]])
          for(const point of ['root','joint','end'])points.push(m.world(limb[point]));
        return m;
      };
      for(let f=0;f<TOTAL_FRAMES;f++)renderFrame(f);
      return points;
    });
    assert.ok(data.length>0);
    if(reference)assert.equal(JSON.stringify(reference)===JSON.stringify(data),true,'Different camera motion samples');
    reference=data;
  }
  console.log('Camera comparison',reference.length,'points');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
