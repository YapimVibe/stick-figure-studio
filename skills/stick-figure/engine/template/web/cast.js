// Staged dialogue. Times and syllable peaks are in seconds. Actor indices
// stay attached to the same wardrobe and stage mark across cuts.
const StickCast=(()=>{
  'use strict';
  const palette=['#23776e','#c86b39','#4663a2','#994367','#e0a638'];
  const actions=['explain','ask','point','shrug','laugh'];
  const smooth=u=>{u=clamp(u);return u*u*(3-2*u)};
  // The role list may come from a separate script. Never assign a narrator
  // to a visible speaker or guess which character an unknown voice belongs to.
  function fromLines(roles,timing,voices,{origin=0}={}){
    if(!Array.isArray(roles)||!Array.isArray(timing)||roles.length!==timing.length||
       !Number.isFinite(origin)||!voices)throw RangeError('Role and timing rows must match');
    const turns=[];
    for(const [i,role] of roles.entries()){
      const {voice,action,to}=role;
      if(!Object.hasOwn(voices,voice))throw RangeError('Unknown voice at line '+i);
      const actor=voices[voice];
      if(actor===null)continue;
      const row=timing[i],start=row.start??row.s,end=row.end??row.e;
      if(![start,end].every(Number.isFinite)||end<=start||start<origin)
        throw RangeError('Invalid voice timing at line '+i);
      let beats=row.beats;
      if(!beats&&Array.isArray(row.words)){
        beats=[];
        for(const word of row.words){
          const a=word.s??word.start,b=word.e??word.end;
          if(![a,b].every(Number.isFinite)||b<=a||a<start-1e-6||b>end+1e-6)
            throw RangeError('Word outside turn at line '+i);
          const vowels=String(word.w??word.text??word.word??'').toLocaleLowerCase('tr-TR').match(/[aeıioöuü]/g)??['a'];
          const step=(b-a)/vowels.length;
          vowels.forEach((v,j)=>beats.push([a-start+(j+.5)*step,Math.min(.115,.47*step),
            'ae'.includes(v)?40:'oöuü'.includes(v)?29:22]));
        }
      }
      turns.push({actor,start:start-origin,duration:end-start,action,to,beats});
    }
    return turns;
  }
  function compile({count=2,turns,inner=false,tone=0}){
    if(![0,1,2,3].includes(tone)||!Number.isInteger(count)||count<2||count>5||(inner&&count!==2)||!Array.isArray(turns)||!turns.length)
      throw RangeError('Expected two to five actors and ordered turns');
    let end=0;
    const lines=turns.map(({actor,start,duration,action='explain',beats,to},i)=>{
      if(!Number.isInteger(actor)||actor<0||actor>=count||![start,duration].every(Number.isFinite)||
         start<end-1e-8||duration<.2||!actions.includes(action)||
         (to!=null&&(!Number.isInteger(to)||to===actor||to<0||to>=count)))
        throw RangeError('Invalid speaker or turn '+i);
      if(beats!==undefined&&(!Array.isArray(beats)||beats.some(q=>!Array.isArray(q)||q.length!==3||
        !q.every(Number.isFinite)||q[1]<=0||q[0]<q[1]||q[0]+q[1]>duration+1e-9||q[2]<0||q[2]>55)))
        throw RangeError('Invalid syllable in turn '+i);
      end=start+duration;
      const clip={action,actor:0,start:0,count:duration*30,beats:beats?.map(v=>v.slice())};
      return {actor,start,end,to:to??(actor===0?1:0),timeline:{clips:[clip],frames:clip.count}};
    });
    return {count,inner,lines,duration:end,tone};
  }
  function sample(plan,t){
    if(!Number.isFinite(t))throw RangeError('Invalid cast time');
    const {count,lines}=plan;
    const line=lines.find(q=>q.start<=t&&t<q.end);
    const pose=StickSocial.sample((line??lines[0]).timeline,line?t-line.start:0);
    const actors=Array.from({length:count},(_,i)=>{
      const speaking=i===line?.actor,slot=speaking?0:1;
      // Stagger listeners inside each turn while preserving the boundary poses.
      let base=pose.pair[slot];
      if(line&&!speaking&&count>2){
        const u=(t-line.start)/(line.end-line.start);
        const skew=(.094-.039*i)*Math.sin(Math.PI*u)**2;
        base=StickSocial.sample(line.timeline,(u+skew)*(line.end-line.start)).pair[1];
      }
      const face={...base.face,acting:base.face.acting.slice()};
      const flip=i<(count/2)?1:-1;
      let gaze=.52*flip;
      for(const q of lines){
        const delay=i===q.actor?-.09:.06+.025*i;
        if(t<q.start+delay)continue;
        const who=i===q.actor?q.to:q.actor;
        gaze=lerp(gaze,.9*Math.sign(who-i),smooth((t-q.start-delay)/.18));
      }
      face.look=[gaze*flip,plan.inner?(i ? .42:-.17):face.look[1]];
      face.yaw=face.look[0]*.64;
      if(!speaking)face.acting[8]=0;
      const cycle=(Math.max(t,0)+i*.61)%3.3;
      face.blink=Math.max(face.blink??0,cycle>2.9&&cycle<3.06?Math.sin(Math.PI*(cycle-2.9)/.16)**2:0);
      const tone=speaking&&i===0?plan.tone:0;
      const emphasis=tone?Math.sin(Math.PI*(t-line.start)/(line.end-line.start))**2:0;
      if(tone){
        const mood=StickAct.face(0,[[0,['calm','doubt','angry','focus'][tone],0]]);
        for(let j=0;j<8;j++)face.acting[j]=lerp(face.acting[j],mood.acting[j],emphasis);
        if(tone===1){face.look[1]+=.62*emphasis;face.yaw-=.74*emphasis}
      }
      const nod=line&&!speaking ? .064*Math.sin(6*(t-line.start)-.41*i)*Math.sin(Math.PI*(t-line.start)/(line.end-line.start))**2:0;
      return {flip,pose:{...base,face,tilt:base.tilt+nod+emphasis*[0,.15,-.13,-.035][tone]}};
    });
    return {speaker:line?.actor??null,actors};
  }
  function style(i,face){
    const col=palette[i],out={hat:'none',cols:[col,col],belt:false};
    out.headwear=(c,x,y,r)=>{
      c.save();c.translate(x,y);
      const hair=['#3a302e','#6f402e','#3c3039','#938a83','#563932'][i];
      if(i===1||i===4){
        c.beginPath();c.arc(0,-.05,r*.94,Math.PI,TAU);c.closePath();
        fillStroke(c,i===4?'#e39d37':'#324d6b',.014);
        line(c,-.16,-.06,.212,-.06,.029,INK);
        line(c,-.16,-.06,.212,-.06,.014,col);
      }else{
        c.beginPath();c.moveTo(-.168,-.073);c.bezierCurveTo(-.19,-.207,.08,-.273,.18,-.082);
        c.quadraticCurveTo(.052,-.135,-.06,-.088);c.lineTo(-.08,-.124);c.closePath();fillStroke(c,hair,.01);
        if(i===2||i===3){circle(c,-.145,-.157,.07);fillStroke(c,hair,.012)}
      }
      c.restore();
    };
    if(i===0||i===3)out.faceOverlay=(c,x,y)=>{
      const center=x+.052*face.yaw,dy=y-.006+.007*face.look[1],rx=.069-.010*Math.abs(face.yaw);
      for(const side of [-1,1]){circle(c,center+side*rx,dy,.059);fillStroke(c,null,.007)}
      line(c,center-rx+.059,dy,center+rx-.059,dy,.008);
    };
    return out;
  }
  function draw(c,plan,t,{x=540,y=1340,s=plan.inner?820:Math.min(740,1600/plan.count),flip=1,
                          drawActor=drawStick,actors=[]}={}){
    if(![x,y,s].every(Number.isFinite)||s<=0||Math.abs(flip)!==1)throw RangeError('Invalid cast placement');
    const state=sample(plan,t),cast=[];
    for(const [i,{pose,flip:dir}] of state.actors.entries()){
      const small=plan.inner&&i===1;
      const [ix,iy]=small?cast[0].world([.288,-.583]):[x+flip*(i-(plan.count-1)/2)*.61*s,y];
      if(small){
        const [sx,sy]=cast[0].world([.116,-.564]);
        c.save();c.fillStyle='#fdf3ff';
        circle(c,sx,sy,s*.018);c.fill();
        circle(c,lerp(sx,ix,.35),lerp(sy,iy,.35),s*.028);c.fill();
        ellipse(c,ix,iy,s*.091,s*.028);c.fill();c.restore();
      }
      const design=small?{hat:'none',belt:false,shadow:false,cols:['#854db3','#a678ce']}:style(i,pose.face);
      cast.push(drawActor(c,{...design,...actors[i],s:small?s*.295:s,x:ix,y:iy,
        t,flip:flip*dir,sequence:'social',partner:false,physics:{pair:[pose]},
        hand(ctx,k,end){
          ctx.save();ctx.translate(...end);ctx.rotate(-pose.lean);ctx.scale(.001,.001);
          const p=pose.props;
          if(k==='R')StickMeet.palm(ctx,p);else StickStage.hand(ctx,.83,-.35);
          ctx.restore();
        }}));
    }
    return {cast,speaker:state.speaker};
  }
  return Object.freeze({fromLines,compile,sample,draw});
})();
