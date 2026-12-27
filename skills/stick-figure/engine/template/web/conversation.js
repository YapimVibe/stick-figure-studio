// Analytic group acting. Gaze, shoulder turns, hand accents and replies have
// separate envelopes, so a cut or a backwards seek needs no previous frame.
const StickConversation=(()=>{
  'use strict';
  const {sin}=Math;
  const smooth=u=>{u=clamp(u);return u*u*(3-2*u)};
  const rise=(t,a,b)=>smooth((t-a)/(b-a));
  const bell=(t,center,before,after)=>smooth(1-Math.abs(t-center)/(t<center?before:after));
  const reactions=['nod','shake','doubt','surprise','smile','laugh','panic','none'];
  const moods={nod:'focus',shake:'doubt',doubt:'doubt',surprise:'surprise',smile:'relief',laugh:'joy',panic:'fear',none:'calm'};
  const styles={ask:'doubt',explain:'calm',point:'focus',laugh:'joy',shrug:'doubt'};
  const defaultBeats=d=>Array.from({length:Math.max(1,Math.round(d*3))},(_,j)=>{
    const step=d/Math.max(1,Math.round(d*3));
    return [(j+.5)*step,.46*step,[23,37,28,40,22][j%5]];
  });
  // Favour stressed syllables and leave an interval to recover between gestures.
  function accents(beats,duration){
    const list=[];
    for(const [time,,strength] of beats.slice().sort((a,b)=>b[2]-a[2])){
      if(strength>0&&list.every(v=>Math.abs(v-time)>.83))list.push(time);
    }
    if(!list.length)list.push(Math.min(duration*.45,.58));
    return list.sort((a,b)=>a-b);
  }
  function prepare(lines){
    for(const [j,q] of lines.entries()){
      const previous=lines[j-1];
      if(q.to==null){
        if(previous)q.to=previous.actor===q.actor?previous.to:previous.actor;
        else q.to=lines.find(v=>v.actor!==q.actor)?.actor??(q.actor===0?1:0);
      }
      q.reaction??=q.action==='laugh'?'smile':q.action==='ask'?'doubt':'nod';
      if(!reactions.includes(q.reaction))throw RangeError('Invalid listener reaction');
      q.beats??=defaultBeats(q.end-q.start);
      q.accents=accents(q.beats,q.end-q.start);
    }
    return lines;
  }
  function speech(line,t){
    const dt=t-line.start;
    let opening=0,shape=null,amount=0;
    for(const [peak,width,size,vowel] of line.beats){
      const energy=bell(dt,peak,width,width);
      if(energy*size>opening){opening=size*energy;shape=vowel;amount=energy}
    }
    return {opening,shape,amount};
  }
  function applyLips(face,lips){
    face.acting[8]=lips.opening;
    if(lips.shape){
      const rounded='oöuü'.includes(lips.shape);
      face.acting[6]=lerp(face.acting[6],rounded?21:'eiı'.includes(lips.shape)?47:40,lips.amount);
      face.round=rounded?lips.amount:0;
    }
  }
  // A turn starts with the eyes, then the face and finally the body. Resolve
  // direction in actor space before choosing the gesturing hand.
  function attention(plan,t,i,flip){
    let eye=.52,head=.38,torso=.18;
    for(const q of plan.lines){
      const self=q.actor===i;
      const start=q.start+(self?-.16:.046+.031*i);
      if(t<start)continue;
      const dir=Math.sign((self?q.to:q.actor)-i)*flip;
      eye=lerp(eye,.88*dir,rise(t,start,start+.115));
      head=lerp(head,.65*dir,rise(t,start+.063,start+.37));
      torso=lerp(torso,dir,rise(t,start+.13,start+.59));
    }
    return {eye,head,torso};
  }
  function animate(plan,t,i,current){
    const flip=i<plan.count/2?1:-1;
    const {eye,head,torso}=attention(plan,t,i,flip);
    const speaker=current?.actor===i;
    const breath=sin(t*(2.7+.17*i)+2.4*i);
    const cycle=((t+.41+i*.71)%(3.34+.29*i)+(3.34+.29*i))%(3.34+.29*i);
    const face=StickAct.face(0,[],[eye,plan.inner?(i ? .42:-.17):0],bell(cycle,.28,.062,.086));
    let lean=.026*torso,tilt=.014*breath,shift=4*torso,drop=0,yaw=head;
    const intent={L:{lift:0,curl:0,open:0,point:0},R:{lift:0,curl:0,open:0,point:0}};
    const mood=(name,u)=>{
      const target=StickAct.face(0,[[0,name,0]]).acting;
      for(let k=0;k<target.length;k++)face.acting[k]=lerp(face.acting[k],target[k],clamp(u));
    };
    for(const q of plan.lines){
      if(t<q.start-.28||t>q.end+.94)continue;
      const dt=t-q.start,d=q.end-q.start,dir=Math.sign(q.to-q.actor)*flip;
      if(q.actor!==i){
        // Only the addressee gives the full answer. Others glance and settle.
        const direct=q.to===i;
        const type=direct?q.reaction:q.action==='laugh'?'smile':'none';
        const peak=q.start+Math.min(d*.81,q.accents.at(-1))+.24+.031*i;
        const e=bell(t,peak,.28,.55)*(direct?1:.32);
        if(type==='none'||e===0)continue;
        mood(moods[type],e*.82);
        const towards=Math.sign(q.actor-i)*flip;
        if(type==='nod')tilt+=towards*(.19*e-.057*bell(t,peak+.24,.2,.29));
        if(type==='shake')yaw+=.36*e*sin(17*(t-peak));
        if(type==='doubt')tilt-=towards*.16*e;
        if(type==='surprise')lean-=towards*.13*e;
        if(type==='smile')drop+=6*e;
        continue;
      }
      const tone=i===0?plan.tone:0;
      const phrase=u=>rise(u,-.12,.12)*(1-rise(u,d-.08,d+.21));
      const envelope=phrase(dt);
      const style=tone?['calm','doubt','angry','focus'][tone]:styles[q.action];
      mood(style,.91*envelope);
      const active=dir>0?'R':'L',other=dir>0?'L':'R';
      const hand=intent[active],far=intent[other];
      // Lead with the upper arm. Let the forearm and fingers follow on a
      // shorter delay for quick interjections, including on the way down.
      const short=clamp(d/.72,.32,1);
      const elbow=dt-.052*short,wrist=dt-.078*short;
      let lift=0,curl=0,spread=0,accent=0,second=0;
      for(const [j,peak] of q.accents.entries()){
        const center=peak-.04;
        const reach=u=>bell(u,center,.37,.48)*(j%2 ? .76:1);
        lift=Math.max(lift,reach(dt));
        curl=Math.max(curl,reach(elbow));
        spread=Math.max(spread,reach(wrist));
        accent=Math.max(accent,bell(dt,peak+.045,.17,.22));
        if(j%2)second=Math.max(second,reach(dt));
      }
      const gesture=(u,energy)=>short*(.26*phrase(u)+.74*energy)*rise(u,-.28,.04)*(1-rise(u,d,d+.26));
      const e=gesture(dt,lift),bend=gesture(elbow,curl),open=gesture(wrist,spread);
      const set=(a,u,b,fingers)=>{
        a.lift=Math.max(a.lift,u*e);
        a.curl=Math.max(a.curl,b*bend);
        a.open=Math.max(a.open,fingers*open);
      };
      switch(q.action){
        case 'point':
          set(hand,.99,.66,1);hand.point=Math.max(hand.point,open);break;
        case 'ask':
          set(hand,.45,1.35,1);tilt-=.15*dir*e;break;
        case 'shrug':
          set(hand,.56,1.32,1);set(far,.67,1.19,.94);drop+=6*e;break;
        case 'laugh':
          set(hand,.05,1.81,.43);lean-=dir*.09*e;drop+=8*accent;break;
        default:
          set(hand,.44,.92,1);set(far,.31*second,.62*second,.81*second);
      }
      shift+=dir*7*e;
      lean+=dir*(tone===1?-.085:tone===2 ? .073:.036)*e;
      tilt+=dir*(.075*accent+[0,.13,-.105,-.034][tone]*e);
      if(tone===1){face.look[1]+=.5*e;yaw-=dir*.62*e}
    }
    face.yaw=clamp(yaw,-1,1);
    face.look[1]=clamp(face.look[1],-1,1);
    const lips=speaker?speech(current,t):{opening:0};
    applyLips(face,lips);
    const hip=[clamp(shift,-13,13),-304+2.3*breath+drop];
    const props={hands:{},speaking:speaker,vowel:lips.shape??null};
    const pose=body(hip,lean,intent,props,breath);
    return {flip,pose:{...pose,face,tilt:tilt-.76*lean}};
  }
  let body;
  StickSequence.extend(({foot,rotate,add})=>{
    body=(hip,lean,intent,props,breath)=>{
      const legs={},arms={};
      for(const [k,side] of [['L',-1],['R',1]]){
        const shoe=foot([side*95,-20],0,'sole');
        legs[k]={...StickAct.chain(hip,shoe.end,155,155,-1),...shoe};
        const h=intent[k],lift=clamp(h.lift),open=clamp(h.open);
        const root=add(hip,rotate([side*76,-235-14*open],lean));
        const a=side*(.26+lift+.02*breath);
        const joint=add(root,rotate([0,140],-a));
        const end=add(joint,rotate([0,130],-a-side*(h.curl-.18)));
        arms[k]={root,joint,end};
        props.hands[k]={grip:.83-.83*open,turn:.41+.88*open,point:h.point};
      }
      return {hip,lean,legs,arms,props,offset:0};
    };
    return {conversation:(t,{physics})=>physics.pose};
  });
  function sample(plan,t){
    if(!Number.isFinite(t))throw RangeError('Invalid cast time');
    const line=plan.lines.find(q=>q.start<=t&&t<q.end);
    return {speaker:line?.actor??null,actors:Array.from({length:plan.count},(_,i)=>animate(plan,t,i,line))};
  }
  return Object.freeze({prepare,sample,speech,applyLips});
})();
