// Render to a small offscreen Canvas. Probe the actual heel, toe, knee, glove
// and head transforms before rasterization in both directions.
const {chromium}=require('playwright');
const path=require('node:path');
const web=path.resolve(__dirname,'../template/web');
(async()=>{
  const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
  try {
    const p=await b.newPage();
    for(const f of ['lib','locomotion','acting','acting-props','sequence','chars'])
      await p.addScriptTag({path:path.join(web,f+'.js')});
    const results=await p.evaluate(()=>{
      const c=document.createElement('canvas').getContext('2d');
      const point=(x,y)=>{const q=c.getTransform().transformPoint({x,y});return [q.x,q.y]};
      const distance=([x,y],[a,b])=>Math.hypot(x-a,y-b);
      let shoes,palms,head,paths,frame;
      function check(test,why){if(!test)throw Error(why+' at frame '+frame)}
      for(const name of ['ellipse','arc','moveTo','lineTo']){
        const original=c[name].bind(c);
        c[name]=function(x,y,...args) {
          if(name==='ellipse'&&args[0]===26&&args[1]===26)palms.push(point(x,y+30));
          if(name==='arc'&&args[0]===.19&&y===-.765)head=point(x,y);
          if(name==='moveTo'){
            if(x===-22&&y===16)shoes.push([point(x,y)]);
            paths.push([point(x,y)]);
          }
          if(name==='lineTo'){
            if(x===42&&y===16)shoes.at(-1).push(point(x,y));
            paths.at(-1).push(point(x,y));
          }
          return original(x,y,...args);
        };
      }
      function render(options){
        shoes=[];palms=[];head=null;paths=[];
        const pose=drawStick(c,{...options,hat:'none',shadow:false,belt:false});
        return {pose,shoes,palms,head};
      }
      const records=[];
      for(const sequence of ['trip','jump'])for(const flip of [-1,1]){
        const trip=sequence==='trip',count=(trip?132:66)*10;
        const x=151,y=1225,scale=flip===1?1:.73;
        const opt={sequence,x,y,s:scale*1000,flip};
        const u=([a,b])=>[(a-x)*flip/scale,(b-y)/scale];
        let slip=0,previous,travel=0,ground=0,rock=0,hand=0,flight=0;
        const anchors={};
        function lock(name,value,active) {
          if(!active){delete anchors[name];return}
          anchors[name]??=value;
          slip=Math.max(slip,distance(anchors[name],value));
        }
        for(let i=0;i<count;i++){
          frame=i/10;
          const {pose:m}=render({...opt,t:i/300});
          check(shoes.length===2&&palms.length===2&&head,'Missing drawing');
          check(u(head)[1]<-198.5,'Head hits floor');
          const top=m.obstacle.map(u).slice(1);
          for(const [j,k] of ['L','R'].entries()){
            const l=m.legs[k],a=m.arms[k];
            for (const [chain,len1,len2] of [[l,155,155],[a,140,130]]) {
              const [r,v,e]=[chain.root,chain.joint,chain.end].map(m.world).map(u);
              check(Math.abs(distance(r,v)-len1)<1e-6&&Math.abs(distance(v,e)-len2)<1e-6,'Stretched bone');
              check((chain===l?-1:1)*((e[0]-r[0])*(v[1]-r[1])-(e[1]-r[1])*(v[0]-r[0]))>0,'Joint flip');
            }
            const knee=u(paths[2*j][1]);
            check(knee[1]<=-13.999,'Knee penetrates');
            if(trip&&k==='R'&&frame>=48){
              check(Math.abs(knee[1]+14)<.001,'Knee lost support');
              lock('knee',knee,true);
            }
            const palm=u(palms[j]),down=!!m.palms?.[k];
            check(palm[1]<=.001,'Palm penetrates');
            if(down){check(Math.abs(palm[1])<.001,'Palm off floor');hand++}
            lock('hand'+k,palm,down);
            const [heel,toe]=shoes[j].map(u);
            check(Math.max(heel[1],toe[1])<.001,'Sole penetrates');
            for(const [label,pt] of [['heel',heel],['toe',toe]]) {
              const active=l.contact==='sole'||l.contact===label;
              if(active){check(Math.abs(pt[1])<.001,'Shoe off floor');ground++}
              lock(k+label,pt,active);
            }
            if(l.contact==='rock'){rock++;check(distance(toe,u(m.rock))<.001,'Missed obstacle')}
            // Intersect the sole with each segment of the rock's top edge.
            for(let n=1;n<top.length;n++){
              const [a,b]=top[n-1],[d,e]=top[n];
              const lo=Math.max(a,Math.min(heel[0],toe[0])),hi=Math.min(d,Math.max(heel[0],toe[0]));
              if(lo>hi||Math.abs(toe[0]-heel[0])<1e-8)continue;
              for(const w of [lo,hi]){
                const soleY=heel[1]+(toe[1]-heel[1])*(w-heel[0])/(toe[0]-heel[0]);
                check(soleY<b+(e-b)*(w-a)/(d-a)+.002,'Shoe inside rock');
              }
            }
          }
          const airborne=!m.legs.L.contact&&!m.legs.R.contact;
          if(airborne)flight++;
          if(!trip)check(airborne===(frame>14&&frame<32),'Jump timing');
          const pts=[head,...palms,...shoes.flat(),paths[0][1],paths[2][1]].map(u);
          if(previous)for(let j=0;j<pts.length;j++)travel=Math.max(travel,distance(pts[j],previous[j]));
          previous=pts;
        }
        check(slip<.001&&travel<19,'Slip or pose discontinuity');
        if(trip)check(rock===51&&hand>280,'Contact windows');
        const capture=t=>JSON.stringify(render({...opt,t}));
        const a=capture(1.6);capture(.1);check(a===capture(1.6),'Seek order');
        records.push({sequence,flip,count,slip,travel,ground,rock,hand,flight});
      }
      return records;
    });
    console.table(results);
  } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
