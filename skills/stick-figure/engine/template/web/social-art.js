// Draw the compiled action list in a common stage. The optional set and camera
// can be replaced independently without changing any of the contact poses.
const StickMeet=(()=>{
  'use strict';
  const {sin,cos,PI}=Math;
  const box=(c,x,y,w,h,r,col,n=0,edge=INK)=>{rrect(c,x,y,w,h,r);fillStroke(c,col,n,edge)};
  const dot=(c,x,y,r,col,n=0)=>{circle(c,x,y,r);fillStroke(c,col,n,INK)};
  const poly=(c,p,col,n=0)=>{path(c,p);fillStroke(c,col,n,INK)};
  const ramp=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
  function door(c,d){
    const x=-594;
    c.save();
    c.save();c.beginPath();c.rect(x-548,-1240,1096,1240);c.clip();
    for(const side of [-1,1]){
      c.save();c.translate(x+side*436*d.opened,0);c.scale(side,1);
      box(c,0,-1220,548,1210,7,'#703849',11);
      box(c,10,-1207,524,1193,7,'#ad5440',5);
      box(c,43,-1166,463,518,16,'#542f44',8);
      box(c,59,-1149,431,484,9,'#89c8ca');
      c.save();rrect(c,59,-1149,431,484,9);c.clip();
      for(let i=0;i<3;i++)poly(c,[[390+128*i,-1175],[455+128*i,-1175],[93+128*i,-640],[28+128*i,-640]],'#b9e1cf');
      c.restore();
      for(const u of [201,345])box(c,u,-1150,15,489,2,'#713a43');
      box(c,51,-910,445,17,3,'#713a43');
      box(c,48,-597,450,512,14,'#713242',8);
      box(c,67,-579,412,475,14,'#c96b45',6,'#eea961');
      c.restore();
    }
    const [u,v]=d.handle;
    box(c,u-22,v-99,44,197,15,'#784134',6);
    box(c,u-10,v-64,20,130,10,'#ffc94e',6);
    for(const y of [-63,63])dot(c,u,v+y,12,'#ffe58c',4);
    if(d.knock>0)for(const a of [-.8,0,.8]){
      const r=32+25*d.knock;
      line(c,x+cos(a)*r,-631+sin(a)*r,x+cos(a)*(r+32),-631+sin(a)*(r+32),8,'#ffe8a3');
    }
    c.restore();
    for(const i of [-1,1])box(c,x+548*i-30,-1264,60,1264,8,'#673e40',8);
    box(c,x-628,-1284,1256,80,11,'#964932',9);
    box(c,x-620,-1278,1240,16,6,'#e79850');
    c.restore();
  }
  function palm(c,p){
    if(p.hand!=='point'){StickStage.hand(c,p.grip,p.turn);return}
    // Unfold the index without changing the wrist pivot.
    const extension=clamp(1-p.grip/.75);
    c.save();c.rotate(p.turn);
    if(extension>0)for(const [w,col] of [[23,INK],[12,'#fff5d9']])
      line(c,-10,-12,-10,-12-74*extension,w,col);
    StickStage.hand(c,.75+.25*extension);c.restore();
  }
  function draw(c,timeline,t,{x=0,y=0,s=1000,flip=1,actors=[{},{}],drawActor=drawStick,drawDoor=door}={}){
    if(![x,y,s].every(Number.isFinite)||s<=0||Math.abs(flip)!==1)throw RangeError('Invalid meeting placement');
    const state=StickSocial.sample(timeline,t),cast=[];
    c.save();c.translate(x,y);c.scale(flip*s/1000,s/1000);
    if(state.door)drawDoor(c,state.door);
    const {action,actor}=state.clip;
    // A pat must be in front of the recipient's coat even when actor 0 leads.
    const order=action==='pat'&&actor===0?[1,0]:[0,1];
    for(const i of order){
      const m=state.pair[i],p=m.props;
      cast[i]=drawActor(c,{hat:'none',cols:i?['#eb8b3d','#ffd063']:['#168485','#76dac5'],
        ...actors[i],t,x:i?StickSocial.gap:0,y:0,s:1000,flip:i?-1:1,
        sequence:'social',physics:state,partner:!!i,
        hand(ctx,k,end){
          ctx.save();ctx.translate(...end);ctx.rotate(-m.lean);ctx.scale(.001,.001);
          if(k==='R')palm(ctx,p);
          else StickStage.hand(ctx,.81-.48*(p.far??0),-.3-(p.far??0));
          ctx.restore();
        }});
    }
    if(action==='hug'&&state.frame>20&&state.frame<86){
      // Redraw the visitor's near forearm over the other jacket. No change
      // of IK branch or ownership at the layer switch.
      const a=state.pair[0].arms.R;
      line(c,...a.joint,...a.end,28,INK);
      c.save();c.translate(...a.end);palm(c,state.pair[0].props);c.restore();
    }
    c.restore();return {cast,state};
  }
  function cabin(c,t,timeline){
    const wall=c.createLinearGradient(0,-1820,0,0);
    wall.addColorStop(0,'#173549');wall.addColorStop(.65,'#48857b');wall.addColorStop(1,'#95aa7c');
    box(c,-3400,-2600,6500,2600,0,wall);
    // Mountain sunset visible beyond the sliding panes and the arch.
    function view(x,w,arched){
      c.save();c.translate(x,0);
      if(arched){
        c.beginPath();c.arc(0,-985,w/2,PI,2*PI);c.lineTo(w/2,-251);c.lineTo(-w/2,-251);c.closePath();
        c.lineWidth=73;c.strokeStyle='#372e40';c.stroke();c.lineWidth=47;c.strokeStyle='#d38a50';c.stroke();
      }else {c.beginPath();c.rect(-w/2,-1210,w,1205)}
      c.clip();
      const sky=c.createLinearGradient(0,-1450,0,-510);
      sky.addColorStop(0,'#509aca');sky.addColorStop(.55,'#ffb87e');sky.addColorStop(1,'#ffdb97');
      box(c,-600,-1650,1200,1720,0,sky);
      dot(c,13,-1105,105,'#fff3b9');
      for(const [u,v,d] of [[-289,-1179,115],[120,-1010,134],[-150,-933,68]]){
        box(c,u+7*t,v,d,17,9,'#fff3bdaf');
      }
      for(let j=0;j<3;j++){
        const pts=[[-600,0]];
        for(let u=-600;u<=600;u+=14)pts.push([u,-815+j*145+sin(u*.009+j*9)*81+cos(u*.023+j*1.5)*34]);
        pts.push([600,0]);poly(c,pts,['#af7880','#806282','#445679'][j]);
      }
      const r=rng(871);
      for(let i=0;i<18;i++){
        const u=i*67-574,v=-282-r()*345;
        for(let j=0;j<4;j++)poly(c,[[u,v+56*j],[u-42-13*j,v+138+j*55],[u+42+13*j,v+138+j*55]],'#21465c');
        box(c,u-9,v+248,18,400,0,'#21465c');
      }
      if(arched)for(const u of [-303,303])box(c,u,-1500,23,1340,0,'#8d5148');
      c.restore();
    }
    if(timeline.door)view(-594,1100,false);
    else view(-594,1010,true);
    view(414,750,true);
    box(c,1,-282,824,55,11,'#904435',8);box(c,10,-279,802,13,6,'#ffc267');
    // Amber wall lamps and a small plant.
    for(const x of [-1357,986]){
      line(c,x,-2100,x,-1225,9,INK);
      const glow=c.createRadialGradient(x,-1190,18,x,-1190,201);
      glow.addColorStop(0,'#ffcd60c0');glow.addColorStop(1,'#ffcb4700');
      dot(c,x,-1190,201,glow);
      dot(c,x,-1190,46,'#fff4a3',7);
      poly(c,[[x-104,-1201],[x-37,-1285],[x+37,-1285],[x+104,-1201]],'#e56436',8);
    }
    box(c,-3300,-201,6300,201,0,'#df9864');
    for(let i=-22;i<22;i++)box(c,i*158,-200,9,200,0,'#af5d42');
    box(c,-3300,-207,6400,13,0,'#ffd98b');box(c,-3300,-34,6400,34,0,'#9d5745');
    box(c,-3300,0,6400,2000,0,'#eaba7b');
    for(let i=-20;i<21;i++)line(c,i*226,0,i*1100,1650,5,'#cb885a');
    for(const y of [64,155,284,485,750,1134])line(c,-3100,y,3100,y,4,'#b37953');
    for(const k of [-1,1]){
      const x=k<0?-1410:1035;
      for(let j=-2;j<3;j++){
        const u=x+j*66,v=-380-162*cos(j);
        line(c,x,-158,u,v,10,'#163e3d');
        ellipse(c,u,v,57,124,.43*j);fillStroke(c,j%2?'#4caa67':'#8ec858',7,'#173e42');
        line(c,x+j*48,-296,u,v-40,5,'#356440');
      }
      poly(c,[[x-110,-236],[x+110,-236],[x+79,-6],[x-79,-6]],'#b64d39',8);
      box(c,x-130,-241,260,51,9,'#f28548',9);
      line(c,x-83,-130,x+83,-130,18,'#ffcf71');
    }
  }
  function hair(c,x,y){
    c.save();c.translate(x,y);
    for(const [u,v,r] of [[-.135,-.119,.061],[-.088,-.166,.061],[-.025,-.184,.058],[.048,-.156,.055]]){
      dot(c,u,v,r,'#613733',.011);
    }
    c.restore();
  }
  function knit(c,x,y){
    c.save();c.translate(x,y);c.rotate(-.15);
    dot(c,-.05,-.27,.047,'#ffcf5c',.011);
    ellipse(c,-.01,-.174,.159,.079);fillStroke(c,'#e14d42',.012);
    box(c,-.182,-.161,.348,.052,.019,'#a63743',.011);
    for(let i=-3;i<=3;i++)line(c,i*.042,-.153,i*.042,-.118,.005,'#ff9472');
    c.restore();
  }
  const castStyle=[{headwear:knit,cols:['#147f7e','#71d7c1']},{headwear:hair,cols:['#d96b38','#ffbb49']}];
  function view(timeline,t,follow=true){
    if(!follow)return timeline.door?{center:-163,y:-528,zoom:.81}:{center:285,y:-530,zoom:.83};
    const state=StickSocial.sample(timeline,t),f=state.frame;
    if(state.clip.action==='enter'){
      const x=state.pair[0].hip[0],go=ramp(f,55,79),stop=ramp(f,106,149);
      return {center:x+138+147*stop,y:-512,zoom:1.17-.21*go-.06*stop};
    }
    const close=pulseCamera(f,StickSocial.lengths[state.clip.action]);
    const single=['ask','point','explain','shrug','laugh','wave','beckon'].includes(state.clip.action);
    const offset=single?(state.clip.actor?1:-1)*34*close:0;
    const zoom=state.clip.action==='shrug' ? -.04 : single ? .046 : .055;
    return {center:285+offset,y:-512-38*close,zoom:.90+zoom*close};
  }
  function pulseCamera(f,n){return ramp(f,0,.4*n)-ramp(f,.65*n,n)}
  function render(c,timeline,t,{follow=true,flip=1,set=cabin,actors=castStyle,drawActor=drawStick}={}){
    const {width,height}=c.canvas;
    const {center,y,zoom}=view(timeline,t,follow);
    const z=zoom*Math.min(width/(follow?1080:1920),height/(follow?1920:1080));
    c.save();c.translate(width/2,height/2);c.scale(z*flip,z);c.translate(-center,-y);
    set(c,t,timeline);
    const result=draw(c,timeline,t,{actors,drawActor});
    c.restore();return result;
  }
  return Object.freeze({draw,view,render,door,cabin,castStyle,palm});
})();
