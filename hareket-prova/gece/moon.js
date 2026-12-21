(()=>{
  const c=document.getElementById('c').getContext('2d');
  const clips=[
    ['stab','Bıçaklanma ve düşüş',[[12,'Hazırlık'],[21,'Temas'],[42,'Tepki'],[99,'Hareketsiz']]],
    ['death','Ölüm',[[9,'İlk tepki'],[30,'Dizler'],[59,'Yere iniş'],[84,'Son poz']]],
    ['duel','Kılıç ve sopa',[[11,'Hazırlık'],[23,'İlk temas'],[51,'Karşılık'],[76,'Son blok']]],
    ['clash','Yakın dövüş',[[9,'Gard'],[21,'İlk blok'],[47,'Karşılık'],[66,'Son blok']]],
    ['wall','Duvara çarpma',[[9,'Adım'],[26,'Temas'],[31,'Yüklenme'],[48,'Geri çekilme']]],
    ['tumble','Merdivenden yuvarlanma',[[9,'Denge kaybı'],[31,'Dönüş'],[49,'Basamaklar'],[72,'Toparlanma']]],
    ['lantern','Parmaklar ve fener',[[15,'Uzan'],[24,'Kavra'],[46,'Kaldır'],[80,'Bırak']]],
    ['storm','Yağmur, su, ateş ve duman',[[11,'Yağmur'],[28,'İlk sıçrama'],[53,'Duman'],[66,'İkinci sıçrama']]],
    ['exchange','Bakış ve konuşma',[[12,'İlk söz'],[35,'Dinleme'],[56,'Yanıt'],[103,'Son söz']]]
  ].map(([n,title,marks])=>[n,title,StickDrama.frames[n],marks]);
  function box(x,y,w,h,col,r=0){rrect(c,x,y,w,h,r);fillStroke(c,col,0)}
  function dot(x,y,r,col){circle(c,x,y,r);fillStroke(c,col,0)}
  function poly(pts,col){path(c,pts);fillStroke(c,col,0)}
  function sky(cx,t,floor,i){
    const shift=cx*.14;
    const top=i===7?'#112442':'#252752',edge=i===7?'#669cac':'#eda986';
    const g=c.createLinearGradient(0,0,0,1310);
    g.addColorStop(0,top);g.addColorStop(.51,'#5c6392');g.addColorStop(1,edge);
    box(0,0,1080,1920,g);
    const rand=rng(214);
    for(let j=0;j<103;j++)dot(rand()*1330-shift,rand()*816,rand()*3,'#fff4c888');
    const x=896-shift*.5;
    for(let j=4;j>=1;j--)dot(x,254,112+j*32,'#ffefbd0c');
    dot(x,254,114,'#fff2c4');
    for(let j=0;j<9;j++){
      const xx=rand()*1380-173+t*11-shift*.3,y=135+rand()*508;
      box(xx,y,285,11,'#e5def345',6);box(xx+104,y-21,207,8,'#fceae03f',5);
    }
    for(let k=0;k<3;k++)for(let j=-1;j<8;j++){
      const a=j*316-shift*(k+.4),y=548+164*k+rand()*235;
      poly([[a-369,1352],[a-136,y+109],[a,y],[a+113,y+83],[a+411,1352]],
        ['#827698','#74638b','#63597a'][k]);
    }
    for(const xx of [128-shift,1111-shift,1550-shift]){
      box(xx-51,799,102,567,'#242642');
      for(let j=0;j<4;j++){
        const y=801-99*j,w=161-j*23;
        poly([[xx-w,y],[xx-w*.57,y-10],[xx,y-75],[xx+w*.58,y-10],[xx+w,y],[xx+w*.8,y+16],[xx-w*.8,y+16]],'#232644');
        box(xx-w*.36,y+15,w*.72,79,'#30304c');
        for(let k=-1;k<=1;k++)box(xx+k*22-5,y+29,10,33,k?'#fdb85c':'#ec8755',4);
      }
      line(c,xx,510,xx,356,7,'#252744');dot(xx,376,10,'#252744');
    }
    box(0,1175,1080,745,'#4a526d');
    if(i===5||i===7)return;
    for(let j=-2;j<13;j++){
      const x=265*j-cx*.69;
      box(x-16,floor-217,32,236,'#412f46',5);
      box(x-23,floor-235,46,27,'#b2584c',6);
      box(x-21,floor-199,42,12,'#e78855',5);
    }
    for(const y of [floor-155,floor-92]){
      box(0,y,1080,26,'#563049');box(0,y,1080,6,'#e58058');
    }
    box(0,floor-20,1080,2100-floor,'#77849a');
    for(let j=0;j<11;j++){
      const y=floor-13+j*83;
      box(0,y,1080,7,'#2a304c');box(0,y+7,1080,4,'#a99bad');
      for(let k=-1;k<10;k++){
        const x=k*417+(j%2)*207-cx*.95;
        box(x,y+5,7,82,'#2b2e48');box(x+121,y+29,152,5,'#94a3b8',3);
        dot(x+27,y+38,6,'#292c4a');
      }
    }
    for(let j=0;j<17;j++){
      const xx=rand()*1200-60+31*Math.sin(t+j),y=rand()*1330-t*(29+rand()*23);
      dot(xx,y,rand()*4,'#ffbd69a8');
    }
  }
  function draw(i,t,fixed,physics={},debug=false){
    const [sequence]=clips[i],v=StickDrama.param(sequence,physics);
    const o={sequence,physics,x:0,y:0,s:1000,t,shadow:false,hat:'none',belt:false,vest:false,wardrobe:false,
      cols:['#ee5330','#ffbf54']};
    const cam=fixed?{cx:[600,-226,446,298,242,1205,90,0,357][i],
      z:[.874,.917,.9,.922,.897,Math.min(.61,975/(1000+6*v)),.943,.78,.936][i]}:StickCamera.follow(o);
    const {cx,z}=cam;
    const floor=fixed?(i===5?1030-6*v*z:i===7?895:965):960-cam.cy*z;
    if(fixed){
      box(0,0,1920,1080,i===7?'#263855':'#fff9ee');
      if(i!==5&&i!==7){box(0,floor,1920,200,'#edddcb');box(0,floor,1920,6,'#afa096')}
    }else sky(cx,t,floor,i);
    c.save();c.translate((fixed?960:540)-cx*z,floor);c.scale(z,z);
    const result=StickStage.draw(c,o,{drawActor:drawDirectedStick,debug});
    c.restore();return result;
  }
  let total=0;
  const spans=clips.map(([, ,n])=>{const a=total;total+=n;return [a/30,total/30]});
  window.MoonProof={draw,clips};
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
