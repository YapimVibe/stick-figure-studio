// Render the prop in the same stage as the joints. The near fingers are last.
const StickDeskArt=(()=>{
  'use strict';
  const red='#c04439',cream='#fff1cb',gold='#f9bf5b',blue='#24425c',edge='#262334';
  const rect=(c,x,y,w,h,r,col,l=0)=>{rrect(c,x,y,w,h,r);fillStroke(c,col,l,edge)};
  const dot=(c,x,y,r,col,l=0)=>{circle(c,x,y,r);fillStroke(c,col,l,edge)};
  function at(c,point,angle,fn){
    c.save();try{c.translate(...point);c.rotate(angle);fn()}finally{c.restore()}
  }
  function set(c,p){
    const {action}=p;
    if(action==='dial'){
      rect(c,175,-842,424,837,26,'#384251',10);
      rect(c,185,-836,404,794,23,'#647580',8);
      rect(c,212,-804,350,612,20,'#3f505a',9);
      rect(c,226,-790,322,584,18,'#536473',5);
      for(const y of [-747,-320])rect(c,538,y,46,96,9,'#a2b0af',6);
      for(const x of [246,524])for(const y of [-769,-228])dot(c,x,y,8,'#b4c1bd',3);
      for(const x of [278,304,330,356])rect(c,x,-708,14,36,4,'#2a3842');
      rect(c,468,-606,24,178,12,'#b6c0b7',6);
      for(const y of [-586,-450])dot(c,480,y,10,'#6d807d',3);
      dot(c,...p.center,94,'#263445',7);dot(c,...p.center,82,'#b7c6bd',4);
      return;
    }
    const top=action==='gavel'?-377:-395;
    for(const x of [194,471])rect(c,x,top+28,37,-top-32,6,'#704134',8);
    rect(c,180,top+32,343,68,6,'#8c5140',7);
    rect(c,136,top+3,421,45,8,'#c68753',6);
    line(c,150,top+12,541,top+12,4,'#ffda99');
    if(action==='cards')rect(c,145,-482,352,101,11,'#214b50',6);
    if(action==='gavel'){
      rect(c,308,-394,145,18,7,'#7d4433',8);
      rect(c,325,-394,111,10,4,'#c49158');
    }
    if(action==='phone'){
      rect(c,185,-443,172,44,8,'#313c48',7);
      rect(c,211,-449,120,14,5,'#829593',4);
      for(let i=0;i<3;i++)dot(c,243+25*i,-420,6,i===0?red:cream);
      rect(c,403,-625,132,224,11,'#52626a',7);
      rect(c,416,-609,106,117,8,'#172c32',5);
      const pulse=.5+.5*Math.sin(p.f*.24);
      for(let i=0;i<3;i++)line(c,433,-584+i*21,506-8*i,-584+i*21,6,'#8fba98');
      dot(c,468,-447,18,pulse>.5?red:'#8c4239',5);
      dot(c,467,-447,9,pulse>.5?'#ffd1a6':'#ee7552');
    }
    if(action==='circle'||action==='stamp'){
      rect(c,199,-492,236,122,6,'#c3aa82',5);
      rect(c,193,-498,236,121,6,cream,5);
      line(c,217,-474,293,-474,8,blue);
      for(let j=0;j<3;j++){
        line(c,215,-451+j*22,250,-451+j*22,5,'#bca47e');
        line(c,373,-451+j*22,406,-451+j*22,5,'#bca47e');
      }
      if(action==='circle'){
        for(let i=0;i<5;i++)rect(c,273+i*17,-432,10,21,3,i===3?red:blue);
        if(p.progress>0){
          c.beginPath();c.ellipse(...p.center,62,34,0,-Math.PI/2,TAU*p.progress-Math.PI/2);
          c.strokeStyle=red;c.lineWidth=7;c.lineCap='round';c.stroke();
        }
      }else if(p.print){
        at(c,[307,-404],-.13,()=>{
          circle(c,0,0,28);fillStroke(c,null,6,red);
          line(c,-13,0,-4,10,6,red);line(c,-4,10,15,-11,6,red);
        });
      }
    }
  }
  function object(c,p,flip){
    if(p.action==='cards'){
      const order=[2,1,0].filter(i=>i!==p.index).concat(p.index);
      for(const i of order)at(c,p.cards[i].point,p.cards[i].angle,()=>{
        rect(c,-26,-40,52,80,6,cream,4);rect(c,-20,-34,40,68,4,blue);
        dot(c,0,0,17,gold);
        c.scale(flip,1);c.fillStyle=edge;c.textAlign='center';c.textBaseline='middle';
        c.font='bold 26px sans-serif';c.fillText(String(i+1),0,1);
      });
    }else if(p.action==='dial'){
      at(c,p.center,p.angle,()=>{
        for(let i=0;i<32;i++){
          line(c,0,-77,0,i%4?-69:-61,i%4?3:5,edge);c.rotate(TAU/32);
        }
        dot(c,0,0,56,'#6e7c82',5);dot(c,0,0,34,'#9daaa2',4);
        line(c,-28,0,-8,0,7,red);dot(c,-48,0,17,gold,5);
      });
      path(c,[[305,-638],[331,-638],[318,-620]]);fillStroke(c,red,3,edge);
    }else if(p.action==='phone'){
      const [x,y]=p.socket,xx=x+96*Math.cos(p.angle)-26*Math.sin(p.angle),yy=y+96*Math.sin(p.angle)+26*Math.cos(p.angle);
      c.beginPath();c.moveTo(xx,yy);c.bezierCurveTo(xx+107,yy+149,382,-234,341,-423);
      c.strokeStyle=edge;c.lineWidth=7;c.stroke();
      at(c,p.socket,p.angle,()=>{
        for(const [color,width] of [[edge,36],['#4f6668',24]]){
          c.beginPath();c.moveTo(-97,20);c.quadraticCurveTo(0,-22,97,20);c.lineWidth=width;c.strokeStyle=color;c.stroke();
        }
        for(const side of [-1,1]){
          rect(c,side*96-25,-3,50,38,12,'#536a6e',6);
          rect(c,side*96-29,20,58,18,6,'#263545',5);
        }
      });
    }else if(p.action==='circle'){
      at(c,p.tip,-p.angle,()=>{
        rect(c,-8,-161,16,139,5,red,4);
        path(c,[[-9,-24],[9,-24],[0,0]]);fillStroke(c,'#d2a967',3,edge);
        dot(c,0,-2,4,red);
      });
    }else if(p.action==='gavel'){
      at(c,p.socket,p.angle,()=>{
        rect(c,-47,-11,188,22,10,'#9d5b3d',6);
        rect(c,99,-46,60,92,9,'#7e4830',6);rect(c,97,-15,64,30,5,gold,4);
        for(const y of [-51,34])rect(c,86,y,86,17,5,'#935133',6);
      });
    }else{
      at(c,p.socket,0,()=>{
        rect(c,-13,0,26,50,7,'#8d4134',6);dot(c,0,-4,29,'#c65f45',6);
        rect(c,-49,43,98,22,4,'#704638',6);rect(c,-46,64,92,7,2,red,4);
      });
    }
  }
  function draw(c,o,{drawActor=drawStick,drawSet=set,drawObject=object}={}){
    const params={...o,sequence:'desk'},m=StickSequence.pose(params),p=m.props;
    c.save();
    let matrix;
    try{
      c.translate(o.x,o.y);c.scale(m.flip*m.s/1000,m.s/1000);
      matrix=c.getTransform();drawSet(c,p,m.flip);
    }finally{c.restore()}
    return drawActor(c,{hat:'none',belt:false,...params,armInFront:p.action==='phone',
      prop(ctx,k,...rest){
        if(k==='R'){
          ctx.save();try{ctx.setTransform(matrix);drawObject(ctx,p,m.flip)}finally{ctx.restore()}
        }
        o.prop?.(ctx,k,...rest);
      },
      hand(ctx,k,end){
        if(k==='L')return StickSequence.drawHand(ctx,m,k,end);
        ctx.save();ctx.translate(...end);ctx.rotate(-m.lean);ctx.scale(.001,.001);
        StickStage.hand(ctx,lerp(.88,p.grip,p.reach),.56+.35*p.angle);ctx.restore();
      }});
  }
  return Object.freeze({draw,set,object});
})();
