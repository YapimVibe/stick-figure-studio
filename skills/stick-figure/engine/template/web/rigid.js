// Deterministic rigid-body takes for the stick-figure renderer.
// Positions are in stage units, velocity in units/second, angles in radians.
// Build once per shot and sample in any order. No animation timer is used.
const StickWorld=(()=>{
  'use strict';
  const {Engine,Bodies,Body,Composite,Constraint,Events}=Matter;
  const hz=180;
  function bake({frames,bodies,joints=[],gravity=1800}){
    if(!Number.isInteger(frames)||frames<1||!Number.isFinite(gravity))throw Error('Invalid physics timeline');
    const engine=Engine.create({positionIterations:11,velocityIterations:10,constraintIterations:5});
    engine.gravity.y=gravity/1e6;engine.gravity.scale=1;
    const live=new Map(),used=new Set(),events=[],samples=[],pending=new Map();
    let tick=0;
    function add(d){
      const {id,x,y,w,h,r,mass=1,angle=0,vx=0,vy=0,omega=0,drive,fixed,breakSpeed}=d;
      if(typeof id!=='string'||!id||used.has(id))throw Error('Invalid or duplicate body id '+id);
      if(![x,y,angle,mass,vx,vy,omega].every(Number.isFinite)||mass<=0||
         !(r>0&&Number.isFinite(r)||!r&&w>0&&h>0&&Number.isFinite(w+h)))throw Error('Invalid body '+id);
      if(d.release!=null&&(!Number.isFinite(d.release)||d.release<0))throw Error('Invalid release '+id);
      if(d.drive!=null&&typeof drive!=='function')throw Error('Invalid drive '+id);
      if(![d.bounce??.18,d.friction??.55,d.drag??.002].every(v=>Number.isFinite(v)&&v>=0&&v<=1))
        throw Error('Material values must be in [0,1]');
      if(breakSpeed!=null&&(r||fixed||drive||!(breakSpeed>0)||!Number.isFinite(breakSpeed)||w<=2||h<=3))throw Error('Only free boxes can fracture');
      if((fixed||drive)&&d.release!=null)throw Error('Cannot release a fixed or driven body');
      const opts={angle,restitution:d.bounce??.18,friction:d.friction??.55,frictionStatic:1.55,
        frictionAir:d.drag??.002,slop:.035,label:id};
      const b=r?Bodies.circle(x,y,r,opts,40):Bodies.rectangle(x,y,w,h,opts);
      Body.setMass(b,mass);
      // Undo the engine's 4x inertia multiplier for rectangular props.
      if(!r)Body.setInertia(b,mass*(w*w+h*h)/12);
      if(fixed||drive||d.release>0)Body.setStatic(b,true);
      else start(b,vx,vy,omega);
      b.spec=d;used.add(id);live.set(id,b);Composite.add(engine.world,b);
      return b;
    }
    function start(b,x,y,a){
      Body.setVelocity(b,{x:x/60,y:y/60});
      Body.setAngularVelocity(b,a/60);
    }
    for(const d of bodies)add(d);
    for(const j of joints){
      const b=live.get(j.id);
      if(!b||b.spec.breakSpeed||b.spec.drive)throw Error('Invalid pivot '+j.id);
      const {x,y,length=0}=j;
      if(![x,y,length,j.damping??.008].every(Number.isFinite)||length<0)throw Error('Invalid pivot geometry');
      const pin=Constraint.create({pointA:{x,y},bodyB:b,pointB:{x:0,y:0},length,stiffness:1,damping:j.damping??.008});
      Composite.add(engine.world,pin);
    }
    // In collisionStart the integration deltas still describe the incoming
    // motion. Include the angular component at the contact, not just the COM.
    const velocity=(b,p)=>({
      x:b.position.x-b.positionPrev.x-(p.y-b.position.y)*(b.angle-b.anglePrev),
      y:b.position.y-b.positionPrev.y+(p.x-b.position.x)*(b.angle-b.anglePrev)
    });
    Events.on(engine,'collisionStart',({pairs})=>{
      for(const pair of pairs){
        const {bodyA:a,bodyB:b,normal,supports,supportCount}=pair.collision;
        const p={x:0,y:0};
        for(let i=0;i<supportCount;i++){p.x+=supports[i].x/supportCount;p.y+=supports[i].y/supportCount}
        const va=velocity(a,p),vb=velocity(b,p);
        const speed=Math.max(0,((vb.x-va.x)*normal.x+(vb.y-va.y)*normal.y)*hz);
        if(speed>=35)events.push({kind:'hit',t:tick/hz,a:a.label,b:b.label,x:p.x,y:p.y,speed});
        for(const body of [a,b]){
          if(!body.isStatic&&speed>=body.spec.breakSpeed&&speed>(pending.get(body)?.speed??0))
            pending.set(body,{speed,p});
        }
      }
    });
    function fracture(b,{speed,p}){
      const d=b.spec,co=Math.cos(b.angle),si=Math.sin(b.angle);
      Composite.remove(engine.world,b);live.delete(d.id);
      const impulse=Math.min(295,speed*.18);
      const pieces=[];
      for(let row=0;row<3;row++)for(let col=0;col<2;col++){
        const u=(col-.5)*d.w/2,v=(row-1)*d.h/3;
        const x=co*u-si*v,y=si*u+co*v,id=d.id+'#'+pieces.length;
        // Paired separation impulses have zero net translation. Each piece
        // retains the parent's local velocity and one sixth of its mass.
        const scale=impulse/Math.hypot(x,y);
        add({id,parent:d.id,art:'piece',color:d.color,row,col,x:b.position.x+x,y:b.position.y+y,
          w:d.w/2-1,h:d.h/3-1,mass:b.mass/6,angle:b.angle,omega:b.angularVelocity*60,
          vx:60*(b.velocity.x-b.angularVelocity*y)+x*scale,vy:60*(b.velocity.y+b.angularVelocity*x)+y*scale,
          bounce:.29,friction:.73});
        pieces.push(id);
      }
      events.push({kind:'break',t:tick/hz,a:d.id,x:p.x,y:p.y,speed,pieces});
    }
    function snapshot(){
      const map=new Map();
      for(const [id,b] of live){
        const {w,h,r,color,art,parent,row,col}=b.spec;
        map.set(id,{id,x:b.position.x,y:b.position.y,angle:b.angle,w,h,r,color,art,parent,row,col,
          mass:b.isStatic?0:b.mass,locked:b.isStatic});
      }
      samples.push(map);
    }
    snapshot();
    for(tick=1;tick<=6*(frames-1);tick++){
      const t=tick/hz;
      for(const b of live.values()){
        const d=b.spec;
        if(d.drive){
          const {x,y,angle=0}=d.drive(t);
          if(![x,y,angle].every(Number.isFinite))throw Error('Invalid drive '+d.id);
          Body.setPosition(b,{x,y},true);Body.setAngle(b,angle,true);
        }else if(b.isStatic&&d.release>0&&t>d.release){
          Body.setStatic(b,false);
          start(b,d.vx??0,d.vy??0,d.omega??0);
          events.push({kind:'release',t:(tick-1)/hz,a:d.id,x:b.position.x,y:b.position.y});
        }
      }
      Engine.update(engine,1000/hz);
      for(const [b,hit] of pending)fracture(b,hit);
      pending.clear();snapshot();
    }
    function sample(t){
      if(!Number.isFinite(t))throw Error('Expected a finite time in seconds');
      const q=Math.max(0,Math.min(samples.length-1,t*hz)),index=Math.floor(q+1e-8),u=Math.max(0,q-index);
      const next=samples[index+1],result=[];
      for(const [id,b] of samples[index]){
        const n=next?.get(id);
        result.push(!n||!u?{...b}:{...b,x:b.x+u*(n.x-b.x),y:b.y+u*(n.y-b.y),angle:b.angle+u*(n.angle-b.angle)});
      }
      return result;
    }
    return {frames,events,sample};
  }
  return Object.freeze({bake,hz});
})();
