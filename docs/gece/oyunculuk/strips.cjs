// Frame strips for the idle acting layer.
//   flock /tmp/sfs-render.lock node docs/gece/oyunculuk/strips.cjs [round]
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'../../..');
const out=path.join(root,'docs/gece/oyunculuk');
const round=process.argv[2]??'1';
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try{
    const page=await browser.newPage({viewport:{width:1400,height:900},offline:true});
    page.on('pageerror',e=>{throw e});
    await page.goto(pathToFileURL(path.join(root,'skills/stick-figure/engine/template/web/index.html')).href+'?render=1');
    await page.addScriptTag({path:path.join(root,'Stick-Figure-Director-Rig/director-rig.js')});
    const shots=await page.evaluate(()=>{
      const scenes={
        idle:StickScene.compile({actors:[
          {x:-260,style:{character:'teyze',mood:'supheli'}},
          {x:300,flip:-1,style:{character:'kral',mood:'gurur'}}
        ],actions:[{action:'wait',duration:3.6}]}),
        talk:StickScene.compile({actors:[
          {x:-280,style:{character:'memur',mood:'endise'}},
          {x:320,flip:-1,style:{character:'sarjAleti',mood:'kizgin'}}
        ],actions:[{action:'wait',duration:.25},{action:'explain',text:'Bu kablo yine ısınıyor, bak.',duration:2.2},{action:'wait',duration:.7}]}),
        creatures:StickScene.compile({actors:[
          {x:-300,style:{character:'kedi',mood:'sinsi'}},
          {x:340,flip:-1,style:{character:'hayalet',mood:'uykulu'}}
        ],actions:[{action:'wait',duration:.2},{actor:1,action:'explain',text:'Yatağın altı benim ofisim.',duration:2},{action:'wait',duration:.6}]}),
        hold:StickScene.compile({actors:[
          {x:0,style:{character:'genc'}},{x:700,flip:-1,style:{character:'telefon'}}
        ],props:[{id:'p',item:'letter',actor:0}],actions:[{action:'wait',duration:1.2},{action:'give',to:1},{action:'wait',duration:1}]}),
        off:StickScene.compile({actors:[
          {x:-260,style:{character:'teyze',alive:false}},
          {x:300,flip:-1,style:{character:'kral',alive:false}}
        ],actions:[{action:'wait',duration:3.6}]})
      };
      function strip(plan,times,w=280,h=500){
        const v=document.createElement('canvas');v.width=w*times.length;v.height=h;
        const c=v.getContext('2d');c.fillStyle='#efe2c4';c.fillRect(0,0,v.width,v.height);
        times.forEach((t,i)=>{
          c.save();c.beginPath();c.rect(i*w+3,3,w-6,h-6);c.clip();
          const cam=plan.camera(t);
          // Keep heads and feet: undo the plan camera, then frame the cast.
          const xs=plan.sample(t).actors.map(a=>a.x),mid=(Math.min(...xs)+Math.max(...xs))/2;
          const span=Math.max(720,Math.max(...xs)-Math.min(...xs)+520);
          c.translate(i*w+w/2,h-22);c.scale(w/span,w/span);c.translate(-mid,8);
          c.translate(cam.cx,cam.cy);c.scale(1/cam.z,1/cam.z);c.translate(-540,-960);
          plan.draw(c,t,{drawActor:drawDirectedStick});
          c.restore();
          c.fillStyle='#3a2a18';c.font='16px sans-serif';c.fillText(t.toFixed(2)+'s',i*w+10,h-10);
        });
        return v.toDataURL('image/jpeg',.88);
      }
      const times=n=>Array.from({length:8},(_,i)=>n*(i+.15)/8);
      return {
        idle:strip(scenes.idle,times(scenes.idle.duration)),
        talk:strip(scenes.talk,times(scenes.talk.duration)),
        creatures:strip(scenes.creatures,times(scenes.creatures.duration)),
        hold:strip(scenes.hold,[.2,.6,1.1,1.5,1.9,2.3,2.8,3.3]),
        off:strip(scenes.off,times(scenes.off.duration))
      };
    });
    for(const [name,data] of Object.entries(shots)){
      const file=path.join(out,`tur${round}-${name}.jpg`);
      fs.writeFileSync(file,Buffer.from(data.split(',')[1],'base64'));
      console.log(file);
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
