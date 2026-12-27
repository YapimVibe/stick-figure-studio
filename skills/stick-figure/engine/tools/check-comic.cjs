// Comic faces, props and floor-safe dressed gags.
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
    const report=await page.evaluate(()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      const E=StickExpressions,P=StickComicProps,F=StickComicFx;
      for(const name of ['sad','worry','disappointment','relief','exertion','focus','calm','excitement'])
        check(E.has(name),'face '+name);
      check(E.resolve('xyzzy')==='calm','unknown mood');
      E.sample(0,[{at:0,pose:'xyzzy'}],{rest:'nope'});
      const canvas=document.createElement('canvas');canvas.width=canvas.height=240;
      const c=canvas.getContext('2d',{willReadFrequently:true});
      const shot=n=>{c.clearRect(0,0,240,240);drawStick(c,{hair:'short',outfit:'tee',expression:n,x:120,y:220,s:200,shadow:false,t:.3});return canvas.toDataURL()};
      const faces=['calm','focus','sad','worry','disappointment','relief','exertion','excitement','happy','scared'];
      check(new Set(faces.map(shot)).size===faces.length,'duplicate comic faces');
      for(const id of ['map','bell','medal','radio','headphones','armchair','hammer','binoculars','blanket','oilcan','kask','shelf']){
        check(P.ids.includes(id),'prop '+id);
        c.clearRect(0,0,240,240);P.draw(c,id,{x:120,y:160,s:1.1,shadow:false});
        const d=c.getImageData(0,0,240,240).data;let ink=0;for(let i=3;i<d.length;i+=4)if(d[i]>20)ink++;
        check(ink>80,'empty prop '+id);
      }
      c.clearRect(0,0,240,240);F.fire(c,{x:120,y:180,s:1.2,t:.2});
      let fire=0;const fd=c.getImageData(0,0,240,240).data;for(let i=3;i<fd.length;i+=4)if(fd[i]>20)fire++;
      check(fire>40,'empty fire');
      const probe=document.createElement('canvas');probe.width=420;probe.height=320;
      const pc=probe.getContext('2d',{willReadFrequently:true});
      let worst=0,worstTag='';
      for(const g of ['laughFall','slipFall','faint','beg','sobbing'])
        for(const ch of ['teyze','sef','ciftci','kiz','kral','pijamali']){
          const plan=StickScene.compile({actors:[{x:0,style:{character:ch}}],actions:[{action:'gag',motion:g}]});
          const t=plan.duration*GagMotions.peak(g),s=plan.sample(t),a=s.actors[0],p=a.pose;
          pc.setTransform(1,0,0,1,0,0);pc.clearRect(0,0,420,320);
          const floor=280,scale=.22,mid=a.x+a.flip*(p.hip[0]+232*Math.sin(p.lean));
          pc.translate(210-mid*scale,floor);pc.scale(scale,scale);
          drawStick(pc,{...a.style,x:a.x,y:0,s:1000,t:s.source,sequence:'sceneActor',physics:{pose:p},shadow:false});
          pc.setTransform(1,0,0,1,0,0);
          const pix=pc.getImageData(0,floor+4,420,36).data;let n=0;for(let i=3;i<pix.length;i+=4)if(pix[i]>40)n++;
          if(n>worst){worst=n;worstTag=g+' '+ch}
        }
      check(worst<12,'costume below floor '+worstTag+' '+worst);
      const palm=StickScene.compile({actors:[{x:0}],actions:[{action:'gag',motion:'facepalm'}]});
      const pt=palm.duration*GagMotions.peak('facepalm'),pp=palm.sample(pt).actors[0].pose;
      const skull=(()=>{const [dx,dy]=pp.headShift??[0,0],y=-(320*(pp.stretch??1)+145)+dy,cs=Math.cos(pp.lean),sn=Math.sin(pp.lean);return [pp.hip[0]+cs*dx-sn*y,pp.hip[1]+sn*dx+cs*y]})();
      const hd=Math.hypot(pp.arms.R.end[0]-skull[0],pp.arms.R.end[1]-skull[1]);
      check(hd>148&&hd<215,'facepalm hand '+hd);
      return {faces:faces.length,props:P.ids.length,worst,worstTag,hd};
    });
    assert.deepEqual(errors,[]);console.log('Comic kit',report);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
