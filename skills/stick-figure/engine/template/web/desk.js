// Standing close-ups. Distances are in 1/1000 of actor scale, positive Y down.
// Every contact, including the instant of a strike, uses the same local clock.
const StickDesk=(()=>{
  'use strict';
  const timing={
    cards:[136,{first:29,second:71,third:113}],
    dial:[94,{grasp:18,turn:38,reverse:55,stop:68,release:74}],
    phone:[120,{grasp:19,lift:25,listen:44,lower:81,replace:101,release:106}],
    circle:[88,{touch:22,close:63,lift:67}],
    gavel:[78,{rise:22,strike:33,settle:47}],
    stamp:[76,{rise:23,strike:34,lift:42}]
  };
  function plan(physics={}){
    if(physics.approach!==undefined)return StickApproach.plan(physics);
    const {action,duration}=physics;
    if(!Object.hasOwn(timing,action))throw RangeError('Unknown desk action');
    const [n,events]=timing[action],seconds=duration??n/30;
    if(!Number.isFinite(seconds)||seconds<=0)throw RangeError('Invalid desk duration');
    const cues=Object.fromEntries(Object.entries(events).map(([name,f])=>[name,seconds*f/n]));
    return {duration:seconds,frames:Math.ceil(seconds*30),cues};
  }
  let standing;
  function sample(t,physics){
    return physics.approach===undefined?standing(t,physics):StickApproach.sample(t,physics);
  }
  StickSequence.extend(({foot,add,rotate,pulse,track,ramp,mix})=>{
    const {cos,sin,PI}=Math;
    standing=(t,physics)=>{
      const {action}=physics,clock=plan(physics),f=clamp(t/clock.duration)*timing[action][0];
      const T=(...keys)=>track(f,keys);
      const card=action==='cards',phone=action==='phone',dial=action==='dial',mark=action==='circle';
      const j=Math.min(2,Math.floor(f/42)),u=f-j*42;
      const work=card?pulse(u,0,21,33,42):dial?pulse(f,0,16,73,93):
        phone?pulse(f,0,17,27,46)+pulse(f,81,98,105,119):
        mark?pulse(f,0,21,67,87):pulse(f,17,33,39,69);
      const push=card?work*(.62+.19*j):work;
      const impact=mark||dial||card||phone?0:pulse(f,25,34,35,47);
      const listen=phone?pulse(f,26,44,81,100):0;
      const call=phone&&physics.call;
      const nod=call?listen*call.amount*(.063*call.attention[0]+.041*call.speaking[0]):0;
      const hip=[23*push-12*listen,-297+15*push+17*impact+nod*41];
      const lean=.025+(dial ? .112:.209)*push-.09*listen;
      const head=add(hip,rotate([0,-465],lean));
      const tilt=-.72*lean+.117*work+.12*listen+nod;
      const props={action,f,cues:clock.cues,angle:0,grip:1,reach:1,impact};
      let aim,focus,expression,returnPoint;
      if(card){
        const moved=ramp(u,12,29),carry=4*moved*(1-moved);
        props.index=j;
        props.cards=[0,1,2].map(i=>{
          const v=i<j?1:i>j?0:moved;
          const y=i===j?carry:0;
          return {point:[180+(82+58*i)*v,-423-4*(2-i)*(1-v)-65*y],angle:-.19*y};
        });
        aim=props.cards[j].point;
        props.grip=pulse(u,9,12,29,32);
        props.reach=(j===0?ramp(u,0,9):1)*(1-ramp(u,32,j===2?48:42));
        const next=props.cards[j+1]?.point;
        if(next){
          const v=ramp(u,32,42);
          returnPoint=mix(aim,next,v);
          returnPoint[1]-=4*v*(1-v)*49;
        }
        focus=mix(aim,next??[320,-480],ramp(u,27,38));
        expression=[[0,'focus',6],[116,'doubt',9]];
      }else if(dial){
        const angle=T([0,0],[21,0],[38,1.85],[42,1.85],[55,-.43],[58,-.43],[68,.61]);
        props.center=[318,-524];props.angle=angle;
        aim=add(props.center,rotate([-48,0],angle));
        props.reach=pulse(f,1,18,74,93);props.grip=pulse(f,18,21,69,74);
        focus=mix(props.center,aim,.78);expression=[[0,'focus',5],[38,'doubt',6],[69,'relief',9]];
      }else if(phone){
        const up=pulse(f,25,44,81,101);
        const ear=add(head,rotate([186,13],lean+tilt));
        const angle=lerp(.04,1.35+lean+tilt,up);
        const socket=add(ear,rotate([96,-26],angle));
        aim=mix([268,-446],socket,up);
        aim[0]+=47*4*up*(1-up);
        props.ear=ear;props.angle=angle;props.lift=up;
        props.reach=pulse(f,2,19,106,120);props.grip=pulse(f,19,25,101,106);
        focus=mix(aim,[620,-790],listen);
        expression=[[0,'surprise',5],[14,'focus',8],[48,'doubt',9],[70,'fear',7],[88,'focus',9]];
      }else if(mark){
        const v=ramp(f,22,63),a=-PI/2+2*PI*v;
        const lift=1-pulse(f,2,22,67,86);
        props.progress=v;props.center=[313,-421];
        props.tip=add(props.center,[62*cos(a)-54*lift,34*sin(a)-63*lift]);
        props.angle=.39+.16*sin(a);
        aim=add(props.tip,rotate([0,-73],-props.angle));
        focus=props.tip;expression=[[0,'doubt',4],[16,'focus',6],[67,'surprise',7]];
      }else if(action==='gavel'){
        const a=T([0,-.29],[9,-.18],[22,-1.17],[26,-1.14],[33,0,.17],[37,-.28],[47,0]);
        props.angle=Math.min(0,a);
        aim=[T([0,214],[22,180],[33,251],[39,246],[47,251]),
          T([0,-478],[23,-556],[33,-452,16],[38,-469],[47,-452])];
        aim[1]=Math.min(-452,aim[1]);
        props.mallet=add(aim,rotate([129,0],props.angle));
        focus=[380,-398];expression=[[0,'focus',4],[21,'angry',6],[43,'calm',12]];
      }else{
        const y=T([0,-508],[14,-493],[23,-575],[34,-468,15],[42,-468],[56,-542],[74,-516]);
        aim=[T([0,217],[23,284],[34,307],[42,307],[65,243]),Math.min(y,-468)];
        props.print=f>=34;focus=[307,-395];
        expression=[[0,'focus',5],[26,'effort',7],[48,'relief',10]];
      }
      props.socket=aim;
      const arms={},legs={};
      for(const [k,side] of [['L',-1],['R',1]]){
        const boot=foot([side*86,-20],0,'sole');
        legs[k]={...StickAct.chain(hip,boot.end,155,155,-1),...boot};
        const root=add(hip,rotate([side*73,-235],lean));
        const a=side<0?-.55-.39*work+.16*listen:physics.walkIn?-.17:.08;
        const elbow=add(root,rotate([0,140],-a));
        const end=add(elbow,rotate([0,130],-a-.46));
        if(side<0)arms[k]={root,joint:elbow,end};
        else{
          const returning=returnPoint&&u>=32;
          const wrist=returning?returnPoint:mix(end,aim,props.reach);
          if(physics.walkIn&&!returning)wrist[1]-=4*props.reach*(1-props.reach)*48;
          arms[k]=StickAct.chain(root,wrist,140,130,1);
        }
      }
      const [dx,dy]=rotate([focus[0]-head[0],focus[1]-head[1]],-lean-tilt);
      const len=Math.max(1,Math.hypot(dx,dy));
      const blink=pulse(f,5,7,7,10)+(phone?pulse(f,61,63,63,66):.77*impact);
      const gaze=ramp(f,0,6);
      const look=mix([.77,-.04],[.87*dx/len,.87*dy/len],gaze);
      const face=StickAct.face(f,expression,look,blink);
      if(call){
        face.acting[8]=lerp(face.acting[8],call.who===0?call.opening:0,call.amount);
        face.look[1]+=nod*1.4;
      }
      return {hip,arms,legs,lean,offset:0,props,face,tilt};
    };
    return {desk:(t,{physics})=>sample(t,physics)};
  });
  return Object.freeze({plan,sample});
})();
