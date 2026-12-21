// Interaction kit. One slot per take bounds memory during slider scrubbing.
const StickHarbor=(()=>{
  'use strict';
  const {sin,cos,PI,hypot}=Math;
  const frames={rush:110,gate:89,chair:96,board:114,drop:94,sail:102,crowd:114};
  const settings={rush:['power',.7,1.3,.05,1],gate:['angle',.85,1.5,.05,1.4],
    chair:['give',2,22,1,14],board:['delay',0,.4,.05,.2],drop:['speed',0,850,25,500],
    sail:['wind',0,2,.1,1],crowd:['count',3,12,1,8]};
  const cache=new Map();
  function value(name,physics={}){
    if(!Object.hasOwn(settings,name))throw Error('Unknown harbor scene');
    const [key,lo,hi,,base]=settings[name],v=physics[key]??base;
    if(!Number.isFinite(v)||v<lo||v>hi||(name==='crowd'&&!Number.isInteger(v)))throw RangeError(key);
    return v;
  }
  const ramp=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
  const mix=(a,b,u)=>a.map((x,i)=>lerp(x,b[i],u));
  const materials=Object.freeze({
    glass:{mass:.9,friction:.27,bounce:.12,breakSpeed:1350},
    wood:{mass:1.7,friction:.66,bounce:.26},
    metal:{mass:4.8,friction:.24,bounce:.62}
  });
  function drop(speed){
    const bodies=[{id:'ground',x:0,y:60,w:4000,h:120,fixed:true,bounce:.025}];
    Object.entries(materials).forEach(([id,props],i)=>bodies.push({...props,id,x:(i-1)*374,y:-599,w:153,h:153,
      release:.43,vy:speed,art:id,omega:i===2?.09:i===0?.04:0}));
    return StickWorld.bake({frames:frames.drop,gravity:1730,bodies});
  }
  // Verlet particles with pin, edge, shear and bending constraints.
  // The sample returns a copy, so callers can transform its mesh freely.
  function fabric({cols,rows,dx,dy,pins={},wind=1,frames=102,load=1}){
    if(![cols,rows,frames].every(Number.isInteger)||cols<1||rows<1||frames<1||
      ![dx,dy,wind,load].every(Number.isFinite)||dx<=0||dy<=0||load<=0)throw Error('Invalid fabric');
    const nodes=[],links=[],states=[],hz=120;
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const id=j*cols+i,x=i*dx,y=j*dy;
      const pin=pins[id],mass=id===cols*rows-1?load:1;
      if(pin!=null&&(!Array.isArray(pin)||pin.length!==2||!pin.every(Number.isFinite)))throw Error('Invalid pin');
      nodes.push({x:pin?.[0]??x,y:pin?.[1]??y,px:pin?.[0]??x,py:pin?.[1]??y,w:pin?0:1/mass});
      for(const [a,b,k] of [[-1,0,1],[0,-1,1],[-1,-1,.00085],[1,-1,.00085],[-2,0,.026],[0,-2,.026]]){
        if(i+a<0||i+a>=cols||j+b<0)continue;
        links.push([nodes[id],nodes[id+a+b*cols],hypot(a*dx,b*dy),k]);
      }
    }
    function save(){states.push(nodes.map(p=>[p.x,p.y]))}
    save();
    for(let i=1;i<=4*(frames-1);i++){
      const t=i/hz;
      for(const p of nodes)if(p.w){
        const x=p.x,y=p.y,air=wind*(1.15+sin(t*5.4-y*.008)+.47*sin(t*11-y*.02));
        p.x+=(x-p.px)*.986+air*1650*p.w/(hz*hz);
        p.y+=(y-p.py)*.986+(1520-air*205*p.w)/(hz*hz);
        p.px=x;p.py=y;
      }
      for(let k=0;k<12;k++)for(const [a,b,len,stiff] of links){
        if(a.w+b.w===0)continue;
        const x=b.x-a.x,y=b.y-a.y;
        const d=stiff*(1-len/Math.max(.001,hypot(x,y)))/(a.w+b.w);
        a.x+=x*a.w*d;a.y+=y*a.w*d;b.x-=x*b.w*d;b.y-=y*b.w*d;
      }
      save();
    }
    return t=>{
      if(!Number.isFinite(t))throw Error('Invalid fabric time');
      const n=clamp(t*hz,0,states.length-1),i=Math.floor(n),a=states[i],b=states[i+1]??a;
      return a.map((p,k)=>mix(p,b[k],n-i));
    };
  }
  function sail(wind){
    const cloth=fabric({cols:8,rows:10,dx:39,dy:47,pins:{0:[0,0],7:[273,0]},wind:wind*.31});
    const rope=fabric({cols:1,rows:15,dx:1,dy:38,pins:{0:[0,0]},wind:wind*.57,load:9});
    return {sample:t=>({cloth:cloth(t),rope:rope(t)})};
  }
  // Each lane has its own direction and leader. A follower can slow to
  // match the preceding traveller. Its feet use distance, never wall time.
  function group(t,{count=8,seed=911}={}){
    if(!Number.isFinite(t)||!Number.isInteger(seed))throw Error('Invalid crowd time or seed');
    value('crowd',{count});
    const rand=rng(seed),lanes=[],cast=[];
    for(let i=0;i<count;i++){
      const lane=i%3,flip=lane===1?-1:1,s=[525,652,786][lane]+rand()*38;
      const gait=i%4===0?'run':'walk',stride=s*(gait==='run'?650:360)/800;
      const pace=(gait==='run'?1.48:.96)*(.8+.36*rand()),phase=rand();
      const start=-(lane===0?225:lane===1?25:480)-Math.floor(i/3)*516+rand()*56;
      const x=Math.min(start+pace*stride*t,(lanes[lane]??Infinity)-s*.55);
      lanes[lane]=x;
      cast.push({id:i,x:flip*x,y:[-349,-187,0][lane],s,flip,gait,phase:phase+(x-start)/stride,lane});
    }
    return cast.sort((a,b)=>a.lane-b.lane);
  }
  const at=50/30;
  function rush(power){
    const take=StickFlow.fall(StickFlow.gait,at,{power}),start=take.sample(at);
    const x=start.hip[0]+465*sin(start.lean)+198.5+86,y=start.hip[1]-465*cos(start.lean);
    return {events:take.events,sample(t){
      const p=take.sample(t),u=t-at;
      p.props.ball=[x+Math.abs(u)*(u<0?1920:1380),y+(u<0?0:-580*u+975*u*u)];
      const floor=take.events[0].t;
      p.face=StickAct.face(t,[[0,'calm',0],[.72,'focus',.23],[at-.22,'surprise',.12],[at,'pain',.06],
        [at+.21,'fear',.13],[floor,'pain',.08],[floor+.39,'doubt',.32]],[.8,-.08],ramp(t,at,at+.02)-ramp(t,at+.095,at+.18));
      p.tilt=-.7*p.lean*(1-ramp(u,0,.28))+.13*ramp(u,.46,.74);
      return p;
    }};
  }
  function take(name,physics){
    const v=value(name,physics);
    if(cache.get(name)?.v!==v)cache.set(name,{v,...({rush,drop,sail}[name]?.(v)??{})});
    return cache.get(name);
  }
  StickSequence.extend(({add,rotate,track,foot,pulse})=>{
    function person(hip,lean,boots){
      const arms={},legs={};
      for(const k of ['L','R']){
        const boot=foot(boots[k],0,boots[k][1]===-20?'sole':null);
        legs[k]={...boot,...StickAct.chain(hip,boot.end,155,155,-1)};
        arms[k]={root:add(hip,rotate([k==='R'?32:-32,-235],lean))};
      }
      return {hip,lean,arms,legs,props:{},offset:0};
    }
    function reach(p,k,goal,weight,upper,flex){
      const root=p.arms[k].root;
      const end=add(root,[140*sin(upper)+130*sin(upper+flex),140*cos(upper)+130*cos(upper+flex)]);
      p.arms[k]=StickAct.chain(root,weight?mix(end,goal,weight):end,140,130,1);
    }
    function gate(t,{physics}){
      const angle=value('gate',physics),open=ramp(t,.65,1.79);
      const push=pulse(t,.12,1.06,1.13,1.7),lean=.03+.24*push;
      const p=person([34*push,-296+24*push],lean,{L:[-92,-20],R:[93,-20]});
      const handle=[629-420*cos(open*angle),-484+27*pulse(t,.36,.58,.85,1.11)];
      const grip=pulse(t,.03,.36,1.08,1.36);
      reach(p,'R',handle,grip,.07,.39);
      reach(p,'L',null,0,-.61-.62*push,.38);
      p.props={handle,grip,angle:angle*open};
      p.face=StickAct.face(t,[[0,'focus',0],[.43,'effort',.17],[1.4,'surprise',.18],[2,'joy',.34]],
        [.74,.62-.76*ramp(t,1,1.58)],pulse(t,1.18,1.21,1.28,1.35));
      p.tilt=.16-.21*push-.21*ramp(t,1.1,1.8);
      return p;
    }
    function chair(t,{physics}){
      const give=value('chair',physics),f=t*30;
      const seat=StickSequence.pose({sequence:'sit',x:0,y:0,t,s:1000});
      const u=Math.max(0,t-28/30);
      const sink=give*(1-Math.exp(-6*u)*(cos(16*u)+.375*sin(16*u)))*(1-ramp(f,67,80));
      const hip=seat.world([0,-.3]);hip[1]+=sink;
      const p=person(hip,seat.lean,{L:[-24,-20],R:[78,-20]});
      for(const k of ['L','R']){
        const a=seat.arms[k];
        p.arms[k]=Object.fromEntries(['root','joint','end'].map(j=>[j,add(seat.world(a[j]),[0,sink])]));
      }
      p.props={seat:{...seat.props.seat,y:-145+sink},sink};
      p.face=seat.face;p.tilt=seat.tilt;
      return p;
    }
    function board(time,{physics}){
      const t=time-value('board',physics);
      const door=pulse(t,0,.56,2.51,3.05);
      const x=track(t,[[0,0],[.48,12],[.98,63],[1.4,145],[1.83,228],[2.25,200],[2.48,194]]);
      const y=track(t,[[0,-291],[.52,-264],[1,-257],[1.36,-313],[1.78,-399],[2.06,-369],[2.25,-327],[2.39,-339],[2.53,-335]]);
      const lean=track(t,[[0,.035],[.8,.21],[1.32,.04],[1.69,.015],[1.87,.036],[2.31,-.02],[2.65,.04]]);
      const a=ramp(t,.48,1.05),b=ramp(t,1.06,1.79),d=ramp(t,1.81,2.21);
      const boots={R:[70+148*a+129*d,-20-115*a-80*sin(PI*a)-51*sin(PI*d)],
        L:[-57+324*b,-20-115*b-125*sin(PI*b)]};
      const p=person([x,y],lean,boots);
      const grip=ramp(t,1.63,2.33);
      reach(p,'R',[405,-538],grip,.33+sin(a*PI)*.42,.65);
      reach(p,'L',[416,-615],grip,-.6+.95*b,.54);
      p.props={door,grip,inside:t>=2.23,seatY:Math.max(-296.5,y+112.5-74*cos(lean))};
      for(const leg of Object.values(p.legs))if(Math.abs(leg.end[1]+135)<1e-6)leg.contact='step';
      p.face=StickAct.face(t,[[0,'calm',0],[.37,'focus',.23],[1.18,'effort',.25],[2.11,'relief',.19],[2.68,'calm',.28]],
        [.81,.54-.62*ramp(t,1.03,1.74)],pulse(t,2.22,2.25,2.31,2.37));
      p.tilt=.11-lean-.14*grip;
      return p;
    }
    return {rush:(t,{physics})=>take('rush',physics).sample(t),gate,chair,board};
  });
  return Object.freeze({frames,settings,materials,take,group,fabric});
})();
