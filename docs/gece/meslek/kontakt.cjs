// Meslek kadrosu kontakt sayfaları.
//   flock /tmp/sfs-render.lock node docs/gece/meslek/kontakt.cjs [sayfa ...]
// Çıktı: docs/gece/meslek/<sayfa>.png (MESLEK_OUT klasörü değiştirir)
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../..');
const {openEngine}=require(path.join(root,'Stick-Figure-Director-Rig/kontakt.cjs'));
const out=process.env.MESLEK_OUT??__dirname;
const pages={
  roller:()=>{const N=cast;sheet(8,Math.ceil(N.length/8),310,370,(c,i,w,h)=>{const n=N[i];if(!n)return;
    drawStick(c,{character:n,x:w/2,y:h-46,s:252,t:.7});label(c,n,w/2,h-12,18)},pastel)},
  // Yalnız dış çizgi: renk, yüz ve isim yok. Adlar altta küçük yazılır.
  siluet:()=>{const N=cast;sheet(8,Math.ceil(N.length/8),310,370,(c,i,w,h)=>{const n=N[i];if(!n)return;
    solid(c,w,h,g=>drawStick(g,{character:n,x:w/2,y:h-46,s:252,t:.7,shadow:false}));label(c,n,w/2,h-12,15)},()=>'#f3efe4')},
  telefon:()=>{const N=cast;sheet(11,Math.ceil(N.length/11),136,170,(c,i,w,h)=>{const n=N[i];if(!n)return;
    drawStick(c,{character:n,x:w/2,y:h-20,s:118,t:.7});label(c,n,w/2,h-5,10)},pastel)},
  gorunum:()=>{const N=cast;sheet(12,Math.ceil(N.length/4),210,280,(c,i,w,h)=>{const n=N[Math.floor(i/3)];if(!n)return;
    drawStick(c,{character:n,view:['front','side','back'][i%3],x:w/2,y:h-36,s:188,t:.7});if(i%3===1)label(c,n,w/2,h-10,16)},i=>pastel(Math.floor(i/3)))},
  'gorunum-siluet':()=>{const N=cast;sheet(16,Math.ceil(N.length/8),140,250,(c,i,w,h)=>{const n=N[Math.floor(i/2)];if(!n)return;
    solid(c,w,h,g=>drawStick(g,{character:n,view:['side','back'][i%2],x:w/2,y:h-34,s:165,t:.7,shadow:false}));if(!(i%2))label(c,n,w/2,h-10,13)},()=>'#f3efe4')},
  // Elindeki eşya sahnede: yürürken durur, al/ver/etkileşimde yer açar.
  sahne:()=>{
    const casts=[['bakkal','polis'],['gelin','damat'],['viking','astronot'],['cayci','komsu_teyze2'],['fotografci','muzisyen']],T=8;
    const plan=StickScene.compile({actors:[{x:0},{x:1100,flip:-1}],tables:{a:420},props:[{id:'p',item:'letter',table:'a',weight:.3}],
      actions:[{action:'walk',to:'a'},{action:'take',prop:'p'},{action:'walk',meet:1},{action:'give',to:1},{actor:1,action:'inspect',expression:'shock'}]});
    sheet(T,casts.length,300,300,(c,i,w,h)=>{const row=casts[Math.floor(i/T)],t=(i%T+.35)/T*plan.duration;let n=0;
      c.save();c.beginPath();c.rect(0,0,w,h);c.clip();c.translate(24,h-34);c.scale(.215,.215);
      const base=c.getTransform(),flat=(g,fn)=>{g.save();g.setTransform(base);fn();g.restore()};
      plan.draw(c,t,{drawSet(){},drawTable(){},drawObject(g,p){flat(g,()=>{g.translate(...p.center);g.rotate(p.angle);g.translate(-p.half,0);StickPickup.object(g,p)})},
        drawActor(g,o){const k=n++;flat(g,()=>drawDirectedStick(g,{...o,character:row[k]}))}});c.restore();
      label(c,row.join(' + ')+' '+t.toFixed(1)+' sn',w/2,h-10,13)},pastel)},
  // Yürüyüş, koşu ve şapka sıkıştırma.
  hareket:()=>{const N=['bakkal','kurye','gelin','astronot','korsan','yuzucu','muzisyen','itfaiyeci'];sheet(8,4,260,370,(c,i,w,h)=>{const character=N[i%8],r=Math.floor(i/8);
    drawStick(c,{character,x:r?w/2:w/2-90-28*(i%8),y:h-46,s:252,t:.33+.11*(i%8),...[{gait:'walk'},{gait:'run',view:'side',x:w/2-250*(.33+.11*(i%8))*1.1},{expression:'innocent'},{expression:'innocent',hatFit:235}][r]});label(c,character+[' yürü',' koş',' hale',' hatFit 235'][r],w/2,h-12,15)},pastel)},
  yakin:()=>{const N=cast;sheet(8,Math.ceil(N.length/8),260,300,(c,i,w,h)=>{const n=N[i];if(!n)return;
    const o={character:n,x:w/2,s:360,t:.7,shadow:false},r=StickWardrobe.rig(o,null);o.y=h*.62+(.32*r.torso+r.h+.145)*360;drawStick(c,o);label(c,n,w/2,h-12,18)},pastel)}
};
module.exports={pages};
if(require.main===module)(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try{
    const page=await openEngine(browser);
    await page.evaluate(()=>{
      window.cast=StickWardrobe.characters.slice(StickWardrobe.characters.indexOf('baba'));
      window.solid=(c,w,h,draw)=>{const v=document.createElement('canvas');v.width=w;v.height=h;const g=v.getContext('2d');draw(g);
        const d=g.getImageData(0,0,w,h);for(let i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=18;d.data[i+3]=d.data[i+3]>40?255:0}
        g.putImageData(d,0,0);c.drawImage(v,0,0)};
    });
    for(const name of process.argv.length>2?process.argv.slice(2):Object.keys(pages)){
      if(!pages[name])throw Error('Bilinmeyen sayfa '+name);
      await page.evaluate(pages[name]);
      const data=await page.evaluate(()=>document.querySelector('#sheet').toDataURL('image/png'));
      fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));console.log(path.join(out,name+'.png'));
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
