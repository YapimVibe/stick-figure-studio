// Contact-driven clips. Stage units are 1/1000 of character height. Time is
// always evaluated from the source clock, including when seeking backwards.
const StickSequence = (() => {
  'use strict';
  const {sin,cos,sqrt,atan2,hypot}=Math;
  const add=([x,y],[a,b])=>[x+a,y+b];
  const sub=([x,y],[a,b])=>[x-a,y-b];
  const mix=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u);
  function rotate([x,y],r){return [x*cos(r)-y*sin(r),x*sin(r)+y*cos(r)]}
  function track(t,keys) {
    if (t<=keys[0][0])return keys[0][1];
    for(let i=1;i<keys.length;i++){
      const [a,x,v=0]=keys[i-1],[b,y,w=0]=keys[i];
      if(t>b)continue;
      const u=(t-a)/(b-a);
      return x+(y-x)*u*u*(3-2*u)+(b-a)*u*(1-u)*((1-u)*v-u*w);
    }
    return keys.at(-1)[1];
  }
  const ramp=(t,a,b)=>track(t,[[a,0],[b,1]]);
  const pulse=(t,a,b,c,d)=>ramp(t,a,b)-ramp(t,c,d);
  const toe=[52.5,20],heel=[-27.5,20];
  function foot(p,r,contact=null) {
    return {end:p,rotation:r,contact,heel:add(p,rotate(heel,r)),toe:add(p,rotate(toe,r))};
  }
  function pivot(at,r,contact='toe') {
    return foot(sub(at,rotate(contact==='heel'?heel:toe,r)),r,contact);
  }
  function resolve(hip,lean,boots,shoulders,wrists) {
    const arms={},legs={};
    for(const k of ['L','R']){
      const shoulder=add(hip,rotate(shoulders[k],lean));
      arms[k]=StickAct.chain(shoulder,wrists[k],140,130,1);
      legs[k]={...StickAct.chain(hip,boots[k].end,155,155,-1),...boots[k]};
    }
    return {hip,lean,arms,legs};
  }
  // Convert the existing run cycle once at the transition boundary. Keep the
  // last velocity of the free wrist and both shoulder roots at hand-off.
  function running(f){
    const m=StickMotion.pose({x:0,y:0,s:1000,gait:'run',t:f/30,phase:.86});
    const chain=l=>({root:m.world(l.root),joint:m.world(l.joint),end:m.world(l.end)});
    const arms={},legs={},shoulders={};
    for(const k of ['L','R']){
      const l=m.legs[k];
      arms[k]=chain(m.arms[k]);
      shoulders[k]=m.arms[k].root.map((a,i)=>(a+(i?.3:0))*1000);
      legs[k]={...chain(l),...foot(m.world(l.end),m.lean+l.angle,l.contact)};
    }
    return {hip:[m.x,-1000*m.h],lean:m.lean,arms,legs,shoulders};
  }
  const start=running(0),before=running(-.001);
  const speed=(fn)=>(fn(start)-fn(before))*1000;
  const offset=-running(-36).hip[0], rock=start.legs.R.toe;
  // Rear knee reaches the ground at frame 48. Once loaded, the hip follows
  // a circular path about this knee, while the shoe pivots on its toe.
  const backFoot=pivot([244,0],1.36);
  const knee=[backFoot.end[0]+sqrt(155**2-(backFoot.end[1]+14)**2),-14];
  function fall(f) {
    const forward=track(f,[[12,.06,.21],[16,.657],[20,.493],[24,.548],
      [31,.43,-.052],[42,-.43,-.068],[49,-.674],[54,-.593],
      [60,-.645],[66,-.565],[73,-.644],[83,-.587],[92,-.612]]);
    const hip=f>=12?add(knee,[155*sin(forward),-155*cos(forward)]):
      [track(f,[[0,0,speed(m=>m.hip[0])],[6,230,36],[12,knee[0]+155*sin(.06),155*cos(.06)*.21]]),
       track(f,[[0,start.hip[1],speed(m=>m.hip[1])],[1.3,-311],[7,-260,17],[12,-14-155*cos(.06),155*sin(.06)*.21]])];
    const lean=track(f,[[0,start.lean,speed(m=>m.lean)],[3,.28,.073],[8,.765,.115],
      [12,1.218,.081],[16,1.334],[20,1.248],[24,1.291],[30,1.24,-.031],
      [42,.535,-.072],[50,.218],[56,.335],[62,.233],[67,.253],
      [75,-.047],[80,.013],[88,-.027],[94,.015]]);
    const r=track(f,[[0,start.legs.R.rotation],[5,1.05,.226],[8,1.55],[12,1.36]]);
    const boots={
      R:f>=12?backFoot:pivot([lerp(rock[0],244,ramp(f,5,11)),
        track(f,[[0,rock[1]],[5,rock[1]],[7,-65],[12,0]])],r,f<=5?'rock':null),
      L:foot([track(f,[[0,start.legs.L.end[0],speed(m=>m.legs.L.end[0])],
                [3,-86,36],[6,60,58],[9,273,82],[11,437,76],[13,529]]),
              track(f,[[0,start.legs.L.end[1],speed(m=>m.legs.L.end[1])],
                [4,-185],[8,-154,12],[11,-85,31],[13,-20]])],
             track(f,[[0,start.legs.L.rotation,speed(m=>m.legs.L.rotation)],[3,1.55],[7,.93,-.31],
               [11,-.18],[13,0]]),f>=13?'sole':null)
    };
    const shoulders={},wrists={},palms={};
    for(const k of ['L','R']){
      const near=k==='R',land=near?12.65:13.85,release=near?30:27;
      const shoulder=start.shoulders[k].map((v,i)=>track(f,[
        [0,v,speed(m=>m.shoulders[k][i])],[8,i?-235:near?31:-26],[27,i?-235:near?20:-27],
        [50,i?-235:near?56:-40],[67,i?-235:near?53:-36],[76,i?-239:near?-8:20]]));
      shoulders[k]=shoulder;
      const root=add(hip,rotate(shoulder,lean));
      const reach=i=>m=>m.arms[k].end[i]-m.arms[k].root[i];
      const fixed=[near?795:657,-30];
      const travel=[track(f,[[0,reach(0)(start),speed(reach(0))],[4,near?-92:177,near?48:-12],
        [8,near?130:85,near?24:-7],[12,near?110:30]]),
        track(f,[[0,reach(1)(start),speed(reach(1))],[5,near?214:106,near?2:19],
          [9,near?166:188,near?7:16],[13,near?154:185]])];
      const free=add(root,travel);
      // Place the leading hand first. Release the far hand first.
      const rest=near?[track(f,[[30,100],[40,189],[50,173],[63,174],[78,133],[88,151]]),
                       track(f,[[30,155],[42,113],[50,139],[56,111],[63,146],[76,137],[88,146]])]:
                      [track(f,[[27,25],[38,112],[52,75],[67,90],[77,-127],[87,-115]]),
                       track(f,[[27,174],[42,172],[52,195],[65,177],[74,191],[87,173]])];
      wrists[k]=f<land?mix(free,fixed,ramp(f,land-3,land)):
        mix(fixed,add(root,rest),ramp(f,release,release+5));
      palms[k]=f>=land && f<=release;
    }
    const front=StickAct.chain(hip,boots.L.end,155,155,-1);
    wrists.R=mix(wrists.R,add(front.joint,[0,-44]),ramp(f,42,50));
    return {...resolve(hip,lean,boots,shoulders,wrists),palms};
  }
  function trip(t) {
    const f=30*t-36;
    const p=f<0?running(f):fall(f);
    const look=track(f,[[-36,.92],[-6,.85],[1,.34],[9,.58],[23,.13],[46,.42],[60,.58],[66,.92],[69,-1],[88,-.92]]);
    const up=track(f,[[-36,-.03],[-6,.05],[1,.89],[12,.53],[22,.77],[46,.54],[59,.62],[68,-.02],[72,.45],[89,.49]]);
    const head=track(f,[[0,.25*start.lean,.01],[5,.246,.1],[13,.52],[17,.785],[23,.49],
      [31,.439],[43,.014],[51,.187],[57,.301],[64,.141],[68,.142],[76,-.23],[81,-.129],[91,-.184]]);
    const blink=pulse(f,10,12,17,21)+pulse(f,37,39,40,43)+pulse(f,62,64,65,67);
    const face=StickAct.face(f,[[-36,'focus',0],[-1,'surprise',4],[7,'fear',3],[11,'effort',2],
      [21,'tired',6],[39,'effort',5],[50,'tired',6],[66,'surprise',4],[72,'fear',4]],[look,up],blink);
    face.yaw=track(f,[[-36,.64],[-3,.56],[9,.42],[17,.18],[52,.43],[68,.54],[76,-1],[82,-.88],[92,-.95]]);
    return {...p,offset,rock,face,open:pulse(f,3,11,33,43),tilt:f<0?-.75*p.lean:head-p.lean};
  }
  // Anticipation, launch, ballistic centre of mass and an asymmetric landing.
  function jump(t) {
    const f=t*30, u=(f-14)/18, lift=194, v=4*lift/18, dx=540;
    const flying=u>0&&u<1;
    const hip=flying ? [52+dx*u,-309-4*lift*u*(1-u)] :
      [track(f,[[0,0],[8,-47],[14,52,dx/18],[32,592,dx/18],[38,657],[47,614],[55,625]]),
       track(f,[[0,-300],[9,-202],[14,-309,-v],[32,-309,v],[36,-199],[46,-302],[51,-287],[59,-300]])];
    const lean=track(f,[[0,.055],[10,.47],[16,.137],[24,.19],[32,.047],[38,.49],[49,.025],[58,.06]]);
    const arms={},legs={};
    for(const k of ['L','R']){
      const near=k==='R',side=near?1:-1;
      const x=near?70:-65;
      let boot;
      if(flying){
        const start=pivot([x+toe[0],0],.65);
        const end=pivot([x+620+heel[0],0],-.225,'heel');
        const a=sub(start.end,[52,-309]),b=sub(end.end,[592,-309]);
        const swing=near?[135,127]:[-166,130];
        const rel=a.map((value,i)=>track(f,[[14,value],[near?22:24,swing[i]],[32,b[i]]]));
        const angle=track(f,[[14,.65],[near?21:23,near?.28:1.36],[32,-.225]]);
        boot=foot(add(hip,rel),angle);
      } else if(f<=14) {
        const r=.65*ramp(f,11,14);
        boot=pivot([x+toe[0],0],r,r?'toe':'sole');
      } else {
        const r=-.225*(1-ramp(f,32,near?35:36));
        boot=r?pivot([x+620+heel[0],0],r,'heel'):foot([x+620,-20],0,'sole');
      }
      legs[k]={...StickAct.chain(hip,boot.end,155,155,-1),...boot};
      const root=add(hip,rotate([side*36,-235],lean));
      const upper=track(f,[[0,side*.23-.18],[9,-1.17+side*.21],[15,near?1.15:.45,.205],
        [20,near?1.46:1.14],[30,near?.05:-1],[37,near?.89:-.04],[47,-.52+.27*side],[57,side*.23-.18]]);
      const flex=track(f,[[0,.42],[10,.26],[16,.77],[25,.44],[32,.51],[39,.84],[55,.42]]);
      const joint=add(root,[140*sin(upper),140*cos(upper)]);
      arms[k]={root,joint,end:add(joint,[130*sin(upper+flex),130*cos(upper+flex)])};
    }
    const face=StickAct.face(f,[[0,'focus',0],[6,'effort',4],[16,'surprise',4],[25,'focus',5],
      [32,'effort',2],[45,'relief',8]],[.85,track(f,[[0,.42],[10,-.2],[25,.61],[43,.04]])],pulse(f,32,34,36,39));
    const tilt=track(f,[[0,.08],[10,.17],[16,-.18],[26,.16],[33,.035],[39,.27],[48,-.1],[58,.01]])-lean;
    return {hip,lean,arms,legs,face,tilt,offset:0,rock:[310,-50]};
  }
  const clips={trip,jump};
  function extend(build) {
    const extra=build({add,sub,mix,rotate,track,ramp,pulse,foot,pivot,toe,heel});
    for(const name of Object.keys(extra)) {
      if(Object.hasOwn(clips,name))throw Error('Duplicate sequence '+name);
      clips[name]=extra[name];
    }
  }
  function pose({sequence,t=0,x,y,s=400,flip=1,partner=false,beats,physics}) {
    if(!Object.hasOwn(clips,sequence))throw RangeError('Unknown sequence '+sequence);
    if(![x,y,t,s].every(Number.isFinite)||s<=0||Math.abs(flip)!==1)throw RangeError('Invalid clip placement');
    const p=clips[sequence](t,{partner,beats,physics});
    const stage=([u,v])=>[x+flip*s*(p.offset+u)/1000,y+s*v/1000];
    const local=pt=>{const [u,v]=rotate(sub(pt,p.hip),-p.lean);return [u/1000,v/1000-.3]};
    const world=([u,v])=>stage(add(p.hip,rotate([1000*u,1000*(v+.3)],p.lean)));
    const convert=l=>({root:local(l.root),joint:local(l.joint),end:local(l.end)});
    const legs={},arms={};
    for(const k of ['L','R']){
      const l=p.legs[k],a=convert(p.arms[k]),[u,v]=sub(a.end,a.joint);
      legs[k]={...convert(l),angle:l.rotation-p.lean,contact:l.contact,facing:l.facing};
      arms[k]={...a,angle:(k==='L'?-1:1)*atan2(u,v)};
    }
    return {x:stage(p.hip)[0],y,s,flip,h:-p.hip[1]/1000,lean:p.lean,world,stage,legs,arms,
      open:p.open??0,fingerAngle:p.fingerAngle,face:p.face,tilt:p.tilt,palms:p.palms,props:p.props,
      rock:p.rock&&stage(p.rock),obstacle:p.rock&&obstacle(p.rock).map(stage)};
  }
  function drawHand(ctx,m,k,end) {
    ctx.save();
    ctx.translate(...end);
    ctx.rotate(-m.lean);
    ctx.scale(.001,.001);
    const col=k==='L'?'#c9c4ba':'#fff5d9';
    // The bottom of the palm stays at +30 through the whole opening arc.
    if(m.open>0) {
      ctx.rotate(m.fingerAngle??0);
      ctx.lineCap='round';
      for(const [width,color] of [[20,INK],[9,col]]){
        for(const [x,y] of [[53,20],[47,6],[33,-5]]) {
          line(ctx,5,11,5+m.open*(x-5),11+m.open*(y-11),width,color);
        }
      }
    }
    ellipse(ctx,0,0,26,26);fillStroke(ctx,col,8,INK);
    ctx.restore();
  }
  // Local obstacle outline at scale 1000, grounded at y=0.
  function obstacle([x,y]) {
    return [[x,0],[x,y],[x+28,y-10],[x+50,y+7],[x+65,0]];
  }
  return Object.freeze({pose,trip,jump,drawHand,obstacle,extend});
})();
