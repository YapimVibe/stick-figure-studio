// Character-driven alternatives to the five standalone channel overlays.
// Sample in normalized source time. All joints use the 1000-unit rig.
const StickPerformance=(()=>{
  'use strict';
  const profiles={
    bulb:[3.2,{notice:.21,burst:.56,shield:.655,recover:.88}],
    search:[4.8,{duck:.24,hidden:.32,clear:.61,escape:.68,land:.9872}],
    border:[4.4,{line:.21,stop:.38,check:.52,cross:.61,land:.9136}],
    rescue:[4.2,{offer:.17,clasp:.35,pull:.45,restore:.57,stand:.75,release:.84}],
    coins:[3.6,{toss1:.32,toss2:.49,toss3:.66,catch1:.58,catch2:.75,catch3:.92}]
  };
  const {sin,cos,PI}=Math;
  const sides=['L','R'];
  const point=(m,[x,y])=>[m.x+m.flip*m.s*x/1000,m.y+m.s*y/1000];
  let sample;
  StickSequence.extend(({add,mix,rotate,track,ramp,pulse,foot,pivot,heel,toe})=>{
    const sole=x=>foot([x,-20],0,'sole');
    const vector=(r,l)=>[l*sin(r),l*cos(r)];
    function rig(hip,lean,face,tilt,boots={L:sole(-90),R:sole(90)}){
      const legs={},arms={};
      for(const k of sides){
        const shoe=boots[k];
        legs[k]={...StickAct.chain(hip,shoe.end,155,155,-1),...shoe};
      }
      return {hip,lean,face,tilt:tilt-.78*lean,legs,arms,offset:0,props:{hands:{}}};
    }
    // A free arm rotates about the shoulder. A held object or shared hand
    // instead supplies a fixed wrist target and the elbow is solved from it.
    function arm(m,k,a,b,grip=.74,turn=2.5,target){
      const side=k==='L'?-1:1;
      const root=add(m.hip,rotate([side*74,-235],m.lean));
      const joint=add(root,vector(a,140));
      m.arms[k]=target?StickAct.chain(root,target,140,130,1):{root,joint,end:add(joint,vector(b,130))};
      m.props.hands[k]={grip,turn};
    }
    function actor(x,y,s,flip,pose){return {x,y,s,flip,pose}}
    function flinch(u,flip){
      const shock=pulse(u,.573,.635,.66,.81),braced=pulse(u,.586,.655,.704,.923);
      const proud=pulse(u,.05,.23,.47,.565);
      const face=StickAct.face(u,[[0,'focus',0],[.19,'relief',.065],[.435,'doubt',.06],
        [.571,'surprise',.028],[.614,'strain',.027],[.708,'fear',.052],[.855,'tired',.09]],
        [.76-.37*shock,-.75+.99*ramp(u,.75,.94)],pulse(u,.575,.598,.677,.706));
      const m=rig([12*proud-28*shock,-296+64*braced],.07*proud-.19*shock+.055*braced,
        face,-.14*proud+.26*braced+.11*ramp(u,.8,.93));
      arm(m,'L',-.44-.45*proud-.83*shock,.12+.42*proud-.82*shock,.71-.61*shock,-2.23);
      arm(m,'R',.22+.37*proud+2.11*pulse(u,.573,.64,.705,.875),.63+1.15*proud+2.86*braced,
        .84-.78*braced,2.3-2.18*braced-.9*proud);
      m.props.front=true;
      return {actors:[actor(540-flip*248,1430,665,flip,m)]};
    }
    // The rear foot rolls off its toe, swings, then lands on the heel.
    // The opposite boot stays in stage space through the entire step.
    function stride(u,first,last,n,base){
      const count=n*clamp((u-first)/(last-first)),j=Math.min(n-1,Math.floor(count)),v=count-j;
      const k=j%2?'R':'L',sign=j%2?-1:1,x=base+180*j;
      const start=x-90,end=x+270,off=.2,land=.84;
      const push=.39*ramp(v,0,off),touch=-.22*(1-ramp(v,land,1));
      const rear=pivot([start+toe[0],0],push,'toe'),front=pivot([end+heel[0],0],touch,'heel');
      const shoes={L:sole(x+90),R:sole(x+90)};
      if(v<=off)shoes[k]=v===0?sole(start):rear;
      else if(v>=land)shoes[k]=v===1?sole(end):front;
      else{
        const w=ramp(v,off,land),p=mix(rear.end,front.end,w);
        p[1]-=51*4*w*(1-w);
        shoes[k]=foot(p,lerp(push,touch,w));
      }
      const lift=sin(PI*v)**2;
      // Ease only the start and stop. The hip must keep moving across footfalls.
      const travel=track(v,[[0,0,j===0?0:1],[1,1,j===n-1?0:1]]);
      const weight=sin(PI*count/n);
      return {shoes,hip:[x+180*travel,-296-22*lift],swing:sign*cos(PI*v)*weight,weight};
    }
    function travel(kind,u,flip,borderX){
      const hide=kind==='search';
      const walking=hide?(u<.5?stride(u,0,.24,2,-360):stride(u,.68,1,4,0)):
        (u<.5?stride(u,.04,.38,2,-360):stride(u,.61,.94,2,0));
      const {shoes,hip,weight,swing}=walking;
      const crouch=hide?pulse(u,.232,.32,.61,.695):pulse(u,.36,.41,.422,.48)*.18;
      const check=hide?0:pulse(u,.29,.423,.55,.69);
      const lean=(hide ? .16:.07)*weight+.32*crouch+.136*check;
      hip[0]-=crouch*75+check*5;
      hip[1]+=crouch*188+check*12;
      const face=hide?
        StickAct.face(u,[[0,'focus',0],[.18,'fear',.053],[.58,'focus',.075],[.71,'effort',.06]],
          [.82-1.67*pulse(u,.135,.226,.465,.61),-.11-.63*pulse(u,.17,.29,.53,.635)],pulse(u,.25,.267,.276,.292)):
        StickAct.face(u,[[0,'calm',0],[.29,'surprise',.064],[.428,'doubt',.055],[.565,'focus',.054],[.875,'relief',.077]],
          [.74-1.42*pulse(u,.3,.394,.446,.549),.94*pulse(u,.253,.346,.545,.662)],pulse(u,.53,.548,.56,.58));
      const m=rig(hip,lean,face,.27*check-.16*crouch,shoes);
      const hurry=hide?ramp(u,.61,.71):0;
      const pump=(.69+.26*hurry)*swing;
      arm(m,'L',-.51+pump-.43*crouch,.02+pump+.38*hurry+.61*crouch,.67,-2.61);
      arm(m,'R',.095-pump-.28*hurry+.36*check+.29*crouch,
        .48-pump+.51*hurry+1.22*crouch+.87*check,.78-.6*check,2.56-check);
      const s=hide?640:Math.min(780,Math.min(borderX,1080-borderX)/.668);
      const x=hide?540-flip*122:borderX;
      const result={actors:[actor(x,hide?1320:1370,s,flip,m)]};
      if(hide){
        result.cover={x:x+18*flip,y:1320,w:400,h:509};
        // Sweep the cone past the *head*, not just the pool on the floor.
        result.beam=540+flip*lerp(-1160,1980,ramp(u,.18,.73));
      }
      return result;
    }
    // The two wrists share a single world target throughout the lift.
    function rescue(u,flip){
      const pull=ramp(u,.45,.75),load=pulse(u,.365,.48,.535,.744);
      const unlock=ramp(u,.84,.975),hold=pulse(u,.35,.395,.798,.84);
      const anchor=[320+32*load,lerp(-356,-429,pull)-58*load];
      const actors=[0,1].map(i=>{
        const helper=i===1,sign=helper?-1:1;
        const extend=pulse(u,.133,.31,.35,.45);
        const lean=helper ? .236-.179*load-.196*pull:-.09+.28*extend+.322*load+.135*pull;
        const hip=helper?[34-53*load-25*pull,-266+26*load-30*pull]:
          [-36+53*extend+42*load+44*pull,-128-168*pull+11*load];
        const face=helper?StickAct.face(u,[[0,'focus',0],[.415,'effort',.065],[.716,'relief',.105]],
          [.85,.72*(1-pull)],pulse(u,.48,.505,.516,.54)):
          StickAct.face(u,[[0,'tired',0],[.133,'surprise',.058],[.293,'focus',.078],
            [.433,'effort',.061],[.719,'relief',.096]], [.85,-.7*(1-pull)],pulse(u,.075,.096,.12,.141));
        const m=rig(hip,lean,face,(helper ? .14:-.16)*(1-pull)+.08*load);
        arm(m,'L',-.53-.89*load,.06-.98*load,.72-.54*load,-2.35);
        const target=[helper?640-anchor[0]:anchor[0],anchor[1]];
        const rest=add(hip,[145,-3]);
        const reach=(helper?ramp(u,.015,.17):ramp(u,.153,.35))-unlock;
        const wrist=mix(rest,target,reach);
        wrist[1]-=45*4*reach*(1-reach);
        arm(m,'R',0,0,.63*(1-reach)+hold,2.42-1.07*reach,wrist);
        return actor(540-sign*flip*232,1350,725,sign*flip,m);
      });
      return {actors,linked:u>=.35&&u<=.84,anchor:point(actors[0],anchor)};
    }
    // One coin leaves the top of the stack at each impulse. Only its flight
    // is ballistic. All other coins share the carrying palm's transform.
    const tosses=[1,2,3].map(i=>profiles.coins[1]['toss'+i]);
    const catches=[1,2,3].map(i=>profiles.coins[1]['catch'+i]);
    const scale=625,span=684,arc=222;
    // End the preparation stroke at the exact launch velocity. Stack heights
    // differ on each throw, so every launch has a slightly different slope.
    const release=[279,-460],capture=[292,-487];
    function palm(u,receiving){
      for(const [i,start] of tosses.entries()){
        const end=catches[i],d=u-(receiving?end:start);
        if(d<-.09||d>.079)continue;
        if(receiving){
          return [track(d,[[-.09,242],[0,capture[0]],[.079,242]]),
            track(d,[[-.09,-431],[-.028,-508],[0,capture[1],1660],[.042,-389],[.079,-431]])];
        }
        const vx=(span*1000/scale-release[0]-capture[0]-48)/(end-start);
        const vy=(capture[1]-release[1]+28*(2-2*i)-4*arc*1000/scale)/(end-start);
        return [track(d,[[-.09,242],[-.048,229],[0,release[0],vx],[.027,308],[.079,242]]),
          track(d,[[-.09,-431],[-.048,-388],[0,release[1],vy],[.026,-523],[.079,-431]])];
      }
      return [242,-431];
    }
    function trader(i,u,flip){
      const receiving=i===1,dir=receiving?-1:1;
      const beats=receiving?catches:tosses;
      let dip=0,lift=0,reach=0;
      for(const at of beats){
        const d=u-at;
        dip+=receiving?pulse(d,0,.041,.047,.105):pulse(d,-.104,-.061,-.052,.003);
        lift+=receiving?pulse(d,-.104,-.037,-.016,.04):pulse(d,-.048,.024,.033,.066);
        reach+=pulse(d,-.061,.012,.031,.081);
      }
      const hip=[11*reach,-298+21*dip];
      const face=StickAct.face(u,receiving?[[0,'doubt',0],[.38,'surprise',.065],[.58,'focus',.064],[.922,'joy',.055]]:
        [[0,'calm',0],[.15,'focus',.092],[.715,'doubt',.12]],
        [.82,0],pulse(u,receiving ? .23:.728,receiving ? .247:.744,receiving ? .25:.751,receiving ? .27:.774));
      const m=rig(hip,.04+.062*reach-.03*dip,face,.09*dip-.066*lift);
      arm(m,'L',-.56-.34*reach,.09-.26*reach,.66,-2.54);
      const wrist=palm(u,receiving);
      arm(m,'R',0,0,0,PI/2,wrist);
      m.props.tray=true;
      return actor(540-dir*flip*span/2,1340,scale,dir*flip,m);
    }
    function stack(m,j,wrist=m.pose.arms.R.end){
      return point(m,add(wrist,[24,-42-28*j]));
    }
    function transfer(u,flip){
      const actors=[trader(0,u,flip),trader(1,u,flip)];
      const coins=tosses.map((start,i)=>{
        const end=catches[i];
        if(u<start)return {owner:0,center:stack(actors[0],2-i),spin:0};
        if(u>=end)return {owner:1,center:stack(actors[1],i),spin:0};
        const a=stack(actors[0],2-i,release),b=stack(actors[1],i,capture);
        const v=(u-start)/(end-start),center=mix(a,b,v);
        center[1]-=4*arc*v*(1-v);
        return {owner:null,center,spin:flip*TAU*v};
      });

      for(const [i,m] of actors.entries()){
        // The thrower anticipates the next launch while the catcher tracks
        // the leading coin through impact. Keep eye movement continuous.
        let focus=coins[0].center;
        for(let j=1;j<3;j++){
          const at=i?catches[j-1]:tosses[j]-.04;
          focus=mix(focus,coins[j].center,ramp(u,at,at+.042));
        }
        const [x,y]=focus,[hx,hy]=point(m,add(m.pose.hip,rotate([0,-465],m.pose.lean)));
        const length=Math.hypot(x-hx,y-hy);
        m.pose.face.look=[m.flip*(x-hx)/length,(y-hy)/length];
      }
      return {actors,coins};
    }
    sample=(kind,u,flip,borderX)=>{
      if(kind==='bulb')return flinch(u,flip);
      if(kind==='rescue')return rescue(u,flip);
      if(kind==='coins')return transfer(u,flip);
      return travel(kind,u,flip,borderX);
    };
    return {performance:(t,{physics})=>physics.pose};
  });
  function compile(kind,{performance,borderX=540,duration,at}){
    if(!Object.hasOwn(profiles,kind))throw RangeError('Unknown channel performance');
    if(performance!==true&&(!performance||typeof performance!=='object'||Array.isArray(performance)))
      throw RangeError('Expected performance options');
    const {flip=1,actors=[],drawActor=drawStick}=performance;
    if(![1,-1].includes(flip)||!Array.isArray(actors)||typeof drawActor!=='function'||
       (kind==='border'&&(!Number.isFinite(borderX)||borderX<220||borderX>860)))
      throw RangeError('Invalid performance placement');
    const [seconds,events]=profiles[kind];
    const cues=Object.fromEntries(Object.entries(events).map(([k,v])=>[k,v*seconds]));
    const clock=StickCueClock.bind({duration:seconds,cues},at,duration);
    if(kind==='coins'){
      clock.cues.arrivals=[1,2,3].map(i=>clock.cues['catch'+i]);
      clock.cues.departures=[1,2,3].map(i=>clock.cues['toss'+i]);
    }
    function frame(source){
      let phase=clamp(source/seconds);
      // Exact ownership on a cue must survive floating-point round trips.
      for(const [name,value] of Object.entries(events))if(Math.abs(source-cues[name])<1e-10)phase=value;
      return {phase,...sample(kind,phase,flip,borderX)};
    }
    function draw(c,state,t){
      return state.actors.map(({pose,x,y,s,flip},i)=>{
        const color=i?'#e08437':kind==='search'?'#6286aa':kind==='coins'?'#43af93':'#297990';
        return drawActor(c,{cols:[color,color],hat:'none',belt:false,...actors[i],x,y,s,flip,t,
          sequence:'performance',physics:{pose},armInFront:pose.props.front,
          hand(ctx,k,end){
            ctx.save();ctx.translate(...end);ctx.rotate(-pose.lean);ctx.scale(.001,.001);
            const {grip,turn}=pose.props.hands[k];
            if(k==='R'&&pose.props.tray){
              // Horizontal pad at y=-28 in wrist space.
              for(const [width,col] of [[31,INK],[20,'#fff5d9']]){
                line(ctx,-9,-13,57,-13,width,col);line(ctx,-8,-9,18,8,width,col);
              }
            }else StickStage.hand(ctx,grip,turn);
            ctx.restore();
          }});
      });
    }
    return {clock,frame,draw};
  }
  return Object.freeze({compile});
})();
