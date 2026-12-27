// Comedy creatures: they run through the normal actor API, look different from
// each other, keep props in the hand and soles planted, never sink or jump.
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
  const {compileEpisode}=await import(pathToFileURL(path.resolve(__dirname,'../../../../scripts/lib/bolum/compiler.mjs')).href);
  const episode=compileEpisode({id:'yaratik',cast:[{x:-400,style:{character:'pijamali',mood:'endise'}},{x:300,flip:-1,style:{character:'kedi',mood:'kizgin',carry:'bavul'}}],
    props:[{id:'p',item:'cable',table:'start'}],beats:[{duration:2.5,caption:'Mama nerede?',actions:[{action:'gag',motion:'stompAngry',actor:1}]},
      {duration:2,actions:[{action:'take',actor:0,prop:'p'}]},{duration:2.5,actions:[{action:'give',actor:0,to:1,prop:'p'}]},{duration:2,actions:[{action:'explain',actor:1,text:'Miyav, istifa.'}]}]});
  const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'});
  try{
    const page=await browser.newPage({offline:true}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,'../template/web/index.html')).href+'?render=1');
    await page.addScriptTag({path:path.resolve(__dirname,'../../../../Stick-Figure-Director-Rig/director-rig.js')});
    const report=await page.evaluate(plan=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)},C=StickCreatures,N=C.names,none=()=>{};
      const canvas=document.createElement('canvas');canvas.width=canvas.height=220;
      const c=canvas.getContext('2d',{willReadFrequently:true});
      const shot=o=>{c.clearRect(0,0,220,220);drawDirectedStick(c,{x:110,y:205,s:170,t:.4,...o});check(c.getTransform().a===1,'leaked transform');return canvas.toDataURL()};
      const unique=(label,list)=>{const set=new Set(list.map(shot));check(set.size===list.length,'duplicate '+label);return set.size};
      check(N.length>=14,'too few creatures');
      const looks=unique('creatures',N.map(character=>({character})));
      let faces=0;for(const character of N)faces+=unique(character+' faces',StickExpressions.names.map(expression=>({character,expression})));
      for(const [name,id] of Object.entries(C.aliases))check(shot({character:name})===shot({character:id}),'alias '+name);
      const usable=n=>{try{return StickExpressions.values(n).length>0}catch{return false}};
      for(const [name,id] of Object.entries(StickExpressions.alias))if(usable(name))check(shot({character:N[0],mood:name})===shot({character:N[0],mood:id}),'mood alias '+name);
      check(!StickWardrobe.characters.some(C.has),'creature name hides a human');
      check(typeof StickObjects==='undefined'||!StickObjects.names.some(C.has),'creature name hides an object');
      check(shot({character:'kedi',hat:'fes'})!==shot({character:'kedi'}),'hat');
      check(shot({character:'kedi',talk:true,t:.5})!==shot({character:'kedi',t:.5}),'talk');
      check(shot({character:'kopek',carry:'umbrella'})!==shot({character:'kopek',carry:'bavul'}),'carry');
      check(shot({character:'bebek',size:.9})!==shot({character:'bebek'}),'size');
      check(shot({character:'cat'})===shot({character:'kedi'}),'english cat');
      check(shot({character:'kopek',stand:true})!==shot({character:'kopek'}),'stand');
      check(shot({character:'balik',sil:'#000000'})!==shot({character:'kedi',sil:'#000000'}),'sil');
      // Silhouettes must differ by shape, not by colour or face. Compare the
      // black masks after fitting each one to the same box.
      const mask=character=>{
        const n=48,big=document.createElement('canvas');big.width=big.height=600;const b=big.getContext('2d',{willReadFrequently:true});
        drawStick(b,{character,sil:'#000000',x:300,y:560,s:380,t:.4});const d=b.getImageData(0,0,600,600).data;let x0=600,x1=0,y0=600,y1=0;
        for(let y=0;y<600;y++)for(let x=0;x<600;x++)if(d[(y*600+x)*4+3]>128){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
        const k=Math.max(x1-x0,y1-y0)/n,out=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=Math.round((x0+x1)/2+(i-n/2+.5)*k),y=Math.round(y1-(n-j-.5)*k);out.push(x>=0&&y>=0&&x<600&&y<600&&d[(y*600+x)*4+3]>128)}
        return {out,wide:(x1-x0)/(y1-y0),tall:y1-y0};
      },masks=Object.fromEntries(N.map(n=>[n,mask(n)]));
      let twin=0,twins='';
      N.forEach((a,i)=>N.slice(i+1).forEach(b=>{let both=0,any=0;masks[a].out.forEach((v,j)=>{const w=masks[b].out[j];both+=v&&w;any+=v||w});if(both/any>twin){twin=both/any;twins=a+' '+b}}));
      check(twin<.80,'silhouettes too alike '+twins+' '+twin);
      check(masks.kopek.wide>1.45,'dog is not long and low '+masks.kopek.wide);
      check(masks.magaraAnne.tall>1.25*masks.magaraCocuk.tall&&masks.magaraBaba.wide>1.35*masks.magaraAnne.wide,'cave family builds');
      for(const bad of [{character:'x'},{character:'kedi',carry:'x'}]){let failed=false;try{shot(bad)}catch{failed=true}check(failed,'accepted '+JSON.stringify(bad))}
      const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
      const place=(g,m,flip)=>([u,v])=>[m.x+flip*1000*(Math.cos(g.lean)*u-Math.sin(g.lean)*(v+.3)),1000*(Math.sin(g.lean)*u+Math.cos(g.lean)*(v+.3)-g.h)];
      const actors=(p,t,visit)=>{const state=p.sample(t);let i=0;p.draw(c,t,{drawSet:none,drawTable:none,drawObject:none,drawActor(_,o){
        const m=StickSequence.pose(o),q={...o,face:m.face,headTilt:m.tilt},g=C.rig(q,m);visit(i,g,m,state.actors[i],state,place(g,m,o.flip));i++}})};
      let grips=0,soles=0,maxGrip=0,maxSole=0,maxStep=0,stepAt='',slides=0,maxSlide=0;
      for(const [n,character] of N.entries()){
        const p=StickScene.compile({actors:[{x:0,style:{character}},{x:1100,flip:-1,style:{character:N[(n+3)%N.length]}}],tables:{a:420},props:[{id:'p',item:'letter',table:'a',weight:.3}],
          actions:[{action:'walk',to:'a'},{action:'take',prop:'p'},{action:'walk',meet:1},{action:'give',to:1},{actor:1,action:'inspect',expression:'shock'}]}),last={};
        for(let i=0;i<=p.duration*60;i++)actors(p,i/60,(id,g,m,a,state,world)=>{
          const hand=world(g.arms.R.end),q=state.props[0];
          if(q.holders.includes(id)){maxGrip=Math.max(maxGrip,dist(hand,[q.center[0]-a.flip*q.half*Math.cos(q.angle),q.center[1]-a.flip*q.half*Math.sin(q.angle)]));grips++}
          const was=last[id],planted={};
          for(const k of ['L','R'])if(a.pose.legs[k].contact==='sole'){
            const foot=world(g.legs[k].end),on=m.world(m.legs[k].end);
            // Upright creatures stand on the authored foot. On all fours both
            // paws keep a fixed offset, so a planted paw may not travel.
            if(!g.quad){maxSole=Math.max(maxSole,dist(foot,on));soles++}
            if(g.quad===1){
              const paw=world(g.arms[k==='L'?'R':'L'].end);planted[k]=[foot,paw,on];
              const w=was?.planted[k];if(w&&dist(w[2],on)<1e-6){maxSlide=Math.max(maxSlide,dist(w[0],foot),dist(w[1],paw));slides++}
            }
          }
          const now=[hand,world(g.arms.L.end),world(g.facePoint)];
          if(was)now.forEach((v,j)=>{const d=dist(v,was.now[j]);if(d>maxStep){maxStep=d;stepAt=[N[id?(n+3)%N.length:n],j,(i/60).toFixed(2)].join(' ')}});last[id]={now,planted};
        });
      }
      check(grips>500&&soles>500,'missing contacts');
      check(maxGrip<.01,'prop left the hand by '+maxGrip);check(maxSole<.01,'sole moved by '+maxSole);check(slides>200&&maxSlide<.01,'planted paw slid '+maxSlide+' '+slides);check(maxStep<105,'scene jump '+maxStep+' '+stepAt);
      let frames=0,maxSink=0,maxGag=0,worst='',maxHuman=0,worstHuman='';
      for(const character of N)for(const motion of GagMotions.names){
        const p=StickScene.compile({actors:[{x:0,style:{character,carry:'bavul'}}],actions:[{action:'wait',duration:.1},{action:'gag',motion},{action:'wait',duration:.1}]});let last;
        for(let i=0;i<=p.duration*60;i++)actors(p,i/60,(_,g,m,a,s,world)=>{
          const hull=g.hull.map(world);
          const now=[g.arms.L.end,g.arms.R.end,g.arms.L.root,g.arms.R.root,g.facePoint].map(world);
          check([...hull,...now].flat().every(Number.isFinite),'NaN '+character+' '+motion);
          maxSink=Math.max(maxSink,...hull.map(v=>v[1]),now[0][1],now[1][1]);
          if(last&&last.flip===a.flip)now.forEach((v,j)=>{const d=dist(v,last.now[j]);const at=()=>[character,motion,j,(i/60).toFixed(2)].join(' ');if(C.meta(character).human){if(d>maxHuman){maxHuman=d;worstHuman=at()}}else if(d>maxGag){maxGag=d;worst=at()}});
          last={now,flip:a.flip};frames++;
        });
      }
      check(maxSink<.01,'body below the floor by '+maxSink);
      // The dressed human rig itself reaches 314 in surpriseJump; the big
      // cave parents run the same clip with longer limbs.
      check(maxGag<314&&maxHuman<350,'gag jump '+maxGag+' '+worst+' / '+maxHuman+' '+worstHuman);
      const talk=StickScene.compile({actors:[{x:0,style:{character:'hayalet',mood:'nealaka'}}],actions:[{action:'explain',text:'Yatağın altı benim ofisim.'}]});let low=99,high=0;
      for(let i=0;i<=talk.duration*30;i++)actors(talk,i/30,(_,g)=>{const v=g.f.acting[8];low=Math.min(low,v);high=Math.max(high,v)});
      check(high-low>15,'silent mouth');
      for(const character of N){
        check(shot({character})===shot({character,view:'front'}),'front changed '+character);
        check(shot({character})===shot({character,views:[{at:5,view:'side'}]}),'waiting timeline changed '+character);
        check(shot({character,view:'side'})!==shot({character}),'side ignored '+character);
        check(shot({character,view:'back'})!==shot({character}),'back ignored '+character);
        check(shot({character,view:'side'})!==shot({character,view:'back'}),'side equals back '+character);
      }
      for(const [name,id] of Object.entries(C.aliases))check(shot({character:name,view:'back'})===shot({character:id,view:'back'}),'alias view '+name);
      check(shot({character:'kedi',view:'yan'})===shot({character:'kedi',view:'side'}),'yan alias');
      const gagShot=(character,motion,view)=>{
        const p=StickScene.compile({actors:[{x:0,style:{character,...(view?{view}:{})}}],actions:[{action:'gag',motion}]});
        const t=p.duration*.55,a=p.sample(t).actors[0];
        c.clearRect(0,0,220,220);drawDirectedStick(c,{...a.style,x:110,y:205,s:170,t,time:t,sceneCues:p.cues,sequence:'sceneActor',physics:{pose:a.pose},flip:a.flip});
        return canvas.toDataURL();
      };
      check(gagShot('kedi','phoneScroll')!==gagShot('kedi','phoneScroll','front'),'gag kept the front view');
      check(gagShot('kopek','sweepFloor')!==gagShot('kopek','sweepFloor','front'),'sweep kept the front view');
      check(gagShot('magaraBaba','bow')!==gagShot('magaraBaba','bow','front'),'cave gag kept the front view');
      let viewGrips=0,viewSoles=0,maxViewGrip=0,maxViewSole=0;
      for(const view of ['side','back'])for(const character of ['kedi','kopek','robot']){
        const p=StickScene.compile({actors:[{x:0,style:{character,view}},{x:1100,flip:-1,style:{character:'cin',view}}],tables:{a:420},props:[{id:'p',item:'letter',table:'a',weight:.3}],
          actions:[{action:'walk',to:'a'},{action:'take',prop:'p'},{action:'walk',meet:1},{action:'give',to:1},{actor:1,action:'inspect',expression:'shock'}]});
        for(let i=0;i<=p.duration*30;i++)actors(p,i/30,(id,g,m,a,state,world)=>{
          const hand=world(g.arms.R.end),q=state.props[0];
          if(q.holders.includes(id)){maxViewGrip=Math.max(maxViewGrip,dist(hand,[q.center[0]-a.flip*q.half*Math.cos(q.angle),q.center[1]-a.flip*q.half*Math.sin(q.angle)]));viewGrips++}
          for(const k of ['L','R'])if(a.pose.legs[k].contact==='sole'&&!g.quad){maxViewSole=Math.max(maxViewSole,dist(world(g.legs[k].end),m.world(m.legs[k].end)));viewSoles++}
        });
      }
      check(viewGrips>40&&viewSoles>40,'missing view contacts');
      check(maxViewGrip<.01,'view prop left the hand by '+maxViewGrip);check(maxViewSole<.01,'view sole moved by '+maxViewSole);
      const story=StickScene.compile(plan);for(let i=0;i<=20;i++)story.draw(c,story.duration*i/20,{drawActor:drawDirectedStick});
      return {looks,faces,twin,twins,grips,maxGrip,soles,maxSole,slides,maxSlide,maxStep,stepAt,frames,maxSink,maxGag,worst,maxHuman,worstHuman,speech:[low,high],viewGrips,maxViewGrip,viewSoles,maxViewSole};
    },episode.plan);
    assert.deepEqual(errors,[]);console.log(report);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
