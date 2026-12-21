// Offline integration, including backwards sampling and the actual renderer.
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try{
    const page=await browser.newPage({offline:true}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('requestfailed',req=>errors.push(req.url()));
    await page.goto(pathToFileURL(path.resolve(__dirname,'../template/web/index.html')).href+'?render=1');
    await page.addScriptTag({path:path.resolve(__dirname,'../../../../Stick-Figure-Director-Rig/director-rig.js')});
    const result=await page.evaluate(()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      const near=(a,b,eps=.0001)=>check(Math.abs(a-b)<eps,a+' vs '+b);
      const distance=([x,y],[a,b])=>Math.hypot(x-a,y-b);
      const canvas=document.createElement('canvas');canvas.width=270;canvas.height=480;
      const ctx=canvas.getContext('2d');ctx.scale(.25,.25);
      function render(plan,t,flip=1){
        ctx.clearRect(0,0,1080,1920);
        plan.draw(ctx,t,{flip,drawActor:drawDirectedStick});
        near(ctx.getTransform().a,.25);
        return canvas.toDataURL();
      }
      let samples=0,grips=0,feet=0;
      function inspect(plan,rate=60){
        let prev;
        for(let i=0;i<=Math.ceil(plan.duration*rate);i++){
          const f=plan.sample(i/rate);samples++;
          for(const [j,{pose,x,flip}] of f.actors.entries()){
            for(const k of ['L','R']){
              const leg=pose.legs[k],arm=pose.arms[k];
              near(distance(leg.root,leg.joint),155);
              near(distance(leg.joint,leg.end),155);
              near(distance(arm.root,arm.joint),140);
              near(distance(arm.joint,arm.end),130);
              const last=prev?.actors[j];
              for(const key of ['toe','heel']){
                check(leg[key][1]<=1e-6,'shoe below floor');
                if(leg.contact===key||leg.contact==='sole'){
                  near(leg[key][1],0);
                  const old=last?.pose.legs[k];
                  if(old&&(old.contact===key||old.contact==='sole')){
                    near(last.x+flip*old[key][0],x+flip*leg[key][0]);feet++;
                  }
                }
              }
            }
          }
          for(const p of f.props){
            for(const j of p.holders){
              const {x,flip,pose}=f.actors[j],end=pose.arms.R.end;
              near(x+flip*end[0],p.center[0]-flip*p.half*Math.cos(p.angle));
              near(end[1],p.center[1]-flip*p.half*Math.sin(p.angle));grips++;
            }
            if(p.table!=null)near(p.center[1],-430);
          }
          prev=f;
        }
      }
      function joints(state){
        return state.actors.flatMap(a=>[a.x,...a.pose.hip,a.pose.lean,a.pose.tilt,
          ...a.pose.face.look,...a.pose.face.acting,...['L','R'].flatMap(k=>
            [a.pose.arms[k],a.pose.legs[k]].flatMap(l=>[...l.root,...l.joint,...l.end]))])
          .concat(state.props.flatMap(p=>p.center));
      }
      function joins(plan){
        for(const [key,t] of Object.entries(plan.cues))if(/\.(start|end)$/.test(key)){
          const a=joints(plan.sample(t-1e-7)),b=joints(plan.sample(t+1e-7));
          const err=Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
          check(err<.001,'jump at '+key+' by '+err);
        }
      }
      for(const sign of [-1,1])for(const item of ['letter','vial','parcel']){
        const plan=StickScene.compile({actors:[{x:-615*sign,flip:sign},{x:1475*sign,flip:-sign}],
          tables:{start:320*sign,finish:750*sign},props:[{id:'box',item,table:'start'}],
          actions:[{action:'walk',to:'start'},{id:'get',action:'take',prop:'box'},
            {action:'inspect',expression:'doubt'},
            {parallel:[{id:'go',action:'walk',meet:1,text:'Sana bir şey getirdim.'},
              {actor:1,action:'nod',watch:'box',delay:.21,duration:1.2}]},
            {id:'give',action:'give',to:1},
            {parallel:[{action:'walk',to:-155*sign},{actor:1,action:'inspect',expression:'joy'}]},
            {actor:1,action:'walk',to:'finish'},{actor:1,id:'put',action:'place',table:'finish'},
            {actor:1,action:'wave'}],duration:16,at:{'give.contact':8.1,'give.release':8.7},follow:true});
        inspect(plan);joins(plan);
        const at=key=>plan.sample(plan.cues[key]).props[0];
        check(at('get.contact').holders[0]===0,'take');
        check(at('give.contact').holders.join()==='0,1','both hands on object');
        check(at('give.release').holders.join()==='1','release after grasp');
        check(at('put.release').holders.length===0,'final release');
        check(plan.sample(16).props[0].table==='finish','persistence');
        near(plan.cues['give.contact'],8.1);near(plan.cues['give.release'],8.7);
        const pixels=render(plan,8.35,sign);
        render(plan,15,sign);render(plan,.7,sign);
        check(render(plan,8.35,sign)===pixels,'reverse seek');
      }
      for(const action of ['cards','dial','phone','circle','stamp','gavel']){
        const plan=StickScene.compile({actors:[{x:225,flip:-1}],actions:[
          {action:'walk',to:0},{action,id:'task',delay:.24},{action:'walk',to:355}]});
        inspect(plan);joins(plan);
        const end=plan.sample(plan.duration).stations[0].props;
        if(action==='stamp')check(end.print,'lost stamp');
        if(action==='circle')near(end.progress,1);
        if(action==='cards')check(end.cards[2].point[0]>350,'lost sorted cards');
        for(const t of [0,plan.duration*.46,plan.duration])render(plan,t,-1);
      }
      for(const d of [1,80,190,280,383,400,401,749,800,1213]){
        inspect(StickScene.compile({actors:[{x:0},{x:3000,flip:-1}],actions:[
          {parallel:[{action:'walk',to:d},{actor:1,action:'walk',to:3000+d}]},
          {parallel:[{action:'walk',to:0},{actor:1,action:'walk',to:3000}]}]}));
      }
      // Two independent transactions while a third actor works at a desk.
      const group=StickScene.compile({actors:[{x:0},{x:700,flip:-1},{x:1300}],
        props:[{id:'glass',actor:0,item:'vial'},{id:'gift',table:'shelf',item:'parcel'}],
        tables:{shelf:380},actions:[
          {parallel:[{action:'walk',to:160},{actor:1,action:'take',prop:'gift',delay:.25},
            {action:'stamp',actor:2}]},
          {parallel:[{action:'walk',to:0},{actor:1,action:'place',table:'shelf'}]},
          {action:'give',to:1,id:'pass'},{action:'wait',duration:2}]});
      inspect(group);joins(group);
      const saved=group.sample(group.cues['pass.contact']);
      check(saved.props[0].holders.length===2&&saved.props[1].table==='shelf','crossed transactions');
      check(saved.stations[0].props.print,'stamp not retained');
      check(Array.from({length:30},(_,i)=>group.sample(i/30).props[0].slosh)
        .some(angle=>Math.abs(angle)>.1),'missing liquid inertia');
      near(group.sample(group.duration).props[0].slosh,0,.001);
      near(group.sample(group.cues['pass.contact']).props[0].slosh,saved.props[0].slosh);
      render(group,group.cues['pass.contact']);
      const actors=[{x:0},{x:700,flip:-1}];
      const props=[{id:'p',item:'letter',actor:0}];
      const speaking=StickScene.compile({actors,props,actions:[{parallel:[
        {action:'explain',words:[{s:.3,e:.6,w:'göl'},{s:1,e:1.2,w:'ev'}],duration:1.5},
        {actor:1,action:'shake',duration:2.4,delay:.3}]},
        {action:'give',to:1},{action:'give',actor:1,to:0},{action:'shrug'}]});
      inspect(speaking);joins(speaking);
      near(speaking.sample(.45).actors[0].pose.face.round,1);
      near(speaking.sample(.8).actors[0].pose.face.acting[8],0);
      near(speaking.sample(1.1).actors[0].pose.face.acting[6],47);
      check(speaking.sample(9).props[0].actor===0,'return to first owner');
      for(const actions of [
        [],[{parallel:[]}],[{action:'give',to:0}],[{action:'place',table:'far'}],
        [{action:'stamp'}],[{action:'inspect',actor:1}],[{action:'walk',meet:0}],
        [{parallel:[{action:'give',to:1},{actor:1,action:'wave'}]}],
        [{action:'wait',duration:-1}],[{action:'wave',delay:-1}],
        [{action:'wave',id:'one'},{action:'wait',id:'one'}],[{action:'fake'}]
      ]){
        let failed=false;
        try{StickScene.compile({actors,props,tables:{far:700},actions})}catch(e){failed=e instanceof RangeError}
        check(failed,'accepted invalid scene '+JSON.stringify(actions));
      }
      return {samples,grips,feet};
    });
    assert.deepEqual(errors,[]);
    console.log('Continuous scenes',result);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
