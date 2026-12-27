/* Additive director controls for native stick-figure drawStick/ik. */
((global) => {
'use strict';
const cap=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const smooth=x=>{x=cap(x);return x*x*(3-2*x);};
const mix=(a,b,t)=>a+(b-a)*t;
const P={
 calm:[.041,.45,.07,.05, 0, .02,'smile'],
 focus:[.035,.54,-.26,-.29,.40,.30,'flat'],
 worry:[.048,.36,.37,.39,.28,.16,'frown'],
 exertion:[.033,.49,-.29,-.33,.38,.34,'teeth'],
 surprise:[.054,.28,.89,.09,.23,-.02,'o'],
 excitement:[.048,.36,.55,.13,.04,-.14,'grin'],
 disappointment:[.036,.56,.14,.49,-.08,.56,'frown'],
 relief:[.040,.46,.04,.09,-.15,.10,'smile'],
};
const R={
 operator:{cols:['#b46748','#b46748'],vest:'#633d39',ink:'#f4d0a0',hat:'none'},
 sailor:{cols:['#79998d','#d6d4b3'],vest:'#304f55',ink:'#edd6a1',hat:'none'},
 captain:{cols:['#304654','#304654'],vest:'#203440',ink:'#ebbc70',hat:'captain'},
 courier:{cols:['#7f745b','#7f745b'],vest:'#51483e',ink:'#f0c683',hat:'none'},
};
function face(t,cues=[],seed=0){
 // A cue can interrupt a blend. Start at the visible pose at its timestamp.
 const values=cue=>{
  const v=P[cue.pose]||P.calm;
  return [...v.slice(0,4),cue.look?.[0]??v[4],cue.look?.[1]??v[5],v[6]];
 };
 let from=P.calm,to=from,at=0,duration=0,forced=0;
 const sample=time=>{
  const u=duration>0?smooth((time-at)/duration):1;
  return to.map((v,j)=>j===6?(u<.48?from[j]:v):mix(from[j],v,u));
 };
 for(const cue of cues){
  if(cue.at>t)break;
  from=sample(cue.at);to=values(cue);at=cue.at;
  duration=cue.blend??.23;forced=Number(cue.blink)||0;
 }
 const [eyeR,pupil,browUp,browAng,x,y,mouth]=sample(t);
 const look=[cap(x,-1,1),cap(y,-1,1)];
 const ph=((t+2.8+(Math.abs(Number(seed)||0)%17)*.127)%3.61+3.61)%3.61;
 const standard=ph<.15?Math.sin(Math.PI*ph/.15)**1.45:0;
 return {eyeR,pupil,browUp,browAng,look,turn:look[0]*.37,blink:cap(Math.max(standard,forced)),mouth};
}
// Rigid prop placement and its local grip points share one transform.
function propPose({x,y,angle=0,scale=1,flip=1}){
 if(![x,y,angle,scale].every(Number.isFinite)||scale<=0||Math.abs(flip)!==1)
  throw RangeError('Invalid prop placement');
 const c=Math.cos(angle)*scale,s=Math.sin(angle)*scale;
 return {
  grip(u,v,bend=1){return {x:x+flip*u*c-v*s,y:y+flip*u*s+v*c,bend}},
  draw(ctx,art){
   ctx.save();
   try{ctx.transform(flip*c,flip*s,-s,c,x,y);art(ctx)}finally{ctx.restore()}
  }
 };
}
function worldToRig(o,h){
 const s=o.s||400,f=o.flip||1,angle=o.lean||0; const x=(h.x-o.x)/(s*f),y=(h.y-o.y)/(s*(o.squash||1));
 const c=Math.cos(angle),d=Math.sin(angle);
 return [c*x+d*y,-d*x+c*y-(o.bob||0)];
}
function planted(side,spread){
 // Native feet render at ankleY + .004 with .022 vertical radius.
 return ik(side,side*.055,-.3,side*cap(spread,.07,.15),-.026,.155,.155,1);
}
function drawDirectedStick(ctx,o){
 const job=R[o.role]||R.operator, t=o.t||0, grounded=o.grounded!==false;
 const styled=typeof StickWardrobe!=='undefined'&&!o.sil&&StickWardrobe.wants(o),dressed=styled&&(o.outfit||o.character);
 const q={...o,hat:styled?o.hat??null:o.hat||job.hat,cols:o.cols||job.cols,vest:o.vest??job.vest,belt:o.belt??false};
 if(grounded&&!o.gait&&!o.acting&&!o.sequence){q.lean=0;q.bob=0;q.squash=1;q.legs=o.legs||{L:planted(-1,o.spread??.11),R:planted(1,o.spread??.11)};}
 // Styled actors, and any cue naming a rich expression, use the blended comic face.
 const rich=typeof StickExpressions!=='undefined'&&!o.sequence&&!o.acting&&(styled||o.cues?.some(cue=>!P[cue.pose]&&StickExpressions.has(cue.pose)));
 if(rich&&styled&&!o.faces&&o.cues)q.faces=o.cues;
 q.face=o.sequence?o.face:styled&&rich?o.face:{...(o.acting?.face??(rich?StickExpressions.sample(t,o.cues,{seed:o.seed}):face(t,o.cues,o.seed))),...o.face}; q.arms={L:[.28,-.36],R:[.24,-.36],...o.arms}; q.armLen=o.armLen??1;
 if(!Number.isFinite(q.armLen)||q.armLen<=0)throw RangeError('Invalid arm length');
 for(const k of ['L','R'])if(!o.gait&&!o.acting&&!o.sequence&&o.hands?.[k]){
  const h=o.hands[k],p=worldToRig(q,h),sx=k==='L'?-.1:.1;
  if(!p.every(Number.isFinite))throw RangeError('Invalid hand target '+k);
  const d=Math.hypot(p[0]-sx,p[1]+.535),min=.01*q.armLen+.0001,max=.26973*q.armLen;
  const delta=cap(d,min,max)-d;
  // Match chars.js IK, including the inner dead zone and nonuniform squash.
  const dx=d?delta*(p[0]-sx)/d:0,dy=(d?delta*(p[1]+.535)/d:delta)*(q.squash||1);
  const err=Math.hypot(dx,dy)*(q.s||400);
  if(o.onContact)o.onContact({hand:k,time:t,errorPx:err,reachable:err<1e-6});
  if(err>=1e-6&&o.strictContact)throw Error('Unreachable contact '+k+': '+err.toFixed(1)+' px');
  q.arms[k]={ik:p,bend:h.bend||1};
 }
 q.propBehind=(c,k,...args)=>{
  if(k===((o.gait||o.acting||o.sequence)?'R':'L')&&!q.sil&&!dressed&&o.wardrobe!==false){
   c.save();c.lineJoin='round';
   // Period workwear neckerchief / turned-down collar and flat brass buttons.
   c.beginPath();c.moveTo(-.065,-.592);c.lineTo(-.027,-.551);c.lineTo(0,-.58);c.lineTo(.026,-.551);c.lineTo(.065,-.592);c.closePath();c.fillStyle=job.ink;c.fill();
   c.fillStyle=job.ink;
   for(const y of [-.512,-.461,-.410,-.359]){c.beginPath();c.arc(.008,y,.008,0,2*Math.PI);c.fill();}
   c.restore();
  }
  if(o.propBehind)o.propBehind(c,k,...args);
 };
 return drawStick(ctx,q);
}
global.drawDirectedStick=drawDirectedStick;
global.StickDirection=Object.freeze({face,propPose,worldToRig,poses:Object.freeze(Object.keys(P)),roles:Object.freeze(Object.keys(R))});
})(globalThis);
