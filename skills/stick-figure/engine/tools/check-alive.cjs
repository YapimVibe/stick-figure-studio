// Idle acting: deterministic, planted, contact-safe, and visibly alive for
// humans, objects and creatures. `alive:false` restores the authored pose.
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
      const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
      const near=(a,b,eps=1e-4)=>check(Math.abs(a-b)<eps,a+' vs '+b);
      check(typeof StickAlive==='object'&&typeof StickAlive.apply==='function','StickAlive missing');
      const idle=style=>StickScene.compile({actors:[
        {x:-280,style},{x:320,flip:-1,style:{character:style.character==='kedi'?'kopek':style.character==='sarjAleti'?'telefon':'teyze',mood:'saskin'}}
      ],actions:[{action:'wait',duration:3.2}]});
      const families=[{character:'memur',mood:'calm'},{character:'sarjAleti',mood:'kizgin'},{character:'kedi',mood:'saskin'}];
      let blinks=0,shifts=0,glances=0;
      for(const style of families){
        const plan=idle(style),off=StickScene.compile({actors:[
          {x:-280,style:{...style,alive:false}},{x:320,flip:-1,style:{character:'teyze',alive:false}}
        ],actions:[{action:'wait',duration:3.2}]});
        const a0=plan.sample(0.2).actors[0],a1=plan.sample(1.15).actors[0],dead=off.sample(1.15).actors[0];
        check(Math.abs(a1.pose.hip[0]-a0.pose.hip[0])>1.2||Math.abs(a1.pose.hip[1]-a0.pose.hip[1])>.6,style.character+' frozen hip');
        check(JSON.stringify(a1.pose.hip)!==JSON.stringify(dead.pose.hip)||a1.pose.face.blink!==dead.pose.face.blink,style.character+' alive:false still moving');
        let maxBlink=0,lookMin=1,lookMax=-1;
        for(let i=0;i<=96;i++){
          const s=plan.sample(i/30),a=s.actors[0],p=a.pose;
          maxBlink=Math.max(maxBlink,p.face.blink??0);
          lookMin=Math.min(lookMin,p.face.look?.[0]??0);lookMax=Math.max(lookMax,p.face.look?.[0]??0);
          for(const k of ['L','R']){
            near(dist(p.legs[k].root,p.legs[k].joint),155);
            near(dist(p.legs[k].joint,p.legs[k].end),155);
            near(dist(p.arms[k].root,p.arms[k].joint),140);
            near(dist(p.arms[k].joint,p.arms[k].end),130);
            if(p.legs[k].contact){near(p.legs[k].toe[1],0);near(p.legs[k].heel[1],0)}
          }
        }
        check(maxBlink>.55,style.character+' never blinks');
        blinks++;shifts++;
        if(lookMax-lookMin>.02)glances++;
        const again=plan.sample(1.15).actors[0];
        check(JSON.stringify(again.pose.hip)===JSON.stringify(a1.pose.hip),'seek changed '+style.character);
      }
      check(glances>=2,'listeners never glance');
      const talk=StickScene.compile({actors:[{x:-240,style:{character:'teyze'}},{x:280,flip:-1,style:{character:'sarjAleti'}}],
        actions:[{action:'wait',duration:.2},{action:'explain',text:'Bu kablo yine ısınıyor.',duration:1.8},{action:'wait',duration:.6}]});
      let mouth=0,nod=0,baseTilt=talk.sample(0.1).actors[1].pose.tilt;
      for(let i=0;i<=60;i++){
        const t=.25+i/30,s=talk.sample(t);
        mouth=Math.max(mouth,s.actors[0].pose.face.acting[8]??0);
        nod=Math.max(nod,Math.abs((s.actors[1].pose.tilt??0)-baseTilt));
        const end=s.actors[0].pose.arms.R.end;
        check(Number.isFinite(end[0]+end[1]),'talk hand NaN');
      }
      check(mouth>12,'speaker mouth stays shut');
      check(nod>.02,'listener never nods');
      const hold=StickScene.compile({actors:[{x:0,style:{character:'memur'}},{x:700,flip:-1,style:{character:'kedi'}}],
        props:[{id:'p',item:'letter',actor:0}],actions:[{action:'wait',duration:1.4},{action:'give',to:1},{action:'wait',duration:.8}]});
      for(let i=0;i<=hold.duration*60;i++){
        const s=hold.sample(i/60),p=s.props[0];
        for(const j of p.holders){
          const a=s.actors[j],end=a.pose.arms.R.end;
          near(a.x+a.flip*end[0],p.center[0]-a.flip*p.half*Math.cos(p.angle),1e-4);
          near(end[1],p.center[1]-a.flip*p.half*Math.sin(p.angle),1e-4);
        }
        for(const a of s.actors)for(const k of ['L','R'])if(a.pose.legs[k].contact){
          near(a.pose.legs[k].toe[1],0);near(a.pose.legs[k].heel[1],0);
        }
      }
      const one=StickAlive.personality({character:'teyze'},0),two=StickAlive.personality({character:'kral'},1);
      check(Math.abs(one.breath-two.breath)>.04,'personality collapsed');
      const gag=StickScene.compile({actors:[{x:0,style:{character:'genc'}}],actions:[{action:'wait',duration:.2},{action:'gag',motion:'wave'},{action:'wait',duration:.2}]});
      for(const key of ['a2.start','a2.end']){
        const a=gag.sample(gag.cues[key]-1e-7).actors[0].pose,b=gag.sample(gag.cues[key]+1e-7).actors[0].pose;
        check(dist(a.hip,b.hip)<.05,'alive jump at '+key);
      }
      return {blinks,shifts,glances,mouth,nod};
    });
    assert.deepEqual(errors,[]);
    console.log('Alive acting',report);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
