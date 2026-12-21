// Contact cues and two-person acting in thousandths of character scale.
// The second actor uses the same local pose convention, mirrored at gap.
const StickDrama=(()=>{
  'use strict';
  const {sin,cos,PI,hypot,atan2}=Math;
  const frames=Object.freeze({stab:121,death:98,duel:101,clash:90,wall:86,tumble:101,lantern:104,storm:97,exchange:123});
  const gap={stab:632,duel:934,clash:596,exchange:714};
  const settings={
    stab:['reaction',.7,1.2,.05,1],death:['delay',0,.5,.05,.15],duel:['reach',310,402,2,358],
    clash:['force',.5,1.2,.05,1],wall:['recoil',.5,1.3,.05,1],tumble:['rise',60,120,5,90],
    lantern:['weight',.5,1.5,.1,1],storm:['wind',-1,1,.1,.4],exchange:['reply',0,.55,.05,.25]
  };
  const cues={stab:[21],duel:[23,51,76],clash:[21,47,66],wall:[26],lantern:[24,80],storm:[28,66]};
  function param(n,physics={}){
    if(!Object.hasOwn(settings,n))throw RangeError('Unknown drama clip');
    const [key,lo,hi,,base]=settings[n],v=physics[key]??base;
    if(!Number.isFinite(v)||v<lo||v>hi)throw RangeError('Invalid '+key);
    return v;
  }
  const sides=['L','R'];
  const cap=(a,b,x)=>Math.min(b,Math.max(a,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  function dialogue(t,reply=.25,beats){
    // [speaker, peak time in seconds, half duration, mouth opening]
    const words=beats??[[0,.22,.16,35],[0,.41,.12,18],[0,.64,.16,42],[0,.89,.13,24],[0,1.12,.14,36],
      [1,1.35+reply,.17,32],[1,1.62+reply,.16,46],[1,1.83+reply,.13,20],[1,2.1+reply,.17,42],
      [1,2.37+reply,.15,24],[0,3.2,.15,24],[0,3.46,.14,34],[0,3.67,.12,18]];
    if(!Array.isArray(words)||!Number.isFinite(t))throw RangeError('Invalid dialogue');
    const speaking=[0,0],attention=[0,0];
    let best=0,opening=0,who=-1;
    for(const [id,peak,width,amount] of words){
      if(![0,1].includes(id)||![peak,width,amount].every(Number.isFinite)||width<=0||amount<0||amount>55)
        throw RangeError('Invalid dialogue cue');
      const strength=smooth(1-Math.abs(t-peak)/width);
      // Hands anticipate a syllable, the listener follows the voice.
      speaking[id]=Math.max(speaking[id],smooth(1-Math.abs(t-peak+.035)/(width+.29)));
      attention[1-id]=Math.max(attention[1-id],smooth(1-Math.abs(t-peak-.12)/(width+.21)));
      if(strength>best){best=strength;opening=amount*strength;who=id}
    }
    return {who,opening,speaking,attention};
  }
  const stairs={count:6,edge:398,width:231};
  function terrain(x,rise){
    return rise*cap(0,stairs.count,1+Math.floor((x-stairs.edge)/stairs.width));
  }
  // Disks cover the round jacket, head, palms and joints. Interpolate capsules
  // along the legs, then test the actual rotated outline of each shoe.
  function hull(m){
    const pts=[[...m.world([0,-.765]),198.5]];
    for(let i=0;i<=10;i++)pts.push([...m.world([0,-.374-.0148*i]),112.5]);
    for(const k of sides){
      const l=m.legs[k],a=m.arms[k],p=m.world(l.end),r=l.angle+m.lean;
      for(const [x,y] of [[-27.5,20],[52.5,20],[52.5,-5],[7,-18],[-27.5,-13]])
        pts.push([p[0]+x*cos(r)-y*sin(r),p[1]+x*sin(r)+y*cos(r),0]);
      for(const part of [l,a]){
        const [root,joint,end]=[part.root,part.joint,part.end].map(m.world);
        for(const [u,v] of [[root,joint],[joint,end]])for(let j=0;j<=8;j++)
          pts.push([lerp(u[0],v[0],j/8),lerp(u[1],v[1],j/8),14]);
      }
      pts.push([...m.world(a.end),30]);
    }
    return pts;
  }
  let descent;
  function stairsTrack(rise){
    if(descent?.rise===rise)return descent;
    const y=[],events=[],limit=[];
    const hz=120,dt=1/hz;
    for(let i=0;i<=400;i++){
      const m=StickSequence.pose({x:0,y:0,t:i/150,s:1000,sequence:'roll'});
      let top=rise*stairs.count;
      for(const [x,v,r] of hull(m)){
        const j=cap(0,stairs.count,1+Math.floor((x-stairs.edge)/stairs.width));
        top=Math.min(top,j*rise-v-r);
        if(j>0){
          const d=x-stairs.edge-(j-1)*stairs.width;
          if(d<r)top=Math.min(top,(j-1)*rise-v-Math.sqrt(r*r-d*d));
        }
      }
      limit.push(Math.max(0,top));
    }
    // A rotating silhouette may extend back across an edge. Reserve the
    // clearance before it gets there so the center never pops upward.
    for(let i=limit.length-2;i>=0;i--)limit[i]=Math.min(limit[i],limit[i+1]);
    let v=0,z=0;
    for(let i=0;i<limit.length;i++){
      v+=5100*dt;z+=v*dt;
      if(z>=limit[i]){
        if(v>410)events.push({kind:'land',t:i*dt,speed:v});
        z=limit[i];v=v>410?-.17*v:0;
      }
      y.push(z);
    }
    descent={rise,events,at(t){const q=clamp(t*hz,0,y.length-1),i=Math.floor(q);
      return lerp(y[i],y[i+1]??y[i],q-i)}};
    return descent;
  }
  function events(name,physics){
    const v=param(name,physics);
    if(name==='tumble')return stairsTrack(v).events;
    if(name==='stab')return [{kind:'contact',t:.7},{kind:'land',t:2.5},{kind:'still',t:3.2}];
    if(name==='death')return [{kind:'land',t:1.8+v},{kind:'still',t:2.5+v}];
    return (cues[name]??[]).map(f=>({kind:name==='storm'?'splash':name==='lantern'?'grip':'contact',t:f/30}));
  }
  StickSequence.extend(({add,sub,rotate,mix,track,ramp,pulse,foot})=>{
    const T=(f,...keys)=>track(f,keys);
    function body(x,y,lean,left=-85,right=91){
      const p={hip:[x,y],lean,legs:{},arms:{},offset:0,props:{}};
      for(const k of sides){
        const near=k==='R',pt=near?right:left;
        const shoe=typeof pt==='number'?foot([pt,-20],0,'sole'):pt;
        p.legs[k]={...StickAct.chain(p.hip,shoe.end,155,155,-1),...shoe};
        p.arms[k]={root:add(p.hip,rotate([near?32:-32,-235],lean))};
      }
      return p;
    }
    function arm(p,k,u,b,aim,w=1){
      const root=p.arms[k].root,joint=add(root,[140*sin(u),140*cos(u)]);
      const end=add(joint,[130*sin(u+b),130*cos(u+b)]);
      p.arms[k]=aim&&w>0?StickAct.chain(root,mix(end,aim,w),140,130,1):{root,joint,end};
    }
    function act(p,f,keys,look,head,blink=0){
      p.face=StickAct.face(f,keys,look,blink);p.face.yaw=.56;
      p.tilt=head-p.lean;return p;
    }
    function step(x,y,u,height=43){
      return foot([lerp(x,y,u),-20-height*sin(u*PI)],0,(u===0||u===1)?'sole':null);
    }
    // In the paired take f=0 is the first contact. The second take permits
    // a separate lead-in and a clean sustained last frame.
    function collapse(f,v){
      const recoil=pulse(f,0,5,6,16)*v;
      const sink=ramp(f,7,36),tip=ramp(f,30,54),bounce=pulse(f,54,57,58,63);
      const lean=.012-.203*recoil+.34*pulse(f,6,19,23,38)-1.361*tip+.069*bounce;
      const y=-288+25*recoil+132*sink+59*tip-14*bounce;
      const p=body(-19*recoil-74*sink-93*tip,y,lean,-88,95);
      const hold=pulse(f,3,14,32,60);
      for(const k of sides){
        const near=k==='R',w=near?1:-1;
        const goal=add(p.hip,rotate([106,-98+w*32],lean));
        const u=(near ? .07 : -.61)+recoil*(near?.62:-.75)+tip*(near?1.53:1.95);
        arm(p,k,u,lerp(.54,near?.39:.58,tip),goal,hold);
        // The free hand releases last and goes limp against the floor.
        if(near&&f>52){
          const a=p.arms[k];
          p.arms[k]=StickAct.chain(a.root,mix(a.end,[-189,-30],ramp(f,52,69)),140,130,1);
        }
      }
      const rest=ramp(f,53,72);
      act(p,f,[[-30,'focus',0],[.1,'surprise',2],[6,'pain',5],[22,'fear',7],[35,'strain',6],[56,'sad',7]],
        [.79-.69*rest,.05+.53*pulse(f,-16,-9,-4,0)+.74*pulse(f,4,14,31,47)],lean*(.12+.88*tip)+.24*hold-.12*recoil,
        pulse(f,5,7,10,15)+ramp(f,40,51));
      p.face.acting[8]*=1-rest;p.face.acting[7]*=1-rest;
      p.face.expired=f>=72;
      p.props={still:f>=75,breath:1-rest};return p;
    }
    function stab(f,other,v){
      if(other)return collapse(f-21,v);
      const load=pulse(f,1,12,14,22),u=pulse(f,14,24,27,40),settle=ramp(f,38,69);
      const p=body(-24*load+42*u-11*settle,-279+28*u+13*load,.065-.12*load+.245*u-.12*settle,-107,134);
      const aim=[166-38*load+198*u,-344-56*load-75*u];
      arm(p,'R',0,0,aim);arm(p,'L',-.56-.72*u+.26*load,.52);
      p.props={weapon:'knife',angle:.54-.66*load-.54*u+.4*settle,grip:1};
      return act(p,f,[[0,'focus',0],[12,'angry',7],[23,'effort',3],[36,'surprise',7],[67,'fear',9]],
        [.86,.03+.77*ramp(f,46,86)],.09+.17*u+.21*settle,pulse(f,21,23,24,27));
    }
    function duel(f,other,reach){
      const hits=[23,51,76];
      let drive=0,guard=0,load=0;
      for(const [j,at] of hits.entries()){
        const strike=(j%2===1)===other;
        const beat=pulse(f,at-(strike?10:8),at,at+2,at+12);
        if(strike){drive+=beat;load+=pulse(f,at-20,at-12,at-10,at)}
        else guard+=beat;
      }
      const push=drive+guard;
      const p=body(43*drive-15*guard-22*load,-273+28*push+17*load,.08+.15*drive-.1*guard-.12*load,-108,125);
      const hand=[193+101*drive+26*guard+2*load,-410-52*drive-37*guard-38*load];
      arm(p,'R',0,0,hand);
      const angle=-.97-.37*load+.43*drive+.29*guard;
      if(other)arm(p,'L',0,0,add(hand,rotate([-78,0],angle)));
      else arm(p,'L',-.61-.56*drive,.67);
      p.props={weapon:other?'staff':'sword',angle,reach,grip:1};
      return act(p,f,[[0,'focus',0],[18,'effort',4],[32,'focus',6],[47,'strain',3],[60,'angry',6],
        [74,'effort',3],[83,'relief',11]],[.92,.09+.25*push],.06+.15*drive-.17*guard,
        Math.max(...hits.map(a=>pulse(f,a,a+1,a+2,a+5))));
    }
    function clash(f,other,v){
      const a=pulse(f,11,21,23,34),b=pulse(f,35,47,49,59),c=pulse(f,55,66,68,82);
      const push=other?b:a+c,block=other?a+c:b;
      const weight=(push-block)*v;
      const p=body(24*weight,-272+23*(push+block),.09+.143*weight,-104,114);
      const x=268+(other?-1:1)*(a*37-b*40+c*24)*v;
      const y=-462-31*a+34*b+15*c;
      arm(p,'R',.26,1.6,[x,y],push+block);
      arm(p,'L',.13,1.84,[159-39*push,-445+58*push],.86);
      p.props={block,grip:1};
      return act(p,f,[[0,'focus',0],[17,'effort',4],[34,'focus',5],[45,'angry',4],[63,'strain',4],[74,'relief',9]],
        [.83,.1+.3*block],.07+.12*weight,pulse(f,21,22,23,26)+pulse(f,47,48,49,53)+pulse(f,66,67,68,71));
    }
    function wall(f,v){
      const a=ramp(f,1,13),b=ramp(f,13,25),back=ramp(f,32,50);
      const reach=pulse(f,12,26,31,47),hit=pulse(f,26,30,31,43)*v;
      const x=T(f,[0,0],[12,112,14],[23,285,12],[26,314],[30,324],[45,254],[64,248],[83,246]);
      const p=body(x,-269+41*sin(PI*a)+44*sin(PI*b)+42*hit+24*sin(PI*back),
        .104-.014*reach-.12*hit-.25*pulse(f,31,42,43,56),
        step(-66,238,a),step(86,411,b));
      for(const k of sides)arm(p,k,k==='R'?.16:-.65,.59,[533,k==='R'?-420:-501],reach);
      p.props={barrier:563,reach};
      return act(p,f,[[0,'focus',0],[12,'fear',7],[26,'pain',2],[39,'doubt',8],[63,'relief',8]],
        [.9,.13+.31*hit],.08+.11*reach-.28*hit,pulse(f,24,26,31,36));
    }
    function tumble(f,v){
      const t=f/30,m=StickSequence.pose({sequence:'roll',x:0,y:0,t:t*.8,s:1000});
      const fall=stairsTrack(v).at(t);
      const point=a=>add(m.world(a),[0,fall]);
      const p={hip:point([0,-.3]),lean:m.lean,offset:0,arms:{},legs:{},props:{rise:v,fall}};
      for(const k of sides){
        const copy=l=>({root:point(l.root),joint:point(l.joint),end:point(l.end)});
        p.arms[k]=copy(m.arms[k]);
        const l=m.legs[k];p.legs[k]={...copy(l),rotation:l.angle+m.lean,contact:l.contact};
      }
      p.face=StickAct.face(f,[[0,'focus',0],[3,'surprise',6],[19,'fear',5],[30,'strain',5],[66,'pain',5],[81,'doubt',13]],
        [.72,.39],pulse(f,32,35,61,69));p.tilt=m.tilt;
      return p;
    }
    function lantern(f,weight){
      const lift=pulse(f,25,44,60,80),grip=pulse(f,17,24,80,87),yank=pulse(f,25,30,31,39)*weight;
      const near=pulse(f,0,19,83,101);
      const p=body(14*near-16*weight*lift,-284+26*near+18*yank,.055+.164*near-.206*lift,-93,105);
      const angle=.12*weight*(pulse(f,27,37,39,48)-.62*pulse(f,44,52,53,62)+.6*pulse(f,62,71,72,79));
      const handle=[293-78*lift,-354-Math.max(0,164*lift-24*yank)-15*Math.abs(sin(angle))];
      arm(p,'R',.03,.46,handle,near);arm(p,'L',-.5-.42*lift,.48);
      p.props={handle,grip,angle};
      return act(p,f,[[0,'focus',0],[25,'strain',4],[43,'surprise',7],[59,'joy',7],[74,'focus',6],[87,'relief',8]],
        [.48,.78-.18*lift],.19-.14*lift,pulse(f,26,28,30,34));
    }
    function exchange(f,other,reply,beats){
      const t=f/30,line=dialogue(t,reply,beats),speaker=line.who===Number(other);
      const word=speaker?line.opening:0;
      const attention=line.attention[Number(other)];
      const gesture=beats?line.speaking[Number(other)]:other?pulse(t,1.23+reply,1.6+reply,2.14+reply,2.72+reply):
        pulse(t,.08,.43,.75,1.23)+.61*pulse(t,3.05,3.35,3.53,3.98);
      const nod=beats ? .39*attention : other?pulse(t,.87,1.1,1.13,1.38):pulse(t,2.39+reply,2.62+reply,2.66+reply,2.95+reply);
      const p=body(15*gesture,-296+9*nod,.034+.071*gesture,-76,82);
      arm(p,'R',.03+.42*gesture,.47+1.09*gesture);arm(p,'L',-.55+.57*gesture,.53);
      act(p,t,other?[[0,'calm',0],[.42,'doubt',.3],[1.38,'focus',.32],[3.19,'relief',.34]]:
        [[0,'focus',0],[1.3,'calm',.34],[1.85+reply,'surprise',.17],[2.88,'calm',.22]],
        [.77+.2*attention,.3*nod-.12*attention],.02+.19*nod-.08*gesture-.04*attention,pulse(t,other?.63:1.24,other?.69:1.3,other?.72:1.33,other?.79:1.4));
      p.face.acting[8]=word;p.face.acting[6]=33-8*word/55;
      p.props={speaker,word,gesture};return p;
    }
    const clips={stab,duel,clash,exchange,wall:(f,o,v)=>wall(f,v),tumble:(f,o,v)=>tumble(f,v),
      lantern:(f,o,v)=>lantern(f,v),death:(f,o,v)=>collapse(f-30*v,1)};
    return Object.fromEntries(Object.entries(clips).map(([name,fn])=>[name,(t,{partner,physics,beats})=>
      fn(clamp(t*30,0,frames[name]-1),partner,param(name,physics),beats)]));
  });
  return Object.freeze({frames,settings,gap,events,param,dialogue,terrain,stairs,hull});
})();
