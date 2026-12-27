// Extra comic props: load, draw, grip, phone-size ink.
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
      const P=StickComicProps;
      const extra=['simit','cay','doner','baklava','karpuz','ayran','kebap','lahmacun','borek','dondurma',
        'kahve','gazoz','sise','elma','muz','peynir','balikizgara','tost','yumurta','lokum',
        'utu','sabun','disfircasi','tuvaletkagidi','sunger','aski','ayna','mum','copkutusu','havlu',
        'catal','vazo','tornavida','ingiliz','testere','pense','metre','boyafircasi','kurek','balta',
        'halat','merdiven','scooter','bisiklet','otobus','ucak','tekne','kamyon','motosiklet',
        'keman','piyano','zurna','ney','saz','korna','zimba','hesap','pano','yazici','klavye','mouse',
        'sirtcantasi','cetvel','silgi','tahta','kure','karne','yuzuk','buket','dugunpastasi','kadeh',
        'mendil','altin','stetoskop','siringa','bandaj','ilac','termometre','sedye','kemik','tasma',
        'mamakabi','kafes','cuzdan','kumbara','elmas','kulce','hazine','makbuz','tablet','usb','pil',
        'televizyon','uydu','yagsisesi','yangintupu','baston','pankart','testi','kilit','terazi',
        'kalkan','cansimidi','kimlik'];
      check(extra.length>=80,'need 80 extra props');
      check(P.ids.length>=152,'library too small '+P.ids.length);
      const canvas=document.createElement('canvas');canvas.width=canvas.height=240;
      const c=canvas.getContext('2d',{willReadFrequently:true});
      const shots=[];
      for(const id of extra){
        check(P.ids.includes(id),'missing '+id);
        const meta=P.meta(id);
        check(Array.isArray(meta.grip)&&meta.grip.length===2,'grip '+id);
        check(Array.isArray(meta.box)&&meta.box.length===4,'box '+id);
        check(meta.box[2]>=24&&meta.box[3]>=24,'too small '+id);
        c.clearRect(0,0,240,240);
        P.draw(c,id,{x:120,y:meta.handheld?130:190,s:1.15,shadow:false,anchor:meta.handheld?'center':'base',t:.3});
        const d=c.getImageData(0,0,240,240).data;let ink=0;for(let i=3;i<d.length;i+=4)if(d[i]>20)ink++;
        check(ink>90,'empty prop '+id+' '+ink);
        const g=P.grip(id,{x:120,y:140,s:1.2,anchor:'grip'});
        check(Number.isFinite(g[0])&&Number.isFinite(g[1]),'bad grip '+id);
        check(Math.hypot(g[0]-120,g[1]-140)<1.5,'grip not at hold '+id);
        shots.push(canvas.toDataURL());
      }
      check(new Set(shots).size===extra.length,'duplicate extra props');
      check(P.ids.includes('phone')&&P.ids.includes('shelf'),'base pack lost');
      return {extra:extra.length,total:P.ids.length};
    });
    assert.deepEqual(errors,[]);console.log('Comic props 2',report);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
