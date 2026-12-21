// Render all geometry through the same stage transform, including the mirror.
function drawHarbor(c,options,{drawActor=drawStick,debug=false}={}){
  const o={s:400,t:0,flip:1,hat:'none',shadow:false,belt:false,...options};
  const {x,y,s,t,flip,sequence:n,physics}=o;
  if(![x,y,s,t].every(Number.isFinite)||s<=0||Math.abs(flip)!==1)throw Error('Invalid placement');
  const take=StickHarbor.take(n,physics),cast=[];
  const ink='#22213a',green='#098783',teal='#47cbb7',white='#fff4d8',orange='#fa5d36',gold='#ffbd36',navy='#294865';
  const {sin,cos,PI}=Math;
  function box(x,y,w,h,col,l=0,r=0){rrect(c,x,y,w,h,r);fillStroke(c,col,l,ink)}
  function dot(x,y,w,h,col,l=0){ellipse(c,x,y,w,h);fillStroke(c,col,l,ink)}
  function poly(a,col,l=0){path(c,a);fillStroke(c,col,l,ink)}
  function line2(a,b,w,col){line(c,...a,...b,w+11,ink);line(c,...a,...b,w,col)}
  function at(x,y,r,fn){c.save();c.translate(x,y);c.rotate(r);fn();c.restore()}
  function wheel(x){
    dot(x,-126,122,122,'#31324a',8);dot(x,-126,91,91,white,6);
    dot(x,-126,72,72,green,6);
    for(let i=0;i<6;i++)dot(x+52*cos(i*PI/3),-126+52*sin(i*PI/3),8,8,ink);
    dot(x,-126,34,34,gold,6);
  }
  function car(p,front){
    if(!front){
      box(-509,-406,1360,271,green,10,76);
      box(-93,-429,605,291,navy,9,40);
      box(71,p.seatY,252,71,'#9e453e',9,26);
      box(83,p.seatY+1,224,24,'#ffb464',0,8);
      line2([85,-260],[52,-570],69,'#b45737');
      line2([520,-386],[411,-588],17,navy);
      line2([396,-490],[420,-643],16,ink);
      poly([[601,-396],[521,-748],[556,-748],[734,-397]],'#97e4e9bb',9);
      line2([528,-758],[609,-390],11,white);
      return;
    }
    // A sliding door travels behind the rear wing. The step stays exposed.
    const dx=449*p.door;
    box(54-dx,-445,444,310,teal,9,21);
    box(61-dx,-425,428,39,green,0,9);
    box(113-dx,-397,97,20,white,6,9);
    dot(305-dx,-284,93,93,white,7);
    for(let i=0;i<2;i++)line(c,273-dx+56*i,-323,258-dx+56*i,-245,23,orange);
    box(-535,-447,584,298,teal,10,57);
    box(494,-435,411,286,teal,10,54);
    box(-545,-375,54,86,orange,7,9);box(843,-382,70,98,gold,8,22);
    for(let j=0;j<3;j++)box(559+j*46,-389,19,69,green,0,9);
    box(-556,-210,600,51,green,7,18);box(494,-210,449,52,green,7,18);
    box(34,-132,467,30,white,7,10);
    for(const xx of [-296,681])wheel(xx);
  }
  function gate(p){
    box(130,-1068,541,1068,navy,12,18);
    box(154,-1040,491,1030,'#14314b',0,6);
    for(let i=0;i<4;i++){
      box(218+i*95,-935,47,327,'#ffc46733',0,18);
      box(231+i*95,-913,13,262,'#ffe39855',0,6);
    }
    line(c,168,-117,636,-117,14,'#427489');
    const scale=cos(p.angle);
    c.save();c.translate(629,0);c.scale(scale,1);
    box(-480,-1030,484,1029,orange,11,7);
    box(-417,-928,361,337,'#9be3dc',11,36);
    poly([[-380,-646],[-168,-895],[-117,-895],[-329,-646]],'#f2fff3aa');
    box(-422,-360,357,286,'#bd3728',10,12);
    for(let i=0;i<3;i++)box(-400,-340+85*i,314,69,'#ed7f3b',0,7);
    line2([-355,-505],[-420,p.handle[1]],16,gold);
    c.restore();
    for(const yy of [-859,-199])box(610,yy,36,122,gold,6,8);
    dot(...p.handle,21,21,gold,6);
  }
  function chair(p){
    const {seat}=p;
    for(const x of [-361,-96]){
      line2([x,-98],[x-20,-10],24,navy);
      box(x-52,-19,69,15,ink,0,4);
    }
    box(-401,-98,347,36,navy,6,8);
    line2([-384,-96],[-413,-453],31,navy);
    for(let i=0;i<3;i++)box(-463+i*5,-474+i*91,104,83,'#bc532e',7,17);
    for(let i=0;i<6;i++)line(c,-384+i*53,-95,-355+i*53,seat.y+16,11,ink);
    box(seat.x+4,seat.y+4,seat.width-8,28,orange,8,13);
    box(seat.x+20,seat.y+6,seat.width-40,8,gold,0,4);
  }
  function crate(b){
    at(b.x,b.y,b.angle,()=>{
      const {w,h}=b;
      if(b.art==='glass'||b.art==='piece'){
        box(3-w/2,3-h/2,w-6,h-6,'#86dfefcc',6,5);
        line(c,-w*.24,0,0,-h*.27,9,'#fff');
        line(c,-w*.12,h*.26,w*.28,-h*.2,6,'#efffff');
      }else{
        box(-72,-72,144,144,b.id==='metal'?'#8aaac3':'#df853e',9,9);
        box(-53,-53,106,106,b.id==='metal'?'#59738e':'#9b472f',6,6);
        if(b.id==='wood')for(const d of [-1,1])line2([-56,-56*d],[56,56*d],12,'#ffbf5a');
        else for(const d of [-1,1]){
          line(c,-38,d*13,38,d*13,12,'#d7e0df');
          for(const j of [-1,1])dot(d*58,j*58,8,8,ink);
        }
      }
    });
  }
  function sail({rope,cloth}){
    box(-475,-1040,38,1040,navy,8,12);
    box(-513,-1030,875,36,'#b05c32',8,10);
    box(-516,-44,123,44,green,7,7);
    c.save();c.translate(-374,-993);
    for(let j=0;j<9;j++)for(let i=0;i<7;i++){
      const k=j*8+i,col=j===2||j===6?white:(i+j)%2?orange:'#f35434';
      path(c,[cloth[k],cloth[k+1],cloth[k+9],cloth[k+8]]);fillStroke(c,col,2,debug?ink:col);
    }
    for(const i of [0,7])dot(...cloth[i],12,12,gold,5);
    c.restore();
    c.save();c.translate(167,-997);
    for(let j=1;j<rope.length;j++){
      line(c,...rope[j-1],...rope[j],14,ink);
      line(c,...rope[j-1],...rope[j],6,j%2?gold:white);
    }
    dot(0,0,25,25,gold,7);
    const [x,y]=rope.at(-1);
    at(x,y,0,()=>{
      dot(0,0,66,66,green,9);dot(0,0,40,40,teal,6);
      dot(-21,-23,11,9,white);
    });
    if(debug)for(const pt of rope)dot(...pt,6,6,'#ed247e');
    c.restore();
  }
  c.save();c.translate(x,y);c.scale(s*flip/1000,s/1000);
  const u={...o,x:0,y:0,s:1000,flip:1};
  let state;
  if(n==='drop'){
    state=take.sample(t);
    for(const b of state)if(b.art){
      dot(b.x,2,b.w*.55,10,'#38224f22');crate(b);
      if(debug)dot(b.x,b.y,8,8,'#ff2082');
    }
  }else if(n==='sail'){state=take.sample(t);sail(state)}
  else if(n==='crowd'){
    state=StickHarbor.group(t,{count:take.v,seed:o.seed});
    const colors=[orange,green,'#744dae',navy,'#f8932d','#9c405e'];
    for(const q of state){
      dot(q.x,q.y+3,q.s*.19,q.s*.027,'#2a2a3e35');
      const face=StickAct.face(t,[[0,['focus','calm','doubt','effort'][q.id%4],0]],[.7,.08],
        Math.max(0,1-Math.abs((t+.37*q.id)%2.7-1.3)*12));
      cast.push(drawActor(c,{...u,...q,face,t:0,sequence:null,cols:[colors[q.id%6],q.id%2?white:gold]}));
    }
  }else{
    const m=StickSequence.pose(u);
    state=m.props;
    dot(m.x,5,165,16,'#33204438');
    if(n==='gate')gate(state);
    if(n==='chair')chair(state);
    if(n==='board')car(state,false);
    if(n==='rush'){
      const [x,y]=state.ball;
      at(x,y,t*8,()=>{
        dot(0,0,81,81,gold,10);
        for(let i=0;i<3;i++){
          c.rotate(2*PI/3);
          c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(4,-54,59,-52);c.lineWidth=12;c.strokeStyle=ink;c.stroke();
        }
      });
    }
    if(n==='board'&&!state.inside)car(state,true);
    cast.push(drawActor(c,u));
    if(n==='board'&&state.inside)car(state,true);
  }
  if(debug)for(const m of cast){
    for(const k of ['R','L'])for(const chain of [m.arms[k],m.legs[k]]){
      const pts=[chain.root,chain.joint,chain.end].map(m.world);
      path(c,pts,false);fillStroke(c,null,4,'#ef217d');
      for(const p of pts)dot(...p,8,8,'#fdff6b',3);
    }
  }
  c.restore();
  return {cast,state,events:take.events??[]};
}
