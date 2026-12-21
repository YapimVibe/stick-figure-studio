// Optional complete staging for the daily actions. Paint in the caller's
// camera space. The motion-only API remains available via StickSequence.pose.
function drawDailyStick(c,options,{drawActor=drawStick,companion={}}={}) {
  const o={s:400,t:0,flip:1,hat:'none',belt:false,...options};
  const {s,x,y,flip,t,sequence}=o;
  const m=StickSequence.pose(o),p=m.props;
  if(!p||o.partner)throw Error('Expected a primary daily sequence');
  const {PI}=Math;
  const ink='#232334',navy='#203b50',steel='#396070',cream='#fff3ca';
  function at(x,y,r,draw){c.save();c.translate(x,y);c.rotate(r);draw();c.restore()}
  function oval(x,y,w,h,col,lw=0){ellipse(c,x,y,w,h);fillStroke(c,col,lw,ink)}
  function box(x,y,w,h,col,r=0,lw=0){rrect(c,x,y,w,h,r);fillStroke(c,col,lw,ink)}
  function bench({x,y,width:w}){
    for(const i of [x+29,x+w-36]) {
      box(i-12,y+12,24,-y-12,steel,6,6);box(i-29,-17,58,15,navy,6,4);
    }
    box(x+9,y-251,27,262,steel,4,6);
    for(let i=0;i<3;i++)box(x-18,y-254+59*i,87,48,'#b45b36',9,7);
    box(x+4,y+4,w-8,34,'#9e573d',7,8);
    box(x+6,y+4,w-12,11,'#f4b564',4);
    for(const i of [x+30,x+w-32])oval(i,y+22,5,5,cream);
  }
  function key([x,y],up){
    at(x,y,-PI/2+up*1.34,()=>{
      line(c,0,3,0,113,24,ink);line(c,0,6,0,111,14,'#ffb72c');
      for(const i of [84,106]){line(c,0,i,23,i,20,ink);line(c,0,i,22,i,11,'#ffb72c')}
      oval(0,0,31,31,'#ffbf32',6);oval(0,0,15,15,'#86502f',4);
      line(c,-15,-15,0,-20,5,cream);
    });
  }
  function crate({base:[x,y]}){
    at(x,y,0,()=>{
      box(3,-203,197,200,'#af6039',7,6);
      for(let i=0;i<4;i++)box(16+i*43,-193,39,184,'#d78b48',2);
      for(let i=0;i<2;i++)line(c,16,-17-169*i,182,-186+169*i,21,'#703d33');
      for(let i=0;i<2;i++)line(c,16,-17-169*i,182,-186+169*i,13,'#ffbc66');
      for(const dy of [-203,-28])box(3,dy,197,25,'#e4a05a',3,6);
      box(3,-167,23,135,'#81422c',5,5);
      for(const j of [16,186])for(const dy of [-191,-15])oval(j,dy,5,5,ink);
    });
  }
  function cart({base:[x]}){
    for(const j of [x+68,x+297])at(j,-53,(x-231)/53,()=>{
      oval(0,0,49,49,steel,8);oval(0,0,30,30,cream,6);line(c,-26,0,26,0,8,ink);oval(0,0,10,10,ink);
    });
    line(c,x-47,-433,x-47,-123,23,ink);
    box(x-60,-129,434,45,steel,7,8);
    for(const [dx,y,w,h,col] of [[-16,-302,355,165,'#c06738'],[33,-455,257,145,'#599782']]){
      box(x+dx+w/2-41,y-26,82,43,navy,10,6);
      box(x+dx,y,w,h,col,18,8);line(c,x+dx,y+h*.35,x+dx+w,y+h*.35,5,'#25394b');
      for(const i of [.17,.83])box(x+dx+i*w-10,y,20,h,'#ffd183',4,5);
    }
  }
  c.save();
  c.translate(x,y);
  c.scale(flip*s/1000,s/1000);
  const stage=c.getTransform();
  if(p.seat)bench(p.seat);
  if(p.cart)cart(p.cart);
  if(p.key)key(p.key.point,clamp((t*30-36)/24));
  c.restore();
  if(p.crate)o.propBehind=(ctx,k,...args)=>{
    options.propBehind?.(ctx,k,...args);
    if(k==='R'){
      ctx.save();ctx.setTransform(stage);
      crate(p.crate);
      ctx.restore();
    }
  };
  if(p.pair){
    const other={hat:'none',belt:false,shadow:o.shadow,cols:PAL.green,...companion,
      t,sequence,s,x:m.stage([p.pair.gap,0])[0],y,flip:-flip,partner:true};
    drawActor(c,other);
  }
  drawActor(c,o);
  if(sequence==='limp'){
    const l=m.legs.R;
    const local=pt=>{const [a,b]=m.world(pt);return [(a-x)*flip*1000/s,(b-y)*1000/s]};
    const pt=local(l.joint),end=local(l.end);
    c.save();c.setTransform(stage);
    at(...pt,Math.atan2(pt[0]-end[0],end[1]-pt[1]),()=>{
      box(-22,11,44,49,'#fff7db',6,5);
      line(c,-19,31,20,19,4,'#bd947b');line(c,-19,50,20,38,4,'#bd947b');
    });
    c.restore();
  }
  return m;
}
