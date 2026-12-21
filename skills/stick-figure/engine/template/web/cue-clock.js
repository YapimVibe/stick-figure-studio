// A monotone Hermite map from shot time to native animation time. Only
// named anchors change the speed. Other cues are located on the same curve.
const StickCueClock=(()=>{
  function bind(plan,targets={},duration=plan.duration){
    if(!Number.isFinite(plan.duration)||plan.duration<=0||!Number.isFinite(duration)||duration<=0||
       !targets||typeof targets!=='object'||Array.isArray(targets))
      throw RangeError('Invalid cue clock');
    const nodes=[{x:0,y:0},{x:duration,y:plan.duration}];
    for(const [name,time] of Object.entries(targets)){
      const at=plan.cues[name];
      if(!Object.hasOwn(plan.cues,name)||!Number.isFinite(at)||!Number.isFinite(time)||
         time<=0||time>=duration||at<=0||at>=plan.duration)
        throw RangeError('Expected an interior cue: '+name);
      nodes.push({x:time,y:at});
    }
    nodes.sort((a,b)=>a.x-b.x);
    const rates=[];
    for(let j=1;j<nodes.length;j++){
      const a=nodes[j-1],b=nodes[j];
      if(!(a.x<b.x&&a.y<b.y))throw RangeError('Cue order must be preserved');
      rates.push((b.y-a.y)/(b.x-a.x));
    }
    for(const [i,n] of nodes.entries()){
      const a=rates[i-1]??rates[0],b=rates[i]??a;
      n.slope=2*a*b/(a+b);
    }
    function source(time){
      if(!Number.isFinite(time))throw RangeError('Invalid shot time');
      if(time<=0)return 0;
      if(time>=duration)return plan.duration;
      const i=nodes.findIndex(n=>n.x>=time);
      const a=nodes[i-1],b=nodes[i],h=b.x-a.x,u=(time-a.x)/h;
      if(time===b.x)return b.y;
      return a.y+(b.y-a.y)*u*u*(3-2*u)+h*u*(1-u)*((1-u)*a.slope-u*b.slope);
    }
    function locate(at){
      if(!Number.isFinite(at)||at<0||at>plan.duration+1e-8)throw RangeError('Invalid source cue');
      const exact=nodes.find(n=>n.y===at);
      if(exact)return exact.x;
      let lo=0,hi=duration;
      for(let i=0;i<52;i++){
        const t=(lo+hi)/2;
        if(source(t)<at)lo=t;else hi=t;
      }
      return hi;
    }
    const cues=Object.fromEntries(Object.entries(plan.cues).map(([k,v])=>[k,locate(v)]));
    return {duration,source,cues,locate};
  }
  return Object.freeze({bind});
})();
