// Measure the actual rendered shoe edges and outer glove circles in Canvas.
const {chromium}=require('playwright');
const path=require('node:path');
const web=path.resolve(__dirname,'../template/web');
(async()=>{
  const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
  try {
    const page=await browser.newPage();
    for(const name of ['lib','locomotion','acting','sequence','ring','chars'])
      await page.addScriptTag({path:path.join(web,name+'.js')});
    console.table(await page.evaluate(()=>{
      const c=document.createElement('canvas').getContext('2d');
      const distance=([x,y],[a,b])=>Math.hypot(x-a,y-b);
      const point=(x,y)=>{const p=c.getTransform().transformPoint({x,y});return [p.x,p.y]};
      let f,shoes,hands,heads;
      function check(test,why){if(!test)throw Error(why+' at frame '+f)}
      for(const name of ['arc','moveTo','lineTo']){
        const original=c[name].bind(c);
        c[name]=(x,y,...args)=>{
          if(name==='arc'&&args[0]===43)hands.push(point(x,y));
          if(name==='arc'&&args[0]===.19&&y===-.765)heads[hands.length/2-1]=point(x,y);
          if(name==='moveTo'&&x===-22&&y===16)shoes.push([point(x,y)]);
          if(name==='lineTo'&&x===42&&y===16)shoes.at(-1).push(point(x,y));
          return original(x,y,...args);
        };
      }
      const reports=[];
      for(const flip of [1,-1]){
        const o={x:710,y:950,s:flip===1?1000:603,flip},unit=o.s/1000;
        const locks=new Map(),contacts=new Set();
        let slip=0,previous,miss=Infinity,step=0;
        const count=StickRing.frames*10;
        for(let i=0;i<count;i++){
          f=i/10;
          shoes=[];hands=[];heads=[];
          const pair=StickRing.draw(c,{...o,t:i/300});
          check(shoes.length===4&&hands.length===4&&heads.length===2,'Missing drawing');
          const pts=[...hands,...heads,...shoes.flat()];
          for(const [id,m] of pair.entries()){
            check(m.legs.L.contact||m.legs.R.contact,'Both feet airborne');
            for(const [index,key] of ['L','R'].entries()){
              const leg=m.legs[key],arm=m.arms[key],j=2*id+index;
              for(const [chain,l1,l2] of [[leg,155,155],[arm,140,130]]){
                const [a,b,d]=[chain.root,chain.joint,chain.end].map(m.world);
                pts.push(b);
                check(Math.abs(distance(a,b)/unit-l1)<.001&&Math.abs(distance(b,d)/unit-l2)<.001,'Stretched bone');
                check((leg===chain?-1:1)*m.flip*((d[0]-a[0])*(b[1]-a[1])-(d[1]-a[1])*(b[0]-a[0]))>0,'Joint flip');
              }
              check(distance(hands[j],m.world(arm.end))<.001,'Detached glove');
              for(const [k,label] of ['heel','toe'].entries()){
                const p=shoes[j][k],lock=j+label;
                check(p[1]<o.y+.001,'Shoe below floor');
                if(leg.contact==='sole'||leg.contact===label){
                  check(Math.abs(p[1]-o.y)<.001,'Shoe above floor');
                  if(!locks.has(lock))locks.set(lock,p);
                  slip=Math.max(slip,distance(p,locks.get(lock)));
                }else locks.delete(lock);
              }
            }
          }
          const d=distance(heads[0],heads[1])/unit;
          check(d>397,'Head overlap');
          if(previous)pts.forEach((p,j)=>step=Math.max(step,distance(p,previous[j])/unit));
          previous=pts;
          for(const a of [0,1])for(const b of [2,3]){
            const clear=distance(hands[a],hands[b])/unit-94;
            check(clear>-.001,'Glove penetration');
            if(f>=104&&f<=116)miss=Math.min(clear,miss);
            const event=StickRing.events.find(e=>!e.miss&&f>=e.frame&&f<=e.frame+(e.touch?3:1));
            if(event&&a===(event.side===0&&event.hand==='R'?1:0)&&b===(event.side===1&&event.hand==='R'?3:2)){
              check(Math.abs(clear)<.001,'Gloves separated');
              contacts.add(event.frame);
            }
          }
        }
        check(slip<.001&&step<14,'Slip or jump '+slip+' / '+step);
        check(miss>25&&contacts.size===5,'Unexpected contact schedule');
        const sample=t=>JSON.stringify([false,true].map(p=>StickRing.pose({...o,t},p)));
        const before=sample(109/30);sample(0);check(before===sample(109/30),'Seek order');
        reports.push({flip,count,contacts:contacts.size,slip,miss,step});
      }
      return reports;
    }));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
