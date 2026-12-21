// Süreler saniye, sahne 1080 × 1920, hız 30 kare/sn.
const WORDS = [];
const SHOTS = [{
  start: 0, end: 104/30, tr: 'cut',
  draw(ctx, lt) {
    const sky = ctx.createLinearGradient(0,0,0,1420);
    sky.addColorStop(0,'#173753');
    sky.addColorStop(.6,'#72a9bc');
    sky.addColorStop(1,'#ffcb94');
    ctx.fillStyle = sky;
    ctx.fillRect(0,0,W,H);
    ctx.fillStyle = '#fff0c9';
    ctx.beginPath();
    ctx.arc(800,460,111,0,Math.PI*2);
    ctx.fill();
    for (let i=0;i<2;i++) {
      ctx.fillStyle = ['#497485','#264f62'][i];
      ctx.beginPath();
      ctx.moveTo(0,H);
      for (let x=0;x<=W;x+=5) ctx.lineTo(x,1070+i*100+100*Math.sin(x/210+4*i));
      ctx.lineTo(W,H);
      ctx.fill();
    }
    ctx.fillStyle = '#bc8564';
    ctx.fillRect(0,1400,W,H);
    ctx.fillStyle = '#774e42';
    ctx.fillRect(0,1414,W,12);
    ctx.beginPath();
    ctx.ellipse(460,1400,265,25,0,0,Math.PI*2);
    ctx.fill();
    StickStage.draw(ctx,{sequence:'lantern',x:410,y:1400,s:1080,t:lt,physics:{weight:1}},
                    {drawActor:drawDirectedStick});
  }
}];
