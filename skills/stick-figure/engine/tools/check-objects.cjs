// Living objects: they run through the normal actor API, look different from
// each other, keep props in the hand and soles planted, never sink or jump.
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
  // The episode compiler must accept an object as an ordinary cast member.
  const {compileEpisode}=await import(pathToFileURL(path.resolve(__dirname,'../../../../scripts/lib/bolum/compiler.mjs')).href);
  const episode=compileEpisode({id:'esya',cast:[{x:-400,style:{character:'pijamali',mood:'endise'}},{x:300,flip:-1,style:{character:'sarjAleti',mood:'kizgin',carry:'bavul'}}],
    props:[{id:'p',item:'cable',table:'start'}],beats:[{duration:2.5,caption:'Yeter artık!',actions:[{action:'gag',motion:'stompAngry',actor:1}]},
      {duration:2,actions:[{action:'take',actor:0,prop:'p'}]},{duration:2.5,actions:[{action:'give',actor:0,to:1,prop:'p'}]},{duration:2,actions:[{action:'explain',actor:1,text:'İstifa ediyorum.'}]}]});
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try{
    const page=await browser.newPage({offline:true}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,'../template/web/index.html')).href+'?render=1');
    await page.addScriptTag({path:path.resolve(__dirname,'../../../../Stick-Figure-Director-Rig/director-rig.js')});
    const report=await page.evaluate(plan=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)},O=StickObjects,N=O.names,none=()=>{};
      const canvas=document.createElement('canvas');canvas.width=canvas.height=220;
      const c=canvas.getContext('2d',{willReadFrequently:true});
      const shot=o=>{c.clearRect(0,0,220,220);drawDirectedStick(c,{x:110,y:205,s:170,t:.4,...o});check(c.getTransform().a===1,'leaked transform');return canvas.toDataURL()};
      const unique=(label,list)=>{const set=new Set(list.map(shot));check(set.size===list.length,'duplicate '+label);return set.size};
      check(N.length>=10,'too few objects');
      const looks=unique('objects',N.map(character=>({character})));
      let faces=0;for(const character of N)faces+=unique(character+' faces',StickExpressions.names.map(expression=>({character,expression})));
      for(const [name,id] of Object.entries(O.aliases))check(shot({character:name})===shot({character:id}),'alias '+name);
      // cabalama/efor/zorlanma chain to a second alias and are broken for humans too.
      const usable=n=>{try{return StickExpressions.values(n).length>0}catch{return false}},broken=Object.keys(StickExpressions.alias).filter(n=>!usable(n));
      for(const [name,id] of Object.entries(StickExpressions.alias))if(usable(name))check(shot({character:N[0],mood:name})===shot({character:N[0],mood:id}),'mood alias '+name);
      check(!StickWardrobe.characters.some(O.has),'object name hides a human');
      check(shot({character:'telefon',battery:.01})!==shot({character:'telefon'}),'battery');
      check(shot({character:'corap',hat:'fes'})!==shot({character:'corap'}),'hat');
      check(shot({character:'sarjAleti',talk:true,t:.5})!==shot({character:'sarjAleti',t:.5}),'talk');
      check(shot({character:'sarjAleti',carry:'umbrella'})!==shot({character:'sarjAleti',carry:'bavul'}),'carry');
      check(shot({character:'terlik',size:.6})!==shot({character:'terlik'}),'size');
      for(const bad of [{character:'x'},{character:'telefon',carry:'x'}]){let failed=false;try{shot(bad)}catch{failed=true}check(failed,'accepted '+JSON.stringify(bad))}
      const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
      const place=(g,m,flip)=>([u,v])=>[m.x+flip*1000*(Math.cos(g.lean)*u-Math.sin(g.lean)*(v+.3)),1000*(Math.sin(g.lean)*u+Math.cos(g.lean)*(v+.3)-g.h)];
      const actors=(p,t,visit)=>{const state=p.sample(t);let i=0;p.draw(c,t,{drawSet:none,drawTable:none,drawObject:none,drawActor(_,o){
        const m=StickSequence.pose(o),q={...o,face:m.face,headTilt:m.tilt},g=O.rig(q,m);visit(i,g,m,state.actors[i],state,place(g,m,o.flip));i++}})};
      // Shared grips and planted soles, for every object as giver.
      let grips=0,soles=0,maxGrip=0,maxSole=0,maxStep=0;
      for(const [n,character] of N.entries()){
        const p=StickScene.compile({actors:[{x:0,style:{character}},{x:1100,flip:-1,style:{character:N[(n+3)%N.length]}}],tables:{a:420},props:[{id:'p',item:'letter',table:'a',weight:.3}],
          actions:[{action:'walk',to:'a'},{action:'take',prop:'p'},{action:'walk',meet:1},{action:'give',to:1},{actor:1,action:'inspect',expression:'shock'}]}),last={};
        for(let i=0;i<=p.duration*60;i++)actors(p,i/60,(id,g,m,a,state,world)=>{
          const hand=world(g.arms.R.end),q=state.props[0];
          if(q.holders.includes(id)){maxGrip=Math.max(maxGrip,dist(hand,[q.center[0]-a.flip*q.half*Math.cos(q.angle),q.center[1]-a.flip*q.half*Math.sin(q.angle)]));grips++}
          for(const k of ['L','R'])if(a.pose.legs[k].contact==='sole'){maxSole=Math.max(maxSole,dist(world(g.legs[k].end),m.world(m.legs[k].end)));soles++}
          const face=world(g.map(g.def.face)),now=[hand,world(g.arms.L.end),face];
          if(last[id])now.forEach((v,j)=>{maxStep=Math.max(maxStep,dist(v,last[id][j]))});last[id]=now;
        });
      }
      check(grips>500&&soles>500,'missing contacts');
      check(maxGrip<.01,'prop left the hand by '+maxGrip);check(maxSole<.01,'sole moved by '+maxSole);check(maxStep<60,'scene jump '+maxStep);
      // Every gag for every object: finite, above the floor, no pops.
      let frames=0,maxSink=0,maxGag=0,worst='';
      for(const character of N)for(const motion of GagMotions.names){
        const p=StickScene.compile({actors:[{x:0,style:{character,carry:'bavul'}}],actions:[{action:'wait',duration:.1},{action:'gag',motion},{action:'wait',duration:.1}]});let last;
        for(let i=0;i<=p.duration*60;i++)actors(p,i/60,(_,g,m,a,s,world)=>{
          const hull=(g.def.hull??[[-g.def.w+26,-g.def.h+20],[g.def.w-26,-g.def.h+20],[-g.def.w+20,-8],[g.def.w-20,-8]]).map(q=>world(g.map(q)));
          const now=[g.arms.L.end,g.arms.R.end,g.arms.L.root,g.arms.R.root,g.map(g.def.face)].map(world);
          check([...hull,...now].flat().every(Number.isFinite),'NaN '+character+' '+motion);
          maxSink=Math.max(maxSink,...hull.map(v=>v[1]),now[0][1],now[1][1]);
          // A turning runner mirrors in one frame, as every human actor does.
          if(last&&last.flip===a.flip)now.forEach((v,j)=>{const d=dist(v,last.now[j]);if(d>maxGag){maxGag=d;worst=[character,motion,j,(i/60).toFixed(2)].join(' ')}});
          last={now,flip:a.flip};frames++;
        });
      }
      check(maxSink<.01,'body below the floor by '+maxSink);// The human wrist itself peaks at 314 units a frame in surpriseJump.
      check(maxGag<314,'gag jump '+maxGag+' '+worst);
      // Speech reaches the object's mouth.
      const talk=StickScene.compile({actors:[{x:0,style:{character:'buzdolabi',mood:'nealaka'}}],actions:[{action:'explain',text:'Gece üçte ne arıyorsun?'}]});let low=99,high=0;
      for(let i=0;i<=talk.duration*30;i++)actors(talk,i/30,(_,g)=>{const v=g.f.acting[8];low=Math.min(low,v);high=Math.max(high,v)});
      check(high-low>15,'silent mouth');
      // view / views: front stays the old drawing; side and back are new pictures.
      for(const character of N){
        check(shot({character})===shot({character,view:'front'}),'front changed '+character);
        check(shot({character})===shot({character,views:[{at:5,view:'side'}]}),'waiting timeline changed '+character);
        check(shot({character,view:'side'})!==shot({character}),'side ignored '+character);
        check(shot({character,view:'back'})!==shot({character}),'back ignored '+character);
        check(shot({character,view:'side'})!==shot({character,view:'back'}),'side equals back '+character);
      }
      for(const [name,id] of Object.entries(O.aliases))check(shot({character:name,view:'side'})===shot({character:id,view:'side'}),'alias view '+name);
      check(shot({character:'telefon',view:'yan'})===shot({character:'telefon',view:'side'}),'yan alias');
      check(shot({character:'telefon',view:'arka'})===shot({character:'telefon',view:'back'}),'arka alias');
      const gagShot=(character,motion,view)=>{
        const p=StickScene.compile({actors:[{x:0,style:{character,...(view?{view}:{})}}],actions:[{action:'gag',motion}]});
        const t=p.duration*.55,a=p.sample(t).actors[0];
        c.clearRect(0,0,220,220);drawDirectedStick(c,{...a.style,x:110,y:205,s:170,t,time:t,sceneCues:p.cues,sequence:'sceneActor',physics:{pose:a.pose},flip:a.flip});
        return canvas.toDataURL();
      };
      check(gagShot('telefon','bow')!==gagShot('telefon','bow','front'),'gag kept the front view');
      check(gagShot('buzdolabi','knockDoor')!==gagShot('buzdolabi','knockDoor','front'),'knockDoor kept the front view');
      let viewGrips=0,viewSoles=0,maxViewGrip=0,maxViewSole=0;
      for(const view of ['side','back']){
        const p=StickScene.compile({actors:[{x:0,style:{character:'telefon',view}},{x:1100,flip:-1,style:{character:'buzdolabi',view}}],tables:{a:420},props:[{id:'p',item:'letter',table:'a',weight:.3}],
          actions:[{action:'walk',to:'a'},{action:'take',prop:'p'},{action:'walk',meet:1},{action:'give',to:1},{actor:1,action:'inspect',expression:'shock'}]});
        for(let i=0;i<=p.duration*30;i++)actors(p,i/30,(id,g,m,a,state,world)=>{
          const hand=world(g.arms.R.end),q=state.props[0];
          if(q.holders.includes(id)){maxViewGrip=Math.max(maxViewGrip,dist(hand,[q.center[0]-a.flip*q.half*Math.cos(q.angle),q.center[1]-a.flip*q.half*Math.sin(q.angle)]));viewGrips++}
          for(const k of ['L','R'])if(a.pose.legs[k].contact==='sole'){maxViewSole=Math.max(maxViewSole,dist(world(g.legs[k].end),m.world(m.legs[k].end)));viewSoles++}
        });
      }
      check(viewGrips>40&&viewSoles>40,'missing view contacts');
      check(maxViewGrip<.01,'view prop left the hand by '+maxViewGrip);check(maxViewSole<.01,'view sole moved by '+maxViewSole);
      const story=StickScene.compile(plan);for(let i=0;i<=20;i++)story.draw(c,story.duration*i/20,{drawActor:drawDirectedStick});
      return {looks,faces,brokenMoodAliases:broken.join(' '),grips,maxGrip,soles,maxSole,maxStep,frames,maxSink,maxGag,worst,speech:[low,high],viewGrips,maxViewGrip,viewSoles,maxViewSole};
    },episode.plan);
    assert.deepEqual(errors,[]);console.log(report);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
