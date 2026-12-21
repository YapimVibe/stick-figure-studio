(()=>{
  const c=document.getElementById('c').getContext('2d');
  const clips=[
    ['domino','Domino zinciri',[[9,'Hazırlık'],[19,'İlk temas'],[49,'Zincir'],[109,'Sonuç']]],
    ['pendulum','Sarkaç ve kule',[[18,'Bırakma'],[37,'Salınım'],[49,'Çarpışma'],[99,'Dönüş']]],
    ['porcelain','Seramik testi',[[24,'Bırakma'],[36,'Düşüş'],[42,'Çarpışma'],[76,'Sonuç']]],
    ['lever','Kaldıraç',[[20,'Bırakma'],[35,'Çarpışma'],[51,'Yükseliş'],[98,'Denge']]]
  ].map(([n,title,marks])=>[n,title,StickLab.frames[n],marks]);
  const ramp=(t,a,b)=>{const v=clamp((t-a)/(b-a));return v*v*(3-2*v)};
  function rect(x,y,w,h,col,r=0){rrect(c,x,y,w,h,r);fillStroke(c,col,0)}
  function oval(x,y,w,h,col){ellipse(c,x,y,w,h);fillStroke(c,col,0)}
  function poly(pts,col){path(c,pts);fillStroke(c,col,0)}
  function gradient(a,b,...cols){
    const g=c.createLinearGradient(0,a,0,b);cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g;
  }
  function studio(cx,t,floor){
    const shift=cx*.12;
    rect(0,0,1080,1920,gradient(0,1120,'#539fb3','#b5e3dc','#fff3d3','#ffc780'));
    const sun=857-shift*.5;
    for(let k=2;k>=0;k--)oval(sun,328,112+k*41,112+k*41,k?'#fff9da45':'#fff9da');
    for(const [x,y,z] of [[86,365,1],[420,522,.65],[1049,644,.83]]){
      const u=x-shift+t*7;
      for(const [a,b,r] of [[-92,21,54],[-22,0,76],[64,26,46]])oval(u+a*z,y+b*z,r*z,r*z*.75,'#fffae7');
      rect(u-172*z,y+22*z,323*z,26*z,'#fffae7',14*z);
    }
    for(let k=0;k<2;k++){
      const rand=rng(189+k);
      for(let j=-2;j<7;j++){
        const x=j*310-shift*(k+1),y=680+k*157+rand()*185;
        poly([[x-400,1300],[x,y],[x+470,1300]],k?'#a1c5be':'#c1d5c6');
        if(!k)poly([[x-59,y+(1300-y)*.1475],[x,y],[x+70,y+(1300-y)*.149],[x+18,y+60],[x,y+78],[x-20,y+60]],'#f9f7de');
      }
    }
    rect(0,1110,1080,810,'#a0bba4');
    for(let i=-1;i<4;i++){
      const x=i*580+44-shift*2;
      rect(x,0,27,1312,'#688d88');rect(x+4,0,6,1312,'#d6dcb7');
      for(const s of [-1,1])line(c,x+14,306,x+14+s*147,155,19,'#688d88');
    }
    rect(0,125,1080,37,'#476d71');rect(0,162,1080,8,'#f6dfac');
    rect(0,1135,1080,200,'#698f85');rect(0,1141,1080,24,'#ffd697');
    rect(0,1169,1080,floor-1169,gradient(1169,floor,'#a57759','#c69a6d'));
    for(let j=-1;j<9;j++)rect(146*j-shift*2,1170,6,floor-1170,'#88574269');
    rect(0,floor-66,1080,66,'#815746');
    rect(0,floor-50,1080,12,'#daa66e');
    rect(0,floor-20,1080,2000-floor,gradient(floor,1920,'#f3c482','#ffdfaa','#c9875d'));
    const rand=rng(11);
    for(let j=0;j<6;j++){
      const y=floor+53+101*j;
      rect(0,y,1080,4,'#c48656');rect(0,y+4,1080,5,'#fff0c9');
      for(let k=-2;k<6;k++){
        const x=k*490+j%2*245-cx*.63;
        rect(x,y-95,5,95,'#c48656');
        for(let l=0;l<4;l++)rect(x+20+rand()*280,y-15-rand()*67,rand()*136,6,'#b671492d',4);
      }
    }
  }
  function draw(i,t,fixed,physics={},debug=false){
    const [sequence]=clips[i],take=StickLab.take(sequence,physics);
    const o={sequence,physics,x:0,y:0,t,s:1000,shadow:false,hat:'none',belt:false,
      wardrobe:false,vest:false,cols:['#e95732','#ffbc53']};
    const m=StickSequence.pose(o);
    const right=[514+6*take.value,2110,1410,910][i];
    const left=[-285,-280,-470,-470][i];
    const wide=[ramp(t,.47,2.46),ramp(t,.72,2.42),ramp(t,.86,2.21),ramp(t,.59,1.53)][i];
    const start=[188,158,120,294][i],end=[right*.5-103,805,426,223][i];

    const z=fixed?Math.min(.94,1820/(right-left)):[1.15,1.02,1.22,.89][i]*(1-wide)+wide*1015/(right-left);
    const cx=fixed?(right+left)*.5:i===2?510/z-301-175*ramp(t,.83,1.64):start+wide*(end-start);
    const floor=fixed?961:1480-150*wide;
    if(fixed){
      rect(0,0,1920,1080,'#fffaed');rect(0,floor,1920,150,'#f5e4c1');
      rect(0,floor,1920,5,'#c19b79');
    }else studio(cx,t,floor);
    c.save();c.translate((fixed?960:540)-cx*z,floor);c.scale(z,z);
    oval(m.x,5,172,17,'#4d22383b');
    const result=drawContact(c,o,{drawActor:drawDirectedStick,debug});
    c.restore();return result;
  }
  let total=0;
  const spans=clips.map(([, ,n])=>{const a=total;total+=n;return [a/30,total/30]});
  window.ContactProof={draw,clips};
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
