// Check the actual Canvas transforms as well as the underlying stage geometry.
const path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
 try{
  const page=await browser.newPage();
  for(const file of ['lib','locomotion','acting','acting-props','chars'])
   await page.addScriptTag({path:path.resolve(__dirname,'../template/web',file+'.js')});
  const report=await page.evaluate(()=>{
    const c=document.createElement('canvas').getContext('2d');
    const A=StickAct,dist=([x,y],[a,b])=>Math.hypot(x-a,y-b);
    function check(condition,message){if(!condition)throw Error(message)}
    let samples=0,contacts=0,maxError=0,writing=0,holding=0;
    const point=(x,y)=>{
      const p=c.getTransform().transformPoint({x,y});return [p.x,p.y];
    };
    function near(a,b,label){
      const err=dist(a,b);
      check(err<.001,label+' '+err);maxError=Math.max(maxError,err);
    }
    // Observe the rendered pencil apex, grip, handle and glove centres.
    const oval=c.ellipse.bind(c),move=c.moveTo.bind(c);
    let pen,handle,gloves,grip;
    c.ellipse=(x,y,rx,ry,...args)=>{
      if(rx===48&&ry===48)gloves.push(point(x,y));
      if(rx===31&&ry===35)handle=point(x-rx,y);
      if(rx===22&&ry===23)grip=point(0,0);
      return oval(x,y,rx,ry,...args);
    };
    c.moveTo=(x,y)=>{
      const m=c.getTransform();
      if(x===0&&y===0&&Math.abs(Math.hypot(m.a,m.b)-1)<.001)pen=point(x,y);
      return move(x,y);
    };
    for(let i=0;i<4*240;i++) {
      const t=i/240;
      const pair=A.spar(t);
      const strike=A.strikes.find(([f])=>f*8===i);
      const both=[];
      for(const [j,q] of [...pair,A.write(t),A.hold(t)].entries()) {
        samples++;pen=handle=grip=null;gloves=[];
        const x=j===1?A.gap:0,flip=j===1?-1:1;
        const m=drawStick(c,{x,y:0,flip,s:1000,acting:q,hat:'none',shadow:false,
          hand:j<2?StickProps.gloves('#f32'):StickProps.grip(q,t)});
        for (const [k,side] of [['L',0],['R',1]]){
          for(const [limb,a,b] of [[m.arms[k],140,130],[m.legs[k],155,155]]) {
            const [u,v,w]=[limb.root,limb.joint,limb.end].map(m.world);
            check(Math.abs(dist(u,v)-a)<1e-6&&Math.abs(dist(v,w)-b)<1e-6,'Bone length');
          }
          const end=m.world(m.legs[k].end);
          near([end[0],end[1]+20],m.stage([q.feet[side],0]),'Floor drift');
          if(j<2)near(gloves[side],m.world(m.arms[k].end),'Glove detached');
        }
        if(j<2) {
          check(dist(...gloves)>2*A.glove,'Overlapping guard');
          both.push(gloves);
        } else {
          near(grip,m.world(m.arms.R.end),'Palm drift');
          if(j===2){
            near(pen,q.tip,'Tip drift');
            if(q.down){near(pen,q.ink.at(-1).at(-1),'Ink drift');writing++}
            else if(!A.write(t+1/240).down)
              check(JSON.stringify(q.ink)===JSON.stringify(A.write(t+1/240).ink),'Ink while lifted');
          }else {
            near(handle,q.socket,'Handle drift');
            if(t>=.78&&t<=2.98){near(handle,grip,'Dropped object');holding++}
            if(q.lift>0)check(q.closed>.999,'Lifted before closure');
            if(t>3.4)check(dist(grip,handle)>100,'Failed release');
          }
        }
      }
      for(const p of both[0])for(const q of both[1])check(dist(p,q)>=2*A.glove-.001,'Fists intersect');
      if(strike){
        const j=strike[1];near([dist(both[j][1],both[1-j][0]),0],[2*A.glove,0],'Missed block');contacts++;
      }
    }
    check(contacts===4&&holding>500&&writing>500,'Missing contact samples');
    c.canvas.width=400;c.canvas.height=400;
    const signatures=new Set();
    for (const name of A.expressions) {
      c.clearRect(0,0,400,400);c.save();c.scale(1000,1000);
      drawFace(c,.2,.2,.19,A.face(0,[[0,name,0]]),{},false);c.restore();
      signatures.add(c.canvas.toDataURL());
    }
    check(signatures.size===A.expressions.length,'Duplicate face');
    return {samples,contacts,writing,holding,maxError,uniqueFaces:signatures.size};
  });
  console.log(report);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
