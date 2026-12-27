// Shared comedy clips for two actors, plus a few solo prop gags.
//   {action:'interaction',motion:'pushFall',actor:0,to:1}
// Every clip is authored in seconds as anticipation, impact and reaction. It
// starts and ends on the marks the scene supplied, and any frame can be
// sampled on its own.
//
// Clip space: x runs forward from the actor's mark, 1/1000 of a figure, +Y
// down with the floor at 0. Both actors use their own forward axis, so a
// negative x always means "knocked back". Hands are placed on the body that is
// really drawn (short aunt, tall judge), never on the neutral skeleton.
const StickInteractions=(()=>{
  'use strict';
  const {sin,cos,atan2,hypot,abs,min,max,sign,floor,round,PI}=Math;
  const smooth=u=>{u=max(0,min(1,u));return u*u*(3-2*u)};
  const eases={s:smooth,l:u=>u,i:u=>u*u,o:u=>1-(1-u)**2,b:u=>1+2.6*(u-1)**3+1.6*(u-1)**2};
  const rot=([x,y],r)=>[x*cos(r)-y*sin(r),x*sin(r)+y*cos(r)];
  const mix=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u);
  const ramp=(t,a,b)=>smooth((t-a)/(b-a));
  const pulse=(t,a,b,c,d)=>ramp(t,a,b)-ramp(t,c,d);
  const hop=(t,a,b,h)=>t<=a||t>=b?0:h*4*(t-a)*(b-t)/(b-a)**2;
  const SIDES=[['L',-1],['R',1]],TOE=[52.5,20],HEEL=[-27.5,20],REACH=309;
  // Keys are [time, value, ease into this key].
  function track(t,keys){
    if(t<=keys[0][0])return keys[0][1];
    for(let i=1;i<keys.length;i++){
      const [b,y,e='s']=keys[i],[a,x]=keys[i-1];
      if(t>b)continue;
      const u=eases[e]((t-a)/(b-a));
      return Array.isArray(x)?mix(x,y,u):x+(y-x)*u;
    }
    return keys.at(-1)[1];
  }
  const foot=(x,lift=0,r=0)=>({x,lift,r});
  const stand=(x=0,w=55)=>({L:foot(x-w),R:foot(x+w)});
  // Runs of steps between marks. A foot on the floor never slides.
  function gait(t,phases,x=0){
    const feet=stand(x),out={feet,x,bob:0,going:0};
    for(const {a,b,to,n:count,lift=70} of phases){
      if(t<=a||to===x)continue;
      const from=x,d=to-from,n=max(2,count??round(abs(d)/290)+1);
      if(t>=b){x=to;Object.assign(feet,stand(x));out.x=x;continue}
      const v=(t-a)/(b-a)*n,i=min(n-1,floor(v)),u=v-i,at=j=>from+d*min(1,(j+1)/(n-1));
      for(let j=0;j<=i;j++){
        const k=(j%2===0)===(d>0)?'R':'L',s=k==='R'?55:-55,to=at(j)+s,from=feet[k].x;
        if(j<i){feet[k]=foot(to);continue}
        const w=smooth((u-.06)/.84);
        feet[k]=foot(from+(to-from)*w,lift*sin(PI*w)**.8,.55*sin(PI*w)*(d>0?1:-.4));
      }
      const e=v/n;out.x=from+d*(.65*e+.35*smooth(e));out.bob=16*sin(PI*u);out.going=pulse(e,0,.14,.86,1)*sign(d);
      return out;
    }
    return out;
  }
  // A leaping cartoon run in the actor's own frame. c counts strides.
  function sprint(c,k=1){
    const feet={},PLANT=.28,FRONT=140,L=900;
    for(const [j,s] of SIDES){
      const q=c+(s<0?.5:0),p=q-floor(q);
      if(p<PLANT){feet[j]=foot((FRONT-L*p)*k,0,p>.14?.85*((p-.14)/.14)**1.5:0);continue}
      const v=(p-PLANT)/(1-PLANT);
      feet[j]=foot(k*(FRONT-L*PLANT+L*PLANT*smooth(v)-185*sin(2*PI*v)),190*sin(PI*v)**.7,track(v,[[0,.85],[.2,1.5],[.55,.9],[.88,-.3],[1,0]]));
    }
    const a=(c*2-floor(c*2))/2;
    return {feet,y:-296+(a<PLANT?20*sin(PI*a/PLANT):-hop(a,PLANT,.5,62))};
  }
  // Knocked off the feet from a stand at x0. way=-1 lands on the back, way=1
  // flat on the belly. Gets up over the feet at `up` and stands at `rise`.
  function flop(t,{x0=0,dist=300,way=-1,h=150,land=.42,up=1.1,rise=x0+way*(dist-290),slide=0,h0=-326,apex=-370-h,lean0=.1,kick=1}){
    const x1=x0+way*dist,x2=x1+way*slide,end=up+.62,fwd=-way;
    const x=track(t,[[0,x0],[land,x1,'l'],[land+.4,x2,'o'],[up,x2],[end-.12,rise],[end,rise]]);
    const g=ramp(t,up+.02,up+.36),air=pulse(t,0,land*.55,land*.75,land+.2);
    const feet={};
    for(const [k,s] of SIDES){
      const far=fwd*(k==='R'?282:246),lift=kick*(k==='R'?430:330)*air+(k==='R'?90:40)*hop(t,land+.08,land+.42,1);
      const from=x0+s*55;
      const lx=t<land?from+(x1+far*(1-.25*air)-from)*smooth(t/(land*.8)):x+far*(1-.25*air);
      const landed=x2+far,w=ramp(t,up+(k==='R'?.02:.12),up+(k==='R'?.30:.40));
      feet[k]=foot(t<up?lx:landed+(rise+s*55-landed)*w,t<up?lift:75*sin(PI*w),(way<0?-1.2:1.25)*ramp(t,0,land*.7)*(1-w));
    }
    return {x,feet,lie:pulse(t,land*.3,land,up,up+.34),done:end,
      y:track(t,[[0,h0],[land*.45,apex,'o'],[land,-104,'i'],[land+.1,-104-.42*h,'o'],[land+.21,-106,'i'],[up,-108],[up+.3,-190],[end,-324]]),
      lean:way*track(t,[[0,lean0],[land*.5,1.05,'o'],[land,1.47],[up,1.42],[up+.3,way<0?-.42:.62],[end,0]]),
      tilt:way*track(t,[[0,0],[land*.4,-.4],[land,.18],[land+.12,-.22],[land+.24,.02],[up,.02],[up+.3,0]]),
      stretch:track(t,[[0,1],[land*.5,1.16],[land,.8,'i'],[land+.13,1.07],[land+.25,.97],[up,1],[up+.3,.86],[end,1]])};
  }

  // Lands sitting, legs out, from a hard backward lean.
  function plop(t,{x0,dist,up=.9,foot0,rise}){
    const L=.34,x1=x0-dist,end=up+.55,x=track(t,[[0,x0],[L,x1,'l'],[up,x1],[end,rise]]),feet={},wob=sin(t*9)*pulse(t,L+.1,L+.3,up-.1,up);
    for(const [k,s] of SIDES){
      const from=foot0[s<0?0:1],down=x1+(s<0?235:275),w=ramp(t,up+(s<0?.12:.02),up+(s<0?.42:.30));
      feet[k]=foot(t<up?lerp(from,down,ramp(t,0,L)):lerp(down,rise+s*55,w),t<up?hop(t,0,L+.06,s<0?200:290)+hop(t,L+.06,L+.3,60):70*sin(PI*w),(-.36-.75*ramp(t,0,L))*(1-w));
    }
    return {x,feet,done:end,lie:pulse(t,0,L,up,up+.3),y:track(t,[[0,-240],[L*.5,-300,'o'],[L,-52,'i'],[L+.1,-104,'o'],[L+.2,-54,'i'],[up,-56],[up+.28,-190],[end,-324]]),
      lean:track(t,[[0,-.6],[L*.5,-.9],[L,-.2],[L+.12,-.42],[L+.3,-.16],[up,-.12],[up+.28,.5],[end,.03]])+.14*wob,tilt:track(t,[[0,.3],[L,-.3],[L+.2,.14],[end,0]])+.12*wob,
      stretch:track(t,[[0,1.08],[L,.76,'i'],[L+.12,1.08],[L+.3,.97],[end,1]])};
  }

  // ------------------------------------------------------------ the clips
  // run(t,K) returns channels for A, B and props. K: g gap between the marks,
  // d(sep) how far A must go to stand `sep` away, n clip length.
  // Arms are keys of [upper, fore] angles, 0 hanging, PI/2 forward, PI up, or
  // of functions (me,other)=>world point.
  const HIP=[-.95,1.15],REST={R:[-.15,.3],L:[-.4,-.05]};
  const at=(p,x,y)=>[p[0]+x,p[1]+y];
  const clips={
    slipperThrow:{n:3.7,marks:[.72,1.2,1.72,3.2],run(t,K){
      const shake=pulse(t,.62,.72,.9,.96)*sin(t*62)*.03,hit=1.38,b0=-240;
      const A={x:track(t,[[0,0],[.3,20],[.62,-95],[.96,-105],[1.08,95,'i'],[1.5,75],[2.6,75],[2.95,0]]),
        y:track(t,[[0,-322],[.28,-214],[.62,-318],[.96,-322],[1.08,-262,'i'],[1.4,-296],[2.6,-300],[3,-322]]),
        lean:track(t,[[0,.03],[.28,.95],[.62,-.52,'b'],[.96,-.58],[1.09,.74,'i'],[1.35,.42],[1.7,-.08],[2.6,-.08],[3,.03]])+shake,
        tilt:track(t,[[0,0],[.28,-.25],[.62,.38],[1.09,-.4,'i'],[1.7,.04],[3,0]]),
        stretch:track(t,[[0,1],[.28,.9],[.62,1.12],[.96,1.14],[1.1,.94,'i'],[1.3,1.03],[1.6,1]]),
        feet:{L:foot(-55,0,.55*pulse(t,1.0,1.1,1.45,1.7)),
          R:foot(track(t,[[0,55],[.3,55],[.62,150],[.95,170],[1.08,235,'i'],[2.6,235],[2.92,55]]),track(t,[[.32,0],[.62,330,'o'],[.94,350],[1.08,0,'i'],[2.6,0]])+hop(t,2.6,2.92,70),-.35*pulse(t,.4,.62,.95,1.08))},
        R:[[0,REST.R],[.28,(m)=>[m.hip[0]+m.f*120,-60]],[.62,[-2.35,-3.25],'o'],[.96,[-2.5,-3.5]],[1.03,[2.9,2.4],'l'],[1.1,[1.75,1.6],'l'],[1.3,[.75,.35]],[1.7,HIP],[2.6,HIP],[3,REST.R]],
        L:[[0,REST.L],[.28,[-.6,-.3]],[.62,[1.75,1.75],'o'],[.96,[1.85,1.85]],[1.1,[-1,-1.6]],[1.7,HIP],[2.6,HIP],[3,REST.L]],
        lenR:1.12,size:{R:1.5},front:t<1.02?'':'R',grip:{R:1-.8*pulse(t,1,1.05,1.3,1.5)},
        face:[[0,'furious',.2],[1.5,'laugh',.2],[2.7,'happy',.3]]};
      const f=flop(t-hit,{x0:b0,dist:310,h:140,up:1.12}),back=gait(t,[{a:.62,b:1.02,to:b0,n:3}]),home=gait(t,[{a:hit+f.done,b:3.62,to:0,n:3}],b0-20);
      const B=t<hit?{y:track(t,[[0,-322],[.5,-322],[.68,-300],[1.2,-285]]),lean:track(t,[[0,.03],[.5,.05],[.68,-.2,'b'],[1.2,-.27]]),tilt:-.1,
          x:back.x,feet:back.feet,
          R:[[0,REST.R],[.5,REST.R],[.7,[2.2,3],'b'],[1.2,[2.25+.1*sin(t*40),3.05]],[hit,[1.9,2.6]]],L:[[0,REST.L],[.5,REST.L],[.7,[1.9,2.7],'b'],[1.2,[1.95-.1*sin(t*40),2.75]],[hit,[1.6,2.2]]],
          face:[[0,'calm',.1],[.52,'panic',.12]]}
        :t>=hit+f.done?{...home,y:-322-home.bob,face:[[0,'sad',.01]]}
        :{...f,head:track(t,[[hit,[.66,1.2]],[hit+.13,[1.16,.9]],[hit+.3,[1,1]]]),shift:[track(t,[[hit,-60],[hit+.25,0]]),0],
          R:[[hit,[1.9,2.6]],[hit+.2,[2.6,2.9]],[hit+.45,[2.75,2.9]],[2.4,[2.6,2.8]],[2.8,[.5,1.1]],[3.2,REST.R]],L:[[hit,[1.6,2.2]],[hit+.2,[-2.4,-2.6]],[hit+.45,[-2.3,-2.1]],[2.4,[-2.3,-2.1]],[3.2,REST.L]],
          face:[[0,'shock',.01],[hit+.45,'dizzy',.12],[2.9,'sad',.2]]};
      return {A,B,props(P){
        const from=P.A.hand.R,v=320*K.B.torso+K.B.head,to=[P.B0.head[0]-K.dir*(b0+165-.27*v),P.B0.head[1]+37*K.B.leg+.04*v],free=[K.x(330),P.A0.head[1]+60],out=[];
        const a=t<1.03?K.dir*(track(t,[[0,0],[.28,.4],[.62,-1.9],[1.03,.6,'i']])):0;
        const rest=[K.x(K.g+20),-26];
        let p=from,ang=a;
        if(t>=1.03&&t<hit){const u=(t-1.03)/(hit-1.03);p=mix(free,to,u);p[1]-=180*u*(1-u);ang=K.dir*(.6+13*u);
          out.push({fx:'speedLines',x:p[0]-K.dir*150,y:p[1]+20,dir:K.dir>0?0:PI,s:3,len:95,count:6,t})}
        if(t>=hit){const u=min(1,(t-hit)/.62);p=mix(to,rest,u);p[1]-=(620*4*u*(1-u));ang=K.dir*(13.6-13.6*u);if(u>=1){p=rest;ang=0}}
        if(t>.2)out.push({art:'slipper',x:p[0],y:p[1],rot:ang,s:track(t,[[.2,.6],[.32,1.5,'b'],[3.5,1.5],[3.7,.01]]),flip:K.dir,front:true});
        out.push(...bang(t,hit,to,3.9),...birds(t,hit+.5,2.6,P.B.head),...puffs(t,hit+.42,[P.B.hip[0],-20],2.6));
        return out;
      }};
    }},
    slapBonk:{n:2.95,marks:[.72,.98,1.25,2.6],run(t,K){
      const go=K.d(650),hit=.98,g=gait(t,[{a:.05,b:.45,to:go},{a:2.3,b:2.8,to:0}]),w=ramp(t,.4,.7),swing=ramp(t,.9,1.03);
      const A={x:g.x-70*pulse(t,.42,.7,.88,.98)+75*pulse(t,.9,1,1.3,1.6),y:track(t,[[0,-322],[.42,-316],[.7,-262],[.88,-256],[1,-306,'i'],[1.5,-318]])-g.bob,
        lean:track(t,[[0,.03],[.12,.3],[.42,.12],[.7,-.44,'b'],[.88,-.5],[1.0,.26,'i'],[1.35,.2],[1.6,-.1],[2.2,-.1],[2.4,.12],[2.95,.03]]),
        tilt:track(t,[[0,0],[.7,.3],[1,-.3,'i'],[1.6,.04]]),stretch:track(t,[[0,1],[.7,.93],[.9,.92],[1,1.12,'i'],[1.4,1]]),feet:g.feet,
        R:[[0,REST.R],[.35,[-.6,.2]],[.7,[-1.9,-2.7],'o'],[.89,[-2.05,-3.0]],[.95,(m,o)=>at(o.head,-o.f*60,-215),'l'],[hit,(m,o)=>at(o.head,o.f*170,0),'l'],[1.08,(m,o)=>[m.head[0]+m.f*330,m.head[1]+230],'l'],[1.2,[.9,1.5]],[1.6,[.3,1.9]],[2.2,[.3,1.9]],[2.6,REST.R]],
        L:[[0,REST.L],[.7,[1.2,1.5]],[.9,[1.3,1.6]],[1.05,[-1.3,-1.8]],[1.6,HIP],[2.2,HIP],[2.7,REST.L]],
        lenR:1.2,size:{R:1.2+1.9*pulse(t,.45,.72,1.15,1.5)},grip:{R:1-pulse(t,.4,.6,1.4,1.7)},front:t>.92&&t<1.5?'R':'',
        face:[[0,'really',.15],[.5,'furious',.15],[1.4,'proud',.25]]};
      // The blow spins the victim like a top.
      const s=t-hit,spin=s>0&&s<.62,q=gait(t,[{a:1.55,b:1.85,to:-330,n:2},{a:2.3,b:2.8,to:0}],s<0?0:-260);
      const B=s<0?{lean:-.02,tilt:.05,face:[[0,'calm',.1],[.75,'surprised',.12]],y:-322}
        :{x:spin?track(s,[[0,0],[.62,-260]]):q.x+18*sin(t*8)*pulse(t,1.6,1.7,2.2,2.3),y:-318-hop(s,0,.36,130)-hop(s,.36,.62,40)-q.bob,turn:spin&&cos(2*PI*s/.25)<0?-1:1,
          lean:track(s,[[0,0],[.06,-.62,'o'],[.3,-.35],[.62,-.42],[.8,-.15],[1.3,.1],[1.9,.03]])+.12*sin(t*8)*pulse(t,1.6,1.7,2.15,2.3),
          tilt:track(s,[[0,0],[.06,-.75,'o'],[.35,.3],[.62,-.3],[.9,.12],[1.8,0]]),
          stretch:track(s,[[0,1],[.06,.86],[.2,1.14],[.62,.9],[.8,1]]),head:track(s,[[0,[.6,1.25]],[.09,[1.22,.84]],[.26,[1,1]]]),shift:[track(s,[[0,-120],[.2,0]]),0],
          feet:spin?{L:foot(-260*s/.62-40,hop(s,0,.36,130)),R:foot(-260*s/.62+150*sin(PI*s/.62),60+190*sin(PI*s/.62)*1,.4)}:q.feet,
          R:[[hit,REST.R],[hit+.1,[1.9,1.8],'l'],[hit+.6,[1.6,1.7]],[1.8,m=>m.face(150,60)],[2.3,m=>m.face(150,60)],[2.7,REST.R]],L:[[hit,REST.L],[hit+.1,[-1.9,-1.8],'l'],[hit+.6,[-1.6,-1.7]],[1.8,[-.9,-.5]],[2.7,REST.L]],
          front:s>.7?'R':'',size:{R:1.35},grip:{R:.3},face:[[0,'shock',.01],[1.6,'dizzy',.05],[2.0,'crying',.15]]};
      if(spin&&s<.62&&B.feet.R.lift)B.feet.R.lift*=smooth(s/.1)*smooth((.62-s)/.12);
      return {A,B,props:P=>[
        ...(t>.9&&t<1.16?[{art:'swoosh',x:K.x(go+60),y:P.A.shoulder[1]-40,r:430,a0:-2.5,a1:-2.5+2.9*ramp(t,.9,1.05),flip:K.dir,alpha:1-ramp(t,1.03,1.16),front:true}]:[]),
        ...bang(t,hit,at(P.B0.head,-K.dir*95,20),3.2),...(spin&&s>.08?[{art:'whirl',x:P.B.hip[0],y:P.B.hip[1]-120,t,front:true}]:[]),
        ...birds(t,1.6,2.35,P.B.head)]};
    }},
    pushFall:{n:3.5,marks:[.68,.92,1.4,3.1],run(t,K){
      const go=K.d(690),hit=.92,g=gait(t,[{a:.04,b:.42,to:go},{a:2.75,b:3.3,to:0}]);
      const lunge=pulse(t,.84,.93,1.45,1.75);
      const A={x:g.x-80*pulse(t,.4,.66,.82,.9)+170*lunge,y:track(t,[[0,-322],[.42,-312],[.68,-222],[.84,-214],[.93,-268,'i'],[1.3,-276],[1.8,-322]])-g.bob,
        lean:track(t,[[0,.03],[.12,.32],[.42,.1],[.68,-.36,'b'],[.84,-.4],[.93,.60,'i'],[1.3,.54],[1.8,-.12],[2.65,-.12],[2.9,.12],[3.5,.03]]),
        tilt:track(t,[[0,0],[.68,.3],[.93,-.42,'i'],[1.3,-.36],[1.8,.05],[3.5,0]]),stretch:track(t,[[0,1],[.68,.86],[.84,.84],[.93,1.2,'i'],[1.3,1.08],[1.8,1]]),
        feet:t<2.6&&t>.42?{L:foot(go-55,0,.7*lunge),R:foot(go+55+track(t,[[.8,0],[.93,230,'l'],[1.45,230],[1.75,0]]),hop(t,.8,.93,70)+hop(t,1.45,1.75,60))}:g.feet,
        R:[[0,REST.R],[.4,[.3,1.4]],[.68,[-.95,1.9]],[.84,[-1.05,2]],[.93,m=>at(m.shoulder,m.f*335,16),'i'],[1.35,m=>at(m.shoulder,m.f*325,20)],[1.8,[.7,1.7+.5*sin(t*22)]],[2.5,[.7,1.7+.5*sin(t*22)]],[2.9,REST.R]],
        L:[[0,REST.L],[.4,[.2,1.3]],[.68,[-1.1,1.8]],[.84,[-1.2,1.9]],[.93,m=>at(m.shoulder,m.f*330,66),'i'],[1.35,m=>at(m.shoulder,m.f*320,70)],[1.8,[.6,1.9-.5*sin(t*22)]],[2.5,[.6,1.9-.5*sin(t*22)]],[2.9,REST.L]],
        lenR:1.3,lenL:1.3,size:{R:1.5,L:1.5},grip:{R:.1,L:.1},face:[[0,'sly',.15],[.5,'effort',.12],[1.4,'evil',.2],[2.9,'happy',.3]]};
      const f=flop(t-hit,{dist:620,h:330,land:.5,slide:110,up:1.38}),q=gait(t,[{a:2.94,b:3.42,to:0}],-330);
      const B=t<hit?{lean:track(t,[[0,.03],[.6,.03],[.85,-.05]]),y:-322,face:[[0,'happy',.1],[.7,'surprised',.1]]}
        :t<hit+f.done?{...f,face:[[0,'shock',.01],[hit+.55,'dizzy',.1],[2.6,'sad',.2]],
          R:[[hit,[1.4,1.4]],[hit+.12,[2.1,1.9],'l'],[hit+.5,[2.9,2.7]],[2.3,[2.7,2.6]],[2.9,REST.R]],L:[[hit,[1.2,1.2]],[hit+.12,[1.9,1.6],'l'],[hit+.5,[-2.5,-2.2]],[2.3,[-2.4,-2.2]],[2.9,REST.L]]}
        :{...q,y:-322-q.bob,lean:.1,face:[[0,'sad',.01]]};
      return {A,B,props:P=>[...bang(t,hit,at(P.B0.chest,-K.dir*110,0),4.4),
        ...(t>hit&&t<hit+.42?[{fx:'speedLines',x:P.B.chest[0]-K.dir*190,y:P.B.chest[1],dir:K.dir>0?0:PI,s:4.2,len:110,count:8,t}]:[]),
        ...puffs(t,hit+.48,[P.B.hip[0],-20],4),...puffs(t,hit+.66,[P.B.hip[0]-K.dir*180,-14],3),...birds(t,hit+.75,2.45,P.B.head)]};
    }},
    chase:{n:3.7,marks:[.62,1.3,2.35,3.3],run(t,K){
      // Both race round one flat ring whose near edge passes through the two
      // marks, so the victim bolts away first. The pursuer never catches up.
      const u=track(t,[[.24,0],[.7,.09,'i'],[3.05,.93,'l'],[3.5,1,'o']]),R=max(620,K.g*.62),open=Math.acos(K.g/2/R),near=sin(open),apart=PI-2*open;
      const lag=lerp(apart,min(apart,1.12),pulse(u,0,.2,.8,1)),thB=2*PI*u-open,on=pulse(t,.18,.34,3.38,3.56),c=t*2.05;
      const ring=(th,own)=>{
        const f=-sin(th),s=K.g/2+R*cos(th),run=sprint(c+(own?0:.31),.86),far=max(0,near-f)/(1+near);
        const fwd=own?s:K.g-s,going=(f>=0?1:-1)*(own?1:-1);
        return {x:fwd,turn:on>.5?going:1,oy:-250*far,scale:1-.28*far,z:-far+(own?.01:0),y:-322+(run.y+322)*on,local:true,
          feet:mapFeet(run.feet,(p,s)=>foot(p.x*on+s*55*(1-on),p.lift*on,p.r*on))};
      };
      const A={...ring(thB-lag,true),lean:.03+.42*on,tilt:-.28*on,stretch:1+.05*sin(t*26)*on,
        R:[[0,REST.R],[.24,[-.6,.8]],[.42,[2.55,3.2],'b'],[3.3,[2.55+.34*sin(t*17),3.2+.5*sin(t*17)]],[3.7,REST.R]],
        L:[[0,REST.L],[.42,[1.75,1.75]],[3.3,[1.7+.12*sin(t*13),1.7]],[3.7,REST.L]],lenL:1.15,lenR:1.15,front:'R',size:{R:1.3,L:1.4},grip:{R:1,L:.1},
        face:[[0,'furious',.15],[3.35,'tired',.2]]};
      const B={...ring(thB,false),lean:.03+.30*on,tilt:-.22*on,stretch:1+.06*sin(t*26+1)*on,
        R:[[0,REST.R],[.2,[2.0,2.4],'b'],[.4,[1.95+.4*sin(t*23),2.3+.5*sin(t*23)]],[3.3,[1.95+.4*sin(t*23),2.3+.5*sin(t*23)]],[3.7,REST.R]],
        L:[[0,REST.L],[.2,[-2.0,-2.4],'b'],[.4,[-1.9+.4*sin(t*23+2),-2.4]],[3.3,[-1.9+.4*sin(t*23+2),-2.4]],[3.7,REST.L]],lenL:1.3,lenR:1.3,front:'R',size:{R:1.4,L:1.4},grip:{R:.1,L:.1},
        face:[[0,'calm',.02],[.14,'panic',.1],[3.4,'tired',.2]]};
      return {A,B,props(P){
        const out=[];
        for(const [k,p] of [['A',P.A],['B',P.B]])if(on>.5){
          out.push({fx:'speedLines',x:p.chest[0]-p.f*170,y:p.chest[1],dir:p.f>0?0:PI,s:2.7*p.scale,len:100,count:5,t,alpha:.75});
          for(const j of [0,1]){const life=((t*3.4+j/2+(k==='A'?0:.3))%1);out.push({art:'puff',x:p.hip[0]-p.f*(130+260*life),y:p.oy-24-46*life,r:(34+34*life)*p.scale,seed:j+3,alpha:1-life})}
        }
        const sw=P.A.f*(.35+.5*sin(t*17))*on,up=250*P.A.scale;
        out.push({item:'broom',center:at(P.A.hand.R,up*sin(sw),-up*cos(sw)),angle:PI+sw,s:3.1*P.A.scale*pop(t,.12,3.7),flip:P.A.f,front:P.A.z>=P.B.z,z:1});
        return out;
      }};
    }},
    hug:{n:3.3,marks:[.4,.78,1.3,2.9],run(t,K){
      const D=K.g-300,m=D/2,g=gait(t,[{a:.12,b:.74,to:m,lift:110},{a:2.6,b:3.12,to:0}]),lift=pulse(t,.78,1.02,2.25,2.45),sway=lift*sin((t-.8)*6.5),sq=pulse(t,.74,.8,.86,1);
      const wide=pulse(t,.05,.28,.66,.8);
      const A={x:g.x+14*sway,y:track(t,[[0,-322],[.78,-318],[.86,-268,'o'],[1.05,-306],[2.3,-306],[2.6,-322]])-g.bob,z:1,
        lean:track(t,[[0,.03],[.25,.16],[.7,.2],[.8,.04],[1.05,-.2],[2.3,-.2],[2.6,.03]])+.09*sway,tilt:track(t,[[0,0],[.78,-.1],[1,.16],[2.3,.16],[2.6,0]])-.05*sway,
        stretch:1-.14*sq+.03*sin(t*13)*lift,feet:t>.74&&t<2.6?{L:foot(m-105,60*max(0,sway)),R:foot(m+75,60*max(0,-sway))}:g.feet,
        R:[[0,REST.R],[.28,[1.95,1.8],'b'],[.66,[1.95,1.8]],[.84,(m,o)=>at(o.chest,-o.f*95,45)],[2.3,(m,o)=>at(o.chest,-o.f*95,45)],[2.6,[.8,1.3]],[3.1,REST.R]],
        L:[[0,REST.L],[.28,[-1.95,-1.8],'b'],[.66,[-1.9,-1.75]],[.84,(m,o)=>at(o.chest,-o.f*85,-55)],[2.3,(m,o)=>at(o.chest,-o.f*85,-55)],[2.6,[.4,.9]],[3.1,REST.L]],
        lenR:1.2,lenL:1.2,size:{R:1.35,L:1.35},grip:{R:.1,L:.1},face:[[0,'excitement',.12],[.82,'laugh',.1],[1.0,'smitten',.2],[2.6,'happy',.3]]};
      const B={x:g.x-14*sway,y:track(t,[[0,-322],[.76,-318],[1.02,-470/K.B.leg],[2.25,-470/K.B.leg],[2.45,-286],[2.6,-322]])-g.bob+24*abs(sway),z:0,
        lean:track(t,[[0,.03],[.25,.16],[.7,.24],[1.02,.2],[2.25,.2],[2.6,.03]])-.09*sway,tilt:track(t,[[0,0],[.78,-.12],[1,.12],[2.3,.12],[2.6,0]])-.05*sway,
        stretch:1-.12*sq+.05*lift,feet:t>.74&&t<2.6?mapFeet(stand(m),(p,s)=>foot(p.x-lift*(s>0?210:130)+30*sway,lift*(s>0?235:170)/K.B.leg+18*sway*s,lift*1.1)):g.feet,
        R:[[0,REST.R],[.28,[1.95,1.8],'b'],[.66,[1.95,1.8]],[.84,(m,o)=>at(o.shoulder,-o.f*150,-10)],[2.3,(m,o)=>at(o.shoulder,-o.f*150,-10)],[2.6,[.8,1.3]],[3.1,REST.R]],
        L:[[0,REST.L],[.28,[-1.95,-1.8],'b'],[.66,[-1.9,-1.75]],[.84,(m,o)=>at(o.shoulder,-o.f*130,60)],[2.3,(m,o)=>at(o.shoulder,-o.f*130,60)],[2.6,[.4,.9]],[3.1,REST.L]],
        lenR:1.15,lenL:1.15,size:{R:1.35,L:1.35},grip:{R:.1,L:.1},face:[[0,'surprised',.1],[.3,'excitement',.12],[.86,'laugh',.12],[2.6,'happy',.3]]};
      return {A,B,props:P=>{
        const out=[],c=[(P.A.head[0]+P.B.head[0])/2,min(P.A.head[1],P.B.head[1])];
        if(t>.76&&t<.98)out.push({art:'ring',x:c[0],y:P.A.chest[1]-60,r:120+900*(t-.76),alpha:1-(t-.76)/.22});
        for(let i=0;i<6;i++){const a=.82+i*.23,u=(t-a)/.95;if(u>0&&u<1)out.push({fx:'heart',x:c[0]+(i%2?1:-1)*(130+60*(i%3))+30*sin(u*6+i),y:c[1]-150-330*u,size:64+13*(i%3),s:1.3*ramp(u,0,.18),alpha:1-ramp(u,.7,1),t,front:true})}
        return out;
      }};
    }},
    handshake:{n:3.2,marks:[.5,.92,1.28,2.8],run(t,K){
      const m=K.g/2, meet=gait(t,[{a:.08,b:.82,to:m,lift:70}]), ax=track(t,[[0,0],[.82,m-28],[2.48,m-28],[3.2,0]]), bx=track(t,[[0,0],[.82,m+28-K.g],[2.48,m+28-K.g],[3.2,0]]), shake=pulse(t,.98,1.08,2.32,2.52), bob=sin((t-1.1)*34)*shake;
      const A={x:ax,y:-322-meet.bob,lean:.03-.08*shake,tilt:-.04*shake,stretch:1,feet:stand(ax),
        R:[[0,REST.R],[.35,m=>m.face(220,-35),'b'],[.82,m=>at(m.chest,-m.f*110,15)],[2.48,m=>at(m.chest,-m.f*110,15)],[2.85,REST.R]],L:[[0,REST.L],[2.85,REST.L]],
        front:'R',size:{R:1.25,L:1.25},grip:{R:.35,L:.1},face:[[0,'calm',.1],[.76,'happy',.12],[1.0,'smug',.12],[2.6,'happy',.2]]};
      const B={x:bx,y:-322-meet.bob,lean:.03+.08*shake,tilt:.04*shake,stretch:1,feet:stand(bx),
        R:[[0,REST.R],[.35,m=>m.face(220,-35),'b'],[.82,m=>at(m.chest,-m.f*110,15)],[2.48,m=>at(m.chest,-m.f*110,15)],[2.85,REST.R]],L:[[0,REST.L],[2.85,REST.L]],
        front:'R',size:{R:1.25,L:1.25},grip:{R:.35,L:.1},face:[[0,'calm',.1],[.76,'happy',.12],[1.0,'proud',.12],[2.6,'happy',.2]]};
      return {A,B,props:P=>{const a=P.A.hand.R,b=P.B.hand.R;return t>.82&&t<2.55?[{art:'ring',x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,r:40+25*shake,alpha:.7,front:true}]:[]}};
    }},
    highFiveMiss:{n:3.4,marks:[.5,.8,1.35,3.05],run(t,K){
      const go=K.d(690),hit=.86,land=K.g-590,g=gait(t,[{a:.02,b:.44,to:go}]);
      const f=flop(t-hit,{x0:go+40,dist:land-go-40,way:1,h:110,h0:-420,lean0:.3,land:.36,up:1.35,rise:land-290}),q=gait(t,[{a:2.86,b:3.3,to:0}],land-290);
      const face=[[0,'excitement',.12],[hit,'surprised',.06],[hit+.34,'pain',.05],[hit+.7,'dizzy',.1],[2.5,'really',.2]];
      const A=t<hit?{x:g.x+track(t,[[.44,0],[.6,-40],[hit,40,'i']]),y:track(t,[[0,-322],[.44,-318],[.6,-226],[.74,-350,'o'],[hit,-420]])-g.bob,
          lean:track(t,[[0,.03],[.15,.22],[.44,.08],[.6,-.32],[hit,.3,'i']]),tilt:track(t,[[0,0],[.6,.1],[hit,-.1]]),stretch:track(t,[[0,1],[.44,1],[.6,.84],[.78,1.18]]),
          feet:t<.44?g.feet:{L:foot(go-55-track(t,[[.62,0],[hit,120]]),track(t,[[.62,0],[hit,150]]),track(t,[[.62,0],[hit,1.1]])),R:foot(go+55+track(t,[[.62,0],[hit,30]]),track(t,[[.62,0],[hit,190]]),.4*ramp(t,.62,hit))},
          R:[[0,REST.R],[.25,m=>m.face(150,-270),'b'],[.44,m=>m.face(150,-270)],[.6,[-2.4,-3.2]],[.72,[-2.7,-3.3]],[.8,[3,2.9],'l'],[hit,[2.2,2.0],'l']],L:[[0,REST.L],[.6,[1.1,1.4]],[hit,[-1.4,-1.2]]],
          lenR:1.25,front:'R',size:{R:2.1,L:1.2},grip:{R:0,L:.2},face}
        :t<hit+f.done?{...f,R:[[hit,[2.2,2.0]],[hit+.14,[.9,.5],'l'],[hit+.36,[2.8,2.9]],[2.2,[2.8,2.9]],[2.8,REST.R]],L:[[hit,[-1.4,-1.2]],[hit+.36,[2.5,2.7]],[2.2,[2.5,2.7]],[2.8,REST.L]],size:{R:1.4,L:1.3},grip:{R:0,L:0},head:track(t,[[hit+.3,[1,1]],[hit+.38,[1.2,.78],'o'],[hit+.6,[1,1]]]),face}
        :{...q,y:-322-q.bob,face};
      // The partner lifts the hand, then smooths the hair instead.
      const b=gait(t,[{a:.1,b:.36,to:40,n:2},{a:.74,b:1.02,to:-190,n:2},{a:2.7,b:3.2,to:0}]),ha=pulse(t,1.35,1.5,2.5,2.7);
      const B={x:b.x,feet:b.feet,y:-318-b.bob+20*ha*abs(sin(t*11)),lean:track(t,[[0,.03],[.3,.12],[.72,.12],[.95,-.34,'b'],[1.25,-.26],[1.5,.32],[2.5,.32],[2.9,.03]]),
        tilt:track(t,[[0,0],[.95,-.12],[1.5,-.2],[2.5,-.1],[2.9,0]])+.05*ha*sin(t*22),stretch:1-.06*ha*abs(sin(t*11)),
        R:[[0,REST.R],[.3,m=>m.face(190,-250),'b'],[.76,m=>m.face(190,-250)],[.96,m=>m.face(-60,-190),'o'],[1.3,m=>m.face(-150,-90)],[1.55,[1.2,1.1]],[2.5,[1.2+.08*sin(t*22),1.1]],[3,REST.R]],
        L:[[0,REST.L],[.96,HIP],[1.4,HIP],[1.6,m=>at(m.belly,m.f*70,0)],[2.5,m=>at(m.belly,m.f*70,0)],[3,REST.L]],
        lenR:1.2,front:t>.2&&t<1.45?'R':'',size:{R:1.3+.8*pulse(t,.1,.3,.8,.95)},grip:{R:t<1.45?.1:.9},point:{R:ha},face:[[0,'happy',.1],[.8,'sly',.1],[1.4,'laugh',.12],[2.8,'happy',.2]]};
      return {A,B,props:P=>[
        ...(t>.74&&t<1.1?[{art:'swoosh',x:K.x(go+60),y:-650,r:470,a0:-2.2,a1:-2.2+2.8*ramp(t,.74,.93),flip:K.dir,alpha:1-ramp(t,.94,1.1),front:true}]:[]),
        ...bang(t,hit+.36,at(P.A.head,K.dir*150,20),3.2),...puffs(t,hit+.36,[P.A.chest[0],-16],3.6),...birds(t,hit+.75,2.2,at(P.A.head,0,-40))]};
    }},
    dragArm:{n:3.9,marks:[.62,1.32,1.7,3.4],run(t,K){
      const near=K.d(430),out=-190,catchUp=near-190,S=900;
      // Grab, heave against a braced victim, then haul the belly-flopped body.
      const path=track(t,[[.62,near],[.8,near-70],[1.28,near-130],[1.5,catchUp,'i'],[2.75,out,'l']]);
      const g=gait(t,[{a:.04,b:.46,to:near}]),back=gait(t,[{a:3.1,b:3.6,to:0}],out),pull=pulse(t,.66,.8,2.7,2.95),c=(t-1.35)*2.1;
      const trudge=t>.62&&t<2.8,tr=sin(t*55)*.02*pulse(t,.75,.85,1.25,1.32);
      const A={x:t<.62?g.x:trudge?path:t<3.1?out:back.x,turn:t>.56&&t<3.02?-1:1,y:track(t,[[0,-322],[.46,-318],[.8,-268],[1.3,-262],[1.5,-296],[2.7,-292],[3.05,-322]])-g.bob-back.bob-(trudge&&t>1.4?16*abs(sin(c*2*PI)):0),
        lean:track(t,[[0,.03],[.15,.3],[.46,.12],[.56,.05],[.82,.74],[1.3,.84],[1.45,.4],[1.6,.56],[2.7,.56],[3,.03]])+tr,tilt:track(t,[[0,0],[.56,0],[.82,-.4],[2.7,-.34],[3,0]]),
        stretch:track(t,[[0,1],[.8,1.08],[1.3,1.14],[1.45,1],[3,1]]),
        ...(trudge?{local:true,feet:t<1.38?{L:foot(-150-20*sin(t*24),0,.6),R:foot(120+50*sin(t*24),26*max(0,cos(t*24)),0)}:tread(c)}:{feet:t<=.62?g.feet:t<3.1?stand(out):back.feet}),
        R:[[0,REST.R],[.3,[1.1,1.3]],[.52,(m,o)=>at(o.chest,-o.f*0+o.f*230,30)],[.66,[-1.2,-1.25]],[1.3,[-1.1,-1.15]],[2.75,[-1.1,-1.15]],[3.1,REST.R]],
        L:[[0,REST.L],[.56,[.6,1.2]],[.8,[1.3,2.1]],[1.4,[1.1+.5*sin(t*13),1.9]],[2.7,[1.1+.5*sin(t*13),1.9]],[3.1,REST.L]],
        lenR:track(t,[[.5,1.1],[.8,1.35],[1.3,1.55],[1.5,1.25],[2.8,1.2],[3,1]]),size:{R:1.35},grip:{R:1},face:[[0,'furious',.15],[.66,'effort',.12],[1.5,'angry',.2],[2.9,'relief',.2]]};
      const lieX=K.g-(path+S),f=t-1.32,rise=K.g-(out+S),u=t-2.85,home=gait(t,[{a:3.4,b:3.84,to:0,n:3}],rise-280);
      const wig=sin(t*21),dragging=t<2.85;
      const B=t<1.32?{x:track(t,[[.5,0],[.8,-70],[1.3,-120]]),y:track(t,[[0,-322],[.5,-322],[.8,-268],[1.32,-250]]),lean:track(t,[[0,.03],[.45,.03],[.8,-.52],[1.28,-.62],[1.32,-.5]])-tr,tilt:track(t,[[0,0],[.5,0],[.8,.2]]),
          feet:{L:foot(track(t,[[.55,-55],[.75,40]]),hop(t,.55,.75,50),-.35*ramp(t,.6,.8)),R:foot(track(t,[[.5,55],[.7,190],[.8,190],[1.3,240]]),hop(t,.5,.7,60),-.4*ramp(t,.6,.8))},
          R:[[0,REST.R],[.4,REST.R],[.52,(m,o)=>o.hand.R],[1.4,(m,o)=>o.hand.R]],L:[[0,REST.L],[.6,[-1,-1.4]],[1,[-1.8+.4*wig,-2.2]],[1.32,[-1.8+.4*wig,-2.2]]],lenR:1.1,size:{R:1.35},
          face:[[0,'calm',.05],[.42,'surprised',.08],[.75,'scared',.12]]}
        :dragging?{x:track(f,[[0,-120],[.26,K.g-(track(1.58,[[1.5,catchUp],[2.75,out,'l']])+S)],[.27,0]])*(f<.26?1:0)+(f>=.26?lieX:0),y:track(f,[[0,-250],[.12,-360,'o'],[.28,-104,'i'],[.36,-140],[.46,-104]]),
          lean:track(f,[[0,-.5],[.14,.9],[.28,1.45]]),tilt:track(f,[[0,.2],[.28,-.62],[1.5,-.55]]),lie:ramp(f,.1,.28),local:true,
          feet:{L:foot(track(f,[[0,120],[.28,-270]]),track(f,[[0,0],[.14,190],[.28,20]])+max(0,90*wig)*ramp(f,.3,.5),track(f,[[0,-.3],[.28,1.25]])),R:foot(track(f,[[0,300],[.28,-285]]),track(f,[[0,0],[.14,230],[.28,20]])+max(0,-90*wig)*ramp(f,.3,.5),track(f,[[0,-.4],[.28,1.25]]))},
          R:[[1.32,(m,o)=>o.hand.R],[3,(m,o)=>o.hand.R]],L:[[1.32,[-1.8,-2.2]],[1.6,m=>[m.shoulder[0]+m.f*120,-34]],[2.9,m=>[m.shoulder[0]+m.f*120,-34]]],near:'L',size:{R:1.35,L:1.3},grip:{L:0},face:[[0,'shock',.01],[1.65,'sobbing',.12]]}
        :t<3.4?(()=>{const e=u/.55,ff=flop(1.1+.62*e,{x0:0,dist:290,way:1,up:1.1,rise:0});return {...ff,x:rise+(ff.x-290),feet:mapFeet(ff.feet,p=>foot(p.x-290+rise,p.lift,p.r)),
          R:[[2.85,[2.9,2.8]],[3.2,[.8,1.4]],[3.4,REST.R]],L:[[2.85,[2.2,2.4]],[3.4,REST.L]],face:[[0,'sobbing',.01],[3.1,'tired',.2]]}})()
        :{...home,y:-322-home.bob,face:[[0,'tired',.01]]};
      return {A,B,props:P=>[
        ...(t>.7&&t<1.34?[{art:'strain',x:P.A.head[0],y:P.A.head[1]-215,t,front:true},{art:'strain',x:P.B.head[0],y:P.B.head[1]-215,t:t+.2,front:true}]:[]),
        ...(t>1.62&&t<2.8?[0,1,2].map(i=>({art:'scratch',x:P.B.shoulder[0]-K.dir*110,x2:P.B.shoulder[0]+K.dir*track(t,[[1.62,0],[2.4,520]]),y:-24+i*13})):[]),
        ...(t>1.5&&t<2.85?[0,1,2].map(i=>{const l=(t*2.6+i/3)%1;return {art:'puff',x:P.B.hip[0]+K.dir*(120+260*l),y:-30-50*l,r:44+46*l,seed:i+5,alpha:1-l}}):[]),
        ...puffs(t,1.6,[P.B.belly[0],-18],3.2)]};
    }},
    carryBack:{n:4,marks:[.6,1.0,2.35,3.6],run(t,K){
      const m=(K.g-380)/2,far=m-330,fall=2.3,g=gait(t,[{a:.04,b:.5,to:m}]),w=gait(t,[{a:1.12,b:2.25,to:far,n:6,lift:46}],m),load=ramp(t,.98,1.06)*(1-ramp(t,fall,fall+.1));
      const ff=flop(t-fall,{x0:0,dist:200,way:1,h:20,apex:-215,h0:-246,lean0:.7,kick:.2,land:.24,up:.72,rise:-90}),home=gait(t,[{a:3.66,b:3.96,to:0,n:3}],far+90),wob=sin(t*9)*load;
      const mirror=q=>({...q,x:far-q.x,feet:mapFeet(q.feet,p=>foot(far-p.x,p.lift,p.r))});
      const A=t<fall?{x:t<1.1?g.x:w.x-10*wob,turn:t>.46?-1:1,feet:t<1.1?g.feet:w.feet,y:track(t,[[0,-322],[.5,-316],[.72,-212],[.96,-206],[1.05,-168,'i'],[1.25,-268],[2.2,-246]])-g.bob+(t>1.1?-w.bob:0),
          lean:track(t,[[0,.03],[.2,.2],[.46,.05],[.72,.62],[.96,.62],[1.05,.8,'i'],[1.25,.44],[2.2,.56],[fall,.7]])+.09*wob,tilt:track(t,[[0,0],[.72,-.34],[1.05,-.1,'i'],[1.25,-.3],[2.2,-.3]]),
          stretch:track(t,[[0,1],[.96,.95],[1.05,.74,'i'],[1.25,.93],[2.2,.86]]),R:[[0,REST.R],[.5,[-.5,-.3]],[.72,[-.75,-1.1]],[.96,[-.75,-1.1]],[1.08,(m,o)=>at(o.knee,0,30)],[fall,(m,o)=>at(o.knee,0,30)]],L:[[0,REST.L],[.72,[-.6,-1]],[1.08,(m,o)=>at(o.knee,-m.f*20,30)],[fall,(m,o)=>at(o.knee,-m.f*20,30)]],
          size:{R:1.3},face:[[0,'happy',.1],[.9,'happy',.1],[1.0,'shock',.03],[1.25,'effort',.12],[2.1,'panic',.1]]}
        :t<fall+ff.done?{...mirror(ff),turn:-1,R:[[fall,[1,1.2]],[fall+.24,[2.8,2.9]],[3,[2.8,2.9]],[3.6,REST.R]],L:[[fall,[1,1.2]],[fall+.24,[2.4,2.6]],[3,[2.4,2.6]],[3.6,REST.L]],head:track(t,[[fall+.2,[1,1]],[fall+.28,[1.2,.8],'o'],[fall+.5,[1,1]]]),face:[[0,'pain',.05],[fall+.4,'dizzy',.1],[3.3,'really',.2]]}
        :{...home,turn:t>3.72?1:-1,y:-322-home.bob,face:[[0,'really',.01]]};
      // The rider jumps on, cheers, and lands sitting on the fallen carrier.
      const ride=t>=.98&&t<2.95,OFF=3.32,jump=smooth((t-.7)/.28),bm=(K.g-380)/2,r=gait(t,[{a:.12,b:.6,to:bm-30}]),off=gait(t,[{a:OFF,b:3.82,to:0}],K.g-far-300);
      const ax=A.x,bx=K.g-(ax+(t>fall?track(t,[[fall,90],[fall+.24,-60]]):96)),hy=t<fall?-(-A.y*K.A.leg+190):-track(t,[[fall,400],[fall+.12,420,'o'],[fall+.28,262,'i'],[fall+.38,290],[fall+.46,262]]);
      const B=t<.7?{...r,y:track(t,[[0,-322],[.56,-318],[.7,-236]])-r.bob,lean:track(t,[[0,.03],[.2,.26],[.6,.3],[.7,.5]]),stretch:track(t,[[0,1],[.56,1],[.7,.86]]),
          R:[[0,REST.R],[.3,[2.2,2.6]],[.55,[2.2,2.6]],[.7,[-1.2,-.8]]],L:[[0,REST.L],[.3,[1.9,2.4]],[.55,[1.9,2.4]],[.7,[-1.4,-1]]],z:1,face:[[0,'excitement',.1]]}
        :t<.98||ride?(()=>{
          const x=ride?bx:(bm-30)+(bx-bm+30)*jump,y=ride?hy/K.B.leg:lerp(-236,hy/K.B.leg,jump)-hop(t,.7,.98,190),k=ride?1:jump,bounce=ride&&t<fall?sin(t*18)*10:0;
          const sit=t>fall+.2?1:0;
          return {x,y:y+bounce,z:1,local:true,lean:track(t,[[.7,.5],[.98,.25],[1.2,.05],[fall,-.05],[fall+.12,-.3],[fall+.3,.05]])+.06*wob,tilt:.1*sin(t*9),stretch:1+.05*sin(t*18),
            feet:{L:foot(lerp(-55,150,k),lerp(40,(-hy-215)/K.B.leg*(sit?.12:1),k),.3*k),R:foot(lerp(55,205,k),lerp(60,(-hy-190)/K.B.leg*(sit?.1:1)+(sit?0:26*sin(t*18)),k),.1)},
            R:[[.7,[-1.2,-.8]],[.98,(m,o)=>at(o.shoulder,o.f*40,-30)],[1.3,[2.7+.4*sin(t*18),2.9+.4*sin(t*18)]],[fall,[2.7+.4*sin(t*18),2.9+.4*sin(t*18)]],[fall+.3,[2.2,2.7]],[2.95,[1.5,2.5]]],
            L:[[.7,[-1.4,-1]],[.98,(m,o)=>at(o.shoulder,o.f*60,-10)],[fall,(m,o)=>at(o.shoulder,o.f*60,-10)],[fall+.3,[-1.4,-1]],[2.95,[-1,-.6]]],
            lenR:1.2,front:'R',size:{R:1.4},face:[[0,'excitement',.1],[1.05,'laugh',.15],[fall,'surprised',.06],[2.65,'guilty',.15]]};
        })():t<OFF?(()=>{const e=(t-2.95)/(OFF-2.95),x1=K.g-far-300;return {x:lerp(K.g-far+260,x1,smooth(e)),y:lerp(-262/K.B.leg,-318,smooth(e))-hop(e,0,1,110),lean:.1,feet:mapFeet(stand(x1),(p,s)=>foot(lerp(K.g-far+260+(s>0?205:150),p.x,smooth(e)),20*(1-e)+hop(e,0,1,150))),z:1,face:[[0,'guilty',.01]]}})()
        :{...off,turn:1,y:-322-off.bob,face:[[0,'guilty',.01]]};
      return {A,B,props:P=>[
        ...(load>.5?[{art:'sweat',x:P.A.head[0],y:P.A.head[1],t,front:true}]:[]),
        ...puffs(t,1.0,[P.A.hip[0],-16],2.6),...bang(t,fall+.24,at(P.A.head,-K.dir*70,60),3.2),...puffs(t,fall+.24,[P.A.chest[0],-16],4.4),...birds(t,fall+.5,3.0,at(P.A.head,0,-30))]};
    }},
    whisper:{n:3.2,marks:[.6,1.3,2.0,2.9],run(t,K){
      const go=K.d(455),g=gait(t,[{a:.15,b:.72,to:go,lift:120},{a:2.45,b:2.98,to:0}]),psst=pulse(t,.78,.9,1.6,1.72),sneak=pulse(t,.1,.25,.66,.8),jump=1.74;
      const A={x:g.x+50*psst,feet:g.feet,y:track(t,[[0,-322],[.2,-288],[.7,-286],[.9,-300],[1.7,-300],[1.95,-322]])-g.bob-28*psst*(K.A.leg<.9?1:0),
        lean:.03+.36*sneak+.30*psst-.24*pulse(t,1.76,1.9,2.3,2.5)+.03*psst*sin(t*17),tilt:-.22*sneak-.16*psst+.1*pulse(t,1.76,1.9,2.3,2.5),stretch:1+.08*psst,
        R:[[0,REST.R],[.25,[1.0,2.6]],[.7,[1.0,2.6]],[.9,m=>m.face(215,10)],[1.66,m=>m.face(215,10)],[1.9,m=>m.face(150,85)],[2.35,m=>m.face(150,85)],[2.8,REST.R]],
        L:[[0,REST.L],[.25,[1.3,2.7]],[.7,[1.3,2.7]],[.9,m=>m.face(205,150)],[1.66,m=>m.face(205,150)],[1.9,HIP],[2.35,HIP],[2.8,REST.L]],
        front:'RL',size:{R:1.5,L:1.3},grip:{R:.1,L:.1},face:[[0,'sly',.12],[.85,'sly',.1],[1.85,'laugh',.12],[2.6,'happy',.2]],talk:psst*(18+16*sin(t*31))};
      const s=t-jump,up=hop(s,0,.36,260);
      const B={x:track(t,[[.75,0],[.95,-15],[1.65,-15],[jump,-20],[jump+.18,-70,'o'],[2.5,-70],[2.8,0]]),turn:t>.42&&t<jump+.14?-1:1,
        y:track(t,[[0,-322],[1.6,-318],[jump-.02,-250],[jump+.08,-326,'o'],[jump+.36,-318],[jump+.46,-240],[jump+.62,-322]])-up,
        lean:track(t,[[0,.03],[.5,.03],[.95,-.08],[1.6,-.10],[jump,.1],[jump+.1,-.12],[2.4,-.16],[2.8,.03]]),tilt:track(t,[[0,0],[.5,0],[.95,-.2],[1.6,-.22],[jump,0]]),
        stretch:track(t,[[0,1],[1.6,1],[jump-.02,.84],[jump+.08,1.24,'o'],[jump+.3,1.05],[jump+.46,.84],[jump+.62,1]]),
        head:track(t,[[jump-.02,[1,1]],[jump+.1,[.88,1.3],'o'],[2.3,[.95,1.1]],[2.6,[1,1]]]),
        feet:t>2.48?gait(t,[{a:2.5,b:2.8,to:0,n:2}],-70).feet:mapFeet(stand(t<jump?0:-70*smooth(s/.3)),(p,q)=>foot(p.x+q*90*pulse(s,0,.1,.26,.36),up+(up?40*pulse(s,0,.1,.26,.36):0),.7*pulse(s,0,.06,.26,.36))),
        R:[[0,REST.R],[.5,REST.R],[.95,m=>m.face(-40,20)],[1.6,m=>m.face(-40,20)],[jump+.1,[2.3,2.8],'b'],[2.05,m=>m.face(120,30)],[2.45,m=>m.face(120,30)],[2.9,REST.R]],
        L:[[0,REST.L],[jump-.04,REST.L],[jump+.1,[-2.3,-2.8],'b'],[2.05,m=>m.face(70,70)],[2.45,m=>m.face(70,70)],[2.9,REST.L]],
        front:'R',size:{R:1.35,L:1.35},grip:{R:.1,L:.1},face:[[0,'calm',.1],[.9,'thinking',.15],[1.3,'surprised',.2],[jump-.02,'shock',.05],[2.6,'worry',.3]]};
      return {A,B,props:P=>[
        ...(psst>.4?[{art:'psst',x:(P.A.head[0]+P.B.head[0])/2+K.dir*70,y:min(P.A.head[1],P.B.head[1])-350,t,flip:K.dir,alpha:psst,front:true}]:[]),
        ...(s>.04&&s<.75?[{fx:'bang',x:P.B.head[0]+K.dir*40,y:P.B.head[1]-400,size:230*track(s,[[.04,.3],[.16,1.2,'b'],[.26,1]]),t:0,s:1,alpha:1-ramp(s,.6,.75),front:true}]:[]),...puffs(t,jump+.02,[P.B0.hip[0],-14],2.4)]};
    }},
    tugOfWar:{n:4.05,marks:[.7,2.45,2.95,3.7],run(t,K){
      const snap=2.45,on=pulse(t,.32,.62,snap,snap+.05),p=150*track(t,[[.62,0],[1.0,-1],[1.25,-.75],[1.62,1],[1.85,.7],[2.2,-1],[snap,-.55]]),tr=sin(t*58)*on;
      const side=(own)=>{
        const q=own?p:-p,strain=own?track(t,[[.6,.4],[1,1],[1.6,.2],[2.2,1]]):track(t,[[.6,.4],[1,.2],[1.6,1],[2.2,.3]]);
        const f=plop(t-snap,{x0:-130+q,dist:190,up:.86,foot0:[-10+q,170+q],rise:-60+q*.3});
        const grab=(m,o,y=0)=>[m.hip[0]+m.f*300,-455+y];
        const lift=ramp(t,.3,.58),base={L:foot(track(t,[[.4,-55],[.62,-10]])+q,hop(t,.4,.62,40),-.2*on),R:foot(track(t,[[.32,55],[.56,170]])+q,hop(t,.32,.56,70),-.38*on)};
        if(t>=snap+f.done){const h=gait(t,[{a:snap+f.done,b:4.0,to:0,n:2}],-60+q*.3);return {...h,y:-322-h.bob,face:[[0,'really',.01]]}}
        return t<snap?{x:track(t,[[.1,0],[.3,30],[.62,-130]])+q,y:track(t,[[0,-322],[.28,-206],[.62,-252],[snap,-232]])+14*strain,lean:track(t,[[0,.03],[.28,.95],[.62,-.52]])-.22*strain*on+.012*tr,tilt:track(t,[[0,0],[.28,-.2],[.62,.3]])+.1*strain*on,stretch:1+.09*strain*on,feet:base,
            R:[[0,REST.R],[.26,m=>[m.hip[0]+m.f*300,-50]],[.6,m=>grab(m)],[snap,m=>grab(m)]],L:[[0,REST.L],[.26,m=>[m.hip[0]+m.f*230,-50]],[.6,m=>at(grab(m),-m.f*105,6)],[snap,m=>at(grab(m),-m.f*105,6)]],
            near:'L',size:{R:1.4,L:1.4},grip:{R:1,L:1},face:[[0,'focus',.1],[.5,strain>.6?'effort':'furious',.12]]}
          :{...f,R:[[snap,[1.5,1.5]],[snap+.15,[2.4,2.2],'l'],[snap+.45,[.9,1.3]],[3.3,[.9,1.3]],[3.85,REST.R]],L:[[snap,[1.4,1.4]],[snap+.15,[2,1.8],'l'],[snap+.45,[-.7,-.4]],[3.3,[-.7,-.4]],[3.85,REST.L]],size:{R:1.3,L:1.3},grip:{R:.2,L:.2},face:[[0,'shock',.01],[snap+.5,'dizzy',.1],[3.5,'really',.2]]};
      };
      return {A:side(true),B:side(false),props(P){
        const out=[],a=P.A.hand.R,b=P.B.hand.R,ap=P.A.hand.L,bp=P.B.hand.L;
        if(t<snap)out.push({art:'rope',a,b,tailA:[ap[0]-K.dir*70,ap[1]+track(t,[[0,0],[.5,120]])],tailB:[bp[0]+K.dir*70,bp[1]+track(t,[[0,0],[.5,120]])],sag:track(t,[[0,10],[.3,60],[.62,0]]),wave:4*tr,s:pop(t,.02,9),front:true,ha:ap,hb:bp,skins:[K.A.skin,K.B.skin]});
        else if(t<3.4){const u=(t-snap)/.35;out.push({art:'ropeEnd',a:P.A.hand.R,dir:K.dir,u,front:true,alpha:1-ramp(t,3.2,3.4)},{art:'ropeEnd',a:P.B.hand.R,dir:-K.dir,u,front:true,alpha:1-ramp(t,3.2,3.4)});}
        if(on>.5)for(const [m,s] of [[P.A,1],[P.B,-1]])for(const i of [0,1]){const l=(t*3+i/2)%1;out.push({art:'puff',x:m.hip[0]+m.f*(270+70*l),y:-22-36*l,r:30+34*l,seed:i+9,alpha:.9*(1-l)})}
        if(on>.5)out.push({art:'strain',x:P.A.head[0],y:P.A.head[1]-215,t,front:true},{art:'strain',x:P.B.head[0],y:P.B.head[1]-215,t:t+.21,front:true});
        out.push(...bang(t,snap,[K.x(K.g/2+p),-455],4.4),...puffs(t,snap+.42,[P.A.hip[0],-16],3.2),...puffs(t,snap+.42,[P.B.hip[0],-16],3.2),...birds(t,snap+.6,3.2,P.A.head),...birds(t,snap+.6,3.2,P.B.head));
        return out;
      }};
    }},
    runCircles:{n:3.8,marks:[.25,1.2,2.5,3.5],solo:true,run(t){
      const end=2.45,u=track(t,[[.2,0],[.5,.09,'i'],[2.2,.93,'l'],[end,1,'o']]),th=PI+4*PI*u,f=-sin(th),on=pulse(t,.16,.32,end-.12,end),R=390,run=sprint(t*2.5,.8),dz=pulse(t,end,end+.2,3.45,3.75),sw=sin((t-end)*7.2)*dz;
      const A={x:R+R*cos(th)+34*sw,turn:on>.5&&f<0?-1:1,oy:f>0?60*f:190*f,scale:1+(f>0?.1:.24)*f,y:lerp(-322,run.y,on)+22*dz,local:on>.02,
        feet:on>.02?mapFeet(run.feet,(p,s)=>foot(p.x*on+s*55*(1-on),p.lift*on,p.r*on)):{L:foot(-55-70*dz,40*max(0,-sw)),R:foot(55+70*dz,40*max(0,sw))},
        lean:.03+.5*on+.30*sw,tilt:-.3*on+.26*sin((t-end)*7.2-.8)*dz,stretch:1+.06*sin(t*30)*on,
        R:[[0,REST.R],[.3,[2.5+.4*sin(t*24),2.9]],[2.3,[2.5+.4*sin(t*24),2.9]],[2.65,[1.3+.4*sw,1.0]],[3.4,[1.3+.4*sw,1.0]],[3.8,REST.R]],L:[[0,REST.L],[.3,[-2.3+.4*sin(t*24+2),-2.6]],[2.3,[-2.3+.4*sin(t*24+2),-2.6]],[2.65,[-1.3+.4*sw,-1.0]],[3.4,[-1.3+.4*sw,-1.0]],[3.8,REST.L]],
        lenR:1.2,lenL:1.2,front:'R',size:{R:1.4,L:1.4},grip:{R:.1,L:.1},face:[[0,'panic',.12],[end-.1,'dizzy',.12],[3.5,'tired',.2]]};
      return {A,props(P,K){
        const out=[{art:'track',x:K.x(R),y:-48,rx:R+30,ry:118,alpha:pulse(t,.35,.8,2.7,3.2),turn:t*K.dir}];
        if(on>.5){
          out.push({fx:'speedLines',x:P.A.chest[0]-P.A.f*170,y:P.A.chest[1],dir:P.A.f>0?0:PI,s:3*P.A.scale,len:105,count:6,t});
          for(let i=1;i<5;i++){const v=th-i*.42-.3,d=-sin(v),l=i/5;if(v>PI)out.push({art:'puff',x:K.x(R+R*cos(v)),y:(d>0?60*d:190*d)-26-30*l,r:(58-26*l)*(1+.2*d),seed:i,alpha:1-l})}
        }
        out.push(...birds(t,end+.05,3.6,P.A.head,1.25));return out;
      }};
    }},
    hide:{n:3.6,marks:[.12,.78,1.75,3.2],solo:true,run(t,K){
      const X=600,W=740,top=500,b=K.A,g=gait(t,[{a:.36,b:.82,to:X,lift:120},{a:3.02,b:3.52,to:0,n:5}]),fr=pulse(t,.02,.12,.24,.36),peek=pulse(t,1.5,1.78,2.42,2.52),duck=pulse(t,.76,.94,2.78,3.04),tr=sin(t*60)*duck*(1-peek);
      const eye=(top+45-(320*b.torso+145))/b.leg,look=sin((t-1.72)*5.6)*peek;
      const A={x:g.x+5*tr+look*70-345*duck*(1-peek),feet:mapFeet(g.feet,(p,s)=>foot(p.x+s*60*fr-275*duck*(1-peek),p.lift+hop(t,.04,.34,240),p.r)),y:lerp(lerp(track(t,[[0,-322],[.05,-270],[.34,-318]])-hop(t,.04,.34,240)-g.bob,-150,duck),-max(150,min(326,eye)),peek*duck),
        lean:.03-.2*fr+.4*g.going*(1-duck)+duck*(1-peek)*1.42,tilt:-.1*fr-.3*duck*(1-peek)+.12*look,turn:peek>.6&&look<-.3?-1:g.going<0?-1:1,stretch:1+.18*fr-.22*duck*(1-peek),
        R:[[0,REST.R],[.12,[2.3,2.8],'b'],[.34,[2.2,2.7]],[.6,[1.6,2.2]],[.95,m=>[m.head[0]+m.f*60,-120]],[1.5,m=>[m.head[0]+m.f*60,-120]],[1.78,m=>[K.x(X+150),-top+30]],[2.42,m=>[K.x(X+150),-top+30]],[2.9,[.6,1]],[3.4,REST.R]],
        L:[[0,REST.L],[.12,[-2.3,-2.8],'b'],[.34,[-2.2,-2.7]],[.6,[-1.2,-.4]],[.95,[.4,.8]],[1.5,[.4,.8]],[1.78,m=>[K.x(X-150),-top+30]],[2.42,m=>[K.x(X-150),-top+30]],[2.9,[-.4,0]],[3.4,REST.L]],
        front:'R',size:{R:1.35,L:1.35},grip:{R:.1,L:.1},face:[[0,'shock',.06],[.4,'panic',.1],[1.4,'scared',.1],[3.1,'relief',.25]],look:[.95*look,-.05]};
      return {A,props(P,K){
        const s=pop(t,0,3.6),out=[{art:'crate',x:K.x(X)+9*tr,y:0,w:W,h:top,s,front:true,rot:.012*tr}];
        if(t>.04&&t<.42)out.push({fx:'bang',x:P.A.head[0]+K.dir*60,y:P.A.head[1]-330,size:200,t:0,s:track(t,[[.04,.3],[.14,1.1,'b'],[.36,1],[.42,.1]]),front:true});
        if(peek>.5)for(const d of [-150,150])out.push({art:'fingers',x:K.x(X+d),y:-top+2,front:true,skin:K.A.skin});
        if(duck>.5&&peek<.4)for(const i of [0,1,2])out.push({art:'quake',x:K.x(X)+(i-1)*190,y:-top-46,t:t+i*.1,front:true});
        out.push(...puffs(t,.84,[K.x(X-330),-14],2.8));
        return out;
      }};
    }},
    sitEat:{n:4,marks:[.35,1.0,2.7,3.7],solo:true,run(t,K){
      const bites=[1.0,1.4,1.8,2.2],k=bites.filter(b=>t>=b).length,chomp=max(0,...bites.map(b=>pulse(t,b-.13,b,b+.03,b+.17))),sit=pulse(t,.08,.3,3.5,3.86),up=pulse(t,.62,.86,2.32,2.5),full=pulse(t,2.5,2.72,3.4,3.55),chew=t>1.05&&t<2.6?sin(t*30):0;
      const kT=clamp((250+320*K.A.torso)/570,.6,1.1),Z=.9,cut=Z*(-230+318*min(1,k/4)),grip=185-cut+Z*118,top=-344*kT,seat=-250/K.A.leg,A={x:-26*sit,y:lerp(-322,max(-326,seat),sit)+track(t,[[.28,0],[.36,30,'o'],[.5,0]])*sit,lean:.03+sit*(.10+.02*up+.13*chomp-.42*full),tilt:sit*(-.06-.14*up+.2*chomp+.12*full),stretch:1-.07*chomp+.03*full,
        head:[1+.05*chew+.10*(k>0&&t<2.6?1:0)*up+.05*chomp,1-.04*chew-.05*chomp],
        feet:{L:foot(-55+190*sit,hop(t,.08,.3,30)),R:foot(55+190*sit,hop(t,.12,.34,40)+(full>.5?26*max(0,sin(t*9)):0))},
        R:[[0,REST.R],[.4,m=>[K.x(500),top-44]],[.62,m=>[K.x(500),top-44]],[.88,m=>m.face(grip-50*chomp,70)],[2.35,m=>m.face(grip-50*chomp,70)],[2.7,m=>at(m.belly,m.f*(150+16*sin(t*12)),30*cos(t*12))],[3.4,m=>at(m.belly,m.f*(150+16*sin(t*12)),30*cos(t*12))],[3.9,REST.R]],
        L:[[0,REST.L],[.4,m=>[K.x(440),top-34]],[.62,m=>[K.x(440),top-34]],[.88,m=>m.face(grip-60-50*chomp,120)],[2.35,m=>m.face(grip-60-50*chomp,120)],[2.7,[-.7,-.2]],[3.4,[-.7,-.2]],[3.9,REST.L]],
        near:'L',front:t<2.5?'R':'',size:{R:1.35,L:1.35},grip:{R:.7,L:.7},face:[[0,'excitement',.12],[.9,'effort',.08],[1.05,'happy',.1],[2.55,'relief',.15],[3.5,'happy',.2]],talk:(t>.8&&t<2.4?62*pulse(t%.4,.04,.17,.18,.24)*(t<2.25?1:0):0)+(full>.4?70*pulse(t,2.86,2.92,3.1,3.2):0)};
      return {A,props(P,K){
        const s=pop(t,0,4),tx=K.x(420),plate=[tx,-352*kT],h=P.A.hand.R,out=[{art:'stool',x:K.x(-40),y:0,s},{art:'table',x:tx,y:0,s:s*kT,front:true}];
        const p=mix(at(plate,-K.dir*10,-34),at(h,-K.dir*Z*118,-14),ramp(t,.56,.70)),eaten=min(1,k/4);
        if(t<2.24)out.push({art:'slice',x:p[0],y:p[1],rot:K.dir*track(t,[[.6,0],[.86,.10]]),flip:K.dir,eaten,held:t>.62,skin:K.A.skin,s:s*Z,front:true});
        for(const b of bites)if(t>b&&t<b+.4)out.push({art:'crumbs',x:P.A.face(180,95)[0],y:P.A.face(180,95)[1],t:t-b,flip:K.dir,front:true});
        if(t>2.88&&t<3.4)out.push({art:'burp',x:P.A.face(230,60)[0]+K.dir*220*(t-2.88),y:P.A.face(230,60)[1]-180*(t-2.88),r:60+120*(t-2.88),alpha:1-ramp(t,3.2,3.4),front:true});
        if(t>2.25)out.push({art:'crumbs',x:plate[0],y:plate[1]-6,t:.12,flip:1,still:true,front:true,s});
        return out;
      }};
    }},
    sleepJolt:{n:3.9,marks:[1.25,2.0,2.35,3.6],solo:true,run(t,K){
      const H=130,ring=1.72,hit=1.98,down=pulse(t,.12,.52,hit,hit+.16),br=sin(t*4.2)*pulse(t,.6,.8,1.7,1.8),s=t-hit,fly=pulse(s,0,.14,.42,.62),flail=sin(t*42)*fly;
      const airY=hop(s,0,.66,620);
      const A={x:track(t,[[0,0],[.1,30],[.5,-120],[hit,-120],[hit+.66,40],[2.9,40],[3.5,0]]),
        y:s<0?track(t,[[0,-322],[.12,-280],[.3,-330],[.5,-104-H,'i'],[.58,-130-H],[.68,-104-H]])-6*br:track(s,[[0,-104-H],[.12,-330-H*.6],[.62,-322],[.76,-206,'o'],[.98,-330],[1.2,-322]])-airY,
        lean:s<0?track(t,[[0,.03],[.12,.2],[.3,-.6],[.5,-1.46,'i'],[hit,-1.45]]):track(s,[[0,-1.45],[.14,-1.1],[.4,-.2],[.66,.1],[.76,.24],[1,-.05],[1.6,.03]]),
        tilt:s<0?track(t,[[0,0],[.3,-.2],[.5,.12],[.9,.1]])+.03*br:.06*flail,stretch:(s<0?1+.03*br:track(s,[[0,.8],[.12,1.28,'o'],[.5,1.1],[.76,.78,'o'],[.98,1.08],[1.2,1]])),
        head:s<0?[1,1]:track(s,[[0,[1,1]],[.12,[.88,1.3],'o'],[.5,[.95,1.1]],[.76,[1.15,.86]],[1,[1,1]]]),lie:s<0?ramp(t,.3,.5):1-ramp(s,0,.16),
        local:true,feet:s<0?{L:foot(track(t,[[.1,-55],[.5,250]]),track(t,[[.1,0],[.3,150],[.5,H]]),-1.2*ramp(t,.15,.5)),R:foot(track(t,[[.1,55],[.5,284]]),track(t,[[.1,0],[.3,210],[.5,H]]),-1.2*ramp(t,.15,.5))}
          :mapFeet(stand(0),(p,q)=>foot(lerp(q>0?284:250,p.x+q*(150*fly)*(1+.1*flail),ramp(s,0,.2)),lerp(H,0,ramp(s,0,.2))+airY+110*fly,lerp(-1.2,.6*fly,ramp(s,0,.2)))),
        R:[[0,REST.R],[.12,[2.7,2.9]],[.3,[2.4,2.7]],[.55,m=>at(m.belly,0,-90)],[hit,m=>at(m.belly,0,-90)],[hit+.12,[2.2+.2*flail,2.6+.3*flail],'b'],[2.5,[2.2+.2*flail,2.6+.3*flail]],[2.8,m=>at(m.chest,m.f*90,10)],[3.4,m=>at(m.chest,m.f*90,10)],[3.8,REST.R]],
        L:[[0,REST.L],[.12,[-2.6,-2.8]],[.55,[-.5,-.2]],[hit,[-.5,-.2]],[hit+.12,[-2.2+.2*flail,-2.6+.3*flail],'b'],[2.5,[-2.2+.2*flail,-2.6+.3*flail]],[2.8,[-.6,.4]],[3.8,REST.L]],
        lenR:1+.25*fly,lenL:1+.25*fly,front:s>0?'R':'',size:{R:1.4,L:1.4},grip:{R:.2,L:.2},face:[[0,'sleepy',.06],[hit-.05,'shock',.05],[2.75,'panic',.15],[3.5,'tired',.2]],support:s<0?H*ramp(t,.3,.5):0};
      return {A,props(P,K){
        const k=pop(t,0,3.9),j=t>ring&&t<2.75?sin(t*70):0,cx=K.x(560)+9*j,cy=-300-(t>ring&&t<2.7?46*abs(sin((t-ring)*19)):0),out=[{art:'bed',x:K.x(-300),y:0,h:H,flip:K.dir,s:k}];
        const toss=clamp(s/.75);
        out.push(s<0?{art:'blanket',x:K.x(20),y:-H,w:620*ramp(t,.42,.62),bump:120+10*br,flip:K.dir,front:true}:{art:'cloth',x:K.x(20-460*toss),y:-H-120-1980*toss*(1-toss)+110*toss,rot:toss*6.28,s:1.25*(1-ramp(t,3.5,3.9)),front:toss<.8});
        out.push({art:'stand',x:K.x(560),y:0,s:k},{item:'clock',center:[cx,cy],angle:.16*j,s:3.1*k,anchor:'base',front:true});
        if(t>ring&&t<2.7)out.push({art:'ringing',x:cx,y:cy-90,t,front:true});
        if(t>.75&&t<ring+.1)for(let i=0;i<3;i++){const u=((t-.75)*.62+i/3)%1,h=P.A.head;if(t-.75>i*.2)out.push({art:'zed',x:h[0]+K.dir*(70+190*u),y:h[1]-190-330*u,size:90+120*u,alpha:1-ramp(u,.75,1),rot:.2*sin(u*7),front:true})}
        out.push(...bang(t,hit,[K.x(-160),-H-150],4.6),...puffs(t,hit+.64,[P.A.hip[0],-14],3.4));
        return out;
      }};
    }},
    packSuitcase:{n:4.55,marks:[.4,2.55,2.9,3.9],solo:true,run(t,K){
      const X=460,H=190,throws=[.42,.74,1.06],slam=1.42,land=1.86,burst=2.62,sw=throws.reduce((m,a)=>m+pulse(t,a-.22,a-.08,a-.03,a+.09),0),thr=throws.reduce((m,a)=>m+pulse(t,a-.04,a+.05,a+.08,a+.2),0);
      const s=t-burst,on=t>=land&&s<0,st=on?abs(sin((t-land)*PI/.25)):0,f=s>=0?flop(s,{x0:X,dist:X+210,h:520,land:.62,up:1.2,rise:0,h0:-326-H}):null;
      const A=s>=0?{...f,R:[[burst,[2.6,2.8]],[burst+.3,[2.4+.3*sin(t*30),2.6]],[burst+.62,[2.8,2.7]],[3.8,[2.7,2.6]],[4.4,REST.R]],L:[[burst,[-2.4,-2.6]],[burst+.3,[-2.2+.3*sin(t*30),-2.4]],[burst+.62,[-2.4,-2.2]],[3.8,[-2.4,-2.2]],[4.4,REST.L]],size:{R:1.35,L:1.35},grip:{R:.2,L:.2},face:[[0,'shock',.01],[burst+.7,'dizzy',.1],[3.7,'really',.2]]}
        :t<1.56?{x:0-30*sw+60*thr+70*pulse(t,1.2,slam,1.5,1.56),y:-306+34*sw+track(t,[[1.2,0],[1.32,-14],[slam,60,'i'],[1.56,90]]),lean:.05-.42*sw+.5*thr+track(t,[[1.2,0],[1.32,-.2],[slam,.72,'i'],[1.56,.5]]),tilt:.12*sw-.16*thr,stretch:1+.06*thr,
          R:[[0,REST.R],...throws.flatMap(a=>[[a-.1,m=>[m.hip[0]-m.f*250,-190]],[a+.04,[2.7,2.4],'l'],[a+.12,[1.5,1.3],'l']]),[1.3,[2.8,3]],[slam,m=>[K.x(X-110),-H-50],'i'],[1.56,[-.8,-.4]]],
          L:[[0,REST.L],...throws.flatMap(a=>[[a-.1,m=>[m.hip[0]-m.f*210,-170]],[a+.04,[2.5,2.2],'l'],[a+.12,[1.3,1.1],'l']]),[1.3,[2.6,2.8]],[slam,m=>[K.x(X-150),-H-40],'i'],[1.56,[-1,-.6]]],
          lenR:1.15,lenL:1.15,near:'L',size:{R:1.35,L:1.35},grip:{R:.6,L:.6},face:[[0,'focus',.12],[1.2,'effort',.1]]}
        :{x:track(t,[[1.56,0],[land,X,'l']]),y:track(t,[[1.56,-216],[1.66,-330],[land,-326-H]])-hop(t,1.62,land,330)+(on?70*st:0),lean:on?track(t,[[land,.18],[land+.1,.12]])+.1*sin((t-land)*25):track(t,[[1.56,.5],[1.72,.18]]),tilt:0,stretch:on?1.04-.2*st:track(t,[[1.56,1],[1.7,1.12]]),
          feet:{L:foot(track(t,[[1.6,-55],[land,X-75]]),track(t,[[1.6,0],[land,H]])+hop(t,1.62,land,330)),R:foot(track(t,[[1.6,55],[land,X+75]]),track(t,[[1.6,0],[land,H]])+hop(t,1.62,land,330)+(on?0:0))},
          R:[[1.56,[-.8,-.4]],[1.75,[2.5,2.9]],[land,[2.3,2.7]],[2.0,[-.5+.5*st,1+.4*st]],[burst,[-.5+.5*st,1+.4*st]]],L:[[1.56,[-1,-.6]],[1.75,[-2.3,-2.7]],[land,[-2.1,-2.5]],[2.0,[-.9-.4*st,-.5]],[burst,[-.9-.4*st,-.5]]],size:{R:1.35,L:1.35},grip:{R:1,L:1},face:[[0,'effort',.05],[2.2,'effort',.1],[2.5,'worry',.1]]};
      return {A,props(P,K){
        const k=pop(t,0,4.55),cols=['#e5533d','#f2c23c','#5b9bd9','#7bbf6a'],kinds=['shirt','pants','sock','shirt'],out=[];
        const lid=t<slam?track(t,[[0,1.95],[1.28,1.95],[slam,.16,'i']]):s<0?.16+.10*(1-st)*(on?1:1)+.02*sin(t*50):track(s,[[0,.2],[.1,2.3,'o'],[.24,1.85],[.36,1.98]]);
        const full=clamp((t-.5)/.75);
        out.push({art:'suitcase',x:K.x(X)+(on&&t>2.3?7*sin(t*70):0),y:0,flip:K.dir,lid,fill:s<0?full:.25,s:k,squash:on?1-.10*st:1});
        const pile=3-throws.filter(a=>t>a-.1).length;
        for(let i=0;i<pile;i++)out.push({art:kinds[i],x:K.x(-250+i*46),y:-72-i*40,rot:.5-i*.6,color:cols[i],s:.95*k});
        throws.forEach((a,i)=>{const j=2-i,u=(t-a-.02)/.3;if(t>a-.1&&u<1){const h=P.A.hand.R,to=[K.x(X),-H-40],from=[K.x(150),-840];const q=u<0?h:mix(from,to,u);out.push({art:kinds[j],x:q[0],y:q[1]-(u>0?420*u*(1-u):0),rot:K.dir*(u>0?u*6:0),color:cols[j],s:1.15,front:true})}});
        if(s>0&&s<1.45)for(let i=0;i<7;i++){const u=min(1,s/(.75+.07*i)),x=X+(i-3)*175+(i===3?-60:0),h=760+((i*37)%5)*75;if(u<1||i%2)out.push({art:kinds[i%4],x:K.x(lerp(X,x,u)),y:lerp(-H,-34,u)-h*4*u*(1-u),rot:u*(i%2?7:-6)+(i),color:cols[(i*3+1)%4],s:1.1*(1-ramp(s,1.25,1.45)),front:true})}
        out.push(...bang(t,slam,[K.x(X-120),-H-60],2.6),...puffs(t,land,[K.x(X),-16],3.4),...bang(t,burst,[K.x(X),-H-90],5.6),...puffs(t,burst+.62,[P.A.hip[0],-16],3.4),...birds(t,burst+.8,3.8,P.A.head));
        return out;
      }};
    }},
    plugSocket:{n:3.9,marks:[.7,1.12,2.0,3.5],solo:true,run(t,K){
      const S=[720,-560],hit=1.12,off=1.92,go=300,g=gait(t,[{a:.08,b:.56,to:go}]),zap=t>=hit&&t<off,j=zap?sin(t*113):0,j2=zap?sin(t*97+1):0,f=t>=off?flop(t-off,{x0:go,dist:560,h:220,land:.46,up:1.12,rise:20}):null;
      const q=f&&t-off>=f.done?gait(t,[{a:off+f.done,b:3.86,to:0,n:2}],20):null;
      const tip=[K.x(S[0]-42),S[1]];
      const A=t<off?{x:g.x+track(t,[[.56,0],[.86,-46],[1.04,-50],[hit,46,'i']])+9*j,feet:zap?{L:foot(go-55-95,18*max(0,j)),R:foot(go+55+60,18*max(0,-j))}:{L:g.feet.L,R:foot(g.feet.R.x+track(t,[[1.0,0],[hit,60,'i']]),g.feet.R.lift,g.feet.R.r)},
          y:track(t,[[0,-322],[.56,-316],[.86,-286],[1.04,-282],[hit,-306,'i']])-g.bob-(zap?16*abs(j2):0),lean:track(t,[[0,.03],[.2,.2],[.56,.1],[.86,-.06],[1.04,-.1],[hit,.42,'i'],[hit+.06,-.05]])+.05*j,tilt:track(t,[[0,0],[.86,.1],[hit,-.2],[hit+.06,-.1]])+.1*j2,stretch:zap?1.14+.05*j:1,head:zap?[1+.07*j,1.06-.07*j]:[1,1],
          R:[[0,[.7,1.7]],[.5,[.8,1.8]],[.86,[.2,1.9]],[1.04,[.1,1.9]],[hit,()=>[tip[0]-K.dir*96,tip[1]],'i'],[off,()=>[tip[0]-K.dir*96,tip[1]]]],
          L:[[0,REST.L],[.6,[.9,1.9]],[1.04,[1,2]],[hit,[-.4,-.2]],[hit+.07,[-2+.2*j,-2.6+.3*j2],'l'],[off,[-2+.2*j,-2.6+.3*j2]]],lenR:1.1,front:'R',size:{R:1.4,L:1.5},grip:{R:1,L:zap?0:.8},face:[[0,'happy',.1],[.6,'focus',.12],[hit,'panic',.03]]}
        :q?{...q,y:-322-q.bob,face:[[0,'tired',.01]]}
        :{...f,R:[[off,[1.8,1.8]],[off+.14,[2.3,2.1],'l'],[off+.46,[2.8,2.7]],[3,[2.7,2.6]],[3.6,REST.R]],L:[[off,[-2,-2.6]],[off+.46,[-2.4,-2.2]],[3,[-2.4,-2.2]],[3.6,REST.L]],size:{R:1.35,L:1.35},grip:{R:.1,L:.1},face:[[0,'shock',.01],[off+.55,'dizzy',.1],[3.4,'tired',.2]]};
      return {A,props(P,K){
        const k=pop(t,0,3.9),h=P.A.hand.R,inn=t>=hit,plug=inn?tip:at(h,K.dir*96,0),out=[{art:'socket',x:K.x(S[0]),y:S[1],s:k*1.05,flip:K.dir,lit:zap&&j>0}];
        if(zap)out.push({art:'flash',x:P.A.chest[0],y:P.A.chest[1]-110,r:640+50*j2,rot:floor(t*15)*.4,color:floor(t*15)%2?'#ffe14d':'#fff8d0'});
        out.push({art:'plug',skin:K.A.skin,x:plug[0],y:plug[1],flip:K.dir,s:k,rot:inn?0:K.dir*.1*sin(t*9),tail:[K.x(-420),-22],front:true});
        if(zap)for(let i=0;i<4;i++){const a=i*1.7+floor(t*15)*.9;out.push({art:'bolt',x:P.A.chest[0]+cos(a)*300,y:P.A.chest[1]-120+sin(a)*330,rot:a,s:1.25,front:true})}
        if(zap)out.push({fx:'impactStar',x:tip[0],y:tip[1],s:2.4+.8*abs(j),color:'#fff0a0',n:9,rot:t*9,front:true});
        if(t>=off&&t<3.5)out.push({fx:'smoke',x:P.A.head[0],y:P.A.head[1]-130,s:2.5,t,color:'#6d6770',alpha:1-ramp(t,3.2,3.5),front:true});
        out.push(...bang(t,off,tip,4.6),...puffs(t,off+.46,[P.A.hip[0],-16],3.4),...birds(t,off+.7,3.0,P.A.head));
        return out;
      }};
    }}
  };
  const names=Object.freeze(Object.keys(clips));
  const durations=Object.freeze(Object.fromEntries(names.map(n=>[n,clips[n].n])));
  const aliases=Object.freeze({slipper:'slipperThrow',throwSlipper:'slipperThrow',slap:'slapBonk',bonk:'slapBonk',push:'pushFall',fall:'pushFall',highFive:'highFiveMiss',drag:'dragArm',carry:'carryBack',tug:'tugOfWar',runCircle:'runCircles',hideBehind:'hide',eat:'sitEat',sleep:'sleepJolt',pack:'packSuitcase',plug:'plugSocket',greet:'handshake'});
  const resolve=n=>aliases[n]??n;
  const has=n=>Object.hasOwn(clips,resolve(n));
  const duration=n=>durations[resolve(n)]??0;
  const solo=n=>!!clips[resolve(n)]?.solo;
  // Fractions of the clip for scene cues.
  const markers=n=>{const c=clips[resolve(n)];return Object.fromEntries(['anticipation','impact','reaction','settle'].map((k,i)=>[k,c.marks[i]/c.n]))};
  function mapFeet(f,fn){return {L:fn(f.L,-1),R:fn(f.R,1)}}
  function tread(c){const f={};for(const [k,s] of SIDES){const p=(c+(s<0?.5:0)+9)%1;f[k]=p<.55?foot(150-330*p/.55,0,p>.35?.6*(p-.35)/.2:0):foot(-180+330*smooth((p-.55)/.45),90*sin(PI*(p-.55)/.45),.5*(1-(p-.55)/.45))}return f}
  const pop=(t,a,n)=>max(.001,track(t,[[a,.001],[a+.2,1,'b'],[n-.2,1],[n,.001]]));
  // Repeated effect groups: hit star, landing dust, circling stars.
  function bang(t,at,[x,y],s){
    const u=(t-at)/.34;if(u<0||u>=1)return [];
    return [{fx:'impactStar',x,y,s:s*track(u,[[0,.55],[.22,1.15,'o'],[.5,1],[1,.8]]),t:1,rot:.2,alpha:1-ramp(u,.62,1),front:true},{fx:'impactStar',x,y,s:s*.55*track(u,[[0,.5],[.22,1.1,'o'],[1,.8]]),t:1,rot:.5,color:'#fffdf0',alpha:1-ramp(u,.62,1),front:true},{art:'rays',x,y,r:s*52*(1+.55*u),alpha:1-ramp(u,.35,.9),front:true}];
  }
  const puffs=(t,at,[x,y],s)=>{const u=(t-at)/.6;if(u<0||u>=1)return [];return [-1,1,-.45,.5].map((d,i)=>({art:'puff',x:x+d*s*(30+62*eases.o(u)),y:y-s*(i>1?18:6)*eases.o(u),r:s*(13+11*u)*(i>1?.8:1),seed:i+2,alpha:1-ramp(u,.45,1),front:true}))};
  const birds=(t,a,b,p,s=1)=>t<a||t>b?[]:[{art:'orbit',x:p[0],y:p[1]-205,t,s:s*ramp(t,a,a+.15)*(1-ramp(t,b-.15,b)),front:true}];

  // -------------------------------------------------------------- bodies
  // The wardrobe scales bones per build. Read the factors from its own rig.
  const sizes=new WeakMap();
  function measure(style={}){
    if(sizes.has(style))return sizes.get(style);
    const out={leg:1,torso:1,arm:1,stoop:0,head:145,skin:'#f6f2ea'};
    const motion={h:.326,lean:0,lie:0,stretch:1,legs:{},arms:{}};
    for(const [k,s] of SIDES){
      motion.legs[k]={root:[s*.032,-.3],joint:[s*.043,-.148],end:[s*.055,.006],angle:0};
      motion.arms[k]={root:[s*.073,-.535],joint:[s*.073,-.395],end:[s*.073+.09,-.301],angle:0};
    }
    const o={...style,sequence:'sceneActor',contact:{L:0,R:0},s:1000};delete o.views;delete o.view;
    try{
      // Fists drawn over a prop share the colour of the actor's own hands.
      out.skin=typeof StickObjects!=='undefined'&&StickObjects.has(style.character)?style.gloves??'#fff5d9':
        typeof StickCreatures!=='undefined'&&StickCreatures.has(style.character)?StickCreatures.skinOf(o,motion):
        typeof StickWardrobe!=='undefined'&&StickWardrobe.wants(o)?StickWardrobe.gloveOf(o):out.skin;
      if(typeof StickObjects!=='undefined'&&StickObjects.has(style.character)){
        const {def,size}=StickObjects.rig(o,motion),up=abs(def.face[1])*size;
        out.leg=def.leg*1000*size/326;out.torso=max(.35,(up-145*def.face[2]*.6)/320);out.head=min(145,up*.4);
      }else if(!(typeof StickCreatures!=='undefined'&&StickCreatures.has(style.character))&&typeof StickWardrobe!=='undefined'&&StickWardrobe.wants(o)){
        const r=StickWardrobe.rig(o,motion),{root,joint}=r.arms.R;
        out.leg=r.h/.326;out.torso=r.torso;out.arm=hypot(joint[0]-root[0],joint[1]-root[1])/.14;
        out.stoop=(r.arms.L.root[0]+r.arms.R.root[0])/2/.028;
      }
    }catch{ /* unknown body: neutral proportions */ }
    if(![out.leg,out.torso,out.arm,out.stoop,out.head].every(Number.isFinite))Object.assign(out,{leg:1,torso:1,arm:1,stoop:0});
    sizes.set(style,out);return out;
  }

  // -------------------------------------------------------------- solver
  function footOf({x,lift,r}){
    const p=r>0?TOE:HEEL,q=rot(p,r),end=[x+p[0]-q[0],-max(0,lift)-q[1]];
    const at=v=>{const o=rot(v,r);return [end[0]+o[0],end[1]+o[1]]};
    return {end,rotation:r,contact:lift>1e-6?null:abs(r)<1e-9?'sole':r>0?'toe':'heel',toe:at(TOE),heel:at(HEEL)};
  }
  function solveBody(a,ch,w,M){
    const p=a.pose,X=ch.x??0,turn=ch.turn??1,flip=a.flip*turn,scale=ch.scale??1,oy=ch.oy??0,x=a.x+a.flip*X;
    const lean=lerp(p.lean,ch.lean??.03,w),tilt=lerp(p.tilt,ch.tilt??0,w),stretch=lerp(1,ch.stretch??1,w),shift=(ch.shift??[0,0]).map(v=>v*w),head=(ch.head??[1,1]).map(v=>lerp(1,v,w)),lie=(ch.lie??0)*w;
    const hip=[lerp(p.hip[0],0,w),lerp(p.hip[1],ch.y??-322,w)],feet=ch.feet??stand(X),boots={};
    const rest=SIDES.map(([k])=>[atan2(p.arms[k].joint[0]-p.arms[k].root[0],p.arms[k].joint[1]-p.arms[k].root[1])+p.lean,atan2(p.arms[k].end[0]-p.arms[k].joint[0],p.arms[k].end[1]-p.arms[k].joint[1])+p.lean]);
    for(const [k] of SIDES){const f=feet[k];boots[k]=footOf({...f,x:ch.local&&!(ch.feet==null)?f.x:turn*(f.x-X)})}
    const socket=s=>rot([s*32,0],lean*lie);
    // A planted foot wins over the pelvis; a free foot follows it.
    for(let pass=0;pass<8;pass++)for(const [k,s] of SIDES){
      const b=boots[k];if(!b.contact)continue;
      const r=socket(s),dx=b.end[0]-hip[0]-r[0],dy=b.end[1]-hip[1]-r[1],d=hypot(dx,dy);
      if(d>REACH){hip[0]+=dx*(d-REACH)/d;hip[1]+=dy*(d-REACH)/d}
    }
    for(const [k,s] of SIDES){
      const r=socket(s),root=[hip[0]+r[0],hip[1]+r[1]],b=boots[k];let dx=b.end[0]-root[0],dy=b.end[1]-root[1],d=hypot(dx,dy);
      if(d<14){for(const q of [b.end,b.toe,b.heel])q[1]+=14-dy;dx=b.end[0]-root[0];dy=b.end[1]-root[1];d=hypot(dx,dy)}
      if(d>REACH){const u=REACH/d-1;for(const q of [b.end,b.toe,b.heel]){q[0]+=dx*u;q[1]+=dy*u}}
      p.legs[k]={...StickAct.chain(root,b.end,155,155,-1),...b};
    }
    Object.assign(p,{hip,lean,tilt,stretch,headScale:head,headShift:shift,lie});
    a.x=x;a.flip=flip;a.y=oy;a.scale=scale;a.z=(ch.z??0)*w;
    // Points of the drawn figure in world space.
    const hy=lerp(hip[1]*M.leg,hip[1],lie),T=M.torso*stretch;
    const W=([u,v])=>[x+flip*u*scale,oy+v*scale],body=(u,v)=>{const q=rot([u+27*M.stoop*(v/235),-v],lean);return W([hip[0]+q[0],hy+q[1]])};
    const hv=320*T+M.head,skull=rot([shift[0]+60*M.stoop,-hv+shift[1]],lean);
    const face=(u,v)=>{const q=rot([u*head[0],v*head[1]],lean+tilt);return W([hip[0]+skull[0]+q[0],hy+skull[1]+q[1]])};
    const S={f:flip,scale,oy,z:a.z,hip:W([hip[0],hy]),belly:body(0,95*T),chest:body(0,200*T),shoulder:body(0,235*T),head:face(0,0),face,body,hand:{},lean};
    const l=p.legs.R;S.knee=W([l.joint[0],l.joint[1]*M.leg]);
    S.sock=s=>{const q=rot([s*12,-235*T],lean);return [hip[0]+q[0],hy+q[1]]};
    S.local=([X,Y])=>[(X-x)/(flip*scale),(Y-oy)/scale];S.W=W;
    return {S,rest};
  }
  function solveArms(a,ch,w,M,{S,rest},other,t){
    const p=a.pose,floorY=-34-(ch.support??0);p.armLength={};p.contact={L:w,R:w};
    for(const [i,[k,s]] of SIDES.entries()){
      const root=S.sock(s),len=ch['len'+k]??1,keys=ch[k]??[[0,REST[k]]];
      const place=v=>{
        if(typeof v==='function'){const q=S.local(v(S,other));return {end:q,bend:v.bend??1}}
        const [u,f]=v,la=140*len*M.arm,lb=130*len*M.arm;
        return {end:[root[0]+la*sin(u-S.lean)+lb*sin(f-S.lean),root[1]+la*cos(u-S.lean)+lb*cos(f-S.lean)],bend:f>=u?1:-1};
      };
      let now;
      if(t<=keys[0][0])now=place(keys[0][1]);
      else{
        now=place(keys.at(-1)[1]);
        for(let j=1;j<keys.length;j++){
          const [b,y,e='s']=keys[j],[c,x]=keys[j-1];if(t>b)continue;
          const u=eases[e]((t-c)/(b-c));
          if(Array.isArray(x)&&Array.isArray(y))now=place(mix(x,y,u));
          else{const P=place(x),Q=place(y);now={end:mix(P.end,Q.end,u),bend:u<.5?P.bend:Q.bend}}
          break;
        }
      }
      // The clip takes over from the wrist's own place, not from the drawn shoulder.
      const idle=place(rest[i]);let end=mix(mix(p.arms[k].end,idle.end,w),now.end,w);
      if(end[1]>floorY)end[1]=floorY;
      // The neutral skeleton must reach the same point as the drawn one.
      const old=p.arms[k],q0=rot([s*73*(1-.6*(p.lie??0)),-235*(p.stretch??1)],p.lean),R=[p.hip[0]+q0[0],p.hip[1]+q0[1]];
      let dx=end[0]-R[0],dy=end[1]-R[1],d=hypot(dx,dy);const L=max(1,lerp(1,len,w),d/267);
      if(d<14*L){const g=14*L/max(d,1e-3);if(d<1e-3){dy=14*L;dx=0}else{dx*=g;dy*=g}end=[R[0]+dx,R[1]+dy]}
      p.arms[k]=StickAct.chain(R,end,140*L,130*L,w<.02?Math.sign((old.end[0]-old.root[0])*(old.joint[1]-old.root[1])-(old.end[1]-old.root[1])*(old.joint[0]-old.root[0]))||1:now.bend);p.armLength[k]=L;
      const h=p.props.hands[k],dir=atan2(end[0]-root[0],end[1]-root[1]),bent=atan2(end[0]-p.arms[k].joint[0],end[1]-p.arms[k].joint[1]);
      h.grip=lerp(h.grip,ch.grip?.[k]??.9,w);h.size=1+((ch.size?.[k]??1.2)-1)*w;h.point=(ch.point?.[k]??0)*w;h.turn=lerp(h.turn,PI-bent,w);
      S.hand[k]=S.W(end);
    }
    const layer=k=>w<.001?null:ch.front?.includes(k)?'front':ch.near?.includes(k)?'body':null;
    p.layers={L:layer('L'),R:layer('R')};
    const f=p.face;
    if(f&&ch.face){
      const goal=StickAct.face(t,ch.face.map(([at,n,d])=>[at,StickAct.hasExpression(n)?n:'surprise',d])).acting;
      f.acting=goal.map((v,i)=>lerp(f.acting[i]??0,v,w));
      if(ch.talk)f.acting[8]=max(f.acting[8],ch.talk*w);
      if(f.look)f.look=mix(f.look,ch.look??[.75,.05],w);
      if(f.yaw!=null)f.yaw=lerp(f.yaw,.35,w);
      f.blink=(f.blink??0)*(1-w);
    }
    p.gagWeight=w;
  }
  // Mutates both poses. `u` is clip progress 0..1; a longer or shorter
  // command simply plays the clip slower or faster.
  function apply(name,u,{actor,target,actorIndex=0,targetIndex=1,prop,clip,time,extra}={}){
    const n=resolve(name),c=clip??clips[n];if(!c||!actor?.pose)return;
    const t=time??clamp(u)*c.n,b=!c.solo&&target?.pose&&actorIndex!==targetIndex?target:null;
    const x0=actor.x,dir=actor.flip,g=b?(b.x-x0)*dir:760;
    const A=measure(actor.style),B=b?measure(b.style):{leg:1,torso:1,arm:1,stoop:0,head:145};
    const K={g,dir,n:c.n,A,B,x:s=>x0+dir*s,d:sep=>max(60,g-sep),...extra};
    const w=pulse(t,0,.12,c.n-.16,c.n),q=c.run(t,K);
    const sa=solveBody(actor,q.A,w,A);
    // Without a partner the second half of the scene is a neutral stand-in.
    const ghost=()=>{const p={hip:[0,-326],lean:.03,tilt:0,legs:{},arms:{},props:{hands:{}}};for(const [k,s] of SIDES){p.arms[k]=StickAct.chain([s*73,-561],[s*73+60,-320],140,130,1);p.props.hands[k]={grip:.9,turn:0}}return {x:K.x(g),flip:-dir,pose:p}};
    const bb=b??(q.B?ghost():null),sb=bb?solveBody(bb,q.B,w,B):null;
    const still=(x,f,M)=>{const T=M.torso,h=-322*M.leg;return {f,hip:[x,h],belly:[x,h-95*T],chest:[x,h-200*T],shoulder:[x,h-235*T],head:[x,h-320*T-M.head]}};
    solveArms(actor,q.A,w,A,sa,sb?.S??sa.S,t);
    if(sb)solveArms(bb,q.B,w,B,sb,sa.S,t);
    const P={A:sa.S,B:sb?.S,A0:still(x0,dir,A),B0:still(K.x(g),-dir,B)};
    const props=(q.props?.(P,K)??[]).map(p=>({...p,visible:true,foreground:!!p.front,interactionTime:t}));
    for(const [a,on] of [[actor,true],[b,!!b]])if(on){a.pose.interaction=n;a.pose.interactionProgress=clamp(u)}
    actor.pose.interactionProps=props;
  }
  // Everything to draw besides the actors, already in world space.
  function state(name,u,{actor}={}){
    return actor?.pose?.interactionProps??[];
  }
  // Room the clip needs around the actor's mark, for fixed cameras.
  function extent(name,gap=760){
    const n=resolve(name),g=gap;
    const x={slipperThrow:[-420,g+960],slapBonk:[-420,g+560],pushFall:[-380,g+1230],chase:[min(-330,g/2-980),max(g+330,g/2+980)],hug:[-380,g+380],highFiveMiss:[-560,g+560],dragArm:[-620,g+520],carryBack:[-760,g+400],whisper:[-380,g+480],tugOfWar:[-1080,g+1080],
      runCircles:[-340,1120],hide:[-380,900],sitEat:[-430,720],sleepJolt:[-880,760],packSuitcase:[-940,1080],plugSocket:[-960,900],handshake:[-380,760]}[n]??[-380,g+380];
    return {x,top:{hug:-1330,whisper:-1330,carryBack:-1330,sleepJolt:-1450,packSuitcase:-1500,highFiveMiss:-1250,pushFall:-1200,slipperThrow:-1180,hide:-1330}[n]??-1130};
  }

  // ---------------------------------------------------------- comic props
  // World units: outlines match the 17-unit ink of the figures.
  const LW=15,ink=()=>INK;
  const path=(c,pts,close=true)=>{c.beginPath();pts.forEach((p,i)=>p.length===2?(i?c.lineTo(...p):c.moveTo(...p)):p.length===4?c.quadraticCurveTo(...p):c.bezierCurveTo(...p));if(close)c.closePath()};
  const fill=(c,col,lw=LW)=>{c.fillStyle=col;c.fill();if(lw){c.lineWidth=lw;c.strokeStyle=ink();c.lineJoin=c.lineCap='round';c.stroke()}};
  const box=(c,x,y,w,h,r,col,lw=LW)=>{rrect(c,x,y,w,h,r);fill(c,col,lw)};
  const cable=(c,pts,w,col)=>{path(c,pts,false);c.lineCap=c.lineJoin='round';c.lineWidth=w+18;c.strokeStyle=ink();c.stroke();c.lineWidth=w;c.strokeStyle=col;c.stroke()};
  // Closed hand over a prop; the same art as every other hand.
  const fist=(c,x,y,turn,skin,flip=1)=>{c.save();c.translate(x,y);c.rotate(turn);c.scale(flip,1);StickHands.draw(c,{grip:1,skin});c.restore()};
  const art={
    puff(c,o){
      const n=7,r=o.r,R=rng(o.seed*31+7),b=[];for(let i=0;i<n;i++){const a=i/n*TAU;b.push([cos(a)*r*.62,sin(a)*r*.42,r*(.42+.2*R())])}
      for(const [k,col] of [[1,ink()],[0,'#f4ead7']]){c.beginPath();for(const [x,y,q] of b){c.moveTo(x+q,y);c.arc(x,y,q+k*11,0,TAU)}c.rect(-r*.5,-r*.35,r,r*.7);c.fillStyle=col;c.fill()}
    },
    rays(c,o){for(let i=0;i<9;i++){const a=i/9*TAU+.3,q=o.r*(i%2?1.12:1);c.beginPath();c.moveTo(cos(a)*q,sin(a)*q);c.lineTo(cos(a)*q*1.38,sin(a)*q*1.38);c.lineWidth=17;c.lineCap='round';c.strokeStyle=ink();c.stroke()}},
    ring(c,o){c.beginPath();c.arc(0,0,o.r,0,TAU);c.lineWidth=26;c.strokeStyle='#fff';c.stroke();c.lineWidth=10;c.strokeStyle=ink();c.stroke()},
    // A crescent that follows a swinging hand.
    swoosh(c,o){
      const {r,a0,a1}=o;if(a1-a0<.08)return;
      c.beginPath();c.arc(0,0,r,a0,a1);c.arc(r*.10*cos(a0),r*.10*sin(a0),r*.70,a1,a0,true);c.closePath();c.fillStyle='rgba(255,255,255,.88)';c.fill();c.lineWidth=11;c.strokeStyle=ink();c.lineJoin='round';c.stroke();
      for(const q of [.80,.90]){c.beginPath();c.arc(0,0,r*q,a0+.35*(a1-a0),a1-.05);c.lineWidth=7;c.strokeStyle='rgba(34,28,34,.55)';c.stroke()}
    },
    whirl(c,o){for(let i=0;i<4;i++){const y=-190+i*130,r=250-26*i,a=o.t*30+i*1.3;c.beginPath();c.ellipse(0,y,r,r*.24,0,a,a+3.6);c.lineWidth=24;c.lineCap='round';c.strokeStyle='#fff';c.stroke();c.lineWidth=9;c.strokeStyle=ink();c.stroke()}},
    orbit(c,o){if(o.s<.02)return;for(let i=0;i<4;i++){const a=o.t*6+i*TAU/4,z=sin(a);c.save();c.translate(cos(a)*205,z*52);c.scale(.8+.25*z,.8+.25*z);c.beginPath();for(let k=0;k<10;k++){const q=k*PI/5-PI/2+o.t*2,r=k%2?21:48;k?c.lineTo(cos(q)*r,sin(q)*r):c.moveTo(cos(q)*r,sin(q)*r)}c.closePath();fill(c,'#ffd23a',11);c.restore()}},
    strain(c,o){for(let i=-1;i<2;i++){const u=(o.t*2.4+i*.33+1)%1;c.save();c.rotate(i*.75);c.translate(0,-60-90*u);c.globalAlpha*=1-u;path(c,[[0,-38],[26,6,0,24],[-26,6,0,-38]]);fill(c,'#8fd8ff',10);c.restore()}},
    sweat(c,o){for(let i=0;i<4;i++){const u=(o.t*1.9+i/4)%1,s=i%2?1:-1;c.save();c.translate(s*(150+150*u),-150-120*u+190*u*u);c.rotate(s*(.9+u));c.globalAlpha*=1-u;path(c,[[0,-42],[30,6,0,27],[-30,6,0,-42]]);fill(c,'#8fd8ff',10);c.restore()}},
    scratch(c,o){c.beginPath();c.moveTo(o.x2-o.x,0);for(let i=1;i<=8;i++)c.lineTo(lerp(o.x2-o.x,0,i/8),(i%2?4:-4));c.lineWidth=8;c.lineCap='round';c.strokeStyle='rgba(60,30,25,.75)';c.stroke()},
    psst(c,o){
      // Whispered scribble in a small bubble pointing at the ear.
      c.save();const b=1+.05*sin(o.t*20);c.scale(b,b);path(c,[[-40,62],[-8,132],[34,58]]);fill(c,'#fff',13);ellipse(c,0,0,176,78);fill(c,'#fff',13);path(c,[[-32,56],[-8,116],[26,54]]);c.fillStyle='#fff';c.fill();
      for(const y of [-22,20]){c.beginPath();for(let i=0;i<=24;i++){const x=-112+i*(y<0?9.4:7.6);const v=y+13*sin(i*1.1+o.t*16);i?c.lineTo(x,v):c.moveTo(x,v)}c.lineWidth=11;c.lineCap=c.lineJoin='round';c.strokeStyle=ink();c.stroke()}
      c.restore();
    },
    rope(c,o){
      const dx=o.b[0]-o.a[0],my=o.sag*(1)+(o.wave||0),mid=[(o.a[0]+o.b[0])/2,(o.a[1]+o.b[1])/2+my];
      const run=[o.tailA,[o.ha[0],o.ha[1]],[o.a[0],o.a[1]],[mid[0],mid[1]+my,o.b[0],o.b[1]],[o.hb[0],o.hb[1]],o.tailB];
      c.save();cable(c,run,30,'#d9a860');c.setLineDash([16,24]);path(c,run,false);c.lineWidth=9;c.strokeStyle='#8f6330';c.stroke();c.restore();
      c.save();c.translate(...mid);path(c,[[-24,-26],[24,-26],[24,24],[52,120],[0,92],[-52,120],[-24,24]]);fill(c,'#e5402f',13);c.restore();
      // Fists stay over the rope.
      for(const [h,i] of [[o.a,0],[o.ha,0],[o.b,1],[o.hb,1]])fist(c,h[0],h[1],0,o.skins?.[i],i?1:-1);
    },
    ropeEnd(c,o){const u=min(1,o.u),d=o.dir,[x,y]=o.a,fy=min(-22,y+230*u);cable(c,[[x,y],[x+d*(190-60*u),y-120*sin(PI*u)+60*u,x+d*(270-70*u),fy]],30,'#d9a860');for(const k of [-1,0,1]){c.beginPath();c.moveTo(x+d*(270-70*u),fy);c.lineTo(x+d*(320-70*u),fy+k*26);c.lineWidth=9;c.strokeStyle='#8f6330';c.lineCap='round';c.stroke()}},
    track(c,o){if(o.alpha<=0)return;c.save();c.setLineDash([90,60]);c.lineDashOffset=-o.turn*620;for(const k of [1,.8]){ellipse(c,0,0,o.rx*k,o.ry*k);c.lineWidth=k===1?15:9;c.lineCap='round';c.strokeStyle='rgba(255,250,235,.85)';c.stroke()}c.restore()},
    crate(c,o){
      const {w,h}=o;c.rotate(o.rot||0);box(c,-w/2,-h,w,h,12,'#c98d4e',17);
      for(let i=0;i<4;i++){const y=-h+62+i*(h-90)/4;c.beginPath();c.moveTo(-w/2+44,y+24);c.lineTo(w/2-44,y+24);c.lineWidth=8;c.strokeStyle='#8d5a2c';c.stroke()}
      path(c,[[-w/2+40,-70],[w/2-88,-h+40],[w/2-40,-h+40],[w/2-40,-h+88],[-w/2+88,-40],[-w/2+40,-40]]);fill(c,'#dca765',12);
      for(const y of [-h,-52])box(c,-w/2-14,y,w+28,54,8,'#dca765',14);for(const x of [-w/2-4,w/2-44])box(c,x,-h+48,48,h-96,6,'#dca765',14);
      for(const x of [-w/2+18,w/2-18])for(const y of [-h+27,-25]){circle(c,x,y,8);c.fillStyle=ink();c.fill()}
      c.fillStyle='rgba(50,20,30,.14)';c.fillRect(w*.18,-h+8,w*.32,h-14);
    },
    fingers(c,o){c.save();c.scale(1.15,1.15);StickHands.peek(c,o.skin);c.restore()},
    quake(c,o){for(const k of [0,1]){c.beginPath();const y=-k*34+6*sin(o.t*60);c.moveTo(-48,y);c.quadraticCurveTo(-24,y-26,0,y);c.quadraticCurveTo(24,y+26,48,y);c.lineWidth=12;c.lineCap='round';c.strokeStyle=ink();c.stroke()}},
    stool(c){for(const x of [-88,88]){path(c,[[x*.72-14,-205],[x*.72+14,-205],[x+16,0],[x-16,0]]);fill(c,'#8d5a34',13)}box(c,-88,-100,176,24,8,'#a56c40',12);box(c,-122,-232,244,44,18,'#d0563f',15)},
    table(c){for(const x of [-205,205])box(c,x-19,-316,38,316,8,'#8d5a34',14);box(c,-275,-344,550,46,14,'#c98d4e',16);ellipse(c,0,-350,150,20);fill(c,'#fdfcf6',13);ellipse(c,0,-354,102,10);c.fillStyle='#d9e6ea';c.fill()},
    slice(c,o){
      // Tip points at the eater. Bites eat into the tip.
      const L=370,cut=-L*.62+o.eaten*L*.86;c.save();c.scale(1.0,1.0);
      const body=()=>{c.beginPath();c.moveTo(118,-92);if(o.eaten<=0){c.lineTo(-L*.62,6);c.lineTo(118,104)}else{const k=(118-cut)/(118+L*.62),y0=lerp(-92,6,1-0)*0+lerp(-92,6,k),y1=lerp(104,6,k),n=3;c.lineTo(cut,y0);for(let i=0;i<n;i++){const a=lerp(y0,y1,i/n),b=lerp(y0,y1,(i+1)/n);c.quadraticCurveTo(cut+34,(a+b)/2,cut,b)}c.lineTo(118,104)}c.closePath()};
      body();fill(c,'#ffd35a',16);c.save();body();c.clip();for(const [x,y,r] of [[60,-32,31],[36,48,29],[-44,4,27],[-120,6,20]]){circle(c,x,y,r);fill(c,'#d8452f',9)}for(const [x,y] of [[-6,-34],[88,16],[-84,24]]){circle(c,x,y,9);c.fillStyle='#4f9c4a';c.fill()}c.restore();
      if(o.eaten<1){rrect(c,102,-112,58,236,28);fill(c,'#c9803a',16)}
      for(const [x,l] of [[40,56],[-20,38]])if(x>cut+20){rrect(c,x,lerp(104,6,(118-x)/(118+L*.62))-6,20,l,10);fill(c,'#ffd35a',10)}
      if(o.held)fist(c,130,18,-PI/2,o.skin,1)
      c.restore();
    },
    crumbs(c,o){for(let i=0;i<9;i++){const a=-2.6+i*.55,u=o.t/.4,r=o.still?70+i*11:220*u;const x=o.still?(i-4)*22:cos(a)*r+60*u,y=o.still?-4+(i%3)*4:sin(a)*r+260*u*u;c.save();c.translate(x,y);c.rotate(i+u*5);rrect(c,-9,-8,18+(i%3)*5,16,5);fill(c,i%3?'#e3a34b':'#d8452f',7);c.restore()}},
    burp(c,o){art.puff(c,{r:o.r,seed:3});for(const k of [-1,0,1]){c.beginPath();c.arc(k*o.r*.4,4,o.r*.16,0,PI*1.5);c.lineWidth=9;c.strokeStyle='#7d8f4e';c.stroke()}},
    bed(c,o){
      box(c,-560,-o.h-250,62,o.h+250,18,'#8d5a34');box(c,470,-o.h-70,50,o.h+70,14,'#8d5a34');box(c,-520,-o.h+38,1010,58,10,'#a56c40');for(const x of [-470,400])box(c,x,-58,46,58,8,'#8d5a34',13);
      box(c,-510,-o.h,990,62,26,'#f6f2ea');path(c,[[-500,-o.h+6],[-520,-o.h-88,-400,-o.h-84],[-270,-o.h-96,-262,-o.h-30],[-262,-o.h+8,-330,-o.h+8]]);fill(c,'#cfe3f5');
    },
    blanket(c,o){
      if(o.w<20)return;const w=o.w,h=o.bump;path(c,[[-w*.62,30],[-w*.60,-h*.9,-w*.36,-h*1.08],[-w*.05,-h*1.2,w*.25,-h*.78],[w*.46,-h*1.0,w*.52,-h*.4],[w*.56,20,w*.55,74],[-w*.6,74]]);fill(c,'#5b86c9',16);
      c.save();c.clip();for(let i=-4;i<5;i++){c.beginPath();c.moveTo(i*80+30,-h*1.5);c.lineTo(i*80-20,90);c.lineWidth=20;c.strokeStyle='rgba(255,255,255,.25)';c.stroke()}c.restore();
      path(c,[[-w*.62,30],[-w*.60,-h*.9,-w*.36,-h*1.08],[-w*.26,-h*1.12],[-w*.42,-h*.7,-w*.50,52]]);fill(c,'#f6f2ea',13);
    },
    cloth(c){path(c,[[-190,-60],[-90,-130,20,-70],[120,-20,200,-80],[190,40,150,110],[40,50,-60,110],[-140,120,-210,60],[-170,0,-190,-60]]);fill(c,'#5b86c9',16);path(c,[[-120,-70],[-60,-20,-110,60]],false);c.lineWidth=16;c.strokeStyle='rgba(255,255,255,.45)';c.stroke()},
    stand(c){for(const x of [-80,58])box(c,x,-190,24,190,6,'#8d5a34',12);box(c,-110,-222,220,42,10,'#c98d4e')},
    ringing(c,o){for(const s of [-1,1])for(const k of [0,1,2]){c.save();c.scale(s,1);c.beginPath();c.arc(20,-20,185+k*46+8*sin(o.t*50),-.72,.18);c.lineWidth=15;c.lineCap='round';c.strokeStyle=k%2?'#e5402f':ink();c.stroke();c.restore()}},
    zed(c,o){const s=o.size/100;c.rotate(o.rot);const z=()=>path(c,[[-34*s,-40*s],[34*s,-40*s],[-34*s,40*s],[34*s,40*s]],false);z();c.lineCap=c.lineJoin='round';c.lineWidth=36*s;c.strokeStyle='#fff';c.stroke();z();c.lineWidth=19*s;c.strokeStyle='#3f5fa8';c.stroke()},
    // Open-topped case hinged at the far side.
    suitcase(c,o){
      const w=430,h=150;c.scale(1,o.squash??1);
      c.save();c.translate(w/2-14,-h);c.rotate(o.lid);box(c,-w+18,-54,w-10,62,22,'#b8402f',17);for(const x of [-w+96,-96])box(c,x-18,-56,36,64,6,'#7a4a35',11);c.restore();
      if(o.fill>0){c.save();const f=o.fill,open=clamp((o.lid-.1)/.5);
        for(const [x,r,col] of [[-120,60,'#5b9bd9'],[-36,78,'#f2c23c'],[58,70,'#7bbf6a'],[132,52,'#e5533d']]){ellipse(c,x,-h+22-(70*open+4)*f,r,(58*open+22)*f+6,.2);fill(c,col,12)}
        if(open<.7)for(const [x,s,col] of [[-150,-1,'#5b9bd9'],[40,1,'#f2c23c'],[150,1,'#7bbf6a']]){path(c,[[x-24,-h+4],[x-34+s*14,-h+58,x+s*20,-h+72],[x+36,-h+60,x+26,-h+4]]);fill(c,col,11)}c.restore()}
      box(c,-w/2,-h,w,h,24,'#d14f3b',17);for(const x of [-w/2+78,w/2-78]){box(c,x-20,-h,40,h,4,'#7a4a35',11);box(c,x-26,-h+34,52,36,8,'#f2c23c',11)}
      path(c,[[-46,-h+72],[-46,-h+112,0,-h+112],[46,-h+112,46,-h+72]],false);c.lineWidth=30;c.strokeStyle=ink();c.lineCap='round';c.stroke();c.lineWidth=13;c.strokeStyle='#e9b949';c.stroke();
      c.fillStyle='rgba(50,10,30,.16)';c.fillRect(w*.26,-h+8,w*.22,h-16);
    },
    slipper(c){
      path(c,[[-150,14],[-164,-22,-120,-28],[-40,-34,20,-22],[90,-14,140,-20],[172,-14,162,14],[150,38,100,36],[-100,40],[-146,40,-150,14]]);fill(c,'#8d4a2b',15);
      path(c,[[-140,-14],[0,-24,150,-10]],false);c.lineWidth=11;c.strokeStyle='#f0c48a';c.stroke();
      path(c,[[-6,-22],[6,-112,74,-108],[142,-98,158,-14],[70,-4,-6,-22]]);fill(c,'#e2603f',15);circle(c,78,-62,19);fill(c,'#ffd23a',9);
    },
    shirt(c,o){path(c,[[-54,-82],[-22,-66,0,-66],[22,-66,54,-82],[122,-34],[92,16],[62,-4],[62,88],[-62,88],[-62,-4],[-92,16],[-122,-34]]);fill(c,o.color,14);c.beginPath();c.moveTo(-62,34);c.lineTo(62,34);c.lineWidth=16;c.strokeStyle='rgba(255,255,255,.6)';c.stroke()},
    pants(c,o){path(c,[[-62,-88],[62,-88],[84,92],[18,92],[0,-18],[-18,92],[-84,92]]);fill(c,o.color,14);c.beginPath();c.moveTo(-60,-66);c.lineTo(60,-66);c.lineWidth=11;c.strokeStyle=ink();c.stroke()},
    sock(c,o){path(c,[[-34,-84],[34,-84],[34,10],[96,34,84,76],[40,96,-20,76],[-46,60,-34,10]]);fill(c,o.color,14);c.beginPath();c.moveTo(-32,-56);c.lineTo(32,-56);c.lineWidth=16;c.strokeStyle='#fff';c.stroke()},
    socket(c,o){box(c,-95,-125,190,250,34,o.lit?'#fff6bf':'#fdfcf6',17);circle(c,0,0,72);fill(c,o.lit?'#ffe14d':'#e4e1d8',13);for(const y of [-28,28]){circle(c,0,y,14);c.fillStyle=ink();c.fill()}},
    plug(c,o){
      const f=o.flip,t=[(o.tail[0]-o.x)*f/o.s,(o.tail[1]-o.y)/o.s];
      cable(c,[[-150,0],[-330,30,-300,t[1]*.55],[-250,t[1]*1.02,t[0]*.55,t[1]],[t[0]*.8,t[1]-10,t[0],t[1]]],17,'#4a4a5c');
      for(const y of [-28,28]){rrect(c,-4,y-9,54,18,5);fill(c,'#c9ced6',10)}
      path(c,[[-4,-62],[-76,-62],[-120,-46,-128,-22],[-160,-18],[-160,18],[-128,22],[-120,46,-76,62],[-4,62]]);fill(c,'#fdfcf6',16);
      fist(c,-94,0,0,o.skin,1)
    },
    flash(c,o){c.rotate(o.rot);c.beginPath();for(let i=0;i<28;i++){const a=i/28*TAU,r=o.r*(i%2?.68:1+.12*sin(i*5));i?c.lineTo(cos(a)*r,sin(a)*r):c.moveTo(cos(a)*r,sin(a)*r)}c.closePath();fill(c,o.color,17)},
    bolt(c){path(c,[[-20,-95],[34,-95],[8,-22],[44,-22],[-28,95],[-6,14],[-44,14]]);fill(c,'#ffe14d',13)}
  };
  function draw(c,p){
    if(!p?.visible)return;
    c.save();
    try{
      if(p.fx){if(typeof StickComicFx!=='undefined')StickComicFx[p.fx](c,p)}
      else if(p.art){
        c.globalAlpha*=clamp(p.alpha??1);
        const world=['rope','ropeEnd'].includes(p.art),s=['orbit','rope','ropeEnd'].includes(p.art)?1:p.s??1;
        if(!world)c.translate(p.x,p.y);
        if(p.art==='orbit')c.scale(max(.001,p.s),max(.001,p.s));
        if(!world){if(p.rot&&!['crate','zed','flash'].includes(p.art))c.rotate(p.rot);c.scale((p.flip??1)*s,s)}
        art[p.art](c,p);
      }else if(typeof StickComicProps!=='undefined'&&StickComicProps.ids.includes(p.item)){
        StickComicProps.draw(c,p.item,{x:p.center[0],y:p.center[1],rot:p.angle||0,s:max(.001,p.s??2.4),flip:p.flip??1,shadow:false,anchor:p.anchor??'grip',lw:6});
      }
    }finally{c.restore()}
  }
  // Solver and drawing helpers shared with the solo clips in gag-motions.js.
  const kit=Object.freeze({gait,flop,plop,pop,bang,puffs,birds,path,fill,box,cable});
  return Object.freeze({names,durations,aliases,resolve,has,duration,solo,markers,extent,apply,state,draw,kit});
})();
