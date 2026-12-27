// Contact sheets for StickInteractions: one row per clip, six frames each.
//   node skills/stick-figure/engine/tools/interaction-sheet.cjs [out.png] [options] [clip ...]
//   --blind          no names, to test whether a strip explains itself
//   --even           evenly spaced frames instead of the acting beats
//   --frames N       frames per row (default 6)
//   --cell WxH       cell size (default 330x300)
//   --cast a,b       wardrobe names, --gap N distance between the marks
// Every cell uses one uniform scale per clip, found from the drawn pixels, so
// figures keep their proportions and fill the frame.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../../..');
const {openEngine}=require(path.join(root,'Stick-Figure-Director-Rig/kontakt.cjs'));
const args=process.argv.slice(2),flag=n=>{const i=args.indexOf('--'+n);if(i<0)return false;args.splice(i,1);return true};
const value=(n,d)=>{const i=args.indexOf('--'+n);if(i<0)return d;return args.splice(i,2)[1]};
const blind=flag('blind'),even=flag('even'),frames=+value('frames',6),[w,h]=value('cell','330x300').split('x').map(Number),cast=value('cast','').split(',').filter(Boolean),gap=+value('gap',760);
const file=path.resolve(args[0]?.endsWith('.png')?args.shift():path.join(root,'docs/gece/etkilesim/kontakt.png'));
(async()=>{
  fs.mkdirSync(path.dirname(file),{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try{
    const page=await openEngine(browser);
    const data=await page.evaluate(({names,blind,even,frames,w,h,cast,gap})=>{
      const list=names.length?names.map(StickInteractions.resolve):StickInteractions.names;
      const PAIRS=[['teyze','genc'],['patron','memur'],['ciftci','ogrenci'],['nine','doktor'],['kral','romali'],['teyze','baba']],SOLO=['genc','memur','kiz','sef','pijamali','ogrenci','patron'];
      const off=document.createElement('canvas'),o=off.getContext('2d',{willReadFrequently:true}),none=()=>{},Z=.25,X0=-1700,W=5000,TOP=-1900,H=2100;
      const paint=(scene,t,z,tx,ty,cw,ch)=>{
        off.width=cw;off.height=ch;const k=scene.camera(t);o.setTransform(z,0,0,z,tx,ty);
        o.translate(k.cx,k.cy);o.scale(1/k.z,1/k.z);o.translate(-540,-960);
        scene.draw(o,t,{drawSet:none,drawTable:none,drawActor:drawDirectedStick});o.setTransform(1,0,0,1,0,0);
      };
      const bounds=()=>{
        const {width:a,height:b}=off,d=o.getImageData(0,0,a,b).data;let l=a,r=0,t=b,m=0;
        for(let y=0;y<b;y++)for(let x=0;x<a;x++)if(d[(y*a+x)*4+3]>90){if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>m)m=y}
        return {l:l/Z+X0,r:r/Z+X0,t:t/Z+TOP,b:m/Z+TOP};
      };
      const side=blind?0:150,v=document.querySelector('#sheet');c=v.getContext('2d'),info=[],rows=[];
      list.forEach(name=>{
        const solo=StickInteractions.solo(name),i=StickInteractions.names.indexOf(name);
        const who=cast.length?cast:solo?[SOLO[i%SOLO.length]]:PAIRS[i%PAIRS.length];
        const scene=StickScene.compile({actors:solo?[{x:0,style:{character:who[0]}}]:[{x:0,style:{character:who[0]}},{x:gap,flip:-1,style:{character:who[1]??who[0]}}],actions:[{id:'i',action:'interaction',motion:name,to:solo?undefined:1}]});
        const q=n=>scene.cues['i.'+n],n=scene.duration;
        const beats=even||frames!==6?Array.from({length:frames},(_,j)=>n*(j+.5)/frames):[q('anticipation')*.55,q('anticipation'),q('impact')+.03,q('impact')+.62*(q('reaction')-q('impact')),q('reaction')+.12,q('reaction')+.55*(q('settle')-q('reaction'))];
        const boxes=beats.map(t=>{paint(scene,t,Z,-X0*Z,-TOP*Z,W*Z,H*Z);return bounds()});
        const wide=Math.max(...boxes.map(b=>b.r-b.l)),top=Math.min(...boxes.map(b=>b.t)),low=Math.max(...boxes.map(b=>b.b));
        const z=Math.min((w-22)/wide,(h-24)/(low-top));
        rows.push({name,scene,n,beats,boxes,z,low,h:Math.ceil((low-top)*z+24)});
        info.push(name+' '+Math.round(wide)+'x'+Math.round(low-top)+' z='+z.toFixed(3)+' x '+Math.round(Math.min(...boxes.map(b=>b.l)))+'..'+Math.round(Math.max(...boxes.map(b=>b.r)))+' top '+Math.round(top));
      });
      v.width=side+frames*w;v.height=rows.reduce((a,r)=>a+r.h,0);c.fillStyle='#fffaf0';c.fillRect(0,0,v.width,v.height);
      let y=0;
      rows.forEach(({name,scene,n,beats,boxes,z,low,h},row)=>{
        boxes.forEach((b,j)=>{
          const x=side+j*w;c.save();c.beginPath();c.rect(x+2,y+2,w-4,h-4);c.clip();
          c.fillStyle=['#f6dfa8','#cfe6df','#f3cfc2','#d6dcf2'][row%4];c.fillRect(x,y,w,h);
          const floor=h-12-low*z,mid=(b.l+b.r)/2;c.fillStyle='rgba(90,50,30,.16)';c.fillRect(x,y+floor-6*z,w,h);
          paint(scene,beats[j],z,w/2-mid*z,floor,w,h);c.drawImage(off,x,y);c.restore();
        });
        if(!blind){c.fillStyle='#221c22';c.font='700 19px sans-serif';c.fillText(name,8,y+h/2-6);c.font='15px sans-serif';c.fillText(n.toFixed(2)+' s',8,y+h/2+18)}
        y+=h;
      });
      return {png:v.toDataURL('image/png'),info};
    },{names:args,blind,even,frames,w,h,cast,gap});
    fs.writeFileSync(file,Buffer.from(data.png.split(',')[1],'base64'));
    console.log(data.info.join('\n'));console.log(file);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
