// K06. Prop coordinates are relative to the middle of the counter. Each
// wrist is solved in its actor's frame from the same rigid prop transform.
const StickCounter=(()=>{
  'use strict';
  const floor=1350,scale=756,stance=373,surface=-368;
  const schedules={
    return:{place:.24,letGo:.30,touch:.465,push:.50,stop:.65,release:.70,collect:.805,reclaim:.85},
    redeem:{place:.24,letGo:.30,offer:.39,receive:.62,release:.73,carry:.79}
  };
  let sample;
  StickSequence.extend(({add,rotate,mix,foot,ramp,pulse})=>{
    sample=(exchange,u,flip)=>{
      const trade=exchange==='redeem',times=schedules[exchange];
      const put=ramp(u,.065,times.place);
      const take=trade?0:ramp(u,times.reclaim,.97);
      const push=trade?0:ramp(u,times.push,times.stop);
      const offer=trade?ramp(u,times.offer,.59):0;
      const carry=trade?ramp(u,times.carry,.97):0;
      const pay={
        item:trade?'card':'coins',
        center:[-129+104*put-77*push-53*take,
          surface-(trade?12:48)-109*(1-put)-43*4*put*(1-put)-116*take],
        angle:trade?-.21*(1-put):0,
        flat:put,
        owner:u<times.place||(!trade&&u>=times.reclaim)?'customer':'counter'
      };
      const loaf=trade?{item:'bread',center:[113-107*offer-139*carry,-481-58*offer-31*carry],
        angle:.13*(1-offer)-.16*carry,
        owner:u<times.receive?'vendor':u<=times.release?'both':'customer'}:null;
      const grip=(prop,x)=>add(prop.center,rotate([x,0],prop.angle));
      const actors=[0,1].map(i=>{
        const vendor=i===1,dir=vendor?-1:1;
        const reach=vendor?(trade?pulse(u,.35,.59,.74,.898):pulse(u,.29,.48,.70,.86)):
          pulse(u,.03,.231,.31,.43)+(trade?pulse(u,.453,.62,.8,.98):pulse(u,.688,.815,.85,.97));
        const shift=vendor?reach:reach-.28*pulse(u,.39,.46,.55,.69);
        const hip=[35*shift,-296+24*reach];
        const lean=.023+.217*shift-(vendor?0:.058*take);
        const legs={},arms={};
        for(const [side,k] of [[-1,'L'],[1,'R']]){
          const shoe=foot([side*94,-20],0,'sole');
          legs[k]={...StickAct.chain(hip,shoe.end,155,155,-1),...shoe};
          const root=add(hip,rotate([side*74,-235],lean));
          if(k==='L'){
            const a=-.56-.64*reach,b=a+.49-.15*reach;
            const joint=add(root,rotate([0,140],-a));
            arms.L={root,joint,end:add(joint,rotate([0,130],-b))};
          }else arms.R={root};
        }
        // Release the payment before either reaching for the loaf or
        // collecting the returned stack. No hand changes its IK branch.
        const onPay=vendor?(trade?0:pulse(u,.305,times.touch,times.release,.864)):
          1-ramp(u,times.letGo,.421)+(trade?0:ramp(u,.694,times.collect));
        const onBread=!trade?0:vendor?1-ramp(u,times.release,.905):ramp(u,.442,times.receive);
        const paySocket=grip(pay,vendor?62:trade?-61:-32);
        const breadSocket=trade?grip(loaf,-dir*81):null;
        const rest=add(hip,[117,-16]);
        let socket=null,wrist=rest;
        if(onPay||onBread){
          const w=onPay||onBread;
          socket=onPay?paySocket:breadSocket;
          wrist=mix(rest,[stance+dir*socket[0],socket[1]],w);
          wrist[1]-=54*4*w*(1-w);
        }
        arms.R=StickAct.chain(arms.R.root,wrist,140,130,1);
        let contact=null;
        if(onPay===1)contact=pay.item;
        if(onBread===1)contact='bread';
        const curl=vendor?(trade?1-ramp(u,.675,.73):pulse(u,.45,.49,.65,.70)):
          1-ramp(u,.24,.30)+(trade?ramp(u,.62,.675):ramp(u,.805,.85));
        const keys=vendor?[[0,'focus',0],[.235,trade?'calm':'doubt',.09],[.61,trade?'relief':'focus',.13]]:
          [[0,'calm',0],[.14,'focus',.09],[.37,'doubt',.07],[.55,trade?'surprise':'sad',.09],
           [.76,trade?'relief':'tired',.13]];
        const target=trade?mix(pay.center,loaf.center,ramp(u,.325,.5)):pay.center;
        const glance=vendor?pulse(u,.22,.31,.34,.415):pulse(u,.259,.343,.428,.549);
        const head=add(hip,rotate([0,-465],lean));
        const tilt=-.76*lean+.15*reach+(vendor&&!trade ? .08*Math.sin(40*u)*glance:0);
        const [dx,dy]=rotate([stance+dir*target[0]-head[0],target[1]-head[1]],-tilt-lean);
        const distance=Math.hypot(dx,dy);
        const look=mix([.88*dx/distance,.88*dy/distance],[.86,-.14],glance);
        const face=StickAct.face(u,keys,look,vendor?pulse(u,.27,.286,.294,.31):pulse(u,.412,.427,.435,.449));
        if(vendor&&!trade)face.yaw=-.48*glance;
        const props={contact,socket:contact?socket:null,grip:curl,reach:onPay||onBread};
        return {x:540-flip*dir*stance*scale/1000,y:floor,s:scale,flip:flip*dir,
          pose:{hip,lean,tilt,legs,arms,face,offset:0,props}};
      });
      return {actors,pay,loaf,phase:u,flip};
    };
    return {counter:(t,{physics})=>physics.pose};
  });
  function paint(c,p){
    c.save();c.translate(...p.center);c.rotate(p.angle);
    if(p.item==='bread'){
      rrect(c,-103,-58,206,116,57);fillStroke(c,'#d98533',9);
      rrect(c,-94,-52,188,81,40);fillStroke(c,'#ffc766',0);
      for(const x of [-49,0,49])line(c,x+8,-45,x-9,-11,13,'#b1602f');
    }else if(p.item==='card'){
      const h=8+40*(1-p.flat);
      rrect(c,-84,-h,168,2*h,4);fillStroke(c,'#ffebc5',8);
      line(c,-38,-h*.62,-38,h*.62,5,'#ab7251');
      for(const x of [-16,13,42]){rrect(c,x,-h*.55,18,h*1.1,3);fillStroke(c,'#b94236',0)}
      line(c,-73,-.55*h,-52,-.55*h,Math.min(6,h*.14),'#ab7251');
    }else{
      for(let j=0;j<3;j++){
        const y=31-29*j;
        rrect(c,-45,y-12,90,26,9);fillStroke(c,'#db8533',6);
        ellipse(c,0,y-8,44,10);fillStroke(c,'#ffe271',5);
        for(const x of [-22,0,22])line(c,x,y+3,x,y+9,3,'#9d5127');
      }
    }
    c.restore();
  }
  function counter(c,p){
    c.save();c.translate(540,floor);c.scale(p.flip*scale/1000,scale/1000);
    rrect(c,-180,surface+32,360,-surface-36,10);fillStroke(c,'#99513c',8);
    rrect(c,-156,surface+66,312,242,13);fillStroke(c,'#c07149',7);
    for(let i=-1;i<=1;i++)line(c,92*i,surface+83,92*i,-85,5,'#a05839');
    rrect(c,-196,surface+4,392,42,7);fillStroke(c,'#edac62',8);
    line(c,-177,surface+19,177,surface+19,5,'#ffdc90');
    paint(c,p.pay);
    if(p.loaf)paint(c,p.loaf);
    c.restore();
  }
  function compile({performance,duration=4.8,at,pickup}){
    if(pickup!==undefined||(performance!==true&&(!performance||typeof performance!=='object'||Array.isArray(performance))))
      throw RangeError('Choose one counter action or pickup');
    const {exchange='return',flip=1,actors=[],drawActor=drawStick}=performance;
    if(typeof exchange!=='string'||!Object.hasOwn(schedules,exchange)||![1,-1].includes(flip)||
       !Array.isArray(actors)||typeof drawActor!=='function')throw RangeError('Invalid counter options');
    const events=schedules[exchange];
    const cues=Object.fromEntries(Object.entries(events).map(([name,v])=>[name,v*4.8]));
    const clock=StickCueClock.bind({duration:4.8,cues},at,duration);
    function frame(source){
      let u=clamp(source/4.8);
      for(const [name,value] of Object.entries(events))if(Math.abs(source-cues[name])<1e-10)u=value;
      return sample(exchange,u,flip);
    }
    function draw(c,state,t){
      counter(c,state);
      return state.actors.map(({x,y,s,flip,pose},i)=>{
        const color=i?'#a35332':'#327773';
        const apron=i?{propBehind(ctx,k){
          if(k!=='R')return;
          rrect(ctx,-.084,-.513,.168,.234,.049);fillStroke(ctx,'#f5e4be',.008);
          line(ctx,-.049,-.374,.049,-.374,.009,'#c69778');
        }}:{};
        return drawActor(c,{hat:'none',belt:false,cols:[color,color],...apron,...actors[i],x,y,s,flip,t,
          sequence:'counter',physics:{pose},hand(ctx,k,end){
            ctx.save();ctx.translate(...end);ctx.rotate(-pose.lean);ctx.scale(.001,.001);
            if(k==='L')StickStage.hand(ctx,.77,-2.63);
            else StickStage.hand(ctx,pose.props.grip,2.4-1.33*pose.props.reach);
            ctx.restore();
          }});
      });
    }
    return {clock,frame,draw};
  }
  return Object.freeze({compile});
})();
