// The same frame function drives the player and the two silent exports.
(()=>{
  'use strict';
  const canvas=document.querySelector('canvas'),c=canvas.getContext('2d');
  const ui=document.querySelector('form'),el=ui?.elements;
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  const dot=(x,y,r,col)=>{circle(c,x,y,r);c.fillStyle=col;c.fill()};
  const ramp=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
  const names=['Yaklaşıyor','Kavrıyor','Kaldırıyor','Taşıyor','Duruyor','Uzatıyor','İki el temasta','Yük alıcıda','El ayrıldı','İnceliyor'];
  let frame=0,flip=1,follow=document.body.dataset.mode!=='sabit',physics={},info,playing=true;
  function settings(){
    if(el){
      physics={steps:+el.steps.value,item:el.propName.value,delay:+el.wait.value,weight:+el.weight.value};
      document.querySelector('#mass').textContent=physics.weight.toFixed(2)+'×';
      document.querySelector('#delay').textContent=physics.delay.toFixed(1)+' sn';
      follow=el.camera.checked;flip=el.mirror.checked?-1:1;
    }
    info=StickDelivery.plan(physics);
    window.TOTAL_FRAMES=info.frames;
    window.SHOT_SPANS=[[0,info.frames/30]];
    if(el)el.seek.max=info.frames-1;
    canvas.width=follow?1080:1920;canvas.height=follow?1920:1080;
    canvas.classList.toggle('wide',!follow);
    frame=Math.min(frame,info.frames-1);
  }
  function office(t){
    const wall=c.createLinearGradient(0,-1500,0,0);
    wall.addColorStop(0,'#1f4257');wall.addColorStop(1,'#6ca693');
    rect(-2200,-2300,6900,2300,wall);
    for(let i=-2;i<=5;i++){
      const x=678*i-120;
      rect(x-306,-1440,612,1180,'#163248');
      rect(x-284,-1416,568,1130,'#efbe84');
      const sky=c.createLinearGradient(0,-1400,0,-320);
      sky.addColorStop(0,'#7dc7d6');sky.addColorStop(.75,'#ffeeac');sky.addColorStop(1,'#ffc171');
      rect(x-269,-1400,538,1080,sky);
      if(i===2)dot(x+51,-1175,107,'#fff9cd');
      const rand=rng(i+781);
      for(let k=0;k<2;k++)for(let j=0;j<7;j++){
        const xx=x-269+77*j,y=-610+160*k-180*rand();
        rect(xx,y,76,-300-y,k?'#447985':'#7d9a99');
        for(let h=y+12;h<-330;h+=50)rect(xx+10,h,25,21,rand()>.45?'#ffe4a8':'#436479');
      }
      rect(x-269,-1080,538,19,'#ae7443');
      rect(x-312,-308,624,50,'#834c3d');rect(x-310,-308,620,13,'#e5924e');
    }
    rect(-2200,-211,6900,211,'#e5b277');
    for(let x=-2200;x<4300;x+=142)rect(x,-205,12,200,'#ca8859');
    rect(-2200,-226,6900,24,'#f6cb87');rect(-2200,-30,6900,31,'#be734b');
    rect(-2200,0,6900,1800,'#d89b69');
    for(let i=-15;i<26;i++)line(c,i*154,0,(i-4)*650,1800,5,'#a2614e');
    for(const y of [40,108,212,373,612,972])rect(-2200,y,6900,4,'#ac6751');
    for(const x of [219,897,1575,2253]){
      if(Math.abs(x-(info.distance+340))<263)continue;
      line(c,x,-1900,x,-1260,9,INK);
      dot(x,-1232,44,'#fff3ae');
      path(c,[[x-94,-1242],[x-34,-1310],[x+34,-1310],[x+94,-1242]]);
      fillStroke(c,'#c55132',10,INK);
    }
    // Brass station clock over the exchange.
    const x=info.distance+340,y=-1230;
    dot(x,y,138,'#293b4c');dot(x,y,123,'#dda251');dot(x,y,108,'#fff3ce');
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      line(c,x+90*Math.cos(a),y+90*Math.sin(a),x+101*Math.cos(a),y+101*Math.sin(a),7,INK);
    }
    line(c,x,y,x+51,y-34,10,INK);line(c,x,y,x-66,y-37,8,INK);
    const a=(t+35)*Math.PI/30;
    line(c,x,y,x+87*Math.sin(a),y-87*Math.cos(a),5,'#ba4030');
    dot(x,y,11,INK);
    ellipse(c,408,0,241,24);c.fillStyle='#57344c4a';c.fill();
  }
  function cap(ctx,x,y){
    ctx.save();ctx.translate(x,y);ctx.rotate(-.06);
    ellipse(ctx,-.009,-.172,.172,.078);fillStroke(ctx,'#237683',.014);
    rrect(ctx,-.169,-.17,.329,.048,.011);fillStroke(ctx,'#17334a',.012);
    rrect(ctx,.056,-.14,.181,.026,.011);fillStroke(ctx,'#22788d',.011);
    circle(ctx,-.041,-.157,.031);fillStroke(ctx,'#ffb740',.008);
    ctx.restore();
  }
  function view(t){
    const {receiverX,distance,cues}=info;
    if(!follow)return [(receiverX-225)/2,-519,Math.min(.91,1840/(receiverX+717))];
    const moving=ramp(cues.depart-.14,cues.arrive+.34,t);
    const pull=ramp(cues.depart-.48,cues.depart+.42,t);
    const pair=ramp(cues.arrive-.62,cues.arrive+.26,t);
    const take=ramp(cues.release+.1,cues.inspect+.21,t);
    const close=ramp(cues.contact-.45,cues.contact+.1,t)*(1-take);
    const aim=lerp(-92,109,ramp(0,1.27,t))+distance*moving;
    const center=lerp(aim,(distance+receiverX)/2,pair)+take*21;
    return [center,-495-89*close-67*take,1.18-.18*pull-.15*pair+.17*close+.04*take];
  }
  window.renderFrame=f=>{
    const t=f/30,[x,y,zoom]=view(t);
    c.save();c.translate(canvas.width/2,canvas.height/2);c.scale(zoom*flip,zoom);c.translate(-x,-y);
    office(t);
    StickDelivery.draw(c,{x:0,y:0,s:1000,t,physics,headwear:cap,cols:['#1b7781','#57cdbe']},
      {drawActor:drawDirectedStick,receiver:{hat:'sailor',role:'sailor',cols:['#eb6d3c','#ffc355']}});
    c.restore();
    if(el){
      el.seek.value=f;
      document.querySelector('output').textContent=names[Object.values(info.cues).filter(v=>v<=t).length]+' · '+(f+1)+' / '+info.frames;
    }
  };
  window.grab=q=>canvas.toDataURL('image/jpeg',q);
  settings();
  if(!el)return;
  function run(on){playing=on;el.toggle.textContent=on?'Duraklat':'Oynat'}
  ui.addEventListener('input',e=>{
    if(e.target===el.seek){run(false);frame=+el.seek.value;renderFrame(frame);return}
    if(e.target===el.propName){el.weight.value=StickDelivery.plan({item:el.propName.value}).weight;frame=0}
    settings();renderFrame(frame);
  });
  el.toggle.onclick=()=>run(!playing);
  el.restart.onclick=()=>{frame=0;run(true);renderFrame(0)};
  document.addEventListener('keydown',e=>{
    if(e.target!==document.body)return;
    if(e.code==='Space'){e.preventDefault();run(!playing)}
    if(e.code==='ArrowRight'||e.code==='ArrowLeft'){
      e.preventDefault();run(false);frame=clamp(frame+(e.code==='ArrowRight'?1:-1),0,info.frames-1);renderFrame(frame);
    }
  });
  renderFrame(0);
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
