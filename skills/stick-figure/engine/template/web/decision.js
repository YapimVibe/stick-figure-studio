// The audience clock keeps running while the action holds. Replays sample
// the same source as the first pass, including water motion.
const StickDecision=(()=>{
  'use strict';
  function compile(o){
    const freeze=o.freezeAt??1.5,read=o.readFor??0;
    if(![freeze,read].every(Number.isFinite)||freeze<0||read<0)
      throw RangeError('Invalid freeze or reading time');
    const countdown=freeze+read,answer=countdown+3;
    const cues={freeze,countdown,ticks:[countdown,countdown+1,countdown+2],answer};
    const replay=o.replay;
    if(replay!==undefined){
      const speed=replay?.speed??.5;
      if(!replay||typeof replay!=='object'||!Number.isFinite(replay.from)||replay.from<0||
        replay.from>=freeze||!Number.isFinite(speed)||speed<=0||speed>1)
        throw RangeError('Replay requires an earlier source time and a speed in (0,1]');
      cues.replayEnd=answer+(freeze-replay.from)/speed;
    }
    const resume=cues.replayEnd??answer;
    const duration=o.duration??resume+1.5;
    if(duration<=answer||duration<resume)throw RangeError('Allow time for the answer and replay');
    const atStart=replay?.from;
    function sample(t){
      const paused=t>=freeze&&t<answer,reading=paused&&t<countdown;
      const replaying=t>=answer&&t<resume;
      const source=t<freeze?t:paused?freeze:replaying?
        lerp(atStart,freeze,(t-answer)/(resume-answer)):freeze+(t-resume);
      const count=paused&&!reading?3-cues.ticks.slice(1).filter(v=>t>=v).length:null;
      return {paused,reading,replaying,source,count,
        fraction:count===null?0:clamp(answer-t-count+1),answer:t>=answer?o.answer:null};
    }
    return {duration,cues,sample};
  }

  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  const rise=(t,a,b)=>smooth((t-a)/(b-a));
  const {sin,cos}=Math;
  let pose;
  StickSequence.extend(({foot,add,rotate})=>{
    function arm(root,a,b){
      const joint=add(root,[140*sin(a),140*cos(a)]);
      return {root,joint,end:add(joint,[130*sin(b),130*cos(b)])};
    }
    pose=(q,i)=>{
      const elapsed=q.t-q.cues.answer-.064*i;
      const before=q.cues.freeze?clamp(Math.min(q.t,q.cues.freeze)/q.cues.freeze):1;
      const notice=rise(before,.09+.15*i,.46+.15*i),prepare=rise(before,.21+.19*i,.79+.18*i);
      const correct=i===q.answer;
      const reaction=rise(elapsed,0,.48),settle=rise(elapsed,.48,.94);
      const response=reaction-.24*settle;
      const lean=.079*prepare+(correct?-.11:.063)*response;
      const hip=[13*prepare-12*response,-300+12*prepare+(correct?-9:11)*response];
      const legs={},arms={};
      for(const [side,k] of [[-1,'L'],[1,'R']]){
        const shoe=foot([side*91,-20],0,'sole');
        legs[k]={...StickAct.chain(hip,shoe.end,155,155,-1),...shoe};
        const root=add(hip,rotate([side*76,-235],lean));
        if(k==='L')arms[k]=arm(root,-.51-(i ? .58:.17)*prepare+.28*response,-.05-.4*prepare+.87*i*prepare);
        else{
          const answer=correct?1:-1;
          arms[k]=arm(root,.16+.37*prepare+answer*.48*reaction,
            .53+1.36*prepare+answer*1.17*rise(elapsed,.07,.54));
        }
      }
      const facial=correct?'joy':'doubt';
      const face=StickAct.face(before,[[0,'calm',0],[.13,'focus',.21],[.55,i?'focus':'doubt',.28]],
        [.35+.47*notice,-.28*prepare+.6*response],rise(elapsed,.015,.07)*(1-rise(elapsed,.075,.153)));
      const target=StickAct.face(0,[[0,facial,0]]);
      face.acting=face.acting.map((v,j)=>lerp(v,target.acting[j],reaction));
      const tilt=-.76*lean+(i ? .058:-.085)*prepare+(correct?-.11:.19)*response;
      return {hip,legs,arms,lean,face,tilt,offset:0,props:{}};
    };
    return {verdict:(t,{physics})=>physics.pose};
  });
  function performance(options){
    if(options!==true&&(!options||typeof options!=='object'||Array.isArray(options)))
      throw RangeError('Invalid verdict performance');
    const {actors=[],drawActor=drawStick}=options;
    if(!Array.isArray(actors)||typeof drawActor!=='function')
      throw RangeError('Expected two fixed panels');
    function frame(q){
      return {actors:[0,1].map(i=>({x:270+540*i,y:1330,s:650,flip:i?-1:1,pose:pose(q,i)}))};
    }
    function draw(c,state,t){
      return state.actors.map(({x,y,s,flip,pose},i)=>{
        const color=i?'#c7434a':'#2e65bf';
        return drawActor(c,{hat:'none',belt:false,cols:[color,color],...actors[i],
          x,y,s,flip,t,sequence:'verdict',physics:{pose},
          hand(ctx,k,end){
            ctx.save();ctx.translate(...end);ctx.rotate(-pose.lean);ctx.scale(.001,.001);
            StickStage.hand(ctx,k==='L'?1:.34,k==='L'?-2.2:1.2);
            ctx.restore();
          }});
      });
    }
    return {frame,draw};
  }
  return Object.freeze({compile,performance});
})();
