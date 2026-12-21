// One world space for the props, the actors and the support tests. Each
// clip is seekable. Frame keys use 30 fps; the public clock is in seconds.
const StickStunts=(()=>{
  'use strict';
  const {sin,cos,atan2,hypot,PI,floor}=Math;
  const frames=Object.freeze({kick:86,knockback:86,crawl:98,stairs:120,turn:92});
  const gap=555,rise=59,tread=133;
  const level=x=>-rise*floor((x+63)/tread);
  const step=n=>[n*tread-63,-n*rise];
  const limbs=['L','R'];
  StickSequence.extend(({add,sub,mix,rotate,track,ramp,pulse,foot,pivot,heel,toe})=>{
    const flat=x=>foot([x,-20],0,'sole');
    const T=(f,...keys)=>track(f,keys);
    const at=(pt,a,len)=>add(pt,[sin(a)*len,cos(a)*len]);
    function body(hip,lean,boots,spread=31){
      const legs={},arms={};
      for(const k of limbs){
        const l=boots[k];
        legs[k]={...StickAct.chain(hip,l.end,155,155,-1),...l};
        arms[k]={root:add(hip,rotate([k==='R'?spread:-spread,-235],lean))};
      }
      return {hip,lean,arms,legs,offset:0,props:{}};
    }
    function swing(m,k,upper,bend){
      const a=m.arms[k];
      a.joint=at(a.root,upper,140);
      a.end=at(a.joint,upper+bend,130);
    }
    function face(m,f,keys,look,angle,blink=0,yaw=.55){
      m.tilt=angle-m.lean;
      m.face=StickAct.face(f,keys,look,blink);
      m.face.yaw=yaw;
      return m;
    }
    // A flat sole meets the outer edge of the pad for three frames. The
    // first 9 units of give are shared by the striking leg and the pad.
    const give=f=>T(f,[22,0],[24,9,10]);
    function kick(f){
      const load=pulse(f,1,9,10,17),strike=pulse(f,12,22,24,36);
      const set=pulse(f,32,43,44,54),watch=ramp(f,39,52);
      const x=T(f,[0,0],[10,-50],[17,-23],[22,19],[24,25],[34,-48],[45,5],[56,0]);
      const hip=[x,-286+42*load-18*strike+28*set];
      const lean=.07+.19*load-.42*strike+.12*set+.054*watch;
      const lift=T(f,[0,0],[11,0],[16,208,37],[19,275,37],[22,382],[24,382],[30,198,-40],[34,69,-24],[40,0]);
      const dx=T(f,[0,96],[11,96],[16,38],[18,78,43],[22,294],[24,294],[30,54],[40,115]);
      const a=T(f,[0,0],[11,0],[16,.45],[18,.07,-.4],[22,-PI/2],[24,-PI/2],[31,.32],[40,0]);
      const m=body(hip,lean,{L:flat(-47),R:foot([dx+give(f),-20-lift],a,f<=11||f>=40?'sole':null)});
      swing(m,'R',-.004-.05*load-1.45*strike-.49*watch,1.87-.67*strike-1.31*watch);
      swing(m,'L',.79+.36*load+.27*strike-.42*watch,1.39-.12*strike-.59*watch);
      m.props.hit=f>=22&&f<=24;
      return face(m,f,[[0,'focus',0],[15,'strain',6],[28,'focus',8],[42,'surprise',6],[59,'doubt',11]],
        [.92,.38+.27*watch],.04+.12*load-.15*strike+.19*watch,pulse(f,31,33,34,37));
    }
    function knockback(f){
      const brace=pulse(f,5,16,22,25),recoil=ramp(f,24,45);
      const x=f<=24?-4*ramp(f,0,16)-give(f):T(f,[24,-13,-10],[41,-303,-14],[45,-337],[55,-337]);
      const lean=T(f,[0,.032],[16,0],[24,0],[32,-.56,-.067],[45,-1.22],[49,-1.12],[56,-1.21],[73,-.77],[82,-.83]);
      const bottom=112.5-74*cos(lean);
      const altitude=f>=45?T(f,[45,0,9],[48,12],[53,0]):T(f,[0,238],[16,218],[22,218],[25,246,15],[31,295],[39,181,-27],[45,0,-37]);
      const hip=[x,-bottom-altitude];
      const boots={};
      for(const k of limbs){
        const near=k==='R',start=near?84:-96,off=near?23:24,land=near?56:61;
        const u=ramp(f,off,off+10),v=ramp(f,off,land);
        const endX=lerp(start,x+(near?234:173),u);
        const air=T(f,[off,0],[off+7,near?162:116,16],[40,near?230:142],[46,near?183:112],[land,0]);
        const angle=-(near?1.02:.7)*sin(PI*v);
        boots[k]=foot([endX,-20-air],angle,f<=off||f>=land?'sole':null);
      }
      const m=body(hip,lean,boots,25);
      const center=add(hip,rotate([198,-156],lean));
      for(const k of limbs){
        const lock=add(center,rotate([-47,k==='R'?56:-56],lean));
        m.arms[k]=StickAct.chain(m.arms[k].root,lock,140,130,1);
      }
      m.props.pad={center,angle:lean,halfWidth:47};
      m.props.grounded=f===45||f>=53;
      m.props.bottom=bottom;
      return face(m,f,[[0,'calm',0],[4,'focus',7],[22,'surprise',3],[42,'pain',4],[55,'tired',8],[66,'doubt',7]],
        [.89,-.18-.32*recoil],lean*.72+.07*brace-.13*pulse(f,25,33,34,43),
        pulse(f,22,23,24,27)+pulse(f,41,44,48,53)+pulse(f,61,63,64,66));
    }
    // The near palm and the far toe move together. During support, solve
    // elbows and knees from the planted points, never from the camera.
    function crawl(f){
      const q=T(f,[0,0,.019],[35,1,.03],[58,1.62,.013],[68,1.7,.01],[98,2.5,.029]);
      const stride=256,x=q*stride,breath=cos(2*TAU*q);
      const listen=pulse(f,44,57,67,80);
      const hip=[x,-179+6*breath],lean=1.276+.041*sin(2*TAU*q)-.079*listen;
      const boots={},palms={},locks={};
      for(const k of limbs){
        const phase=k==='R'?0:.5;
        const support=(offset,base,lift)=>{
          const n=floor(q-offset),p=q-offset-n,u=ramp(p,.58,1);
          return [(n+offset+u)*stride+base,-lift*sin(PI*u),p<=.58];
        };
        const [bx,by,down]=support(phase,-106,36);
        boots[k]=pivot([bx,by],1.11+.32*sin(PI*clamp(-by/72)),down?'toe':null);
        const [px,py,flat]=support(phase-.5,331,42);
        palms[k]=[px,py-30];locks[k]=flat;
      }
      const m=body(hip,lean,boots,14);
      for(const k of limbs)m.arms[k]=StickAct.chain(m.arms[k].root,palms[k],140,130,1);
      m.open=1;m.palms=locks;
      return face(m,f,[[0,'focus',0],[43,'doubt',6],[55,'fear',6],[71,'focus',9]],
        [.8-.46*listen,.31-1.12*listen],.22-.41*listen+.024*breath,pulse(f,32,34,35,37));
    }
    // A full stride spans two steps. Route the toe over each vertical edge
    // before the heel settles onto the next tread.
    function stairs(f){
      const q=T(f,[0,0],[5,0],[25,1,.06],[91,5,.057],[112,6],[119,6]);
      const n=floor(q),u=q-n;
      const hip=[q*tread-61,-n*rise+T(u,[0,-261,-23],[.135,-250],[.32,-266,-126],[.79,-320,-46],[1,-320,-23])];
      const boots={};
      for(const k of limbs){
        const b=k==='R'?0:1,i=floor((q+b)/2)*2-b,p=q-i;
        const base=[i*tread,-i*rise];
        if(p<.12)boots[k]=pivot(add(base,[heel[0],0]),-.12*(1-ramp(p,0,.12)),'heel');
        else if(p<.73)boots[k]=foot(add(base,[0,-20]),0,'sole');
        else if(p<=1.19)boots[k]=pivot(add(base,[toe[0],0]),.7*ramp(p,.73,1.19));
        else{
          const v=(p-1.19)/.81;
          const a=T(v,[0,.7],[.14,.83],[.34,.61,-2],[.7,-.18],[.85,-.24],[1,-.12]);
          const dx=T(v,[0,0],[.15,2,30],[.36,35,245],[.62,148,455],[.82,229,282],[1,2*tread+80*(cos(.12)-1)]);
          const dy=T(v,[0,0],[.19,-76,-399],[.42,-146,-215],[.62,-188],[.87,-151,162],[1,-2*rise-80*sin(.12)]);
          boots[k]=pivot(add(base,[toe[0]+dx,dy]),a,null);
        }
      }
      const wave=cos(PI*q-.18),lean=.17+.045*cos(TAU*u)-.092*ramp(f,93,114);
      const m=body(hip,lean,boots);
      swing(m,'R',-.32-.62*wave,.91-.36*wave);
      swing(m,'L',-.32+.62*wave,.91+.36*wave);
      m.props.stairs={q,tread,rise};
      const finish=ramp(f,90,112);
      return face(m,f,[[0,'focus',0],[45,'strain',10],[70,'focus',9],[96,'relief',13]],
        [.8,.49-.6*finish],.115+.048*cos(TAU*u)-.184*finish,pulse(f,36,38,39,41));
    }
    // Ease the run into and out of a planted right foot. During the pivot
    // each folded limb rotates in depth about its root-to-end axis. Store
    // the missing depth component for the three-dimensional length test.
    function turn(f){
      const enter=34,exit=55,post=f>=exit;
      const run=(out,dt)=>{
        const v=Math.abs(dt),time=(v<10?v*v/20:v-5)*(out?1:-1)/30;
        return StickMotion.pose({x:out?-26.5625:0,y:0,t:time,s:1000,gait:'run',flip:out?-1:1,phase:out?.19:.095});
      };
      const src=run(post,post?f-exit:f-enter);
      let m;
      if(f<=enter||post){
        const chain=l=>({root:src.world(l.root),joint:src.world(l.joint),end:src.world(l.end)});
        const dir=post?-1:1;
        m={hip:[src.x,-1000*src.h],lean:src.lean*dir,offset:0,arms:{},legs:{},props:{depth:{}}};
        for(const k of limbs){
          const l=src.legs[k];
          m.legs[k]={...chain(l),rotation:(l.angle+src.lean)*dir,contact:l.contact,facing:dir};
          m.arms[k]=chain(src.arms[k]);
        }
      }else{
        const a=run(false,0),b=run(true,0);
        const hip=[T(f,[34,0],[40,49],[45,39,-5],[55,b.x]),T(f,[34,-1000*a.h],[42,-229],[46,-238,-4],[55,-1000*b.h])];
        const lean=T(f,[34,a.lean],[38,.21],[46,-.081,-.054],[51,-.32],[55,-b.lean]);
        const yaw=ramp(f,37,52),dir=cos(PI*yaw);
        const left=[T(f,[34,a.world(a.legs.L.end)[0]],[41,-113],[46,-113],[55,b.world(b.legs.L.end)[0]]),
          T(f,[34,a.world(a.legs.L.end)[1]],[41,-20],[46,-20],[55,b.world(b.legs.L.end)[1]])];
        const boots={
          R:{...flat(a.world(a.legs.R.end)[0]),facing:dir,contact:yaw>0&&yaw<1?'pivot':'sole'},
          L:{...foot(left,T(f,[34,a.lean+a.legs.L.angle],[41,0],[46,0],[55,-b.lean-b.legs.L.angle]),
            f>=41&&f<=46?'sole':null),facing:cos(PI*ramp(f,34,41))}
        };
        m=body(hip,lean,boots);
        const depth=m.props.depth={};
        const project=(chain,u,key)=>{
          const {root,joint,end}=chain,d=sub(end,root);
          const axis=add(root,d.map(v=>v*((joint[0]-root[0])*d[0]+(joint[1]-root[1])*d[1])/(d[0]**2+d[1]**2)));
          depth[key]=hypot(...sub(joint,axis))*sin(PI*u);
          chain.joint=mix(axis,joint,cos(PI*u));
        };
        for(const k of limbs){
          const near=k==='R';
          project(m.legs[k],near?yaw:ramp(f,36,49),'leg'+k);
          const from=a.arms[k],to=b.arms[k];
          const local=(actor,point)=>sub(actor.world(point),[actor.x,-actor.h*1000]);
          const u=ramp(f,34,55),open=pulse(f,34,41,46,55);
          const root=add(hip,add(mix(local(a,from.root),local(b,to.root),u),[open*(near?63:-63),0]));
          const start=sub(a.world(from.end),a.world(from.root)),end=sub(b.world(to.end),b.world(to.root));
          const wrist=add(root,mix(mix(start,end,u),[near?116:-142,near?157:108],open));
          const arm=m.arms[k]=StickAct.chain(root,wrist,140,130,1);
          project(arm,ramp(f,near?38:36,near?51:48),'arm'+k);
        }
      }
      const gaze=1-2*ramp(f,28,35),yaw=1-2*ramp(f,32,47);
      return face(m,f,[[0,'focus',0],[25,'surprise',4],[33,'strain',7],[51,'focus',8]],
        [.91*gaze,.14+.34*pulse(f,31,39,42,51)],.054*yaw,pulse(f,40,42,43,46),.8*yaw);
    }
    return Object.fromEntries(Object.entries({kick,knockback,crawl,stairs,turn}).map(([name,fn])=>
      [name,t=>fn(clamp(t*30,0,frames[name]-1))]));
  });
  // Optional artwork for the physical surfaces. The drawing coordinates
  // below are identical to the contact coordinates used by the solvers.
  function staircase(c,{top='#ffe1a5',front='#975038',edge='#4c3230'}={}){
    for(let i=-8;i<17;i++){
      const [x,y]=step(i);
      c.fillStyle=front;c.fillRect(x,y,tread+1,1900);
      c.fillStyle=edge;c.fillRect(x,y,7,1900);c.fillRect(x,y+14,tread,8);
      c.fillStyle=top;c.fillRect(x,y,tread,14);
      c.fillStyle='#502e2855';c.fillRect(x+7,y+22,6,1400);
    }
  }
  function pad(c,{center,angle}){
    c.save();c.translate(...center);c.rotate(angle);
    rrect(c,-42,-139,84,278,24);fillStroke(c,'#2e4164',10,INK);
    rrect(c,9,-132,29,264,13);fillStroke(c,'#f08741',0);
    for(const dy of [-91,91]){
      rrect(c,-38,dy-10,76,20,5);fillStroke(c,'#fce7ac',5,INK);
    }
    ellipse(c,0,0,29,52);fillStroke(c,'#f8ce73',6,INK);
    ellipse(c,0,0,13,27);fillStroke(c,'#c55235',0);
    c.restore();
  }
  function draw(c,o,{drawActor=drawStick,companion={},terrain=true}={}){
    const {x,y,s=400,flip=1,t=0,sequence}=o;
    if(!Object.hasOwn(frames,sequence))throw RangeError('Unknown stunt '+sequence);
    const models=[];
    function actor(opts){
      const {sequence:name}=opts;
      const m=StickSequence.pose(opts);
      if(name==='knockback'||(name==='stairs'&&terrain)){
        c.save();c.translate(opts.x,opts.y);c.scale(opts.flip*opts.s/1000,opts.s/1000);
        if(name==='stairs')staircase(c,typeof terrain==='object'?terrain:{});
        else pad(c,m.props.pad);
        c.restore();
      }
      models.push(drawActor(c,opts));
    }
    actor({hat:'none',belt:false,shadow:false,...o,s,flip});
    if(sequence==='kick'&&companion!==false){
      actor({hat:'none',belt:false,shadow:false,cols:PAL.blue,...companion,sequence:'knockback',
        x:x+flip*s*gap/1000,y,s,t,flip:-flip});
    }
    return models;
  }
  return Object.freeze({frames,gap,rise,tread,level,step,staircase,pad,draw});
})();
