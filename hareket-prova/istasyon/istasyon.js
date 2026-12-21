// All locations include their own timeline. The stage camera never alters the
// motion clock. The same drawing function renders the review player and MP4.
(() => {
  'use strict';
  const c=document.getElementById('c').getContext('2d');
  const {sin,cos,PI}=Math;
  const clips=[
    ['sit','Oturup kalkma',100,[[5,'Geri bakış'],[28,'Oturma'],[67,'Öne yüklenme'],[86,'Kalkış']]],
    ['squat','Çömelip anahtarı alma',86,[[9,'Fark etme'],[29,'Kavrama'],[43,'Kaldırma'],[72,'İnceleme']]],
    ['tired','Yorgun yürüyüş',81,[[0,'Topuk'],[16,'Yük devri'],[26,'Karşı adım'],[38,'Göz kırpma']]],
    ['limp','Aksayarak yürüme',85,[[0,'İlk temas'],[5,'Sızlama'],[15,'Yük devri'],[47,'İkinci adım']]],
    ['panic','Panikle koşma',60,[[5,'Koşu'],[13,'Bakış'],[22,'Baş dönüşü'],[42,'İleri bakış']]],
    ['carry','Sandığı taşıma',132,[[21,'Kavrama'],[45,'Kaldırma'],[73,'İkinci adım'],[104,'Yere koyma']]],
    ['cart','İtme ve çekme',108,[[14,'İtiş'],[49,'Duruş'],[64,'Çekiş'],[99,'Toparlanma']]],
    ['assist','Kalkmasına yardım etme',80,[[10,'Uzanma'],[21,'El teması'],[41,'Kaldırma'],[65,'Bırakma']]],
    ['greet','Tokalaşma ve sarılma',102,[[16,'Tokalaşma'],[42,'Yaklaşma'],[64,'Sarılma'],[93,'Ayrılma']]],
    ['talk','Konuşma ve el jestleri',90,[[12,'Vurgu'],[40,'Şüphe'],[64,'Açık avuç'],[85,'Dinleme']]]
  ];
  const ink='#232334',navy='#203b50',steel='#396070',cream='#fff3ca';
  function at(x,y,r,draw){c.save();c.translate(x,y);c.rotate(r);draw();c.restore()}
  function oval(x,y,w,h,col,lw=0){ellipse(c,x,y,w,h);fillStroke(c,col,lw,ink)}
  function box(x,y,w,h,col,r=0,lw=0){rrect(c,x,y,w,h,r);fillStroke(c,col,lw,ink)}
  function poly(points,col,w=0){path(c,points);fillStroke(c,col,w,ink)}
  function wash(y,h,...colors){const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
  function station(cx,t,ground){
    const rnd=rng(218);
    box(0,0,1080,1920,wash(0,ground,'#6c9cbb','#a6d6dd','#ffe4ad','#ffe4ad'));
    oval(789-cx*.037,462,172,172,'#fff5c748');oval(789-cx*.037,462,135,135,'#fff7c8');
    for(let i=0;i<6;i++){
      let x=104+239*i-cx*.05-5*t,y=353+110*(i%3);
      oval(x,y,163,17,'#fff5dc');oval(x-47,y-19,63,31,'#fff5dc');oval(x+13,y-35,49,43,'#fff5dc');
    }
    for(let n=0;n<2;n++)for(let i=-2;i<12;i++){
      const x=i*201-cx*(.085+.07*n),y=673+rnd()*152+144*n,h=ground-220;
      poly([[x-420,h],[x-92,y+48],[x,y],[x+116,y+113],[x+420,h]],n?'#729799':'#99b8b7');
    }
    box(0,ground-335,1080,340,wash(ground-335,279,'#7bbec0','#b6d6c7'));
    for(let i=0;i<85;i++)oval(rnd()*1580-cx*.19,ground-322+272*rnd(),10+rnd()*49,3,'#fff1c784');
    for(let i=-4;i<=16;i++) {
      let x=i*160-cx*.42,y=ground-154-rnd()*104;
      box(x-10,y,21,290,'#6c5360');
      for(let j=0;j<7;j++){
        let a=PI*2*j/7;
        oval(x+cos(a)*68,y+sin(a)*75,85,85,['#d48e5c','#edac55','#eb9a53','#e5bc6f'][i+4&3]);
      }
      oval(x,y,73,68,'#f4c66d');
    }
    box(-20,ground-280,1120,300,wash(ground-280,275,'#ffe69d00','#ffe1a5cc','#ffe2a8'));
    for(let i=-2;i<=5;i++){
      const x=109+i*966-.72*cx;
      box(x-44,46,88,ground,navy,6);box(x-24,120,26,ground,steel,5);
      box(x-61,ground-195,122,195,navy,6);box(x-54,ground-205,108,23,'#cc9353',3,6);
      for(const side of [-1,1]){
        line(c,x,422,x+side*267,116,58,navy);
        line(c,x,422,x+side*267,116,21,steel);
      }
      box(x-57,404,114,23,'#ecb867',4,6);
    }
    box(0,0,1080,174,navy);box(0,143,1080,21,'#eda856');
    for(let i=0;i<13;i++)box(i*100-55,18,80,98,steel,6);
    const x=815-(cx*.18%875);
    line(c,x,143,x,302,23,navy);oval(x,307,107,107,navy,9);oval(x,307,89,89,cream,7);
    for(let j=0;j<12;j++)at(x,307,j*PI/6,()=>line(c,0,-72,0,-60,7,ink));
    line(c,x,307,x-37,283,10,ink);line(c,x,307,x+46,272,7,ink);oval(x,307,9,9,'#de5737');
  }
  function platform(fixed) {
    box(-1700,0,7200,1150,fixed?'#d8e2e1':wash(0,570,'#f4cd8c','#d98557','#714246'));
    box(-1700,0,7200,9,fixed?'#507c79':'#fff0ba');
    const rnd=rng(864);
    for(let i=-10;i<34;i++) {
      const x=i*170;
      if(fixed){box(x,0,4,28,'#678785');continue}
      box(x,9,6,262,'#985a4645');
      for(let j=0;j<5;j++)oval(x+64+rnd()*34,26+rnd()*231,25+rnd()*32,3,'#ae653746');
      box(x+9,219,150,26,'#e8a54f',7);
      box(x+13,353,148,180,'#754240',3);
      box(x+21,359,136,32,'#aa674b',5);
    }
    if(!fixed){
      box(-1700,270,7200,80,'#3f3440');box(-1700,282,7200,19,'#ac7351');
      box(-1700,530,7200,590,navy);
    }
  }
  function cap(j,sequence,f){
    return (ctx,x,y)=>at(x,y,0,()=>{
      c.scale(.001,.001);
      const col=j?'#22887f':'#e7543e';
      const swing=(sequence==='panic'?1:.18)*sin(.65*f);
      at(-135,-84,-.49+swing*.17,()=>{
        poly([[0,-20],[-112,-34],[-88,-6],[-123,21],[-41,14],[4,4]],col,8);
      });
      oval(-146,-99,31,26,col,8);
      c.beginPath();c.moveTo(-158,-109);c.quadraticCurveTo(0,-124,158,-109);
      c.lineTo(114,-155);c.quadraticCurveTo(0,-167,-114,-155);c.closePath();fillStroke(c,col,9,ink);
      line(c,-72,-139,42,-141,7,'#ffffff76');
    });
  }
  function draw(i,t,fixed) {
    const [sequence,,n]=clips[i],f=t*30;
    const o={x:0,y:0,s:1000,sequence,t,hat:'none',belt:false,shadow:false,wardrobe:false,vest:false,
      cols:['#e69929','#fff5ce'],headwear:cap(0,sequence,f)};
    const m=StickSequence.pose(o),p=m.props;
    const center=[-63,65,m.x+79,m.x+70,m.x+104,176+m.x*.6,270+m.x*.85,179,266,52][i];
    const cx=fixed?[-63,65,249,286,1325,291,370,180,266,50][i]:center;
    const z=fixed?i===4?.57:.846:[1.117,1.08,1.036,1.05,.917,1.08,.941,.818,.93,1.32][i];
    const ground=fixed?932:i===9?1646:1450;
    if(fixed)box(0,0,1920,1080,'#f6f3e9');else station(cx,t,ground);
    c.save();c.translate((fixed?960:540)-cx*z,ground);c.scale(z,z);
    platform(fixed);
    for(const x of p.pair?[m.x,p.pair.gap]:[m.x])oval(x,6,175,17,'#80423d37');
    drawDailyStick(c,o,{drawActor:drawDirectedStick,companion:{
      headwear:cap(1,sequence,f),cols:['#208f97','#b7e7dd'],wardrobe:false,vest:false
    }});
    c.restore();
  }
  let total=0;
  const spans=clips.map(([, ,n])=>{const a=total;total+=n;return [a/30,total/30]});
  window.StationProof={draw,clips};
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
