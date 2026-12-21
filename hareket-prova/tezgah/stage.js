// One clock for the interactive player and both exports.
(()=>{
  const canvas=document.querySelector('canvas'),c=canvas.getContext('2d');
  const ui=document.querySelector('form'),fixed=document.body.dataset.mode==='sabit';
  let physics={item:'letter',steps:3},flip=1,follow=!fixed,info,frame=0,playing=true;
  function reset(){
    info=StickPickup.plan(physics);
    window.TOTAL_FRAMES=info.frames;
    window.SHOT_SPANS=[[0,info.frames/30]];
    if(ui)ui.elements.seek.max=info.frames-1;
    frame=0;
  }
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  const disc=(x,y,r,col)=>{circle(c,x,y,r);c.fillStyle=col;c.fill()};
  const ramp=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
  function beret(ctx,x,y){
    ctx.save();ctx.translate(x,y);ctx.rotate(.14);
    ellipse(ctx,-.026,-.201,.024,.058,-.19);fillStroke(ctx,'#ba3d3f',.012);
    ctx.beginPath();ctx.moveTo(-.156,-.098);
    ctx.bezierCurveTo(-.332,-.19,-.065,-.278,.089,-.203);
    ctx.quadraticCurveTo(.164,-.179,.152,-.122);
    ctx.closePath();fillStroke(ctx,'#e94c39',.014);
    ctx.rotate(-.065);
    rrect(ctx,-.173,-.149,.336,.042,.017);fillStroke(ctx,'#942838',.01);
    circle(ctx,-.104,-.134,.027);fillStroke(ctx,'#ffcb49',.009);
    ctx.restore();
  }
  function room(t){
    const grad=c.createLinearGradient(0,-1660,0,0);
    grad.addColorStop(0,'#132537');grad.addColorStop(1,'#487975');
    rect(-2800,-2600,5500,2600,grad);
    // Tall arched window and a layered port town.
    c.save();
    c.beginPath();c.arc(-315,-875,545,Math.PI,2*Math.PI);c.lineTo(230,-176);c.lineTo(-860,-176);c.closePath();
    c.lineWidth=65;c.strokeStyle='#193444';c.stroke();
    c.lineWidth=32;c.strokeStyle='#ce8956';c.stroke();c.clip();
    const sky=c.createLinearGradient(0,-1430,0,-300);
    sky.addColorStop(0,'#477fbd');sky.addColorStop(.53,'#ffac79');sky.addColorStop(1,'#ffe6a5');
    rect(-900,-1450,1200,1300,sky);
    disc(-515,-1050,122,'#fff5b5');
    for(let i=0;i<5;i++){
      const x=-315+85*i+15*t,y=-1155-70*Math.sin(i*3);
      c.beginPath();c.moveTo(x-22,y-5);c.quadraticCurveTo(x-6,y-8,x,y+6);c.quadraticCurveTo(x+9,y-5,x+21,y-3);
      c.strokeStyle='#77445a';c.lineWidth=5;c.stroke();
    }
    const rand=rng(493);
    for(let l=0;l<2;l++)for(let x=-950;x<300;x+=104){
      const y=-695+148*l-152*rand(),col=l?'#805364':'#c07d70';
      rect(x,y,110,700,col);path(c,[[x-6,y+3],[x+55,y-69],[x+117,y+3]]);
      c.fillStyle=col;c.fill();
      for(let j=0;j<3;j++)for(let i=0;i<2;i++)rect(x+21+41*i,y+34+j*76,18,36,rand()>.43?'#ffd190':'#7e5564');
    }
    for(const x of [-670,-218])rect(x,-1470,18,1300,'#724751');
    rect(-950,-951,1300,22,'#724751');
    c.restore();
    rect(-924,-183,1217,52,'#8a513c');rect(-929,-196,1228,24,'#f1ae6b');
    for(const x of [-1570,386,1040]){
      rect(x,-1520,508,1600,'#203e4d');
      const r=rng(132);
      for(let j=0;j<6;j++){
        const y=-210-217*j;
        for(let i=0;i<10;i++){
          const h=90+99*r(),u=x+22+47*i;
          rect(u,y-h,41,h,['#c76646','#467774','#8c4856','#ba8948'][Math.floor(r()*4)]);
          rect(u+5,y-h+16,31,7,'#eeb774');rect(u+5,y-22,31,4,'#eeb774');
        }
        rect(x-10,y,528,28,'#955637');rect(x-10,y,528,8,'#e1965a');
      }
    }
    rect(-3000,-78,6000,79,'#623745');rect(-3000,-78,6000,13,'#e69556');
    rect(-3000,0,6000,2200,'#c87c50');
    for(let i=-8;i<=8;i++)line(c,180*i,0,1200*i,1600,5,'#a05e44');
    for(const y of [34,98,201,357,590,960])line(c,-3000,y,3000,y,5,'#a05e44');
    ellipse(c,420,0,258,35);c.fillStyle='#3e243456';c.fill();
  }
  window.renderFrame=f=>{
    const t=f/30,stop=info.cues.heel,from=info.startX;
    const size=Math.min(1000,995000/(900-from));
    let scale=size,center=(from+420)/2,eye=-464;
    if(follow){
      const move=clamp(t/(stop+.14));
      const track=move+move*move*(1-move);
      const close=ramp(stop+.2,stop+1.73,t)-ramp(info.cues.lower,info.cues.release+.48,t);
      center=lerp(from+137,166,track)-51*close;
      scale=lerp(1070,1190,track)+365*close;
      eye=-462-89*close;
    }
    c.save();c.translate(540,960);c.scale(scale/1000*flip,scale/1000);c.translate(-center,-eye);
    room(t);
    StickPickup.draw(c,{x:0,y:0,s:1000,t,physics,headwear:beret,cols:['#0e6e77','#7ae0c8']},{drawActor:drawDirectedStick});
    c.restore();
    if(ui){
      ui.elements.seek.value=f;
      const names=['Yaklaşıyor','Fark etti','Frenliyor','Kavrıyor','Kaldırıyor','İnceliyor','İndiriyor','Masada','Bıraktı'];
      document.querySelector('output').textContent=names[Object.values(info.cues).filter(v=>v<=t).length]+' · '+(f+1)+' / '+info.frames;
    }
  };
  window.grab=q=>canvas.toDataURL('image/jpeg',q);
  reset();
  if(!ui)return;
  const el=ui.elements;
  function settings(){
    const weight=Number(el.weight.value);
    physics={item:el.propName.value,steps:Number(el.steps.value),weight};
    document.querySelector('#mass').textContent=weight.toFixed(1)+'×';
    flip=el.mirror.checked?-1:1;follow=el.camera.checked;
    const previous=frame;reset();frame=Math.min(previous,info.frames-1);renderFrame(frame);
  }
  function pause(state){playing=!state;el.toggle.textContent=playing?'Duraklat':'Oynat'}
  ui.addEventListener('input',e=>{
    if(e.target===el.seek){pause(true);frame=+el.seek.value;renderFrame(frame);return}
    if(e.target===el.propName){el.weight.value=StickPickup.plan({item:el.propName.value}).weight;frame=0;}
    settings();
  });
  el.toggle.onclick=()=>pause(playing);
  el.restart.onclick=()=>{frame=0;pause(false);renderFrame(0)};
  document.addEventListener('keydown',e=>{
    if(e.target!==document.body)return;
    if(e.code==='Space'){e.preventDefault();pause(playing)}
    if(e.code==='ArrowRight'||e.code==='ArrowLeft'){
      e.preventDefault();pause(true);frame=clamp(frame+(e.code==='ArrowRight'?1:-1),0,info.frames-1);renderFrame(frame);
    }
  });
  settings();
  let last=performance.now(),fraction=0;
  function loop(now){
    if(playing){
      fraction+=Math.min(100,now-last)*.03;
      if(fraction>=1){frame=(frame+Math.floor(fraction))%info.frames;fraction%=1;renderFrame(frame)}
    }
    last=now;requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
