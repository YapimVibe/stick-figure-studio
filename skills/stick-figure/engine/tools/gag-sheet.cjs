// Contact sheets for GagMotions, in colour and as faceless black silhouettes.
//   node skills/stick-figure/engine/tools/gag-sheet.cjs [outDir] [page ...]
// Pages: serit-1 serit-2 siluet-1 siluet-2 tepe tepe-siluet kiyafet kiyafet-siluet hareket:<name>
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../../..');
const {openEngine}=require(path.join(root,'Stick-Figure-Director-Rig/kontakt.cjs'));
const out=path.resolve(process.argv[2]??path.join(root,'docs/gece/hareket2'));
const pages=process.argv.slice(3);
const all=['serit-1','serit-2','siluet-1','siluet-2','tepe','tepe-siluet','kiyafet','kiyafet-siluet'];
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try{
    const page=await openEngine(browser);
    await page.evaluate(()=>{
      const off=document.createElement('canvas');
      // One frame of a real StickScene, cropped around the body.
      window.gagCell=(c,name,time,w,h,scale,{style={},black=false,floor=26}={})=>{
        off.width=w;off.height=h;
        const o=off.getContext('2d'),plan=StickScene.compile({actors:[{x:0,style}],actions:[{action:'gag',motion:name,expression:black?'calm':undefined}]});
        const s=plan.sample(plan.duration*time),a=s.actors[0],p=a.pose,mid=a.x+a.flip*(p.hip[0]+232*Math.sin(p.lean));
        const none=()=>{};
        o.setTransform(scale,0,0,scale,w/2-mid*scale,h-floor);
        // Undo the plan camera: draw() applies it on top of this transform.
        const k=plan.camera(plan.duration*time);
        o.translate(k.cx,k.cy);o.scale(1/k.z,1/k.z);o.translate(-540,-960);
        plan.draw(o,plan.duration*time,{drawSet:none,drawTable:none,drawActor:(x,q)=>drawDirectedStick(x,{...q,shadow:!black&&q.shadow})});
        o.setTransform(1,0,0,1,0,0);
        if(black){o.globalCompositeOperation='source-in';o.fillStyle='#000';o.fillRect(0,0,w,h);o.globalCompositeOperation='source-over'}
        c.fillStyle='rgba(60,40,20,.35)';c.fillRect(0,h-floor,w,2);
        c.drawImage(off,0,0);
      };
    });
    for(const name of pages.length?pages:all){
      const data=await page.evaluate(name=>{
        const G=GagMotions.names,black=name.includes('siluet'),tone=black?()=>'#f4f1ea':i=>['#f6dfa8','#cfe6df','#f3cfc2','#d6dcf2'][i%4];
        if(name.startsWith('hareket:')){
          const n=name.slice(8);
          sheet(8,4,250,290,(c,i,w,h)=>{const u=i%16/15;gagCell(c,n,u,w,h,.185,{black:i>=16});label(c,u.toFixed(2),w/2,20,15)},i=>i<16?'#f6dfa8':'#f4f1ea');
        }else if(name.startsWith('serit')||name.startsWith('siluet')){
          const from=name.endsWith('2')?8:0,times=[.04,.12,.22,.34,.5,.66,.82,.95];
          sheet(8,8,210,235,(c,i,w,h)=>{const r=i>>3,n=G[from+r];gagCell(c,n,times[i%8],w,h,.142,{black});if(!black&&!(i%8))label(c,n,w/2,20,17)},i=>tone(i>>3));
        }else if(name.startsWith('tepe')){
          sheet(4,4,340,360,(c,i,w,h)=>{gagCell(c,G[i],GagMotions.peak(G[i]),w,h,.215,{black});if(!black)label(c,G[i],w/2,24,20)},tone);
        }else{
          const N=['memur','teyze','kral','kiz','ciftci','nine','patron','romali'];
          sheet(8,8,210,235,(c,i,w,h)=>{const g=G[i%16],r=i>>3,who=N[(i+(i>>4)*3+(r%2)*2)%8];
            gagCell(c,g,GagMotions.peak(g),w,h,.142,{black,style:{character:who}});if(!black)label(c,g+' '+who,w/2,18,13)},i=>tone(i>>4));
        }
        return document.querySelector('#sheet').toDataURL('image/png');
      },name);
      const file=path.join(out,name.replace(':','-')+'.png');
      fs.writeFileSync(file,Buffer.from(data.split(',')[1],'base64'));console.log(file);
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
