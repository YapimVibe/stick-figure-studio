// Deterministic camera. Look both ways in source time instead of keeping
// a filter history, so a cut, reverse seek and parallel render agree.
const StickCamera=(()=>{
  const cache=new Map();
  function bounds(points){
    const b=[Infinity,Infinity,-Infinity,-Infinity];
    for(const [x,y,r=0] of points){
      b[0]=Math.min(b[0],x-r);b[1]=Math.min(b[1],y-r);
      b[2]=Math.max(b[2],x+r);b[3]=Math.max(b[3],y+r);
    }
    return b;
  }
  function bake({frames,targets,width=1080,height=1920,pad=74,maxZoom=1.48,window=7}){
    if(!Number.isInteger(frames)||frames<1||!Number.isInteger(window)||window<0||
       ![pad,width,height,maxZoom].every(Number.isFinite)||pad<0||Math.min(width,height)<=2*pad||maxZoom<=0)
      throw RangeError('Invalid shot');
    const boxes=Array.from({length:frames},(_,i)=>bounds(targets(i/30)));
    const track=boxes.map((b,i)=>{
      if(!b.every(Number.isFinite))throw RangeError('Missing target');
      let cx=0,cy=0,weight=0;
      for(let k=-window;k<=window;k++){
        const [x,y,u,v]=boxes[clamp(i+k,0,frames-1)],w=window+1-Math.abs(k);
        cx+=w*(x+u)/2;cy+=w*(y+v)/2;weight+=w;
      }
      cx/=weight;cy/=weight;
      const z=Math.min(maxZoom,(width/2-pad)/Math.max(1,cx-b[0],b[2]-cx),
        (height/2-pad)/Math.max(1,cy-b[1],b[3]-cy));
      return {cx,cy,z};
    });
    // Limit the zoom rate before and after a sudden change of direction.
    for(const dir of [1,-1]){
      for(let j=1;j<frames;j++){
        const i=dir===1?j:frames-1-j;
        track[i].z=Math.min(track[i].z,track[i-dir].z*1.012);
      }
    }
    return t=>{
      const f=clamp(t*30,0,frames-1),i=Math.floor(f),a=track[i],b=track[i+1]??a;
      return {cx:lerp(a.cx,b.cx,f-i),cy:lerp(a.cy,b.cy,f-i),z:lerp(a.z,b.z,f-i)};
    };
  }
  function targets(o){
    const pts=[];
    for(const q of StickStage.spec(o)){
      const m=StickSequence.pose(q);
      pts.push([...m.world([0,-.765]),201],[m.x,-1000*m.h,109]);
      for(const k of ['L','R']){
        const l=m.legs[k],a=m.arms[k];
        pts.push([...m.world(l.end),57],[...m.world(l.joint),15],[...m.world(a.end),39],[...m.world(a.joint),15]);
      }
      if(m.props.weapon)pts.push([...StickStage.tip(m),15]);
      if(m.props.weapon==='staff'){
        const [x,y]=m.world(m.arms.R.end),r=m.props.angle;
        pts.push([x+218*Math.cos(r),y-218*Math.sin(r),12]);
      }
      if(m.props.handle)pts.push([m.props.handle[0],m.props.handle[1]+166,113]);
    }
    if(o.sequence==='storm')pts.push([-397,-1090,40],[401,100,53]);
    if(o.sequence==='wall')pts.push([707,-493,72]);
    return pts;
  }
  function follow(o,width=1080,height=1920){
    const n=o.sequence,v=StickDrama.param(n,o.physics);
    const key=JSON.stringify([v,width,height,o.beats]);
    if(cache.get(n)?.key!==key){
      const sample=bake({frames:StickDrama.frames[n],targets:t=>targets({...o,t}),width,height,
        window:n==='tumble'?14:9,maxZoom:n==='death'?1.41:n==='tumble' ? .94 : 1.33});
      cache.set(n,{sample,key});
    }
    return cache.get(n).sample(o.t??0);
  }
  return Object.freeze({follow,bake,targets});
})();
