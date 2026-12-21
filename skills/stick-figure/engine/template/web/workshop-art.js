// Props and actors share the caller's camera. The actor rig never moves
// independently of the object clock, even after a seek.
function drawWorkshop(c,options,{drawActor=drawStick,companion={},accent,litCone=true,pilot}={}){
  const o={hat:'none',shadow:false,belt:false,flip:1,s:400,t:0,...options};
  const {x,y,s,flip,t,sequence:n}=o;
  const W=StickWorkshop;
  if(!Object.hasOwn(W.frames,n)||![x,y,s,t].every(Number.isFinite)||s<=0||Math.abs(flip)!==1)throw Error('Invalid workshop shot');
  const a=W.sample(n,clamp(t,0,(W.frames[n]-1)/30),o.physics),cast=[];
  const ink='#202034',cream='#fff0ce',yellow='#ffc253',steel='#42617b',blue='#1b95ae';
  const {cos,sin,PI}=Math;
  function box(x,y,w,h,col,r=0,l=0){rrect(c,x,y,w,h,r);fillStroke(c,col,l,ink)}
  function dot(x,y,w,h,col,l=0){ellipse(c,x,y,w,h);fillStroke(c,col,l,ink)}
  function poly(pts,col,l=0){path(c,pts);fillStroke(c,col,l,ink)}
  function at(x,y,r,fn){c.save();c.translate(x,y);c.rotate(r);fn();c.restore()}
  function bar(x,y,u,v,w,col){line(c,x,y,u,v,w,ink);line(c,x,y,u,v,w-10,col)}
  function wheel(x,y,r,angle){
    at(x,y,angle,()=>{
      dot(0,0,r-4,r-4,'#303045',8);dot(0,0,r*.72,r*.72,cream,7);
      dot(0,0,r*.52,r*.52,steel,6);
      for(let j=0;j<5;j++)at(0,0,j*2*PI/5,()=>box(-r*.05,r*.16,r*.10,r*.31,'#9fcece',4));
      dot(0,0,r*.22,r*.22,yellow,5);
    });
  }
  function car(){
    const col=accent??'#e94e35';
    at(a.x,-183+a.lift,a.angle,()=>{
      box(-450,-79,872,150,ink,60);
      c.beginPath();c.moveTo(-491,15);
      c.quadraticCurveTo(-519,-105,-347,-128);
      c.bezierCurveTo(-222,-364,64,-366,223,-132);
      c.bezierCurveTo(447,-128,514,-90,491,43);
      c.lineTo(438,70);c.lineTo(-448,70);c.closePath();fillStroke(c,col,12,ink);
      const glass=(xx,len)=>{
        c.beginPath();c.moveTo(xx,-143);c.lineTo(xx,-265);
        c.quadraticCurveTo(xx+len*.58,-265,xx+len,-143);c.closePath();fillStroke(c,'#74c5d5',10,ink);
      };
      glass(-40,210);glass(-68,-210);
      line(c,-37,-245,44,-159,15,'#c5edf0');line(c,-166,-219,-113,-157,16,'#c5edf0');
      box(-488,-48,970,95,'#7f303545',23);
      line(c,-423,-78,398,-78,13,cream);
      box(-111,-110,73,17,cream,7,5);
      box(-481,-75,43,67,a.brake?'#ffdd74':'#9a2935',11,7);
      if(a.brake)dot(-474,-43,57,57,'#ff432655');
      dot(447,-63,31,46,'#ffe697',8);dot(452,-70,16,25,'#fffbe2');
      for(const j of [-1,1]){
        box(j*477-55,13,110,41,'#abcad2',14,9);
        c.beginPath();c.arc(298*j,79,127,PI,2*PI);c.fillStyle=ink;c.fill();
      }
      box(-168,47,336,32,'#92b8c3',8,8);
    });
    for(const j of [-1,1])wheel(a.x+298*j,-105,105,a.rotation);
  }
  function plane(){
    const col=accent??'#f4aa31';
    at(a.x,-52-a.height,a.angle,()=>{
      for(const x of [-419,0]){
        bar(x,0,x+22,-137,21,steel);wheel(x,0,52,a.rotation-a.angle);
      }
      c.beginPath();c.moveTo(-181,-201);c.bezierCurveTo(-141,-408,68,-367,90,-193);c.closePath();
      fillStroke(c,'#98d9dc',10,ink);
      if(pilot){
        c.save();
        try{
          c.clip();
          drawActor(c,{hat:'none',belt:false,...pilot,x:-86,y:-146,s:187,t,shadow:false});
        }finally{c.restore()}
      }
      bar(-42,-316,-19,-212,14,cream);
      line(c,-124,-278,-79,-302,14,'#fff7da');
      poly([[-575,-176],[-620,-351],[-550,-351],[-399,-197]],'#dc4932',10);
      poly([[-561,-296],[-590,-296],[-584,-272],[-525,-272]],cream);
      c.beginPath();c.moveTo(-565,-224);c.quadraticCurveTo(-363,-215,-119,-247);
      c.bezierCurveTo(81,-282,231,-229,223,-156);
      c.bezierCurveTo(192,-31,-83,-73,-565,-166);c.quadraticCurveTo(-628,-202,-565,-224);
      fillStroke(c,col,11,ink);
      line(c,-502,-191,101,-187,22,'#b24932');line(c,-502,-211,101,-206,7,cream);
      poly([[-186,-140],[49,-140],[-153,-49],[-402,-49]],col,10);
      poly([[-302,-87],[-353,-61],[-157,-61],[-104,-87]],'#da5032');
      dot(-300,-193,37,37,cream,8);dot(-300,-193,18,18,'#df4f31');
      box(108,-237,86,153,'#d34b33',28,9);
      for(let i=0;i<3;i++)box(121+i*17,-203,9,66,ink,4);
      if(a.rate>2){
        c.save();c.globalAlpha*=Math.min(1,(a.rate-2)/14);
        dot(243,-163,33,181,'#e4faff72');c.restore();
      }
      for(const d of [0,PI]){
        const u=a.prop+d;
        bar(243,-163,243+21*cos(u),-163+172*sin(u),22,steel);
        dot(243+21*cos(u),-163+172*sin(u),10,13,cream);
      }
      dot(232,-163,44,31,col,8);
    });
  }
  function lamp(){
    const [x,y]=a.center,[u,v]=a.cord;
    line(c,...a.anchor,x,y,12,ink);
    line(c,x-35,y-230,u,y-230,9,ink);line(c,u,y-230,u,v,6,ink);
    dot(u,v,18,24,yellow,6);
    at(x,y,a.angle,()=>{
      if(a.lit&&litCone){
        const g=c.createLinearGradient(0,35,0,919);
        g.addColorStop(0,'#ffe784d9');g.addColorStop(1,'#ffde6945');
        poly([[-123,50],[123,50],[389,928],[-389,928]],g);
      }
      box(-47,-94,94,125,steel,20,9);
      dot(0,53,51,61,a.lit?'#fffbe2':'#b0babb',9);
      poly([[-52,-58],[52,-58],[128,51],[-128,51]],accent??'#179692',11);
      box(-140,38,280,27,'#69d2bb',9,8);
      line(c,-29,-43,-75,20,12,'#fff8b578');
      if(a.lit)dot(0,82,74,74,'#ffe68452');
    });
  }
  function table(){
    for(const x of [166,350]){
      box(x,-270,27,267,'#8f4330',5,6);
      box(x-6,-48,39,45,'#a85632',6,6);
    }
    box(155,-276,224,48,'#9e5031',6,7);
    box(147,-300,249,35,accent??'#d87d39',8,8);
    line(c,167,-285,375,-285,6,'#ffd783');
    for(const x of [181,361])dot(x,-249,6,6,yellow);
    at(a.x,a.y,a.rotation,()=>{
      const r=a.radius;
      dot(0,0,r-3,r-3,'#e95039',6);dot(0,0,13,13,cream,4);
      line(c,0,-32,0,-16,7,cream);line(c,0,16,0,32,7,cream);
    });
  }
  function prop(){
    at(...a.grip,a.angle,()=>{
      poly([[-19,-58],[24,-56],[2,37],[-37,35]],'#784543',7);
      box(16,-48,58,49,ink,14);box(26,-37,36,26,'#afced0',6);
      box(-39,-90,194,54,accent??steel,8,8);box(-24,-102,29,14,ink,4);
      box(135,-98,29,69,'#ff7b37',6,6);
      for(let i=0;i<4;i++)line(c,-23+i*11,-77,-28+i*11,-58,5,ink);
      if(a.flash>0)at(170,-61,0,()=>{
        c.scale(a.flash,a.flash);
        poly([[0,0],[56,-63],[44,-17],[143,0],[46,22],[61,62]],yellow,5);
        dot(31,0,29,18,cream);
      });
    });
  }
  c.save();c.translate(x,y);c.scale(s*flip/1000,s/1000);
  if(n==='climb'){
    for(const h of W.holds){
      if(h.foot)box(h.x-61,h.y+4,122,35,'#c6633e',10,8);
      else{dot(h.x,h.y,39,35,'#efbd44',8);dot(h.x,h.y-5,24,11,'#ffef9e')}
    }
  }
  if(n==='car')car();
  if(n==='plane')plane();
  if(n==='lamp')lamp();
  if(n==='table')table();
  const matrix=c.getTransform();
  c.restore();
  if(n==='prop')o.propBehind=(ctx,k,...args)=>{
    options.propBehind?.(ctx,k,...args);
    if(k==='R'){ctx.save();ctx.setTransform(matrix);prop();ctx.restore()}
  };
  if(W.gap[n]){
    const other={hat:'none',shadow:false,belt:false,cols:PAL.blue,...companion,sequence:n,
      x:x+s*flip*W.gap[n]/1000,y,t,s,flip:n==='pull'?-flip:flip,partner:true};
    cast.push(drawActor(c,other));
  }
  if(n!=='plane'&&n!=='car')cast.unshift(drawActor(c,o));
  return {cast,state:a};
}
