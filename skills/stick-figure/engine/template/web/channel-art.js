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
  function choice(c,label,x,y,color){
    // Find a balanced break before reducing the type size. Never split a
    // grapheme or let a long Turkish word extend under the answer badge.
    const words=label.trim().split(/\s+/);
    c.font='700 47px Poppins,sans-serif';
    const width=s=>c.measureText(s).width;
    let lines=[words.join(' ')],longest=width(lines[0]);
    if(longest>320)for(let i=1;i<words.length;i++){
      const pair=[words.slice(0,i).join(' '),words.slice(i).join(' ')];
      const max=Math.max(...pair.map(width));
      if(max<longest){longest=max;lines=pair}
    }
    const size=Math.min(lines.length===1?47:42,47*320/longest);
    for(const [i,s] of lines.entries())text(c,s,x,y+(i-(lines.length-1)/2)*size*1.15,size,320,color);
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
      if(!q.reading){
        dot(c,540,329,93,ink,6);
        c.beginPath();c.arc(540,329,81,-PI/2,TAU*q.fraction-PI/2);fillStroke(c,null,10,split?paper:q.accent);
        text(c,q.count,540,334,92,115,paper);
      }
    }
    if(q.replaying){
      box(c,406,295,268,72,35,ink);
      dot(c,450,331,11,'#ff7857');
      text(c,'TEKRAR',558,333,38,162,paper);
    }
    for(let i=0;i<2;i++){
      const hit=i===q.answer,x=63+i*487;
      const color=split?(i?q.accent:q.base):q.base;
      const animated=q.cues.countdown!==undefined;
      c.save();c.globalAlpha=hit||q.paused?1:.66;
      if(animated){
        const intro=clamp((q.t-q.cues.freeze)/.24);
        const pop=hit?sin(PI*clamp((q.t-q.cues.answer)/.3)):0;
        c.translate(0,-50*(1-backOut(intro))-13*pop);
      }
      box(c,x,1410,466,136,26,hit?'#9af2ba':color,6);
      dot(c,x+61,1478,37,hit?ink:split?paper:q.accent);
      text(c,i?'B':'A',x+61,1481,45,54,hit?paper:ink);
      if(animated)choice(c,o.choices[i],x+272,1481,hit?ink:paper);
      else text(c,o.choices[i],x+272,1481,47,318,hit?ink:paper);
      if(hit){
        dot(c,x+423,1410,30,ink);
        line(c,x+409,1410,x+420,1421,7,paper);line(c,x+420,1421,x+439,1399,7,paper);
      }
      c.restore();
    }
  }
  function verdictSet(c){
    for(const i of [0,1]){
      c.fillStyle=i?'#f7c4b8':'#b5d6f7';c.fillRect(i*540,0,540,1920);
      c.fillStyle=i?'#d89188':'#8db4da';c.fillRect(i*540,1246,540,674);
      text(c,i?'B':'A',270+540*i,495,216,320,'#ffffff73');
    }
    line(c,540,0,540,1920,6,'#ffffffaa');
  }
  function identity(c,q,o){
    const v=span(q.u,.22,.84);
    if(q.kind==='archive'){
      c.strokeStyle='#fff1ce';c.lineWidth=34;c.strokeRect(66,222,948,1048);
      c.strokeStyle='#725137';c.lineWidth=4;c.strokeRect(44,200,992,1092);
      box(c,41,1293,998,215,0,'#fff1ce');
      if(q.lettering)return StickLettering.draw(c,q);
      c.save();c.beginPath();c.rect(77,1305,v*926,181);c.clip();
      text(c,o.name,540,1404,98,905,q.accent,'Lora');c.restore();
      line(c,87,1477,87+906*v,1477,5,q.accent);
    }else{
      const x=540,y=1220;
      box(c,59,y-123,962,246,12,'#fff2d2');
      if(q.lettering)return StickLettering.draw(c,q);
      for(const [label,k,dy] of [[o.name,1-v,-48*v],[o.word,v,48*(1-v)]]){
        c.save();c.globalAlpha*=k;text(c,label,x,y+dy,123,863,q.accent,'Lora');c.restore();
      }
      line(c,99,y+83,99+882*v,y+83,5,'#a04e34');
    }
  }
  function bulb(c,q){
    const phase=q.performance?.phase??q.u,d=phase-.56;
    c.translate(540,716);
    if(d<0){
      light(c,0,0,390,'#fffde1');
      const r=151+7*Math.sin(31*phase)*span(phase,.25,.56);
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
      if(q.performance)cover(c,q.performance.cover);
      const reversed=q.performance?.actors[0].flip===-1;
      if(reversed){c.translate(1080,0);c.scale(-1,1)}
      const x=q.performance?(reversed?1080-q.performance.beam:q.performance.beam):lerp(-160,1240,span(q.u,0,.85)),y=1320;
      const g=c.createLinearGradient(140,170,x,y);
      g.addColorStop(0,'#ffdf8d94');g.addColorStop(1,'#fff6ba28');
      path(c,[[125,221],[171,211],[x+236,y],[x-236,y]]);fillStroke(c,g,q.performance?0:6);
      ellipse(c,x,y,236,57);fillStroke(c,'#ffef9988',q.performance?0:6);dot(c,148,218,37,q.accent,7);
    }else{
      const a=1-q.color;
      c.fillStyle='rgba(6,16,36,'+a*(q.performance ? .59:.76)+')';c.fillRect(0,0,1080,1920);
      c.globalAlpha*=a;
      if(q.performance){
        const [x,y]=q.performance.anchor;
        c.globalAlpha*=.39;light(c,x,y,352+790*q.color,q.accent);
      }else light(c,540,861,390+790*q.color,q.accent);
    }
  }
  function border(c,q,o){
    const u=span(q.performance?.phase??q.u,.21,q.performance ? .47:.72),x=o.borderX??540;
    const extent=q.performance?1080:840;
    for(const side of [-1,1]){
      path(c,[[x,1220],[x+side*extent,1220],[x+side*extent,1530],[x,1530]]);
      fillStroke(c,side===1?'rgba(207,98,64,'+u*.4+')':'rgba(39,128,126,'+u*.4+')',q.performance?0:6);
    }
    for(let i=0;i<9;i++){
      const y=1220+35*i,v=clamp(9*u-i);
      if(v){
        if(q.performance)line(c,x,y,x,y+20*v,21,paper);
        line(c,x,y,x,y+20*v,10,ink);
      }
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
  // Depth matters: feet cover the boundary, the crate hides the crouch,
  // the light washes over the crate, and the coins sit above the fingers.
  function stage(c,q,o,scenery){
    const p=q.performance,y=p.actors[0].y;
    if(scenery){
      const sky=c.createLinearGradient(0,260,0,y);
      function wash(top,bottom,floor){
        sky.addColorStop(0,top);sky.addColorStop(1,bottom);
        c.fillStyle=sky;c.fillRect(0,0,1080,y);
        c.fillStyle=floor;c.fillRect(0,y-82,1080,2002-y);
      }
      switch(q.kind){
        case 'search':{
          wash('#10182f','#465681','#293956');
          const rand=rng(702);
          for(let i=0;i<67;i++)dot(c,1080*rand(),760*rand(),1+rand()*2,'#e7f6ffb9');
          dot(c,800,373,98,'#ffeec2');
          for(let x=-42;x<1080;x+=137){
            box(c,x,759,134,480,2,'#192746');
            for(let j=0;j<3;j++)box(c,x+j*38+19,804,14,82,3,rand()<.25?'#e6bb70':'#435170');
            line(c,x,683,x,1236,14,'#111a30');
          }
          for(const h of [692,738,1051])line(c,0,h,1080,h,7,'#121e38');
          for(let i=0;i<4;i++)line(c,0,y+98+i*148,1080,y+98+i*148,4,'#364865');
          break;
        }
        case 'border':{
          const x=o.borderX??540;
          wash('#99c9ce','#f8dfab','#d9c3a4');
          for(const side of [-1,1]){
            const col=side<0?'#44938e':'#c66447',wall=side<0?'#eddbb1':'#f0c58e';
            c.save();c.translate(x,0);c.scale(side,1);
            box(c,28,593,986,661,9,wall,7);
            box(c,18,559,999,54,8,col,7);
            for(let j=0;j<4;j++){
              const at=115+255*j;
              box(c,at,704,132,234,59,col,7);box(c,at+13,717,106,204,47,'#436074',5);
              line(c,at+66,720,at+66,920,7,paper);
              line(c,at+15,809,at+118,809,7,paper);
              box(c,at-11,927,154,18,4,paper,5);
            }
            box(c,29,1119,990,129,2,col,6);
            c.restore();
          }
          for(let h=1248;h<1920;h+=121)line(c,0,h,1080,h,4,'#b0977b');
          for(let d=-5;d<=5;d++)if(d)line(c,x+d*164,1248,x+d*351,1920,4,'#b0977b');
          break;
        }
        case 'bulb':{
          wash('#ffd660','#ffedab','#e5a24d');
          c.save();c.globalAlpha*=1-span(p.phase,.56,.63);c.translate(540,716);
          for(let j=0;j<16;j++){
            c.rotate(TAU/16);path(c,[[0,-184],[-34,-590],[34,-590]]);
            fillStroke(c,'#fff8c842',0);
          }
          c.restore();line(c,0,y-82,1080,y-82,8,'#a65d3a');
          break;
        }
        case 'coins':{
          wash('#113d3a','#3a8270','#163d3a');
          for(let j=0;j<3;j++){
            const center=72+468*j;
            box(c,center-192,402,384,796,188,'#20574f',8);
            box(c,center-160,438,320,723,158,'#347466',5);
          }
          line(c,0,y-82,1080,y-82,9,'#cba659');
          break;
        }
        case 'rescue':{
          wash('#368ba4','#ffe7a4','#638473');
          dot(c,696,566,134,'#fff6be');
          for(let j=0;j<3;j++){
            const points=[[0,y-81]];
            for(let i=0;i<=8;i++)points.push([135*i,707+169*j+sin(2.2*i+j)*91]);
            path(c,[...points,[1080,y-81]]);
            fillStroke(c,['#88ae9b','#4e807f','#325e65'][j]);
          }
          const rand=rng(89);
          for(let i=0;i<67;i++){
            const x=rand()*1080,h=y+rand()*580;
            line(c,x,h,x+rand()*34,h,6,'#a4b384');
          }
          break;
        }
      }
    }
    if(q.kind==='border')border(c,q,o);
    if(q.kind==='bulb'){
      c.save();bulb(c,q);c.restore();
    }
  }
  function cover(c,{x,y,w,h}){
    c.save();c.translate(x-w/2,y-h+27);
    box(c,0,0,w,h,9,'#715148',9);
    for(let j=1;j<6;j++)line(c,0,j*h/6,w,j*h/6,6,'#493544');
    for(const [a,b] of [[24,w-24],[w-24,24]]){
      line(c,a,22,b,h-22,55,ink);line(c,a,22,b,h-22,41,'#9b7256');
    }
    for(const x of [0,w-36])box(c,x,0,36,h,3,'#ae7958',6);
    for(const y of [0,h-36])box(c,0,y,w,36,3,'#b88663',6);
    for(const x of [18,w-18])for(const y of [18,h-18])dot(c,x,y,6,ink);
    c.restore();
  }
  function money(c,coins){
    // Draw bottom coins first, then loose coins over the stacks.
    for(const coin of [...coins].sort((a,b)=>b.center[1]-a.center[1])){
      const {center,spin}=coin;
      c.save();c.translate(...center);c.rotate(spin);
      const r=6+18*Math.abs(sin(spin));
      ellipse(c,0,2,28,r+1);fillStroke(c,'#cc791f',4,ink);
      ellipse(c,0,-2,28,r);fillStroke(c,'#ffcf4b',3,ink);
      ellipse(c,0,-2,20,r*.78);fillStroke(c,'#ffe790',2,'#c8761d');
      if(r>13)text(c,'₺',0,0,r*1.24,27,ink);
      c.restore();
    }
  }
  function draw(c,q,o){
    c.save();
    try{
      switch(q.kind){
        case 'decision':return decision(c,q,o);
        case 'archive':case 'word':return identity(c,q,o);
        case 'home':case 'search':case 'rescue':return illumination(c,q);
        case 'border':if(!q.performance)border(c,q,o);return;
        case 'coins':return q.performance?money(c,q.performance.coins):coins(c,q);
        case 'take':return slate(c,q,o);
        case 'bulb':if(!q.performance)bulb(c,q);return;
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
    if(kind==='home'&&q.performance){
      // A warm bakery window and a recessed bread shelf. Keep the centre
      // of the counter clear so the payment and both hands stay readable.
      box(c,62,248,338,350,130,'#6b4635',6);
      box(c,79,266,304,314,119,'#eec889');
      c.save();rrect(c,79,266,304,314,119);c.clip();
      dot(c,178,371,62,'#ffefa6');
      path(c,[[69,453],[279,386],[383,426],[383,586],[69,586]]);
      fillStroke(c,'#c78a5f',0);
      for(const x of [96,214,329])box(c,x,489,64,112,1,'#875245');
      line(c,231,251,231,597,14,'#6b4635');
      line(c,60,416,399,416,12,'#6b4635');
      c.restore();
      box(c,54,572,356,34,8,'#925e43',5);
      box(c,481,331,528,269,12,'#875641',7);
      box(c,501,352,488,218,6,'#56382f');
      for(const [x,y] of [[590,419],[757,419],[902,419],[720,531],[892,531]]){
        ellipse(c,x,y,71,34);fillStroke(c,'#cf8e51',5,'#593a2e');
        for(const d of [-34,0,34])line(c,x+d+6,y-22,x+d-5,y-2,8,'#f2bf79');
      }
      for(const y of [453,566])box(c,471,y,548,31,6,'#ad7148',5);
    }
    if(kind==='lab'&&o.pickup?.item==='cup'){
      box(c,75,238,930,336,19,'#97b9be',5);
      for(const x of [92,396,700]){
        box(c,x,254,288,304,13,'#f5faf3',4);
        box(c,x+23,276,242,198,5,'#c4deda');
        for(let j=0;j<3;j++){
          const bx=x+52+j*66,h=[87,119,65][j];
          box(c,bx,462-h,51,h,12,'#eaf4ee');
          box(c,bx+6,467-h,39,16,4,'#60878f');
          box(c,bx+7,423,37,33,3,j===0?'#7ab8bc':'#e3b577');
        }
        line(c,x+107,513,x+181,513,12,'#60878f');
      }
    }
    if(kind==='decision'&&q.performance)verdictSet(c);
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
  return Object.freeze({draw,stage,background});
})();
