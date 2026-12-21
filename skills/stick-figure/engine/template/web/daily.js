// Contact-based actions in the same stage space as StickSequence. Keys are
// expressed at the template's 30 fps, inputs in seconds. L far, R near.
StickSequence.extend(({add,sub,mix,rotate,track,ramp,pulse,foot,pivot,toe,heel})=>{
  const {sin,cos,PI,floor}=Math, tau=2*PI;
  const T=(f,...keys)=>track(f,keys);
  const sole=x=>foot([x,-20],0,'sole');
  const stand=(a=-55,b=74)=>({L:sole(a),R:sole(b)});
  function body(hip,lean,boots=stand(),shoulders=[-39,43]) {
    const legs={},arms={};
    for(const [j,k] of ['L','R'].entries()){
      legs[k]={...StickAct.chain(hip,boots[k].end,155,155,-1),...boots[k]};
      const root=add(hip,rotate([shoulders[j],-235],lean));
      arms[k]={root};
    }
    return {hip,lean,arms,legs,offset:0,props:{}};
  }
  // Free gestures use rotations. A grip is a world-space target. Interpolate
  // the endpoint only between two reachable poses, then solve both bones.
  function arm(p,k,upper,flex,target,lock=0) {
    const root=p.arms[k].root;
    const joint=add(root,[140*sin(upper),140*cos(upper)]);
    const end=add(joint,[130*sin(upper+flex),130*cos(upper+flex)]);
    p.arms[k]=lock>0 ? StickAct.chain(root,mix(end,target,lock),140,130,1) : {root,joint,end};
  }
  function expression(p,f,keys,look,head,blink=0,yaw=.5) {
    p.face=StickAct.face(f,keys,look,blink);
    p.face.yaw=yaw;
    p.tilt=head-p.lean;
    return p;
  }
  function seat(f) {
    const load=pulse(f,4,28,67,88);
    const lean=T(f,[0,.04],[16,.41],[27,.21],[38,-.045],[47,.03],[54,.04],
      [67,.53],[72,.51],[86,-.032],[94,.055]);
    // Radius of the rounded jacket, including half the outline. The seat
    // remains under the lowest point of the rotated jacket throughout.
    const bottom=112.5-74*cos(lean),top=-145;
    const x=T(f,[0,0],[7,-9],[26,-154],[31,-161],[40,-157],[57,-157],[68,-125,5],[84,8],[96,0]);
    const hip=[x,lerp(-304,top-bottom,load)];
    const p=body(hip,lean,stand(-24,78));
    const reach=pulse(f,3,16,24,36)+pulse(f,54,70,72,88);
    const rest=pulse(f,23,35,54,63);
    arm(p,'L',-.51+reach*1.02,.38+reach*.25,add(mix(p.hip,p.legs.L.joint,.58),[0,-44]),rest);
    arm(p,'R',.05+reach*.81,.43+reach*.37,add(mix(p.hip,p.legs.R.joint,.74),[0,-44]),rest);
    p.props.seat={x:-415,y:top,width:354,loaded:f>=28&&f<=67,bottom};
    const lookBack=pulse(f,0,4,12,19);
    return expression(p,f,[[0,'tired',0],[23,'relief',7],[42,'calm',6],[53,'focus',6],[65,'strain',4],[80,'calm',10]],
      [.77-lookBack*1.68,.08+reach*.55],T(f,[0,.02],[17,.26],[34,-.118],[48,.018],[66,.23],[86,-.08],[96,0]),
      pulse(f,25,27,30,33),.52-lookBack*.95);
  }
  function squat(f) {
    const down=pulse(f,5,27,39,64),hold=ramp(f,18,29);
    const lean=T(f,[0,.045],[11,.29],[27,.765],[35,.74],[49,.46],[65,-.055],[73,.03]);
    const p=body([-84*down,-303+183*down],lean,stand(-56,74));
    arm(p,'L',-.57-1.11*down,.47);
    const inspect=ramp(f,51,72);
    const target=mix([148,-34],add(p.arms.R.root,[89,218]),ramp(f,34,47));
    arm(p,'R',.1+.2*down,.45,target,hold);
    const palm=mix(p.arms.R.end,add(p.arms.R.root,[196,-36]),inspect);
    p.arms.R=StickAct.chain(p.arms.R.root,palm,140,130,1);
    p.props.key={grip:f>=29,point:f>=29?palm:[148,-34]};
    const look=StickAct.gaze(p,p.props.key.point);
    return expression(p,f,[[0,'doubt',0],[10,'focus',4],[36,'strain',7],[58,'surprise',5],[74,'joy',8]],
      look,.07+.46*down+.105*inspect,pulse(f,40,42,44,47));
  }
  // Separate duty factors control how long each side accepts the load.
  // All positions are absolute; varying the step interval cannot slide a shoe.
  function walker(f,limp) {
    const q=f/(limp?42:49),u=q-floor(q),stride=limp?284:298;
    const support=limp?.34:.5;
    const x=q*stride;
    const boots={};
    for(const k of ['L','R']){
      const near=k==='R',phase=near?0:support;
      const p=q-phase-floor(q-phase),off=(near?support:1-support)+.115;
      const base=(floor(q-phase)+phase)*stride+(near?77:59);
      const roll=limp&&near?.29:.44;
      if(p<.09)boots[k]=pivot([base+heel[0],0],-.17*(1-ramp(p,0,.09)),'heel');
      else if(p<off-.138)boots[k]=sole(base);
      else if(p<off)boots[k]=pivot([base+toe[0],0],roll*ramp(p,off-.138,off),'toe');
      else {
        const v=(p-off)/(1-off),w=ramp(v,0,1);
        const a=pivot([base+toe[0],0],roll),b=pivot([base+stride+heel[0],0],-.17,'heel');
        const end=mix(a.end,b.end,w);
        end[1]-=(limp?(near?16:46):21)*sin(PI*v)**2;
        boots[k]=foot(end,lerp(roll,-.17,w));
      }
    }
    const pain=limp?pulse(u,0,.122,.155,.39):0;
    const y=limp?T(u,[0,-283],[.125,-249],[.32,-284],[.45,-273],[.68,-306],[1,-283]):
      -277+12*cos(2*tau*(u-.075));
    const wave=cos(tau*(u-.04));
    const lean=limp?.122+.21*pain:.285+.035*sin(tau*u)+.036*cos(f*.104);
    const p=body([x,y],lean,boots);
    if(limp){
      arm(p,'L',.17+.49*wave,.43);
      arm(p,'R',-.4,.71,add(mix(p.hip,p.legs.R.joint,.36),[-7,-54]),.68+.29*pain);
    }else{
      arm(p,'L',-.29+.246*wave,.28+.08*wave);
      arm(p,'R',-.27-.246*wave,.31-.08*wave);
    }
    const blink=limp?pain*.89:pulse(f,34,38,42,48);
    const mood=limp?[[0,'tired',0],[1,'pain',4],[8,'tired',7]]:[[0,'tired',0]];
    const head=limp?.13+.17*pain:.29+.07*cos(f*.111)+.034*wave;
    expression(p,limp?u*42:f,mood,[.6,.59],head,blink);
    if(!limp&&f>=0)p.face.acting[8]+=13*(.5+.5*sin(f*.148));
    p.props.pain=pain;
    return p;
  }
  function panic(f){
    const t=f/30,m=StickMotion.pose({x:0,y:0,t,s:1000,gait:'run',pace:1.09});
    const glance=pulse(f,11,21,30,40);
    const p=body([m.x,-1000*m.h],.26-.211*glance,Object.fromEntries(['L','R'].map(k=>{
      const l=m.legs[k];
      return [k,foot(m.world(l.end),l.angle+m.lean,l.contact)];
    })));
    const wave=cos(tau*(m.legs.R.phase-.37));
    arm(p,'R',-.47+1.29*wave,1.14+.27*wave);
    arm(p,'L',-.47-1.29*wave,1.14-.27*wave);
    const eyes=pulse(f,8,13,28,33);
    return expression(p,f,[[0,'fear',0],[17,'surprise',4],[30,'fear',5]],
      [.94-1.94*eyes,-.12+.25*eyes],.045-.21*glance,pulse(f,34,35,36,38),.7-1.63*glance);
  }
  // Two steps with a pause between them. Keep an absolute sole point
  // throughout each support window, even when a cart reverses direction.
  function steps(f) {
    const boot=(x,a)=>{
      const u=ramp(f,a,a+13),lift=sin(PI*u);
      return foot([x+236*u,-20-lift*53],.32*sin(tau*u),u===0||u===1?'sole':null);
    };
    const advance=236*ramp(f,0,38);
    return {boots:{L:boot(-65,4),R:boot(64,21)},advance,
      rise:11*(pulse(f,1,8,10,17)+pulse(f,18,25,28,36))};
  }
  function carry(f) {
    const {advance,boots,rise}=steps(f-46);
    const lift=pulse(f,25,45,84,104),down=pulse(f,4,21,25,45)+pulse(f,84,104,110,127);
    const hip=[advance-51*down,-286+127*down-rise];
    const lean=.05+.53*down-.15*lift+.045*pulse(f,22,26,27,34);
    const p=body(hip,lean,boots,[26,-10]);
    const grip=pulse(f,12,21,108,117);
    const box=[advance+181-48*lift,-195*lift-rise];
    const sockets={L:add(box,[72,-204]),R:add(box,[9,-139])};
    for(const k of ['L','R'])arm(p,k,k==='R'?.045:-.42,.92,sockets[k],grip);
    p.props.crate={base:box,sockets,held:f>=21&&f<=108};
    return expression(p,f,[[0,'focus',0],[18,'strain',6],[42,'focus',10],[84,'strain',7],[109,'relief',10]],
      [.85,.26+.35*down],.13+.23*down,pulse(f,28,30,32,35)+pulse(f,101,103,105,108));
  }
  function cart(f) {
    const {advance,boots,rise}=steps(f<=56?f-12:98-f);
    const push=pulse(f,2,14,45,56),pull=pulse(f,53,64,95,105);
    const p=body([advance+22*push-19*pull,-286+25*(push+pull)-rise],
      .078+.32*push-.161*pull,boots,[-12,38]);
    const base=[advance+231,0];
    const sockets={L:add(base,[-47,-433]),R:add(base,[-48,-365])};
    for(const k of ['L','R'])arm(p,k,0,.5,sockets[k],1);
    p.props.cart={base,sockets};
    return expression(p,f,[[0,'focus',0],[9,'strain',5],[46,'doubt',7],[60,'strain',4],[97,'relief',7]],
      [.91,.14],.07+.11*push-.15*pull,pulse(f,56,58,59,61));
  }
  // Both sides of each pair share the same world target. Position the second
  // actor at gap / 1000 * s from the first, facing in the opposite direction.
  function partnerPoint(point,gap,partner){return partner?[gap-point[0],point[1]]:point}
  function assist(f,{partner}) {
    const gap=540,reach=pulse(f,1,21,58,73),rise=ramp(f,28,55);
    const pull=pulse(f,21,34,36,55);
    const grip=partnerPoint([T(f,[0,144],[23,144],[36,230,5],[52,271],[60,271]),
      T(f,[0,-343],[23,-343],[38,-401,-5],[53,-456],[60,-453])],gap,partner);
    const lean=partner?.04+.229*reach-.31*rise*reach-.128*pull:.23-.19*rise+.1*pull;
    const bottom=112.5-74*cos(lean);
    const hip=partner?[51*reach-44*pull-48*rise*reach,-303+48*reach*(1-rise)]:
      [T(f,[0,-149],[25,-149],[39,-65,8],[54,6],[61,0]),lerp(-145-bottom,-300,rise)];
    const p=body(hip,lean,partner?stand(-87,106):stand(-24,78),partner?[-34,68]:[-39,43]);
    arm(p,'R',.05,.78,grip,pulse(f,8,21,58,70));
    arm(p,'L',-.43-(partner?.91:.5)*pull,.49);
    p.props.pair={gap,grip,joined:f>=21&&f<=58};
    if(!partner)p.props.seat={x:-415,y:-145,width:354,loaded:f<=28,bottom};
    return expression(p,f,[[0,partner?'focus':'sad',0],[17,'focus',6],[27,'strain',6],[51,'calm',7],[64,'joy',9]],
      [.87,(partner?.41:-.41)*(1-rise)],(partner?.22:-.17)*(1-rise),pulse(f,35,37,39,42));
  }
  function greet(f,{partner}) {
    const gap=534,wave=pulse(f,0,16,33,41),hug=pulse(f,41,59,78,92);
    const step=ramp(f,40,60)-ramp(f,77,97);
    const lift=sin(PI*step);
    const boots={L:sole(-60),R:foot([60+88*step,-20-56*lift],0,step===0||step===1?'sole':null)};
    const lean=.025+.073*wave-.173*hug;
    const p=body([135*step,-300+49*step+5*lift],lean,boots);
    const grip=partnerPoint([gap/2,-420+18*pulse(f,16,20,21,25)-17*pulse(f,24,28,29,34)],gap,partner);
    const shoulder=add(p.hip,rotate([43,-235],lean));
    const embrace=add(shoulder,[255,partner?60:8]);
    arm(p,'R',.17,.52,wave>0?grip:embrace,wave+hug);
    arm(p,'L',-.46+1.88*hug,.47-.19*hug);
    p.props.pair={gap,grip,joined:f>=16&&f<=33,hug};
    return expression(p,f,[[0,'calm',0],[8,'joy',6],[17,'calm',5],[44,'joy',9],[61,'relief',7],[84,'calm',7]],
      [.89,.13],.04+(partner?.22:-.26)*hug,0,.54-.39*hug);
  }
  function talk(f,{beats}) {
    const first=pulse(f,1,12,17,29),second=pulse(f,28,39,49,59),finish=pulse(f,55,67,76,88);
    const p=body([17*first-24*second+19*finish,-302+11*first+6*finish],.043+.094*first-.145*second+.07*finish);
    arm(p,'R',.05+.65*first+.38*second+1.03*finish,.51+1.36*first+1.44*second+.39*finish);
    arm(p,'L',-.54+.33*first-.46*second+1.13*finish,.43+.34*first+.49*second+.57*finish);
    expression(p,f,[[0,'calm',0],[6,'focus',5],[27,'doubt',7],[57,'surprise',6],[71,'calm',8]],
      [.77-.83*second,.1-.46*second],.03+.13*first-.18*second+.1*finish,pulse(f,23,25,26,29)+pulse(f,52,54,55,58));
    const words=beats??[.16,.39,.54,1.09,1.32,1.61,1.98,2.17,2.42];
    const voice=words.reduce((v,at)=>Math.max(v,pulse(f,at*30-2.2,at*30,at*30+.45,at*30+3)),0);
    p.face.acting[8]=voice*(24+9*cos(.48*f));
    p.face.acting[6]=32+9*first-7*second+7*voice;
    p.open=Math.max(first,second,finish);
    p.fingerAngle=-1.13*first-.75*second-.39*finish;
    return p;
  }
  const clips={carry,cart,assist,greet,talk,sit:seat,squat,tired:f=>walker(f,false),limp:f=>walker(f,true),panic};
  return Object.fromEntries(Object.entries(clips).map(([name,fn])=>[name,(t,opts)=>fn(t*30,opts)]));
});
