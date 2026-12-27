// Rich comic faces. Every expression is one numeric vector, so any two can be
// blended at any time. Entries 0-11 are StickAct's original face; the rest
// default to zero, which keeps the older drawings untouched.
const StickExpressions=(()=>{
  'use strict';
  const {sin,cos,PI,max,min,abs,floor}=Math;
  const core=['rx','ry','pupil','up','angle','offset','w','drop','open','blush','skew','happy'];
  const extra=['bold','lid','lidLow','lidAngle','lidOne','shut','squeeze','teeth','tongue','wave','smirk','jaw',
    'well','stream','sob','sweat','lines','gloom','shine','vein','flush','sick','doze',
    'gazeX','gazeY','tremble','bounce','tilt','spiral','heart','sparkle',
    // Second set. bigOne makes the near eye larger (negative: the far one),
    // stare turns eyes and face to the camera.
    'bigOne','wink','twitch','stare','star','coin','cross','cat','curl','kiss','pout','bite','roar','loll','lick','drool',
    'puff','snot','rednose','boom','ice','qmark','bulb','dots','ghost','flame','halo','orbit','sigh','glint','chin'];
  const keys=[...core,...extra],at=Object.fromEntries(keys.map((k,i)=>[k,i]));
  const base={rx:42,ry:44,pupil:.48,up:4,angle:.02,offset:0,w:36,drop:-9,open:0,blush:.08,skew:0,happy:0,bold:1};
  const table={
    happy:    {ry:42,up:16,w:60,drop:-31,blush:.5,lidLow:.20,pupil:.56,jaw:9},
    laugh:    {up:25,happy:1,w:76,drop:-30,open:86,blush:.7,bounce:1,well:.75,tilt:-.07,jaw:9},
    surprised:{rx:48,ry:55,pupil:.30,up:35,angle:.10,w:19,drop:0,open:34,jaw:12},
    shock:    {rx:55,ry:62,pupil:.13,up:46,angle:.16,w:47,drop:0,open:98,jaw:20,gloom:.55,tremble:.35,blush:0},
    scared:   {rx:47,ry:52,pupil:.19,up:19,angle:.56,w:60,drop:11,open:44,teeth:1,wave:1,sweat:1,gloom:.85,tremble:1,blush:0,jaw:6},
    sly:      {ry:40,lid:.50,lidLow:.24,lidAngle:-.12,up:-9,angle:-.36,offset:13,w:55,drop:-20,smirk:1,gazeX:.55,blush:0,pupil:.46},
    shy:      {ry:41,up:9,angle:.46,w:21,drop:-9,wave:.55,blush:1,lines:1,gazeX:-.62,gazeY:.62,lid:.10,tilt:.13,pupil:.52},
    sleepy:   {ry:42,lid:.58,lidOne:.12,lidAngle:.06,up:-4,angle:.22,w:17,drop:0,open:17,doze:1,tilt:.16,gazeY:.55,blush:.1},
    crying:   {rx:45,ry:44,pupil:.62,shine:.8,up:13,angle:.62,w:45,drop:24,wave:.7,well:1,stream:1,blush:.45,jaw:6},
    sobbing:  {squeeze:1,up:3,angle:.55,w:72,drop:27,open:80,blush:.6,stream:1,sob:1,bounce:.7,tilt:-.08,jaw:2},
    furious:  {rx:44,ry:43,pupil:.27,lid:.36,lidAngle:-.46,up:-19,angle:-.66,w:60,drop:12,open:46,teeth:1,vein:1,flush:1,tremble:.55,blush:0,jaw:6},
    really:   {ry:42,lid:.47,lidOne:.13,up:3,angle:-.06,offset:27,w:33,drop:7,skew:12,smirk:-.35,gazeX:.12,blush:0,tilt:.09,pupil:.42},
    proud:    {shut:1,up:24,angle:.08,w:53,drop:-24,smirk:.45,blush:.45,tilt:-.17,sparkle:1},
    disgust:  {ry:39,lid:.40,lidLow:.34,lidAngle:-.10,up:-7,angle:-.27,offset:15,w:45,drop:22,open:25,tongue:1,sick:1,gazeX:-.7,tilt:-.10,blush:0,jaw:8,skew:-6},
    pleading: {rx:54,ry:57,pupil:.76,shine:1,up:27,angle:.66,w:17,drop:9,wave:.35,blush:.55,well:.55,gazeY:-.12,tilt:.09,jaw:8},
    blank:    {rx:43,ry:43,pupil:.17,up:0,angle:0,w:29,drop:0,blush:0},
    panic:    {rx:52,ry:58,pupil:.16,up:36,angle:.42,offset:7,w:66,drop:15,open:62,sweat:1,tremble:1,bounce:.25,flush:.25,wave:1,jaw:10,tongue:.0},
    smitten:  {heart:1,rx:46,ry:46,up:24,w:60,drop:-29,open:38,blush:1,bounce:.18,tilt:.08,jaw:17},
    dizzy:    {spiral:1,rx:47,ry:47,up:6,angle:.35,offset:7,w:40,drop:6,wave:1,sick:.35,sweat:.5,tilt:.14},
    thinking: {ry:43,lid:.17,up:6,angle:-.14,offset:19,w:20,drop:4,skew:19,gazeX:.62,gazeY:-.78,blush:0,tilt:-.08},
    evil:     {lid:.34,lidLow:.20,lidAngle:-.42,pupil:.24,up:-14,angle:-.58,w:70,drop:-26,open:40,teeth:1,gloom:.6,blush:0,tilt:.06,jaw:14},
    guilty:   {ry:42,up:11,angle:.50,w:44,drop:-6,open:18,teeth:1,sweat:.85,gazeX:.72,gazeY:.10,pupil:.36,lid:.08,blush:.25},
    worry:    {rx:46,ry:50,pupil:.34,up:22,angle:.48,offset:6,w:28,drop:8,open:16,wave:.45,sweat:.7,gloom:.35,gazeX:.42,gazeY:-.18,lid:.06,blush:.12,jaw:4,tremble:.22},
    disappointment:{ry:38,lid:.38,lidLow:.12,up:14,angle:.38,w:40,drop:16,open:0,gloom:.42,gazeY:.28,pupil:.58,blush:.08,tilt:.08,shine:.25},
    excitement:{rx:48,ry:52,pupil:.42,up:22,w:68,drop:-26,open:52,blush:.62,sparkle:1,bounce:.55,jaw:12,lidLow:.08},
    sideEye:  {ry:40,lid:.36,up:-3,angle:.02,offset:6,w:29,drop:6,skew:-10,gazeX:1,pupil:.44,blush:0,tilt:-.13},
    deadpan:  {rx:43,ry:42,lid:.45,up:-13,angle:0,pupil:.50,w:52,drop:0,stare:1,blush:0},
    fakeSmile:{rx:43,ry:45,pupil:.25,up:19,angle:-.05,w:76,drop:-27,open:40,teeth:1,glint:1,twitch:.35,stare:.7,blush:0,jaw:4},
    holdLaugh:{happy:1,up:12,angle:.40,puff:1,w:21,drop:-3,wave:1,blush:.8,flush:.50,tremble:1,well:.9,tilt:.05},
    uglyCry:  {squeeze:1,up:9,angle:.78,roar:1,w:64,drop:30,open:72,wave:1,flush:.62,rednose:1,snot:1,stream:1,tremble:.7,tilt:.07,jaw:12},
    smug:     {ry:42,lid:.55,lidLow:.10,up:25,angle:-.10,cat:1,w:46,drop:-16,smirk:.5,gazeX:.30,blush:.35,tilt:-.17,pupil:.50},
    suspicious:{ry:40,lid:.26,lidOne:.24,lidLow:.36,up:-14,angle:-.26,offset:24,bigOne:-.75,w:20,drop:5,skew:-15,gazeX:.88,pupil:.42,blush:0,tilt:.13},
    brainFreeze:{squeeze:1,up:-6,angle:-.50,w:55,drop:9,open:36,teeth:1,wave:1,ice:1,tremble:1,tilt:.12,jaw:6,blush:0},
    sneeze:   {ry:37,lid:.44,lidOne:.16,up:35,angle:.44,offset:6,bigOne:-.5,w:37,drop:4,open:72,rednose:1,gazeY:-.9,pupil:.34,blush:.3,tilt:-.24,bounce:.3,jaw:4},
    hungry:   {rx:47,ry:51,pupil:.64,shine:1,up:21,angle:.12,w:56,drop:-22,open:42,drool:1,gazeY:.60,blush:.45,jaw:7},
    jealous:  {ry:38,lid:.34,lidLow:.20,lidAngle:-.34,up:-16,angle:-.50,gazeX:1,bite:1,w:56,drop:6,sick:.80,pupil:.44,blush:0,tremble:.3,tilt:-.07},
    bored:    {ry:40,lid:.60,up:-1,angle:.13,w:33,drop:9,skew:-20,gazeX:-.5,gazeY:.55,sigh:1,pupil:.50,blush:0,tilt:.24},
    yawn:     {shut:1,up:29,angle:.36,w:42,drop:0,open:108,well:1,blush:.2,tilt:-.17,jaw:2},
    mindBlown:{rx:54,ry:60,pupil:.10,up:42,angle:.22,w:28,drop:0,open:62,boom:1,jaw:16,tremble:.4,blush:0},
    tongueOut:{squeeze:1,up:12,angle:-.22,w:56,drop:-25,open:34,loll:1,blush:.7,tilt:.15,jaw:2},
    wink:     {wink:1,up:19,offset:-9,pupil:.56,w:52,drop:-24,smirk:1,blush:.5,tilt:.12},
    nervousGrin:{rx:49,ry:51,pupil:.17,up:27,angle:.52,w:82,drop:-20,open:34,teeth:1,wave:1,sweat:1,tremble:.7,gazeX:-.45,blush:.1,jaw:4},
    pouting:  {ry:40,lid:.20,lidAngle:-.32,up:-7,angle:-.42,pout:1,puff:.80,w:42,drop:11,gazeX:-.75,gazeY:.15,blush:.2,tilt:-.11},
    gagging:  {rx:50,ry:52,pupil:.20,up:21,angle:.42,puff:1,w:18,drop:4,wave:1,sick:1,sweat:1,well:.35,gazeY:.3,tremble:.6,blush:0},
    starstruck:{star:1,rx:48,ry:48,up:31,w:62,drop:-28,open:62,blush:.8,sparkle:1,bounce:.3,jaw:12},
    plotting: {ry:37,lid:.44,lidLow:.20,lidAngle:-.30,up:-13,angle:-.52,curl:1,w:72,drop:-34,gazeX:-.92,gloom:.8,pupil:.34,blush:0,tilt:.10},
    eyeRoll:  {rx:45,ry:47,lid:.16,up:15,angle:.05,offset:5,w:38,drop:10,skew:12,gazeX:.40,gazeY:-1,pupil:.44,blush:0,tilt:-.17},
    greedy:   {coin:1,up:21,angle:-.12,w:68,drop:-29,open:54,blush:.35,drool:.8,bounce:.2,jaw:10},
    kissing:  {shut:1,up:15,angle:.12,kiss:1,w:20,drop:0,blush:.95,tilt:.12},
    confused: {rx:43,ry:46,pupil:.30,bigOne:.90,up:12,angle:.16,offset:21,w:36,drop:4,wave:1,qmark:1,blush:0,tilt:.20},
    idea:     {rx:46,ry:50,pupil:.52,up:35,w:46,drop:-22,open:40,bulb:1,gazeX:.2,gazeY:-.85,blush:.3,jaw:6},
    soulLeft: {rx:46,ry:49,pupil:.02,up:7,angle:.52,w:24,drop:6,open:32,ghost:1,gloom:1,blush:0,tilt:.21},
    twitching:{rx:46,ry:48,pupil:.19,bigOne:.90,up:-2,angle:-.32,offset:-13,w:62,drop:-17,open:24,teeth:1,twitch:1,vein:1,flush:.35,tremble:.5,blush:0},
    yummy:    {happy:1,up:16,w:48,drop:-25,lick:1,blush:1,sparkle:.7,tilt:.10},
    spicy:    {rx:49,ry:51,pupil:.22,up:31,angle:.40,w:58,drop:2,open:66,flame:1,flush:1,sweat:1,well:.6,tremble:.8,blush:0,jaw:4},
    innocent: {rx:51,ry:55,pupil:.66,shine:1,up:29,angle:.26,w:24,drop:-11,halo:1,gazeX:.72,gazeY:-.62,blush:.75,tilt:.10},
    knockedOut:{cross:1,rx:44,ry:46,up:4,angle:.30,w:40,drop:6,open:34,loll:1,orbit:1,blush:.1,tilt:.25},
    yelling:  {squeeze:1,up:-18,angle:-.70,roar:1,w:74,drop:-8,open:94,vein:1,flush:.95,tremble:.7,blush:0,jaw:-12},
    impressed:{ry:42,lid:.30,up:33,angle:-.05,w:57,drop:23,chin:1,pupil:.50,gazeX:.22,blush:0,tilt:-.09},
    speechless:{rx:45,ry:47,pupil:.13,up:22,angle:.08,w:11,drop:0,dots:1,blush:0}
  };
  // StickAct already owns these names, so the comic drawings replace the
  // shared vectors in place. Core mouth and brow values stay readable on
  // the old renderer; lids, sweat and marks make the comic face distinct.
  const upgrade={
    // bold stays 0: StickAct channel faces keep the old mouth width.
    // Wardrobe still raises bold when it draws a dressed character.
    calm:     {rx:41,ry:42,pupil:.50,up:2,angle:.04,w:38,drop:-12,blush:.12,lid:.04,lidLow:.06,bold:0},
    focus:    {rx:37,ry:32,pupil:.62,lid:.30,lidAngle:-.18,up:-12,angle:-.28,w:26,drop:1,gazeX:.08,gazeY:.04,blush:0,tilt:-.04,bold:0},
    sad:      {rx:42,ry:40,pupil:.66,shine:.55,up:8,angle:.58,w:34,drop:18,wave:.2,well:.28,gloom:.38,blush:.18,bold:0},
    relief:   {ry:30,happy:.82,lidLow:.28,up:10,angle:.12,w:50,drop:-22,blush:.42,shine:.2,bold:0},
    effort:   {rx:38,ry:22,pupil:.40,lid:.42,lidAngle:-.36,up:-16,angle:-.42,w:34,drop:4,open:22,teeth:1,sweat:.8,flush:.4,tremble:.18,bold:0}
  };
  // Turkish names without diacritics, for scripts and director cues.
  const alias={mutlu:'happy',kahkaha:'laugh',saskin:'surprised',sok:'shock',korkmus:'scared',sinsi:'sly',
    utanmis:'shy',uykulu:'sleepy',aglayan:'crying',hickiran:'sobbing',kizgin:'furious',nealaka:'really',gurur:'proud',
    igrenme:'disgust',yalvaran:'pleading',donuk:'blank',panik:'panic',asik:'smitten',sersem:'dizzy',
    dusunen:'thinking',seytani:'evil',suclu:'guilty',
    uzgun:'sad',uzuntu:'sad',endise:'worry',kaygi:'worry',endiseli:'worry',
    hayalkirikligi:'disappointment',hayalkirik:'disappointment',
    rahatlama:'relief',rahat:'relief',cabalama:'effort',efor:'effort',zorlanma:'effort',
    odak:'focus',odakli:'focus',sakin:'calm',notr:'calm',sukunet:'calm',
    heyecan:'excitement',heyecanli:'excitement',
    yanbakis:'sideEye',yangoz:'sideEye',tripli:'sideEye',sideeye:'sideEye',ifadesiz:'deadpan',kamerayabakis:'deadpan',duz:'deadpan',
    sahtegulus:'fakeSmile',zorakigulus:'fakeSmile',fakesmile:'fakeSmile',gulmemeyecalisan:'holdLaugh',gulmesinitutan:'holdLaugh',tryingnottolaugh:'holdLaugh',
    zirlayan:'uglyCry',cirkinaglama:'uglyCry',uglycry:'uglyCry',ukala:'smug',kendinibegenmis:'smug',supheli:'suspicious',suphe:'suspicious',squint:'suspicious',
    beyindonmasi:'brainFreeze',beyindondu:'brainFreeze',brainfreeze:'brainFreeze',hapsirik:'sneeze',hapsiracak:'sneeze',ac:'hungry',acikmis:'hungry',agzisulanan:'hungry',drooling:'hungry',
    kiskanc:'jealous',kiskanan:'jealous',sikilmis:'bored',bikkin:'bored',esneyen:'yawn',esneme:'yawn',boredyawn:'yawn',beyniyandi:'mindBlown',beyniyanan:'mindBlown',mindblown:'mindBlown',
    dilcikaran:'tongueOut',dilcikarma:'tongueOut',tongueout:'tongueOut',gozkirpan:'wink',gozkirpma:'wink',gergin:'nervousGrin',gerginsiritma:'nervousGrin',nervousgrin:'nervousGrin',
    kusmus:'pouting',dudakbuken:'pouting',somurtan:'pouting',pout:'pouting',oguren:'gagging',midesibulanan:'gagging',hayran:'starstruck',buyulenmis:'starstruck',
    planyapan:'plotting',hinzir:'plotting',scheming:'plotting',gozdeviren:'eyeRoll',gozdevirme:'eyeRoll',eyeroll:'eyeRoll',paragoz:'greedy',acgozlu:'greedy',
    opucuk:'kissing',opusen:'kissing',kiss:'kissing',kafasikarisik:'confused',anlamayan:'confused',fikir:'idea',aklinageldi:'idea',
    ruhucikan:'soulLeft',ruhucikti:'soulLeft',soulleft:'soulLeft',gozuseyiren:'twitching',sinirkrizi:'twitching',eyetwitch:'twitching',
    lezzetli:'yummy',yalanan:'yummy',nefis:'yummy',aci:'spicy',agziyanan:'spicy',masum:'innocent',melek:'innocent',nakavt:'knockedOut',bayilmis:'knockedOut',knockedout:'knockedOut',
    bagiran:'yelling',cigliklar:'yelling',yell:'yelling',vaybe:'impressed',takdir:'impressed',notbad:'impressed',nutkututulan:'speechless',dilitutulan:'speechless',
    // Older director poses keep working on the new faces.
    exertion:'effort'};
  const vector=o=>keys.map(k=>({...base,...o})[k]??0);
  const own=Object.fromEntries(Object.entries(table).map(([k,v])=>[k,vector(v)]));
  const all=StickAct.extendFaces(own,keys.length,alias);
  // Shared arrays: StickAct.face and scene moods pick up the comic drawings.
  for(const [name,spec] of Object.entries(upgrade)){
    const next=vector(spec),slot=all[name];
    if(!slot)continue;
    for(let i=0;i<next.length;i++)slot[i]=next[i];
  }
  const listed=Object.freeze([...Object.keys(table),...Object.keys(upgrade)]);
  const has=name=>Object.hasOwn(all,name);
  function resolve(name){
    return has(name)?name:'calm';
  }
  function values(name){
    return all[resolve(name)];
  }
  const smooth=u=>(u=clamp(u),u*u*(3-2*u));
  // A small overshoot on the shape makes each change land.
  const pop=u=>{u=clamp(u);return smooth(u)+.16*sin(PI*u)*u*u*(1-u)*4};
  function blinkAt(t,seed=0){
    const period=3.37,p=t+1.9+(abs(Number(seed)||0)%17)*.61,n=floor(p/period),v=p-n*period;
    const lid=v=>v<0||v>.17?0:sin(PI*v/.17)**1.3;
    // Every third blink is a double blink.
    return max(lid(v),n%3===0?lid(v-.25):0);
  }
  // cues: [{at,pose,blend,look,blink}] in seconds. `at` may name a scene cue.
  function sample(t,cues=[],{seed=0,sceneCues,rest='calm'}={}){
    let from=values(resolve(rest)),to=from,start=-1,span=0,look=[0,0],lookFrom=look,cover=0;
    const when=c=>{
      const v=typeof c.at==='string'?sceneCues?.[c.at]:c.at??0;
      if(!Number.isFinite(v))throw RangeError('Unknown expression time '+c.at);
      return v+(c.delay??0);
    };
    const mix=(a,b,u)=>a.map((x,i)=>lerp(x,b[i],u));
    const shape=time=>{
      const u=span>0?(time-start)/span:1,v=mix(from,to,smooth(u)),w=pop(u);
      for(const i of [0,1,3,6,8])v[i]=max(i===3?-40:0,lerp(from[i],to[i],w));
      return v;
    };
    const gaze=time=>mix(lookFrom,look,smooth((time-start)/.13));
    const list=cues.map(c=>[when(c),c]).sort((a,b)=>a[0]-b[0]);
    for(const [time,c] of list){
      if(time>t)break;
      const previous=shape(time),eyes=gaze(time),next=values(c.pose??c.name);
      cover=c.blink===true?1:c.blink===false||next===to||!(c.blend!==0)?0:.72;
      from=previous;to=next;lookFrom=eyes;look=c.look??[0,0];start=time;span=c.blend??.24;
    }
    const change=span>0?sin(PI*clamp((t-start)/min(span,.24)))*cover:0;
    return {acting:shape(t),look:gaze(t),blink:max(blinkAt(t,seed),change),yaw:.22};
  }
  // Head motion that belongs to the face: laughing, sobbing, trembling.
  function head(f,t){
    const q=f?.acting;if(!q||q.length<keys.length)return {tilt:0,x:0,y:0};
    const v=k=>q[at[k]],b=v('bounce'),r=v('tremble');
    return {tilt:v('tilt')+b*.030*sin(t*23)+r*.007*sin(t*61),
      x:r*.0042*sin(t*67),y:-b*.014*abs(sin(t*11.5))};
  }
  const blue='#74cdf4',deep='#1f6f9f';
  function drop(c,x,y,s,a=1,rot=0){
    if(a<=.02||s<1)return;
    c.save();c.globalAlpha*=a;c.translate(x,y);c.rotate(rot);
    c.beginPath();c.moveTo(0,-s*1.25);c.bezierCurveTo(s*.25,-s*.55,s*.78,-s*.1,s*.72,s*.32);
    c.bezierCurveTo(s*.62,s*1.02,-s*.62,s*1.02,-s*.72,s*.32);c.bezierCurveTo(-s*.78,-s*.1,-s*.25,-s*.55,0,-s*1.25);
    c.closePath();fillStroke(c,blue,max(5,s*.22),deep);
    ellipse(c,-s*.25,s*.25,s*.14,s*.24,.3);c.fillStyle='#fff';c.fill();c.restore();
  }
  function heart(c,x,y,s){
    c.beginPath();c.moveTo(x,y+s*.95);c.bezierCurveTo(x-s*1.5,y-.05*s,x-s*.75,y-s*1.15,x,y-s*.38);
    c.bezierCurveTo(x+s*.75,y-s*1.15,x+s*1.5,y-.05*s,x,y+s*.95);c.closePath();
  }
  function star(c,x,y,r){
    c.beginPath();c.moveTo(x,y-r);
    for(const [u,v] of [[1,0],[0,1],[-1,0],[0,-1]])c.quadraticCurveTo(x,y,x+u*r,y+v*r);
    c.closePath();
  }
  // ---- parts shared by the front face below and the profile in views.js.
  // Everything is drawn in face space: 1/1000 units, skull centre at 0,0.
  const faces=()=>typeof StickFaces==='undefined'?null:StickFaces;
  const rim=(c,f,R,S=0)=>f.id?faces().rim(c,f.id,R,S):circle(c,0,0,R);
  const pen=(c,w,col=INK)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke()};
  const twice=(c,w,col,draw)=>{for(const [k,q] of [[w+13,INK],[w,col]]){draw();pen(c,k,q)}};
  // A face vector with muted halves: some actors draw eyes and mouth apart.
  const reader=q=>{
    const eyesOff=q[0]<1,mouthOff=q[6]<1,mouths=['cat','curl','kiss','pout','bite','roar','loll','lick','drool','snot','ghost','flame','sigh','glint','chin','puff'],
      eyes=['wink','star','coin','cross','twitch','rednose','boom','ice','qmark','bulb','dots','halo','orbit'];
    return k=>eyesOff&&eyes.includes(k)||mouthOff&&mouths.includes(k)?0:q[at[k]]??0;
  };
  // How far the pupil may travel. A full side glance reaches the corner.
  const reach=v=>lerp(.62,.92,clamp((max(abs(v('gazeX')),abs(v('gazeY')))-.85)/.15));
  function eyeScale(v,side,t){
    const b=v('bigOne'),w=v('twitch');
    return (1+(side<0?max(0,b)*.24+min(0,b)*.24:-max(0,b)*.30-min(0,b)*.26))*(side<0&&w?1-w*.34*max(0,sin(t*37)*sin(t*9)):1);
  }
  // Eyes that are not eyes: stars, coins and knocked-out crosses.
  function oddEye(c,{v,side,x,y,k=1,t,openness}){
    if(openness<=.15)return false;
    if(v('star')>.5){
      const r=(58+5*sin(t*8+side))*v('star');c.save();c.translate(x,y);c.scale(k,1);c.rotate(.12*sin(t*5)*side);
      c.beginPath();for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,d=i%2?r*.52:r;i?c.lineTo(d*cos(a),d*sin(a)):c.moveTo(d*cos(a),d*sin(a))}
      c.closePath();fillStroke(c,'#ffd12e',12);ellipse(c,-r*.18,-r*.20,r*.16,r*.10,-.6);c.fillStyle='#fff';c.fill();c.restore();return true;
    }
    if(v('coin')>.5){
      const r=(47+3*sin(t*9))*v('coin'),m=c.getTransform().a<0?-1:1;c.save();c.translate(x,y);c.scale(k*m,1);
      circle(c,0,0,r);fillStroke(c,'#ffce3a',12);
      c.beginPath();c.moveTo(16,-14);c.bezierCurveTo(8,-28,-20,-24,-16,-10);c.bezierCurveTo(-12,3,16,-2,16,12);c.bezierCurveTo(14,28,-12,26,-17,13);pen(c,10,'#2f7a3a');line(c,0,-33,0,33,8,'#2f7a3a');c.restore();return true;
    }
    if(v('cross')>.5){for(const m of [-1,1])line(c,x-29*k,y-29*m,x+29*k,y+29*m,19,INK);return true}
    return false;
  }
  // One open eye with the traits of its owner. Returns the pupil radius.
  function beadEye(c,f,{v,side,x,y,rx,ry,k,openness,dx,dy,t}){
    if(!faces()?.beady(f.id,v))return false;
    const doze=v('doze')*.05*(sin(t*1.5)+1);
    faces().bead(c,{x,y,rx,ry,open:openness,dx,dy,k,lid:clamp(v('lid')+(side<0?v('lidOne'):0)+doze,0,.80),slope:side*v('lidAngle'),low:v('lidLow')});
    return true;
  }
  const cheekSkin=(v,skin)=>v('sick')>.3?'#c3d79c':v('flush')>.3?'#f0a596':skin;
  function cheeks(c,{v,turn,S=0,near=-73,skin,t}){
    const p=v('puff');if(p<.05)return;
    const r=57*p*(1+.05*sin(t*13)),col=cheekSkin(v,skin);
    for(const s of S>.35?[-1]:[-1,1]){
      const x=lerp(s*138+turn*.4,near-6,S),y=68;
      ellipse(c,x,y,r*lerp(1,.9,S),r*.92);c.fillStyle=col;c.fill();
      ellipse(c,x-s*6,y+6,r*.52,r*.38);c.fillStyle=`rgba(247,86,73,${.34*p*(v('sick')>.3?0:1)})`;c.fill();
      c.beginPath();const a=s<0||S>.35?[PI*.42,PI*1.62]:[-PI*.62,PI*.58];c.ellipse(x,y,r*lerp(1,.9,S),r*.92,0,...a);pen(c,12);
    }
  }
  // Mouth shapes with their own outline. Mouth space: 0,0 is its centre.
  function mouthArt(c,f,{v,w,cl,cr,open,dropY,t,n=1}){
    const bold=lerp(9,14,n),skinLip='#e98f86';
    if(v('roar')>.5){
      const sad=dropY>8,a=w*(sad?.56:.92),b=w*(sad?1.06:.80),h=open,top=-20,m=v('wave')*5;
      const shape=()=>{c.beginPath();c.moveTo(-a,top);c.quadraticCurveTo(0,top-(sad?20:-6),a,top);c.bezierCurveTo(a*1.22,top+8,b*1.24,h*.74,b*.86,h*.94);
        for(let i=1;i<=8;i++){const u=1-i/4;c.quadraticCurveTo((u+.125)*b*.86,h*(sad?.90:1.06)+(i%2?m:-m)+4*sin(t*19+i)*v('wave'),u*b*.86,h*(sad?.90:1.04)+(1-abs(u))*(sad?-8:8))}
        c.bezierCurveTo(-b*1.24,h*.74,-a*1.22,top+8,-a,top);c.closePath()};
      shape();c.fillStyle='#4d1c2b';c.fill();c.save();c.clip();
      ellipse(c,0,h*1.02,w*.66,h*.36);c.fillStyle='#fb7f7c';c.fill();
      line(c,0,top+18,0,top+44,9,'#e0646a');circle(c,0,top+50,9);c.fillStyle='#e0646a';c.fill();
      c.beginPath();c.rect(-w*1.4,top-24,w*2.8,40);fillStroke(c,'#fffdf6',7);for(let i=-3;i<=3;i++)line(c,i*w*.27,top-24,i*w*.27,top+16,5,INK);
      faces()?.teethIn(c,f.id,{w,corner:0,open:20,clenched:false});c.restore();shape();pen(c,bold);return true;
    }
    if(v('kiss')>.5){
      const b=1+.07*sin(t*7);c.save();c.scale(b,b);
      c.beginPath();c.moveTo(-16,-24);c.bezierCurveTo(6,-40,40,-22,16,-2);c.bezierCurveTo(44,14,10,40,-16,24);c.quadraticCurveTo(-24,0,-16,-24);c.closePath();fillStroke(c,f.id?.lips??'#ee5f77',12);
      line(c,-6,-1,15,-2,9,INK);c.restore();return true;
    }
    if(v('cat')>.5){
      c.beginPath();c.moveTo(-w*1.05,-14);c.bezierCurveTo(-w*.95,26,-w*.12,28,0,-4);c.bezierCurveTo(w*.12,28,w*.95,26,w*1.10,-16-10*v('smirk'));
      if(f.id?.lips)twice(c,17,f.id.lips,()=>{});pen(c,bold+1);return true;
    }
    if(v('curl')>.5){
      // A long grin that climbs both cheeks and rolls up at the ends.
      c.beginPath();c.moveTo(-w-2,-30);c.bezierCurveTo(-w-26,-32,-w-26,-4,-w-6,-6);c.bezierCurveTo(-w*.72,26,-w*.30,36,0,27+3*sin(t*6));c.bezierCurveTo(w*.30,36,w*.72,26,w+6,-6);c.bezierCurveTo(w+26,-4,w+26,-32,w+2,-30);
      pen(c,bold+1);line(c,-w*.28,50,w*.20,50,8,INK);return true;
    }
    if(v('pout')>.5){
      c.beginPath();c.moveTo(-w*.82,6);c.bezierCurveTo(-w*1.0,40,w*1.0,40,w*.82,6);c.closePath();fillStroke(c,f.id?.lips??skinLip,11);
      ellipse(c,-w*.22,22,w*.20,5,-.1);c.fillStyle='rgba(255,255,255,.65)';c.fill();
      c.beginPath();c.moveTo(-w*1.12,14);c.quadraticCurveTo(0,-18,w*1.12,14);pen(c,bold+1);return true;
    }
    if(v('bite')>.5){
      c.beginPath();c.moveTo(-w*.72,8);c.bezierCurveTo(-w*.6,42,w*.6,42,w*.72,8);c.closePath();fillStroke(c,f.id?.lips??skinLip,11);
      for(const s of [-1,0]){rrect(c,s*w*.42-1,0,w*.42,22,[1,1,7,7]);fillStroke(c,'#fffdf4',8)}
      c.beginPath();c.moveTo(-w*1.06,cl+4);c.quadraticCurveTo(0,-dropY-4,w*1.06,cr+4);pen(c,bold+1);return true;
    }
    return false;
  }
  // Whatever hangs from or sits on the finished lips.
  function mouthOver(c,f,{v,w,cl,cr,corner,dropY,open,t,n=1,S=0}){
    const wavy=open<=1&&v('wave')>.04,mid=wavy?-dropY:open>1?0:(cl+cr)/4+(-dropY-v('smirk')*4)/2;
    const plain=!['roar','kiss','cat','curl','pout','bite'].some(q=>v(q)>.5)&&v('puff')<.7&&w>14;
    if(plain)faces()?.teethOut(c,f.id,{w,mid,corner,open});
    if(v('loll')>.05){
      const s=v('loll'),y=open>1?open*.55:mid+4,wag=.10*sin(t*8);
      c.save();c.translate(w*.12,y);c.rotate(-.20+wag);
      c.beginPath();c.moveTo(-25,-8);c.lineTo(-27,38*s);c.bezierCurveTo(-28,82*s,30,82*s,27,38*s);c.lineTo(25,-8);c.closePath();fillStroke(c,'#f77f84',11);line(c,0,2,0,46*s,8,'#b9434f');c.restore();
    }
    if(v('lick')>.05){
      const u=.5+.5*sin(t*6);c.save();c.translate(w*.58,cr*.45+2);c.rotate(.42+.22*u);c.beginPath();c.moveTo(-19,10);c.bezierCurveTo(-19,-24,-14,-50,4,-50);c.bezierCurveTo(24,-50,24,-20,19,10);c.closePath();fillStroke(c,'#f77f84',11);line(c,2,-6,3,-30,7,'#b9434f');c.restore();
    }
    if(v('drool')>.05){
      const s=v('drool'),u=(t*.55)%1,x=-w*.66,y=(open>1?open*.34:4),L=30+34*smooth(u*1.3);
      c.beginPath();c.moveTo(x-10,y);c.lineTo(x-9,y+L*s);c.arc(x,y+L*s,12,PI,0,true);c.lineTo(x+10,y);c.closePath();fillStroke(c,blue,7,deep);line(c,x-3,y+8,x-3,y+L*s*.7,5,'#fff');
      if(u>.72)drop(c,x,y+L+30+190*(u-.72),12,clamp((1-u)*8));
    }
    if(v('chin')>.5){c.beginPath();c.moveTo(-w*.42,40);c.quadraticCurveTo(0,20,w*.42,40);pen(c,9);if(S<.5)for(const s of [-1,1])line(c,s*(w+16),cl-26,s*(w+20),cl-2,8,INK)}
  }
  // Height of each hat over the bare skull.
  const crown={cap:76,beanie:130,fedora:106,tophat:224,bowler:106,chef:236,crown:150,straw:97,helmet:97,roman:171,fez:137,nightcap:146,graduate:99,scarf:63,turban:149,party:256,beret:129,judgewig:91,cowboy:79,police:66,fire:79,taxi:59,courier:56,astronaut:81,wizard:244,pirate:73,veil:71};
  // Red nose, runny nose and all symbols around the head. mx,my: mouth.
  function signs(c,f,{v,t,S=0,turn=0,near=-73,mx,my,w,rx=48}){
    const m=c.getTransform().a<0?-1:1,nx=lerp(24+turn*.8,186,S),float=(s,r=0)=>1+s*sin(t*4+r);
    if(v('snot')>.05){
      const s=v('snot'),L=(26+12*sin(t*3.1))*s;for(const d of S>.5?[-6]:[-13,11]){const h=L*(d<0?1:.62);c.beginPath();c.moveTo(nx+d-7,44);c.lineTo(nx+d-8,48+h);c.arc(nx+d,48+h,9,PI,0,true);c.lineTo(nx+d+7,44);c.closePath();fillStroke(c,'#cfe88a',6,'#6f8f35')}
    }
    if(v('rednose')>.05&&(!f.id?.nose||f.id.nose==='none')&&S<.5){c.save();c.globalAlpha*=clamp(v('rednose')*1.4);ellipse(c,nx,32,25,20);fillStroke(c,'#ee4a3c',11);ellipse(c,nx-8,25,7,4.5,-.5);c.fillStyle='#fff';c.fill();c.restore()}
    if(v('wink')>.5){const x=near-lerp(94,82,S),y=lerp(-34,-58,S),r=42*(.88+.12*sin(t*7));star(c,x,y,r);fillStroke(c,'#ffd84e',8,INK)}
    if(v('glint')>.5){const u=.75+.25*sin(t*6);star(c,mx+w*.86,my-2,54*u);fillStroke(c,'#fff6b8',8,INK)}
    if(v('kiss')>.5)for(let i=0;i<3;i++){const u=(t*.55+i/3)%1;c.save();c.globalAlpha*=clamp(u*5)*clamp((1-u)*3);heart(c,mx+50+150*u+16*sin(u*7),my-20-120*u,18+20*u);fillStroke(c,'#ee3f58',8,INK);c.restore()}
    if(v('sigh')>.05)for(let i=0;i<2;i++){
      const u=(t*.45+i/2)%1,x=mx+w+36+96*u,y=my+14-14*u,r=(15+15*u)*v('sigh');c.save();c.globalAlpha*=clamp(u*6)*clamp((1-u)*2.4);
      for(const [d,col] of [[6,INK],[-4,'#fff']]){c.beginPath();for(const [a,b,q] of [[0,0,1],[r*.95,-r*.2,.8],[r*.35,-r*.7,.66]]){const R=max(1,q*r+d);c.moveTo(x+a+R,y+b);c.arc(x+a,y+b,R,0,TAU)}c.fillStyle=col;c.fill()}c.restore();
    }
    if(v('ice')>.05){
      const s=v('ice');
      for(const [x,y,h] of [[-118,-96,46],[-74,-112,66],[-28,-118,48],[20,-118,72],[66,-112,50],[110,-98,60]]){if(S>.5&&x<0)continue;const X=S>.5?x+34:x;path(c,[[X-19,y],[X+19,y],[X+2,y+h*s]]);fillStroke(c,'#bfe9fb',8,'#2f7fae')}
      for(const [x,y,r] of [[-190,-196,.5],[0,-258,0],[196,-190,-.5]]){c.save();c.translate(x,y+5*sin(t*23+x));c.rotate(r);path(c,[[4,-56],[-26,2],[-4,0],[-16,48],[28,-14],[4,-12],[24,-56]]);fillStroke(c,'#5cc7f5',10);c.restore()}
    }
    if(v('flame')>.05){
      const s=v('flame'),a=lerp(.62,.18,S);c.save();c.translate(mx+12,my+22);c.rotate(a);
      for(const [q,col,i] of [[1,'#f0522b',0],[.68,'#ffa52e',1],[.36,'#ffe672',2]]){
        const L=(210+20*sin(t*21+i))*q*s,h=58*q,f1=12*sin(t*17+i);c.beginPath();c.moveTo(-6,0);c.bezierCurveTo(L*.20,-h*1.1,L*.45,-h*1.3,L*.62,-h*1.05+f1);c.quadraticCurveTo(L*.66,-h*.5,L,-h*.35+f1);c.quadraticCurveTo(L*.80,0,L*1.02,h*.42-f1);c.quadraticCurveTo(L*.68,h*.55,L*.58,h*1.1-f1);c.bezierCurveTo(L*.40,h*1.1,L*.18,h*.8,-6,0);c.closePath();fillStroke(c,col,q===1?11:0);
      }
      c.restore();
    }
    if(v('ghost')>.05){
      const s=v('ghost'),x=mx+118+8*sin(t*2.3),y=my-190-12*sin(t*1.9);c.save();c.globalAlpha*=.92*s;
      c.beginPath();c.moveTo(mx-4,my+16);c.bezierCurveTo(mx+80,my+30,x-74,y+110,x-62,y-6);c.bezierCurveTo(x-58,y-92,x+62,y-92,x+64,y-4);c.bezierCurveTo(x+66,y+80,mx+96,my+52,mx-4,my+16);c.closePath();fillStroke(c,'#f3fbff',11);
      for(const d of [-20,22]){ellipse(c,x+d,y-24,8,13);c.fillStyle=INK;c.fill()}ellipse(c,x+2,y+10,10,14);c.fillStyle=INK;c.fill();c.restore();
    }
    // Symbols over the crown stay upright when the actor is mirrored.
    // Tall hats push them up, so a halo floats over a chef hat too.
    const lift=max(0,(crown[f.hat]??0)-34),above=(x,y,draw)=>{c.save();c.translate(x,y);c.scale(m,1);draw();c.restore()};
    if(v('boom')>.05){
      const s=v('boom')*(1+.03*sin(t*19));above(0,-170,()=>{c.scale(s,s);
        c.beginPath();for(let i=0;i<22;i++){const a=PI+PI*(i-.5)/20,d=(i%2?168:250)+9*sin(t*13+i*2);i?c.lineTo(d*cos(a),10+d*sin(a)*.92):c.moveTo(d*cos(a),10+d*sin(a)*.92)}c.closePath();fillStroke(c,'#ffce3a',13);
        const cloud=[[-86,-124,46],[-38,-164,54],[34,-166,56],[88,-126,46],[0,-118,60],[-20,-50,34],[22,-52,34],[-34,-14,34],[34,-14,36]];
        for(const [d,col] of [[7,INK],[-6,'#f0692e']]){c.beginPath();for(const [x,y,r] of cloud){c.moveTo(x+r+d,y);c.arc(x,y,r+d,0,TAU)}c.fillStyle=col;c.fill()}
        c.beginPath();for(const [x,y,r] of [[-52,-150,24],[10,-172,28],[60,-138,20]]){c.moveTo(x+r,y);c.arc(x,y,r,0,TAU)}c.fillStyle='#ffc15a';c.fill()});
      for(let i=0;i<6;i++){const u=(t*.8+i/6)%1,a=-PI/2+(i-2.5)*.46,d=180+190*u;c.save();c.globalAlpha*=clamp((1-u)*3);c.translate(d*cos(a),-120+d*sin(a)+90*u*u);c.rotate(u*7+i);rrect(c,-13,-10,26,20,4);fillStroke(c,i%2?'#f7b2b0':'#fff3d6',8);c.restore()}
    }
    if(v('qmark')>.05)for(const [x,y,z,r] of [[-150,-222,.80,-.28],[4,-290,1.15,.05],[158,-226,.90,.30]])above(x,y-lift+9*sin(t*4+x),()=>{
      const q=z*v('qmark');c.rotate(r);c.scale(q,q);for(const [w0,col] of [[40,INK],[22,'#ffd23a']]){c.beginPath();c.moveTo(-24,-26);c.bezierCurveTo(-22,-68,34,-62,28,-24);c.bezierCurveTo(24,-4,2,-4,2,20);pen(c,w0,col);line(c,2,50,2,51,w0+3,col)}});
    if(v('bulb')>.05)above(0,-292-lift,()=>{
      const s=v('bulb')*float(.04);c.scale(s,s);for(let i=0;i<7;i++){const a=PI+i*PI/6;line(c,88*cos(a),-20+88*sin(a),(116+7*sin(t*9+i))*cos(a),-20+(116+7*sin(t*9+i))*sin(a),11,INK)}
      c.beginPath();c.arc(0,-20,58,PI*.76,PI*2.24);c.quadraticCurveTo(28,38,26,52);c.lineTo(-26,52);c.quadraticCurveTo(-28,38,-41,21);c.closePath();fillStroke(c,'#ffe14a',13);
      c.beginPath();c.moveTo(-18,48);c.lineTo(-14,4);c.lineTo(0,18);c.lineTo(14,4);c.lineTo(18,48);pen(c,7,'#d8851c');ellipse(c,-24,-42,10,16,.6);c.fillStyle='#fff';c.fill();rrect(c,-25,52,50,30,8);fillStroke(c,'#9fb0bd',11)});
    if(v('dots')>.05)above(178,-218-lift*.6,()=>{
      const s=v('dots');c.scale(s,s);c.beginPath();c.moveTo(-70*m,30);c.lineTo(-92*m,86);c.lineTo(-24*m,44);c.closePath();fillStroke(c,'#fff',12);rrect(c,-94,-50,188,98,46);fillStroke(c,'#fff',12);c.beginPath();c.moveTo(-64*m,34);c.lineTo(-84*m,72);c.lineTo(-30*m,38);c.closePath();c.fillStyle='#fff';c.fill();
      for(const i of [-1,0,1]){circle(c,i*46,-2-7*max(0,sin(t*6-(i+1)*.9)),14);c.fillStyle=INK;c.fill()}});
    if(v('halo')>.05){const y=-262-lift+7*sin(t*3);for(const [w0,col] of [[34,INK],[17,'#ffdb4d']]){ellipse(c,0,y,112,30);pen(c,w0,col)}for(const a of [-2.5,-1.57,-.64])line(c,146*cos(a),y+62*sin(a),182*cos(a),y+88*sin(a),10,'#f0b429')}
    if(v('orbit')>.05)for(let i=0;i<5;i++){
      const a=t*3.2+i*TAU/5,z=.78+.24*sin(a),x=190*cos(a),y=-208-lift*.8+44*sin(a);c.save();c.translate(x,y);c.rotate(a);c.beginPath();for(let j=0;j<10;j++){const b=j*PI/5-PI/2,d=(j%2?15:33)*z;j?c.lineTo(d*cos(b),d*sin(b)):c.moveTo(d*cos(b),d*sin(b))}c.closePath();fillStroke(c,i%2?'#fff':'#ffd23a',9);c.restore();
    }
  }
  // Skin tints and cheeks. The wardrobe paints them before hair and beard.
  function skinArt(c,hx,hy,f,{skin='#f6f2ea'}={}){
    const q=f.acting,v=k=>q[at[k]]??0,n=clamp(v('bold')),yaw=f.yaw??0,turn=f.yaw==null?f.look[0]*28:52*yaw;
    c.save();c.translate(hx,hy);c.scale(.001,.001);
    const tint=[['flush','226,47,38',-1],['sick','104,160,62',1],['gloom','66,72,140',-1],['ice','60,170,240',-1]];
    if(tint.some(([k])=>v(k)>.01)){
      c.save();rim(c,f,181);c.clip();
      for(const [k,rgb,dir] of tint){
        const a=clamp(v(k));if(a<=.01)continue;
        const g=c.createLinearGradient(0,-185,0,185),strong=(k==='gloom'?.52:.62)*a;
        g.addColorStop(dir<0?0:1,`rgba(${rgb},${strong})`);
        g.addColorStop(k==='gloom'?.56:dir<0?.85:.1,`rgba(${rgb},${k==='gloom'?0:.10*a})`);
        c.fillStyle=g;c.fillRect(-250,-190,500,460);
      }
      if(v('gloom')>.4)for(let i=0;i<5;i++)line(c,84+i*18+turn*.3,-150+i*10,84+i*18+turn*.3,-84+i*16,7,`rgba(56,58,120,${.6*v('gloom')})`);
      c.restore();
    }
    for(const side of [-1,1]){
      ellipse(c,side*(114+5*n)+turn*.5,50+6*n,lerp(36,41,n),lerp(17,23,n));
      c.fillStyle=`rgba(247,86,73,${v('blush')*lerp(1,.72,n)})`;c.fill();
      if(v('lines')>.05)for(let i=-1;i<2;i++){
        const lx=side*118+turn*.5+i*17;line(c,lx+6,43,lx-6,66,7,`rgba(196,40,46,${.9*v('lines')})`);
      }
    }
    if(f.id){c.save();rim(c,f,181);c.clip();faces().marksOn(c,f.id,{turn,skin});c.restore()}
    c.restore();
  }
  // f is a StickAct face. skin/browTop/lip come from the wardrobe.
  function draw(c,hx,hy,f,t=0,{skin='#f6f2ea',browTop=-150,lip=null,under=true}={}){
    if(under)skinArt(c,hx,hy,f,{skin});
    const q=f.acting,v=reader(q),id=f.id,F=faces();
    const n=clamp(v('bold')),yaw=f.yaw??0,turn=f.yaw==null?f.look[0]*28:52*yaw;
    const size=lerp(1,1.13,n),RX=v('rx')*size,RY=v('ry')*size,ink=lerp(10,12,n);
    const dx=clamp(f.look[0]*(1-abs(v('gazeX')))+v('gazeX'),-1,1);
    const dy=clamp(f.look[1]*(1-abs(v('gazeY')))+v('gazeY'),-1,1);
    const stroke=(w=ink,col=INK)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke()};
    c.save();c.translate(hx,hy);c.scale(.001,.001);
    cheeks(c,{v,turn,skin,t});
    const hedge=[],openAll=(1-clamp(f.blink))*(1-clamp(v('happy')))*(1-clamp(v('shut')))*(1-clamp(v('squeeze')));
    const eyes=[-1,1].map(side=>({side,x:side*(lerp(69,73,n)-10*abs(yaw))+turn,y:-6-4*n+dy*6}));
    for(const {side,x,y} of eyes){
      const z=eyeScale(v,side,t),rx=RX*z,ry=RY*z,wink=side<0?clamp(v('wink')):0,openness=openAll*(1-wink),r=ry*openness,happy=max(v('happy'),wink);
      let seen=false;
      if(oddEye(c,{v,side,x,y,t,openness})||!f.expired&&v('heart')<=.5&&v('spiral')<=.5&&r>5&&beadEye(c,f,{v,side,x,y,rx,ry,openness,dx,dy,t})){
        // drawn
      }else if(f.expired){
        for(const sign of [-1,1]){c.beginPath();c.moveTo(x-26,y-25*sign);c.lineTo(x+26,y+25*sign);stroke(15)}
      }else if(v('heart')>.5&&openness>.15){
        const s=(38+5*sin(t*9))*v('heart');
        heart(c,x,y,s);fillStroke(c,'#ee3f58',10,INK);ellipse(c,x-s*.42,y-s*.35,s*.18,s*.12,-.6);c.fillStyle='#fff';c.fill();
      }else if(v('spiral')>.5&&openness>.15){
        ellipse(c,x,y,rx,r);c.fillStyle='#fff';c.fill();stroke(ink);
        c.beginPath();for(let a=0;a<15;a+=.3){const d=a*rx*.055,px=x+cos(a+t*7*side)*d,py=y+sin(a+t*7*side)*d*openness;a?c.lineTo(px,py):c.moveTo(px,py)}
        stroke(9);
      }else if(r>5){
        const shape=()=>ellipse(c,x,y,rx,r);
        seen=true;c.save();shape();c.fillStyle='#fff';c.fill();c.clip();
        const shine=v('shine'),pr0=v('pupil')*rx,far=reach(v),cross=id?.cross?-side*17:0;
        const px=x+dx*(rx-pr0*.55)*far*(cross?.5:1)+cross,py=y+dy*(ry-pr0*.5)*(far-.07);
        const pr=id?F.iris(c,id,px,py,pr0):pr0;
        circle(c,px,py,pr);c.fillStyle=INK;c.fill();
        if(shine>.05){
          ellipse(c,px,py+pr*.42,pr*.72,pr*.42);c.fillStyle=`rgba(96,116,190,${.55*shine})`;c.fill();
        }
        const hi=max(4.5,pr*lerp(.26,.33,shine));
        if(pr>12){circle(c,px-pr*.34,py-pr*.38,hi);c.fillStyle='#fff';c.fill()}
        if(shine>.05){circle(c,px+pr*.38,py+pr*.30,pr*.20*shine);c.fillStyle='#fff';c.fill()}
        if(v('well')>.05&&v('happy')<.5){
          const top=y+r*lerp(1.05,.50,v('well'));
          c.beginPath();c.moveTo(x-rx-9,top);
          for(let i=0;i<=6;i++)c.lineTo(x-rx+i*rx/3,top+4*sin(i*1.7+t*5+side));
          c.lineTo(x+rx,y+r+9);c.lineTo(x-rx,y+r+9);c.closePath();c.fillStyle='rgba(116,205,244,.88)';c.fill();
        }
        // Lids are solid skin with a heavy edge; they survive small sizes.
        const doze=v('doze')*.05*(sin(t*1.5)+1)*clamp(v('lid')*2);
        const lid=clamp(v('lid')+(side<0?v('lidOne'):0)+doze,0,.86),slope=side*v('lidAngle');
        const shade='#dfd5ca';
        const edge=(level,down,fill)=>{
          const yy=y-r+2*r*level;
          c.save();c.translate(x,yy);c.rotate(slope*(down?1:-.4));
          c.fillStyle=fill;c.fillRect(-90,down?-150:0,180,150);
          line(c,-90,0,90,0,down?14:9,INK);c.restore();
        };
        if(lid>.01)edge(lid,true,v('flush')>.3?'#ea8f80':v('sick')>.3?'#c3d1a0':shade);
        if(v('lidLow')>.02){
          // The cheek pushes up as a curve, never as a flat bar.
          const yy=y+r-2*r*v('lidLow')*.8;
          c.beginPath();c.moveTo(x-rx-12,y+r+4);c.quadraticCurveTo(x,yy*2-(y+r+4),x+rx+12,y+r+4);c.lineTo(x+rx+12,y+r+40);c.lineTo(x-rx-12,y+r+40);c.closePath();
          fillStroke(c,v('sick')>.3?'#d5dcb8':skin,9,INK);
        }
        c.restore();shape();stroke(ink);
      }else if(v('squeeze')>.5){
        const s=side*lerp(24,33,n);
        c.beginPath();c.moveTo(x+s,y-24);c.lineTo(x-s*.75,y+4);c.lineTo(x+s,y+30);stroke(15);
      }else{
        const bend=-42*happy+17*v('shut')+10*(1-happy);
        c.beginPath();c.moveTo(x-rx*.88,y+5+4*happy);
        c.quadraticCurveTo(x,y+bend*lerp(1,1.35,n),x+rx*.88,y+5+4*happy);stroke(lerp(12,16,n));
        if(v('shut')>.5)for(const k of [0,1])line(c,x+side*(rx*.62+k*12),y+14-k*5,x+side*(rx*.78+k*15),y+27-k*8,8);
      }
      if(id&&v('rx')>1)F.eye(c,id,{side,x,y,rx,r:seen?r:rx*.4,shut:!seen,arch:happy,lid:seen?clamp(v('lid')+(side<0?v('lidOne'):0)):0,skin});
      const by=max(browTop,-74-7*n-v('up')*lerp(1,1.12,n)-side*v('offset')*lerp(1,.95,n)),bl=lerp(32,43,n);
      if(id?.brows&&v('rx')>1){
        if(id.brows==='none')continue;
        if(id.brows==='unibrow'){hedge.push({x:x+side*3*n,y:by,a:side*v('angle')*.8,l:bl,side});continue}
        c.save();c.translate(x+side*3*n,by);c.rotate(side*v('angle'));F.brow(c,id,{side,l:bl,n});c.restore();continue;
      }
      c.save();c.translate(x+side*3*n,by);c.rotate(side*v('angle'));
      c.beginPath();c.moveTo(-bl,3);c.quadraticCurveTo(-3,lerp(-9,-13,n),bl,3);stroke(lerp(12,19,n));c.restore();
    }
    if(hedge.length)F.unibrow(c,id,hedge);
    // Mouth
    c.save();const [mx,my]=StickAct.mouth(f);c.translate(mx,my+v('jaw'));
    const w=v('w')*lerp(1,1.04,n),dropY=v('drop'),open=v('open'),wave=v('wave'),smirk=v('smirk');
    const round=f.round??(clamp((v('open')-24)/27)*clamp((42-v('w'))/16));
    const oval=max(round,clamp((open-60)/30)*clamp((56-v('w'))/10),clamp((open-12)/16)*clamp((25-v('w'))/6));
    const corner=dropY+oval*open*.44,cl=corner+smirk*9,cr=corner-smirk*27;
    function lips(){
      c.beginPath();
      if(open>1){
        const x=w*(.34+.66*oval),teeth=v('teeth');
        c.moveTo(-w,cl);
        c.bezierCurveTo(-x,-corner/3,x,-corner/3,w,cr);
        const k=lerp(1,1.25,teeth);
        c.bezierCurveTo(lerp(x,w*1.02,teeth),(4*open*k-cr)/3,-lerp(x,w*1.02,teeth),(4*open*k-cl)/3,-w,cl);c.closePath();
      }else if(wave>.04){
        for(let i=0;i<=24;i++){
          const u=i/12-1,y=-dropY*(1-u*u)+dropY*u*u+(u<0?cl-corner:cr-corner)*u*u+sin(u*3*PI+t*9*v('well'))*9*wave;
          i?c.lineTo(u*w,y):c.moveTo(u*w,y);
        }
      }else{c.moveTo(-w,cl);c.quadraticCurveTo(0,-dropY-smirk*4,w,cr)}
    }
    const shapeOf={v,w,cl,cr,corner,dropY,open,t,n},odd=mouthArt(c,f,shapeOf);
    if(!odd){
    if(lip){lips();c.fillStyle=lip;if(open>1)c.fill();stroke(38,lip)}
    if(id?.lips&&v('w')>1){lips();stroke(open>1?46:43,INK);lips();stroke(open>1?30:28,id.lips)}
    lips();
    if(open>1){
      c.fillStyle='#4d1c2b';c.fill();c.save();c.clip();
      if(v('teeth')>.5){
        c.fillStyle='#fffdf6';c.fillRect(-w-9,-60,2*w+18,open+140);
        const jag=wave*7,mid=corner*.35+open*.52;
        c.beginPath();for(let i=0;i<=16;i++){const x=-w-4+i*(w+4)/8,y=mid+(i%2?jag:-jag)+(smirk||0);i?c.lineTo(x,y):c.moveTo(x,y)}
        stroke(7);for(let i=-3;i<=3;i++)line(c,i*w*.29,-60,i*w*.29,open+80,5,INK);
      }else{
        ellipse(c,0,open*1.02+4,w*.70,open*.46);c.fillStyle='#fb7f7c';c.fill();
        const top=clamp((v('w')-34)/10)*(1-oval)*(wave>.5?0:1);
        if(top>.02){
          c.beginPath();c.moveTo(-w,cl);c.quadraticCurveTo(0,-corner*1.05,w,cr);
          c.lineWidth=lerp(22,32,n)*top;c.strokeStyle='#fffdf8';c.stroke();
        }
      }
      if(id&&(oval<.5||v('teeth')>.5))F.teethIn(c,id,{w,corner,open,clenched:v('teeth')>.5});
      c.restore();lips();
    }
    stroke(id?.lips&&v('w')>1?8:lerp(9,13,n));
    }
    if(v('tongue')>.05){
      const s=v('tongue'),ty=open*.72+corner*.1;
      c.beginPath();c.moveTo(-20,ty-6);c.lineTo(-20*s,ty+34*s);c.quadraticCurveTo(0,ty+62*s,20*s,ty+34*s);c.lineTo(20,ty-6);
      c.closePath();fillStroke(c,'#f4777c',9,INK);line(c,0,ty+2,0,ty+30*s,6,'#b9434f');
    }
    mouthOver(c,f,shapeOf);
    c.restore();
    // Tears, sweat and the other symbols all loop from absolute time.
    if(v('stream')>.04){
      const s=v('stream');
      c.save();rim(c,f,184);c.clip();
      for(const {side,x,y} of eyes){
        const x0=x+side*13,top=y+(openAll>.2?RY*.90:18),wd=17*s;
        const end=lerp(top,195,s);
        c.beginPath();c.moveTo(x0-wd*.7,top);c.quadraticCurveTo(x0+side*6-wd,(top+end)/2,x0+side*4-wd*1.15,end);
        c.lineTo(x0+side*4+wd*1.15,end);c.quadraticCurveTo(x0+side*6+wd,(top+end)/2,x0+wd*.7,top);c.closePath();fillStroke(c,blue,6,deep);
        for(let i=0;i<2;i++){const u=(t*1.35+i/2+(side>0?.23:0))%1;line(c,x0+side*4,lerp(top+8,end,u),x0+side*4,lerp(top+8,end,u)+20,7,'rgba(255,255,255,.9)')}
      }
      c.restore();
      for(const {side,x} of eyes)for(let i=0;i<2;i++){
        const u=(t*1.25+i/2+(side>0?.31:0))%1;
        drop(c,x+side*17,170+u*u*150,16*s,(1-u)*s);
      }
    }
    if(v('sob')>.04)for(const {side,x} of eyes)for(let i=0;i<4;i++){
      const u=(t*1.45+i/4+(side>0?.12:0))%1,far=.7+.3*(i%2);
      drop(c,x+side*(66+180*u*far),-20-170*u*(1.25-u)*far*2+90*u*u,lerp(26,15,u)*v('sob'),clamp((1-u)*3),side*lerp(-1.0,-2.6,u));
    }
    if((v('happy')>.5||v('shut')>.5)&&v('well')>.05)for(const {side,x,y} of eyes)drop(c,x+side*50,y+7+5*sin(t*11),18*v('well'),1,-side*.7);
    if(v('sweat')>.04){
      const s=v('sweat'),u=(t*.55)%1;
      drop(c,150-6*u,-92+62*smooth(u*1.2),29*s,clamp((1-u)*4)*s,-.18);
      if(s>.9)for(let i=0;i<3;i++){
        const p=(t*1.3+i/3)%1,a=-2.55+i*.98,d=205+72*p;
        drop(c,cos(a)*d,sin(a)*d,19,clamp((1-p)*2.5),a+PI/2+PI);
      }
    }
    if(v('vein')>.04){
      const s=(1+.13*sin(t*14))*v('vein');
      c.save();c.translate(128,-116);c.scale(s,s);c.rotate(.2);
      for(const [w,col] of [[24,'#fff6ea'],[13,'#d3202b']])for(let i=0;i<4;i++){
        c.save();c.rotate(i*PI/2);c.beginPath();c.moveTo(9,37);c.quadraticCurveTo(10,10,37,9);stroke(w,col);c.restore();
      }
      c.restore();
      for(const side of [-1,1])for(let i=0;i<2;i++){
        const u=(t*1.1+i/2)%1,a=clamp(u*6)*(1-u)*v('vein');
        c.save();c.globalAlpha*=a;const px=side*(200+62*u),py=-40-80*u,r=17+19*u;
        for(const [grow,col] of [[6,INK],[-4,'#fff']]){
          c.beginPath();for(const [k,l,m] of [[0,0,1],[side*.9,-.35,.72],[side*.2,-.9,.66]]){const R=max(1,m*r+grow);c.moveTo(px+k*r+R,py+l*r);c.arc(px+k*r,py+l*r,R,0,TAU)}
          c.fillStyle=col;c.fill();
        }
        c.restore();
      }
    }
    if(v('doze')>.04){
      const s=v('doze'),r=(21+13*sin(t*1.5))*s;
      ellipse(c,turn+33+r*.6,34+r*.4,r,r*.96);fillStroke(c,'rgba(170,222,246,.82)',6,deep);
      ellipse(c,turn+33+r*.3,34,r*.2,r*.15,-.5);c.fillStyle='#fff';c.fill();
      const mirror=c.getTransform().a<0?-1:1;
      for(let i=0;i<3;i++){
        const u=(t*.42+i/3)%1,z=(15+22*u)*s;
        c.save();c.globalAlpha*=clamp(u*5)*clamp((1-u)*3);c.translate(150+74*u+12*sin(u*7),-150-150*u);c.scale(mirror,1);
        for(const [w,col] of [[21,'#fffaf0'],[10,'#3b5aa8']]){c.beginPath();c.moveTo(-z*.7,-z*.8);c.lineTo(z*.7,-z*.8);c.lineTo(-z*.7,z*.8);c.lineTo(z*.7,z*.8);stroke(w,col)}
        c.restore();
      }
    }
    if(v('sparkle')>.04)for(const [x,y,r,p] of [[196,-128,38,0],[238,-62,22,1.6],[-206,-104,26,3]]){
      const s=1.25*r*v('sparkle')*(.78+.22*sin(t*5+p));star(c,x,y,s);fillStroke(c,'#ffd84e',7,INK);
    }
    if(v('heart')>.5)for(let i=0;i<3;i++){
      const u=(t*.6+i/3)%1;c.save();c.globalAlpha*=clamp(u*5)*clamp((1-u)*3);
      heart(c,(i-1)*150+22*sin(u*6+i),-175-130*u,20+9*i%14);fillStroke(c,'#ee3f58',7,INK);c.restore();
    }
    signs(c,f,{v,t,turn,mx,my:my+v('jaw'),w,near:eyes[0].x});
    c.restore();
  }
  return Object.freeze({names:listed,alias:Object.freeze({...alias}),keys:Object.freeze(keys),
    at:Object.freeze(at),has,resolve,values:n=>values(n).slice(),sample,blinkAt,head,skinArt,draw,
    parts:Object.freeze({reader,rim,reach,eyeScale,oddEye,beadEye,cheeks,mouthArt,mouthOver,signs})});
})();
