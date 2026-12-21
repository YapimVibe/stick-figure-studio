// Side view. The origin is the mean waterline, not an invisible floor.
const StickWater=(()=>{
  'use strict';
  const {cos,sin,PI}=Math;
  function wave(x,t){
    return 19*sin(x*.007-3.1*t)+9*sin(x*.016+2.3*t)+4*cos(x*.031-4*t);
  }
  let stroke;
  StickSequence.extend(({foot,add,rotate,pulse,mix})=>{
    function swim(t,{physics={}}){
      const {move='tread',tempo=1,drift=0,speed=move==='stroke'?228:0,raiseAt=.3,hold=1.2}=physics;
      if(!['tread','stroke','signal'].includes(move)||![tempo,drift,speed,raiseAt,hold].every(Number.isFinite)||
         tempo<.4||tempo>2||hold<0||raiseAt<0)throw RangeError('Invalid swimming parameters');
      const stroking=move==='stroke',phase=TAU*t*tempo*.72;
      const signal=move==='signal'?pulse(t,raiseAt,raiseAt+.48,raiseAt+.48+hold,raiseAt+1+hold):0;
      const lean=stroking?1.17+.072*sin(phase*2):.105+.063*sin(phase)-.18*signal;
      const offset=t*(speed+drift)-speed*.05*sin(2*phase)/tempo;
      const bob=wave(offset,t)+11*sin(phase*2-.5)+24*signal;
      const hip=[0,bob+465*cos(lean)-(stroking?152:229)];
      const legs={},arms={};
      for(const [k,side] of [['L',-1],['R',1]]){
        const a=phase+(side<0?PI:0),kick=stroking?2*a+(side<0?PI:0):a;
        const thigh=lean+side*.11+(stroking ? .18:.37)*sin(kick)-.23;
        const bend=.38+(stroking ? .23:.32)*sin(kick-.91);
        const knee=add(hip,rotate([0,155],thigh));
        const boot=foot(add(knee,rotate([0,155],thigh+bend)),thigh+bend+.82);
        legs[k]={root:hip,joint:knee,...boot};
        const root=add(hip,rotate([side*79,-235],lean));
        let upper=stroking?PI*.5-a:side*(1.14+.4*sin(a));
        let lower=upper+(stroking ? .85+.42*sin(a-.81):side*(.59+.41*sin(a+.75)));
        if(k==='R'){
          upper=lerp(upper,2.17+.11*sin(phase*2),signal);
          lower=lerp(lower,2.75+.34*sin(phase*2-.56),signal);
        }
        const joint=add(root,rotate([0,140],-upper));
        arms[k]={root,joint,end:add(joint,rotate([0,130],-lower))};
      }
      const face=StickAct.face(0,[[0,stroking?'effort':'focus',0]],[.7,-.15],0);
      const urgent=StickAct.face(0,[[0,'fear',0]]);
      face.acting=mix(face.acting,urgent.acting,signal);
      face.blink=pulse((t*tempo)%3,.9,.966,1,1.1);
      return {hip,legs,arms,offset,lean,tilt:-.9*lean+.043*sin(phase),
        face,props:{move,signal,phase,offset}};
    }
    stroke=swim;
    return {swim};
  });
  // Find the most recent hand crossings on a fixed source-time grid.
  // No particle history is needed when a replay jumps to an earlier frame.
  function wake(t,physics={}){
    const events=[],rate=48;
    if(!Number.isSafeInteger(Math.ceil(t*rate)))throw RangeError('Invalid water time');
    const sample=time=>{
      const m=stroke(time,{physics});
      return ['L','R'].map(k=>{
        const [x,y]=m.arms[k].end,u=x+m.offset;
        return [u,y-wave(u,time)];
      });
    };
    const first=Math.max(0,Math.floor((t-.59)*rate));
    let last=sample(first/rate);
    for(let j=first+1;j<=Math.ceil(t*rate);j++){
      const next=sample(j/rate);
      for(const [i,[,y]] of next.entries()){
        const [,py]=last[i];
        if((py<0)===(y<0))continue;
        let low=(j-1)/rate,high=j/rate;
        for(let step=0;step<9;step++){
          const mid=(low+high)/2;
          if((sample(mid)[i][1]<0)===(py<0))low=mid;
          else high=mid;
        }
        const time=(low+high)/2,age=t-time;
        if(age<0||age>.55)continue;
        const origin=sample(time)[i][0],entry=y>py;
        const strength=clamp(Math.abs(y-py)*rate/950,.18,1)*(entry?1:.6);
        events.push({hand:i?'R':'L',time,age,entry,origin,strength,
          x:origin+(physics.drift??0)*age});
      }
      last=next;
    }
    return events;
  }
  function ripples(c,t,events,foam){
    for(const {x,age,strength,entry} of events){
      const y=wave(x,t),v=age/.55;
      c.save();c.globalAlpha*=strength*(1-v)**2;
      ellipse(c,x,y+7,28+151*v,6+18*v);fillStroke(c,null,7,foam);
      for(const dir of [-1,1])for(let j=0;j<3;j++){
        const d=x+dir*(16+age*(114+j*87));
        const h=(entry?490:380)*strength-48*j;
        const dy=age*(820*age-h);
        if(dy<0){circle(c,d,y+dy,8-j);fillStroke(c,foam,0)}
      }
      c.restore();
    }
  }
  function draw(c,o,{drawActor=drawStick,water='#258caa',foam='#ccfaf5'}={}){
    const {x=490,y=1010,s=610,t=0,flip=1,physics={}}=o;
    function hand(ctx,k,end,angle,side){
      ctx.save();ctx.translate(...end);ctx.scale(.001,.001);
      StickStage.hand(ctx,.14,Math.PI-angle*side);
      ctx.restore();
    }
    const params={hand,armInFront:false,hat:'none',belt:false,cols:['#e86c33','#ffa243'],...o,x,y,s,t,flip,physics,sequence:'swim',shadow:false};
    const m=drawActor(c,params);
    c.save();
    try{
      c.translate(x,y);c.scale(s*flip/1000,s/1000);
      const limit=1000*(1080+Math.abs(x))/s,depth=1000*(1920+Math.abs(y))/s;
      c.beginPath();c.moveTo(-limit,depth);
      const step=Math.max(12,limit/460);
      for(let u=-limit;u<=limit+step;u+=step)c.lineTo(u,wave(u,t));
      c.lineTo(limit+step,depth);c.closePath();
      c.save();c.globalAlpha*=.62;c.fillStyle=water;c.fill();c.restore();
      c.strokeStyle=foam;c.lineWidth=8;c.stroke();
      m.props.wake=o.wake===false?[]:wake(t,physics);
      ripples(c,t,m.props.wake,foam);
      for(const k of ['L','R']){
        const [hx,hy]=m.world(m.arms[k].end),u=flip*(hx-x)*1000/s,v=(hy-y)*1000/s;
        const level=wave(u,t),touch=clamp(1-Math.abs(v-level)/89);
        if(!touch)continue;
        c.save();c.globalAlpha*=touch;
        for(const d of [-1,1]){
          line(c,u+d*16,level+13,u+d*(24+57*touch),level+6,8,foam);
          circle(c,u+d*52,level-27*touch,8);fillStroke(c,foam,0);
        }
        c.restore();
      }
    }finally{c.restore()}
    return m;
  }
  return Object.freeze({wave,wake,draw});
})();
