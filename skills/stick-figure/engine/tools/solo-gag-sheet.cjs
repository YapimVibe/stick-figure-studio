// Contact sheets for the staged solo gags in GagMotions: one row per clip.
//   node skills/stick-figure/engine/tools/solo-gag-sheet.cjs out.jpg [options] [clip ...]
//   --blind          no names, to test whether a strip explains itself
//   --shape          faceless black silhouettes of actor and props
//   --hit            one cell per clip, at its most readable moment
//   --even           evenly spaced frames instead of the acting beats
//   --frames N       frames per row (default 6), --cell WxH (default 300x290)
//   --cast a,b       wardrobe, object or creature names, dealt out in turn
//   --rows N         clips side by side in N rows (default: all in one column)
// Prints the space every clip really uses, for `room` and `top`.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../../..');
const {openEngine}=require(path.join(root,'Stick-Figure-Director-Rig/kontakt.cjs'));
const args=process.argv.slice(2),flag=n=>{const i=args.indexOf('--'+n);if(i<0)return false;args.splice(i,1);return true};
const value=(n,d)=>{const i=args.indexOf('--'+n);if(i<0)return d;return args.splice(i,2)[1]};
const blind=flag('blind'),shape=flag('shape'),even=flag('even'),hit=flag('hit'),frames=hit?1:+value('frames',6),[w,h]=value('cell','300x290').split('x').map(Number),cast=value('cast','').split(',').filter(Boolean),lines=+value('rows',0);
const file=path.resolve(/\.jpe?g$/.test(args[0]??'')?args.shift():path.join(root,'docs/gece/hareket3/kontakt.jpg'));
(async()=>{
  fs.mkdirSync(path.dirname(file),{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try{
    const page=await openEngine(browser);
    const data=await page.evaluate(({names,blind,shape,even,hit,frames,w,h,cast,lines})=>{
      const G=GagMotions,staged=G.names.filter(n=>!G.acted.includes(n)),list=names.length?names:staged;
      const WHO=cast.length?cast:['genc','memur','kiz','sef','pijamali','ogrenci','patron','teyze','ciftci','nine','kral','doktor'];
      const off=document.createElement('canvas'),o=off.getContext('2d',{willReadFrequently:true}),none=()=>{},Z=.22,X0=-2300,W=4600,TOP=-2000,H=2200;
      const paint=(scene,t,z,tx,ty,cw,ch)=>{
        off.width=cw;off.height=ch;const k=scene.camera(t);o.setTransform(z,0,0,z,tx,ty);
        o.translate(k.cx,k.cy);o.scale(1/k.z,1/k.z);o.translate(-540,-960);
        scene.draw(o,t,{drawSet:none,drawTable:none,drawActor:(c,q)=>drawDirectedStick(c,{...q,shadow:!shape&&q.shadow})});o.setTransform(1,0,0,1,0,0);
        if(shape){o.globalCompositeOperation='source-in';o.fillStyle='#161216';o.fillRect(0,0,cw,ch);o.globalCompositeOperation='source-over'}
      };
      const bounds=()=>{
        const {width:a,height:b}=off,d=o.getImageData(0,0,a,b).data;let l=a,r=0,t=b,m=0;
        for(let y=0;y<b;y++)for(let x=0;x<a;x++)if(d[(y*a+x)*4+3]>90){if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>m)m=y}
        return {l:l/Z+X0,r:r/Z+X0,t:t/Z+TOP,b:m/Z+TOP};
      };
      const info=[],rows=list.map((name,i)=>{
        const who=WHO[i%WHO.length],scene=StickScene.compile({actors:[{x:0,style:{character:who}}],actions:[{id:'g',action:'gag',motion:name}]});
        const n=scene.duration,q=k=>scene.cues['g.'+k]??n*G.peak(name);
        const beats=hit?[n*G.peak(name)]:even||frames!==6?Array.from({length:frames},(_,j)=>n*(j+.5)/frames):[q('anticipation')*.55,q('anticipation'),q('hit')+.05,lerp(q('hit'),q('reaction'),.6),q('reaction')+.1,lerp(q('reaction'),q('settle'),.6)];
        const boxes=beats.map(t=>{paint(scene,t,Z,-X0*Z,-TOP*Z,W*Z,H*Z);return bounds()});
        const wide=Math.max(...boxes.map(b=>b.r-b.l)),top=Math.min(...boxes.map(b=>b.t)),low=Math.max(...boxes.map(b=>b.b)),z=Math.min((w-18)/wide,(h-24)/(low-top));
        let L=0,R=0,T=0;for(let j=0;j<=40;j++){paint(scene,n*j/40,Z,-X0*Z,-TOP*Z,W*Z,H*Z);const b=bounds();L=Math.min(L,b.l);R=Math.max(R,b.r);T=Math.min(T,b.t)}
        info.push(name+' '+who+' x '+Math.round(L)+'..'+Math.round(R)+' top '+Math.round(T));
        return {name,who,scene,n,beats,boxes,z,low};
      });
      const across=lines?Math.ceil(rows.length/lines):1,deep=Math.ceil(rows.length/across),side=blind||hit?0:130,strip=side+frames*w,v=document.querySelector('#sheet'),c=v.getContext('2d');
      v.width=across*strip;v.height=deep*h;c.fillStyle='#fffaf0';c.fillRect(0,0,v.width,v.height);
      rows.forEach(({name,who,scene,n,beats,boxes,z,low},i)=>{
        const x0=Math.floor(hit?i%across:i/deep)*strip,y=(hit?Math.floor(i/across):i%deep)*h;
        boxes.forEach((b,j)=>{
          const x=x0+side+j*w;c.save();c.beginPath();c.rect(x+2,y+2,w-4,h-4);c.clip();
          c.fillStyle=shape?'#f4f1ea':['#f6dfa8','#cfe6df','#f3cfc2','#d6dcf2'][(hit?i:i%deep)%4];c.fillRect(x,y,w,h);
          const floor=h-10-low*z,mid=(b.l+b.r)/2;c.fillStyle='rgba(90,50,30,.16)';c.fillRect(x,y+floor-6*z,w,h);
          paint(scene,beats[j],z,w/2-mid*z,floor,w,h);c.drawImage(off,x,y);c.restore();
        });
        if(!blind&&hit)label(c,name,x0+w/2,y+24,17);
        if(side){c.fillStyle='#221c22';c.font='700 16px sans-serif';c.fillText(name,x0+6,y+h/2-6);c.font='14px sans-serif';c.fillText(n.toFixed(1)+' s · '+who,x0+6,y+h/2+16)}
      });
      return {jpg:v.toDataURL('image/jpeg',.86),info};
    },{names:args,blind,shape,even,hit,frames,w,h,cast,lines});
    fs.writeFileSync(file,Buffer.from(data.jpg.split(',')[1],'base64'));
    console.log(data.info.join('\n'));console.log(file);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
