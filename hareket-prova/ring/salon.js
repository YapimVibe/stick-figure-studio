// The player chapters seek within a single continuous take.
(() => {
  'use strict';
  const c=document.getElementById('c').getContext('2d');
  const clips=[
    [0,'Antrenmanın tamamı',StickRing.frames,[[27,'Frenleme'],[73,'İkinci blok'],[109,'Geri kaçış'],[208,'Selam']]],
    [0,'Yürüyüşten garda',45,[[9,'Yürüyüş'],[24,'Topuk'],[30,'Ağırlık devri'],[41,'Gard']]],
    [42,'İkili kombinasyon',45,[[7,'Hazırlık'],[12,'İlk blok'],[31,'İkinci blok'],[35,'Geri esneme']]],
    [84,'Aldatma ve sıyrılma',46,[[7,'Aldatma'],[15,'Geri adım'],[25,'Iska'],[37,'Yeni duruş']]],
    [129,'Karşılık ve tepki',52,[[8,'Hazırlık'],[13,'Yoklama'],[35,'Blok'],[39,'Dengeleme']]],
    [177,'Gevşeme ve selam',57,[[10,'Rahatlama'],[23,'Uzanma'],[31,'Temas'],[45,'Ayrılma']]]
  ];
  const {cos,sin,PI}=Math;
  const navy='#192139',ivory='#ffedd1',gold='#ffaa45';
  function box(x,y,w,h,col,r=0){rrect(c,x,y,w,h,r);fillStroke(c,col,0)}
  function oval(x,y,w,h,col){ellipse(c,x,y,w,h);fillStroke(c,col,0)}
  function poly(pts,col){path(c,pts);fillStroke(c,col,0)}
  function grad(y,z,...colors){
    const g=c.createLinearGradient(0,y,0,z);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
  }
  function star(x,y,r,col){
    const pts=[];
    for(let i=0;i<10;i++){
      const a=i*PI/5,l=i%2?r*.46:r;pts.push([x+sin(a)*l,y-cos(a)*l])
    }
    poly(pts,col);
  }
  function hall(cx,t){
    const rand=rng(2370);
    box(0,0,1080,1920,grad(45,970,'#474782','#d67386','#ffa368','#ffdf8d','#f6b47b'));
    const shift=(cx-337)*.25;
    c.save();c.translate(-shift,0);
    const sun=545-t*2;
    oval(sun,584,278,278,'#ffdb802b');oval(sun,584,216,216,'#ffde9659');oval(sun,584,184,184,'#fff2b8');
    for(let i=0;i<18;i++)box(1420*rand()-185-3*t,330+rand()*400,170*rand()+50,2+rand()*10,'#fff0cf86',12);
    for(let j=0;j<2;j++){
      for(let i=-1;i<23;i++){
        const x=i*67,y=852-rand()*230+135*j,col=j?'#6c4a69':'#b26578';
        box(x,y,67,500,col);
        box(x+12,y-16,23,20,col);
        if(i%4===0)box(x+17,y-67,4,56,col);
        for(let row=0;row<5;row++)for(let q=0;q<3;q++)if(rand()>.62)
          box(x+8+q*18,y+11+row*26,9,14,'#ffd28c9c');
      }
    }
    for(let i=-1;i<7;i++)box(93+i*220,95,25,970,'#563c57');
    for(const y of [345,775,951])box(-60,y,1290,16,'#57384e');
    box(-60,962,1290,560,grad(962,1250,'#51384f','#19243e'));
    c.restore();
    for(let i=0;i<7;i++){
      const x=i*198-50;
      line(c,x,52,x+99,222,28,navy);line(c,x+99,222,x+198,52,28,navy);
    }
    box(0,0,1080,90,navy);box(0,193,1080,34,navy);box(0,229,1080,6,'#f59d5b');
    for(const x of [141,939]){
      line(c,x,193,x,308,11,navy);box(x-26,278,52,56,navy,12);
      poly([[x-40,310],[x+40,310],[x+106,380],[x-106,380]],navy);
      oval(x,380,106,21,navy);oval(x,385,89,13,'#ffdf92');
      poly([[x-86,386],[x+86,386],[x+409,1180],[x-409,1180]],grad(380,1180,'#fff1bf50','#fff5d300'));
      oval(x,386,61,8,'#fffbed');
    }
    for(let i=0;i<58;i++)oval(1080*rand()+16*sin(t*.6+i),230+850*rand()-t*9,2,2,'#ffebac9c');
  }
  function floor(cx,z,ground){
    box(0,ground-102*z,1080,915,grad(ground-90,ground+520,'#548daa','#426389','#2b4066'));
    for(let k=0;k<3;k++){
      const v=ground-(474-k*148)*z;
      const color=['#db4542','#ffe9be','#268eae'][k];
      box(0,v-4,1080,28,navy);box(0,v,1080,20,color);box(0,v+1,1080,5,'#ffffff45');
    }
    for(const side of [-1,1]){
      const x=540+z*(side*904+337-cx);
      box(x-44,ground-z*713,88,z*635,navy,24);
      box(x-34,ground-z*700,68,z*611,side<0?'#c24548':'#247ea3',14);
      box(x-28,ground-z*684,12,z*572,'#fff2e440',7);
    }
    const y=ground+229;
    oval(540,y,417,85,'#eaf5f51f');oval(540,y,394,78,'#27345455');
    c.save();c.translate(540,y);c.scale(1,.49);
    star(0,0,125,'#f9c479');
    for(const dir of [-1,1])for(let k=0;k<3;k++){
      const a=dir*(317-48*k),b=dir*(128-12*k);
      poly([[a,-65+k*45],[b,-45+k*39],[b,-17+k*39],[a-dir*42,-34+k*45]],'#f7cd9b');
    }
    c.restore();
    box(0,ground+373,1080,640,navy);box(0,ground+373,1080,16,'#f5b666');
    for(let i=0;i<12;i++)box(101*i,ground+410,78,240,'#243250');
  }
  function band(i){
    return (ctx,x,y)=>{
      c.save();c.translate(x,y);c.scale(.001,.001);
      const col=i?'#159fc1':'#eb4139';
      c.beginPath();c.moveTo(-171,-80);c.quadraticCurveTo(0,-127,171,-80);
      c.lineTo(138,-132);c.quadraticCurveTo(0,-176,-138,-132);c.closePath();
      fillStroke(c,col,9,INK);
      line(c,-129,-117,28,-137,6,'#fff4ce88');
      star(84,-120,19,ivory);
      c.restore();
    };
  }
  function draw(i,time,fixed){
    const f=clips[i][0]+time*30, t=f/30;
    const ease=(a,b)=>{const u=clamp((f-a)/(b-a));return u*u*(3-2*u)};
    const cx=337+(fixed?0:116*ease(92,127));
    const z=fixed?.869:.542+.322*ease(0,36)+.062*ease(40,73)-.132*ease(82,108)+.128*ease(117,161)-.09*ease(176,213);
    const ground=fixed?938:1207+143*ease(0,35);
    if(fixed){
      box(0,0,1920,1080,'#fff9e9');box(0,ground,1920,200,'#bed2d2');
      for(let x=0;x<1920;x+=z*100)box(x,ground,4,23,'#578695');
    }else{hall(cx,t);floor(cx,z,ground)}
    c.save();c.translate((fixed?960:540)-cx*z,ground);c.scale(z,z);
    const opts={x:0,y:0,s:1000,t};
    for(const partner of [false,true]){
      const m=StickRing.pose(opts,partner);
      oval(m.x,9,205,19,'#27183938');
    }
    const actors=StickRing.draw(c,opts,{drawActor:drawDirectedStick,
      red:{shadow:false,headwear:band(0),cols:['#a8263b','#ff6848']},
      blue:{shadow:false,headwear:band(1),cols:['#176394','#52d6d5']}});
    if(!fixed)for(const e of StickRing.events){
      const u=(f-e.frame)/6;
      if(e.miss||e.touch||u<0||u>1)continue;
      const m=actors[e.side],pt=m.world(m.arms[e.hand].end);
      const x=pt[0]+m.flip*StickRing.radius;
      c.save();c.globalAlpha=1-u;
      for(const side of [-1,1])for(const j of [-1,0,1]){
        const a=side*PI/2+j*.58,r=42+76*u,d=r+(1-u)*57*e.force;
        line(c,x+cos(a)*r,pt[1]+sin(a)*r,x+cos(a)*d,pt[1]+sin(a)*d,12,j===0?ivory:gold);
      }
      c.restore();
    }
    c.restore();
  }
  window.RingProof={draw,clips};
  if(document.body.dataset.mode!=='player'){
    window.TOTAL_FRAMES=StickRing.frames;window.SHOT_SPANS=[[0,StickRing.frames/30]];
    window.renderFrame=f=>draw(0,f/30,document.body.dataset.mode==='sabit');
    window.grab=q=>c.canvas.toDataURL('image/jpeg',q);
    renderFrame(0);
  }
})();
