// Compare the actual drawn paths through both cameras and operate the
// self-contained player with networking disabled.
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
const file=f=>require('node:url').pathToFileURL(path.resolve(__dirname,f)).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files']});
 try{
  const p=await b.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.context().setOffline(true);
  await p.goto(file('izle.html'));
  await p.waitForSelector('#events button',{timeout:4000});
  await p.click('#play');
  for(const [width,height] of [[1280,800],[360,824]]){
    await p.setViewportSize({width,height});
    const checks=await p.evaluate(()=>{
      const $=id=>document.getElementById(id);
      let checks=0;
      for(const [i,clip] of MoonProof.clips.entries()){
        $('scene').value=i;$('scene').dispatchEvent(new Event('change'));
        const value=$('value'),base=$('setting').value;
        for(const v of [value.min,value.max]){
          value.value=v;value.dispatchEvent(new Event('input'));
          if($('setting').value===base)throw Error('Unresponsive slider '+i);
          for(const btn of $('events').children)btn.click();
        }
        $('debug').click();$('reset').click();
        if($('setting').value!==base)throw Error('Reset '+i);
        for(const mode of ['fixedMode','filmMode']){
          $(mode).click();
          if(document.documentElement.scrollWidth>window.innerWidth)throw Error('Overflow '+i);
          for(const [j,btn] of [...$('events').children].entries()){
            btn.click();const f=clip[3][j][0];
            if(+$('scrub').value!==f)throw Error('Seek '+i+' '+f);
            $('next').click();if(+$('scrub').value!==f+1)throw Error('Next');
            $('prev').click();if(+$('scrub').value!==f)throw Error('Previous');
            checks++;
          }
        }
      }
      return checks;
    });
    console.log(width,checks,'cue checks');
  }
  await p.selectOption('#rate','.25');
  await p.click('#play');
  await p.waitForFunction(()=>+document.querySelector('#scrub').value>=106,null,{timeout:3000});
  await p.close();
  const results=[];
  for(const mode of ['sabit','sahne']){
    const q=await b.newPage();
    q.on('pageerror',e=>errors.push(e.message));
    await q.goto(file(mode+'/web/index.html'));
    const data=await q.evaluate(()=>{
      const c=document.getElementById('c').getContext('2d'),records=[];
      let points,camera;
      // Detect the stage save immediately after the outer camera transform.
      const save=c.save.bind(c),restore=c.restore.bind(c);
      let depth=0;
      c.save=()=>{
        if(depth===1)camera=c.getTransform().inverse();
        depth++;save();
      };
      c.restore=()=>{restore();depth--;if(depth<2)camera=null};
      for(const method of ['arc','lineTo','moveTo','ellipse','roundRect']){
        const fn=c[method].bind(c);
        c[method]=(x,y,...args)=>{
          if(camera){
            const p=camera.multiply(c.getTransform()).transformPoint({x,y});points.push(p.x,p.y);
          }
          fn(x,y,...args);
        };
      }
      for(let i=0;i<TOTAL_FRAMES;i++){
        points=[];renderFrame(i);
        if(depth||points.length<40)throw Error('Stage transform '+i);
        records.push(points);
      }
      return records;
    });
    assert.equal(data.length,921);results.push(data.flat());await q.close();
  }
  const [a,z]=results;assert.equal(a.length,z.length);
  let err=0;for(let i=0;i<a.length;i++)err=Math.max(err,Math.abs(a[i]-z[i]));
  console.log('Camera comparison',a.length/2,'drawing points, maximum error',err);
  assert(err<.002);assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
