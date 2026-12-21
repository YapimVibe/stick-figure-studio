// Measure the transforms used by Canvas on both sides, including subframes.
const {chromium}=require('playwright');
const path=require('node:path');
const web=path.resolve(__dirname,'../template/web');
(async()=>{
  const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
  try {
    const page=await browser.newPage();
    for(const name of ['lib','locomotion','acting','acting-props','sequence','daily','daily-props','chars'])
      await page.addScriptTag({path:path.join(web,name+'.js')});
    console.table(await page.evaluate(()=>{
      const c=document.createElement('canvas').getContext('2d');
      const durations={sit:100,squat:86,tired:81,limp:85,panic:60,carry:132,cart:108,assist:80,greet:102,talk:90};
      const point=(x,y)=>{const q=c.getTransform().transformPoint({x,y});return [q.x,q.y]};
      const distance=([x,y],[a,b])=>Math.hypot(x-a,y-b);
      let shoes,hands,head,location;
      function check(test,why){if(!test)throw Error(why+' at '+location)}
      function near(a,b){check(distance(a,b)<.001,'Lost contact '+a+' vs '+b)}
      for(const name of ['ellipse','moveTo','lineTo','arc']){
        const original=c[name].bind(c);
        c[name]=(x,y,...args)=>{
          if(name==='ellipse'&&args[0]===26&&args[1]===26)hands.push(point(x,y));
          if(name==='arc'&&args[0]===.19&&y===-.765)head=point(x,y);
          if(name==='moveTo'&&x===-22&&y===16)shoes.push([point(x,y)]);
          if(name==='lineTo'&&x===42&&y===16)shoes.at(-1).push(point(x,y));
          return original(x,y,...args);
        };
      }
      const records=[];
      for(const [sequence,n] of Object.entries(durations))for(const flip of [1,-1]){
        const o={sequence,x:362,y:980,s:flip===1?1000:675,hat:'none',flip,shadow:false};
        const locks=new Map(),unit=o.s/1000;
        let slip=0,contact=0,ground=0;
        function sample(opts) {
          shoes=[];hands=[];head=null;
          const m=drawStick(c,opts),p=m.props;
          check(head&&hands.length===2&&shoes.length===2,'Missing drawing');
          for(const [i,k] of ['L','R'].entries()){
            const leg=m.legs[k],arm=m.arms[k];
            for(const [l,a,b] of [[leg,155,155],[arm,140,130]]){
              const [r,j,e]=[l.root,l.joint,l.end].map(m.world);
              check(Math.abs(distance(r,j)-unit*a)<.001&&Math.abs(distance(j,e)-unit*b)<.001,'Bone length');
              check((leg===l?-1:1)*opts.flip*((e[0]-r[0])*(j[1]-r[1])-(e[1]-r[1])*(j[0]-r[0]))>0,'Joint flip');
            }
            for(const [j,label] of ['heel','toe'].entries()){
              const pt=shoes[i][j],key=opts.flip+k+label;
              check(pt[1]<=o.y+.001,'Shoe below ground');
              if(leg.contact==='sole'||leg.contact===label){
                check(Math.abs(pt[1]-o.y)<.001,'Foot off floor');
                if(!locks.has(key))locks.set(key,pt);
                slip=Math.max(slip,distance(pt,locks.get(key)));
                ground++;
              }else locks.delete(key);
            }
            near(hands[i],m.world(arm.end));
            check(hands[i][1]+30*unit<=o.y+.001,'Glove below floor');
            const load=p.cart||(p.crate?.held&&p.crate);
            if(load){near(hands[i],m.stage(load.sockets[k]));contact++}
          }
          if(p.seat?.loaded){
            const hip=m.world([0,-.3]),seat=p.seat;
            const x=(hip[0]-opts.x)/unit*opts.flip;
            check(x>=seat.x&&x<=seat.x+seat.width,'Missed bench');
            check(Math.abs(hip[1]+unit*seat.bottom-m.stage([0,seat.y])[1])<.001,'Seat height');
            contact++;
          }
          if(p.key?.grip){near(hands[1],m.stage(p.key.point));contact++}
          if(p.pair?.joined){near(hands[1],m.stage(p.pair.grip));contact++}
          return {m,head,hand:hands[1],knee:m.world(m.legs.R.joint)};
        }
        for(let i=0;i<n*4;i++){
          location=sequence+' '+flip+' frame '+i/4;
          const opts={...o,t:i/120},a=sample(opts),pair=a.m.props.pair;
          if(pair){
            const b=sample({...opts,x:a.m.stage([pair.gap,0])[0],flip:-flip,partner:true});
            if(pair.joined)near(a.hand,b.hand);
            check((b.knee[0]-a.knee[0])*flip>28*unit,'Knee overlap');
            check(distance(a.head,b.head)>380*unit,'Head overlap');
          }
        }
        check(ground>0&&slip<.001,'Foot slide '+slip);
        if(['sit','squat','carry','cart','assist','greet'].includes(sequence))check(contact>0,'Contact window missing');
        // Exercise the one-call wrapper under a camera matrix.
        const calls=[];
        c.save();c.translate(100,95);c.scale(.81,.81);
        const before=c.getTransform().toString();
        const model=drawDailyStick(c,{...o,t:.8},{drawActor:(ctx,q)=>{
          const m=drawStick(ctx,q);calls.push(m.world(m.arms.R.end));return m;
        }});
        check(c.getTransform().toString()===before,'Leaked camera transform');
        c.restore();
        check(calls.length===(model.props.pair?2:1),'Unexpected cast');
        if(model.props.pair?.joined)near(...calls);
        const capture=t=>JSON.stringify(StickSequence.pose({...o,t}));
        const snap=capture(1.3);capture(.1);check(snap===capture(1.3),'Seek order');
        if(sequence==='talk'){
          const mouth=beats=>StickSequence.pose({...o,t:1,beats}).face.acting[8];
          check(mouth([])===0&&mouth([1])>0,'Speech beats');
        }
        records.push({sequence,flip,samples:n*4,slip,ground,contact});
      }
      return records;
    }));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
