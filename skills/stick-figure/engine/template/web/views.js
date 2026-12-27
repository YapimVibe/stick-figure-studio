// Side and back views for every wardrobe actor, with quick turns between them.
//   style:{character:'memur',view:'side'}                      front | side | back
//   style:{view:'front',views:[{at:1.2,view:'side'},           seconds or cue name
//                              {during:'go',view:'side'},      only while a command runs
//                              {at:'go.end',view:'back',turn:.4,heading:-1}]}
// heading:-1 faces against the actor's flip. Joints come from the current
// motion: soles and committed hands keep their exact place in every view.
const StickViews=(()=>{
  'use strict';
  const {sin,cos,asin,atan2,hypot,min,max,abs,sign,PI}=Math;
  const alias={on:'front',yan:'side',profil:'side',arka:'back',sirt:'back'};
  // The front art is a slight three-quarter view, so it rests at 12 degrees.
  const rest={front:12,side:90,back:168};
  const smooth=u=>(u=clamp(u),u*u*(3-2*u));
  const nameOf=v=>{
    const k=alias[v]??v;
    if(!Object.hasOwn(rest,k))throw RangeError('Unknown view '+v);
    return k;
  };
  const wants=o=>!!o.views?.length||o.view!=null&&(typeof o.view==='object'||nameOf(o.view)!=='front');
  const pose=v=>{
    const q=typeof v==='object'?v:{view:v},heading=q.heading??1;
    if(heading!==1&&heading!==-1)throw RangeError('heading must be 1 or -1');
    return heading*rest[nameOf(q.view??'front')];
  };
  const wrap=a=>((a+180)%360+360)%360-180;
  // Shortest way round. Side to opposite side passes the camera.
  function swing(from,to){
    const d=wrap(to-from);
    return abs(abs(d)-180)<1e-6?-180*sign(wrap(from)):d;
  }
  const memo=new WeakMap();
  function events(o){
    const cues=o.sceneCues,start=pose(o.view??'front'),old=memo.get(o.views);
    if(old&&old.cues===cues&&old.start===start)return old.list;
    const time=v=>{
      const t=typeof v==='string'?cues?.[v]:v;
      if(!Number.isFinite(t))throw RangeError('Unknown view time '+v);
      return t;
    };
    const list=[];
    for(const [order,q] of (o.views??[]).entries()){
      const to=pose(q);
      if(q.turn!=null&&!(q.turn>=0))throw RangeError('Invalid turn duration');
      if(q.during==null){list.push({at:time(q.at??0)+(q.delay??0),to,turn:q.turn,order});continue}
      // Turn just before the command starts; return when it has finished.
      const id=q.during,span=q.turn??.26,a=time(id+'.start')-(q.lead??span*.6),b=time(id+'.end');
      list.push({at:a,to,turn:q.turn,order},{at:b,back:true,turn:q.turn,order});
    }
    list.sort((a,b)=>a.at-b.at||(b.back?1:0)-(a.back?1:0)||a.order-b.order);
    // A finished `during` returns to the last lasting view.
    let lasting=start;
    for(const e of list){if(e.back)e.to=lasting;else if(o.views[e.order].during==null)lasting=e.to}
    // Two commands in a row with the same view need no turn in between.
    const clean=list.filter((e,i)=>!(e.back&&list[i+1]&&!list[i+1].back&&list[i+1].at-e.at<.06));
    if(o.views)memo.set(o.views,{cues,start,list:clean});
    return clean;
  }
  // Angle in degrees at any time. The head leads, the body follows.
  function angles(o){
    const t=o.time??o.t??0;
    let from=pose(o.view??'front'),head=from,body=from,to=from,at=-1e9,turn=0,cover=0;
    let dh=0,db=0;
    const read=time=>{
      const u=turn>0?clamp((time-at)/turn):1;
      return [head+dh*smooth(u/.78),body+db*smooth((u-.16)/.84),u];
    };
    for(const e of events(o)){
      if(e.at>t)break;
      const [h,b]=read(e.at);
      if(abs(wrap(e.to-to))<1e-6)continue;
      head=wrap(h);body=wrap(b);to=e.to;at=e.at;dh=swing(head,to);
      // The body takes the same way round as the head.
      db=wrap(to-body);if(sign(db)!==sign(dh)&&abs(db)>1e-6&&abs(dh)>1e-6)db+=360*sign(dh);
      if(abs(db)>270)db=wrap(to-body);
      turn=e.turn??clamp(.13+.0017*abs(dh),.16,.46);cover=abs(dh)>50?1:0;
    }
    const [h,b,u]=read(t);
    // Free-standing feet step round one after the other.
    const step=(a,z)=>({angle:wrap(body+db*smooth((u-a)/(z-a))),lift:u<1&&abs(dh)>20?sin(PI*clamp((u-a)/(z-a))):0});
    return {head:wrap(h),body:wrap(b),feet:{R:step(.08,.50),L:step(.46,.90)},turning:u<1?sin(PI*u):0,blink:u<1?cover*clamp(1.5*sin(PI*clamp(u/.8))):0};
  }
  // 0 front, 90 side, 180 back; the three-quarter rests cover 12 degrees.
  const open=a=>clamp((abs(a)-12)/78,0,2)*90;
  const facing=a=>clamp(min(abs(a),180-abs(a))/12);
  function at(o){
    const a=angles(o),h=open(a.head),b=open(a.body);
    const heading=o.gait?1:a.body<0?-1:1;
    // The head shares the canvas of the body; near 0 and 180 both agree.
    const skew=sign(a.head||1)!==sign(a.body||1)&&!o.gait;
    return {...a,h:skew?(abs(a.body)>90?180:0):h,b,q:sin(b*PI/180),heading,
      facing:facing(a.body),look:skew?0:facing(a.head),front:h===0&&b===0&&heading===1&&a.turning===0};
  }

  // ----------------------------------------------------------------- rig
  const TOE=[52.5,20],HEEL=[-27.5,20];
  const rot=([x,y],r)=>[x*cos(r)-y*sin(r),x*sin(r)+y*cos(r)];
  const mix=(a,b,u)=>[lerp(a[0],b[0],u),lerp(a[1],b[1],u)];
  // The same ground contact seen on a shoe that points the other way: a toe
  // pivot becomes a heel pivot at the matching end of the same flat print.
  function reverseFoot([x,y],r){
    const s=1000,old=r>0?TOE:HEEL,now=r>0?HEEL:TOE,k=r>0?-.571*r:-1.75*r;
    if(!r)return {end:[-x,y],r:0};
    const a=rot(old,r),b=rot(now,k),flat=x*s-old[0]+a[0];
    return {end:[(-flat+now[0]-b[0])/s,y+(a[1]-b[1])/s],r:k};
  }
  function rig(o,motion,V,K){
    const B=o.B??K.buildOf(o.build),R=K.rigOf(o,motion,B),{q}=V,back=V.heading<0;
    const len=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
    const lean=back?-R.lean:R.lean,c=cos(R.lean),d=sin(R.lean),C=cos(lean),D=sin(lean);
    const world=([u,v])=>[c*u-d*(v+.3),d*u+c*(v+.3)];
    const local=([x,y])=>[C*x+D*y,-D*x+C*y-.3];
    const legs={},arms={},push=.05*max(0,B.girth-1);
    for(const [k,s] of [['L',-1],['R',1]]){
      // ---- legs: the ankle is fixed, only hips and knees turn.
      const l=R.legs[k],A=len(l.root,l.joint),Z=len(l.joint,l.end);
      let foot={...l};
      if(back){
        const w=world(l.end),f=reverseFoot(w,(l.angle??0)+R.lean),end=local([f.end[0],f.end[1]]);
        const root=[-l.root[0],-.3];
        foot={...foot,...K.solve(root,end,A,Z,motion?1:-s),angle:f.r-lean};
      }
      if(motion){
        const root=[foot.root[0]*(1-q),-.3];
        const side=K.solve(root,foot.end,A,Z,K.bend(foot.root,foot.joint,foot.end)||1);
        foot={...foot,root,joint:mix(foot.joint,side.joint,q),facing:(l.facing??1)*V.facing};
      }else{
        // Free-standing poses step round: one foot, then the other.
        const w=V.feet[k],own=w.angle<0?-1:1,agree=own===V.heading?1:-1,z=sin(open(w.angle)*PI/180);
        const end=[lerp(l.end[0]*own,s*.030+.004,z)*agree,l.end[1]-.020*w.lift],root=[lerp(foot.root[0],s*.010,q),-.3];
        const side=K.solve(root,end,A,Z,1),flat=K.solve(root,end,A,Z,K.bend(foot.root,foot.joint,foot.end)||1);
        foot={root,joint:mix(flat.joint,side.joint,q),end,angle:0,facing:lerp(.34*s*own,1,z)*agree};
      }
      legs[k]=foot;
      // ---- arms: committed hands stay, free hands follow the shoulder.
      const a=R.arms[k],hold=clamp(R.hold[k]),P=len(a.root,a.joint),Q=len(a.joint,a.end);
      const still=p=>local((w=>[-w[0],w[1]])(world(p))),kept=back?still(a.end):a.end;
      const turn=(root,flat)=>{
        const raised=p=>smooth((.235-(p[1]-a.root[1]))/.13);
        const rel=p=>{
          const x=p[0]-a.root[0],y=p[1]-a.root[1];
          if(!flat)return [root[0]+x,root[1]+y];
          // A lifted arm swings round to the front of the profile.
          const w=raised(a.end),low=motion?x:x*(s<0?.55:.75);
          return [root[0]+lerp(low,abs(x)*(s<0?.86:1)+.012,s<0||!motion?w:0),root[1]+y];
        };
        let joint=rel(a.joint),free=rel(a.end);
        // A plain raised hand waves in front of the profile, not across it.
        // Gags place hands on the face on purpose and are left alone.
        const over=flat&&motion?smooth((a.root[1]-free[1]-.01)/.09)*(1-clamp(o.physics?.pose?.gagWeight??0)):0;
        if(over>0){
          const wag=clamp(free[0]-root[0]-.16,-.07,.07),out=mix(free,[root[0]+.224,root[1]-.080-.95*wag],over);
          const bent=K.solve(root,out,P,Q,-1);joint=mix(joint,bent.joint,over);free=out;
        }
        if(!hold)return {root,joint,end:free};
        const end=mix(free,kept,hold),on=K.solve(root,end,P,Q,K.bend(a.root,a.joint,a.end)||1);
        return {root,joint:mix(joint,on.joint,min(1,hold*4)),end};
      };
      const sx=o.gait?a.root[0]-.028*B.stoop:s<0?.012:-.004,shoulder=[sx+.040*B.stoop-.35*push,a.root[1]];
      // Seen flat, an arm keeps its own side of the picture whichever way the
      // body faces, so nothing jumps when a turn passes straight front or back.
      const F=back?{root:still(a.root),joint:still(a.joint),end:kept}:a,S=q>0?turn(shoulder,true):F;
      const g={...a,root:mix(F.root,S.root,q),joint:mix(F.joint,S.joint,q),end:mix(F.end,S.end,q)};
      g.angle=s*atan2(g.end[0]-g.joint[0],g.end[1]-g.joint[1]);arms[k]=g;
    }
    return {...R,lean,legs,arms};
  }

  // --------------------------------------------------------------- torso
  // One outline whose control points blend from the front width to the
  // profile depth. `rear` and `fore` are distances from the spine.
  function torso(B,R,V){
    const {q}=V,behind=V.b>90,top=-.3-.32*R.torso,bot=-.27,H=bot-top,g=B.girth*(R.slim??1);
    const w0=.104*(B.belly?lerp(1,g,.62):g),w1=.104*g*(1+.42*B.belly),f0=behind?0:.03*B.belly;
    const thin=lerp(1,g,.75),chest=.076*thin+.006*B.belly,belly=.079*g+.102*B.belly,seat=.080*g+.022*B.belly,hump=.080*thin+.030*B.stoop;
    const wsL=lerp(w0,hump,q),wsR=lerp(w0,chest,q),wbL=lerp(w1-f0*.4,seat,q),wbR=lerp(w1+f0,belly,q),s=lerp(.034,.044,q)*B.stoop*(behind?q:1);
    const shape=c=>{
      c.beginPath();c.moveTo(-wsL+s,top+.1);c.quadraticCurveTo(-wsL+s,top,-.02+s,top);c.lineTo(.02+s,top);c.quadraticCurveTo(wsR+s,top,wsR+s,top+.1);
      c.bezierCurveTo(wsR+.01+s*.6,top+.4*H,wbR,top+.42*H,wbR,top+.71*H);c.bezierCurveTo(wbR,bot-.012,.07*wbR/.104,bot,.02*q,bot);
      c.bezierCurveTo(-.07*wbL/.104,bot,-wbL,bot-.012,-wbL,top+.71*H);c.bezierCurveTo(-wbL,top+.42*H,-wsL-.004+s*.6,top+.4*H,-wsL+s,top+.1);c.closePath();
    };
    const u=v=>clamp((v-.25)/.45),rear=v=>lerp(wsL,wbL,u(v)),fore=v=>lerp(wsR,wbR,u(v));
    // Chest coordinates live on a cylinder: x=-1..1 spans the painted half.
    // Values past 1.1 wrap right round, so vests and coats reach the spine.
    const map=turn=>(x,y)=>{
      const n=abs(x),lon=sign(x)*(n<=1?asin(n)*180/PI:90+min(90,(n-1)*900))+turn;
      const X=lon<=-90?-1-min(.3,(-90-lon)/120):lon>=90?1+min(.3,(lon-90)/120):sin(lon*PI/180);
      return [(X<0?X*rear(y):X*fore(y))+s*(1-y),top+H*y];
    };
    const p=map(V.b),pb=map(V.b-180);
    const base={top,bot,H,g,s,f:f0*(1-q),shape,rear,fore,half:v=>(rear(v)+fore(v))/2,waist:[rear(.86),fore(.86)]};
    return {...base,p,back:{...base,p:pb}};
  }

  // ----------------------------------------------------- outfits, behind
  const backs={
    clerk:{fill:f=>f.vest,art(c,T,f,K){const P=T.p;K.poly(c,[P(-.62,-.02),P(.62,-.02),P(.46,.09),P(-.46,.09)],'#ffffff',.009);
      line(c,...P(0,.12),...P(0,.98),.008,dark(f.vest));line(c,...P(-.50,.66),...P(.50,.66),.034,INK);line(c,...P(-.50,.66),...P(.50,.66),.018,dark(f.vest));K.dot(c,P(0,.66),.013,'#e8c04a',.007)}},
    overall:{art(c,T,f,K){const P=T.p,d=f.pants;K.poly(c,[P(-1.08,.64),P(-.4,.56),P(.4,.56),P(1.08,.64),P(1.08,1.12),P(-1.08,1.12)],d,.012);
      for(const s of [-1,1]){line(c,...P(s*.34,.60),...P(-s*.62,.0),.042,INK)}for(const s of [-1,1])line(c,...P(s*.34,.60),...P(-s*.62,.0),.024,d);
      for(const s of [-1,1])K.poly(c,[P(s*.22,.74),P(s*.62,.74),P(s*.58,.93),P(s*.26,.93)],K.dark(d,.14),.008)}},
    soldier:{art(c,T,f,K){const P=T.p;K.poly(c,[P(-.60,-.02),P(.60,-.02),P(.48,.10),P(-.48,.10)],K.light(f.top,.14),.009);
      line(c,...P(1,.14),...P(-.86,.78),.032,INK);line(c,...P(1,.14),...P(-.86,.78),.017,'#4b3a27');
      line(c,...P(-1.02,.80),...P(1.02,.80),.052,INK);line(c,...P(-1.02,.80),...P(1.02,.80),.034,'#4b3a27');
      K.poly(c,[P(-.62,.76),P(-.12,.76),P(-.14,1),P(-.60,1)],K.dark(f.top,.2),.009)}},
    doctor:{fill:f=>f.coat,art(c,T,f,K){const P=T.p;K.poly(c,[P(-.62,-.02),P(.62,-.02),P(.52,.12),P(-.52,.12)],'#ffffff',.009);
      line(c,...P(0,.70),...P(0,1),.008,'#a9adb4');line(c,...P(-.6,.64),...P(.6,.64),.036,INK);line(c,...P(-.6,.64),...P(.6,.64),.021,f.coat);for(const s of [-1,1])K.dot(c,P(s*.46,.64),.010,'#cfd6dc',.006)}},
    toga:{art(c,T,f,K){const P=T.p;c.save();for(const k of [0,.22,.44,.66]){c.beginPath();c.moveTo(...P(-.86,.02+k));c.quadraticCurveTo(...P(0,.36+k),...P(.98,.42+k));c.lineWidth=.008;c.strokeStyle='#b7a683';c.stroke()}c.restore();
      line(c,...P(-.60,.0),...P(1.02,.46),.030,f.accent)}},
    caveman:{art(c,T,f,K){const P=T.p;K.poly(c,[P(-1.06,-.05),P(-.36,-.02),P(0,.30),P(.5,.42),P(1.06,.50),P(1.08,1.15),P(-1.08,1.15)],f.top,.012);
      for(const [x,y,r] of [[-.55,.34,.021],[.45,.62,.024],[-.2,.62,.018],[-.66,.78,.02],[.12,.88,.019]]){const [a,b]=P(x,y);if(abs(x)<1){ellipse(c,a,b,r*1.15,r*.8,x);c.fillStyle=f.accent;c.fill()}}}},
    pajamas:{art(c,T,f,K){const P=T.p;K.poly(c,[P(-.58,-.02),P(.58,-.02),P(.46,.11),P(-.46,.11)],f.top,.009)}},
    suit:{fill:f=>f.jacket,art(c,T,f,K){const P=T.p,l=K.light(f.jacket,.16);K.poly(c,[P(-.42,-.05),P(.42,-.05),P(.40,.03),P(-.40,.03)],'#ffffff',.007);
      K.poly(c,[P(-.66,-.02),P(-.40,.03),P(.40,.03),P(.66,-.02),P(.52,.13),P(-.52,.13)],l,.009);line(c,...P(0,.13),...P(0,.99),.009,K.dark(f.jacket,.5))}},
    chef:{art(c,T,f,K){const P=T.p;K.poly(c,[P(-.60,-.02),P(.60,-.02),P(0,.26)],f.accent,.010);line(c,...P(-1.02,.80),...P(1.02,.80),.030,INK);line(c,...P(-1.02,.80),...P(1.02,.80),.014,'#d9d5c7')},bow:f=>'#fdfcf6'},
    student:{fill:f=>f.jacket,art(c,T,f,K){backs.suit.art(c,T,f,K)}},
    auntie:{art(c,T,f,K){const P=T.p;for(const s of [-1,1]){line(c,...P(s*.60,.0),...P(s*.10,.76),.032,INK);line(c,...P(s*.60,.0),...P(s*.10,.76),.016,f.apron)}
      line(c,...P(-1.02,.80),...P(1.02,.80),.032,INK);line(c,...P(-1.02,.80),...P(1.02,.80),.017,f.apron)},bow:f=>f.apron},
    king:{art(c,T,f,K){const P=T.p;line(c,...P(-1.02,.88),...P(1.02,.88),.040,INK);line(c,...P(-1.02,.88),...P(1.02,.88),.023,f.accent)}},
    tee:{art(c,T,f,K){const P=T.p;c.beginPath();c.moveTo(...P(-.42,.0));c.quadraticCurveTo(...P(0,.13),...P(.42,.0));c.lineWidth=.010;c.strokeStyle=K.dark(f.top,.35);c.stroke()}},
    dress:{art(c,T,f,K){const P=T.p;K.poly(c,[P(-.56,-.02),P(.56,-.02),P(.30,.16),P(0,.08),P(-.30,.16)],f.accent,.009);line(c,...P(0,.10),...P(0,.74),.008,K.dark(f.top,.35));
      line(c,...P(-1.02,.82),...P(1.02,.82),.036,INK);line(c,...P(-1.02,.82),...P(1.02,.82),.020,f.accent)},bow:f=>f.accent},
    hoodie:{art(){}},
    judge:{art(c,T,f,K){const P=T.p;K.poly(c,[P(-.62,-.02),P(.62,-.02),P(.58,.16),P(0,.24),P(-.58,.16)],K.light(f.top,.10),.010);
      for(const x of [-.5,-.17,.17,.5])line(c,...P(x,.24),...P(x*1.1,1),.008,K.dark(f.top,.55))}}
  };
  const dark=c=>{const n=parseInt(c.slice(1),16),m=v=>Math.round(v*.66).toString(16).padStart(2,'0');return '#'+m(n>>16)+m(n>>8&255)+m(n&255)};
  function bow(c,x,y,k,col,K){
    if(k<.02)return;
    c.save();c.translate(x,y);
    for(const s of [-1,1]){c.save();c.scale(s<0?-max(.62,k):max(-.30,lerp(-.62,1,k*1.15)),1);
      c.beginPath();c.moveTo(.006,.004);c.lineTo(.052,.115);c.lineTo(.022,.108);c.closePath();fillStroke(c,col,.010);
      c.beginPath();c.moveTo(0,0);c.bezierCurveTo(.03,-.052,.085,-.05,.082,-.002);c.bezierCurveTo(.085,.044,.03,.042,0,0);c.closePath();fillStroke(c,col,.011);c.restore()}
    circle(c,0,0,.015);fillStroke(c,K.dark(col,.1),.009);c.restore();
  }
  function hood(c,T,V,col,K){
    const u=sin((V.b-90)*PI/180),x=lerp(-T.rear(.1)*.72,0,clamp(u))+T.s,y=T.top+.055;
    c.save();c.translate(x,y);c.scale(lerp(.70,1,clamp(u)),1);
    c.beginPath();c.moveTo(-.088,-.035);c.bezierCurveTo(-.122,.055,-.05,.125,0,.13);c.bezierCurveTo(.05,.125,.122,.055,.088,-.035);c.quadraticCurveTo(0,.012,-.088,-.035);c.closePath();fillStroke(c,K.dark(col,.16),.014);
    c.beginPath();c.moveTo(-.05,.018);c.quadraticCurveTo(0,.055,.05,.018);c.lineWidth=.009;c.strokeStyle=K.dark(col,.5);c.stroke();c.restore();
  }
  function pack(c,T,V,col,K){
    // Rear box in profile, a full rucksack from behind.
    const u=clamp((V.b-90)/80),x=lerp(-T.rear(.4)-.045,0,u)+T.s*.5,w=lerp(.135,.196,u),h=.235*lerp(1,T.H/.35,.5),y=T.top+.035;
    c.save();c.translate(x,y);
    rrect(c,-w/2,0,w,h,.04);fillStroke(c,col,.016);rrect(c,-.028,-.022,.056,.030,.012);fillStroke(c,K.dark(col,.3),.009);
    rrect(c,-w/2+.004,.006,w-.008,h*.40,.032);fillStroke(c,K.light(col,.12),.011);
    rrect(c,-w*.34,h*.55,w*.68,h*.33,.014);fillStroke(c,K.dark(col,.18),.010);line(c,-w*.20,h*.64,w*.20,h*.64,.008,INK);c.restore();
  }
  function cape(c,R,T,V,color,t,K){
    const {q}=V,behind=V.b>90,H=K.hem(R,T,1.62,.05),sway=.012*sin(t*2.6)-.45*clamp(R.lean,-.3,.3),y=T.top+.05;
    const l=lerp(H.L[0]-.055,min(H.L[0],-T.rear(.9))-.095,q)+sway,r=lerp(H.Q[0]+.045,lerp(H.L[0],H.Q[0],.42),q)+sway*.5;
    const a=lerp(-T.rear(.2)*.86,-T.rear(.2)*.9,q)+T.s,b=lerp(T.fore(.2)*.86,.030,q)+T.s,shape=()=>{
      c.beginPath();c.moveTo(a,y+.03);c.bezierCurveTo(a-.055,y+.16,l+.01,H.low-.17,l,H.low-.014);
      c.quadraticCurveTo((l+r)/2,H.low+.020,r,H.low-.018);c.bezierCurveTo(r+.012,H.low-.2,b+.045*(1-q),y+.16,b,y+.03);c.quadraticCurveTo((a+b)/2,y-.045,a,y+.03);c.closePath()};
    shape();c.fillStyle=color;c.fill();c.save();shape();c.clip();
    for(const u of [.26,.52,.77]){c.beginPath();c.moveTo(lerp(a,b,lerp(.5,u,.6)),y+.07);c.quadraticCurveTo(lerp(a,b,u),(y+H.low)/2,lerp(l,r,u),H.low+.02);c.lineWidth=.010;c.strokeStyle=K.dark(color,.42);c.stroke()}
    c.fillStyle='rgba(30,10,40,.16)';c.beginPath();c.moveTo(lerp(a,b,.68),y);c.lineTo(lerp(l,r,.70),H.low+.05);c.lineTo(r+.1,H.low+.05);c.lineTo(b+.1,y);c.closePath();c.fill();
    c.restore();shape();fillStroke(c,null,.017);
    if(behind||q>.5){line(c,a+.004,y+.028,b-.004,y+.028,.052,INK);line(c,a+.004,y+.028,b-.004,y+.028,.034,'#fdf9ee')}
  }
  function apron(c,R,T,V,F,K,lie){
    const k=clamp((112-V.b)/40);if(k<=0)return;
    const sit=max(lie,clamp((abs(R.lean)+.15)/.9),R.h<.22?1:0),H=K.hem(R,T,(F.art==='auntie'?1.02:.92)*(1-.38*sit),0);
    const y=T.bot-.03,u=smooth(V.b/90),low=H.low-.012*sit,wl=T.rear(.9),wr=T.fore(.9);
    const a=lerp(-wl*.80,lerp(-wl,wr,.36),u),b=lerp(wr*.80,wr*.99,u),l=lerp(lerp(H.L[0],H.Q[0],.12),lerp(H.L[0],H.Q[0],.34),u),r=lerp(lerp(H.L[0],H.Q[0],.88),H.Q[0]+.006,u);
    c.beginPath();c.moveTo(a,y);c.quadraticCurveTo(lerp(min(a,H.L[0]*.86),(a+l)/2,u),(y+low)/2,l,low-.004);c.quadraticCurveTo((l+r)/2,low+.018,r,low-.004);c.quadraticCurveTo(max(b,r*.96),(y+low)/2,b,y);c.closePath();fillStroke(c,F.apron,.014);
    line(c,a+.008,y+.002,b-.008,y+.002,.022,F.apron);
    if(F.art==='auntie'){const x=lerp(-.052,lerp(a,b,.42),u),w=lerp(.10,.056,u);rrect(c,x,y+.03,w,.058,.012);fillStroke(c,K.light(F.apron,.35),.010)}
  }

  // ---------------------------------------------------------------- hair
  // 1/1000 units around the skull centre, radius 190. Side art faces +x.
  const nape=2.52,brow=-.62;
  const LINE=[[160,-116],[112,-130],[56,-114],[24,-52],[20,24],[-4,20],[-20,-28],[-50,-38],[-80,-6],[-88,64],[-108,118],[-154,116]];
  const cap=(K,c,h,{R=198,line=LINE,from=nape,to=brow+TAU,lw=16}={})=>K.crown(c,R,from,to,line,h,lw);
  // Whole skull from behind, down to a soft neckline.
  const rear=(K,c,h,{R=200,y=110,dip=16,lw=16}={})=>{
    const a=asin(min(.98,y/R)),x=R*cos(a);
    K.crown(c,R,PI-a,TAU+a,[[x*.86,y+dip*.6],[x*.4,y+dip],[0,y+dip*.55],[-x*.4,y+dip],[-x*.86,y+dip*.6],[-x,y]],h,lw);
  };
  function radial(c,K,h,from,to,n,r1,r2,line,seed=3){
    const pts=[],r=rng(seed);
    for(let i=0;i<=2*n;i++){const a=lerp(from,to,i/(2*n)),d=i%2?r2*(.94+.12*r()):r1;pts.push([d*cos(a-(i%2?.05:0)),d*sin(a-(i%2?.05:0))])}
    K.spikes(c,[...pts,...line],h);
  }
  const drape=(c,h,pts,lw=17)=>{c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i+=3)c.bezierCurveTo(...pts[i],...pts[i+1],...pts[i+2]);c.closePath();fillStroke(c,h,lw)};
  const combs=(K,c,h,list,w=8)=>K.strands(c,list,K.dark(h,.42),w);
  // fall: over the back and under the near arm. top: on the skull.
  // ear:false when the hair hides it.
  const bigFall=(K,c,h,len,hang,side)=>side?
    drape(c,h,[[-60,-180],[-250,-190],[-262,40*hang],[-238,len*.62*hang],[-226,len*.9*hang],[-262,len*hang],[-206,(len+24)*hang],[-120,(len+34)*hang],[-60,(len+6)*hang],[-8,(len-8)*hang],[8,len*.5*hang],[34,20],[46,-90]]):
    drape(c,h,[[-120,-164],[-262,-60*hang],[-232,len*.7*hang],[-248,len*hang],[-130,(len+44)*hang],[-60,(len-8)*hang],[0,(len+20)*hang],[70,(len-10)*hang],[140,(len+40)*hang],[248,(len-6)*hang],[232,len*.7*hang],[262,-60*hang],[120,-164],[70,-222],[-70,-222],[-120,-164]]);
  const LONG=[[164,-112],[116,-130],[60,-104],[32,-30],[26,60],[18,118],[-20,120],[-90,120],[-154,110]];
  const side={
    short:{top(K,c,h){cap(K,c,h);combs(K,c,h,[[-150,-60,-176,-10,-140,44],[-60,-168,30,-196,104,-150]])}},
    side:{top(K,c,h){cap(K,c,h,{R:204,line:[[176,-108],[150,-146],[62,-122],[26,-54],[20,26],[-4,20],[-20,-28],[-50,-38],[-80,-6],[-88,64],[-108,118],[-160,118]]});combs(K,c,h,[[128,-138,0,-176,-150,-84],[110,-160,-10,-206,-150,-124]])}},
    messy:{top(K,c,h){radial(c,K,h,nape,brow+TAU+.06,7,192,248,[[152,-100],[118,-138],[88,-92],[54,-128],[30,-58],[18,24],[-8,-20],[-44,-34],[-74,0],[-86,56],[-98,132],[-124,92]])}},
    spiky:{top(K,c,h){radial(c,K,h,nape,brow+TAU+.02,5,190,300,[[152,-108],[58,-124],[26,-46],[18,24],[-8,-22],[-48,-36],[-80,4],[-98,108]],5)}},
    curly:{ear:false,top(K,c,h){K.blobs(c,[[-160,104,44],[-198,38,50],[-206,-40,52],[-176,-112,56],[-120,-172,58],[-46,-206,60],[36,-204,58],[108,-172,50],[150,-134,34],[-104,120,40],[-50,96,40],[-20,44,40],[-6,-16,42],[18,-70,44],[60,-116,44],[-110,-30,110],[-60,-90,100],[-110,50,64]],h);circle(c,10,-150,46);c.fillStyle=h;c.fill();
      K.strands(c,[[-150,-150,-120,-186,-84,-164],[-40,-206,-6,-232,28,-202],[-196,-20,-214,16,-184,44],[-90,-60,-60,-90,-30,-60],[-130,40,-100,10,-70,40],[20,-150,48,-176,78,-150]],K.light(h,.25))}},
    afro:{ear:false,top(K,c,h){K.blobs(c,[[-150,96,84],[-220,10,96],[-222,-94,104],[-160,-196,112],[-50,-258,114],[66,-256,104],[134,-206,64],[-110,-60,150],[-30,-150,104],[10,-96,52],[-40,20,60]],h,17)}},
    bald:{top(K,c,h){c.beginPath();c.moveTo(-14,-18);c.quadraticCurveTo(-60,-48,-120,-40);c.quadraticCurveTo(-160,-38,-190,-20);c.arc(0,0,196,3.24,2.36,true);c.quadraticCurveTo(-112,118,-96,84);c.quadraticCurveTo(-88,20,-62,-12);c.quadraticCurveTo(-40,-30,-14,-18);c.closePath();fillStroke(c,h,13);
      combs(K,c,h,[[-176,-2,-130,-18,-90,-14],[-182,36,-146,20,-108,22],[-160,78,-138,62,-112,66]],7);K.strands(c,[[30,-150,70,-146,100,-118]],'#ffffff',13)}},
    combover:{top(K,c,h){side.bald.top(K,c,h);for(const [w,col] of [[22,INK],[9,h]])for(const k of [0,1,2]){c.beginPath();c.moveTo(-150,-70-k*14);c.bezierCurveTo(-120,-206-k*20,40,-226-k*22,122-k*20,-158-k*20);c.lineWidth=w;c.strokeStyle=col;c.lineCap='round';c.stroke()}}},
    bun:{under(K,c,h){circle(c,-142,-196,70);fillStroke(c,h,16);combs(K,c,h,[[-176,-212,-142,-250,-104,-212],[-168,-184,-138,-208,-110,-180]])},top(K,c,h){cap(K,c,h,{line:[[164,-110],[104,-110],[40,-62],[-10,-20],[-62,30],[-100,104],[-154,114]]});combs(K,c,h,[[130,-128,20,-150,-120,-130],[40,-62,-50,-80,-140,-108],[-90,90,-150,30,-160,-70]])}},
    long:{ear:false,fall(K,c,h,t,g){bigFall(K,c,h,330,g,true)},top(K,c,h){cap(K,c,h,{R:202,line:LONG});combs(K,c,h,[[120,-140,0,-150,-20,60],[60,-180,-90,-160,-110,70]])}},
    bob:{ear:false,fall(K,c,h,t,g){drape(c,h,[[-40,-180],[-240,-180],[-246,0],[-222,150],[-160,206],[-50,206],[26,168],[44,60],[48,-40],[40,-110]])},top(K,c,h){cap(K,c,h,{R:203,line:[[178,-94],[150,-104],[86,-106],[50,-60],[42,40],[34,128],[-30,130],[-90,126],[-152,116]]});combs(K,c,h,[[0,-190,-40,-90,-24,110]])}},
    ponytail:{under(K,c,h,t,g){const s=16*sin(t*3.1);drape(c,h,[[-150,-150],[-330,-214],[-372+s,-20*g],[-300+s*1.6,150*g],[-268+s,60*g],[-250+s,90*g],[-238+s,100*g],[-262,-10],[-222,-70],[-140,-90]],16);circle(c,-174,-118,26);fillStroke(c,'#e5533d',13)},top(K,c,h){cap(K,c,h,{line:[[164,-110],[108,-114],[56,-80],[44,-30],[34,10],[0,-34],[-40,-34],[-80,10],[-116,84],[-158,108]]});combs(K,c,h,[[130,-130,0,-160,-150,-116],[44,-40,-60,-70,-150,-104]])}},
    pigtails:{over(K,c,h,t,g){const w=12*sin(t*3.4);drape(c,h,[[-70,-52],[-210,-70],[-196+w,60*g],[-130+w,176*g],[-100+w,196*g],[-80+w,190*g],[-66+w,166*g],[-10,90*g],[-10,0],[-34,-46]],16);circle(c,-50,-46,25);fillStroke(c,'#e5533d',13)},ear:false,top(K,c,h){cap(K,c,h,{line:[[166,-108],[96,-104],[48,-60],[20,-6],[-40,20],[-90,84],[-154,114]]});combs(K,c,h,[[120,-140,20,-140,-40,-60],[-40,-190,-110,-120,-66,-54]])}},
    bowl:{top(K,c,h){cap(K,c,h,{R:208,from:2.88,line:[[178,-94],[100,-92],[30,-78],[-40,-52],[-90,-18],[-150,16],[-198,46]]});K.strands(c,[[-110,-176,-40,-208,40,-196]],K.light(h,.32),11)}},
    mohawk:{top(K,c,h){const pts=[];for(let i=0;i<=12;i++){const a=lerp(2.75,TAU-.72,i/12),d=i%2?318:226;pts.push([d*cos(a-(i%2?.07:0)),d*sin(a-(i%2?.07:0))])}K.spikes(c,[...pts,[120,-132],[10,-164],[-90,-136],[-158,-60],[-176,40]],h)}},
    slick:{top(K,c,h){c.beginPath();c.moveTo(-150,126);c.bezierCurveTo(-262,90,-236,-150,-90,-206);c.bezierCurveTo(20,-250,178,-226,186,-104);c.quadraticCurveTo(140,-140,86,-120);c.quadraticCurveTo(44,-90,44,24);c.lineTo(14,20);c.quadraticCurveTo(-10,-40,-46,-30);c.quadraticCurveTo(-74,20,-76,70);c.quadraticCurveTo(-90,130,-150,126);c.closePath();fillStroke(c,h,16);K.strands(c,[[140,-150,-20,-200,-170,-60],[96,-126,-60,-160,-172,10]],K.light(h,.35),8)}},
    braid:{fall(K,c,h,t,g){for(let i=5;i>=0;i--){ellipse(c,-186-5*sin(i),(96+i*46)*g,42-i*3,34,.5*(i%2?1:-1));fillStroke(c,h,14)}ellipse(c,-190,374*g,14,22);fillStroke(c,'#e5533d',10)},top(K,c,h){side.ponytail.top(K,c,h)}},
    curtain:{ear:false,fall(K,c,h,t,g){side.bob.fall(K,c,h,t,g)},top(K,c,h){cap(K,c,h,{R:202,line:[[150,-134],[112,-116],[66,-50],[46,60],[36,128],[-30,130],[-90,126],[-152,116]]});combs(K,c,h,[[110,-160,50,-90,30,110],[20,-190,-70,-90,-60,110]])}}
  };
  const behind={
    short:{top(K,c,h){rear(K,c,h);combs(K,c,h,[[-20,-120,30,-140,60,-90],[-40,-60,-10,0,-24,60],[50,-20,40,30,56,70]])}},
    side:{top(K,c,h){rear(K,c,h,{R:204});combs(K,c,h,[[70,-188,-60,-130,-150,-30],[80,-180,130,-110,140,-10],[-30,40,0,70,-10,104]])}},
    messy:{top(K,c,h){radial(c,K,h,2.62,TAU+.52,10,194,246,[[120,128],[84,96],[40,140],[0,100],[-44,142],[-84,98],[-124,130]]);combs(K,c,h,[[-80,-80,-40,-40,-70,10],[20,-110,60,-60,30,-10],[70,10,90,40,60,80]])}},
    spiky:{top(K,c,h){radial(c,K,h,2.60,TAU+.54,8,192,300,[[110,120],[56,96],[0,130],[-56,96],[-110,120]],5);combs(K,c,h,[[-60,-60,-90,-120,-70,-150],[30,-70,40,-120,20,-170],[90,-10,130,-50,150,-60]])}},
    curly:{ear:false,top(K,c,h){rear(K,c,h,{R:188,lw:0});K.blobs(c,[[-190,40,48],[-204,-36,52],[-176,-112,56],[-112,-172,58],[-36,-204,60],[44,-204,60],[118,-168,58],[178,-108,54],[204,-34,52],[190,42,48],[150,104,46],[80,128,46],[0,134,48],[-80,128,46],[-150,104,46],[0,0,170]],h);
      K.strands(c,[[-120,-120,-84,-156,-50,-122],[20,-130,60,-160,92,-122],[-150,-10,-116,-46,-84,-12],[-30,-30,4,-66,40,-30],[90,0,122,-34,152,0],[-80,70,-46,36,-14,72],[40,76,76,40,106,74]],K.light(h,.25))}},
    afro:{ear:false,top(K,c,h){K.blobs(c,[[-150,100,84],[-216,10,96],[-220,-94,104],[-160,-196,112],[-54,-258,114],[66,-256,114],[168,-190,108],[222,-90,100],[214,14,94],[150,100,84],[0,110,70],[0,-70,200]],h,17);K.strands(c,[[-100,-170,-60,-200,-20,-170],[60,-120,100,-150,140,-118],[-130,-40,-96,-70,-60,-40],[0,-20,36,-50,70,-20]],K.light(h,.2),9)}},
    bald:{top(K,c,h){c.beginPath();c.arc(0,0,195,PI+.20,2.52,true);c.quadraticCurveTo(-120,134,-78,112);c.quadraticCurveTo(-40,132,0,114);c.quadraticCurveTo(40,132,78,112);c.quadraticCurveTo(120,134,158,114);c.arc(0,0,195,.62,-.20,true);c.bezierCurveTo(150,20,80,34,0,34);c.bezierCurveTo(-80,34,-150,20,-191,-39);c.closePath();fillStroke(c,h,13);
      combs(K,c,h,[[-158,24,-150,56,-130,84],[-96,48,-94,72,-80,92],[-34,54,-32,76,-26,94],[34,54,36,76,30,94],[96,48,98,72,84,92],[158,24,154,56,134,84]],7);for(const s of [-1,1]){ellipse(c,s*196,14,22,36);fillStroke(c,K.earSkin??K.SKIN,14)}K.strands(c,[[-88,-138,-52,-164,-8,-164]],'#ffffff',13)}},
    combover:{top(K,c,h){behind.bald.top(K,c,h);for(const [w,col] of [[22,INK],[9,h]])for(const k of [0,1,2]){c.beginPath();c.moveTo(168,-70-k*10);c.bezierCurveTo(110,-196-k*22,-60,-214-k*24,-140+k*18,-120-k*26);c.lineWidth=w;c.strokeStyle=col;c.lineCap='round';c.stroke()}}},
    bun:{top(K,c,h){rear(K,c,h,{y:104,dip:-20});combs(K,c,h,[[-170,-10,-120,-70,-50,-90],[170,-10,120,-70,50,-90],[-60,96,-40,20,-20,-30],[60,96,40,20,20,-30]]);circle(c,0,-116,78);fillStroke(c,h,16);combs(K,c,h,[[-44,-126,0,-176,46,-126],[-36,-96,4,-130,38,-92],[-10,-80,6,-96,20,-78]])}},
    long:{ear:false,over(K,c,h,t,g){bigFall(K,c,h,330,g,false);combs(K,c,h,[[0,-190,-20,-60,-8,250*g],[-60,-170,-150,-20,-130,270*g],[60,-170,150,-20,130,270*g]])}},
    bob:{ear:false,over(K,c,h){drape(c,h,[[-150,-130],[-256,-40],[-236,90],[-234,170],[-120,206],[-60,186],[0,200],[60,186],[120,206],[234,170],[236,90],[256,-40],[150,-130],[90,-222],[-90,-222],[-150,-130]]);combs(K,c,h,[[0,-190,-14,-40,-6,150],[-60,-176,-150,-40,-140,140],[60,-176,150,-40,140,140]])}},
    ponytail:{top(K,c,h,t,g){rear(K,c,h,{y:104,dip:-24});combs(K,c,h,[[-168,0,-110,-60,-34,-90],[168,0,110,-60,34,-90],[-40,92,-30,20,-10,-30],[40,92,30,20,10,-30]])},over(K,c,h,t,g){const s=16*sin(t*3.1);drape(c,h,[[-34,-96],[-110,-40],[-92+s,140*g],[-24+s*1.5,290*g],[-4+s*1.5,250*g],[10+s*1.5,240*g],[30+s*1.5,280*g],[98+s,130*g],[106,-40],[34,-96]],16);combs(K,c,h,[[-10,-60,-30,60*g,-10+s,200*g],[16,-60,40,60*g,24+s,180*g]]);rrect(c,-40,-118,80,38,16);fillStroke(c,'#e5533d',13)}},
    pigtails:{under(K,c,h,t,g){K.hairs.pigtails.back(c,h,t)},top(K,c,h){rear(K,c,h,{y:100,dip:-10});line(c,0,-196,0,92,10,INK);combs(K,c,h,[[-20,-120,-90,-110,-160,-96],[20,-120,90,-110,160,-96],[-20,40,-90,-20,-160,-80],[20,40,90,-20,160,-80]])}},
    bowl:{top(K,c,h){rear(K,c,h,{R:208,y:62,dip:8});K.strands(c,[[-110,-176,-40,-208,40,-196]],K.light(h,.32),11)}},
    mohawk:{top(K,c,h){K.spikes(c,[[-44,96],[-52,-60],[-64,-150],[-86,-226],[-46,-214],[-30,-316],[0,-262],[30,-316],[46,-214],[86,-226],[64,-150],[52,-60],[44,96],[0,130]],h);combs(K,c,h,[[0,-210,-14,-60,0,80],[-24,-190,-30,-60,-22,60],[24,-190,30,-60,22,60]])}},
    slick:{top(K,c,h){rear(K,c,h,{R:204,y:104,dip:26});K.strands(c,[[-90,-170,-110,-30,-50,96],[0,-190,0,-40,0,106],[90,-170,110,-30,50,96]],K.light(h,.35),8)}},
    braid:{top(K,c,h){behind.ponytail.top(K,c,h)},over(K,c,h,t,g){for(let i=6;i>=0;i--){ellipse(c,6*sin(i*2),(-60+i*50)*g,46-i*3,36,.5*(i%2?1:-1));fillStroke(c,h,14)}ellipse(c,0,290*g,15,22);fillStroke(c,'#e5533d',10)}},
    curtain:{ear:false,over(K,c,h,t,g){behind.bob.over(K,c,h,t,g);K.strands(c,[[0,-200,8,-150,2,-92]],INK,9);K.strands(c,[[-18,-150,-70,-120,-104,-50],[22,-150,76,-120,110,-50]],K.light(h,.35),8)}}
  };
  // New wardrobe cuts reuse a close silhouette in profile and from behind.
  // Their front art remains distinct, while these fall/top helpers keep every
  // preset readable in all three view modes.
  Object.assign(side,{undercut:side.short,quiff:side.slick,waves:side.side,pixie:side.short,dreadlocks:side.bun,
    spacebun:side.bun,sidebraid:side.ponytail,cornrows:side.short,chonmage:side.bun,veil:side.long});
  Object.assign(behind,{undercut:behind.short,quiff:behind.slick,waves:behind.side,pixie:behind.short,dreadlocks:behind.curly,
    spacebun:behind.bun,sidebraid:behind.ponytail,cornrows:behind.short,chonmage:behind.bun,veil:behind.long});
  const marked=(base,x,y)=>({...base,top(K,c,h,t,g){base.top?.(K,c,h,t,g);circle(c,x,y,12);c.fillStyle=K.light(h,.18);c.fill()}});
  Object.assign(side,{undercut:marked(side.undercut,-150,-130),quiff:{top(K,c,h,t,g){side.slick.top(K,c,h,t,g);K.hairs.quiff.puff(c,h)}},waves:marked(side.waves,-120,30),pixie:marked(side.pixie,-42,-190),dreadlocks:marked(side.dreadlocks,110,64),spacebun:marked(side.spacebun,-140,-220),sidebraid:marked(side.sidebraid,-120,150),cornrows:marked(side.cornrows,62,-178),chonmage:{top(K,c,h,t,g){side.slick.top(K,c,h,t,g);K.hairs.chonmage.knot(c,h)}},veil:marked(side.veil,-110,210)});
  Object.assign(behind,{undercut:marked(behind.undercut,-126,-118),quiff:{top(K,c,h,t,g){c.save();c.scale(-1,1);K.hairs.quiff.puff(c,h);c.restore();behind.slick.top(K,c,h,t,g)}},waves:marked(behind.waves,-118,24),pixie:marked(behind.pixie,-38,-190),dreadlocks:marked(behind.dreadlocks,106,70),spacebun:marked(behind.spacebun,-140,-216),sidebraid:marked(behind.sidebraid,-120,146),cornrows:marked(behind.cornrows,64,-170),chonmage:{top(K,c,h,t,g){behind.slick.top(K,c,h,t,g);ellipse(c,0,-206,34,50);fillStroke(c,h,15);line(c,-30,-196,30,-196,24,INK);line(c,-28,-196,28,-196,11,'#d8b04a')}},veil:marked(behind.veil,-108,210)});
  behind.veil={...behind.long,over(K,c,h,t,g){behind.long.over?.(K,c,h,t,g);circle(c,-108,210,12);c.fillStyle=K.light(h,.18);c.fill()}};

  // Ropes of hair hang freely; the front art uses the same rope.
  side.dreadlocks={ear:false,fall(K,c,h,t,g){K.ropes(c,h,[[-150,-40,-226,214],[-110,-20,-172,246],[-70,0,-112,252],[-30,0,-54,236]],t,g)},
    top(K,c,h,t,g){cap(K,c,h,{R:206,line:LONG});K.ropes(c,h,[[-6,-70,4,176],[-60,-90,-50,206],[-116,-80,-108,214],[-170,-60,-172,190]],t,g)}};
  behind.dreadlocks={ear:false,top(K,c,h){rear(K,c,h,{R:206})},over(K,c,h,t,g){K.ropes(c,h,[[-170,-60,-226,214],[-122,-80,-150,244],[-72,-96,-82,226],[-20,-104,-22,252],[34,-104,40,230],[86,-90,100,248],[134,-76,160,222],[176,-56,228,206]],t,g)}};
  side.cornrows={fall(K,c,h,t,g){K.ropes(c,h,[[-150,70,-196,214],[-120,90,-140,236]],t,g,30,'#f2c23c')},top(K,c,h){cap(K,c,h);combs(K,c,h,[[150,-128,0,-206,-180,-60],[116,-128,-10,-168,-184,-6],[70,-118,-30,-128,-172,48]],10)}};
  behind.cornrows={top(K,c,h){rear(K,c,h);combs(K,c,h,[[-130,-140,-150,-20,-110,100],[-66,-176,-76,-30,-50,112],[0,-190,0,-30,0,116],[66,-176,76,-30,50,112],[130,-140,150,-20,110,100]],10)},over(K,c,h,t,g){K.ropes(c,h,[[-110,92,-130,226],[-40,104,-46,240],[40,104,46,240],[110,92,130,226]],t,g,30,'#f2c23c')}};

  // ---------------------------------------------------------------- hats
  // Round hats keep their front art; only parts with a direction change.
  const folds=(K,c,h,list)=>{for(const [a,b,u,v,p,q] of list){c.beginPath();c.moveTo(a,b);c.quadraticCurveTo(u,v,p,q);c.lineWidth=9;c.strokeStyle=K.dark(h,.4);c.stroke()}};
  const flower=(c,x,y)=>{for(let i=0;i<5;i++){circle(c,x+9*cos(i*TAU/5),y+9*sin(i*TAU/5),7);c.fillStyle='#fff1d2';c.fill()}circle(c,x,y,5);c.fillStyle='#f0bd3a';c.fill()};
  const flowers=(c,shape,list)=>{c.save();shape();c.clip();for(const p of list)flower(c,...p);c.restore()};
  const leaf=(K,c,h,x,y,a,i)=>{ellipse(c,x,y,38,17,a);fillStroke(c,i%2?K.light(h,.2):h,11)};
  const crest=c=>{c.beginPath();c.moveTo(150,-150);c.bezierCurveTo(200,-300,90,-400,-40,-392);c.bezierCurveTo(-210,-380,-300,-220,-262,40);c.bezierCurveTo(-220,10,-200,-60,-190,-110);c.bezierCurveTo(-150,-240,20,-300,150,-150);c.closePath();fillStroke(c,'#cf2f3a',16);
    for(let i=0;i<6;i++){const a=-.95-i*.33;line(c,-20+214*cos(a),-90+176*sin(a),-26+262*cos(a),-90+258*sin(a),9,'#8d1c2a')}};
  const sideHat={
    cap(K,c,h){c.beginPath();c.moveTo(96,-126);c.quadraticCurveTo(250,-150,338,-86);c.quadraticCurveTo(230,-70,92,-84);c.closePath();fillStroke(c,K.dark(h,.18),15);K.dome(c,196,-90,-232,h);circle(c,0,-232,16);fillStroke(c,h,12);K.strands(c,[[-6,-222,-40,-160,-36,-104],[6,-222,96,-190,120,-104]],K.dark(h,.35),8)},
    helmet(K,c,h){c.beginPath();c.moveTo(-8,-74);c.quadraticCurveTo(-6,90,76,170);c.lineWidth=11;c.strokeStyle='#4b3a27';c.stroke();K.dome(c,214,-84,-268,h);c.beginPath();c.moveTo(-240,-62);c.quadraticCurveTo(-60,-60,250,-96);c.quadraticCurveTo(40,-124,-226,-104);c.closePath();fillStroke(c,K.dark(h,.18),15);for(const [x,y,r] of [[-112,-168,32],[0,-214,38],[96,-160,34]]){ellipse(c,x,y,r*1.2,r*.62,.3);c.fillStyle=K.dark(h,.28);c.fill()}},
    roman(K,c,h){crest(c);K.spikes(c,[[-196,-100],[-216,30],[-226,104],[-132,92],[-112,-90]],K.dark(h,.10));K.dome(c,197,-98,-252,h);K.band(c,0,-104,404,42,K.dark(h,.14),12);path(c,[[-40,-86],[-44,40],[20,136],[76,118],[34,20],[34,-86]]);fillStroke(c,h,14)},
    laurel(K,c,h){for(let i=0;i<7;i++){const u=i/6,x=lerp(168,-186,u),y=-96+44*u-34*sin(PI*u);leaf(K,c,h,x,y,-.5+.2*u,i)}line(c,-196,-34,-236,20,12,'#b0283c');line(c,-190,-34,-206,34,12,'#b0283c')},
    nightcap(K,c,h,t){c.save();c.scale(-1,1);K.hats.nightcap.front(c,h,t);c.restore()},
    scarf(K,c,h){const R=()=>{c.beginPath();c.moveTo(58,192);c.bezierCurveTo(-40,214,-196,170,-236,40);c.bezierCurveTo(-270,-110,-170,-240,-20,-240);c.bezierCurveTo(76,-242,150,-200,176,-126);c.bezierCurveTo(90,-150,30,-110,26,-20);c.bezierCurveTo(24,70,66,130,128,150);c.quadraticCurveTo(104,186,58,192);c.closePath()};
      path(c,[[-206,70],[-272,214],[-190,236],[-96,170]]);fillStroke(c,K.dark(h,.12),15);R();c.fillStyle=h;c.fill();flowers(c,R,[[-196,-60],[-150,-150],[-70,-200],[20,-190],[100,-180],[-120,-60],[-40,-110],[-200,40],[-120,40],[-30,-10],[-60,90],[-140,130],[-10,150],[60,166]]);R();fillStroke(c,null,16);
      path(c,[[76,178],[52,240],[96,232],[122,262],[132,184]]);fillStroke(c,h,13);circle(c,100,180,19);fillStroke(c,K.dark(h,.1),12)},
    turban(K,c,h){K.dome(c,214,-88,-292,h);folds(K,c,h,[[-196,-120,-40,-150,150,-250],[-200,-170,-60,-210,60,-286],[-120,-90,60,-120,196,-190]]);c.beginPath();c.moveTo(-216,-76);c.quadraticCurveTo(0,-128,216,-104);c.quadraticCurveTo(0,-54,-216,-76);c.closePath();fillStroke(c,K.dark(h,.08),14);path(c,[[158,-196],[180,-316],[200,-188]]);fillStroke(c,'#d9486a',11);ellipse(c,182,-172,17,32);fillStroke(c,'#2f9c8c',11)},
    judgewig(K,c,h){K.crown(c,196,2.6,TAU-.5,[[150,-70],[70,-60],[20,30],[0,120],[-150,120]],h,0);K.blobs(c,[[160,-96,42],[110,-154,54],[36,-196,58],[-46,-200,58],[-122,-160,56],[-180,-96,52],[-206,-20,48],[-90,-90,80],[20,-110,66]],h);for(const [x,y,z] of [[-70,-90,96],[60,-128,52],[-20,-130,70]]){circle(c,x,y,z);c.fillStyle=h;c.fill()}for(let i=0;i<4;i++)for(const x of [-168,-92,-18]){ellipse(c,x+4*i,-24+i*58,42,31);fillStroke(c,h,13)}K.strands(c,[[-124,-164,-96,-190,-70,-160],[-24,-194,4,-218,32,-188],[70,-166,100,-184,122,-150]],'#b9b0a0',8)}
  };
  const backHat={
    cap(K,c,h){K.dome(c,196,-86,-232,h);circle(c,0,-232,16);fillStroke(c,h,12);K.strands(c,[[0,-222,0,-190,0,-160],[-20,-220,-110,-180,-120,-100],[20,-220,110,-180,120,-100]],K.dark(h,.35),8);c.beginPath();c.moveTo(-66,-84);c.quadraticCurveTo(0,-186,66,-84);c.closePath();fillStroke(c,K.hairBehind??'#4a352d',13);line(c,-70,-92,70,-92,30,INK);line(c,-70,-92,70,-92,14,K.dark(h,.18))},
    helmet(K,c,h){K.dome(c,218,-74,-268,h);c.beginPath();c.moveTo(-238,-66);c.quadraticCurveTo(0,-24,238,-66);c.quadraticCurveTo(0,-108,-238,-66);c.closePath();fillStroke(c,K.dark(h,.18),15);for(const [x,y,r] of [[-92,-150,32],[30,-206,38],[110,-140,34],[-10,-130,24]]){ellipse(c,x,y,r*1.2,r*.62,.3);c.fillStyle=K.dark(h,.28);c.fill()}},
    roman(K,c,h){path(c,[[-170,-96],[-196,80],[-120,112],[120,112],[196,80],[170,-96]]);fillStroke(c,K.dark(h,.10),15);K.dome(c,197,-94,-252,h);K.band(c,0,-100,404,42,K.dark(h,.14),12);c.beginPath();c.moveTo(-46,-120);c.quadraticCurveTo(-66,-330,0,-392);c.quadraticCurveTo(66,-330,46,-120);c.quadraticCurveTo(40,20,0,70);c.quadraticCurveTo(-40,20,-46,-120);c.closePath();fillStroke(c,'#cf2f3a',16);for(let i=0;i<7;i++)line(c,-26,-300+i*46,26,-300+i*46,9,'#8d1c2a')},
    laurel(K,c,h){for(const s of [-1,1])for(let i=0;i<5;i++){const u=i/4;leaf(K,c,h,s*lerp(40,186,u),lerp(-34,-104,u),s*(-.55-.3*u),i)}for(const s of [-1,1]){path(c,[[0,-30],[s*20,-26],[s*46,64],[s*22,56]]);fillStroke(c,'#b0283c',10)}circle(c,0,-32,15);fillStroke(c,'#b0283c',10)},
    nightcap(K,c,h,t){sideHat.nightcap(K,c,h,t)},
    scarf(K,c,h){const R=()=>{c.beginPath();c.moveTo(-196,96);c.bezierCurveTo(-256,-20,-246,-236,0,-242);c.bezierCurveTo(246,-236,256,-20,196,96);c.bezierCurveTo(150,150,70,190,0,292);c.bezierCurveTo(-70,190,-150,150,-196,96);c.closePath()};
      R();c.fillStyle=h;c.fill();flowers(c,R,[[-190,-40],[-150,-130],[-70,-190],[20,-200],[110,-170],[180,-90],[-100,-50],[-20,-110],[60,-80],[130,-10],[-150,50],[-50,20],[40,30],[110,80],[-80,110],[10,120],[-20,200],[60,180],[200,30]]);R();fillStroke(c,null,16);K.strands(c,[[-196,96,-60,110,0,150],[196,96,60,110,0,150]],K.dark(h,.35),9)},
    turban(K,c,h){K.dome(c,214,-88,-292,h);folds(K,c,h,[[-200,-120,0,-140,180,-230],[200,-120,0,-140,-180,-230],[-130,-250,0,-200,130,-250]]);c.beginPath();c.moveTo(-216,-88);c.quadraticCurveTo(0,-40,216,-88);c.quadraticCurveTo(0,-104,-216,-88);c.closePath();fillStroke(c,K.dark(h,.08),14);path(c,[[-30,-70],[-60,90],[-14,60],[20,100],[30,-70]]);fillStroke(c,h,13)},
    judgewig(K,c,h){K.crown(c,196,2.6,TAU+.54,[[150,110],[0,130],[-150,110]],h,0);K.blobs(c,[[-190,-60,50],[-150,-136,56],[-78,-190,58],[0,-208,60],[78,-190,58],[150,-136,56],[190,-60,50],[0,-90,120]],h);circle(c,0,-60,150);c.fillStyle=h;c.fill();for(let i=0;i<4;i++)for(let j=-2;j<=2;j++){ellipse(c,j*80,-30+i*58,43,31);fillStroke(c,h,13)}K.strands(c,[[-110,-176,-80,-204,-50,-174],[-20,-200,10,-226,40,-196],[80,-170,110,-190,136,-158]],'#b9b0a0',8)}
  };
  const nativeHat={
    bandana(c,h,x,y,r,o){
      if(h<135)return drawBandana(c,x,y,r,o.hatCol||'#d8312b',o.dotCol||'#fff',.017);
      const col=o.hatCol||'#d8312b',dot=o.dotCol||'#fff',cut=y-.026,shape=()=>{c.beginPath();c.arc(x,y,r+.006,PI+.10,-.10);c.quadraticCurveTo(x,cut+.075,x-r,cut+.01);c.closePath()};
      shape();c.fillStyle=col;c.fill();c.save();shape();c.clip();c.fillStyle=dot;for(let i=-4;i<=4;i++)for(let j=0;j<4;j++){circle(c,x+i*.05+(j%2)*.025,y-r+.03+j*.047,.012);c.fill()}c.restore();shape();fillStroke(c,null,.017);
      for(const s of [-1,1]){path(c,[[x,cut+.03],[x+s*.045,cut+.16],[x+s*.085,cut+.135]]);fillStroke(c,col,.015)}circle(c,x,cut+.035,.026);fillStroke(c,col,.015);
    },
    sailor(c,h,x,y,r){drawSailorHat(c,x,y,r,.017);if(h>=135)for(const s of [-1,1]){path(c,[[x,y-r*.72],[x+s*.03,y-r*.35],[x+s*.055,y-r*.40]]);fillStroke(c,'#2a4f9e',.012)}},
    captain(c,h,x,y,r){c.save();if(h<135){c.translate(x,0);c.scale(.74,1);c.translate(-x,0)}drawCaptainHat(c,x,y,r,.017);c.restore()}
  };

  // -------------------------------------------------------------- beards
  // k.x is the mouth centre, k.y the lip line, both already in profile.
  const sideBeard={
    mustache(K,c,h,k){const {x,y}=k;c.beginPath();c.moveTo(x+66,y-20);c.bezierCurveTo(x+88,y-4,x+70,y+16,x+34,y+8);c.quadraticCurveTo(x-6,y+4,x-40,y+20);c.bezierCurveTo(x-46,y-18,x+10,y-40,x+66,y-20);c.closePath();fillStroke(c,h,11)},
    handlebar(K,c,h,k){const {x,y}=k;c.beginPath();c.moveTo(x+66,y-18);c.bezierCurveTo(x+90,y+2,x+50,y+18,x+18,y+18);c.bezierCurveTo(x-30,y+22,x-78,y+22,x-72,y-34);c.bezierCurveTo(x-40,y+4,x-10,y-40,x+66,y-18);c.closePath();fillStroke(c,h,11)},
    walrus(K,c,h,k){const {x,y}=k;c.beginPath();c.moveTo(x+70,y-26);c.bezierCurveTo(x+100,y+2,x+92,y+36,x+68,y+50);c.quadraticCurveTo(x+48,y+22,x+26,y+42);c.quadraticCurveTo(x+4,y+18,x-22,y+48);c.bezierCurveTo(x-56,y+10,x-6,y-48,x+70,y-26);c.closePath();fillStroke(c,h,12)}
  };
  const sideUnder={
    goatee(K,c,h){c.beginPath();c.moveTo(66,132);c.quadraticCurveTo(110,110,152,112);c.bezierCurveTo(196,160,176,220,140,244);c.quadraticCurveTo(86,212,66,132);c.closePath();fillStroke(c,h,12)},
    stubble(K,c,h){c.save();circle(c,0,0,183);c.clip();const r=rng(11);for(let i=0;i<90;i++){const a=.16+r()*1.5,d=112+r()*68;line(c,d*cos(a),d*sin(a),d*cos(a)+2,d*sin(a)+8,6,h)}c.restore()},
    full(K,c,h){c.beginPath();c.moveTo(22,-20);c.bezierCurveTo(40,40,80,46,108,58);c.quadraticCurveTo(150,34,186,58);c.bezierCurveTo(226,140,150,244,60,244);c.bezierCurveTo(-34,240,-48,120,-20,30);c.quadraticCurveTo(0,20,-6,-20);c.closePath();fillStroke(c,h,15)},
    long(K,c,h,k){const s=k.sway;c.beginPath();c.moveTo(22,-20);c.bezierCurveTo(40,40,80,46,108,58);c.quadraticCurveTo(150,34,186,58);c.bezierCurveTo(230,160,206+s*.5,270,176+s,390);c.quadraticCurveTo(150+s,430,122+s,396);c.bezierCurveTo(60+s*.5,300,-46,220,-20,30);c.quadraticCurveTo(0,20,-6,-20);c.closePath();fillStroke(c,h,15);
      K.strands(c,[[90,220,110+s*.4,290,134+s,360],[156,190,160+s*.4,280,152+s,350]],K.dark(h,.28),9)}
  };

  // ---------------------------------------------------------------- face
  const keyed=(h,...k)=>{for(let i=1;i<k.length;i++)if(h<=k[i][0])return lerp(k[i-1][1],k[i][1],clamp((h-k[i-1][0])/(k[i][0]-k[i-1][0])));return k.at(-1)[1]};
  const near=h=>keyed(h,[0,-1],[45,.42],[90,1.16],[135,2.5]);
  // Where each feature sits on the turned skull, and how narrow it gets.
  function layout(f,h){
    const q=f.acting,n=clamp(q[StickExpressions.at.bold]??0),yaw=f.yaw??0,turn=(f.yaw==null?f.look[0]*28:52*yaw)*clamp(1-h/70),gap=lerp(69,73,n)-10*abs(yaw)*clamp(1-h/70);
    return {n,turn,eyes:[{side:-1,x:gap*near(h)+turn,k:keyed(h,[0,1],[45,.98],[90,.78],[135,.12])},
      {side:1,x:keyed(h,[0,gap],[45,136],[80,212])+turn,k:keyed(h,[0,1],[45,.62],[80,.12]),far:true}].filter(e=>e.k>.14||!e.far),
      mouth:{x:keyed(h,[0,0],[45,74],[90,128],[135,206]),k:keyed(h,[0,1],[45,.86],[90,.64],[135,.12])}};
  }
  const names={wide:'surprised',happy:'happy',squint:'effort',spiral:'dizzy',smug:'sly',half:'really',x:'dizzy'},mouths={frown:'sad',o:'surprised',grin:'laugh',teeth:'effort',smirk:'sly',flat:'focus'};
  // Old drawFace vectors have no profile art; use the closest rich face.
  function rich(f){
    if(f.acting)return f;
    const acting=StickExpressions.values(names[f.eyes]??mouths[f.mouth]??'calm');acting[12]=1;
    return {acting,look:f.look??[0,0],blink:f.blink??0,yaw:.35,expired:f.eyes==='x'};
  }
  function skinTint(c,f,h,L,skin){
    const q=f.acting,v=k=>q[StickExpressions.at[k]]??0;
    c.save();StickExpressions.parts.rim(c,f,181,clamp(h/90));c.clip();
    for(const [k,rgb,dir] of [['flush','226,47,38',-1],['sick','104,160,62',1],['gloom','66,72,140',-1],['ice','60,170,240',-1]]){
      const a=clamp(v(k));if(a<=.01)continue;
      const g=c.createLinearGradient(0,-185,0,185);g.addColorStop(dir<0?0:1,`rgba(${rgb},${(k==='gloom'?.52:.62)*a})`);g.addColorStop(k==='gloom'?.56:dir<0?.85:.1,`rgba(${rgb},${k==='gloom'?0:.10*a})`);
      c.fillStyle=g;c.fillRect(-250,-190,500,460);
    }
    const x=L.eyes[0].x-lerp(41,30,clamp(h/90));
    if(h<115){ellipse(c,x,56,41*L.eyes[0].k,23);c.fillStyle=`rgba(247,86,73,${.72*v('blush')})`;c.fill();
      if(v('lines')>.05)for(let i=-1;i<2;i++)line(c,x+i*15+5,43,x+i*15-5,66,7,`rgba(196,40,46,${.9*v('lines')})`)}
    if(L.eyes[1]&&h<50){ellipse(c,L.eyes[1].x+44,56,41*L.eyes[1].k,23);c.fillStyle=`rgba(247,86,73,${.72*v('blush')})`;c.fill()}
    if(f.id&&h<115)StickFaces.marksOn(c,f.id,{turn:L.turn,S:clamp(h/90),near:L.eyes[0].x,skin});
    c.restore();
  }
  function face(c,f,t,h,L,{skin,browTop,lip,patch}){
    const P=StickExpressions.parts,q=f.acting,v=P.reader(q),id=f.id,{n}=L,S=clamp(h/90),size=lerp(1,1.13,n),RX=v('rx')*size,RY=v('ry')*size,ink=lerp(10,12,n);
    const dx=clamp(f.look[0]*(1-abs(v('gazeX')))+v('gazeX')+.18*S,-1,1),dy=clamp(f.look[1]*(1-abs(v('gazeY')))+v('gazeY'),-1,1);
    const stroke=(w=ink,col=INK)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke()};
    const openAll=(1-clamp(f.blink))*(1-clamp(v('happy')))*(1-clamp(v('shut')))*(1-clamp(v('squeeze'))),ey=-6-4*n+dy*6,hedge=[];
    P.cheeks(c,{v,turn:L.turn,S,near:L.eyes[0].x,skin,t});
    c.save();P.rim(c,f,181,S);c.clip();
    for(const {side,x,k} of L.eyes){
      const z=P.eyeScale(v,side,t),rx=RX*z,ry=RY*z,wink=side<0?clamp(v('wink')):0,openness=openAll*(1-wink),happy=max(v('happy'),wink);
      const y=ey,r=ry*openness,a=rx*k;let seen=false;
      if(patch&&side===(patch.pos<0?-1:1)&&(patch.lift||0)<.35){
        line(c,-184,-70,x,y-30,11,INK);line(c,x,y-30,176,-80,11,INK);ellipse(c,x,y,54*k,48);fillStroke(c,'#1e1a20',12);continue;
      }
      if(P.oddEye(c,{v,side,x,y,k,t,openness})||!f.expired&&v('heart')<=.5&&v('spiral')<=.5&&r>5&&P.beadEye(c,f,{v,side,x,y,rx,ry,k,openness,dx,dy,t})){
        // drawn
      }else if(f.expired){for(const m of [-1,1]){c.beginPath();c.moveTo(x-26*k,y-25*m);c.lineTo(x+26*k,y+25*m);stroke(15)}}
      else if(v('heart')>.5&&openness>.15){
        const s=(38+5*sin(t*9))*v('heart');c.save();c.translate(x,y);c.scale(k,1);
        c.beginPath();c.moveTo(0,s*.95);c.bezierCurveTo(-s*1.5,-.05*s,-s*.75,-s*1.15,0,-s*.38);c.bezierCurveTo(s*.75,-s*1.15,s*1.5,-.05*s,0,s*.95);c.closePath();fillStroke(c,'#ee3f58',10,INK);ellipse(c,-s*.42,-s*.35,s*.18,s*.12,-.6);c.fillStyle='#fff';c.fill();c.restore();
      }else if(v('spiral')>.5&&openness>.15){
        ellipse(c,x,y,a,r);c.fillStyle='#fff';c.fill();stroke(ink);c.beginPath();
        for(let u=0;u<15;u+=.3){const d=u*rx*.055,px=x+cos(u+t*7*side)*d*k,py=y+sin(u+t*7*side)*d*openness;u?c.lineTo(px,py):c.moveTo(px,py)}stroke(9);
      }else if(r>5){
        const shape=()=>ellipse(c,x,y,a,r),shine=v('shine'),pr0=v('pupil')*rx,far=P.reach(v);
        seen=true;c.save();shape();c.fillStyle='#fff';c.fill();c.clip();
        const px=x+dx*(a-pr0*k*.55)*far+(id?.cross?9*S:0),py=y+dy*(ry-pr0*.5)*(far-.07),pr=id?StickFaces.iris(c,id,px,py,pr0,lerp(1,k,.7)):pr0;
        ellipse(c,px,py,pr*lerp(1,k,.7),pr);c.fillStyle=INK;c.fill();
        if(shine>.05){ellipse(c,px,py+pr*.42,pr*.72*k,pr*.42);c.fillStyle=`rgba(96,116,190,${.55*shine})`;c.fill()}
        const hi=max(4.5,pr*lerp(.26,.33,shine));
        if(pr>12){circle(c,px-pr*.30,py-pr*.38,hi);c.fillStyle='#fff';c.fill()}
        if(shine>.05){circle(c,px+pr*.3,py+pr*.30,pr*.20*shine);c.fillStyle='#fff';c.fill()}
        if(v('well')>.05&&v('happy')<.5){
          const top=y+r*lerp(1.05,.50,v('well'));c.beginPath();c.moveTo(x-a-9,top);for(let i=0;i<=6;i++)c.lineTo(x-a+i*a/3,top+4*sin(i*1.7+t*5+side));c.lineTo(x+a,y+r+9);c.lineTo(x-a,y+r+9);c.closePath();c.fillStyle='rgba(116,205,244,.88)';c.fill();
        }
        const doze=v('doze')*.05*(sin(t*1.5)+1)*clamp(v('lid')*2),lid=clamp(v('lid')+(side<0?v('lidOne'):0)+doze,0,.86);
        if(lid>.01){c.save();c.translate(x,y-r+2*r*lid);c.rotate(side*v('lidAngle'));c.fillStyle=v('flush')>.3?'#ea8f80':v('sick')>.3?'#c3d1a0':'#dfd5ca';c.fillRect(-90,-150,180,150);line(c,-90,0,90,0,14,INK);c.restore()}
        if(v('lidLow')>.02){const yy=y+r-2*r*v('lidLow')*.8,b=y+r+4;c.beginPath();c.moveTo(x-a-12,b);c.quadraticCurveTo(x,yy*2-b,x+a+12,b);c.lineTo(x+a+12,b+36);c.lineTo(x-a-12,b+36);c.closePath();fillStroke(c,v('sick')>.3?'#d5dcb8':skin,9,INK)}
        c.restore();shape();stroke(ink);
      }else if(v('squeeze')>.5){
        const s=side*lerp(24,33,n)*k;c.beginPath();c.moveTo(x+s,y-24);c.lineTo(x-s*.75,y+4);c.lineTo(x+s,y+30);stroke(15);
      }else{
        const bend=-42*happy+17*v('shut')+10*(1-happy);
        c.beginPath();c.moveTo(x-a*.88,y+5+4*happy);c.quadraticCurveTo(x,y+bend*lerp(1,1.35,n),x+a*.88,y+5+4*happy);stroke(lerp(12,16,n));
      }
      const by=max(browTop,-74-7*n-v('up')*lerp(1,1.12,n)-side*v('offset')*lerp(1,.95,n)),bl=lerp(32,43,n)*lerp(1,k,.8);
      if(id&&v('rx')>1)StickFaces.eye(c,id,{side,x,y,rx,r:seen?r:rx*.4,k,shut:!seen,arch:happy,lid:seen?clamp(v('lid')+(side<0?v('lidOne'):0)):0,skin});
      if(id?.brows&&v('rx')>1){
        if(id.brows==='none')continue;
        if(id.brows==='unibrow'){hedge.push({x:x+side*3*n,y:by,a:side*v('angle')*.8,l:bl,side});continue}
        c.save();c.translate(x+side*3*n,by);c.rotate(side*v('angle'));StickFaces.brow(c,id,{side,l:bl,n});c.restore();continue;
      }
      c.save();c.translate(x+side*3*n,by);c.rotate(side*v('angle'));c.beginPath();c.moveTo(-bl,3);c.quadraticCurveTo(-3,lerp(-9,-13,n),bl,3);stroke(lerp(12,19,n));c.restore();
    }
    if(hedge.length)StickFaces.unibrow(c,id,hedge);
    // Mouth: the front shape, foreshortened, open to the edge of the face.
    const M=L.mouth,w=v('w')*lerp(1,1.04,n),drop=v('drop'),gape=v('open'),wave=v('wave'),smirk=v('smirk')*(1-.6*S),my=77-gape*.23+v('jaw');
    c.save();c.translate(M.x+L.turn*.85+v('skew')*(1-S),my);c.scale(M.k,1);
    const round=f.round??(clamp((v('open')-24)/27)*clamp((42-v('w'))/16)),oval=max(round,clamp((gape-60)/30)*clamp((56-v('w'))/10),clamp((gape-12)/16)*clamp((25-v('w'))/6));
    const corner=drop+oval*gape*.44,cl=corner+smirk*9,cr=lerp(corner-smirk*27,corner*.35,S),pen=(m,col)=>{c.save();c.scale(1/M.k,1);c.restore();stroke(m,col)};
    const lips=()=>{
      c.beginPath();
      if(gape>1){const x=w*(.34+.66*oval),teeth=v('teeth'),g=lerp(1,1.25,teeth);c.moveTo(-w,cl);c.bezierCurveTo(-x,-corner/3,x,-corner/3,w,cr);
        c.bezierCurveTo(lerp(x,w*1.02,teeth),(4*gape*g-cr)/3,-lerp(x,w*1.02,teeth),(4*gape*g-cl)/3,-w,cl);c.closePath()}
      else if(wave>.04){for(let i=0;i<=24;i++){const u=i/12-1,y=-drop*(1-u*u)+drop*u*u+(u<0?cl-corner:cr-corner)*u*u+sin(u*3*PI+t*9*v('well'))*9*wave;i?c.lineTo(u*w,y):c.moveTo(u*w,y)}}
      else{c.moveTo(-w,cl);c.quadraticCurveTo(0,-drop-smirk*4,w,cr)}
    };
    const shapeOf={v,w,cl,cr,corner,dropY:drop,open:gape,t,n,S},tuck=S>.3&&v('kiss')<.5?-w*(v('roar')>.5?.22:.5)*S:0,late=S>.5&&v('kiss')>.5;
    c.translate(tuck,0);const odd=late||P.mouthArt(c,f,v('cat')>.5?{...shapeOf,w:w*(1+.45*S)}:shapeOf);c.translate(-tuck,0);
    if(!odd){
    if(lip){lips();c.fillStyle=lip;if(gape>1)c.fill();pen(38,lip)}
    if(id?.lips&&v('w')>1){lips();pen(gape>1?46:43,INK);lips();pen(gape>1?30:28,id.lips)}
    lips();
    if(gape>1){
      c.fillStyle='#4d1c2b';c.fill();c.save();c.clip();
      if(v('teeth')>.5){c.fillStyle='#fffdf6';c.fillRect(-w-9,-60,2*w+18,gape+140);const jag=wave*7,mid=corner*.35+gape*.52;c.beginPath();for(let i=0;i<=16;i++){const x=-w-4+i*(w+4)/8,y=mid+(i%2?jag:-jag);i?c.lineTo(x,y):c.moveTo(x,y)}pen(7);for(let i=-3;i<=3;i++)line(c,i*w*.29,-60,i*w*.29,gape+80,6,INK)}
      else{ellipse(c,0,gape*1.02+4,w*.70,gape*.46);c.fillStyle='#fb7f7c';c.fill();const top=clamp((v('w')-34)/10)*(1-oval)*(wave>.5?0:1);
        if(top>.02){c.beginPath();c.moveTo(-w,cl);c.quadraticCurveTo(0,-corner*1.05,w,cr);c.lineWidth=lerp(22,32,n)*top;c.strokeStyle='#fffdf8';c.stroke()}}
      if(id&&(oval<.5||v('teeth')>.5))StickFaces.teethIn(c,id,{w,corner,open:gape,clenched:v('teeth')>.5});
      c.restore();lips();
    }
    pen(id?.lips&&v('w')>1?8:lerp(9,13,n)*lerp(1,1.18,S));
    }
    if(v('tongue')>.05){const s=v('tongue'),ty=gape*.72+corner*.1;c.beginPath();c.moveTo(-20,ty-6);c.lineTo(-20*s,ty+34*s);c.quadraticCurveTo(0,ty+62*s,20*s,ty+34*s);c.lineTo(20,ty-6);c.closePath();fillStroke(c,'#f4777c',9,INK)}
    c.restore();
    if(v('stream')>.04)for(const {side,x,k} of L.eyes){
      const s=v('stream'),x0=x-10*S+side*13*(1-S),top=ey+(openAll>.2?RY*.90:18),wd=17*s*lerp(1,k,.6),end=lerp(top,195,s);
      c.beginPath();c.moveTo(x0-wd*.7,top);c.quadraticCurveTo(x0-wd,(top+end)/2,x0-wd*1.15,end);c.lineTo(x0+wd*1.15,end);c.quadraticCurveTo(x0+wd,(top+end)/2,x0+wd*.7,top);c.closePath();fillStroke(c,'#74cdf4',6,'#1f6f9f');
      for(let i=0;i<2;i++){const u=(t*1.35+i/2+(side>0?.23:0))%1;line(c,x0,lerp(top+8,end,u),x0,lerp(top+8,end,u)+20,7,'rgba(255,255,255,.9)')}
    }
    c.restore();
    // Tongues, teeth and drips may hang past the edge of the profile.
    const lipX=M.x+L.turn*.85+v('skew')*(1-S);
    c.save();c.translate(lipX,my);c.scale(M.k,1);P.mouthOver(c,f,shapeOf);c.restore();
    if(late){c.save();c.translate(lerp(lipX,176,S),my);P.mouthArt(c,f,shapeOf);c.restore()}
    // Marks around the head are not clipped by the skull.
    const bead=(x,y,s,a,r=0)=>{if(a<=.02)return;c.save();c.globalAlpha*=a;c.translate(x,y);c.rotate(r);c.beginPath();c.moveTo(0,-s*1.25);c.bezierCurveTo(s*.25,-s*.55,s*.78,-s*.1,s*.72,s*.32);c.bezierCurveTo(s*.62,s*1.02,-s*.62,s*1.02,-s*.72,s*.32);c.bezierCurveTo(-s*.78,-s*.1,-s*.25,-s*.55,0,-s*1.25);c.closePath();fillStroke(c,'#74cdf4',max(5,s*.22),'#1f6f9f');c.restore()};
    const E=L.eyes[0].x;
    if(v('stream')>.04)for(let i=0;i<2;i++){const u=(t*1.25+i/2)%1;bead(E-6,176+u*u*150,16*v('stream'),1-u)}
    if(v('sob')>.04)for(let i=0;i<5;i++){const u=(t*1.45+i/5)%1,far=.7+.3*(i%2);bead(E+(30+190*u*far)*(i%3?1:-1),-20-170*u*(1.25-u)*far*2+90*u*u,lerp(26,15,u)*v('sob'),clamp((1-u)*3),(i%3?1:-1)*lerp(-1,-2.6,u))}
    if((v('happy')>.5||v('shut')>.5)&&v('well')>.05)bead(E-48,ey+10+5*sin(t*11),18*v('well'),1,.7);
    if(v('sweat')>.04){const u=(t*.55)%1;bead(E-66-6*u,-92+62*smooth(u*1.2),29*v('sweat'),clamp((1-u)*4)*v('sweat'),.18);if(v('sweat')>.9)for(let i=0;i<3;i++){const p=(t*1.3+i/3)%1,a=-2.55+i*.98,d=205+72*p;bead(cos(a)*d,sin(a)*d,19,clamp((1-p)*2.5),a+PI/2+PI)}}
    if(v('vein')>.04){const s=(1+.13*sin(t*14))*v('vein');c.save();c.translate(lerp(128,8,S),-112);c.scale(s,s);c.rotate(.2);for(const [m,col] of [[24,'#fff6ea'],[13,'#d3202b']])for(let i=0;i<4;i++){c.save();c.rotate(i*PI/2);c.beginPath();c.moveTo(9,37);c.quadraticCurveTo(10,10,37,9);stroke(m,col);c.restore()}c.restore()}
    if(v('doze')>.04){const s=v('doze'),r=(21+13*sin(t*1.5))*s,x=lerp(33,196,S);ellipse(c,x+r*.6,34+r*.4,r,r*.96);fillStroke(c,'rgba(170,222,246,.82)',6,'#1f6f9f');const m=c.getTransform().a<0?-1:1;
      for(let i=0;i<3;i++){const u=(t*.42+i/3)%1,z=(15+22*u)*s;c.save();c.globalAlpha*=clamp(u*5)*clamp((1-u)*3);c.translate(150+74*u+12*sin(u*7),-150-150*u);c.scale(m,1);for(const [g,col] of [[21,'#fffaf0'],[10,'#3b5aa8']]){c.beginPath();c.moveTo(-z*.7,-z*.8);c.lineTo(z*.7,-z*.8);c.lineTo(-z*.7,z*.8);c.lineTo(z*.7,z*.8);stroke(g,col)}c.restore()}}
    if(v('sparkle')>.04)for(const [x,y,r,p] of [[206,-128,38,0],[246,-62,22,1.6],[-206,-104,26,3]]){const s=1.25*r*v('sparkle')*(.78+.22*sin(t*5+p));c.beginPath();c.moveTo(x,y-s);for(const [a,b] of [[1,0],[0,1],[-1,0],[0,-1]])c.quadraticCurveTo(x,y,x+a*s,y+b*s);c.closePath();fillStroke(c,'#ffd84e',7,INK)}
    if(v('heart')>.5)for(let i=0;i<3;i++){const u=(t*.6+i/3)%1,s=20+9*i,x=(i-1)*150+22*sin(u*6+i),y=-175-130*u;c.save();c.globalAlpha*=clamp(u*5)*clamp((1-u)*3);c.beginPath();c.moveTo(x,y+s*.95);c.bezierCurveTo(x-s*1.5,y-.05*s,x-s*.75,y-s*1.15,x,y-s*.38);c.bezierCurveTo(x+s*.75,y-s*1.15,x+s*1.5,y-.05*s,x,y+s*.95);c.closePath();fillStroke(c,'#ee3f58',7,INK);c.restore()}
    P.signs(c,f,{v,t,S,turn:L.turn,near:E,mx:lipX,my,w:w*M.k});
  }

  // ---------------------------------------------------------------- head
  function head(c,o,f,R,T,V,K,t,lie){
    const hx=0,hy=-.765,hr=.19,{h}=V,mode=h<50?'front':h<124?'side':'back',S=clamp(h/90),Bh=o.B.head,skin=o.skin??K.SKIN;
    const hatName=o.hat?(o.hat.type??o.hat):'none',hatKey=K.hatAlias[hatName]??hatName,hat=K.hats[hatKey];
    if(o.hat&&hatName!=='none'&&!hat&&!Object.hasOwn(K.native,hatName))throw RangeError('Unknown hat '+hatName);
    const hair=K.part(K.hairs,K.hairAlias,o.hair,'#4a352d','hair'),beard=K.part(K.beards,K.beardAlias,o.beard,hair?.color??'#4a352d','beard'),lens=K.part(K.glass,K.glassAlias,o.glasses,'#2b2530','glasses');
    const cut=hat?(hat.cut==null?null:hat.cut-K.LIFT):K.native[hatName]??null,covered=hat?.sides===false,g=1-.7*lie;
    const low=hat?14:K.fringe[hair?.key]>-107?12:hair?6:0,art=!hair||covered?null:mode==='side'?side[hair.key]:mode==='back'?behind[hair.key]:null;
    f=rich(f);K.earSkin=skin;const L=layout(f,h);
    // Identity from faces.js. The profile keeps a round nape.
    const id=o.faceId,FX=id&&StickFaces,turned=clamp(sin(h*PI/180)),big=id?.ears;if(id&&!f.id&&f.acting)f=FX.tune(f,id);
    const local=fn=>{c.save();c.translate(hx,hy);c.scale(.001,.001);fn();c.restore()};
    const under=fn=>{if(cut==null)return fn();c.save();c.beginPath();c.rect(-600,cut-8,1200,1500);c.clip();fn();c.restore()};
    const drawHat=when=>{
      if(!hat)return;
      c.save();c.translate(0,-K.LIFT);if(lie>.2)c.scale(1,1-.28*lie);K.fit(c,o);
      const col=o.hat.color??hat.color,turned=mode==='side'?sideHat:backHat;
      if(mode==='front')hat[when]?.(c,col,t,o);
      else if(when!=='front')hat[mode==='side'?{far:'sideFar',back:'sideBack',over:'sideOver'}[when]:when==='over'?'rearOver':'']?.(c,col,t,o);
      else if(turned[hatKey]){K.hairBehind=hair?.color??skin;turned[hatKey](K,c,col,t)}
      else (hat[mode==='side'?'side':'rear']??hat.front)?.(c,col,t,o);
      c.restore();
    };
    const ear=(x,k)=>{c.save();c.translate(x,16);if(big){c.translate(sign(x)*(mode==='back'?big.out*.7:0),0);k*=big.x/32}c.scale(k,big?big.y/40:1);ellipse(c,0,0,30,37);fillStroke(c,skin,14);c.beginPath();c.arc(3,0,15,-2.3,1.2);c.lineWidth=9;c.strokeStyle=K.dark(skin,.35);c.stroke();c.restore()};
    const bare=!covered&&art?.ear!==false&&hatKey!=='judgewig';
    // Loose hair that lies on the back, below the near arm in profile.
    const fall=()=>local(()=>under(()=>{
      if(mode==='front'){if(!covered)hair?.back?.(c,hair.color,t);return}
      art?.fall?.(K,c,hair.color,t,g);
    }));
    const front=()=>{
      local(()=>drawHat('back'));
      local(()=>{if(mode!=='front'){under(()=>art?.under?.(K,c,hair.color,t,g));if(mode==='back'&&bare)for(const s of [-1,1])ear(s*192,.62)}});
      if(id)local(()=>FX.skull(c,id,{skin,shade:skin===K.SKIN?'#dcd5ca':K.dark(skin,.16),S:turned,back:mode==='back',ears:mode==='front'&&hat?.sides!==false&&hatKey!=='judgewig'&&!FX.hidesEars.includes(hair?.key)}));
      else{
      circle(c,hx,hy,hr);c.fillStyle=skin;c.fill();
      c.save();circle(c,hx,hy,hr);c.clip();c.beginPath();c.arc(hx,hy,hr+.01,0,TAU);c.arc(hx-.045,hy-.04,hr,0,TAU,true);c.fillStyle=skin===K.SKIN?'#dcd5ca':K.dark(skin,.16);c.fill();c.restore();
      circle(c,hx,hy,hr);fillStroke(c,null,.018);
      }
      if(h<124)local(()=>{c.translate(0,low);skinTint(c,f,h,L,skin)});
      const q=f.acting,jaw=q[StickExpressions.at.jaw]??0,my=77-q[8]*.23,lipY=min(my+jaw+min(0,q[7])*.6,88)+low-q[8]*.10-13;
      const mx=L.mouth.x+L.turn*.85,k={mouth:[mx,my],lip:[mx*.9,lipY],x:min(mx,136),y:lipY,sway:-R.lean*150+8*sin(t*2.4)};
      local(()=>{
        if(hair&&!covered)under(()=>mode==='front'?hair.front?.(c,hair.color,t):art?.top?.(K,c,hair.color,t,g));
        if(beard&&mode==='front')beard.under?.(c,beard.color,k);
        if(beard&&mode==='side')sideUnder[beard.key]?.(K,c,beard.color,k);
      });
      const edge=hat?(K.wide[hatKey]??(hat.cut==null?-150:hat.cut+14))-K.LIFT+12:cut!=null?cut+16:K.fringe[hair?.key]??-150;
      const top=(hat?.cut==null&&K.fringe[hair?.key]?max(edge,K.fringe[hair.key]):edge)-low;
      const nose=()=>local(()=>{
        // A small bump makes the profile readable; o.nose sets a bigger one.
        const u=smooth((h-38)/40)*(1-smooth((h-104)/28));if(u<.02&&h>=38)return;
        const red=f.acting[StickExpressions.at.rednose]??0;
        if(id?.nose&&id.nose!=='none'){h<38?FX.nose(c,id,{x:12+L.mouth.x*1.1+L.turn*.8,y:34+low,skin,red}):FX.nose(c,id,{x:184+FX.edge(id),y:26+low,skin,red,side:true,u});return}
        const n=o.nose===true?'button':o.nose;
        if(h<38){if(!n)return;const x=24+L.mouth.x*1.1+L.turn*.8,y=34+low;c.beginPath();if(n==='long')c.ellipse(x+12,y+2,46,19,.16,0,TAU);else if(n==='big')ellipse(c,x-20,y+4,32,27);else ellipse(c,x-12,y,18,15);fillStroke(c,K.blend(skin,'#f0997f',.42),11);return}
        const [w,b]=red>.3&&!n?[29,24]:n==='long'?[78,25]:n==='big'?[46,34]:n?[32,24]:[25,20],col=red>.3?K.blend(skin,'#ee4a3c',red):n?K.blend(skin,'#f0997f',.42):skin===K.SKIN?'#e6dfd5':K.dark(skin,.10),y=26+low,x=184+(id?FX.edge(id):0);
        c.beginPath();c.ellipse(x,y,w*u,b,n==='long'?.12:0,0,TAU);c.fillStyle=col;c.fill();
        c.beginPath();c.ellipse(x,y,w*u,b,n==='long'?.12:0,n?-2.2:-1.75,n?2.2:1.75);c.lineWidth=n?12:16;c.strokeStyle=INK;c.lineCap='round';c.stroke();
      });
      // Masks and hoods sit below the features, as in the front art.
      if(hat?.mask&&h<124)local(()=>drawHat('front'));
      if(h<124)local(()=>{c.translate(0,low);face(c,f,t,h,L,{skin,browTop:top,lip:beard?.lip&&beard.lip!=='#f6f2ea'?beard.lip:null,patch:o.patch})});
      if(h<124)nose();
      if(mode==='side'&&bare)local(()=>under(()=>ear(lerp(-140,-44,clamp((h-45)/45))+1.2*max(0,h-90),keyed(h,[45,.7],[70,1],[135,.7]))));
      if(o.headwear)o.headwear(c,hx,hy,hr);
      if(nativeHat[hatName])nativeHat[hatName](c,h,hx,hy,hr,o);else if(!hat?.mask||h>=124)local(()=>drawHat('front'));
      local(()=>{
        under(()=>art?.over?.(K,c,hair.color,t,g));
        if(h>=124)return;
        if(beard)mode==='front'?beard.over?.(c,beard.color,k):sideBeard[beard.key]?.(K,c,beard.color,k);
        if(lens){
          const dy=-10+low+7*(f.look?.[1]??0)+(lens.drop??0),A=L.eyes[0],Z=L.eyes[1],yy=lens.low?dy-6:dy-8;
          // The temple runs back to the ear, over the hair at the side.
          const tip=-lerp(184,36,S);if(lens.strap){const e=L.eyes.find(v=>v.side>0),x=e?e.x:186;line(c,x-46*(e?.k??0),dy-30,-lerp(150,196,S),lerp(-116,-60,S),15,lens.color);if(S<.6)line(c,x+44*(e?.k??0),dy-28,186,-44,15,lens.color)}
          else line(c,A.x-(lens.low?44:62)*A.k,yy,lens.rim?-lerp(184,200,S):tip-(h>90?(h-90):0),lens.rim?-14:lerp(-14,4+low*.5,S),lens.rim??12,lens.color);
          c.save();circle(c,0,0,214);c.clip();
          for(const e of lens.strap?L.eyes.filter(v=>v.side>0):lens.one?L.eyes.slice(0,1):[...L.eyes].reverse()){
            const shape=()=>{c.save();c.translate(e.x,dy);c.scale(e.k,1);lens.shape(c,0,0,e.side);c.restore()};
            shape();if(lens.fill){c.fillStyle=lens.fill;c.fill()}
            if(lens.shine){c.save();shape();c.clip();line(c,e.x-30*e.k,dy+40,e.x+12*e.k,dy-44,14,'rgba(255,255,255,.35)');c.restore()}
            if(lens.rim){shape();c.lineWidth=lens.rim+16;c.strokeStyle=INK;c.stroke()}
            shape();c.lineWidth=lens.rim??13;c.strokeStyle=lens.color;c.lineJoin='round';c.stroke();
          }
          c.restore();
          if(lens.strap){}else if(lens.one){c.beginPath();c.moveTo(A.x-40,dy+44);c.quadraticCurveTo(A.x-70,dy+150,A.x-40,190);c.lineWidth=7;c.strokeStyle=lens.color;c.stroke()}
          else{const b=Z?Z.x-56*Z.k:min(186,A.x+78);line(c,A.x+56*A.k,dy-4,b,dy-6,12,lens.color)}
        }
      });
      local(()=>drawHat('over'));
      if(o.faceOverlay&&h<30)o.faceOverlay(c,hx,hy,hr);
    };
    const place=fn=>{
      const m=StickExpressions.head(f,t),[dx,dy]=R.motion?.headShift??[0,0],y=T.top-.145*Bh+.018*o.B.stoop+dy*.001-.010*V.turning,x=T.s*1.9+dx*.001*V.heading;
      c.save();c.translate(x+m.x,y+m.y);c.rotate((o.headTilt??(R.motion?-.75*R.lean:0))*(o.headTilt!=null&&V.heading<0?-1:1)+m.tilt);
      const [sx,sy]=R.motion?.headScale??[1,1],[kx,ky]=FX?FX.scale(id,turned):[1,1];c.scale(Bh*sx*kx,Bh*sy*ky);c.translate(-hx,-hy);fn();c.restore();
    };
    return {far:()=>place(()=>local(()=>drawHat('far'))),fall:()=>place(fall),front:()=>place(front),mode};
  }

  // ---------------------------------------------------------------- draw
  function draw(c,o,motion,V,K){
    o=K.resolve(o);
    const B=o.B=K.buildOf(o.build),lie=motion?.lie??0,R=rig(o,motion,V,K),T=torso(B,R,V),F=K.outfitOf(o.outfit,o.skin??K.SKIN),t=o.time??o.t??0;
    R.motion=motion;K.lie(lie);
    const layers=motion?.layers??{},s=o.s||400,flip=(o.flip||1)*V.heading,limb=.028*B.limb*(1+.22*lie),skin=o.skin??K.SKIN;
    const f=K.faceOf(o);f.blink=max(f.blink??0,V.blink);if(f.yaw!=null)f.yaw*=V.look;
    const loose=(F?.loose??1)*lerp(1,B.limb,.8)*(1+.16*lie),behindView=V.b>=135,sideView=V.b>45&&V.b<135;
    const worn=K.gearOf(o),G=K.grip(o,R,T,B,V.q),tilt=motion?R.lean:(o.lean||0)*V.heading,turnedAway=V.b>90,wear=layer=>{for(const g of worn)g[layer]?.(c,T,R,{q:V.q,b:V.b,t,f:F,o})};
    c.save();c.translate(motion?motion.x:o.x,o.y);
    if(o.alpha!=null)c.globalAlpha=o.alpha;
    if(o.shadow!==false){c.save();c.scale(s,s);const k=(o.shadowScale||1)*lerp(1,B.girth,.6)*lerp(1,B.leg,.4)*lerp(1,.92,V.q);ellipse(c,0,0,.2*k,.035*k);c.fillStyle='rgba(40,20,30,.22)';c.fill();c.restore()}
    c.save();c.beginPath();c.rect(-s*3,-s*4,s*6,s*4+max(2,s*.006));c.clip();
    if(motion){c.scale(s*flip,s);c.translate(0,-R.h);c.rotate(R.lean);c.translate(0,.3)}
    else{c.scale(s*flip,s*(o.squash||1));c.rotate((o.lean||0)*V.heading);c.translate(0,(o.bob||0)+.3-R.h)}
    const H=head(c,o,f,R,T,V,K,t,lie),deep=motion||V.q>.4,far=col=>deep?K.dark(col,.20):col;
    function leg(k){
      const l=R.legs[k],shade=k==='L'?far:x=>x,bone=deep&&k==='L'?'#514e5b':INK;
      K.tube(c,l,0,2,limb,F?.barefoot||F?.skirt?shade(bone):bone,0);
      if(F?.pants){K.tube(c,l,0,F.pantsLen??1.74,.046*loose,shade(F.pants));if(F.stripes)for(let u=.12;u<1.75;u+=.16){const p=K.along(l,u),q=K.along(l,u+.05);line(c,p[0]-.017*loose,p[1],q[0]+.017*loose,q[1],.012,shade(F.stripes))}}
      if(F?.boots)K.tube(c,l,2-F.boots*.62,1.98,.044*loose,shade(F.shoes));
      if(F)K.legWear(c,l,F,shade,loose);
      if(F?.flippers){K.fin(c,l,shade(F.flippers),k==='L'?-1:1);return}
      const shoe=F?.barefoot?skin:F?.sandals??F?.shoes??INK,big=F?1.30:motion?1:1.2;
      c.save();c.translate(...l.end);c.rotate(l.angle);c.translate(0,.02);c.scale(big,big);c.translate(0,-.02);c.rotate(-l.angle);c.translate(-l.end[0],-l.end[1]);
      StickMotion.shoe(c,l,F?INK:bone);
      if(F){c.save();c.translate(...l.end);c.rotate(l.angle);c.translate(.001,.0035);c.scale(.70,.62);c.rotate(-l.angle);c.translate(-l.end[0],-l.end[1]);StickMotion.shoe(c,l,shade(shoe));c.restore()}
      c.restore();
      if(F?.sandals)for(const u of [1.62,1.78])K.cuff(c,l,u,.020,F.sandals);
    }
    function arm(k,side){
      const a=R.arms[k],end=a.end,shade=k==='L'?far:x=>x;
      // Hand hooks receive the same body space as in the front view.
      const hook=fn=>{if(V.heading>0)return fn(end);c.save();c.scale(-1,1);try{fn([-end[0],end[1]])}finally{c.restore()}};
      if(o.propBehind)hook(e=>o.propBehind(c,k,e,a.angle,side));
      const glove=o.gloves??F?.gloves??skin,held=K.heldHand(G,k);
      if(K.laid(G,k))K.drawHeld(c,G,k,end,tilt,t,V.q);
      K.tube(c,a,0,2,limb,deep&&k==='L'?'#514e5b':INK,0);
      const tone=deep&&k==='L'?K.dark(glove,.10):glove;if(F)K.wristWear(c,a,F,loose,glove===skin?tone:shade(skin));
      if(F?.sleeve){
        const len=F.sleeveLen??1.74;K.tube(c,a,0,len,.043*loose,shade(F.sleeve));
        if(F.check||F.stripes)for(let u=.16;u<len-.06;u+=.20){const p=K.along(a,u),q=K.along(a,u+.05);line(c,p[0]-.014,p[1],q[0]+.014,q[1],.011,shade(F.check??F.stripes))}
        K.armWear(c,a,F,shade,loose);if(F.cuff)K.cuff(c,a,len,.022*loose,shade(F.cuff));
      }
      if(!K.laid(G,k)&&!K.covers(G,k))K.drawHeld(c,G,k,end,tilt,t,V.q);
      if(o.prop)hook(e=>o.prop(c,k,e,a.angle,side));
      StickHands.on(c,{joint:a.joint,end,side,side3:V.q,back:behindView,skin:tone,size:lerp(1,B.limb,.5),pose:o.handPose?.[k],held},()=>{
        if(o.hand)hook(e=>o.hand(c,k,e,a.angle,side));
        else if(o.sequence)StickSequence.drawHand(c,{...motion,lean:R.lean},k,end);
        else StickHands.at(c,end,tilt);
      });
      if(K.covers(G,k))K.drawHeld(c,G,k,end,tilt,t,V.q);
    }
    const capeNow=()=>F?.cape&&cape(c,R,T,V,F.cape,t,K),L=layers.L??'';
    if(!behindView)H.far();
    wear(turnedAway?'over':'behind');
    if(!behindView)capeNow();
    // From behind, an item held before the body disappears behind it.
    const high={L:!behindView&&K.inFront(G,'L'),R:!behindView&&K.inFront(G,'R')},gone={L:behindView&&!L&&!!G?.L,R:behindView&&layers.R!=='front'&&!!G?.R};
    if(!L&&(motion||sideView||gone.L)&&!(high.L&&!sideView))arm('L',-1);
    if(gone.R)arm('R',1);
    leg('L');leg('R');
    if(F?.pack&&V.b<60){const [x,y]=T.p(-1.05,.18),u=clamp(V.b/60);if(u<.999||V.b<45){rrect(c,x-.085,y,.135,.205,.035);fillStroke(c,F.pack,.016)}}
    if(H.mode==='front')H.fall();
    if(F?.skirt)K.skirt(c,R,T,{len:F.skirtLen,color:F.skirt,flare:F.flare??.012,ragged:F.ragged,dots:['dress','bathrobe'].includes(F.art)?F.dots:null,trim:F.trim??(F.art==='king'?'#fdf9ee':F.art==='toga'?F.accent:null)});
    if(F?.coat)K.skirt(c,R,T,{len:F.coatLen,color:F.coat,flare:.014,open:V.b<40?.030:0});
    // Torso
    const back=backs[F?.art]??K.rearArt[F?.art],hidden=V.b>90,shape=()=>T.shape(c),cols=o.cols||PAL.red;
    const main=F?hidden&&back?.fill?back.fill(F):F.skinTop?skin:F.jacket??F.top:cols[0];
    shape();c.fillStyle=main;c.fill();c.save();shape();c.clip();
    if(F){
      const [,y0]=T.p(0,0);
      if(F.check)for(let i=0;i<9;i++){c.globalAlpha=(o.alpha??1)*.75;c.fillStyle=F.check;c.fillRect(-.3,y0+i*.052,.6,.015);c.fillRect(-.24+i*.055,y0,.015,.4);c.globalAlpha=o.alpha??1}
      if(F.stripes)for(let i=0;i<9;i++){c.fillStyle=F.stripes;c.fillRect(-.225+i*.052,y0,.017,.4)}
      if(F.dots)for(let i=0;i<8;i++)for(let j=0;j<8;j++){circle(c,-.22+i*.062+(j%2)*.031,y0+.02+j*.045,.0095);c.fillStyle=F.dots;c.fill()}
      // A single badge turns out of sight instead of folding on the edge.
      if(F.art==='tee'){const [x]=T.p(.10,.54),y=T.top+T.H*.54,k=cos(V.b*PI/180);if(k>.08){c.save();c.translate(x,y);c.scale(k,1);star5(c,0,0,.044*min(1.2,T.g),0,F.accent);c.restore()}}
      else if(V.b<130)K.art[F.art]?.(c,T,F,R);
      if(V.b>50)back?.art(c,T.back,F,K);
    }else{
      if(cols[1]!==cols[0])for(let i=0;i<6;i++){c.fillStyle=cols[1];c.fillRect(-.4,T.top+.035+i*.07,.8,.035)}
      if(o.vest){c.fillStyle=o.vest;if(hidden)c.fillRect(-.4,T.top,.8,1);else{const [x]=T.p(-.55,.6),[u]=T.p(.55,.6);c.fillRect(-.4,T.top,.4+x,1);c.fillRect(u,T.top,.4,1)}}
      if(o.belt!==false){c.fillStyle='#4a2c1c';c.fillRect(-.4,T.bot-.07,.8,.035);if(V.b<110){const [x]=T.p(0,.8);c.fillStyle='#e8c04a';c.fillRect(x-.022,T.bot-.073,.044,.041)}}
    }
    c.fillStyle='rgba(30,10,40,.17)';c.fillRect(lerp(T.half(.6)*.30,T.fore(.6)*.30,V.q)+T.f*.5,T.top,.4,1);
    c.restore();shape();fillStroke(c,null,.017);
    if(F?.apron)apron(c,R,T,V,F,K,lie);
    const tail=clamp((V.b-60)/50);
    if(back?.bow&&tail>0){const [x,y]=T.back.p(0,.81);bow(c,x,y,clamp((V.b-60)/110),back.bow(F),K)}
    if(F?.art==='hoodie'&&V.b>50)hood(c,T,V,F.top,K);
    if(F?.pack&&V.b>=45)pack(c,T,V,F.pack,K);
    wear(turnedAway?'behind':'over');
    if(!motion&&!sideView&&!high.L&&!gone.L)arm('L',-1);
    if(o.acting&&o.beforeNearArm)o.beforeNearArm(c,motion);
    if(L==='body')arm('L',-1);
    if(H.mode!=='front')H.fall();
    const over=o.armInFront||layers.R==='front';
    if(behindView){
      // From behind the head hides hands raised before the face.
      if(L==='front')arm('L',-1);if(!gone.R)arm('R',1);capeNow();H.front();
    }else{
      if(!over&&!high.R)arm('R',1);
      H.front();
      if(L==='front'||!L&&high.L&&!sideView)arm('L',-1);
      if(over||high.R)arm('R',1);
    }
    wear('front');
    c.restore();c.restore();K.lie(0);
    if(!motion)return;
    const C=cos(R.lean),D=sin(R.lean);
    return {...motion,flip,lean:R.lean,h:R.h,arms:R.arms,legs:R.legs,
      world:([u,v])=>[motion.x+flip*s*(C*u-D*(v+.3)),motion.y+s*(D*u+C*(v+.3)-R.h)]};
  }
  return Object.freeze({names:Object.freeze(Object.keys(rest)),alias:Object.freeze({...alias}),wants,at,angles,rig,draw});
})();
