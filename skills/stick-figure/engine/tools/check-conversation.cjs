// Exercise the actual offline template, including rendering after random seeks.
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
  const report=await page.evaluate(async()=>{
   await document.fonts.ready;
   const test=(ok,msg)=>{if(!ok)throw Error(msg)};
   const near=(a,b,epsilon=1e-6)=>test(Math.abs(a-b)<epsilon,a+' vs '+b);
   const length=([x,y],[u,v])=>Math.hypot(x-u,y-v);
   const canvas=document.createElement('canvas');
   canvas.width=270;canvas.height=480;
   const ctx=canvas.getContext('2d');ctx.scale(.25,.25);
   const baseline=JSON.stringify(StickAct.face(0,[]));
   const turns=[
    {actor:2,to:0,start:.3,duration:1.5,action:'point',beats:[[.6,.12,40]],reaction:'shake'},
    {actor:2,to:4,start:1.8,duration:1.5,action:'point',beats:[[.6,.12,40]],reaction:'surprise'},
    {actor:4,start:3.4,duration:1.4,action:'ask'},
    {actor:0,start:4.8,duration:1.3,action:'shrug'},
    {actor:1,start:6.1,duration:1.8,action:'laugh'},
    {actor:3,start:8,duration:4.5,action:'explain'},
    {actor:1,start:12.5,duration:.12,action:'ask'},
    {actor:0,start:12.62,duration:.15,action:'point'}
   ];
   const plan=StickCast.compile({count:5,turns});
   test(plan.lines[2].to===2&&plan.lines[3].to===4,'Reply must face the previous speaker');
   const expressive=StickCast.compile({count:2,turns:[{actor:0,to:1,start:0,duration:1,action:'explain',reaction:'panic'}]});
   const calm=StickCast.compile({count:2,turns:[{actor:0,to:1,start:0,duration:1,action:'explain',reaction:'none'}]});
   test(Math.abs(StickCast.sample(expressive,.7).actors[1].pose.face.acting[0]-StickCast.sample(calm,.7).actors[1].pose.face.acting[0])>.05,'Panic reaction did not change listener face');
   test(plan.lines[5].accents.length>=3,'Long line held a single pose');
   for(const [time,k,dir] of [[.86,'L',-1],[2.36,'R',1]]){
    const {pose,flip}=StickCast.sample(plan,time).actors[2];
    const later=StickCast.sample(plan,time+.078).actors[2].pose;
    test(later.props.hands[k].point>pose.props.hands[k].point,'Fingers moved in lockstep with shoulder');
    test(pose.props.hands[k].point>.90,'Wrong pointing hand');
    test(pose.arms[k].end[0]*dir*flip>300&&pose.face.look[0]*dir*flip>.8,'Gaze and hand disagree');
    for(const mirror of [1,-1]){
     const m=StickCast.draw(ctx,plan,time,{flip:mirror}).cast[2];
     test((m.world(m.arms[k].end)[0]-540)*mirror*dir>90,'Wrong hand after reflection');
    }
   }
   const noReaction=StickCast.compile({count:5,turns:turns.map(v=>({...v,reaction:'none'}))});
   const lean=(p,i)=>StickCast.sample(p,2.764).actors[i].pose.lean;
   test(Math.abs(lean(plan,4)-lean(noReaction,4))>.12,'Missing response from addressee');
   near(lean(plan,1),lean(noReaction,1));
   let poses=0,maxWristStep=0,last;
   const blinks=new Set();
   for(let f=0;f<=420;f++){
    const state=StickCast.sample(plan,f/30);
    for(const [i,{pose}] of state.actors.entries()){
     poses++;
     if(i!==state.speaker)near(pose.face.acting[8],0);
     if(pose.face.blink>.7)blinks.add(i);
     for(const k of ['L','R']){
      const a=pose.arms[k],l=pose.legs[k];
      near(length(a.root,a.joint),140);near(length(a.joint,a.end),130);
      near(length(l.root,l.joint),155);near(length(l.joint,l.end),155);
      test(l.contact==='sole','Lost foot contact');
      near(l.heel[1],0);near(l.toe[1],0);near(l.end[0],k==='L'?-95:95);
      if(last)maxWristStep=Math.max(maxWristStep,length(a.end,last.actors[i].pose.arms[k].end));
     }
    }
    last=state;
   }
   test(blinks.size===5&&maxWristStep<90,'Blink or wrist discontinuity '+maxWristStep);
   for(const q of plan.lines)for(const t of [q.start,q.end]){
    const a=StickCast.sample(plan,t-1e-6),b=StickCast.sample(plan,t+1e-6);
    for(const [i,{pose}] of a.actors.entries()){
     const after=b.actors[i].pose;
     near(pose.tilt,after.tilt,.001);near(pose.face.yaw,after.face.yaw,.001);
     for(const k of ['L','R'])near(length(pose.arms[k].end,after.arms[k].end),0,.02);
    }
   }
   const speech={origin:8,voices:{A:0,B:1,N:null},
    roles:[{voice:'A'},{voice:'B',text:'Işık, geliyor.'},{voice:'A',text:'Sus'},{voice:'N'}],
    lines:[{s:8,e:9,words:[{s:8,e:8.2,w:'Gül'},{s:8.4,e:8.6,w:'ÇİT'}]},
     {s:9,e:10},{s:10,e:11,beats:[]},{s:11,e:13}]};
   const rows=StickCast.fromLines(speech.roles,speech.lines,speech.voices,speech);
   const dialogue=StickCast.compile({turns:rows});
   const lips=t=>StickCast.sample(dialogue,t).actors[0].pose.face;
   near(lips(.1).round,1);near(lips(.1).acting[6],21);near(lips(.5).acting[6],47);
   near(lips(.3).acting[8],0);near(lips(2.5).acting[8],0);
   test(rows[1].shapes.join('')==='ııeio','Turkish vowel estimation');
   const only={voices:{N:null},roles:[{voice:'N'}],lines:[{s:0,e:3}]};
   let seeks=0;
   for(const id of ['K13','K19','K20']){
    const empty=StickChannels.compile(id,{speech:only});
    test(!empty.cues.turns.length&&empty.duration>=3,'Narration lost');
    for(const m of empty.draw(ctx,1.1).cast)near(m.face.acting[8],0);
    const shot=StickChannels.compile(id,{speech,follow:true});
    test(shot.duration>=5+(id==='K20' ? .6:0)&&shot.sample(4.5).speaker===null,'Truncated narration');
    const render=t=>{ctx.clearRect(0,0,1080,1920);shot.draw(ctx,t);return canvas.toDataURL()};
    const frame=render(.5);
    for(const t of [3,1.5,0,2.35,shot.duration])shot.draw(ctx,t);
    test(frame===render(.5),id+' changed after seek');seeks++;
   }
   const exchange=[{start:0,duration:2,actor:0,to:1},{start:2,duration:2,actor:4,to:3},
    {start:5,duration:1,actor:1,to:2}];
   let maxPan=0;
   for(const flip of [-1,1]){
    const shot=StickChannels.compile('K19',{turns:exchange,follow:true,cast:{flip}});
    let last;
    for(let f=0;f<=180;f++){
     const t=f/30,{cx,cy,zoom}=shot.sample(t).camera;
     test(cx*zoom>=539.99&&(1080-cx)*zoom>=539.99&&cy*zoom>=959.99&&(1920-cy)*zoom>=959.99,'Backdrop edge');
     const pixels=Array.from({length:5},(_,i)=>540+(540+flip*(i-2)*.61*320-cx)*zoom);
     if(last)for(const [i,x] of pixels.entries())maxPan=Math.max(maxPan,Math.abs(x-last[i]));
     for(const q of exchange)if(t>=q.start&&t<=q.start+q.duration){
      for(const i of [q.actor,q.to])test(Math.abs(pixels[i]-540)+85*zoom<=540,'Face outside shot');
     }
     last=pixels;
    }
    test(shot.sample(0).camera.zoom>1.5,'No close-up');
    const transform=ctx.getTransform().toString();
    shot.draw(ctx,1,(c,_,q)=>near(c.getTransform().a,.25*q.camera.zoom));
    test(ctx.getTransform().toString()===transform,'Leaked camera transform');
   }
   test(maxPan<30,'Abrupt pan '+maxPan);
   test(baseline===JSON.stringify(StickAct.face(0,[])),'Shared face state');
   for(const bad of [
    ()=>StickCast.compile({turns:[{...turns[2],actor:0,reaction:'unknown'}]}),
    ()=>StickCast.compile({turns:[{actor:0,start:0,duration:1,beats:[],shapes:['a']}]}),
    ()=>StickChannels.compile('K13',{speech,duration:3}),
    ()=>StickChannels.compile('K19',{speech:{...only,lines:[{s:1,e:0}]}})
   ]){
    let caught=false;try{bad()}catch(e){caught=e instanceof RangeError}
    test(caught,'Invalid dialogue accepted');
   }
   return {poses,maxWristStep,maxPan,seeks};
  });
  assert.deepEqual(errors,[]);
  console.log(report);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
