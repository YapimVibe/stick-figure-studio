// Both people use the same rigid prop. All socket positions are expressed in
// the sender's stage, before the camera and optional mirroring.
const StickDelivery=(()=>{
  'use strict';
  const {sin,cos,atan2,PI}=Math;
  function plan({item='letter',weight,height,steps=4,delay=.2}={}){
    if(!Number.isInteger(steps)||steps<2||steps>8||!Number.isFinite(delay)||delay<0||delay>1)
      throw RangeError('Invalid delivery timing');
    if(item==='cup')throw RangeError('The drinking cup requires a pickup shot');
    const pickup=StickPickup.plan({item,weight,height,steps:1});
    const span={letter:157,vial:123,parcel:143}[item];
    const distance=225*steps,receiverX=distance+528+span;
    // Initial acceleration costs three frames. The subsequent phase is the
    // same as a regular .96 Hz walk and ends at the next full heel strike.
    const depart=pickup.cues.heel+66/30,arrive=depart+steps/1.92+3/30;
    const contact=arrive+1+Math.round(delay*30)/30;
    const cues={touch:pickup.cues.contact,lift:pickup.cues.lift,depart,arrive,
      offer:arrive+21/30,contact,loaded:contact+6/30,release:contact+13/30,inspect:contact+34/30};
    return {item,weight:pickup.weight,height:pickup.height,steps,span,distance,receiverX,cues,
      startX:pickup.startX,frames:Math.ceil(contact*30+56)};
  }
  const vec=(q,d)=>[d*sin(q),d*cos(q)];
  const theta=(a,b)=>atan2(b[0]-a[0],b[1]-a[1]);
  let stateAt;
  StickSequence.extend(({add,rotate,mix,ramp,pulse,foot,pivot,toe})=>{
    // The near arm blends in angle space before contact. Once gripped, only
    // the wrist target is authoritative. The elbow stays on the same branch.
    function arm(root,target,reach,upper=.02,curl=.52){
      if(reach>0){
        const ik=StickAct.chain(root,target,140,130,1);
        const a=theta(root,ik.joint);
        upper=lerp(upper,a,reach);
        curl=lerp(curl,theta(ik.joint,target)-a,reach);
      }
      const joint=add(root,vec(upper,140));
      return {root,joint,end:add(joint,vec(upper+curl,130))};
    }
    const leg=(hip,p)=>({...StickAct.chain(hip,p.end,155,155,-1),...p});
    function stance(x,y,lean,left,right){
      const hip=[x,y];
      return {hip,lean,arms:{},offset:0,legs:{
        L:leg(hip,foot([left,-20],0,'sole')),R:leg(hip,foot([right,-20],0,'sole'))}};
    }
    function shoulder(p,x){return add(p.hip,rotate([x,-235],p.lean))}
    function leftArm(p,swing,curl){
      p.arms.L=arm(shoulder(p,-48),null,0,swing,curl);
    }
    // After the pickup, bring the last double support into the walk.
    // The lead foot starts flat. Only the rear heel lifts at push-off.
    function carryBody(f,land,g,info,initial){
      const {distance,steps}=info;
      const cycle=.032*(f<=0?0:f<6?f*f/12:f-3);
      const phase=Math.min(steps/2,cycle);
      const walk=StickMotion.pose({gait:'walk',phase,x:450*phase,y:0,s:1000});
      const blend=ramp(f,-12,0),hip=mix(initial.hip,[walk.x,-1000*walk.h],blend);
      const p={hip,lean:lerp(initial.lean,walk.lean,blend),arms:{},legs:{},offset:0};
      if(land>=0){
        const drift=ramp(land,8,24),relax=ramp(g,23,39);
        const stop=StickPickup.sample((1/1.92)+Math.min(land,13)/30,{steps:1});
        p.hip=[distance+lerp(stop.hip[0],19,drift)-12*relax,lerp(stop.hip[1],-287,drift)-13*relax];
        p.lean=lerp(stop.lean,.123,drift)-.11*relax;
        for(const k of ['L','R']){
          const a=stop.legs[steps%2?(k==='R'?'L':'R'):k];
          p.legs[k]=leg(p.hip,foot(add(a.end,[distance,0]),a.rotation,a.contact));
        }
      }else{
        for(const k of ['L','R']){
          const a=walk.legs[k];
          let boot=foot(walk.world(a.end),walk.lean+a.angle,a.contact);
          if(k==='R'&&phase<.09)boot=foot([121.25,-20],0,'sole');
          if(k==='L'&&phase<.1)boot=pivot([-103.75+toe[0],0],boot.rotation*ramp(phase,0,.08));
          p.legs[k]=leg(hip,boot);
        }
      }
      const a=initial.arms.L;
      const swing=theta(a.root,a.joint),curl=theta(a.joint,a.end)-swing;
      const s=ramp(f,-5,9)*(1-ramp(land,0,15));
      const pump=cos(2*PI*(phase-.025));
      leftArm(p,lerp(lerp(swing,-.68,ramp(land,1,15)),-.34+.51*pump,s),
        lerp(curl,.51+.18*pump,s));
      return p;
    }
    function sample(t,physics){
      if(!Number.isFinite(t))throw RangeError('Invalid delivery time');
      const info=plan(physics),{cues,receiverX,span,distance,item,weight,height}=info;
      const f=(t-cues.depart)*30,land=(t-cues.arrive)*30,g=(t-cues.contact)*30;
      const base=StickPickup.sample(Math.min(t,cues.depart-12/30),{steps:1,item,weight,height});
      const w=weight-.5,load=pulse(g,3,10,11,23),take=ramp(g,16,34);
      const receive=ramp(g,-15,0),leanIn=pulse(g,-17,0,13,33);
      const shift=pulse(t,cues.lift,cues.depart,cues.arrive-.7,cues.arrive);
      const b=stance(6+18*leanIn-13*shift,-304+15*leanIn+13*w*load+8*shift,
        .015+.12*leanIn-.04*take+.047*shift,-83,104);
      leftArm(b,-.59-.32*leanIn+.08*take,.37+.22*take);
      let a=base,socket=base.props.socket,angle=base.props.angle,grip=base.props.grip;
      let reach=base.props.reach;
      if(f>=-12){
        a=carryBody(f,land,g,info,base);
        const settled=ramp(f,-12,0),offer=ramp(land,4,21);
        const gait=ramp(f,0,9)*(1-ramp(land,-5,8));
        const wave=sin(2*PI*.032*(f-3));
        const carried=add(a.hip,[217+8*wave*gait,-177+23*w+8*gait*wave]);
        socket=mix(base.props.socket,carried,settled);
        angle=lerp(angle,-.055+.042*wave*gait,settled)*(1-offer)+.15*take;
        const presented=[distance+264+47*take,-491+16*w*load-(115-24*w)*take];
        socket=mix(socket,presented,offer);
        grip=1-ramp(g,7,13);reach=1-ramp(g,13,28);
        // The released wrist opens away from the original spot. It must
        // never be dragged after the retreating prop by a residual IK blend.
        const target=g>13?[distance+264,-491+16*w*load]:socket;
        a.arms.R=arm(shoulder(a,48),target,reach,-.15,.65);
        const glance=pulse(land,3,16,24,32)+pulse(g,4,11,12,24);
        const eyes=mix(base.face.look,[.83,.04+.51*glance],ramp(f,-11,-6));
        a.face=StickAct.face(g,[[0,'focus',5],[18,'relief',8]],eyes,pulse(f,-4,-2,-2,1));
        a.face.acting=mix(base.face.acting,a.face.acting,ramp(f,-10,0));
        a.tilt=lerp(base.tilt,-.75*a.lean+.105*glance,ramp(f,-10,0));
      }
      const far=add(socket,rotate([span,0],angle));
      const goal=[receiverX-far[0],far[1]];
      // Reach toward the future receiving position before the offer arrives.
      b.arms.R=arm(shoulder(b,48),mix([264,-491],goal,ramp(g,-8,0)),receive,-.18,.57);
      const notice=ramp(land,-32,-20),look=ramp(g,-17,-7);
      b.face=StickAct.face(g,[[-56,'focus',7],[4,'effort',6],[23,'surprise',6],[38,'joy',9]],
        [.47+.3*notice,.03+.48*look],pulse(f,-37,-35,-35,-32)+pulse(g,-27,-25,-25,-22)+pulse(g,15,17,17,20));
      b.tilt=-.75*b.lean+.15*look-.13*pulse(g,20,27,31,41);
      const owner=t<cues.lift?'table':t<cues.contact?'sender':t<cues.release?'both':'receiver';
      const props={item,socket,far,angle,owner,tableY:72-height,grip,reach};
      a.props=props;b.props={...props,grip:ramp(g,0,6),reach:receive};
      return {a,b,props,info};
    }
    stateAt=sample;
    return {delivery(t,{partner,physics}){
      const pair=sample(t,physics);return partner?pair.b:pair.a;
    }};
  });
  function draw(ctx,{x,y,t=0,s=1000,flip=1,physics,...style},
      {drawActor=drawStick,drawTable=StickPickup.table,drawObject=StickPickup.object,receiver={}}={}){
    if(![x,y,s].every(Number.isFinite)||s<=0||Math.abs(flip)!==1)throw RangeError('Invalid placement');
    const {props,info}=stateAt(t,physics),cast=[];
    ctx.save();ctx.translate(x,y);ctx.scale(flip*s/1000,s/1000);
    drawTable(ctx,props.tableY);
    ctx.save();ctx.translate(...props.socket);ctx.rotate(props.angle);drawObject(ctx,props);ctx.restore();
    for(const partner of [false,true]){
      const opts={hat:'none',...(partner?{cols:['#e16b36','#ffbd50'],...receiver}:style),
        sequence:'delivery',t,physics,partner,x:partner?info.receiverX:0,y:0,s:1000,flip:partner?-1:1};
      const pose=StickSequence.pose(opts),p=pose.props;
      opts.hand=(c,k,end)=>{
        if(k==='L')return StickSequence.drawHand(c,pose,k,end);
        c.save();c.translate(...end);c.rotate(-pose.lean);c.scale(.001,.001);
        StickStage.hand(c,lerp(.7,p.grip,p.reach),(partner?-p.angle:p.owner==='receiver'?0:p.angle)*p.reach+.7*(1-p.reach));
        c.restore();
      };
      cast.push(drawActor(ctx,opts));
    }
    ctx.restore();
    return {cast,props,info};
  }
  return Object.freeze({plan,draw,sample:(t,physics)=>stateAt(t,physics)});
})();
