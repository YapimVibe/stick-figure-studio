// Extra comic props contact sheets.
//   flock /tmp/sfs-render.lock node docs/gece/esya3/sheet.cjs [round]
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'../../..');
const web=path.join(root,'skills/stick-figure/engine/template/web');
const out=process.env.ESYA3_OUT||__dirname;
const round=process.argv[2]||'1';
const chrome=process.env.CHROME||(fs.existsSync('/usr/bin/google-chrome')?'/usr/bin/google-chrome':undefined);

(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({executablePath:chrome,args:['--allow-file-access-from-files']});
  try{
    const page=await browser.newPage({viewport:{width:1400,height:900}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.join(web,'index.html')).href+'?render=1');
    if(errors.length)throw Error(errors.join('\n'));
    const ids=await page.evaluate(()=>{
      const base=new Set(['phone','charger','slipper','suitcase','cash','pouch','coin','clock','newspaper','letter','key','pan','lid','cup','pizza','mic','magnifier','book','scissors','umbrella','bucket','chair','lamp','calendar','drum','guitar','teapot','basket','bed','fridge','door','paper','table','window','pen','button','stamp','folder','safe','bag','elevator','car','pillow','gavel','sock','pot','bread','plate','knife','spoon','camera','flashlight','whistle','flag','ball','laptop','remote','drill','broom','briefcase','map','bell','medal','radio','headphones','armchair','hammer','binoculars','blanket','oilcan','kask','shelf']);
      return StickComicProps.ids.filter(id=>!base.has(id));
    });
    const sheets=await page.evaluate(ids=>{
      function sheet(cols,cellW,cellH,scale,phone){
        const rows=Math.ceil(ids.length/cols);
        const c=document.createElement('canvas');
        c.width=cols*cellW;c.height=rows*cellH+36;
        const ctx=c.getContext('2d');
        ctx.fillStyle='#efe6d4';ctx.fillRect(0,0,c.width,c.height);
        ctx.fillStyle='#221c22';ctx.font='700 20px sans-serif';
        ctx.fillText(phone?'telefon boyu':'esya3 kontakt',12,24);
        ids.forEach((id,i)=>{
          const x=(i%cols)*cellW,y=36+Math.floor(i/cols)*cellH;
          ctx.fillStyle=i%2?'#f7f1e4':'#fffdf8';
          ctx.fillRect(x,y,cellW,cellH);
          ctx.save();ctx.beginPath();ctx.rect(x,y,cellW,cellH);ctx.clip();
          const meta=StickComicProps.meta(id);
          const s=phone?(meta.handheld?.78:.62):(meta.handheld?scale:scale*.82);
          StickComicProps.draw(ctx,id,{
            x:x+cellW/2,y:y+(meta.handheld?(phone?78:118):(phone?128:188)),
            s,anchor:meta.handheld?'center':'base',shadow:true,t:.25
          });
          if(!phone){
            const g=StickComicProps.grip(id,{
              x:x+cellW/2,y:y+(meta.handheld?118:188),
              s,anchor:meta.handheld?'center':'base'
            });
            ctx.beginPath();ctx.arc(g[0],g[1],4.5,0,Math.PI*2);
            ctx.fillStyle='#e0392f';ctx.fill();
          }
          ctx.restore();
          ctx.fillStyle='#221c22';ctx.font=phone?'600 10px sans-serif':'600 13px sans-serif';
          ctx.textAlign='center';ctx.fillText(id,x+cellW/2,y+cellH-8);ctx.textAlign='left';
        });
        return c.toDataURL('image/png');
      }
      function held(){
        const pick=['simit','cay','doner','baklava','karpuz','kebap','dondurma','ayna','keman','saz','scooter','yangintupu','buket','hazine','tablet','pankart'];
        const cols=4,cellW=260,cellH=280;
        const rows=Math.ceil(pick.length/cols);
        const c=document.createElement('canvas');
        c.width=cols*cellW;c.height=rows*cellH+36;
        const ctx=c.getContext('2d');
        ctx.fillStyle='#efe6d4';ctx.fillRect(0,0,c.width,c.height);
        ctx.fillStyle='#221c22';ctx.font='700 20px sans-serif';
        ctx.fillText('elde tutus',12,24);
        pick.forEach((id,i)=>{
          const x=(i%cols)*cellW,y=36+Math.floor(i/cols)*cellH;
          ctx.fillStyle=i%2?'#f7f1e4':'#fffdf8';
          ctx.fillRect(x,y,cellW,cellH);
          if(typeof drawStick==='function'){
            try{drawStick(ctx,{x:x+cellW/2-20,y:y+cellH-28,s:210,t:.4,shadow:false,expression:'happy'});}catch{}
          }
          const meta=StickComicProps.meta(id);
          StickComicProps.draw(ctx,id,{
            x:x+cellW/2+28,y:y+150,s:meta.handheld?1.35:1.05,
            anchor:meta.handheld?'grip':'base',shadow:false,t:.25
          });
          const g=StickComicProps.grip(id,{x:x+cellW/2+28,y:y+150,s:meta.handheld?1.35:1.05,anchor:meta.handheld?'grip':'base'});
          ctx.beginPath();ctx.arc(g[0],g[1],5,0,Math.PI*2);ctx.fillStyle='#e0392f';ctx.fill();
          ctx.fillStyle='#221c22';ctx.font='600 14px sans-serif';ctx.textAlign='center';
          ctx.fillText(id,x+cellW/2,y+cellH-10);ctx.textAlign='left';
        });
        return c.toDataURL('image/png');
      }
      return {kontakt:sheet(8,200,220,1.2,false),telefon:sheet(10,110,140,1,true),elde:held(),count:ids.length};
    },ids);
    const write=(name,data)=>fs.writeFileSync(path.join(out,name),Buffer.from(data.split(',')[1],'base64'));
    write('tur'+round+'-kontakt.png',sheets.kontakt);
    write('tur'+round+'-telefon.png',sheets.telefon);
    write('tur'+round+'-elde.png',sheets.elde);
    console.log(JSON.stringify({round,count:sheets.count,out}));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
