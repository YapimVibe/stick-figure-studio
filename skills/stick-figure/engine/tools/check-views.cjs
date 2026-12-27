// Side and back views: the default is untouched, every part has its own art,
// hands and soles keep their contacts in all views, turns are continuous.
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
      const V=StickViews,K=StickWardrobe,canvas=document.createElement('canvas');canvas.width=canvas.height=220;
      const c=canvas.getContext('2d',{willReadFrequently:true});
      const shot=o=>{c.clearRect(0,0,220,220);drawDirectedStick(c,{x:110,y:205,s:190,t:.4,...o});check(c.getTransform().a===1&&c.globalAlpha===1,'leaked state');return canvas.toDataURL()};
      const unique=(label,list)=>{const n=new Set(list.map(shot)).size;check(n===list.length,'duplicate '+label+' '+n+'/'+list.length);return n};
      // 1. Front stays exactly the drawing it was.
      for(const o of [{character:'memur'},{character:'kral',gait:'walk'},{hair:'bob',outfit:'dress'},{cols:PAL.red}]){
        check(shot(o)===shot({...o,view:'front'}),'view:front changed the default');
        if(o.character||o.hair)check(shot(o)===shot({...o,views:[{at:5,view:'side'}]}),'waiting timeline changed the front');
      }
      // 2. Every part draws in every view.
      const counts={};
      for(const view of ['side','back']){
        counts['hairs '+view]=unique('hairs '+view,K.hairs.map(hair=>({hair,view})));
        counts['hats '+view]=unique('hats '+view,[...K.hats,'bandana','sailor','captain'].map(hat=>({hat,hair:'short',view})));
        counts['outfits '+view]=unique('outfits '+view,K.outfits.map(outfit=>({outfit,view})));
        counts['builds '+view]=unique('builds '+view,K.builds.map(build=>({outfit:'tee',build,view})));
      }
      counts.characters=unique('characters',K.characters.flatMap(character=>['front','side','back'].map(view=>({character,view}))));
      counts.beards=unique('beards',K.beards.map(beard=>({beard,view:'side'})));counts.glasses=unique('glasses',K.glasses.map(glasses=>({glasses,view:'side'})));
      counts.faces=unique('faces',StickExpressions.names.map(expression=>({hair:'short',expression,view:'side'})));
      unique('noses',[{view:'side',hair:'short'},...['button','big','long'].map(nose=>({nose,hair:'short',view:'side'}))]);
      for(const [a,b] of Object.entries(V.alias))check(shot({hair:'short',view:a})===shot({hair:'short',view:b}),'alias '+a);
      shot({view:'side'});shot({view:'back',face:{eyes:'wide',mouth:'o'}});shot({view:'side',face:{eyes:'x',mouth:'frown'},patch:{pos:-1}});
      for(const bad of [{view:'top'},{view:{view:'side',heading:2}},{views:[{at:'missing',view:'side'}]},{views:[{during:'x',view:'side'}]},{views:[{at:0,view:'side',turn:-1}]}]){
        let failed=false;try{shot({hair:'short',...bad})}catch{failed=true}check(failed,'accepted '+JSON.stringify(bad));
      }
      // 3. Contacts, solved by StickScene, in every build, view and heading.
      const solved=o=>{let R;const probe=(ctx,k,end,angle)=>{const t=ctx.getTransform();(R??={})[k]=[t.a*end[0]+t.c*end[1]+t.e,t.b*end[0]+t.d*end[1]+t.f]};
        c.setTransform(1,0,0,1,0,0);const out=drawStick(c,{...o,hand:probe});return {hands:R,out}};
      const plan=StickScene.compile({actors:[{x:0},{x:1100,flip:-1}],tables:{a:420},props:[{id:'p',item:'letter',table:'a',weight:.3}],
        actions:[{id:'go',action:'walk',to:'a'},{action:'take',prop:'p'},{id:'meet',action:'walk',meet:1},{id:'give',action:'give',to:1},{actor:1,action:'inspect',expression:'shock'}]});
      let grips=0,soles=0,maxGrip=0,maxSole=0,maxStep=0;
      const styles=[{view:'side'},{view:'back'},{view:{view:'side',heading:-1}},
        {views:[{during:'go',view:'side'},{at:'meet.start',view:'back'},{at:'give.start',view:'side',heading:-1,turn:.5},{at:'give.release',view:'front'}]}];
      for(const build of K.builds)for(const style of styles){
        const last={};
        for(let i=0;i<=plan.duration*30;i++){
          const t=i/30,state=plan.sample(t);let id=0;
          plan.draw(c,t,{drawSet(){},drawTable(){},drawObject(){},drawActor(_,o){
            const n=id++,a=state.actors[n],q={...o,outfit:'tee',build,...style,prop:null,shadow:false};
            c.save();const {hands,out}=solved(q);c.restore();
            const p=state.props[0];
            if(p.holders.includes(n)){
              const want=[p.center[0]-a.flip*p.half*Math.cos(p.angle),p.center[1]-a.flip*p.half*Math.sin(p.angle)];
              maxGrip=Math.max(maxGrip,Math.hypot(hands.R[0]-want[0],hands.R[1]-want[1]));grips++;
            }
            const m=StickSequence.pose(o);
            for(const k of ['L','R'])if(a.pose.legs[k].contact==='sole'){
              const f=out.world(out.legs[k].end),g=m.world(m.legs[k].end);maxSole=Math.max(maxSole,Math.hypot(f[0]-g[0],f[1]-g[1]));soles++;
              const down=out.lean+out.legs[k].angle;check(Math.abs(down)<1e-9,'tilted planted shoe '+down);
            }
            // Both arms look alike and trade places when a turn passes straight
            // front or back, so the pair is compared without its order.
            const d=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]),was=last[n];
            if(was)maxStep=Math.max(maxStep,Math.min(Math.max(d(hands.L,was.L),d(hands.R,was.R)),Math.max(d(hands.L,was.R),d(hands.R,was.L))));last[n]=hands;
          }});
        }
      }
      check(grips>2000&&soles>5000,'missing contacts '+grips+' '+soles);
      check(maxGrip<.01,'prop left the hand by '+maxGrip);check(maxSole<.01,'sole moved by '+maxSole);check(maxStep<130,'hand jump '+maxStep);
      // Characters with their own items still hand props over exactly.
      let castGrips=0;
      for(const character of ['bakkal','gelin','viking','muzisyen','kurye','cayci','samuray'])for(const style of [{},...styles.slice(0,2)])for(let i=0;i<=plan.duration*12;i++){
        const t=i/12,state=plan.sample(t);let id=0;
        plan.draw(c,t,{drawSet(){},drawTable(){},drawObject(){},drawActor(_,o){
          const n=id++,a=state.actors[n],p=state.props[0];if(!p.holders.includes(n))return;
          c.save();const {hands}=solved({...o,...style,character,prop:null,shadow:false});c.restore();
          const want=[p.center[0]-a.flip*p.half*Math.cos(p.angle),p.center[1]-a.flip*p.half*Math.sin(p.angle)];
          const miss=Math.hypot(hands.R[0]-want[0],hands.R[1]-want[1]);check(miss<.01,character+' lost the prop by '+miss);castGrips++;
        }});
      }
      check(castGrips>100,'missing cast contacts '+castGrips);
      // No hat, veil, mask or held item may hide the acting: calm and shock
      // must look clearly different on every character, in front and profile.
      let quietest=1e9;
      const pixels=o=>{shot(o);return c.getImageData(0,0,220,220).data};
      for(const character of K.characters)for(const view of ['front','side']){
        const [p,q]=['calm','surprised'].map(expression=>pixels({character,view,expression,held:K.resolve({character}).held}));let n=0;
        for(let i=0;i<p.length;i+=4)if(Math.abs(p[i]-q[i])+Math.abs(p[i+1]-q[i+1])+Math.abs(p[i+2]-q[i+2])>90)n++;
        check(n>50,'hidden face '+character+' '+view+' '+n);quietest=Math.min(quietest,n);
      }
      // 4. Walks against the flip: a shoe turned round still rolls on a fixed
      //    heel or toe and never enters the floor.
      const back=StickScene.compile({actors:[{x:0}],actions:[{action:'walk',to:-1100}]});
      let maxSlide=0,maxSink=0,pivots=0;const pins={};
      const TOE=[52.5,20],HEEL=[-27.5,20];
      for(let i=0;i<=back.duration*120;i++){
        const a=back.sample(i/120).actors[0],out=drawStick(c,{x:a.x,y:0,s:1000,flip:1,t:i/120,view:{view:'side',heading:-1},hair:'short',shadow:false,sequence:'sceneActor',physics:{pose:a.pose}});
        for(const k of ['L','R']){
          const l=out.legs[k],e=out.world(l.end),r=out.lean+l.angle;
          const at=([u,v])=>[e[0]-(u*Math.cos(r)-v*Math.sin(r)),e[1]+u*Math.sin(r)+v*Math.cos(r)],T=at(TOE),H=at(HEEL);
          maxSink=Math.max(maxSink,T[1],H[1]);
          const kind=a.pose.legs[k].contact==='sole'?'sole':a.pose.legs[k].contact?(r>0?'toe':'heel'):null,q=kind==='heel'?H:T;
          if(kind&&pins[k]?.kind===kind){maxSlide=Math.max(maxSlide,Math.hypot(q[0]-pins[k].q[0],q[1]-pins[k].q[1]));pivots++}
          pins[k]=kind?{kind,q}:null;
        }
      }
      check(pivots>150,'missing reversed contacts '+pivots);check(maxSlide<.01,'reversed foot slides '+maxSlide);check(maxSink<.01,'reversed foot sinks '+maxSink);
      // 5. Ordinary gaits keep their planted feet in profile.
      let maxGait=0;
      for(const gait of ['walk','run'])for(const build of K.builds)for(let i=0;i<120;i++){
        const o={x:0,y:0,s:1000,flip:1,gait,t:i/60,outfit:'tee',build,shadow:false},f=drawStick(c,o),p=drawStick(c,{...o,view:'side'});
        for(const k of ['L','R']){const a=f.world(f.legs[k].end),b=p.world(p.legs[k].end);maxGait=Math.max(maxGait,Math.hypot(a[0]-b[0],a[1]-b[1]))}
      }
      check(maxGait<.01,'profile gait moved a foot '+maxGait);
      // Hand targets of the plain rig stay exact as well.
      let maxHand=0;
      for(const view of ['side','back'])for(const target of [[640,620],[660,760],[600,700]]){
        let got;drawDirectedStick(c,{x:540,y:1000,s:600,t:.3,outfit:'suit',view,hands:{R:{x:target[0],y:target[1]}},hand(ctx,k,e){if(k!=='R')return;const m=ctx.getTransform();got=[m.a*e[0]+m.c*e[1]+m.e,m.b*e[0]+m.d*e[1]+m.f]}});
        maxHand=Math.max(maxHand,Math.hypot(got[0]-target[0],got[1]-target[1]));
      }
      check(maxHand<.01,'hand target missed by '+maxHand);
      // 6. Angles are continuous, also when a turn interrupts another one.
      const o={views:[{at:.1,view:'side'},{at:.25,view:'back'},{at:.7,view:'side',heading:-1},{at:1.2,view:'front'},{at:1.6,view:'side'},{at:2.2,view:'side',heading:-1}]};
      let prev,maxTurn=0;for(let i=0;i<=600;i++){const a=V.angles({...o,t:i/200});for(const k of ['head','body']){if(prev){const d=Math.abs(((a[k]-prev[k]+540)%360+360)%360-180);maxTurn=Math.max(maxTurn,d)}}prev=a}
      check(maxTurn<8,'turn jumps '+maxTurn);
      check(Math.abs(prev.body+90)<1e-6&&Math.abs(prev.head+90)<1e-6,'turn did not finish');
      return {castGrips,quietest,...counts,grips,maxGrip,soles,maxSole,maxStep,pivots,maxSlide,maxSink,maxGait,maxHand,maxTurn};
    });
    assert.deepEqual(errors,[]);console.log(report);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
