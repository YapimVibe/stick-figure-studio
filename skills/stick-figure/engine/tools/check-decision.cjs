// Render from the same offline entry point as a newly created project.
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
   await Promise.all(['Poppins','Lora'].map(f=>document.fonts.load('700 72px '+f)));
   const check=(ok,msg)=>{if(!ok)throw Error(msg)};
   const near=(a,b,epsilon=1e-6)=>check(Math.abs(a-b)<epsilon,a+' vs '+b);
   const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v);
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
   canvas.width=270;canvas.height=480;ctx.scale(.25,.25);
   const opts={choices:['Birinci seçeneği dene','Diğer seçeneği incele'],answer:0,freezeAt:1.25,readFor:1};
   let draws=0,contacts=0,poses=0,letters=0;
   function frame(shot,t){
    ctx.clearRect(0,0,1080,1920);
    const q=shot.draw(ctx,t);
    near(ctx.getTransform().a,.25);near(ctx.getTransform().e,0);
    draws++;
    return q;
   }
   const snap=(shot,t)=>{frame(shot,t);return canvas.toDataURL()};
   for(const id of ['K07','K10']){
    const shot=StickChannels.compile(id,{...opts,replay:{from:.25,speed:.5}});
    const {freeze,countdown,ticks,answer,replayEnd}=shot.cues;
    near(countdown,2.25);near(answer,5.25);near(replayEnd,7.25);
    for(let f=0;f<120;f++){
     const q=shot.sample(freeze+f/30);
     check(q.paused&&q.answer===null&&q.reading===(f<30),'Answer leaked or bad hold');
     near(q.source,freeze);
     check(q.count===(f<30?null:4-Math.floor(f/30)),'Countdown shortened');
    }
    for(const [i,t] of ticks.entries()){
     near(shot.sample(t).count,3-i);near(shot.sample(t).fraction,1);
    }
    for(let i=0;i<60;i++){
     const q=shot.sample(answer+i/30);
     check(q.replaying&&!q.paused&&q.answer===0,'Bad replay state');
     near(q.source,.25+i/60);
    }
    near(shot.sample(replayEnd+.34).source,freeze+.34);
    check(!shot.sample(replayEnd).replaying,'Replay did not finish');
    const log=[],fill=ctx.fillText;
    ctx.fillText=function(label,x,y,w){
     log.push(label);
     if(x===335||x===822)check(this.measureText(label).width<321,'Choice overflow');
     return fill.call(this,label,x,y,w);
    };
    frame(shot,freeze+.5);
    ctx.fillText=fill;
    check(log.length===6&&!log.includes('3'),'Choices did not wrap onto two lines');
   }
   const verdicts=[0,1].map(answer=>StickChannels.compile('K10',{...opts,answer,performance:true}));
   for(const t of [.4,1.1,1.5,2.25,4.6,5.24])
    check(snap(verdicts[0],t)===snap(verdicts[1],t),'Winner revealed before answer');
   for(const [answer,shot] of verdicts.entries()){
    let locked;
    for(let j=0;j<=210;j++){
     const q=frame(shot,j/30);
     if(q.paused){
      const value=JSON.stringify(q.performance);
      locked??=value;check(value===locked,'Actor moved during pause');
     }
     for(const [i,m] of q.cast.entries()){
      poses++;
      for(const k of ['L','R']){
       const a=m.arms[k],l=m.legs[k];
       near(distance(a.root,a.joint),.14);near(distance(a.joint,a.end),.13);
       near(distance(l.root,l.joint),.155);near(distance(l.joint,l.end),.155);
       const [x,y]=m.world(l.end);
       near(x,270+540*i+m.flip*(k==='L'?-91:91)*m.s/1000);near(y,m.y-.02*m.s);
      }
     }
    }
    const end=frame(shot,shot.duration);
    check(end.cast[answer].face.acting[11]>.95&&end.cast[1-answer].face.acting[11]<.01,'Wrong reaction');
   }
   for(const flip of [1,-1]){
    const physics={move:'stroke',speed:79,drift:25};
    const swim={x:540-flip*248,y:1070,s:606,flip,physics};
    const shot=StickChannels.compile('K07',{...opts,swim,replay:{from:.25}});
    const motion=t=>JSON.stringify(frame(shot,t).motion);
    check(motion(1.25)===motion(5.21),'Wake changed while paused');
    check(motion(.75)===motion(shot.cues.answer+1),'Wake did not follow replay');
    const before=snap(shot,.875);
    frame(shot,6.1);frame(shot,.2);
    check(before===snap(shot,.875),'Unstable wake on reverse seek');
    for(let j=0;j<=120;j++){
     const t=j/30;
     for(const e of StickWater.wake(t,physics)){
      const m=StickSequence.pose({sequence:'swim',physics,x:0,y:0,s:1000,t:e.time});
      const [x,y]=m.world(m.arms[e.hand].end);
      near(e.origin,x);near(StickWater.wave(x,e.time),y,.08);
      near(e.x,e.origin+25*e.age);
      check(e.age>=0&&e.age<=.55,'Wake lifetime');
      contacts++;
     }
    }
   }
   check(contacts>50,'No stroke crossings');
   for(const [id,name,word,expected] of [
    ['K05','Kuzey Işık',undefined,'Kuzey Işık'],
    ['K15','IŞIK VE İNCİ',undefined,'ışık ve inci'],
    ['K15','Uzun Bir Ad','söz','söz'],
    ['K15','İ','İzler','İzler'],
    ['K15','I\u0307','i','i']
   ]){
    const shot=StickChannels.compile(id,{name,word,lettering:true,duration:4,at:{reveal:.5,complete:3.45}});
    const {reveal,complete}=shot.cues;
    near(reveal,.5);near(complete,3.45);
    const get=t=>shot.sample(t).lettering;
    const final=get(complete);
    near(get(reveal).u,0);near(final.u,1);
    check(final.glyphs.map(g=>g.b).join('')===expected,'Wrong final spelling');
    check(final.glyphs.every(g=>g.progress>.999),'Incomplete letter');
    if(name==='I\u0307')check(final.glyphs.length===1,'Accent separated');
    const mid=snap(shot,1.79);
    let last=0;
    for(let i=0;i<=100;i++){
     const q=frame(shot,i*.04);
     check(q.lettering.u>=last,'Ink ran backwards');last=q.lettering.u;letters++;
    }
    check(mid===snap(shot,1.79),'Unstable title on seek');
    check(snap(shot,complete)===snap(shot,4),'Title changed after complete');
   }
   for(const bad of [
    ()=>StickChannels.compile('K07',{...opts,readFor:-1}),
    ()=>StickChannels.compile('K10',{...opts,replay:{from:1.3}}),
    ()=>StickChannels.compile('K10',{...opts,replay:{from:0,speed:0}}),
    ()=>StickChannels.compile('K07',{...opts,duration:5.7,replay:{from:.2}}),
    ()=>StickChannels.compile('K15',{name:'abc',lettering:true,at:{complete:.5,reveal:1}}),
    ()=>StickWater.wake(Infinity)
   ]){
    let threw=false;try{bad()}catch(e){threw=e instanceof RangeError}
    check(threw,'Bad settings accepted');
   }
   return {draws,poses,contacts,letters};
  });
  assert.deepEqual(errors,[]);console.log(stats);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
