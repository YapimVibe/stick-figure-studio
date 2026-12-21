// Optional walk-in and recovery for desk actions. The scenery stays in the
// destination frame throughout. Only the actor has a travelling hip.
const StickApproach=(()=>{
  'use strict';
  const tools=['stamp','circle','gavel'];
  const reactions=['calm','doubt','surprise','fear','relief','focus','sad','joy','angry'];
  function plan({action,duration,approach}){
    if(!approach||typeof approach!=='object'||Array.isArray(approach))
      throw RangeError('Expected desk approach options');
    const {steps=2,pace=1,pause=0,backstep=false,reaction='focus'}=approach;
    if(!Number.isInteger(steps)||steps<0||steps>6||!Number.isFinite(pace)||pace<.65||pace>1.4||
       !Number.isFinite(pause)||pause<0||typeof backstep!=='boolean'||!reactions.includes(reaction))
      throw RangeError('Invalid desk approach');
    const tool=tools.includes(action);
    const heel=steps/(2*.96*pace),ready=heel+(steps?18/(30*pace):0),reach=ready+pause;
    const start=reach+(tool?36/30:0),cleanup=tool?38/30:0;
    const tail=(backstep?48:24)/30;
    const active=duration==null?undefined:duration-start-cleanup-tail;
    const task=StickDesk.plan({action,duration:active});
    const end=start+task.duration,recover=end+cleanup;
    const seconds=duration??recover+tail;
    const cues={heel,ready,actionStart:start,actionEnd:end,recover};
    for(const [key,v] of Object.entries(task.cues))cues[key]=start+v;
    if(tool)Object.assign(cues,{grasp:reach+14/30,pickup:reach+19/30,
      setDown:end+17/30,release:end+22/30});
    if(backstep)Object.assign(cues,{rearLand:recover+19/30,frontLand:recover+36/30});
    return {action,steps,pace,tool,backstep,reaction,taskDuration:task.duration,
      duration:seconds,frames:Math.ceil(seconds*30-1e-8),cues,startX:-225*steps};
  }
  let sample;
  StickSequence.extend(({add,rotate,mix,track,ramp,pulse,foot,pivot,heel,toe})=>{
    const {atan2,sin,cos,hypot}=Math;
    const angle=(a,b)=>atan2(b[0]-a[0],b[1]-a[1]);
    const vector=(a,d)=>[d*sin(a),d*cos(a)];
    const ankle={L:-103.75,R:121.25};
    function limb(root,a,b){
      const joint=add(root,vector(a,140));
      return {root,joint,end:add(joint,vector(b,130))};
    }
    function follow(hip,boot){
      return {...StickAct.chain(hip,boot.end,155,155,-1),...boot};
    }
    function plant(m){
      for(const k of ['L','R'])m.legs[k]=follow(m.hip,foot([ankle[k],-20],0,'sole'));
    }
    function freeArm(m,k,swing=0){
      const s=k==='L'?-1:1;
      const root=add(m.hip,rotate([73*s,-235],m.lean));
      const a=(s<0?-.55:-.17)+s*swing;
      return limb(root,a,a+.46);
    }
    function arrive(m,f){
      // Drive the final stride from negative local time. An odd step count
      // starts on the opposite foot, but the last heel is always the right.
      const w=StickMotion.pose({x:0,y:0,s:1000,gait:'walk',t:Math.min(f,0)/30});
      const hip=f<0?[w.x,-1000*w.h]:[
        track(f,[[0,0,14.4],[5,33],[13,-3],[18,0]]),
        track(f,[[0,-301.25,6.6],[5,-278],[13,-299],[18,-297]])];
      const lean=f<0?w.lean:track(f,[[0,w.lean,.00423],[6,.093],[14,.013],[18,.025]]);
      m.hip=hip;m.lean=lean;
      for(const k of ['L','R']){
        const front=k==='R',l=w.legs[k],rot=l.angle+w.lean;
        let shoe;
        if(f<0)shoe=foot(w.world(l.end),rot,l.contact);
        else{
          const finish=front?4:9;
          const r=track(f,[[0,rot,front ? .0512:.09],[finish,0]]);
          shoe=f>=finish?foot([ankle[k],-20],0,'sole'):
            pivot([ankle[k]+(front?heel:toe)[0],0],r,front?'heel':'toe');
        }
        m.legs[k]=follow(hip,shoe);
        const a=w.arms[k];
        // Cut the far arm's last forward swing short of the desk edge.
        const brake=front?0:.49*pulse(f,-10,-1,3,18);
        if(f<0){
          m.arms[k]=limb(w.world(a.root),angle(w.world(a.root),w.world(a.joint))-brake,
            angle(w.world(a.joint),w.world(a.end))-brake);
        }else{
          const target=freeArm(m,k),u=ramp(f,0,front?15:18);
          const root=mix(add(hip,rotate([a.root[0]*1000,1000*(a.root[1]+.3)],lean)),target.root,ramp(f,0,13));
          const overshoot=front ? .085:-.068;
          const blend=(p,q)=>lerp(angle(w.world(a[p]),w.world(a[q])),angle(target[p],target[q]),u)
            +overshoot*pulse(f,8,13,13,18)-brake;
          m.arms[k]=limb(root,blend('root','joint'),blend('joint','end'));
        }
      }
      m.tilt=-.72*lean+.067*pulse(f,-7,4,5,18);
    }
    // A pen rests horizontally on the document. Other tools stand on the
    // pad. Recompute the tip and mallet from the handle, never independently.
    function handle(m,seconds,cues){
      const p=m.props,after=seconds>=cues.actionEnd;
      const f=30*(seconds-(after?cues.actionEnd:cues.grasp));
      const reach=after?1-ramp(f,22,38):ramp(f,-14,0);
      const grip=after?1-ramp(f,17,22):ramp(f,0,5);
      const carried=after?1-ramp(f,0,17):ramp(f,5,22);
      const pen=p.action==='circle',stamp=p.action==='stamp';
      const rest=pen?[246,-406]:stamp?[233,-468]:[251,-452];
      const lift=4*carried*(1-carried);
      p.angle=lerp(pen?Math.PI/2:0,p.angle,carried);
      p.socket=mix(rest,p.socket,carried);
      p.socket[1]-=(pen?28:stamp?21:12)*lift;
      if(pen)p.tip=add(p.socket,rotate([0,73],-p.angle));
      if(!pen&&!stamp)p.mallet=add(p.socket,rotate([129,0],p.angle));
      p.reach=reach;p.grip=grip;
      p.owner=reach<1?'desk':carried>0?'hand':'both';
      const free=freeArm(m,'R');
      const wrist=mix(free.end,p.socket,reach);
      wrist[1]-=4*reach*(1-reach)*48;
      m.arms.R=StickAct.chain(free.root,wrist,140,130,1);
    }
    function recover(m,f,plan){
      const retreat=plan.backstep;
      const shift=retreat?track(f,[[0,0],[6,18],[19,-76,-3],[27,-122,-8],[36,-178],[45,-170]]):0;
      const settle=retreat?track(f,[[0,-297],[6,-282],[19,-241],[23,-237],[27,-253],[36,-284],[45,-297]]):-297;
      const recoil=pulse(f,0,8,8,retreat?36:24);
      m.hip=[shift,settle+6*recoil];
      m.lean=.025-.103*recoil;
      m.tilt=-.72*m.lean-.075*recoil;
      for(const k of ['L','R']){
        const rear=k==='L',start=rear?6:21,end=rear?19:36;
        const u=retreat?ramp(f,start,end):0,air=4*u*(1-u);
        const shoe=foot([ankle[k]-170*u,-20-53*air],-.24*air,air===0?'sole':null);
        m.legs[k]=follow(m.hip,shoe);
        m.arms[k]=freeArm(m,k,.22*recoil+(retreat?-.53*pulse(f,10,21,22,38):0));
      }
      const reaction=StickAct.face(f,[[0,plan.reaction,0]]);
      m.face.acting=mix(m.face.acting,reaction.acting,ramp(f,1,12));
      m.face.look=mix(m.face.look,[.81,-.17],ramp(f,0,6));
      m.face.blink=pulse(f,1,3,3,6);
    }
    sample=(time,options)=>{
      if(!Number.isFinite(time))throw RangeError('Invalid approach time');
      const config=plan(options),{steps,pace,action,tool,taskDuration,cues}=config;
      const t=clamp(time,0,config.duration),start=cues.actionStart,end=cues.actionEnd;
      const m=StickDesk.sample(clamp(t-start,0,taskDuration),{action,duration:taskDuration,call:options.call,walkIn:true});
      const p=m.props;
      p.cues=cues;
      plant(m);
      if(tool&&(t<start||t>=end))handle(m,t,cues);
      else if(tool)p.owner='hand';
      const f=(t-cues.heel)*30*pace;
      if(steps&&t<cues.ready)arrive(m,f);
      if(t>=cues.recover)recover(m,(t-cues.recover)*30,config);
      if(start>0&&t<start+taskDuration*.08){
        const head=add(m.hip,rotate([0,-465],m.lean));
        const [x,y]=rotate([p.socket[0]-head[0],p.socket[1]-head[1]],-m.lean-m.tilt);
        const length=hypot(x,y)||1;
        const look=mix([.77,-.04],[.87*x/length,.87*y/length],ramp(f,-14,-6));
        const u=ramp(t,start,start+taskDuration*.08);
        m.face.look=mix(look,m.face.look,u);
        m.face.acting=mix(StickAct.face(f,[[-12,'focus',9]]).acting,m.face.acting,u);
        if(t<start)m.face.blink=pulse(f,-11,-9,-9,-6);
      }
      p.phase=t<cues.heel?'walk':t<cues.ready?'brake':t<start?'prepare':
        t<end?'action':t<cues.recover?'return':'react';
      return m;
    };
    return {};
  });
  return Object.freeze({plan,sample:(t,options)=>sample(t,options)});
})();
