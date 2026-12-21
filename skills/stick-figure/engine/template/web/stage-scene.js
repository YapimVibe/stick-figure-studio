// A continuous stage for several actors. All drawing hooks use the same
// 1000-unit actor scale, including scenery and mirrored shots.
const StickScene=(()=>{
  'use strict';
  const palette=['#24786f','#bb5935','#425d95','#914b67','#a57426'];
  function room(c,{cx,cy,z}){
    const left=cx-550/z,right=cx+550/z,top=cy-970/z,bottom=cy+970/z;
    const g=c.createLinearGradient(0,-1400,0,0);
    g.addColorStop(0,'#f7e7bf');g.addColorStop(1,'#d3ab84');
    c.fillStyle=g;c.fillRect(left,top,right-left,bottom-top);
    c.fillStyle='#55807e';c.fillRect(left,-403,right-left,327);
    for(let x=left-left%220-220;x<right;x+=220)line(c,x,-400,x,-76,6,'#466865');
    for(const y of [-402,-84])line(c,left,y,right,y,21,'#355258');
    c.fillStyle='#bd8058';c.fillRect(left,-74,right-left,bottom+74);
    for(let y=-64;y<bottom;y+=92)line(c,left,y,right,y,4,'#ab714e');
  }
  function table(c,x){
    for(const dx of [-146,114]){
      rrect(c,x+dx,-340,32,336,6);fillStroke(c,'#854a36',8,INK);
    }
    rrect(c,x-158,-340,316,74,7);fillStroke(c,'#a25e43',8,INK);
    rrect(c,x-187,-354,374,43,10);fillStroke(c,'#d69556',8,INK);
    line(c,x-170,-342,x+170,-342,5,'#ffe0a2');
  }
  function render(c,state,plan,camera,{flip=1,drawActor=drawStick,drawSet=room,
    drawTable=table,drawObject=StickPickup.object}={}){
    if(![1,-1].includes(flip))throw RangeError('Expected flip 1 or -1');
    const {cx,cy,z}=camera;
    c.save();
    try{
      c.translate(540,960);c.scale(flip*z,z);c.translate(-cx,-cy);
      drawSet(c,camera,state);
      for(const [id,x] of plan.counters)drawTable(c,x,id);
      function station(s,draw){
        c.save();
        try{c.translate(s.x,0);c.scale(s.flip,1);draw(c,s.props,s.flip)}finally{c.restore()}
      }
      for(const s of state.stations){
        station(s,StickDeskArt.set);
        if(s.actor==null)station(s,StickDeskArt.object);
      }
      for(const p of state.props){
        c.save();
        try{
          c.translate(...p.center);c.rotate(p.angle);c.translate(-p.half,0);
          drawObject(c,p);
        }finally{c.restore()}
      }
      const matrix=c.getTransform();
      for(const [i,a] of state.actors.entries()){
        const desk=state.stations.find(s=>s.actor===i);
        drawActor(c,{hat:'none',belt:false,cols:[palette[i%palette.length],'#fff1d2'],...a.style,
          x:a.x,y:0,s:1000,flip:a.flip,t:state.source,sequence:'sceneActor',physics:{pose:a.pose},
          armInFront:a.action==='phone'||a.action==='wave',
          prop(ctx,k){
            if(desk&&k==='R'){
              ctx.save();try{ctx.setTransform(matrix);station(desk,StickDeskArt.object)}finally{ctx.restore()}
            }
          },
          hand(ctx,k,end){
            const h=a.pose.props.hands[k];
            ctx.save();ctx.translate(...end);ctx.rotate(-a.pose.lean);ctx.scale(.001,.001);
            StickStage.hand(ctx,h.grip,h.turn);ctx.restore();
          }});
      }
    }finally{c.restore()}
  }
  function compile(options){
    const plan=StickScenePlan.compile(options),{frames,clock}=plan;
    const sample=StickSceneMotion.prepare(plan);
    let camera;
    if(plan.follow){
      camera=StickCamera.bake({frames,window:10,maxZoom:1.42,targets(t){
        const {actors,props,stations}=sample(t);
        return [...actors.flatMap(a=>[[a.x,-752,279],[a.x,0,120]]),
          ...props.filter(p=>p.holders.length).map(p=>[...p.center,145]),
          ...stations.filter(s=>s.actor!=null).map(s=>[s.x+s.flip*360,-420,248])];
      }});
    }else{
      const xs=[...plan.beats.flatMap(b=>b.actors.map(a=>a.x)),
        ...plan.beats.flatMap(b=>b.commands.filter(c=>c.action==='walk').map(c=>c.x)),
        ...plan.counters.values(),...plan.stations.map(s=>s.center)];
      const min=Math.min(...xs),max=Math.max(...xs);
      const fixed={cx:(min+max)/2,cy:-470,z:Math.min(1.4,970/(max-min+740))};
      camera=()=>({...fixed});
    }
    return Object.freeze({duration:clock.duration,frames,cues:clock.cues,sample,camera,
      draw(ctx,time,options){
        const state=sample(time);
        render(ctx,state,plan,camera(time),options);
        return state;
      }});
  }
  return Object.freeze({compile});
})();
