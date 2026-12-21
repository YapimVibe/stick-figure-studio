// Reorderable two-person blocking. Local distance is in thousandths of scale.
// Both actors face +X in their own space. Actor 1 is reflected around GAP.
const StickSocial=(()=>{
  'use strict';
  const {GAP,lengths,presets,compile,speech}=StickSocialPlan;
  let sample;
  StickSequence.extend(({add,rotate,ramp,pulse,track,mix,foot,pivot,toe})=>{
    const {sin,cos,PI,atan2,hypot}=Math;
    const vector=(a,r)=>[r*sin(a),r*cos(a)];
    const armPoint=(m,k)=>add(m.hip,rotate([k==='R'?48:-48,-235],m.lean));
    function arm(m,k,upper,curl,target,reach=0){
      const root=armPoint(m,k);
      if(reach>0){
        const dx=target[0]-root[0],dy=target[1]-root[1],d=hypot(dx,dy);
        // Free swing approaches the contact branch without ever stretching.
        // At full contact an unreachable target must fail loudly.
        const goal=reach===1?target:add(root,vector(atan2(dx,dy),clamp(d,30,262)));
        const ik=StickAct.chain(root,goal,140,130,1);
        const a=atan2(ik.joint[0]-root[0],ik.joint[1]-root[1]);
        const b=atan2(goal[0]-ik.joint[0],goal[1]-ik.joint[1]);
        upper=lerp(upper,a,reach);
        curl=lerp(curl,atan2(sin(b-a),cos(b-a)),reach);
      }
      const joint=add(root,vector(upper,140));
      m.arms[k]={root,joint,end:add(joint,vector(upper+curl,130))};
    }
    function leg(hip,boot){return {...StickAct.chain(hip,boot.end,155,155,-1),...boot}}
    function body(hip=[0,-300],lean=0,L=foot([-103.75,-20],0,'sole'),R=foot([121.25,-20],0,'sole')){
      const m={hip,lean,arms:{},legs:{L:leg(hip,L),R:leg(hip,R)},offset:0,
        props:{grip:.75,turn:.47,hand:'normal'},tilt:-lean*.8};
      arm(m,'L',-.64,.42);arm(m,'R',-.07,.52);
      return m;
    }
    function face(m,mood='calm',amount=0,dy=0,tilt=0,blink=0,dx=.68){
      m.face=StickAct.face(0,[[-1,'calm',0]],[dx,dy],blink);
      const v=StickAct.face(1,[[0,mood,0]]).acting;
      m.face.acting=mix(m.face.acting,v,amount);
      m.tilt=tilt-.8*m.lean;
      return m;
    }
    function hand(m,open,turn=.8,kind='normal'){
      m.props={grip:lerp(.75,0,open),turn:lerp(.47,turn,open),hand:kind};
    }
    function neutral(){return face(body())}
    // Depart from planted soles. Match the last heel strike to the same
    // braking profile that the table pickup uses, then settle into neutral.
    function crossing(f){
      const u=f-67,phase=clamp(.032*(u<6?u*u/12:u-3),0,2),end=u-65.5;
      const w=StickMotion.pose({x:-900+450*phase,y:0,s:1000,gait:'walk',phase});
      const start=ramp(u,0,6),stop=ramp(end,0,17);
      let hip=[w.x,lerp(-300,-1000*w.h,start)],lean=w.lean*start;
      const feet={};
      if(end>=0){
        const p=StickPickup.sample(1/1.92+Math.min(end,13)/30,{steps:1});
        hip=mix(p.hip,[0,-300],ramp(end,8,19));lean=p.lean*(1-ramp(end,8,19));
        for(const k of ['L','R']){const l=p.legs[k];feet[k]=foot(l.end,l.rotation,l.contact)}
      }else{
        for(const k of ['L','R']){
          const l=w.legs[k];feet[k]=foot(w.world(l.end),l.angle+w.lean,l.contact);
        }
        if(phase<.09)feet.R=foot([-778.75,-20],0,'sole');
        if(phase<.1)feet.L=pivot([-900-103.75+toe[0],0],feet.L.rotation*ramp(phase,0,.08));
      }
      const m=body(hip,lean,feet.L,feet.R),swing=ramp(u,0,9)*(1-stop);
      for(const k of ['L','R']){
        const a=2*PI*(phase-(k==='R'?.525:.025));
        arm(m,k,lerp(k==='R'?-.07:-.64,-.235+.572*cos(a),swing),lerp(k==='R'?.52:.42,.46+.22*cos(a-.36),swing));
      }
      return face(m,'focus',pulse(u,0,10,51,78),0,0,pulse(u,33,35,35,38));
    }
    function entry(f,state){
      const opened=ramp(f,42,55)*.29+.71*ramp(f,55,66)-ramp(f,130,152);
      const handle=[-635-436*opened,-490];
      state.door={opened,handle,knock:pulse(f,10,13,13,17)+pulse(f,18,21,21,25),grip:pulse(f,37,42,52,55)};
      if(f>=67)return crossing(f);
      const prep=pulse(f,1,12,43,65),near=pulse(f,25,37,55,66);
      const hip=[-900+16*prep,-300+14*prep];
      const m=body(hip,.106*prep,foot([-1003.75,-20],0,'sole'),foot([-778.75,-20],0,'sole'));
      const knock=pulse(f,0,12,23,32);
      const aim=mix([-703+66*state.door.knock,-631],[Math.max(handle[0],-635-436*.29),handle[1]],ramp(f,23,37));
      arm(m,'R',-.07,.52,aim,pulse(f,0,12,55,66));
      hand(m,near*(1-state.door.grip),.48);
      m.props.grip+=.25*knock;
      face(m,'focus',prep,.35*near,.11*near,pulse(f,26,28,28,31));
      return m;
    }
    // Step each foot separately, shifting body mass onto the other support.
    // Retreat follows the same foot plants in reverse order.
    function closeBody(f,n,hug){
      const t=Math.min(f,n-f),d=hug?1:.72;
      const step=(x,to,a,b)=>{
        const u=ramp(t,a,b);
        return foot([lerp(x,to,u),-20-36*sin(PI*u)],0,u>0&&u<1?null:'sole');
      };
      const L=step(-103.75,-103.75+(hug?205:183)*d,16,28),R=step(121.25,121.25+109*d,4,15);
      const x=d*track(t,[[0,0],[4,-6],[11,48],[16,98],[24,147],[30,hug?189:164]]);
      const q=ramp(t,0,30);
      const y=track(t,[[0,-300],[5,-277],[11,-266],[16,-241],[21,-271],[30,hug?-311:-297]]);
      // In a hug the visitor crosses behind the host in projection.
      const lean=(hug?-.119:-.094)*q;
      return body([x,y],lean,L,R);
    }
    function embrace(f,n,action,actor){
      const hug=action==='hug',t=Math.min(f,n-f);
      const pair=[closeBody(f,n,hug),closeBody(f,n,hug)];
      for(const [i,m] of pair.entries()){
        const giving=i===actor,other=pair[1-i],engaged=giving||hug;
        const open=ramp(t,7,30),reach=ramp(t,21,36);
        const tap=hug?0:pulse(f,39,46,47,54)+pulse(f,56,61,61,66);
        const target=add(other.hip,rotate([hug?-33:87,hug?(giving?-218:-126):-240],other.lean));
        const wrist=[GAP-target[0]-38*tap,target[1]-22*tap];
        if(engaged){
          arm(m,'R',-.07+.56*open,.52+.69*open,wrist,reach);
          arm(m,'L',-.64+open*.94,.42+.3*open);
          hand(m,open*.78,hug?1.7:1.38);
        }
        face(m,hug?'relief':giving?'calm':'relief',ramp(t,18,37),
          .18*open,(giving?.07:-.07)*open+(giving?0:.11*tap));
      }
      return pair;
    }
    function contact(f,n,action){
      const shake=action==='shake',high=action==='five';
      const on=shake?19:high?20:21,off=shake?49:high?23:24;
      const arrive=pulse(f,1,on,off,n-1),brace=pulse(f,0,on-4,off+4,n);
      const lift=shake?pulse(f,19,23,23,28)+pulse(f,28,34,34,40)+pulse(f,40,44,44,49):0;
      const recoil=shake?0:pulse(f,off,off+5,off+6,off+15);
      const socket=shake?[GAP/2,-443-44*lift]:high?[GAP/2-18,-685]:[GAP/2-29,-520];
      return [0,1].map(i=>{
        const m=body([16*brace,-300+13*brace+4*lift],.107*brace-.034*recoil);
        arm(m,'R',-.07,.52,[socket[0]-30*recoil,socket[1]],arrive);
        arm(m,'L',-.64-.24*brace,.42+.13*brace);
        const open=high?brace:shake?brace*(1-pulse(f,on,on+5,off-4,off)):0;
        hand(m,open,high?-.32:.87);
        if(!high)m.props.grip=lerp(m.props.grip,1,shake?pulse(f,on,on+5,off-4,off):brace);
        face(m,shake?'relief':'joy',pulse(f,on-3,on+7,off+4,n),.32*brace,.088*lift*(i?1:-1));
        return m;
      });
    }
    function gesture(f,clip,performing){
      const {action,actor,beats,count}=clip,n=lengths[action],v=f/n;
      const e=pulse(v,0,.27,.67,1),accent=pulse(v,.21,.37,.4,.57);
      const nod=pulse(v,.18,.34,.34,.48)+.64*pulse(v,.48,.62,.62,.8);
      const talk=speech.includes(action);
      const syllables=beats?.map(([t,w,a])=>[actor,t,w,a])??
        [.19,.31,.43,.6,.74].map((u,i)=>[actor,u*count/30,count*.084/30,[22,38,24,42,20][i]]);
      const speechAt=talk?StickDrama.dialogue(v*count/30,0,syllables):null;
      if(!performing){
        const attention=talk?speechAt.attention[1-actor]*e:0;
        const reaction=action==='wave'||action==='laugh';
        const m=body([6*e,-300+3*e],.025*e);
        return face(m,reaction?'joy':'focus',e*(reaction?.83:.42),.04*e,.093*nod+.035*attention,pulse(v,.39,.44,.44,.5));
      }
      let lean=.043*e,dy=0,tilt=0,turn=0,lift=0,mood='calm',upper=0,curl=0,open=0,far=0,kind='normal';
      const beat=talk?speechAt.speaking[actor]*e:0;
      switch(action){
        case 'wave': upper=1.22*e;curl=(1.05+.38*sin(v*PI*7))*e;open=e;turn=.22+.39*sin(v*PI*7);mood='joy';break;
        case 'beckon':upper=.98*e;curl=1.01*e;turn=.38;open=e*(.55+.45*cos(6*PI*v));mood='focus';break;
        case 'explain':upper=.66*e+.24*beat;curl=.58*e+.28*accent;turn=1.09;open=.93*e;far=.42*accent;tilt=.08*beat;break;
        case 'ask':upper=.73*e;curl=.84*e+.18*beat;turn=1.16;open=e;tilt=-.19*e;mood='doubt';break;
        case 'point':upper=1.26*e+.18*beat;curl=-.2*e;turn=1.1;open=e;kind='point';mood='focus';dy=-.14*e;break;
        case 'shrug':upper=.91*e;curl=.78*e;open=e;far=1.15*e;lift=-5*e;turn=1.24;tilt=-.13*e;mood='doubt';break;
        case 'agree':tilt=.265*nod;lean=.048*nod;mood='relief';break;
        case 'refuse':turn=0;tilt=.072*e*sin(v*PI*5);mood='doubt';upper=.79*e;curl=1.2*e;open=e;break;
        case 'bow':lean=.34*e;tilt=.24*e;dy=.6*e;lift=17*e;upper=.24*e;curl=1.45*e;mood='relief';break;
        case 'laugh':lean=-.093*e+.08*beat;tilt=-.14*e+.11*beat;lift=14*beat;upper=.35*e;curl=1.96*e;open=.52*e;mood='joy';break;
      }
      const m=body([(action==='bow'?-20:9)*e,-300+7*e+lift],lean);
      arm(m,'R',-.07+upper,.52+curl);
      if(action==='shrug')arm(m,'L',-.64-1.51*far,.42-.18*far);
      else arm(m,'L',-.64-far,.42-.56*far);
      hand(m,open,turn,kind);
      m.props.far=far;
      face(m,mood,e,dy,tilt,action==='bow'?e:0);
      if(action==='refuse')m.face.yaw=.68*28/52+e*.62*sin(v*PI*5);
      if(talk)m.face.acting[8]=speechAt.opening;
      return m;
    }
    sample=(timeline,t)=>{
      if(!Number.isFinite(t))throw RangeError('Invalid scene time');
      const clock=clamp(t*30,0,timeline.frames);
      const clip=timeline.clips.find(q=>clock<q.start+q.count)??timeline.clips.at(-1);
      const {action,actor}=clip,n=lengths[action],f=(clock-clip.start)*n/clip.count;
      const state={clip,frame:f,door:timeline.door?{opened:0,handle:[-635,-490],knock:0,grip:0}:null};
      if(action==='enter')state.pair=[entry(f,state),face(body(),'focus',.5*pulse(f,15,36,106,142),0,.058*pulse(f,26,42,82,119))];
      else if(action==='hug'||action==='pat')state.pair=embrace(f,n,action,actor);
      else if(['shake','bump','five'].includes(action))state.pair=contact(f,n,action);
      else if(action==='wait')state.pair=[neutral(),neutral()];
      else state.pair=[gesture(f,clip,actor===0),gesture(f,clip,actor===1)];
      return state;
    };
    return {social(t,{physics,partner}){return physics.pair[partner?1:0]}};
  });
  return Object.freeze({compile,lengths,presets,gap:GAP,sample:(timeline,t)=>sample(timeline,t)});
})();
