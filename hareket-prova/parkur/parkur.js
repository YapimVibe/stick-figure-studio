(()=>{
  'use strict';
  const c=document.getElementById('c').getContext('2d');
  const {sin,cos,PI}=Math;
  const clips=[
    ['kick','Tekme ve savrulma',86,[[9,'Yüklenme'],[16,'Diz çekişi'],[22,'Temas'],[40,'Yere basış']]],
    ['knockback','Savrulma ve iniş',86,[[22,'Darbe'],[31,'Havada'],[45,'İlk iniş'],[67,'Toparlanma']]],
    ['crawl','Yerde sürünme',98,[[9,'İlk çekiş'],[26,'El değişimi'],[59,'Yukarı bakış'],[87,'İlerleme']]],
    ['stairs','Merdiven çıkma',120,[[15,'Basamak geçişi'],[25,'Topuk'],[48,'Yükselme'],[112,'Denge']]],
    ['turn','Koşuda yön değiştirme',92,[[27,'Bakış'],[34,'Frenleme'],[44,'Dönüş'],[62,'Hızlanma']]]
  ];
  const ink='#27232a',sun='#fff5c2',gold='#f6b454',red='#bf4333',dark='#673937';
  function box(x,y,w,h,col,r=0,l=0){rrect(c,x,y,w,h,r);fillStroke(c,col,l,ink)}
  function dot(x,y,w,h,col,l=0){ellipse(c,x,y,w,h);fillStroke(c,col,l,ink)}
  function poly(pts,col,l=0){path(c,pts);fillStroke(c,col,l,ink)}
  function grad(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  function at(x,y,s,r,fn){c.save();c.translate(x,y);c.scale(s,s);c.rotate(r);fn();c.restore()}
  function lantern(x,y,r){
    at(x,y,1,r,()=>{
      line(c,0,0,0,135,7,dark);line(c,0,145,0,263,14,red);
      box(-34,104,68,133,ink,8);dot(0,171,61,58,'#c84333',6);
      for(const a of [43,24])dot(0,171,a,57,a===43?'#f26732':'#ff9b3d',3);
      for(const j of [125,211])box(-44,j,88,7,gold,3);
      dot(-27,141,9,12,'#fff5cb98');
    });
  }
  function sky(cx,t){
    const rand=rng(587);
    box(0,0,1080,1920,grad(0,1320,'#85bcc4','#fdd8a0','#fff0ac','#ffa464'));
    const x=712-.026*cx;
    dot(x,534,240,240,'#fffab92e');dot(x,534,192,192,'#fff6b470');dot(x,534,158,158,sun);
    for(let i=0;i<19;i++)box(-290+rand()*1620-.04*cx+t*13,340+rand()*530,96+rand()*390,5+rand()*13,'#fff5d7b9',10);
    for(let j=0;j<3;j++){
      const p=[[-950,1800]];
      for(let i=-5;i<10;i++){
        const a=i*221-(.061+.061*j)*cx+41*j,h=530+j*172+rand()*210;
        p.push([a-37,h+81],[a,h],[a+22,h-9],[a+59,h+19],[a+127,h+178]);
      }
      p.push([2400,1800]);poly(p,['#acc0ad','#7da8a2','#547f80'][j]);
    }
    for(let i=-7;i<24;i++){
      const x=i*84-cx*.28,h=951+rand()*230;
      for(let j=0;j<4;j++){
        const w=27+19*j;
        poly([[x,h+j*41],[x-w,h+108+46*j],[x+w,h+108+46*j]],'#365e63');
      }
    }
    box(0,950,1080,590,grad(950,1350,'#ffeda600','#ffd5809c','#fce1ac'));
    for(const side of [-1,1]){
      const x=540+side*528-35*sin(cx*.001);
      box(x-46,68,92,1600,dark);
      box(x-34,71,52,1520,red);box(x-17,200,9,1450,'#eb6c36');
      for(const y of [313,1010])box(x-56,y,112,38,ink,5);
      line(c,x,389,x-side*182,186,52,ink);line(c,x,389,x-side*182,186,29,red);
      lantern(x-side*133,231,.092*sin(t*2+side));
    }
    box(0,63,1080,170,dark);box(0,159,1080,59,red);box(0,199,1080,12,'#f68837');
    box(0,0,1080,125,'#283642');
    for(let i=0;i<20;i++){box(i*60,0,44,112,'#405662',8);dot(i*60+22,118,23,16,'#577584',5)}
    box(463,105,154,195,ink,14);box(475,114,130,171,'#9a4333',9);
    dot(540,202,54,54,gold,6);
    poly([[496,222],[527,189],[537,197],[550,173],[583,222]],dark);
    for(let i=0;i<34;i++){
      const a=(rand()*1490+t*67-cx*.43+78*sin(i+t))%1490,y=240+(rand()*1170+t*(41+i))%1170;
      at(a,y,.54+rand()*.54,i+t*3,()=>poly([[0,-16],[9,2],[0,13],[-8,1]],i%2?'#ed8c36':'#b64632'));
    }
  }
  function floor(cx,fixed,sequence){
    const start=Math.floor(cx/160)-14;
    if(sequence==='stairs'){
      if(!fixed){
        for(let j=-5;j<=13;j+=2){
          const [x,y]=StickStunts.step(j);box(x,y-502,24,534,dark,4);box(x+4,y-502,9,509,red);
          dot(x+12,y-512,19,16,gold,5);
        }
        for(const y of [-462,-340])line(c,-850,y+349,1800,y-826,21,dark);
      }
      return;
    }
    if(!fixed){
      c.save();c.globalAlpha=.68;c.translate(0,-185);
      for(let i=start;i<start+30;i++){
        const x=i*160;
        box(x,-196,23,400,dark,3);box(x+3,-196,8,400,'#b2543e');
        if(i%3===0){box(x-14,-280,49,500,red,4,7);box(x-21,-278,63,33,ink,6);dot(x+10,-284,21,19,gold,4)}
      }
      for(const y of [-215,-91]){box(cx-2200,y,4400,34,dark);box(cx-2200,y,4400,9,'#d06737')}
      c.restore();
      box(cx-2200,-381,4400,381,grad(-381,0,'#ffdc9200','#ffe2a7','#ffcb82'));
      box(cx-2200,-22,4400,24,'#f5b265');
    }
    box(cx-2200,0,4400,1910,fixed?'#c0d0c9':grad(0,488,'#f2c177','#c27c44','#995138'));
    box(cx-2200,0,4400,7,fixed?'#5a7974':sun);
    for(let i=start;i<start+30;i++){
      const x=i*160;box(x,7,4,fixed?27:438,fixed?'#628481':'#8b4a3085');
      if(!fixed){
        for(let j=0;j<5;j++)dot(x+78+29*sin(j+i),44+63*j,28+17*cos(i+j*2),3,'#93462f44');
        box(x+11,398,141,24,'#f6aa55',7);dot(x+83,444,56,45,dark);
      }
    }
    if(!fixed){
      box(cx-2200,456,4400,850,'#472e32');box(cx-2200,468,4400,15,red);
      box(cx-2200,541,4400,750,'#262e37');
    }
  }
  function headwear(other,f,t,dir){
    return (ctx,x,y)=>at(x,y,.001,0,()=>{
      const col=other?'#157d87':'#d54529';
      c.save();c.scale(dir,1);
      at(-137,-94,1,-.39+.2*sin(t*8),()=>{
        poly([[0,0],[-68,-20],[-103,-6],[-84,6],[-109,28],[-53,22]],col,7);
      });
      dot(-150,-82,27,28,col,9);
      c.restore();
      c.beginPath();c.moveTo(-173,-69);c.quadraticCurveTo(0,-126,173,-69);
      c.lineTo(139,-128);c.quadraticCurveTo(0,-179,-139,-128);c.closePath();
      fillStroke(c,col,9,ink);
      line(c,-122,-119,-29,-135,6,'#ffeeb974');
      dot(61,-116,22,22,other?'#c7ffe3':'#ffda70',6);
    });
  }
  function draw(i,t,fixed){
    const [sequence]=clips[i],f=t*30;
    const ease=(a,b)=>{let v=clamp((f-a)/(b-a));return v*v*(3-2*v)};
    const o={sequence,x:0,y:0,t,s:1000};
    const m=StickSequence.pose(o);
    const retreat=ease(19,40);
    const cx=fixed?[529,-343,429,316,-553][i]:
      [236+350*retreat,16-514*retreat,m.x+161,m.x+87,m.x+108-216*ease(26,51)][i];
    const z=fixed?[.815,.842,.93,.688,.842][i]:
      [.796-.308*retreat,.997-.21*retreat,.914,1.004,1.014][i];
    const ground=fixed?[934,962,844,985,960][i]:
      [1375-121*retreat,1436-108*retreat,1265,1400+z*59*(m.props.stairs?.q??0),1437][i];
    if(fixed)box(0,0,1920,1080,'#fdf6e7');else sky(cx,t);
    c.save();c.translate((fixed?960:540)-cx*z,ground);c.scale(z,z);
    floor(cx,fixed,sequence);
    if(sequence!=='stairs'){
      dot(m.x,6,sequence==='crawl'?344:163,19,'#38223542');
      if(sequence==='kick'){
        const second=StickSequence.pose({...o,sequence:'knockback',x:StickStunts.gap,flip:-1});
        dot(second.x,7,177,17,'#36223843');
      }
    }
    function suit(other){
      return {wardrobe:false,shadow:false,vest:false,belt:true,headwear:headwear(other,f,t,i===4?cos(PI*ease(32,47)):1),
        cols:other?['#188188','#bcece1']:['#f88837','#fff4c9']};
    }
    const actors=StickStunts.draw(c,{...o,...suit(i===1)},{drawActor:drawDirectedStick,
      companion:suit(true),terrain:fixed?{top:'#668883',front:'#bdcec7',edge:'#7a9694'}:true});
    if(!fixed&&i===0&&f>=22&&f<28){
      const a=(f-22)/6;
      c.globalAlpha=1-a;
      for(const side of [-1,1])for(let j=0;j<3;j++){
        const x=311-35*j,y=-416+side*(71+68*a-13*j);
        line(c,x,y,x-j*34*(1-a),y+side*68*(1-a),14,j===1?'#ffab38':'#fff7b7');
      }
    }
    c.restore();
    return actors;
  }
  const order=[0,2,3,4];let total=0;
  const spans=order.map(i=>{const a=total;total+=clips[i][2];return [a/30,total/30]});
  window.ParkProof={clips,draw};
  if(document.body.dataset.mode!=='player'){
    window.TOTAL_FRAMES=total;window.SHOT_SPANS=spans;
    window.renderFrame=f=>{
      const n=spans.findLastIndex(([a])=>Math.round(a*30)<=f);
      draw(order[n],(f-Math.round(spans[n][0]*30))/30,document.body.dataset.mode==='sabit');
    };
    window.grab=q=>c.canvas.toDataURL('image/jpeg',q);renderFrame(0);
  }
})();
