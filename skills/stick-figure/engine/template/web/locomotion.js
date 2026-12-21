// Side-view walk and run. One cycle = two steps. Positions below use 800 units
// per character, so the leg segments match drawStick's .155 + .155 exactly.
// Running keys adapted from the local St-Louis-1904-Astra63 profile.
const StickMotion = (() => {
  'use strict';
  const {cos, sin, atan2, acos, hypot, floor, PI} = Math;
  const heel = -22, toe = 42, sole = 16, length = 124;
  const walk = {stride: 360, hz: .96, reach: 97, flat: .09, push: .39, off: .60,
                land: -.26, roll: .55, liftRate: 5, landRate: 1.6};
  const run = {stride: 650, hz: 1.48, reach: 82, flat: .085, push: .19, off: .334,
               land: -.23, roll: .66, liftRate: 9, landRate: 1.5};

  // Cubic Hermite keys [phase, value, derivative per cycle].
  function curve(p, keys) {
    let i = 1;
    while (i < keys.length-1 && keys[i][0] < p) i++;
    const [a,x,v] = keys[i-1], [b,y,w] = keys[i];
    const u = (p-a)/(b-a);
    return x + (y-x)*u*u*(3-2*u) + (b-a)*u*(1-u)*((1-u)*v-u*w);
  }
  function height(g, t) {
    if (g === walk)
      return curve(t, [[0,241,-165],[.10,233,0],[.31,261,0],[.5,241,-165]]);
    const flight = .5-g.off, lift = 6.4, speed = 4*lift/flight;
    return t < g.off
      ? curve(t, [[0,242,-speed],[.165,218,0],[g.off,242,speed]])
      : 242 + 4*lift*(t-g.off)*(.5-t)/(flight*flight);
  }
  // Rotate about the planted point. Translation cancels forward travel exactly.
  function support(g, p) {
    const r = p < g.flat ? curve(p, [[0,g.land,g.landRate],[g.flat,0,0]])
      : p < g.push ? 0 : curve(p, [[g.push,0,0],[g.off,g.roll,g.liftRate]]);
    const pivot = p < g.flat ? heel : toe;
    return {r, x:g.reach-g.stride*p+pivot*(1-cos(r))+sole*sin(r),
            y:-pivot*sin(r)-sole*cos(r), pivot};
  }
  function angles(dx,dy) {
    const a = atan2(dx,dy), b = acos(hypot(dx,dy)/(2*length));
    return [a+b,a-b];
  }
  // Compute endpoint angular speeds from the supporting leg. This prevents a
  // velocity jump at lift-off or landing when switching to the free swing.
  function boundary(g, p, dr, dh) {
    const {x,y,r,pivot} = support(g,p), dy = y+height(g,p%0.5);
    const vx = -g.stride+(pivot*sin(r)+sole*cos(r))*dr;
    const vy = dh+(-pivot*cos(r)+sole*sin(r))*dr;
    const d = hypot(x,dy), a = (vx*dy-vy*x)/(d*d);
    const b = -(x*vx+dy*vy)/(d*Math.sqrt(4*length*length-d*d));
    const [thigh,shin] = angles(x,dy);
    return [[p || 1,thigh,a+b],[p || 1,shin,a-b]];
  }
  function swing(g) {
    const v = 4*6.4/(.5-run.off);
    const start = boundary(g,g.off,g.liftRate,g===walk ? 0 : v);
    const end = boundary(g,0,g.landRate,g===walk ? -165 : -v);
    const keys = g === walk ? [
      [[.69,.09,3.6],[.81,.575,1.5],[.88,.65,0],[.965,.628,-.3]],
      [[.675,-.96,0],[.79,-.43,7],[.932,.23,0]],
      [[.66,.72,0],[.795,.21,-5.5],[.95,-.31,0]]
    ] : [
      [[.421,-.29,2.2],[.527,.205,5.56],[.69,.837,2.83],[.8,1.136,0],[.91,.859,-2.8],[.982,.662,-1.35]],
      [[.434,-1.28,-9.71],[.538,-1.963,0],[.674,-1.36,5.15],[.79,-.658,6.95],[.918,.19,2.9],[.94,.219,0]],
      [[.486,1.443,2.4],[.528,1.491,0],[.7,.947,-5.2],[.824,.233,-5.45],[.955,-.279,0]]
    ];
    return [[start[0],...keys[0],end[0]], [start[1],...keys[1],end[1]],
            [[g.off,g.roll,g.liftRate],...keys[2],[1,g.land,g.landRate]]];
  }
  walk.swing = swing(walk);
  run.swing = swing(run);

  function pose(o) {
    const g = o.gait === 'walk' ? walk : o.gait === 'run' ? run : null;
    if (!g) throw RangeError('gait must be walk or run');
    const {x,y,t=0,s=400,flip=1,pace=1,phase=0} = o;
    if (![x,y,t,s,pace,phase].every(Number.isFinite) || s<=0 || pace<=0 || Math.abs(flip)!==1)
      throw RangeError('Invalid motion coordinates, scale, pace or flip');
    const elapsed = t*g.hz*pace, cycles = elapsed+phase;
    const tick = cycles-floor(2*cycles)/2;
    const h = height(g,tick)/800, cx = x+flip*elapsed*g.stride*s/800;
    const lean = g===walk ? .052+.012*sin(4*PI*(tick-.04)) : .183+.027*sin(4*PI*(tick-.06));
    const c=cos(lean), d=sin(lean);
    // Body-local coordinates preserve drawStick's prop and wardrobe callbacks.
    const body = (u,v) => [c*u+d*v, -d*u+c*v-.3];
    const world = ([u,v]) => [cx+flip*s*(c*u-d*(v+.3)), y+s*(d*u+c*(v+.3)-h)];
    const legs = {}, arms = {};
    for (const k of ['L','R']) {
      const side = k==='L' ? -1 : 1;
      const q = cycles + (side<0 ? .5 : 0), p = q-floor(q);
      let thigh,shin,r,contact=null;
      if (p < g.off) {
        const foot = support(g,p);
        [thigh,shin] = angles(foot.x, foot.y+h*800);
        r = foot.r;
        contact = p<g.flat ? 'heel' : p<g.push ? 'sole' : 'toe';
      } else [thigh,shin,r] = g.swing.map(keys=>curve(p,keys));
      const u=.155*sin(thigh), v=.155*cos(thigh);
      legs[k] = {root:[0,-.3], joint:body(u,v), end:body(u+.155*sin(shin),v+.155*cos(shin)),
                 angle:r-lean, contact, phase:p};

      // Both arms use the same screen-space convention. A trailing forearm
      // opens on the backswing and folds as the hand comes forward.
      const a = 2*PI*(p-(g===walk ? .525 : .37));
      const pump = cos(a), curl = cos(a-.36);
      const upper = g===walk ? -.235+.572*pump : -.565+1.05*pump;
      const bend = g===walk ? .46+.22*curl : 1.32+.21*curl;
      const root = [.035*pump,-.535+.005*sin(a)];
      let joint, end, forearm;
      const target = o.hands?.[k];
      if (target) {
        end = body((target.x-cx)/(s*flip),(target.y-y)/s+h);
        const dx=end[0]-root[0], dy=end[1]-root[1], dist=hypot(dx,dy);
        if (!(dist>.010001 && dist<.269999) || ![1,-1].includes(target.bend??1))
          throw RangeError('Unreachable or invalid hand contact '+k);
        const angle = atan2(dx,dy)+side*(target.bend??-side)*acos((.14**2+dist**2-.13**2)/(.28*dist));
        joint = [root[0]+.14*sin(angle),root[1]+.14*cos(angle)];
        forearm = atan2(end[0]-joint[0],end[1]-joint[1]);
      } else {
        const b = upper+lean;
        joint = [root[0]+.14*sin(b), root[1]+.14*cos(b)];
        forearm = b+bend;
        end = [joint[0]+.13*sin(forearm), joint[1]+.13*cos(forearm)];
      }
      arms[k] = {root,joint,end,angle:side*forearm};
    }
    return {x:cx,y,s,flip,h,lean,world,arms,legs};
  }
  function shoe(ctx,leg,ink) {
    ctx.save();
    ctx.translate(...leg.end);
    ctx.rotate(leg.angle);
    ctx.scale(1/800,1/800);
    // Interpolate both edges through a front view while turning.
    // Keep a finite sole around the ankle when the foot faces the camera.
    const dir=leg.facing??1, side=Math.abs(dir);
    const left=10*dir-20-12*side,right=10*dir+20+12*side;
    const yLeft=-7-3*dir,yRight=-7+3*dir;
    ctx.beginPath();
    ctx.moveTo(left,sole);
    ctx.lineTo(right,sole);
    ctx.quadraticCurveTo(right,-6+3*dir,right-(12.5+7.5*dir),yRight);
    ctx.lineTo(5*dir,-14);
    ctx.lineTo(left+(12.5-7.5*dir),yLeft);
    ctx.quadraticCurveTo(left,-6-3*dir,left,sole);
    ctx.closePath();
    ctx.fillStyle=ink;
    ctx.fill();
    ctx.restore();
  }
  return Object.freeze({pose,shoe});
})();
