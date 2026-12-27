// Face identity and the second expression set: every part has its own drawing
// in front and profile, no two characters share a face, a seed always gives
// the same face, and a face never moves a hand or a sole.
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
      const F=StickFaces,E=StickExpressions,K=StickWardrobe,canvas=document.createElement('canvas');canvas.width=canvas.height=220;
      const c=canvas.getContext('2d',{willReadFrequently:true});
      const pixels=o=>{c.clearRect(0,0,220,220);drawDirectedStick(c,{x:110,y:330,s:310,t:.5,shadow:false,...o});const m=c.getTransform();
        check(m.a===1&&m.d===1&&m.e===0&&c.globalAlpha===1&&c.globalCompositeOperation==='source-over','leaked state '+JSON.stringify(o));return canvas.toDataURL()};
      const unique=(label,list)=>{const seen=new Map();for(const o of list){const p=pixels(o),was=seen.get(p);check(!was,'duplicate '+label+': '+was+' = '+JSON.stringify(o));seen.set(p,JSON.stringify(o))}return seen.size};
      const throws=o=>{let e=null;try{pixels(o)}catch(x){e=x}c.setTransform(1,0,0,1,0,0);return e instanceof RangeError};
      const counts={};
      // 1. Every part has its own drawing. Head and ear shapes also show from behind.
      const lists={eyes:F.eyes,brows:F.brows,nose:F.noses,mouth:F.mouths,head:F.heads,ears:F.ears,marks:F.marks,iris:F.irises};
      for(const [k,names] of Object.entries(lists)){
        for(const view of ['front','side'])counts[k+' '+view]=unique(k+' '+view,names.map(v=>({face:{[k]:v},view,mood:k==='mouth'?'happy':'calm'})));
        for(const [a,b] of Object.entries(F.alias[k]))check(pixels({face:{[k]:a}})===pixels({face:{[k]:b}}),'alias '+k+' '+a);
      }
      unique('head back',F.heads.map(head=>({face:{head},view:'back'})));
      check(pixels({face:{iris:'#12ab90'}})!==pixels({face:{iris:'blue'}}),'hex iris');
      // 2. Ready-made faces: distinct without clothes, with clothes and in profile.
      for(const view of ['front','side'])counts['presets '+view]=unique('presets '+view,F.presets.map(preset=>({face:{preset},view})));
      for(const n of K.characters)check(F.presets.includes(n),'character without its own face '+n);
      const shape=F.presets.map(p=>{const q=F.preset(p);return JSON.stringify([q.head,[q.eyes].flat(),q.nose])});
      check(new Set(shape).size===shape.length,'two presets share head, eyes and nose');
      // 3. Overrides: explicit choices beat the preset, klasik is the old face.
      check(pixels({character:'memur',face:{mouth:'gold'},mood:'happy'})!==pixels({character:'memur',mood:'happy'}),'override ignored');
      check(pixels({hair:'short',face:{preset:'klasik'}})===pixels({hair:'short'}),'klasik differs from the plain face');
      check(pixels({hair:'short',nose:'long',face:{head:'round'}})!==pixels({hair:'short',face:{head:'round'}}),'nose option lost');
      // The two words drawFace always used stay expressions.
      const old={face:{eyes:'wide',mouth:'o'}};check(pixels(old)===pixels({...old,face:{...old.face}})&&!F.wants(old),'legacy face taken for identity');
      // 4. Seeds: repeatable, order-free and varied.
      const seeds=Array.from({length:60},(_,i)=>i+1),first=seeds.map(seed=>JSON.stringify(F.random(seed)));
      check([...seeds].reverse().every(s=>JSON.stringify(F.random(s))===first[s-1]),'seed changed its face');
      check(new Set(first).size===60,'seeds repeat');counts.seeds=unique('seeds',seeds.map(seed=>({face:{seed}})));
      check(JSON.stringify(F.random('ayse'))===JSON.stringify(F.random('ayse')),'text seed');
      const r=F.random(3);r.head='changed';check(F.random(3).head!=='changed','shared seed object');
      // 5. Mistyped names are reported, never drawn as something else.
      for(const k of Object.keys(lists))check(throws({face:{[k]:'yokboyle'}}),'accepted bad '+k);
      check(throws({face:{preset:'yokboyle'}}),'accepted bad preset');
      // 6. New expressions: names, aliases, own drawings front and side, on a
      //    plain face and on strong identities.
      const fresh=E.names.slice(E.names.indexOf('sideEye'),E.names.indexOf('speechless')+1);
      check(fresh.length>=25,'too few expressions '+fresh.length);counts.expressions=fresh.length;
      for(const n of fresh)check(Object.values(E.alias).includes(n),'no Turkish name for '+n);
      for(const [a,b] of Object.entries(E.alias))check(E.has(a)&&E.values(a).every((v,i)=>v===E.values(b)[i]),'expression alias '+a);
      for(const view of ['front','side'])for(const face of [undefined,{preset:'lejyoner'},{preset:'teyze'},{preset:'profesor'}])
        unique('expressions '+view+' '+(face?.preset??''),E.names.map(expression=>({hair:'short',expression,view,...face&&{face}})));
      // 7. Expression changes stay smooth on an identity with drawn parts.
      const cues=fresh.slice(0,12).map((pose,i)=>({at:i*.5,pose}));let maxStep=0,prev;
      for(let i=0;i<=360;i++){const v=E.sample(i/60,cues).acting;if(prev)for(const j of [0,1,3,6,7,8])maxStep=Math.max(maxStep,Math.abs(v[j]-prev[j]));prev=v}
      check(maxStep<24,'face jump '+maxStep);
      // 8. The face never moves the body: same hands, soles and scene props.
      const joints=o=>{const out={};const probe=(x,k,e)=>{const m=x.getTransform();out[k]=[m.a*e[0]+m.c*e[1]+m.e,m.b*e[0]+m.d*e[1]+m.f]};const R=drawStick(c,{x:110,y:205,s:190,outfit:'tee',shadow:false,...o,hand:probe});if(o.gait)for(const k of ['L','R'])out['f'+k]=R.world(R.legs[k].end);check(out.L&&out.R,'no hands reported');return JSON.stringify(out)};
      for(const gait of [undefined,'walk','run'])for(const view of ['front','side','back']){const plain=joints({gait,view,t:.4});for(const head of F.heads)check(joints({gait,view,t:.4,face:{head}})===plain,'head shape moved the body '+head)}
      const plan=StickScene.compile({actors:[{x:-300,style:{character:'memur',face:{mouth:'altin'}}},{x:300,flip:-1,style:{face:{seed:9},hair:'bob',outfit:'tee'}}],
        actions:[{parallel:[{action:'explain',expression:'sahtegulus'},{actor:1,action:'wait',expression:'supheli'}]},{action:'shrug',expression:'masum'}]});
      const wide=document.createElement('canvas');wide.width=640;wide.height=360;const w=wide.getContext('2d');const frames=new Set();
      for(let i=0;i<8;i++){w.setTransform(1,0,0,1,0,0);w.clearRect(0,0,640,360);w.scale(1/3,1/3);w.save();plan.draw(w,plan.duration*i/8,{drawActor:drawDirectedStick});w.restore();frames.add(wide.toDataURL())}
      check(frames.size===8,'scene faces frozen');
      return {...counts,maxStep};
    });
    assert.deepEqual(errors,[]);console.log(report);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
