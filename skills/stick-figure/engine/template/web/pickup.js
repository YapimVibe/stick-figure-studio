// A walk that ends at the table, with one clock for feet, gaze, hand and prop.
// x,y locate the final stance, not the first frame. +Y down, 1000 units per s.
const StickPickup=(()=>{
  'use strict';
  const {sin,cos,atan2,PI}=Math;
  const presets={
    letter:{weight:.6,reaction:'surprise'},
    cup:{weight:1,reaction:'calm'},
    vial:{weight:.9,reaction:'doubt'},
    parcel:{weight:1.45,reaction:'joy'}
  };
  function plan({steps=3,item='letter',weight,height=430,hold=.7}={}){
    if(!Object.hasOwn(presets,item))throw RangeError('Unknown pickup prop');
    weight=weight??presets[item].weight;
    if(!Number.isInteger(steps)||steps<1||steps>5||![weight,height,hold].every(Number.isFinite)
        ||weight<.5||weight>1.5||height<410||height>450||hold<0||hold>4)
      throw RangeError('Invalid pickup parameters');
    const stop=steps/.96/2,extra=Math.round(30*hold)+(item==='cup'?48:0);
    const times={notice:-15,heel:0,contact:24,lift:30,inspect:54,lower:60+extra,land:82+extra,release:88+extra};
    if(item==='cup')Object.assign(times,{sipStart:70,swallow:88+(extra-48)/2,sipEnd:46+extra});
    const cues=Object.fromEntries(Object.entries(times).map(([k,f])=>[k,stop+f/30]));
    return {steps,item,weight,height,extra,cues,frames:Math.ceil(stop*30+111+extra),startX:-225*steps};
  }
  // A cylindrical tumbler in side view. Its left lip is (0,-82) relative
  // to the grip. The waterline is horizontal in world space. Once the
  // water reaches the lip, only the volume that still fits can return.
  const rim=[0,-82],depth=144,halfWidth=52;
  function water(angle,peak){
    const fraction=Math.min(.72,1-halfWidth*Math.tan(peak)/depth);
    const mid=62-depth*fraction,slope=-Math.tan(angle)*halfWidth;
    return {fraction,left:mid-slope,right:mid+slope};
  }
  function glass(c,{liquid=water(0,0)}){
    rrect(c,0,-82,120,150,8);fillStroke(c,'#d8f7ffdd',8,INK);
    const {left,right}=liquid;
    path(c,[[8,left],[112,right],[112,62],[8,62]]);
    fillStroke(c,'#49abe1',0);
    line(c,8,left,112,right,5,'#19739e');
    line(c,95,-57,95,36,7,'#ffffffbf');
    line(c,0,-82,120,-82,8,INK);
  }
  let pickupPose;
  StickSequence.extend(({add,rotate,mix,ramp,track,pulse,foot,pivot,heel,toe})=>{
    function sample(t,{physics}){
      const {item,height,weight,cues,extra,startX}=plan(physics);
      const frame=(t-cues.heel)*30,w=weight-.5;
      // At a named contact, a round trip through seconds can land a few
      // ulps before the integral frame on which ownership changes.
      const f=Math.abs(frame-Math.round(frame))<1e-9?Math.round(frame):frame;
      // Keep the incoming heel strike at phase zero for both odd and even step counts.
      const m=StickMotion.pose({x:0,y:0,s:1000,gait:'walk',t:Math.min(f,0)/30});
      const hip=f<0?[m.x,-1000*m.h]:[
        track(f,[[0,0,14.4],[5,33],[13,17],[25,29],[32,30],[48,5-6*w],[58+extra,7],
          [81+extra,30],[92+extra,17],[106+extra,9]]),
        track(f,[[0,-301.25,6.6],[4,-281],[13,-299],[26,-280],[31,-280+17*w],
          [46,-297],[54,-298],[63+extra,-299],[82+extra,-278],[90+extra,-285],[107+extra,-302]])];
      const bend=pulse(f,7,23,32,47)+pulse(f,60+extra,81+extra,89+extra,105+extra);
      const effort=pulse(f,28,34,38,47);
      const recoil=pulse(f,37,48,49,60);
      const lean=f<0?m.lean:track(f,[[0,m.lean,.00467],[6,.087],[14,.035],[48,.006],[106+extra,.025]])
        +.179*bend+.048*w*effort-.046*w*recoil;
      const legs={},arms={};
      for(const k of ['L','R']){
        const l=m.legs[k],angle=l.angle+m.lean;
        let shoe=foot(m.world(l.end),angle,l.contact);
        if(f>=0){
          // The two ground anchors are invariant as the rear heel comes down.
          const front=k==='R',end=front?4:9;
          const r=track(f,[[0,angle,front ? .0512 : .10],[end,0]]);
          shoe=f>=end?foot([front?121.25:-103.75,-20],0,'sole'):
            pivot([front?121.25+heel[0]:-103.75+toe[0],0],r,front?'heel':'toe');
        }
        legs[k]={...StickAct.chain(hip,shoe.end,155,155,-1),...shoe};
      }
      const lift=pulse(f,30,52,60+extra,82+extra);
      const travel=pulse(f,34,54,60+extra,78+extra);
      let angle=(-.14+.025*w)*travel-.065*recoil+.04*pulse(f,51,57,60+extra,70+extra);
      let socket=[264-44*travel+10*effort*ramp(f,30,36), -height-(613-height-23*w)*lift-9*recoil];
      const grip=pulse(f,24,30,82+extra,88+extra);
      const reach=pulse(f,5,24,88+extra,106+extra);
      const cup=item==='cup';
      const sipPeak=86+(extra-48)/2;
      const sip=cup?pulse(f,54,70,46+extra,60+extra):0;
      const tip=cup?pulse(f,70,sipPeak,sipPeak+3,46+extra):0;
      const swallow=cup?pulse(f,sipPeak-1,sipPeak+2,sipPeak+3,sipPeak+7):0;
      const tilt=.135*pulse(f,-10,8,31,53)+.12*pulse(f,61+extra,81+extra,92+extra,108+extra)
        -.77*lean-.1*sip-.18*tip+.037*swallow;
      const head=add(hip,rotate([0,-465],lean));
      const detail={};
      const blink=pulse(f,9,11,11,14)+pulse(f,89+extra,91+extra,91+extra,94+extra);
      const face=StickAct.face(f,[[-15,'focus',7],[28,'effort',5],[39,'focus',6],
        [51,presets[item].reaction,5],[62+extra,'focus',9],[91+extra,'relief',10]],undefined,blink);
      if(cup){
        // Match the face renderer's yaw, mouth width and opening. Rotate
        // around the lip throughout the sip, not around the wrist.
        const yaw=.69*sip,open=10*sip-5*swallow,width=23;
        face.yaw=yaw;
        face.blink=Math.max(blink,pulse(f,74,80,37+extra,45+extra));
        face.acting[6]=lerp(face.acting[6],width,sip);
        face.acting[7]=lerp(face.acting[7],0,sip);
        face.acting[8]=lerp(face.acting[8],open,sip);
        face.acting[10]*=1-sip;
        face.round=sip;
        const lip=add(head,rotate(StickAct.mouth(face,1),tilt+lean));
        angle=lerp(angle,-.27,sip)-.65*tip;
        const above=rotate(rim,angle);
        socket=mix(socket,[lip[0]-above[0],lip[1]-above[1]],sip);
        const peak=f>=sipPeak ? .92:.27*sip+.65*tip;
        Object.assign(detail,{lip,rim:add(socket,above),drinking:sip===1,swallow,
          liquid:water(angle,peak)});
      }else if(item==='vial'){
        // The glass turns first. The liquid oscillates around world level
        // after acceleration, braking and set-down.
        const wave=(at,amount)=>{
          const t=(f-at)/30;
          return t<0?0:amount*sin(19*t)*Math.exp(-4.6*t);
        };
        detail.slosh=wave(30,.19)-wave(49,.23)-wave(60+extra,.16)+wave(82+extra,.24);
      }
      // Interpolate angles into the contact solution, never segment lengths.
      for(const k of ['L','R']){
        const a=m.arms[k],near=k==='R';
        const shoulder=a.root.map((x,i)=>1000*x+(i?300:0));
        const origin=mix(shoulder,[near?48:-48,-235],ramp(f,0,12));
        const root=add(hip,rotate(origin,lean));
        const theta=(p,q)=>atan2(q[0]-p[0],q[1]-p[1]);
        const v=(q,d)=>[d*sin(q),d*cos(q)];
        const start=theta(a.root,a.joint),elbow=theta(a.joint,a.end)-start;
        const settle=ramp(f,0,near?14:19);
        let upper=lerp(start,near?.045:-.67,settle)-(near ? 0 : .23*bend+.16*effort);
        let curl=lerp(elbow,near?.52:.38,settle);
        if(near&&reach>0){
          const ik=StickAct.chain(root,socket,140,130,1);
          const target=theta(root,ik.joint);
          upper=lerp(upper,target,reach);
          curl=lerp(curl,theta(ik.joint,ik.end)-target,reach);
        }
        const joint=add(root,v(upper,140));
        arms[k]={root,joint,end:add(joint,v(upper+curl,130))};
      }
      const gaze=ramp(f,-15,-11);
      const focus=add(socket,rotate(item==='vial'?[66,5]:cup?[60,-35]:[82,13],angle));
      const [dx,dy]=rotate([focus[0]-head[0],focus[1]-head[1]],-tilt-lean);
      const dist=Math.hypot(dx,dy);
      face.look=mix([.51,0],[.86*dx/dist,.86*dy/dist],gaze);
      const owner=f<24||f>=88+extra?'table':f<30||f>=82+extra?'both':'hand';
      return {hip,lean,legs,arms,face,tilt,offset:0,
        props:{item,socket,angle,grip,owner,reach,focus,...detail,tableY:72-height,lift,startX,cues}};
    }
    pickupPose=sample;
    return {pickup:sample};
  });
  function table(c,y){
    const box=(x,v,b,h,r,col,n=8)=>{rrect(c,x,v,b,h,r);fillStroke(c,col,n,INK)};
    for(const x of [251,541])box(x,y+28,42,-y-32,6,'#884334');
    box(232,y+24,370,88,12,'#b65939');
    box(254,y+46,326,50,10,'#de8043',6);
    circle(c,417,y+70,11);fillStroke(c,'#ffcc57',5,INK);
    box(205,y+4,426,46,10,'#ffb459');
    line(c,218,y+17,616,y+17,6,'#ffe198');
  }
  // Origin at the grip. Each default object's lower edge lies at y=72.
  function object(c,state){
    const {item,angle=0,slosh=0}=state;
    if(item==='cup')return glass(c,state);
    const box=(x,y,b,h,r,col,n=8)=>{rrect(c,x,y,b,h,r);fillStroke(c,col,n,INK)};
    if(item==='letter'){
      box(-12,-56,189,124,9,'#fff2c9');
      for(const side of [-1,1])line(c,80,0,81+side*88,61,5,'#c48554');
      path(c,[[-9,-49],[82,18],[174,-49]],false);fillStroke(c,null,7,INK);
      circle(c,82,13,22);fillStroke(c,'#ed443e',6,INK);
      circle(c,82,13,10);fillStroke(c,null,4,'#ff976e');
    }else if(item==='vial'){
      box(36,-120,60,47,8,'#b96b40');
      box(36,-90,60,91,8,'#c4fbff');
      box(23,-92,86,22,7,'#8bc5df');
      circle(c,66,5,63);fillStroke(c,'#c4fbff',8,INK);
      c.save();c.translate(66,5);c.rotate(slosh-angle);
      circle(c,0,0,55);c.clip();
      c.fillStyle='#9540d4';c.fillRect(-56,-9,112,66);
      line(c,-55,-9,55,-9,5,'#b57de2');
      for(const [x,y,r] of [[-19,8,7],[19,26,5],[-6,37,4]]){
        circle(c,x,y,r);fillStroke(c,'#edceff',0);
      }
      c.restore();
      line(c,48,-53,48,-27,7,'#fff');
    }else{
      box(-12,-82,173,150,8,'#2caa98');
      box(-19,-92,187,39,8,'#61e1b9');
      box(58,-92,32,160,2,'#ffb738',6);
      for(const side of [-1,1]){
        ellipse(c,74+side*22,-109,27,13,side*-.52);fillStroke(c,'#ffc54d',7,INK);
      }
    }
  }
  function draw(c,o,{drawActor=drawStick,drawObject=object,drawTable=table}={}){
    const m=StickSequence.pose({...o,sequence:'pickup'}),p=m.props;
    c.save();
    c.translate(o.x,o.y);c.scale(m.flip*m.s/1000,m.s/1000);
    drawTable(c,p.tableY);
    const front=p.item==='cup';
    if(!front){c.save();c.translate(...p.socket);c.rotate(p.angle);drawObject(c,p);c.restore()}
    c.restore();
    // The rim must be drawn above the face. Undo the actor transform,
    // retaining the caller's camera and mirrored stage.
    const layer=front?{armInFront:true,prop(ctx,k,end,angle,side){
      if(k==='R'){
        ctx.save();ctx.translate(0,-.3);ctx.rotate(-m.lean);ctx.scale(.001,.001);
        ctx.translate(p.socket[0]-(m.x-o.x)*1000/(m.s*m.flip),p.socket[1]+m.h*1000);
        ctx.rotate(p.angle);drawObject(ctx,p);ctx.restore();
      }
      o.prop?.(ctx,k,end,angle,side);
    }}:{};
    return drawActor(c,{hat:'none',...o,...layer,sequence:'pickup',hand(ctx,k,end){
      ctx.save();ctx.translate(...end);ctx.rotate(-m.lean);ctx.scale(.001,.001);
      if(k==='L')StickStage.hand(ctx,.72,-2.75);
      else StickStage.hand(ctx,lerp(.7,p.grip,p.reach),p.angle+.7*(1-p.reach));
      ctx.restore();
    }});
  }
  return Object.freeze({draw,plan,table,object,sample:(t,physics)=>pickupPose(t,{physics})});
})();
