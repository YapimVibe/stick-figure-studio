// Exercise the actual template and director together, without a project or media.
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const source=f=>path.resolve(__dirname,f);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const page=await browser.newPage({offline:true});
  await page.goto(pathToFileURL(source('../template/web/index.html')).href);
  await page.addScriptTag({path:source('../../../../Stick-Figure-Director-Rig/director-rig.js')});
  console.log(await page.evaluate(()=>{
   function check(ok,message){if(!ok)throw Error(message)}
   const near=(x,y)=>check(Math.abs(x-y)<.001,x+' vs '+y);
   const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
   const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
   canvas.width=600;canvas.height=650;
   const clock=StickFootball.plan({duration:2.1,contactTime:.41,netTime:1.37,physics:{move:'kick',net:true}});
   near(clock.progress(.41),.52);near(clock.progress(1.37),.82);
   near(clock.progress(2.1),1);near(clock.progress(-1),0);
   const kick=drawFootball(c,{x:80,y:530,s:310,t:.41,duration:2.1,contactTime:.41,netTime:1.37,
     physics:{move:'kick',net:true}});
   near(distance(kick.props.ball,kick.props.contact),0);
   let samples=0;
   for(const move of ['throw','kick','receive','header'])for(const flip of [-1,1])for(const radius of [45,64,80]){
    const sample=p=>StickSequence.pose({x:0,y:0,s:1000,flip,sequence:'football',physics:{move,radius,p}});
    const first=JSON.stringify(sample(.33));
    for(let i=0;i<=400;i++){
     const p=i/400,m=sample(p),{ball,contact,hit}=m.props,center=m.stage(ball);
     const head=m.world([0,-.765]);
     check(distance(center,head)>=198.5+radius-.001,'Ball inside head '+move+' '+p);
     check(center[1]<=-radius+.001,'Ball below ground');
     if(p===hit){
      near(distance(contact,ball),0);
      if(move==='header')near(distance(center,head),198.5+radius);
      if(move==='receive')near(distance(center,m.world([-.1125,-.441])),radius);
     }
     for(const side of ['L','R']){
      const arm=m.arms[side],leg=m.legs[side],throwing=move==='throw';
      for(const [part,a,b] of [[leg,155,155],[arm,throwing?266:140,throwing?256:130]]){
       near(distance(part.root,part.joint)*1000,a);near(distance(part.joint,part.end)*1000,b);
      }
      if(throwing&&p<=hit)near(distance(m.world(arm.end),center),radius);
      const ankle=m.world(leg.end),angle=m.lean+leg.angle;
      const edge=x=>[ankle[0]+flip*(x*Math.cos(angle)-20*Math.sin(angle)),ankle[1]+20*Math.cos(angle)+x*Math.sin(angle)];
      check(Math.max(edge(-27.5)[1],edge(52.5)[1])<.001,'Shoe below floor');
      if(leg.contact){near(ankle[0],flip*(side==='L'?-78:78));near(edge(52.5)[1],0)}
      if(move==='kick'&&side==='R'&&p<=hit){
       near(distance(ball,contact),0);
       if(p===hit)near(distance(edge(52.5),center),radius);
      }
     }
     samples++;
    }
    check(first===JSON.stringify(sample(.33)),'Seek changed pose');
    for(const p of [.2,.45,.52,.78,.89]){
     const o={x:300,y:580,s:370,flip,physics:{move,radius,p,net:move==='kick'}};
     drawFootball(c,o,{drawActor:drawDirectedStick});
     let drawn;
     const m=drawFootball(c,o,{drawBall:(ctx,x,y,r)=>{drawn=[x,y];near(r,.37*radius)}});
     near(distance(drawn,m.stage(m.props.ball)),0);
    }
   }
   for(const mode of ['parked','start','takeoff','landing']){
    let prev;
    for(let i=0;i<=350;i++){
     const t=i/100,a=StickDynamics.plane(t,{mode});
     near(-a.height-419*Math.sin(a.angle),-a.clearance);
     check(a.height>=0&&a.clearance>=0,'Gear below runway');
     if(mode==='parked'||mode==='start'){
      near(a.x,0);near(a.rotation,0);
      if(mode==='parked'||t<=.24)near(a.prop,0);else check(a.prop>0,'Engine never starts');
     }
     if(mode==='landing')check(a.grounded===(t>=1.1),'Touchdown');
     if(mode==='takeoff')check(a.grounded===(t<=1.66),'Liftoff');
     if(prev?.grounded&&a.grounded)near((a.rotation-prev.rotation)*52,
       a.x-prev.x-419*(Math.cos(a.angle)-Math.cos(prev.angle)));
     prev=a;
    }
    const pose=StickDynamics.plane(1.24,{mode});
    drawWorkshop(c,{sequence:'plane',x:395-.46*pose.x,y:510,s:460,t:1.24,physics:{mode}},{pilot:{},drawActor:drawDirectedStick});
   }
   const gear=[46,113,35],scale=1.39,pitch=-.11;
   const a=StickDynamics.airframe({gear,scale,pitch,time:1,ground:815,clearance:16,travel:35*scale});
   near(a.y+scale*(46*Math.sin(pitch)+113*Math.cos(pitch)+35),799);near(a.wheel,1);
   // Check the drawn palm against a rotating object under a shared camera.
   for(const flip of [-1,1])for(const bend of [-1,1]){
    c.save();c.translate(65,78);c.rotate(.28);
    const prop=StickDirection.propPose({x:295,y:394,angle:-.48,scale:.77,flip});
    const point=(ctx,x,y)=>{const v=ctx.getTransform().transformPoint({x,y});return [v.x,v.y]};
    let target,wrist,reported;
    prop.draw(c,ctx=>{target=point(ctx,45,6)});
    const layer=[];
    drawDirectedStick(c,{x:290,y:570,flip,s:420,armLen:1.08,headTilt:.22,armInFront:true,
     hands:{R:prop.grip(45,6,bend)},strictContact:true,onContact:e=>reported=e,
     faceOverlay:()=>layer.push('glasses'),
     hand:(ctx,k,v)=>{if(k==='R'){wrist=point(ctx,...v);layer.push('hand')}}});
    near(distance(target,wrist),0);near(reported.errorPx,0);
    check(layer.join()==='glasses,hand','Foreground hand order');c.restore();
   }
   return {footballSamples:samples,planeModes:4,propGrips:4};
  }));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
