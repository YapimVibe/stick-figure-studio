(()=>{
  const c=document.getElementById('c').getContext('2d');
  const clips=[
    ['rush','Yürü, koş ve düş',[[12,'Yürüyüş'],[33,'Koşu'],[50,'Darbe'],[74,'Yere iniş']]],
    ['gate','Kapıyı aç',[[11,'Kavra'],[18,'Kolu indir'],[32,'İt'],[54,'Bırak']]],
    ['chair','Yaylı sandalye',[[10,'Eğil'],[28,'Otur'],[34,'Yaylan'],[77,'Kalk']]],
    ['board','Araca bin',[[21,'Kapı'],[38,'Basamak'],[70,'Direksiyon'],[97,'Kapanış']]],
    ['drop','Cam, ahşap ve metal',[[12,'Bırak'],[30,'Çarpışma'],[42,'Sekme'],[82,'Sonuç']]],
    ['sail','Kumaş ve halat',[[0,'Durgun'],[18,'Rüzgâr'],[47,'Dönüş'],[86,'Dalga']]],
    ['crowd','İskele kalabalığı',[[4,'Giriş'],[28,'Karşılaşma'],[52,'Geçiş'],[93,'Çıkış']]]
  ].map(([n,title,marks])=>[n,title,StickHarbor.frames[n],marks]);
  const ramp=(t,a,b)=>{const v=clamp((t-a)/(b-a));return v*v*(3-2*v)};
  function rect(x,y,w,h,col,r=0){rrect(c,x,y,w,h,r);fillStroke(c,col,0)}
  function oval(x,y,w,h,col){ellipse(c,x,y,w,h);fillStroke(c,col,0)}
  function poly(pts,col){path(c,pts);fillStroke(c,col,0)}
  function grad(y,z,...cols){
    const g=c.createLinearGradient(0,y,0,z);cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g;
  }
  function pier(cx,t,floor,i){
    const dx=cx*.117,water=868;
    rect(0,0,1080,1920,grad(0,water,'#487caf','#86cad4','#ffe4aa','#ffa375'));
    const sun=878-dx*.23;
    oval(sun,333,154,154,'#ffe9ae44');oval(sun,333,111,111,'#fff5c9');
    const rand=rng(207);
    for(let j=0;j<6;j++){
      const x=rand()*1220-dx*.31+t*8,y=190+rand()*350;
      rect(x-164,y,237,17,'#fff3d1b3',10);rect(x-6,y-18,169,12,'#fff3d1b3',8);
    }
    for(let l=0;l<2;l++)for(let m=-1;m<6;m++){
      const x=m*278-dx*(l+1)*.56,y=600+102*l+rand()*113;
      poly([[x-266,870],[x-122,y+77],[x-12,y+24],[x+47,y],[x+212,y+122],[x+421,876]],l?'#65879a':'#a69bad');
    }
    rect(0,water,1080,700,grad(water,floor,'#4da3af','#83cfbf','#c4ecce'));
    for(let j=0;j<93;j++){
      const x=rand()*1300-143+13*Math.sin(j+t*2.85),y=water+rand()*462;
      rect(x,y,rand()*114,5+rand()*5,Math.abs(x-sun)<111?'#ffdd94':'#fffee976',6);
    }
    for(let k=0;k<3;k++){
      const x=93+k*486-dx*.55-t*9,y=936+30*k+4*Math.sin(t*3+k);
      poly([[x-79,y],[x+76,y],[x+44,y+28],[x-45,y+28]],'#435974');
      poly([[x-4,y-126],[x-4,y-8],[x-64,y-8]],'#fff5db');
      poly([[x+3,y-109],[x+3,y-9],[x+56,y-9]],'#f58259');
    }
    const edge=floor-(i===6?356:50);
    for(let j=-4;j<12;j++){
      const x=367*j-cx*.64;
      rect(x,edge-138,42,151,'#764a49',6);rect(x-4,edge-143,50,21,'#e3ad74',5);
    }
    rect(0,edge-105,1080,16,'#77484a');rect(0,edge-106,1080,5,'#e7b983');
    rect(0,edge,1080,1920-edge,grad(edge,1920,'#dfa06e','#ffdaa1','#b67057'));
    for(let j=0;j<13;j++){
      const y=edge+3+j*69;
      rect(0,y,1080,5,'#894b47');rect(0,y+6,1080,6,'#ffd497');
      for(let k=-1;k<6;k++){
        const x=k*540+j%2*270-cx*.88;
        rect(x,y+3,5,68,'#945446');oval(x+18,y+26,5,5,'#774246');
        rect(x+65,y+29,137,5,'#9c524430',4);
      }
    }
  }
  function draw(i,t,fixed,physics={},debug=false){
    const [sequence]=clips[i];
    const o={sequence,physics,x:0,y:0,s:1000,t,shadow:false,hat:'none',belt:false,wardrobe:false,vest:false,
      cols:['#e73b31','#ffb347']};
    const rush=i===0&&StickSequence.pose(o);
    const z=fixed?[.75,.86,.91,.83,.94,.865,.89][i]:
      [1.12-.26*ramp(t,1.22,1.76),1.02,1.25,.69,.78,.856,.87][i];
    const cx=fixed?[982,180,-118,197,0,0,0][i]:
      [rush.x+109-207*ramp(t,1.65,2.35),200,-124,185,-80,50,0][i];
    const floor=fixed?969:[1460-251*ramp(t,1.93,2.51),1460,1514,1315,1341,1451,1493][i];
    if(fixed){
      rect(0,0,1920,1080,'#fffaed');rect(0,floor,1920,150,'#f5e4c1');rect(0,floor,1920,5,'#c19b79');
    }else pier(cx,t,floor,i);
    c.save();c.translate((fixed?960:540)-cx*z,floor);c.scale(z,z);
    const result=drawHarbor(c,o,{drawActor:drawDirectedStick,debug});
    c.restore();return result;
  }
  let total=0;
  const spans=clips.map(([, ,n])=>{const a=total;total+=n;return [a/30,total/30]});
  window.PierProof={draw,clips};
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
