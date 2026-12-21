// Stage-space dynamics. Lengths are in thousandths of the actor scale.
// Pure time sampling lets a renderer visit frames in any order.
const StickDynamics=(()=>{
  'use strict';
  const {sin,cos,exp,sqrt}=Math;
  const ease=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
  function oscillator(t,start,v,omega,damping){
    if(!(omega>damping&&damping>=0))throw RangeError('Expected an underdamped oscillator');
    const w=sqrt(omega*omega-damping*damping);
    return exp(-damping*t)*(start*cos(w*t)+(v+damping*start)*sin(w*t)/w);
  }
  // Solve the next descending impact exactly. After the last small bounce,
  // roll to rest under a constant friction force.
  function bounce(t,{x=245,y=-560,vx=239,vy=-112,radius=38,gravity=1820,
    restitution=.57,friction=148,table={left:143,right:400,y:-304}}={}){
    if(!(radius>0&&gravity>0&&friction>0&&restitution>=0&&restitution<1&&t>=0))throw RangeError('Invalid bounce');
    const start=x,events=[];
    for(let i=0;i<64;i++){
      let dt=Infinity,surface;
      for(const platform of [table,{left:-Infinity,right:Infinity,y:0}]){
        if(!platform||y>platform.y-radius+.00001)continue;
        const a=(-vy+sqrt(Math.max(0,vy*vy+2*gravity*(platform.y-radius-y))))/gravity;
        const xx=x+vx*a;
        if(xx>=platform.left&&xx<=platform.right&&a<dt){dt=a;surface=platform}
      }
      if(!surface)throw RangeError('Ball starts under floor');
      if(t<dt){x+=vx*t;y+=vy*t+gravity*t*t/2;vy+=gravity*t;break}
      x+=vx*dt;y=surface.y-radius;t-=dt;
      vy=-(vy+gravity*dt)*restitution;
      vx*=.92;
      events.push({x,y,table:surface===table});
      if(-vy<27||i===63){
        const duration=Math.min(t,Math.abs(vx)/friction),a=Math.sign(vx)*friction;
        let u=duration;
        if(surface===table&&vx){
          const edge=vx>0?table.right:table.left;
          if((x+vx*u-a*u*u/2-edge)*vx>0){
            u=(vx-Math.sign(vx)*sqrt(vx*vx-2*a*(edge-x)))/a;
            x=edge;vx-=a*u;t-=u;vy=0;table=null;continue;
          }
        }
        x+=vx*u-a*u*u/2;vx-=a*u;vy=0;break;
      }
    }
    return {x,y,vx,vy,radius,rotation:(x-start)/radius,events};
  }
  function lamp(t,{damping=1.08}={}){
    const pull=ease(t,.24,.68)-ease(t,.74,.98),free=Math.max(0,t-.74);
    const angle=t<.74?.16*pull:oscillator(free,.16,1.32,5.6,damping);
    const anchor=[458,-1190],length=335;
    const center=[anchor[0]+length*sin(angle),anchor[1]+length*cos(angle)];
    const cord=[center[0]-252,center[1]+310+96*pull];
    return {anchor,center,angle,cord,lit:t>=.59,pull};
  }
  function recoil(t,{kick=1}={}){
    let angle=.82*(1-ease(t,0,.56)),dx=0,flash=0;
    for(const time of [.86,1.66]){
      const u=t-time;
      if(u<0)continue;
      angle-=kick*oscillator(u,0,7.7,17,7);
      dx-=kick*oscillator(u,0,1730,21,10);
      flash=Math.max(flash,1-clamp(u/.112));
    }
    const lower=1-ease(t,2.14,2.73);
    angle+=.82*(1-lower);
    const raise=ease(t,0,.56)*lower;
    return {grip:[171+dx,-365-116*raise],angle,flash,raise};
  }
  // A single smooth speed ramp and its integral drive the car and wheels.
  function rampDistance(t,duration){
    const u=clamp(t/duration);
    return duration*(u**3-.5*u**4)+Math.max(0,t-duration);
  }
  function car(t,{speed=1120}={}){
    if(!(speed>0))throw RangeError("speed must be positive");
    const x=speed*(rampDistance(t,.88)-rampDistance(t-2.36,.96));
    const v=speed*(ease(t,0,.88)-ease(t,2.36,3.32));
    const sway=(at,amp)=>t<at?0:oscillator(t-at,0,amp,13,4.2);
    const angle=sway(.06,-1.28)+sway(2.41,1.55)+sway(3.23,-.75);
    return {x,v,rotation:x/105,angle,lift:6*cos(x/104)*v/speed+sway(2.44,114),brake:t>2.36};
  }
  function airframe({time,ground,gear,scale=1,pitch=0,clearance=0,travel=0,
                   start=null,phase=0,speed=19,runup=.45}){
    if(!Array.isArray(gear)||gear.length!==3||
       ![time,ground,...gear,scale,pitch,clearance,travel,phase,speed,runup].every(Number.isFinite)||
       (start!==null&&!Number.isFinite(start))||scale<=0||gear[2]<=0||clearance<0||runup<=0)
      throw RangeError('Invalid aircraft placement');
    const [ax,ay,r]=gear;
    const y=ground-clearance-scale*(ax*Math.sin(pitch)+ay*Math.cos(pitch)+r);
    const dt=start===null?0:Math.max(0,time-start);
    const u=Math.min(1,dt/runup);
    // Integrate the speed ramp analytically. No dependence on previous frames.
    const prop=phase+speed*(dt<runup?dt*u/2:dt-runup/2);
    return {y,prop,rate:speed*u,wheel:travel/(scale*r),grounded:clearance===0};
  }
  // The rear axle is the pitch pivot, 419 units behind the model origin.
  // Roll is measured at the wheel, so pitch alone never skids the tire.
  function plane(t,{climb=151,mode='takeoff'}={}){
    if(!Number.isFinite(t)||!Number.isFinite(climb)||climb<=0)throw RangeError('Invalid plane sample');
    t=Math.max(t,0);
    const lift=1.66,dt=Math.max(t-lift,0),speed=390+492*lift;
    const pitch=t=>-.206*ease(t,1.14,2.15)-.074*ease(t,2.1,3.28);
    let x=0,v=0,angle=0,clearance=0,travel=0,start=null;
    switch(mode){
      case 'parked':break;
      case 'start':start=.24;break;
      case 'takeoff':{
        x=390*t+246*t*t;v=390+492*t;angle=pitch(t);clearance=dt*dt*climb;
        const roll=Math.min(t,lift);
        travel=390*roll+246*roll*roll+419*(1-cos(pitch(roll)))+speed*(1-exp(-.8*dt))/.8;
        break;
      }
      case 'landing':{
        const touch=1.1,run=Math.max(0,t-touch),braking=2.1;
        const distance=speed*(run-rampDistance(run,braking));
        x=speed*Math.min(t,touch)+distance;v=speed*(1-ease(run,0,braking));
        clearance=climb*Math.max(0,touch-t)**2;
        angle=-.105*(1-ease(run,0,.53))-.014*ease(run,.53,.69)*(1-ease(run,.69,.94));
        travel=distance+419*(cos(.105)-cos(angle));
        break;
      }
      default:throw RangeError('Unknown plane mode');
    }
    const a=airframe({time:t,ground:0,gear:[-419,0,52],pitch:angle,clearance,travel,start,runup:1.25});
    let prop=a.prop,rate=a.rate;
    if(mode==='takeoff'){prop=14*t+5*t*t;rate=14+10*t}
    if(mode==='landing'){prop=25*t-19*rampDistance(dt,1.5);rate=25-19*ease(dt,0,1.5)}
    return {x,v,height:-52-a.y,angle,rotation:a.wheel,prop,rate,grounded:a.grounded,clearance};
  }
  return Object.freeze({oscillator,bounce,lamp,recoil,car,plane,airframe});
})();
