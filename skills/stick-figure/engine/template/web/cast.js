// Staged dialogue. Times and syllable peaks are in seconds. Actor indices
// stay attached to the same wardrobe and stage mark across cuts.
const StickCast=(()=>{
  'use strict';
  const palette=['#23776e','#c86b39','#4663a2','#994367','#e0a638'];
  const actions=['explain','ask','point','shrug','laugh'];
  function vowels(text){
    return String(text).toLocaleLowerCase('tr-TR').match(/[aeıioöuü]/g)??['a'];
  }
  // Relative durations when a recording has only line times. Timed words
  // take precedence and preserve every pause in the source.
  function estimate(text,start,end){
    const tokens=text.trim().split(/\s+/).filter(Boolean);
    if(!tokens.length)return [];
    const weights=tokens.map(w=>vowels(w).length+.22+(/[,.?!…]$/.test(w) ? .55:0));
    const unit=(end-start)/weights.reduce((a,b)=>a+b,0);
    let cursor=start;
    return tokens.map((w,i)=>{
      const s=cursor;
      cursor+=unit*weights[i];
      return {s,e:s+vowels(w).length*unit,w};
    });
  }
  // The role list may come from a separate script. Never assign a narrator
  // to a visible speaker or guess which character an unknown voice belongs to.
  function fromLines(roles,timing,voices,{origin=0}={}){
    if(!Array.isArray(roles)||!Array.isArray(timing)||roles.length!==timing.length||
       !Number.isFinite(origin)||!voices)throw RangeError('Role and timing rows must match');
    const turns=[];
    let previous=origin;
    for(const [i,role] of roles.entries()){
      const {voice,action,to,reaction}=role;
      if(!Object.hasOwn(voices,voice))throw RangeError('Unknown voice at line '+i);
      const actor=voices[voice];
      const row=timing[i],start=row.start??row.s,end=row.end??row.e;
      if(![start,end].every(Number.isFinite)||end<=start||start<previous-1e-8||start<origin)
        throw RangeError('Invalid voice timing at line '+i);
      previous=end;
      if(actor===null)continue;
      let beats=row.beats;
      const words=row.words??(role.text?estimate(role.text,start,end):null);
      const shapes=beats?(row.shapes??[]):[];
      if(!beats&&Array.isArray(words)){
        beats=[];
        for(const word of words){
          const a=word.s??word.start,b=word.e??word.end;
          if(![a,b].every(Number.isFinite)||b<=a||a<start-1e-6||b>end+1e-6)
            throw RangeError('Word outside turn at line '+i);
          const sounds=vowels(word.w??word.text??word.word??'');
          const step=(b-a)/sounds.length;
          sounds.forEach((v,j)=>{
            shapes.push(v);
            beats.push([a-start+(j+.5)*step,Math.min(.115,.47*step),
              'ae'.includes(v)?40:'oöuü'.includes(v)?29:22]);
          });
        }
      }
      turns.push({actor,start:start-origin,duration:end-start,action,to,beats,shapes,reaction});
    }
    return turns;
  }
  function compile({count=2,turns,inner=false,tone=0,trackEnd=0}){
    if(![0,1,2,3].includes(tone)||!Number.isInteger(count)||count<2||count>5||(inner&&count!==2)||!Array.isArray(turns)||
       !Number.isFinite(trackEnd)||trackEnd<0||(!turns.length&&!trackEnd))
      throw RangeError('Expected two to five actors and ordered turns');
    let end=0;
    const lines=turns.map(({actor,start,duration,action='explain',beats,to,shapes=[],reaction},i)=>{
      if(!Number.isInteger(actor)||actor<0||actor>=count||![start,duration].every(Number.isFinite)||
         start<end-1e-8||duration<=0||!actions.includes(action)||
         (to!=null&&(!Number.isInteger(to)||to===actor||to<0||to>=count)))
        throw RangeError('Invalid speaker or turn '+i);
      if(beats!==undefined&&(!Array.isArray(beats)||beats.some(q=>!Array.isArray(q)||q.length!==3||
        !q.every(Number.isFinite)||q[1]<=0||q[0]<q[1]||q[0]+q[1]>duration+1e-9||q[2]<0||q[2]>55)))
        throw RangeError('Invalid syllable in turn '+i);
      if(!Array.isArray(shapes)||(shapes.length&&shapes.length!==beats?.length)||
         shapes.some(s=>typeof s!=='string'||!/^[aeıioöuü]$/.test(s)))throw RangeError('Invalid vowel track');
      end=start+duration;
      return {actor,start,end,action,to,reaction,beats:beats?.map((b,j)=>[...b,shapes[j]])};
    });
    return {count,inner,lines:StickConversation.prepare(lines),duration:Math.max(end,trackEnd),tone};
  }
  const sample=StickConversation.sample;
  // Each pair must be in frame for its entire exchange. Start widening
  // ahead of the next turn and hold the previous pair through the handoff.
  function framing(plan,{x=540,y=1340,s=1600/plan.count,flip=1}={}){
    const slot=i=>x+flip*(i-(plan.count-1)/2)*.61*s;
    const margin=1.12,events=new Map(),active=new Set(),keys=[];
    for(const line of plan.lines){
      for(const at of [line.start-margin,line.end+margin]){
        if(!events.has(at))events.set(at,[]);
        events.get(at).push(line);
      }
    }
    let previous=[1,540,960];
    for(const at of [...events.keys()].sort((a,b)=>a-b)){
      for(const line of events.get(at)){
        if(active.has(line))active.delete(line);
        else active.add(line);
      }
      const marks=[...active].flatMap(q=>[slot(q.actor),slot(q.to)]);
      const left=Math.min(...marks),right=Math.max(...marks);
      const z=active.size?clamp(1080/(right-left+.72*s),1,2.5):1;
      const cx=active.size?clamp((left+right)/2,540/z,1080-540/z):540;
      const cy=clamp(y-.55*s,960/z,1920-960/z);
      // Blend screen transforms directly so even overlapping moves stay in bounds.
      const next=[z,cx*z,cy*z];
      keys.push({at,delta:next.map((v,i)=>v-previous[i])});
      previous=next;
    }
    return t=>{
      let zoom=1,dx=540,dy=960;
      for(const {at,delta} of keys){
        if(t<at-margin)break;
        const u=clamp(.5+(t-at)/(2*margin)),w=u*u*(3-2*u);
        zoom+=delta[0]*w;dx+=delta[1]*w;dy+=delta[2]*w;
      }
      return {cx:dx/zoom,cy:dy/zoom,zoom};
    };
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
        t,flip:flip*dir,sequence:'conversation',physics:{pose},
        hand(ctx,k,end){
          ctx.save();ctx.translate(...end);ctx.rotate(-pose.lean);ctx.scale(.001,.001);
          const h=pose.props.hands[k];
          if(k==='L')ctx.scale(-1,1);
          ctx.rotate(h.turn);
          const point=clamp(h.point);
          if(point>0)for(const [width,color] of [[22,INK],[12,'#fff5d9']])
            line(ctx,-10,-12,-10,-12-70*point,width,color);
          StickStage.hand(ctx,lerp(h.grip,1,point));
          ctx.restore();
        }}));
    }
    return {cast,speaker:state.speaker};
  }
  return Object.freeze({fromLines,compile,sample,framing,draw});
})();
