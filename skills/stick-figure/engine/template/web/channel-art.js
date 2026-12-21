// Transparent motifs in portrait stage coordinates. No fonts or network assets
// beyond the local template. Replaying a frame always redraws the same marks.
const StickChannelArt=(()=>{
  'use strict';
  const {sin,cos,PI}=Math;
  const ink='#20243a',paper='#fff6dc';
  const span=(u,a,b)=>{const x=clamp((u-a)/(b-a));return x*x*(3-2*x)};
  function box(c,x,y,w,h,r,col,n=0){rrect(c,x,y,w,h,r);fillStroke(c,col,n,ink)}
  function dot(c,x,y,r,col,n=0){circle(c,x,y,r);fillStroke(c,col,n,ink)}
  function text(c,s,x,y,size,width,col,font='Poppins'){
    c.font='700 '+size+'px '+font+',sans-serif';c.fillStyle=col;
    c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y,width);
  }
  function light(c,x,y,r,col){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col+'bb');g.addColorStop(.47,col+'4a');g.addColorStop(1,col+'00');
    dot(c,x,y,r,g);
  }
  function decision(c,q,o){
    if(!q.paused&&q.answer===null)return;
    const split=q.id==='K10';
    if(q.paused){
      c.fillStyle='#10162549';c.fillRect(0,0,1080,1920);
      if(split){
        c.fillStyle='#2762bc40';c.fillRect(0,0,540,1920);
        c.fillStyle='#d52e4840';c.fillRect(540,0,540,1920);
        line(c,540,0,540,1920,5,'#ffffffaa');
      }
      dot(c,540,329,93,ink,6);
      c.beginPath();c.arc(540,329,81,-PI/2,TAU*q.fraction-PI/2);fillStroke(c,null,10,split?paper:q.accent);
      text(c,q.count,540,334,92,115,paper);
    }
    for(let i=0;i<2;i++){
      const hit=i===q.answer,x=63+i*487;
      const color=split?(i?q.accent:q.base):q.base;
      c.save();c.globalAlpha=hit||q.paused?1:.66;
      box(c,x,1410,466,136,26,hit?'#9af2ba':color,6);
      dot(c,x+61,1478,37,hit?ink:split?paper:q.accent);
      text(c,i?'B':'A',x+61,1481,45,54,hit?paper:ink);
      text(c,o.choices[i],x+272,1481,47,318,hit?ink:paper);
      if(hit){
        dot(c,x+423,1410,30,ink);
        line(c,x+409,1410,x+420,1421,7,paper);line(c,x+420,1421,x+439,1399,7,paper);
      }
      c.restore();
    }
  }
  function identity(c,q,o){
    const v=span(q.u,.22,.84);
    if(q.kind==='archive'){
      c.strokeStyle='#fff1ce';c.lineWidth=34;c.strokeRect(66,222,948,1048);
      c.strokeStyle='#725137';c.lineWidth=4;c.strokeRect(44,200,992,1092);
      box(c,41,1293,998,215,0,'#fff1ce');
      c.save();c.beginPath();c.rect(77,1305,v*926,181);c.clip();
      text(c,o.name,540,1404,98,905,q.accent,'Lora');c.restore();
      line(c,87,1477,87+906*v,1477,5,q.accent);
    }else{
      const x=540,y=1220;
      box(c,59,y-123,962,246,12,'#fff2d2');
      for(const [label,k,dy] of [[o.name,1-v,-48*v],[o.word,v,48*(1-v)]]){
        c.save();c.globalAlpha*=k;text(c,label,x,y+dy,123,863,q.accent,'Lora');c.restore();
      }
      line(c,99,y+83,99+882*v,y+83,5,'#a04e34');
    }
  }
  function bulb(c,q){
    const d=q.u-.56;
    c.translate(540,716);
    if(d<0){
      light(c,0,0,390,'#fffde1');
      const r=151+7*Math.sin(31*q.u)*span(q.u,.25,.56);
      dot(c,0,0,r,paper,10);
      for(let i=0;i<9;i++){
        const a=i*TAU/9-PI/2;
        if(sin(a)<.8)line(c,cos(a)*192,sin(a)*192,cos(a)*254,sin(a)*254,13,ink);
      }
      for(const side of [-1,1])line(c,side*30,162,side*61,-26,8,ink);
      line(c,-61,-26,61,-26,9,ink);
    }else{
      const random=rng(123);
      c.save();c.globalAlpha*=1-span(d,.24,.44);
      for(let i=0;i<18;i++){
        const a=i*TAU/18,r=128+d*(545+random()*695);
        const x=cos(a)*r,y=sin(a)*r+2940*d*d;
        c.save();c.translate(x,y);c.rotate(a+d*(random()-.5)*24);
        path(c,[[-29,-15],[28,0],[-11,25]]);fillStroke(c,paper,6,ink);c.restore();
      }
      c.restore();
    }
    box(c,-68,134,136,79,18,'#6e7181',9);
    for(let j=0;j<3;j++)line(c,-69,148+j*22,69,144+j*22,9,ink);
  }
  function illumination(c,q){
    if(q.kind==='home'){
      line(c,833,0,833,337,9,ink);light(c,833,442,434,q.accent);
      dot(c,833,406,39,paper);path(c,[[784,318],[882,318],[951,414],[715,414]]);fillStroke(c,'#764638',7,ink);
    }else if(q.kind==='search'){
      const x=lerp(-160,1240,span(q.u,0,.85)),y=1320;
      const g=c.createLinearGradient(140,170,x,y);
      g.addColorStop(0,'#ffdf8d94');g.addColorStop(1,'#fff6ba28');
      path(c,[[125,221],[171,211],[x+236,y],[x-236,y]]);fillStroke(c,g);
      ellipse(c,x,y,236,57);fillStroke(c,'#ffef9988');dot(c,148,218,37,q.accent,7);
    }else{
      const a=1-q.color;
      c.fillStyle='rgba(6,16,36,'+a*.76+')';c.fillRect(0,0,1080,1920);
      c.globalAlpha*=a;light(c,540,861,390+790*q.color,q.accent);
    }
  }
  function border(c,q,o){
    const u=span(q.u,.21,.72),x=o.borderX??540;
    for(const side of [-1,1]){
      path(c,[[x,1220],[x+side*840,1220],[x+side*840,1530],[x,1530]]);
      fillStroke(c,side===1?'rgba(207,98,64,'+u*.4+')':'rgba(39,128,126,'+u*.4+')');
    }
    for(let i=0;i<9;i++){
      const y=1220+35*i,v=clamp(9*u-i);
      if(v)line(c,x,y,x,y+20*v,10,ink);
    }
  }
  function coins(c,q){
    const pathAt=v=>[156+768*v,1115-206*sin(PI*v)-135*v];
    c.beginPath();for(let i=0;i<=80;i++)c.lineTo(...pathAt(i/80));fillStroke(c,null,10,'#fff1c8');
    for(const v of [0,1])dot(c,...pathAt(v),85,'#24685c',9);
    for(let j=0;j<3;j++){
      const u=span(q.u,.04+j*.17,.58+j*.17),[x,y]=pathAt(u);
      c.save();c.translate(x,y+20*(j-1));c.scale(.19+.81*Math.abs(cos(3*PI*u)),1);
      dot(c,0,0,50,q.accent,6);dot(c,0,0,37,'#ffde86',4);
      text(c,'₺',0,3,50,46,ink);c.restore();
    }
  }
  function slate(c,q,o){
    const v=span(q.t,.6,.91);
    if(v===1)return;
    c.translate(287,393-551*v);
    box(c,0,0,506,190,14,ink);text(c,'PROVA '+o.take,253,120,76,425,paper);
    for(let j=0;j<2;j++){
      c.save();
      if(j){c.rotate(-.36*(1-span(q.t,.12,.3)));c.translate(0,-45)}
      box(c,0,0,506,45,5,ink);
      for(let i=0;i<6;i++){
        const x=7+i*83;
        path(c,[[x,42],[x+24,3],[x+67,3],[x+43,42]]);fillStroke(c,paper);
      }
      c.restore();
    }
    dot(c,17,0,11,'#7a8592',3);
  }
  function draw(c,q,o){
    c.save();
    try{
      switch(q.kind){
        case 'decision':return decision(c,q,o);
        case 'archive':case 'word':return identity(c,q,o);
        case 'home':case 'search':case 'rescue':return illumination(c,q);
        case 'border':return border(c,q,o);
        case 'coins':return coins(c,q);
        case 'take':return slate(c,q,o);
        case 'bulb':return bulb(c,q);
        case 'phone':light(c,861,398,367,'#ff4940');break;
      }
    }finally{c.restore()}
  }
  // These sets only run when the caller hasn't supplied a scene.
  function background(c,q,o){
    const {base,kind}=q;
    c.fillStyle=base;c.fillRect(0,0,1080,1920);
    if(['cards','dial','phone','gavel','circle','lab','home'].includes(kind)){
      const ground=o.actor?.y??1350;
      const g=c.createLinearGradient(0,ground-1000,0,ground+390);
      g.addColorStop(0,'#fff2ce00');g.addColorStop(.63,'#fff2ce54');g.addColorStop(1,'#fff2ce00');
      c.fillStyle=g;c.fillRect(0,0,1080,1920);
      c.fillStyle=kind==='lab'?'#93c9c3':kind==='home'||kind==='gavel'?'#c48a61':'#8a999c';
      c.fillRect(0,ground-186,1080,1920);
      line(c,0,ground-186,1080,ground-186,10,ink);
      for(let i=-2;i<=2;i++)line(c,540+i*249,ground-180,540+i*615,1920,4,'#27364930');
      for(const y of [24,331])line(c,0,ground+y,1080,ground+y,4,'#27364930');
    }
    if(q.id==='K07'&&o.swim){
      const y=o.swim.y??1010;
      const sky=c.createLinearGradient(0,0,0,y-95);
      sky.addColorStop(0,'#33699a');sky.addColorStop(1,'#f9dda9');
      c.fillStyle=sky;c.fillRect(0,0,1080,y-95);
      dot(c,808,y-424,106,'#ffe8ae');
      for(let i=0;i<3;i++){
        const top=y-191+i*51;
        c.beginPath();c.moveTo(0,y+110);
        for(let x=0;x<=1090;x+=10)c.lineTo(x,top+12*sin(.014*x+i*1.7-q.source*1.8));
        c.lineTo(1090,y+110);c.fillStyle=['#7ab4ba','#448da8','#2a7497'][i];c.fill();
      }
    }
    if(kind==='meeting'){
      const floor=o.cast?.y??1340;
      c.fillStyle='#699883';c.fillRect(0,floor-222,1080,222);
      c.fillStyle='#bfac8e';c.fillRect(0,floor-77,1080,1920);
      for(const x of [138,638]){
        box(c,x,310,304,60,8,'#4a665e',4);
        box(c,x+16,322,272,34,8,'#ffffdf');light(c,x+146,368,316,'#fffad1');
      }
      box(c,299,615,482,249,8,'#8e6649',6);
      box(c,311,627,458,225,6,'#c09564');
      for(const [x,y,angle] of [[362,643,-.07],[477,666,.04],[613,648,.09]]){
        c.save();c.translate(x,y);c.rotate(angle);
        box(c,0,0,98,144,1,paper);dot(c,48,9,8,'#b34938');
        for(let i=0;i<4;i++)line(c,10,42+i*20,80,42+i*20,4,'#afa486');
        c.restore();
      }
    }
  }
  return Object.freeze({draw,background});
})();
