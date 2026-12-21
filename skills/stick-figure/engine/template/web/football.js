// All points, including the ball, share the actor's 1000-unit stage.
// Sample from absolute clip progress so that replays can run backwards.
const StickFootball=(()=>{
  const hits=Object.freeze({throw:.45,header:.45,kick:.52,receive:.78});
  // Times are clip-local seconds. Contact and optional net impact can be
  // anchored to existing cues, even if the clip duration changes later.
  function plan({duration=1.6,contactTime,netTime,physics={}}){
    const {move,net=false}=physics;
    if(!Object.hasOwn(hits,move)||!Number.isFinite(duration)||duration<=0)
      throw RangeError('Invalid football move or duration');
    const hit=hits[move],impact=contactTime??duration*hit;
    const end=net ? .82 : 1;
    if((net&&move!=='kick')||(!net&&netTime!=null))throw RangeError('Net requires a kick with net enabled');
    const land=netTime??(impact+(duration-impact)*(end-hit)/(1-hit));
    if(![impact,land].every(Number.isFinite)||impact<=0||impact>=land||(net&&land>=duration))
      throw RangeError('Football contacts must be ordered within the shot');
    function progress(t){
      if(!Number.isFinite(t))throw RangeError('Invalid football time');
      if(t<=0)return 0;
      if(t>=duration)return 1;
      if(t<=impact)return hit*t/impact;
      if(net&&t>land)return end+(1-end)*(t-land)/(duration-land);
      return hit+(end-hit)*(t-impact)/(land-impact);
    }
    return {duration,contactTime:impact,netTime:net?land:null,progress};
  }
  return Object.freeze({hits,plan});
})();
StickSequence.extend(({add,rotate,mix,ramp,track,pulse,foot})=>{
  const {hits}=StickFootball;
  function arc(a,b,u,h){
    const q=mix(a,b,u);
    q[1]-=4*h*u*(1-u);
    return q;
  }
  function football(t,{physics={}}){
    const {move,p:t0,radius=64,from,to,net=false}=physics;
    const progress=t0??StickFootball.plan({physics}).progress(t);
    if(!Object.hasOwn(hits,move)||(net&&move!=='kick')||!Number.isFinite(progress)||!Number.isFinite(radius)||radius<45||radius>80)
      throw RangeError('Invalid football move, progress or radius');
    for(const point of [from,to])if(point!==undefined&&(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite)||point[1]>-radius))
      throw RangeError('Invalid football endpoint');
    const p=clamp(progress),hit=hits[move],kick=move==='kick',
      jump=move==='header',toss=move==='throw',trap=move==='receive';
    function body(u){
      if(jump){
        const v=clamp((u-.19)/.54),air=4*v*(1-v);
        const load=pulse(u,0,.12,.12,.19)+pulse(u,.73,.80,.80,1);
        return {hip:[8+29*air,-306+64*load-206*air],lean:track(u,[[0,.04],[.12,.22],[.31,-.16],[.51,.24],[.73,.07],[.81,.23],[1,.04]]),air};
      }
      const drive=kick?pulse(u,.29,.58,.61,1):toss?pulse(u,.18,.53,.53,.97):pulse(u,.71,.85,.85,1);
      const load=kick?pulse(u,0,.28,.28,.54):toss?pulse(u,0,.18,.18,.46):pulse(u,.44,.71,.71,.84);
      return {hip:[31*drive-22*load,-291+25*load+12*drive],
        lean:.025+(kick ? .16:toss ? .21:.145)*drive-(toss ? .22:.112)*load,air:0};
    }
    const {hip,lean,air}=body(p);
    const head=u=>{const b=body(u);return add(b.hip,rotate([0,-465],b.lean))};
    const angle=u=>track(u,[[0,-.48],[.19,-.89],[.45,.81,5],[.64,1.72],[1,2.07]]);
    const carried=u=>add(head(u),rotate([0,-(212+radius)],angle(u)));
    const contact=toss?carried(hit):kick?[153+52.5+radius,-radius]:
      jump?add(head(hit),rotate([0,-198.5-radius],.44)):
      add(body(hit).hip,rotate([-112.5-radius,-141],body(hit).lean));
    const end=kick&&net ? .82 : 1,flight=clamp((p-hit)/(end-hit));
    let ball,spin;
    if(p<hit){
      const u=p/hit;
      ball=toss?carried(p):kick?contact:arc(from??(jump?[-730,-1180]:[-1170,-852]),contact,u,jump?242:188);
      spin=toss?angle(p):kick?0:6*(u-1);
    }else{
      const target=to??(jump?[1240,-560]:trap?[-270,-radius]:kick?[1500,-550]:[1510,-830]);
      ball=arc(contact,target,flight,toss?420:jump?192:kick?165:0);
      if(trap)ball[1]=contact[1]+(target[1]-contact[1])*flight**2;
      if(kick&&net&&p>end){
        const bounce=(p-end)/(1-end);
        ball=arc(target,[target[0]-112,-radius],bounce,80);
        ball[1]=Math.min(ball[1],-radius);
      }
      spin=(toss?angle(hit):0)+(trap?-1.6:9)*flight+(kick&&net?Math.max(0,p-end)*8:0);
    }
    const arms={},legs={};
    for(const [k,side] of [['L',-1],['R',1]]){
      let boot=foot([side*78,-20],0,'sole');
      if(jump&&air>0)boot=foot([side*78-65*air,-20-267*air],.64*air);
      if(kick&&side===1){
        const x=track(p,[[0,78],[.28,-207],[.52,153,1930],[.61,292],[.74,218],[.93,78]]);
        const y=track(p,[[0,-20],[.28,-147],[.47,-58],[.52,-radius-20,-1120],[.63,-254],[.93,-20]]);
        boot=foot([x,y],track(p,[[0,0],[.28,.69],[.52,0],[.63,-.47],[.93,0]]),p===0||p>=.93?'sole':null);
      }
      legs[k]={...StickAct.chain(hip,boot.end,155,155,-1),...boot};
      const root=add(hip,rotate([side*94,toss?-285:-235],lean));
      if(toss){
        const palm=add(carried(p),[side*.6*radius,.8*radius]);
        // The grip releases once. Arms decelerate independently of the flying ball.
        const rest=add(root,[side*144+39,265]);
        // Keep wrists outside the shoulders while the elbows wrap around the head.
        const sweep=pulse(p,.45,.67,.67,.96);
        const wrist=add(mix(palm,rest,ramp(p,.49,.96)),[side*124*sweep,75*sweep]);
        arms[k]=StickAct.chain(root,wrist,266,256,side);
      }else{
        const force=pulse(p,.03,.29,.29,.6),follow=pulse(p,.29,.6,.6,.98);
        // In a chest trap, keep the far arm tucked behind the rib cage.
        const a=trap&&side===-1 ? -.38+.34*pulse(p,.29,.76,.8,1) : kick?side*(.41+force*.65+follow*.65)+.58*(force-follow):
          jump?side*(.48+air*.86)+.54*Math.sin(2*Math.PI*p):
          side*(.38+.84*pulse(p,.29,.76,.8,1))+.18;
        const elbow=add(root,rotate([0,140],-a));
        const curl=trap?(side===-1 ? .16:.5):-.62*side;
        arms[k]={root,joint:elbow,end:add(elbow,rotate([0,130],curl-a))};
      }
    }
    const [hx,hy]=head(p);
    const look=[Math.tanh((ball[0]-hx)/180),Math.tanh((ball[1]-hy)/390)];
    const face=StickAct.face(p,[[0,'focus',0],[hit-.05,'effort',.12],[hit+.17,'relief',.17]],look,
      pulse(p,hit+.014,hit+.036,hit+.04,hit+.078));
    return {hip,lean,legs,arms,face,offset:0,tilt:-lean*.57+.12*look[1],
      props:{ball,radius,spin,contact,hit,flight}};
  }
  return {football};
});

// The ball callback receives the same stage transform as the figure; its
// arguments are in drawing coordinates, after placement and before the camera.
function drawFootball(ctx,options,{drawActor=drawStick,drawBall=drawMatchBall}={}){
  const {t=0,physics={}}=options;
  const clock=StickFootball.plan(options);
  const motion=drawActor(ctx,{hat:'none',belt:false,...options,sequence:'football',
    physics:{...physics,p:physics.p??clock.progress(t)}});
  const {ball,radius,spin}=motion.props;
  const [x,y]=motion.stage(ball),r=motion.s*radius/1000;
  ctx.save();
  try{
    ctx.fillStyle='rgba(30,26,39,.22)';
    ctx.globalAlpha/=1+Math.max(0,motion.y-y-r)/(5*r);
    ellipse(ctx,x,motion.y,r*.89,r*.18);ctx.fill();
  }finally{ctx.restore()}
  ctx.save();
  try{drawBall(ctx,x,y,r,spin*motion.flip)}finally{ctx.restore()}
  return motion;
}

function drawMatchBall(ctx,x,y,r,angle){
  ctx.save();ctx.translate(x,y);ctx.scale(r,r);ctx.rotate(angle);
  circle(ctx,0,0,.94);fillStroke(ctx,'#fffbee',.12);
  ctx.clip();ctx.fillStyle=INK;ctx.strokeStyle=INK;
  function panel(cx,radius){
    ctx.beginPath();
    for(let i=0;i<5;i++){
      const a=i*TAU/5;
      ctx.lineTo(cx+radius*Math.cos(a),radius*Math.sin(a));
    }
    ctx.closePath();ctx.fill();
  }
  panel(0,.39);
  for(let i=0;i<5;i++){
    ctx.beginPath();ctx.moveTo(.29,0);ctx.lineTo(.94,0);ctx.lineWidth=.055;ctx.stroke();
    panel(.99,.28);ctx.rotate(TAU/5);
  }
  ctx.restore();
}
