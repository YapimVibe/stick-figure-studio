// Two actors, climbing, rolling, dialogue and interactive props.
const StickWorkshop=(()=>{
  'use strict';
  const {PI,sin,cos,hypot}=Math;
  const frames=Object.freeze({push:81,pull:88,climb:111,roll:78,explain:107,car:120,lamp:113,table:123,plane:106,prop:90});
  const side=['L','R'],gap={push:409,pull:470};
  function sample(sequence,t,physics={}){
    if(sequence==='table'){
      const ball=StickDynamics.bounce(Math.max(0,t-.6),{restitution:physics.restitution});
      if(t<.6){
        // Match the launch velocity at release, including the upward flick.
        const u=clamp(t/.6);
        ball.x-=143.4*u*u*(1-u);
        ball.y+=67.2*u*u*(1-u);
        ball.vx=239*u*(3*u-2);ball.vy=-112*u*(3*u-2);
      }
      return ball;
    }
    if(sequence==='prop')return StickDynamics.recoil(t,physics);
    if(sequence==='car'||sequence==='plane'||sequence==='lamp')return StickDynamics[sequence](t,physics);
  }
  const holds=[];
  for(let j=0;j<7;j++)for(const s of [-1,1]){
    holds.push({x:s*111,y:-j*92,foot:true});
    holds.push({x:s*242,y:-482-j*92,foot:false});
  }
  StickSequence.extend(({add,sub,mix,rotate,track,ramp,pulse,foot})=>{
    const sole=x=>foot([x,-20],0,'sole');
    const T=(f,...keys)=>track(f,keys);
    function body(hip,lean,boots={L:sole(-67),R:sole(76)},width=32,front=false){
      const legs={},arms={};
      for(const k of side){
        const sign=k==='L'?-1:1,l=boots[k];
        legs[k]={...StickAct.chain(hip,l.end,155,155,front?-sign:-1),...l};
        arms[k]={root:add(hip,rotate([sign*width,-235],lean))};
      }
      return {hip,lean,arms,legs,offset:0,props:{}};
    }
    function arm(m,k,upper,bend,target,w=0){
      const a=m.arms[k],pt=(v,r,d)=>add(v,[d*sin(r),d*cos(r)]);
      a.joint=pt(a.root,upper,140);a.end=pt(a.joint,upper+bend,130);
      if(w>0)m.arms[k]=StickAct.chain(a.root,mix(a.end,target,w),140,130,1);
    }
    function face(m,f,keys,angle,look=[.88,0],blink=0,yaw=.5){
      m.face=StickAct.face(f,keys,look,blink);m.face.yaw=yaw;
      m.tilt=angle-m.lean;return m;
    }
    function pair(f,partner,pull){
      const dist=pull?gap.pull:gap.push,sign=pull?-1:1;
      const effort=pulse(f,12,26,43,62),delay=partner?(pull?4:-2):0;
      const x=sign*197*ramp(f,18+delay,56+delay);
      const dx=partner?(pull?-1:1):1;
      const speed=sign*dx;
      const drive=pulse(f,12+delay,25+delay,44+delay,64+delay);
      const stride=(k,pos)=>{
        const start=17+delay+((k==='R')===(speed===1)?0:20),u=ramp(f,start,start+16);
        return foot([pos+speed*197*u,-20-56*sin(PI*u)],.29*speed*sin(2*PI*u),u===0||u===1?'sole':null);
      };
      const lean=partner?(pull?.04+.058*drive:.105+.161*drive):
        (pull?.025-.156*drive:.061+.113*drive);
      const hip=[x*dx+(partner?0:sign*(pull?24:14)*drive),-274+41*drive+7*sin(f*.32)*effort];
      const m=body(hip,lean,{L:stride('L',-79),R:stride('R',81)},pull?39:(partner?29:76));
      const grab=pulse(f,2,14,50,61);
      if(pull){
        const anchor=[212-197*ramp(f,20,58),0];
        anchor[1]=-427+37*effort-48*pulse(f,29,39,42,53);
        const hand=partner?[dist-anchor[0],anchor[1]]:anchor;
        arm(m,'R',.23,.68,hand,grab);
        arm(m,'L',-.54-(partner?.43:.93)*drive,.41+drive*.32);
        m.props.grip=hand;
      }else if(!partner){
        const other=pair(f,true,false);
        m.props.grips={};
        for(const k of side){
          if(k==='L'){arm(m,k,-.41-drive*.43,.74);continue}
          const grip=add([dist+other.hip[0],other.hip[1]],rotate([-142.5,-172],other.lean));
          arm(m,k,k==='L'?.16:-.39,.61,grip,grab);m.props.grips[k]=grip;
        }
      }else{
        arm(m,'L',.29+.88*drive,.4+.22*drive);
        arm(m,'R',.15+.42*drive,.51+.23*drive);
      }
      m.props.joined=f>=14&&f<=50;
      const glance=!pull&&partner?pulse(f,42,59,74,81):0;
      return face(m,f,[[0,'calm',0],[6,'focus',6],[partner?19:13,partner?'surprise':'strain',5],
        [31,'strain',6],[56,partner?'doubt':'relief',12]],lean*.46,[.89-1.8*glance,.18],pulse(f,24,26,27,30),.59-1.23*glance);
    }
    // Switch a single hold per phase. The other three contacts stay fixed.
    function climb(f){
      const q=clamp((f-4)/16,0,6),n=Math.floor(q),u=q-n;
      const progress=n+ramp(u,.33,.95);
      const hip=[19*cos(PI*q),-156-92*progress+8*sin(PI*u)**2];
      const lean=.055*sin(PI*q);
      const boots={},hands={},grips={};
      for(const k of side){
        const s=k==='L'?-1:1;
        for(const leg of [false,true]){
          const first=(k==='L')===leg?0:1;
          const last=Math.floor((n-first)/2)*2+first;
          const move=last===n?ramp(u,leg?.51:.01,leg?.97:.46):1;
          const begin=Math.max(0,last-1),end=Math.max(0,last+1);
          const step=lerp(begin,end,move),swing=sin(PI*move);
          if(leg){
            boots[k]=foot([s*(111+67*swing),-20-92*step],0,swing<1e-7?'hold':null);
            boots[k].facing=s;
          }else{
            hands[k]=[s*(242+19*swing),-482-92*step];
            grips[k]=swing<1e-7;
          }
        }
      }
      const m=body(hip,lean,boots,94,true);
      for(const k of side)m.arms[k]=StickAct.chain(m.arms[k].root,hands[k],140,130,k==='L'?1:-1);
      m.props.grips=grips;
      return face(m,f,[[0,'focus',0],[32,'strain',6],[56,'focus',7],[94,'relief',12]],lean*.36,
        [.66*cos(PI*q),-.85],pulse(f,46,48,49,51),.19*cos(PI*q));
    }
    function tuck(){
      const m=body([0,-137],1.059,{L:sole(-50),R:sole(62)});
      for(const k of side){
        const a=m.arms[k];m.arms[k]=StickAct.chain(a.root,[k==='L'?277:355,-30],140,130,1);
      }
      return m;
    }
    const folded=tuck();
    // Support of the tucked silhouette along gravity. Integrating the support
    // distance gives the translation of a body rolling without slipping.
    const hull=[[[0,0],0],[rotate([0,-465],folded.lean),198.5],
      [rotate([0,-74],folded.lean),112.5],[rotate([0,-220],folded.lean),112.5]];
    for(const k of side){
      for(const [pt,r] of [[folded.arms[k].end,30],[folded.arms[k].joint,14],[folded.legs[k].joint,14]])
        hull.push([sub(pt,folded.hip),r]);
      for(const pt of [[-27.5,20],[52.5,20],[6,-18],[-22,-13],[27,-5]])
        hull.push([add(sub(folded.legs[k].end,folded.hip),pt),0]);
    }
    function support(theta){
      let h=-Infinity;
      for(const [[x,y],r] of hull)h=Math.max(h,x*sin(theta)+y*cos(theta)+r);
      return h;
    }
    const arc=[0],delta=2*PI/1024;
    for(let i=1;i<=1024;i++)arc.push(arc[i-1]+delta*support((i-.5)*delta));
    function roll(f){
      const u=ramp(f,18,54),theta=2*PI*u;
      if(f<18||f>54){
        const fold=pulse(f,0,18,54,73);
        const hip=[0,-291+154*fold];
        const m=body(hip,.04+1.019*fold,{L:sole(-50),R:sole(62)});
        for(const k of side){
          const dir=k==='L'?-1:1;
          arm(m,k,dir*.46+fold*.2,.46,add(m.arms[k].root,sub(folded.arms[k].end,folded.arms[k].root)),ramp(fold,.31,1));
        }
        m.offset=f>54?arc.at(-1):0;
        return face(m,f,[[0,'focus',0],[54,'strain',0],[65,'joy',9]],.05+.81*fold,[.7,.46]);
      }
      const i=Math.min(1023,Math.floor(u*1024));
      const hip=[lerp(arc[i],arc[i+1],1024*u-i),-support(theta)];
      const transform=p=>add(hip,rotate(sub(p,folded.hip),theta));
      const chain=l=>({root:transform(l.root),joint:transform(l.joint),end:transform(l.end)});
      const m={hip,lean:folded.lean+theta,arms:{},legs:{},offset:0,props:{theta}};
      for(const k of side){
        m.arms[k]=chain(folded.arms[k]);
        m.legs[k]={...chain(folded.legs[k]),rotation:theta,contact:null};
      }
      return face(m,f,[[0,'focus',0],[21,'strain',6]],.86+theta,[.7,.46],pulse(f,23,27,39,47));
    }
    function explain(f,beats){
      const marks=beats??[.33,.52,.85,1.34,1.61,1.83,2.48,2.76,2.92];
      const beat=(width,lead=0)=>marks.reduce((v,t)=>Math.max(v,pulse(f,30*t-width-lead,30*t-lead,30*t+.3-lead,30*t+width-lead)),0);
      const speak=beat(3),gesture=beat(7,2),nod=beat(5,-2);
      const a=pulse(f,2,12,20,31),b=pulse(f,31,42,53,66),d=pulse(f,64,75,87,101);
      const m=body([17*a-24*b+15*d,-292+8*nod],.025+.11*a-.12*b+.093*d);
      arm(m,'R',.14+.43*a+.23*b+1.06*d+.19*gesture,.42+1.37*a+1.57*b+.21*d);
      arm(m,'L',-.56-.28*a-.86*b+.46*d,.45+.31*b+.49*d);
      face(m,f,[[0,'calm',0],[29,'doubt',7],[61,'surprise',8],[86,'calm',9]],
        .05+.113*nod-.25*b,[.73-1.3*b,.12-.53*b],pulse(f,25,27,28,31)+pulse(f,62,64,65,68),.57-.76*b);
      m.open=Math.max(a,b,d);m.fingerAngle=-.86*a-.58*b-.23*d;
      m.face.acting[8]=speak*(31+7*cos(f*.33));m.face.acting[6]=31+10*d+8*a;
      return m;
    }
    function interact(f,name,physics){
      const state=sample(name,f/30,physics),lamp=name==='lamp',gun=name==='prop';
      const w=lamp?pulse(f,0,8,22,35):gun?1:1-ramp(f,18,30);
      const pull=lamp?state.pull:0;
      const lean=gun?.087+state.angle*.27:.09+.136*pull;
      const m=body([12*pull,-288+47*pull],lean);
      const target=lamp?state.cord:gun?state.grip:[state.x-68,state.y];
      arm(m,'R',.05,.41,target,w);
      if(gun)arm(m,'L',.32,.72,add(target,rotate([48,-25],state.angle)),1);
      else arm(m,'L',-.55-.37*pull,.61);
      m.props[name]=state;
      const gaze=lamp?[.66,-.59]:gun?[.95,.1]:StickAct.gaze(m,[state.x,state.y]);
      return face(m,f,[[0,'focus',0],[lamp?18:gun?26:32,gun?'strain':'surprise',5],[gun?66:53,'calm',10]],
        lamp?-.18:gun?.05+state.angle*.18:.11+.19*ramp(f,22,55),gaze,
        gun?pulse(f,25,27,28,31)+pulse(f,49,51,52,55):pulse(f,40,42,43,46));
    }
    const clips={push:(f,o)=>pair(f,o.partner,false),pull:(f,o)=>pair(f,o.partner,true),
      climb,roll,explain:(f,o)=>explain(f,o.beats)};
    for(const name of ['lamp','table','prop'])clips[name]=(f,o)=>interact(f,name,o.physics);
    return Object.fromEntries(Object.entries(clips).map(([k,fn])=>[k,(t,o)=>fn(clamp(t*30,0,frames[k]-1),o)]));
  });
  return Object.freeze({frames,gap,sample,holds});
})();
