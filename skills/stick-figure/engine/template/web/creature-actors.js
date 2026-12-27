// Comedy creatures. Same actor API as humans and living objects:
//   actors:[{x:0,style:{character:'kedi',mood:'kizgin',carry:'bavul'}}]
// Every creature owns a body frame and a separate head frame, so a head turns,
// squashes and gasps on its own neck. Planted feet and hands that touch a prop
// stay exactly where the motion put them.
//
// The dog and the goat are real quadrupeds: the front paws copy the opposite
// hind foot at a fixed distance (a trot that cannot slide) and turn into hands
// as the animal rears up to gesture, hold or perform a gag. `stand:true` keeps
// them upright. The cave family is drawn by the human rig and wardrobe.
//
// Extra style fields: color, accent, limb, shoes, size, build, hat, talk, carry.
// view / views use the same StickViews API as humans. Side is a real profile
// for animals; back hides the face. The cave family already turns in views.js.
const StickCreatures=(()=>{
  'use strict';
  const {sin,cos,hypot,sqrt,max,min,abs,atan2,PI}=Math;
  const E=()=>StickExpressions;
  const rgb=h=>{const n=parseInt(h.slice(1).length===3?h.slice(1).replace(/./g,'$&$&'):h.slice(1),16);return [n>>16,n>>8&255,n&255]};
  const blend=(a,b,u)=>{const p=rgb(a),q=rgb(b);return '#'+p.map((v,i)=>Math.round(lerp(v,q[i],u)).toString(16).padStart(2,'0')).join('')};
  const dark=(col,u=.25)=>blend(col,'#1d1230',u),light=(col,u=.25)=>blend(col,'#ffffff',u);
  const smooth=u=>(u=clamp(u),u*u*(3-2*u));
  const LW=17;

  // ----------------------------------------------------------- art helpers
  // Body space: 1/1000 units, origin at the bottom centre, +x is the facing
  // side. Head space: the same units around the skull centre.
  const box=(c,x,y,w,h,r,fill,lw=LW)=>{rrect(c,x,y,w,h,r);fillStroke(c,fill,lw)};
  const oval=(c,x,y,rx,ry,fill,lw=LW,rot=0)=>{ellipse(c,x,y,rx,ry,rot);fillStroke(c,fill,lw)};
  const trace=(c,pts)=>{
    // [x,y] is a line, [a,b,x,y] a quadratic, [a,b,d,e,x,y] a cubic.
    c.beginPath();pts.forEach((p,i)=>i===0?c.moveTo(...p):p.length===2?c.lineTo(...p):p.length===4?c.quadraticCurveTo(...p):c.bezierCurveTo(...p));
  };
  const shape=(c,pts,fill,lw=LW)=>{trace(c,pts);c.closePath();fillStroke(c,fill,lw)};
  const curve=(c,pts,w,col=INK)=>{trace(c,pts);c.lineWidth=w;c.strokeStyle=col;c.lineCap='round';c.lineJoin='round';c.stroke()};
  const patch=(c,x,y,rx,ry,col,rot=0)=>{ellipse(c,x,y,rx,ry,rot);c.fillStyle=col;c.fill()};
  // Fill, clipped markings, one soft shadow on the far side, clean outline.
  function solid(c,path,col,{box:[x,y,w,h],shade=.30,art}){
    path();c.fillStyle=col;c.fill();
    c.save();path();c.clip();art?.();
    if(shade){c.fillStyle='rgba(30,10,40,.13)';c.fillRect(x+w*(1-shade),y-60,w*shade+80,h+120)}
    c.restore();path();fillStroke(c,null,LW);
  }
  // Smooth tapered ribbon through [x,y,halfWidth] knots: tails, horns, smoke.
  function spine(P,n=9){
    const out=[],at=i=>P[max(0,min(P.length-1,i))];
    for(let i=0;i<P.length-1;i++)for(let j=0;j<n+(i===P.length-2?1:0);j++){
      const u=j/n,[a,b,d,e]=[at(i-1),at(i),at(i+1),at(i+2)];
      out.push(b.map((v,k)=>k===2?lerp(v,d[2],u):.5*(2*v+(d[k]-a[k])*u+(2*a[k]-5*v+4*d[k]-e[k])*u*u+(3*v-a[k]-3*d[k]+e[k])*u**3)));
    }
    return out;
  }
  function ribbon(c,P,fill,lw=LW,jag=0){
    const q=spine(P),L=[],R=[];
    q.forEach(([x,y,w],i)=>{
      const a=q[max(0,i-1)],b=q[min(q.length-1,i+1)],n=hypot(b[0]-a[0],b[1]-a[1])||1,u=-(b[1]-a[1])/n,v=(b[0]-a[0])/n,k=max(1,w-lw/2),z=jag&&i&&i<q.length-2?jag*min(1,w/18):0;
      L.push([x+u*(k+(i%4===1?z:0)),y+v*(k+(i%4===1?z:0))]);R.push([x-u*(k+(i%4===3?z:0)),y-v*(k+(i%4===3?z:0))]);
    });
    path(c,[...L,...R.reverse()]);
    // Ink first, colour second: tight bends show no crease.
    if(fill){fillStroke(c,null,lw*2);c.fillStyle=fill;c.fill()}return q;
  }
  const alarm=S=>clamp(max(S.q('tremble'),S.q('gloom')*.9,S.q('up')/42,S.q('flush')));
  const joy=S=>clamp(max(S.q('happy'),S.q('bounce'),S.q('sparkle'),-S.q('drop')/34));
  const low=S=>clamp(max(S.q('gloom'),S.q('stream'),S.q('doze'),S.q('drop')/26));

  // --------------------------------------------------------------- creatures
  // leg: height of the body origin. neck: body-space joint, pivot: the same
  // joint in head space. face: eyes [x,y,scale]. mouth: its own [x,y,scale]
  // when the mouth sits on a muzzle. quad: four-legged stance.
  const defs={
    kedi:{name:'Kızgın kedi',color:'#ee8f3c',accent:'#fff0d6',leg:.185,w:150,h:330,size0:.94,
      neck:[6,-292],pivot:[-4,118],face:[14,-14,1.02],mouth:[44,92,.80],sh:[78,-206],hip:[56,-26],armW:112,legW:.050,limbW:.044,
      hand:'paw',foot:'paw',plate:'#fbd2a2',hatAt:[0,-150,.98],skull:[205,150],browTop:-128,
      back(c,S){
        // A long question-mark tail. It bristles when the cat is upset.
        const k=S.sway,a=clamp(max(S.q('flush'),S.q('gloom'),S.q('tremble'),(S.q('up')-26)/16)),w=21+15*a,P=[[-70,-52,w*.9],[-190,-20,w],[-292,-96,w*1.05],[-300+34*k,-250,w*1.1],[-236+66*k,-372,w*1.05],[-262+90*k,-474,w*.95],[-338+96*k,-500,w*.62]];
        const q=ribbon(c,P,S.col,LW,a>.35?34*a:0);
        for(const i of [14,22,30,38]){const p=q[i],m=q[i+1],n=hypot(m[0]-p[0],m[1]-p[1])||1,x=-(m[1]-p[1])/n*(p[2]-5),y=(m[0]-p[0])/n*(p[2]-5);line(c,p[0]-x,p[1]-y,p[0]+x,p[1]+y,15,S.mark)}
      },
      body(c,S){
        const p=()=>trace(c,[[-62,-312],[62,-312],[104,-270,98,-190],[96,-150,136,-120,132,-58],[128,4,60,4],[-60,4],[-132,4,-134,-58],[-136,-120,-98,-190],[-104,-270,-62,-312]]);
        solid(c,p,S.col,{box:[-134,-312,268,316],art(){
          patch(c,26,-120,74,124,S.acc);
          for(const y of [-214,-160,-106])curve(c,[[-140,y-8],[-96,y+16,-62,y+4]],15,S.mark);
        }});
      },
      headBack(c,S){
        for(const s of [-1,1])for(const [y,v] of [[60,34],[84,84],[106,132]])curve(c,[[s*120,y],[s*220,y-14,s*296,v+10*S.sway*s]],8);
      },
      head(c,S){
        // Ears fold flat with anger and droop with sadness.
        const flat=.55*S.q('flush')+.40*low(S)+.10*max(0,sin(S.t*2.1)-.9)*10,up=.12*clamp(S.q('up')/40);
        for(const s of [-1,1]){
          c.save();c.translate(s*112,-72);c.rotate(s*(flat*.9-up));
          shape(c,[[-80,14],[s>0?-34:-10,-90,s*52,-206],[s>0?74:34,-96,80,14]],S.col,LW);
          shape(c,[[-40,0],[s*22-6,-70,s*42,-150],[s*22+16,-60,42,0]],'#f39c94',0);c.restore();
        }
        const p=()=>trace(c,[[-60,-146],[0,-156,60,-146],[176,-128,200,-14],[232,18,214,28],[238,58,204,64],[176,146,0,148],[-176,146,-204,64],[-238,58,-214,28],[-232,18,-200,-14],[-176,-128,-60,-146]]);
        solid(c,p,S.col,{box:[-210,-150,420,300],shade:.2,art(){
          for(const [x,l] of [[-42,64],[4,82],[50,64]])curve(c,[[x*.8,-170],[x*.95,-150+l*.5,x,-150+l*.72]],17,S.mark);
          for(const s of [-1,1])for(const y of [4,40])curve(c,[[s*220,y-6],[s*188,y+4,s*164,y]],13,S.mark);
          patch(c,44,104,104,62,S.acc);
        }});
        S.tint(p);
        shape(c,[[24,42],[44,34,66,42],[64,60,46,70],[28,60,24,42]],'#e8637a',11);line(c,46,70,46,84,9);
      }},

    kopek:{name:'Sadık köpek',color:'#a9683a',accent:'#f0c58c',leg:.150,w:150,h:470,size0:.98,
      neck:[2,-470],pivot:[-60,96],face:[34,-52,.96],mouth:[206,100,.70],sh:[74,-388],hip:[52,-30],armW:98,grab:235,legW:.062,limbW:.050,
      quad:{leg:.205,pitch:1.46,reach:.385,shift:.360,sh:[34,-392],hip:[30,-62],neck:[-20,-470],off:[.012,-.050]},
      hand:'paw',foot:'paw',plate:'#e7b07a',hatAt:[0,-176,.88],skull:[160,150],browTop:-118,
      back(c,S){
        // Whip tail: up and beating when happy, tucked when sad.
        const wag=(.5+1.5*joy(S))*sin(S.t*(8+8*joy(S)))*.32,d=low(S);
        c.save();c.translate(-54,-26);c.rotate(.35*wag-.9*d*(S.quad?-1:1)*.9);ribbon(c,[[10,6,24],[-70,-8,20],[-150,-40+20*wag,15],[-226,-104+60*wag,7]],S.col,LW);c.restore();
      },
      body(c,S){
        // One long sausage. The belly faces +x, so it is underneath on all fours.
        const p=()=>trace(c,[[-60,-500],[0,-528,60,-500],[108,-470,100,-390],[90,-280,96,-150],[104,-20,40,2],[0,14,-40,2],[-104,-20,-98,-140],[-88,-280,-98,-390],[-104,-470,-60,-500]]);
        solid(c,p,S.col,{box:[-104,-520,208,530],shade:.24,art(){
          patch(c,94,-250,52,250,S.acc);
          patch(c,-84,-250,58,120,S.mark);
        }});
      },
      headBack(c,S){
        const f=.16*S.sway-.5*S.q('tremble');
        c.save();c.translate(96,-104);c.rotate(-.30+f);shape(c,[[-30,0],[-10,-34,34,-10],[92,60,80,150],[60,196,20,166],[-20,90,-30,0]],dark(S.col,.38),LW);c.restore();
      },
      head(c,S){
        const p=()=>trace(c,[[-10,-176],[132,-184,158,-72],[166,-28,204,-8],[312,0,332,54],[338,112,268,136],[150,158,60,146],[-70,156,-136,80],[-176,0,-146,-90],[-112,-170,-10,-176]]);
        solid(c,p,S.col,{box:[-150,-180,490,340],shade:0,art(){
          // Tan muzzle and eyebrow dots of a hunting hound.
          shape(c,[[92,58],[170,10,340,-20],[360,170],[60,170],[50,100,92,58]],S.acc,0);
        }});
        S.tint(p);
        oval(c,314,26,38,31,'#2c2026',10);patch(c,302,14,11,7,'#fff',-.4);
        for(const [x,y] of [[176,66],[206,58],[190,84]])patch(c,x,y,5,5,dark(S.acc,.45));
      },
      headOver(c,S){
        // The near ear is the biggest shape on the head.
        const f=.22*S.sway-.9*S.q('tremble')*abs(sin(S.t*20))*.4-.5*clamp(S.q('up')/46);
        c.save();c.translate(-104,-112);c.rotate(.20+f);
        shape(c,[[34,-26],[-30,-54,-66,4],[-120,110,-104,236],[-76,312,-8,268],[44,204,46,90],[52,20,34,-26]],S.mark,LW);
        curve(c,[[-58,50],[-84,130,-72,214]],10,light(S.mark,.18));c.restore();
      },
      collar:[[-76,116],[10,158]]},

    guvercin:{name:'Şehir güvercini',color:'#93a1ba',accent:'#e3e9f2',leg:.150,w:235,h:340,size0:.86,
      neck:[96,-330],pivot:[-6,96],face:[-10,-14,.86],sh:[92,-232],shX:[-60,70],hip:[50,-20],armW:180,legW:.018,limbW:.030,
      rest:[[-250,-96],[-214,-92]],
      hand:'none',foot:'bird',arm:'wing',limb:'#7f8ea9',limbLeg:'#e8705a',shoe:'#e8705a',plate:'#cfd8e6',hatAt:[-4,-112,.66],skull:[126,116],browTop:-104,
      hull:[[-190,-120],[200,-190],[-120,-10],[110,-10],[0,-350]],
      back(c,S){
        // Square tail fan.
        const k=S.sway;c.save();c.translate(-150,-110);c.rotate(.02-.24*k+.2*joy(S)*sin(S.t*11));
        for(const [i,r] of [.26,.06,-.14].entries()){c.save();c.rotate(r);shape(c,[[40,-30],[-170,-30],[-200,2,-172,32],[40,34]],i===1?dark(S.col,.10):dark(S.col,.26),14);line(c,-136,-22,-134,26,17,INK);c.restore()}
        c.restore();
      },
      body(c,S){
        // Ball first, pigeon second.
        const p=()=>trace(c,[[70,-400],[176,-396,190,-316],[262,-270,254,-164],[236,10,24,10],[-170,10,-226,-104],[-236,-214,-110,-282],[-26,-322,-14,-360],[10,-402,70,-400]]);
        solid(c,p,S.col,{box:[-226,-400,480,410],shade:0,art(){
          patch(c,96,-70,176,112,S.acc);
          // Iridescent throat.
          shape(c,[[-90,-330],[70,-240,280,-300],[280,-206],[80,-150,-90,-236]],'#a874c9',0);shape(c,[[-60,-430],[230,-430],[270,-272],[80,-206,-80,-296]],'#4fae8c',0);
          curve(c,[[-60,-292],[80,-212,270,-274]],10,'#86dcb8');
          for(const [x,y] of [[96,-116],[146,-100],[118,-68],[180,-126],[66,-76]])curve(c,[[x-14,y],[x,y+14,x+14,y]],8,dark(S.acc,.22));
        }});
      },
      head(c,S){
        const p=()=>trace(c,[[-98,112],[-132,10],[-138,-122,-4,-124],[128,-122,130,-6],[128,70,100,112],[0,150,-98,112]]);
        solid(c,p,S.col,{box:[-134,-124,264,250],shade:0,art(){shape(c,[[-160,84],[0,132,160,78],[160,180],[-160,180]],'#4fae8c',0)}});
        S.tint(p);
      },
      headOver(c,S){
        // The beak is the mouth: it opens, smiles and droops with the acting.
        const o=clamp(S.q('open')/70),m=clamp(-S.q('drop')/34,-1,1),teeth=S.q('teeth')>.5;
        c.save();c.translate(80+34*(S.f.yaw??0),52);c.rotate(.02-.06*m);
        c.save();c.rotate(.10+.62*o);shape(c,[[-34,2],[52,10],[78,20],[44,46,-22,36]],'#d1892f',13);c.restore();
        if(o>.12)patch(c,8,12+14*o,22,9+12*o,'#7a2433');
        shape(c,[[-44,4],[-34,-34,14,-34],[76,-28,104,24],[108,42,92,36],[50,12,-44,4]],'#f6b04c',14);
        ellipse(c,-6,-30,33,16);fillStroke(c,'#fffaf0',11);
        if(o<.3){curve(c,[[-46,8],[-62,8-16*m,-68,6-36*m]],11);if(teeth)for(const x of [10,34,58])line(c,x,10,x+10,26,8)}
        c.restore();
      }},

    keci:{name:'İnatçı keçi',color:'#f1e8d6',accent:'#c9a06a',leg:.240,w:170,h:360,size0:.88,
      neck:[16,-350],pivot:[-62,64],face:[-2,-46,.92],mouth:[150,132,.62],sh:[100,-290],hip:[62,-26],armW:124,grab:215,legW:.036,limbW:.034,
      quad:{leg:.405,pitch:1.42,reach:.300,shift:.215,sh:[40,-296],hip:[20,-56],neck:[-26,-330],off:[.070,-.205]},
      hand:'hoof',foot:'hoof',shoe:'#4a3a36',plate:'#fbf4e6',hatAt:[-20,-146,.80],skull:[140,140],browTop:-118,
      back(c,S){
        const f=.25*sin(S.t*9)*joy(S)+.4*S.sway;
        c.save();c.translate(-86,-24);c.rotate(-.2+f);shape(c,[[30,22],[-60,20,-104,-26],[-70,-34,-20,-40],[30,-30]],S.col,LW);c.restore();
      },
      neckArt(c,a,b,S,u){
        // Strong neck with a shaggy throat.
        const n=hypot(b[0]-a[0],b[1]-a[1])||1,X=(b[0]-a[0])/n,Y=(b[1]-a[1])/n,e=k=>[a[0]-X*k*u,a[1]-Y*k*u];
        ribbon(c,[[...e(96),lerp(60,30,u)],[...e(44),lerp(66,82,u)],[lerp(a[0],b[0],.5)+lerp(0,14,u),lerp(a[1],b[1],.5),70],[...b,64]],S.col,LW);
        // Open the outline where neck and barrel are one animal.
        patch(c,...e(74).map((v,i)=>v+(i?14*(1-u):0)),lerp(52,90,u),lerp(40,58,u),S.col,(atan2(Y,X)+PI/2)*u);
      },
      body(c,S){
        // Barrel body; the belly hair hangs on the +x side.
        const p=()=>{trace(c,[[-60,-392],[0,-412,64,-388],[124,-350,120,-290]]);for(let i=0;i<5;i++){const y=-290+i*48;c.lineTo(156-6*abs(i-2),y+34);c.lineTo(118,y+48)}
          c.quadraticCurveTo(96,6,20,8);c.quadraticCurveTo(-104,8,-118,-110);c.quadraticCurveTo(-116,-200,-124,-290);c.quadraticCurveTo(-120,-370,-60,-392);c.closePath()};
        solid(c,p,S.col,{box:[-130,-400,290,410],shade:.22,art(){shape(c,[[-140,-300],[-40,-260,-50,-160],[-60,-70,-150,-90]],S.acc,0)}});
      },
      headBack(c,S){
        const e=.20*S.sway-.45*low(S);
        const horn=(x,r,col)=>{c.save();c.translate(x,-96);c.rotate(r);const q=ribbon(c,[[22,26,37],[8,-78,33],[-46,-176,27],[-138,-236,19],[-232,-218,7]],col,LW);
          for(const i of [7,13,19,25]){const p=q[i],m=q[i+1],n=hypot(m[0]-p[0],m[1]-p[1])||1,u=-(m[1]-p[1])/n*(p[2]-3),v=(m[0]-p[0])/n*(p[2]-3);line(c,p[0]-u,p[1]-v,p[0]+u,p[1]+v,8,dark(col,.45))}c.restore()};
        horn(62,.24,'#8f7a5c');horn(-34,-.02,'#b59a70');
        c.save();c.translate(116,-60);c.rotate(-.34-e);shape(c,[[-20,-14],[50,-46,118,-10],[60,30,-16,22]],dark(S.col,.16),14);c.restore();
      },
      head(c,S){
        const chew=S.q('open')<8?7*sin(S.t*6):0;
        // Long wedge face with a Roman nose.
        const p=()=>trace(c,[[-60,-130],[40,-160,104,-96],[150,-40,214,34],[262,84,244,130],[220,176+chew,130,176+chew],[60,172,10,142],[-80,130,-124,40],[-140,-80,-60,-130]]);
        // Beard first: it hangs from the jaw.
        const k=26*S.sway;shape(c,[[62,150],[150,166],[150,230,112+k,322],[104+k,262],[84+k,300],[60,230,62,150]],S.acc,LW);
        solid(c,p,S.col,{box:[-130,-150,390,330],shade:0,art(){shape(c,[[150,20],[250,30],[290,190],[120,200],[100,110,150,20]],light(S.acc,.42),0);
          shape(c,[[-160,-40],[-60,-60,-50,40],[-60,120,-150,120]],S.acc,0)}});
        S.tint(p);
        curve(c,[[222,66],[206,78,214,92]],12);
      },
      headOver(c,S){
        const e=.20*S.sway-.5*low(S)+.3*clamp(S.q('up')/46);
        c.save();c.translate(-108,-44);c.rotate(-.18+e);shape(c,[[24,-20],[-50,-54,-146,-6],[-70,40,22,26]],S.col,LW);shape(c,[[-10,-8],[-60,-24,-108,-4],[-60,16,-10,10]],'#eeb3a4',0);c.restore();
        // Forelock between the horns.
        shape(c,[[-52,-134],[-36,-168],[-8,-150],[14,-178],[32,-148],[66,-156],[58,-118],[20,-84],[4,-112],[-22,-90]],S.acc,13);
      }},

    balik:{name:'Karaya vurmuş balık',color:'#39a9c4',accent:'#ffb63d',leg:.215,w:300,h:330,size0:.90,flush:.96,
      face:[104,-206,.98],mouth:[236,-120,.70],sh:[120,-116],shX:[-80,36],hip:[58,-22],armW:128,legW:.024,limbW:.030,
      hand:'none',foot:'boot',arm:'fin',limb:'#ffb63d',limbLeg:'#f0a184',shoe:'#e2574c',plate:'#9fe0ea',hatAt:[70,-318,.86],browTop:-128,
      hull:[[-260,-180],[290,-160],[-140,-20],[180,-20],[60,-340],[-60,-330]],
      back(c,S){
        // Forked tail, always beating a little.
        const k=.5*S.sway+.16*sin(S.t*5)+.2*S.q('tremble')*sin(S.t*31);
        c.save();c.translate(-232,-168);c.rotate(k);
        shape(c,[[34,-52],[-60,-60,-176,-190],[-214,-150,-150,0],[-214,140,-176,176],[-60,70,34,52]],S.acc,LW);
        for(const [x,y] of [[-150,-130],[-120,-40],[-120,40],[-150,122]])curve(c,[[-30,y*.2],[x*.6,y*.5,x,y]],9,dark(S.acc,.3));c.restore();
        // Dorsal sail stands up with alarm.
        const a=alarm(S);
        shape(c,[[-150,-270],[-150,-360-34*a,-96,-404-46*a],[-76,-356],[-34,-436-50*a],[-6,-370],[44,-428-40*a],[70,-366],[116,-384-20*a],[130,-290]],S.acc,LW);
        shape(c,[[-120,-40],[-190,0,-196,54],[-120,40,-60,-6]],S.acc,14);
      },
      body(c,S){
        const p=()=>trace(c,[[-262,-168],[-190,-230,-120,-296],[40,-390,190,-316],[290,-262,306,-160],[318,-118,284,-86],[240,-10,90,6],[-90,20,-180,-90],[-220,-130,-262,-168]]);
        solid(c,p,S.col,{box:[-262,-350,560,356],shade:0,art(){
          shape(c,[[-260,-120],[-40,-90,120,-96],[240,-100,330,-130],[330,30],[-260,30]],S.pale,0);
          for(const [x,y] of [[-150,-206],[-104,-250],[-104,-170],[-58,-214],[-60,-128],[-154,-140],[-58,-296],[-16,-256]])curve(c,[[x-4,y-22],[x+26,y,x-4,y+22]],10,S.mark);
        }});
        S.tint(p);
        curve(c,[[-26,-276],[-66,-190,-20,-92]],13);
        // Lips stick out past the head.
        const o=clamp(S.q('open')/90);oval(c,296,-134-8*o,26,20,'#f08a78',12,-.3);oval(c,288,-98+18*o,25,18,'#f08a78',12,.3);
      },
      over(c,S){
        const u=(S.t*.8)%1;for(const [x,y,p] of [[-60,-6,0],[120,-2,.5]]){const v=(u+p)%1;if(v<.8)shape(c,[[x,y+130*v*v],[x+16,y+26+130*v*v,x,y+34+130*v*v],[x-16,y+26+130*v*v,x,y+130*v*v]],'#8fdcf7',8)}
      }},

    cin:{name:'Sakar cin',color:'#4f8fe6',accent:'#ffc93c',leg:.070,w:190,h:620,size0:.90,flush:.96,float:.016,legs:false,
      neck:[4,-590],pivot:[-4,136],face:[16,8,.98],mouth:[26,96,.74],sh:[158,-520],hip:[40,-200],armW:172,limbW:.056,armRoot:.074,
      hand:'glove',cuff:true,plate:'#8dbcf6',hatAt:[0,-120,1],skull:[150,150],browTop:-112,
      hull:[[-170,-560],[170,-560],[-90,-240],[90,-240],[0,-120]],
      ground(c,S,G){
        // The smoke tail is tied to its lamp, however far the genie jumps.
        const k=S.sway,g=G.floor,w=g(G.map([0,-214]),0),[x,y]=[w[0],w[1]],s=G.size*1000;
        const at=(dx,up)=>{const p=G.unfloor([x+dx,up]);return [p[0]*1000,p[1]*1000]};
        const a=G.map([0,-250]).map(v=>v*1000),H=max(.1,-y),q=.035*sin(S.t*2.4);
        const lamp=at(-.205,0),spout=at(-.058,.092);
        c.save();c.translate(...lamp);c.rotate(-G.lean);c.scale(G.size,G.size);
        shape(c,[[-104,-104],[-190,-150,-186,-60],[-160,-20,-92,-36],[-140,-60,-150,-90],[-140,-118,-104,-84]],S.acc,LW);
        shape(c,[[-110,-104],[60,-104],[100,-108,150,-128],[168,-120,158,-104],[110,-40,52,-20],[-60,-16],[-116,-40,-110,-104]],S.acc,LW);
        box(c,-66,-20,110,22,8,dark(S.acc,.22),14);shape(c,[[-84,-104],[-70,-150,-20,-152],[30,-150,44,-104]],light(S.acc,.25),14);oval(c,-20,-160,16,16,'#e2574c',10);patch(c,-70,-76,16,8,'#fff6d0',-.3);c.restore();
        const mid=(u,dx)=>{const p=at(dx,H*u);return p};
        ribbon(c,[[...spout,6],[...at(.004,.050),17*G.size],[...at(.070+q,.052),34*G.size],[...mid(.47,.112+q),54*G.size],[...mid(.74,.070-q*.5),74*G.size],[...a,92*G.size]],S.smoke,LW);
        for(const [u,dx,r] of [[.30,-.052,.030],[.52,.176,.024],[.66,-.066,.036]]){const p=mid(u,dx+.6*q);oval(c,p[0],p[1]+6*sin(S.t*2+u*9),r*s,r*s*.86,light(S.smoke,.3),13)}
      },
      body(c,S){
        const p=()=>trace(c,[[-60,-596],[60,-596],[176,-586,190,-508],[186,-430,118,-330],[104,-280,92,-228],[0,-196,-92,-228],[-104,-280,-118,-330],[-186,-430,-190,-508],[-176,-586,-60,-596]]);
        solid(c,p,S.col,{box:[-190,-596,380,400],shade:.24,art(){
          // Open waistcoat, chest line and a gold sash.
          for(const s of [-1,1])shape(c,[[s*44,-620],[s*230,-620],[s*230,-220],[s*96,-250],[s*108,-420,s*44,-620]],'#7b3fa0',12);
          curve(c,[[-56,-452],[-10,-424,16,-452],[46,-424,84,-452]],10,S.mark);
          c.fillStyle=S.acc;c.fillRect(-200,-286,400,64);c.fillStyle=dark(S.acc,.25);c.fillRect(-200,-236,400,16);
        }});
        oval(c,14,-254,28,28,'#e2574c',12);
      },
      headBack(c,S){oval(c,-152,14,30,38,S.col,14);c.beginPath();c.arc(-160,74,26,0,TAU);c.lineWidth=20;c.strokeStyle=INK;c.stroke();c.lineWidth=8;c.strokeStyle=S.acc;c.stroke()},
      head(c,S){
        const k=20*S.sway;
        shape(c,[[-24,112],[92,112],[96,170,60+k,262],[30+k,282,28+k,246],[-10,190,-24,112]],'#2c2340',LW);
        const p=()=>trace(c,[[-146,-90],[150,-90],[166,20,128,92],[90,152,26,152],[-70,152,-120,80],[-160,20,-146,-90]]);
        solid(c,p,S.col,{box:[-150,-150,300,300],shade:0});S.tint(p);
      },
      headOver(c,S){
        // Curled moustache, then an onion turban with jewel and plume.
        for(const s of [-1,1])curve(c,[[28,74],[28+s*44,58,28+s*76,84],[28+s*112,110,28+s*124,66]],19,'#2c2340');
        const k=30*S.sway,tilt=.05+.10*S.q('spiral');
        c.save();c.translate(0,-84);c.rotate(tilt);
        ribbon(c,[[16,-176,9],[2,-270,34],[-54+k,-342,38],[-126+k*1.4,-352,8]],'#ff7a6b',14);curve(c,[[16,-180],[0,-290,-90+k,-344]],8,dark('#ff7a6b',.35));
        const p=()=>trace(c,[[-168,6],[-262,-60,-196,-140],[-120,-226,0,-224],[130,-228,204,-138],[262,-58,170,8],[0,58,-168,6]]);
        p();c.fillStyle='#fff3dc';c.fill();c.save();p();c.clip();
        for(const [a,b] of [[[-230,-40],[-60,-40,40,-240]],[[-210,20],[20,-20,130,-220]],[[-60,40],[140,-20,220,-150]],[[230,-20],[60,-60,-10,-120]]])curve(c,[a,b],11,'#cdb48c');
        c.fillStyle='rgba(30,10,40,.10)';c.fillRect(110,-240,160,300);c.restore();p();fillStroke(c,null,LW);
        oval(c,20,-120,40,46,S.acc,14);oval(c,20,-120,20,25,'#e2304a',9);patch(c,13,-131,6,8,'#fff');c.restore();
      }},

    uzayliStajyer:{name:'Uzaylı stajyer',color:'#93d84f',accent:'#3d6fd8',leg:.235,w:110,h:270,size0:.98,
      neck:[2,-250],pivot:[0,204],face:[10,8,1.28],mouth:[16,116,.80],sh:[72,-208],hip:[40,-20],armW:92,legW:.024,limbW:.024,seam:false,sleeve:'#f7f9ff',
      hand:'glove',foot:'boot',limbLeg:'#2f3a5c',shoe:'#2c2836',plate:'#c9f29a',hatAt:[0,-190,1.12],skull:[230,190],browTop:-140,
      neckArt(c,a,b,S){ribbon(c,[[...a,20],[...b,20]],S.col,15)},
      body(c,S){
        // A shirt one size too big, tie, lanyard and an intern badge.
        const p=()=>trace(c,[[-34,-262],[36,-262],[88,-250,86,-186],[92,-10],[0,16,-92,-10],[-86,-186],[-88,-250,-34,-262]]);
        solid(c,p,'#f7f9ff',{box:[-92,-262,184,270],shade:.26,art(){c.fillStyle='#2f3a5c';c.fillRect(-120,-44,240,80)}});
        shape(c,[[-8,-256],[22,-256],[16,-232],[32,-112],[8,-82],[-14,-112],[-2,-232]],S.acc,11);
        curve(c,[[-44,-258],[-56,-190,-44,-148]],9,'#e2574c');
        c.save();c.translate(-44,-112);c.rotate(-.10+.4*S.sway);box(c,-36,-40,72,84,8,'#fffdf6',11);c.fillStyle='#e2574c';c.fillRect(-30,-34,60,18);patch(c,0,6,15,17,S.col);line(c,-18,32,18,32,7);c.restore();
      },
      headBack(c,S){
        const a=alarm(S),k=S.sway;
        for(const [s,h] of [[-1,300],[1,330]]){const x=s*110+30*k+(a>.4?8*sin(S.t*40+s):0),y=-h-26*a+60*low(S);curve(c,[[s*56,-150],[s*66,-y*0-230,x,y]],26);curve(c,[[s*56,-150],[s*66,-230,x,y]],10,S.col);oval(c,x,y,29,29,S.q('flush')>.4?'#e2574c':'#ffd34d',14);patch(c,x-9,y-10,8,6,'#fff')}
      },
      head(c,S){
        // Upside-down pear: enormous brain, tiny chin.
        const p=()=>trace(c,[[-40,-196],[40,-196],[236,-186,240,-14],[236,84,120,150],[60,222,0,222],[-60,222,-120,150],[-236,84,-240,-14],[-236,-186,-40,-196]]);
        solid(c,p,S.col,{box:[-240,-196,480,418],shade:.18,art(){for(const [x,y,r] of [[-170,-110,24],[-128,-146,15],[-196,-60,13]])patch(c,x,y,r,r*.8,S.mark);patch(c,60,-160,60,18,light(S.col,.4),.12)}});
        S.tint(p);
      }},

    hayalet:{name:'Utangaç hayalet',color:'#f1f5ff',accent:'#a9b9ea',leg:.120,w:190,h:640,size0:.96,float:.024,legs:false,soft:.9,
      face:[6,-486,1.06],mouth:[16,-396,.90],sh:[146,-276],hip:[60,-60],armW:176,limbW:.058,armRoot:.112,
      rest:[[-292,-330],[322,-350]],
      hand:'none',arm:'sleeve',plate:'#ffffff',hatAt:[10,-650,.96],hull:[[-150,-600],[170,-600],[-200,-200],[200,-200],[0,-40]],
      body(c,S){
        // Dome, pinched neck, deep scallops and one curling tail behind.
        const t=S.t,k=S.sway,w=i=>16*sin(t*3.2+i*1.7),v=70*k;
        const p=()=>trace(c,[[14,-652],[188,-650,186,-470],[184,-400,176,-350],[186,-240,226,-130],[244,-70,226,-8+w(0)],[196,26+w(0),170,-10+w(1)],[142,-104,108,-20+w(1)],[70,46+w(2),34,-22+w(2)],[4,-110,-34,-10+w(3)],[-74,40+w(3),-116,-20+w(3)],[-150,-70,-196,-10],[-256+v*.6,54,-352+v,16],[-430+v*1.3,-24,-398+v*1.4,-104],[-380+v*1.4,-136,-344+v*1.2,-112],[-300+v,-60,-236,-140],[-170,-230,-160,-350],[-164,-400,-162,-470],[-162,-650,14,-652]]);
        solid(c,p,S.col,{box:[-190,-646,420,650],shade:0,art(){
          shape(c,[[120,-670],[166,-440,138,-330],[140,-170,190,40],[330,40],[330,-670]],S.shade,0);
          shape(c,[[-460,-160],[-330+v,-30,-230,-60],[-180,-70,-150,60],[-460,60]],S.shade,0);
          patch(c,-92,-562,22,46,'#ffffff',.5);
        }});
        S.tint(p);
      }},

    magaraBaba:{name:'Mağara babası',color:'#8d5a33',accent:'#54351f',human:{
      build:{girth:1.52,belly:.46,limb:1.55,leg:.78,torso:1.12,arm:1.10,head:1.02},skin:'#f0c39a',nose:'big',
      hair:{type:'messy',color:'#33241f'},beard:{type:'full',color:'#33241f'},outfit:{type:'caveman',skirtLen:.92}},
      back(c,S,G){
        // Knobbly club slung across the back.
        const a=G.top;c.save();c.translate(-170,a+250);c.rotate(-.52);
        shape(c,[[-24,150],[-30,-60,-62,-190],[-88,-330,0,-342],[88,-330,62,-190],[30,-60,24,150]],'#a9743f',18);
        for(const [x,y,r] of [[-70,-250,.4],[66,-286,-.5],[58,-190,-.2],[-56,-170,.2],[4,-342,0]])shape(c,[[x-20,y+10],[x+(x>0?34:x<-10?-34:0),y-(abs(x)<10?40:8)],[x+20,y+14]],'#f4ead6',11);
        curve(c,[[-26,-250],[-6,-226,-20,-200]],9,'#6d4522');c.restore();
      },
      headwear(c){
        // One eyebrow ridge for the whole face.
        shape(c,[[-150,-92],[0,-138,160,-92],[166,-62,140,-66],[10,-98,-130,-66],[-160,-64,-150,-92]],'#d9a277',11);
      }},

    magaraAnne:{name:'Mağara annesi',color:'#e2a843',accent:'#8a4d22',human:{
      build:{girth:.72,limb:.86,leg:1.08,torso:1.02,arm:1.06,head:.84},skin:'#f4cda6',
      hair:{type:'bun',color:'#c4512b'},outfit:{type:'caveman',skirtLen:1.26}},
      headwear(c,S){
        // A beehive as tall as her patience, pinned with a bone.
        const k=14*S.sway,col='#c4512b';
        const p=()=>trace(c,[[-176,-92],[-226,-190,-150,-250],[-176,-340,-96,-380],[-60+k,-470,24+k,-452],[120+k,-440,118,-350],[186,-310,160,-226],[214,-160,172,-86],[90,-160,0,-158],[-110,-150,-176,-92]]);
        solid(c,p,col,{box:[-200,-460,400,380],shade:.26,art(){for(const [y,w] of [[-222,190],[-318,160],[-398,110]])curve(c,[[-w,y-20],[0,y+44,w,y-20]],11,dark(col,.4))}});
        c.save();c.translate(0,-292);c.rotate(-.22);
        for(const [w,q] of [[62,INK],[32,'#fff6e2']]){line(c,-214,0,214,0,w,q);for(const s of [-1,1])for(const v of [-22,22]){circle(c,s*226,v,w===62?41:27);c.fillStyle=q;c.fill()}}
        c.restore();
      }},

    magaraCocuk:{name:'Mağara çocuğu',color:'#c4703a',accent:'#6e3a1c',human:{
      build:{girth:.86,limb:1.05,leg:.50,torso:.60,arm:.70,head:1.0},skin:'#f6cfa8',nose:'button',
      hair:'none',outfit:{type:'caveman',skirtLen:.95}},
      headwear(c,S){
        // Wild palm-tree tuft tied with a bone.
        const col='#5a3420',k=22*S.sway;
        shape(c,[[-196,10],[-210,-120,-110,-172],[0,-214,110,-170],[206,-120,196,0],[170,-70,120,-84],[96,-60],[70,-104],[30,-78],[0,-112],[-40,-78],[-70,-108],[-104,-62],[-170,-50,-196,10]],col,16);
        shape(c,[[-62,-168],[-110,-214,-236+k,-168],[-168,-226,-236+k,-268],[-150,-270,-150+k,-356],[-84,-310,-36+k,-396],[-6,-320,70+k,-384],[74,-312,176+k,-318],[130,-256,228+k,-206],[130,-216,62,-168]],col,16);
        for(const [w,q] of [[40,INK],[18,'#fff6e2']]){line(c,-76,-180,76,-180,w,q);for(const s of [-1,1])for(const v of [-12,12]){circle(c,s*84,-180+v,w===40?26:16);c.fillStyle=q;c.fill()}}
      }},

    bebek:{name:'Huysuz bebek',color:'#f9c7a6',accent:'#7cc0ee',leg:.125,w:140,h:240,size0:.78,
      neck:[6,-214],pivot:[0,186],face:[10,30,1.16],sh:[100,-146],hip:[78,-34],armW:112,rest:[[-190,-46],[198,-54]],legW:.066,limbW:.050,seam:false,sleeve:'#7cc0ee',
      hand:'glove',foot:'bare',plate:'#ffe0cc',hatAt:[0,-200,1.10],skull:[220,200],browTop:-146,
      body(c,S){
        const p=()=>trace(c,[[-50,-226],[50,-226],[118,-216,120,-130],[126,-60],[0,-20,-126,-60],[-120,-130],[-118,-216,-50,-226]]);
        solid(c,p,S.acc,{box:[-126,-226,252,200],shade:.26,art(){for(const [x,y] of [[-76,-150],[-40,-104],[84,-120],[54,-168],[-88,-88]])star5(c,x,y,13,.2,'#fff7d0')}});
        // The nappy is the widest part of the outfit.
        shape(c,[[-142,-104],[0,-66,142,-104],[166,-20,96,16],[0,40,-96,16],[-166,-20,-142,-104]],'#fffdf6',LW);
        for(const s of [-1,1]){curve(c,[[s*142,-74],[s*96,-50,s*84,2]],8,'#c9cbd8');box(c,s*96-24,-92,48,26,8,'#ffd34d',10)}
      },
      headBack(c,S){for(const s of [-1,1]){oval(c,s*210,40,40,46,S.col,LW);patch(c,s*212,44,17,22,'#ee9c84')}},
      head(c,S){
        const p=()=>trace(c,[[0,-206],[214,-206,216,20],[250,110,150,170],[70,204,0,200],[-70,204,-150,170],[-250,110,-216,20],[-214,-206,0,-206]]);
        solid(c,p,S.col,{box:[-220,-206,440,410],shade:.16});S.tint(p);
        // One stubborn curl.
        for(const [w,col] of [[34,INK],[15,'#8a5a34']])curve(c,[[-6,-198],[-40,-290,30,-304],[96,-306,80,-250],[64,-214,34,-240]],w,col);
      }},

    robot:{name:'Ev robotu',color:'#f2ead8',accent:'#ef7d3c',leg:.215,w:180,h:330,size0:1,
      neck:[0,-318],pivot:[0,168],face:[4,2,1.12],mouth:[8,88,.84],sh:[170,-262],hip:[74,-14],armW:182,legW:.040,limbW:.036,armRoot:.044,
      hand:'claw',foot:'block',arm:'pipe',limb:'#8d97a8',shoe:'#4a5164',plate:'#b8efe4',hatAt:[0,-176,1.05],skull:[205,150],browTop:-118,
      neckArt(c,a,b,S){
        const j=3*S.q('tremble')*sin(S.t*50);for(let i=0;i<4;i++){const u=(i+.5)/4;c.save();c.translate(lerp(a[0],b[0],u)+j*(i%2?1:-1),lerp(a[1],b[1],u));box(c,-46,-13,92,26,13,i%2?'#8d97a8':'#b9c2d0',12);c.restore()}
      },
      body(c,S){
        const p=()=>trace(c,[[-150,-320],[150,-320],[196,-320,192,-270],[140,-30],[132,4,96,4],[-96,4],[-132,4,-140,-30],[-192,-270],[-196,-320,-150,-320]]);
        solid(c,p,S.col,{box:[-194,-320,388,324],shade:.24,art(){c.fillStyle=S.acc;c.fillRect(-220,-70,440,38)}});
        for(const s of [-1,1])oval(c,s*170,-262,30,30,S.acc,14);
        // Chest dial follows the mood.
        const a=alarm(S);box(c,-104,-262,140,120,18,'#33405f',13);c.beginPath();c.arc(-34,-164,56,PI,TAU);c.lineWidth=16;c.strokeStyle=a>.45?'#ff6b5e':'#58d6c4';c.stroke();
        const r=lerp(-1.1,1.1,a)+.07*sin(S.t*9);line(c,-34,-164,-34+52*sin(r),-164-52*cos(r),11,'#fff');
        for(const [y,col] of [[-242,'#e2574c'],[-200,'#ffd34d'],[-158,'#58c06b']])oval(c,82,y,15,15,sin(S.t*5+y)>.2?col:dark(col,.35),10);
      },
      headBack(c,S){
        const k=S.sway,on=S.q('flush')>.3||sin(S.t*6)>.3;
        line(c,40,-150,54+34*k,-262,26);line(c,40,-150,54+34*k,-262,8,'#b9c2d0');oval(c,56+36*k,-278,32,32,on?'#ff6b5e':'#b5463c',14);patch(c,46+36*k,-288,9,7,'#fff');
        for(const s of [-1,1]){box(c,s*204-26,-46,52,92,12,'#8d97a8',LW);box(c,s*238-14,-28,28,56,8,S.acc,14)}
      },
      head(c,S){
        const p=()=>rrect(c,-204,-158,408,320,56);solid(c,p,S.col,{box:[-204,-158,408,320],shade:0});
        const q=()=>rrect(c,-172,-124,344,254,44);q();c.fillStyle='#b8efe4';c.fill();c.save();q();c.clip();c.fillStyle='rgba(255,255,255,.55)';path(c,[[-190,-130],[-60,-130],[-190,40]]);c.fill();c.restore();
        S.tint(q);q();fillStroke(c,null,14);
        for(const x of [-160,160])patch(c,x,145,8,8,INK);
      }},

    yatakAltiCanavar:{name:'Yatak altı canavarı',color:'#7b4fc0',accent:'#c9f04f',leg:.115,w:300,h:470,size0:.98,
      face:[20,-300,1.22],mouth:[30,-166,1.36],sh:[262,-190],hip:[128,-24],armW:262,legW:.074,limbW:.062,
      hand:'claws',foot:'claws',plate:'#b99aeb',hatAt:[0,-476,1.05],hull:[[-220,-420],[220,-420],[-320,-120],[320,-120],[-200,-10],[200,-10]],
      back(c,S){
        // Horns, one of them wearing a sock lost years ago; extra eyes on stalks.
        const k=S.sway;
        for(const s of [-1,1]){const q=ribbon(c,[[s*128,-400,42],[s*196,-470,36],[s*236,-556,24],[s*214,-640,6]],'#fff0c9',LW);for(const i of [8,14]){const p=q[i];line(c,p[0]-p[2]*.8,p[1]-6,p[0]+p[2]*.8,p[1]+6,8,'#c9a86a')}}
        for(const [x,h,r,p] of [[-34,-600,36,0],[52,-560,28,1.7]]){const u=x+30*k,y=h+8*sin(S.t*2.6+p),shut=(S.t*.9+p)%2.6<.13;curve(c,[[x,-420],[x-10,-500,u,y]],38);curve(c,[[x,-420],[x-10,-500,u,y]],20,S.col);oval(c,u,y,r,shut?6:r,'#fff',13);if(!shut)patch(c,u+9,y+3,r*.42,r*.46,INK)}
      },
      body(c,S){
        // A shaggy mound: wide, low, never a box.
        const puff=1+.05*alarm(S),n=19,q=u=>{const a=PI*(1.06*u+.97),x=cos(a),y=sin(a);return [312*puff*Math.sign(x)*abs(x)**.80,-96+382*puff*(y<0?-(abs(y)**.86):y*.25)]};
        const p=()=>{c.beginPath();c.moveTo(-306,-20);
          for(let i=0;i<=n;i++){const u=i/n,[x,y]=q(u),v=q(u+.5/n),w=(u-.5)*2,f=1+.6*sin(i*2.3),o=20+15*f;
            if(!i)c.lineTo(x,y);const m=q(min(1,u+1/n));if(i<n){c.quadraticCurveTo(lerp(x,v[0],.6)+o*w*1.1,lerp(y,v[1],.6)-o*(1-abs(w))*1.2,v[0]+o*1.25*w,v[1]-o*.9*(1-abs(w))+o*.7*abs(w));c.quadraticCurveTo(v[0]+o*.2*w,v[1]-o*.1,m[0],m[1])}}
          c.lineTo(306,-20);for(let i=0;i<9;i++){const x=306-i*68;c.quadraticCurveTo(x-10,10,x-34,34+10*(i%2));c.quadraticCurveTo(x-44,4,x-68,-14)}c.closePath()};
        solid(c,p,S.col,{box:[-320,-480,640,500],shade:.18,art(){
          for(const [x,y,u,v] of [[-226,-300,30,24],[-262,-210,22,18],[-190,-386,20,16],[214,-352,24,18],[250,-130,28,22],[-244,-110,18,14]])patch(c,x,y,u,v,S.acc,.3);
          for(const [x,y] of [[-120,-60],[-30,-44],[70,-56],[160,-70]])curve(c,[[x-18,y-14],[x,y+16,x+18,y-14]],9,S.mark);
        }});
        S.tint(p);
      },
      over(c,S){
        // Two lower fangs keep the mouth monstrous in every mood.
        const [x,y]=S.mouthAt(0,0),w=1.36*S.q('w')*.62,b=1.36*(S.q('open')*.5+max(0,-S.q('drop'))*.55)+10;
        if(S.q('teeth')<.5)for(const s of [-1,1])shape(c,[[x+s*w-15,y+b+8],[x+s*w-4*s,y+b-34],[x+s*w+15,y+b+8]],'#fffaf0',11);
        // The lost sock.
        const k=S.sway;c.save();c.translate(-216,-628);c.rotate(-.25+.5*k);
        shape(c,[[-34,-34],[34,-34],[38,60],[44,92,8,104],[-60,122,-78,98],[-88,66,-50,58],[-36,48,-34,-34]],'#ff8c7a',14);c.save();trace(c,[[-34,-34],[34,-34],[38,60],[44,92,8,104],[-60,122,-78,98],[-88,66,-50,58],[-36,48,-34,-34]]);c.clip();for(const u of [-4,28])line(c,-60,u,60,u,13,'#fff6e2');c.restore();box(c,-40,-48,80,28,10,'#fff6e2',12);c.restore();
      }}
  };

  const alias={
    cat:'kedi',dog:'kopek',köpek:'kopek',pigeon:'guvercin',güvercin:'guvercin',goat:'keci',keçi:'keci',
    fish:'balik',balık:'balik',genie:'cin',djinn:'cin',alien:'uzayliStajyer',alienIntern:'uzayliStajyer',
    uzayli:'uzayliStajyer',uzaylı:'uzayliStajyer',stajyer:'uzayliStajyer',ghost:'hayalet',
    cavemanDad:'magaraBaba',cavemanMom:'magaraAnne',cavemanKid:'magaraCocuk',
    magaraBaba:'magaraBaba','mağaraBaba':'magaraBaba','mağaraAnne':'magaraAnne','mağaraCocuk':'magaraCocuk',
    magaraAnne:'magaraAnne',magaraCocuk:'magaraCocuk',baby:'bebek',robot:'robot',
    monster:'yatakAltiCanavar',bedMonster:'yatakAltiCanavar',canavar:'yatakAltiCanavar',
    yatakAlti:'yatakAltiCanavar'
  };
  const names=Object.freeze(Object.keys(defs));
  const resolve=n=>typeof n!=='string'?null:Object.hasOwn(defs,n)?n:Object.hasOwn(alias,n)?alias[n]:null;
  const has=n=>resolve(n)!=null;
  const wants=o=>has(o?.character);
  const sizes={child:.68,cocuk:.68,short:.84,kisa:.84,tall:1.14,uzun:1.14};
  const sizeOf=(o,d)=>(Number.isFinite(o.size)?clamp(o.size,.35,1.6):(d.size0??1))*(Array.isArray(o.build)?o.build:[o.build]).reduce((k,b)=>k*(sizes[b]??1),1);
  function seen(o){
    if(typeof StickViews==='undefined'||!StickViews.wants(o))return null;
    const V=StickViews.at(o);return V.front?null:V;
  }
  const modeOf=a=>a<50?'front':a<124?'side':'back';

  // ------------------------------------------------------------------- rig
  const turn=([x,y],r)=>[x*cos(r)-y*sin(r),x*sin(r)+y*cos(r)];
  const mix2=(a,b,u)=>[lerp(a[0],b[0],u),lerp(a[1],b[1],u)];
  function hose(root,end,length,side){
    const dx=end[0]-root[0],dy=end[1]-root[1],d=max(1e-6,hypot(dx,dy));
    const bow=.62*sqrt(max(0,length*length-d*d))*side;
    return [(root[0]+end[0])/2-dy/d*bow,(root[1]+end[1])/2+dx/d*bow];
  }
  const bendOf=(l)=>((l.end[0]-l.root[0])*(l.joint[1]-l.root[1])-(l.end[1]-l.root[1])*(l.joint[0]-l.root[0]))<0?-1:1;
  function talking(f,o,t){
    if(!o.talk||!f.acting||o.physics?.pose?.props?.vowel!=null)return f;
    const a=f.acting.slice(),i=E().at,v=max(0,.55*sin(t*17)+.45*sin(t*27+1))*clamp(o.talk===true?.8:o.talk);
    a[i.open]=max(a[i.open]*.5,46*v);a[i.w]=lerp(a[i.w],44,.5*v);return {...f,acting:a};
  }
  function carried(o){
    if(!o.carry)return null;
    const v=typeof o.carry==='object'?o.carry:{item:o.carry===true?'bavul':o.carry},item=v.item??'bavul',hand=v.hand==='R'?'R':'L';
    const own=item==='bavul'||item==='suitcase';
    if(!own&&!(typeof StickComicProps!=='undefined'&&StickComicProps.ids.includes(item)))throw RangeError('Unknown carried item '+item);
    const s=v.size??1;
    return {item,own,hand,s,mine:!o.contact||o.contact[hand]<.5,color:v.color,drop:own?.225*s:.10};
  }
  function luggage(c,bag){
    c.save();c.rotate(bag.swing);
    if(!bag.own){c.scale(.0021*bag.s,.0021*bag.s);StickComicProps.draw(c,bag.item,{x:0,y:0,anchor:'grip',shadow:false,...(bag.color?{color:bag.color}:{})});c.restore();return}
    c.scale(.001*bag.s,.001*bag.s);
    const col=bag.color??'#d9843f';
    trace(c,[[-46,44],[-48,-8,-26,-8],[26,-8],[48,-8,46,44]]);c.lineWidth=36;c.strokeStyle=INK;c.lineJoin='round';c.stroke();c.lineWidth=15;c.strokeStyle='#7a4a35';c.stroke();
    shape(c,[[-128,70],[-176,84,-182,140],[-150,134],[-140,112,-124,110]],'#7fb2e8',12);
    const p=()=>rrect(c,-134,38,268,184,26);p();c.fillStyle=col;c.fill();c.save();p();c.clip();c.fillStyle='rgba(30,10,40,.16)';c.fillRect(56,30,100,220);
    for(const x of [-74,74]){c.fillStyle='#7a4a35';c.fillRect(x-14,30,28,220);line(c,x-14,30,x-14,230,8);line(c,x+14,30,x+14,230,8)}c.restore();p();fillStroke(c,null,16);
    for(const x of [-74,74])box(c,x-19,84,38,34,7,'#f2c23c',10);
    c.restore();
  }
  // Conversion between the leaning hip frame and the upright world, in actor
  // units with the floor at y=0.
  function floorOf(h,lean){
    const C=cos(lean),D=sin(lean);
    return {floor:([u,v])=>[C*u-D*(v+.3),D*u+C*(v+.3)-h],
      unfloor:([x,up])=>{const y=h-up;return [C*x+D*y,-D*x+C*y-.3]}};
  }

  function rig(o,motion){
    const key=resolve(o.character),d=defs[key],t=o.time??o.t??0;
    return d.human?humanRig(key,d,o,motion,t):beastRig(key,d,o,motion,t);
  }
  // Colour of the hands, for fists that a scene draws over a prop.
  function skinOf(o,motion){
    const d=defs[resolve(o.character)];
    return o.gloves??(d.human?StickWardrobe.gloveOf(rig(o,motion).style):o.limb??(o.color?o.color:d.limb??d.color));
  }
  function state(o,d,f,t,q,extra){
    const col=o.color??d.color,acc=o.accent??d.accent;
    return {t,o,def:d,q,f,col,acc,mark:dark(col,.30),pale:light(col,.72),shade:blend(col,acc,.55),smoke:light(col,.22),expired:f.expired?1:0,...extra};
  }
  function beastRig(key,d,o,motion,t){
    const size=sizeOf(o,d),f=talking(StickWardrobe.faceOf(o),o,t),q=n=>f.acting?.[E().at[n]]??0,V=seen(o),look=turned[key]??{};
    if(V)f.blink=max(f.blink??0,V.blink);
    const R=StickWardrobe.rig({...o,character:undefined,build:undefined,outfit:undefined},motion),{h,lean}=R,C=cos(lean),D=sin(lean);
    const height=([u,v])=>D*u+C*(v+.3)-h,lie=clamp(motion?.lie??0),gag=clamp(o.physics?.pose?.gagWeight??0);
    const idle=E().head(f,t),tilt=(o.headTilt??(motion?-.75*lean:0)),hs=motion?.headScale??[1,1],shift=motion?.headShift??[0,0];
    const bag=carried(o),hold={L:0,R:0};
    for(const k of ['L','R'])hold[k]=o.contact?.[k]??(motion?(o.gait?(o.hands?.[k]?1:0):['sceneActor','conversation'].includes(o.sequence)?0:1):o.arms?.[k]?.ik?1:0);
    // Four-legged animals rear up exactly as far as their hands are needed.
    let rear=1;
    if(d.quad&&!o.stand&&!bag){
      const raise=k=>smooth((.241-(R.arms[k].end[1]-R.arms[k].root[1]))/.145);
      rear=max(gag,lie,smooth(hold.L*1.05),smooth(hold.R*1.05),motion?raise('L'):0,motion?raise('R'):0,smooth((.25-h)/.08));
    }
    const quad=1-rear,Q=d.quad??{},leg=lerp(d.leg,Q.leg??d.leg,quad);
    const lift=k=>max(0,-height(R.legs[k].end)-.03),step=lift('L')-lift('R');
    const roll=clamp(step*1.7,-.13,.13)*(1-.65*gag)*(1-lie)*(1-.8*quad)*(d.legs===false?.3:1);
    const fused=!d.head;
    const breath=.010*sin(t*2.74),squash=1+1.15*((motion?.stretch??1)-1)+(fused?.55*(hs[1]-1):0)+(fused?.0005*q('open'):0)+breath;
    const sy=clamp(squash,.6,1.45)*size,sx=(1/sqrt(clamp(squash,.6,1.45))+(fused?.45*(hs[0]-1):0))*size;
    const rot=((fused?.45:.22)*tilt+roll+(fused?.8:.25)*idle.tilt)*(1-.8*quad)+quad*((Q.pitch??0)-lean*(1-lie));
    const shear=(.12+.36*(d.soft??0))*(tilt+1.2*idle.tilt)*(1-quad)+(d.soft??0)*.05*sin(t*1.9);
    const base=[(fused?.35:.12)*shift[0]/1000+idle.x,-.3+(.326-leg*size)+(fused?.25:.08)*shift[1]/1000+(fused?idle.y:.35*idle.y)-(d.float??0)*(1+sin(t*2.1))];
    // Step back from a held prop so a wide body never hides it.
    const grab=o.contact?clamp(o.contact.R):0;base[0]-=grab*(1-lie)*max(0,(d.grab??d.armW??d.w)*size/1000-.105)*.95;
    const map=([x,y])=>{const p=turn([sx*x/1000-shear*sy*y/1000,sy*y/1000],rot);return [base[0]+p[0],base[1]+p[1]]};
    // Pigeons walk with their necks.
    const peck=d.arm==='wing'&&motion?.legs?.R?.end?.27*(abs(R.legs.R.end[0]-R.legs.L.end[0])-.11):0;
    const headRot=tilt+idle.tilt,hx=hs[0]*size,hy=hs[1]*(1+.0004*q('open'))*size,off=Q.off??[0,0];
    const headMap=fused?map:([x,y])=>{
      const n=map(d.quad?mix2(d.neck,Q.neck??d.neck,quad):d.neck),p=turn([hx*(x-d.pivot[0])/1000,hy*(y-d.pivot[1])/1000],headRot),e=turn(off,-lean*(1-lie));
      return [n[0]+quad*size*e[0]+.7*shift[0]/1000+.6*idle.x+peck+p[0],n[1]+quad*size*e[1]+.7*shift[1]/1000+.6*idle.y+p[1]];
    };
    // Rest on the floor when crouching or lying instead of sinking into it.
    const hull=d.hull??[[-d.w*.7,-d.h],[d.w*.7,-d.h],[-d.w*.8,-8],[d.w*.8,-8]],[ax,ay]=d.skull??[0,0];
    const cap=fused?[]:[[-ax,0],[ax,0],[0,-ay],[0,ay*.8]];
    const back=-(Q.shift??0)*size*quad;base[0]+=C*back;base[1]-=D*back;
    const sink=max(...hull.map(p=>height(map(p))),...cap.map(p=>height(headMap(p))))+.012,up=sink>0?sink:0;
    base[0]-=up*D;base[1]-=up*C;
    const legs={},arms={},ground={},pinch=V?lerp(1,.42,V.q):1,away=!!V&&V.b>90;
    for(const k of ['L','R']){
      const s=k==='L'?-1:1,hip=d.quad?mix2([s*d.hip[0],d.hip[1]],[Q.hip[0],Q.hip[1]-s*16],quad):[s*d.hip[0],d.hip[1]];
      const root=map([hip[0]*pinch,hip[1]]);
      // Rearing up hops the hind feet under the body; standing still never slides.
      const up=d.quad?.24*quad*(1-quad):0,move=([x,y],dx)=>[x+C*dx-D*up,y-D*dx-C*up],l=d.quad?{...R.legs[k],end:move(R.legs[k].end,back)}:R.legs[k];
      const length=max(.10,(leg*size-.02)*1.10),reach=hypot(l.end[0]-root[0],l.end[1]-root[1]);
      let facing=l.facing??1,angle=l.angle??0;
      if(V){if(away){facing=-facing;angle=-angle}else if(V.q>.35)facing=1}
      legs[k]={...l,root,facing,angle,bow:hose(root,l.end,lerp(length,max(length,reach)*1.03,quad),-bendOf(l)*(facing<0?-1:1))};
      // Front paw = the opposite hind foot carried one body length forward.
      const m=R.legs[s<0?'R':'L'],dx=(Q.reach??0)*size+back;
      let gFacing=m.facing??1,gAngle=m.angle??0;if(V){if(away){gFacing=-gFacing;gAngle=-gAngle}else if(V.q>.35)gFacing=1}
      ground[k]={end:[m.end[0]+C*dx,m.end[1]-D*dx],angle:gAngle,facing:gFacing};
    }
    const faceAt=V&&V.h>=50&&V.h<124?(look.face??[d.face[0]+18,d.face[1],d.face[2]*1.04]):d.face;
    const skull=[shift[0]/1000,-.3-.32*(motion?.stretch??1)-.145+shift[1]/1000],half=(d.armW??d.w)*sx/1000,near=.104,F=faceAt;
    for(const k of ['L','R']){
      const s=k==='L'?-1:1,a=R.arms[k],shoulder=[(d.shX?d.shX[s<0?0:1]:s*d.sh[0])*pinch,d.sh[1]],root=map(d.quad?mix2(shoulder,[Q.sh[0],Q.sh[1]-s*14],quad):shoulder);
      const x=a.end[0],wide=x+(half-near)*x/hypot(x,.17)*1.12;
      const ry=a.end[1]-a.root[1],layer=motion?.layers?.[k],clip=o.physics?.pose?.gag,front=clip?(clip==='beg'||clip==='tiptoeSneak'||layer==='body'?gag:0):layer?1:0;
      const own=s*wide<0?lerp(-.9*wide,wide,front):wide,down=smooth((ry-.08)/.12)*(1-gag)*(1-lie);
      const aside=s*(half+.045)+.75*(x-s*.09-(s<0?-.03:-.05));
      let free=[base[0]+lerp(own,aside,down)+s*.018,map(shoulder)[1]+ry*(ry<0?1.08:.80)*lerp(1,size,.7)];
      if(V)free[0]=lerp(free[0],base[0]+s*(half+.03)+.03,V.q*.7);
      const rest=d.rest?.[s<0?0:1],calm=rest?(clip?smooth((ry+.34)/.54)*(1-smooth(gag*.9))*(1-lie):down)*(1-clamp(hold[k])):0;
      if(rest)free=mix2(free,map([rest[0]+(x-s*.09)*400,rest[1]+14*sin(t*2.3+s)]),calm);
      // Hands that touch the head touch the creature's own face.
      const p=turn([a.end[0]-skull[0],a.end[1]-skull[1]],-tilt),e=[p[0]/hs[0],p[1]/hs[1]],w=smooth((.36-hypot(...e))/.10);
      if(w>0){const [fx,fy,fs]=F;if(clip==='facepalm'&&s>0){e[0]=lerp(e[0],.075,gag);e[1]=lerp(e[1],.012,gag)}
        const g=headMap([fx+e[0]*1000*fs*1.06,fy+e[1]*1000*fs]);free=[lerp(free[0],g[0],w),lerp(free[1],g[1],w)]}
      if(clip==='laughFall'){const g=map([s*56,-.3*d.h]);free=[lerp(free[0],g[0],gag),lerp(free[1],g[1],gag)]}
      const deep=height(free)+.045;if(deep>0)free=[free[0]-deep*D,free[1]-deep*C];
      const cross=front*smooth((-s*(free[0]-base[0])/half+.15)/1.5);
      if(cross>0){const p=map([lerp(shoulder[0],-shoulder[0]*.55,cross),shoulder[1]]);root[0]=p[0];root[1]=p[1]}
      const u=clamp(hold[k]),want=[lerp(free[0],a.end[0],u),lerp(free[1],a.end[1],u)],end=mix2(want,ground[k].end,quad);
      const long=.275*lerp(1,size,.7)*(motion?.armLength?.[k]??1),reach=hypot(end[0]-root[0],end[1]-root[1]);
      arms[k]={...a,root,end,fold:d.arm==='wing'?calm:0,side:lerp(bendOf(a),-.5,quad),length:lerp(lerp(long,min(long,reach*1.10),calm),reach*1.03,quad)};
    }
    if(bag){
      const k=bag.hand,s=k==='L'?-1:1,a=arms[k],swing=clamp((R.legs[k==='L'?'R':'L'].end[0]-R.legs[k].end[0])*.10,-.05,.05);
      const rest=[a.root[0]+s*.075+swing,a.root[1]+.215*lerp(1,size,.7)],u=bag.mine?1-gag:0;
      a.end=[lerp(a.end[0],rest[0],u),lerp(a.end[1],rest[1],u)];
      const deep=height(a.end)+bag.drop;if(deep>0){a.end=[a.end[0]-deep*D,a.end[1]-deep*C]}
      a.side=lerp(a.side,-s*.4,u);bag.swing=clamp(-.6*lean+2.2*swing,-.5,.5)+.05*sin(t*2.3)+.35*gag*sin(t*13);
    }
    for(const k of ['L','R']){
      const a=arms[k];a.bow=hose(a.root,a.end,a.length,a.side);a.joint=a.bow;
      a.angle=(k==='L'?-1:1)*atan2(a.end[0]-a.bow[0],a.end[1]-a.bow[1]);
    }
    const S=state(o,d,f,t,q,{quad:quad>.5,sway:clamp(-1.1*(lean*(1-quad)+tilt*.3),-.9,.9)+.20*sin(t*2.35)+1.8*roll+.25*q('tremble')*sin(t*29)});
    return {key,def:d,size,S,f,h,lean,legs,arms,hold,bag,map,headMap,quad,ground,facePoint:headMap(F),hull:[...hull.map(map),...cap.map(headMap)],
      frame:{base,rot,shear,sx,sy},headFrame:fused?null:{at:headMap(d.pivot),rot:headRot,sx:hx,sy:hy},height,lie,V,look,faceAt:F,...floorOf(h,lean)};
  }

  // ------------------------------------------------------- the cave family
  function look(d,o){
    const H=d.human,size=sizeOf(o,{size0:1}),B=Object.fromEntries(Object.entries(H.build).map(([k,v])=>[k,k==='belly'?v:v*size]));
    const col=o.color??d.color;
    return {...o,character:undefined,build:B,skin:o.skin??H.skin,nose:o.nose??H.nose,hair:o.hair??H.hair,beard:o.beard??H.beard,
      outfit:o.outfit??{...H.outfit,color:col,accent:o.accent??d.accent}};
  }
  function humanRig(key,d,o,motion,t){
    const q0=look(d,o),fall=smooth((motion?.lie??0)/.35);
    // The wardrobe pins a lying body's hands from lie .35 on; short arms ease
    // into that instead of snapping.
    if(fall>0&&(o.contact||['sceneActor','conversation'].includes(o.sequence)))q0.contact={L:max(fall,o.contact?.L??0),R:max(fall,o.contact?.R??0)};
    const R=StickWardrobe.rig(q0,motion),{h,lean,legs,arms,hold}=R,f=talking(StickWardrobe.faceOf(q0),o,t),q=n=>f.acting?.[E().at[n]]??0;
    const top=-.3-.32*R.torso,Bh=q0.build.head,shift=motion?.headShift??[0,0],F=floorOf(h,lean),height=p=>F.floor(p)[1];
    const tilt=o.headTilt??(motion?-.75*lean:0),centre=[shift[0]/1000,top-.145*Bh+shift[1]/1000];
    const headMap=([x,y])=>{const p=turn([x*Bh/1000,y*Bh/1000],tilt);return [centre[0]+p[0],centre[1]+p[1]]},map=([x,y])=>[x/1000,y/1000];
    const bag=carried(o);
    if(bag){
      // Short arms get a bag that still clears the floor.
      bag.s*=clamp(-height(arms[bag.hand].end)/.250,.45,1);
      bag.swing=clamp(-.6*lean,-.5,.5)+.05*sin(t*2.3)+.35*clamp(o.physics?.pose?.gagWeight??0)*sin(t*13);
    }
    const S=state(o,d,f,t,q,{sway:clamp(-1.1*(lean+tilt*.4),-.9,.9)+.18*sin(t*2.35)+.25*q('tremble')*sin(t*29)});
    return {key,def:d,size:1,S,f,h,lean,legs,arms,hold,bag,map,headMap,quad:0,facePoint:centre,hull:[],style:q0,top:top*1000,height,lie:motion?.lie??0,...F};
  }
  function drawHuman(c,o,motion,G){
    const {def:d,S,style,bag,lean,h}=G,s=o.s||400;
    const viewed=typeof StickViews!=='undefined'&&StickViews.wants(o)&&!StickViews.at(o).front;
    const heading=viewed?StickViews.at(o).heading:1,flip=(o.flip||1)*heading;
    // The club stays on the back in every view; wardrobe draws the body.
    if(d.back){
      c.save();c.translate(motion?motion.x:o.x,o.y);if(o.alpha!=null)c.globalAlpha=o.alpha;
      c.beginPath();c.rect(-s*3,-s*4,s*6,s*4+max(2,s*.006));c.clip();
      if(motion){c.scale(s*flip,s);c.translate(0,-h);c.rotate(lean);c.translate(0,.3)}
      else{c.scale(s*flip,s*(o.squash||1));c.rotate((o.lean||0)*heading);c.translate(0,(o.bob||0)+.3-h)}
      c.scale(.001,.001);d.back(c,S,G);c.restore();
    }
    return StickWardrobe.draw(c,{...style,face:G.f,mood:undefined,expression:undefined,faces:undefined,
      headwear:d.headwear&&!o.hat?.type&&!(typeof o.hat==='string'&&o.hat!=='none')?(q,x,y)=>{q.save();q.translate(x,y);q.scale(.001,.001);d.headwear(q,S);q.restore()}:o.headwear,
      prop(q,k,end,angle,side){
        o.prop?.(q,k,end,angle,side);
        if(bag?.hand===k){q.save();q.translate(...end);q.rotate(-lean);luggage(q,bag);q.restore()}
      }},motion);
  }

  // ----------------------------------------------------------------- limbs
  const stroke2=(c,l,w,col)=>{c.beginPath();c.moveTo(...l.root);c.quadraticCurveTo(...l.bow,...l.end);c.lineWidth=w;c.strokeStyle=col;c.lineCap='round';c.stroke()};
  const onHose=(l,u)=>[0,1].map(i=>(1-u)**2*l.root[i]+2*u*(1-u)*l.bow[i]+u*u*l.end[i]);
  function limb(c,l,col,w,{seam=false,root=w}={}){
    if(root!==w){
      // Muscular limb: thick at the shoulder, slim at the wrist.
      const P=[0,.25,.5,.75,1].map(u=>[...onHose(l,u).map(v=>v*1000),lerp(root,w,u**.8)*500]);
      c.save();c.scale(.001,.001);const end=P.at(-1);oval(c,P[0][0],P[0][1],P[0][2]*1.02,P[0][2]*1.02,col,LW);oval(c,end[0],end[1],end[2],end[2],col,LW);ribbon(c,P,col,LW);patch(c,P[0][0],P[0][1],P[0][2]-7,P[0][2]-7,col);patch(c,end[0],end[1],end[2]-6,end[2]-6,col);c.restore();return;
    }else{stroke2(c,l,w+.032,INK);stroke2(c,l,w,col)}
    if(seam){circle(c,...l.root,root/2+.0175);c.fillStyle=col;c.fill()}
  }
  // Wing, fin and sleeve follow the same hose as an arm; `side` keeps the
  // feathers on the trailing edge, below a raised wing.
  function feathered(c,l,side,col,S,kind){
    // A folded wing lies along the body with its feathers underneath.
    if(l.fold){const v=lerp(side,-1,l.fold);side=abs(v)<.3?(v<0?-.3:.3):v}
    const n=16,P=[],N=[];
    for(let i=0;i<=n;i++){const u=i/n,p=onHose(l,u),a=onHose(l,max(0,u-.04)),b=onHose(l,min(1,u+.04)),m=hypot(b[0]-a[0],b[1]-a[1])||1;P.push(p.map(v=>v*1000));N.push([-(b[1]-a[1])/m*side,(b[0]-a[0])/m*side])}
    const at=(u,w)=>{const i=min(n,max(0,u*n)),j=min(n-1,Math.floor(i)),v=i-j,p=mix2(P[j],P[j+1],v),q=mix2(N[j],N[j+1],v);return [p[0]+q[0]*w,p[1]+q[1]*w]};
    const d=mix2(P[n],P[n-1],-1.6),tip=[d[0]-P[n][0],d[1]-P[n][1]],z=hypot(...tip)||1,out=[tip[0]/z,tip[1]/z];
    c.save();c.scale(.001,.001);c.beginPath();
    if(kind==='wing'){
      const W=u=>lerp(70,112,sin(PI*min(1,u*1.15)))*lerp(1,.72,u);
      c.moveTo(...at(0,-34));for(let i=1;i<=8;i++)c.lineTo(...at(i/8,-34+10*(i/8)));
      const e=P[n],f=(a,r)=>[e[0]+out[0]*r+N[n][0]*a,e[1]+out[1]*r+N[n][1]*a];
      c.quadraticCurveTo(...f(-26,74),...f(-2,82));c.lineTo(...f(6,46));c.quadraticCurveTo(...f(20,78),...f(40,66));c.lineTo(...f(42,24));c.quadraticCurveTo(...f(66,50),...f(78,34));c.lineTo(...at(.90,W(.9)*.86));
      for(let i=0;i<4;i++){const a=.90-i*.2,b=a-.2;c.quadraticCurveTo(...at(a-.02,W(a)*1.34),...at(b+.04,W(b)*1.12));c.lineTo(...at(b+.02,W(b)*.88))}
      c.closePath();fillStroke(c,col,LW);
      for(const u of [.42,.60]){const a=at(u,-14),b=at(u+.03,W(u)*.86);line(c,...a,...b,19,INK)}
    }else{
      const e=P[n],f=(a,r)=>[e[0]+out[0]*r+N[n][0]*a,e[1]+out[1]*r+N[n][1]*a];
      c.moveTo(...at(0,-20));c.quadraticCurveTo(...at(.5,-26),...at(.86,-52));c.lineTo(...f(-64,44));c.quadraticCurveTo(...f(-30,40),...f(-20,72));c.quadraticCurveTo(...f(2,48),...f(20,72));c.quadraticCurveTo(...f(30,40),...f(66,40));c.lineTo(...at(.86,52));c.quadraticCurveTo(...at(.5,26),...at(0,20));c.closePath();fillStroke(c,col,LW);
      for(const a of [-26,0,26])line(c,...at(.78,a*.4),...f(a*1.2,30),8,dark(col,.3));
    }
    c.restore();
  }
  function feet(c,kind,l,col,S,k){
    const f=(l.facing??1)<0?-1:1;
    c.save();c.translate(...l.end);c.rotate(l.angle??0);c.scale(.001*f,.001);c.translate(0,20);c.scale(k,k);
    if(kind==='paw'){shape(c,[[-44,0],[-58,-60,0,-66],[72,-66,72,-20],[74,0,60,0]],col,15);for(const x of [24,46])line(c,x,-22,x+4,-4,8)}
    else if(kind==='claws'){shape(c,[[-62,0],[-78,-78,0,-84],[96,-84,96,-20],[96,0,80,0]],col,16);for(const x of [16,50,84])shape(c,[[x-14,-14],[x+22,-4],[x-10,8]],'#fffaf0',9)}
    else if(kind==='hoof'){shape(c,[[-24,-56],[26,-56],[50,0],[-34,0]],col,15);line(c,14,-26,18,-2,8,light(col,.35))}
    else if(kind==='bird'){for(const [w,q] of [[31,INK],[14,col]]){for(const [x,y] of [[78,-4],[52,-10],[-40,-4]])line(c,0,-28,x,y,w,q)}}
    else if(kind==='bare'){shape(c,[[-40,0],[-54,-62,0,-64],[62,-56,70,-20],[72,0,60,0]],col,15);for(const [x,r] of [[62,14],[42,10]])oval(c,x,-14,r,r,col,9)}
    else if(kind==='block'){shape(c,[[-58,0],[-58,-44],[-20,-64],[44,-64],[84,-30],[84,0]],col,15);line(c,-44,-16,70,-16,9,light(col,.35))}
    else{shape(c,[[-40,0],[-48,-62,-6,-64],[24,-66,28,-46],[78,-42,74,0]],col,15);line(c,-36,-3,70,-3,11,'#fffaf0');line(c,-42,3,76,3,9)}
    c.restore();
  }
  function mitt(c,kind,a,col,o,key,k){
    const h=o.physics?.pose?.props?.hands?.[key]??{},p=h.point??0;
    c.save();c.translate(...a.end);c.scale(.001*k,.001*k);
    const z=h.size??1;c.scale(z,z);
    if(p>.01){const x=sin(h.turn??0),y=-cos(h.turn??0),n=24+66*p;c.save();c.rotate(0);for(const [w,q] of [[46,INK],[24,kind==='claw'?'#b9c2d0':col]])line(c,0,0,x*n,y*n,w,q);c.restore()}
    c.rotate(-atan2(a.end[0]-a.bow[0],a.end[1]-a.bow[1]));
    if(kind==='paw'){oval(c,0,8,45,43,col,15);for(const x of [-15,15])line(c,x,30,x*1.1,48,8)}
    else if(kind==='claws'){oval(c,0,10,58,54,col,16);for(const x of [-34,0,34])shape(c,[[x-13,48],[x*1.25,86],[x+13,48]],'#fffaf0',10)}
    else if(kind==='hoof'){shape(c,[[-28,-26],[28,-26],[38,46],[8,46],[0,20],[-8,46],[-38,46]],col,14)}
    else{
      // Two-finger gripper; it closes with the hand.
      const g=.75*(1-clamp(h.grip??.6));oval(c,0,-4,30,30,'#b9c2d0',14);
      for(const s of [-1,1]){c.save();c.rotate(-s*g);for(const [w,q] of [[38,INK],[18,'#b9c2d0']])curve(c,[[s*16,6],[s*58,32,s*20,68]],w,q);c.restore()}
    }
    c.restore();
  }

  // ------------------------------------------------------------------ face
  const still=['drop','open','wave','smirk','tongue','teeth','jaw'],loud=['happy','shut','squeeze','heart','spiral','stream','sob','sweat','vein','doze','sparkle','well','shine'];
  function profileFace(c,G){
    const {S,f,faceAt:F}=G,[fx,fy,fs]=F??G.def.face,q=S.q;
    c.save();c.translate(fx,fy);c.scale(fs,fs);
    const blink=clamp(f.blink??0),happy=q('happy'),shut=max(q('shut'),q('squeeze'),happy),open=clamp(q('open')/90);
    const lid=clamp(q('lid')+q('lidLow')*.6),rx=lerp(44,56,clamp(q('rx')/55)),ry=lerp(46,62,clamp(q('ry')/62))*(1-lid);
    const look=clamp((f.look?.[0]??0)+(q('gazeX')||0),-1,1),up=q('up'),ey=-8-up*.15;
    ellipse(c,16,58,30,16);c.fillStyle=`rgba(247,86,73,${.62*clamp(q('blush'))})`;c.fill();
    if(f.expired){line(c,-16,ey-20,20,ey+20,13);line(c,-16,ey+20,20,ey-20,13)}
    else if(shut>.45||blink>.7){c.beginPath();c.moveTo(-24,ey+4);c.quadraticCurveTo(4,ey-16-8*happy,32,ey+2);c.lineWidth=12;c.strokeStyle=INK;c.lineCap='round';c.stroke()}
    else{
      ellipse(c,4,ey,rx*.7,max(8,ry*(1-blink)));c.fillStyle='#fff';c.fill();c.lineWidth=11;c.strokeStyle=INK;c.stroke();
      const px=4+look*12;ellipse(c,px,ey,15,17);c.fillStyle=INK;c.fill();circle(c,px-4,ey-5,4.5);c.fillStyle='#fff';c.fill();
    }
    const brow=q('angle'),by=ey-ry-16-up*.2;
    c.beginPath();c.moveTo(-22,by+7*brow);c.quadraticCurveTo(6,by-9,34,by+3-9*brow);c.lineWidth=11;c.strokeStyle=INK;c.stroke();
    if(!G.def.mouth&&G.def.arm!=='wing'){
      const my=74+q('drop')*.3,mw=lerp(20,44,clamp(q('w')/76));
      if(open>.12){ellipse(c,26,my+9*open,mw*.7,9+24*open);fillStroke(c,'#5a2030',10)}
      else{c.beginPath();c.moveTo(4,my);c.quadraticCurveTo(26,my+16*clamp(-q('drop')/30),48,my);c.lineWidth=11;c.strokeStyle=INK;c.stroke()}
    }
    c.restore();
  }
  function faceArt(c,G){
    const {S,f,def:d,V}=G;
    if(V&&V.h>=124)return;
    if(V&&V.h>=50&&!G.look?.keepFace)return profileFace(c,G);
    const [fx,fy,fs]=d.face,q=S.q,at=E().at;
    c.save();c.translate(fx,fy);c.scale(fs,fs);
    if(!f.acting){c.scale(1000,1000);drawFace(c,0,0,.19,f,S.o,null);c.restore();return}
    const turnX=f.yaw==null?(f.look?.[0]??0)*28:52*f.yaw,skin=light(S.o.skin??d.plate??S.col,.35),browTop=d.browTop??-150;
    const beak=d.arm==='wing',split=!!d.mouth||beak;
    if(!beak)for(const s of [-1,1]){
      ellipse(c,s*116+turnX*.5,57,34,19);c.fillStyle=`rgba(247,86,73,${.62*clamp(q('blush'))})`;c.fill();
      if(q('lines')>.05)for(let i=-1;i<2;i++){const x=s*118+turnX*.5+i*17;line(c,x+6,45,x-6,68,7,`rgba(196,40,46,${.9*q('lines')})`)}
    }
    if(!split){c.scale(1000,1000);E().draw(c,0,0,f,S.t,{skin,under:false,browTop});c.restore();return}
    // Eyes first. The mouth is drawn later on the muzzle, at its own size.
    const a=f.acting.slice();for(const k of still)a[at[k]]=0;a[at.w]=.01;
    const eyes={...f,acting:a,round:0},[mx,my]=StickAct.mouth(eyes);
    c.save();c.beginPath();c.rect(-900,-900,1800,1800);c.arc(mx,my,15,0,TAU,true);c.clip();c.scale(1000,1000);E().draw(c,0,0,eyes,S.t,{skin,under:false,browTop});c.restore();
    c.restore();
    if(beak)return;
    const b=f.acting.slice();for(const k of loud)b[at[k]]=0;b[at.rx]=b[at.ry]=.01;b[at.offset]=0;
    if(q('happy')>.5||q('well')>.3)b[at.w]=f.acting[at.w];
    const lips={...f,acting:b,blink:1,expired:0},[ux,uy]=StickAct.mouth(lips),[x,y,s]=d.mouth;
    c.save();c.translate(x,y);c.scale(s,s);c.translate(-ux,-uy);c.beginPath();c.rect(-600,18,1200,900);c.clip();
    c.scale(1000,1000);E().draw(c,0,0,lips,S.t,{skin,under:false,browTop:-150});c.restore();
  }
  // Anger, nausea and dread colour the head or the whole one-piece body.
  function tinter(c,G){
    const {S,def:d}=G,[fx,fy,fs]=d.face,q=S.q;
    return path=>{
      const list=[['flush','232,44,36',-1,d.flush??.80],['sick','104,168,58',1,.66],['gloom','62,70,150',-1,.58]].filter(([k])=>q(k)>.02);
      if(!list.length)return;
      c.save();path();c.clip();
      const a=fy-215*fs,b=fy+230*fs;
      for(const [k,col,dir,strong] of list){
        const v=clamp(q(k)),g=c.createLinearGradient(0,a,0,b);
        g.addColorStop(dir<0?0:1,`rgba(${col},${strong*v})`);g.addColorStop(dir<0?.8:.15,`rgba(${col},${(k==='gloom'?0:k==='flush'?(d.flush?.62:.20):.12)*v})`);
        c.fillStyle=g;c.fillRect(-1000,-1400,2000,2800);
      }
      c.restore();path();fillStroke(c,null,LW);
    };
  }

  // ------------------------------------------------------------------ draw
  function draw(c,o,motion){
    const G=rig(o,motion);
    if(G.def.human)return drawHuman(c,o,motion,G);
    const {def:d,S,arms,legs,lean,h,size,bag,frame,headFrame:H,quad,V,look}=G,s=o.s||400,flip=(o.flip||1)*(V?.heading??1);
    const far=col=>motion||V?dark(col,.20):col,armCol=o.limb??(o.color?S.col:d.limb??S.col),legCol=o.limb??d.limbLeg??armCol,shoeCol=o.shoes??d.shoe??legCol;
    const k=lerp(1,size,.6),low4=quad>.5,layers=motion?.layers??{},limbK=lerp(1,size,.7);
    const lay=low4?{}:layers,bodyMode=V?modeOf(V.b):'front',headMode=V?modeOf(V.h):'front',behind=bodyMode==='back';
    S.tint=tinter(c,G);
    S.mouthAt=(x,y)=>[(look?.mouth??d.mouth)?.[0]+x,(look?.mouth??d.mouth)?.[1]+y];
    c.save();
    try{
      c.translate(motion?motion.x:o.x,o.y);
      if(o.alpha!=null)c.globalAlpha=o.alpha;
      if(o.shadow!==false){
        c.save();c.scale(s,s);const w=(o.shadowScale||1)*size*(.10+.62*d.w/1000)*(1+.75*quad);
        ellipse(c,quad*((d.quad?.reach??0)*.5-(d.quad?.shift??0))*size*flip,0,w,w*lerp(.17,.12,quad));c.fillStyle='rgba(40,20,30,.22)';c.fill();c.restore();
      }
      c.beginPath();c.rect(-s*3,-s*4,s*6,s*4+max(2,s*.006));c.clip();
      if(motion){c.scale(s*flip,s);c.translate(0,-h);c.rotate(lean);c.translate(0,.3)}
      else{c.scale(s*flip,s*(o.squash||1));c.rotate((o.lean||0)*(V?.heading??1));c.translate(0,(o.bob||0)+.3-h)}
      const body=fn=>{if(!fn)return;c.save();c.translate(...frame.base);c.rotate(frame.rot);c.transform(1,0,-frame.shear,1,0,0);c.scale(frame.sx/1000,frame.sy/1000);fn(c,S,G);c.restore()};
      const head=fn=>{if(!fn)return;if(!H)return body(fn);c.save();c.translate(...H.at);c.rotate(H.rot);c.scale(H.sx/1000,H.sy/1000);c.translate(-d.pivot[0],-d.pivot[1]);fn(c,S,G);c.restore()};
      const w=(d.limbW??.026)*limbK,W=(d.legW??.03)*limbK;
      const arm=(key,side)=>{
        const a=arms[key],col=key==='L'?far(armCol):armCol,skin=key==='L'?far(o.shoes??d.shoe??armCol):o.shoes??d.shoe??armCol;
        o.propBehind?.(c,key,a.end,a.angle,side);
        if(d.arm==='wing'||d.arm==='fin')feathered(c,a,side,col,S,d.arm);
        else{
          limb(c,a,col,lerp(w,W,quad),{seam:low4||d.seam!==false&&key==='R'&&!d.limb,root:d.armRoot?d.armRoot*limbK:lerp(w,W,quad)});
          if(d.arm==='pipe')for(let u=.16;u<.95;u+=.13){const p=onHose(a,u-.03),q=onHose(a,u+.03),n=hypot(q[0]-p[0],q[1]-p[1])||1,x=-(q[1]-p[1])/n*w*.5,y=(q[0]-p[0])/n*w*.5,m=onHose(a,u);line(c,m[0]-x,m[1]-y,m[0]+x,m[1]+y,.008,INK)}
          if(d.sleeve){const p=onHose(a,0),q=onHose(a,.20),m=onHose(a,.36);for(const [v,x] of [[w+.062,INK],[w+.030,key==='L'?far(d.sleeve):d.sleeve]]){c.beginPath();c.moveTo(...p);c.lineTo(...q);c.lineTo(...m);c.lineWidth=v;c.strokeStyle=x;c.lineCap='round';c.lineJoin='round';c.stroke()}}
          if(d.cuff){const p=onHose(a,.74),q=onHose(a,.92);for(const [v,col] of [[w+.052,INK],[w+.022,S.acc]]){c.beginPath();c.moveTo(...p);c.lineTo(...q);c.lineWidth=v;c.strokeStyle=col;c.lineCap='butt';c.stroke()}
            for(const [u,m] of [[p,q],[q,p]]){const n=hypot(m[0]-u[0],m[1]-u[1])||1,x=-(m[1]-u[1])/n*(w+.034)/2,y=(m[0]-u[0])/n*(w+.034)/2;line(c,u[0]-x,u[1]-y,u[0]+x,u[1]+y,.015,INK)}}
        }
        o.prop?.(c,key,a.end,a.angle,side);
        if(bag?.hand===key){c.save();c.translate(...a.end);c.rotate(-lean);luggage(c,bag);c.restore()}
        if(low4)feet(c,d.foot,{end:a.end,angle:G.ground[key].angle*quad,facing:G.ground[key].facing},key==='L'?far(shoeCol):shoeCol,S,k);
        else if(['paw','hoof','claws','claw'].includes(d.hand))mitt(c,d.hand,a,skin,o,key,k);
        else if(d.hand==='none');
        else StickHands.on(c,{joint:a.bow??a.joint,end:a.end,side,side3:V?.q??0,back:behind,skin:o.gloves??(key==='L'?far(armCol):armCol),size:k,pose:o.handPose?.[key]},()=>{
          if(o.hand)o.hand(c,key,a.end,a.angle,side);
          else if(o.sequence&&motion)StickSequence.drawHand(c,{...motion,lean},key,a.end);
          else StickHands.at(c,a.end);
        });
      };
      const leg=key=>{limb(c,legs[key],key==='L'?far(legCol):legCol,W,{seam:low4&&key==='R'});feet(c,d.foot,legs[key],key==='L'?far(shoeCol):shoeCol,S,k)};
      const hat=o.hat&&o.hat!=='none'?o.hat:null;
      const top=side=>hat&&head(()=>{const [x,y,z]=d.hatAt;c.translate(x,y+128*z);c.scale(z,z);StickWardrobe.hatArt(c,hat,side,S.t)});
      const paws=d.legs!==false;
      if(d.ground){c.save();c.scale(.001,.001);d.ground(c,S,G);c.restore()}
      body(bodyMode==='side'?(look.sideBack??d.back):behind?(look.rearBack??d.back):d.back);
      if(!lay.L)arm('L',-1);
      if(behind){arm('R',1);if(lay.L)arm('L',-1)}
      if(paws)for(const key of low4?['L']:['L','R'])leg(key);
      body(bodyMode==='side'?(look.side??d.body):behind?(look.rear??d.body):d.body);
      if(low4){if(paws)leg('R');arm('R',1)}
      top('back');head(headMode==='side'?(look.sideHeadBack??d.headBack):behind?(look.rearHeadBack??null):d.headBack);
      if(d.neckArt){c.save();c.scale(.001,.001);const a=G.map(d.quad?mix2(d.neck,d.quad.neck,quad):d.neck),b=G.headMap(d.pivot);d.neckArt(c,a.map(v=>v*1000),b.map(v=>v*1000),S,quad);c.restore()}
      if(d.collar)head(()=>{const [a,b]=d.collar;line(c,...a,...b,52);line(c,...a,...b,28,'#e2453c')});
      head(headMode==='side'?(look.sideHead??d.head):behind?(look.rearHead??d.head):d.head);
      head(()=>faceArt(c,G));
      // Front overlays carry beaks, near ears and fangs. A rear view draws only its own.
      head(headMode==='side'?(look.sideHeadOver??d.headOver):behind?(look.rearHeadOver??null):d.headOver);
      head(behind?(look.rearOver??null):d.over);top('front');
      if(o.acting&&o.beforeNearArm)o.beforeNearArm(c,motion);
      if(!behind){if(lay.L)arm('L',-1);if(!low4)arm('R',1)}
    }finally{c.restore()}
    if(!motion)return;
    const C=cos(lean),D=sin(lean);
    return {...motion,h,arms,legs,world:([u,v])=>[motion.x+flip*s*(C*u-D*(v+.3)),motion.y+s*(D*u+C*(v+.3)-h)]};
  }

  // Profile and rear drawings. Animals that already face +x keep their muzzle
  // (`keepFace`); the rest get a one-eye profile. Rear views drop the face.
  const turned={
    kedi:{face:[36,-8,.92],
      sideBack(c,S){const k=S.sway,a=clamp(max(S.q('flush'),S.q('gloom'),S.q('tremble'))),w=20+12*a;
        ribbon(c,[[-40,-50,w*.9],[-150,-10,w],[-230,-80,w],[-220+30*k,-230,w],[-160+50*k,-340,w*.9],[-200+70*k,-430,w*.6]],S.col,LW,a>.35?28*a:0)},
      side(c,S){const p=()=>trace(c,[[-50,-312],[40,-312],[78,-270,74,-190],[80,-140,100,-90],[96,-20,40,4],[-40,4],[-96,-20,-100,-90],[-90,-190,-78,-270],[-70,-312,-50,-312]]);
        solid(c,p,S.col,{box:[-100,-312,210,316],art(){patch(c,30,-110,50,110,S.acc);for(const y of [-200,-150])curve(c,[[-90,y],[-50,y+14,-20,y]],13,S.mark)}})},
      sideHead(c,S){const flat=.5*S.q('flush')+.35*low(S);
        c.save();c.translate(-20,-80);c.rotate(-.15-flat*.6);shape(c,[[-40,10],[-20,-80,30,-190],[70,-80,50,10]],S.col,LW);shape(c,[[-16,0],[0,-60,28,-140],[40,-50,28,0]],'#f39c94',0);c.restore();
        const p=()=>trace(c,[[-70,-140],[20,-150,70,-120],[150,-90,168,-20],[176,10,150,28],[168,50,140,58],[90,140,-10,142],[-90,120,-110,40],[-120,-20,-90,-90],[-90,-130,-70,-140]]);
        solid(c,p,S.col,{box:[-120,-150,300,300],shade:.15,art(){patch(c,70,100,70,50,S.acc)}});S.tint(p);
        shape(c,[[70,40],[96,32,118,42],[112,60,92,68],[74,58,70,40]],'#e8637a',10);
        for(const y of [8,36])curve(c,[[150,y],[190,y-4,230,y+6]],8,S.mark)},
      rear(c,S){const p=()=>trace(c,[[-62,-312],[62,-312],[110,-260,104,-170],[120,-80,100,-10],[60,8,-60,8],[-100,-10,-120,-80],[-104,-170,-110,-260],[-62,-312]]);
        solid(c,p,S.col,{box:[-120,-312,240,320],art(){for(const y of [-200,-140,-80])curve(c,[[-80,y],[0,y+16,80,y]],14,S.mark)}})},
      rearHead(c,S){for(const s of [-1,1]){c.save();c.translate(s*100,-70);c.rotate(s*.2);shape(c,[[-50,10],[-20,-90,s*40,-190],[60,-70,50,10]],S.col,LW);c.restore()}
        const p=()=>trace(c,[[-70,-146],[70,-146],[180,-120,196,-10],[180,140,0,150],[-180,140,-196,-10],[-180,-120,-70,-146]]);
        solid(c,p,S.col,{box:[-200,-150,400,300],shade:.2});
        for(const s of [-1,1])for(const y of [10,40])curve(c,[[s*180,y],[s*230,y+4,s*270,y+10]],8,S.mark)}},
    kopek:{keepFace:true,
      side(c,S){const p=()=>trace(c,[[-70,-500],[10,-524,70,-496],[100,-450,96,-360],[90,-240,100,-80],[90,0,20,8],[-50,4,-100,-40],[-108,-180,-100,-360],[-100,-470,-70,-500]]);
        solid(c,p,S.col,{box:[-108,-520,210,530],shade:.2,art(){patch(c,70,-240,40,220,S.acc)}})},
      rear(c,S){const p=()=>trace(c,[[-90,-500],[90,-500],[150,-450,146,-280],[156,-90,90,10],[-90,10],[-156,-90,-146,-280],[-150,-450,-90,-500]]);
        solid(c,p,S.col,{box:[-156,-520,312,530],art(){line(c,0,-470,0,-40,10,S.mark);patch(c,-78,-70,46,78,S.acc);patch(c,78,-70,46,78,S.acc);oval(c,0,-36,28,22,S.acc,0)}})},
      rearHead(c,S){const p=()=>trace(c,[[-70,-150],[70,-150],[130,-90,126,20],[90,130,-90,130],[-126,20,-130,-90],[-70,-150]]);
        solid(c,p,S.col,{box:[-130,-150,260,290],shade:.18});
        c.save();c.translate(-100,-70);c.rotate(.45);shape(c,[[16,-16],[-30,-40,-70,10],[-86,130,-30,190],[20,130,28,16]],S.mark,LW);c.restore();
        c.save();c.translate(100,-70);c.rotate(-.45);shape(c,[[-16,-16],[30,-40,70,10],[86,130,30,190],[-20,130,-28,16]],S.mark,LW);c.restore()}},
    guvercin:{keepFace:true,
      side(c,S){const p=()=>trace(c,[[40,-390],[140,-386,160,-300],[210,-240,200,-140],[180,8,10,8],[-140,8,-190,-90],[-196,-200,-80,-280],[-10,-330,40,-390]]);
        solid(c,p,S.col,{box:[-196,-390,410,400],shade:0,art(){patch(c,70,-60,120,90,S.acc);shape(c,[[-40,-320],[80,-230,200,-280],[190,-190],[60,-150,-50,-230]],'#4fae8c',0)}})},
      sideHead(c,S){const p=()=>trace(c,[[-70,100],[-100,10],[-104,-110,10,-118],[110,-110,118,0],[110,70,80,104],[0,140,-70,100]]);
        solid(c,p,S.col,{box:[-104,-118,230,260],shade:0,art(){shape(c,[[-80,80],[20,120,120,74],[120,160],[-80,160]],'#4fae8c',0)}});S.tint(p)},
      rearBack(c,S){const k=S.sway;c.save();c.translate(0,-40);c.rotate(-.08*k);
        for(const [i,r] of [-.22,0,.22].entries()){c.save();c.rotate(r);shape(c,[[-28,-10],[28,-10],[34,70],[-34,70]],i===1?dark(S.col,.10):dark(S.col,.26),14);c.restore()}
        c.restore()},
      rear(c,S){const p=()=>trace(c,[[0,-400],[160,-380,176,-250],[186,-70,130,12],[-130,12],[-186,-70,-176,-250],[-160,-380,0,-400]]);
        solid(c,p,S.col,{box:[-186,-400,372,412],shade:0,art(){patch(c,0,-50,100,90,S.acc);shape(c,[[-70,-300],[0,-250,70,-300],[50,-180,-50,-180]],'#4fae8c',0)}})},
      rearHead(c,S){const p=()=>trace(c,[[-80,96],[-118,-10],[-108,-118,0,-128],[108,-118,118,-10],[80,96],[0,136,-80,96]]);
        solid(c,p,S.col,{box:[-118,-128,236,270],shade:0,art(){shape(c,[[-70,70],[0,110,70,70],[70,140],[-70,140]],'#4fae8c',0)}})}},
    keci:{keepFace:true,
      side(c,S){const p=()=>{trace(c,[[-50,-390],[10,-408,60,-384],[110,-340,108,-270]]);for(let i=0;i<4;i++){const y=-270+i*50;c.lineTo(140,y+30);c.lineTo(108,y+46)}
          c.quadraticCurveTo(90,6,16,8);c.quadraticCurveTo(-90,8,-104,-100);c.quadraticCurveTo(-100,-220,-108,-300);c.quadraticCurveTo(-100,-370,-50,-390);c.closePath()};
        solid(c,p,S.col,{box:[-110,-400,260,410],shade:.2,art(){shape(c,[[-110,-280],[-30,-250,-40,-150],[-50,-70,-120,-86]],S.acc,0)}})},
      rear(c,S){const p=()=>trace(c,[[-80,-390],[80,-390],[140,-340,136,-190],[146,-40,70,10],[-70,10],[-146,-40,-136,-190],[-140,-340,-80,-390]]);
        solid(c,p,S.col,{box:[-146,-400,292,410],art(){line(c,0,-360,0,-20,9,S.mark);shape(c,[[-36,-70],[0,-30,36,-70],[28,16,-28,16]],S.acc,0)}})},
      rearHead(c,S){const horn=(x,r,col)=>{c.save();c.translate(x,-110);c.rotate(r);ribbon(c,[[8,16,28],[0,-80,24],[-20,-170,16],[-10,-230,6]],col,LW);c.restore()};
        horn(-46,-.15,'#b59a70');horn(46,.15,'#8f7a5c');
        const p=()=>trace(c,[[-56,-124],[56,-124],[108,-70,104,30],[64,130,-64,130],[-104,30,-108,-70],[-56,-124]]);
        solid(c,p,S.col,{box:[-108,-124,216,260]});
        for(const s of [-1,1]){c.save();c.translate(s*108,-20);c.rotate(s*.15);shape(c,[[0,-12],[s*46,-28,s*86,8],[s*36,28,0,14]],S.col,13);c.restore()}
        shape(c,[[-28,118],[-16,150,16,150],[28,118],[10,168,-10,168]],S.acc,12)}},
    balik:{keepFace:true,
      side(c,S){defs.balik.body(c,S)},
      rearBack(c,S){const k=.5*S.sway+.16*sin(S.t*5);
        c.save();c.translate(0,-20);c.rotate(k*.12);
        shape(c,[[-16,-10],[16,-10],[78,86],[30,64],[0,118],[-30,64],[-78,86]],S.acc,LW);
        for(const x of [-42,0,42])curve(c,[[x*.15,12],[x*.55,48,x,74]],8,dark(S.acc,.3));c.restore();
        shape(c,[[-14,-300],[0,-430,14,-300],[8,-250,-8,-250]],S.acc,LW)},
      rear(c,S){const k=.4*S.sway;c.save();c.rotate(k*.1);
        const p=()=>trace(c,[[0,-400],[86,-360,96,-220],[92,-20,36,10],[-36,10],[-92,-20,-96,-220],[-86,-360,0,-400]]);
        solid(c,p,S.col,{box:[-96,-400,192,412],shade:0,art(){
          shape(c,[[-60,-70],[0,-30,60,-70],[50,12,-50,12]],S.pale,0);
          line(c,0,-370,0,-40,8,S.mark);
          for(const y of [-300,-240,-180])curve(c,[[-44,y],[0,y+14,44,y]],8,S.mark);
        }});
        shape(c,[[-90,-140],[-128,-118,-122,-78],[-84,-96]],S.acc,13);
        shape(c,[[90,-140],[128,-118,122,-78],[84,-96]],S.acc,13);c.restore()},
      rearHead(){}},
    cin:{face:[28,4,.9],
      side(c,S){const p=()=>trace(c,[[-40,-596],[50,-596],[120,-580,128,-500],[120,-400,80,-320],[70,-270,60,-228],[0,-200,-70,-228],[-80,-280,-100,-360],[-110,-500,-90,-580],[-40,-596]]);
        solid(c,p,S.col,{box:[-110,-596,240,400],shade:.2,art(){shape(c,[[20,-600],[120,-600],[120,-230],[50,-250],[60,-420,20,-600]],'#7b3fa0',11);
          c.fillStyle=S.acc;c.fillRect(-120,-286,250,56)}});oval(c,20,-254,22,22,'#e2574c',11)},
      sideHead(c,S){shape(c,[[10,112],[70,112],[74,170,48+16*S.sway,250],[24,270,20,230],[-8,180,10,112]],'#2c2340',LW);
        const p=()=>trace(c,[[-90,-90],[90,-90],[120,10,90,80],[50,148,10,150],[-70,140,-100,70],[-110,10,-90,-90]]);
        solid(c,p,S.col,{box:[-110,-150,240,300],shade:0});S.tint(p)},
      sideHeadOver(c,S){curve(c,[[30,74],[70,60,110,86],[140,108,148,70]],16,'#2c2340');
        c.save();c.translate(10,-84);c.rotate(.06);ribbon(c,[[10,-170,8],[0,-250,28],[-40,-320,30],[-90,-330,6]],'#ff7a6b',13);
        const p=()=>trace(c,[[-110,6],[-170,-50,-120,-130],[-60,-210,10,-208],[90,-200,140,-120],[170,-50,110,8],[0,50,-110,6]]);
        p();fillStroke(c,'#fff3dc',LW);oval(c,24,-110,32,38,S.acc,13);c.restore()},
      rear(c,S){const p=()=>trace(c,[[-60,-596],[60,-596],[170,-580,180,-500],[176,-420,110,-330],[96,-280,86,-228],[0,-196,-86,-228],[-96,-280,-110,-330],[-176,-420,-180,-500],[-170,-580,-60,-596]]);
        solid(c,p,S.col,{box:[-180,-596,360,400],art(){for(const s of [-1,1])shape(c,[[s*30,-610],[s*200,-610],[s*200,-230],[s*80,-250]],'#7b3fa0',11);
          c.fillStyle=S.acc;c.fillRect(-190,-286,380,56)}})},
      rearHead(c,S){const p=()=>trace(c,[[-140,-90],[140,-90],[156,20,120,90],[80,150,0,152],[-80,150,-120,90],[-156,20,-140,-90]]);
        solid(c,p,S.col,{box:[-156,-150,312,310]});
        c.save();c.translate(0,-84);const q=()=>trace(c,[[-160,6],[-240,-50,-180,-130],[-100,-216,0,-214],[100,-216,180,-130],[240,-50,160,6],[0,54,-160,6]]);
        q();fillStroke(c,'#fff3dc',LW);c.restore()}},
    uzayliStajyer:{face:[24,4,1.05],
      side(c,S){const p=()=>trace(c,[[-24,-262],[28,-262],[64,-248,62,-180],[66,-10],[0,14,-60,-10],[-58,-180],[-60,-248,-24,-262]]);
        solid(c,p,'#f7f9ff',{box:[-60,-262,130,276],shade:.22,art(){c.fillStyle='#2f3a5c';c.fillRect(-80,-44,160,80)}});
        shape(c,[[-4,-256],[16,-256],[12,-230],[22,-112],[4,-84],[-10,-112],[-2,-230]],S.acc,10)},
      sideHead(c,S){const a=alarm(S),k=S.sway;const x=70+20*k,y=-300-20*a;curve(c,[[30,-150],[40,-230,x,y]],22);curve(c,[[30,-150],[40,-230,x,y]],8,S.col);oval(c,x,y,24,24,'#ffd34d',13);
        const p=()=>trace(c,[[-30,-196],[30,-196],[150,-180,156,-10],[150,80,70,146],[20,210,-10,214],[-50,200,-90,140],[-150,70,-154,-10],[-150,-180,-30,-196]]);
        solid(c,p,S.col,{box:[-154,-196,310,410],shade:.16});S.tint(p)},
      rear(c,S){const p=()=>trace(c,[[-34,-262],[36,-262],[88,-250,86,-186],[92,-10],[0,16,-92,-10],[-86,-186],[-88,-250,-34,-262]]);
        solid(c,p,'#f7f9ff',{box:[-92,-262,184,270],art(){c.fillStyle='#2f3a5c';c.fillRect(-120,-44,240,80);c.fillStyle=S.acc;c.fillRect(-8,-250,16,140)}})},
      rearHead(c,S){const a=alarm(S),k=S.sway;
        for(const [s,h] of [[-1,300],[1,330]]){const x=s*100+24*k,y=-h-20*a;curve(c,[[s*50,-150],[s*60,-230,x,y]],24);curve(c,[[s*50,-150],[s*60,-230,x,y]],8,S.col);oval(c,x,y,26,26,'#ffd34d',13)}
        const p=()=>trace(c,[[-40,-196],[40,-196],[230,-186,234,-14],[230,84,116,150],[56,220,0,222],[-56,222,-116,150],[-230,84,-234,-14],[-230,-186,-40,-196]]);
        solid(c,p,S.col,{box:[-234,-196,468,418],shade:.16})}},
    hayalet:{face:[20,-480,.95],
      side(c,S){const t=S.t,k=S.sway,w=i=>14*sin(t*3.2+i*1.7),v=50*k;
        const p=()=>trace(c,[[10,-652],[120,-648,122,-470],[118,-360,130,-240],[150,-80,140,-8+w(0)],[100,24+w(0),80,-16+w(1)],[40,-90,10,-16+w(2)],[-40,30+w(2),-80,-16],[-140,-60,-180,-10],[-230+v,40,-300+v,10],[-340+v,-30,-310+v,-100],[-250+v,-70,-190,-140],[-130,-240,-120,-400],[-118,-640,10,-652]]);
        solid(c,p,S.col,{box:[-180,-646,340,650],shade:0,art(){shape(c,[[70,-660],[110,-430,90,-320],[96,-160,130,30],[220,30],[220,-660]],S.shade,0)}});S.tint(p)},
      rear(c,S){const t=S.t,k=S.sway,w=i=>16*sin(t*3.2+i*1.7),v=60*k;
        const p=()=>trace(c,[[0,-652],[170,-648,168,-470],[164,-360,176,-230],[196,-70,180,-8+w(0)],[130,28+w(0),100,-14+w(1)],[40,-100,0,-16+w(2)],[-40,-100,-100,-14+w(1)],[-130,28,-180,-8+w(0)],[-196,-70,-176,-230],[-164,-360,-168,-470],[-170,-648,0,-652]]);
        solid(c,p,S.col,{box:[-196,-652,392,660],shade:0});
        shape(c,[[-40,-80],[-80+v,-20,-160+v,20],[-220+v,-10,-200+v,-80],[-120,-60,-40,-80]],S.shade,0)}},
    bebek:{face:[28,24,1.0],
      side(c,S){const p=()=>trace(c,[[-36,-226],[36,-226],[80,-214,82,-130],[86,-60],[0,-22,-80,-60],[-78,-130],[-76,-214,-36,-226]]);
        solid(c,p,S.acc,{box:[-80,-226,170,200],shade:.22});
        shape(c,[[-90,-100],[0,-66,90,-100],[110,-16,60,14],[0,34,-60,14],[-110,-16,-90,-100]],'#fffdf6',LW)},
      sideHead(c,S){const p=()=>trace(c,[[-20,-200],[120,-196,140,10],[160,90,90,160],[20,196,-20,194],[-70,180,-110,130],[-150,70,-140,10],[-130,-190,-20,-200]]);
        solid(c,p,S.col,{box:[-150,-200,320,400],shade:.14});S.tint(p);
        for(const [w,col] of [[28,INK],[13,'#8a5a34']])curve(c,[[-4,-190],[-20,-270,30,-286],[70,-288,60,-240]],w,col);
        oval(c,-70,36,28,34,S.col,LW)},
      rear(c,S){const p=()=>trace(c,[[-50,-226],[50,-226],[118,-216,120,-130],[126,-60],[0,-20,-126,-60],[-120,-130],[-118,-216,-50,-226]]);
        solid(c,p,S.acc,{box:[-126,-226,252,200]});
        shape(c,[[-142,-104],[0,-66,142,-104],[166,-20,96,16],[0,40,-96,16],[-166,-20,-142,-104]],'#fffdf6',LW)},
      rearHead(c,S){for(const s of [-1,1]){oval(c,s*200,40,38,44,S.col,LW)}
        const p=()=>trace(c,[[0,-206],[214,-206,216,20],[240,110,140,170],[70,204,0,200],[-70,204,-140,170],[-240,110,-216,20],[-214,-206,0,-206]]);
        solid(c,p,S.col,{box:[-220,-206,440,410],shade:.16});
        for(const [w,col] of [[30,INK],[13,'#8a5a34']])curve(c,[[0,-198],[-10,-280,20,-300],[50,-304,40,-250]],w,col)}},
    robot:{face:[20,0,1.0],
      side(c,S){const p=()=>trace(c,[[-90,-320],[90,-320],[120,-316,118,-260],[90,-30],[84,4,60,4],[-60,4],[-84,4,-90,-30],[-118,-260],[-120,-316,-90,-320]]);
        solid(c,p,S.col,{box:[-120,-320,240,324],shade:.2,art(){c.fillStyle=S.acc;c.fillRect(-130,-70,260,34)}});
        oval(c,90,-262,24,24,S.acc,13);
        const a=alarm(S);box(c,-40,-250,90,100,14,'#33405f',12);c.beginPath();c.arc(4,-164,40,PI,TAU);c.lineWidth=12;c.strokeStyle=a>.45?'#ff6b5e':'#58d6c4';c.stroke()},
      sideHead(c,S){const p=()=>rrect(c,-120,-158,250,320,40);solid(c,p,S.col,{box:[-120,-158,250,320],shade:0});
        const q=()=>rrect(c,-70,-124,190,254,32);q();c.fillStyle='#b8efe4';c.fill();S.tint(q);q();fillStroke(c,null,13);
        box(c,110,-40,36,80,10,'#8d97a8',12)},
      rear(c,S){const p=()=>trace(c,[[-150,-320],[150,-320],[196,-320,192,-270],[140,-30],[132,4,96,4],[-96,4],[-132,4,-140,-30],[-192,-270],[-196,-320,-150,-320]]);
        solid(c,p,S.col,{box:[-194,-320,388,324],art(){c.fillStyle=S.acc;c.fillRect(-220,-70,440,38);for(let y=-280;y<-100;y+=28)line(c,-80,y,80,y,7,dark(S.col,.25))}});
        for(const s of [-1,1])oval(c,s*170,-262,28,28,S.acc,13)},
      rearHead(c,S){const k=S.sway;line(c,0,-150,10+20*k,-262,22);oval(c,12+22*k,-278,28,28,'#b5463c',13);
        const p=()=>rrect(c,-204,-158,408,320,56);solid(c,p,S.col,{box:[-204,-158,408,320]});
        for(const s of [-1,1]){box(c,s*204-26,-46,52,92,12,'#8d97a8',LW)}}},
    yatakAltiCanavar:{face:[36,-290,1.05],mouth:[70,-160,1.1],
      side(c,S){const puff=1+.04*alarm(S);
        const p=()=>trace(c,[[-180,-20],[-200,-160,-160,-300],[-80,-430*puff,40,-440*puff],[160,-400,190,-260],[200,-80,160,-16],[80,20,-80,16],[-180,-20]]);
        solid(c,p,S.col,{box:[-200,-450,410,480],shade:.16,art(){for(const [x,y] of [[-80,-280],[40,-320],[90,-140]])patch(c,x,y,22,16,S.acc,.3)}});S.tint(p)},
      sideOver(c,S){const k=S.sway;c.save();c.translate(-140,-560);c.rotate(-.2+.4*k);
        shape(c,[[-28,-28],[28,-28],[32,50],[36,80,6,90],[-50,104,-64,82],[-70,54,-40,48],[-30,40,-28,-28]],'#ff8c7a',13);c.restore()},
      rear(c,S){const puff=1+.04*alarm(S);
        const p=()=>trace(c,[[-280,-20],[-300,-180,-240,-340],[-80,-460*puff,80,-460*puff],[240,-340,300,-180],[280,-20],[140,24,-140,24],[-280,-20]]);
        solid(c,p,S.col,{box:[-300,-470,600,500],shade:.16});
        const k=S.sway;for(const s of [-1,1])ribbon(c,[[s*100,-400,36],[s*160,-470,30],[s*190,-550,18],[s*170,-620,6]],'#fff0c9',LW);
        for(const [x,h,r] of [[-20,-590,30],[40,-550,24]]){const u=x+20*k,y=h;curve(c,[[x,-420],[u,y]],32);curve(c,[[x,-420],[u,y]],16,S.col);oval(c,u,y,r,r,'#fff',12);patch(c,u+6,y+2,r*.4,r*.42,INK)}},
      rearOver(c,S){const k=S.sway;c.save();c.translate(-180,-600);c.rotate(-.22+.4*k);
        shape(c,[[-30,-30],[30,-30],[34,54],[38,86,8,96],[-54,110,-68,88],[-74,58,-44,50],[-32,42,-30,-30]],'#ff8c7a',13);c.restore()}}
  };

  function silhouette(c,o,motion){
    const {width,height}=c.canvas,off=typeof OffscreenCanvas==='undefined'?Object.assign(document.createElement('canvas'),{width,height}):new OffscreenCanvas(width,height),x=off.getContext('2d');
    x.setTransform(c.getTransform());const out=draw(x,{...o,sil:undefined,shadow:false},motion);
    x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-in';x.fillStyle=o.sil;x.fillRect(0,0,width,height);
    c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(off,0,0);c.restore();return out;
  }

  return Object.freeze({names,aliases:Object.freeze({...alias}),has,wants,resolve,rig,skinOf,draw:(c,o,motion)=>o.sil?silhouette(c,o,motion):draw(c,o,motion),
    meta:n=>{const k=resolve(n);if(!k)throw RangeError('Unknown creature actor '+n);const {name,color,accent,leg,w,h,face,human,quad}=defs[k];return {id:k,name,color,accent,leg,w,h,face:face?.slice(),human:!!human,quadruped:!!quad}}});
})();

// chars.js owns drawStick. Wrap it so style:{character:'kedi'} works everywhere
// drawStick does, with the same motion sources.
(()=>{
  if(typeof drawStick!=='function')return;
  const native=drawStick;
  function hooked(ctx,o){
    if(!StickCreatures.wants(o))return native(ctx,o);
    if([o.acting,o.gait,o.sequence].filter(Boolean).length>1)throw Error('Choose one motion source');
    if(o.acting)o={...o,face:o.face??o.acting.face,headTilt:o.headTilt??o.acting.tilt};
    const motion=o.sequence?StickSequence.pose(o):o.acting?StickAct.pose(o):o.gait?StickMotion.pose(o):null;
    if(o.sequence)o={...o,face:{...motion.face,...o.face},headTilt:o.headTilt??motion.tilt};
    return StickCreatures.draw(ctx,o,motion);
  }
  drawStick=hooked;
  if(typeof globalThis!=='undefined')globalThis.drawStick=hooked;
})();
