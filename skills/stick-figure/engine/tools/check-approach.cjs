// Walk, settle, reach, release and step back without changing the stage origin.
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const page=await browser.newPage({offline:true}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>errors.push(r.url()));
  const local=file=>pathToFileURL(path.resolve(__dirname,file)).href;
  await page.goto(local('../template/web/index.html')+'?render=1');
  await page.addScriptTag({url:local('../../../../Stick-Figure-Director-Rig/director-rig.js')});
  const report=await page.evaluate(()=>{
    const check=(ok,msg)=>{if(!ok)throw Error(msg)};
    const near=(x,y,tol=1e-6)=>check(Math.abs(x-y)<tol,x+' vs '+y);
    const dist=([x,y],[u,v])=>Math.hypot(x-u,y-v);
    const add=([x,y],[u,v])=>[x+u,y+v];
    const rotate=([x,y],a)=>[x*Math.cos(a)-y*Math.sin(a),y*Math.cos(a)+x*Math.sin(a)];
    let samples=0,maxSlip=0,maxTravel=0,grips=0,joins=0,probes=0;
    const points=m=>[m.hip,...[m.legs,m.arms].flatMap(ls=>['L','R'].flatMap(k=>
      [ls[k].root,ls[k].joint,ls[k].end]))];
    const travel=(a,b)=>Math.max(...points(a).map((v,i)=>dist(v,points(b)[i])));
    const contexts=[['K02','cards'],['K03','dial'],['K04','phone'],['K08','circle'],['K18','gavel'],['K18','stamp']];
    for(const [,action] of contexts){
      for(const steps of [0,1,2,3,4,5,6])for(const pace of [.65,1,1.4]){
        const backstep=steps%2===0||pace===1;
        const physics={action,approach:{steps,pace,pause:steps%2*.28,backstep,reaction:'doubt'}};
        const plan=StickDesk.plan(physics),{cues}=plan,at=t=>StickDesk.sample(t,physics);
        const anchors={};
        near(at(0).hip[0],plan.startX);
        let last;
        for(let i=0;i<=3*plan.frames;i++){
          const t=i/90,m=at(t),p=m.props;
          samples++;
          if(last)maxTravel=Math.max(maxTravel,travel(m,last));
          last=m;
          check(m.legs.R.contact||m.legs.L.contact,'No support '+t);
          if(t<cues.ready)check(m.arms.L.end[0]<106,'Hand crossed the desk on entry');
          for(const k of ['L','R']){
            const a=m.arms[k],l=m.legs[k];
            near(dist(a.root,a.joint),140);near(dist(a.joint,a.end),130);
            near(dist(l.root,l.joint),155);near(dist(l.joint,l.end),155);
            for(const x of [-27.5,52.5]){
              const pt=add(l.end,rotate([x,20],l.rotation)),id=k+x;
              check(pt[1]<1e-6,'Shoe below floor');
              if(l.contact&&Math.abs(pt[1])<1e-6){
                if(anchors[id])maxSlip=Math.max(maxSlip,dist(anchors[id],pt));
                else anchors[id]=pt;
              }else delete anchors[id];
            }
          }
          if(p.reach===1){near(dist(p.socket,m.arms.R.end),0);grips++}
          if(plan.tool){
            if(t<cues.grasp||t>cues.release)check(p.owner==='desk','Unheld tool moved');
            if(t>=cues.grasp&&t<=cues.release)near(dist(p.socket,m.arms.R.end),0);
            if(action==='gavel'){
              const bottom=p.mallet[1]+54*Math.cos(p.angle)+46*Math.abs(Math.sin(p.angle));
              check(bottom<=-398+1e-6,'Mallet below block');
              if(p.owner==='desk')near(bottom,-398);
            }
            if(action==='stamp')check(p.socket[1]+73<=-395+1e-6,'Stamp below paper');
            if(action==='circle')near(dist(p.tip,add(p.socket,rotate([0,73],-p.angle))),0);
          }
        }
        near(last.hip[0],backstep?-170:0);
        for(const t of Object.values(cues)){
          const a=at(t-1e-7),b=at(t+1e-7);
          check(travel(a,b)<.005,'Jump at '+action+' '+t);
          near(dist(a.face.look,b.face.look),0,.0001);
          near(a.tilt,b.tilt,.0001);
          joins++;
        }
      }
    }
    check(maxSlip<1e-6,'Shoe slide '+maxSlip);
    check(maxTravel<30,'Single sample travel '+maxTravel);
    const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
    canvas.width=216;canvas.height=384;c.scale(.2,.2);
    const xy=(x,y)=>{const p=c.getTransform().transformPoint({x,y});return [p.x,p.y]};
    for(const [id,action] of contexts)for(const flip of [-1,1])for(const steps of [1,2,6]){
      let target,palm;
      const clip=StickChannels.compile(id,{stamp:action==='stamp',approach:{steps,backstep:true},
        actor:{flip,prop(ctx,k,end){if(k==='R')palm=xy(...end)}},
        art:{drawActor:drawDirectedStick,drawObject(ctx,p,d){
          target=xy(...p.socket);StickDeskArt.object(ctx,p,d);
        }}});
      const draw=t=>{
        c.clearRect(0,0,1080,1920);
        const m=clip.draw(c,t).motion;
        const hx=m.world([0,-.765])[0],r=m.s*.199;
        check(hx-r>0&&hx+r<1080,'Cropped head '+id);
        if(m.props.reach===1){near(dist(palm,target),0,.001);probes++}
      };
      draw(0);draw(clip.cues.actionStart+.6);
      const pixels=canvas.toDataURL();
      for(const t of Object.values(clip.cues))draw(t);
      draw(clip.cues.actionStart+.6);check(pixels===canvas.toDataURL(),'Non-repeatable pose');
    }
    const at={first:2.2,second:4,third:5.8};
    const cards=StickChannels.compile('K02',{at,duration:7,approach:{steps:2}});
    for(const [i,k] of Object.keys(at).entries()){
      const t=at[k];near(cards.cues[k],t);
      const p=cards.draw(c,t).motion.props;
      near(p.cards[i].point[0],262+58*i);
      near(p.grip,1);
      const f=s=>cards.sample(s).source;
      near((f(t)-f(t-1e-6))*1e6,(f(t+1e-6)-f(t))*1e6,1e-4);
    }
    const phone=StickChannels.compile('K04',{duration:10,approach:{steps:2},at:{listen:3.2,lower:7.4},
      callBeats:[[1,.6,.18,36],[0,1.3,.18,44],[1,2.2,.13,32],[0,3.2,.1,34]]});
    for(let j=0;j<=420;j++){
      const t=3.2+j/100,q=phone.draw(c,t),m=q.motion,p=m.props;
      near(dist(p.ear,add(p.socket,rotate([-96,26],p.angle))),0);
      near(dist(m.world(m.arms.R.end),m.stage(p.socket)),0);
      if(q.speaker!==0)near(m.face.acting[8],0);
      if(j===130)near(m.face.acting[8],44);
      if(j===320)near(m.face.acting[8],34);
    }
    for(const bad of [
      ()=>StickChannels.compile('K03',{approach:{steps:-1}}),
      ()=>StickChannels.compile('K18',{approach:{pace:0}}),
      ()=>StickChannels.compile('K08',{duration:1,approach:{steps:3}}),
      ()=>StickChannels.compile('K04',{callBeats:[[0,4,.2,30]]}),
      ()=>StickChannels.compile('K04',{at:{listen:2,lower:1}}),
      ()=>StickChannels.compile('K02',{at:{second:2,first:2}}),
      ()=>StickChannels.compile('K08',{at:{unknown:2}})]){
      let refused=false;try{bad()}catch(e){refused=e instanceof RangeError}check(refused,'Invalid timing accepted');
    }
    return {samples,grips,joins,probes,maxSlip,maxTravel};
  });
  console.log(report);assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
