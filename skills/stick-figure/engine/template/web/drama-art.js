// Shared grip and weather art. These functions use the local 1000-unit stage.
const StickStage=(()=>{
  'use strict';
  const {sin,cos,PI}=Math;
  const ink='#201e31',gold='#ffbe48',red='#e95533',paper='#fff5d9',steel='#90bccb';
  const D=StickDrama;
  function at(c,x,y,r,fn){
    c.save();c.translate(x,y);c.rotate(r);fn();c.restore();
  }
  function box(c,x,y,w,h,color,r=0,l=0){rrect(c,x,y,w,h,r);fillStroke(c,color,l,ink)}
  function dot(c,x,y,r,color,l=0){circle(c,x,y,r);fillStroke(c,color,l,ink)}
  function poly(c,points,color,l=0){path(c,points);fillStroke(c,color,l,ink)}
  function glow(c,x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color+'cc');g.addColorStop(1,color+'00');
    dot(c,x,y,r,g);
  }
  // Grip is 0 for an open hand and 1 for a closed fist. Finger pads wrap
  // in sequence around the local x axis of a handle. The thumb closes last.
  function hand(c,grip,angle=0){
    const g=clamp(grip);
    at(c,0,0,angle,()=>{
      dot(c,-6,0,26,paper,6);
      for(let i=0;i<4;i++){
        const curl=clamp(1.34*g-.10*i),x=i*13-19;
        const length=[37,43,38,29][i];
        const base=[x,-8],joint=[x+10*(1-curl),-19-9*(1-curl)];
        const tip=[joint[0]+(1-curl)*(22-i*2),lerp(-length-13,7,curl)];
        for(const [w,col] of [[17,ink],[10,paper]]){
          line(c,...base,...joint,w,col);line(c,...joint,...tip,w,col);
        }
      }
      for(const [w,col] of [[23,ink],[14,paper]])
        line(c,-21,14,-4+13*g,21-23*g,w,col);
    });
  }
  function blade(c,a){
    if(a.weapon==='staff'){
      box(c,-218,-12,a.reach+218,24,'#c26536',9,7);
      for(const x of [-203,-150,107,a.reach-35])box(c,x,-14,22,28,gold,5,4);
      line(c,-102,0,44,0,17,ink);
      for(let i=0;i<10;i++)line(c,-110+i*16,-9,-99+i*16,9,5,'#a07350');
    }else{
      const knife=a.weapon==='knife',length=knife?214:a.reach;
      box(c,-56,-14,110,28,'#693c49',9,8);
      for(const x of [-45,-28,-11,6,23])line(c,x,-11,x+9,10,5,gold);
      poly(c,[[49,-21],[length-48,-19],[length,-5],[length-42,16],[49,23]],'#e8ffff',8);
      poly(c,[[53,2],[length-10,-5],[length-44,12],[53,18]],steel);
      box(c,40,-42,20,84,gold,9,7);
      dot(c,-55,0,14,gold,6);
    }
  }
  function lantern(c,{handle:[x,y],angle},t){
    at(c,x,y,angle,()=>{
      glow(c,0,137,240,'#ffae24');
      line(c,-39,0,39,0,19,ink);
      for(const sign of [-1,1])line(c,sign*37,0,sign*63,53,12,ink);
      box(c,-78,50,156,160,'#fc6633',30,9);
      box(c,-58,56,116,146,'#ffbe3a',25);
      glow(c,0,132,102+sin(9*t)*7,'#ffed8d');
      for(let j=0;j<4;j++)line(c,-75,75+37*j,75,75+37*j,5,'#8d4025');
      for(const h of [44,195])box(c,-68,h,136,22,ink,6);
      for(let i=-1;i<=1;i++)line(c,0,216,i*15,249,9,red);
      dot(c,0,220,13,gold,4);
    });
  }
  function fire(c,t,{wind=0,seed=18}={}){
    const rand=rng(seed);
    for(let i=0;i<26;i++){
      const life=1.24+rand()*.68,u=(t/life+rand())%1;
      const x=wind*327*u*u+sin(u*9+rand()*2)*u*78;
      c.save();c.globalAlpha*=.31*(1-u);
      dot(c,x,-101-628*u,21+u*118,'#6a6980');c.restore();
    }
    glow(c,0,-98,339+16*sin(t*12),'#ff771f');
    for(let j=0;j<3;j++){
      const w=[108,79,44][j],h=[269,204,123][j];
      const points=[];
      for(let i=0;i<=40;i++){
        const u=i/40,k=PI*u;
        const flame=sin(k)**.59*(.79+.16*sin(9*k+9*t+j)+.09*cos(11*k-6*t));
        points.push([-w*cos(k)+wind*flame*93+23*sin(t*8+u*7)*flame,-h*flame]);
      }
      poly(c,points,[red,'#ffa426','#fff09b'][j]);
    }
    for(let j=0;j<23;j++){
      const u=(rand()+t*(.7+rand()))%1;
      dot(c,wind*148*u+(rand()-.5)*192+u*45*sin(j+t*6),-26-u*360,5*(1-u)+1,gold);
    }
  }
  function rain(c,t,{wind=0,seed=19,density=150,width=1600,height=1900}={}){
    const rand=rng(seed);
    for(let i=0;i<density;i++){
      const z=.45+rand()*.55;
      const phase=rand()+t*(1.1+z*.58),u=phase%1;
      const x=(rand()-.5)*width+wind*height*.34*(u-.5),y=height*(u-1);
      const length=71*z;
      line(c,x-wind*.34*length,y-length,x,y,3*z,i%3?'#b2efff90':'#f8ffffa1');
      if(u<.2){
        ellipse(c,x+wind*height*.34,rand()*105,190*u+4,28*u+2);
        fillStroke(c,null,3,'#e9ffff88');
      }
    }
  }
  function water(c,t,{wind=0,seed=29,width=2400,splashes=[]}={}){
    const rand=rng(seed),wave=x=>6*sin(x*.013+t*4)+3*cos(x*.028-t*6);
    const surface=[];
    for(let i=0;i<=100;i++){
      const x=(i/100-.5)*width;surface.push([x,wave(x)]);
    }
    poly(c,[...surface,[width/2,1400],[-width/2,1400]],'#19647c');
    path(c,surface,false);fillStroke(c,null,7,'#70c3d0');
    for(let j=0;j<184;j++){
      const x=(rand()-.5)*width+22*sin(t*4+j),y=17+rand()*920;
      const w=15+rand()*99;
      line(c,x,y,x+w,y+3*sin(j+3*t),3+rand()*6,Math.abs(x-286)<132?'#ffba5e88':'#a6fcff55');
    }
    for(const [start,x] of splashes){
      const u=t-start;
      for(let j=0;j<28;j++){
        const vx=(rand()-.5)*990+wind*61,vy=323+rand()*547,r=4+rand()*11;
        const y=-vy*u+995*u*u;
        if(u>=0&&y<0)dot(c,x+vx*u,y,r,'#cdf6ef');
      }
      if(u>=0&&u<.9){
        c.save();c.globalAlpha*=1-u/.9;
        ellipse(c,x,12,12+u*382,3+18*u);fillStroke(c,null,10,'#fff9dc');c.restore();
      }
    }
  }
  function storm(c,t,wind,seed){
    const drops=[[28/30,-293],[66/30,-186]];
    box(c,-23,53,47,471,'#9a4630',5,9);
    fire(c,t,{wind,seed});
    box(c,-159,-16,318,74,'#503a45',19,10);
    box(c,-179,-22,358,33,steel,9,8);
    for(const x of [-110,-55,0,55,110])dot(c,x,29,9,gold);
    return drops;
  }
  function weather(c,t,wind,seed){
    let drops;
    at(c,286,-410,0,()=>{drops=storm(c,t,wind,seed)});
    water(c,t,{wind,seed,width:2600,splashes:drops});
    for(const [time,x] of drops){
      const u=t-time;
      if(u<0){
        const y=1970*u+757*u*u;
        if(u>-1.27)dot(c,x+170*u,y-28,27,steel,6);
      }
    }
    rain(c,t,{wind,seed,density:185,width:2500});
  }
  function spec(o){
    const n=o.sequence,second=D.gap[n];
    D.param(n,o.physics);
    if(n==='storm')return [];
    const base={...o,s:1000,x:0,y:0,flip:1,partner:false};
    return second?[base,{...base,partner:true,x:second,flip:-1}]:[base];
  }
  function tip(m){
    const [x,y]=m.world(m.arms.R.end),{angle,reach=214}=m.props;
    return [x+m.flip*cos(angle)*reach,y+sin(angle)*reach];
  }
  function cross(a,b){
    const [x,y]=a.world(a.arms.R.end),[u,v]=b.world(b.arms.R.end);
    const m=Math.tan(a.props.angle),n=-Math.tan(b.props.angle);
    const px=(v-y+m*x-n*u)/(m-n);
    return [px,y+m*(px-x)];
  }
  function flash(c,x,y,u){
    if(u<0||u>=1)return;
    c.save();c.globalAlpha*=1-u;
    for(let i=0;i<7;i++){
      const a=i*2*PI/7,d=35+u*104,r=d+(i%2?30:60);
      for(const [width,col] of [[13,ink],[7,gold]])line(c,x+d*cos(a),y+d*sin(a),x+r*cos(a),y+r*sin(a),width,col);
    }
    c.restore();
  }
  function scenery(c,n,v){
    if(n==='wall'){
      box(c,567,-1136,200,1132,'#3c4e68',4,8);
      for(let i=0;i<9;i++){
        box(c,572,-123-125*i,188,117,i%2?'#8295ac':'#64748b',9,5);
        line(c,591,-39-125*i,612,-70-125*i,6,'#a2bbbf');
      }
      box(c,548,-1140,244,40,ink,6);
    }
    if(n==='tumble'){
      const {count,edge,width}=D.stairs;
      for(let j=0;j<=count;j++){
        const left=j?edge+(j-1)*width:-2700,right=j<count?edge+j*width:4800;
        box(c,left,j*v,right-left,3400,'#36455d');
        box(c,left,j*v+4,right-left,37,'#79869b',2,6);
        box(c,left,j*v+6,right-left,9,'#d4cbaf');
        if(j<count)dot(c,right-25,j*v+23,6,gold);
      }
    }
    if(n==='lantern'){
      for(const x of [207,379])box(c,x,-88,21,84,'#ae573b',4,7);
      box(c,178,-100,251,34,'#f2a353',7,9);
    }
  }
  function draw(c,options,{drawActor=drawStick,companion={},debug=false}={}){
    const o={t:0,flip:1,s:400,hat:'none',belt:false,shadow:false,...options};
    const {x,y,s,flip,sequence:n,t,physics}=o;
    if(![x,y,s,t].every(Number.isFinite)||s<=0||Math.abs(flip)!==1)throw Error('Invalid stage');
    const v=D.param(n,physics),actors=spec(o),cast=[],events=D.events(n,physics);
    c.save();c.translate(x,y);c.scale(flip*s/1000,s/1000);
    if(n==='storm')weather(c,t,v,o.seed??29);
    scenery(c,n,v);
    for(const q of actors){
      const m=StickSequence.pose(q),a=m.props;
      if(n!=='tumble'){
        ellipse(c,m.x,7,162,17);fillStroke(c,'#23163544',0);
      }
      if(n==='lantern')lantern(c,a,t);
      const opts={...q,...(q.partner?{cols:['#087f87','#79d7bf'],...companion}:{})};
      const hooks={};
      if(a.weapon||n==='lantern'||n==='exchange'){
        hooks.hand=(ctx,k,end)=>{
          if(k!=='R'&&a.weapon==='staff')return;
          if(k!=='R')return StickSequence.drawHand(ctx,m,k,end);
          at(ctx,...end,-m.lean,()=>{
            ctx.scale(.001,.001);
            if(k==='R'&&a.weapon)at(ctx,0,0,a.angle,()=>{
              blade(ctx,a);
              if(a.weapon==='staff')at(ctx,-78,0,0,()=>hand(ctx,1));
            });
            hand(ctx,a.grip??(1-.82*a.gesture),a.weapon?a.angle:n==='exchange'?.71:0);
          });
        };
      }
      cast.push(drawActor(c,{...opts,...hooks}));
    }
    if(debug)for(const m of cast)for(const k of ['L','R'])for(const chain of [m.legs[k],m.arms[k]]){
      const pts=[chain.root,chain.joint,chain.end].map(m.world);
      path(c,pts,false);fillStroke(c,null,5,'#fa497b');
      for(const pt of pts)dot(c,...pt,8,'#ffff65',3);
    }
    for(const e of events)if(e.kind==='contact'&&t>=e.t&&t<e.t+.15){
      const [a,b]=cast,h=a.world(a.arms.R.end);
      let point;
      if(n==='duel')point=cross(a,b);
      if(n==='clash')point=[h[0]+30,h[1]];
      if(n==='wall')point=[563,-452];
      if(n==='stab')point=[b.x-112,h[1]];
      if(point)flash(c,...point,(t-e.t)/.15);
    }
    c.restore();return {cast,events};
  }
  return Object.freeze({draw,hand,fire,rain,water,tip,cross,spec});
})();
