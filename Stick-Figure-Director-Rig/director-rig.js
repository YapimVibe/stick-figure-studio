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
 let curr={at:-Infinity,pose:'calm'},prev=curr;
 for(const cue of cues){if(cue.at>t)break;prev=curr;curr=cue;}
 const a=P[prev.pose]||P.calm,b=P[curr.pose]||P.calm,k=Number.isFinite(curr.at)?smooth((t-curr.at)/(curr.blend??.23)):1;
 const eye=(j)=>mix(a[j],b[j],k);
 const gaze=(j)=>cap(mix(prev.look?.[j]??a[j+4],curr.look?.[j]??b[j+4],k),-1,1);
 const ph=(t+2.8+(Math.abs(Number(seed)||0)%17)*.127)%3.61;
 const standard=ph<.15?Math.sin(Math.PI*ph/.15)**1.45:0;
 const blink=cap(Math.max(standard,Number(curr.blink)||0));
 return {eyeR:eye(0),pupil:eye(1),browUp:eye(2),browAng:eye(3),look:[gaze(0),gaze(1)],turn:gaze(0)*.37,blink,mouth:k<.48?a[6]:b[6]};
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
 const q={...o,hat:o.hat||job.hat,cols:o.cols||job.cols,vest:o.vest??job.vest,belt:o.belt??false};
 if(grounded&&!o.gait&&!o.acting&&!o.sequence){q.lean=0;q.bob=0;q.squash=1;q.legs=o.legs||{L:planted(-1,o.spread??.11),R:planted(1,o.spread??.11)};}
 q.face=o.sequence?o.face:{...(o.acting?.face??face(t,o.cues,o.seed)),...o.face}; q.arms={L:[.28,-.36],R:[.24,-.36],...o.arms}; q.armLen=1;
 for(const k of ['L','R'])if(!o.gait&&!o.acting&&!o.sequence&&o.hands?.[k]){
  const h=o.hands[k],p=worldToRig(q,h),sx=k==='L'?-.1:.1,err=Math.max(0,Math.hypot(p[0]-sx,p[1]+.535)-.26973);
  if(err&&o.strictContact)throw Error('Unreachable contact '+k+': '+(err*(o.s||400)).toFixed(1)+' px');
  q.arms[k]={ik:p,bend:h.bend||1};
 }
 q.propBehind=(c,k,...args)=>{
  if(k===((o.gait||o.acting||o.sequence)?'R':'L')&&!q.sil&&o.wardrobe!==false){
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
global.StickDirection=Object.freeze({face,worldToRig,poses:Object.freeze(Object.keys(P)),roles:Object.freeze(Object.keys(R))});
})(globalThis);
