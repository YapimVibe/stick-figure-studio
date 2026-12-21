// Probe the transformed canvas paths, independently of the IK targets.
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
  const stats=await page.evaluate(async()=>{
   const el=document.createElement('canvas'),c=el.getContext('2d');
   el.width=324;el.height=576;c.scale(.3,.3);
   const check=(ok,msg)=>{if(!ok)throw Error(msg)};
   const near=(v,w,epsilon=1e-6)=>check(Math.abs(v-w)<epsilon,v+' vs '+w);
   const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v);
   const point=(x,y)=>{
    const p=c.getTransform().transformPoint({x,y});
    return [p.x/.3,p.y/.3];
   };
   const report={draws:0,grips:0,both:0,sips:0,maxGripError:0,maxLipError:0};
   const move=c.moveTo.bind(c),rect=c.roundRect.bind(c),curve=c.bezierCurveTo.bind(c),line=c.lineTo.bind(c),arc=c.arc.bind(c);
   let art;
   c.roundRect=(x,y,w,h,r)=>{
    if(x===-103&&y===-58&&w===206)art.bread=[point(-81,0),point(81,0)];
    if(x===-84&&w===168)art.card=[point(-61,0)];
    if(x===-45&&w===90)art.coins=[point(-32,0),point(62,0)];
    if(x===0&&y===-82&&w===120){art.cup=point(0,0);art.rim=point(0,-82)}
    return rect(x,y,w,h,r);
   };
   c.bezierCurveTo=(a,b,d,e,x,y)=>{
    if(x===23&&y>0&&y<6)art.lip=point(x,y);
    return curve(a,b,d,e,x,y);
   };
   c.moveTo=(x,y)=>{
    if(x===8&&y>=-82.001&&y<=62)art.left=point(x,y);
    return move(x,y);
   };
   c.lineTo=(x,y)=>{
    if(x===112&&y>=-82&&y<62)art.level=point(x,y);
    if(x===55&&y===-9)art.vial=[point(-55,y),point(x,y)];
    return line(x,y);
   };
   c.arc=(x,y,r,...rest)=>{
    if(x===-6&&y===0&&r===26)art.palms.push(point(0,0));
    return arc(x,y,r,...rest);
   };
   function frame(shot,t){
    art={palms:[]};c.clearRect(0,0,1080,1920);
    const state=shot.draw(c,t);report.draws++;
    near(c.getTransform().a,.3);near(c.getTransform().e,0);
    return state;
   }
   function grip(a,b){
    const err=distance(a,b);
    check(err<.002,'Broken grip '+err);
    report.grips++;report.maxGripError=Math.max(err,report.maxGripError);
   }
   function seek(clip,t){
    frame(clip,t);const pixels=el.toDataURL();
    for(const q of [clip.duration,.35,0,clip.duration*.6])frame(clip,q);
    frame(clip,t);check(el.toDataURL()===pixels,'Frame changed after seek');
   }
   const basic=StickChannels.compile('K06',{performance:true});
   check(basic.sample(0).performance.pay.item==='coins','No default exchange');
   const home=StickChannels.compile('K06');
   check(frame(home,0).motion.props.item==='letter','Changed default letter shot');
   for(const flip of [1,-1]){
    for(const exchange of ['return','redeem']){
     const trade=exchange==='redeem';
     const at=trade?{place:1.4,receive:3.1,release:3.92}:{push:2,collect:4.1};
     const shot=StickChannels.compile('K06',{performance:{flip,exchange},at,duration:5.2});
     for(const [key,time] of Object.entries(at))near(shot.cues[key],time);
     let previous;
     for(let j=0;j<=312;j++){
      const t=j/60,q=frame(shot,t),p=q.performance;
      check(art.palms.length===4,'Missing hand');
      if(p.pay.owner==='counter')near(p.pay.center[1]+(trade?12:48),-368);
      if(p.loaf?.owner==='both'){
       check(q.cast.every(m=>m.props.contact==='bread'),'Unshared handoff');report.both++;
      }
      if(p.loaf?.owner==='customer')check(q.cast[0].props.contact==='bread','Bread dropped early');
      for(const [i,m] of q.cast.entries()){
       const contact=m.props.contact;
       if(contact)grip(art.palms[2*i+1],art[contact][i]);
       for(const k of ['L','R']){
        const l=m.legs[k],a=m.arms[k];
        near(distance(l.root,l.joint),.155);near(distance(l.joint,l.end),.155);
        near(distance(a.root,a.joint),.14);near(distance(a.joint,a.end),.13);
        if(previous){
         const old=previous.cast[i];
         near(distance(old.world(old.legs[k].end),m.world(l.end)),0);
         check(distance(old.world(old.arms[k].end),m.world(a.end))<22,'Wrist jump');
        }
       }
      }
      previous=q;
     }
     const atCue=name=>shot.sample(shot.cues[name]).performance;
     if(trade){
      check(atCue('receive').loaf.owner==='both'&&atCue('release').loaf.owner==='both','Missing shared interval');
      check(atCue('carry').loaf.owner==='customer','No transfer');
     }else{
      check(atCue('push').pay.center[0]>atCue('stop').pay.center[0],'Money did not slide back');
      check(atCue('collect').pay.owner==='counter'&&atCue('reclaim').pay.owner==='customer','No collection');
     }
     seek(shot,shot.cues.release-.15);
    }
    for(const hold of [0,.7,4]){
     const pickup={item:'cup',hold,steps:hold?3:1,height:hold?410:450,weight:hold?1.5:.5};
     const clip=StickChannels.compile('K12',{pickup,actor:{flip},duration:9,at:{lift:2,sipStart:3.7,land:7.6}});
     const {cues}=clip;
     near(cues.lift,2);near(cues.sipStart,3.7);near(cues.land,7.6);
     let volume=.72;
     for(let j=0;j<=270;j++){
      const q=frame(clip,j/30),m=q.motion,p=m.props;
      if(p.owner!=='table')grip(art.palms[1],art.cup);
      const {fraction,left,right}=p.liquid;
      check(fraction<=volume+1e-8&&left>=-82.001&&right<=62,'Water left glass or refilled');
      near(1-(82+(left+right)/2)/144,fraction);
      near((right-left)*Math.cos(p.angle)+104*Math.sin(p.angle),0);
      near(art.left[1],art.level[1],.002);
      if(fraction<volume-1e-7)check(p.drinking,'Liquid lost away from mouth');
      volume=fraction;
      if(p.drinking){
       const gap=distance(art.lip,art.rim);
       check(gap<.002,'Visible lip gap '+gap);
       report.maxLipError=Math.max(report.maxLipError,gap);report.sips++;
      }
     }
     check(volume<.55,'No sip');
     for(const name of ['sipStart','swallow','sipEnd'])check(frame(clip,cues[name]).motion.props.drinking,'Bad cue '+name);
     check(frame(clip,cues.land).motion.props.owner==='both','Missed table');
     check(frame(clip,cues.release).motion.props.owner==='table','Late release');
     seek(clip,cues.swallow);
    }
    for(const steps of [1,2,3,4,5]){
     const clip=StickChannels.compile('K12',{pickup:{steps},actor:{flip}});
     for(let j=0;j<=clip.frames;j+=3){
      const m=frame(clip,j/30).motion,p=m.props;
      for(const k of ['L','R']){
       for(const l of [m.legs[k],m.arms[k]]){
        const [x]=m.world(l.end);check(x>0&&x<1080,'Walk clipped');
       }
      }
      const [a,b]=art.vial;
      near(Math.atan2(b[1]-a[1],flip*(b[0]-a[0])),p.slosh,.001);
     }
    }
   }
   for(const bad of [
    ()=>StickChannels.compile('K06',{performance:{exchange:'missing'}}),
    ()=>StickChannels.compile('K06',{performance:true,pickup:{}}),
    ()=>StickChannels.compile('K12',{at:{sipStart:1}}),
    ()=>StickChannels.compile('K12',{pickup:{item:'cup'},at:{swallow:1,lift:2}}),
    ()=>StickDelivery.plan({item:'cup'})
   ]){
    let rejected=false;try{bad()}catch(e){rejected=e instanceof RangeError}
    check(rejected,'Invalid movement accepted');
   }
   check(report.both>20&&report.sips>50,'Missing contact interval');
   return report;
  });
  assert.deepEqual(errors,[]);console.log(stats);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
