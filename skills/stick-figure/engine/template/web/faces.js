// Face identity: the parts of a face that stay the same while the expression
// changes. One object in the actor style is enough:
//   style:{face:{eyes:'uykulu',nose:'patates',head:'armut'}}
//   style:{character:'memur',face:{mouth:'altin'}}   keeps the rest of memur
//   style:{face:{seed:42}}      the same random face every time
//   style:{face:{preset:'dede'}}  borrow a face; preset:'klasik' is the plain one
// Head art uses 1/1000 units around the skull centre, radius 190, facing +x.
// The upper half of every head stays an ellipse and is scaled together with
// hair, hats and beards, so everything worn on a head keeps fitting.
const StickFaces=(()=>{
  'use strict';
  const {sin,cos,min,max,abs,PI,round}=Math;
  const rgb=h=>{const s=h.slice(1),n=parseInt(s.length===3?s.replace(/./g,'$&$&'):s,16);return [n>>16,n>>8&255,n&255]};
  const blend=(a,b,u)=>{const p=rgb(a),q=rgb(b);return '#'+p.map((v,i)=>round(lerp(v,q[i],u)).toString(16).padStart(2,'0')).join('')};
  const dark=(c,u)=>blend(c,'#1d1230',u);

  // --------------------------------------------------------------- tables
  // Eye numbers bend the expression vector; flags add drawn details.
  const eyes={
    plain:{},big:{x:1.20,y:1.24},small:{x:.66,y:.68,pupil:1.12},tall:{x:.80,y:1.26,pupil:1.1},
    bulging:{x:1.28,y:1.30,pupil:.60,ring:true},beady:{beady:true},sleepy:{lid:.40,lidLow:.06},
    narrow:{x:1.06,y:.56,pupil:1.05},uneven:{big:.80},crossed:{cross:true,x:1.08,y:1.08,pupil:.80},
    droopy:{lid:.24,slant:.34,angle:.20},lashes:{lashes:true},baggy:{bags:true}
  };
  const brows={plain:{},thin:{},bushy:{},unibrow:{},arched:{up:9},short:{},sharp:{angle:-.16},straight:{},droopy:{angle:.34,up:4},none:{}};
  const noses={button:{},potato:{},hook:{},pointy:{},upturned:{},droopy:{},wide:{},ball:{},big:{},line:{},long:{},none:{}};
  // show: a relaxed smile opens far enough to see the teeth.
  const mouths={plain:{},buck:{out:true},gap:{out:true},snaggle:{out:true},braces:{show:true,w:1.22},gold:{show:true,w:1.18},missing:{show:true,w:1.22},
    full:{lips:'#d9777c'},lipstick:{lips:'#d8203f',w:.92},small:{w:.62},wide:{w:1.42}};
  // kx,ky scale the whole head; j is the jaw radius at 0, 22.5, 45, 67.5 and
  // 90 degrees below the ear line.
  const heads={
    round:{kx:1,ky:1,j:[1,1,1,1,1]},oval:{kx:.90,ky:1.07,j:[1,.985,.97,.99,1.03]},
    square:{kx:1.01,ky:.96,j:[1.03,1.08,1.20,1.10,1.02]},pear:{kx:.95,ky:1.01,j:[1.08,1.17,1.25,1.19,1.11]},
    long:{kx:.83,ky:1.12,j:[1,1.01,1.05,1.14,1.20]},egg:{kx:1.05,ky:1.03,j:[1,.93,.86,.93,1.06]},
    wide:{kx:1.20,ky:.88,j:[1,1.03,1.04,1.01,.98]},chin:{kx:.96,ky:1,j:[1,.975,1.01,1.15,1.24],cleft:true},
    jowl:{kx:1.03,ky:.97,j:[1.05,1.125,1.19,1.08,1.03],fold:true}
  };
  const ears={plain:{},big:{x:47,y:60,out:26},small:{x:22,y:28,out:4},pointed:{x:34,y:44,out:18,tip:true},long:{x:30,y:58,out:12,drop:24}};
  const marks={freckles:{},mole:{},wrinkles:{},scar:{},rosy:{},dimples:{},plaster:{},blackeye:{},pimple:{},beautyspot:{}};
  const irises={brown:'#8a5230',blue:'#3f9be0',green:'#46ad55',hazel:'#b08a2e',grey:'#8fa3b5',amber:'#e0902a',violet:'#9a63d6',red:'#d23b3b'};
  const alias={
    eyes:{duz:'plain',iri:'big',buyuk:'big',kucuk:'small',uzun:'tall',oval:'tall',patlak:'bulging',boncuk:'beady',uykulu:'sleepy',kisik:'narrow',esitsiz:'uneven',
      sasi:'crossed',dusuk:'droopy',kirpikli:'lashes',torbali:'baggy',bags:'baggy'},
    brows:{duz:'straight',sade:'plain',ince:'thin',gur:'bushy',kalin:'bushy',tekkas:'unibrow',bitisik:'unibrow',kavisli:'arched',kisa:'short',sivri:'sharp',catik:'sharp',dusuk:'droopy',yok:'none'},
    nose:{dugme:'button',patates:'potato',kanca:'hook',kemerli:'hook',sivri:'pointy',kalkik:'upturned',sarkik:'droopy',yassi:'wide',top:'ball',kirmizi:'ball',buyuk:'big',cizgi:'line',uzun:'long',yok:'none'},
    mouth:{sade:'plain',tavsan:'buck',ayrik:'gap',carpik:'snaggle',telli:'braces',tel:'braces',altin:'gold',eksik:'missing',disisiz:'missing',dolgun:'full',ruj:'lipstick',rujlu:'lipstick',kucuk:'small',genis:'wide'},
    head:{yuvarlak:'round',kare:'square',armut:'pear',uzun:'long',yumurta:'egg',genis:'wide',basik:'wide',cene:'chin',ceneli:'chin',gidik:'jowl',gidikli:'jowl'},
    ears:{sade:'plain',kepce:'big',buyuk:'big',kucuk:'small',sivri:'pointed',sarkik:'long',uzun:'long'},
    marks:{cil:'freckles',cilli:'freckles',ben:'mole',kirisik:'wrinkles',yara:'scar',alyanak:'rosy',gamze:'dimples',bant:'plaster',morgoz:'blackeye',sivilce:'pimple',guzellikbeni:'beautyspot'},
    iris:{kahve:'brown',kahverengi:'brown',mavi:'blue',yesil:'green',ela:'hazel',gri:'grey',kehribar:'amber',mor:'violet',kirmizi:'red'}
  };
  const tables={eyes,brows,nose:noses,mouth:mouths,head:heads,ears,marks,iris:irises};
  const list=['eyes','brows','nose','mouth','head','ears','marks','iris'],spec=[...list,'browColor','seed','preset'];
  // The first drawFace vectors use the same two words for expressions.
  const legacy={eyes:new Set(['normal','wide','happy','squint','spiral','smug','half','x']),mouth:new Set(['smile','o','grin','teeth','smirk','frown','flat'])};
  const keyOf=(kind,v)=>{
    const k=alias[kind][v]??v;
    if(!Object.hasOwn(tables[kind],k))throw RangeError('Unknown face '+kind+' '+v);
    return k;
  };

  // ------------------------------------------------------- the known cast
  const presets={
    klasik:{},
    memur:{head:'long',eyes:'baggy',brows:'droopy',nose:'droopy',ears:'big',iris:'brown'},
    ciftci:{head:'square',eyes:'small',brows:'bushy',nose:'ball',mouth:'missing',marks:'rosy'},
    asker:{head:'chin',eyes:'narrow',brows:'straight',nose:'line',marks:'scar',iris:'grey'},
    doktor:{head:'oval',eyes:['sleepy','baggy'],brows:'thin',nose:'pointy',iris:'blue'},
    romali:{head:'egg',eyes:'droopy',brows:'arched',nose:'hook',mouth:'small',iris:'hazel'},
    lejyoner:{head:'square',eyes:'beady',brows:'unibrow',nose:'wide',mouth:'snaggle',marks:'plaster'},
    magara:{head:'wide',eyes:'uneven',brows:'unibrow',nose:'potato',mouth:'snaggle',iris:'amber'},
    pijamali:{head:'pear',eyes:['big','baggy'],brows:'short',nose:'button',iris:'blue'},
    patron:{head:'jowl',eyes:'beady',brows:'sharp',nose:'big',mouth:'gold'},
    sef:{head:'wide',eyes:'tall',brows:'thin',nose:'ball',marks:'rosy',iris:'green'},
    ogrenci:{head:'egg',eyes:'big',brows:'straight',nose:'button',mouth:'braces',marks:'freckles',ears:'big',iris:'green'},
    kiz:{head:'round',eyes:['big','lashes'],brows:'thin',nose:'upturned',mouth:'gap',marks:'freckles',iris:'blue'},
    teyze:{head:'pear',eyes:'lashes',brows:'arched',nose:'big',mouth:'lipstick',marks:'beautyspot',iris:'hazel'},
    nine:{head:'oval',eyes:'small',brows:'short',nose:'hook',mouth:'missing',marks:'wrinkles',iris:'blue'},
    kral:{head:'jowl',eyes:'bulging',brows:'bushy',nose:'upturned',marks:'rosy',iris:'green'},
    dede:{head:'egg',eyes:'narrow',brows:'bushy',nose:'potato',ears:'long',marks:'wrinkles'},
    hakim:{head:'chin',eyes:'droopy',brows:'sharp',nose:'hook',mouth:'wide',marks:'mole',iris:'grey'},
    profesor:{head:'egg',eyes:'crossed',brows:'bushy',nose:'long',mouth:'buck',ears:'big',iris:'violet'},
    genc:{head:'round',eyes:'sleepy',brows:'straight',nose:'line',mouth:'gap',marks:'pimple',iris:'brown'},
    sairane:{head:'long',eyes:['tall','lashes'],brows:'droopy',nose:'pointy',mouth:'small',marks:'mole',iris:'violet'},
    // Second cast. Same rule: no two share a head, an eye and a nose.
    baba:{head:'round',eyes:'droopy',brows:'bushy',nose:'big',iris:'brown'},
    baba2:{head:'pear',eyes:'baggy',brows:'thin',nose:'potato',mouth:'gap',iris:'green'},
    dede2:{head:'long',eyes:'small',brows:'bushy',nose:'droopy',ears:'big',marks:'wrinkles',iris:'blue'},
    dede3:{head:'jowl',eyes:'narrow',brows:'droopy',nose:'ball',marks:['wrinkles','rosy']},
    bakkal:{head:'square',eyes:'tall',brows:'unibrow',nose:'potato',iris:'brown'},
    muhtar:{head:'chin',eyes:'sleepy',brows:'arched',nose:'hook',mouth:'gold',iris:'hazel'},
    taksici:{head:'jowl',eyes:'baggy',brows:'unibrow',nose:'droopy',mouth:'snaggle',iris:'hazel'},
    kurye:{head:'long',eyes:'bulging',brows:'short',nose:'upturned',mouth:'buck',marks:'freckles',iris:'green'},
    influencer:{head:'egg',eyes:['big','lashes'],brows:'arched',nose:'button',mouth:'full',marks:'beautyspot',iris:'violet'},
    hirsiz:{head:'wide',eyes:'beady',brows:'sharp',nose:'pointy',mouth:'missing'},
    polis:{head:'square',eyes:'sleepy',brows:'straight',nose:'big',iris:'blue'},
    itfaiyeci:{head:'chin',eyes:'big',brows:'bushy',nose:'wide',mouth:'wide',marks:'rosy',iris:'brown'},
    berber:{head:'oval',eyes:'narrow',brows:'arched',nose:'line',mouth:'gold',iris:'green'},
    fotografci:{head:'wide',eyes:'crossed',brows:'thin',nose:'long',ears:'big',iris:'hazel'},
    gelin:{head:'oval',eyes:['big','lashes'],brows:'thin',nose:'button',mouth:'lipstick',marks:'rosy',iris:'green'},
    damat:{head:'chin',eyes:'plain',brows:'sharp',nose:'pointy',marks:'dimples',iris:'blue'},
    sporcu:{head:'square',eyes:'big',brows:'short',nose:'line',mouth:'wide',marks:'plaster',iris:'amber'},
    yuzucu:{head:'long',eyes:'plain',brows:'none',nose:'hook',mouth:'missing',ears:'big'},
    astronot:{head:'round',eyes:'tall',brows:'straight',nose:'wide',mouth:'braces',iris:'blue'},
    buyucu:{head:'long',eyes:'uneven',brows:'bushy',nose:'long',ears:'pointed',marks:'wrinkles',iris:'violet'},
    korsan:{head:'square',eyes:'droopy',brows:'unibrow',nose:'ball',mouth:'gold',marks:'scar',iris:'amber'},
    ninja:{head:'egg',eyes:'narrow',brows:'sharp',nose:'button',mouth:'small',iris:'red'},
    iskadini:{head:'chin',eyes:['narrow','lashes'],brows:'arched',nose:'pointy',mouth:'lipstick',iris:'grey'},
    hemsire:{head:'round',eyes:['tall','lashes'],brows:'short',nose:'upturned',mouth:'full',marks:'dimples',iris:'hazel'},
    guvenlik:{head:'jowl',eyes:'sleepy',brows:'bushy',nose:'wide',marks:'mole',iris:'brown'},
    cayci:{head:'egg',eyes:'bulging',brows:'droopy',nose:'droopy',ears:'big',marks:'dimples',iris:'brown'},
    emlakci:{head:'oval',eyes:'beady',brows:'arched',nose:'pointy',mouth:['gold','wide']},
    spiker:{head:'square',eyes:['plain','lashes'],brows:'straight',nose:'upturned',mouth:'wide',marks:'beautyspot',iris:'blue'},
    kapici:{head:'pear',eyes:'uneven',brows:'short',nose:'hook',mouth:'buck',iris:'grey'},
    komsu_teyze:{head:'jowl',eyes:'big',brows:'thin',nose:'droopy',mouth:'lipstick',marks:'mole',iris:'green'},
    komsu_teyze2:{head:'long',eyes:['sleepy','lashes'],brows:'sharp',nose:'hook',mouth:'small',marks:'wrinkles',iris:'grey'},
    komsu_teyze3:{head:'wide',eyes:['uneven','lashes'],brows:'droopy',nose:'potato',mouth:'full',marks:'rosy',iris:'amber'},
    cocuk:{head:'round',eyes:'uneven',brows:'short',nose:'ball',mouth:'missing',marks:'plaster',iris:'brown'},
    cocuk_kiz:{head:'pear',eyes:['tall','lashes'],brows:'arched',nose:'button',mouth:'buck',marks:'freckles',iris:'violet'},
    ergen:{head:'long',eyes:'narrow',brows:'unibrow',nose:'big',mouth:'braces',marks:'pimple',iris:'green'},
    toddler:{head:'wide',eyes:'big',brows:'none',nose:'button',mouth:'gap',marks:'rosy',iris:'blue'},
    antik_kahin:{head:'oval',eyes:'crossed',brows:'thin',nose:'hook',marks:'wrinkles',iris:'violet'},
    viking:{head:'square',eyes:'small',brows:'sharp',nose:'droopy',mouth:'snaggle',marks:'scar',iris:'blue'},
    kraliyet_kadini:{head:'egg',eyes:['droopy','lashes'],brows:'thin',nose:'long',mouth:'lipstick',marks:'beautyspot',iris:'blue'},
    muzisyen:{head:'jowl',eyes:'sleepy',brows:'thin',nose:'line',mouth:'gap',iris:'amber'},
    samuray:{head:'chin',eyes:'small',brows:'unibrow',nose:'droopy',marks:'scar',iris:'brown'},
    korsan_kadin:{head:'round',eyes:['narrow','lashes'],brows:'sharp',nose:'hook',mouth:'snaggle',marks:'scar',iris:'green'},
    cocuk_ikiz:{head:'chin',eyes:'tall',brows:'droopy',nose:'wide',mouth:'gap',ears:'big',iris:'amber'},
    nine2:{head:'pear',eyes:'droopy',brows:'none',nose:'long',mouth:'missing',marks:'wrinkles',iris:'hazel'}
  };
  const seedOf=v=>{let h=2166136261;for(const ch of String(v))h=Math.imul(h^ch.charCodeAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822519);return (h^h>>>13)>>>0||1};
  const drawn=new Map();
  // The same seed (number or text) always gives the same face.
  function random(seed){
    const id=String(seed);if(drawn.has(id))return structuredClone(drawn.get(id));
    const r=rng(seedOf(id));for(let i=0;i<4;i++)r();
    const pick=a=>a[min(a.length-1,Math.floor(r()*a.length))],odds=(p,v)=>r()<p?v:null;
    const out={head:pick(['round','oval','square','pear','long','egg','wide','chin','jowl']),
      eyes:pick(['big','small','tall','bulging','beady','sleepy','narrow','uneven','crossed','droopy',['plain','lashes'],['plain','baggy'],['big','lashes'],['sleepy','baggy']]),
      brows:pick(['thin','bushy','unibrow','arched','short','sharp','straight','droopy']),
      nose:pick(['button','potato','hook','pointy','upturned','droopy','wide','ball','big','line','long']),
      mouth:pick(['plain','plain','buck','gap','snaggle','braces','gold','missing','full','lipstick','small','wide'])};
    const mark=odds(.62,pick(['freckles','mole','wrinkles','scar','rosy','plaster','pimple','beautyspot','freckles']));
    const ear=odds(.40,pick(['big','big','long','pointed'])),iris=odds(.8,pick(['brown','blue','green','hazel','grey','amber','violet']));
    if(mark)out.marks=mark;if(ear)out.ears=ear;if(iris)out.iris=iris;
    drawn.set(id,out);return structuredClone(out);
  }
  function preset(name){
    const k=name==='plain'||name==='classic'?'klasik':name;
    if(!Object.hasOwn(presets,k))throw RangeError('Unknown face preset '+name);
    return structuredClone(presets[k]);
  }

  // ------------------------------------------------------------- resolving
  const known=(kind,v)=>v!=null&&v!==false&&!(typeof v==='string'&&legacy[kind]?.has(v));
  const carries=f=>!!f&&typeof f==='object'&&spec.some(k=>known(k,f[k]));
  const wants=o=>!!o.faceId||!!o.face?.id||carries(o.face);
  function compile(q,hair){
    const id={},bend={x:1,y:1,pupil:1,lid:0,lidLow:0,slant:0,angle:0,up:0,big:0,w:1};
    const many=(kind,v)=>(Array.isArray(v)?v:[v]).filter(x=>x!=null&&x!==false).map(x=>keyOf(kind,x));
    for(const k of many('eyes',q.eyes))for(const [a,v] of Object.entries(eyes[k])){
      if(v===true)id[a]=true;else if(['x','y','pupil'].includes(a))bend[a]*=v;else bend[a]+=v;
    }
    const b=many('brows',q.brows)[0];if(b&&b!=='plain'){id.brows=b;for(const [a,v] of Object.entries(brows[b]))bend[a]+=v}
    id.browColor=q.browColor??hair??'#4a352d';
    const n=many('nose',q.nose)[0];if(n)id.nose=n;
    id.teeth=[];
    for(const k of many('mouth',q.mouth)){
      const m=mouths[k];bend.w*=m.w??1;if(m.lips)id.lips=q.lips??m.lips;if(m.show||m.out)id.teeth.push(k);if(m.show)id.show=true;
    }
    const h=many('head',q.head)[0];if(h)id.head={key:h,...heads[h]};
    const e=many('ears',q.ears)[0];if(e&&e!=='plain')id.ears=ears[e];
    id.marks=many('marks',q.marks);
    if(q.iris){id.iris=/^#/.test(q.iris)?q.iris:irises[keyOf('iris',q.iris)]}
    id.bend=bend;return id;
  }
  // Split a style into the moving face and the identity. `human` is set by the
  // wardrobe, whose cast has faces of its own.
  function prepare(o,human=false){
    if(o.faceId!==undefined)return o;
    const f=o.face,own={},rest={};
    if(f?.id)return {...o,faceId:f.id};
    if(f&&typeof f==='object')for(const [k,v] of Object.entries(f)){
      if(!spec.includes(k)){rest[k]=v;continue}
      if(typeof v==='string'&&legacy[k]?.has(v))rest[k]=v;else if(v!=null)own[k]=v;
    }
    let base=null,auto=false;
    if(own.preset!=null)base=preset(own.preset);
    else if(own.seed!=null)base=random(own.seed);
    else if(human&&o.character){auto=!Object.hasOwn(presets,o.character)&&!human.face;base=auto?random(o.character):human.face??preset(o.character)}
    if(auto&&(o.beard??human.beard)&&['lipstick','full'].includes(base.mouth))base.mouth='plain';
    const q={...base,...own};
    if(!list.some(k=>q[k]!=null))return {...o,face:Object.keys(rest).length?rest:f&&Object.keys(own).length?undefined:f,faceId:null};
    const hair=o.hair??human?.hair,id=compile(q,typeof hair==='object'?hair?.color:null);
    // A nose given next to the face, as before, wins over the identity.
    if(o.nose!=null)id.nose=null;
    return {...o,face:Object.keys(rest).length?rest:undefined,faceId:id};
  }
  // Bend one frame of acting. Wide-open and shut eyes keep their reading.
  function tune(f,id,hat){
    if(hat&&f?.acting&&f.hat!==hat)f={...f,hat};
    if(!f?.acting||f.tuned)return f;
    const at=StickExpressions.at,stare=f.acting[at.stare]??0;
    if(!id&&!(stare>0))return f;
    const g={...f,tuned:true},a=g.acting=f.acting.slice();
    if(stare>0){g.look=f.look.map(v=>v*(1-stare));if(f.yaw!=null)g.yaw=f.yaw*(1-stare)}
    if(!id)return g;
    g.id=id;const b=id.bend,startled=clamp((a[at.ry]-48)/12);
    const small=v=>lerp(v,1,startled*.55);
    a[at.rx]=min(max(a[at.rx],60),a[at.rx]*(b.x<1?small(b.x):b.x));a[at.ry]=min(max(a[at.ry],66),a[at.ry]*(b.y<1?small(b.y):b.y));
    if(b.pupil!==1)a[at.pupil]*=lerp(b.pupil,1,startled);
    const calm=(1-startled)*(1-clamp(a[at.shine]));
    a[at.lid]+=b.lid*calm*(1-a[at.lid]);a[at.lidLow]+=b.lidLow*calm;a[at.lidAngle]+=b.slant*(1-startled);
    a[at.angle]+=b.angle;a[at.up]+=b.up;a[at.bigOne]=max(a[at.bigOne],b.big);
    a[at.w]=a[at.w]<1?a[at.w]:min(max(a[at.w],88),a[at.w]*b.w);
    if(id.show&&a[at.w]>=25)a[at.open]=max(a[at.open],30*clamp((-a[at.drop]-3)/7));
    return g;
  }

  // ------------------------------------------------------------------ head
  const scale=(id,S=0)=>id?.head?[1+(id.head.kx-1)*(1-.45*S),id.head.ky]:[1,1];
  function jaw(j,a){
    // Catmull-Rom through the five radii, mirrored at both ends.
    const u=clamp(a/(PI/2))*4,i=min(3,Math.floor(u)),v=u-i,p=k=>k<0?2*j[0]-j[1]:k>4?j[8-k]:j[k];
    const [q,r,s,t]=[p(i-1),p(i),p(i+1),p(i+2)];
    return r+.5*v*(s-q+v*(2*q-5*r+4*s-t+v*(3*(r-s)+t-q)));
  }
  // Radius at angle a, clockwise from the face side. Wide jaws fade out softly
  // above the ear line. S is 1 in profile, where the nape stays round.
  function radius(j,a,S){
    const down=a<=PI,b=down?a:TAU-a,back=b>PI/2,d=back?PI-b:b,keep=back?1-.88*S*clamp((b-PI/2)/.7):1;
    return 1+(down?jaw(j,d)-1:(j[0]-1)*(1-clamp(d/.75))**2)*keep;
  }
  // How far the profile sticks out beyond a round head at nose height.
  const edge=id=>id?.head?190*(radius(id.head.j,.15,1)-1):0;
  function rim(c,id,R,S=0){
    const h=id?.head;c.beginPath();
    if(!h){c.arc(0,0,R,0,TAU);return}
    for(let i=0;i<72;i++){const a=TAU*i/72,r=R*radius(h.j,a,S);c.lineTo(r*cos(a),r*sin(a))}
    c.closePath();
  }
  function ear(c,s,e,skin){
    c.save();c.translate(s*(178+e.out),12+(e.drop??0)*.5);c.rotate(s*.14);
    if(e.tip){c.beginPath();c.moveTo(-s*e.x,e.y*.7);c.quadraticCurveTo(-s*e.x,-e.y*.7,s*e.x*1.5,-e.y*1.7);c.quadraticCurveTo(s*e.x*1.4,e.y*.6,-s*e.x,e.y*.9);c.closePath()}
    else ellipse(c,0,0,e.x,e.y);
    fillStroke(c,skin,15);
    c.beginPath();c.ellipse(s*e.x*.10,0,e.x*.48,e.y*.55,0,s>0?-2.0:PI-1.1,s>0?1.1:PI+2.0);c.lineWidth=9;c.strokeStyle=dark(skin,.38);c.lineCap='round';c.stroke();c.restore();
  }
  function skull(c,id,{skin,shade,S=0,ears:show=true,back=false}){
    if(show&&id.ears&&S<.3)for(const s of [-1,1])ear(c,s,id.ears,skin);
    rim(c,id,190,S);c.fillStyle=skin;c.fill();
    c.save();rim(c,id,190,S);c.clip();
    c.beginPath();c.rect(-400,-400,800,900);c.fillStyle=shade;
    // Everything outside the shifted outline is in shade.
    const h=id.head,R=190;
    for(let i=0;i<72;i++){const a=TAU*i/72,r=R*(h?radius(h.j,a,S):1);c[i?'lineTo':'moveTo'](-45+r*cos(a),-40+r*sin(a))}
    c.closePath();c.fill('evenodd');c.restore();
    rim(c,id,190,S);fillStroke(c,null,18);
    if(h?.cleft&&S<.5&&!back)line(c,8,190*h.j[4]-34,8,190*h.j[4]-16,9,dark(skin,.5));
    if(h?.fold&&!back){c.beginPath();c.moveTo(-70+60*S,158);c.quadraticCurveTo(10+60*S,184,88+30*S,156);c.lineWidth=9;c.strokeStyle=dark(skin,.42);c.lineCap='round';c.stroke()}
  }

  // ------------------------------------------------------------------ nose
  const curve=(c,p)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=6)c.bezierCurveTo(p[i],p[i+1],p[i+2],p[i+3],p[i+4],p[i+5])};
  const lumps=(c,l,fill)=>{for(const [d,col] of [[6,INK],[-6,fill]]){c.beginPath();for(const [x,y,r] of l){c.moveTo(x+r+d,y);c.arc(x,y,r+d,0,TAU)}c.fillStyle=col;c.fill()}};
  const front={
    button:[0,(c,f)=>{ellipse(c,0,0,21,17);fillStroke(c,f,11)}],
    potato:[0,(c,f)=>{lumps(c,[[-22,8,21],[24,8,22],[0,-6,30],[2,14,22]],f);for(const [x,y] of [[-10,-14],[10,-8],[-2,4]]){circle(c,x,y,3.5);c.fillStyle=dark(f,.3);c.fill()}}],
    hook:[-6,(c,f)=>{curve(c,[-14,-42,26,-40,56,-4,40,26,32,40,16,20,6,24,-6,32,-28,24,-20,6,-14,-8,-16,-22,-14,-42]);c.closePath();fillStroke(c,f,11)}],
    pointy:[0,(c,f)=>{curve(c,[-18,-18,18,-18,58,-2,84,12,92,20,80,27,66,27,36,28,4,30,-16,24,-30,14,-30,-12,-18,-18]);c.closePath();fillStroke(c,f,11)}],
    upturned:[-2,(c,f)=>{curve(c,[-26,14,-32,-8,-8,-18,2,-28,20,-38,38,-22,32,-4,28,20,-18,32,-26,14]);c.closePath();fillStroke(c,f,11);for(const [x,y] of [[-7,7],[15,0]]){ellipse(c,x,y,6.5,5.5,-.4);c.fillStyle=INK;c.fill()}}],
    droopy:[-16,(c,f)=>{curve(c,[-10,-34,12,-36,18,-8,28,14,40,46,14,62,0,57,-22,52,-24,22,-14,0,-9,-12,-12,-22,-10,-34]);c.closePath();fillStroke(c,f,11)}],
    wide:[2,(c,f)=>{curve(c,[-20,-15,-8,-25,8,-25,20,-15,56,-18,62,24,30,23,14,27,-14,27,-30,23,-62,24,-56,-18,-20,-15]);c.closePath();fillStroke(c,f,11);for(const s of [-1,1]){ellipse(c,s*21,11,9,5.5,s*.25);c.fillStyle=INK;c.fill()}}],
    ball:[-2,(c,f)=>{circle(c,0,0,31);fillStroke(c,blend(f,'#e8392f',.82),12);ellipse(c,-10,-11,9,6,-.6);c.fillStyle='#fff';c.fill()}],
    big:[-6,(c,f)=>{curve(c,[-14,-46,24,-46,66,10,52,30,38,50,-24,50,-38,30,-46,14,-26,-8,-14,-46]);c.closePath();fillStroke(c,f,11);c.beginPath();c.arc(-22,28,11,PI*.9,PI*1.75);c.lineWidth=8;c.strokeStyle=dark(f,.45);c.stroke()}],
    line:[-4,(c)=>{c.beginPath();c.moveTo(-6,-26);c.quadraticCurveTo(38,10,18,16);c.quadraticCurveTo(4,20,-8,15);c.lineWidth=12;c.strokeStyle=INK;c.lineCap='round';c.lineJoin='round';c.stroke()}],
    long:[0,(c,f)=>{c.beginPath();c.ellipse(16,2,52,20,.16,0,TAU);fillStroke(c,f,11)}]
  };
  // Profiles start and end inside the face; only the outside is inked.
  const profile={
    button:[-14,-20,28,-20,28,22,-14,20],potato:[-14,-30,8,-62,54,-58,56,-30,92,-26,92,16,60,18,48,48,4,46,-10,32],hook:[-16,-50,44,-46,78,12,46,32,30,34,14,14,-12,22],
    pointy:[-14,-20,24,-18,62,-4,88,10,96,24,50,27,-12,25],upturned:[-14,-12,8,-12,28,-42,42,-24,50,2,16,24,-12,24],droopy:[-16,-36,34,-34,58,14,46,58,34,76,10,54,-10,24],
    wide:[-14,-20,40,-20,46,28,-14,28],big:[-16,-48,54,-54,98,14,62,34,34,46,4,38,-10,32],line:[-14,-26,4,-18,40,8,26,14,14,18,2,18,-12,18],long:[-14,-20,60,-16,116,6,96,24,70,34,20,28,-12,24]
  };
  // x,y is the root of the nose; u<1 while the head is still turning.
  function nose(c,id,{x,y,skin,red=0,side=false,u=1}){
    if(!id?.nose||id.nose==='none')return;
    const fill=blend(blend(skin,'#f0997f',.42),'#e23b34',.75*clamp(red));
    c.save();c.translate(x,y);
    if(!side){const [dy,art]=front[id.nose];c.translate(0,dy);art(c,fill)}
    else{
      c.scale(max(.05,u),1);
      if(id.nose==='ball'){circle(c,18,0,31);fillStroke(c,blend(fill,'#e8392f',.82),12);ellipse(c,10,-12,8,5,-.6);c.fillStyle='#fff';c.fill()}
      else{
        const p=profile[id.nose];curve(c,p);c.fillStyle=id.nose==='line'?skin:fill;c.fill();curve(c,p);c.lineWidth=13;c.strokeStyle=INK;c.lineCap='round';c.lineJoin='round';c.stroke();
        if(id.nose==='upturned'){ellipse(c,30,-4,7,5,-.8);c.fillStyle=INK;c.fill()}
      }
    }
    c.restore();
  }

  // ------------------------------------------------------------- skin marks
  // near is the eye next to the camera; S is 0 in front and 1 in profile.
  function marksOn(c,id,{turn=0,S=0,near=-73,skin='#f6f2ea',eyeY=-10}={}){
    if(!id?.marks.length)return;
    const px=x=>lerp(x+turn*.7,near+(x+73)*.62,S),seen=x=>S<.35||x<30,has=k=>id.marks.includes(k);
    const crease=(p,w=8)=>{c.beginPath();c.moveTo(p[0],p[1]);c.quadraticCurveTo(p[2],p[3],p[4],p[5]);c.lineWidth=w;c.strokeStyle=dark(skin,.46);c.lineCap='round';c.stroke()};
    if(has('rosy'))for(const s of [-1,1])if(seen(s*118)){ellipse(c,px(s*120),58,37*lerp(1,.75,S),29);c.fillStyle='rgba(238,72,66,.58)';c.fill()}
    if(has('blackeye')){ellipse(c,px(-76),eyeY+8,70*lerp(1,.75,S),66);c.fillStyle='rgba(94,62,140,.55)';c.fill()}
    if(has('freckles'))for(const s of [-1,1])for(const [x,y] of [[88,44],[112,38],[136,46],[100,62],[124,64],[66,54]])if(seen(s*x)){circle(c,px(s*x),y,6.6);c.fillStyle='#bf6f3a';c.fill()}
    if(has('wrinkles')){
      for(const [y,w] of [[-128,54],[-108,70]])crease([px(-w),y,px(0),y-13,px(w)*(1-.3*S),y]);
      for(const s of [-1,1])if(seen(s*150)){for(const k of [-1,0,1])crease([px(s*136),eyeY+k*9,px(s*148),eyeY+k*15,px(s*160),eyeY+k*22]);crease([px(s*50),38,px(s*78),58,px(s*82),92],9)}
    }
    if(has('dimples'))for(const s of [-1,1])if(seen(s*80)){c.beginPath();c.arc(px(s*(70+22)),72,15,s>0?-1.1:PI-1.1,s>0?1.1:PI+1.1);c.lineWidth=10;c.strokeStyle=dark(skin,.5);c.lineCap='round';c.stroke()}
    if(has('scar')){
      const a=[px(-122),-92],b=[px(-92),84];line(c,...a,...b,17,'#8d3f42');line(c,...a,...b,8,'#f0a59a');
      for(const u of [.10,.72,.92]){const x=lerp(a[0],b[0],u),y=lerp(a[1],b[1],u);line(c,x-17,y+4,x+17,y-4,9,'#8d3f42')}
    }
    if(has('mole')){circle(c,px(-92),92,13);fillStroke(c,'#5a3422',5,'#3b2016');line(c,px(-96),82,px(-108),66,5,'#3b2016');line(c,px(-90),80,px(-88),62,5,'#3b2016')}
    if(has('beautyspot')){circle(c,px(-66),62,10);c.fillStyle='#3b2016';c.fill()}
    if(has('pimple'))for(const [x,y,r] of [[-108,62,13],[-84,84,9],[118,78,10]])if(seen(x)){circle(c,px(x),y,r);fillStroke(c,'#ef6a5e',5,'#b23a38');circle(c,px(x)-r*.2,y-r*.3,r*.34);c.fillStyle='#fff3d6';c.fill()}
    // Two crossed strips: one alone beside the mouth looked like a cigarette.
    if(has('plaster')){c.save();c.translate(px(-124),48);c.scale(lerp(.94,.76,S),.94);for(const r of [.72,-.72]){c.save();c.rotate(r);rrect(c,-38,-13,76,26,12);fillStroke(c,'#eab98c',8);for(const x of [-25,25]){circle(c,x,0,3.2);c.fillStyle='#a66b43';c.fill()}c.restore()}rrect(c,-10,-10,20,20,3);c.fillStyle='#fbe6cf';c.fill();c.restore()}
  }

  // ------------------------------------------------------------------ eyes
  const iris=(c,id,x,y,r,k=1)=>{if(!id?.iris)return r;const R=max(r*1.34,r+7);ellipse(c,x,y,R*k,R);c.fillStyle=id.iris;c.fill();c.lineWidth=5;c.strokeStyle=INK;c.stroke();return r*.82};
  // Solid button eyes. Wide or tearful expressions open into normal eyes.
  const beady=(id,q)=>!!id?.beady&&q('ry')<51&&q('shine')<.5&&q('pupil')>.27;
  function bead(c,{x,y,rx,ry,open,dx,dy,lid,slope,low,k=1}){
    const R=clamp(rx*.50,15,28),rr=R*clamp(ry/rx,.62,1.3)*open,cx=x+dx*15*k,cy=y+dy*12+4;
    c.save();
    if(lid>.10){c.beginPath();const y0=cy-rr+2*rr*lid;c.save();c.translate(cx,y0);c.rotate(slope);c.rect(-90,0,180,160);c.restore();c.clip()}
    ellipse(c,cx,cy,R*k,max(4,rr));c.fillStyle=INK;c.fill();
    if(open>.5){circle(c,cx-R*.30*k,cy-rr*.36,R*.30);c.fillStyle='#fff';c.fill()}
    c.restore();
    if(lid>.10){c.save();c.translate(cx,cy-rr+2*rr*lid);c.rotate(slope);line(c,-R*1.25*k,0,R*1.25*k,0,11,INK);c.restore()}
    if(low>.08){c.beginPath();c.moveTo(cx-R*1.1*k,cy+rr+7);c.quadraticCurveTo(cx,cy+rr-4-10*low,cx+R*1.1*k,cy+rr+7);c.lineWidth=8;c.strokeStyle=INK;c.lineCap='round';c.stroke()}
  }
  // Lashes, bags and swollen rims around a finished eye.
  function eye(c,id,{side,x,y,rx,r,k=1,shut,arch=0,lid=0,skin='#f6f2ea'}){
    if(!id)return;
    const a=rx*k;
    if(id.bags)for(const [d,w] of [[13,1],[27,.72]]){c.beginPath();const b=y+max(r,10)*(shut?.3:1);c.moveTo(x-a*.86*w,b+d-9);c.quadraticCurveTo(x,b+d+12,x+a*.86*w,b+d-9);
      if(d===13){c.lineWidth=17;c.strokeStyle='rgba(126,92,150,.42)';c.lineCap='round';c.stroke()}c.lineWidth=8;c.strokeStyle=dark(skin,.52);c.lineCap='round';c.stroke()}
    if(id.ring&&!shut){c.beginPath();c.ellipse(x,y,a+13,r+13,0,PI*.18,PI*.82);c.lineWidth=7;c.strokeStyle=dark(skin,.42);c.stroke()}
    if(id.lashes)for(const [i,b] of [.12,.62,1.12].entries()){
      const X=side*cos(b)*a,Y0=shut?(arch>.5?-22*(1-cos(b))-4:12*(1-cos(b))+8):max(-sin(b)*r,-r+2*r*lid),n=25-2*i;
      const dx=side*cos(shut&&arch<.5?-.5:b*.8),dy=-sin(shut&&arch<.5?-.8+i*.1:b*.8+.12);
      line(c,x+X,y+Y0,x+X+dx*n*lerp(1,k,.5),y+Y0+dy*n,10,INK);
    }
  }

  // ----------------------------------------------------------------- brows
  // Drawn in brow space: origin at the centre, half length l, side -1 or 1.
  function brow(c,id,{side,l,n=1}){
    const pen=(w,col=INK)=>{c.lineWidth=w;c.strokeStyle=col;c.lineCap='round';c.lineJoin='round';c.stroke()},s=side;
    c.beginPath();
    switch(id.brows){
      case 'thin':c.moveTo(-l,4);c.quadraticCurveTo(-2,-19,l,4);pen(9);break;
      case 'arched':c.moveTo(-s*l,10);c.quadraticCurveTo(s*l*.30,-40,s*l*1.12,10);pen(13);break;
      case 'short':line(c,-l*.34,0,l*.34,0,25,INK);break;
      case 'straight':line(c,-l*1.02,0,l*1.02,0,27,INK);break;
      case 'sharp':c.moveTo(-s*l*1.02,-9);c.lineTo(-s*l*1.02,15);c.lineTo(s*l*1.22,-15);c.lineTo(s*l*.30,-20);c.closePath();fillStroke(c,INK,7);break;
      case 'bushy':{
        const L=l*1.22,p=[[-L,10],[-L*1.08,-8],[-L*.78,-9],[-L*.72,-27],[-L*.42,-18],[-L*.24,-35],[0,-21],[L*.24,-35],[L*.42,-18],[L*.72,-27],[L*.78,-9],[L*1.08,-8],[L,10],[L*.5,4],[0,8],[-L*.5,4]];
        path(c,p);fillStroke(c,id.browColor,10);break;}
      default:c.moveTo(-l,3);c.quadraticCurveTo(-3,lerp(-9,-13,n),l,3);pen(lerp(12,19,n));
    }
  }
  // One hedge across both eyes. items: [{x,y,a,l,side}] with brow angles.
  function unibrow(c,id,items){
    const e=items.map(({x,y,a,l},i)=>{const s=items.length>1?(i?1:-1):-1,q=d=>[x+cos(a)*d,y+sin(a)*d+2];return s<0?[q(-l*1.12),q(l)]:[q(-l),q(l*1.12)]}).flat();
    if(e.length===2){const [p,q]=e;e.push([q[0]+18,q[1]+8])}
    for(const [w,col] of [[34,INK],[18,id.browColor]]){
      c.beginPath();c.moveTo(...e[0]);
      if(e.length===4){const m=[(e[1][0]+e[2][0])/2,(e[1][1]+e[2][1])/2+9];c.quadraticCurveTo((e[0][0]+e[1][0])/2,(e[0][1]+e[1][1])/2-13,...e[1]);c.quadraticCurveTo(e[1][0]+8,m[1],...m);c.quadraticCurveTo(e[2][0]-8,m[1],...e[2]);c.quadraticCurveTo((e[2][0]+e[3][0])/2,(e[2][1]+e[3][1])/2-13,...e[3])}
      else{c.quadraticCurveTo((e[0][0]+e[1][0])/2,(e[0][1]+e[1][1])/2-13,...e[1]);c.lineTo(...e[2])}
      c.lineWidth=w;c.strokeStyle=col;c.lineCap='round';c.lineJoin='round';c.stroke();
    }
    for(const [i,p] of e.entries())if(i<4){const o=e[i%2?i-1:i+1]??p,m=[(p[0]*2+o[0])/3,(p[1]*2+o[1])/3-7];line(c,m[0]-4,m[1]+6,m[0]+4,m[1]-10,7,INK)}
  }

  // ----------------------------------------------------------------- mouth
  // Mouth space: origin at the mouth centre. in: painted inside the open
  // mouth; out: over the finished lips.
  function teethIn(c,id,{w,corner,open,clenched}){
    if(!id?.show)return;
    const y=u=>corner*u*u,has=k=>id.teeth.includes(k),bite=clenched?max(20,open*.52):19;
    const tooth=(a,b,fill,ink=6)=>{c.beginPath();c.moveTo(a*w,y(a)-6);c.lineTo(b*w,y(b)-6);c.lineTo(b*w-1,y(b)+bite);c.lineTo(a*w+1,y(a)+bite);c.closePath();fillStroke(c,fill,ink)};
    if(has('gold')){tooth(.04,.52,'#ffc21a',7);line(c,.16*w,y(.16)+3,.16*w,y(.16)+bite*.6,5,'#fff3b0')}
    if(has('missing')){tooth(-.36,-.04,'#4d1c2b',4);tooth(.36,.62,'#4d1c2b',4)}
    if(has('braces')){
      for(const [k,col] of [[11,'#50627a'],[5,'#dfeaf5']]){c.beginPath();for(let i=-10;i<=10;i++){const u=i/10;i>-10?c.lineTo(u*w,y(u)+bite*.52):c.moveTo(u*w,y(u)+bite*.52)}c.lineWidth=k;c.strokeStyle=col;c.stroke()}
      for(const u of [-.66,-.33,0,.33,.66]){rrect(c,u*w-8,y(u)+bite*.52-8,16,16,3);fillStroke(c,'#8fc0ec',5,'#33465f')}
    }
  }
  function teethOut(c,id,{w,mid,corner,open}){
    if(!id)return;
    const tooth=(x,y,a,h)=>{rrect(c,x,y,a,h,[2,2,7,7]);fillStroke(c,'#fffdf4',8)};
    if(id.teeth.includes('buck')){tooth(-24,mid-1,24,36);tooth(0,mid-1,24,36)}
    if(id.teeth.includes('gap')){tooth(-27,mid-1,18,25);tooth(9,mid-1,18,25)}
    if(id.teeth.includes('snaggle')){
      const u=.52,y=open>1?open*.74:corner*u*u+3;
      path(c,[[u*w-14,y+3],[u*w-2,y-30],[u*w+12,y+3]]);fillStroke(c,'#fffdf4',8);
    }
  }

  const names=t=>Object.freeze(Object.keys(t));
  const describe=v=>({...(v&&typeof v==='object'?v.preset!=null?preset(v.preset):v.seed!=null?random(v.seed):{}:{}),...v});
  return Object.freeze({eyes:names(eyes),brows:names(brows),noses:names(noses),mouths:names(mouths),heads:names(heads),ears:names(ears),marks:names(marks),irises:names(irises),
    presets:names(presets),alias:Object.freeze(alias),preset,random,describe,wants,prepare,tune,scale,edge,rim,skull,nose,marksOn,iris,beady,bead,eye,brow,unibrow,teethIn,teethOut,
    hidesEars:Object.freeze(['curly','afro','long','bob','pigtails','curtain'])});
})();
