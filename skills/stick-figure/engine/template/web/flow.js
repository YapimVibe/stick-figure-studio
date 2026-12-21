// All times in seconds. Motion sampled here is in the 1000-unit stage of
// StickSequence. Keep stride distance, foot support and camera independent.
const StickFlow=(()=>{
  const {sin,cos,atan2,hypot,PI}=Math;
  const v=(a,r)=>[r*sin(a),r*cos(a)];
  const delta=a=>atan2(sin(a),cos(a));
  const add=([x,y],[a,b])=>[x+a,y+b];
  const angle=(p,q)=>atan2(q[0]-p[0],q[1]-p[1]);
  const mix=(a,b,u)=>a.map((x,i)=>lerp(x,b[i],u));
  const ramp=(t,a,b)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)};
  const keys=['L','R'];
  const sole=r=>20*cos(r)+Math.max(-27.5*sin(r),52.5*sin(r));
  // Switch during the final push, finishing exactly on the next heel strike.
  // Integrate stride and cadence separately. The launch foot leaves support
  // once the airborne run ankle takes any of its weight.
  function gait(t,walkSteps=2){
    if(!Number.isInteger(walkSteps)||walkSteps<1||!Number.isFinite(t))throw Error('Invalid gait transition');
    const phase0=walkSteps*.5-.16,dt=.32/(.96+1.48);
    const d=t-phase0/.96,u=clamp(d/dt),w=u*u*(3-2*u);
    const integral=dt*u*u*u*(1-.5*u)+Math.max(0,d-dt);
    const phase=t*.96+.52*integral,x=432*t+(1202.5-432)*integral;
    const cycle=gait=>StickMotion.pose({x,y:0,s:1000,gait,phase});
    const a=cycle('walk'),b=cycle('run'),hip=[x,-1000*lerp(a.h,b.h,w)];
    const lean=lerp(a.lean,b.lean,w),arms={},legs={};
    for(const k of keys){
      const A=a.arms[k],B=b.arms[k],root=mix(a.world(A.root),b.world(B.root),w);
      const blend=(l,r)=>{const q=angle(a.world(A[l]),a.world(A[r]));
        return q+w*delta(angle(b.world(B[l]),b.world(B[r]))-q)};
      const joint=add(root,v(blend('root','joint'),140));
      arms[k]={root,joint,end:add(joint,v(blend('joint','end'),130))};
      const L=a.legs[k],R=b.legs[k],rotation=lerp(a.lean+L.angle,b.lean+R.angle,w);
      const end=mix(a.world(L.end),b.world(R.end),w);
      end[1]=Math.min(end[1],-sole(rotation));
      legs[k]={...StickAct.chain(hip,end,155,155,-1),rotation,contact:w===0?L.contact:w===1?R.contact:null};
    }
    return {hip,lean,arms,legs,offset:0,props:{phase,run:w}};
  }
  // Position-based trunk with a fixed neck-to-hip span. Limbs are articulated
  // pendulums in world angles. They inherit their previous angular velocity,
  // respond to base acceleration and have unilateral knee/elbow limits.
  function fall(source,at,{power=1,seconds=2}={}){
    if(!Number.isFinite(at)||!Number.isFinite(power)||power<.6||power>1.4||!Number.isFinite(seconds)||seconds<=0)throw Error('Invalid fall');
    const hz=180,h=1/hz,first=source(at),before=source(at-h);
    const head=q=>add(q.hip,[465*sin(q.lean),-465*cos(q.lean)]);
    const hip=first.hip.slice(),skull=head(first),samples=[first],events=[];
    const velocity=(p,q)=>p.map((x,i)=>(x-q[i])*hz);
    const a=velocity(hip,before.hip),b=velocity(skull,head(before));
    a[0]-=1130*power;a[1]=-550*power;
    b[0]-=2210*power;b[1]=-520*power;
    const links=[];
    for(const group of ['arms','legs'])for(const k of keys){
      const p=first[group][k],prev=before[group][k];
      const segment=(l,r)=>{
        const q=angle(p[l],p[r]);
        return {q,speed:clamp(delta(q-angle(prev[l],prev[r]))*hz,-8,8)};
      };
      const dx=p.root[0]-hip[0],dy=p.root[1]-hip[1];
      links.push({group,k,arm:group==='arms',upper:segment('root','joint'),lower:segment('joint','end'),
        x:dx*cos(first.lean)+dy*sin(first.lean),y:dy*cos(first.lean)-dx*sin(first.lean),
        last:p.root,vel:velocity(p.root,prev.root),boot:p.rotation});
    }
    function advance(s,len,acc,base,radius,low,high){
      const old=s.q;
      const torque=(-acc[0]*cos(old)-(2450-acc[1])*sin(old))/len;
      s.speed=clamp((s.speed+h*clamp(torque,-108,108))*.979,-10,10);
      let q=clamp(old+s.speed*h,low,high);
      const limit=Math.acos(clamp((-radius-base[1])/len,-1,1));
      // Stay on the same side of the ground contact while it is loaded.
      if(limit>0){
        const turn=2*PI*Math.round(old/(2*PI));
        if(Math.abs(q-turn)<limit){
          const sign=old>=turn?1:-1;
          q=turn+sign*limit;
        }
      }
      s.speed=clamp((q-old)*hz,-10,10);s.q=q;
      return add(base,v(q,len));
    }
    for(let n=1;n<=Math.ceil(seconds*hz);n++){
      const t=n*h,oldH=hip.slice(),oldS=skull.slice();
      for(const [p,u] of [[hip,a],[skull,b]]){
        u[1]+=2600*h;p[0]+=u[0]*h;p[1]+=u[1]*h;
      }
      for(let j=0;j<12;j++){
        const dx=skull[0]-hip[0],dy=skull[1]-hip[1],err=1-465/hypot(dx,dy);
        hip[0]+=.41*err*dx;hip[1]+=.41*err*dy;
        skull[0]-=.59*err*dx;skull[1]-=.59*err*dy;
        skull[1]=Math.min(-199,skull[1]);
        hip[1]=Math.min(hip[1],-113+74*(hip[1]-skull[1])/465);
      }
      for(const [id,p,prior,u,ground] of [['hip',hip,oldH,a,-113+74*(hip[1]-skull[1])/465],['head',skull,oldS,b,-199]]){
        const contact=p[1]>=ground-.001;
        if(contact&&u[1]>160)events.push({id,t:at+t,speed:u[1]});
        u[0]=(p[0]-prior[0])*hz*(contact?.923:.999);
        u[1]=contact&&u[1]>0?-u[1]*.17:(p[1]-prior[1])*hz;
      }
      const lean=atan2(skull[0]-hip[0],hip[1]-skull[1]);
      const pose={hip:hip.slice(),lean,legs:{},arms:{},offset:0,props:{fall:t}};
      for(const l of links){
        const {arm,x,y}=l;
        const root=add(hip,[x*cos(lean)-y*sin(lean),x*sin(lean)+y*cos(lean)]);
        const vel=velocity(root,l.last);
        const acc=vel.map((q,i)=>clamp((q-l.vel[i])*hz,-11000,11000));
        l.last=root;l.vel=vel;
        // Residual muscle tone keeps a falling knee from folding under
        // the hip. The far limb tucks in sooner than the near one.
        const far=l.k==='L';
        const reflex=arm?(ramp(t,.015,.13)-ramp(t,.3,.62)):0;
        const tone=arm?ramp(t,0,.12):ramp(t,.02,.31);
        function spring(seg,goal,strength){
          seg.speed+=h*tone*(strength*delta(goal-seg.q)-5*seg.speed);
        }
        spring(l.upper,arm?(far?.68+1.29*reflex:1.12-.99*reflex):(far?2.31:1.88),arm?31+59*reflex:54);
        spring(l.lower,arm?(far?1.39+1.16*reflex:1.89+.39*reflex):(far?.38:1.07),arm?33+54*reflex:46);
        const joint=advance(l.upper,arm?140:155,acc,root,14,arm?-3.05:-.75,arm?2.5:2.95);
        const rotation=arm?0:l.boot*(1-ramp(t,.02,.37))-.23*ramp(t,.13,.45);
        const end=advance(l.lower,arm?130:155,acc,joint,arm?30:sole(rotation),
          l.upper.q+(arm?.06:-2.62),l.upper.q+(arm?2.65:-.06));
        pose[l.group][l.k]={root,joint,end,rotation,contact:null};
      }
      samples.push(pose);
    }
    function sample(t){
      if(!Number.isFinite(t))throw Error('Invalid fall time');
      if(t<at)return source(t);
      const f=clamp((t-at)*hz,0,samples.length-1),i=Math.floor(f),u=f-i;
      const p=samples[i],q=samples[i+1]||p;
      const hip=mix(p.hip,q.hip,u),lean=lerp(p.lean,q.lean,u);
      const out={hip,lean,arms:{},legs:{},offset:0,props:{fall:t-at}};
      for(const {group,k,arm} of links){
        const a=p[group][k],b=q[group][k],root=mix(a.root,b.root,u);
        const blend=(l,r)=>{const x=angle(a[l],a[r]);return x+u*delta(angle(b[l],b[r])-x)};
        const joint=add(root,v(blend('root','joint'),arm?140:155));
        out[group][k]={root,joint,end:add(joint,v(blend('joint','end'),arm?130:155)),
          rotation:arm?0:lerp(a.rotation,b.rotation,u),contact:null};
      }
      return out;
    }
    return {sample,events};
  }
  return Object.freeze({fall,gait});
})();

// Travel without the impact or props. A step is half a stride cycle.
StickSequence.extend(()=>({
  accelerate(t,{physics}){
    const p=StickFlow.gait(t,physics?.walkSteps??2);
    p.face=StickAct.face(p.props.run,[[0,'calm',0],[0,'focus',1]],[.85,.04]);
    p.tilt=-.65*p.lean;
    return p;
  }
}));
