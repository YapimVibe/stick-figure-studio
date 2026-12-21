// Exercise the actual renderer, including its transforms, grip and shoe paths.
const {chromium}=require('playwright');
const path=require('node:path');
const web=path.resolve(__dirname,'../template/web');
(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
 try{
  const p=await browser.newPage();
  for(const n of ['lib','locomotion','acting','sequence','vendor/matter.min','rigid','contact-lab','contact-art','chars'])
    await p.addScriptTag({path:path.join(web,n+'.js')});
  console.table(await p.evaluate(()=>{
    const c=document.createElement('canvas').getContext('2d'),report=[];
    let where='custom',hands,feet;
    const dist=([x,y],[a,b])=>Math.hypot(x-a,y-b);
    function check(ok,reason){if(!ok)throw Error(where+' '+reason)}
    function same(a,b){check(JSON.stringify(a)===JSON.stringify(b),'seek or re-bake changed state')}
    const pos=(x,y)=>{const p=c.getTransform().transformPoint({x,y});return [p.x,p.y]};
    for(const name of ['ellipse','moveTo','lineTo']){
      const fn=c[name].bind(c);
      c[name]=(x,y,...args)=>{
        if(name==='ellipse'&&args[0]===26&&args[1]===26)hands.push(pos(x,y));
        if(name==='moveTo'&&y===16&&x<=-18)feet.push([pos(x,y)]);
        if(name==='lineTo'&&y===16&&x>=18)feet.at(-1).push(pos(x,y));
        return fn(x,y,...args);
      };
    }
    const body={id:'test',x:0,y:-200,w:40,h:60};
    for(const bodies of [[body,body],[{...body,release:-1}],[{...body,r:20,breakSpeed:100}],[{...body,drag:NaN}]]){
      let rejected=false;
      try{StickWorld.bake({frames:2,bodies})}catch{rejected=true}
      check(rejected,'Bad body accepted');
    }
    const sim=StickWorld.bake({frames:61,bodies:[{...body,release:.5,vx:20,drag:0}],gravity:0});
    same(sim.sample(-1),sim.sample(.5));check(Math.abs(sim.sample(5)[0].x-30)<.00001,'release clock');
    for(const [sequence,count] of Object.entries(StickLab.frames)){
      const [key,min,max,step,base]=StickLab.settings[sequence];
      const grab=()=>{const s=StickLab.take(sequence);return [s.sample(3),s.sample(.4),s.events,s.sample(1.61)]};
      const first=grab();
      let poses=0,peak=0,locks=0;
      for(const value of [min,max,base]){
        const physics={[key]:value},take=StickLab.take(sequence,physics),end=take.sample(99);
        where=sequence+' '+value;
        check(take.impact?.speed>100,'No primary collision');
        if(sequence==='domino'){
          const n=end.filter(b=>b.art==='tile'&&b.angle>1).length;
          check(value===base?n===7:n<7,'Unexpected propagation '+n);
        }
        if(sequence==='porcelain'){
          const parts=end.filter(b=>b.parent==='vase');
          const broken=take.events.find(e=>e.kind==='break');
          check(value===max?!broken&&parts.length===0:broken&&parts.length===6,'Fracture threshold');
          if(broken){
            check(Math.abs(parts.reduce((s,p)=>s+p.mass,0)-2)<1e-8,'Mass lost');
            check(take.sample(broken.t-1e-5).some(b=>b.id==='vase')&&!take.sample(broken.t).some(b=>b.id==='vase'),'Fracture boundary');
          }
        }
        if(sequence==='pendulum')check(end.some(b=>b.art==='box'&&b.x>1100),'Tower did not fall');
        if(sequence==='lever'){
          const y=take.sample(1.72).find(b=>b.id==='ball').y;
          check(value===min?y>-330:y<-400,'Ball response '+y);
        }
        for(const flip of [-1,1]){
          const u=flip<0?.81:1,o={sequence,physics,x:301,y:925,s:u*1000,flip};
          const local=([x,y])=>[(x-o.x)*flip/u,(y-o.y)/u];
          let previous=[],contact=[];
          for(let f=0;f<3*count;f++){
            const t=f/90;where=[sequence,value,flip,f].join(' ');
            feet=[];hands=[];
            const {actor:m,objects}=drawContact(c,{...o,t},{debug:f%8===0});
            poses++;
            check(c.getTransform().isIdentity&&hands.length===2&&feet.length===2,'Missing rendered limb or leaked transform');
            const held=objects.find(b=>['bob','load','vase'].includes(b.id));
            for(const [j,k] of ['L','R'].entries()){
              const arm=m.arms[k],leg=m.legs[k],palm=local(hands[j]);
              check(dist(hands[j],m.world(arm.end))<.001,'Palm mismatch');
              if(m.props.grips[k]){
                check(dist(palm,m.props.grips[k])<.001,'Missed grip');
                locks++;
              }
              if(held&&held.locked){
                const dx=Math.abs(held.x-palm[0]),dy=Math.abs(held.y-palm[1]);
                const gap=held.r?Math.hypot(dx,dy)-held.r:Math.hypot(Math.max(0,dx-held.w/2),Math.max(0,dy-held.h/2));
                check(Math.abs(gap-30)<.001,'Grip surface');
              }
              if(sequence==='domino'&&k==='R'&&t<=1.2){
                const a=objects.find(b=>b.id==='palm');
                check(dist(palm,[a.x,a.y])<.001,'Palm collider mismatch');
              }
              for(const [chain,l1,l2] of [[arm,140,130],[leg,155,155]]){
                const [r,v,e]=[chain.root,chain.joint,chain.end].map(m.world).map(local);
                check(Math.abs(dist(r,v)-l1)<.001&&Math.abs(dist(v,e)-l2)<.001,'Limb stretch');
              }
              if(sequence==='lever'){
                const b=objects.find(a=>a.id==='beam');
                const [x,y]=local(m.world(leg.joint));
                const dx=x-b.x,dy=y-b.y,cs=Math.cos(b.angle),sn=Math.sin(b.angle);
                const gap=Math.hypot(Math.max(0,Math.abs(dx*cs+dy*sn)-b.w/2),Math.max(0,Math.abs(dy*cs-dx*sn)-b.h/2));
                check(gap>15,'Knee touching lever');
              }
              const elbow=local(m.world(arm.joint));
              if(previous[j])peak=Math.max(peak,dist(elbow,previous[j]));
              previous[j]=elbow;
              const shoe=feet[j].map(local);
              check(shoe.length===2&&shoe.every(p=>p[1]<.001),'Shoe below floor');
              if(leg.contact){
                check(shoe.every(p=>Math.abs(p[1])<.001),'Floating support');
                if(contact[j])check(dist(shoe[0],contact[j])<.001,'Sliding support');
                contact[j]=shoe[0];
              }else contact[j]=null;
            }
            check(contact.some(Boolean),'Unsupported body');
            for(const a of objects){
              check(Number.isFinite(a.x+a.y+a.angle),'Invalid transform');
              const h=a.r||(Math.abs(a.w*Math.sin(a.angle))+Math.abs(a.h*Math.cos(a.angle)))/2;
              if(a.art)check(a.y+h<4,'Floor penetration '+a.id);
              if(a.id==='bob')check(Math.abs(Math.hypot(a.x-595,a.y+929)-625)<1,'Rope stretch');
              if(a.id==='beam')check(dist([a.x,a.y],[499,-164])<1,'Hinge drift');
            }
          }
        }
      }
      check(peak<22&&locks>100,'Elbow motion or missing grip '+peak);
      same(first,grab());
      report.push({sequence,poses,locks,maxElbowStep:peak.toFixed(2)});
    }
    return report;
  }));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
