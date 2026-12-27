// Living household objects. They use the human actor API unchanged:
//   actors:[{x:0,style:{character:'sarjAleti',mood:'kizgin',carry:'bavul'}}]
// StickWardrobe hands the solved pose of the current frame to `draw`. Planted
// feet and hands that touch a prop stay where the motion put them; the object
// replaces torso and head as one squashy body on rubber-hose limbs.
//
// Extra style fields: color, accent, size, hat, carry, and per object
// battery/crack (telefon), door (buzdolabi), static (televizyon), lit (lamba).
// view / views use the same StickViews API as humans: front stays the old
// drawing; side shows thickness and a profile face; back shows the rear.
const StickObjects=(()=>{
  'use strict';
  const {sin,cos,hypot,sqrt,max,min,abs,PI}=Math;
  const E=()=>StickExpressions;
  const rgb=h=>{const n=parseInt(h.slice(1).length===3?h.slice(1).replace(/./g,'$&$&'):h.slice(1),16);return [n>>16,n>>8&255,n&255]};
  const blend=(a,b,u)=>{const p=rgb(a),q=rgb(b);return '#'+p.map((v,i)=>Math.round(lerp(v,q[i],u)).toString(16).padStart(2,'0')).join('')};
  const dark=(col,u=.25)=>blend(col,'#1d1230',u),light=(col,u=.25)=>blend(col,'#ffffff',u);
  const smooth=u=>(u=clamp(u),u*u*(3-2*u));
  const LW=17;

  // ----------------------------------------------------------- art helpers
  // Body space: 1/1000 units, origin at the bottom centre, +x is the facing
  // side. The hybrid renderer cuts alpha hard, so nothing here is translucent
  // outside a body outline.
  const box=(c,x,y,w,h,r,fill,lw=LW)=>{rrect(c,x,y,w,h,r);fillStroke(c,fill,lw)};
  const oval=(c,x,y,rx,ry,fill,lw=LW,rot=0)=>{ellipse(c,x,y,rx,ry,rot);fillStroke(c,fill,lw)};
  const trace=(c,pts)=>{
    // [x,y] is a line, [a,b,x,y] a quadratic, [a,b,d,e,x,y] a cubic.
    c.beginPath();pts.forEach((p,i)=>i===0?c.moveTo(...p):p.length===2?c.lineTo(...p):p.length===4?c.quadraticCurveTo(...p):c.bezierCurveTo(...p));
  };
  const shape=(c,pts,fill,lw=LW)=>{trace(c,pts);c.closePath();fillStroke(c,fill,lw)};
  function wire(c,pts,col,w=26,edge=22){
    for(const [width,color] of [[w+edge,INK],[w,col]]){trace(c,pts);c.lineWidth=width;c.strokeStyle=color;c.lineCap='round';c.lineJoin='round';c.stroke()}
  }
  // A solid with a dark side panel and one shaded edge, like the wardrobe.
  function solid(c,path,col,{deep=30,shade=.34,box:[x,y,w,h],art}){
    if(deep){c.save();c.translate(deep,0);path();fillStroke(c,dark(col,.34),LW);c.restore()}
    path();c.fillStyle=col;c.fill();
    c.save();path();c.clip();art?.();
    c.fillStyle='rgba(30,10,40,.13)';c.fillRect(x+w*(1-shade),y-20,w*shade+40,h+40);c.restore();
    path();fillStroke(c,null,LW);
  }
  const glint=(c,x,y,rx,ry,rot=-.5)=>{ellipse(c,x,y,rx,ry,rot);c.fillStyle='rgba(255,255,255,.8)';c.fill()};
  function plug(c,x,y,rot,col){
    c.save();c.translate(x,y);c.rotate(rot);
    for(const s of [-1,1])box(c,s*21-8,-92,16,44,6,'#c3cad2',11);
    box(c,-42,-56,84,66,18,col,15);c.restore();
  }
  function bolt(c,x,y,s,rot){
    c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);
    path(c,[[-14,-62],[24,-62],[6,-14],[32,-14],[-20,64],[-4,8],[-30,8]]);fillStroke(c,'#ffd83a',11);c.restore();
  }
  function steam(c,x,y,t,a,dir=1){
    if(a<.08)return;
    for(let i=0;i<3;i++){
      const u=(t*.95+i/3)%1,r=(16+34*sin(PI*min(1,u*1.15)))*min(1,a*1.3);
      if(r<9)continue;
      circle(c,x+dir*(24+110*u)+10*sin(u*9+i),y-150*u,r);fillStroke(c,'#fffaf2',10);
    }
  }
  const alarm=S=>clamp(max(S.q('tremble'),S.q('gloom')*.9,S.q('up')/42,S.q('flush')));

  // --------------------------------------------------------------- objects
  // leg: floor to body at rest. w: half width at the hands. face: centre,
  // scale. sh/hip: limb roots. skin: colour of the lids and cheeks.
  const defs={
    sarjAleti:{name:'Emektar şarj aleti',color:'#f8f5ec',accent:'#2f3038',leg:.215,w:212,h:500,face:[-6,-298,1.30],sh:[206,-215],hip:[92,-20],
      limb:'#f8f5ec',shoe:'#e2574c',hatAt:[0,-520,1.1],
      back(c,S){
        const k=S.sway,e=[-372+60*k,-262-16*k];
        const a=[[-120,-70],[-215,70,-392,96,-398,-60],[-402,-120,-388+30*k,-160,...e]];
        wire(c,a,S.col,30);
        // Years of bending: the jacket split and copper shows.
        c.save();c.translate(-286,30);c.rotate(.18);
        box(c,-34,-17,68,34,4,'#e0893a',9);for(const y of [-6,6])line(c,-32,y,32,y,5,'#8d4a1c');
        for(const [x,y,u,v] of [[-10,-16,-26,-44],[6,-16,10,-50],[18,-14,38,-38]])line(c,x,y,u,v,7,'#c46a24');c.restore();
        c.save();c.translate(...e);c.rotate(.16+.5*k);
        box(c,-26,-150,52,62,6,'#c3cad2',13);for(const x of [-10,10])line(c,x,-134,x,-116,9,INK);
        box(c,-38,-96,76,104,18,S.col,15);c.restore();
      },
      body(c,S){
        for(const s of [-1,1]){box(c,s*84-21,-618,42,140,18,'#c3cad2',15);line(c,s*84-6,-594,s*84-6,-530,8,'#f4f7fa');box(c,s*84-29,-534,58,40,10,'#55525e',13)}
        const p=()=>trace(c,[[-150,-500],[150,-500],[206,-500,206,-440],[212,-60],[212,0,150,0],[-150,0],[-212,0,-212,-60],[-206,-440],[-206,-500,-150,-500]]);
        solid(c,p,S.col,{box:[-212,-500,424,500],art(){
          c.save();c.translate(0,-52);c.rotate(-.045);c.fillStyle=S.acc;c.fillRect(-260,-32,520,58);c.fillStyle=light(S.acc,.22);c.fillRect(-260,-32,520,10);
          line(c,-260,-33,260,-33,10);line(c,-260,27,260,27,10);c.restore()}});
        S.tint(p);
        c.save();c.translate(196,-42);c.rotate(.5+.12*S.sway);box(c,-6,-26,74,50,4,S.acc,12);c.restore();
        // Sticking plaster on the old crack.
        c.save();c.translate(146,-446);c.rotate(.7);box(c,-50,-19,100,38,17,'#f0b98d',10);box(c,-18,-17,36,34,4,'#fbe3cd',6);c.restore();
      },
      over(c,S){const a=alarm(S);if(a>.45){const r=sin(S.t*31)>0?1:.72;bolt(c,0,-612,1.05*r,.1);bolt(c,-168,-606,.72*(1.7-r),-.5);bolt(c,172,-612,.78*r,.5)}}},

    yeniKablo:{name:'Havalı yeni kablo',color:'#7b5bd6',accent:'#39e0c8',leg:.205,w:178,h:690,face:[-20,-372,1.10],sh:[168,-240],hip:[52,-14],
      limb:'#7b5bd6',shoe:'#39e0c8',hatAt:[0,-600,.95],
      back(c,S){
        const k=S.sway;
        const p=[[0,-40],[-60,150,-300,130,-318,-20],[-336,-190,-470,-150,-440,-20],[-420,70,-330,40,-338,-60],[-345,-200,-300+40*k,-320,-372+70*k,-420]];
        wire(c,p,S.col,34);
        trace(c,p);c.setLineDash([10,20]);c.lineWidth=20;c.lineCap='butt';c.strokeStyle=S.acc;c.stroke();c.setLineDash([]);
        c.save();c.translate(-372+70*k,-420);c.rotate(-.42+.5*k);box(c,-24,-112,48,50,20,'#d9dfe8',13);box(c,-36,-74,72,92,22,dark(S.col,.3),15);c.restore();
      },
      body(c,S){
        box(c,-92,-690,184,120,54,'#d9dfe8',15);box(c,-54,-660,108,34,17,'#3a3844',9);
        for(let i=0;i<4;i++)box(c,-84+i*8,-196+i*48,168-i*16,56,18,i%2?dark(S.col,.18):S.col,14);
        const p=()=>{rrect(c,-178,-606,356,432,104)};
        solid(c,p,S.col,{deep:24,box:[-178,-606,356,432],art(){c.fillStyle=light(S.col,.20);c.beginPath();c.moveTo(-178,-606);c.lineTo(10,-606);c.lineTo(-120,-170);c.lineTo(-178,-170);c.fill();
          c.fillStyle=S.acc;c.fillRect(-200,-212,420,18)}});
        S.tint(p);
        ellipse(c,-4,-368,152,142);c.fillStyle=light(S.col,.62);c.fill();
      },
      over(c){
        // Sunglasses pushed up on the forehead, even in the rain.
        c.save();c.translate(10,-622);c.rotate(-.05);
        line(c,-176,-6,176,-6,17);
        for(const s of [-1,1]){shape(c,[[s*78-66,-32],[s*78+66,-32],[s*78+62,46,s*78,46],[s*78-62,46,s*78-66,-32]],'#39e0c8',14);line(c,s*78-36,-10,s*78-8,24,13,'#d6fff8')}
        c.restore();
      }},

    telefon:{name:'Dram kraliçesi telefon',color:'#3b4152',accent:'#8fdcf7',leg:.175,w:232,h:780,face:[-26,-425,1.34],sh:[226,-245],hip:[104,-14],
      limb:'#4a5166',shoe:'#f2c23c',hatAt:[0,-790,1.2],plate:'#8fdcf7',
      body(c,S){
        const level=clamp(S.o.battery??.62),low=level<=.15,p=()=>rrect(c,-232,-780,464,780,74);
        box(c,232,-620,46,90,8,dark(S.col,.2),13);box(c,232,-500,46,150,8,dark(S.col,.2),13);
        solid(c,p,S.col,{deep:26,box:[-232,-780,464,780]});
        const screen=()=>rrect(c,-200,-748,400,716,46);
        screen();c.fillStyle=low?blend(S.acc,'#7d8aa3',.45):S.acc;c.fill();
        c.save();screen();c.clip();
        c.fillStyle='rgba(255,255,255,.28)';path(c,[[-200,-748],[30,-748],[-200,-300]]);c.fill();
        c.fillStyle=low?'#5c6880':'#5fb7dc';c.fillRect(-200,-132,400,110);c.restore();
        S.tint(screen);screen();fillStroke(c,null,12);
        box(c,-52,-742,104,30,15,INK,4);
        for(let i=0;i<4;i++)line(c,-170+i*16,-706,-170+i*16,-712-i*9,10);
        box(c,92,-742,72,34,8,'#fffdf6',9);box(c,165,-732,9,14,3,INK,4);
        const full=max(.10,level);
        if(!low||sin(S.t*7)>-.35){c.fillStyle=low?'#e8313a':'#39b35c';c.fillRect(98,-736,60*full,22)}
        for(const [i,col] of ['#e8574c','#f2c23c','#49b86b','#8b62d9'].entries())box(c,-172+i*90,-112,72,72,20,col,10);
        if(S.o.crack){trace(c,[[200,-600],[120,-560],[140,-500],[60,-470]]);c.lineWidth=9;c.strokeStyle='#fff';c.stroke();line(c,120,-560,70,-610,7,'#fff');line(c,140,-500,196,-450,7,'#fff')}
      },
      over(c,S){
        if(clamp(S.o.battery??.62)<=.15){
          // A flat battery the audience can read from the back row.
          const u=.94+.06*sin(S.t*7);c.save();c.translate(150,-850);c.scale(u,u);c.rotate(.06);
          box(c,-88,-52,162,96,20,'#fffdf6',15);box(c,76,-26,20,44,6,INK,6);box(c,-70,-34,30,60,6,'#e8313a',8);c.restore();
        }}},

    buzdolabi:{name:'Yargılayan buzdolabı',color:'#eef4f6',accent:'#ef6a4e',leg:.13,w:262,h:880,face:[-14,-596,1.40],sh:[258,-330],hip:[140,-12],
      limb:'#5b6574',shoe:'#4a5a78',hatAt:[0,-880,1.35],
      body(c,S){
        const open=clamp(S.o.door??clamp((S.q('open')-58)/36)),p=()=>rrect(c,-262,-880,524,880,58);
        solid(c,p,S.col,{deep:44,box:[-262,-880,524,880],art(){c.fillStyle='#59636f';c.fillRect(-280,-34,600,60);c.fillStyle='rgba(255,255,255,.75)';path(c,[[-262,-880],[-120,-880],[-262,-610]]);c.fill()}});
        S.tint(()=>rrect(c,-262,-880,524,534,58));
        if(open>.02){
          // Lit shelves behind the lower door.
          c.save();p();c.clip();c.fillStyle='#fff1a8';c.fillRect(-250,-334,512,300);line(c,-250,-190,262,-190,12,'#9db4bf');
          box(c,70,-268,58,74,10,'#e94f4f',10);box(c,84,-298,30,34,6,'#fffdf6',9);oval(c,190,-222,34,30,'#5fbf5a',10);box(c,60,-104,86,64,8,'#f2b33d',10);box(c,170,-140,48,100,12,'#7cc8ec',10);c.restore();
        }
        c.save();c.translate(-262,0);c.scale(1-.42*open,1);
        rrect(c,5,-342,514,306,14);fillStroke(c,blend(S.col,'#b9c8d2',.35),13);
        box(c,440,-300,30,170,14,'#8d9aa8',12);
        // Magnets, a shopping list and a child's portrait of the fridge.
        c.save();c.translate(130,-200);c.rotate(-.09);box(c,-58,-74,116,136,3,'#fff3a6',10);for(const y of [-34,-10,14])line(c,-36,y,36-(y>0?26:0),y,7,'#7a6a48');c.restore();oval(c,132,-272,18,18,S.acc,9);
        c.save();c.translate(300,-168);c.rotate(.1);box(c,-54,-56,108,104,3,'#fffdf6',10);oval(c,0,-4,24,24,'#ffd84e',8);line(c,-9,-10,-9,-8,8);line(c,9,-10,9,-8,8);line(c,-9,6,9,6,6);c.restore();oval(c,302,-226,16,16,'#3fa0d8',9);
        c.restore();
        line(c,-256,-346,256,-346,14);box(c,186,-468,30,96,14,'#8d9aa8',12);
      }},

    calarSaat:{name:'Sinir küpü çalar saat',color:'#e4473f',accent:'#ffd257',leg:.165,w:322,h:700,face:[0,-338,1.42],sh:[316,-300],hip:[150,-50],
      limb:'#4c3a44',shoe:'#4c3a44',hatAt:[0,-690,1.0],hull:[[-230,-560],[230,-560],[-322,-330],[322,-330],[-200,-70],[200,-70],[0,0]],
      body(c,S){
        const a=alarm(S),ring=a>.45,j=ring?sin(S.t*70):0;
        for(const s of [-1,1]){line(c,s*150,-60,s*196,10,54);line(c,s*150,-60,s*196,10,24,dark(S.col,.3))}
        // Bells and hammer. They only ring when the clock is upset.
        line(c,0,-640,0,-560,34);
        c.save();c.translate(0,-630);c.rotate(.5*j);line(c,0,0,0,-86,30);line(c,0,0,0,-86,10,'#c3cad2');oval(c,0,-92,34,26,'#c3cad2',14);c.restore();
        for(const s of [-1,1]){
          c.save();c.translate(s*176+6*j,-606);c.rotate(s*.50);
          shape(c,[[-122,18],[-122,-128,122,-128,122,18]],S.acc,LW);line(c,-122,18,122,18,30);line(c,-114,18,114,18,10,light(S.acc,.4));glint(c,-46,-56,26,13,-.7);oval(c,0,-98,17,17,dark(S.acc,.2),11);c.restore();
          if(ring)for(const k of [0,1]){c.beginPath();c.arc(s*236,-676,130+k*42,s>0?-.85:PI+.15,s>0?-.15:PI+.85);c.lineWidth=15;c.strokeStyle=INK;c.stroke()}
        }
        const p=()=>circle(c,0,-320,320);
        solid(c,p,S.col,{deep:0,box:[-320,-640,640,640]});
        const dial=()=>circle(c,0,-320,262);dial();c.fillStyle='#fff9e8';c.fill();S.tint(dial);dial();fillStroke(c,null,14);
        for(let i=0;i<12;i++){const u=i*PI/6,r=i%3?238:228;line(c,r*sin(u),-320-r*cos(u),248*sin(u),-320-248*cos(u),i%3?10:18)}
      },
      over(c,S){
        // Twenty past eight: the hands double as a moustache.
        const [x,y]=S.at(0,43),j=alarm(S)>.45?.09*sin(S.t*50):0;
        for(const [rot,len,w] of [[-1.95-j,92,23],[1.95+j,74,28]]){line(c,x,y,x+len*sin(rot),y-len*cos(rot),w)}
        oval(c,x,y,17,17,S.col,9);
      }},

    corap:{name:'Eşini arayan çorap',color:'#f4b53c',accent:'#2f8f86',leg:.175,w:182,h:800,face:[-16,-478,1.18],sh:[176,-285],hip:[86,-14],hipX:[-70,130],
      limb:'#f4b53c',shoe:'#2f8f86',hatAt:[0,-800,1.0],soft:1,hull:[[-190,-790],[190,-790],[-190,-20],[300,-20],[300,-170]],
      body(c,S){
        const f=26*S.sway;
        const p=()=>{trace(c,[[-176+f,-730],[-172,-270],[-226,-150,-196,0,-60,0],[214,0],[336,0,348,-186,236,-206],[186,-216,172,-250,176,-300],[180+f,-730]]);c.closePath()};
        solid(c,p,S.col,{deep:0,box:[-190,-730,390,730],art(){
          c.fillStyle=S.acc;circle(c,-172,-66,132);c.fill();circle(c,300,-84,112);c.fill();
          c.fillStyle='#fffaf0';c.fillRect(-300,-272,640,34);c.fillStyle='#e2574c';c.fillRect(-300,-232,640,24);
          c.fillStyle='rgba(120,60,0,.16)';for(let x=-150;x<190;x+=44)c.fillRect(x,-740,9,470)}});
        S.tint(p);
        // The hole that explains why its partner left.
        oval(c,270,-96,42,34,'#f3c9ac',12,.3);c.beginPath();c.arc(282,-100,17,-.9,1.2);c.lineWidth=8;c.strokeStyle='#b5775c';c.stroke();
        for(const [x,y,u,v] of [[218,-140,232,-118],[322,-138,304,-120],[226,-56,238,-72]])line(c,x,y,u,v,8,'#fffaf0');
        c.save();c.translate(f,0);rrect(c,-202,-808,404,112,38);fillStroke(c,S.acc,LW);
        for(let x=-156;x<=160;x+=52)line(c,x,-786,x,-718,11,dark(S.acc,.32));c.restore();
        c.save();c.translate(-112,-118);c.rotate(-.12);box(c,-44,-40,88,80,8,'#7fb2e8',10);for(const [x,y,u,v] of [[-54,-20,-34,-20],[-54,14,-34,14],[34,-18,54,-18],[34,16,54,16],[-12,-50,-12,-30],[16,-50,16,-30]])line(c,x,y,u,v,7,'#fffaf0');c.restore();
      }},

    tostMakinesi:{name:'Patlamaya hazır tost makinesi',color:'#7fcfc0',accent:'#f4f7f8',leg:.215,w:290,h:480,face:[-10,-262,1.38],sh:[286,-190],hip:[150,-16],
      limb:'#4f5f6a',shoe:'#e2574c',hatAt:[0,-520,1.2],browTop:-150,
      back(c,S){const k=S.sway;wire(c,[[-240,-70],[-350,40,-420,60,-410,-70],[-400,-160,-388+20*k,-170,-396+40*k,-236]],'#4a4652',20);plug(c,-396+40*k,-244,-.08+.5*k,'#4a4652')},
      body(c,S){
        // Toast shoots up with the eyebrows.
        const pop=clamp(max((S.q('up')-20)/26,S.q('open')/95,S.q('bounce'))),y=-505-92*pop-(pop>.3?12*abs(sin(S.t*13)):0);
        for(const [x,r] of [[-112,-.05-.12*pop],[96,.05+.14*pop]]){
          c.save();c.translate(x,y);c.rotate(r);
          shape(c,[[-84,150],[-84,-26],[-122,-92,-58,-100],[58,-100],[122,-92,84,-26],[84,150]],'#c98238',15);
          shape(c,[[-60,150],[-60,-22],[-84,-70,-44,-74],[44,-74],[84,-70,60,-22],[60,150]],'#f7d695',0);c.restore();
        }
        box(c,268,-300+60*pop*0,54,40,10,INK,10);
        const lever=-120-190*pop;box(c,276,-336,34,250,14,dark(S.col,.4),13);box(c,262,lever-24,74,48,16,'#e2574c',13);
        const p=()=>trace(c,[[-290,-90],[-290,-300],[-290,-480,-130,-480],[130,-480],[290,-480,290,-300],[290,-90],[290,-20,220,-20],[-220,-20],[-290,-20,-290,-90]]);
        solid(c,p,S.col,{deep:0,box:[-290,-480,580,480],art(){c.fillStyle=light(S.col,.55);ellipse(c,-150,-440,120,34,-.25);c.fill()}});
        box(c,-200,-498,400,34,17,'#3a3844',13);
        const face=()=>rrect(c,-238,-428,452,356,96);face();c.fillStyle=S.acc;c.fill();S.tint(face);face();fillStroke(c,null,12);
        box(c,-262,-44,524,44,18,'#4a4652',14);
      },
      over(c,S){steam(c,-60,-600,S.t,S.q('flush'),-1)}},

    kumanda:{name:'Kayıp kumanda',color:'#4a5064',accent:'#dfe5ef',leg:.165,w:190,h:830,face:[-30,-500,1.14],sh:[184,-255],hip:[84,-14],
      limb:'#5b6279',shoe:'#8b62d9',hatAt:[0,-830,1.0],
      body(c,S){
        const on=alarm(S)>.4||sin(S.t*2.1)>.5;
        shape(c,[[-62,-812],[-62,-884,62,-884,62,-812]],on?'#ff6b5e':'#8c3b45',14);
        if(on)for(const u of [-.75,0,.75])line(c,112*sin(u),-822-100*cos(u),152*sin(u),-822-140*cos(u),14,'#e8313a');
        const p=()=>trace(c,[[-190,-740],[-190,-830,-90,-830],[90,-830],[190,-830,190,-740],[164,-60],[160,0,90,0],[-90,0],[-160,0,-164,-60],[-190,-740]]);
        solid(c,p,S.col,{deep:26,box:[-190,-830,380,830]});
        const face=()=>rrect(c,-164,-700,328,384,96);face();c.fillStyle=S.acc;c.fill();S.tint(face);face();fillStroke(c,null,12);
        oval(c,-98,-762,30,30,'#e8313a',12);line(c,-98,-776,-98,-762,8,'#fff');
        box(c,20,-780,114,36,14,'#6c748c',10);
        const cols=['#e8574c','#49b86b','#f2c23c','#7a839c','#7a839c','#7a839c','#7a839c','#7a839c','#7a839c'];
        for(let i=0;i<9;i++)box(c,-122+(i%3)*90,-282+Math.floor(i/3)*82,64,52,20,cols[i],11);
        box(c,-62,-40,124,20,8,'#6c748c',7);
      }},

    televizyon:{name:'Eski kafalı televizyon',color:'#b06a3b',accent:'#a9e6df',leg:.185,w:306,h:540,face:[-58,-292,1.36],sh:[302,-200],hip:[160,-16],
      limb:'#5a4038',shoe:'#5a4038',hatAt:[0,-560,1.2],
      body(c,S){
        const k=S.sway,noise=clamp(S.o.static??max(S.q('spiral'),S.q('sick')*.6));
        for(const [x,y] of [[-196+50*k,-800],[150+50*k,-822]]){line(c,-10,-540,x,y,27);line(c,-10,-540,x,y,10,'#c3cad2');oval(c,x,y,22,22,'#e2574c',12)}
        shape(c,[[-100,-530],[-96,-606,76,-606,80,-530]],dark(S.col,.35),15);
        const p=()=>rrect(c,-306,-540,612,540,78);
        solid(c,p,S.col,{deep:0,box:[-306,-540,612,540],shade:.2,art(){for(const y of [-505,-30])trace(c,[[-300,y],[-100,y+14,100,y-14,300,y]]),c.lineWidth=8,c.strokeStyle=dark(S.col,.3),c.stroke()}});
        const screen=()=>trace(c,[[-266,-270],[-272,-488,-210,-494],[-58,-508,94,-494],[156,-488,150,-270],[156,-64,94,-58],[-58,-44,-210,-58],[-272,-64,-266,-270]]);
        screen();c.fillStyle=S.acc;c.fill();c.save();screen();c.clip();
        c.fillStyle='rgba(255,255,255,.4)';path(c,[[-270,-500],[-120,-500],[-270,-300]]);c.fill();
        c.fillStyle='rgba(20,60,80,.10)';for(let y=-500;y<-50;y+=26)c.fillRect(-280,y,440,10);
        if(noise>.05){const r=rng(7+Math.floor(S.t*15)*13);r();for(let i=0;i<90*noise;i++){c.fillStyle=i%2?'#ffffff':'#4b5563';c.fillRect(-270+r()*420,-500+r()*440,16+r()*30,11)}}
        c.restore();S.tint(screen);screen();fillStroke(c,null,LW);
        for(const [y,r] of [[-436,.6],[-326,-.7]]){oval(c,226,y,39,39,'#f1ddb4',14);line(c,226,y,226+27*sin(r),y-27*cos(r),12)}
        for(let i=0;i<5;i++)line(c,190,-226+i*32,262,-226+i*32,13);
      }},

    bavul:{name:'Gitmeye hazır bavul',color:'#c4783f',accent:'#f0cf8e',leg:.205,w:290,h:520,face:[0,-272,1.40],sh:[286,-205],hip:[156,-16],
      limb:'#5a3a2c',shoe:'#5a3a2c',hatAt:[0,-620,1.1],
      body(c,S){
        const k=S.sway;
        trace(c,[[-104,-510],[-112,-640,-80,-640],[80,-640],[112,-640,104,-510]]);c.lineWidth=66;c.strokeStyle=INK;c.lineCap='butt';c.lineJoin='round';c.stroke();c.lineWidth=34;c.strokeStyle='#6b4030';c.stroke();
        // Packed in a hurry: a sleeve is still outside.
        shape(c,[[236,-440],[330,-430,372+30*k,-330],[380+34*k,-292],[326+34*k,-280],[300,-350,236,-360]],'#7fb2e8',15);line(c,318+34*k,-316,372+34*k,-328,10,'#fff');
        const p=()=>rrect(c,-290,-520,580,520,66);
        solid(c,p,S.col,{deep:0,box:[-290,-520,580,520],art(){
          c.save();rrect(c,-262,-492,524,464,46);c.setLineDash([26,18]);c.lineWidth=7;c.strokeStyle=light(S.col,.5);c.stroke();c.restore()}});
        S.tint(p);
        for(const [x,y] of [[-1,-1],[1,-1],[-1,1],[1,1]]){c.save();p();c.clip();circle(c,x*290,-260+y*260,88);fillStroke(c,S.acc,13);c.restore()}
        p();fillStroke(c,null,LW);
        for(const s of [-1,1]){box(c,s*128-36,-548,72,56,10,'#f2c23c',13);oval(c,s*128,-518,8,8,INK,3)}
        c.save();c.translate(-172,-66);c.rotate(-.14);oval(c,0,0,52,40,'#8fdcf7',10);c.save();ellipse(c,0,0,46,34);c.clip();c.fillStyle='#ffd84e';circle(c,16,-10,13);c.fill();c.fillStyle='#49b86b';c.fillRect(-60,12,120,40);c.restore();c.restore();
        c.save();c.translate(178,-62);c.rotate(.16);box(c,-50,-30,100,60,8,'#e2574c',10);star5(c,0,0,18,0,'#fff4c8');c.restore();
      }},

    terlik:{name:'Yorgun sol terlik',color:'#f3d59a',accent:'#d8453d',leg:.165,w:214,h:880,face:[-12,-318,1.22],sh:[166,-215],hip:[78,-14],
      limb:'#2f6f9f',shoe:'#d8453d',hatAt:[0,-860,1.05],soft:.5,armW:190,hull:[[-150,-850],[150,-850],[-215,-640],[215,-640],[-120,0],[120,0]],
      body(c,S){
        // Upright flip-flop, toes up. The left foot is worn into the sole.
        const sole=()=>{trace(c,[[-28,-880],[150,-884,222,-760,214,-620],[204,-500,164,-420,170,-270],[176,-90,110,0,4,0],[-110,0,-176,-90,-172,-270],[-166,-420,-214,-500,-218,-640],[-222,-790,-150,-878,-28,-880]]);c.closePath()};
        c.save();c.translate(30,6);sole();fillStroke(c,'#2f6f9f',LW);c.restore();
        solid(c,sole,'#2f6f9f',{deep:0,box:[-218,-880,436,880]});
        const bed=()=>{c.save();c.translate(-3,-24);c.scale(.89,.945);sole();c.restore()};
        bed();c.fillStyle=S.col;c.fill();c.save();bed();c.clip();
        c.fillStyle='rgba(120,70,20,.13)';for(let y=-860;y<0;y+=38)c.fillRect(-230,y,460,9);
        c.fillStyle=dark(S.col,.30);
        for(const [x,y,u,v,q] of [[104,-762,44,54,.25],[22,-800,29,38,.05],[-44,-790,26,34,-.1],[-98,-758,23,30,-.25],[-140,-712,20,26,-.4]]){ellipse(c,x,y,u,v,q);c.fill()}
        ellipse(c,0,-618,150,74,.06);c.fill();c.restore();
        S.tint(bed);bed();fillStroke(c,null,11);
        // Thong strap: the one part nobody mistakes.
        const strap=[[-186,-470],[-150,-610,-30,-650,58,-712],[70,-640,150,-590,186,-470]];
        for(const [w,col] of [[78,INK],[46,S.acc]]){trace(c,strap);c.lineWidth=w;c.strokeStyle=col;c.lineCap='round';c.lineJoin='round';c.stroke()}
        trace(c,[[-168,-500],[-132,-608,-30,-652,44,-702]]);c.lineWidth=9;c.strokeStyle=light(S.acc,.5);c.stroke();
        oval(c,58,-722,34,30,S.acc,14);
        c.save();c.translate(124,-52);c.rotate(-.35);box(c,-34,-30,68,60,8,'#7fb2e8',10);for(const [x,y,u,v] of [[-44,-10,-26,-10],[-44,14,-26,14],[26,-10,44,-10],[26,14,44,14]])line(c,x,y,u,v,7,'#fffaf0');c.restore();
      }},

    supurge:{name:'Suçunu saklayan süpürge',color:'#62aee8',accent:'#ffc63a',leg:.175,w:292,h:470,face:[0,-250,1.38],sh:[270,-265],hip:[126,-10],
      limb:'#54606e',shoe:'#3a3844',hatAt:[0,-500,1.1],hull:[[-200,-470],[200,-470],[-300,-100],[300,-100],[-200,0],[200,0]],
      back(c,S){
        const k=S.sway,p=[[30,-440],[20,-690,-230,-730,-330+20*k,-540],[-410+20*k,-380,-394,-180,-388,60]];
        for(const [w,col] of [[88,INK],[56,'#8c97a6']]){trace(c,p);c.lineWidth=w;c.strokeStyle=col;c.lineCap='butt';c.stroke()}
        trace(c,p);c.setLineDash([10,24]);c.lineWidth=56;c.strokeStyle='#5d6877';c.stroke();c.setLineDash([]);
        box(c,-426,20,76,76,10,'#3a3844',14);
        shape(c,[[-486,158],[-450,84],[-326,84],[-272,158]],S.acc,LW);line(c,-474,160,-284,160,14);
      },
      body(c,S){
        const puffed=clamp(S.o.full??0)*36;
        const p=()=>trace(c,[[-280,-110],[-300-puffed,-330,-190,-470,0,-470],[190,-470,300+puffed,-330,280,-110],[280,-24,200,-24],[-200,-24],[-280,-24,-280,-110]]);
        box(c,-44,-506,172,66,24,'#3a3844',15);
        solid(c,p,S.col,{deep:0,box:[-290,-470,580,460],art(){c.fillStyle=S.acc;c.fillRect(-320,-92,640,30);c.fillStyle=light(S.col,.5);ellipse(c,-170,-372,56,26,-.85);c.fill()}});
        S.tint(p);
        for(const s of [-1,1]){oval(c,s*238,-62,86,86,'#3a3844',LW);oval(c,s*238,-62,44,44,S.acc,12);oval(c,s*238,-62,10,10,INK,3)}
        for(let i=0;i<3;i++)line(c,-50+i*50,-40,-24+i*50,-40,11,INK);
      }},

    lamba:{name:'Alıngan lamba',color:'#ffdf7a',accent:'#a65a3a',leg:.135,w:250,h:830,face:[0,-590,1.26],sh:[46,-300],hip:[92,-16],
      limb:'#7d4632',shoe:'#7d4632',hatAt:[0,-825,1.0],armW:150,hull:[[-150,-820],[150,-820],[-275,-390],[275,-390],[-170,0],[170,0]],
      body(c,S){
        const lit=clamp(S.o.lit??1-1.35*max(S.q('gloom')*.8,S.q('doze')*.75,S.q('lidLow')*0,S.expired)),flick=S.q('tremble')>.5&&sin(S.t*37)>.55?0:lit,k=S.sway;
        if(flick>.5)for(const u of [-.95,-.5,.5,.95])line(c,190*sin(u)*1.25,-330+20*cos(u),320*sin(u)*1.12,-330+150*cos(u),20,'#ffcf3a');
        oval(c,0,-372,78,56,flick>.5?'#fffbe0':'#c9d0dc',14);
        line(c,0,-340,0,-70,64);line(c,0,-340,0,-70,32,S.acc);oval(c,0,-236,58,44,S.acc,15);oval(c,-16,-248,14,9,light(S.acc,.5),0);
        shape(c,[[-176,-6],[-170,-88,0,-92],[170,-88,176,-6]],S.acc,LW);
        line(c,176,-400,176+36*k,-270,10);oval(c,176+38*k,-254,18,22,'#f2c23c',11);
        const col=blend('#93a0bd',S.col,flick),p=()=>trace(c,[[-150,-818],[0,-836,150,-818],[272,-400],[0,-360,-272,-400],[-150,-818]]);
        solid(c,p,col,{deep:0,box:[-272,-830,544,440],art(){c.fillStyle='rgba(255,255,255,.35)';path(c,[[-110,-840],[-40,-840],[-130,-360],[-260,-360]]);c.fill()}});
        S.tint(p);
        trace(c,[[-266,-416],[0,-376,266,-416]]);c.lineWidth=14;c.strokeStyle=dark(col,.35);c.stroke();
      }},

    caydanlik:{name:'Kaynayan çaydanlık',color:'#cfd9e2',accent:'#3a3844',leg:.165,w:270,h:760,face:[0,-226,1.36],sh:[262,-150],hip:[130,-14],
      limb:'#4a4652',shoe:'#d8453d',hatAt:[0,-690,.8],browTop:-138,hull:[[-150,-690],[150,-690],[-280,-300],[280,-300],[-240,0],[240,0]],
      back(c,S){
        // Handles on the back, spouts to the front.
        wire(c,[[-240,-330],[-420,-370,-420,-110,-250,-120]],S.acc,34);
        wire(c,[[-140,-610],[-262,-640,-268,-470,-150,-490]],S.acc,24);
        shape(c,[[226,-190],[330,-190,330,-300,372,-388],[312,-404],[270,-330,270,-300,214,-300]],S.col,LW);
        shape(c,[[130,-520],[204,-530,204,-590,230,-640],[184,-650],[160,-610,160,-600,124,-590]],S.col,15);
      },
      body(c,S){
        const boil=max(S.q('flush'),S.q('bounce')*.4),hop=boil>.25?16*boil*abs(sin(S.t*19)):0;
        // Small brewing pot on top; its lid rattles when the water boils.
        c.save();c.translate(0,-hop*1.5);c.rotate(hop*.004*sin(S.t*9));oval(c,0,-722,25,25,'#d8453d',13);shape(c,[[-104,-664],[-90,-712,90,-712,104,-664]],S.col,15);c.restore();
        const q=()=>trace(c,[[-112,-662],[112,-662],[186,-610,180,-470,120,-432],[-120,-432],[-180,-470,-186,-610,-112,-662]]);
        solid(c,q,S.col,{deep:0,box:[-170,-662,340,230]});glint(c,-94,-588,16,38,.25);
        const p=()=>trace(c,[[-170,-440],[170,-440],[306,-360,300,-70,212,0],[-212,0],[-300,-70,-306,-360,-170,-440]]);
        solid(c,p,S.col,{deep:0,box:[-285,-440,570,440],shade:.24});S.tint(p);
        glint(c,-222,-262,15,52,.12);box(c,-190,-462,380,40,18,dark(S.col,.16),14);
      },
      over(c,S){const a=max(S.q('flush'),S.q('up')>30?.7:0,S.q('open')>60?.6:0);steam(c,372,-402,S.t,a,1);if(a>.5)steam(c,216,-650,S.t+.4,a*.7,1)}}
  };
  const alias={charger:'sarjAleti',cable:'sarjAleti',kablo:'sarjAleti',eskiKablo:'sarjAleti',newCable:'yeniKablo',phone:'telefon',fridge:'buzdolabi',
    clock:'calarSaat',alarmClock:'calarSaat',saat:'calarSaat',sock:'corap',toaster:'tostMakinesi',remote:'kumanda',tv:'televizyon',suitcase:'bavul',
    slipper:'terlik',vacuum:'supurge',lamp:'lamba',kettle:'caydanlik',teapot:'caydanlik'};
  const names=Object.freeze(Object.keys(defs));
  const resolve=n=>typeof n!=='string'?null:Object.hasOwn(defs,n)?n:Object.hasOwn(alias,n)?alias[n]:null;
  const has=n=>resolve(n)!=null;
  const wants=o=>has(o?.character);
  const sizes={child:.68,cocuk:.68,short:.84,kisa:.84,tall:1.14,uzun:1.14};
  // Same rest angles as views.js. Null keeps the original front drawing.
  function seen(o){
    if(typeof StickViews==='undefined'||!StickViews.wants(o))return null;
    const V=StickViews.at(o);return V.front?null:V;
  }
  const modeOf=a=>a<50?'front':a<124?'side':'back';

  // ------------------------------------------------------------------- rig
  const turn=([x,y],r)=>[x*cos(r)-y*sin(r),x*sin(r)+y*cos(r)];
  // Rubber hose: one bow from root to end. Slack becomes the bend; a limb
  // that must reach further simply stretches, so no contact is ever missed.
  function hose(root,end,length,side){
    const dx=end[0]-root[0],dy=end[1]-root[1],d=max(1e-6,hypot(dx,dy));
    const bow=.62*sqrt(max(0,length*length-d*d))*side;
    return [(root[0]+end[0])/2-dy/d*bow,(root[1]+end[1])/2+dx/d*bow];
  }
  const bendOf=(l)=>((l.end[0]-l.root[0])*(l.joint[1]-l.root[1])-(l.end[1]-l.root[1])*(l.joint[0]-l.root[0]))<0?-1:1;
  function limb(c,l,col,w=.026){
    for(const [width,color] of [[w+.024,INK],[w,col]]){
      c.beginPath();c.moveTo(...l.root);c.quadraticCurveTo(...l.bow,...l.end);c.lineWidth=width;c.strokeStyle=color;c.lineCap='round';c.stroke();
    }
  }
  function boot(c,l,col,k){
    // The sole line runs through the motion's own toe and heel contacts.
    const f=(l.facing??1)<0?-1:1;
    c.save();c.translate(...l.end);c.rotate(l.angle??0);c.scale(.001*f,.001);c.translate(0,20);c.scale(k,k);
    shape(c,[[-40,0],[-48,-62,-6,-64],[24,-66,28,-46],[78,-42,74,0]],col,15);
    line(c,-36,-3,70,-3,11,'#fffaf0');line(c,-42,3,76,3,9);c.restore();
  }
  // Everything `draw` needs, in the actor's hip frame (1 = 1000 units).
  function rig(o,motion){
    const key=resolve(o.character),d=defs[key],t=o.time??o.t??0,V=seen(o),look=turned[key]??{};
    const size=(Number.isFinite(o.size)?clamp(o.size,.35,1.6):1)*(Array.isArray(o.build)?o.build:[o.build]).reduce((k,b)=>k*(sizes[b]??1),1);
    const f=talking(StickWardrobe.faceOf(o),o,t),q=n=>f.acting?.[E().at[n]]??0;
    if(V)f.blink=max(f.blink??0,V.blink);
    const R=StickWardrobe.rig({...o,character:undefined,build:undefined,outfit:undefined},motion),{h,lean}=R,C=cos(lean),D=sin(lean);
    const height=([u,v])=>D*u+C*(v+.3)-h,lie=motion?.lie??0,gag=clamp(o.physics?.pose?.gagWeight??0);
    const idle=E().head(f,t),tilt=(o.headTilt??(motion?-.75*lean:0)),hs=motion?.headScale??[1,1],shift=motion?.headShift??[0,0];
    const lift=k=>max(0,-height(R.legs[k].end)-.03);
    // Short legs waddle: the body rolls over the planted foot.
    const roll=clamp((lift('L')-lift('R'))*1.7,-.13,.13)*(1-.65*gag)*(1-lie);
    const breath=.010*sin(t*2.74),squash=1+1.15*((motion?.stretch??1)-1)+.55*(hs[1]-1)+.0005*q('open')+breath;
    const sy=clamp(squash,.6,1.45)*size;
    const sx=(1/sqrt(clamp(squash,.6,1.45))+.45*(hs[0]-1))*size;
    const rot=.45*tilt+roll+.8*idle.tilt,shear=(.16+.36*(d.soft??0))*(tilt+1.2*idle.tilt)+(d.soft??0)*.05*sin(t*1.9);
    const base=[.35*shift[0]/1000+idle.x,-.3+(.326-d.leg*size)+.25*shift[1]/1000+idle.y];
    // Step back from a held prop so a wide body never hides it.
    const grab=o.contact?clamp(o.contact.R):0;base[0]-=grab*(1-lie)*max(0,(d.armW??d.w)*size/1000-.105)*.95;
    const raw=([x,y])=>{const p=turn([sx*x/1000-shear*sy*y/1000,sy*y/1000],rot);return [base[0]+p[0],base[1]+p[1]]};
    // Rest on the floor when crouching or lying instead of sinking into it.
    const hull=d.hull??[[-d.w+26,-d.h+20],[d.w-26,-d.h+20],[-d.w+20,-8],[d.w-20,-8]];
    const sink=max(...hull.map(p=>height(raw(p))))+.012,up=sink>0?sink:0;
    base[0]-=up*D;base[1]-=up*C;
    const map=raw,legs={},arms={},hold={L:0,R:0},pinch=V?lerp(1,.40,V.q):1,back=!!V&&V.b>90;
    for(const k of ['L','R']){
      const s=k==='L'?-1:1,l=R.legs[k],hx=d.hipX?d.hipX[s<0?0:1]:s*d.hip[0],root=map([hx*pinch,d.hip[1]]);
      const length=max(.10,(d.leg*size-.02)*1.10);
      // Planted soles stay. Profile shoes point forward; from behind they turn round.
      let facing=l.facing??1,angle=l.angle??0;
      if(V){
        if(back){facing=-facing;angle=-angle}
        else if(V.q>.35)facing=1;
      }
      legs[k]={...l,root,facing,angle,bow:hose(root,l.end,length,-bendOf(l)*(facing<0?-1:1))};
      hold[k]=o.contact?.[k]??(motion?(o.gait?(o.hands?.[k]?1:0):['sceneActor','conversation'].includes(o.sequence)?0:1):o.arms?.[k]?.ik?1:0);
    }
    const faceAt=V&&V.h>=50&&V.h<124?(look.face??[d.face[0]+d.w*.22,d.face[1],d.face[2]*1.02]):d.face;
    const skull=[shift[0]/1000,-.3-.32*(motion?.stretch??1)-.145+shift[1]/1000],half=(d.armW??d.w)*sx/1000,near=.104;
    for(const k of ['L','R']){
      const s=k==='L'?-1:1,a=R.arms[k],root=map([s*d.sh[0]*pinch,d.sh[1]]);
      // Keep every gesture outside the wider body: a hand in front of the
      // human chest stays in front, a hand beside it stays beside it.
      const x=a.end[0],wide=x+(half-near)*x/hypot(x,.17)*1.12;
      const ry=a.end[1]-a.root[1],layer=motion?.layers?.[k],clip=o.physics?.pose?.gag,front=clip?(clip==='beg'||clip==='tiptoeSneak'||layer==='body'?gag:0):layer?1:0;
      // Arms that swing past the middle fold back to their own side unless
      // the clip asks for them in front of the body.
      const own=s*wide<0?lerp(-.9*wide,wide,front):wide,down=smooth((ry-.08)/.12)*(1-gag)*(1-lie);
      const aside=s*(half+.045)+.75*(x-s*.09-(s<0?-.03:-.05));
      let free=[base[0]+lerp(own,aside,down)+s*.018,root[1]+ry*(ry<0?1.08:.80)*lerp(1,size,.7)];
      // In profile a free hand stays near the thin body, not out at the old width.
      if(V)free[0]=lerp(free[0],base[0]+s*(half+.03)+.04,V.q*.72);
      // Hands that touch the head touch the face of the object.
      const p=turn([a.end[0]-skull[0],a.end[1]-skull[1]],-tilt),e=[p[0]/hs[0],p[1]/hs[1]],w=smooth((.36-hypot(...e))/.10);
      if(w>0){const [fx,fy,fs]=faceAt;if(o.physics?.pose?.gag==='facepalm'&&s>0){e[0]=lerp(e[0],.075,gag);e[1]=lerp(e[1],.012,gag)}
        const g=map([fx+e[0]*1000*fs*1.06,fy+e[1]*1000*fs]);free=[lerp(free[0],g[0],w),lerp(free[1],g[1],w)]}
      if(clip==='laughFall'){const g=map([s*56,-64]);free=[lerp(free[0],g[0],gag),lerp(free[1],g[1],gag)]}
      const low=height(free)+.045;if(low>0)free=[free[0]-low*D,free[1]-low*C];
      // Hands that meet on the far side start from the chest, not the edge.
      const cross=front*smooth((-s*(free[0]-base[0])/half+.15)/1.5);
      if(cross>0){const p=map([lerp(s*d.sh[0],-s*d.sh[0]*.55,cross),lerp(d.sh[1],max(d.sh[1],-130),cross)]);root[0]=p[0];root[1]=p[1]}
      const u=clamp(hold[k]),end=[lerp(free[0],a.end[0],u),lerp(free[1],a.end[1],u)];
      arms[k]={...a,root,end,side:bendOf(a),length:.275*lerp(1,size,.7)*(motion?.armLength?.[k]??1)};
    }
    const bag=carried(o);
    if(bag){
      const k=bag.hand,s=k==='L'?-1:1,a=arms[k],swing=clamp((R.legs[k==='L'?'R':'L'].end[0]-R.legs[k].end[0])*.10,-.05,.05);
      // Arm hangs down with the load; a gag may fling it, never sink it.
      const rest=[a.root[0]+s*.075+swing,a.root[1]+.215*lerp(1,size,.7)],u=bag.mine?1-gag:0;
      a.end=[lerp(a.end[0],rest[0],u),lerp(a.end[1],rest[1],u)];
      const deep=height(a.end)+bag.drop;if(deep>0){a.end=[a.end[0]-deep*D,a.end[1]-deep*C]}
      a.side=lerp(a.side,-s*.4,u);bag.swing=clamp(-.6*lean+2.2*swing,-.5,.5)+.05*sin(t*2.3)+.35*gag*sin(t*13);
    }
    for(const k of ['L','R']){
      const a=arms[k];a.bow=hose(a.root,a.end,a.length,a.side);a.joint=a.bow;
      a.angle=(k==='L'?-1:1)*Math.atan2(a.end[0]-a.bow[0],a.end[1]-a.bow[1]);
    }
    const S={t,o,def:d,q,f,col:o.color??d.color,acc:o.accent??d.accent,expired:f.expired?1:0,
      sway:clamp(-1.1*(lean+rot*.6),-.9,.9)+.20*sin(t*2.35)+1.8*roll+.25*q('tremble')*sin(t*29)};
    return {key,def:d,size,S,f,h,lean,legs,arms,hold,bag,map,frame:{base,rot,shear,sx,sy},height,lie,V,look,faceAt};
  }
  // StickScene supplies syllables itself. `talk:true` flaps the mouth of a
  // still drawing; a number sets how loud.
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
    // One checked shirt tail trails behind the lid.
    shape(c,[[-128,70],[-176,84,-182,140],[-150,134],[-140,112,-124,110]],'#7fb2e8',12);
    const p=()=>rrect(c,-134,38,268,184,26);p();c.fillStyle=col;c.fill();c.save();p();c.clip();c.fillStyle='rgba(30,10,40,.16)';c.fillRect(56,30,100,220);
    for(const x of [-74,74]){c.fillStyle='#7a4a35';c.fillRect(x-14,30,28,220);line(c,x-14,30,x-14,230,8);line(c,x+14,30,x+14,230,8)}c.restore();p();fillStroke(c,null,16);
    for(const x of [-74,74])box(c,x-19,84,38,34,7,'#f2c23c',10);
    c.restore();
  }

  // ------------------------------------------------------------------ face
  // Profile: one eye, a brow and a mouth that still opens with speech.
  function profileFace(c,G){
    const {S,f,faceAt:F}=G,[fx,fy,fs]=F,q=S.q,skin=light(S.o.skin??G.def.plate??S.col,.35);
    c.save();c.translate(fx,fy);c.scale(fs,fs);
    const blink=clamp(f.blink??0),happy=q('happy'),shut=max(q('shut'),q('squeeze'),happy),open=clamp(q('open')/90);
    const lid=clamp(q('lid')+q('lidLow')*.6),rx=lerp(46,58,clamp(q('rx')/55)),ry=lerp(48,64,clamp(q('ry')/62))*(1-lid);
    const look=clamp((f.look?.[0]??0)+(q('gazeX')||0),-1,1),up=q('up');
    ellipse(c,18,62,34,18);c.fillStyle=`rgba(247,86,73,${.62*clamp(q('blush'))})`;c.fill();
    const ey=-8-up*.15+(f.look?.[1]??0)*6;
    if(f.expired){line(c,-18,ey-22,22,ey+22,14);line(c,-18,ey+22,22,ey-22,14)}
    else if(shut>.45||blink>.7){c.beginPath();c.moveTo(-28,ey+4);c.quadraticCurveTo(4,ey-18-10*happy,36,ey+2);c.lineWidth=13;c.strokeStyle=INK;c.lineCap='round';c.stroke()}
    else if(q('heart')>.5){c.save();c.translate(6,ey);c.scale(.9,.9);c.beginPath();c.moveTo(0,28);c.bezierCurveTo(-42,-2,-22,-40,0,-16);c.bezierCurveTo(22,-40,42,-2,0,28);c.closePath();fillStroke(c,'#ee3f58',10);c.restore()}
    else{
      ellipse(c,4,ey,rx*.72,max(8,ry*(1-blink)));c.fillStyle='#fff';c.fill();c.lineWidth=12;c.strokeStyle=INK;c.stroke();
      const px=4+look*14,py=ey+(f.look?.[1]??0)*8;ellipse(c,px,py,16,18);c.fillStyle=INK;c.fill();
      circle(c,px-5,py-6,5);c.fillStyle='#fff';c.fill();
    }
    const brow=q('angle'),by=ey-ry-18-up*.2;
    c.beginPath();c.moveTo(-26,by+8*brow);c.quadraticCurveTo(6,by-10-8*abs(brow),38,by+4-10*brow);c.lineWidth=12;c.strokeStyle=INK;c.stroke();
    const my=78+q('drop')*.35,mw=lerp(22,48,clamp(q('w')/76));
    if(open>.12){ellipse(c,28,my+10*open,mw*.7,10+28*open);fillStroke(c,'#5a2030',11);if(q('teeth')>.5){c.fillStyle='#fffaf0';c.fillRect(8,my-4,36,10)}}
    else{c.beginPath();c.moveTo(4,my);c.quadraticCurveTo(28,my+18*clamp(-q('drop')/30)-8*clamp(q('drop')/24),52,my-4*q('smirk'));c.lineWidth=12;c.strokeStyle=INK;c.lineCap='round';c.stroke()}
    if(q('stream')>.2){line(c,10,ey+20,6,ey+70,10,'#74cdf4')}
    if(q('sweat')>.3){ellipse(c,-36,-70,12,18);fillStroke(c,'#74cdf4',8)}
    c.restore();
  }
  function faceArt(c,G){
    const {S,f,def:d,V}=G;
    if(V&&V.h>=124)return;
    if(V&&V.h>=50)return profileFace(c,G);
    const [fx,fy,fs]=d.face,q=S.q;
    c.save();c.translate(fx,fy);c.scale(fs,fs);
    if(f.acting){
      const turnX=f.yaw==null?(f.look?.[0]??0)*28:52*f.yaw,skin=S.o.skin??d.plate??(d.accentFace?S.acc:S.col);
      for(const s of [-1,1]){
        ellipse(c,s*116+turnX*.5,57,38,21);c.fillStyle=`rgba(247,86,73,${.62*clamp(q('blush'))})`;c.fill();
        if(q('lines')>.05)for(let i=-1;i<2;i++){const x=s*118+turnX*.5+i*17;line(c,x+6,45,x-6,68,7,`rgba(196,40,46,${.9*q('lines')})`)}
      }
      c.scale(1000,1000);
      E().draw(c,0,0,f,S.t,{skin:light(skin,.35),under:false,browTop:d.browTop??-168});
    }else{c.scale(1000,1000);drawFace(c,0,0,.19,f,S.o,null)}
    c.restore();
  }
  // Anger, nausea and dread colour the whole body, not a round skull.
  function tinter(c,G){
    const {S,def:d}=G,[fx,fy,fs]=d.face,q=S.q;
    return path=>{
      const list=[['flush','232,44,36',-1,.86],['sick','104,168,58',1,.66],['gloom','62,70,150',-1,.58]].filter(([k])=>q(k)>.02);
      if(!list.length)return;
      c.save();path();c.clip();
      const a=fy-215*fs,b=fy+230*fs;
      for(const [k,col,dir,strong] of list){
        const v=clamp(q(k)),g=c.createLinearGradient(0,a,0,b);
        g.addColorStop(dir<0?0:1,`rgba(${col},${strong*v})`);g.addColorStop(dir<0?.8:.15,`rgba(${col},${(k==='gloom'?0:k==='flush'?.34:.12)*v})`);
        c.fillStyle=g;c.fillRect(-1000,-1400,2000,2800);
      }
      if(q('gloom')>.4)for(let i=0;i<5;i++)line(c,fx+(96+i*18)*fs,a+10,fx+(96+i*18)*fs,a+(74+i*13)*fs,8,`rgba(56,58,120,${.6*q('gloom')})`);
      c.restore();
    };
  }

  // ------------------------------------------------------------------ draw
  function draw(c,o,motion){
    const G=rig(o,motion),{def:d,S,arms,legs,lean,h,size,bag,frame,V,look}=G,s=o.s||400,flip=(o.flip||1)*(V?.heading??1);
    const far=col=>motion||V?dark(col,.22):col,limbCol=o.limb??d.limb,shoeCol=o.shoes??d.shoe,k=.98*lerp(1,size,.6);
    const layers=motion?.layers??{},bodyMode=V?modeOf(V.b):'front',behind=bodyMode==='back';
    S.tint=tinter(c,G);
    // Face-space point in body space, for art that rides on the features.
    S.at=(x,y)=>{const yaw=G.f.yaw??0,F=G.faceAt??d.face;return [F[0]+F[2]*(x+40*yaw),F[1]+F[2]*y]};
    c.save();
    try{
      c.translate(motion?motion.x:o.x,o.y);
      if(o.alpha!=null)c.globalAlpha=o.alpha;
      if(o.shadow!==false){
        c.save();c.scale(s,s);const w=(o.shadowScale||1)*size*(.10+.62*d.w/1000)*lerp(1,.72,V?.q??0);
        ellipse(c,0,0,w,w*.17);c.fillStyle='rgba(40,20,30,.22)';c.fill();c.restore();
      }
      c.beginPath();c.rect(-s*3,-s*4,s*6,s*4+max(2,s*.006));c.clip();
      if(motion){c.scale(s*flip,s);c.translate(0,-h);c.rotate(lean);c.translate(0,.3)}
      else{c.scale(s*flip,s*(o.squash||1));c.rotate((o.lean||0)*(V?.heading??1));c.translate(0,(o.bob||0)+.3-h)}
      const body=fn=>{
        c.save();c.translate(...frame.base);c.rotate(frame.rot);c.transform(1,0,-frame.shear,1,0,0);c.scale(frame.sx/1000,frame.sy/1000);fn();c.restore();
      };
      const arm=(key,side)=>{
        const a=arms[key];
        o.propBehind?.(c,key,a.end,a.angle,side);
        limb(c,a,key==='L'?far(limbCol):limbCol);
        o.prop?.(c,key,a.end,a.angle,side);
        if(bag?.hand===key){c.save();c.translate(...a.end);c.rotate(-lean);luggage(c,bag);c.restore()}
        const glove=o.gloves??'#fff5d9',held=bag?.hand===key;
        StickHands.on(c,{joint:a.bow??a.joint,end:a.end,side,side3:V?.q??0,back:behind,skin:motion&&key==='L'?dark(glove,.10):glove,size:lerp(1,size,.6),pose:o.handPose?.[key]},()=>{
          if(o.hand)o.hand(c,key,a.end,a.angle,side);
          else if(o.sequence&&motion)StickSequence.drawHand(c,{...motion,lean},key,a.end);
          else StickHands.at(c,a.end,0,held?{grip:1}:{});
        });
      };
      const hat=o.hat&&o.hat!=='none'?o.hat:null;
      const top=side=>{if(!hat)return;const [x,y,z]=d.hatAt;c.save();c.translate(x*(bodyMode==='side'?.55:1),y+128*z);c.scale(z*(bodyMode==='side'?.82:1),z);StickWardrobe.hatArt(c,hat,side,S.t);c.restore()};
      const paint=()=>{
        // Front art narrows through a turn; side and rear art are already thin.
        const squeeze=V&&bodyMode==='front'?lerp(1,look.thick??.55,V.q):1;
        if(squeeze!==1){c.save();c.scale(squeeze,1)}
        if(bodyMode==='side'&&look.side)look.side(c,S);
        else if(behind&&look.rear)look.rear(c,S);
        else d.body(c,S);
        faceArt(c,G);
        if(bodyMode==='side')look.sideOver?.(c,S);else if(behind)look.rearOver?.(c,S);else d.over?.(c,S);
        top('front');
        if(squeeze!==1)c.restore();
      };
      body(()=>{top('back');if(bodyMode==='side')look.sideBack?.(c,S);else if(!behind)d.back?.(c,S);else look.rearBack?.(c,S)??d.back?.(c,S)});
      if(!layers.L)arm('L',-1);
      // From behind, a held item sits in front of the body and is drawn first.
      if(behind){arm('R',1);if(layers.L)arm('L',-1)}
      for(const key of ['L','R']){limb(c,legs[key],key==='L'?far(limbCol):limbCol,.030);boot(c,legs[key],key==='L'?far(shoeCol):shoeCol,k)}
      body(paint);
      if(o.acting&&o.beforeNearArm)o.beforeNearArm(c,motion);
      if(!behind){if(layers.L)arm('L',-1);arm('R',1)}
    }finally{c.restore()}
    if(!motion)return;
    const C=cos(lean),D=sin(lean);
    return {...motion,h,arms,legs,world:([u,v])=>[motion.x+flip*s*(C*u-D*(v+.3)),motion.y+s*(D*u+C*(v+.3)-h)]};
  }

  // Side thickness and rear art. Coordinates stay in the object's body space;
  // the rig already squeezes x, so these drawings keep the object's height
  // and put the readable face on the leading edge.
  const slab=(c,x,y,w,h,r,col,deep=36)=>{
    box(c,x-deep,y,deep+10,h,r,dark(col,.30),LW);
    box(c,x,y,w,h,r,col,LW);
  };
  const turned={
    sarjAleti:{thick:.46,face:[28,-292,1.05],
      sideBack(c,S){const k=S.sway,e=[-210+40*k,-250-12*k];wire(c,[[-70,-70],[-140,40,-230,70,-236,-50],[-240,-110,-228+20*k,-150,...e]],S.col,26);
        c.save();c.translate(...e);c.rotate(.2+.4*k);box(c,-22,-120,44,52,6,'#c3cad2',12);box(c,-32,-78,64,88,16,S.col,14);c.restore()},
      side(c,S){
        box(c,-18,-618,36,140,16,'#c3cad2',14);line(c,-6,-594,-6,-530,7,'#f4f7fa');
        slab(c,-78,-500,168,500,28,S.col,42);
        c.save();c.translate(0,-52);c.rotate(-.04);c.fillStyle=S.acc;c.fillRect(-90,-32,200,58);c.restore();
        c.save();c.translate(78,-40);c.rotate(.45);box(c,-4,-22,58,42,4,S.acc,11);c.restore();
        c.save();c.translate(52,-430);c.rotate(.6);box(c,-36,-14,72,28,12,'#f0b98d',9);c.restore();
      },
      rear(c,S){
        box(c,-70,-618,36,140,16,'#c3cad2',14);box(c,34,-618,36,140,16,'#c3cad2',14);
        slab(c,-150,-500,300,500,32,dark(S.col,.08),28);
        for(let y=-430;y<-80;y+=46)line(c,-110,y,110,y,8,dark(S.col,.22));
        box(c,-40,-90,80,50,10,'#55525e',12);
      }},
    yeniKablo:{thick:.50,face:[10,-360,1.0],
      sideBack(c,S){const k=S.sway;wire(c,[[-40,-40],[-90,80,-200,90,-210,-10],[-220,-120,-280,-80,-250,-20],[-240,-140,-210+30*k,-240,-250+40*k,-330]],S.col,28);
        c.save();c.translate(-250+40*k,-330);c.rotate(-.4+.4*k);box(c,-20,-90,40,42,16,'#d9dfe8',12);box(c,-30,-60,60,76,18,dark(S.col,.3),14);c.restore()},
      side(c,S){
        box(c,-48,-690,96,120,40,'#d9dfe8',14);box(c,-28,-658,56,30,14,'#3a3844',8);
        for(let i=0;i<4;i++)box(c,-70,-196+i*48,140,50,16,i%2?dark(S.col,.18):S.col,13);
        slab(c,-92,-606,196,432,70,S.col,34);
        ellipse(c,8,-368,78,130,light(S.col,.55),0);
      },
      sideOver(c){c.save();c.translate(18,-622);c.rotate(-.08);line(c,-70,-4,86,-4,15);
        shape(c,[[20,-30],[92,-30],[88,42],[24,42]],'#39e0c8',13);c.restore()},
      rear(c,S){
        box(c,-70,-690,140,110,40,'#d9dfe8',14);
        for(let i=0;i<4;i++)box(c,-84,-196+i*48,168,50,16,i%2?dark(S.col,.18):S.col,13);
        slab(c,-140,-606,280,432,80,dark(S.col,.06),26);
        box(c,-50,-220,100,18,6,S.acc,8);
      }},
    telefon:{thick:.30,face:[18,-410,1.05],
      side(c,S){
        const level=clamp(S.o.battery??.62),low=level<=.15;
        box(c,52,-620,28,86,7,dark(S.col,.2),12);box(c,52,-500,28,140,7,dark(S.col,.2),12);
        slab(c,-58,-780,128,780,28,S.col,22);
        box(c,-40,-748,92,700,22,low?blend(S.acc,'#7d8aa3',.45):S.acc,10);
        box(c,-18,-742,40,26,12,INK,4);
        if(S.o.crack){line(c,30,-600,-10,-520,7,'#fff')}
      },
      rear(c,S){
        slab(c,-200,-780,400,780,60,dark(S.col,.06),24);
        box(c,-70,-700,140,140,28,'#2a2e3a',14);
        oval(c,-28,-650,28,28,'#8fdcf7',10);oval(c,28,-650,28,28,'#3a4152',10);oval(c,0,-600,22,22,'#1d1230',9);
        box(c,-40,-200,80,18,8,'#8a93a6',8);
      }},
    buzdolabi:{thick:.58,face:[20,-580,1.12],
      side(c,S){
        const open=clamp(S.o.door??clamp((S.q('open')-58)/36));
        slab(c,-150,-880,300,880,36,S.col,50);
        line(c,-140,-346,140,-346,12);
        box(c,96,-860,48,820,18,light(S.col,.12),12);
        box(c,118,-468,22,90,10,'#8d9aa8',11);box(c,118,-300,22,150,10,'#8d9aa8',11);
        if(open>.05){c.fillStyle='#fff1a8';c.fillRect(90,-334,70,300)}
      },
      rear(c,S){
        slab(c,-230,-880,460,880,46,dark(S.col,.05),30);
        for(let y=-800;y<-80;y+=38){line(c,-180,y,180,y,10,'#8a96a2');line(c,-180,y+12,180,y+12,6,'#6d7884')}
        box(c,-50,-70,100,40,8,'#59636f',12);
      }},
    calarSaat:{thick:.55,face:[24,-330,1.12],
      side(c,S){
        const a=alarm(S),j=a>.45?sin(S.t*70):0;
        line(c,-40,-60,-70,10,40);line(c,50,-60,86,10,40);
        c.save();c.translate(10,-606);c.rotate(.45);shape(c,[[-70,16],[-70,-100,70,-100,70,16]],S.acc,LW);c.restore();
        oval(c,0,-320,200,300,S.col);
        oval(c,18,-320,150,230,'#fff9e8',12);
        if(a>.45){c.beginPath();c.arc(120,-640,90,-.8,-.1);c.lineWidth=13;c.strokeStyle=INK;c.stroke()}
      },
      sideOver(c,S){const [x,y]=S.at(0,43);line(c,x,y,x+70,y+18,20);oval(c,x,y,14,14,S.col,8)},
      rear(c,S){
        oval(c,0,-320,300,300,dark(S.col,.08));
        oval(c,0,-320,70,70,'#c3cad2',12);
        line(c,0,-320,0,-250,16);circle(c,0,-250,16);fillStroke(c,'#c3cad2',10);
        for(const s of [-1,1]){c.save();c.translate(s*150,-606);c.rotate(s*.4);shape(c,[[-80,14],[-80,-90,80,-90,80,14]],dark(S.acc,.12),LW);c.restore()}
      }},
    corap:{thick:.52,face:[30,-460,1.0],
      side(c,S){
        const f=18*S.sway;
        const p=()=>{trace(c,[[-90+f,-730],[-86,-280],[-150,-140,-120,0,-20,0],[210,0],[300,0,310,-170,210,-196],[160,-210,150,-250,154,-300],[156+f,-730]]);c.closePath()};
        p();fillStroke(c,S.col,LW);c.save();p();c.clip();
        c.fillStyle=S.acc;circle(c,-90,-66,90);c.fill();circle(c,270,-84,90);c.fill();
        c.fillStyle='#fffaf0';c.fillRect(-200,-272,520,34);c.fillStyle='#e2574c';c.fillRect(-200,-232,520,24);c.restore();
        oval(c,240,-96,34,28,'#f3c9ac',11,.3);
        c.save();c.translate(f,0);rrect(c,-110,-808,230,112,32);fillStroke(c,S.acc,LW);c.restore();
      },
      rear(c,S){
        const f=18*S.sway;
        const p=()=>{trace(c,[[-150+f,-730],[-146,-270],[-190,-140,-160,0,-40,0],[80,0],[120,0,124,-180,70,-210],[40,-230,36,-300],[40+f,-730]]);c.closePath()};
        p();fillStroke(c,S.col,LW);
        c.save();c.translate(f,0);rrect(c,-170,-808,280,112,32);fillStroke(c,S.acc,LW);c.restore();
        c.fillStyle='#fffaf0';c.fillRect(-180,-272,280,34);
      }},
    tostMakinesi:{thick:.56,face:[16,-250,1.1],
      sideBack(c,S){const k=S.sway;wire(c,[[-140,-70],[-220,30,-280,40,-270,-60],[-266,-130,-250+16*k,-160]],'#4a4652',18);plug(c,-250+16*k,-176,-.1+.4*k,'#4a4652')},
      side(c,S){
        const pop=clamp(max((S.q('up')-20)/26,S.q('open')/95,S.q('bounce'))),y=-505-92*pop;
        c.save();c.translate(10,y);c.rotate(.04);
        shape(c,[[-50,140],[-50,-20],[-78,-80,-30,-88],[40,-88],[78,-80,50,-20],[50,140]],'#c98238',14);
        shape(c,[[-34,140],[-34,-16],[-50,-62,-20,-66],[28,-66],[50,-62,34,-16],[34,140]],'#f7d695',0);c.restore();
        box(c,150,-336,28,240,12,dark(S.col,.4),12);box(c,138,-140-160*pop,54,42,14,'#e2574c',12);
        slab(c,-150,-480,310,460,36,S.col,40);
        box(c,-110,-498,230,30,14,'#3a3844',12);
        box(c,-120,-420,250,330,50,S.acc,12);
        box(c,-150,-44,310,40,16,'#4a4652',13);
      },
      sideOver(c,S){steam(c,-20,-600,S.t,S.q('flush'),-1)},
      rear(c,S){
        slab(c,-250,-480,500,460,40,dark(S.col,.06),28);
        box(c,-80,-200,160,90,16,'#3a3844',12);
        for(let i=0;i<5;i++)line(c,-60,-180+i*14,60,-180+i*14,6,'#8a93a0');
        wire(c,[[-180,-70],[-260,20,-300,-40]],'#4a4652',16);
      }},
    kumanda:{thick:.34,face:[12,-490,1.0],
      side(c,S){
        const on=alarm(S)>.4||sin(S.t*2.1)>.5;
        shape(c,[[-28,-812],[-28,-870,28,-870,28,-812]],on?'#ff6b5e':'#8c3b45',13);
        slab(c,-62,-830,130,830,28,S.col,22);
        box(c,-44,-700,90,360,40,S.acc,10);
        oval(c,0,-760,18,18,'#e8313a',10);
      },
      rear(c,S){
        slab(c,-160,-830,320,830,40,dark(S.col,.08),22);
        box(c,-70,-200,140,120,16,'#3a4050',12);
        line(c,-40,-160,40,-160,8,'#8a93a6');line(c,-40,-130,40,-130,8,'#8a93a6');
      }},
    televizyon:{thick:.68,face:[10,-286,1.08],
      side(c,S){
        const k=S.sway;line(c,-6,-540,40+30*k,-800,22);line(c,-6,-540,40+30*k,-800,8,'#c3cad2');oval(c,40+30*k,-800,18,18,'#e2574c',11);
        slab(c,-170,-540,340,540,40,S.col,70);
        box(c,-40,-500,200,430,36,S.acc,12);
        oval(c,130,-400,28,28,'#f1ddb4',12);oval(c,130,-320,28,28,'#f1ddb4',12);
      },
      rear(c,S){
        slab(c,-270,-540,540,540,50,dark(S.col,.08),28);
        for(let y=-480;y<-80;y+=28)line(c,-200,y,200,y,8,dark(S.col,.28));
        box(c,-40,-120,80,50,10,'#3a3030',12);
        line(c,-10,-540,-80,-780,18);line(c,-10,-540,90,-800,18);
      }},
    bavul:{thick:.50,face:[16,-266,1.12],
      side(c,S){
        const k=S.sway;
        trace(c,[[-50,-510],[-56,-630,-30,-630],[30,-630],[56,-630,50,-510]]);c.lineWidth=50;c.strokeStyle=INK;c.stroke();c.lineWidth=24;c.strokeStyle='#6b4030';c.stroke();
        shape(c,[[120,-430],[180,-420,210+20*k,-340],[214+22*k,-300],[170,-290],[150,-350,120,-356]],'#7fb2e8',13);
        slab(c,-150,-520,300,520,36,S.col,44);
        box(c,110,-300,22,150,10,'#f2c23c',11);
        oval(c,-40,-80,36,28,'#8fdcf7',9);
      },
      rear(c,S){
        trace(c,[[-90,-510],[-96,-640,-70,-640],[70,-640],[96,-640,90,-510]]);c.lineWidth=56;c.strokeStyle=INK;c.stroke();c.lineWidth=28;c.strokeStyle='#6b4030';c.stroke();
        slab(c,-250,-520,500,520,46,dark(S.col,.05),28);
        for(const x of [-80,80]){box(c,x-28,-548,56,50,8,'#f2c23c',12)}
        line(c,-200,-260,200,-260,10,dark(S.col,.25));
      }},
    terlik:{thick:.36,face:[8,-310,1.05],
      side(c,S){
        const sole=()=>{trace(c,[[-20,-860],[70,-868,110,-760,104,-620],[98,-480,78,-400,82,-270],[86,-90,50,0,0,0],[-50,0,-80,-90,-78,-270],[-76,-420,-100,-500,-102,-640],[-104,-780,-70,-858,-20,-860]]);c.closePath()};
        c.save();c.translate(16,6);sole();fillStroke(c,'#2f6f9f',LW);c.restore();
        sole();fillStroke(c,S.col,LW);
        const strap=[[-70,-470],[-40,-600,10,-640,40,-700],[48,-630,80,-580,90,-470]];
        for(const [w,col] of [[50,INK],[28,S.acc]]){trace(c,strap);c.lineWidth=w;c.strokeStyle=col;c.lineCap='round';c.stroke()}
      },
      rear(c,S){
        const sole=()=>{trace(c,[[-28,-880],[150,-884,200,-760,194,-620],[186,-500,150,-420,156,-270],[160,-90,100,0,4,0],[-110,0,-170,-90,-166,-270],[-160,-420,-200,-500,-204,-640],[-208,-790,-140,-878,-28,-880]]);c.closePath()};
        sole();fillStroke(c,'#2f6f9f',LW);
        c.save();c.translate(-3,-24);c.scale(.89,.945);sole();c.restore();c.fillStyle=dark(S.col,.08);c.fill();
        const strap=[[-160,-470],[-120,-600,-20,-640,50,-700],[60,-630,130,-580,160,-470]];
        for(const [w,col] of [[60,INK],[34,S.acc]]){trace(c,strap);c.lineWidth=w;c.strokeStyle=col;c.lineCap='round';c.stroke()}
      }},
    supurge:{thick:.62,face:[16,-244,1.1],
      sideBack(c,S){const k=S.sway,p=[[10,-440],[8,-680,-160,-710,-230+16*k,-530],[-280+16*k,-370,-270,-180,-266,50]];
        for(const [w,col] of [[70,INK],[44,'#8c97a6']]){trace(c,p);c.lineWidth=w;c.strokeStyle=col;c.lineCap='butt';c.stroke()}
        box(c,-300,16,64,64,8,'#3a3844',13);
        shape(c,[[-350,150],[-320,84],[-220,84],[-176,150]],S.acc,LW)},
      side(c,S){
        const puffed=clamp(S.o.full??0)*24;
        box(c,-20,-506,110,60,20,'#3a3844',14);
        slab(c,-150,-470,310,446,40,S.col,40);
        box(c,-40,-430,80,300,28,light(S.col,.18),12);
        c.fillStyle=S.acc;c.fillRect(-160,-92,340,28);
        oval(c,90,-62,70,70,'#3a3844',LW);oval(c,90,-62,34,34,S.acc,11);
        oval(c,-70,-62,54,54,'#3a3844',LW);
      },
      rear(c,S){
        box(c,-70,-506,140,60,20,'#3a3844',14);
        slab(c,-240,-470,480,446,50,dark(S.col,.05),28);
        oval(c,-160,-62,70,70,'#3a3844',LW);oval(c,160,-62,70,70,'#3a3844',LW);
        box(c,-40,-200,80,70,12,'#3a3844',12);
      }},
    lamba:{thick:.70,face:[10,-580,1.05],
      side(c,S){
        const lit=clamp(S.o.lit??1-1.35*max(S.q('gloom')*.8,S.q('doze')*.75,S.expired)),flick=S.q('tremble')>.5&&sin(S.t*37)>.55?0:lit,k=S.sway;
        if(flick>.5)for(const u of [-.6,.2,.8])line(c,80*sin(u),-330+10*cos(u),160*sin(u),-330+90*cos(u),16,'#ffcf3a');
        oval(c,0,-372,56,48,flick>.5?'#fffbe0':'#c9d0dc',13);
        line(c,0,-340,0,-70,50);line(c,0,-340,0,-70,24,S.acc);
        shape(c,[[-110,-6],[-106,-80,0,-84],[106,-80,110,-6]],S.acc,LW);
        line(c,90,-400,90+24*k,-270,9);oval(c,92+26*k,-254,14,18,'#f2c23c',10);
        const col=blend('#93a0bd',S.col,flick);
        const p=()=>trace(c,[[-90,-818],[0,-834,90,-818],[170,-400],[0,-364,-170,-400],[-90,-818]]);
        p();fillStroke(c,col,LW);
      },
      rear(c,S){
        const lit=clamp(S.o.lit??1),col=blend('#93a0bd',S.col,lit);
        line(c,0,-340,0,-70,50);line(c,0,-340,0,-70,24,S.acc);
        shape(c,[[-150,-6],[-146,-84,0,-88],[146,-84,150,-6]],S.acc,LW);
        const p=()=>trace(c,[[-140,-818],[0,-836,140,-818],[250,-400],[0,-360,-250,-400],[-140,-818]]);
        p();fillStroke(c,dark(col,.08),LW);
        line(c,0,-800,0,-420,8,dark(col,.25));
      }},
    caydanlik:{thick:.72,face:[20,-220,1.08],
      sideBack(c,S){wire(c,[[-150,-330],[-280,-360,-280,-120,-160,-128]],S.acc,30);wire(c,[[-90,-610],[-180,-636,-184,-480,-100,-496]],S.acc,22)},
      side(c,S){
        const boil=max(S.q('flush'),S.q('bounce')*.4),hop=boil>.25?16*boil*abs(sin(S.t*19)):0;
        c.save();c.translate(0,-hop*1.5);oval(c,0,-722,22,22,'#d8453d',12);shape(c,[[-70,-664],[-60,-712,60,-712,70,-664]],S.col,14);c.restore();
        slab(c,-90,-662,190,230,30,S.col,28);
        const p=()=>trace(c,[[-110,-440],[110,-440],[200,-360,196,-70,140,0],[-140,0],[-196,-70,-200,-360,-110,-440]]);
        p();fillStroke(c,S.col,LW);
        shape(c,[[140,-190],[230,-190,230,-300,268,-388],[214,-404],[176,-330,176,-300,136,-300]],S.col,LW);
      },
      sideOver(c,S){const a=max(S.q('flush'),S.q('up')>30?.7:0,S.q('open')>60?.6:0);steam(c,268,-402,S.t,a,1)},
      rear(c,S){
        oval(c,0,-722,22,22,'#d8453d',12);shape(c,[[-90,-664],[-78,-712,78,-712,90,-664]],S.col,14);
        slab(c,-140,-662,280,230,34,S.col,24);
        const p=()=>trace(c,[[-150,-440],[150,-440],[270,-360,264,-70,180,0],[-180,0],[-264,-70,-270,-360,-150,-440]]);
        p();fillStroke(c,dark(S.col,.04),LW);
        wire(c,[[-40,-330],[-10,-400,10,-400,40,-330]],S.acc,28);
      }}
  };

  return Object.freeze({names,aliases:Object.freeze({...alias}),has,wants,resolve,rig,draw,
    meta:n=>{const k=resolve(n);if(!k)throw RangeError('Unknown object actor '+n);const {name,color,accent,leg,w,h,face}=defs[k];return {id:k,name,color,accent,leg,w,h,face:face.slice()}}});
})();
