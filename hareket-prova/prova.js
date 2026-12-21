(() => {
  const ctx = document.querySelector('#c').getContext('2d');
  let fixed;
  let cut;
  window.setMode = mode => {
    fixed = mode==='sabit';
    cut = fixed ? 78 : 75;
    window.TOTAL_FRAMES = cut + (fixed ? 42 : 65);
    window.SHOT_SPANS = [[0,TOTAL_FRAMES/30]];
    return cut;
  };
  setMode(document.body.dataset.mode);
  window.grab = q => ctx.canvas.toDataURL('image/jpeg',q);
  // Original walkLegs / walkArms functions from the sample shots.js
  const walkLegs = (t, sp = 9, amp = .55) => ({ L: [Math.sin(t * sp) * amp + .05, -Math.max(0, Math.sin(t * sp + 1)) * .7], R: [-Math.sin(t * sp) * amp + .05, -Math.max(0, -Math.sin(t * sp + 1)) * .7] });
  const walkArms = (t, sp = 9, amp = .6) => ({ L: [.3 - Math.sin(t * sp) * amp, -.3], R: [.3 + Math.sin(t * sp) * amp, -.3] });
  function box(x,y,w,h,color) {ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
  function disk(x,y,w,h,color) {ellipse(ctx,x,y,w,h);ctx.fillStyle=color;ctx.fill()}
  function poly(color,...points) {path(ctx,points);ctx.fillStyle=color;ctx.fill()}
  function grad(y,h,...colors) {
    let g=ctx.createLinearGradient(0,y,0,y+h);
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c)); return g;
  }
  function harbor(t,dx) {
    box(0,0,W,H,grad(0,1020,'#52b5cc','#a8e1e0','#ffe7b9'));
    const sun=866-dx*.018;
    disk(sun,405,188,188,'#fffbcb40');disk(sun,405,148,148,'#fff9ca');
    for (let i=0;i<6;i++){
      const x=175+i*367-dx*.046, y=222+(i%3)*178;
      const cloud='#fff5df';
      disk(x,y,185,27,cloud);disk(x-70,y-26,72,47,cloud);disk(x+20,y-40,76,64,cloud);
      disk(x+93,y-17,48,35,cloud);disk(x-188,y+13,70,11,cloud);
    }
    for (const [a,y,s] of [[227,383,1],[158,427,.72],[315,413,.57]]){
      let x=a-dx*.033;
      ctx.beginPath();ctx.moveTo(x-33*s,y-10*s);ctx.quadraticCurveTo(x-12*s,y-13*s,x,y+5*s);
      ctx.quadraticCurveTo(x+8*s,y-14*s,x+30*s,y-18*s);ctx.lineWidth=6*s;ctx.strokeStyle='#397485';ctx.stroke();
    }
    const rand=rng(828);
    for(let i=0;i<20;i++){
      let x=i*155-120-dx*.105, y=802+rand()*132;
      poly('#91bbb9',[x-261,1040],[x-74,y+39],[x,y],[x+97,y+55],[x+248,1040]);
    }
    box(0,1000,1080,480,grad(1000,425,'#52b8bb','#128fa9','#077895'));
    for(let i=0;i<90;i++){
      let x=rand()*2200-230-dx*.22,y=1010+rand()*370;
      disk(x,y,10+rand()*76,2+rand()*4, Math.abs(x-sun)<140 ? '#ffefad' : '#c8f4e581');
    }
    for(let i=0;i<2;i++) {
      ctx.save();ctx.translate(845+i*1290-dx*.24,988);
      poly('#387d80',[-360,18],[-170,-30],[-100,-100],[-37,-80],[98,-61],[148,-14],[310,19]);
      poly('#205565',[-201,22],[-72,-49],[-15,-24],[100,-36],[208,20]);
      poly('#fff2d6',[-55,-74],[-32,-318],[32,-318],[55,-74]);
      poly('#dc5643',[-44,-197],[-37,-267],[37,-267],[44,-197]);
      poly('#64496340',[5,-318],[32,-318],[55,-74],[10,-74]);
      box(-50,-326,100,15,'#273e56');box(-31,-385,62,59,'#304b59');
      box(-23,-379,37,46,'#ffe992');box(-5,-415,10,22,'#273e56');
      poly('#ce483e',[-49,-385],[0,-413],[49,-385]);
      for (const h of [-151,-291]) box(-14,h,16,20,'#244858');
      ctx.restore();
    }
    for (let i=0;i<3;i++){
      ctx.save();ctx.translate(155+i*840-dx*.33,1095+32*i);
      poly('#fff8df',[-5,-177],[-5,-27],[-98,-27]);poly('#ffd176',[5,-143],[78,-27],[5,-27]);
      poly('#384458',[-104,-18],[103,-18],[70,7],[-74,7]);
      box(-109,-19,209,8,'#e56f41');disk(4,13,114,4,'#fff8db');ctx.restore();
    }
    box(0,1338,W,600,'#ffdfa5');
    box(0,1338,W,14,'#fff0ca');
    box(0,1566,W,360,'#925856');
    for(let i=-1;i<20;i++) {
      const x=i*248-dx;
      poly('#df9d6a',[x,1353],[x+5,1353],[x+10,1566],[x-2,1566]);
      box(x,1570,238,99,i%2?'#cd855e':'#dc996b');
      box(x,1570,238,15,'#ffe4b1');
      box(x+116,1681,238,151,i%2?'#b97159':'#be795c');
      box(x,1843,238,88,'#a96558');
      for (let j=0;j<4;j++) disk(x+32+rand()*168,1490+rand()*61,5+rand()*14,4,'#f3bd83');
    }
    box(0,1563,W,8,'#543d48');
  }
  function panel(o,old,running) {
    ctx.save();ctx.translate(0,old?0:960);
    box(0,0,1080,960,old?'#fcf3e3':'#e4f6f0');
    const ink='#172f3d', accent=old?'#9d482d':'#067467';
    box(64,71,11,72,accent);
    text(ctx,old?'Şablon':'Yeni hareket',102,111,55,ink,ink,0,'Poppins',700,'left');
    const floor=794;
    for(let x=60;x<=1020;x+=120){
      box(x,207,2,587,old?'#f0e5d5':'#d2eae6');
      box(x-2,floor,6,23,ink);
    }
    box(0,floor,W,6,ink);
    for(let x=0;x<W;x+=30)box(x,floor,3,12,ink);
    text(ctx,running?'KOŞU':'YÜRÜYÜŞ',1012,111,36,accent,ink,0,'Poppins',700,'right');
    const m=StickMotion.pose(o);
    if(old) {
      const sp=TAU*(running?1.48:.96);
      drawStick(ctx,{...o,x:m.x,y:o.y-.036*o.s,gait:undefined,legs:walkLegs(o.t,sp,running?.7:.55),arms:walkArms(o.t,sp)});
    } else drawStick(ctx,o);
    box(0,950,1080,10,ink);
    ctx.restore();
  }
  window.renderFrame = f => {
    const running=f>=cut,t=(running?f-cut:f)/30;
    const o={t,gait:running?'run':'walk', x:fixed?(running?151:215):450, y:fixed?794:1450,
      s:fixed?(running?445:580):1050, phase:0, shadow:false, hat:'bandana',hatCol:'#f1583e',
      cols:['#137b8f','#fff2d4'],belt:false, face:{look:[.88,-.04],turn:.68,
      mouth:running?'flat':'smile',browAng:running?-.22:.03,
      blink:Math.max(0,1-Math.abs(t-1.1)*14)}};
    if(fixed) {panel(o,true,running);panel(o,false,running);return;}
    const m=StickMotion.pose(o), dx=m.x-o.x;
    harbor(t,dx);
    ctx.save();ctx.translate(-dx,0);
    disk(m.x,o.y+5,193,20,'#733b392f');
    for(const leg of Object.values(m.legs)){
      const [x,y]=m.world(leg.end);
      const lift=Math.max(0,o.y-y-21);
      ctx.save();ctx.globalAlpha=Math.exp(-lift/36);
      disk(x+10,o.y+3,60,9,'#6d3d3d65');ctx.restore();
    }
    drawStick(ctx,o);ctx.restore();
  };
  renderFrame(0);
})();
