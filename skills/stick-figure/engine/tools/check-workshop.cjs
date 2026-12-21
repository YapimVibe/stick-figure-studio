// Test the rendered joints and props, including re-seeking and mirrored casts.
const {chromium}=require('playwright');
const path=require('node:path');
const web=path.resolve(__dirname,'../template/web');
(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
 try{
  const p=await b.newPage();
  for(const n of ['lib','locomotion','acting','sequence','chars','dynamics','workshop','workshop-art'])
    await p.addScriptTag({path:path.join(web,n+'.js')});
  console.table(await p.evaluate(()=>{
    const c=document.createElement('canvas').getContext('2d');
    const W=StickWorkshop,D=StickDynamics;
    let where,hands,shoes,heads,tires,knob,ball;
    const dist=([x,y],[a,b])=>Math.hypot(x-a,y-b);
    function check(v,msg){if(!v)throw Error(where+' '+msg)}
    const near=(a,b)=>check(dist(a,b)<.001,'Contact '+a+' vs '+b);
    function pos(x,y){const p=c.getTransform().transformPoint({x,y});return [p.x,p.y]}
    for(const name of ['arc','ellipse','moveTo','lineTo']){
      const fn=c[name].bind(c);
      c[name]=(x,y,...args)=>{
        if(name==='moveTo'&&y===16&&x<=-18)shoes.push([pos(x,y)]);
        if(name==='lineTo'&&y===16&&x>=18)shoes.at(-1).push(pos(x,y));
        if(name==='arc'&&args[0]===.19&&y===-.765)heads[hands.length/2-1]=pos(x,y);
        if(name==='ellipse'){
          const [rx,ry]=args;
          if(rx===26&&ry===26)hands.push(pos(x,y));
          if(rx===101||rx===48)tires.push(pos(x,y));
          if(rx===18&&ry===24)knob=pos(x,y);
          if(rx===35&&ry===35)ball=pos(x,y);
        }
        return fn(x,y,...args);
      };
    }
    const report=[];
    for(const [sequence,count] of Object.entries(W.frames))for(const flip of [1,-1]){
      const unit=flip===1?.76:1,o={x:341,y:960,flip,s:1000*unit,sequence};
      const local=([x,y])=>[flip*(x-o.x)/unit,(y-o.y)/unit];
      const world=([x,y])=>[o.x+flip*unit*x,o.y+unit*y];
      const locks=new Map();
      let slip=0,previous,step=0,locksSeen=0;
      function lock(key,point,active){
        if(!active){locks.delete(key);return}
        if(!locks.has(key))locks.set(key,point);
        slip=Math.max(slip,dist(point,locks.get(key)));locksSeen++;
      }
      for(let i=0;i<count*5;i++){
        const f=i/5,t=f/30;where=sequence+' '+flip+' '+f;
        hands=[];shoes=[];heads=[];tires=[];ball=knob=null;
        const {state:a,cast}=drawWorkshop(c,{...o,t});
        // The far partner is painted first and returned second.
        if(cast.length===2){hands.push(...hands.splice(0,2));shoes.push(...shoes.splice(0,2));heads.reverse()}
        check(c.getTransform().isIdentity,'Leaked transform');
        check(shoes.length===2*cast.length&&hands.length===shoes.length&&heads.length===cast.length,'Missing paths');
        const pts=[...hands,...heads,...shoes.flat()].map(local);
        for(const [j,m] of cast.entries()){
          check(local(heads[j])[1]<-198.499,'Head inside floor');
          let contacts=0;
          for(const [i,k] of ['L','R'].entries()){
            const l=m.legs[k],arm=m.arms[k],slot=j*2+i;
            for(const [chain,l1,l2] of [[l,155,155],[arm,140,130]]){
              const [r,v,e]=[chain.root,chain.joint,chain.end].map(m.world).map(local);
              check(Math.abs(dist(r,v)-l1)<.001&&Math.abs(dist(v,e)-l2)<.001,'Bone length');
              check(v[1]<=-13.999,'Joint below floor');pts.push(v);
            }
            const palm=hands[slot];
            near(palm,m.world(arm.end));
            check(local(palm)[1]<-29.999,'Hand below floor');
            if(sequence==='climb'){
              if(m.props.grips[k]){
                check(W.holds.some(h=>!h.foot&&dist([h.x,h.y],local(palm))<.001),'Missed handhold');
                contacts++;
              }
              lock(slot+'hand',palm,m.props.grips[k]);
              if(l.contact==='hold'){
                const [x,y]=local(m.world(l.end));
                check(W.holds.some(h=>h.foot&&dist([h.x,h.y],[x,y+20])<.001),'Missed foothold');
                contacts++;
              }
            }
            for(const [number,p] of shoes[slot].entries()){
              check(local(p)[1]<.001,'Shoe through floor');
              lock(slot+'shoe'+number,p,!!l.contact);
            }
          }
          if(sequence==='climb')check(contacts>=3,'Lost support');
        }
        if(cast.length===2){
          check(dist(...heads)>397*unit,'Head overlap');
          if(cast[0].props.joined){
            if(sequence==='push')near(hands[1],cast[1].world([-.1425,-.472]));
            else near(hands[1],hands[3]);
          }
        }
        if(sequence==='lamp'&&f>=8&&f<=22)near(knob,hands[1]);
        if(sequence==='prop'){
          near(hands[1],world(a.grip));
          near(hands[0],world([a.grip[0]+48*Math.cos(a.angle)+25*Math.sin(a.angle),a.grip[1]+48*Math.sin(a.angle)-25*Math.cos(a.angle)]));
        }
        if(sequence==='car'||sequence==='plane'){
          const car=sequence==='car',r=car?105:52;
          check(tires.length===2,'Missing wheel');
          for(const pt of tires.map(local))check(pt[1]<=-r+.001,'Wheel below floor');
          if(car){
            check(Math.abs(a.x-r*a.rotation)<.001&&a.v>=0,'Wheel speed');
            for(const pt of tires.map(local))check(Math.abs(pt[1]+r)<.001,'Floating tire');
          }else{
            const bottom=local(tires[0])[1]+r;
            check(Math.abs(bottom+151*Math.max(0,Math.min(t,105/30)-1.66)**2)<.001,'Takeoff');
          }
        }
        if(sequence==='table'){
          near(ball,world([a.x,a.y]));
          if(f<=18)check(Math.abs(dist(ball,hands[1])-68*unit)<.001,'Missed ball');
          check(a.y+38<=(a.x<=400?-304:0)+.001,'Ball below surface');
          if(f>65)check(a.events[0].table&&!a.events[1].table,'Impact order');
        }
        if(previous)pts.forEach((q,j)=>step=Math.max(step,dist(q,previous[j])));
        previous=pts;
      }
      check(slip<.001&&step<42,'Slip or jump '+slip+' / '+step);
      const shot=t=>JSON.stringify([W.sample(sequence,t),...(['car','plane'].includes(sequence)?[]:[StickSequence.pose({...o,t})])]);
      const first=shot(1.36);shot(.1);check(first===shot(1.36),'Seek mismatch');
      report.push({sequence,flip,samples:count*5,slip,step,locksSeen});
    }
    for(const [sequence,key,min,max] of [['lamp','damping',.3,2.8],['prop','kick',.3,1.4],['car','speed',560,1400],['table','restitution',.33,.83],['plane','climb',80,203]]){
      for(const value of [min,max])for(let f=0;f<W.frames[sequence];f++){
        const physics={[key]:value},t=f/30;
        const a=W.sample(sequence,t,physics);
        if(sequence==='lamp'||sequence==='prop')StickSequence.pose({x:0,y:0,t,sequence,physics});
        if(sequence==='table')check(a.y<=-38,'Ball under ground');
      }
    }
    check(D.car(4).v===0&&D.plane(3).height>0,'Travel');
    check(Math.abs(D.lamp(7).angle)<.002,'Lamp did not settle');
    check(D.bounce(10).vx===0,'Ball did not stop');
    return report;
  }));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
