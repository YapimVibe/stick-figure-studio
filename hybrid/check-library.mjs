import {bundle} from '@remotion/bundler';
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';
import {mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {compileEpisode,loadCatalog} from '../scripts/lib/bolum/compiler.mjs';
import Legacy from './src/generated/legacy.mjs';

const c=loadCatalog();
const actors=[...c.humans,...c.objects,...c.creatures];
const motions=[...c.gagMotions,...c.interactions];
const out=path.resolve('out/library');
mkdirSync(out,{recursive:true});
const extras=actors.slice(motions.length);
const partners=new Map();
for(const motion of [...c.pairInteractions,...c.gagMotions.filter(m=>!c.travellingGags.includes(m))]){
  if(extras.length)partners.set(motion,extras.shift());
}
const cases=motions.map((motion,i)=>{
  const gag=c.gagMotions.includes(motion);
  const pair=partners.has(motion)||c.pairInteractions.includes(motion);
  const cast=[{x:pair?-460:0,style:{character:actors[i%actors.length]}}];
  if(pair)cast.push({x:460,facing:-1,style:{character:partners.get(motion)??actors[0]}});
  const duration=gag?Legacy.GagMotions.duration(motion):3;
  const action={action:gag?'gag':'interaction',actor:0,motion};
  if(!gag&&pair)action.to=1;
  const location=c.locations[i%c.locations.length];
  const props=compileEpisode({resolution:'720p',location,cast,beats:[{duration,camera:{type:pair?'two-shot':'medium'},actions:[action]}]});
  const frames=Legacy.StickScene.compile(props.plan).frames;
  const frame=Math.floor((gag?Legacy.GagMotions.peak(motion):.5)*(frames-1));
  return {motion,location,cast,frame,props};
});
writeFileSync(path.join(out,'cases.json'),JSON.stringify(cases,null,2));
const serveUrl=await bundle({entryPoint:path.resolve('src/hybrid/index.tsx')});
const chromiumOptions={gl:process.env.HYBRID_GL??'angle-egl'};
const puppeteerInstance=await openBrowser('chrome',{chromiumOptions});
try {
  const common={serveUrl,puppeteerInstance,chromiumOptions,isProduction:false};
  const composition=await selectComposition({...common,id:'HybridDelivery',inputProps:cases[0].props});
  for(const {motion,frame,props} of cases){
    if(process.argv.length>2&&!process.argv.slice(2).includes(motion))continue;
    const output=path.join(out,motion+'.png');
    await renderStill({...common,composition:{...composition,props,durationInFrames:Math.round(props.plan.duration*30)},inputProps:props,frame,output});
    // A detached light rig used to leave most of the daytime set black.
    const pixels=execFileSync('ffmpeg',['-v','error','-i',output,'-vf','scale=90:160','-pix_fmt','gray','-f','rawvideo','-']);
    if(pixels.filter(v=>v<12).length>pixels.length*.55)throw Error(motion+' has a dark background in '+props.location);
    console.log(motion,frame);
  }
} finally {await puppeteerInstance.close({silent:true});}
