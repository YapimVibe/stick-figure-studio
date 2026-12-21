// Reusable channel beats, not complete films. All times are shot-local seconds.
const StickChannels=(()=>{
  'use strict';
  const profiles={
    K01:['decision','#175b40','#ffdc52'],K02:['cards','#172f4b','#edbb58'],
    K03:['dial','#41505d','#ed6759'],K04:['phone','#20313b','#fa5a4d'],
    K05:['archive','#e9d3a5','#a54131'],K06:['home','#aaa27d','#ffcf78'],
    K07:['decision','#205785','#ff9239'],K08:['circle','#f3eddd','#c93631'],
    K09:['bulb','#ffda52','#bc462e'],K10:['decision','#215a9b','#c83f51'],
    K11:['search','#142344','#ffdc78'],K12:['lab','#edf6f5','#268869'],
    K13:['inner','#e5d9f6','#8049aa'],K14:['border','#efddba','#298379'],
    K15:['word','#e8d5af','#322634'],K16:['coins','#184e43','#f2c55f'],
    K17:['rescue','#18263a','#ffc477'],K18:['gavel','#704836','#bd3d2d'],
    K19:['meeting','#bad2bf','#306952'],K20:['take','#c3c5c9','#28364c']
  };
  const ids=Object.freeze(Object.keys(profiles));
  function required(value,key){
    if(typeof value!=='string'||!value.trim())throw RangeError('Provide '+key);
    return value;
  }
  function compile(id,options={}){
    if(!Object.hasOwn(profiles,id))throw RangeError('Unknown channel '+id);
    const [kind,base,accent]=profiles[id],o={...options};
    let duration=o.duration??3,cues={},desk,pickup,cast,camera,offset=0,clock,call;
    if(o.callBeats!==undefined&&kind!=='phone')throw RangeError('Only a phone shot accepts callBeats');
    let staging,decision,verdict,lettering;
    const pitch=id==='K01'&&o.pitch?StickPitch.compile(o.pitch):null;
    if(kind==='decision'){
      if(!Array.isArray(o.choices)||o.choices.length!==2||![0,1].includes(o.answer))
        throw RangeError('Provide two choices and answer index 0 or 1');
      o.choices=o.choices.map(s=>required(s,'choice text'));
      if(id==='K07'||id==='K10'){
        decision=StickDecision.compile(o);
        ({cues,duration}=decision);
        if(o.performance&&id==='K10'){
          if(o.replay)throw RangeError('Use a separate shot for a split-screen verdict');
          verdict=StickDecision.performance(o.performance);
        }
      }else{
        const freeze=o.freezeAt??1.5,answer=freeze+3;
        if(!Number.isFinite(freeze)||freeze<0)throw RangeError('Invalid freeze time');
        cues={freeze,ticks:[freeze,freeze+1,freeze+2],answer};
        duration=o.duration??answer+1.5;
        if(duration<=answer)throw RangeError('Allow time for the answer');
      }
    }else if(['cards','dial','phone','circle','gavel'].includes(kind)){
      if(kind==='circle'){
        offset=o.rewind??0;
        if(!Number.isFinite(offset)||offset<0)throw RangeError('Invalid rewind duration');
      }
      const action=kind==='gavel'&&o.stamp?'stamp':kind;
      const seconds=o.duration==null?undefined:o.duration-offset;
      desk={action,approach:o.approach,duration:o.at===undefined?seconds:undefined};
      const p=StickDesk.plan(desk);
      if(o.approach){
        // Keep both the entrance and the far edge of the furniture inside
        // the same fixed portrait camera. Explicit actor placement wins.
        const left=300+Math.max(-p.startX,p.backstep?170:0),right=kind==='dial'?610:572;
        const s=o.actor?.s??Math.min(795,972000/(left+right));
        staging={s,x:540+(o.actor?.flip??1)*(left-right)*s/2000};
      }
      if(o.at!==undefined){
        if(!o.at||typeof o.at!=='object'||Array.isArray(o.at))throw RangeError('Expected named time targets');
        const targets={};
        for(const [key,t] of Object.entries(o.at)){
          if(!Number.isFinite(t))throw RangeError('Invalid cue time');
          targets[key]=t-offset;
        }
        clock=StickCueClock.bind(p,targets,seconds);
      }
      duration=(clock??p).duration+offset;
      cues=Object.fromEntries(Object.entries((clock??p).cues).map(([k,v])=>[k,offset+v]));
      if(offset)cues.replayEnd=offset;
      if(o.callBeats!==undefined){
        const length=cues.lower-cues.listen;
        if(!Array.isArray(o.callBeats)||o.callBeats.some(b=>!Array.isArray(b)||b.length!==4||
          !b.every(Number.isFinite)||![0,1].includes(b[0])||b[2]<=0||b[1]<b[2]||
          b[1]+b[2]>length+1e-8||b[3]<0||b[3]>55))
          throw RangeError('Phone beats must fit between listen and lower');
        call=o.callBeats.map(b=>b.slice());
      }
    }else if((kind==='home'&&!o.performance)||kind==='lab'){
      pickup={steps:1,item:kind==='home'?'letter':'vial',...o.pickup};
      const q=StickPickup.plan(pickup),seconds=q.frames/30;
      duration=o.duration??seconds;
      clock=StickCueClock.bind({duration:seconds,cues:q.cues},o.at,duration);
      cues=clock.cues;
      // Keep the whole walk and the far edge of the table in the shot.
      const left=280-q.startX,right=635;
      const s=o.actor?.s??Math.min(715,988000/(left+right));
      const flip=o.actor?.flip??1;
      staging={s,x:q.steps===1?540-29*flip:540+flip*(left-right)*s/2000};
    }else if(['meeting','inner','take'].includes(kind)){
      if(kind==='take'){
        o.take=o.take??1;
        if(![1,2,3].includes(o.take))throw RangeError('Take must be 1, 2 or 3');
        offset=.6;cues.clap=.3;
      }
      const count=kind==='meeting'?5:2;
      const actions=kind==='take'?['shrug','point','explain']:['ask','explain','shrug','point','laugh'];
      const speech=o.turns==null?o.speech:null;
      const turns=o.turns??(speech?StickCast.fromLines(speech.roles,speech.lines,speech.voices,speech):undefined)??Array.from({length:count},(_,actor)=>({actor,start:actor*1.8,duration:1.65,
        action:kind==='take'?(actor?'ask':actions[o.take-1]):actions[actor]}));
      if(!Array.isArray(turns))throw RangeError('Invalid turns');
      const last=speech?.lines.at(-1);
      const trackEnd=last?(last.end??last.e)-(speech.origin??0):0;
      cast=StickCast.compile({turns:turns.map(v=>({...v,action:v.action??(kind==='take'&&v.actor===0?actions[o.take-1]:'explain')})),
        count,trackEnd,inner:kind==='inner',tone:kind==='take'?o.take:0});
      if(kind==='meeting'&&o.follow)camera=StickCast.framing(cast,o.cast);
      duration=o.duration??offset+cast.duration+.2;
      if(duration<cast.duration+offset)throw RangeError('Speech exceeds shot duration');
      cues.turns=cast.lines.map(l=>l.start+offset);
    }else if(kind==='archive'||kind==='word'){
      required(o.name,'display name');
      if(kind==='word')o.word=required(o.word??o.name.toLocaleLowerCase('tr-TR'),'word');
      if(o.lettering){
        lettering=StickLettering.compile(kind,o);
        clock=lettering.clock;
        cues=clock.cues;
      }else{
        cues.reveal=duration*.22;cues.complete=duration*.84;
      }
    }else if(kind==='bulb')cues.burst=duration*.56;
    else if(kind==='rescue')cues.restore=duration*.57;
    else if(kind==='border')cues.line=duration*.21;
    else if(kind==='coins')cues.arrivals=[.58,.75,.92].map(v=>duration*v);
    let performance;
    if(!verdict&&o.performance!==undefined&&o.performance!==false){
      performance=kind==='home'?StickCounter.compile(o):StickPerformance.compile(kind,o);
      clock=performance.clock;
      duration=clock.duration;
      cues=clock.cues;
    }
    if(o.lettering!==undefined&&(typeof o.lettering!=='boolean'||(o.lettering&&!lettering)))
      throw RangeError('Lettering requires an archive or word shot');
    if(!desk&&!pickup&&!performance&&!lettering&&o.at!==undefined)throw RangeError('Named time targets require a desk action, pickup, lettering or performance');
    if(!Number.isFinite(duration)||duration<=0)throw RangeError('Invalid shot duration');
    function spanCall(t){
      return ease(clamp((t-cues.listen+.15)/.15))*ease(clamp((cues.lower+.15-t)/.15));
    }
    function sample(time){
      if(!Number.isFinite(time))throw RangeError('Invalid time');
      const t=clamp(time,0,duration),u=t/duration;
      const state={id,kind,base,accent,t,u,local:Math.max(0,t-offset),source:t,cues};
      if(decision)Object.assign(state,decision.sample(t));
      else if(kind==='decision'){
        state.paused=t>=cues.freeze&&t<cues.answer;
        state.source=t<cues.freeze?t:state.paused?cues.freeze:cues.freeze+(t-cues.answer);
        state.count=state.paused?3-cues.ticks.slice(1).filter(v=>t>=v).length:null;
        state.fraction=state.paused?clamp(cues.answer-t-state.count+1):0;
        state.answer=t>=cues.answer?o.answer:null;
      }
      if(verdict)state.performance=verdict.frame(state);
      if(kind==='circle'&&offset){
        state.rewinding=t<offset;
        state.source=state.rewinding?offset-t:state.local;
      }
      if(clock&&!state.rewinding)state.source=state.local=clock.source(state.local);
      if(call){
        const voice=StickDrama.dialogue(t-cues.listen,0,call);
        state.call={...voice,amount:spanCall(t)};
        state.speaker=voice.who<0?null:voice.who;
      }
      if(lettering)state.lettering=lettering.frame(state.source);
      if(performance)state.performance=performance.frame(state.source);
      if(kind==='rescue')state.color=ease(clamp(((state.performance?.phase??u)-.57)/.32));
      if(cast)state.speaker=t<offset?null:cast.lines.find(l=>state.local>=l.start&&state.local<l.end)?.actor??null;
      if(camera)state.camera=camera(state.local);
      return state;
    }
    function draw(c,time,scene){
      const q=sample(time);
      c.save();
      try{
        if(q.camera){
          const {cx,cy,zoom}=q.camera;
          c.translate(540,960);c.scale(zoom,zoom);c.translate(-cx,-cy);
        }
        if(!scene)StickChannelArt.background(c,q,o);
        else{c.save();try{scene(c,q.source,q)}finally{c.restore()}}
        const style={x:o.actor?.flip===-1?700:380,y:1350,s:795,cols:[accent,accent],...staging,...o.actor};
        if(pitch)q.pitch=pitch.draw(c,q.source,o.field);
        if(id==='K07'&&o.swim)q.motion=StickWater.draw(c,{...o.swim,t:q.source},o.art);
        if(desk&&!q.rewinding){
          const physics=call?{...desk,call:q.call}:desk;
          q.motion=StickDeskArt.draw(c,{...style,t:q.local,physics},o.art);
        }
        if(pickup){
          q.motion=StickPickup.draw(c,{...style,t:q.source,physics:pickup},o.art);
        }
        if(cast)q.cast=StickCast.draw(c,cast,q.local,o.cast).cast;
        if(verdict)q.cast=verdict.draw(c,q.performance,q.source);
        if(performance){
          StickChannelArt.stage(c,q,o,!scene);
          q.cast=performance.draw(c,q.performance,q.source);
        }
        StickChannelArt.draw(c,q,o);
      }finally{c.restore()}
      return q;
    }
    return Object.freeze({id,kind,duration,frames:Math.ceil(duration*30-1e-8),cues,sample,draw});
  }
  return Object.freeze({ids,compile});
})();
