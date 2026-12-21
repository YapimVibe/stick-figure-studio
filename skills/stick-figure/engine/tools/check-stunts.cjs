// Canvas regression for kick contact, recoil, crawling, climbing and turning.
// Run with the same Playwright environment as the template renderer.
const {chromium}=require('playwright');
const path=require('node:path');
const web=path.resolve(__dirname,'../template/web');
(async()=>{
  const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
  try{
    const p=await b.newPage();
    for(const n of ['lib','locomotion','acting','sequence','stunts','chars'])
      await p.addScriptTag({path:path.join(web,n+'.js')});
    console.table(await p.evaluate(()=>{
      const c=document.createElement('canvas').getContext('2d');
      const dist=([x,y],[a,b])=>Math.hypot(x-a,y-b);
      const point=(x,y)=>{const p=c.getTransform().transformPoint({x,y});return [p.x,p.y]};
      let shoes,hands,pad,heads,context;
      function check(test,label){if(!test)throw Error(label+' at '+context)}
      // Intercept the rendered paths. Outline padding is included for the
      // glove and shield. The shoe sole is filled without an outline.
      for(const name of ['moveTo','lineTo','arc','ellipse','roundRect']){
        const original=c[name].bind(c);
        c[name]=(x,y,...args)=>{
          if(name==='moveTo'&&y===16&&x<=-18)shoes.push([point(x,y)]);
          if(name==='lineTo'&&y===16&&x>=18)shoes.at(-1).push(point(x,y));
          if(name==='ellipse'&&args[0]===26&&args[1]===26)hands.push(point(x,y));
          if(name==='arc'&&args[0]===.19&&y===-.765)heads[hands.length/2-1]=point(x,y);
          if(name==='roundRect'&&x===-42&&args[0]===84){
            pad={face:point(47,0),grips:[point(-47,-56),point(-47,56)]};
          }
          return original(x,y,...args);
        };
      }
      const records=[];
      for(const [sequence,count] of Object.entries(StickStunts.frames))for(const flip of [1,-1]){
        const unit=flip===1?1:.67,x=421,y=1274;
        const o={x,y,s:1000*unit,flip,sequence};
        const local=([a,b])=>[(a-x)*flip/unit,(b-y)/unit];
        const anchors=new Map();
        let slip=0,peak=0,previous,air=0,impact=0,support=0,steps=new Set();
        function lock(key,p,active){
          if(!active){anchors.delete(key);return}
          if(!anchors.has(key))anchors.set(key,p);
          slip=Math.max(slip,dist(p,anchors.get(key)));
        }
        for(let i=0;i<count*10;i++){
          const f=i/10;
          context=sequence+' '+flip+' '+f;
          hands=[];shoes=[];heads=[];pad=null;
          const models=StickStunts.draw(c,{...o,t:i/300});
          check(hands.length===2*models.length&&shoes.length===hands.length&&heads.length===models.length,'Missing path');
          const pts=[...hands,...heads,...shoes.flat()].map(local);
          for(const [j,m] of models.entries()){
            const knocked=sequence==='knockback'||j===1;
            check(local(heads[j])[1]<=-198.499,'Head below ground');
            if(knocked){
              const bottom=-1000*m.h+m.props.bottom;
              check(bottom<.001,'Jacket below floor');
              if(m.props.grounded)check(Math.abs(bottom)<.001,'Hip detached');
              if(!m.legs.L.contact&&!m.legs.R.contact)air++;
            }
            if(sequence==='crawl')check(m.palms.L||m.palms.R,'Both hands airborne');
            if(sequence==='stairs')check(m.legs.L.contact||m.legs.R.contact,'Lost stair support');
            for(const [b,k] of ['L','R'].entries()){
              const l=m.legs[k],a=m.arms[k],index=2*j+b;
              for(const [limb,name,upper,lower] of [[l,'leg',155,155],[a,'arm',140,130]]){
                const [r,v,e]=[limb.root,limb.joint,limb.end].map(m.world).map(local);
                const depth=m.props.depth?.[name+k]??0;
                pts.push(v);
                check(Math.abs(Math.hypot(dist(r,v),depth)-upper)<.001&&
                  Math.abs(Math.hypot(dist(v,e),depth)-lower)<.001,'Bone length');
                if(sequence!=='turn')check((name==='leg'?-1:1)*flip*m.flip*((e[0]-r[0])*(v[1]-r[1])-(e[1]-r[1])*(v[0]-r[0]))>0,'Joint flip');
              }
              check(local(m.world(l.joint))[1]<=-13.999,'Knee below floor');
              const h=local(hands[index]);
              check(dist(h,local(m.world(a.end)))<.001,'Hand detached');
              check(h[1]+30<.001,'Palm below floor');
              if(knocked)check(dist(h,local(pad.grips[b]))<.001,'Hand lost shield');
              if(m.palms?.[k]){check(Math.abs(h[1]+30)<.001,'Palm off floor');support++}
              lock(index+'hand',h,!!m.palms?.[k]);
              const ends=shoes[index].map(local);
              check(ends.length===2,'Missing sole');
              const ground=xx=>sequence==='stairs'?StickStunts.level(xx):0;
              const [start,end]=ends.sort((a,b)=>a[0]-b[0]);
              for(const [xx,yy] of ends)check(yy-ground(xx)<.001,'Shoe below surface');
              if(sequence==='stairs'){
                // Also examine every stair corner intersecting the sole.
                for(let n=-2;n<=8;n++){
                  const [xx,yy]=StickStunts.step(n);
                  if(start[0]<=xx&&xx<=end[0]){
                    const v=(xx-start[0])/(end[0]-start[0]);
                    check(start[1]+v*(end[1]-start[1])<=yy+.001,'Shoe cuts a riser');
                  }
                }
              }
              if(l.contact==='pivot'){
                const pt=local(m.world(l.end));
                check(Math.abs(pt[1]+20)<.001,'Pivot off ground');
                lock(index+'pivot',pt,true);
              }else lock(index+'pivot',null,false);
              if(m.flip*flip*(l.facing??1)<0)ends.reverse();
              for(const [num,label] of ['heel','toe'].entries()){
                const pt=ends[num],active=l.contact===label||l.contact==='sole';
                if(active){
                  check(Math.abs(pt[1]-ground(pt[0]))<.001,'Unsupported '+label);
                  if(sequence==='stairs')steps.add(ground(pt[0]));
                }
                lock(index+label,pt,active);
              }
              if(sequence==='kick'&&!j&&k==='R'&&f<=24){
                const shield=local(pad.face);
                for(const [xx,yy] of ends){
                  check(xx-shield[0]<.001,'Sole through pad');
                  if(f>=22)check(Math.abs(xx-shield[0])<.001&&Math.abs(yy-shield[1])<114,'Missed pad');
                }
                if(f>=22)impact++;
              }
            }
          }
          if(previous)pts.forEach((pt,k)=>peak=Math.max(peak,dist(pt,previous[k])));
          previous=pts;
        }
        check(slip<.001&&peak<16,'Slip or jump '+slip+' / '+peak);
        if(sequence==='kick')check(impact===21&&air>100,'Kick timing');
        if(sequence==='crawl')check(support>950,'Palm support');
        if(sequence==='stairs')check(steps.size===8,'Missing tread');
        if(sequence==='turn'){
          const vx=f=>StickSequence.pose({...o,t:f/30}).x*flip;
          check(vx(0)<vx(34)-900*unit&&vx(91)<vx(55)-900*unit,'Direction unchanged');
        }
        const snapshot=t=>JSON.stringify(StickSequence.pose({...o,t}));
        const a=snapshot(1.4);snapshot(.1);check(a===snapshot(1.4),'Seek order');
        records.push({sequence,flip,samples:count*10,slip,peak,air,impact,support,steps:steps.size});
      }
      return records;
    }));
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
