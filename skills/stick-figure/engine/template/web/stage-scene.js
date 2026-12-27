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
  // How firmly each hand is committed to an object. Body types may move free
  // hands with the shoulders but must leave a committed hand where it is.
  function contacts(state,a,desk){
    const out={L:a.pose.contact?.L??0,R:a.pose.contact?.R??0};
    for(const k of ['L','R']){
      const [u,v]=a.pose.arms[k].end,x=a.x+a.flip*u;
      for(const p of state.props){
        const dx=p.half*Math.cos(p.angle),dy=p.half*Math.sin(p.angle);
        for(const s of [-1,1]){
          const w=clamp((190-Math.hypot(x-p.center[0]-s*dx,v-p.center[1]-s*dy))/140);
          out[k]=Math.max(out[k],w*w*(3-2*w));
        }
      }
    }
    if(desk)out.R=Math.max(out.R,clamp(a.pose.props.reach??1));
    return out;
  }
  function render(c,state,plan,camera,{flip=1,drawActor=drawStick,drawSet=room,
    drawTable=table,drawObject=StickPickup.object,
    drawEffect=(c,p)=>(p.origin?GagMotions:StickInteractions).draw(c,p)}={}){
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
      for(const p of state.interactions??[])if(!p.foreground)drawEffect(c,p);
      const matrix=c.getTransform();
      // Interactions may move an actor in depth. Equal depths keep cast order.
      for(const [i,a] of [...state.actors.entries()].sort(([,p],[,q])=>(p.z??0)-(q.z??0))){
        const desk=state.stations.find(s=>s.actor===i);
        drawActor(c,{hat:'none',belt:false,cols:[palette[i%palette.length],'#fff1d2'],...a.style,
          x:a.x,y:a.y??0,s:1000*(a.scale??1),flip:a.flip,t:state.source,time:state.time,sceneCues:plan.clock.cues,contact:contacts(state,a,desk),sequence:'sceneActor',physics:{pose:a.pose},
          armInFront:a.action==='phone'||a.action==='wave',
          prop(ctx,k){
            if(desk&&k==='R'){
              ctx.save();try{ctx.setTransform(matrix);station(desk,StickDeskArt.object)}finally{ctx.restore()}
            }
          },
          hand(ctx,k,end){
            const h=a.pose.props.hands[k];
            ctx.save();ctx.translate(...end);ctx.rotate(-a.pose.lean);ctx.scale(.001,.001);
            if(h.size){const z=1+(h.size-1)*.62;ctx.scale(z,z)}
            StickStage.hand(ctx,h.grip,h.turn,{point:h.point??0,pose:h.pose});ctx.restore();
          }});
      }
      for(const p of state.interactions??[])if(p.foreground)drawEffect(c,p);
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
      // Leaps and falls need more room than a standing figure.
      const gags=plan.beats.flatMap(b=>b.commands.filter(c=>c.motion).map(c=>{
        const a=b.actors[c.actor],e=GagMotions.extent(c.motion,c.distance,a.style);
        return {x:e.x.map(v=>a.x+a.flip*v),top:e.top};
      }).concat(b.commands.filter(c=>c.interaction).map(c=>{
        const a=b.actors[c.actor],e=StickInteractions.extent(c.interaction,c.to==null?undefined:Math.abs(b.actors[c.to].x-a.x));
        return {x:e.x.map(v=>a.x+a.flip*v),top:e.top};
      })));
      if(gags.length){
        const lo=Math.min(min-370,...gags.flatMap(g=>g.x)),hi=Math.max(max+370,...gags.flatMap(g=>g.x));
        fixed.cx=(lo+hi)/2;fixed.z=Math.min(fixed.z,970/(hi-lo),930/(-Math.min(...gags.map(g=>g.top))-470));
      }
      camera=()=>({...fixed});
    }
    // Who does what and when, on the scene clock, for renderers that add layers.
    const commands=Object.freeze(plan.beats.flatMap(b=>b.commands.map(c=>{
      const {id,action,actor,to,motion,interaction,distance}=c,from=b.actors[actor];
      const start=clock.cues[id+'.start'],duration=clock.cues[id+'.end']-start;
      return Object.freeze({id,action,actor,to,motion,interaction,distance,start,duration,from,
        gap:to==null?undefined:Math.abs(b.actors[to].x-from.x)});
    })));
    return Object.freeze({duration:clock.duration,frames,cues:clock.cues,commands,sample,camera,
      draw(ctx,time,options){
        const state=sample(time);
        render(ctx,{...state,time},plan,camera(time),options);
        return state;
      }});
  }
  return Object.freeze({compile});
})();
