// Styled actors: every part draws, faces are distinct and blend smoothly,
// held props stay in the hand for every body type and soles stay planted.
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try{
    const page=await browser.newPage({offline:true}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,'../template/web/index.html')).href+'?render=1');
    await page.addScriptTag({path:path.resolve(__dirname,'../../../../Stick-Figure-Director-Rig/director-rig.js')});
    const report=await page.evaluate(()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      const E=StickExpressions,K=StickWardrobe,canvas=document.createElement('canvas');canvas.width=canvas.height=220;
      const c=canvas.getContext('2d',{willReadFrequently:true});
      const shot=o=>{c.clearRect(0,0,220,220);drawDirectedStick(c,{x:110,y:205,s:190,t:.4,...o});check(c.getTransform().a===1,'leaked transform');return canvas.toDataURL()};
      const unique=(label,list,min)=>{check(list.length>=min,'too few '+label);const set=new Set(list.map(shot));check(set.size===list.length,'duplicate '+label);return set.size};
      const counts={
        faces:unique('faces',E.names.map(expression=>({hair:'short',expression})),16),
        hairs:unique('hairs',K.hairs.map(hair=>({hair})),10),hats:unique('hats',K.hats.map(hat=>({hat})),10),
        beards:unique('beards',K.beards.map(beard=>({beard})),5),glasses:unique('glasses',K.glasses.map(glasses=>({glasses})),5),
        outfits:unique('outfits',K.outfits.map(outfit=>({outfit})),12),builds:unique('builds',K.builds.map(build=>({outfit:'tee',build})),6),
        characters:unique('characters',K.characters.map(character=>({character})),12)};
      counts.gears=unique('gears',K.gears.map(gear=>({outfit:'tee',gear})),15);
      counts.helds=unique('helds',K.helds.map(R=>({outfit:'tee',held:{R}})),40);
      // Costume extras can be switched off, and any comic prop can be held.
      check(shot({character:'bakkal',held:false})!==shot({character:'bakkal'}),'held:false kept the item');
      check(shot({character:'kurye',gear:false})!==shot({character:'kurye'}),'gear:false kept the pack');
      check(shot({outfit:'tee',held:'briefcase'})===shot({outfit:'tee',held:{R:'evrakcantasi'}}),'short form of held');
      shot({outfit:'tee',held:{L:StickComicProps.ids.find(id=>!K.helds.includes(id)&&StickComicProps.meta(id).handheld)}});
      // Every one of the later characters differs from its bare costume.
      for(const character of K.characters.slice(K.characters.indexOf('baba'))){
        const {held,gear,hat}=K.resolve({character});check(held||gear||hat,'no signature piece '+character);
      }
      for(const hat of K.hats){const n=K.headroom({hat}).hat,m=K.headroom({hat,hatFit:235}).hat;check(n>=210&&m<=n,'headroom '+hat)}
      check(K.headroom({hat:'tophat',hatFit:300}).hat<=300.001,'hatFit ignored');
      for(const [k,map] of Object.entries(K.aliases))for(const name of Object.keys(map))shot({outfit:'tee',[k]:name});
      for(const name of Object.keys(E.alias))check(StickAct.hasExpression(name),'alias '+name);
      for(const name of ['sad','worry','disappointment','relief','exertion','focus','calm','excitement','uzgun','endise','sakin','heyecan'])
        check(E.has(name)&&StickAct.hasExpression(name),'missing face '+name);
      check(E.values('worry').some((v,i)=>v!==E.values('sad')[i]),'worry matches sad');
      check(E.values('disappointment').some((v,i)=>v!==E.values('sad')[i]),'disappointment matches sad');
      shot({hair:'short',mood:'not-a-mood'});
      shot({hair:'short',expression:'not-a-mood'});
      for(const bad of [{hair:'x'},{hat:{type:'x'}},{outfit:'x'},{build:'x'},{character:'x'},{gear:'x'},{held:'x'}]){
        let failed=false;try{shot(bad)}catch{failed=true}check(failed,'accepted '+JSON.stringify(bad));
      }
      // No numeric jump across any expression change at 60 Hz.
      let maxFaceStep=0;
      const cues=E.names.map((pose,i)=>({at:.4*i,pose}));
      for(let i=0,prev;i<cues.length*24;i++){
        const f=E.sample(i/60,cues);check(f.acting.every(Number.isFinite),'NaN face');
        if(prev)f.acting.forEach((v,j)=>{maxFaceStep=Math.max(maxFaceStep,Math.abs(v-prev[j]))});prev=f.acting;
      }
      check(maxFaceStep<24,'face jump '+maxFaceStep);
      // Same scene with each body type. The grip is solved by StickScene.
      let grips=0,soles=0,maxGrip=0,maxSole=0,maxHandStep=0;
      const plan=StickScene.compile({actors:[{x:0},{x:1100,flip:-1}],tables:{a:420},props:[{id:'p',item:'letter',table:'a',weight:.3}],
        actions:[{action:'walk',to:'a'},{action:'take',prop:'p'},{action:'walk',meet:1},{action:'give',to:1},{actor:1,action:'inspect',expression:'shock'}]});
      const originalDraw=StickWardrobe.rig;
      for(const build of K.builds){
        const last={};
        for(let i=0;i<=plan.duration*60;i++){
          const state=plan.sample(i/60);let index=0;
          plan.draw(c,i/60,{drawSet(){},drawTable(){},drawObject(){},drawActor(_,o){
            const id=index++,a=state.actors[id],m=StickSequence.pose(o),r=originalDraw({...o,outfit:'tee',build},m);
            const world=([u,v])=>[m.x+o.flip*1000*(Math.cos(r.lean)*u-Math.sin(r.lean)*(v+.3)),1000*(Math.sin(r.lean)*u+Math.cos(r.lean)*(v+.3)-r.h)];
            const hand=world(r.arms.R.end);
            const p=state.props[0];
            if(p.holders.includes(id)){
              const want=[p.center[0]-a.flip*p.half*Math.cos(p.angle),p.center[1]-a.flip*p.half*Math.sin(p.angle)];
              maxGrip=Math.max(maxGrip,Math.hypot(hand[0]-want[0],hand[1]-want[1]));grips++;
            }
            for(const k of ['L','R']){
              if(a.pose.legs[k].contact!=='sole')continue;
              const f=world(r.legs[k].end),g=m.world(m.legs[k].end);
              maxSole=Math.max(maxSole,Math.hypot(f[0]-g[0],f[1]-g[1]));soles++;
            }
            const key=id;if(last[key])maxHandStep=Math.max(maxHandStep,Math.hypot(hand[0]-last[key][0],hand[1]-last[key][1]));last[key]=hand;
          }});
        }
      }
      check(grips>500&&soles>500,'missing contacts');
      check(maxGrip<.01,'prop left the hand by '+maxGrip);check(maxSole<.01,'sole moved by '+maxSole);
      check(maxHandStep<60,'hand jump '+maxHandStep);
      return {...counts,maxFaceStep,grips,maxGrip,soles,maxSole,maxHandStep};
    });
    assert.deepEqual(errors,[]);console.log(report);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
