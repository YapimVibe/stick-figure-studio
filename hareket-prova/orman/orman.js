(() => {
  'use strict';
  const c=document.querySelector('#c').getContext('2d');
  const {sin,cos,PI}=Math;
  const ink='#202333', gold='#ffce5c';
  const clips=['trip','jump'],frames=[132,66];
  const step=(f,a,b)=>{const u=clamp((f-a)/(b-a));return u*u*(3-2*u)};
  function at(x,y,r,fn){c.save();c.translate(x,y);c.rotate(r);fn();c.restore()}
  function grad(y,h,...colors) {
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  function shape(points,fill,sw=0,col=ink){path(c,points);fillStroke(c,fill,sw,col)}
  function oval(x,y,rx,ry,color,sw=0){ellipse(c,x,y,rx,ry);fillStroke(c,color,sw,ink)}
  function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function leaf(x,y,size,r,col){
    at(x,y,r,()=>{
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-.45*size,-.41*size,0,-size);
      c.quadraticCurveTo(.42*size,-.46*size,0,0);c.fillStyle=col;c.fill();
    });
  }
  function fern(x,y,s,color) {
    for(let i=-3;i<4;i++) leaf(x,y,s*(.68+.28*cos(3*i)),.406*i,color);
  }
  function fir(x,y,h,w,color,r) {
    c.fillStyle=color;c.beginPath();c.moveTo(x,y-h);
    for(const side of [1,-1]){
      c.moveTo(x,y-h);
      for(let i=1;i<=7;i++){
        const dy=y-h+i*h/7,b=w*(i+1)/8;
        c.lineTo(x+side*b,dy);c.lineTo(x+side*b*.45,dy-h*(.02+r()*.07));
      }
      c.lineTo(x,y);c.closePath();
    }
    c.fill();
  }
  function forest(cx,z,ground,t,alarm) {
    const rnd=rng(146);
    box(0,0,1080,1920,grad(0,ground,'#347d8c','#93d2bb','#ffebb1','#96c898'));
    const sun=726-.032*cx;
    oval(sun,465,345,345,'#fff4a532');oval(sun,465,228,228,'#fff3bb46');oval(sun,465,149,149,'#fff8cc');
    for(let layer=0;layer<3;layer++){
      const rate=[.08,.18,.33][layer],y=ground-270+layer*75;
      const col=['#87b9a2','#568f86','#316b6a'][layer];
      box(0,y-9,1080,1920-y+40,col);
      for(let i=-9;i<18;i++){
        const x=i*147-cx*rate+90*rnd(),h=320+rnd()*442;
        fir(x,y,h,110+rnd()*157,col,rnd);
      }
      box(0,y-395,1080,405,grad(y-395,410,'#fffcce00','#ffe7a05e'));
    }
    for(let i=-6;i<7;i++){
      const x=i*431+101-cx*.55,y=ground-134;
      const w=rnd()*70+56;
      shape([[x-w,-55],[x+w*.3,-55],[x+w,y-45],[x+w*2,y],[x-w*1.5,y],[x-w*.5,y-113]],'#1e5559');
      shape([[x-w,-55],[x-w*.55,-55],[x-w*.17,y-169],[x-w*.68,y]],'#103f4a');
      shape([[x-w*.08,107],[x+213,14],[x+145,82],[x,175]],'#1e5559');
      for(let j=0;j<8;j++){
        let h=rnd()*905;
        line(c,x+rnd()*w*.4,h,x+rnd()*w*.35,h+36+rnd()*91,8,'#184951');
      }
    }
    for(const dx of [-240,-110,127,310]){
      const x=sun+dx;
      shape([[x,0],[x+66,0],[x-544,ground],[x-837,ground]],grad(0,ground,'#ffffd302','#fff4b72f','#fcf8c007'));
    }
    for(let i=-2;i<13;i++) {
      const x=123*i;
      oval(x,-62,161,131+rnd()*97,'#14404b');
      for(let j=0;j<7;j++)leaf(x+60,-38,140+rnd()*114,PI+(rnd()-.5)*1.5,'#14404b');
    }
    for(let i=0;i<42;i++){
      const x=rnd()*1600-250-cx*.11+8*sin(t+i),y=200+rnd()*960-18*t;
      oval(x,y,3,3,'#fff5acb9');
    }
    for(let i=-10;i<19;i++){
      const x=i*141-cx*.75, bottom=ground-17;
      oval(x,bottom,142,109+rnd()*108,'#15484b');
      fern(x,bottom-12,174+rnd()*221,'#205c58');
      fern(x+51,bottom,116+rnd()*153,'#448467');
    }
    box(0,ground-630,1080,630,grad(ground-630,630,'#e3e99900','#e9f8b566','#dcefa698','#f7da8fcb'));
    if(alarm!=null){
      const x=540+(-94-cx)*z;
      oval(x,ground-113,114,110,'#285d50');
      oval(x,ground-208,117,102,'#214c46');
      fern(x-70,ground-197,143,'#214c46');
      if(alarm>0)for(const side of [-1,1]) {
        oval(x+side*35,ground-226,20,15*alarm,'#ffc543');
        oval(x+side*35+4,ground-226,5,13*alarm,ink);
      }
      fern(x-42,ground-15,196,'#478472');fern(x+70,ground-9,201,'#347468');
    }
  }
  function terrain(rock,fixed,outline){
    const r=rng(77);
    box(-4500,0,9100,1520,fixed?'#dae7e1':grad(0,565,'#e9ba76','#a37150','#174747'));
    box(-4500,0,9100,12,fixed?'#58847c':'#ffe0a0');
    for(let i=-25;i<26;i++){
      const x=130*i;
      if(fixed){
        box(x,0,3,22,'#58847c');continue;
      }
      oval(x,36+r()*191,12+r()*41,4+r()*7,'#75433c54');
      oval(x-28,119+r()*111,18,6,'#ffd78596');
      leaf(x+30,55+r()*133,41,r()*3,'#b26338');
      fern(x,410+r()*102,191+r()*122,'#1d5047');
      fern(x+46,506,170+r()*106,'#143b3c');
      fern(x-57,695,234+r()*199,'#102f38');
    }
    const [x,y]=rock;
    oval(x+30,4,53,7,'#482e3152');
    shape(outline,'#554b52');
    shape([[x+5,y+5],[x+28,y-5],[x+48,y+9],[x+32,-16],[x+6,-23]],'#918378');
    shape([[x,y],[x+28,y-10],[x+45,y+4],[x+33,y+6],[x+14,y+1]],'#c9ad86');
  }
  function band(f,trip) {
    // Two trailing ribbons driven by the run and delayed recoil at impact.
    const drag=trip?1-step(f,43,59):step(f,6,16)-step(f,32,49);
    const recoil=trip?step(f,47,53)-step(f,53,64):step(f,31,36)-step(f,36,44);
    const turn=trip?step(f,104,114):0;
    return (ctx,x,y)=>at(x,y,0,()=>{
      c.scale(.001,.001);
      for(let j=0;j<2;j++){
        const a=-.98+.84*drag+.14*sin(.465*f-j)*drag+.45*recoil-.23*j-.16*turn;
        at(-139,-98,a,()=>{
          const len=111-j*26;
          shape([[0,-11],[-len*.58,-20],[-len,-11],[-len+19,2],[-len,18],[-52,11],[-5,15]],j?'#d4422e':'#fa6344',8);
        });
      }
      oval(-140,-106,28,25,'#f6503a',8);
      c.beginPath();c.moveTo(-158,-110);c.quadraticCurveTo(0,-122,158,-110);
      c.lineTo(112,-155);c.quadraticCurveTo(0,-169,-113,-155);c.closePath();fillStroke(c,'#f55239',9,ink);
      line(c,-83,-139,28,-143,6,'#ffab74');
    });
  }
  function play(i,t,fixed) {
    const f=t*30,trip=i===0;
    const o={x:0,y:0,s:1000,t,sequence:clips[i],hat:'none',belt:false,shadow:false,
      wardrobe:false,vest:false,headwear:band(f,trip),cols:['#e49732','#fff1bc']};
    const m=StickSequence.pose(o);
    const start=trip?1443:0;
    const focus=trip?f<=36?m.x+120:start+120+559*(1-(1-clamp((f-36)/19))**1.42)
      -200*step(f,58,87)-246*step(f,102,124):198+311*step(f,9,39);
    const cx=fixed?(trip?1225:310):focus;
    const z=fixed?(trip?.625:.78):trip?.951-.115*step(f,26,47)+.25*step(f,64,108):.917;
    const ground=fixed?895:trip?1450-231*step(f,35,54)+128*step(f,60,92):1465;
    if(fixed)box(0,0,1920,1080,'#f2f4e9');
    else forest(cx-start,z,ground,t,trip&&f>=78?step(f,107,111):null);
    c.save();c.translate((fixed?960:540)-cx*z,ground);c.scale(z,z);
    terrain(m.rock,fixed,m.obstacle);
    const hip=m.world([0,-.3]);
    oval(hip[0],4,trip?185:160,15,'#392e3930');
    for(const l of [...Object.values(m.legs),...Object.values(m.arms)]){
      const [x,y]=m.world(l.end);
      c.save();c.globalAlpha=clamp(1+(y+22)/135);
      oval(x,3,48,7,'#49343870');c.restore();
    }
    drawDirectedStick(c,o);
    if(!fixed&&trip)for(const hit of [36,49]){
      const u=(f-hit)/10;
      if(u<0||u>1)continue;
      const [x,y]=hit===36?m.rock:[start+795,-4];
      c.save();c.globalAlpha=1-u;
      for(let j=0;j<6;j++){
        const a=j*1.73;
        leaf(x+cos(a)*143*u,y-u*(1-u)*(202+j*35),22,a+u*6,j%2?'#c57239':gold);
      }
      c.restore();
    }
    c.restore();
  }
  window.ForestProof={draw:play,frames};
  if(document.body.dataset.mode!=='player'){
    window.TOTAL_FRAMES=frames[0]+frames[1];
    window.SHOT_SPANS=[[0,frames[0]/30],[frames[0]/30,TOTAL_FRAMES/30]];
    window.renderFrame=f=>play(+(f>=frames[0]),(f<frames[0]?f:f-frames[0])/30,document.body.dataset.mode==='sabit');
    window.grab=q=>c.canvas.toDataURL('image/jpeg',q);
    renderFrame(0);
  }
})();
