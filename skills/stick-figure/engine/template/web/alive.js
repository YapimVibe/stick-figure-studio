// Idle acting for StickScene. Every channel is a closed function of scene
// time, so a seek never needs the previous frame. Planted soles and committed
// hands stay where the scene put them; only the body above those contacts moves.
const StickAlive=(()=>{
  'use strict';
  const {sin,cos,hypot,abs,max,min,PI}=Math;
  const SIDES=[['L',-1],['R',1]],LEG=155,SPAN=2*LEG-1,FADE=.16;
  const smooth=u=>{u=clamp(u);return u*u*(3-2*u)};
  const ramp=(t,a,b)=>smooth((t-a)/(b-a));
  const mix=(a,b,u)=>a.map((v,i)=>lerp(v,b[i]??v,u));
  const add=([x,y],[u,v])=>[x+u,y+v];
  const sub=([x,y],[u,v])=>[x-u,y-v];
  function rotate([x,y],r){return [x*cos(r)-y*sin(r),x*sin(r)+y*cos(r)]}
  function hash(text){
    let h=2166136261;
    for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
    return (h>>>0)/4294967296;
  }
  function personality(style,i){
    const seed=hash(String(style?.character??'actor')+'|'+i+'|'+(style?.mood??''));
    const n=k=>hash(seed.toFixed(6)+':'+k);
    return {
      seed,breath:2.18+.95*n(1),amp:.72+.55*n(2),shift:2.6+1.8*n(3),
      blink:n(4)*6,energy:.55+.7*n(5),nod:.7+.5*n(6),talk:12.4+3.2*n(7),
      glance:.55+.4*n(8),fidget:n(9)
    };
  }
  function blinkAt(t,p){
    if(typeof StickExpressions!=='undefined'&&StickExpressions.blinkAt)
      return StickExpressions.blinkAt(t,p.blink*17);
    const period=3.21+.4*p.fidget,v=((t+1.4+p.blink)%period+period)%period;
    const lid=u=>u<0||u>.16?0:sin(PI*u/.16)**1.25;
    return max(lid(v),p.fidget>.62?lid(v-.24):0);
  }
  function faceOf(name){
    if(typeof StickExpressions!=='undefined'&&StickExpressions.has?.(name))
      return StickExpressions.values(name);
    try{return StickAct.face(0,[[0,StickAct.hasExpression?.(name)?name:'calm',0]]).acting}
    catch{return StickAct.face(0,[[0,'calm',0]]).acting}
  }
  function envelope(t,start,end,fade=FADE){
    if(t<=start-fade||t>=end+fade)return 0;
    if(t<start)return ramp(t,start-fade,start);
    if(t>end)return 1-ramp(t,end,end+fade);
    return 1;
  }
  function cues(plan){
    const list=[];
    for(const beat of plan.beats)for(const c of beat.commands){
      const start=beat.start+(c.delay??0);
      list.push({...c,start,end:start+c.duration});
    }
    return list;
  }
  function busyAmount(c){
    if(c.action==='wait')return 0;
    if(c.interaction||c.action==='gag')return 1;
    if(c.desk||['cards','dial','phone','circle','gavel','stamp'].includes(c.action))return .78;
    if(c.action==='walk')return .7;
    if(['take','place','give','receive','inspect'].includes(c.action))return .62;
    if(['wave','explain','nod','shake','shrug'].includes(c.action))return .4;
    return .35;
  }
  function planted(pose){return ['L','R'].every(k=>pose.legs[k]?.contact)}
  function airborne(pose){return ['L','R'].every(k=>!pose.legs[k]?.contact)}
  function bodyWeight(actor,list,t,i){
    const p=actor.pose;
    if(airborne(p)||abs(p.lean)>1.05||(p.lie??0)>.2)return 0;
    let busy=clamp(p.gagWeight??0);
    if(p.gag)busy=1;
    for(const c of list)if(c.actor===i||c.to===i)busy=max(busy,busyAmount(c)*envelope(t,c.start,c.end));
    return (planted(p)?1:.2)*(1-busy);
  }
  function lookAt(actor,target){
    const head=add(actor.pose.hip,rotate([0,-465],actor.pose.lean));
    const dx=(target[0]-actor.x)*actor.flip-head[0],dy=target[1]-head[1];
    const len=max(1,hypot(dx,dy));
    return {look:[.9*dx/len,.9*dy/len],yaw:.62*dx/len};
  }
  function bootsOf(pose){
    const boots={};
    for(const k of ['L','R']){
      const l=pose.legs[k];
      boots[k]={end:l.end.slice(),rotation:l.rotation??0,contact:l.contact,
        heel:l.heel?.slice(),toe:l.toe?.slice(),facing:l.facing};
    }
    return boots;
  }
  function ground(pose,boots){
    for(const [k,s] of SIDES){
      if(!boots[k].contact)continue;
      const dx=boots[k].end[0]-pose.hip[0]-s*32;
      const reach=SPAN*SPAN-dx*dx;
      if(reach<=1)return false;
      pose.hip[1]=max(pose.hip[1],boots[k].end[1]-Math.sqrt(reach));
    }
    for(const [k,s] of SIDES){
      const b=boots[k],root=add(pose.hip,[s*32,0]);
      if(b.contact){
        try{pose.legs[k]={...StickAct.chain(root,b.end,LEG,LEG,-1),...b}}
        catch{return false}
      }else{
        const lift=pose.legs[k];
        const end=[b.end[0]+(pose.hip[0]-lift.root[0]+s*32),b.end[1]];
        try{pose.legs[k]={...StickAct.chain(root,end,LEG,LEG,-1),...b,end}}
        catch{return false}
      }
    }
    return true;
  }
  function bendOf(arm){
    const [rx,ry]=arm.root,[jx,jy]=arm.joint,[ex,ey]=arm.end;
    return ((jx-rx)*(ey-ry)-(jy-ry)*(ex-rx))<0?-1:1;
  }
  function moveRoot(root,oldHip,oldLean,hip,lean){
    return add(hip,rotate(rotate(sub(root,oldHip),-oldLean),lean));
  }
  function restArms(pose,held){
    const oldHip=pose._aliveHip,oldLean=pose._aliveLean;
    for(const k of ['L','R']){
      const arm=pose.arms[k],len=pose.armLength?.[k]??1,root=moveRoot(arm.root,oldHip,oldLean,pose.hip,pose.lean);
      const locked=held[k]||(pose.contact?.[k]??0)>.45;
      let end=arm.end.slice();
      if(!locked){
        const delta=sub(root,arm.root);
        end=[arm.end[0]+delta[0],arm.end[1]+delta[1]];
      }
      try{pose.arms[k]={...StickAct.chain(root,end,140*len,130*len,bendOf(arm)),
        ...(arm.angle!=null?{angle:arm.angle}:{})}}
      catch{
        try{pose.arms[k]={...StickAct.chain(root,arm.end,140*len,130*len,bendOf(arm))}}
        catch{pose.arms[k]=arm}
      }
    }
  }
  function holdAmount(state,list,t,i){
    const held={L:0,R:0};
    for(const p of state.props)if(p.holders?.includes(i))held.R=1;
    const pose=state.actors[i].pose;
    held.L=max(held.L,pose.contact?.L??0);held.R=max(held.R,pose.contact?.R??0);
    held.L=max(held.L,clamp(pose.gagWeight??0));held.R=max(held.R,clamp(pose.gagWeight??0));
    for(const c of list){
      const u=envelope(t,c.start,c.end);
      if(!u)continue;
      if(c.desk&&c.actor===i)held.R=max(held.R,u);
      if(c.interaction&&(c.actor===i||c.to===i)){held.L=max(held.L,u);held.R=max(held.R,u)}
      if(c.actor===i&&['take','place','give','inspect'].includes(c.action))held.R=max(held.R,u);
      if(c.to===i&&c.action==='give')held.R=max(held.R,u);
    }
    return held;
  }
  function speakerAt(list,t){
    let best=null;
    for(const c of list){
      if(!(c.line||c.text||c.action==='explain'))continue;
      const u=envelope(t,c.start,c.end,.12);
      if(u>0&&(!best||u>best.u))best={cmd:c,u,i:c.actor};
    }
    return best;
  }
  function moversAt(list,t,skip){
    const out=[];
    for(const c of list){
      if(c.actor===skip)continue;
      if(!['walk','gag','interaction','wave','take','give','place'].includes(c.action))continue;
      const u=envelope(t,c.start,c.end,.12);
      if(u>0)out.push({cmd:c,u,i:c.actor});
    }
    return out;
  }
  function blendLook(actor,state,foci){
    let look=[0,0],yaw=0,w=0;
    for(const f of foci){
      const aim=lookAt(actor,[state.actors[f.i].x,-762]);
      look=[look[0]+aim.look[0]*f.u,look[1]+aim.look[1]*f.u];
      yaw+=aim.yaw*f.u;w+=f.u;
    }
    if(w<1e-6)return null;
    return {look:[look[0]/w,look[1]/w],yaw:yaw/w,u:clamp(w)};
  }
  function authoredLook(list,t,i){
    let w=0;
    for(const c of list)if((c.actor===i||c.to===i)&&(c.watch!=null||c.prop!=null))
      w=max(w,envelope(t,c.start,c.end,.1));
    return w;
  }
  function upcoming(list,t,i){
    let best=null;
    for(const c of list){
      if(c.actor!==i&&c.to!==i)continue;
      if(c.action==='wait')continue;
      const lead=c.start-t;
      if(lead>-.14&&lead<.46){
        const u=lead>0?1-lead/.46:1+lead/.14;
        if(!best||u>best.u)best={cmd:c,lead,u};
      }
    }
    return best;
  }
  function applyFace(actor,i,t,state,list,p){
    const pose=actor.pose,face=pose.face;if(!face)return 0;
    const gag=clamp(pose.gagWeight??0),open=1-gag;
    face.acting=face.acting.slice();
    face.blink=max(face.blink??0,blinkAt(t,p)*open);
    const speaker=speakerAt(list,t);
    const authored=authoredLook(list,t,i);
    const foci=moversAt(list,t,i);
    if(speaker&&speaker.i!==i)foci.push({i:speaker.i,u:speaker.u*1.6});
    const focus=foci.length?blendLook(actor,state,foci):null;
    if(authored<.98){
      const scan=sin(t*(.55+.18*p.fidget)+p.seed*6);
      const scanW=.55*open*(1-authored)*(focus?1-focus.u:1);
      face.look=mix(face.look??[.4,0],[.48+.34*scan,.02+.08*sin(t*1.1+i)],scanW);
      if(focus){
        const talkW=speaker&&speaker.i!==i?speaker.u:0;
        const w=p.glance*open*(1-authored)*lerp(.55,.82,talkW)*focus.u;
        face.look=mix(face.look,focus.look,w);
        if(face.yaw!=null)face.yaw=lerp(face.yaw,focus.yaw,w*.85);
      }
    }
    const listening=speaker&&speaker.i!==i?speaker.u:0;
    if(listening>0){
      const local=t-speaker.cmd.start;
      const nod=p.nod*(.5+.5*sin(local*5.1+p.fidget));
      pose.tilt=(pose.tilt??0)+.11*nod*open*listening;
      face.acting[3]=lerp(face.acting[3]??0,(face.acting[3]??0)+14,.7*open*listening);
      const mood=speaker.cmd.expression??actor.style?.mood;
      const react=mood==='kizgin'||mood==='angry'||mood==='furious'?'doubt'
        :mood==='joy'||mood==='happy'||mood==='kahkaha'?'relief'
        :mood==='surprise'||mood==='saskin'||mood==='shock'?'surprise':'focus';
      face.acting=mix(face.acting,faceOf(react),.16*open*p.energy*listening);
    }
    const talk=speaker&&speaker.i===i?speaker:null;
    if(talk){
      const lips=talk.cmd.line&&typeof StickConversation!=='undefined'
        ?StickConversation.speech(talk.cmd.line,t-talk.cmd.start):null;
      if(lips)StickConversation.applyLips(face,lips);
      else if((face.acting[8]??0)<8){
        const syl=.5+.5*sin(t*p.talk+p.seed*8);
        face.acting[8]=lerp(face.acting[8]??0,16+26*syl,.85*talk.u);
        face.acting[6]=lerp(face.acting[6]??36,38+8*syl,.5*talk.u);
      }
      return talk.u;
    }
    return 0;
  }
  function applyBody(actor,i,t,p,w,held,talk,ready){
    if(w<=.001&&talk<=.001)return;
    const pose=actor.pose,boots=bootsOf(pose);
    const lock={L:held.L>.45,R:held.R>.45};
    pose._aliveHip=pose.hip.slice();pose._aliveLean=pose.lean;
    const breath=sin(t*p.breath+p.seed*5);
    const sway=sin(t*(2*PI/p.shift)+p.seed*4);
    pose.hip=[pose.hip[0]+(12.5*p.amp*sway+3.4*sin(t*.63+i))*w,
      pose.hip[1]+(4.6*p.amp*breath)*w];
    pose.lean+=(.028*breath+.02*sway)*w;
    pose.tilt=(pose.tilt??0)+(.03*breath+.02*sway)*w;
    if(ready){
      pose.lean+=.045*ready.u*max(w,.25);
      pose.hip[1]+=5.5*ready.u*max(w,.2);
      pose.tilt=(pose.tilt??0)-.04*ready.u*max(w,.2);
    }
    if(!ground(pose,boots)){
      pose.hip=pose._aliveHip;pose.lean=pose._aliveLean;
      ground(pose,boots);
    }
    restArms(pose,lock);
    for(const k of ['L','R']){
      const arm=pose.arms[k],len=pose.armLength?.[k]??1;
      const ok=Math.abs(hypot(arm.joint[0]-arm.root[0],arm.joint[1]-arm.root[1])-140*len)<1e-4
        &&Math.abs(hypot(arm.end[0]-arm.joint[0],arm.end[1]-arm.joint[1])-130*len)<1e-4;
      if(!ok){
        pose.hip=pose._aliveHip;pose.lean=pose._aliveLean;
        ground(pose,boots);restArms(pose,{L:true,R:true});
        break;
      }
    }
    const free=k=>1-held[k];
    if(talk>.05){
      const beat=.5+.5*sin(t*p.talk+p.seed*3);
      for(const [k,s] of SIDES){
        const u=free(k)*talk;if(u<.05)continue;
        const arm=pose.arms[k],len=pose.armLength?.[k]??1;
        const lift=32*p.energy*beat*(k==='R'?1:.55)*u;
        const end=[arm.end[0]+s*6*beat*u,arm.end[1]-lift];
        try{pose.arms[k]=StickAct.chain(arm.root,end,140*len,130*len,bendOf(arm))}
        catch{/* keep the reachable idle arm */}
      }
    }else if(w>.25){
      const fidget=sin(t*(1.1+.4*p.fidget)+p.seed*9);
      for(const [k,s] of SIDES){
        const u=free(k)*w;if(u<.05)continue;
        const arm=pose.arms[k],len=pose.armLength?.[k]??1;
        const end=[arm.end[0]+s*6.5*fidget*p.amp*u,arm.end[1]+4.2*sin(t*p.breath+s)*u];
        try{pose.arms[k]=StickAct.chain(arm.root,end,140*len,130*len,bendOf(arm))}
        catch{/* keep the previous arm */}
      }
    }
    delete pose._aliveHip;delete pose._aliveLean;
  }
  function apply(plan,time,state){
    const t=state.source??plan.clock.source(time),list=cues(plan);
    for(const [i,actor] of state.actors.entries()){
      if(actor.style?.alive===false)continue;
      const p=personality(actor.style,i);
      const held=holdAmount(state,list,t,i);
      const talk=applyFace(actor,i,t,state,list,p);
      applyBody(actor,i,t,p,bodyWeight(actor,list,t,i),held,talk,upcoming(list,t,i));
    }
    return state;
  }
  return Object.freeze({apply,personality,blinkAt});
})();
