// Comedy clips inside StickScene: attached limbs, planted feet, exact joins,
// the required exaggeration, and silhouettes that differ without a face.
// The staged clips (own props, all body types) run beside them in a second page.
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME}),errors=[];
  const open=async()=>{
    const page=await browser.newPage({offline:true});
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,'../template/web/index.html')).href+'?render=1');
    await page.addScriptTag({path:path.resolve(__dirname,'../../../../Stick-Figure-Director-Rig/director-rig.js')});
    return page;
  };
  try{
    const acted=async()=>(await open()).evaluate(()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      const dist=([x,y],[a,b])=>Math.hypot(x-a,y-b),names=GagMotions.acted;
      check(names.length===16&&GagMotions.names.length===46,'motion list');
      const world=(a,[x,y])=>[a.x+a.flip*x,y];
      const skull=p=>{
        const [dx,dy]=p.headShift??[0,0],y=-(320*(p.stretch??1)+145)+dy,c=Math.cos(p.lean),s=Math.sin(p.lean);
        return [p.hip[0]+c*dx-s*y,p.hip[1]+s*dx+c*y];
      };
      let samples=0,contacts=0,maxSlip=0,maxStep=0,maxJoin=0;
      const scene=(motion,cmd={},actor={x:0},extra={})=>StickScene.compile({actors:[actor],...extra,actions:[
        {action:'wait',duration:.1},{id:'g',action:'gag',motion,...cmd},{action:'wait',duration:.1}]});
      function inspect(plan,tag,limit){
        let prev;
        for(let i=0;i<=plan.duration*120;i++){
          const a=plan.sample(i/120).actors[0],p=a.pose,at=tag+' at '+(i/120).toFixed(2);samples++;
          const points={hip:p.hip,head:skull(p)};
          for(const [k,s] of [['L',-1],['R',1]]){
            const l=p.legs[k],m=p.arms[k],n=p.armLength?.[k]??1;
            check(Math.abs(dist(l.root,l.joint)-155)<1e-4&&Math.abs(dist(l.joint,l.end)-155)<1e-4,'leg length '+at);
            check(Math.abs(dist(m.root,m.joint)-140*n)<1e-4&&Math.abs(dist(m.joint,m.end)-130*n)<1e-4,'arm length '+at);
            check(n<1.6,'arm too long '+at);
            // Roots stay on the torso: sockets near the pelvis, shoulders near its top.
            check(dist(l.root,p.hip)<33,'loose hip '+at);
            const q=Math.cos(p.lean),d=Math.sin(p.lean),x=m.root[0]-p.hip[0],y=m.root[1]-p.hip[1];
            const u=q*x+d*y,v=(-d*x+q*y)/(p.stretch??1);
            check(Math.abs(u)<=112&&v<-225&&v>-335,'loose shoulder '+at+' '+u+' '+v);
            for(const e of ['toe','heel']){
              check(l[e][1]<1e-6,'shoe below floor '+at);
              const o=prev?.pose.legs[k];
              if((l.contact===e||l.contact==='sole')&&o&&(o.contact===e||o.contact==='sole')){
                maxSlip=Math.max(maxSlip,Math.abs(world(a,l[e])[0]-world(prev,o[e])[0]));contacts++;
              }
            }
            check(m.end[1]<-20&&m.joint[1]<5&&l.joint[1]<-5,'limb below floor '+at);
            Object.assign(points,{['hand'+k]:m.end,['elbow'+k]:m.joint,['knee'+k]:l.joint,['foot'+k]:l.end});
          }
          check(points.head[1]<-170,'head below floor '+at);
          for(const [k,v] of Object.entries(points)){
            const q=points[k]=world(a,v);check(q.every(Number.isFinite),'NaN '+at);
            if(prev&&prev.flip===a.flip){const step=dist(q,prev.points[k]);if(step>limit)throw Error(k+' jumps '+step+' '+at);maxStep=Math.max(maxStep,step)}
          }
          prev={x:a.x,flip:a.flip,pose:p,points};
        }
        const joints=s=>s.actors.flatMap(a=>[a.x,a.flip,...a.pose.hip,a.pose.lean,a.pose.tilt,...a.pose.face.acting,...a.pose.face.look,
          ...['L','R'].flatMap(k=>[a.pose.arms[k],a.pose.legs[k]].flatMap(l=>[...l.root,...l.joint,...l.end]))]).concat(s.props.flatMap(p=>p.center));
        for(const k of ['g.start','g.end']){
          const a=joints(plan.sample(plan.cues[k]-1e-7)),b=joints(plan.sample(plan.cues[k]+1e-7));
          maxJoin=Math.max(maxJoin,...a.map((v,i)=>Math.abs(v-b[i])));
        }
        check(maxJoin<.01,'join '+tag+' '+maxJoin);
      }
      for(const name of names){
        for(const cmd of [{},{duration:5.3}])inspect(scene(name,cmd),name,190);
        inspect(scene(name,{duration:1.2},{x:300,flip:-1}),name+' fast',260);
        // A held object stays in the hand.
        const plan=scene(name,{},{x:0},{props:[{id:'p',item:'letter',actor:0}]});
        for(let i=0;i<=plan.duration*60;i++){
          const s=plan.sample(i/60),a=s.actors[0],p=s.props[0],h=world(a,a.pose.arms.R.end);
          const want=[p.center[0]-a.flip*p.half*Math.cos(p.angle),p.center[1]-a.flip*p.half*Math.sin(p.angle)];
          check(dist(h,want)<1e-6,'lost prop '+name);
        }
      }
      for(const motion of names.filter(GagMotions.travels))for(const to of [-1300,-240,220,1700]){
        const plan=scene(motion,{to});inspect(plan,motion+' to '+to,190);
        const last=plan.sample(plan.duration).actors[0];check(Math.abs(last.x-to)<1e-6&&last.flip===1,'missed mark '+motion);
      }
      let refused=false;try{scene('wave',{to:400})}catch(e){refused=e instanceof RangeError}check(refused,'accepted fixed gag with destination');

      // Required exaggeration, on the frames that carry the joke.
      const all=name=>{const plan=scene(name);return Array.from({length:Math.ceil(plan.duration*60)},(_,i)=>plan.sample(i/60).actors[0].pose)};
      const jump=all('surpriseJump'),stand=jump[0];
      const rise=Math.max(...jump.filter(p=>!p.legs.L.contact&&!p.legs.R.contact).map(p=>stand.hip[1]-p.hip[1]));
      check(rise>=380,'jump lower than one head: '+rise);
      for(const name of ['faint','laughFall','slipFall']){
        const down=all(name).filter(p=>Math.abs(p.lean)>1.38&&p.hip[1]>-125&&skull(p)[1]>-205);
        check(down.length>40,name+' does not lie on the floor');
      }
      const run=all('panicRun'),stretch=Math.max(...run.map(p=>Math.abs(p.legs.L.end[0]-p.legs.R.end[0])));
      check(run.filter(p=>p.lean>.48).length>40&&stretch>360,'timid run '+stretch);
      const beg=all('beg').filter(p=>['L','R'].every(k=>p.legs[k].joint[1]>-24)&&dist(p.arms.L.end,p.arms.R.end)<45&&p.arms.R.end[0]-p.hip[0]>150);
      check(beg.length>60,'beg does not kneel with joined hands');
      const peak=name=>{const plan=scene(name,{expression:'calm'});return plan.sample(.1+(plan.cues['g.end']-.1)*GagMotions.peak(name)).actors[0]};
      for(const [name,hands] of Object.entries({surpriseJump:'LR',freeze:'LR',point:'R',wave:'R',victoryDance:'LR',shrug:'LR',panicRun:'LR',beg:'R'})){
        const p=peak(name).pose,h=skull(p);
        for(const k of hands)check(dist(p.arms[k].end,h)>205,name+' hand hidden by head '+k+' '+dist(p.arms[k].end,h));
      }
      for(const name of ['jawDrop','facepalm','sobbing']){
        const p=peak(name).pose;check(p.layers.R==='front'&&dist(p.arms.R.end,skull(p))<215,name+' hand is not on the face');
      }
      {
        const p=peak('facepalm').pose,d=dist(p.arms.R.end,skull(p));
        check(d>148,'facepalm hand still inside the skull '+d);
      }

      // Black shapes, aligned at the feet. Compare every pair, thin limbs dominate.
      const v=document.createElement('canvas');v.width=v.height=180;const c=v.getContext('2d',{willReadFrequently:true});
      const masks=names.map(name=>{
        const a=peak(name),p=a.pose;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,180,180);
        c.translate(90-(p.hip[0]+230*Math.sin(p.lean))*.105,166);c.scale(.105,.105);
        drawDirectedStick(c,{x:0,y:0,s:1000,shadow:false,sequence:'sceneActor',physics:{pose:p}});c.setTransform(1,0,0,1,0,0);
        const d=c.getImageData(0,0,180,180).data;return Uint8Array.from({length:180*180},(_,i)=>d[i*4+3]>90?1:0);
      });
      let closest=['','',1];
      masks.forEach((m,i)=>masks.slice(0,i).forEach((q,j)=>{
        let both=0,any=0;for(let k=0;k<m.length;k++){both+=m[k]&q[k];any+=m[k]|q[k]}
        const change=1-both/any;if(change<closest[2])closest=[names[j],names[i],change];
      }));
      check(closest[2]>.2,'similar silhouettes '+closest);

      // Clothes and body types keep their joints together and draw cleanly.
      const styles=StickWardrobe.characters.map(character=>({character}));let drawn=0,maxGap=0;
      for(const [i,name] of names.entries())for(const [j,style] of styles.entries()){
        const plan=scene(name,{},{x:0,style}),t=plan.duration*((i*7+j*3)%19+.5)/19;
        plan.draw(c,t);drawn++;
        const p=plan.sample(t).actors[0].pose,o={...style,sequence:'sceneActor',physics:{pose:p},x:0,y:0,s:1000};
        const m=StickSequence.pose(o),r=StickWardrobe.rig(o,m);
        for(const k of ['L','R'])for(const l of [r.arms[k],r.legs[k]]){
          const src=l===r.arms[k]?m.arms[k]:m.legs[k],cross=q=>(q.end[0]-q.root[0])*(q.joint[1]-q.root[1])-(q.end[1]-q.root[1])*(q.joint[0]-q.root[0]);
          check([...l.root,...l.joint,...l.end].every(Number.isFinite),'dressed limb '+name);
          // The joint must bend to the same side as in the authored pose.
          if(Math.abs(cross(src))>.004&&Math.abs(cross(l))>.0001)check(Math.sign(cross(src))===Math.sign(cross(l)),'reversed joint '+name+' '+style.character);
        }
        for(const k of ['L','R'])maxGap=Math.max(maxGap,Math.abs(r.legs[k].root[1]+.3));
      }
      check(maxGap<.07,'dressed hip gap '+maxGap);
      return {samples,contacts,maxSlip,maxStep,maxJoin,rise,stride:stretch,closest,drawn};
    });
    const staged=async()=>(await open()).evaluate(()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)},none=()=>{};
      const dist=([x,y],[a,b])=>Math.hypot(x-a,y-b),G=GagMotions,names=G.names.filter(n=>!G.acted.includes(n));
      check(names.length===30,'staged list');
      const scene=(motion,cmd={},actor={x:0},extra={})=>StickScene.compile({actors:[actor],...extra,actions:[
        {action:'wait',duration:.1},{id:'g',action:'gag',motion,...cmd},{action:'wait',duration:.1}]});
      const world=(a,[x,y])=>[a.x+a.flip*x,y],finite=(v,at)=>{
        if(typeof v==='number')check(Number.isFinite(v),'NaN '+at);
        else if(v&&typeof v==='object')for(const [k,q] of Object.entries(v))finite(q,at+'.'+k);
      };
      let samples=0,contacts=0,maxSlip=0,slip='',maxStep=0,step='',maxJoin=0;
      function inspect(plan,name,tag,limit){
        let prev,props=0;
        for(let i=0;i<=plan.duration*120;i++){
          const s=plan.sample(i/120),a=s.actors[0],p=a.pose,at=name+tag+' at '+(i/120).toFixed(2),points={hip:p.hip};samples++;
          finite([p.hip,p.lean,p.tilt,p.stretch,p.legs,p.arms,p.headShift,p.headScale],at);finite(s.interactions,at+' prop');props+=s.interactions?.length??0;
          for(const k of ['L','R']){
            const l=p.legs[k],m=p.arms[k],n=p.armLength?.[k]??1;
            check(Math.abs(dist(l.root,l.joint)-155)<1e-4&&Math.abs(dist(l.joint,l.end)-155)<1e-4,'leg length '+at);
            check(Math.abs(dist(m.root,m.joint)-140*n)<1e-4&&Math.abs(dist(m.joint,m.end)-130*n)<1e-4,'arm length '+at);
            check(n<2.5,'arm too long '+at+' '+n);check(m.end[1]<-20,'hand below floor '+at);
            for(const e of ['toe','heel']){
              check(l[e][1]<1e-6,'shoe below floor '+at+' '+l[e][1]);
              const o=prev?.pose.legs[k];
              if((l.contact===e||l.contact==='sole')&&o&&(o.contact===e||o.contact==='sole')&&prev.flip===a.flip){
                const d=Math.abs(world(a,l[e])[0]-world(prev,o[e])[0]);if(d>maxSlip){maxSlip=d;slip=at}contacts++;
              }
            }
            Object.assign(points,{['hand'+k]:m.end,['foot'+k]:l.end});
          }
          for(const [k,v] of Object.entries(points)){
            const q=points[k]=world(a,v);
            if(prev&&prev.flip===a.flip){const d=dist(q,prev.points[k]);if(d>maxStep){maxStep=d;step=k+' '+at}check(d<limit,k+' jumps '+d+' '+at)}
          }
          prev={x:a.x,flip:a.flip,pose:p,points};
        }
        check(props>0,'no props '+name);
        const joints=s=>s.actors.flatMap(a=>[a.x,a.flip,...a.pose.hip,a.pose.lean,a.pose.tilt,a.pose.stretch??1,...a.pose.face.acting,...a.pose.face.look,
          ...['L','R'].flatMap(k=>[a.pose.arms[k],a.pose.legs[k]].flatMap(l=>[...l.root,...l.joint,...l.end]))]);
        for(const k of ['g.start','g.end']){
          const a=joints(plan.sample(plan.cues[k]-1e-7)),b=joints(plan.sample(plan.cues[k]+1e-7));
          maxJoin=Math.max(maxJoin,...a.map((v,i)=>Math.abs(v-b[i])));check(maxJoin<.01,'join '+name+tag+' '+k+' '+maxJoin);
        }
      }
      for(const name of names){
        const n=G.duration(name),plan=scene(name),c=plan.cues;
        inspect(plan,name,'',190);inspect(scene(name,{duration:n+2.3}),name,' long',190);inspect(scene(name,{duration:n*.6},{x:300,flip:-1}),name,' fast',300);
        const order=['start','anticipation','hit','reaction','settle','end'].map(k=>c['g.'+k]);
        check(order.every((v,i)=>Number.isFinite(v)&&(!i||v>order[i-1])),'cues '+name+' '+order);
        let refused=false;try{scene(name,{},{x:0},{props:[{id:'p',item:'letter',actor:0}]})}catch(e){refused=e instanceof RangeError}
        check(refused,'took a full hand '+name);
      }
      const v=document.createElement('canvas'),Z=.1,W=520,H=250;v.width=W;v.height=H;const c=v.getContext('2d',{willReadFrequently:true});
      const paint=(p,t,shadow)=>{
        const k=p.camera(t);c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);c.setTransform(Z,0,0,Z,260,215);c.translate(k.cx,k.cy);c.scale(1/k.z,1/k.z);c.translate(-540,-960);
        p.draw(c,t,{drawSet:none,drawTable:none,drawActor:(q,a)=>drawDirectedStick(q,{...a,shadow})});return new Uint32Array(c.getImageData(0,0,W,H).data.buffer);
      };
      // Shapes at the joke, with props, against every other gag.
      const masks=G.names.map(name=>{const p=scene(name,{expression:'calm'},{x:0,style:{character:'memur'}}),d=paint(p,.1+(p.cues['g.end']-.1)*G.peak(name),false);return Uint8Array.from(d,q=>(q>>>24)>90?1:0)});
      let closest=['','',1];
      masks.forEach((m,i)=>masks.slice(0,i).forEach((q,j)=>{
        if(i<16)return;let both=0,any=0;for(let k=0;k<m.length;k++){both+=m[k]&q[k];any+=m[k]|q[k]}
        const change=1-both/any;if(change<closest[2])closest=[G.names[j],G.names[i],change];
      }));
      check(closest[2]>.2,'similar silhouettes '+closest);
      check(contacts>1e5&&maxSlip<.05,'sliding foot '+maxSlip+' '+slip);
      return {samples,contacts,maxSlip,slip,maxStep,step,maxJoin,closest};
    });
    // Every clip on people, objects and creatures: inside the promised camera room.
    const parts=3,bodies=async part=>(await open()).evaluate(({part,parts})=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)},none=()=>{},G=GagMotions,names=G.names.filter(n=>!G.acted.includes(n));
      const scene=(motion,cmd,actor)=>StickScene.compile({actors:[actor],actions:[{action:'wait',duration:.1},{id:'g',action:'gag',motion,...cmd},{action:'wait',duration:.1}]});
      const v=document.createElement('canvas'),Z=.1,W=520,H=250;v.width=W;v.height=H;const c=v.getContext('2d',{willReadFrequently:true});
      const paint=(p,t,shadow)=>{
        const k=p.camera(t);c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);c.setTransform(Z,0,0,Z,260,215);c.translate(k.cx,k.cy);c.scale(1/k.z,1/k.z);c.translate(-540,-960);
        p.draw(c,t,{drawSet:none,drawTable:none,drawActor:(q,a)=>drawDirectedStick(q,{...a,shadow})});return new Uint32Array(c.getImageData(0,0,W,H).data.buffer);
      };
      const cast=[...StickWardrobe.characters,...StickObjects.names,...StickCreatures.names];let drawn=0,spill=0,worst='';
      for(const [i,name] of names.entries())for(const [j,character] of cast.entries()){
        if(j%parts!==part)continue;
        const p=scene(name,{},{x:0,style:{character}}),e=G.extent(name,undefined,{character});
        // Six moments of every clip, on every body.
        for(let q=0;q<6;q++){
          const t=p.duration*(q+((i*7+j*3)%19+.5)/19)/6,d=paint(p,t,false);drawn++;let l=W,r=0,top=H,ink=0;
          for(let k=0;k<d.length;k++)if((d[k]>>>24)>90){const x=k%W,y=(k/W)|0;ink++;if(x<l)l=x;if(x>r)r=x;if(y<top)top=y}
          check(ink>300,'nothing drawn '+name+' '+character);
          const over=Math.max(e.x[0]-(l-260)*10,(r-259)*10-e.x[1],e.top-(top-215)*10);if(over>spill){spill=over;worst=name+' '+character+' '+t.toFixed(2)}
        }
      }
      check(spill<=40,'outside the camera room by '+spill+' '+worst);
      return {drawn,spill,worst};
    },{part,parts});
    const [report,shows,...drawn]=await Promise.all([acted(),staged(),...Array.from({length:parts},(_,i)=>bodies(i))]);
    assert.deepEqual(errors,[]);console.log('Gag motions',report,'Staged gags',shows,'Drawn',drawn);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
