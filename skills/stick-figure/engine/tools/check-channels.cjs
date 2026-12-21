// Render the shipped template offline, with the same scene APIs as a new project.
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
   const test=(condition,msg)=>{if(!condition)throw Error(msg)};
   const near=(a,b,tol=.001)=>test(Math.abs(a-b)<tol,a+' vs '+b);
   const distance=([x,y],[a,b])=>Math.hypot(x-a,y-b);
   const rotate=([x,y],a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
   const add=([x,y],[u,v])=>[x+u,y+v];
   const el=document.createElement('canvas'),ctx=el.getContext('2d',{willReadFrequently:true});
   el.width=216;el.height=384;ctx.scale(.2,.2);
   let samples=0,contacts=0,pauses=0,draws=0,maxStep=0;
   const pitch={players:[
    {id:'a',team:0,number:8,path:[[0,[10,61]],[2,[40,58]]]},
    {id:'b',team:0,number:9,path:[[0,[58,22]],[2,[72,28]]]},
    {id:'c',team:1,number:5,path:[[0,[58,50]],[2,[70,44]]]}],
    ball:[[.5,'a'],[2,'b']],guides:[{id:'c',start:1,end:2.1}]};
   const pitchPlan=StickPitch.compile(pitch);
   for(const [t,i] of [[.5,0],[2,1]]){
    const state=pitchPlan.sample(t);
    near(distance(state.players[i].at,state.ball),0);
   }
   const source=pitchPlan.sample(1.5);
   near(source.lines[0],source.players[2].at[0]);
   test(StickChannels.ids.length===20,'Missing channels');
   for(const id of StickChannels.ids){
    const clip=StickChannels.compile(id,{choices:['A','B'],answer:1,name:'İNCİ',pitch});
    function frame(t){
      ctx.clearRect(0,0,1080,1920);
      const q=clip.draw(ctx,t);draws++;
      near(ctx.getTransform().a,.2);
      return q;
    }
    frame(.41*clip.duration);
    const before=el.toDataURL();
    for(let j=0;j<=12;j++)frame(clip.duration*j/12);
    frame(.41*clip.duration);
    test(el.toDataURL()===before,id+' changes after reverse seek');
    if(clip.kind==='decision'){
      const {freeze,answer}=clip.cues;
      for(let i=0;i<90;i++){
        const t=freeze+i/30,q=clip.sample(t);
        test(q.paused&&q.answer===null&&q.count===3-Math.floor(i/30),'Revealed too early');
        near(q.source,freeze);
        if(id==='K01'&&i%10===0)test(JSON.stringify(frame(t).pitch)===JSON.stringify(source),'Moving during pause');
        pauses++;
      }
      const reveal=frame(answer);
      test(reveal.count===null&&reveal.answer===1&&!reveal.paused,'Bad reveal');
      near(reveal.source,freeze);near(clip.sample(answer+.1).source,freeze+.1);
    }
   }
   for(const action of ['cards','dial','phone','circle','stamp','gavel']){
    const physics={action},plan=StickDesk.plan(physics);
    for(const flip of [-1,1]){
     const o={x:flip===1?375:705,y:1300,flip,s:770,physics,sequence:'desk'};
     let last;
     for(let i=0;i<=plan.frames*4;i++){
      const t=i/120,m=StickSequence.pose({...o,t}),p=m.props;
      const wrist=m.world(m.arms.R.end);
      const joint=m.world(m.arms.R.joint);
      if(i%4===0){
        if(last)maxStep=Math.max(maxStep,distance(last[0],wrist),distance(last[1],joint));
        last=[wrist,joint];
      }
      for(const k of ['L','R']){
        const a=m.arms[k],l=m.legs[k];
        near(distance(l.joint,l.end),.155);near(distance(l.root,l.joint),.155);
        near(distance(a.root,a.joint),.14);near(distance(a.joint,a.end),.13);
        near(distance(m.world(l.end),m.stage([k==='L'?-86:86,-20])),0);
        near(l.angle+m.lean,0);
      }
      if(p.reach===1){
        contacts++;near(distance(wrist,m.stage(p.socket)),0);
        if(action==='phone'&&p.lift===1)near(distance(p.ear,add(p.socket,rotate([-96,26],p.angle))),0);
        if(action==='dial')near(distance(p.socket,p.center),48);
        if(action==='circle'){
          near(distance(p.tip,add(p.socket,rotate([0,73],-p.angle))),0);
          if(p.progress>0&&p.progress<1)near(((p.tip[0]-313)/62)**2+((p.tip[1]+421)/34)**2,1);
        }
        if(action==='gavel'){
          const bottom=p.mallet[1]+54*Math.cos(p.angle)+46*Math.abs(Math.sin(p.angle));
          test(bottom<=-398+.001,'Gavel through block');
          if(t===plan.cues.strike)near(bottom,-398);
        }
        if(action==='stamp')test(p.socket[1]+73<=-395+.001,'Stamp through paper');
      }
      if(i%16===0){
        ctx.save();ctx.translate(70,-43);ctx.rotate(.15);
        const at=(c,x,y)=>{const q=c.getTransform().transformPoint({x,y});return [q.x,q.y]};
        let target,hand;
        StickDeskArt.draw(ctx,{...o,t,prop(c,k,end){if(k==='R')hand=at(c,...end)}},{
          drawActor:drawDirectedStick,drawObject(c,p,dir){target=at(c,...p.socket);StickDeskArt.object(c,p,dir)}
        });
        if(p.reach===1)near(distance(hand,target),0);
        ctx.restore();
      }
      samples++;
     }
    }
   }
   test(maxStep<28,'Sudden elbow/wrist travel '+maxStep);
   let waterSamples=0;
   for(const move of ['signal','stroke','tread'])for(const flip of [-1,1]){
    const swim={x:540,y:1030,s:580,flip,physics:{move,drift:31}};
    const shot=StickChannels.compile('K07',{swim,choices:['A','B'],answer:0});
    const snapshot=t=>{
      const m=shot.draw(ctx,t).motion;
      return JSON.stringify([m.x,m.h,m.arms,m.legs,m.props]);
    };
    test(snapshot(1.5)===snapshot(4.4),'Swimmer moved during freeze');
    for(let frame=0;frame<120;frame++){
      const m=StickWater.draw(ctx,{...swim,t:frame/30});
      for(const k of ['L','R']){
        const arm=m.arms[k],leg=m.legs[k];
        test(!leg.contact,'Swimming foot planted');
        near(distance(arm.root,arm.joint),.14);near(distance(arm.end,arm.joint),.13);
        near(distance(leg.root,leg.joint),.155);near(distance(leg.end,leg.joint),.155);
      }
      waterSamples++;
    }
   }
   const speech={roles:[{voice:'off'},{voice:'one'},{voice:'two'}],
     lines:[{s:4,e:5},{s:5,e:6,words:[{s:5.1,e:5.5,w:'Evet'}]},{start:6.2,end:7,words:[]}],
     voices:{off:null,one:1,two:0},origin:4};
   const dialogue=StickChannels.compile('K13',{speech});
   test(dialogue.sample(.8).speaker===null&&dialogue.sample(1.2).speaker===1,'Off-screen voice');
   test(dialogue.sample(2.3).speaker===0,'Speaker timing');
   const voice=StickCast.compile({turns:StickCast.fromLines(speech.roles,speech.lines,speech.voices,speech)});
   near(StickCast.sample(voice,1.2).actors[1].pose.face.acting[8],40);
   near(StickCast.sample(voice,1.7).actors[1].pose.face.acting[8],0);
   test(StickChannels.compile('K20').sample(.3).speaker===null,'Speech before the slate closes');
   const takes=[1,2,3].map(take=>StickChannels.compile('K20',{take}).draw(ctx,1.425).cast[0].face.acting[3]);
   test(new Set(takes).size===3,'Takes must change expression');
   const meeting=StickCast.compile({count:5,turns:[
    {actor:3,start:.3,duration:1,beats:[[.4,.11,38]]},
    {actor:0,start:1.5,duration:1,beats:[]}]});
   for(const t of [0,.7,1.35,1.8,2.5]){
    const a=StickCast.sample(meeting,t);
    for(const [i,actor] of a.actors.entries())near(actor.pose.face.acting[8],i===3&&t===.7?38:0);
   }
   const inner=StickChannels.compile('K13',{cast:{flip:-1}}).draw(ctx,.74).cast;
   const lead=StickCast.compile({inner:true,turns:[{start:0,actor:0,action:'ask',duration:1.65}]});
   const dx=StickCast.sample(lead,.74).actors[1].pose.hip[0];
   near(distance(inner[0].world([.288,-.583]),[inner[1].x-inner[1].flip*inner[1].s*dx/1000,inner[1].y]),0);
   const rewind=StickChannels.compile('K08',{rewind:.8});
   near(rewind.sample(.15).source,.65);near(rewind.sample(.9).source,.1);
   for(const bad of [
    ()=>StickCast.fromLines(speech.roles,speech.lines,{}),()=>StickChannels.compile('K00'),()=>StickChannels.compile('K07',{choices:['a','b']}),
    ()=>StickChannels.compile('K05'),()=>StickChannels.compile('K20',{take:4}),
    ()=>StickChannels.compile('K19',{turns:[{actor:6,start:0,duration:1}]}),
    ()=>StickChannels.compile('K08',{rewind:2,duration:1}),
    ()=>StickPitch.compile({...pitch,ball:[[0,'missing']]}),
    ()=>StickCast.compile({turns:[{actor:0,start:0,duration:2},{actor:1,start:1,duration:2}]})]){
     let caught=false;try{bad()}catch(e){caught=e instanceof RangeError}
     test(caught,'Invalid shot accepted');
   }
   return {profiles:StickChannels.ids.length,draws,samples,contacts,pauses,waterSamples,maxStep};
  });
  assert.deepEqual(errors,[]);console.log(report);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
