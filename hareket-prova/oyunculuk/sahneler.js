(() => {
  const c=document.querySelector('#c').getContext('2d');
  const A=StickAct, dark='#252132', red='#f65442', blue='#258ddb', white='#fff7e6';
  const frames=[108,120,117,162],starts=[0,108,228,345];
  const spans=frames.map((n,i)=>[starts[i]/30,(starts[i]+n)/30]);
  const rect=(x,y,w,h,color,r=0,sw=0)=>{rrect(c,x,y,w,h,r);fillStroke(c,color,sw,dark)};
  const oval=(x,y,w,h,color,sw=0)=>{ellipse(c,x,y,w,h);fillStroke(c,color,sw,dark)};
  const poly=(points,color,sw=0)=>{path(c,points);fillStroke(c,color,sw,dark)};
  const grad=(y,h,...colors)=>{
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
  };
  const sm=v=>(v=clamp(v),v*v*(3-2*v));
  const easeAt=(t,a,b)=>sm((t-a)/(b-a));
  const between=(t,a,b,d,e)=>easeAt(t,a,b)-easeAt(t,d,e);
  const at=(x,y,s,angle,fn)=>{c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);fn();c.restore()};
  function headband(col) {
    return (ctx,x,y)=>at(x,y,.001,0,()=>{
      poly([[-132,-112],[-231,-112],[-188,-85],[-243,-52],[-133,-71]],col,10);
      oval(-149,-94,32,26,col,9);
      c.beginPath();c.moveTo(-158,-110);c.quadraticCurveTo(-18,-127,158,-110);
      c.lineTo(116,-155);c.quadraticCurveTo(25,-174,-116,-155);c.closePath();fillStroke(c,col,9,dark);
      line(c,-88,-140,22,-144,7,'#ffffff83');
    });
  }
  function gym() {
    rect(-200,-220,1520,2460,grad(0,1520,'#11182e','#375686','#6295a6'));
    for(let i=-1;i<8;i++){
      const x=i*175;line(c,x,5,x+165,144,17,'#10182c');
      line(c,x+165,144,x+176,4,17,'#10182c');
    }
    rect(-180,138,1440,27,'#10182c');
    for(const x of [167,913]){
      line(c,x,154,x,232,12,'#10182c');rect(x-38,198,76,60,'#202841',14);
      poly([[x-80,265],[x+80,265],[x+456,1220],[x-456,1220]],grad(260,866,'#ffebba63','#ffebba04'));
      poly([[x-93,268],[x+93,268],[x+50,218],[x-50,218]],'#131c38');
      oval(x,267,86,15,'#fff7c1');
    }
    const rnd=rng(672);
    for(let i=0;i<78;i++){
      const x=rnd()*1240-70,y=832+rnd()*392;
      const col=y<985?'#344471':'#212d50';
      oval(x,y,38,41,col);rect(x-49,y+31,98,175,col,26);
    }
    for(const x of [30,1040])rect(x-34,764,68,566,'#161d34',21);
    for(const [y,color] of [[853,'#ed5342'],[1010,'#f6ead4'],[1167,'#399cee']]){
      line(c,-55,y,1140,y,32,'#1e2238');line(c,-55,y,1140,y,22,color);
      line(c,-55,y-6,1140,y-6,5,'#ffffff65');
    }
    rect(-190,1240,1440,920,grad(1240,706,'#a2c8d5','#467caa'));
    oval(540,1430,443,100,'#ffffff55');oval(540,1430,410,86,'#7eacbf');
    poly([[540,1370],[607,1412],[820,1412],[653,1442],[704,1494],[540,1464],[366,1494],[436,1442],[256,1412],[471,1412]],'#ffffff36');
    rect(-100,1690,1280,600,'#162340');
    rect(-110,1668,1300,42,'#ec5a49',10,9);
    for(let x=-40;x<1200;x+=158)oval(x,1770,11,11,'#ede2c6');
  }
  function boxing(t,fixed){
    gym();
    const pair=A.spar(t), scale=930;
    for(let j=0;j<2;j++) {
      const x=540+(j-.5)*scale*A.gap/1000;
      oval(x,1391,187,23,'#142c4850');
      const col=j?blue:red;
      drawStick(c,{x,y:1390,flip:j?-1:1,s:scale,acting:pair[j],
        shadow:false,hat:'none',headwear:headband(col),cols:j?['#328edf','#c1e7ff']:['#fa644a','#ffd598'],belt:false,hand:StickProps.gloves(col)});
    }
    if(!fixed)for(const [f,j] of A.strikes){
      const u=(t*30-f)/4;
      if(u<0||u>=1)continue;
      const x=540+(j?-1:1)*.93*(pair[j].wrists.R[0]+A.glove-A.gap/2);
      for(const angle of [-1.97,-1.44,-.97,1.22,1.91])at(x,1390+.93*pair[j].wrists.R[1],1,angle,()=>{
        poly([[42+40*u,0],[115+31*u,-10*(1-u)],[114+31*u,10*(1-u)]],'#ffe591');
      });
    }
  }
  function room(){
    rect(-800,-600,3000,3300,grad(0,1850,'#98cebf','#ffefc0'));
    rect(513,42,912,995,'#558d8a',32,14);
    rect(547,78,838,913,grad(80,900,'#6fc5de','#f9e0b6'),16);
    oval(948,338,133,133,'#fff5b6');
    for(const [x,y] of [[729,271],[920,561]]){
      oval(x,y,162,27,'#fffbed');oval(x-63,y-27,53,38,'#fffbed');oval(x+26,y-36,77,52,'#fffbed');
    }
    for(let i=0;i<7;i++){
      const x=543+i*105,y=736+Math.cos(i*4)*53;
      rect(x,y,116,280,'#8daea4');poly([[x-7,y],[x+47,y-61],[x+122,y]],'#c98062');
      for(let j=0;j<2;j++)rect(x+18+j*46,y+33,23,40,'#597e7e',6);
    }
    rect(831,68,34,945,'#fff0c7');rect(545,465,808,33,'#fff0c7');
    rect(489,989,944,51,'#ffe6b5',14,9);
    for(let i=0;i<8;i++){
      const x=i*50-95,h=112+(i*83)%132;
      rect(x,456-h,49,h,['#cd774c','#226d77','#f0bc64','#f6e0ae'][i%4],7,5);
      rect(x+3,473-h,42,10,'#fff3d6');
    }
    rect(-150,451,534,32,'#a7634c',8,7);
    for(let j=0;j<7;j++)at(1003,1197,1,-.75+.27*j,()=>{
      line(c,0,0,0,-212,11,'#336b59');oval(0,-215,35,101,j%2?'#2e806a':'#59a47b',5);
    });
    rect(902,1132,206,188,'#cc6441',21,8);rect(881,1110,244,50,'#ed9962',14,8);
  }
  function table(y){
    rect(-500,y,2300,234,grad(y,230,'#facc8c','#e7a462'),0,10);
    rect(-500,y+234,2300,630,'#a65e48',0,10);
    rect(-500,y+247,2300,34,'#ce8158');
    for(let i=0;i<12;i++){
      line(c,i*173-330,y+56+(i%4)*45,i*173-196,y+56+(i%4)*45,6,'#cd865d66');
      line(c,i*136-300,y+305,i*136-224,y+305,7,'#813c3d44');
    }
  }
  function desk(t,writing){
    room();
    const q=writing?A.write(t):A.hold(t), s=writing?1790:1520;
    const x=writing?298:255,y=writing?1940:1800;
    drawStick(c,{x,y,s,shadow:false,acting:q,hat:'none',headwear:headband(red),belt:false,cols:['#17788a','#fff1c9'],
      beforeNearArm(ctx,model){
        StickProps.onStage(ctx,q,()=>{
          if(writing){
            table(-430);
            rect(42,-403,299,171,'#ad6e4b66',6);
            rect(38,-410,299,171,'#fffbeb',6,4);
            for(const v of [-381,-302,-266])line(c,55,v,315,v,1.5,'#b6d3dc');
            line(c,90,-407,90,-245,1.5,'#f1b4a6');
            StickProps.ink(c,q);
            StickProps.paperHand(c,q,model);
          }else{
            table(-341);
            oval(380,-282,129,22,'#bc7346');
            oval(380,-288,121,18,'#d5965c');
            oval(391,-285,82,9,'rgba(80,46,41,'+(.4-.36*q.lift)+')');
          }
        });
      },
      hand:StickProps.grip(q,t)
    });
  }
  const expressions=['calm','doubt','surprise','fear','angry','sad','relief','joy'];
  function emotions(t) {
    const times=expressions.map((name,i)=>[i*.675,name,i===0?0:.17]);
    const keys=[[.32,-.087],[.33,.081],[.02,-.065],[.09,.065],[-.04,.14],[.15,.12],[0,-.059],[-.08,-.083]];
    const looks=[[.3,0],[.9,-.25],[.3,-.62],[-.7,-.35],[.4,0],[-.16,.88],[0,.1],[.1,0]];
    const sample=(arr,delay)=>kf(t,times.map(([s],i)=>[s+delay,arr[i]]).flatMap(([s,pos],i)=>i?[[s,arr[i-1]],[s+.19,pos]]:[[s,pos]]),sm);
    const look=sample(looks,-.09),[shift,tilt]=sample(keys,.025);
    const blink=between(t,.49,.55,.58,.64)+between(t,3.15,3.21,3.24,3.32);
    const tense=between(t,1.32,1.63,2.93,3.33);
    const slouch=between(t,3.26,3.69,3.99,4.43);
    const up=between(t,4.69,5,5.54,5.85);
    const q={hip:[0,-280+slouch*20+tense*5-up*9],lean:.044*shift,tilt,
      wrists:{L:[-185-26*tense+16*slouch-40*up,-321-63*tense+21*slouch-192*up],
              R:[185+24*tense-16*slouch+40*up,-325-77*tense+28*slouch-204*up]},
      knees:{L:1,R:-1},elbows:{L:-1,R:1},face:A.face(t,times,look,blink)};
    room();
    drawStick(c,{x:540,y:2320,s:1980,acting:q,hat:'none',headwear:headband(red),shadow:false,cols:['#17788a','#fff1c9'],belt:false});
  }
  function draw(i,t,fixed){
    c.save();
    if(!fixed) {
      const z=[1.035,1.025+.098*easeAt(t,0,3.6),1.04+.065*between(t,.45,1.5,2.25,3.6),1.035][i];
      const y=[990,1310,1030,886][i];
      c.translate(540,y);c.scale(z,z);c.translate(-540,-y);
    }
    if(i===0)boxing(t,fixed);
    else if(i<3)desk(t,i===1);
    else emotions(t);
    c.restore();
  }
  window.ActingProof={frames,starts,draw,expressions};
  if(document.body.dataset.mode!=='player'){
    window.SHOT_SPANS=spans;
    window.TOTAL_FRAMES=starts.at(-1)+frames.at(-1);
    window.renderFrame=f=>{
      const i=starts.findLastIndex(n=>n<=f);
      draw(i,(f-starts[i])/30,document.body.dataset.mode==='sabit');
    };
    window.grab=q=>c.canvas.toDataURL('image/jpeg',q);
    renderFrame(0);
  }
})();
