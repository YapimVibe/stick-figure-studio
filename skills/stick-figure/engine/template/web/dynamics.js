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
  function plane(t,{climb=151}={}){
    const take=1.66,dt=Math.max(t-take,0);
    const x=390*t+246*t*t,v=390+492*t;

    const angle=-.206*ease(t,1.14,2.15)-.074*ease(t,2.1,3.28);
    // Rotate about the rear wheel before liftoff, then climb.
    const height=dt*dt*climb-419*sin(angle);
    return {x,v,height,angle,rotation:(x-246*dt*dt)/52,prop:14*t+5*t*t};
  }
  return Object.freeze({oscillator,bounce,lamp,recoil,car,plane});
})();
