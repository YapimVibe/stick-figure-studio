(()=>{
  const c=document.getElementById('c').getContext('2d');
  const {sin,cos,PI}=Math;
  const timeline=[
    ['push','İtme',[[14,'Temas'],[26,'Yüklenme'],[44,'İkinci adım'],[61,'Bırakma']]],
    ['pull','Elinden tutup çekme',[[14,'Tutuş'],[27,'Geri adım'],[40,'Çekiş'],[61,'Ayrılma']]],
    ['climb','Duvara tırmanma',[[10,'İlk tutamak'],[18,'Ayak desteği'],[57,'Yükselme'],[100,'Denge']]],
    ['roll','Öne yuvarlanma',[[16,'Çömelme'],[23,'El desteği'],[38,'Dönüş'],[67,'Kalkış']]],
    ['explain','Konuşma ve beden dili',[[11,'Anlatma'],[45,'Tereddüt'],[75,'Vurgu'],[99,'Bekleme']]],
    ['car','Otomobil ve süspansiyon',[[7,'Hızlanma'],[45,'Seyir'],[75,'Fren'],[101,'Duruş']]],
    ['lamp','Lamba ve salınım',[[8,'İpe uzanma'],[19,'Işık'],[29,'Bırakma'],[47,'Geri salınım']]],
    ['table','Masa ve seken top',[[18,'Bırakma'],[35,'Masada sekme'],[63,'Zemine iniş'],[107,'Yuvarlanma']]],
    ['plane','Uçak ve kalkış',[[9,'Pist'],[43,'Burun kalkışı'],[51,'Havalanma'],[96,'Tırmanış']]],
    ['prop','Sahne tabancası',[[1,'Hazırlık'],[17,'Kaldırma'],[27,'Geri tepme'],[79,'İndirme']]]
  ];
  const clips=timeline.map(([n,title,keys])=>[n,title,StickWorkshop.frames[n],keys]);
  const ink='#23334a',navy='#2d4b62',slate='#466e7d',pale='#fbedca',gold='#ffbb59';
  function rect(x,y,w,h,col,r=0,l=0){rrect(c,x,y,w,h,r);fillStroke(c,col,l,ink)}
  function oval(x,y,w,h,col,l=0){ellipse(c,x,y,w,h);fillStroke(c,col,l,ink)}
  function poly(pts,col,l=0){path(c,pts);fillStroke(c,col,l,ink)}
  function grad(y,z,...colors){const g=c.createLinearGradient(0,y,0,z);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
  function windowWall(cx,t,ext,night){
    const rand=rng(703);
    rect(0,0,1080,1920,grad(20,1170,'#389cb0','#a7ddda','#ffe8bd','#ffcc85'));
    const sun=805-.035*cx;
    for(const r of [261,185,126])oval(sun,531,r,r,r===126?'#fff4c1':'#fff5b535');
    for(let j=0;j<23;j++){
      const x=rand()*2250-480-cx*.093-t*14,y=210+580*rand();
      oval(x,y,135,17,'#fff9df');oval(x-22,y-14,53,25,'#fff9df');oval(x+27,y-7,72,17,'#fff9df');
    }
    for(let j=0;j<2;j++)for(let i=-7;i<18;i++){
      const x=i*207-cx*(.088+j*.11),h=806+198*j-139*rand();
      poly([[x-296,1467],[x-94,h+121],[x-24,h],[x+35,h+4],[x+168,h+156],[x+347,1467]],j?'#659498':'#91b9b7');
    }
    rect(0,1105,1080,860,'#8cafa2');
    for(let i=-3;i<8;i++){
      const x=i*569-350-cx*.32;
      rect(x,1030,437,220,'#638595',4);rect(x+42,1050,300,180,slate);
      poly([[x-12,1034],[x+219,936],[x+448,1034]],navy);
      for(let j=0;j<5;j++)rect(x+61+j*53,1076,44,37,'#b2d0cc');
      rect(x+41,1042,298,7,pale);
    }
    if(!ext){
      for(let i=-4;i<=9;i++){
        const x=i*306-cx*.36+102;
        rect(x,0,26,1320,navy);rect(x+3,0,9,1320,slate);
      }
      for(const y of [441,755,1104])rect(0,y,1080,18,navy);
      rect(0,1101,1080,819,navy);
      for(let i=-10;i<=27;i++)rect(84*i-.45*cx,1120,77,650,'#3d6070');
      rect(0,1097,1080,10,'#f59850');
    }
    if(ext)return;
    for(let j=0;j<7;j++){
      const x=j*211-82;
      line(c,x,61,x+113,266,36,ink);line(c,x+113,266,x+211,61,36,ink);
      line(c,x,61,x+113,266,10,slate);line(c,x+113,266,x+211,61,10,slate);
    }
    rect(0,0,1080,103,ink);rect(0,253,1080,58,ink);rect(0,279,1080,12,slate);
    rect(0,311,1080,9,gold);
    for(const j of [0,1]){
      const x=j*1000-7;
      rect(x,246,89,1293,ink);rect(x+24,304,34,1208,slate);
      for(let i=0;i<7;i++)oval(x+41,370+i*154,7,7,'#a6c6c6');
    }
    rect(0,985,1080,615,grad(985,1370,'#d5d2b800','#c5d2bf'));
    if(night)rect(0,0,1080,1920,'#112143cd');
  }
  function ground(y,cx,z,fixed,runway){
    const w=fixed?1920:1080,h=fixed?1080:1920;
    rect(0,y,w,h-y,fixed?'#c4d9d1':runway?grad(y,h,'#698792','#30465c'):grad(y,h,'#ffdfaa','#de9054','#a65b3e'));
    rect(0,y,w,9,fixed?'#728d8a':pale);
    for(let i=-16;i<43;i++){
      const x=w/2+z*(i*271-cx);
      if(fixed)rect(x,y,3,23,'#537a74');
      else if(runway)rect(x,y+148,171*z,31,pale,5);
      else{
        line(c,x,y+12,x+(x-w/2)*.58,h,5,'#713c4338');
        rect(x,y+211,90*z,18,'#ffe4aa8c');
      }
    }
    if(!fixed&&!runway)for(const i of [97,256,493])rect(0,y+i,w,6,'#64303d38');
  }
  function cap(other){
    return (ctx,x,y)=>{
      c.save();c.translate(x,y);c.scale(.001,.001);
      const col=other?'#167276':'#dd5333';
      c.beginPath();c.moveTo(-184,-37);c.quadraticCurveTo(-146,-218,19,-198);
      c.quadraticCurveTo(147,-183,176,-70);c.quadraticCurveTo(0,-110,-184,-37);
      c.closePath();fillStroke(c,col,10,INK);
      line(c,-87,-143,-31,-170,11,'#fff1b99e');
      rect(-184,-101,360,47,col,21,10);
      oval(48,-96,36,32,gold,8);oval(48,-96,15,14,pale);
      c.restore();
    };
  }
  function draw(i,t,fixed,physics={}){
    const [sequence]=clips[i],exterior=i===5||i===8;
    const o={sequence,physics,x:0,y:0,t,s:1000,shadow:false,belt:false};
    const m=exterior?null:StickSequence.pose(o),state=StickWorkshop.sample(sequence,t,physics);
    const ramp=(x,a,b)=>{const v=clamp((x-a)/(b-a));return v*v*(3-2*v)};
    const follow=i===3?m.x+232*cos((m.props.theta??0)-.51):0;
    const cx=fixed?[296,142,0,980,25,(physics.speed??1120)*1.2,176,352,2080,115][i]:
      [212+m?.x,235+m?.x,0,follow,39,state?.x,214,183+Math.max(195,state?.x-561)*ramp(t,.91,3.77),state?.x-152,110][i];
    const z=fixed?[.91,.91,.613,.66,.92,Math.min(.51,1790/(2.4*(physics.speed??1120)+1110)),.72,.91,.338,.91][i]:
      [.95,.94,1.025,.945,1.139,.865,.915,.792,.975,1.139][i];
    const floor=fixed?[961,961,1008,945,957,810,955,955,805,963][i]:
      [1394,1394,1395+z*(-m?.world([0,-.3])[1]-156),1412,1518,1308,1442,1382,1277+state?.height*.39,1536][i];
    if(fixed)rect(0,0,1920,1080,'#fffaed');else windowWall(cx,t,exterior,i===6);
    if(i!==2||fixed)ground(floor,cx,z,fixed,exterior);
    c.save();c.translate((fixed?960:540)-cx*z,floor);c.scale(z,z);
    if(i===2&&!fixed){
      rect(-449,-2000,898,3000,'#4c7480',5,10);
      for(let j=-6;j<4;j++){
        rect(-435,260*j,870,254,j%2?'#b7c7b9':'#aebca7',8);
        for(let k=-3;k<4;k++)for(let q=0;q<2;q++)oval(k*126+q*22,260*j+59+126*q,7,7,'#68817f');
      }
    }
    if(i===6&&!fixed){
      line(c,458,-1400,458,-1183,27,ink);
      if(state.lit)oval(state.center[0]-550*state.angle,0,289,26,'#ffff6644');
    }
    if(exterior)oval(state.x-(i===8?142:0),4,(i===8?420:514),20,'#14224057');
    else if(i!==2){
      oval(m.x,7,172,18,'#42223d36');
      if(i<2)oval(StickWorkshop.gap[sequence]+m.x,6,170,16,'#42223d36');
    }
    const style=other=>({headwear:i===3?undefined:cap(other),wardrobe:false,vest:false,
      cols:other?['#15777d','#97e2d3']:['#dc5934','#ffbc54']});
    const result=drawWorkshop(c,{...o,...style(false)},{drawActor:drawDirectedStick,companion:style(true)});
    c.restore();return result;
  }
  let total=0;
  const spans=clips.map(([, ,n])=>{const a=total;total+=n;return [a/30,total/30]});
  window.HangarProof={draw,clips};
  if(document.body.dataset.mode!=='player'){
    window.SHOT_SPANS=spans;window.TOTAL_FRAMES=total;
    window.renderFrame=f=>{
      const i=spans.findLastIndex(([a])=>f>=Math.round(a*30));
      draw(i,(f-Math.round(spans[i][0]*30))/30,document.body.dataset.mode==='sabit');
    };
    window.grab=q=>c.canvas.toDataURL('image/jpeg',q);
    renderFrame(0);
  }
})();
