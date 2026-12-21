// Exercise the shared art and animation, including mirrored placement.
const {chromium}=require('playwright');
const path=require('node:path');
const web=path.resolve(__dirname,'../template/web');
(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
 try{
  const p=await browser.newPage();
  for(const n of ['lib','locomotion','acting','sequence','dynamics','workshop','drama','drama-art','cinema','chars'])
    await p.addScriptTag({path:path.join(web,n+'.js')});
  console.table(await p.evaluate(()=>{
    const D=StickDrama,A=StickStage,c=document.createElement('canvas').getContext('2d');
    const report=[],dist=([x,y],[a,b])=>Math.hypot(x-a,y-b);
    let where='dialogue',shoes,heads;
    function check(ok,msg){if(!ok)throw Error(where+' '+msg)}
    const near=(a,b)=>check(dist(a,b)<.002,'Point mismatch '+a+' / '+b);
    const hand=(m,k='R')=>m.world(m.arms[k].end);
    const center=m=>m.world([0,-.765]);
    const pos=(x,y)=>{const a=c.getTransform().transformPoint({x,y});return [a.x,a.y]};
    for(const method of ['arc','moveTo','lineTo']){
      const fn=c[method].bind(c);
      c[method]=(x,y,...args)=>{
        if(method==='arc'&&y===-.765&&args[0]===.19)heads[shoes.length/2-1]=pos(x,y);
        if(method==='moveTo'&&x===-22&&y===16)shoes.push([pos(x,y)]);
        if(method==='lineTo'&&x===42&&y===16)shoes.at(-1).push(pos(x,y));
        fn(x,y,...args);
      };
    }
    const beats=[[1,.5,.1,33],[0,1.2,.13,46]];
    for(const [id,t,,amount] of beats){
      const pair=A.spec({sequence:'exchange',t,beats}).map(StickSequence.pose);
      check(pair[id].face.acting[8]===amount&&pair[1-id].face.acting[8]===0,'Speaker');
      check(pair[id].props.gesture>.8,'Gesture timing');
    }
    const camera=StickCamera.bake({frames:3,targets:t=>[[t*900,-500,101]]});
    const test=camera(.03);camera(0);check(test.cx===camera(.03).cx,'Camera seek');
    for(const [sequence,count] of Object.entries(D.frames)){
      const [key,lo,hi,,base]=D.settings[sequence];
      let samples=0,poses=0,contacts=0;
      const grab=()=>{
        const o={sequence,t:count/47};
        return JSON.stringify([D.events(sequence),StickCamera.follow(o),A.spec(o).map(q=>StickSequence.pose(q).props)]);
      };
      const first=grab();
      for(const v of [lo,hi,base]){
        const physics={[key]:v};
        for(const flip of [1,-1]){
          const unit=flip===1?.67:.9,x=361,y=743;
          const world=([u,w])=>[x+u*flip*unit,y+w*unit];
          const locks=new Map();
          let frozen,previous;
          const rate=sequence==='storm'?1:2;
          for(let i=0;i<count*rate;i++){
            const f=i/rate,t=f/30,o={sequence,x,y,flip,s:unit*1000,t,physics};
            where=[sequence,v,flip,f].join(' ');
            shoes=[];heads=[];samples++;
            const {cast,events}=A.draw(c,o,{debug:i%13===0});
            const [a,b]=cast;
            poses+=cast.length;
            check(c.getTransform().isIdentity,'Transform leaked');
            check(shoes.length===cast.length*2&&heads.length===cast.length,'Missing paths '+[shoes.length,heads.length,cast.length]);
            const cam=StickCamera.follow(o);
            for(const [xx,yy,r] of StickCamera.targets(o))
              check((Math.abs(xx-cam.cx)+r)*cam.z<540&&(Math.abs(yy-cam.cy)+r)*cam.z<960,'Camera crop');
            if(b)check(dist(center(a),center(b))>=397,'Head collision');
            for(const [index,m] of cast.entries()){
              near(heads[index],world(center(m)));
              for(const [px,py,r] of D.hull(m)){
                const ground=sequence==='tumble'?D.terrain(px,v):0;
                check(py+r<=ground+.01,'Floor intersection '+[px,py,r]);
                if(sequence==='wall')check(px+r<=563.01,'Wall intersection');
              }
              for(const [j,k] of ['L','R'].entries()){
                const leg=m.legs[k],arm=m.arms[k];
                for(const [chain,l1,l2] of [[leg,155,155],[arm,140,130]]){
                  const [p,q,r]=[chain.root,chain.joint,chain.end].map(m.world);
                  check(Math.abs(dist(p,q)-l1)<.001&&Math.abs(dist(q,r)-l2)<.001,'Limb length');
                }
                const slot=index*2+j,sole=shoes[slot];
                if(leg.contact){
                  const level=sequence==='tumble'?m.props.fall:0;
                  check(sole.every(p=>Math.abs(p[1]-world([0,level])[1])<.002),'Unloaded shoe');
                  if(locks.has(slot))near(sole[0],locks.get(slot));
                  locks.set(slot,sole[0]);
                }else locks.delete(slot);
              }
            }
            if(sequence==='wall'){
              check(a.legs.L.contact||a.legs.R.contact,'Lost both feet');
              if(a.props.reach===1)for(const k of ['L','R'])check(Math.abs(hand(a,k)[0]-533)<.001,'Wall grip');
            }
            if(sequence==='lantern'){
              const {handle,angle,grip}=a.props;
              if(grip===1)near(hand(a),handle);
              check(handle[1]+249*Math.cos(angle)+15*Math.abs(Math.sin(angle))+4.5<=-100,'Lantern under table');
            }
            if(sequence==='clash')check(dist(hand(a),hand(b))>=59.999,'Hand overlap');
            if(sequence==='duel'){
              const [x,y]=hand(b),ang=b.props.angle;
              near(hand(b,'L'),[x+78*Math.cos(ang),y-78*Math.sin(ang)]);
              for(const m of cast){
                const [x,y]=hand(m),[tx,ty]=A.tip(m),dx=tx-x,dy=ty-y;
                for(const q of cast){
                  const [hx,hy]=center(q),u=clamp(((hx-x)*dx+(hy-y)*dy)/(dx*dx+dy*dy));
                  check(dist([hx,hy],[x+u*dx,y+u*dy])>215,'Weapon overlaps face');
                }
              }
            }
            if(sequence==='exchange'){
              const line=D.dialogue(t,v);
              check(a.props.word*b.props.word===0&&a.props.word+b.props.word===line.opening,'Lip timing');
            }
            if(sequence==='tumble'&&i===count*rate-1)check(Math.abs(a.props.fall-6*v)<.001,'Missing stair');
            if(sequence==='death'||sequence==='stab'){
              const m=b??a;
              if(m.props.still){
                const state=JSON.stringify([m.x,m.h,m.arms,m.legs,m.face]);
                if(frozen)check(frozen===state,'Drift in last pose');
                frozen=state;
                check(m.face.expired&&Math.abs(hand(m)[1]+30)<.001,'Final hand');
              }
              if(i===count*rate-1)check(!!frozen,'Missing end pose');
            }
            for(const e of events)if(e.kind==='contact'&&Math.abs(t-e.t)<1e-6){
              contacts++;
              if(sequence==='clash')check(Math.abs(dist(hand(a),hand(b))-60)<.001,'Missed block');
              if(sequence==='duel'){
                const point=A.cross(a,b);
                for(const m of cast)check(Math.abs(dist(hand(m),point)+dist(point,A.tip(m))-v)<.001,'Missed parry');
              }
              if(sequence==='stab'){
                const [tx,ty]=A.tip(a);
                check(tx>b.x-112&&tx<b.x&&ty< -340&&ty> -480,'Missed prop cue');
              }
            }
            const pts=cast.flatMap(m=>[center(m),hand(m),hand(m,'L')]);
            if(previous)for(const [j,pt] of pts.entries())
              check(dist(pt,previous[j])<(sequence==='tumble'?110:64),'Pose jump');
            previous=pts;
          }
        }
      }
      check(first===grab(),'Changed after parameter reset');
      report.push({sequence,samples,poses,contacts});
    }
    return report;
  }));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
