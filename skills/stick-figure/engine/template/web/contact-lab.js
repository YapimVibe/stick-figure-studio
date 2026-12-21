// Interaction presets. The prop positions are simulated in the same
// 1000-unit space as the stick figure. Cache only the latest take per scene.
const StickLab=(()=>{
  'use strict';
  const frames=Object.freeze({domino:115,pendulum:112,porcelain:96,lever:106});
  const settings=Object.freeze({
    domino:['spacing',82,206,2,114],
    pendulum:['swing',.54,.74,.01,.71],
    porcelain:['strength',450,1500,25,875],
    lever:['mass',.5,12,.5,5]
  });
  const cache=new Map();
  const ramp=(t,a,b)=>{const v=clamp((t-a)/(b-a));return v*v*(3-2*v)};
  const hand=t=>({x:144+144*ramp(t,.34,.71)-148*ramp(t,.74,1.2),
    y:-371-123*ramp(t,0,.38)+105*ramp(t,.74,1.2)});
  function make(name,value){
    const bodies=[{id:'floor',x:600,y:62,w:6000,h:124,fixed:true,friction:.8,bounce:.04}];
    const joints=[];
    if(name==='domino'){
      const span=6*value+330;
      bodies.push({id:'bench',x:184+span/2,y:-313,w:span,h:46,fixed:true,friction:.96,art:'bench'});
      for(let i=0;i<7;i++)bodies.push({id:'d'+i,x:302+i*value,y:-435,w:23,h:198,friction:.41,bounce:.12,art:'tile',color:i});
      bodies.push({id:'palm',r:30,...hand(0),drive:hand,bounce:.03});
    }else if(name==='pendulum'){
      const x=595,y=-929,length=625;
      bodies.push({id:'bob',x:x-length*Math.sin(value),y:y+length*Math.cos(value),r:78,
        mass:14,bounce:.47,drag:.001,release:.62,art:'bob'});
      joints.push({id:'bob',x,y,length});
      for(let j=0;j<3;j++)for(let i=0;i<2;i++)
        bodies.push({id:'box'+j+i,x:787+148*i,y:-62-124*j,w:124,h:124,
          mass:.9,bounce:.25,friction:.26,art:'box',color:j+i});
    }else if(name==='porcelain'){
      bodies.push({id:'vase',x:287,y:-452,w:148,h:198,mass:2,release:.8,
        vx:205,omega:-.13,breakSpeed:value,bounce:.27,art:'vase'});
    }else if(name==='lever'){
      bodies.push({id:'beam',x:499,y:-164,w:738,h:34,mass:1.7,bounce:.22,art:'beam'},
        {id:'rest',x:804,y:-73.5,w:88,h:147,fixed:true,art:'rest'},
        {id:'ball',x:774,y:-240,r:59,mass:.84,bounce:.39,art:'ball'},
        {id:'load',x:261,y:-474,w:129,h:129,mass:value,bounce:.19,release:.67,art:'box'});
      joints.push({id:'beam',x:499,y:-164});
    }
    const sim=StickWorld.bake({frames:frames[name],bodies,joints,gravity:2000});
    const hits=sim.events.filter(e=>e.kind==='hit');
    const impact=hits.find(e=>name==='domino'?e.b==='palm'||e.a==='palm':
      name==='pendulum'?e.a==='bob'||e.b==='bob':name==='lever'?e.a==='load'||e.b==='load':e.a==='vase'||e.b==='vase');
    const held=sim.sample(0).find(b=>b.id===({pendulum:'bob',porcelain:'vase',lever:'load'})[name]);
    const stalled=name==='domino'&&sim.sample((sim.frames-1)/30).find(b=>b.id==='d6').angle<1;
    return {...sim,impact,joints,name,value,held,stalled};
  }
  function take(name,physics={}){
    if(!Object.hasOwn(frames,name))throw RangeError('Unknown contact sequence '+name);
    const [key,min,max,,initial]=settings[name],v=physics[key]??initial;
    if(!Number.isFinite(v)||v<min||v>max)throw RangeError('Invalid '+key);
    if(cache.get(name)?.value!==v)cache.set(name,make(name,v));
    return cache.get(name);
  }
  StickSequence.extend(({add,mix,rotate,pulse,foot})=>{
    function actor(name,time,{physics}){
      const sim=take(name,physics),t=clamp(time,0,(sim.frames-1)/30);
      const props=sim.sample(t);
      const obj=id=>props.find(b=>b.id===id);
      const release=name==='lever'?.67:name==='porcelain'?.8:.62;
      const lead=name==='domino'?pulse(t,.17,.62,.79,1.19):1-ramp(t,release,release+.42);
      const at=sim.impact?.t??100;
      const startle=name==='domino'?0:pulse(t,at,at+.115,at+.16,at+.51);
      const settle=ramp(t,at+.41,at+1.04);
      const hip=[15*lead-19*startle,-284+17*lead+32*startle-12*settle];
      const brace=name==='pendulum'?lead:0;
      const back=name==='lever'||name==='porcelain'?ramp(t,release+.03,release+.96):0;
      const clearance=name==='lever'?42:0;
      hip[0]-=210*back+15*brace+clearance*lead;
      hip[1]+=45*Math.sin(Math.PI*back)-17*brace+6*pulse(t,.02,.31,.36,.59);
      const lean=.046+.092*lead-.184*startle+.07*settle-.19*brace;
      const arms={},legs={},grips={};
      for(const k of ['L','R']){
        const near=k==='R',side=near?1:-1;
        const step=t-release-(near?.45:.02);
        const stride=name==='lever'||name==='porcelain'?ramp(step,0,.41):0;
        const boot=foot([side*81-210*stride-clearance*(1-stride),-20-50*Math.sin(Math.PI*stride)],0,stride===0||stride===1?'sole':null);
        legs[k]={...StickAct.chain(hip,boot.end,155,155,-1),...boot};
        const root=add(hip,rotate([side*26,-235],lean));
        const u=near?.017+.42*startle:-.64-.47*startle;
        const bend=.52+.53*startle;
        const free=add(root,[140*Math.sin(u)+130*Math.sin(u+bend),140*Math.cos(u)+130*Math.cos(u+bend)]);
        let aim=free,w=0;
        if(name==='domino'){
          if(near){
            const p=obj('palm');aim=[p.x,p.y];w=1-ramp(t,1.21,1.53);
          }
        }else{
          const held=sim.held;
          if(name==='pendulum'){
            aim=near?[held.x-81,held.y+Math.sqrt(108**2-81**2)]:[held.x-108,held.y];
          }else{
            aim=near?[held.x-held.w/2-30,held.y+held.h*.02]:
              [held.x-held.w/2-18,held.y+held.h/2+24];
          }
          w=1-ramp(t,release,release+(name==='pendulum'?.37:near?.29:.24));
        }
        if(w===1)grips[k]=aim;
        // Let the forearm uncurl around the shoulder as the hand drops.
        // A straight wrist tween can fold the elbow back through the torso.
        let wrist=mix(free,aim,w);
        if(name!=='domino'&&!(name==='lever'&&near)&&w>0&&w<1){
          const angle=p=>Math.atan2(p[1]-root[1],p[0]-root[0]);
          const radius=p=>Math.hypot(p[0]-root[0],p[1]-root[1]);
          const a=angle(free)*(1-w)+angle(aim)*w;
          const r=radius(free)*(1-w)+radius(aim)*w;
          wrist=add(root,[r*Math.cos(a),r*Math.sin(a)]);
        }
        arms[k]=StickAct.chain(root,wrist,140,130,1);
      }
      const track=({domino:'d6',pendulum:'bob',lever:'ball',porcelain:'vase'})[name];
      const follow=obj(track)??obj('vase#3');
      const eye=StickAct.gaze({hip,lean,tilt:-.8*lean},[follow.x,follow.y]);
      const watch= name==='domino'?ramp(t,.51,1.7):1;
      const look=mix([.6,.59],eye,watch);
      const broken=sim.events.some(e=>e.kind==='break');
      const stalled=sim.stalled;
      const face=StickAct.face(t,[[0,'focus',0],[at,'surprise',.1],[at+.39,broken?'fear':'calm',.29],
        [at+(name==='domino'?2.26:1.03),broken||stalled?'doubt':'joy',.33]],look,pulse(t,at,at+.041,at+.079,at+.14));
      face.yaw=.56;
      return {hip,lean,arms,legs,offset:0,face,tilt:.24*look[1]-lean-.18*startle,
        props:{grips,objects:props}};
    }
    return Object.fromEntries(Object.keys(frames).map(name=>[name,(t,o)=>actor(name,t,o)]));
  });
  return Object.freeze({frames,settings,take});
})();
