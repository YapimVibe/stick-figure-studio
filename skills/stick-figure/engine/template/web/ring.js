// A continuous, seekable boxing drill. Stage coordinates use the distance
// between the two guard origins, even while either boxer is stepping.
const StickRing = (() => {
  'use strict';
  const gap=674, radius=47, frames=234;
  const events=[
    {frame:54,side:0,hand:'L',height:-526,force:.47},
    {frame:73,side:0,hand:'R',height:-458,force:1},
    {frame:109,side:0,hand:'R',height:-520,miss:true},
    {frame:142,side:1,hand:'L',height:-522,force:.62},
    {frame:164,side:1,hand:'R',height:-477,force:1},
    {frame:208,touch:true}
  ];
  const landing=[24,29];
  StickSequence.extend(({add,sub,mix,rotate,track,ramp,pulse,foot,pivot,heel,toe})=>{
    // Match the final heel strike of the stock walk. Relax each shoe around
    // its own loaded edge while the pelvis continues into the braking step.
    function entry(f,id) {
      const d=f-landing[id],pace=id?.91:1.07;
      const m=StickMotion.pose({gait:'walk',x:0,y:0,s:1000,t:Math.min(0,d)/30,pace});
      const boots={};
      for(const k of ['L','R']){
        const l=m.legs[k],end=m.world(l.end),a=l.angle+m.lean;
        const near=k==='R',anchor=near?heel:toe;
        boots[k]=d<0?foot(end,a,l.contact):pivot(add(end,rotate(anchor,a)),a*(1-ramp(d,0,near?4:8)),
          near?'heel':'toe');
        if(d>=(near?4:8))boots[k].contact='sole';
      }
      return {m,boots};
    }
    function boxer(t,{partner}){
      const f=clamp(t*30,0,frames-1),id=partner?1:0;
      const d=f-landing[id],{m,boots}=entry(f,id);
      const settle=ramp(d,0,12),guard=ramp(d,-7,11);
      const push=pulse(f,88,95,97,103);
      const bluff=pulse(f,85,91,92,99);
      const rest=ramp(f,175,193);
      const touch=pulse(f,193,208,211,226);
      // The defending boxer moves the rear foot first. Both change their
      // anchor by the same world distance, in opposite local directions.
      const shift=id?-116:116;
      const travel=id?ramp(f,93,119):ramp(f,97,123);
      const advance=travel*shift;
      for (const k of ['L','R']) {
        const start=id?(k==='L'?92:108):(k==='R'?96:112);
        if(f<start)continue;
        const u=ramp(f,start,start+12);
        const lift=Math.sin(Math.PI*u),r=(id?-1:1)*.24*Math.sin(TAU*u);
        boots[k]=foot(add(boots[k].end,[shift*u,-49*lift]),r,u===1||u===0?'sole':null);
      }
      const breath=Math.sin(f*.17+id)*settle;
      let x=advance+(id?-6:8)+3*breath;
      let y=(id?-275:-259)+5*breath;
      let lean=(id?.012:.122)+.012*breath;
      let head=id?-.035:.084,blink=0,down=.02;
      const faces=[[0,'calm',0],[id?15:6,'focus',9]];
      const target={},weights={},turn={L:0,R:0};
      let cover=0,roll=0;
      if(id){
        const evade=pulse(f,98,108,111,125);
        x-=27*evade;
        y+=evade*52+bluff*14;
        lean-=.195*evade;
        head-=.19*evade;
        cover=bluff*.82;
        faces.push([89,'doubt',4],[99,'surprise',6],[113,'focus',9]);
      }else{
        lean+=.056*bluff-.09*push;
        y+=push*26+50*pulse(f,98,107,114,124);
        x+=bluff*14-push*22;
      }
      for(const e of events){
        if(e.touch)continue;
        const u=f-e.frame;
        if(e.side===id)faces.push([e.frame-6,'strain',5],[e.frame+3,e.miss?'surprise':'focus',7]);
        else if(!e.miss)faces.push([e.frame,'pain',2],[e.frame+4,'focus',8]);
        if(u<-13||u>13)continue;
        const strike=id===e.side, power=e.force??1;
        const load=pulse(u,-11,-5,-4,0),drive=pulse(u,-6,0,1.5,12);
        const reach=pulse(u,-5,0,1,9),brace=pulse(u,-8,0,2,11);
        const spring=pulse(u,0,3,4,12)*power;
        const follow=ramp(u,0,1)*power*9;
        if(strike){
          x+=(id?68:39)*drive-25*load;
          lean+=(id?.21:.14)*drive-.093*load;
          head+=.035*drive-.05*load;
          y+=18*load+(id?28:9)*drive;
          roll+=.36*drive;
          if(u<=-6)continue;
          turn[e.hand]=drive;
          weights[e.hand]=reach;
          const aim=advance+(e.miss?368:389+follow);
          target[e.hand]=[aim,e.height+(e.miss?129:40)*Math.sin(Math.PI*reach)];
          if(e.miss)down=.09*drive;

        }else if(!e.miss){
          x-=10*brace+26*spring;
          y+=13*brace+16*spring;
          lean-=.042*brace+.104*spring;
          head-=.19*pulse(u,1,4,4.5,13)*power;
          blink=pulse(u,-1,1,2,5);
          if(u<=-8)continue;
          weights.L=brace;
          target.L=[advance+gap-2*radius-389-follow-21*spring*ramp(u,1,3),e.height];

        }
      }
      // Bodies relax before the two lead hands meet for a glove tap.
      x=lerp(x,advance,rest)+15*touch;
      y=lerp(y,-289+2*breath,rest)+9*touch;
      lean=lerp(lean,.03,rest)+.063*touch;
      head=lerp(head,0,rest)+.09*pulse(f,207,214,215,224);
      if(touch>0){weights.L=touch;target.L=[advance+gap/2-radius,-489]}
      if(roll>0&&boots.L.contact==='sole'&&(f<96||f>126))boots.L=pivot(add(boots.L.end,toe),roll);
      const hip=d<0?[m.x,-m.h*1000]:[
        lerp(0,x,settle)+14.4*(id?.91:1.07)*d*(1-clamp(d/12))**2,
        track(d,[[0,-301.25,6.6*(id?.91:1.07)],[5,-253],[12,y]])];
      lean=lerp(m.lean,lean,settle);
      const legs={},arms={};
      for(const k of ['L','R']){
        const l=boots[k];
        legs[k]={...StickAct.chain(hip,l.end,155,155,-1),...l};
        const near=k==='R',walk=m.arms[k];
        const root0=sub(m.world(walk.root),[m.x,-m.h*1000]);
        const root=add(hip,mix(root0,rotate([lerp(near?32:9,near?(id?24:25):27,turn[k]),-235],lean),guard));
        const free=sub(m.world(walk.end),m.world(walk.root));
        const guardPos=near?[94+id*14,91-13*id-34*cover]:[165+id*12,-14-11*id-18*cover];
        if(near)guardPos[1]+=38*turn.L+33*(weights.L??0)*(1-turn.L);
        else {guardPos[1]+=26*turn.R;guardPos[0]-=53*turn.R;}
        const relaxed=near?[-40,241]:[122,195];
        const v=mix(free,mix(guardPos,relaxed,rest),guard);
        const wrist=add(root,v);
        if(!near&&!id)wrist[0]+=99*bluff;
        if(near)wrist[1]+=94*turn.R*(1-(weights.R??0));
        const end=target[k]?mix(wrist,target[k],weights[k]):wrist;
        arms[k]=StickAct.chain(root,end,140,130,1);
      }
      if(!id)faces.push([118,'focus',9]);
      faces.push([179,'relief',9],[195,'calm',6],[211,'joy',9]);
      const face=StickAct.face(f,faces.sort((a,b)=>a[0]-b[0]),[.93,down+.26*touch],Math.max(blink,pulse(d,2,4,5,8)));
      face.yaw=.64-.31*touch;
      return {hip,lean,legs,arms,face,tilt:head-lean,offset:0,props:{ring:{gap,radius}}};
    }
    return {ring:boxer};
  });
  function actor(o,partner){
    const {x,y,t=0,s=400,flip=1}=o;
    return {sequence:'ring',x:partner?x+flip*gap*s/1000:x,y,t,s,flip:partner?-flip:flip,partner};
  }
  const pose=(o,partner=false)=>StickSequence.pose(actor(o,partner));
  function draw(ctx,o,{drawActor=drawStick,red={},blue={}}={}){
    return [red,blue].map((style,i)=>{
      const col=i?'#139fc1':'#ef4939';
      const hand=(c,k,p,a,side)=>{
        c.save();c.translate(...p);
        c.scale(.001,.001);
        c.save();c.rotate(-side*a);
        rrect(c,-25,-69,50,36,7);fillStroke(c,"#fff2ce",8,INK);
        line(c,-14,-58,14,-58,5,col);c.restore();
        circle(c,0,0,radius-4);fillStroke(c,k==='L'?(i?'#156d96':'#b72f3b'):col,8,INK);
        ellipse(c,-9,-21,18,7);c.fillStyle='#fff6d9a6';c.fill();
        c.restore();
      };
      return drawActor(ctx,{hat:'none',belt:false,vest:false,wardrobe:false,cols:[col,col],hand,
        ...style,...actor(o,!!i)});
    });
  }
  return Object.freeze({gap,radius,frames,events,landing,pose,draw});
})();
