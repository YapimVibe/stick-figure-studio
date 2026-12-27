// Solve feet in world space, then the torso, rigid objects and finally hands.
// No previous frame is needed, even during shared ownership.
const StickSceneMotion=(()=>{
  'use strict';
  let sample;
  StickSequence.extend(({add,mix,rotate,track,ramp,pulse,foot,pivot,toe,heel})=>{
    const {PI,sin,cos}=Math;
    const arch=u=>4*u*(1-u);
    const sides=[['L',-1],['R',1]];
    const stance=55, standing=-326, legLength=155, legSpan=2*legLength-1;
    const rest=()=>({L:foot([-stance,-20],0,'sole'),R:foot([stance,-20],0,'sole')});
    function stride(a,cmd,u,tiptoe=false){
      const n=cmd.steps,d=Math.abs(cmd.x-a.x),step=d/n,dir=Math.sign(cmd.x-a.x)*a.flip;
      const j=Math.min(n-1,Math.floor(n*u)),v=n*u-j;
      const distance=step*(j+track(v,[[0,0,j?1:0],[1,1,j===n-1?0:1]]));
      const mark=k=>k===-1?-stance:k===0?stance:k===n-1?d-stance:k===n?d+stance:(k+.5)*step;
      const at=k=>dir*(mark(k)-distance);
      const moving=(j%2?1:-1)*dir===1?'R':'L',boots={};
      const power=Math.min(1,step/160);
      function roll(x,front,amount){
        if(!amount)return foot([x,-20],0,'sole');
        const onToe=front?dir<0:dir>0;
        return pivot([x+(onToe?toe:heel)[0],0],power*amount*(onToe ? .42 : -.24),onToe?'toe':'heel');
      }
      const tip=(x,amount)=>pivot([x+toe[0],0],.70*amount,'toe');
      const flat=x=>foot([x,-20],0,'sole');
      const lift=k=>k<=0||k>=n-1?0:1;
      if(tiptoe){
        const support=lift(j)||j===0&&ramp(v,0,.44)||j===n-1&&1-ramp(v,.30,.89);
        boots[moving==='R'?'L':'R']=support?tip(at(j),support):flat(at(j));
        if(v<=.18)boots[moving]=tip(at(j-1),lerp(lift(j-1),1,ramp(v,0,.18)));
        else if(v>=.85)boots[moving]=tip(at(j+1),lerp(1,lift(j+1),ramp(v,.85,1)));
        else{
          const w=ramp(v,.18,.85),ankle=mix(tip(at(j-1),1).end,tip(at(j+1),1).end,w);
          ankle[1]-=arch(w)*56;
          boots[moving]=foot(ankle,.70);
        }
      }else{
      boots[moving==='R'?'L':'R']=flat(at(j));
      if(v<=.18)boots[moving]=roll(at(j-1),false,ramp(v,0,.18));
      else if(v>=.85)boots[moving]=roll(at(j+1),true,1-ramp(v,.85,1));
      else{
        const from=roll(at(j-1),false,1),to=roll(at(j+1),true,1),w=ramp(v,.18,.85);
        const ankle=mix(from.end,to.end,w);
        ankle[1]-=arch(w)*(14+39*power);
        boots[moving]=foot(ankle,lerp(from.rotation,to.rotation,w));
      }
      }
      const e=power*pulse(u,0,.75/n,1-.75/n,1);
      return {boots,x:a.x+dir*distance*a.flip,swing:dir*e*cos(PI*n*u),
        rise:power*17*sin(PI*v)**2,drive:dir*e};
    }
    function ground(p,boots){
      // The two hip sockets sit under their respective sides of the torso.
      // Keep the pelvis as high as the foot anchors allow, with a soft knee.
      for(const [k,s] of sides){
        const dx=boots[k].end[0]-p.hip[0]-s*32;
        p.hip[1]=Math.max(p.hip[1],boots[k].end[1]-Math.sqrt(legSpan**2-dx**2));
      }
      for(const [k,s] of sides){
        const b=boots[k],root=add(p.hip,[s*32,0]);
        p.legs[k]={...StickAct.chain(root,b.end,legLength,legLength,-1),...b};
      }
    }
    function act(a,i,t,c,elapsed,holding,stations){
      const action=c?.to===i?'receive':c?.action,u=c?clamp(elapsed/c.duration):0;
      const e=pulse(u,0,.22,.72,1),phase=2*PI*u;
      const walk=action==='walk'?stride(a,c,u):{boots:rest(),x:a.x,rise:0,drive:0,swing:0};
      const reach=action==='take'?pulse(u,.01,.30,.43,.82):
        action==='place'?pulse(u,.18,.57,.7,.99):
        action==='give'?pulse(u,.05,.34,.63,.9):
        action==='receive'?pulse(u,.14,.4,.62,.95):0;
      const inspect=action==='inspect'?pulse(u,.02,.38,.66,.98):0;
      let breath=sin(t*2.74+1.7*i);
      // Desk clips start and finish at a precise neutral height.
      for(const s of stations)if(s.cmd.actor===i){
        const distance=Math.max(s.start-t,t-s.start-s.cmd.duration);
        breath*=ramp(distance,0,.26);
      }
      const blink=pulse((t+i*.73)%3.81,2.74,2.8,2.82,2.91);
      const shrug=action==='shrug'?e:0;
      const hip=[16*reach,standing+12*reach-walk.rise-5*shrug+1.6*breath];
      const lean=.025+.11*reach+.083*walk.drive-.049*inspect+.007*breath;
      let tilt=-.72*lean+.10*inspect+.084*reach-.14*shrug;
      if(action==='nod')tilt+=e*(.06-.13*cos(2*phase));
      const look=[.76-.18*inspect,.05+.6*inspect+.39*reach];
      if(action==='shake')look[0]-=e*(.6+.75*sin(2*phase));
      const mood=c?.expression??(['inspect','take','place','give','receive'].includes(action)?'focus':
        action==='shrug'?'doubt':action==='wave'?'joy':a.style?.mood??'calm');
      const face=StickAct.face(0,[[0,mood,0]],look,blink);
      face.acting=mix(StickAct.face(0,[[0,a.style?.mood??'calm',0]]).acting,face.acting,e);
      face.yaw=.35+(action==='shake'?e*(.81*sin(2*phase)-.44):0);
      const p={hip,lean,tilt,face,legs:{},arms:{},offset:0,props:{hands:{}}};
      ground(p,walk.boots);
      for(const [k,s] of sides){
        const gesture=(holding?k==='L':k==='R');
        // Six ways to make a point, picked by when the line starts, so two
        // lines in a row do not raise the same hand the same way.
        const style=action==='explain'?((Math.floor((c.start??t-elapsed)*7.3+1e-6)%6)+6)%6:0;
        const [reachUp,reachOut]=[[.76,1.8],[.32,1.3],[.42,-1.75],[.62,1.5],[1.3,1.7],[.55,1.55]][style];
        const speaking=action==='explain'&&(gesture||(style===3&&!holding));
        const wave=gesture&&action==='wave'?e:0,talk=speaking?e*(style===5?.35:1):0;
        const open=Math.max(wave,talk,shrug);
        const root=add(p.hip,rotate([73*s,-235-17*open],lean));
        const swing=-s*walk.swing*.54;
        const upper=lerp((s<0?-.55:-.17)+swing,s*(wave?1.6:talk ? reachUp+.15*sin(2*phase):.89),open);
        const lower=lerp((s<0?-.09:.29)+.73*swing,s*(wave?2.92+.46*sin(3*phase):talk?reachOut+.28*sin(2*phase):2.29),open);
        const joint=add(root,rotate([0,140],-upper));
        p.arms[k]={root,joint,end:add(joint,rotate([0,130],-lower))};
        p.props.hands[k]={grip:.88*(1-open),turn:.5-.5*open+s*wave*.46*sin(3*phase)};
      }
      let pose=p;
      if(c?.desk&&elapsed>=0&&elapsed<c.duration){
        pose=StickDesk.sample(u*c.desk.native,c.desk.physics);
        const f=pulse(u,0,.05,.94,1);
        // Keep the same stance and ease into the task's gaze and breathing.
        pose.face.acting=mix(face.acting,pose.face.acting,f);
        pose.face.look=mix(face.look,pose.face.look,f);
        pose.face.blink=lerp(blink,pose.face.blink,f);
        pose.face.yaw=.35*(1-f);
        // Walks end upright; the desk clips are authored with a lower pelvis.
        // Sink into the task and rise out of it with the working hand fixed.
        const rise=(standing-pose.hip[1])*(1-pulse(u,0,.16,.86,1));
        pose.hip[1]+=rise;
        for(const k of ['L','R']){
          const a=pose.arms[k],root=add(a.root,[0,rise]),end=add(a.end,[0,k==='R'?rise*(1-pose.props.reach):rise]);
          pose.arms[k]=StickAct.chain(root,end,140,130,1);
        }
        ground(pose,walk.boots);
        const {grip,reach,angle}=pose.props;
        pose.props.hands={L:p.props.hands.L,R:{grip:lerp(.88,grip,reach),turn:lerp(.5,.56+.35*angle,reach)}};
      }
      if(c?.action==='gag'&&c.motion&&elapsed>=0&&elapsed<c.duration) GagMotions.apply(c.motion,u,pose,{duration:c.duration,distance:c.distance,expression:c.expression,style:a.style});
      if(c?.line&&c.actor===i&&elapsed>=0&&elapsed<c.duration){
        const lips=StickConversation.speech(c.line,elapsed);
        const opening=pose.face.acting[8];
        StickConversation.applyLips(pose.face,lips);
        pose.face.acting[8]=lerp(opening,lips.opening,pulse(u,0,.045,.955,1));
        pose.props.vowel=lips.shape;
      }
      if(pose.travel!=null)return {...a,x:a.x+a.flip*pose.travel,flip:a.flip*(pose.turn??1),pose,action,inspect,swing:0};
      return {...a,x:walk.x,pose,action,inspect,swing:walk.swing};
    }
    function carry(a,p){
      const {inspect,swing,flip}=a;
      const angle=flip*(-.055-.25*inspect+.049*swing*(1-p.weight));
      const wrist=[a.x+flip*(205+16*swing*(1-p.weight)+15*inspect),
        a.pose.hip[1]-208+22*p.weight-102*inspect+6*swing];
      const {gagWeight:w=0,arms:{R},armLength}=a.pose;
      if(w){
        // A held object follows the gag hand, inside the reach of its arm.
        const own=[a.x+flip*R.end[0],R.end[1]],root=[a.x+flip*R.root[0],R.root[1]],to=mix(wrist,own,w);
        const d=Math.hypot(to[0]-root[0],to[1]-root[1]),k=clamp(d,14,268*(armLength?.R??1))/Math.max(d,1e-6);
        wrist[0]=root[0]+(to[0]-root[0])*k;wrist[1]=root[1]+(to[1]-root[1])*k;
      }
      return {center:add(wrist,rotate([flip*p.half,0],angle)),angle};
    }
    function move(a,b,u,height){
      return {center:add(mix(a.center,b.center,u),[0,-arch(u)*height]),angle:lerp(a.angle,b.angle,u)};
    }
    function attach(a,p,target,reach,grip){
      if(!reach)return;
      const hand=add(target.center,rotate([-a.flip*p.half,0],target.angle));
      const arm=a.pose.arms.R;
      const wrist=mix(arm.end,[(hand[0]-a.x)*a.flip,hand[1]],reach);
      wrist[1]-=38*arch(reach);
      const long=a.pose.armLength?.R??1;
      a.pose.arms.R=StickAct.chain(arm.root,wrist,140*long,130*long,1);
      const h=a.pose.props.hands.R;
      h.grip=grip;h.turn=lerp(h.turn,.85+a.flip*target.angle,reach);
    }
    function propState(p,c,elapsed,actors,tables){
      // A retimed cue may round to either side of an ownership boundary.
      const u=c?Math.round(clamp((elapsed-c.delay)/c.duration)*1e12)/1e12:0;
      const a=actors[c?.actor??p.actor];
      let body,actor=p.actor,table=p.table,holders=[];
      const base=k=>({center:[tables.get(k),-430],angle:0});
      if(c?.action==='give'){
        const b=actors[c.to],offer={center:[(a.x+b.x)/2,-491+11*p.weight],angle:0};
        body=u<.5?move(carry(a,p),offer,ramp(u,.04,.34),18):
          move(offer,carry(b,p),ramp(u,.62,.94),12);
        const left=1-ramp(u,.62,.92),right=ramp(u,.12,.4);
        attach(a,p,u>.62?offer:body,left,1-ramp(u,.54,.62)+.88*ramp(u,.68,.92));
        attach(b,p,u<.4?offer:body,right,.88*(1-ramp(u,.12,.35))+ramp(u,.4,.52));
        if(u<.62)holders.push(c.actor);
        if(u>=.4)holders.push(c.to);
        if(u>=.62)actor=c.to;
      }else if(c?.action==='take'||c?.action==='place'){
        const v=c.action==='take'?u:Math.round((1-u)*1e12)/1e12;
        const lift=ramp(v,.4,.86);
        body=move(base(c.table),carry(a,p),lift,26);
        attach(a,p,body,ramp(v,0,.31),.88*(1-ramp(v,0,.26))+ramp(v,.31,.4));
        table=v<=.4?c.table:null;actor=v<=.4?null:c.actor;
        if(v>.31||(v===.31&&c.action==='take'))holders.push(c.actor);
      }else if(actor!=null){
        body=carry(a,p);holders.push(actor);attach(a,p,body,1,1);
      }else body=base(table);
      return {...p,...body,actor,table,holders};
    }
    sample=(plan,time)=>{
      const t=plan.clock.source(time);
      const b=plan.beats.find(b=>t<b.end)??plan.beats.at(-1),elapsed=t-b.start;
      const actors=b.actors.map((a,i)=>{
        const c=b.commands.find(c=>c.actor===i||c.to===i);
        return act(a,i,t,c,elapsed-(c?.delay??0),b.props.some(p=>p.actor===i),plan.stations);
      });
      const props=b.props.map(p=>propState(p,b.commands.find(c=>c.prop===p.id),elapsed,actors,plan.counters));
      const interactions=[];
      for(const c of b.commands)if(c.interaction){
        const u=clamp((elapsed-c.delay)/c.duration);
        const actor=actors[c.actor],target=c.to==null?null:actors[c.to];
        StickInteractions.apply(c.interaction,u,{actor,target,actorIndex:c.actor,targetIndex:c.to,prop:c.prop});
        // One clip may own several props and effects, in front and behind.
        for(const state of [StickInteractions.state(c.interaction,u,{actor,target,prop:c.prop})??[]].flat())
          interactions.push({id:c.id,actor:c.actor,to:c.to,interaction:c.interaction,...state});
      }
      // Solo gags author their props from the actor's own mark.
      for(const c of b.commands)if(c.motion){
        const {x,flip}=b.actors[c.actor];
        for(const p of actors[c.actor].pose.gagProps??[])interactions.push({id:c.id,actor:c.actor,motion:c.motion,origin:[x,flip],...p});
      }
      for(const c of b.commands){
        // Track moving targets only after the prop and both actors have
        // been resolved. Eyes acquire a target before the head turns.
        const u=clamp((elapsed-c.delay)/c.duration);
        for(const index of c.to==null?[c.actor]:[c.actor,c.to]){
          const a=actors[index],watch=index===c.actor?c.watch??c.prop:c.prop;
          if(watch==null)continue;
          const target=typeof watch==='string'?props.find(p=>p.id===watch).center:[actors[watch].x,-762];
          const head=add(a.pose.hip,rotate([0,-465],a.pose.lean));
          const dx=(target[0]-a.x)*a.flip-head[0],dy=target[1]-head[1];
          const len=Math.max(1,Math.hypot(dx,dy)),face=a.pose.face;
          face.look=mix(face.look,[.91*dx/len,.91*dy/len],pulse(u,0,.1,.83,1));
          face.yaw=lerp(face.yaw,.68*dx/len,pulse(u,.06,.24,.78,1));
        }
      }
      const stations=plan.stations.map(({cmd,start})=>{
        const {x,flip,physics,native}=cmd.desk;
        const active=b.commands.includes(cmd)&&elapsed>=cmd.delay&&elapsed<cmd.delay+cmd.duration;
        const props=active?actors[cmd.actor].pose.props:StickDesk.sample(t<start?0:native,physics).props;
        return {x,flip,props,actor:active?cmd.actor:null};
      });
      const state={source:t,actors,props,stations,interactions};
      return typeof StickAlive==='undefined'?state:StickAlive.apply(plan,time,state);
    };
    return {sceneActor:(t,{physics})=>physics.pose};
  });
  // Integrate a damped liquid surface in shot time. Horizontal acceleration
  // tilts the effective gravity vector. Precompute at 60 Hz for random access.
  function prepare(plan){
    const bottles=[];
    for(const [index,p] of plan.beats[0].props.entries()){
      if(p.item==='vial')bottles.push({index,angle:0,velocity:0,track:[0]});
    }
    if(!bottles.length)return t=>sample(plan,t);
    const hz=60,n=2*plan.frames;
    let prev=sample(plan,0),current=prev;
    for(let j=0;j<n;j++){
      const next=sample(plan,(j+1)/hz);
      for(const bottle of bottles){
        const x=f=>f.props[bottle.index].center[0];
        const ax=(x(next)-2*x(current)+x(prev))*hz*hz;
        const target=clamp(Math.atan2(ax,6200),-.36,.36);
        bottle.velocity+=(300*(target-bottle.angle)-11*bottle.velocity)/hz;
        bottle.angle+=bottle.velocity/hz;
        bottle.track.push(bottle.angle);
      }
      prev=current;current=next;
    }
    return t=>{
      const f=sample(plan,t),j=clamp(t*hz,0,n),i=Math.floor(j);
      for(const {index,track} of bottles){
        f.props[index].slosh=lerp(track[i],track[i+1]??track[i],j-i);
      }
      return f;
    };
  }
  return Object.freeze({prepare});
})();
