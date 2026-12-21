// NODE_PATH=$KIT/node_modules node tools/check-locomotion.cjs
// Trace the actual Canvas path, including scale and reflection, before rasterization.
const {chromium} = require('playwright');
const path = require('node:path');
const web = path.resolve(__dirname,'../template/web');
(async () => {
  const browser = await chromium.launch(process.env.CHROME ? {executablePath:process.env.CHROME} : {});
  try {
    const page = await browser.newPage();
    for (const file of ['lib.js','locomotion.js','chars.js']) {
      await page.addScriptTag({path:path.join(web,file)});
    }
    const report = await page.evaluate(() => {
      function check(valid,reason) {if (!valid) throw Error(reason)}
      function distance([x,y],[a,b]) {return Math.hypot(x-a,y-b)}
      const ctx = document.createElement('canvas').getContext('2d');
      let paths, current;
      for (const op of ['moveTo','lineTo']) {
        const actual = ctx[op].bind(ctx);
        ctx[op] = (x,y) => {
          if (op==='moveTo') {current=[];paths.push(current)}
          const p=ctx.getTransform().transformPoint({x,y});
          current.push([p.x,p.y]);
          actual(x,y);
        };
      }
      function sample(o) {
        paths=[];
        const m=drawStick(ctx,{...o,hat:'none',sil:'#000',shadow:false});
        check(paths.length===6,'Unexpected number of limb and shoe paths');
        return {m,legs:[paths[0],paths[2]],soles:[paths[1],paths[3]],arms:paths.slice(4)};
      }
      const results=[];
      for (const gait of ['walk','run']) for (const flip of [1,-1]) {
        const n=2000,s=800,x=320,y=975,hz=gait==='walk'?.96:1.48;
        const o={x,y,s,flip,gait,pace:1.08};
        let slip=0,bone=0,flight=0,both=0,maxStep=0,opposite=0;
        const locks=[{},{}];
        let prev;
        for (let f=0;f<n;f++) {
          o.t=(f/n-.25)/(hz*o.pace);
          const frame=sample(o),{m,legs,arms,soles}=frame;
          if (prev) for(let j=0;j<2;j++) for(const part of ['legs','arms','soles'])
            for(let k=0;k<3;k++) maxStep=Math.max(maxStep,distance(frame[part][j][k],prev[part][j][k]));
          prev=frame;
          const hands=arms.map(([a,,b])=>b[0]-a[0]);
          if(hands[0]*hands[1]<0) opposite++;
          const contacts=[m.legs.L.contact,m.legs.R.contact];
          if (contacts.every(Boolean)) both++;
          if (!contacts.some(Boolean)) flight++;
          for (let j=0;j<2;j++) {
            const k=j===0?'L':'R';
            for(const [chain,model,len,sign] of [[legs[j],m.legs[k],[124,124],-1],[arms[j],m.arms[k],[112,104],1]]) {
              const [a,b,c]=chain;
              for(const [idx,key] of ['root','joint','end'].entries())
                check(distance(chain[idx],m.world(model[key]))<.001,'Drawing differs from pose');
              bone=Math.max(bone,Math.abs(distance(a,b)-len[0]),Math.abs(distance(b,c)-len[1]));
              check(sign*flip*((c[0]-a[0])*(b[1]-a[1])-(c[1]-a[1])*(b[0]-a[0]))>0,'Joint reversal');
            }
            const contact=contacts[j];
            for (const [id,point] of [['heel',soles[j][0]],['toe',soles[j][1]]]) {
              check(point[1]<=y+.001,'Shoe penetrates floor');
              if (contact==='sole'||contact===id) {
                locks[j][id]??=[point[0],y];
                slip=Math.max(slip,distance(locks[j][id],point));
              } else delete locks[j][id];
            }
          }
        }
        check(bone<.001 && slip<.001,'Length or contact drift');
        check(maxStep<2.5 && opposite/n>.75,'Discontinuous motion or arms swinging together');
        check(gait==='walk' ? flight===0 && both/n>.19 && both/n<.21 :
              both===0 && flight/n>.32 && flight/n<.34,'Bad support timing');
        const first=sample(o);
        const hand=first.m.world(first.m.arms.R.end);
        const target={R:{x:hand[0],y:hand[1]}};
        check(distance(sample({...o,hands:target}).arms[1][2],hand)<.001,'Lost wrist target');
        let rejected=false;
        try {sample({...o,hands:{R:{x:1e6,y:0}}})} catch(e) {rejected=e instanceof RangeError}
        check(rejected,'Impossible wrist accepted');
        sample({...o,t:-.1});
        check(JSON.stringify(first.arms)===JSON.stringify(sample(o).arms),'Pose depends on playback order');
        results.push({gait,flip,n,slip,bone,maxStep,flight:flight/n,both:both/n,opposite:opposite/n});
      }
      return results;
    });
    console.table(report);
  } finally {
    await browser.close();
  }
})().catch(err=>{console.error(err);process.exitCode=1});
