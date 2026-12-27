// Planted actions. Local staging units are 1/1000 of s, +Y down, floor at 0.
// The character can be mirrored as a whole. All time arguments are seconds.
const StickAct = (() => {
  'use strict';
  const {sin,cos,hypot,atan2,PI} = Math;
  const smooth = v => (v=clamp(v),v*v*(3-2*v));
  const ramp = (t,a,b) => smooth((t-a)/(b-a));
  const pulse = (t,a,b,c,d) => ramp(t,a,b)-ramp(t,c,d);
  const mix = (a,b,v) => a.map((x,i)=>lerp(x,b[i],v));
  const arc = (p,q,v,lift) => [lerp(p[0],q[0],v),lerp(p[1],q[1],v)-lift*4*v*(1-v)];
  // Eye width, height, pupil, brow height/slope/asymmetry, mouth width,
  // corner drop, opening, cheek warmth, mouth shift, eye smile.
  const faces = {
    calm:     [41,43,.50,  1, .02, 0, 36, -9,  0, .08, 0,0],
    focus:    [38,35,.56, -8,-.25, 2, 31,  0,  0,   0, 0,0],
    angry:    [41,32,.46,-13,-.48, 0, 40,  9, 19, .50, 0,0],
    doubt:    [40,34,.51,  0,-.16,17, 29,  3,  0,   0,12,0],
    surprise: [47,53,.29, 20, .12, 0, 24,  0, 54, .05, 0,0],
    fear:     [47,50,.31, 10, .53, 3, 38, 26, 29, .05, 0,0],
    sad:      [40,37,.64,  0, .52, 1, 36, 20,  0, .15, 0,0],
    relief:   [41,27,.55,  4, .17, 1, 46,-22,  0, .38, 0,.98],
    joy:      [42,37,.50, 13, .01, 0, 55,-20, 42, .65, 0,1],
    effort:   [39,24,.42,-13,-.39, 0, 36,  1, 16, .48, 0,0],
    strain:   [38,21,.40,-14,-.44, 2, 39, 15, 13, .37, 0,0],
    pain:     [38,19,.45, -8, .31, 8, 35, 23, 16, .29,-5,0],
    tired:    [41,20,.52,-13, .23, 5, 30,  8,  7, .07, 2,0]
  };
  function face(t,keys,look=[0,0],blink=0) {
    let values=faces.calm.slice();
    for(const [at,name,duration=.18] of keys) {
      if(!Object.hasOwn(faces,name)) throw Error('Unknown expression '+name);
      if(t<at) break;
      values=mix(values,faces[name],duration===0?1:ramp(t,at,at+duration));
    }
    return {acting:values,look,blink};
  }
  // Extra expressions may use longer vectors. Existing ones are padded with
  // zeros, so every blend stays numeric and the original art is unchanged.
  const names=Object.keys(faces);
  function extendFaces(more,length,alias={}) {
    for(const v of Object.values(faces)) while(v.length<length) v.push(0);
    for(const [k,v] of Object.entries(more)) {
      if(Object.hasOwn(faces,k)||v.length!==length||!v.every(Number.isFinite)) throw Error('Invalid expression '+k);
      faces[k]=v.slice();names.push(k);
    }
    // Aliases resolve everywhere but are not listed as separate faces.
    for(const [k,v] of Object.entries(alias)) if(!Object.hasOwn(faces,k)) faces[k]=faces[v];
    return {...faces};
  }
  // The centre and corners of the mouth in head coordinates. Props
  // touching the face must use the same offsets as the drawing path.
  function mouth(f,side=0){
    const turn=f.yaw==null?f.look[0]*28:52*f.yaw;
    const width=f.acting[6],drop=f.acting[7],open=f.acting[8],skew=f.acting[10];
    const round=f.round??(clamp((open-24)/27)*clamp((42-width)/16));
    return [turn*.85+skew+side*width,77-open*.23+(side?drop+round*open*.44:0)];
  }
  function drawFaceArt(c,hx,hy,f,t=0,look) {
    if(typeof StickExpressions!=='undefined'&&(look||f.acting[12]>0)) return StickExpressions.draw(c,hx,hy,f,t,look);
    const [rx,ry,pupil,up,angle,offset,w,drop,open,blush,,happy]=f.acting;
    const [dx,dy]=f.look, yaw=f.yaw??0, turn=f.yaw==null?dx*28:52*yaw;
    c.save(); c.translate(hx,hy); c.scale(.001,.001);
    const stroke=(width=11)=>{c.strokeStyle=INK;c.lineWidth=width;c.lineCap='round';c.stroke()};
    for(const side of [-1,1]) {
      const x=side*(69-10*Math.abs(yaw))+turn, y=-6+dy*7;
      ellipse(c,side*114+turn*.5,48,36,17);
      c.fillStyle='rgba(247,96,73,'+blush+')';c.fill();
      const openness=(1-clamp(f.blink))*(1-happy);
      const r=ry*openness;
      if(f.expired) {
        for(const sign of [-1,1]){
          c.beginPath();c.moveTo(x-24,y-23*sign);c.lineTo(x+24,y+23*sign);stroke(13);
        }
      } else if(r>4) {
        c.save();ellipse(c,x,y,rx,r);c.fillStyle='#fff';c.fill();c.clip();
        const px=x+dx*rx*.48,py=y+dy*ry*.47;
        circle(c,px,py,pupil*rx);c.fillStyle=INK;c.fill();
        circle(c,px-6,py-7,5);c.fillStyle='white';c.fill();
        c.restore();ellipse(c,x,y,rx,r);stroke(10);
      } else {
        c.beginPath();c.moveTo(x-rx*.82,y+5);
        c.quadraticCurveTo(x,y+10-42*happy,x+rx*.82,y+5);stroke(12);
      }
      c.save();c.translate(x,-74-up-side*offset);c.rotate(side*angle);
      c.beginPath();c.moveTo(-32,2);c.quadraticCurveTo(-3,-9,32,2);stroke(12);c.restore();
    }
    c.translate(...mouth(f));
    // Round the lips for surprise. The inner curve turns down in fear.
    const round=f.round??(clamp((open-24)/27)*clamp((42-w)/16));
    const corner=drop+round*open*.44;
    function lips() {
      c.beginPath();c.moveTo(-w,corner);
      if(open>1) {
        const x=w*(.34+.66*round);
        c.bezierCurveTo(-x,-corner/3,x,-corner/3,w,corner);
        c.bezierCurveTo(x,(4*open-corner)/3,-x,(4*open-corner)/3,-w,corner);c.closePath();
      } else c.quadraticCurveTo(0,-drop,w,drop);
    }
    lips();
    if(open>1) {
      c.fillStyle='#622f3c';c.fill();c.save();c.clip();
      ellipse(c,0,open+7,w*.72,open*.44);c.fillStyle='#fd8b84';c.fill();
      if(w>=32&&blush>.2) {
        c.beginPath();c.moveTo(-w,drop);c.quadraticCurveTo(0,-drop,w,drop);
        c.lineWidth=22;c.strokeStyle='#fffdf8';c.stroke();
      }
      c.restore();lips();
    }
    stroke(9);c.restore();
  }
  function chain(root,end,a,b,bend) {
    const x=end[0]-root[0], y=end[1]-root[1], d=hypot(x,y);
    if(!(d>Math.abs(a-b)+.001 && d<a+b-.001)) throw RangeError('Unreachable limb '+d+' / '+(a+b));
    const u=(a*a-b*b+d*d)/(2*d), v=bend*Math.sqrt(a*a-u*u);
    return {root,joint:[root[0]+(u*x-v*y)/d,root[1]+(u*y+v*x)/d],end};
  }
  function pose(o) {
    const {x,y,s=400,flip=1,acting:q}=o;
    const {hip:[px,py],lean=0,feet=[-100,110],wrists,shoulders=[-46,56]}=q;
    const c=cos(lean),d=sin(lean),arms={},legs={};
    const local=([X,Y])=>[(c*(X-px)+d*(Y-py))*.001,(c*(Y-py)-d*(X-px))*.001-.3];
    const stage=([X,Y])=>[x+flip*s*X/1000,y+s*Y/1000];
    const world=([u,v])=>stage([px+1000*(c*u-d*(v+.3)),py+1000*(d*u+c*(v+.3))]);
    const convert=({root,joint,end})=>({root:local(root),joint:local(joint),end:local(end)});
    for (const [j,k] of ['L','R'].entries()) {
      const side=j*2-1;
      const shoulder=[px+shoulders[j]*c+235*d,py+shoulders[j]*d-235*c];
      const arm=convert(chain(shoulder,wrists[k],140,130,q.elbows?.[k]??1));
      arm.angle=side*atan2(arm.end[0]-arm.joint[0],arm.end[1]-arm.joint[1]);
      arms[k]=arm;
      const leg=convert(chain([px+side*32,py],[feet[j],-20],155,155,q.knees?.[k]??-1));
      legs[k]={...leg,contact:'sole',angle:-lean};
    }
    return {x:x+flip*s*px/1000,y,s,flip,h:-py/1000,lean,world,stage,arms,legs};
  }
  // Target in stage space, including head tilt and the torso rotation.
  function gaze(q,target) {
    const a=q.lean||0,b=a+(q.tilt??-.75*a);
    const x=target[0]-q.hip[0]-465*sin(a),y=target[1]-q.hip[1]+465*cos(a);
    const length=hypot(x,y)||1;
    return [(x*cos(b)+y*sin(b))/length,(y*cos(b)-x*sin(b))/length];
  }
  const gap=690, glove=52;
  // Frame, attacker, relative duration and vertical change of target.
  const strikes=[[15,0,1,0],[42,1,1.12,22],[69,0,.72,-14],[88,0,.95,13]];
  // A pair of gloves share the contact point only during each block.
  function spar(t) {
    const states=[0,1].map(()=>({hip:[0,-263],lean:.075,feet:[-132,137],shoulders:[12,38],
      wrists:{L:[184,-531],R:[118,-426]},tilt:-.055,face:face(t,[[0,'focus',0]],[.93,-.12])}));
    for(const [frame,id,duration,dy] of strikes) {
      const u=(t-frame/30)/duration;
      if(u<-.32||u>.41)continue;
      const a=states[id],b=states[1-id];
      const load=pulse(u,-.32,-.16,-.14,0),reach=pulse(u,-.16,0,.073,.33);
      const brace=pulse(u,-.18,0,.098,.38),recoil=pulse(u,0,.075,.081,.33);
      const drive=pulse(u,-.18,0,.083,.41);
      a.hip=[-29*load+44*drive+15*recoil,-263+19*load+6*drive];
      a.lean=.075-.082*load+.15*drive+.018*recoil;
      a.wrists.L=[184-35*load+16*drive,-531+10*load+119*smooth((reach-.58)/.42)];
      a.wrists.R=[118-24*load+268*reach+16*recoil,-426+14*load-(120-dy)*reach**3+22*sin(PI*reach)];
      a.face=face(u,[[-1,'focus',0],[-.15,'effort',.13],[.11,'focus',.23]],[.93,-.12]);
      b.hip=[-14*brace-27*recoil,-263+8*brace+16*recoil];
      b.lean=.075-.076*brace-.082*recoil;
      b.wrists.L=[184+16*brace-16*recoil,-531-(15-dy)*brace];
      b.wrists.R=[118+2*brace-18*recoil,-426-12*brace+7*recoil];
      b.face=face(u,[[-1,'focus',0],[-.13,'fear',.12],[.1,'focus',.23]],[.93,-.12],pulse(u,-.028,.015,.05,.14));
      b.tilt=-.055-.092*recoil;
    }
    return states;
  }
  // Polylines are authored on the paper in millimetre-like drawing units.
  // The tip traces each stroke by arc length. During travel the ink is frozen.
  const signature=[
    [[0,0],[14,-38],[25,-66],[29,-67],[32,-62],[38,-12],[43,0]],
    [[5,-23],[46,-29]],
    [[73,-55],[59,-10],[59,-4],[63,-1],[69,-1],[79,-8]],
    [[51,-33],[88,-37]],
    [[111,-25],[103,-31],[96,-30],[88,-23],[83,-13],[83,-6],[87,-2],[95,-4],[105,-15],[113,-30],[108,-11],[109,-5],[115,-3],[133,-13]]
  ];
  function trace(t,strokes=signature) {
    const ink=[];
    let last=[-16,-23],tip=last,down=false,clock=0;
    for (const line of strokes) {
      const lengths=line.slice(1).map(([x,y],i)=>hypot(x-line[i][0],y-line[i][1]));
      const length=lengths.reduce((a,b)=>a+b,0), travel=.225, duration=length/197;
      if(t<clock+travel) {tip=arc(last,line[0],ramp(t,clock,clock+travel),25);break}
      clock+=travel;
      let remaining=length*(.72*clamp((t-clock)/duration)+.28*ramp(t,clock,clock+duration));
      const segment=[line[0]];ink.push(segment);
      for(let i=0;i<lengths.length;i++) {
        if(remaining<lengths[i]){
          segment.push(mix(line[i],line[i+1],remaining/lengths[i]));break;
        }
        segment.push(line[i+1]);remaining-=lengths[i];
      }
      tip=segment.at(-1);
      clock+=duration;
      if(t<=clock){down=true;break}
      last=tip;
    }
    if(!down&&ink.length===strokes.length)tip=arc(last,[last[0]+8,last[1]-49],ramp(t,clock,clock+.32),7);
    return {tip,ink,down,finished:!down&&ink.length===strokes.length};
  }
  function write(t,strokes=signature) {
    const {tip,ink,down}=trace(t,strokes);
    const paper=([x,y])=>[106+x,-303+y];
    const point=paper(tip),angle=-.38+.0016*tip[0];
    const wrist=[point[0]+67*sin(angle),point[1]-67*cos(angle)];
    const progress=clamp(tip[0]/140);
    const q={hip:[10+progress*19,-274],lean:.129+.06*progress,
      shoulders:[-42,-12],wrists:{L:[45,-295],R:wrist},tilt:.13, feet:[-91,112]};
    q.face=face(t,[[0,'focus',0],[3.4,'calm',.23]],gaze(q,point),pulse(t,3.43,3.48,3.52,3.6));
    return {...q,tip:point,ink:ink.map(line=>line.map(paper)),down,angle};
  }
  // The handle rests on the table, transfers to the hand, then returns.
  function hold(t) {
    const extend=pulse(t,.1,.78,2.98,3.65),load=pulse(t,.04,.65,1,1.58);
    const lower=pulse(t,2.06,2.65,3.05,3.58),lift=pulse(t,.95,1.62,2.04,2.8);
    const closed=pulse(t,.78,.95,2.8,2.98);
    const socket=arc([278,-362],[203,-527],lift,22);
    const q={hip:[34*(load+lower)+8*lift,-272+15*(load+lower)],
      lean:.047+.151*(load+lower)-.071*lift,feet:[-103,115],
      wrists:{L:[-112,-301],R:mix([92,-305],socket,extend)},elbows:{L:1},
      tilt:.04+.06*load-.08*lift};
    q.face=face(t,[[0,'calm',0],[.1,'focus'],[1.15,'effort'],[1.65,'calm'],[2.24,'focus'],[2.99,'relief']],gaze(q,[socket[0]+77,socket[1]-57]),pulse(t,1.54,1.61,1.63,1.71));
    return {...q,socket,closed,lift};
  }
  return Object.freeze({pose,chain,face,mouth,drawFaceArt,gaze,spar,gap,glove,strikes,trace,write,hold,extendFaces,hasExpression:n=>Object.hasOwn(faces,n),expressions:names});
})();
