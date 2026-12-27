// Comedy acting for StickScene. Every clip is authored in natural seconds:
// anticipation, a fast hit into one readable silhouette, a hold with living
// secondary motion, then recovery to the exact pose the scene supplied.
//
// Units match StickScene: 1/1000 of the actor, +Y down, floor at 0. Clips
// return channels; `solve` turns them into joints. Feet are described by the
// ground point under a flat ankle plus lift and roll, so a planted foot cannot
// slide or enter the floor. Arms use body angles measured from hanging down,
// positive towards the front, or an IK target in body, head or world space.
const GagMotions=(()=>{
'use strict';
const {sin,cos,sqrt,atan2,acos,hypot,abs,max,min,round,ceil,PI}=Math;
const smooth=v=>{v=max(0,min(1,v));return v*v*(3-2*v)};
const eases={s:smooth,l:v=>v,i:v=>v*v,o:v=>1-(1-v)**2,b:v=>1+2.6*(v-1)**3+1.6*(v-1)**2};
const rot=([x,y],r)=>[x*cos(r)-y*sin(r),x*sin(r)+y*cos(r)];
const mix=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u);
const TOE=[52.5,20],HEEL=[-27.5,20],SIDES=[['L',-1],['R',1]],LEG=155,REACH=309;
// Keys are [time, value, ease into this key]. A null value is the scene pose.
function track(t,keys,base){
  const at=v=>v==null?base:v;
  if(t<=keys[0][0])return at(keys[0][1]);
  for(let i=1;i<keys.length;i++){
    const [b,y,e='s']=keys[i],[a,x]=keys[i-1];
    if(t>b)continue;
    const u=eases[e]((t-a)/(b-a)),p=at(x),q=at(y);
    return Array.isArray(p)?mix(p,q,u):p+(q-p)*u;
  }
  return at(keys.at(-1)[1]);
}
const pulse=(t,a,b,c,d)=>smooth((t-a)/(b-a))-smooth((t-c)/(d-c));
const hop=(t,a,b,h)=>t<=a||t>=b?0:h*4*(t-a)*(b-t)/(b-a)**2;
const both=(x,lift=0,r=0)=>({L:{x:-x,lift,r},R:{x,lift,r}});
const stand=()=>both(55);
// A step: the foot leaves the floor before it travels.
const step=(t,a,b,x0,x1,h=60)=>({x:t<=a?x0:t>=b?x1:x0+(x1-x0)*smooth((t-a)/(b-a)),lift:hop(t,a,b,h),r:0});

// ------------------------------------------------------------------ clips
// n: natural length, hold: time that stretches when a longer clip is asked,
// peak: most readable moment. q: {t natural time, e running time, n, loop, b scene pose}.
const clips={
  surpriseJump:{n:1.5,hold:1.3,peak:.51,face:'shock',top:-1600,run({t,e,rest}){
    const a=.27,b=.75,h=hop(t,a,b,390),fly=pulse(t,a,.42,.58,b),f=stand();
    for(const [k,s] of SIDES)f[k]={x:s*(55+130*fly),lift:h+75*fly,r:track(t,[[.2,0],[a,.75],[.5,s>0?-.15:.7],[b,0]])};
    const flap=.16*sin(e*34)*fly;
    return {y:track(t,[[0,null],[.2,-208],[a,-322,'i'],[b,-318],[.86,-205,'o'],[1.1,-329],[1.3,null],[1.5,null]],rest.y)-h,
      lean:track(t,[[0,null],[.2,.2],[.34,-.06],[.7,.03],[.86,.2],[1.15,-.02],[1.5,null]],rest.lean),
      tilt:track(t,[[0,null],[.2,.1],[.36,-.12],[.86,.1],[1.5,null]],rest.tilt),
      stretch:track(t,[[0,1],[.2,.84],[.33,1.22],[.5,1.1],[.75,1.12],[.86,.78,'o'],[1.05,1.07],[1.3,1]]),
      head:track(t,[[0,[1,1]],[.2,[1.1,.88]],[.34,[.9,1.14]],[.6,[.98,1.03]],[.86,[1.14,.86],'o'],[1.08,[.97,1.04]],[1.3,[1,1]]]),
      feet:f,out:20*fly,up:26*fly,len:1+.36*fly,front:'LR',hands:{grip:1-fly},w:pulse(t,0,.2,1.05,1.5),
      R:[[0,null],[.2,[-1,-.5]],[.36,[2.15+flap,2.6+flap],'b'],[.66,[2.2-flap,2.5+flap]],[.88,[1,1.5]],[1.5,null]],
      L:[[0,null],[.2,[-1.5,-1]],[.36,[-2.15-flap,-2.6-flap],'b'],[.66,[-2.2+flap,-2.5-flap]],[.88,[-1,-1.5]],[1.5,null]]};
  }},
  jawDrop:{n:2.1,hold:1.45,peak:.9,face:'shock',run({t,e,rest}){
    const w=pulse(t,.16,.32,1.5,1.95),tr=sin(e*41)*w;
    return {x:track(t,[[0,0],[.16,14],[.34,-46,'b'],[1.45,-40],[2,0]]),
      y:track(t,[[0,null],[.16,-298],[.34,-262,'o'],[1.45,-266],[2,null]],rest.y),
      lean:track(t,[[0,null],[.16,.2],[.34,-.2,'b'],[1.45,-.16],[2,null]],rest.lean),
      tilt:track(t,[[0,null],[.16,.14],[.34,-.05],[1.45,-.03],[2,null]],rest.tilt)+.012*tr,
      stretch:track(t,[[0,1],[.16,.88],[.34,1.06],[1.45,1.04],[2,1]]),
      head:track(t,[[0,[1,1]],[.16,[1.12,.86]],[.34,[.84,1.36],'b'],[.55,[.88,1.28]],[1.45,[.88,1.28]],[1.8,[1.05,.95]],[2.1,[1,1]]]),
      feet:{L:t<1?step(t,.17,.36,-55,-150):step(t,1.5,1.8,-150,-55),R:{x:55,lift:0,r:0}},
      out:26*w,up:14*w,len:1+.3*w,front:'LR',hands:{grip:1-w},w:pulse(t,.06,.3,1.5,2.05),
      R:[[0,null],[.16,[.5,.9]],[.34,{at:[196,52],in:'head',bend:-1},'o'],[1.45,{at:[196,52],in:'head',bend:-1}],[2,null]],
      L:[[0,null],[.16,[-.6,-.9]],[.34,{at:[-196,52],in:'head',bend:1},'o'],[1.45,{at:[-196,52],in:'head',bend:1}],[2,null]]};
  }},
  freeze:{n:1.9,hold:1.4,peak:.8,face:'scared',run({t,e,rest}){
    const w=pulse(t,.1,.2,1.45,1.8),tr=w*sin(e*67);
    return {x:track(t,[[0,0],[.12,12],[.2,-52,'o'],[1.4,-52],[1.8,0]])+3.5*tr,
      y:track(t,[[0,null],[.12,-282],[.2,-333,'o'],[1.4,-333],[1.62,-300],[1.9,null]],rest.y),
      lean:track(t,[[0,null],[.12,.16],[.2,-.13,'o'],[1.4,-.13],[1.8,null]],rest.lean)+.004*tr,
      tilt:track(t,[[0,null],[.2,.05,'o'],[1.4,.05],[1.8,null]],rest.tilt),
      stretch:track(t,[[0,1],[.12,.88],[.2,1.13,'o'],[1.4,1.1],[1.65,.96],[1.9,1]]),
      feet:{L:{x:-55,lift:0,r:.42*w},R:{x:track(t,[[.1,55],[.2,150,'o'],[1.4,150],[1.75,55]]),
        lift:track(t,[[.1,0],[.2,190,'o'],[1.4,190],[1.75,0]]),r:.3*w}},
      out:22*w,up:18*w,len:1+.12*w,front:'LR',hands:{grip:1-w},w,
      R:[[0,null],[.12,[.5,1]],[.2,[1.66,3.02],'o'],[1.4,[1.66,3.02]],[1.85,null]],
      L:[[0,null],[.12,[-.5,-1]],[.2,[-1.66,-3.02],'o'],[1.4,[-1.66,-3.02]],[1.85,null]]};
  }},
  point:{n:1.8,hold:1.25,peak:.75,face:'furious',look:[.95,0],run({t,rest}){
    const w=pulse(t,.22,.38,1.3,1.65),jab=pulse(t,.62,.7,.72,.84);
    return {x:track(t,[[0,0],[.24,-40],[.4,82,'b'],[1.25,74],[1.7,0]])-26*jab,
      y:track(t,[[0,null],[.24,-292],[.4,-268,'o'],[1.25,-272],[1.75,null]],rest.y),
      lean:track(t,[[0,null],[.24,-.2],[.4,.27,'b'],[1.25,.22],[1.75,null]],rest.lean)-.08*jab,
      tilt:track(t,[[0,null],[.24,.1],[.4,-.12],[1.25,-.1],[1.75,null]],rest.tilt),
      stretch:track(t,[[0,1],[.24,.94],[.4,1.06],[.6,1],[1.8,1]]),shift:[24*w,0],
      feet:{L:{x:-55,lift:0,r:.3*w},R:t<1?step(t,.2,.4,55,205,70):step(t,1.32,1.62,205,55,50)},
      up:10*w,lenR:1+.42*w-.12*jab,lenL:1+.12*w,front:t>.1&&t<1.6?'R':'',hands:{R:{grip:1,point:w},L:{grip:1}},w:pulse(t,.05,.35,1.3,1.75),
      R:[[0,null],[.24,[-1.05,1.7]],[.4,[1.83,1.83],'o'],[1.25,[1.8,1.8]],[1.75,null]],
      L:[[0,null],[.3,{at:[-96,-62],bend:-1}],[1.25,{at:[-96,-62],bend:-1}],[1.75,null]]};
  }},
  beg:{n:2.8,hold:2.05,peak:1.1,face:'pleading',look:[.7,-.6],run({t,e,rest}){
    const w=pulse(t,.2,.46,2.1,2.5),down=t<1?step(t,.2,.46,0,1,70):step(t,2.1,2.44,1,0,90),pump=w*sin(e*9.5);
    const f={};for(const [k,s] of SIDES)f[k]={x:s*55+(s>0?-144:-98)*down.x,lift:down.lift,r:2.2*w};
    return {x:track(t,[[0,0],[.2,0],[.46,120],[2.05,120],[2.46,0]]),
      y:track(t,[[0,null],[.18,-331],[.46,-170,'i'],[.56,-176],[2.05,-170],[2.44,-296],[2.8,null]],rest.y)-hop(t,.2,.46,26),
      lean:track(t,[[0,null],[.2,-.1],[.5,.2],[2.05,.12],[2.6,null]],rest.lean)+.07*pump,
      tilt:track(t,[[0,null],[.2,-.05],[.5,-.34],[2.05,-.3],[2.6,null]],rest.tilt)-.04*pump,
      stretch:track(t,[[0,1],[.2,1.08],[.47,.84,'i'],[.68,1.03],[2.05,1],[2.3,.92],[2.55,1.05],[2.8,1]]),
      feet:f,len:1+.3*w,out:[24*w,0],front:'LR',hands:{grip:.45+.4*(1-w)},w,
      R:[[0,null],[.2,[.9,1.7]],[.5,{at:[266,-316+26*pump],bend:-1}],[2.05,{at:[266,-316+26*pump],bend:-1}],[2.6,null]],
      L:[[0,null],[.2,[-.9,-1.5]],[.5,{at:[240,-300+26*pump],bend:-1,near:1.5}],[2.05,{at:[240,-300+26*pump],bend:-1,near:1.5}],[2.6,null]]};
  }},
  laughFall:{n:3.5,hold:2.55,peak:2,face:'laugh',lie:true,run({t,e,rest}){
    const g=pulse(t,.12,.3,.95,1.1),down=pulse(t,1.05,1.36,2.6,2.95),ha=abs(sin(e*11)),kick=sin(e*13),fly=pulse(t,1.08,1.4,2.55,2.86);
    const f={};for(const [k,s] of SIDES){const c=(s*kick+1)/2;
      f[k]={x:s*55-20*fly+fly*(s>0?-35:45)+fly*(110-150*c),lift:fly*(170+250*c),r:(-1.35+.5*c)*fly}}
    return {x:track(t,[[0,0],[.3,-20],[.98,-34],[1.36,-262,'i'],[2.55,-262],[2.95,-150],[3.3,0]]),
      y:track(t,[[0,null],[.26,-288],[.98,-262],[1.36,-112,'i'],[1.46,-138,'o'],[1.57,-112,'i'],[2.55,-112],[2.95,-190],[3.4,null]],rest.y)+g*22*ha-down*9*ha,
      lean:track(t,[[0,null],[.14,.2],[.34,-.24],[.98,-.34],[1.36,-1.41,'i'],[2.55,-1.41],[2.95,.3],[3.4,null]],rest.lean)+.05*g*ha,
      tilt:track(t,[[0,null],[.34,-.12],[.98,-.18],[1.36,.12],[2.55,.12],[3.2,null]],rest.tilt),
      stretch:1-.09*(g+down)*ha,feet:f,len:1+.3*(g+down),front:'',near:'LR',hands:{grip:.35},w:pulse(t,.05,.25,2.7,3.3),
      lie:pulse(t,1,1.36,2.6,3.05),
      R:[[0,null],[.28,{at:[52,-96],bend:1}],[2.55,{at:[52,-96],bend:1}],[3.3,null]],
      L:[[0,null],[.28,{at:[6,-140],bend:1,near:.6}],[2.55,{at:[6,-140],bend:1,near:.6}],[3.3,null]]};
  }},
  panicRun:{own:true,face:'panic',peak:.4,run:panic},
  slipFall:{n:3,hold:2.1,peak:.62,face:'shock',lie:true,run({t,e,rest}){
    const up=pulse(t,.24,.5,.86,1.12),flat=pulse(t,.5,.82,2.14,2.5),fl=pulse(t,.3,.4,.74,.9)*sin(e*31);
    // Front foot lands on nothing, shoots away and takes the other with it.
    const f={R:{x:track(t,[[0,55],[.18,175],[.28,300,'i'],[.52,270],[.8,216],[1.12,214],[2.14,214],[2.44,55]]),
        lift:hop(t,0,.18,50)+track(t,[[.18,0],[.28,30],[.52,700,'o'],[.84,330],[1.12,0,'i'],[2.14,0]])+hop(t,2.14,2.44,70),r:track(t,[[.1,0],[.18,-.3],[.5,-1.3],[1.12,-1.2],[2.14,-1.2],[2.44,0]])},
      L:{x:track(t,[[.2,-55],[.34,60],[.54,250],[.82,190],[1.18,172],[2.18,172],[2.48,-55]]),
        lift:track(t,[[.2,0],[.34,130],[.56,560,'o'],[.86,300],[1.18,0,'i'],[2.18,0]])+hop(t,2.18,2.48,70),r:track(t,[[.2,0],[.34,.4],[.56,-1.1],[1.18,-1.2],[2.18,-1.2],[2.48,0]])}};
    return {x:track(t,[[0,0],[.18,40],[.36,30],[.56,20],[.82,-70],[2.1,-70],[2.5,-40],[2.8,0]]),
      y:track(t,[[0,null],[.18,-318],[.32,-380],[.56,-470,'o'],[.82,-108,'i'],[.92,-168,'o'],[1.03,-110,'i'],[2.1,-112],[2.5,-190],[2.88,null]],rest.y),
      lean:track(t,[[0,null],[.18,.1],[.56,-1.5],[.82,-1.4],[2.1,-1.41],[2.5,.34],[2.9,null]],rest.lean),
      tilt:track(t,[[0,null],[.18,.1],[.4,.32],[.82,-.1],[1.03,.02],[2.1,.02],[2.5,-.2],[3,null]],rest.tilt),
      stretch:track(t,[[0,1],[.45,1.15],[.74,1.05],[.86,.82,'o'],[1.05,1.04],[1.3,1],[3,1]]),
      feet:f,len:1+.25*max(up,flat*.6),front:t>.2&&t<.9?'LR':'',hands:{grip:1-max(up,flat)},w:pulse(t,.1,.3,2.3,2.8),lie:max(up,flat),
      R:[[0,null],[.18,[-.6,-.1]],[.4,[1.9+.4*fl,2.3+.4*fl]],[.7,[1.5+.4*fl,1.2+.4*fl]],[.9,[2.05,1.55]],[1.16,{at:[86,-118],bend:-1}],[2.1,{at:[86,-118],bend:-1}],[2.55,[.6,1.1]],[2.9,null]],
      L:[[0,null],[.18,[.5,1]],[.4,[-2-.4*fl,-2.4-.4*fl]],[.56,[-2.3-.3*fl,-2.6-.3*fl]],[.82,{at:[-36,-92],bend:1},'o'],[.92,{at:[-36,-92],bend:1}],[2.1,{at:[-36,-92],bend:1}],[2.55,[-.6,-.2]],[2.9,null]]};
  }},
  facepalm:{n:2.1,hold:1.6,peak:1,face:'really',blink:1,run({t,e,rest}){
    const w=pulse(t,.26,.36,1.65,1.95),no=w*sin(e*4.6);
    return {x:track(t,[[0,0],[.24,-22],[.36,-14],[1.6,-12],[2,0]]),
      y:track(t,[[0,null],[.24,-329],[.36,-286,'o'],[.5,-298],[1.6,-292],[2,null]],rest.y),
      lean:track(t,[[0,null],[.24,-.17],[.36,.24,'b'],[1.6,.26],[2,null]],rest.lean),
      tilt:track(t,[[0,null],[.24,-.16],[.36,.42,'b'],[1.6,.4],[2,null]],rest.tilt)+.05*no,
      stretch:track(t,[[0,1],[.24,1.06],[.36,.9,'o'],[.56,.98],[1.6,.94],[2.1,1]]),
      head:track(t,[[0,[1,1]],[.3,[1,1]],[.37,[.9,1.05],'o'],[.55,[1,1]],[2.1,[1,1]]]),shift:[8*w,22*w],
      feet:stand(),out:[8*w,34*w],lenR:1+.58*w,lenL:1+.1*w,front:t>.16&&t<1.95?'R':'',palm:1,hands:{R:{grip:.15*w+.6*(1-w)},L:{grip:1}},w:pulse(t,.05,.3,1.65,2),
      R:[[0,null],[.24,[1.75,2.7]],[.35,{at:[188,-34],in:'head',bend:-1},'i'],[1.6,{at:[188,-34],in:'head',bend:-1}],[2,null]],
      L:[[0,null],[.36,{at:[-96,-62],bend:-1}],[1.6,{at:[-96,-62],bend:-1}],[2,null]]};
  }},
  victoryDance:{n:2.7,hold:2.2,peak:.86,face:'laugh',top:-1360,run({t,loop,rest}){
    const w=pulse(t,.16,.32,2.22,2.6),{n,phase}=loop(.3,.42,true),i=min(n-1,Math.floor(phase)),v=phase-i,side=i%2?-1:1;
    const h=t<.3?0:120*4*v*(1-v),lift=sin(PI*v)**.7,f=stand();
    if(t>=.3)for(const [k,s] of SIDES){f[k].lift=h+(s===side?165*lift:0);f[k].x=s*55+(s===side?95*lift*(s>0?1:.4):0);f[k].r=h?(s===side?.45:.55)*lift:0}
    const beat=t<.3?0:sin(PI*v),sway=side*beat;
    return {x:-24*sway*w,y:track(t,[[0,null],[.18,-250],[.3,-318],[2.2,-318],[2.42,-300],[2.7,null]],rest.y)-h+34*w*(1-beat),
      lean:track(t,[[0,null],[.18,.14],[.3,0],[2.2,0],[2.7,null]],rest.lean)-.2*sway,
      tilt:track(t,[[0,null],[.3,0],[2.2,0],[2.7,null]],rest.tilt)-.12*sway,
      stretch:track(t,[[0,1],[.18,.86],[.3,1],[2.7,1]])+w*(.17*beat-.08),
      head:[1-.06*w*(beat-.4),1+.07*w*(beat-.4)],
      feet:f,out:20*w,up:26*w,len:1+.42*w,front:'LR',hands:{grip:1},w,
      R:[[0,null],[.18,[-.7,.5]],[.32,[2.38+.16*sway,2.72-.3*beat]],[2.2,[2.38+.16*sway,2.72-.3*beat]],[2.65,null]],
      L:[[0,null],[.18,[-1,.2]],[.32,[-2.38+.16*sway,-2.72+.3*beat]],[2.2,[-2.38+.16*sway,-2.72+.3*beat]],[2.65,null]]};
  }},
  shrug:{n:1.8,hold:1.25,peak:.75,face:'really',run({t,e,rest}){
    const w=pulse(t,.16,.32,1.3,1.65),b=w*sin(e*7);
    return {y:track(t,[[0,null],[.16,-300],[.32,-286,'b'],[1.25,-290],[1.8,null]],rest.y),
      lean:track(t,[[0,null],[.16,.1],[.32,-.1,'b'],[1.25,-.08],[1.75,null]],rest.lean),
      tilt:track(t,[[0,null],[.16,-.05],[.32,.3,'b'],[1.25,.28],[1.75,null]],rest.tilt),
      stretch:track(t,[[0,1],[.16,.92],[.32,1.04],[1.25,1],[1.8,1]]),shift:[0,34*w],
      feet:t<1?{L:step(t,.14,.32,-55,-105,40),R:step(t,.18,.34,55,95,30)}:{L:step(t,1.34,1.56,-105,-55,40),R:step(t,1.42,1.64,95,55,30)},
      out:16*w,up:(44+8*b)*w,len:1+.26*w,front:'LR',hands:{grip:1-w,twist:.75*w},w,
      R:[[0,null],[.16,[.3,.9]],[.32,[.62,2.02],'b'],[1.25,[.62,2.02]],[1.7,null]],
      L:[[0,null],[.16,[-.4,-.7]],[.32,[-.62,-2.02],'b'],[1.25,[-.62,-2.02]],[1.7,null]]};
  }},
  tiptoeSneak:{own:true,face:'sly',look:[.9,-.1],peak:.21,run:sneak},
  sobbing:{n:3.3,hold:2.45,peak:1.4,face:'sobbing',run({t,e,rest}){
    const w=pulse(t,.3,.62,2.5,2.9),sob=w*max(0,sin(e*10.5)),f={};
    for(const [k,s] of SIDES)f[k]={x:track(t,[[.26,s*55],[.6,s>0?226:182],[2.5,s>0?226:182],[2.86,s*55]]),
      lift:hop(t,.26,.6,s>0?80:60)+hop(t,2.5,2.86,s>0?90:60),r:-1.05*w};
    return {x:track(t,[[0,0],[.26,0],[.6,-76],[2.45,-76],[2.9,0]]),
      y:track(t,[[0,null],[.24,-292],[.6,-44,'i'],[.7,-78,'o'],[.8,-44,'i'],[2.45,-44],[2.86,-240],[3.2,null]],rest.y),
      lean:track(t,[[0,null],[.24,.24],[.6,-.12],[2.45,-.1],[2.86,.34],[3.2,null]],rest.lean)+.07*sob,
      tilt:track(t,[[0,null],[.24,.2],[.7,-.2],[2.45,-.18],[3.2,null]],rest.tilt)-.06*sob,
      stretch:track(t,[[0,1],[.24,.94],[.6,1.05],[.66,.8,'o'],[.85,1],[3.3,1]])+.08*sob,
      feet:f,out:16*w,up:(10+26*sob)*w,len:1+.22*w,front:'LR',hands:{grip:1},w:pulse(t,.05,.4,2.5,3.1),
      R:[[0,null],[.24,[.4,.9]],[.66,{at:[112,2],in:'head',bend:-1}],[2.45,{at:[112,2],in:'head',bend:-1}],[3.05,null]],
      L:[[0,null],[.24,[-.5,-.8]],[.66,{at:[-112,2],in:'head',bend:1}],[2.45,{at:[-112,2],in:'head',bend:1}],[3.05,null]]};
  }},
  stompAngry:{n:2.4,hold:1.9,peak:.52,face:'furious',run({t,loop,rest}){
    const w=pulse(t,.08,.26,1.92,2.3),{n,phase}=loop(.26,.55,false),i=min(n-1,Math.floor(phase)),v=t<.26?0:phase-i,side=i%2?-1:1;
    // Slow lift, hard drop at .62, then the whole body absorbs the hit.
    const up=v<.44?smooth(v/.44):v<.62?1-((v-.44)/.18)**2:0,hit=v<.62?0:(1-(v-.62)/.38)**2*min(1,(v-.62)/.05),f=stand();
    f[side>0?'R':'L']={x:side*55+(side>0?105:120)*up,lift:215*up,r:-.12*up};
    return {x:track(t,[[0,0],[.26,-18],[1.9,-18],[2.3,0]]),y:track(t,[[0,null],[.26,-322],[1.9,-322],[2.4,null]],rest.y)+62*hit,
      lean:track(t,[[0,null],[.26,.22],[1.9,.22],[2.35,null]],rest.lean)+w*(-.12*up+.2*hit),
      tilt:track(t,[[0,null],[.26,.04],[1.9,.04],[2.35,null]],rest.tilt)+.14*hit,
      stretch:1+w*(.1*up-.17*hit),head:[1+.1*hit,1-.1*hit],shift:[30*w,8*w],
      feet:f,out:10*w,up:w*(24*up-6),len:1+.24*w,front:'',hands:{grip:1},w,
      R:[[0,null],[.26,[-.72-.24*up+.3*hit,-.52-.24*up]],[1.9,[-.72-.24*up+.3*hit,-.52-.24*up]],[2.3,null]],
      L:[[0,null],[.26,[-1.05-.24*up+.3*hit,-.86-.24*up]],[1.9,[-1.05-.24*up+.3*hit,-.86-.24*up]],[2.3,null]]};
  }},
  wave:{n:2.2,hold:1.6,peak:.8,face:'happy',look:[.8,-.1],run({t,e,rest}){
    const w=pulse(t,.16,.36,1.64,2),s=w*sin((e-.3)*13),bob=w*abs(sin((e-.3)*6.5));
    return {x:track(t,[[0,0],[.18,8],[.36,-22,'b'],[1.6,-22],[2,0]]),
      y:track(t,[[0,null],[.18,-292],[.36,-334,'b'],[1.6,-334],[1.85,-312],[2.2,null]],rest.y)-12*bob,
      lean:track(t,[[0,null],[.18,.12],[.36,-.15,'b'],[1.6,-.15],[2.1,null]],rest.lean)+.03*s,
      tilt:track(t,[[0,null],[.36,.16],[1.6,.16],[2.1,null]],rest.tilt)-.04*s,
      stretch:track(t,[[0,1],[.18,.9],[.36,1.1,'b'],[1.6,1.06],[1.85,.97],[2.2,1]]),
      feet:{L:{x:-55,lift:0,r:.45*w},R:{x:55,lift:0,r:.5*w}},
      out:18*w,up:24*w,lenR:1+.46*w,lenL:1+.1*w,front:t>.12&&t<2?'R':'',hands:{R:{grip:1-w},L:{grip:1-w}},w,
      R:[[0,null],[.18,[-.3,.6]],[.36,[2.42,2.62+.42*s],'b'],[1.6,[2.42,2.62+.42*s]],[2.05,null]],
      L:[[0,null],[.36,[-.85,-1.15]],[1.6,[-.85,-1.15]],[2.05,null]]};
  }},
  faint:{n:3.8,hold:2.85,peak:1.46,face:'dizzy',lie:true,run({t,e,rest}){
    const sw=pulse(t,.25,.5,1,1.25)*sin((e-.25)*7),down=pulse(t,1.2,1.62,2.9,3.3);
    // Topple about the planted heels like a felled tree.
    const th=track(t,[[1.15,0],[1.62,1.225,'i'],[2.85,1.225],[3.25,0]]),fall=th/1.225,bump=hop(t,1.62,1.84,40),leg=hop(t,1.64,1.98,150);
    return {x:-18*sw+track(t,[[0,0],[.4,-14],[1.15,-20],[2.85,-20],[3.3,0]])-262*sin(th)/sin(1.225),
      y:fall<=0?track(t,[[0,null],[.4,-306],[1.15,-318],[3.25,-250],[3.7,null]],rest.y):track(t,[[1.15,-318],[2.85,-318],[3.25,-250]])*cos(th)-6*fall-bump,
      lean:track(t,[[0,null],[.4,-.1],[1.15,-.12],[1.62,-1.41,'i'],[2.85,-1.41],[3.25,.32],[3.7,null]],rest.lean)+.09*sw,
      tilt:track(t,[[0,null],[.4,-.2],[1.15,-.26],[1.62,-.02],[1.74,-.16],[1.9,0],[2.85,0],[3.25,-.1],[3.7,null]],rest.tilt),
      stretch:track(t,[[0,1],[.4,1.05],[1.4,1.08],[1.64,.88],[1.82,1.03],[2,1],[3.8,1]]),
      feet:{L:{x:-55,lift:leg*.8,r:-1.22*fall},R:{x:55,lift:leg,r:-1.22*fall}},
      out:8*down,lenR:1+.52*pulse(t,.1,.36,3,3.4),lenL:1+.12*down,front:t>.1&&t<3.3?'R':'',hands:{grip:.3},w:pulse(t,.1,.36,3,3.6),lie:down,
      R:[[0,null],[.36,{at:[116,-88],in:'head',bend:-1}],[2.85,{at:[116,-88],in:'head',bend:-1}],[3.3,[.5,1.2]],[3.7,null]],
      L:[[0,null],[.4,[-.7,-.35]],[1.2,[-.9,-.6]],[1.44,[-.5,-.2]],[1.86,[-.45,-.1]],[2.85,[-.45,-.1]],[3.3,[-.6,-.2]],[3.7,null]]};
  }}
};

// ---------------------------------------------------------- travelling clips
// A leaping cartoon run. Phase 0 is the landing of a foot. Its ground point
// moves back linearly while planted, exactly cancelling the travel, and both
// feet are free between .28 and .5, where the legs open into a full split.
function runner(c,k){
  const feet={};
  for(const [j,s] of SIDES){
    const q=c+(s<0?.5:0),p=q-Math.floor(q);
    if(p<PLANT){feet[j]={x:(FRONT-RUN.stride*p)*k,lift:0,r:p<.05?-.26*(1-p/.05):p>.14?.85*((p-.14)/(PLANT-.14))**1.5:0};continue}
    const v=(p-PLANT)/(1-PLANT);
    feet[j]={x:k*(lerp(FRONT-RUN.stride*PLANT,FRONT,smooth(v))-185*sin(2*PI*v)),lift:185*sin(PI*v)**.7,
      r:track(v,[[0,.85],[.2,1.5],[.55,.9],[.88,-.3],[1,-.26]])};
  }
  const h=c*2-Math.floor(c*2),a=h/2; // phase since the last landing
  return {y:-296+(a<PLANT?20*sin(PI*a/PLANT):-hop(a,PLANT,.5,62)),feet};
}
const PLANT=.28,FRONT=140,RUN={hz:1.62,stride:900,wind:.2,jump:.3,turn:.34,settle:.34};
function lap(distance){
  const speed=RUN.stride*RUN.hz,length=(n,k)=>k*(speed*RUN.jump+RUN.stride*((n-1)/2+.36));
  if(distance==null)return {steps:2,k:.86,back:true};
  let best;
  for(let n=1;n<80;n++){const k=abs(distance)/length(n,1);if(!best||abs(k-.92)<abs(best.k-.92))best={steps:n,k,back:false}}
  return best;
}
function panicTime(distance,laps=1){
  const {steps,back}=lap(distance),run=((steps-1)/2+.36)/RUN.hz;
  return RUN.wind+RUN.jump+(back?laps*2*run+(laps*2-1)*RUN.turn:run)+RUN.jump+RUN.settle;
}
function panic({elapsed,duration,distance}){
  const {steps,k,back}=lap(distance),laps=back?max(1,round((duration-panicTime())/(panicTime(null,2)-panicTime())+1)):1;
  const n=panicTime(distance,laps),t=elapsed*n/duration,speed=RUN.stride*RUN.hz*k,run=((steps-1)/2+.36)/RUN.hz,c0=1,c1=c0+run*RUN.hz;
  const way=distance<0?-1:1,legs=back?2*laps:1,flail=t*21;
  const out={w:pulse(t,.05,.3,n-.5,n-.05),face:null},half=speed*RUN.jump/2;
  let a=t-RUN.wind,turn=way,x=0,y=null,lean=.56,feet,air=0,open=1;
  const landing=runner(c0,k),leaving=runner(c1,k);
  const blend=(p,q,u)=>Object.fromEntries(['L','R'].map(j=>[j,{x:lerp(p[j].x,q[j].x,u),lift:lerp(p[j].lift,q[j].lift,u),r:lerp(p[j].r,q[j].r,u)}]));
  if(a<=0){
    // Coil, arms in, before exploding out of the pose.
    const u=smooth(t/RUN.wind);
    feet=stand();out.y=[u,-225];lean=[u,.22];turn=1;open=0;out.squash=1-.16*u;
  }else if(a<RUN.jump){
    const u=a/RUN.jump,spin=sin(PI*u);
    turn=u<.5?1:way;
    air=hop(u,0,1,150);feet=blend(stand(),runner(c0-.2*(1-u),k).feet,smooth(u));
    for(const [j,s] of SIDES){const g=u*17+(s>0?0:PI);feet[j].x=(way<0?lerp(feet[j].x,0,spin):feet[j].x)+80*spin*cos(g);feet[j].lift+=air+spin*(60+60*sin(g))}
    x=way*half*u*u;out.y=[1,lerp(-318,landing.y,u)-air];lean=lerp(.22,.58,smooth(u))*(way<0?abs(cos(PI*u)):1);open=smooth(u*3);out.squash=1+.18*spin;
  }else{
    a-=RUN.jump;x=way*half;
    let leg=0,dir=way;
    while(leg<legs-1&&a>=run+RUN.turn){a-=run+RUN.turn;x+=dir*speed*run;dir=-dir;leg++}
    turn=dir;
    if(a<run){
      const r=runner(c0+a*RUN.hz,k);feet=r.feet;x+=dir*speed*a;out.y=[1,r.y];
      out.squash=1+.07*sin(4*PI*(a*RUN.hz));lean=.58+.05*sin(4*PI*a*RUN.hz);
    }else if(leg<legs-1){
      // Skid into the air, spin round while both feet are free.
      const b=a-run,u=b/RUN.turn;x+=dir*(speed*run+speed*b*(1-u));
      const tuck=both(26,120,.3);
      feet=u<.5?blend(runner(c1+.12*u,k).feet,tuck,smooth(2*u)):blend(tuck,runner(c0-.12*(1-u),k).feet,smooth(2*u-1));
      air=hop(u,0,1,130);for(const j of ['L','R'])feet[j].lift+=air;
      turn=u<.5?dir:-dir;out.y=[1,lerp(leaving.y,landing.y,u)-air];lean=.58*abs(cos(PI*u));out.squash=1+.12*sin(PI*u);
    }else{
      const b=min(a-run,RUN.jump),u=b/RUN.jump,s=max(0,(a-run-RUN.jump)/RUN.settle);x+=dir*(speed*run+half*(1-(1-u)**2));
      const fix=turn<0;
      feet=blend(runner(c1+.12*u,k).feet,stand(),smooth(u));air=hop(u,0,1,120);for(const j of ['L','R'])if(u<1)feet[j].lift+=air+(fix?60*sin(PI*u):0);
      if(fix&&u<1)for(const [j,q] of SIDES)feet[j].x=lerp(feet[j].x,q*20,sin(PI*u)**2);
      if(u>=.5)turn=1;
      out.y=s>0?[1-smooth(s),track(s,[[0,-306],[.3,-228,'o'],[1,-318]])]:[1,lerp(leaving.y,-306,u)-air];
      lean=s>0?[1-smooth(s),lerp(-.22,.02,s)]:lerp(.58,-.22,smooth(u))*(fix?abs(cos(PI*u)):1);
      open=1-smooth(s*1.4);out.squash=s>0?track(s,[[0,1.05],[.3,.82,'o'],[.7,1.05],[1,1]]):1.05;
    }
  }
  const W=v=>Array.isArray(v)?v:[1,v],q=.42*sin(flail),r=.42*sin(flail+2.2);
  return {travel:x,turn,yw:W(out.y),leanw:W(lean),stretch:out.squash,feet,sockets:1-open,
    out:18*open,up:22*open,len:1+.36*open,front:'LR',hands:{grip:1-open},w:out.w,
    tiltw:[open,-.24+.05*sin(flail*2)],
    armw:{w:open,R:[1.85+.8*q,2.45+1.1*q],L:[-1.85+.6*r,-2.35+r]}};
}
const SNEAK={start:.34,step:.5,end:.4,pace:170};
const sneakSteps=d=>d==null?4:max(3,ceil(abs(d)/SNEAK.pace)+1);
const sneakTime=d=>SNEAK.start+sneakSteps(d)*SNEAK.step+SNEAK.end;
function sneak({elapsed,duration,distance}){
  const d=distance??0;
  let n=sneakSteps(distance),time=sneakTime(distance);
  if(distance==null){n=max(2,2*round((duration-SNEAK.start-SNEAK.end)/SNEAK.step/2));time=SNEAK.start+n*SNEAK.step+SNEAK.end}
  const t=elapsed*time/duration,q=max(0,min(n,(t-SNEAK.start)/SNEAK.step)),i=min(n-1,Math.floor(q)),v=q-i,w=pulse(t,.05,SNEAK.start,time-SNEAK.end,time-.04);
  const gap=n>1?d/(n-1):0,at=j=>min(j,n-1)*gap,world={};
  // Foot j lands at mark j+1. The last step closes the stance.
  let sum=0;
  for(const [k,s] of SIDES){
    const mine=s>0?0:1,last=i%2===mine?i-2:i-1,from=last<0?0:at(last+1),moving=i%2===mine;
    const u=moving?smooth((v-.12)/.76):0,to=moving?at(i+1):from,lift=moving?sin(PI*max(0,min(1,(v-.08)/.84)))**.8:0;
    const x=from+(to-from)*u;sum+=x/2;
    world[k]={x:x+s*55+(moving?125*lift*(d<0?-.3:1):0),lift:200*lift,r:w*(.62-.2*lift)};
  }
  const feet=Object.fromEntries(['L','R'].map(k=>[k,{...world[k],x:world[k].x-sum}])),lift=sin(PI*v),side=i%2?-1:1;
  return {travel:sum,yw:[w,-286-16*lift],x:-side*20*lift*w,leanw:[w,.44+.05*lift],tiltw:[w,-.38+.07*sin(t*3.1)],shift:[34*w,16*w],
    stretch:1+w*(-.05+.07*lift),feet,out:[-60*w,10*w],up:6*w,len:1+.26*w,front:'',near:'R',hands:{grip:.25+.6*(1-w),R:{twist:1.7*w},L:{twist:-1.7*w}},w,
    armw:{w,R:[1.42+.16*side*lift,2.5+.14*side*lift],L:[1.62-.16*side*lift,2.4-.14*side*lift]}};
}

// ----------------------------------------------------------------- solver
function footOf({x,lift,r}){
  const p=r>0?TOE:HEEL,q=rot(p,r),end=[x+p[0]-q[0],-max(0,lift)-q[1]];
  const at=v=>{const o=rot(v,r);return [end[0]+o[0],end[1]+o[1]]};
  return {end,rotation:r,contact:lift>1e-6?null:abs(r)<1e-9?'sole':r>0?'toe':'heel',toe:at(TOE),heel:at(HEEL)};
}
const near=(a,c)=>{while(a>c+PI)a-=2*PI;while(a<=c-PI)a+=2*PI;return a};
function reach(root,end,a,b,bend,hint){
  const x=end[0]-root[0],y=end[1]-root[1],d=max(abs(a-b)+1,min(a+b-.5,hypot(x,y))),dir=atan2(x,y);
  const upper=near(dir+bend*acos(max(-1,min(1,(a*a+d*d-b*b)/(2*a*d)))),hint);
  const joint=[a*sin(upper),a*cos(upper)],tip=[d*sin(dir),d*cos(dir)];
  return [upper,near(atan2(tip[0]-joint[0],tip[1]-joint[1]),upper)];
}
// Callers outside StickScene may hand over a partial pose.
function neutral(p){
  p.hip??=[0,-326];p.lean??=.025;p.tilt??=-.72*p.lean;p.offset??=0;p.legs??={};p.arms??={};p.props??={};p.props.hands??={};
  for(const [k,s] of SIDES){
    if(!p.legs[k]){const root=[p.hip[0]+s*32,p.hip[1]],f=footOf({x:s*55,lift:0,r:0});p.legs[k]={...StickAct.chain(root,f.end,LEG,LEG,-1),...f}}
    if(!p.arms[k]?.root){
      const root=rot([73*s,-235],p.lean),a=s<0?-.55:-.17,b=s<0?-.09:.29,r=[p.hip[0]+root[0],p.hip[1]+root[1]],j=[r[0]+140*sin(a),r[1]+140*cos(a)];
      p.arms[k]={root:r,joint:j,end:[j[0]+130*sin(b),j[1]+130*cos(b)]};
    }
    p.props.hands[k]??={grip:.88,turn:.5};
  }
  return p;
}
function solve(s,p,t){
  const base={hip:p.hip.slice(),lean:p.lean,tilt:p.tilt},w=s.w,pair=([u,v],b)=>b+(v-b)*u;
  const lean=s.leanw?pair(s.leanw,base.lean):s.lean??base.lean,tilt=s.tiltw?pair(s.tiltw,base.tilt):s.tilt??base.tilt;
  const y=s.yw?pair(s.yw,base.hip[1]):s.y??base.hip[1],stretch=s.stretch??1,scale=s.head??[1,1],shift=s.shift??[0,0];
  const hip=[base.hip[0]+(s.x??0),y],boots={},socket=k=>rot([(k==='L'?-32:32)*(s.sockets??1),0],lean-base.lean);
  for(const [k] of SIDES)boots[k]=footOf(s.feet[k]);
  // A planted foot wins over the pelvis; a free foot follows the pelvis.
  for(let pass=0;pass<8;pass++)for(const [k] of SIDES){
    const b=boots[k];if(!b.contact)continue;
    const r=socket(k),dx=b.end[0]-hip[0]-r[0],dy=b.end[1]-hip[1]-r[1],d=hypot(dx,dy);
    if(d>REACH){hip[0]+=dx*(d-REACH)/d;hip[1]+=dy*(d-REACH)/d}
  }
  for(const [k] of SIDES){
    const r=socket(k),root=[hip[0]+r[0],hip[1]+r[1]],b=boots[k],dx=b.end[0]-root[0],dy=b.end[1]-root[1],d=hypot(dx,dy);
    if(d>REACH){
      const u=REACH/d-1;for(const q of [b.end,b.toe,b.heel]){q[0]+=dx*u;q[1]+=dy*u}
    }
    p.legs[k]={...StickAct.chain(root,b.end,LEG,LEG,-1),...b};
  }
  const world=v=>{const q=rot(v,lean);return [hip[0]+q[0],hip[1]+q[1]]},local=v=>rot([v[0]-hip[0],v[1]-hip[1]],-lean);
  const skull=[shift[0],-(320*stretch+145)+shift[1]];
  const spot=v=>{
    if(v.in==='head'){const q=rot([v.at[0]*scale[0],v.at[1]*scale[1]],tilt);return [skull[0]+q[0],skull[1]+q[1]]}
    return v.in==='world'?local(v.at):v.at;
  };
  p.armLength={};
  for(const [k,side] of SIDES){
    const old=p.arms[k],r0=rot([old.root[0]-base.hip[0],old.root[1]-base.hip[1]],-base.lean);
    const out=Array.isArray(s.out)?s.out[side<0?0:1]:s.out??0,root=[r0[0]+side*out,(r0[1]-(s.up??0))*stretch];
    const len=s['len'+k]??s.len??1,a=140*len,b=130*len;
    const rest=[atan2(old.joint[0]-old.root[0],old.joint[1]-old.root[1])+base.lean,atan2(old.end[0]-old.joint[0],old.end[1]-old.joint[1])+base.lean];
    let [u,f]=s.armw?mix(rest,s.armw[k],s.armw.w):track(t,s[k].map(([at,v,e])=>[at,v&&!Array.isArray(v)?reach(root,spot(v),a,b,v.bend,v.near??side*.9):v,e]),rest);
    const R=world(root);
    const pose=()=>{const j=[R[0]+a*sin(u-lean),R[1]+a*cos(u-lean)];return {root:R,joint:j,end:[j[0]+b*sin(f-lean),j[1]+b*cos(f-lean)]}};
    let arm=pose();
    // Hands rest on the floor instead of passing through it.
    const floorJ=s.lie>.35?-28:-14,floorH=s.lie>.35?-78:-44;
    if(arm.joint[1]>floorJ){const c=max(-1,min(1,(floorJ-R[1])/a)),q=u-lean;u=lean+(near(q,0)<0?-acos(c):acos(c));arm=pose()}
    if(arm.end[1]>floorH){const c=max(-1,min(1,(floorH-arm.joint[1])/b)),q=near(f-lean,0);f=lean+(q<0?-acos(c):acos(c));arm=pose()}
    p.arms[k]=arm;p.armLength[k]=len;
    const h=p.props.hands[k],g={...s.hands,...s.hands?.[k]};
    h.grip=lerp(h.grip,g.grip??h.grip,w);h.size=1+(.28+(s.palm?.22:0))*w;h.point=g.point??0;
    const flat=smooth((arm.end[1]+95)/50),along=near(PI-(f-lean)+(g.twist??0)*side,.5);
    h.turn=lerp(h.turn,lerp(along,arm.end[0]<arm.joint[0]?-PI/2:PI/2,flat),w);
  }
  Object.assign(p,{hip,lean,tilt,stretch,headScale:scale,headShift:shift,lie:s.lie??0});
  // 'front' covers the face, 'near' covers the torso only.
  const layer=k=>s.front?.includes(k)&&w>.001?'front':s.near?.includes(k)&&w>.001?'body':null;
  p.layers={L:layer('L'),R:layer('R')};
  if(s.travel!=null)p.travel=s.travel;
  if(s.turn!=null)p.turn=s.turn;
  return p;
}
// ------------------------------------------------------------ staged clips
// Solo gags with large props. They use the interaction solver, so hands meet
// the body that is really drawn: people, living objects and creatures. Clip
// space starts at the actor's mark with +x forward and the floor at 0; `run`
// returns channels for the body and a list of props in the same space.
//   n length, hold the still moment a longer clip extends, marks the beats
//   anticipation, hit, reaction and settle, room the space the clip needs.
// K.e keeps running while the clip holds. K.loop spreads whole dance beats.
const kit=()=>StickInteractions.kit;
const gait=(...a)=>kit().gait(...a),flop=(...a)=>kit().flop(...a),plop=(...a)=>kit().plop(...a),pop=(...a)=>kit().pop(...a);
const bang=(...a)=>kit().bang(...a),puffs=(...a)=>kit().puffs(...a),birds=(...a)=>kit().birds(...a);
const ramp=(t,a,b)=>smooth((t-a)/(b-a)),F=(x,lift=0,r=0)=>({x,lift,r}),ST=(x=0,w=55)=>({L:F(x-w),R:F(x+w)});
const IDLE={R:[-.15,.3],L:[-.4,-.05]},AKIMBO=[-.95,1.15];
const beats=(t,list,a=.12,b=0,c=.03,d=.16)=>max(0,...list.map(q=>pulse(t,q-a,q+b,q+c,q+d)));
const exp0=(s,k)=>Math.exp(-k*max(0,s)),at2=([x,y])=>({x,y}),floor=Math.floor;
const angle=([x,y],[u,v])=>atan2(v-y,u-x);
const kneel=(x,r=2.2)=>({L:F(x-98,0,r),R:F(x-144,0,r)});
const big=(R,L=R)=>({R,L}),UNDER=-.6; // UNDER shrinks a hand to nothing below the fist of its prop
const out=f=>Object.assign(f,{bend:-1}),crown=K=>-(322*K.A.leg+320*K.A.torso+K.A.head);
const staged={
  eatHungrily:{n:3.5,hold:2.9,marks:[.42,.8,1.8,3.0],room:[-580,690],wide:[-780,710],top:-1290,view:'side',run(t,K){
    const bites=[.82,1.14,1.46,1.78],chomp=beats(t,bites),k=bites.filter(b=>t>=b).length,full=pulse(t,2.2,2.42,3.05,3.35);
    const chew=(t>.85&&t<2.2)?sin(t*34):0,rub=K.e*11;
    return {A:{y:track(t,[[0,-322],[.42,-318],[.72,-292],[1.9,-292],[2.4,-306],[3.4,-322]])+18*chomp,
      lean:track(t,[[0,.03],[.42,-.24],[.7,.22],[1.9,.22],[2.36,-.34],[3.05,-.32],[3.4,.03]])+.14*chomp,
      tilt:track(t,[[0,0],[.42,.16],[.7,-.16],[1.9,-.1],[2.36,-.12],[3.4,0]])+.2*chomp,
      stretch:1-.06*chomp+.04*full,head:[1+.06*chew+.12*pulse(t,.8,.95,2.2,2.3)-.05*chomp,1-.05*chew+.09*chomp],
      feet:{L:F(-55),R:F(55+95*pulse(t,.45,.65,2.95,3.2),hop(t,.45,.65,50)+hop(t,2.95,3.2,50))},
      R:[[0,IDLE.R],[.3,m=>m.body(330,250),'b'],[.44,m=>m.body(340,255)],[.72,m=>m.face(330-60*chomp,190)],[1.95,m=>m.face(330-60*chomp,190)],[2.08,[2.7,3.2]],[2.22,[4.68,4.08]],[2.42,m=>[m.belly[0]+150+22*sin(rub),m.belly[1]+26*cos(rub)]],[3.05,m=>[m.belly[0]+150+22*sin(rub),m.belly[1]+26*cos(rub)]],[3.45,IDLE.R]],
      L:[[0,IDLE.L],[.32,[-.6,-1.2]],[.72,m=>m.face(280-60*chomp,280)],[1.95,m=>m.face(280-60*chomp,280)],[2.4,[-.8,-.3]],[3.05,[-.8,-.3]],[3.45,IDLE.L]],
      lenR:1.1,front:t<2.05?'R':'',near:'L',size:big(t<2.08?UNDER:1.35,1.35),grip:big(.8),talk:62*beats(t,bites,.2,-.06,-.02,.06)+70*pulse(t,2.62,2.68,2.84,2.92),
      face:[[0,'hungry',.12],[.95,'yummy',.1],[2.2,'relief',.15],[3.1,'happy',.2]],look:t<.6?[.9,-.1]:[.7,.1]},
      props(P){
        const h=P.A.hand.R,out=[],toss=(t-2.1)/.6;
        if(t<2.1)out.push({g:'drumstick',x:h[0],y:h[1],s:pop(t,.02,9),rot:track(t,[[0,.2],[.44,.25],[.72,-.62],[1.95,-.62],[2.1,-1.5]]),k,front:true});
        else if(toss<1)out.push({g:'drumstick',x:h[0]*(1-toss)-430*toss,y:lerp(-760,-40,toss)-900*toss*(1-toss),rot:-9*toss,k:4,free:true,s:1-.7*ramp(toss,.8,1)});
        for(const b of bites)if(t>b&&t<b+.42)out.push({g:'bits',x:P.A.face(190,80)[0],y:P.A.face(190,80)[1],u:(t-b)/.42,cols:['#b5652b','#f0c48a','#8d4a2b'],front:true});
        if(t>2.62&&t<3.2){const u=(t-2.62)/.58,p=P.A.face(250,40);out.push({art:'burp',x:p[0]+170*u,y:p[1]-140*u,r:50+80*u,alpha:1-ramp(u,.7,1),front:true})}
        return out;
      }};
  }},
  spitTake:{n:3.4,hold:2.75,marks:[.6,1.26,1.6,2.9],room:[-620,1270],wide:[-950,1240],top:-1290,view:'side',run(t,K){
    const drink=pulse(t,.2,.45,.86,.96),puff=pulse(t,.9,1.0,1.18,1.24),spit=pulse(t,1.2,1.27,1.75,1.95),shake=sin(t*70)*spit,gulp=drink*max(0,sin(t*22));
    return {A:{x:track(t,[[0,0],[1.0,-26],[1.2,-60],[1.28,34,'i'],[1.9,20],[2.4,0]]),
      y:track(t,[[0,-322],[.45,-326],[1.0,-312],[1.2,-286],[1.3,-300,'i'],[2.4,-318]]),
      lean:track(t,[[0,.03],[.45,-.24],[.86,-.28],[1.0,-.02],[1.2,-.3],[1.28,.42,'i'],[1.8,.36],[2.2,.12],[2.9,.12],[3.3,.03]])+.012*shake,
      tilt:track(t,[[0,0],[.45,-.42],[.86,-.5],[1.0,.12],[1.2,-.16],[1.28,-.12,'i'],[1.8,-.1],[2.2,.2],[3.2,0]])+.02*shake,
      stretch:1+.04*gulp-.1*puff,head:[1+.34*puff-.1*spit,1-.1*puff+.12*spit],
      feet:{L:F(-55-70*pulse(t,1,1.18,2.1,2.4),hop(t,1,1.18,40)+hop(t,2.1,2.4,40)),R:F(55)},
      R:[[0,IDLE.R],[.2,m=>m.body(250,200),'b'],[.45,m=>m.face(265,60)],[.86,m=>m.face(265,60)],[1.02,m=>m.body(300,190)],[1.9,m=>m.body(290,40)],[3.0,m=>m.body(290,40)],[3.35,IDLE.R]],
      L:[[0,IDLE.L],[.45,AKIMBO],[1,AKIMBO],[1.26,[-1.5,-2.0]],[1.8,[-1.4,-1.9]],[2.15,m=>m.face(150,100)],[2.75,m=>m.face(165+26*sin(K.e*14),100)],[3.3,IDLE.L]],
      front:t>2&&t<3.1?'LR':'R',size:big(UNDER,1.35),grip:{R:1,L:.4},talk:75*spit,
      face:[[0,'happy',.1],[.9,'shock',.06],[1.24,'gagging',.05],[1.85,'speechless',.2],[2.9,'really',.2]],look:[.95,0]},
      props(P){
        const h=P.A.hand.R,s=pop(t,.02,3.4),out=[],m=P.A.face(175,75);
        out.push({g:'mug',x:h[0],y:h[1],s,rot:track(t,[[.2,0],[.45,-1.05],[.86,-1.2],[1.02,.1],[1.28,.35],[1.9,.75],[3,.75]]),full:t<.3?1:0,front:true});
        if(spit>.02)out.push({g:'spray',x:m[0],y:m[1],rot:-.1,t:K.e,k:ramp(t,1.2,1.34),off:ramp(t,1.6,1.95),front:true});
        if(t>1.32&&t<3.3)out.push({g:'pool',x:640,y:0,w:210*ramp(t,1.4,1.9)*(1-ramp(t,3.0,3.3)),col:'#c98543'});
        if(t>1.9&&t<3)for(const i of [0,1])out.push({g:'drop',x:m[0]-30+i*36,y:m[1]+((K.e*1.4+i*.5)%1)*260,s:.7,col:'#c98543',front:true});
        return out;
      }};
  }},
  sneezeLaunch:{n:4.1,hold:2.9,marks:[1.12,1.34,1.72,3.6],room:[-1340,940],wide:[-1420,940],top:-1340,view:'side',run(t,K){
    const hit=1.32,s=t-hit,a=[.3,.68,1.08].map((q,i)=>pulse(t,q-.22,q,q+.06,q+.22)*(1+.5*i)),ah=max(...a),jit=sin(t*60)*ah*.02;
    if(s<0)return {A:{x:-24*ah,y:-322+track(t,[[0,0],[1.08,6],[hit,24]]),lean:.02-.2*ah+track(t,[[1.14,0],[hit,.75,'i']])+jit,tilt:-.26*ah+track(t,[[1.14,0],[hit,-.2]]),stretch:1+.11*ah,head:[1+.05*ah,1+.09*ah],
      feet:{L:F(-55),R:F(55,0,0)},R:[[0,IDLE.R],[.3,m=>m.face(215,30)],[1.1,m=>m.face(240,20)],[hit,[-1.2,-1.6]]],L:[[0,IDLE.L],[.3,[-.9,-1.6]],[1.1,[-1.5,-2.6]],[hit,[-1.3,-1.8]]],
      front:'R',size:big(1.35),grip:{R:.1,L:.2},talk:58*min(1,ah),face:[[0,'sneeze',.1]],look:[.2,-.8]},
      props(P){return ah>.35?[{g:'gasp',x:P.A.face(330,90)[0],y:P.A.face(330,90)[1],k:min(1,ah),t,front:true}]:[]}};
    const f=flop(s,{x0:0,dist:470,h:190,land:.46,up:1.28,h0:-298,lean0:-.77,slide:60}),home=s>=f.done?gait(t,[{a:hit+f.done,b:3.98,to:0,n:3}],-180):null;
    return {A:home?{...home,y:-322-home.bob,lean:.1,face:[[0,'dizzy',.01],[3.6,'relief',.2]]}
      :{...f,R:[[hit,[-1.2,-1.6]],[hit+.17,[1.9,1.8]],[hit+.5,[2.7,2.8]],[2.7,[2.6,2.7]],[3.2,IDLE.R]],L:[[hit,[-1.3,-1.8]],[hit+.17,[1.7,1.6]],[hit+.5,[-2.4,-2.3]],[2.7,[-2.4,-2.3]],[3.2,IDLE.L]],
        head:track(s,[[0,[1.25,.8]],[.16,[.86,1.16]],[.4,[1,1]]]),size:big(1.35),grip:big(.15),talk:70*(1-ramp(s,.3,.5)),face:[[0,'yelling',.01],[hit+.52,'dizzy',.1]]},
      props(P){
        const out=[],u=s/.95;
        if(u<1)out.push({g:'blast',x:110+50*eases.o(u),y:crown(K)+150+40*u,s:track(u,[[0,.35],[.16,1.0,'o'],[.4,.86],[1,.95]]),seed:floor(s*12)%2,alpha:1-ramp(u,.55,1),front:true});
        if(s<.4)out.push({fx:'speedLines',x:P.A.hip[0]+240,y:P.A.hip[1]-110,dir:PI,s:4,len:85,count:7,t,front:true});
        if(s<.3)out.push({g:'snap',x:120,y:crown(K)+140,r:210,k:s/.3,n:9,front:true});
        return [...out,...puffs(t,hit+.46,[P.A.hip[0],-16],3.6),...birds(t,hit+.75,3.0,P.A.head)];
      }};
  }},
  sweepFloor:{n:3.6,hold:2.45,marks:[.5,.95,1.8,3.1],room:[-500,1060],wide:[-750,1060],top:-1380,view:'side',run(t,K){
    const go=pulse(t,.12,.4,2.5,2.7),{n,phase,on}=K.loop(.3,.52),v=phase-floor(phase),i=min(n,floor(phase)),s=!on?-1:v<.42?track(v,[[0,-1],[.42,1,'i']]):track(v,[[.42,1],[1,-1]]),done=ramp(t,2.6,2.8);
    const top=m=>[m.shoulder[0]+lerp(95-45*s,150,done),m.shoulder[1]+lerp(-70+30*s,-20,done)],low=m=>[m.shoulder[0]+lerp(190+45*s,150,done),m.shoulder[1]+lerp(150,190,done)];
    return {A:{x:30*s*go,y:-318+16*(1+s)*go,lean:lerp(.05,.24+.16*s,go)-.14*done*(1-ramp(t,3.2,3.5)),tilt:-.12*go+.05*s*go,stretch:1-.03*s*go,
      feet:{L:F(-55-60*pulse(t,.1,.3,2.5,2.7),hop(t,.1,.3,40)+hop(t,2.5,2.7,40)),R:F(55+90*pulse(t,.18,.38,2.6,2.8),hop(t,.18,.38,50)+hop(t,2.6,2.8,40))},
      R:[[0,IDLE.R],[.3,low],[3.2,low],[3.55,IDLE.R]],L:[[0,IDLE.L],[.3,top],[3.2,top],[3.55,IDLE.L]],near:'L',front:'R',size:big(1.35),grip:big(1),
      face:[[0,'effort',.12],[2.6,'innocent',.15]],look:t<2.6?[.8,.6]:[.9,-.4]},
      props(P){
        const k=pop(t,.04,3.6),lump=min(1,(i+(v>.42?1:0))/n),head=[lerp(395+130*s,300,done),-6],out=[{g:'rug',x:720,y:0,s:k,lump,t}];
        const a=P.A.hand.L,b=P.A.hand.R;
        out.push({g:'broom',a:t<.3?mix([a[0],a[1]-60],a,1):a,b,head,s:k});
        if(go>.3)for(let j=0;j<4;j++)out.push({g:'tuft',x:head[0]+90+j*38+40*s,y:-20-((j*37)%5)*9*(1+s),s:.55+.12*(j%3),rot:j+3*s,front:true});
        if(go>.5&&v>.2&&v<.75)out.push({art:'puff',x:head[0]+150,y:-50-70*(v-.2),r:34+70*(v-.2),seed:3+i,alpha:1-ramp(v,.45,.75),front:true});
        if(t>2.75&&t<3.4)out.push({g:'note',x:P.A.face(230,60)[0]+120*(t-2.75),y:P.A.face(230,40)[1]-200*(t-2.75),s:1.1,front:true});
        return out;
      }};
  }},
  halay:{n:3.4,hold:2.95,marks:[.25,.55,1.6,3.05],room:[-690,740],wide:[-790,680],top:-1370,run(t,K){
    const w=pulse(t,.1,.28,3.0,3.25),{n,phase,on}=K.loop(.24,.46,true),i=min(n-1,floor(phase)),v=phase-i,side=i%2?-1:1,b=on?sin(PI*v):0,kick=b**.8;
    const f=ST();if(on){f[side>0?'R':'L']=F(side*55+(side>0?185:-60)*kick*(side>0?1:-3.4),235*kick,(side>0?-.45:-.3)*kick);f[side>0?'L':'R']=F(-side*55,hop(v,.12,.88,58),.25*sin(PI*v))}
    // One arm waves the kerchief, the other rests on a neighbour who is not there.
    const wv=sin(K.e*13),wave=out(m=>[m.head[0]+300+44*wv,m.head[1]-175-30*abs(wv)]),line=out(m=>[m.shoulder[0]-345,m.shoulder[1]-30+34*b]);
    return {A:{x:-34*side*b*w,y:-318-hop(v,.12,.88,58)*(on?1:0)+34*w*(1-b),lean:-.13*side*b*w-.05*w,tilt:.13*side*b*w,stretch:1+w*(.09*b-.05),feet:f,
      R:[[0,IDLE.R],[.28,wave,'b'],[3,wave],[3.35,IDLE.R]],L:[[0,IDLE.L],[.28,line,'b'],[3,line],[3.35,IDLE.L]],
      lenR:1.3,lenL:1.25,front:'R',size:big(UNDER,1.45),grip:{R:1,L:.1},face:[[0,'laugh',.12]],look:[.4,-.2]},
      props(P){const h=P.A.hand.R,k=pop(t,.08,3.36);return [{g:'hanky',x:h[0],y:h[1],s:k,t:K.e,front:true},{g:'drum',x:-470,y:0,s:k,hit:1-v},...notes(K.e,[-380,-930],w)]}};
  }},
  bellyDance:{n:3.4,hold:2.95,marks:[.3,.6,1.7,3.05],room:[-540,700],wide:[-870,570],top:-1350,run(t,K){
    const w=pulse(t,.12,.34,3,3.25),{phase}=K.loop(.3,.5,true),s=sin(PI*phase),q=cos(PI*phase),z=sin(K.e*6),up=out(m=>[m.head[0]+295+24*z,m.head[1]-190-34*z]),low=out(m=>[m.shoulder[0]-340,m.shoulder[1]+10-90*z]);
    return {A:{x:120*s*w,y:-314+22*abs(q)*w,lean:-.38*s*w,tilt:.5*s*w,stretch:1+.05*q*w,shift:[34*s*w,0],
      feet:{L:F(-55-20*w,0,.25*max(0,s)*w),R:F(55+20*w,0,.25*max(0,-s)*w)},
      R:[[0,IDLE.R],[.34,up,'b'],[3,up],[3.35,IDLE.R]],L:[[0,IDLE.L],[.34,low,'b'],[3,low],[3.35,IDLE.L]],
      lenR:1.35,lenL:1.25,front:'R',size:big(1.4),grip:big(.15),face:[[0,'smug',.12],[1.2,'smitten',.15]],look:[.5*s,-.2]},
      props(P){const k=pop(t,.05,3.38);return [{g:'coins',x:P.A.body(0,34)[0]+18*s-(K.wide>125?K.wide*.35:0),y:P.A.body(0,34)[1],w:K.wide,s:k,swing:s,q,t:K.e,front:true},...notes(K.e,[330,-980],w)]}};
  }},
  robotDance:{back:true,n:3.4,hold:2.95,marks:[.3,.7,1.7,3.05],room:[-660,700],wide:[-740,590],top:-1300,run(t,K){
    const {n,phase,on}=K.loop(.2,.42),i=min(n-1,floor(phase)),v=phase-i,go=i?.34:.5,u=on?smooth(v/go):1,jit=v<go?0:sin((v-go)*60)*(1-v)*.05;
    const R=[[1.57,3.14],[1.57,0],[1.57,1.57],[0,1.57]],L=[[-1.57,0],[-1.57,-3.14],[0,-1.57],[-1.57,-1.57]],T=[.26,-.26,0,.3],H=[-22,22,-40,30],a=on?i%4:3,b=i?(i+3)%4:-1;
    const pick=(S,rest)=>on?mix(b<0?rest:S[b],S[a],u):S[(n-1)%4],w=pulse(t,.08,.2,3,3.2),num=S=>lerp(b<0?0:S[b],S[a],u);
    const step=on&&i%2?1:0;
    return {A:{x:on?num(H):(t>1?track(t,[[2.95,H[(n-1)%4]],[3.2,0]]):0),y:-324+(on?26*(1-abs(2*v-1))**6:0),lean:0,tilt:(on?num(T):T[(n-1)%4]*(1-ramp(t,3,3.2))*(t>1?1:0))+jit,stretch:1,
      feet:{L:F(-55-20*w,on&&step?120*pulse(v,0,.12,.42,.55):0),R:F(55+20*w,on&&!step?120*pulse(v,0,.12,.42,.55):0)},
      R:t<=.2?[[0,IDLE.R]]:on?[[0,pick(R,IDLE.R)]]:[[2.95,R[(n-1)%4]],[3.3,IDLE.R]],L:t<=.2?[[0,IDLE.L]]:on?[[0,pick(L,IDLE.L)]]:[[2.95,L[(n-1)%4]],[3.3,IDLE.L]],
      lenR:1.62,lenL:1.62,front:'LR',size:big(1.35),grip:big(0),face:[[0,'blank',.1]],look:[0,0]},
      props(P){const out=[];if(on&&v<.42)for(const [j,p] of [P.A.hand.R,P.A.hand.L].entries())out.push({g:'snap',x:p[0],y:p[1],r:78,k:v/.42,n:5,a0:j?2.2:-1.0,front:true});
        out.push({g:'antenna',x:P.A.face(0,-150)[0],y:P.A.face(0,-150)[1],rot:P.A.lean+(on?num(T):0),s:pop(t,.05,3.35),lit:on&&v<.4});return out}};
  }},
  flossDance:{n:3.2,hold:2.75,marks:[.3,.55,1.6,2.9],room:[-520,660],wide:[-740,550],top:-1280,run(t,K){
    const w=pulse(t,.12,.28,2.8,3.05),{phase}=K.loop(.26,.3,true),c=cos(PI*phase),s=c*w,rate=sin(PI*phase);
    return {A:{x:-78*s,y:-300+16*abs(rate)*w-22*(1-w),lean:.17*s,tilt:-.17*s,stretch:1-.03*w,feet:{L:F(-55-35*w,0,.3*max(0,-s)),R:F(55+35*w,0,.3*max(0,s))},
      R:[[0,IDLE.R],[.28,[1.12*c+.14,1.25*c+.14]],[2.8,[1.12*c+.14,1.25*c+.14]],[3.15,IDLE.R]],L:[[0,IDLE.L],[.28,[1.12*c-.14,1.25*c-.14]],[2.8,[1.12*c-.14,1.25*c-.14]],[3.15,IDLE.L]],
      lenR:1.35,lenL:1.35,near:t>.1&&t<3?(floor(phase)%2?'L':'R'):'',size:big(1.45),grip:big(1),face:[[0,'deadpan',.1]],look:[.2*c,0]},
      props(P){const out=[];if(abs(rate)>.5&&w>.9)for(const k of ['R','L'])out.push({g:'whip',x:P.A.hand[k][0],y:P.A.hand[k][1],dir:floor(phase)%2?-1:1,alpha:(abs(rate)-.5)*2});return out}};
  }},
  pushUpFail:{n:4.6,hold:3.35,marks:[1.0,2.72,3.1,4.2],room:[-500,1010],wide:[-580,1100],top:-1290,view:'side',run(t,K){
    const h=track(t,[[0,1],[.95,1],[1.35,0],[1.65,0],[2.5,.62],[2.62,.7],[2.74,-.12,'i'],[2.84,.1],[2.94,-.12]]),strain=pulse(t,1.6,1.9,2.6,2.66),tr=sin(t*64)*strain,down=ramp(t,2.62,2.74);
    const into=ramp(t,.08,.5),up=ramp(t,3.62,4.05),flat=into*(1-up),X=60;
    const sh=m=>[m.shoulder[0]+38,-36];
    return {A:{x:lerp(0,X,flat),y:lerp(-322,-118-92*h,flat)-hop(t,.08,.5,80)+5*tr,lean:lerp(.03,1.43-.2*h,into)*(1-up)+.03*up+.25*sin(PI*up),tilt:flat*(-.34+.18*(1-h))+.04*tr,
      stretch:1-.1*pulse(t,2.7,2.76,2.8,2.95),head:t>2.7&&t<3?track(t,[[2.7,[1,1]],[2.76,[.8,1.2]],[3,[1,1]]]):[1+.03*tr,1-.03*tr],lie:.9*flat,
      feet:{L:F(track(t,[[.08,-55],[.42,X-270],[3.66,X-270],[3.92,-55]]),hop(t,.08,.46,150)+hop(t,3.66,3.92,60),1.15*flat),R:F(track(t,[[.1,55],[.48,X-238],[3.76,X-238],[4.05,55]]),hop(t,.1,.48,190)+hop(t,3.76,4.05,80),1.15*flat)},
      R:[[0,IDLE.R],[.42,sh],[2.68,sh],[2.84,m=>[m.head[0]+150,-40]],[3.05,m=>[m.head[0]+175,-40]],[3.2,m=>[m.head[0]+190,-230],'b'],[3.5,m=>[m.head[0]+190,-230+10*sin(K.e*9)]],[3.7,sh],[4.3,IDLE.R]],
      L:[[0,IDLE.L],[.42,m=>[m.shoulder[0]-20,-36]],[2.68,m=>[m.shoulder[0]-20,-36]],[2.84,[-.4,-.1]],[3.6,[-.4,-.1]],[3.75,m=>[m.shoulder[0],-36]],[4.4,IDLE.L]],
      near:'',front:t>2.7&&t<3.6?'R':'',size:big(t>3.14&&t<3.6?UNDER:1.4,1.4),grip:{R:t>3.1&&t<3.6?1:.1,L:.1},point:{R:0},
      face:[[0,'proud',.1],[1.3,'effort',.15],[2.72,'knockedOut',.05],[3.7,'really',.2]],look:[.7,.2]},
      props(P){
        const out=[],hd=P.A.head,pw=ramp(t,1.4,2.6)*(1-ramp(t,4.0,4.5));
        if(pw>0)out.push({g:'pool',x:hd[0]+30,y:0,w:300*pw,col:'#8fd8ff'});
        if(strain>.1)out.push({art:'sweat',x:hd[0],y:hd[1],t,front:true},{g:'quiver',x:P.A.hip[0]-20,y:P.A.hip[1]-130,t,front:true});
        if(t>3.12&&t<3.62)out.push({g:'flag',x:P.A.hand.R[0],y:P.A.hand.R[1],s:pop(t,3.12,3.64),t:K.e,front:true});
        return [...out,...bang(t,2.73,[hd[0]+60,-60],3),...puffs(t,2.74,[hd[0]-140,-14],3.6)];
      }};
  }},
  phoneScroll:{n:3.4,hold:2.2,marks:[.4,.9,2.45,3.05],room:[-540,870],wide:[-760,880],top:-1470,view:'side',run(t,K){
    const w=pulse(t,.1,.42,2.9,3.2),sw=K.e*2.6,flick=(sw-floor(sw)),jolt=pulse(t,2.35,2.45,2.75,2.95),th=smooth(flick/.3)-smooth((flick-.4)/.5);
    return {A:{x:-30*jolt,y:lerp(-322,-292,w)-20*jolt,lean:track(t,[[0,.03],[.42,.3],[2.35,.42],[2.45,-.22,'b'],[2.8,-.18],[3.2,.03]]),tilt:track(t,[[0,0],[.42,.42],[2.35,.5],[2.45,-.05,'b'],[2.8,-.02],[3.2,0]])+.02*th,
      stretch:track(t,[[0,1],[.42,.92],[2.35,.9],[2.45,1.1,'b'],[2.8,1.04],[3.2,1]]),shift:[62*w*(1-jolt),18*w*(1-jolt)],head:[1-.08*jolt,1+.16*jolt],feet:ST(),
      R:[[0,IDLE.R],[.42,m=>[m.head[0]+262,m.head[1]+150]],[2.9,m=>[m.head[0]+262,m.head[1]+150]],[3.3,IDLE.R]],L:[[0,IDLE.L],[.42,m=>[m.head[0]+212,m.head[1]+176-34*th]],[2.3,m=>[m.head[0]+212,m.head[1]+176-34*th]],[2.47,m=>m.face(110,130),'b'],[2.85,m=>m.face(110,130)],[3.3,IDLE.L]],
      near:'L',front:t>2.32&&t<3?'L':'',lenR:1.15,lenL:1.1,size:big(1.3),grip:{R:.7,L:.5},face:[[0,'calm',.1],[.4,'blank',.2],[2.38,'mindBlown',.06],[2.95,'nervousGrin',.2]],look:[.7,.85]},
      props(P){
        const h=P.A.hand.R,k=pop(t,.05,3.4),c=[h[0]+50,h[1]-90],out=[{g:'glow',x:c[0]-30,y:c[1],to:P.A.face(110,-30),alpha:.8*w},{g:'phone',x:h[0]+44,y:h[1]-76,s:k,rot:.2,scroll:floor(sw)+smooth(flick/.5),t:K.e}];
        if(w>.8&&!jolt)for(let i=0;i<4;i++){const u=(K.e*.55+i/4)%1;out.push({g:i%2?'heart':'thumbUp',x:c[0]+60+70*sin(u*5+i)+i*22,y:c[1]-110-430*u,s:(.55+.35*u)*smooth(u*6)*(1-ramp(u,.8,1)),front:true})}
        if(jolt>.1)out.push({g:'snap',x:c[0],y:c[1],r:170,k:(t-2.35)/.6,n:10,front:true});
        return out;
      }};
  }},
  selfie:{n:3.3,hold:1.62,marks:[.35,.95,2.3,2.9],room:[-590,780],wide:[-750,780],top:-1570,run(t,K){
    const w=pulse(t,.12,.4,1.95,2.15),shots=[.95,1.4,1.78],fl=beats(t,shots,.03,0,.03,.14),see=pulse(t,2.1,2.3,2.75,3.0),pose=shots.filter(a=>t>a+.12).length,wob=sin(K.e*5);
    return {A:{x:-40*w,y:-320+6*wob*w,lean:-.24*w+.16*see,tilt:track(t,[[0,0],[.4,.3],[1.08,.3],[1.2,-.24],[1.54,-.24],[1.66,.34],[1.95,.3],[2.3,.25],[3.1,0]]),stretch:1+.05*w-.05*see,head:[1-.04*w,1+.06*w],
      feet:{L:F(-55,0,0),R:F(55+track(t,[[.15,0],[.4,150],[1.95,150],[2.15,0]]),track(t,[[.15,0],[.4,150],[1.95,150],[2.15,0]]),.9*w)},
      R:[[0,IDLE.R],[.4,m=>[m.shoulder[0]+390,m.shoulder[1]-330],'b'],[1.95,m=>[m.shoulder[0]+390,m.shoulder[1]-330+8*wob]],[2.3,m=>[m.chest[0]+250,m.chest[1]-40]],[2.8,m=>[m.chest[0]+250,m.chest[1]-40]],[3.2,IDLE.R]],
      L:[[0,IDLE.L],[.4,[-1.0,1.1]],[1.08,[-1.0,1.1]],[1.22,[-2.2,-3.3]],[1.54,[-2.2,-3.3]],[1.66,m=>m.face(-150,130)],[1.95,m=>m.face(-150,130)],[2.3,AKIMBO],[2.8,AKIMBO],[3.2,IDLE.L]],
      front:pose===2?'LR':'R',size:big(1.35),grip:{R:.8,L:pose===1?.05:.7},face:[[0,'smug',.1],[.4,'kissing',.12],[1.12,'tongueOut',.06],[1.58,'starstruck',.06],[2.15,'disgust',.12],[3,'really',.2]],look:t<2?[.8,-.55]:[.7,.7]},
      props(P){
        const h=P.A.hand.R,k=pop(t,.05,3.3),out=[{g:'phoneBack',x:h[0]+20,y:h[1]-60,s:k,rot:lerp(-.5,.2,see),back:see<.5}];
        if(fl>.02)out.push({art:'flash',x:h[0]-10,y:h[1]-80,r:150+190*fl,rot:t*3,color:'#fffbe0',alpha:fl});
        if(fl>.02)out.push({g:'snap',x:h[0]-10,y:h[1]-80,r:300,k:1-fl,n:11});
        if(see>.6)out.push({g:'burst',x:P.A.face(250,-190)[0],y:P.A.face(250,-190)[1],s:.8*see,front:true});
        return out;
      }};
  }},
  pray:{back:true,n:3.6,hold:2.1,marks:[.4,.9,2.4,3.2],room:[-460,700],wide:[-710,640],top:-1460,view:'side',run(t,K){
    const d=pulse(t,.15,.5,2.85,3.2),sway=sin(K.e*4.2)*d,wipe=pulse(t,2.3,2.48,2.7,2.85),X=110*d;
    const f={L:F(track(t,[[.15,-55],[.48,12],[2.9,12],[3.15,-55]]),hop(t,.15,.48,50)+hop(t,2.9,3.15,50),2.2*d),R:F(track(t,[[.2,55],[.5,-34],[2.95,-34],[3.22,55]]),hop(t,.2,.5,90)+hop(t,2.95,3.22,80),2.2*d)};
    const v=m=>[m.shoulder[0]+262,m.shoulder[1]-168+12*sway],u=m=>[m.shoulder[0]+322,m.shoulder[1]-112+12*sway];
    return {A:{x:X,y:track(t,[[0,-322],[.15,-330],[.5,-128,'i'],[.6,-142],[2.85,-132],[3.15,-300],[3.4,-322]]),lean:track(t,[[0,.03],[.5,.12],[.8,-.1],[2.3,-.12],[2.5,.24],[2.85,.2],[3.1,.4],[3.45,.03]])+.05*sway,
      tilt:track(t,[[0,0],[.5,.1],[.8,-.34],[2.3,-.34],[2.5,.2],[2.85,.1],[3.3,0]]),stretch:track(t,[[0,1],[.5,.86],[.72,1.05],[2.3,1.04],[2.5,.92],[3.3,1]]),feet:f,
      R:[[0,IDLE.R],[.5,[.6,1.4]],[.8,v,'b'],[2.3,v],[2.48,m=>m.face(165,-90)],[2.72,m=>m.face(170,120)],[3.3,IDLE.R]],L:[[0,IDLE.L],[.5,[.4,1.2]],[.8,u,'b'],[2.3,u],[2.48,m=>m.face(130,-80)],[2.72,m=>m.face(150,130)],[3.3,IDLE.L]],
      lenR:1.2,lenL:1.25,front:t>2.3&&t<3?'LR':'R',near:'L',size:big(1.5),grip:big(.05),face:[[0,'calm',.1],[.6,'pleading',.15],[2.45,'relief',.15]],look:[.55,-.85]},
      props(P){const k=pulse(t,.55,.95,2.3,2.7),out=[{g:'beam',x:P.A.head[0]+120,y:0,k,t:K.e}];
        if(k>.4)for(let i=0;i<4;i++){const u=(K.e*.5+i/4)%1;out.push({g:'spark',x:P.A.head[0]+120+[-230,-90,190,70][i],y:-1080+760*u,s:.8*sin(PI*u)*k,front:i%2>0})}return out}};
  }},
  binoculars:{back:true,n:3.5,hold:1.35,marks:[.4,1.7,2.2,3.0],room:[-520,860],wide:[-800,860],top:-1570,view:'side',run(t,K){
    const w=pulse(t,.12,.36,2.75,3.05),scan=sin((K.e-.4)*4.4)*pulse(t,.4,.55,1.35,1.5),see=1.62,s=t-see,pop1=pulse(t,see,see+.1,2.55,2.75);
    return {A:{x:track(t,[[0,0],[1.5,20],[see,-20],[see+.1,-70,'o'],[2.5,-40],[3,0]]),y:track(t,[[0,-322],[.36,-300],[1.5,-296],[see+.1,-320],[2.6,-300],[3.1,-322]])-hop(s,0,.26,110),
      lean:track(t,[[0,.03],[.36,.3],[1.45,.3],[see,.42],[see+.15,-.2],[1.95,.34],[2.6,.36],[3.1,.03]])-.1*scan,tilt:-.22*w-.3*scan*w,stretch:1+.12*pulse(t,see,see+.08,see+.2,see+.35),
      feet:{L:F(-55-80*w,s>0?hop(s,0,.26,110):hop(t,.12,.36,40)+hop(t,2.75,3.05,40),0),R:F(55+40*w,s>0?hop(s,0,.26,140):hop(t,.16,.38,40)+hop(t,2.8,3.05,40))},
      R:[[0,IDLE.R],[.34,m=>m.face(275,25)],[2.75,m=>m.face(275,25)],[3.3,IDLE.R]],L:[[0,IDLE.L],[.34,m=>m.face(215,-60)],[1.6,m=>m.face(215,-60)],[1.76,[-1.9,-2.5]],[2.1,[-1.9,-2.5]],[2.4,m=>m.face(215,-60)],[2.75,m=>m.face(215,-60)],[3.3,IDLE.L]],
      front:'LR',size:big(t>.3&&t<2.9?UNDER:1.35,1.35),grip:big(.75),face:[[0,'suspicious',.1],[see,'shock',.05],[2.7,'nervousGrin',.2]],look:[1,0]},
      props(P){
        const at=P.A.face(168,-22),k=track(t,[[.2,.01],[.36,1,'b'],[2.8,1],[3.05,.01]]),out=[];
        if(t>.2&&t<3.05)out.push({g:'binoculars',x:at[0],y:at[1],rot:angle(P.A.face(0,0),P.A.face(100,0)),s:k,long:1+1.25*pop1+.05*sin(K.e*30)*pop1,front:true});
        if(s>0&&s<1.05)out.push({fx:'bang',x:P.A.head[0]-30,y:P.A.head[1]-330,size:200,t:0,s:track(s,[[0,.3],[.12,1.1,'b'],[.9,1],[1.05,.1]]),front:true});
        if(abs(scan)>.35)out.push({g:'swing',x:at[0]+300,y:at[1]-scan*70,k:abs(scan),up:cos((K.e-.4)*4.4)>0?-1:1,front:true});
        return out;
      }};
  }},
  sleepStanding:{n:4.2,hold:2.3,marks:[.7,1.7,3.02,3.8],room:[-580,920],wide:[-780,1090],top:-1600,view:'side',run(t,K){
    const wake=2.95,br=sin(K.e*3.4),nod=pulse(t,.5,1.5,wake,wake+.06),th=track(t,[[0,0],[.35,-.05],[.6,.22,'i'],[.75,.1],[1.6,.5],[2.3,.56],[wake,.66,'i'],[wake+.15,-.24],[3.4,-.1],[3.9,0]])+.03*br*nod,s=t-wake,j=s>0?exp0(s,5)*sin(s*50):0;
    return {A:{x:300*sin(max(-.1,th))*.98,y:-322*cos(th)-hop(s,0,.28,130),lean:th+.03,tilt:track(t,[[0,0],[.35,-.1],[.6,.34,'i'],[.75,.2],[2.3,.36],[wake,.4],[wake+.1,-.1],[3.9,0]])+.03*br*nod,stretch:1+.035*br*nod+(s>0?track(s,[[0,0],[.1,.18,'o'],[.3,-.08],[.5,0]]):0),head:[1-.1*pulse(s,0,.08,.2,.4),1+.2*pulse(s,0,.08,.2,.4)],
      feet:{L:F(-55,hop(s,0,.28,130),.5*max(0,th)*(s<0?1:0)),R:F(55,hop(s,0,.28,150),0)},
      R:[[0,IDLE.R],[.6,m=>[m.shoulder[0]+30,m.shoulder[1]+262]],[wake,m=>[m.shoulder[0]+30+20*br,m.shoulder[1]+262]],[wake+.15,[2.1+.5*j,2.8+.5*j]],[3.4,[1.7,2.4]],[3.9,IDLE.R]],L:[[0,IDLE.L],[.6,m=>[m.shoulder[0]-10,m.shoulder[1]+262]],[wake,m=>[m.shoulder[0]-10+20*br,m.shoulder[1]+262]],[wake+.15,[-2.1-.5*j,-2.8-.5*j]],[3.4,[-1.5,-2]],[3.9,IDLE.L]],
      size:big(1.3),grip:big(.25),front:s>0&&t<3.7?'R':'',face:[[0,'sleepy',.1],[wake,'shock',.05],[3.45,'nervousGrin',.2]]},
      props(P){
        const out=[],p=P.A.face(178,48),r=t>.9&&s<0?(26+62*(.5-.5*cos(K.e*3.4)))*ramp(t,.9,1.4):0;
        if(r>2)out.push({g:'bubble',x:p[0]+r*.9,y:p[1]+r*.25,r,front:true});
        if(s>0&&s<.3)out.push({g:'snap',x:p[0]+60,y:p[1]+10,r:90,k:s/.3,n:8,front:true});
        if(t>.8&&s<0)for(let i=0;i<3;i++){const u=(K.e*.5+i/3)%1,h=P.A.head;out.push({g:'zed',x:h[0]-60-150*u,y:h[1]-200-320*u,size:80+120*u,alpha:smooth(u*5)*(1-ramp(u,.75,1)),rot:.2*sin(u*7),front:true})}
        if(s>0&&s<.7)out.push({fx:'bang',x:P.A.head[0]+30,y:P.A.head[1]-330,size:200,t:0,s:track(s,[[0,.3],[.12,1.1,'b'],[.6,1],[.7,.1]]),front:true});
        return out;
      }};
  }},
  carryOverhead:{back:true,n:4.7,hold:1.9,marks:[.42,1.4,2.75,4.0],room:[-540,1160],wide:[-800,1160],top:-1530,run(t,K){
    const drop=2.42,hit=2.6,tip=3.35,back=3.6,s=t-back,g=gait(t,[{a:.75,b:2.1,to:150,n:4,lift:60}]),wob=sin(K.e*7)*pulse(t,.5,.7,2.2,2.4),press=pulse(t,2.0,2.35,2.42,2.5),flat=pulse(t,2.52,hit,back,back+.16);
    const top=322*K.A.leg+320*K.A.torso+2*K.A.head,hold=m=>[m.head[0]+190,m.head[1]-K.A.head-52],holdL=m=>[m.head[0]-190,m.head[1]-K.A.head-52];
    const free=ramp(s,.06,.4);
    return {A:{x:g.x+18*wob*(1-flat)-150*free,y:lerp(track(t,[[0,-322],[.3,-190],[.5,-300,'b'],[2,-282],[drop,-190],[back,-190],[back+.2,-322],[back+.42,-322],[back+.52,-262],[back+.76,-322]])+10*abs(wob)-g.bob,-58,flat)-hop(s,.06,.42,190),
      lean:.09*wob*(1-flat),tilt:-.1*wob*(1-flat),stretch:lerp(track(t,[[0,1],[.3,.86],[.5,1],[2,.92],[drop,.76],[back,.76],[back+.18,1.3,'o'],[back+.4,1.06],[back+.52,.84],[back+.76,1]]),.34,flat),head:[lerp(1+.08*press,1.45,flat),lerp(1-.08*press,.5,flat)],
      feet:{L:F(lerp(g.feet.L.x-75*flat,-55,free),g.feet.L.lift+hop(s,.06,.42,210)),R:F(lerp(g.feet.R.x+75*flat,55,free),g.feet.R.lift+hop(s,.06,.42,210))},
      R:[[0,IDLE.R],[.3,m=>[m.hip[0]+190,-40]],[.46,hold],[drop,hold],[hit,m=>[m.hip[0]+400,-44],'i'],[back,m=>[m.hip[0]+400,-44]],[back+.2,[2.2,2.7],'b'],[4.2,[1.4,2.1]],[4.55,IDLE.R]],
      L:[[0,IDLE.L],[.3,m=>[m.hip[0]-190,-40]],[.46,holdL],[drop,holdL],[hit,m=>[m.hip[0]-400,-44],'i'],[back,m=>[m.hip[0]-400,-44]],[back+.2,[-2.2,-2.7],'b'],[4.2,[-1.4,-2.1]],[4.55,IDLE.L]],
      lenR:1.3,lenL:1.3,front:'LR',size:big(1.5),grip:big(.1),face:[[0,'effort',.1],[2.0,'panic',.12],[hit,'knockedOut',.03],[back+.1,'dizzy',.08],[4.2,'nervousGrin',.2]],look:[.1,-.8]},
      props(P){
        const k=pop(t,.02,4.6),H=430,W=620,m=P.A,y0=t<.3?-10:t<.52?lerp(-10,m.head[1]-K.A.head-20,smooth((t-.3)/.22)):t<drop?m.head[1]-K.A.head-20:lerp(m.head[1]-K.A.head-20,-6,min(1,((t-drop)/(hit-drop))**2));
        const y=t<hit?y0:-6-hop(t,hit,hit+.16,26),fall=t<tip?0:track(t,[[tip,0],[tip+.3,PI/2,'i'],[tip+.4,PI/2-.1,'o'],[tip+.5,PI/2]]),x=t<.75?0:g.x;
        const out=[{g:'safe',x:x+(t<drop?10*wob:0),y,w:W,h:H,rot:t<drop?.07*wob:0,fall,s:k,front:t<.4||t>=drop&&t<back+.1}];
        if(t>.5&&t<drop)out.push({art:'strain',x:m.head[0]-240,y:m.head[1]-10,t:K.e,front:true},{art:'strain',x:m.head[0]+240,y:m.head[1]-10,t:K.e+.2,front:true});
        return [...out,...bang(t,hit,[x-250,-70],3),...puffs(t,hit,[x,-16],5),...puffs(t,tip+.3,[x+W/2+H/2,-16],4),...birds(t,back+.35,4.4,m.head)];
      }};
  }},
  liftFail:{n:4.5,hold:3.1,marks:[.5,1.56,2.34,3.6],room:[-1230,660],wide:[-1290,570],top:-1370,run(t,K){
    const slip=1.92,s=t-slip,pull=track(t,[[.7,0],[.95,.55],[1.1,.3],[slip,1]]),tr=pulse(t,.7,.9,slip,slip+.02)*sin(t*66),bar=-190;
    const P0=t<slip;
    const f=P0?null:flop(s,{x0:-40,dist:360,h:190,land:.44,up:1.35,h0:-218,lean0:.12,rise:-150}),home=!P0&&s>=f.done?gait(t,[{a:slip+f.done,b:4.38,to:0,n:3}],-150):null;
    const bend=P0?95*pull*(1+.06*tr):0,h=u=>()=>[u+4*tr,bar-bend];
    return {A:P0?{x:-40*ramp(t,.1,.4),y:track(t,[[0,-322],[.12,-326],[.5,-170],[.7,-160],[slip,-218]])+4*tr,lean:track(t,[[0,.03],[.5,.3],[.7,.34],[slip,-.12]])+.015*tr,tilt:track(t,[[0,0],[.5,-.2],[slip,-.32]])+.04*tr,stretch:track(t,[[0,1],[.5,.92],[slip,1.12]]),head:[1+.12*pull+.03*tr,1-.02*tr],
        feet:{L:F(-55-65*ramp(t,.1,.3),hop(t,.1,.3,40)),R:F(55+45*ramp(t,.18,.4),hop(t,.18,.4,40))},R:[[0,IDLE.R],[.12,[1.9,2.9]],[.5,h(120)],[slip,h(120)]],L:[[0,IDLE.L],[.12,[-1.9,-2.9]],[.5,h(-150)],[slip,h(-150)]],
        front:'LR',size:big(t>.48?UNDER:1.45),grip:big(1),face:[[0,'smug',.1],[.55,'effort',.15]],look:[.2,.3]}
      :home?{...home,y:-322-home.bob,face:[[0,'really',.01]]}
      :{...f,R:[[slip,h(120)],[slip+.14,[2.3,2.6]],[slip+.5,[2.7,2.8]],[3.2,[2.6,2.7]],[3.8,IDLE.R]],L:[[slip,h(-150)],[slip+.14,[-2.2,-2.5]],[slip+.5,[-2.4,-2.3]],[3.2,[-2.4,-2.3]],[3.8,IDLE.L]],size:big(1.35),grip:big(.15),face:[[0,'shock',.01],[slip+.5,'dizzy',.1],[3.6,'really',.2]]},
      props(P){
        const k=pop(t,.02,4.5),tw=P0?bend:95*exp0(s,4)*cos(s*34),out=[{g:'barbell',x:30,y:bar,bend:tw,s:k,hands:P0&&t>.46?[-180,90]:null,front:true}];
        if(P0&&pull>.15)out.push({art:'strain',x:P.A.head[0],y:P.A.head[1]-150,t,front:true},{g:'quiver',x:-330,y:-400,t,front:true},{g:'quiver',x:390,y:-400,t,front:true});
        if(!P0&&s<.3)out.push({g:'snap',x:-10,y:bar-90,r:150,k:s/.3,n:9,front:true});
        return [...out,...puffs(t,slip+.44,[P.A.hip[0],-16],3.6),...birds(t,slip+.75,3.3,P.A.head)];
      }};
  }},
  bow:{n:2.8,hold:1.7,marks:[.3,.75,1.4,2.4],room:[-520,1020],wide:[-890,1020],top:-1300,view:'side',run(t,K){
    const d=pulse(t,.34,.72,2.0,2.4),fl=sin(K.e*8)*pulse(t,.7,.85,1.7,1.9);
    return {A:{x:track(t,[[0,0],[.3,-20],[.72,-60],[2,-60],[2.4,0]]),y:track(t,[[0,-322],[.3,-330],[.72,-238],[.85,-250],[2,-246],[2.4,-322]]),lean:track(t,[[0,.03],[.3,-.2],[.72,1.28],[.85,1.18],[2,1.2],[2.35,-.08,'b'],[2.7,.03]]),tilt:track(t,[[0,0],[.3,-.1],[.72,.34],[2,.3],[2.4,0]]),stretch:track(t,[[0,1],[.3,1.08],[.72,.98],[2,.98],[2.35,1.05],[2.7,1]]),
      feet:{L:F(-55-20*d,hop(t,.36,.6,20)+hop(t,2.05,2.3,20)),R:F(55+185*d,hop(t,.36,.68,70)+hop(t,2.05,2.35,60),-.42*pulse(t,.5,.7,2.05,2.3))},
      R:[[0,IDLE.R],[.32,[1.75,2.2],'b'],[.5,[1.7,1.4]],[.74,m=>[m.hip[0]+150+30*fl,-120]],[1.9,m=>[m.hip[0]+150+30*fl,-120]],[2.3,[1.6,2.2]],[2.7,IDLE.R]],L:[[0,IDLE.L],[.32,[-.8,-1.2]],[.74,m=>[m.hip[0]-150,m.hip[1]-300]],[1.9,m=>[m.hip[0]-150,m.hip[1]-300]],[2.7,IDLE.L]],
      lenR:1.15,lenL:1.4,front:'R',size:big(1.45),grip:big(.1),face:[[0,'proud',.12],[2.1,'smug',.15]],look:[.6,.3]},
      props(P){const out=[];for(let i=0;i<5;i++){const a=.72+i*.2,u=(t-a)/.6,x=[330,520,640,430,250][i];if(u>0&&t<2.8)out.push({g:'rose',x:lerp(900,x,min(1,u)),y:u<1?lerp(-900,-18,u*u):-18,rot:u<1?i+5*u:[.2,-.3,.1,.4,-.2][i]+1.5,s:1-ramp(t,2.5,2.78),front:i%2>0})}return out}};
  }},
  salute:{n:2.8,hold:1.6,marks:[.26,.5,1.1,2.4],room:[-520,690],wide:[-820,600],top:-1360,run(t,K){
    const w=pulse(t,.12,.4,2.15,2.4),hit=.5,s=t-hit,v=s>0?exp0(s,4)*sin(s*62):0,brow=m=>m.face(196,-78);
    return {A:{x:track(t,[[0,0],[.26,-14],[.5,6],[2.4,0]])+4*v,y:track(t,[[0,-322],[.26,-296],[.44,-326,'o'],[2.2,-326],[2.7,-322]])-hop(t,.28,.48,60),lean:track(t,[[0,.03],[.26,.2],[.46,-.16,'b'],[2.15,-.14],[2.6,.03]])+.03*v,tilt:track(t,[[0,0],[.26,.1],[.46,.06],[hit+.04,-.16,'o'],[.75,.1],[2.4,0]])+.06*v,
      stretch:track(t,[[0,1],[.26,.88],[.46,1.17,'b'],[2.15,1.13],[2.6,1]]),head:track(t,[[hit-.02,[1,1]],[hit+.03,[.9,1.08],'o'],[hit+.2,[1,1]]]),
      feet:{L:F(-55+34*w,hop(t,.28,.48,60)),R:F(55-26*w+110*pulse(t,.24,.36,.38,.5),hop(t,.24,.5,120))},
      R:[[0,IDLE.R],[.26,[1.1,.9]],[.4,[1.7,1.9]],[hit,brow,'i'],[2.15,brow],[2.35,[1.7,1.0],'l'],[2.7,IDLE.R]],L:[[0,IDLE.L],[.26,[-.8,-.3]],[.46,[-.1,-.02],'b'],[2.2,[-.1,-.02]],[2.7,IDLE.L]],
      lenR:1.75,front:'R',size:{R:1.45,L:1.35},grip:{R:.1,L:1},face:[[0,'focus',.1],[.46,'proud',.06],[2.2,'calm',.2]],look:[.9,-.5]},
      props(P){const out=[];if(s>0&&s<.4){const p=P.A.hand.R;out.push({g:'snap',x:p[0],y:p[1],r:120,k:s/.4,n:8,front:true})}
        if(s>-.02&&s<.36)for(const q of [-1,1])out.push({g:'snap',x:q*70,y:-20,r:70,k:max(0,s)/.36,n:3,a0:q>0?-.7:2.6,front:true});
        if(w>.9)out.push({g:'medals',...at2(P.A.body(34,205)),s:ramp(t,.5,.62),rot:P.A.lean+.1*v,t:K.e,front:true});return out}};
  }},
  knockDoor:{n:4.7,hold:2.9,marks:[.5,1.9,2.35,4.1],room:[-590,1550],wide:[-800,1550],top:-1290,view:'side',run(t,K){
    const X=430,soft=[.5,.68,.86],mad=[1.12,1.25,1.38,1.51],kn=beats(t,soft,.09,0,.02,.09),md=beats(t,mad,.06,0,.01,.06),slam=1.9,s=t-slam,wind=pulse(t,1.56,1.78,1.83,1.9);
    const f=s>=0?flop(s,{x0:90,dist:480,h:40,way:1,h0:-322,lean0:.55,land:.36,up:1.35}):null,done=s>=0?slam+f.done:9,home=t>=done?gait(t,[{a:done,b:4.58,to:0,n:3}],280):null;
    const go=track(t,[[0,0],[.3,60]]),hand=(y,q)=>()=>[X-92-150*(1-q),y];
    return {A:s<0?{x:go-110*wind+30*ramp(t,1.84,1.9),y:-322+14*md+34*wind,lean:track(t,[[0,.03],[.35,.1],[1.05,.16],[1.55,.16],[1.78,-.34],[1.83,-.34],[1.9,.55,'i']])+.07*md+.03*kn,tilt:track(t,[[0,0],[1.05,-.1],[1.78,.1],[1.9,-.2]])+.08*md,stretch:1+.06*wind,
        feet:{L:F(-55+50*ramp(t,.02,.2)-60*ramp(t,1.58,1.72)+100*ramp(t,1.79,1.9),hop(t,.02,.2,40)+hop(t,1.58,1.72,30)+hop(t,1.79,1.9,60)),R:F(55+70*ramp(t,.12,.3)+20*ramp(t,1.82,1.9),hop(t,.12,.3,40)+hop(t,1.82,1.9,30))},
        R:[[0,IDLE.R],[.4,hand(-640,kn)],[.98,hand(-640,kn)],[1.06,hand(-700,md)],[1.56,hand(-700,md)],[1.78,[2.7,3.3]],[1.83,[2.8,3.4]],[1.9,()=>[X-40,-640],'i']],L:[[0,IDLE.L],[.4,AKIMBO],[.98,AKIMBO],[1.08,hand(-560,1-md)],[1.56,hand(-560,1-md)],[1.78,[2.5,3.1]],[1.9,()=>[X-40,-580],'i']],
        near:'L',front:'R',size:big(1.6),grip:big(1),face:[[0,'happy',.1],[1.0,'furious',.1]],talk:55*pulse(t,1.05,1.12,1.5,1.6)}
      :home?{...home,y:-322-home.bob,turn:home.going<0?-1:1,lean:.1,face:[[0,'nervousGrin',.01]]}
      :{...f,R:[[slam,()=>[X-40,-640]],[slam+.12,[1.6,1.6]],[slam+.36,[2.7,2.9]],[3.2,[2.7,2.9]],[3.7,IDLE.R]],L:[[slam,()=>[X-40,-580]],[slam+.12,[1.5,1.4]],[slam+.36,[2.4,2.6]],[3.2,[2.4,2.6]],[3.7,IDLE.L]],head:track(s,[[.32,[1,1]],[.4,[1.2,.78],'o'],[.62,[1,1]]]),size:big(1.4),grip:big(.05),face:[[0,'shock',.01],[slam+.42,'dizzy',.1],[3.5,'nervousGrin',.2]]},
      props(P){
        const k=pop(t,.01,4.68),sh=(kn*.6+md)*sin(t*90)*.012,rot=s<.02?sh+.035*md:track(s,[[0,.03],[.34,PI/2,'i'],[.42,PI/2-.07,'o'],[.52,PI/2]]),out=[{g:'doorway',x:X,y:0,s:k,open:s>0},{g:'door',x:X,y:0,rot,s:k}];
        if(kn>.4||md>.4)out.push({g:'snap',x:X-40,y:md>.4?-660:-650,r:80+70*md,k:1-max(kn,md),n:5,a0:2.1,front:true});
        return [...out,...bang(t,slam,[X-20,-620],3.4),...puffs(t,slam+.36,[X+420,-14],5),...birds(t,slam+.7,3.25,P.A.head)];
      }};
  }},
  peekCorner:{n:4,hold:1.35,marks:[.62,1.15,2.3,3.4],room:[-520,1340],wide:[-550,1320],top:-1310,run(t,K){
    const X=470,W=max(660,K.wide*2+(K.wide>125?400:240)),H=1130,g=gait(t,[{a:.05,b:.62,to:X,lift:90},{a:3.1,b:3.88,to:0,n:5}]),a=pulse(t,.85,1.02,1.62,1.74),b=pulse(t,2.05,2.25,2.72,2.84),q=a+b,look=sin((K.e-1)*6),hid=t>.62&&t<3.1;
    // Lean out so that the head just clears the edge of the wall.
    const out=(320*K.A.torso+K.A.head)*sin(.62),shift=max(0,W/2+95-out);
    return {A:{x:g.x-shift*a+shift*b,feet:hid?{L:F(X-55-(shift+40)*a+(shift+40)*b,.5),R:F(X+55-(shift+40)*a+(shift+40)*b,.5)}:g.feet,y:-322-g.bob+190*b,lean:.05+.3*abs(g.going)+.58*q,tilt:-.42*q+.07*look*q,turn:g.going<0||hid&&t<1.9?-1:1,stretch:1+.05*q,
      R:[[0,IDLE.R],[.3,[1.6,2.5]],[.62,[.9,2]],[3.1,[1.2,2.2]],[3.8,IDLE.R]],L:[[0,IDLE.L],[.3,[1.3,2.3]],[.62,[-.5,.6]],[3.1,[.9,2]],[3.8,IDLE.L]],
      size:big(1.35),grip:big(.3),front:'R',near:'L',face:[[0,'sly',.1],[.8,'suspicious',.1],[2,'scared',.1],[3,'sly',.15]],look:[.95*look*q+.4*(1-q),0]},
      props(P){
        const k=pop(t,.01,3.98),out=[{g:'wall',x:X,y:0,w:W,h:H,s:k,front:true}],h=P.A.head;
        if(a>.5)out.push({g:'grip',x:X-W/2,y:h[1]+225,flip:-1,front:true});
        if(b>.5)out.push({g:'grip',x:X+W/2,y:h[1]+205,flip:1,front:true});
        if(a>.8||b>.8)out.push({g:'swing',x:h[0],y:h[1]-265,side:look*(a>b?-1:1)>0?1:-1,front:true});
        return out;
      }};
  }},
  shiverFreeze:{n:4.4,hold:2.5,marks:[.8,1.72,3.0,3.9],room:[-950,1000],wide:[-840,890],top:-1510,run(t,K){
    const ice=1.66,crack=2.98,cold=ramp(t,.1,1.4)*(t<ice?1:0),tr=sin(K.e*72)*(t<ice?.35+cold:t<crack?0:.4*exp0(t-crack,2.4)*(1-ramp(t,3.9,4.3))),fz=t>=ice&&t<crack,s=t-crack,sq=pulse(t,.15,.4,crack,crack+.1),shk=pulse(t,2.6,2.75,crack-.01,crack)*sin(K.e*80);
    return {A:{x:11*tr+7*shk,y:track(t,[[0,-322],[.4,-296],[ice,-286],[crack,-286],[crack+.12,-326,'b'],[3.4,-300],[4.2,-322]])-hop(s,0,.25,90),lean:track(t,[[0,.03],[.4,.12],[ice,.16],[crack,.16],[crack+.1,-.1],[4,.03]])+.012*tr,tilt:.05*tr+.1*sq,stretch:track(t,[[0,1],[.4,.88],[ice,.86],[crack,.86],[crack+.12,1.12,'b'],[3.5,.94],[4.2,1]]),shift:[0,18*sq],
      feet:{L:F(-55+30*sq,hop(s,0,.25,90),0),R:F(55-30*sq,hop(s,0,.25,90),0)},
      R:[[0,IDLE.R],[.4,m=>m.body(-95,165)],[crack,m=>m.body(-95,165)],[crack+.15,[2,2.6]],[3.4,m=>m.body(-95,165)],[3.8,m=>m.body(-95,165)],[4.25,IDLE.R]],L:[[0,IDLE.L],[.4,m=>m.body(100,120)],[crack,m=>m.body(100,120)],[crack+.15,[-2,-2.6]],[3.4,m=>m.body(100,120)],[3.8,m=>m.body(100,120)],[4.25,IDLE.L]],
      front:'R',near:'L',size:big(1.35),grip:big(.3),face:[[0,'scared',.12],[.9,'twitching',.15],[ice,'shock',.04],[crack+.3,'crying',.15],[3.9,'relief',.2]],look:[.3,.1]},
      props(P){
        const tall=322*K.A.leg+320*K.A.torso+2*K.A.head+110,w=max(560,K.wide*2+260),out=[],near=t<ice?ramp(t,.1,.4):1-ramp(t,3.6,4.1);
        for(let i=0;i<9;i++){const u=(K.e*.42+i*.37)%1,q=((i*173)%100)/100;out.push({g:'flake',x:-430+860*q+60*sin(u*6+i),y:-1230+1230*u,s:(.65+.3*(i%3))*near*smooth(u*8)*(1-ramp(u,.88,1)),rot:u*4+i,front:i%2>0})}
        if(t<ice&&t>.4||s>.35&&t<4){const u=(K.e*1.9)%1,p=P.A.face(235,95);out.push({art:'puff',x:p[0]+90*u,y:p[1]-40*u,r:24+34*u,seed:4,alpha:.9*(1-u),front:true})}
        if(fz)out.push({g:'ice',x:7*shk+30,y:0,w,h:tall,s:track(t,[[ice,.72],[ice+.09,1.06,'o'],[ice+.2,1]]),crack:ramp(t,2.62,crack),front:true});
        if(s>=0&&s<.8)for(let i=0;i<10;i++){const a=i/10*TAU+.2,u=s/.8;out.push({g:'shard',x:30+cos(a)*(w*.4+420*u),y:-tall*.5+sin(a)*(tall*.42+260*u)+820*u*u,rot:i+u*6,s:(1.1+.5*(i%3))*(1-ramp(u,.7,1)),front:true})}
        if(t>=ice&&t<ice+.3)out.push({g:'snap',x:30,y:-tall*.5,r:tall*.52,k:(t-ice)/.3,n:14});
        return out;
      }};
  }},
  meltHeat:{n:4.4,hold:2.75,marks:[.7,1.5,2.5,3.9],room:[-570,680],wide:[-950,680],top:-1440,run(t,K){
    const m=ramp(t,.7,2.2)*(1-ramp(t,3.2,3.42)),hot=pulse(t,.1,.5,3.05,3.3),pant=sin(K.e*15)*hot,b=t-3.2,boing=b>0?exp0(b,4.5)*sin(b*22):0,sl=.03*sin(K.e*3);
    return {A:{x:-22*m,y:lerp(-322+10*hot,-92,m)-60*boing,lean:.03+.14*hot*(1-m)+.1*m+sl*m,tilt:.16*hot*(1-m)+.3*m+.02*pant,stretch:lerp(1-.04*hot,.42,m)+.26*boing,head:[lerp(1,1.42,m)-.1*boing,lerp(1,.64,m)+.12*boing],shift:[20*m,20*m],
      feet:{L:F(-55-105*m),R:F(55+125*m)},
      R:[[0,IDLE.R],[.5,m1=>m1.face(130,-120)],[.95,m1=>m1.face(140,-90)],[1.5,m1=>[m1.shoulder[0]+150,m1.shoulder[1]+300]],[2.2,m1=>[m1.hip[0]+400,-34]],[3.2,m1=>[m1.hip[0]+400,-34]],[3.36,[2.1,2.6],'b'],[3.8,[1.2,1.8]],[4.3,IDLE.R]],
      L:[[0,IDLE.L],[.6,[-.5,.1]],[1.5,m1=>[m1.shoulder[0]-150,m1.shoulder[1]+300]],[2.2,m1=>[m1.hip[0]-400,-34]],[3.2,m1=>[m1.hip[0]-400,-34]],[3.36,[-2.1,-2.6],'b'],[3.8,[-1.2,-1.8]],[4.3,IDLE.L]],
      lenR:1.35,lenL:1.35,front:t<1.2||m>.5?'R':'',near:m>.5?'L':'',size:big(1.35),grip:big(.2),face:[[0,'sad',.1],[.5,'tongueOut',.15],[1.7,'soulLeft',.2],[3.25,'surprised',.08],[3.7,'relief',.2]],look:[.3,m>.5?.2:-.6]},
      props(P){
        const k=pulse(t,.02,.35,3.0,3.25),out=[{g:'sun',x:430,y:-1190,s:.9*k,t:K.e}],w=ramp(t,.9,2.3)*(1-ramp(t,3.22,3.5));
        if(w>0)out.push({g:'pool',x:P.A.hip[0],y:8,w:480*w,col:'#9adcf5'});
        if(m>.4)out.push({g:'pool',x:P.A.hip[0],y:16,w:430*w,col:'#9adcf5',alpha:.75,rim:true,front:true});
        if(hot>.3&&m<.7)out.push({art:'sweat',x:P.A.head[0],y:P.A.head[1],t:K.e,front:true});
        if(hot>.3)for(let i=0;i<3;i++){const u=(K.e*.7+i/3)%1;out.push({g:'heat',x:P.A.head[0]+(i-1)*150,y:P.A.head[1]-200-190*u,alpha:sin(PI*u)*hot,front:true})}
        return out;
      }};
  }},
  jumpJoy:{back:true,n:3.1,hold:2.6,marks:[.24,.5,1.2,2.75],room:[-720,760],wide:[-770,750],top:-1690,run(t,K){
    const w=pulse(t,.1,.24,2.62,2.95),{n,phase,on}=K.loop(.24,.59,true),i=min(n-1,floor(phase)),v=phase-i,side=i%2?-1:1,air=on?hop(v,.16,.9,1):0,h=300*air,sp=air**.7,cr=on&&v<.16?v/.16*(1-v/.16)*4:0;
    const flap=70*(1-sp),upR=out(m=>m.face(320,-150+flap)),upL=out(m=>m.face(-320,-150+flap));
    const f={};for(const [k,s] of SIDES)f[k]=F(s*55+(side*250-s*20)*sp,h+(s===side?210:165)*sp,-side*.5*sp);
    return {A:{x:-side*55*sp,y:track(t,[[0,-322],[.24,-240],[.3,-318],[2.6,-318],[2.72,-262],[3.0,-322]])-h+60*cr,lean:-side*.36*sp,tilt:side*.12*sp,stretch:track(t,[[0,1],[.24,.84],[.32,1],[2.6,1],[2.7,.88],[3,1]])+.12*sp-.12*cr,head:[1-.03*sp,1+.05*sp],feet:f,
      R:[[0,IDLE.R],[.22,[1.2,.6]],[.4,upR],[2.6,upR],[3.0,IDLE.R]],L:[[0,IDLE.L],[.22,[-1.2,-.6]],[.4,upL],[2.6,upL],[3.0,IDLE.L]],
      lenR:1.4,lenL:1.4,front:'LR',size:big(1.45),grip:big(.1),face:[[0,'excitement',.1],[.6,'laugh',.12]],look:[.2*side,-.3]},
      props(P){const out=[];if(on&&v>.44&&v<.8){const u=(v-.44)/.36,q=[-side*55+side*250,-h-190];out.push({g:'snap',x:q[0]+side*50,y:q[1]+30,r:85,k:u,n:7,front:true})}
        for(let j=0;j<7;j++){const u=(K.e*.5+j*.31)%1;out.push({g:'confetti',x:-430+j*145+40*sin(u*8+j),y:-1420+1400*u,rot:u*9+j,s:w*smooth(u*8)*(1-ramp(u,.9,1)),i:j,front:j%2>0})}
        return [...out,...(on?puffs(v,.0,[0,-12],2.2):[])]}};
  }},
  kickHurt:{n:4.2,hold:3.2,marks:[.5,.72,1.5,3.7],room:[-560,780],wide:[-770,780],top:-1340,view:'side',run(t,K){
    const hit=.72,s=t-hit,X=480,ho=pulse(t,1.0,1.2,3.3,3.55),{phase:hp,on}=K.loop(1.2,.4),v=hp-floor(hp),h=on?hop(v,.1,.9,95):0,sway=sin(hp*PI)*ho,zing=pulse(t,hit,hit+.03,.9,1.02);
    const kx=track(t,[[0,55],[.18,55],[.5,-330],[.56,-335],[hit,350,'i'],[.98,345],[1.2,215],[3.3,215],[3.6,55]]),kl=track(t,[[0,0],[.18,0],[.5,270],[.56,275],[.64,120],[hit,84],[.98,90],[1.2,250],[3.3,250],[3.6,0]]);
    return {A:{x:track(t,[[0,0],[.5,-30],[hit,50,'i'],[1.2,-20],[3.3,-20],[3.7,0]])+34*sway,y:track(t,[[0,-322],[.5,-300],[hit,-312],[1.2,-262],[3.3,-262],[3.7,-322]])-h+20*(on?1-min(1,h/40):0),lean:track(t,[[0,.03],[.5,.42],[hit,-.42,'i'],[.98,-.3],[1.2,.24],[3.3,.24],[3.7,.03]])+.1*sway,tilt:track(t,[[0,0],[.5,-.2],[hit,.2],[1.2,-.2],[3.3,-.2],[3.7,0]])-.14*sway,stretch:1+.12*zing+(on?.05*min(1,h/30)-.06*(1-min(1,h/50)):0),head:[1-.12*zing,1+.2*zing],
      feet:{L:F(-55+track(t,[[.98,0],[1.2,45],[3.3,45],[3.6,0]]),h+hop(t,.98,1.2,40)+hop(t,3.35,3.6,30),hit>t?.3*pulse(t,.2,.45,.6,hit):0),R:F(kx,kl+h+12*sin(K.e*40)*ho,track(t,[[.18,0],[.5,1.2],[hit,-.5,'i'],[1.2,-.55],[3.3,-.55],[3.6,0]]))},
      R:[[0,IDLE.R],[.5,[-1.2,-.8]],[hit,[1.4,1.9]],[1.2,m=>[215+18,-250-h-105]],[3.3,m=>[215+18,-250-h-105]],[3.8,IDLE.R]],L:[[0,IDLE.L],[.5,[1.1,1.6]],[hit,[-1.4,-2]],[1.2,m=>[215-65,-250-h-60]],[3.3,m=>[215-65,-250-h-60]],[3.8,IDLE.L]],
      lenR:1.15,front:'R',near:'L',size:big(1.35),grip:big(.6),face:[[0,'furious',.1],[hit,'shock',.03],[1.1,'yelling',.1],[2.2,'uglyCry',.2],[3.5,'really',.2]],look:[.8,.4]},
      props(P){
        const k=pop(t,.01,4.18),out=[{g:'rock',x:X+60,y:0,s:k*(1),rot:.012*zing*sin(t*80)}],r=t>hit+.05&&t<3.65;
        if(r)out.push({g:'soreFoot',x:kx+34,y:-kl-h-26,s:track(t,[[hit+.05,.3],[1.1,1,'b'],[3.4,1],[3.65,.2]])*(1+.13*sin(K.e*13)),rot:-.45,t:K.e,front:true});
        if(ho>.8)for(const j of [0,1])out.push({g:'pain',x:kx+34,y:-kl-h-26,r:135+70*((K.e*2+j*.5)%1),alpha:1-((K.e*2+j*.5)%1),front:true});
        return [...out,...bang(t,hit,[X-110,-120],3.6),...(on?puffs(v,.88,[P.A.hip[0],-10],1.8):[])];
      }};
  }},
  slowClap:{back:true,n:3.8,hold:3.15,marks:[.6,.8,1.79,2.6],room:[-500,590],wide:[-730,570],top:-1290,view:'side',run(t,K){
    const {n,phase,on}=K.loop(.2,.92),i=min(n-1,floor(phase)),v=phase-i,w=pulse(t,.05,.3,3.2,3.5),open=on?track(v,[[0,0],[.42,1],[.52,1],[.6,0,'i'],[1,0]]):0,hit=on?exp0(max(0,(v-.6)*.92),9)*(v>.6?1:0):0;
    const c=m=>m.body(268,205);
    return {A:{y:-316+10*hit,lean:.03+w*(-.1*open+.05)+.03*hit,tilt:w*(-.12*open+.1*hit),stretch:1+.05*open-.04*hit,feet:{L:F(-55),R:F(55+70*pulse(t,.05,.25,3.2,3.45),hop(t,.05,.25,30)+hop(t,3.2,3.45,30))},
      R:[[0,IDLE.R],[.25,m=>{const p=c(m);return [p[0]-30*open,p[1]-24-250*open]}],[3.2,m=>{const p=c(m);return [p[0]-30*open,p[1]-24-250*open]}],[3.65,IDLE.R]],L:[[0,IDLE.L],[.25,m=>{const p=c(m);return [p[0]-30*open,p[1]+24+215*open]}],[3.2,m=>{const p=c(m);return [p[0]-30*open,p[1]+24+215*open]}],[3.65,IDLE.L]],
      lenR:1.2,lenL:1.2,front:'LR',size:big(1+1.15*w),grip:big(.0),face:[[0,'deadpan',.12],[1.2,'eyeRoll',.2],[2.2,'really',.2]],look:[.9,0]},
      props(P){const p=P.A.body(300,205);return on&&v>.6&&v<.98?[{g:'snap',x:p[0],y:p[1],r:150,k:(v-.6)/.38,n:9,front:true}]:[]}};
  }},
  duckExplosion:{n:4.3,hold:2.6,marks:[.35,.95,1.93,3.8],room:[-710,1200],wide:[-710,1300],top:-1550,view:'side',run(t,K){
    const boom=.86,s=t-.62,f=s>=0?flop(s,{x0:20,dist:330,h:90,way:1,h0:-300,lean0:.5,land:.34,up:2.1}):null,done=.62+(f?f.done:9),home=t>=done?gait(t,[{a:done,b:4.18,to:0,n:3}],60):null,sh=pulse(t,boom,boom+.03,1.2,1.9)*sin(t*70);
    const cover=m=>m.face(-70,-190),cover2=m=>m.face(80,-185);
    return {A:s<0?{x:track(t,[[0,0],[.3,-14],[.62,20]]),y:track(t,[[0,-322],[.12,-326],[.4,-250],[.62,-300]])-hop(t,.04,.2,70),lean:track(t,[[0,.03],[.14,-.14],[.42,-.1],[.62,.5,'i']]),tilt:.1,stretch:track(t,[[0,1],[.12,1.14],[.42,.86],[.62,1.1]]),turn:t>.08&&t<.36?-1:1,
        feet:{L:F(-55,hop(t,.04,.2,70)),R:F(55,hop(t,.04,.2,70)+hop(t,.42,.62,60))},R:[[0,IDLE.R],[.14,[1.9,2.6],'b'],[.36,[1.9,2.6]],[.62,[2.2,2.4]]],L:[[0,IDLE.L],[.14,[-1.9,-2.6],'b'],[.36,[-1.9,-2.6]],[.62,[1.9,2.2]]],lenR:1.2,lenL:1.2,front:'R',size:big(1.35),grip:big(.1),face:[[0,'shock',.06]],look:[.9,.2]}
      :home?{...home,y:-322-home.bob,turn:home.going<0?-1:1,face:[[0,'soulLeft',.01]]}
      :{...f,y:f.y+5*sh,R:[[.62,[2.2,2.4]],[.92,cover],[2.72,cover],[3.3,IDLE.R]],L:[[.62,[1.9,2.2]],[.92,cover2],[2.72,cover2],[3.3,IDLE.L]],front:'LR',size:big(1.4),grip:big(.15),face:[[0,'panic',.05],[2.1,'suspicious',.15],[2.6,'soulLeft',.2]],look:[.5,-.4]},
      props(P){
        const u=(t-boom)/1.0,out=[],B=[-170,-350];
        if(t<boom)out.push({g:'bomb',x:-260,y:0,s:pop(t,.0,9),t});
        if(u>=0&&u<1)out.push({g:'boom',x:B[0],y:B[1],s:track(u,[[0,.25],[.14,1.15,'o'],[.3,1],[1,1.08]]),rot:floor(t*14)%2*.12,alpha:1-ramp(u,.6,1)});
        if(u>=.35&&u<2.6)for(let i=0;i<5;i++)out.push({art:'puff',x:B[0]+(i-2)*130,y:B[1]+120-260*(u-.35)*(.5+(i%3)*.25),r:120-i%2*30,seed:i+4,alpha:.9*ramp(u,.35,.6)*(1-ramp(u,1.6,2.6))});
        if(u>0)for(let i=0;i<8;i++){const q=(t-boom)/(.85+.13*(i%4)),x=lerp(B[0],[-470,-330,-120,60,240,400,540,660][i],min(1,q));out.push({g:'shard',col:i%2?'#6d6770':'#8d5a34',x,y:q<1?lerp(B[1],-22,q)-(900+90*(i%3))*q*(1-q):-22,rot:i+min(1,q)*7,s:(1+.3*(i%3))*(1-ramp(t,3.3,3.7)),front:true})}
        const q=(t-1.45)/.5,hd=P.A.head;if(q>0&&t<4.1){const land=[hd[0]+20,hd[1]-200],b=(t-1.95)/.5;out.push({g:'pot',x:b<0?land[0]:lerp(land[0],640,min(1,b)),y:b<0?lerp(-1300,land[1],q*q):b<1?lerp(land[1],-50,b)-420*b*(1-b):-50,rot:b<0?q*3:3+min(1,b)*4.9,s:1-ramp(t,3.8,4.1),front:true})}
        return [...out,...bang(t,1.95,[hd[0]+20,hd[1]-170],2.4),...birds(t,2.05,2.7,hd)];
      }};
  }},
  umbrellaWind:{n:4.4,hold:2.0,marks:[.8,1.3,1.9,3.6],room:[-1420,890],wide:[-1430,890],top:-2090,view:'side',run(t,K){
    const flip=1.12,off=1.3,land=2.72,s=t-land,wind=pulse(t,.45,.7,2.5,2.75),fl=sin(K.e*17),air=pulse(t,off,off+.22,2.5,land),X=track(t,[[0,0],[.45,0],[off,-40],[1.6,-190],[2.4,-230],[land,-230]]);
    const g=t>3.3?gait(t,[{a:3.45,b:4.2,to:0,n:3}],-230):null,feet={};
    const yy=track(t,[[0,-322],[.7,-300],[off,-286],[1.6,-640],[2.0,-690],[2.45,-640],[land,-320,'i']])+(air>.9?16*sin(K.e*6):0),ln=track(t,[[0,.03],[.45,-.04],[.75,.3],[flip,.34],[off,-.1],[1.6,-1.02],[2.4,-.98],[land,-.05]]);
    for(const [k,q] of SIDES){const u=lerp(q*55+(q>0?70:-60)*ramp(t,.5,.68),X+sin(-ln)*300+q*34,air);feet[k]=F(u,max(0,air*(-yy-cos(ln)*292+q*fl*34)),air*(-.9+.25*q*fl))}
    if(t>=2.5&&t<=3.3)for(const [k,q] of SIDES)feet[k]=F(lerp(feet[k].x,-230+q*55,ramp(t,2.5,land)),feet[k].lift,feet[k].r);
    const hold=m=>m.body(190,235),fly=m=>m.face(120,-262);
    return {A:{x:g?g.x:X,y:g?-322-g.bob:t<land?yy:track(s,[[0,-320],[.12,-190,'o'],[.4,-322]]),lean:g?.05:t<land?ln+.04*fl*wind:track(s,[[0,-.05],[.12,.34],[.45,.03]]),tilt:(t<land?track(t,[[0,0],[.75,-.16],[1.6,.2],[land,0]]):0)+.05*fl*wind*air,stretch:t<land?1+.1*air:track(s,[[0,1],[.12,.78,'o'],[.4,1.04],[.6,1]]),
      feet:g?g.feet:feet,R:[[0,IDLE.R],[.25,hold,'b'],[off,hold],[1.6,fly],[2.45,fly],[land+.1,m=>m.body(260,170)],[3.8,m=>m.body(260,170)],[4.3,IDLE.R]],L:[[0,IDLE.L],[.5,AKIMBO],[.75,m=>m.body(165,170)],[off,m=>m.body(165,170)],[1.6,m=>m.face(60,-262)],[2.45,m=>m.face(60,-262)],[land+.1,[-.8,-.2]],[4.3,IDLE.L]],
      lenR:1.25,lenL:1.2,front:'R',near:'L',size:big(1.4),grip:big(1),face:[[0,'happy',.1],[.6,'effort',.12],[flip,'shock',.05],[1.5,'yelling',.1],[land+.15,'speechless',.12]],look:[.5,-.3]},
      props(P){
        const h=P.A.hand.R,k=pop(t,.05,4.35),out=[{g:'umbrella',x:h[0],y:h[1],s:k*.95,rot:track(t,[[0,0],[.45,0],[.75,.42],[flip,.5],[flip+.12,-.2,'b'],[off,-.3],[1.6,-.62],[2.45,-.55],[land,.1],[2.95,.5]])+.05*fl*wind,inv:track(t,[[flip,0],[flip+.1,1.15,'o'],[flip+.2,1]]),broke:ramp(t,land,land+.1)}];
        if(wind>.05)for(let i=0;i<6;i++){const u=(K.e*1.7+i*.23)%1;out.push({g:'gust',x:820-1500*u,y:-200-i*190+40*sin(i*2),alpha:wind*sin(PI*u),curl:i%2,front:i%3===0})}
        if(t>flip&&t<flip+.35)out.push({g:'snap',x:h[0]+60,y:h[1]-420,r:260,k:(t-flip)/.35,n:11});
        return [...out,...puffs(t,land,[-230,-14],3.2)];
      }};
  }},
  airGuitar:{n:3.8,hold:2.7,marks:[.35,.95,2.0,3.3],room:[-630,710],wide:[-720,640],top:-1280,run(t,K){
    const d=pulse(t,.3,.62,2.85,3.15),st=sin(K.e*22)*d,rock=sin(K.e*5.5)*d,X=track(t,[[0,0],[.3,-60],[.95,190,'o'],[2.85,190],[3.55,0]]),sl=t>.5&&t<.95?.5:0;
    const f={L:F(track(t,[[.28,-55],[.6,-20]])+X*ramp(t,.4,.6),hop(t,.28,.6,120)+sl,2.1*d),R:F(track(t,[[.28,55],[.6,-120]])+X*ramp(t,.4,.6),hop(t,.28,.6,160)+sl,2.1*d)};
    if(t>2.8){f.L=F(track(t,[[2.85,170],[3.12,60],[3.3,60],[3.5,-55]]),hop(t,2.85,3.12,60)+hop(t,3.3,3.5,40),2.1*d);f.R=F(track(t,[[2.9,70],[3.2,150],[3.45,150],[3.66,55]]),hop(t,2.9,3.2,90)+hop(t,3.45,3.66,40),2.1*d)}
    const low=m=>[m.belly[0]-60+20*st,m.belly[1]+10+46*st],high=m=>[m.belly[0]+262,m.belly[1]-196+10*rock];
    return {A:{x:X,y:track(t,[[0,-322],[.28,-270],[.42,-330],[.62,-170,'i'],[2.85,-168],[3.15,-290],[3.6,-322]])-hop(t,.3,.6,60),lean:track(t,[[0,.03],[.28,.24],[.62,-.3],[.95,-.62,'b'],[2.7,-.6],[3.1,.3],[3.6,.03]])+.06*rock,tilt:track(t,[[0,0],[.95,-.12],[2.7,-.12],[3.2,0]])+.12*rock+.04*st,stretch:1+.05*rock,feet:f,
      R:[[0,IDLE.R],[.4,low],[2.8,low],[3.0,[2.6,3]],[3.3,[2.4,2.8]],[3.7,IDLE.R]],L:[[0,IDLE.L],[.4,high],[2.8,high],[3.3,[.9,1.2]],[3.7,IDLE.L]],lenR:1.1,lenL:1.35,front:'LR',size:big(t>.4&&t<2.85?UNDER:1.35,UNDER),grip:big(1),face:[[0,'effort',.1],[.6,'evil',.12],[1.3,'yelling',.15],[2.9,'proud',.2]],look:[.2,-.7],talk:20*max(0,st)},
      props(P){const k=pop(t,.05,3.78),a=P.A.hand.L,b=P.A.hand.R,mid=t<2.85?[P.A.belly[0]-60,P.A.belly[1]+10]:[a[0]-250,a[1]+190],out=[{g:'broomGuitar',a,b:mid,s:k,front:true},{g:'fist',x:a[0],y:a[1],front:true}];
        if(t<2.85&&t>.4)out.push({g:'fist',x:b[0],y:b[1],front:true});
        if(d>.8){out.push(...notes(K.e,[430,-900],1),...notes(K.e+.4,[-430,-800],1));if(abs(st)>.6)out.push({g:'snap',x:mid[0],y:mid[1],r:150,k:.4,n:7})}
        if(t>.5&&t<1.05)for(const i of [0,1,2])out.push({art:'puff',x:P.A.hip[0]-140-90*i,y:-24-12*i,r:46-9*i,seed:i+2,alpha:1-ramp(t,.8,1.05),front:true});return out}};
  }},
  hammerThumb:{n:4.2,hold:3.1,marks:[.62,.98,1.5,3.6],room:[-550,690],wide:[-860,690],top:-1540,view:'side',run(t,K){
    const X=380,H=270,hit=.98,s=t-hit,ho=pulse(t,1.22,1.36,3.2,3.45),{phase:hp,on}=K.loop(1.36,.37),v=hp-floor(hp),h=on?hop(v,.08,.92,130):0,z=pulse(t,hit,hit+.04,1.12,1.3),nail=()=>[X-64,-H-56],wag=sin(K.e*24)*ho;
    return {A:{x:track(t,[[0,0],[.3,40],[hit,60],[1.3,-40],[3.2,-40],[3.7,0]]),y:track(t,[[0,-322],[.35,-290],[.66,-316],[hit,-250,'i'],[1.1,-240],[1.36,-318],[3.2,-318],[3.7,-322]])-h,lean:track(t,[[0,.03],[.35,.2],[.66,-.08],[.8,-.12],[hit,.5,'i'],[1.12,.44],[1.36,-.16,'b'],[3.2,-.14],[3.7,.03]]),tilt:track(t,[[0,0],[.35,.2],[.66,.24],[hit,-.1],[1.36,-.2],[3.2,-.2],[3.7,0]])+.05*wag,stretch:1+.1*z+.06*min(1,h/40),head:[1-.12*z,1+.22*z],
      feet:{L:F(-55-35*h/130,h+(h>0?50*sin(PI*v)*(floor(hp)%2):0)),R:F(55+track(t,[[.1,0],[.3,70],[3.3,70],[3.5,0]]),hop(t,.1,.3,30)+hop(t,3.3,3.5,30)+h+(h>0?90*sin(PI*v)*(1-floor(hp)%2):0))},
      R:[[0,IDLE.R],[.3,m=>m.body(200,150)],[.62,[-2.6,-3.5]],[.8,[-2.7,-3.6]],[.88,[-3.28,-3.78],'l'],[hit,()=>[X-215,-H-120],'l'],[1.14,()=>[X-215,-H-120]],[1.4,m=>[m.face(205,-60)[0]-6,m.face(205,-60)[1]+92]],[3.2,m=>[m.face(205,-60)[0]-6,m.face(205,-60)[1]+92]],[3.8,IDLE.R]],
      L:[[0,IDLE.L],[.35,nail],[1.12,nail],[1.36,m=>m.face(225+10*wag,-60),'b'],[3.2,m=>m.face(225+10*wag,-60)],[3.8,IDLE.L]],
      lenR:1.15,lenL:1.15,near:'L',front:'LR',size:big(t<1.16?UNDER:1.35,1.35),grip:{R:1,L:.8},face:[[0,'focus',.1],[hit,'shock',.03],[1.25,'yelling',.08],[2.3,'uglyCry',.2],[3.5,'really',.2]],look:t<hit?[.8,.7]:[.9,-.1]},
      props(P){
        const k=pop(t,.01,4.18),h1=P.A.hand.R,L=P.A.hand.L,out=[{g:'stump',x:X+40,y:0,w:270,h:H,s:k},{g:'nail',x:X-30,y:-H,s:k,front:true}];
        if(t<1.16)out.push({g:'hammer',x:h1[0],y:h1[1],rot:track(t,[[0,.4],[.3,.5],[.62,-.75],[.82,-.85],[.9,.3,'l'],[hit,1.42,'l'],[1.16,1.3]]),s:pop(t,.05,9),front:t>.86});
        else{const u=min(1,(t-1.16)/.4);out.push({g:'hammer',x:lerp(X-215,-330,u),y:lerp(-H-120,-24,u)-500*u*(1-u),rot:lerp(1.3,-5.1,u),free:true,s:1-ramp(t,3.8,4.1)})}
        if(s>.02&&t<3.75)out.push({g:'thumb',x:L[0],y:L[1],s:track(t,[[hit,.25],[1.3,.4],[1.46,1.15,'b'],[3.3,1],[3.7,.2]])*(1+.12*sin(K.e*14)),rot:.12*wag,front:true});
        if(ho>.8)for(const j of [0,1])out.push({g:'pain',x:L[0],y:L[1]-90,r:150+80*((K.e*2+j*.5)%1),alpha:1-((K.e*2+j*.5)%1),front:true});
        return [...out,...bang(t,hit,[X-60,-H-90],3.6),...(on?puffs(v,.88,[P.A.hip[0],-10],1.8):[])];
      }};
  }},
  yawnStretch:{n:3.4,hold:1.7,marks:[.4,1.1,2.35,3.0],room:[-690,620],wide:[-1120,650],top:-1470,run(t,K){
    const w=pulse(t,.35,.85,1.95,2.3),tr=sin(K.e*46)*pulse(t,.8,1,1.7,1.9),hi=out(m=>[m.head[0]+215,m.head[1]-330]);
    return {A:{x:-46*w,y:track(t,[[0,-322],[.35,-292],[.85,-330],[1.9,-330],[2.3,-282],[3.2,-322]]),lean:track(t,[[0,.03],[.35,.16],[.85,-.3],[1.9,-.32],[2.35,.26],[3.2,.03]])+.008*tr,tilt:track(t,[[0,0],[.35,.2],[.85,-.24],[1.9,-.26],[2.35,.34],[3.2,0]]),stretch:track(t,[[0,1],[.35,.88],[.9,1.2],[1.9,1.2],[2.3,.86],[3.2,1]]),head:[1-.04*w,1+.12*w],
      feet:{L:F(-55,0,.6*w),R:F(55,0,.6*w)},
      R:[[0,IDLE.R],[.35,[.7,2.3]],[.85,hi],[1.9,hi],[2.35,m=>[m.shoulder[0]+45,m.shoulder[1]+262]],[2.8,m=>[m.shoulder[0]+45,m.shoulder[1]+262]],[3.3,IDLE.R]],L:[[0,IDLE.L],[.35,[-.7,-2.3]],[.85,[-1.7,-3.9]],[1.9,[-1.72,-3.95]],[2.35,m=>[m.shoulder[0]-45,m.shoulder[1]+262]],[2.8,m=>[m.shoulder[0]-45,m.shoulder[1]+262]],[3.3,IDLE.L]],
      lenR:1.45,lenL:1.15,front:'',size:big(1.35),grip:big(1),talk:88*pulse(t,.5,.95,1.8,2.1),face:[[0,'sleepy',.1],[.5,'yawn',.25],[2.1,'sleepy',.2]],look:[.2,-.3]},
      props(P){const out=[],p=P.A.face(120,60);if(w>.5)out.push({g:'tear',x:P.A.face(120,-30)[0],y:P.A.face(120,-30)[1]+40,s:.9*w,front:true},{g:'quiver',x:P.A.hand.R[0]+40,y:P.A.hand.R[1]-70,t:K.e,front:true});
        if(t>.8&&t<2.6)for(let i=0;i<3;i++){const u=((t-.8)*.7+i*.3)%1;out.push({g:'ooh',x:p[0]+150+190*u,y:p[1]-40-130*u,s:.5+.9*u,alpha:smooth(u*4)*(1-ramp(u,.7,1)),front:true})}return out}};
  }}
};
// ------------------------------------------------------------- staged props
// Outlines match the ink of the figures. Each piece is drawn around its own
// origin: a grip for held things, the floor for standing ones.
const path=(...a)=>kit().path(...a),fill=(...a)=>kit().fill(...a),box=(...a)=>kit().box(...a),cable=(...a)=>kit().cable(...a);
const dot=(c,x,y,r,col,lw)=>{circle(c,x,y,r);fill(c,col,lw)},oval=(c,x,y,a,b,col,lw,r=0)=>{ellipse(c,x,y,a,b,r);fill(c,col,lw)};
const stroke=(c,pts,w,col=INK)=>{path(c,pts,false);c.lineWidth=w;c.lineCap=c.lineJoin='round';c.strokeStyle=col;c.stroke()};
const poly=(c,n,f)=>{c.beginPath();for(let i=0;i<n;i++){const p=f(i);i?c.lineTo(...p):c.moveTo(...p)}c.closePath()};
const shine='rgba(255,255,255,.55)',shade='rgba(50,20,40,.16)';
// The engine's own closed hand, drawn again over an object it holds.
const fist=(c,x,y,r=.5)=>{c.save();c.translate(x,y);c.scale(1.4,1.4);StickStage.hand(c,1,r);c.restore()};
const puffs8=(c,blobs,col)=>{for(const [k,q] of [[13,INK],[0,col]]){c.beginPath();for(const [x,y,r] of blobs){c.moveTo(x+r+k,y);c.arc(x,y,r+k,0,TAU)}c.fillStyle=q;c.fill()}};
const notes=(e,[x,y],w)=>[0,1].map(i=>{const u=(e*.7+i*.5)%1;return {g:'note',x:x+90*sin(u*5+i*2)+i*70,y:y-300*u+120,s:1.15*w*smooth(u*6)*(1-ramp(u,.8,1)),rot:.25*sin(e*6+i),front:true}});
const ART={
  drumstick(c,o){
    const holes=[[-122,-298,72],[-128,-180,66],[-20,-360,86],[-60,-120,70]].slice(0,o.k),m=[0,-245];
    cable(c,[[0,34],[0,-110]],34,'#fdf6e3');for(const x of [-20,20])dot(c,x,46,25,'#fdf6e3',13);path(c,[[-14,-110],[-14,24],[14,24],[14,-110]]);fill(c,'#fdf6e3',0);
    if(o.k<4){
      poly(c,64,i=>{const a=i/64*TAU,d=[cos(a),sin(a)];let r=1/hypot(d[0]/128,d[1]/(d[1]>0?122:150));
        for(const [x,y,q] of holes){const px=x-m[0],py=y-m[1],b=d[0]*px+d[1]*py,h=b*b-(px*px+py*py-q*q);if(h>0&&b>0)r=min(r,max(24,b-sqrt(h)))}
        return [m[0]+d[0]*r,m[1]+d[1]*r]});
      fill(c,'#b5652b',16);c.save();c.clip();oval(c,54,-200,92,170,'#96501f',0,.2);oval(c,-46,-320,30,46,shine,0,.5);for(const [x,y,q] of holes){circle(c,x,y,q+17);c.fillStyle='#f3cf9b';c.fill()}c.restore();
    }
    if(!o.free)fist(c,0,0);
  },
  bits(c,o){for(let i=0;i<10;i++){const a=-2.5+i*.36,r=250*eases.o(o.u);c.save();c.translate(cos(a)*r+60*o.u,sin(a)*r+420*o.u*o.u);c.rotate(i+7*o.u);rrect(c,-14,-11,28,22,7);c.globalAlpha=1-ramp(o.u,.75,1);fill(c,o.cols[i%3],8);c.restore()}},
  mug(c,o){
    path(c,[[-40,-40],[-40,-66,-6,-66],[34,-66,34,0],[34,66,-6,66],[-40,66,-40,40]],false);c.lineWidth=50;c.strokeStyle=INK;c.stroke();c.lineWidth=22;c.strokeStyle='#e5533d';c.stroke();
    path(c,[[-250,-130],[-232,122],[-228,142,-206,142],[-74,142],[-52,142,-48,122],[-30,-130]]);fill(c,'#e5533d',16);c.fillStyle=shade;path(c,[[-96,-120],[-96,134],[-64,134],[-46,-120]]);c.fill();
    dot(c,-150,20,44,'#ffd23a',11);oval(c,-140,-130,112,30,'#7a4a35',16);oval(c,-150,-126,80,16,'#c98543',0);
    fist(c,20,0);
  },
  spray(c,o){
    const L=640*o.k,back=560*o.off;
    if(back<L-60){path(c,[[back,-22-.1*back],[back+(L-back)*.5,-60-.18*L,L,-.36*L],[L+70,-.15*L,L+20,.02*L],[L+90,.14*L,L-10,.34*L],[back+(L-back)*.5,.10*L,back,22+.12*back]]);fill(c,'#c98543',15);
      c.save();c.clip();for(const a of [-.2,-.02,.16])stroke(c,[[back,a*back],[L*1.1,a*L*1.4]],15,'#e8b678');c.restore()}
    for(let i=0;i<12;i++){const u=(o.t*1.9+i*.083*5)%1,a=-.42+((i*37)%12)/12*.84,r=L*(.45+.85*u);if(r<back)continue;dot(c,cos(a)*r,sin(a)*r+260*u*u,(24-13*u)*(1+(i%3)*.25),'#c98543',10)}
  },
  pool(c,o){const w=o.w;if(w<8)return;if(o.rim){c.beginPath();c.ellipse(0,-4,w,w*.13,0,0,PI);c.lineTo(-w,-10);c.quadraticCurveTo(0,16,w,-10);c.fillStyle=o.col;c.fill();stroke(c,[[-w*.4,w*.05],[-w*.1,w*.075]],10,'#fff');return}
    c.beginPath();c.ellipse(0,-6,w,min(34,w*.13),0,0,TAU);fill(c,o.col,13);ellipse(c,-w*.36,-10,w*.22,6);c.fillStyle='rgba(255,255,255,.65)';c.fill();dot(c,w*1.13,-4,w*.06,o.col,9)},
  drop(c,o){path(c,[[0,-40],[30,8,0,28],[-30,8,0,-40]]);fill(c,o.col,11)},
  gasp(c,o){for(const [i,y] of [-70,0,70].entries()){const u=(o.t*2.6+i*.3)%1,x=190*(1-u);stroke(c,[[x+110,y*1.5],[x+50,y*1.4-16,x,y*1.1]],13);}c.globalAlpha*=o.k},
  blast(c,o){
    // Sneeze cloud with flying drops, wide end forward.
    const q=o.seed*14,b=[[60,0,74],[170,-66,92],[180,66,88],[320,-110,118],[330,q-10,128],[320,108,108],[470,-60,104],[474,60,96]];puffs8(c,b,'#e9f3d2');
    c.fillStyle='#fff';for(const [x,y,r] of b.slice(1)){circle(c,x-r*.2,y-r*.25,r*.5);c.fill()}
    for(let i=0;i<7;i++){const a=-.6+i*.2,r=620+((i*53)%5)*34;c.save();c.translate(cos(a)*r,sin(a)*r);c.rotate(a-PI/2);ART.drop(c,{col:'#a9d977'});c.restore()}
  },
  snap(c,o){const n=o.n,u=eases.o(min(1,max(0,o.k))),fan=o.a0!=null;c.globalAlpha*=1-ramp(o.k,.6,1);for(let i=0;i<n;i++){const a=fan?o.a0+i*.42:i/n*TAU+.2,r0=o.r*(.72+.5*u),r1=r0+o.r*(.5+(i%2)*.22)*(1-.5*u);stroke(c,[[cos(a)*r0,sin(a)*r0],[cos(a)*r1,sin(a)*r1]],16)}},
  rug(c,o){const h=150*o.lump;path(c,[[-230,-4],[-200,-26,-150,-28],...(h>8?[[-90,-30-h*.2,-50,-30-h*.8],[0,-50-h*1.15,70,-30-h*.7],[110,-34-h*.2,170,-28]]:[[170,-28]]),[230,-26,250,-4]]);fill(c,'#b8403a',15);
    c.save();c.clip();for(let i=-3;i<4;i++){stroke(c,[[i*64+10,20],[i*64+24,-40-h*1.2]],17,i%2?'#f2c23c':'#3f7fa8')}c.restore();for(const x of [-236,256])for(const k of [-1,0,1])stroke(c,[[x,-10],[x+(x<0?-30:30),-8+k*9]],7);
    if(h>60)for(let i=0;i<3;i++){const u=(o.t*.8+i/3)%1;c.save();c.globalAlpha*=1-u;dot(c,40+i*50-50,-70-h-90*u,12+8*u,'#d9c9a8',8);c.restore()}},
  broom(c,o){
    const [x,y]=o.head,a=o.a,d=angle([x,y],a);c.save();const k=o.s;cable(c,[[x+cos(d)*96,y+sin(d)*96],[a[0]+cos(d)*70*k,a[1]+sin(d)*70*k]],24,'#c98d4e');
    c.translate(x,y);c.rotate(d+PI/2);c.scale(k,k);path(c,[[-52,-150],[52,-150],[74,-108],[118,14],[60,26,0,18],[-60,26,-118,14],[-74,-108]]);fill(c,'#f0c14e',15);
    for(const i of [-2,-1,0,1,2])stroke(c,[[i*18,-96],[i*40,6]],9,'#b98222');path(c,[[-60,-160],[60,-160],[76,-104],[-76,-104]]);fill(c,'#e5533d',14);c.restore();
  },
  tuft(c,o){puffs8(c,[[-26,0,26],[18,-10,30],[6,16,24]],'#b9ab95')},
  note(c,o,dir){c.scale(dir,1);stroke(c,[[-34,50],[-34,-56],[46,-76],[46,32]],15);stroke(c,[[-34,-44],[46,-64]],22);for(const [x,y] of [[-52,52],[28,34]])oval(c,x,y,27,20,INK,0,-.4)},
  hanky(c,o){const w=i=>26*sin(o.t*14-i*1.3);path(c,[[0,0],[40,-70+w(1),110,-62+w(1)],[190,-60+w(2),250,-96+w(3)],[250,0+w(3),268,92+w(3)],[180,70+w(2),110,96+w(2)],[40,80+w(1),0,0]]);fill(c,'#e5402f',15);c.save();c.clip();for(const [x,y] of [[80,0],[150,34],[200,-30],[140,-30],[226,40]]){circle(c,x,y+w(2)*.8,11);c.fillStyle='#fff';c.fill()}c.restore();fist(c,0,0)},
  drum(c,o){const k=1+.05*exp0(max(0,o.hit),5);c.scale(k,2-k);stroke(c,[[-90,-20],[-120,0]],20);box(c,-110,-250,220,240,26,'#c7492f',16);oval(c,0,-250,112,38,'#f8ecd0',15);oval(c,0,-12,112,30,'#a63722',15);path(c,[[-110,-216],[-60,-50],[-10,-206],[44,-46],[110,-216]],false);c.lineWidth=11;c.strokeStyle='#ffe9b8';c.stroke();
    const a=.7*max(0,1-abs(o.hit-.5)*2.2);for(const s of [-1,1]){c.save();c.translate(s*36,-262);c.rotate(s*(.5+a));cable(c,[[0,0],[0,-150]],14,'#a56c40');dot(c,0,0,18,'#f2c23c',9);c.restore()}},
  coins(c,o){
    const w=o.w+34,q=22*o.swing;path(c,[[-w,-30],[-w*.4,-2,0,0],[w*.4,-2,w,-30],[w+4,14],[w*.5,60,0,66],[-w*.5,60,-w-4,14]]);fill(c,'#d6457f',14);
    for(let i=0;i<7;i++){const u=i/3-1,x=u*w*.94,y=52-26*u*u;c.save();c.translate(x,y);c.rotate(-.5*o.swing+.12*sin(o.t*30+i));stroke(c,[[0,0],[0,20]],7);dot(c,0,36,20,'#ffd23a',10);c.restore()}
    c.save();c.translate(w-10,0);c.rotate(-.25-.7*o.swing);path(c,[[0,-10],[44,20],[70,190],[30,170],[8,196],[-20,30]]);fill(c,'#d6457f',13);c.restore();
  },
  antenna(c,o){stroke(c,[[0,0],[0,-120]],15);dot(c,0,-134,27,o.lit?'#ff5a3a':'#ffd23a',12);if(o.lit)for(const s of [-1,1])for(const r of [60,92]){c.beginPath();c.arc(0,-134,r,s>0?-.6:PI-.6,s>0?.6:PI+.6);c.lineWidth=11;c.strokeStyle=INK;c.stroke()}},
  whip(c,o){for(const k of [0,1,2]){c.beginPath();c.arc(-o.dir*30,-300,300+k*34-30,o.dir>0?PI/2+.12:PI/2-.12,o.dir>0?PI/2+.62-.1*k:PI/2-.62+.1*k,o.dir<0);c.lineWidth=k===1?17:10;c.lineCap='round';c.strokeStyle=k===1?'#fff':INK;c.stroke()}},
  quiver(c,o){for(const k of [0,1]){const y=-k*36+7*sin(o.t*60);stroke(c,[[-54,y],[-27,y-28,0,y],[27,y+28,54,y]],12)}},
  flag(c,o){cable(c,[[0,40],[0,-230]],14,'#a56c40');const w=i=>14*sin(o.t*13-i);path(c,[[4,-226],[70,-250+w(0),130,-226+w(1)],[170,-214+w(1),200,-226+w(2)],[200,-120+w(2)],[150,-104+w(1),110,-122+w(1)],[60,-138+w(0),4,-116]]);fill(c,'#fff',14);fist(c,0,0)},
  glow(c,o){const [tx,ty]=[o.to[0]-o.x,o.to[1]-o.y];c.beginPath();c.moveTo(0,-90);c.lineTo(tx+20,ty-210);c.lineTo(tx-60,ty+170);c.lineTo(0,90);c.closePath();c.fillStyle='rgba(150,225,255,.42)';c.fill()},
  phone(c,o){
    box(c,-88,-160,176,318,30,'#2b3350',17);c.save();rrect(c,-66,-130,132,250,10);c.fillStyle='#8fe0ff';c.fill();c.clip();
    for(let i=-1;i<4;i++){const y=-120+((i-(o.scroll%1))*96);rrect(c,-56,y,112,80,10);c.fillStyle=['#fff','#ffe08a','#ffb3c4'][(floor(o.scroll)+i+9)%3];c.fill();circle(c,-32,y+26,14);c.fillStyle='#5b86c9';c.fill()}c.restore();
  },
  heart(c){path(c,[[0,74],[-140,-30,-70,-78],[-20,-98,0,-44],[20,-98,70,-78],[140,-30,0,74]]);fill(c,'#f0486a',15);ellipse(c,-44,-44,16,11,-.6);c.fillStyle=shine;c.fill()},
  thumbUp(c){box(c,-92,-10,48,92,10,'#3f6fc0',14);path(c,[[-40,-6],[-6,-92],[34,-104,30,-52],[26,-26],[76,-26],[98,-20,92,6],[74,70],[66,84,40,84],[-40,80]]);fill(c,'#fff5d9',14)},
  phoneBack(c,o){box(c,-88,-160,176,318,30,o.back?'#e5533d':'#2b3350',17);if(o.back){box(c,-66,-138,72,72,18,'#2b3350',12);dot(c,-44,-116,14,'#8fd8ff',7);dot(c,-18,-88,14,'#8fd8ff',7);oval(c,40,40,24,80,'rgba(255,255,255,.22)',0,.3)}
    else{rrect(c,-66,-130,132,250,10);c.fillStyle='#8fe0ff';c.fill();dot(c,0,0,46,'#f8ecd0',10);for(const x of [-16,16])stroke(c,[[x-9,-16],[x+9,-4]],8);stroke(c,[[-20,26],[0,12,20,26]],8)}},
  burst(c){for(const a of [-.9,-.45,0,.45])stroke(c,[[70*sin(a),-70*cos(a)],[150*sin(a),-150*cos(a)]],15)},
  beam(c,o){if(o.k<.01)return;c.globalAlpha*=o.k;const g=c.createLinearGradient(0,-1300,0,0);g.addColorStop(0,'rgba(255,236,150,.85)');g.addColorStop(1,'rgba(255,244,190,.28)');path(c,[[-120,-1300],[120,-1300],[360,0],[-360,0]]);c.fillStyle=g;c.fill();
    puffs8(c,[[-190,-1270,62],[-100,-1310,80],[10,-1320,92],[110,-1300,80],[196,-1264,58],[0,-1262,80]],'#fff')},
  spark(c){path(c,[[0,-60],[8,-8,60,0],[8,8,0,60],[-8,8,-60,0],[-8,-8,0,-60]]);fill(c,'#ffe14d',11)},
  binoculars(c,o){
    // Seen from the side: two barrels that shoot out when something shows up.
    const L=150*o.long,far=(dy,col)=>{box(c,-34,dy-44,110,88,20,'#5a6480',15);box(c,60,dy-54,L,108,16,col,15);if(o.long>1.2)for(let i=1;i<4;i++)stroke(c,[[60+L*i/4,dy-50],[60+L*i/4,dy+50]],9);box(c,48+L,dy-72,66,144,18,'#5a6480',16);oval(c,116+L,dy,20,66,'#a9e6ff',14);ellipse(c,112+L,dy-24,6,18);c.fillStyle='#fff';c.fill()};
    far(-34,'#39415c');far(26,'#4a5474');
    fist(c,107,47);
  },
  swing(c,o){const s=o.side??1,v=o.up??1;if(o.side){stroke(c,[[-70,18],[0,-34,70,18]],13);stroke(c,s>0?[[40,20],[70,18],[72,-14]]:[[-40,20],[-70,18],[-72,-14]],13)}else{stroke(c,[[0,70*v],[52,0,0,-70*v]],13);stroke(c,[[-6,-38*v],[0,-70*v],[30,-60*v]],13)}},
  bubble(c,o){dot(c,0,0,o.r,'rgba(190,232,255,.86)',12);ellipse(c,-o.r*.36,-o.r*.36,o.r*.24,o.r*.14,-.7);c.fillStyle='#fff';c.fill()},
  zed(c,o,dir){c.scale(dir,1);const s=o.size/100,z=()=>path(c,[[-34*s,-40*s],[34*s,-40*s],[-34*s,40*s],[34*s,40*s]],false);z();c.lineCap=c.lineJoin='round';c.lineWidth=36*s;c.strokeStyle='#fff';c.stroke();z();c.lineWidth=19*s;c.strokeStyle='#3f5fa8';c.stroke()},
  safe(c,o){
    // Tips over its right lower corner when it topples.
    const {w,h}=o;if(o.fall){c.translate(w/2,0);c.rotate(o.fall);c.translate(-w/2,0)}
    for(const x of [-w/2+40,w/2-110])box(c,x,-34,70,34,6,'#2f3548',14);box(c,-w/2,-h,w,h-26,26,'#6f7c98',18);box(c,-w/2+44,-h+42,w-88,h-112,16,'#8d9ab6',14);c.fillStyle=shade;c.fillRect(w/2-100,-h+12,88,h-52);
    const y=-h/2-14;dot(c,-60,y,84,'#d9dee9',15);for(let i=0;i<8;i++){const a=i*PI/4;stroke(c,[[-60+cos(a)*58,y+sin(a)*58],[-60+cos(a)*70,y+sin(a)*70]],8)}dot(c,-60,y,28,'#2f3548',10);stroke(c,[[-60,y],[-26,y-40]],13);
    for(const a of [0,PI/2,PI,PI*1.5])stroke(c,[[140,y],[140+cos(a)*62,y+sin(a)*62]],18);dot(c,140,y,24,'#f2c23c',12);for(const q of [-1,1])box(c,-w/2-14,y+q*92-34,34,68,8,'#4b566e',13);
  },
  barbell(c,o){
    const b=-o.bend,R=172,run=[[-390,0],[-230,b*.1,-150,b],[0,b*1.35,150,b],[230,b*.1,390,0]];cable(c,run,20,'#c9ced6');
    for(const s of [-1,1]){for(const [x,r,col] of [[290,R,'#e5533d'],[354,R*.8,'#3f5fa8'],[404,R*.58,'#f2c23c']]){box(c,s*x-30,-r,60,2*r,20,col,16);c.fillStyle='rgba(255,255,255,.35)';c.fillRect(s*x-16,-r+22,12,2*r-60)}box(c,s*446-16,-18,32,36,8,'#c9ced6',12)}
    for(const x of o.hands??[])fist(c,x,b*.98);
  },
  rose(c,o){cable(c,[[0,0],[10,60,0,120]],10,'#4f9c4a');path(c,[[6,60],[60,30,74,66],[40,86,6,60]]);fill(c,'#6dbb5a',10);dot(c,0,-16,40,'#e5304f',13);stroke(c,[[-16,-20],[0,-44,18,-18],[4,6,-6,-14]],9,'#8f1530')},
  medals(c,o){for(const [i,col] of ['#e5533d','#3f6fc0'].entries()){const x=i*52-20;c.save();c.translate(x,0);c.rotate(.08*sin(o.t*20+i));path(c,[[-17,-20],[17,-20],[17,28],[-17,28]]);fill(c,col,10);dot(c,0,46,23,'#ffd23a',11);c.restore()}},
  doorway(c,o){
    box(c,-34,-1130,250,1130,10,'#8d5a34',17);box(c,8,-1090,166,1090,6,o.open?'#3b2c40':'#5a4152',12);if(o.open){path(c,[[8,-20],[174,-20],[174,-1086],[8,-1086]]);c.fillStyle='rgba(255,226,140,.16)';c.fill()}
  },
  door(c,o){
    // Slab hinged at the floor, seen almost edge on so that it can fall flat.
    box(c,-26,-1080,62,1076,8,'#c77b3d',17);c.fillStyle=shade;c.fillRect(12,-1070,18,1056);for(const y of [-1000,-640,-300])stroke(c,[[2,y],[2,y+190]],10,'#8d5a2c');dot(c,-46,-520,27,'#ffd23a',13);
  },
  wall(c,o){
    const {w,h}=o;box(c,-w/2,-h,w,h,10,'#cf7a52',18);c.save();rrect(c,-w/2+8,-h+8,w-16,h-10,8);c.clip();for(let r=0;r<11;r++){const y=-h+r*108;stroke(c,[[-w/2,y],[w/2,y]],10,'#a3552f');for(let i=-1;i<5;i++)stroke(c,[[-w/2+i*170+(r%2)*85,y],[-w/2+i*170+(r%2)*85,y+108]],10,'#a3552f')}
    c.fillStyle='rgba(255,230,190,.18)';for(const [x,y] of [[0,1],[2,4],[1,7],[2,8]])c.fillRect(-w/2+x*170+90,-h+y*108+8,150,92);c.fillStyle=shade;c.fillRect(w/2-80,-h,80,h);c.restore();box(c,-w/2-26,-h-44,w+52,58,10,'#e3d9c6',17);
  },
  grip(c,o){c.scale(o.flip,1);for(let i=0;i<4;i++){rrect(c,-64,-60+i*30,86,30,15);fill(c,'#fff5d9',10)}},
  flake(c){for(let i=0;i<3;i++){c.save();c.rotate(i*PI/3);for(const [w,col] of [[24,INK],[9,'#eaf8ff']]){stroke(c,[[0,-46],[0,46]],w,col);for(const s of [-1,1])stroke(c,[[-16,s*36],[0,s*20],[16,s*36]],w*.8,col)}c.restore()}},
  ice(c,o){
    const {w,h}=o,a=w/2;path(c,[[-a+10,0],[-a-14,-h*.5],[-a+16,-h+30],[-a*.4,-h-14],[a*.3,-h+8],[a-14,-h+34],[a+12,-h*.42],[a-8,0]]);c.fillStyle='rgba(150,220,255,.62)';c.fill();c.lineWidth=18;c.lineJoin='round';c.strokeStyle=INK;c.stroke();
    c.save();c.clip();path(c,[[a*.55,-h],[a*1.1,-h],[a*1.1,0],[a*.62,0]]);c.fillStyle='rgba(60,130,200,.28)';c.fill();for(const [x,y,l] of [[-a+60,-h+110,210],[-a+110,-h+90,120],[a-150,-190,130]])stroke(c,[[x,y+l],[x+l*.28,y]],24,'rgba(255,255,255,.85)');c.restore();
    for(let i=0;i<5;i++){const x=-a+50+i*(w-90)/4;path(c,[[x-22,-h+18],[x+22,-h+18],[x+2,-h+80+(i%2)*46]]);fill(c,'#eefaff',10)}
    if(o.crack>0){const n=max(2,ceil(o.crack*7)),q=[[a*.5,-h],[a*.2,-h*.86],[a*.42,-h*.72],[-a*.1,-h*.56],[a*.24,-h*.4],[-a*.3,-h*.22],[-a*.1,0]].slice(0,n);stroke(c,q,14,'#fff');stroke(c,q,7);if(o.crack>.5){stroke(c,[[-a*.1,-h*.56],[-a*.6,-h*.62],[-a,-h*.5]],8);stroke(c,[[a*.24,-h*.4],[a*.7,-h*.34],[a,-h*.24]],8)}}
  },
  shard(c,o){path(c,[[-38,18],[-14,-40],[34,-22],[28,30]]);fill(c,o.col??'#c8efff',12);if(!o.col)stroke(c,[[-14,8],[2,-20]],9,'#fff')},
  sun(c,o){c.rotate(.12*sin(o.t*3));poly(c,24,i=>{const a=i/24*TAU+o.t*.5,r=i%2?152:226+14*sin(o.t*9+i);return [cos(a)*r,sin(a)*r]});fill(c,'#ff9f2e',17);dot(c,0,0,140,'#ffd23a',17);for(const x of [-46,46]){stroke(c,[[x-26,-34],[x+20*(x>0?-1:1)+0,-20]],13);dot(c,x,0,13,INK,0)}stroke(c,[[-52,46],[0,96,52,46]],14)},
  heat(c,o){stroke(c,[[0,70],[-38,36,0,0],[38,-36,0,-70]],15,'#e5533d')},
  confetti(c,o){rrect(c,-20,-12,40,24,5);fill(c,['#e5533d','#f2c23c','#5b9bd9','#7bbf6a'][o.i%4],9)},
  rock(c){path(c,[[-170,0],[-190,-90],[-128,-196],[-20,-236],[96,-206],[176,-110],[182,0]]);fill(c,'#8e93a0',18);c.save();c.clip();path(c,[[40,-240],[190,-150],[190,0],[70,0],[110,-110]]);c.fillStyle='rgba(40,30,60,.22)';c.fill();c.restore();stroke(c,[[-110,-130],[-70,-170,-20,-180]],14,shine);stroke(c,[[-60,-60],[-30,-90],[10,-70]],10);stroke(c,[[60,-150],[84,-120],[74,-90]],10)},
  soreFoot(c,o){oval(c,0,0,118,72,'#f0523f',17);for(const [i,x] of [92,118,120,100].entries())dot(c,x,-56+i*32,22,'#f0523f',12);oval(c,-34,-28,34,14,'rgba(255,255,255,.55)',0,-.3);c.save();c.rotate(.5);box(c,-50,-16,86,32,14,'#f6dcb0',10);c.restore()},
  pain(c,o){c.beginPath();for(const a of [-2.3,-.9,.5,1.9]){c.moveTo(cos(a)*o.r,sin(a)*o.r);c.arc(0,0,o.r,a,a+.75)}c.lineWidth=14;c.lineCap='round';c.strokeStyle='#d8321f';c.stroke()},
  bomb(c,o){dot(c,0,-104,104,'#3a3a4c',17);oval(c,-36,-140,30,20,shine,0,-.6);box(c,-32,-232,64,40,8,'#5a5f78',14);stroke(c,[[0,-232],[10,-300,70,-296]],15,'#c98d4e');c.save();c.translate(74,-298);c.rotate(o.t*20);poly(c,12,i=>{const a=i/12*TAU,r=i%2?18:46;return [cos(a)*r,sin(a)*r]});fill(c,'#ffd23a',10);c.restore()},
  boom(c,o){for(const [r,col] of [[430,'#e5402f'],[325,'#ff9f2e'],[210,'#ffe14d'],[105,'#fffbe6']]){poly(c,28,i=>{const a=i/28*TAU,q=r*(i%2?.70:1+.14*sin(i*4.7+r));return [cos(a)*q,sin(a)*q*.86]});fill(c,col,r===430?20:11)}},
  pot(c){path(c,[[-76,-52],[76,-52],[54,66],[-54,66]]);fill(c,'#c9663a',15);box(c,-90,-84,180,42,8,'#e08250',15);stroke(c,[[0,-86],[-6,-150]],14,'#4f9c4a');for(let i=0;i<5;i++){const a=i/5*TAU;dot(c,-6+cos(a)*30,-168+sin(a)*30,20,'#f59ac0',9)}dot(c,-6,-168,16,'#ffd23a',8)},
  umbrella(c,o){
    // inv runs from an open dome to one blown inside out.
    const R=330,H=-400,q=1-2*o.inv,rim=H+150*(1-o.inv)-70*o.inv,tip=H-150+150*o.inv,x=[-1,-.5,0,.5,1].map(v=>v*R*(1-.16*o.inv));
    stroke(c,[[0,70],[0,tip-46*(1-o.inv)]],27);stroke(c,[[0,70],[0,tip-40*(1-o.inv)]],10,'#d9dee9');path(c,[[0,40],[0,120,-46,112],[-78,100,-66,66]],false);c.lineWidth=36;c.strokeStyle=INK;c.stroke();c.lineWidth=14;c.strokeStyle='#c98d4e';c.stroke();
    const ed=o.inv>.5?tip+20:rim;
    if(o.inv<=.5){path(c,[[x[0],rim],[-R*.86,tip+10,0,tip],[R*.86,tip+10,x[4],rim],...[3,2,1,0].map(i=>[(x[i]+x[i+1])/2,rim-46,x[i],rim])]);fill(c,'#e5402f',17);c.save();c.clip();path(c,[[x[1],rim],[-R*.42,tip+20,0,tip],[R*.42,tip+20,x[3],rim]]);fill(c,'#fff5d9',11);c.restore()}
    else{const y=H-190;path(c,[[0,H+40],[-R*.7,H+20,x[0],y],[(x[0]+x[1])/2,y+66,x[1],y-30],[(x[1])/2,y+50,0,y-40],[x[3]/2,y+50,x[3],y-30],[(x[3]+x[4])/2,y+66,x[4],y],[R*.7,H+20,0,H+40]]);fill(c,'#b32c20',17);for(const v of x)stroke(c,[[0,H+34],[v*.6,H+(v?0:-40),v,y-(abs(v)<R*.5?34:4)]],9);
      if(o.broke>0)stroke(c,[[x[3],y-30],[x[3]+70,y-60],[x[3]+40,y-120]],12)}
  },
  gust(c,o){stroke(c,o.curl?[[-190,0],[60,0],[150,0,150,-54],[146,-100,96,-90],[70,-80,84,-54]]:[[-230,0],[-60,-26,60,0],[140,18,230,0]],15,'#fff');stroke(c,[[-120,40],[40,40]],9,INK)},
  broomGuitar(c,o){
    const [x,y]=o.b,d=angle(o.b,o.a);c.translate(x,y);c.rotate(d-PI/2+PI);c.scale(o.s,o.s);const L=hypot(o.a[0]-x,o.a[1]-y)/max(.01,o.s)+130;
    cable(c,[[0,60],[0,-L]],26,'#c98d4e');path(c,[[-60,40],[60,40],[86,82],[136,230],[60,246,0,238],[-60,246,-136,230],[-86,82]]);fill(c,'#f0c14e',16);for(const i of [-2,-1,0,1,2])stroke(c,[[i*20,96],[i*46,222]],9,'#b98222');path(c,[[-66,24],[66,24],[88,88],[-88,88]]);fill(c,'#e5533d',15);
  },
  fist(c,o){fist(c,0,0)},
  stump(c,o){const {w,h}=o;path(c,[[-w/2,-h],[-w/2+14,-60],[-w/2-50,0],[w/2+50,0],[w/2-14,-60],[w/2,-h]]);fill(c,'#8d5a34',17);for(const x of [-60,4,66])stroke(c,[[x,-h+60],[x+8,-70]],10,'#5f3a22');oval(c,0,-h,w/2,38,'#e0b070',16);for(const r of [.62,.3]){ellipse(c,0,-h,w/2*r,38*r);c.lineWidth=8;c.strokeStyle='#a56c40';c.stroke()}},
  nail(c){stroke(c,[[0,0],[0,-84]],26);stroke(c,[[0,0],[0,-84]],10,'#c9ced6');box(c,-32,-102,64,24,8,'#c9ced6',12)},
  hammer(c,o){cable(c,[[0,56],[0,-230]],30,'#c98d4e');box(c,-120,-330,240,128,20,'#7d879c',17);box(c,92,-346,62,160,14,'#a9b3c7',15);c.fillStyle=shine;c.fillRect(-92,-312,150,18);if(!o.free)fist(c,0,0)},
  thumb(c,o){path(c,[[-34,30],[-40,-40],[-92,-90,-84,-150],[-70,-232,0,-232],[70,-232,84,-150],[92,-90,40,-40],[34,30]]);fill(c,'#f0523f',17);path(c,[[-34,-186],[-30,-216,0,-216],[30,-216,34,-186],[0,-160,-34,-186]]);fill(c,'#ffd9cf',11);oval(c,-50,-140,13,30,shine,0,.2)},
  tear(c){path(c,[[0,-44],[34,6,0,30],[-34,6,0,-44]]);fill(c,'#8fd8ff',11)},
  ooh(c,o){oval(c,0,0,44,56,'#fff',14)}
};
// `p` lives in the actor's own space; `origin` is the mark and the facing.
function draw(c,p){
  const [x,dir]=p.origin??[0,1],s=p.s??1;
  if(s<=.01)return;
  c.save();
  try{
    c.translate(x,0);c.scale(dir,1);
    if(!p.g){StickInteractions.draw(c,{...p,visible:true});return}
    c.globalAlpha*=max(0,min(1,p.alpha??1));
    if(p.x!=null){c.translate(p.x,p.y);if(p.rot)c.rotate(p.rot);c.scale(s,s)}
    ART[p.g](c,p,dir);
  }finally{c.restore()}
}
const bodies=()=>[typeof StickObjects!=='undefined'&&StickObjects,typeof StickCreatures!=='undefined'&&StickCreatures].filter(Boolean);
const foreign=style=>!!style.character&&bodies().some(pack=>pack.has(style.character));
// Half width of the drawn body, for blocks and belts that must enclose it.
function girth(style){
  for(const pack of bodies())if(style.character&&pack.has(style.character)){
    try{const m=pack.meta?.(style.character)??{};if(m.w)return min(330,max(100,m.w*(m.size??1)))}catch{ /* unknown size */ }
  }
  return 118;
}
// Same contract as `apply`: the hold stretches, a shorter clip speeds up.
function stage(name,u,p,{duration:length,expression,style={}}={}){
  const c=staged[name],d=length??c.n,rate=min(1,d/c.n),extra=max(0,d-c.n),e=max(0,min(1,u))*d/rate;
  const t=e<=c.hold?e:e<=c.hold+extra?c.hold:e-extra;
  const loop=(from,period,even)=>{
    const span=c.hold-from+extra;let n=max(1,round(span/period));if(even&&n%2)n+=n>1&&span/period<n?-1:1;
    const phase=max(0,min(n,(e-from)/span*n));return {n,phase,on:phase>0&&phase<n};
  };
  const actor={x:0,flip:1,style,pose:p};
  const wide=girth(style),other=foreign(style);
  StickInteractions.apply(name,0,{actor,time:t,extra:{e,loop,wide},clip:{n:c.n,solo:true,run(t,K){
    const q=c.run(t,K),A=q.A,w=pulse(t,0,.24,c.n-.34,c.n-.02);
    if(expression)A.face=[[0,expression,.12]];
    // Objects and creatures move the shoulder with the body layer, so they only
    // know in front and behind. On a body that is all face the far arm goes behind.
    if(other){A.front=(A.front??'')+(A.near??'');A.near='';if(c.back&&wide>125)A.front=A.front.replace('L','')}
    // A sole that changes place is picked up, never dragged.
    const near=[-1,1].map(v=>c.run(max(0,min(c.n,t+v/240)),K).A.feet);
    if(A.feet)A.feet=Object.fromEntries(SIDES.map(([k])=>{
      const f=A.feet[k],v=near.every(Boolean)&&!(f.lift>0)?abs(near[1][k].x-near[0][k].x)*120:0;
      return [k,v>4?{...f,lift:min(34,.16*(v-4))}:f];
    }));
    // Arms grow out of the scene pose and back into it.
    for(const k of ['L','R'])A['len'+k]=1+((A['len'+k]??1)-1)*w;
    return q;
  }}});
  p.gagProps=p.interactionProps;delete p.interactionProps;delete p.interaction;delete p.interactionProgress;
  Object.assign(p,{travel:actor.x,turn:actor.flip,gag:name,gagFrame:min(5,floor(max(0,min(1,u))*6))});
  return p;
}

const acted=Object.freeze(['surpriseJump','jawDrop','freeze','point','beg','laughFall','panicRun','slipFall','facepalm','victoryDance','shrug','tiptoeSneak','sobbing','stompAngry','wave','faint']),names=Object.freeze([...acted,...Object.keys(staged)]);
function clip(name){
  const c=Object.hasOwn(clips,name)?clips[name]:Object.hasOwn(staged,name)?staged[name]:null;
  if(!c)throw RangeError('Unknown gag motion '+name);
  return c;
}
// Natural length in seconds. `distance` is signed towards the facing side.
function duration(name,distance){
  const c=clip(name);
  return name==='panicRun'?panicTime(distance):name==='tiptoeSneak'?sneakTime(distance):c.n;
}
// Mutates and returns the supplied pose. Longer clips keep the speed of the
// hit and recovery and extend the hold; shorter clips are sped up as a whole.
function apply(name,u,p,{duration:length,distance,expression,style}={}){
  const c=clip(name),natural=duration(name,distance),d=length??natural,elapsed=max(0,min(1,u))*d;
  neutral(p);
  if(c.marks)return stage(name,u,p,{duration:length,expression,style});
  let s,t=elapsed;
  if(c.own)s=c.run({elapsed,duration:d,distance});
  else{
    const rate=min(1,d/c.n),extra=max(0,d-c.n),e=elapsed/rate;
    t=e<=c.hold?e:e<=c.hold+extra?c.hold:e-extra;
    const loop=(from,period,even)=>{
      const span=c.hold-from+extra;let n=max(1,round(span/period));if(even&&n%2)n++;
      return {n,phase:max(0,min(n,(e-from)/span*n))};
    };
    s=c.run({t,e,loop,rest:{y:p.hip[1],lean:p.lean,tilt:p.tilt}});
  }
  const w=max(0,min(1,s.w)),face=p.face;s.w=w;
  if(face){
    const goal=StickAct.hasExpression(expression??c.face)?expression??c.face:'surprise';
    const target=StickAct.face(0,[[0,goal,0]]).acting;
    face.acting=target.map((v,i)=>lerp(face.acting[i]??0,v,w));
    if(c.blink)face.blink=lerp(face.blink??0,c.blink,w);
    if(face.look)face.look=mix(face.look,c.look??[.25,.05],w);
    if(face.yaw!=null)face.yaw=lerp(face.yaw,.3,w);
  }
  solve(s,p,t);
  p.gag=name;p.gagWeight=w;p.gagFrame=min(5,Math.floor(max(0,min(1,u))*6));
  return p;
}
const peak=name=>{const c=clip(name);return c.own?c.peak:(c.peak??c.marks[1]+.06)/c.n};
// Staged clips own large props, so the hands must be free. Beats are fractions.
const usesHands=name=>!!clip(name).marks,view=name=>clip(name).view??'front';
const markers=name=>{const c=clip(name);return c.marks?Object.fromEntries(['anticipation','hit','reaction','settle'].map((k,i)=>[k,c.marks[i]/c.n])):{}};
function pose(name,u){const c=clip(name),t=u*(c.n??1),a=c.own?.12:.3,b=c.own?.84:c.hold;return {name,u,frame:min(5,Math.floor(u*6)),phase:t<a?'prepare':t<b?'overreact':'settle'}}
// World space the clip needs around its actor, for fixed cameras. Objects and
// creatures are broader than people, so they get their own measured room.
function extent(name,distance,style={}){
  const c=clip(name);
  if(name==='panicRun'&&distance==null){const {k}=lap(),run=(.5+.36)*RUN.stride*k;return {x:[-480,RUN.stride*RUN.hz*k*(RUN.jump/2+RUN.turn/4)+run+530],top:-1200}}
  if(c.marks)return {x:(foreign(style)?c.wide:c.room).slice(),top:c.top};
  return {x:c.lie?[-1010,370]:[-370,430],top:c.top??-1100};
}
return Object.freeze({names,acted,apply,draw,pose,peak,view,usesHands,markers,duration,extent,travels:name=>!!clip(name).own,sixFrameStrip:name=>Array.from({length:6},(_,i)=>pose(name,i/5))});
})();
