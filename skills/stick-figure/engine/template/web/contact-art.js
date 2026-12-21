// Stage-space props. Keep the camera outside the sim so a cut or a flip
// doesn't change the contacts. Debug outlines include invisible actuators.
function drawContact(c,options,{drawActor=drawStick,debug=false}={}){
  const o={s:400,flip:1,t:0,shadow:false,hat:'none',belt:false,...options};
  const {x,y,s,t,flip,sequence}=o;
  if(![x,y,s,t].every(Number.isFinite)||s<=0||Math.abs(flip)!==1)throw Error('Invalid contact shot');
  const sim=StickLab.take(sequence,o.physics),objects=sim.sample(t);
  const ink='#25243c',gold='#ffbd43',white='#fff4d5',teal='#128e91',red='#eb5038',blue='#225692';
  function box(x,y,w,h,col,r=0,l=0){rrect(c,x,y,w,h,r);fillStroke(c,col,l,ink)}
  function dot(x,y,w,h,col,l=0){ellipse(c,x,y,w,h);fillStroke(c,col,l,ink)}
  function at(b,fn){c.save();c.translate(b.x,b.y);c.rotate(b.angle);fn();c.restore()}
  function vase(){
    box(-70,-95,140,190,'#fff9e8',24,8);
    for(const sign of [-1,1]){
      box(-68,sign*67-12,136,24,blue,4);box(-68,sign*67-3,136,6,gold);
      for(let i=-2;i<3;i++)dot(i*24,sign*48,4,4,blue);
    }
    dot(0,0,39,39,blue);
    for(let k=0;k<8;k++)at({x:0,y:0,angle:k*Math.PI/4},()=>dot(0,-21,6,12,'#ace3dc'));
    dot(0,0,10,10,gold);
  }
  function art(b){
    const {w,h,r,color}=b;
    switch(b.art){
      case 'bench':
        for(const sign of [-1,1]){
          const u=sign*(w/2-65);
          box(u-23,14,46,295,ink,6);box(u-14,23,19,255,'#347276',5);
          box(u-37,289,74,20,ink,6);
        }
        box(-w/2+4,-19,w-8,38,'#aa623d',8,8);box(-w/2+9,-15,w-18,13,'#fec278',4);
        break;
      case 'tile':
        box(-w/2+2,-h/2+2,w-4,h-4,[red,gold,teal,blue][color%4],4,4);
        for(const y of [-72,-54,54,72])dot(0,y,4,4,white);
        box(-10,-3,20,6,ink);break;
      case 'ball':case 'bob':{
        const ball=b.art==='ball';
        dot(0,0,r-4,r-4,ball?red:'#334461',8);
        dot(0,0,r*.70,r*.70,ball?white:'#557699',5);
        dot(0,0,r*.38,r*.38,ball?red:gold,5);
        dot(-.34*r,-.47*r,r*.15,r*.095,'#ffffffbf');break;
      }
      case 'box':{
        const a=w/2-4;
        box(-a,-a,2*a,2*a,color==null?blue:[teal,red,gold][color%3],8,8);
        box(-a+13,-a+13,2*a-26,2*a-26,'#15113233',6,4);
        for(const i of [-1,1]){
          line(c,-a+10,i*(a-10),a-10,i*(10-a),18,ink);
          line(c,-a+10,i*(a-10),a-10,i*(10-a),10,color==null?'#9fbfda':white);
        }
        for(const i of [-1,1])for(const j of [-1,1])dot(i*(a-10),j*(a-10),5,5,ink);
        break;
      }
      case 'beam':
        box(-w/2+4,-13,w-8,26,teal,7,8);
        for(let i=-5;i<=5;i++)dot(64*i,0,5,5,white);
        dot(0,0,25,25,gold,7);dot(0,0,9,9,ink);break;
      case 'rest':
        box(-40,-h/2+4,80,h-8,'#734451',8,8);
        for(let i=-1;i<=1;i++)line(c,-23,i*34+10,23,i*34-10,12,gold);
        break;
      case 'vase':vase();break;
      case 'piece':
        c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip();
        c.translate(-74*(b.col-.5),-66*(b.row-1));vase();
        c.translate(74*(b.col-.5),66*(b.row-1));
        c.strokeStyle=ink;c.lineWidth=7;c.strokeRect(-w/2,-h/2,w,h);break;
    }
  }
  c.save();c.translate(x,y);c.scale(s*flip/1000,s/1000);
  for(const b of objects)if(b.art&&b.art!=='bench'){
    const alpha=clamp(1+b.y/670);
    dot(b.x,4,(b.r||b.w*.54)*(1.15-alpha*.15),9,'rgba(41,32,54,'+(.18*alpha)+')');
  }
  for(const j of sim.joints){
    const b=objects.find(v=>v.id===j.id);
    if(j.length){
      line(c,j.x,j.y,j.x,-3000,16,ink);
      line(c,j.x,j.y,b.x,b.y,12,ink);line(c,j.x,j.y,b.x,b.y,4,gold);
      dot(j.x,j.y,32,32,teal,7);dot(j.x,j.y,12,12,white);
    }else{
      path(c,[[j.x-92,-4],[j.x-11,j.y-7],[j.x+11,j.y-7],[j.x+92,-4]]);
      fillStroke(c,red,8,ink);
    }
  }
  for(const b of objects)if(b.art)at(b,()=>art(b));
  c.restore();
  const actor=drawActor(c,o);
  c.save();c.translate(x,y);c.scale(s*flip/1000,s/1000);
  if(debug)for(const b of objects)at(b,()=>{
    if(b.r)ellipse(c,0,0,b.r,b.r);else{c.beginPath();c.rect(-b.w/2,-b.h/2,b.w,b.h)}
    c.strokeStyle='#ec1578';c.lineWidth=3;c.stroke();
  });
  for(const e of sim.events){
    const u=(t-e.t)/.16;
    if(e.kind!=='hit'||u<0||u>=1||(!debug&&e!==sim.impact&&!(sequence==='domino'&&e.speed>170&&e.a!=='bench')))continue;
    c.globalAlpha=1-u;
    if(debug)dot(e.x,e.y,11,11,'#ec1578',3);
    else for(const sign of [-1,1])for(const a of [.49,1.04]){
      const dx=sign*Math.cos(a),dy=-Math.sin(a),d=30+90*u;
      for(const [width,col] of [[14,ink],[8,gold]])line(c,e.x+d*dx,e.y+d*dy,e.x+(d+34)*dx,e.y+(d+34)*dy,width,col);
    }
  }
  c.restore();
  return {actor,objects,events:sim.events};
}
