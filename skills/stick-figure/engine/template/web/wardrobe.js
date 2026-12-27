// Hair, beards, glasses, hats, outfits and body types for drawStick.
// One appearance object works in StickScene actor.style and in every
// drawStick/drawDirectedStick call:
//   {character:'teyze'}  or  {hair,beard,glasses,hat,outfit,build,skin,nose,
//                             expression,mood,faces}
// Parts accept a name or {type,color,...}. Clothes are drawn from the solved
// joints of the current frame, so they follow every existing motion.
const StickWardrobe=(()=>{
  'use strict';
  const {sin,cos,hypot,atan2,min,max,abs,PI}=Math;
  const SKIN='#f6f2ea';
  const rgb=h=>{const n=parseInt(h.slice(1).length===3?h.slice(1).replace(/./g,'$&$&'):h.slice(1),16);return [n>>16,n>>8&255,n&255]};
  const blend=(a,b,u)=>{const p=rgb(a),q=rgb(b);return '#'+p.map((v,i)=>Math.round(lerp(v,q[i],u)).toString(16).padStart(2,'0')).join('')};
  const dark=(col,u=.25)=>blend(col,'#1d1230',u),light=(col,u=.25)=>blend(col,'#ffffff',u);

  // ---------------------------------------------------------------- bodies
  // leg/torso scale the bones, girth the width, head the skull.
  const builds={
    normal:{},
    thin:{girth:.74,limb:.80,torso:1.04,leg:1.03},
    chubby:{girth:1.30,belly:.62,limb:1.22,leg:.95,torso:.98},
    tall:{leg:1.24,torso:1.18,girth:.93,head:.93,arm:1.16},
    short:{leg:.72,torso:.84,girth:1.13,belly:.22,arm:.86,head:1.02},
    child:{leg:.56,torso:.66,girth:.84,arm:.72,limb:.90,head:.96},
    elder:{leg:.88,torso:.92,girth:.96,belly:.20,limb:.90,stoop:1}
  };
  const buildAlias={zayif:'thin',tombul:'chubby',uzun:'tall',kisa:'short',cocuk:'child',yasli:'elder'};
  function buildOf(b){
    const one=v=>{
      if(typeof v!=='string')return v;
      const key=buildAlias[v]??v;
      if(!Object.hasOwn(builds,key))throw RangeError('Unknown build '+v);
      return builds[key];
    };
    const list=Array.isArray(b)?b:[b??'normal'],out={leg:1,torso:1,girth:1,belly:0,limb:1,head:1,arm:1,stoop:0};
    for(const v of list){
      const q=one(v?.type?{...one(v.type),...v}:v);
      for(const k of Object.keys(out))if(q[k]!=null){
        if(!Number.isFinite(q[k]))throw RangeError('Invalid build '+k);
        out[k]=k==='belly'||k==='stoop'?max(out[k],q[k]):out[k]*q[k];
      }
    }
    return out;
  }
  const bend=(root,joint,end)=>((end[0]-root[0])*(joint[1]-root[1])-(end[1]-root[1])*(joint[0]-root[0]))<0?1:-1;
  function solve(root,end,a,b,side){
    let x=end[0]-root[0],y=end[1]-root[1],d=hypot(x,y);
    if(d<1e-6){x=1e-6;y=0;d=1e-6}
    // Cartoon limbs stretch a little before they miss a contact.
    const k=max(1,d/((a+b)*.9985));a*=k;b*=k;
    const near=abs(a-b)+1e-4,q=max(d,near),u=(a*a-b*b+q*q)/(2*q),v=side*Math.sqrt(max(0,a*a-u*u));
    return {root,joint:[root[0]+(u*x+v*y)/d,root[1]+(u*y-v*x)/d],end};
  }
  // Convert any motion or the native angle pose to one body-local rig.
  function rigOf(o,motion,B){
    const fixed=motion&&!o.gait&&!['sceneActor','conversation'].includes(o.sequence)&&!o.acting;
    // Clips with their own terrain or partner keep exact joint heights.
    const leg=fixed?1:B.leg,torso=fixed?1:B.torso,arm=fixed?1:B.arm*(o.armLen||1);
    let h=.3,lean=0,legs={},arms={},hold={L:0,R:0};
    if(motion){
      h=motion.h;lean=motion.lean;
      for(const k of ['L','R']){
        legs[k]={...motion.legs[k]};arms[k]={...motion.arms[k]};
        hold[k]=o.contact?.[k]??(o.gait?(o.hands?.[k]?1:0):o.sequence==='sceneActor'||o.sequence==='conversation'?0:1);
      }
    }else{
      const la=o.legs||{L:[.12,-.05],R:[.12,-.05]},aa=o.arms||{L:[.35,-.15],R:[.35,-.15]};
      for(const [k,s] of [['L',-1],['R',1]]){
        const q=limbPts(s*.055,-.3,s,la[k][0],la[k][1],.155,.155);
        legs[k]={root:q[0],joint:q[1],end:q[2]};
        const al=o.armLen||1,t=aa[k].ik,g=t?ik(s,s*.1,-.535,t[0],t[1],.14*al,.13*al,aa[k].bend||1):aa[k];
        const p=limbPts(s*.1,-.535,s,g[0],g[1],.14*al,.13*al);
        arms[k]={root:p[0],joint:p[1],end:t?[t[0],t[1]]:p[2]};hold[k]=t?1:0;
      }
    }
    // Lying bodies rest on their own thickness, not on their leg length.
    const c=cos(lean),d=sin(lean),h2=lerp(h*leg,h+.10*max(0,B.girth*(1+.42*B.belly)-1),motion?.lie??0),shift=h2-h,sole=.021;
    const move=([u,v],dx,dy)=>[u+c*dx+d*dy,v-d*dx+c*dy];
    const push=.085*max(0,B.girth-1)+.03*B.belly;
    for(const k of ['L','R']){
      const l=legs[k];
      if(abs(leg-1)>1e-9||push){
        // World height of the ankle, scaled about the sole.
        const up=h-(d*l.end[0]+c*(l.end[1]+.3)),want=up>sole?sole+(up-sole)*leg:up;
        const root=[l.root[0]*(1+.5*(B.girth-1)),-.3],end=move(l.end,0,shift+up-want);
        legs[k]={...l,...solve(root,end,.155*leg,.155*leg,bend(l.root,l.joint,l.end)||1)};
      }
      const a=arms[k],s=k==='L'?-1:1;
      if(arm!==1||torso!==1||push||shift||B.stoop){
        const ru=a.root[0]+s*push+.028*B.stoop,rv=-.3+(a.root[1]+.3)*torso+.012*B.stoop;
        const far=B.arm===1&&!fixed?1:arm/(motion?1:(o.armLen||1));
        const free=[ru+(a.end[0]-a.root[0])*far+s*push*.6,rv+(a.end[1]-a.root[1])*far];
        const kept=move(a.end,0,shift);
        // Lying gags already place the hands. Re-solving from a new shoulder
        // with hold 0 used to fling a thin arm off the dressed torso.
        const w=clamp(motion?.lie>.35?1:hold[k]);
        const end=[lerp(free[0],kept[0],w),lerp(free[1],kept[1],w)];
        const len=arm*(motion?.armLength?.[k]??1);
        arms[k]={...a,...solve([ru,rv],end,.14*len,.13*len,bend(a.root,a.joint,a.end)||1)};
      }
      const q=arms[k];q.angle=s*atan2(q.end[0]-q.joint[0],q.end[1]-q.joint[1]);
    }
    const tall=motion?.stretch??1;
    return {h:h2,lean,legs,arms,hold,torso:torso*tall,slim:1/Math.sqrt(tall),fixed};
  }

  // --------------------------------------------------------------- outfits
  const O=(top,o={})=>({top,...o});
  const outfits={
    clerk:O('#f3efe2',{sleeve:'#f3efe2',vest:'#5b6b7c',pants:'#4a4f63',shoes:'#2b2530',art:'clerk',accent:'#a83a3a'}),
    farmer:O('#d9653f',{sleeve:'#d9653f',check:'#a63f2c',pants:'#4f7fae',shoes:'#7a4a2b',boots:.62,art:'overall',accent:'#e9b949',cuff:'#f0d9a8',sleeveLen:1.35}),
    soldier:O('#6f7d4c',{sleeve:'#6f7d4c',pants:'#6f7d4c',shoes:'#2e2a26',boots:.9,art:'soldier',accent:'#c9a54a'}),
    doctor:O('#7fc4c9',{sleeve:'#fbfbf7',pants:'#6fb0b8',shoes:'#e9ece9',coat:'#fbfbf7',coatLen:1.12,art:'doctor',accent:'#3f4a5a'}),
    toga:O('#fbf6ea',{sleeve:null,skirt:'#fbf6ea',skirtLen:1.62,art:'toga',accent:'#b0283c',sandals:'#9a6034'}),
    caveman:O('#c98a45',{skirt:'#c98a45',skirtLen:.74,ragged:true,art:'caveman',accent:'#7d4d22',barefoot:true,skinTop:true}),
    pajamas:O('#8fb9e6',{sleeve:'#8fb9e6',pants:'#8fb9e6',shoes:'#f0a3b4',stripes:'#f6f8ff',art:'pajamas',accent:'#ffffff',loose:1.18}),
    suit:O('#f7f5ee',{sleeve:'#33405f',pants:'#33405f',shoes:'#1f1b22',art:'suit',jacket:'#33405f',accent:'#c8323c',cuff:'#f7f5ee'}),
    chef:O('#fdfcf6',{sleeve:'#fdfcf6',pants:'#565f6e',shoes:'#2b2530',apron:'#fdfcf6',art:'chef',accent:'#d8392f',cuff:'#e7e4d8'}),
    student:O('#fbfaf4',{sleeve:'#27457c',pants:'#8b8f9b',shoes:'#2b2530',jacket:'#27457c',art:'student',accent:'#d9a520',pack:'#d9553b'}),
    auntie:O('#b4497e',{sleeve:'#b4497e',skirt:'#6d4a8f',skirtLen:1.42,dots:'#f6c9dc',shoes:'#5b3a33',apron:'#fbe7b5',art:'auntie',accent:'#e0703f',sleeveLen:1.45}),
    king:O('#c32f43',{sleeve:'#c32f43',skirt:'#c32f43',skirtLen:1.66,cape:'#5c2a86',shoes:'#6b3f22',art:'king',accent:'#f2c23c',cuff:'#fdf9ee'}),
    tee:O('#f0913a',{sleeve:'#f0913a',sleeveLen:.72,pants:'#3f6496',shoes:'#f4f1ea',art:'tee',accent:'#fff2cf'}),
    dress:O('#e0567a',{sleeve:'#e0567a',sleeveLen:.62,skirt:'#e0567a',skirtLen:1.02,flare:.045,dots:'#ffe3ea',shoes:'#8f2747',art:'dress',accent:'#ffffff'}),
    hoodie:O('#4f9c7c',{sleeve:'#4f9c7c',pants:'#4c4a5c',shoes:'#f4f1ea',art:'hoodie',accent:'#e8f5ea',loose:1.12}),
    judge:O('#2f2a3b',{sleeve:'#2f2a3b',skirt:'#2f2a3b',skirtLen:1.70,shoes:'#1f1b22',art:'judge',accent:'#b8323f',loose:1.25})
  };
  const outfitAlias={memur:'clerk',ciftci:'farmer',asker:'soldier',doktor:'doctor',romali:'toga',magara:'caveman',pijama:'pajamas',
    takim:'suit',sef:'chef',ogrenci:'student',teyze:'auntie',kral:'king',tisort:'tee',elbise:'dress',hakim:'judge'};
  // Extended role wardrobe, built from the same motion-safe garment parts.
  // 'skin' takes the actor's skin. shorts,bands,rings and flippers dress limbs.
  Object.assign(outfits,{
    shopkeeper:O('#e9e2cf',{sleeve:'#e9e2cf',check:'#7f9cc0',sleeveLen:1.3,pants:'#5a5346',shoes:'#4a3027',apron:'#2f7d57',art:'grocer',accent:'#f2b52a'}),
    mayor:O('#f7f5ee',{jacket:'#5b4636',sleeve:'#5b4636',pants:'#3d3430',shoes:'#1f1b22',art:'suit',accent:'#8f2f3c'}),
    taxi:O('#f4efe0',{sleeve:'#f4efe0',sleeveLen:1.2,vest:'#2c3040',pants:'#4a6187',shoes:'#24212a',art:'clerk',accent:'#f0c83c'}),
    courier:O('#e05b3f',{sleeve:'#e05b3f',pants:'#394b67',shoes:'#29252b',art:'hoodie',accent:'#f1d34a',bands:'#fff3d6',bandsAt:{arm:[1.0],leg:[1.05]}}),
    influencer:O('#ff7fb2',{sleeve:'#ff7fb2',sleeveLen:.55,pants:'#8fc3ea',shoes:'#ffffff',art:'crop',accent:'#fff2f7',loose:1.18,skinTop:true}),
    thief:O('#f4f1e8',{sleeve:'#f4f1e8',rings:'#23262f',gloves:'#5a6178',pants:'#31343f',shoes:'#16151b',art:'hoops',accent:'#23262f'}),
    police:O('#2b4e91',{sleeve:'#2b4e91',pants:'#1f2d55',shoes:'#16182a',art:'patrol',accent:'#f4c93f'}),
    firefighter:O('#39414f',{sleeve:'#39414f',pants:'#39414f',shoes:'#e0a92f',boots:.86,gloves:'#e8b23a',coat:'#39414f',coatLen:.86,bands:'#f6e34d',bandsAt:{arm:[1.42],leg:[1.02]},art:'bunker',accent:'#f6e34d',loose:1.25}),
    barber:O('#f6f8f6',{sleeve:'#f6f8f6',sleeveLen:1.1,pants:'#2f3547',shoes:'#23202b',art:'tunic',accent:'#2c8f96',cuff:'#2c8f96'}),
    photographer:O('#c9d6d2',{sleeve:'#c9d6d2',sleeveLen:1.15,pants:'#4d5a49',shoes:'#5b3d2c',art:'pockets',vest:'#b08d57',accent:'#4a3a26'}),
    wedding:O('#fffaf5',{sleeve:'#fffaf5',sleeveLen:.52,skirt:'#fffaf5',skirtLen:1.86,flare:.150,shoes:'#f0d7df',art:'gown',accent:'#f0c3d0',trim:'#f6dde5',loose:1.2}),
    groom:O('#ffffff',{jacket:'#262330',sleeve:'#262330',pants:'#4a4a59',shoes:'#141219',coat:'#262330',coatLen:.98,art:'tux',accent:'#d92f45',cuff:'#ffffff'}),
    athlete:O('#f5f3ec',{sleeve:'skin',sleeveLen:1.86,pants:'skin',pantsLen:1.9,shorts:'#e2473f',shortsLen:.78,socks:'#ffffff',shoes:'#2f6fd0',art:'tank',accent:'#e2473f'}),
    swim:O('#e2572f',{sleeve:'skin',sleeveLen:1.86,pants:'skin',pantsLen:1.9,shorts:'#2b7dc0',shortsLen:.66,flippers:'#34b07a',shoes:'#34b07a',skinTop:true,art:'trunks',accent:'#ffe27a'}),
    astronaut:O('#eef3f6',{sleeve:'#eef3f6',pants:'#eef3f6',shoes:'#8fa5b6',boots:.62,gloves:'#dfe7ec',bands:'#8fa5b6',bandsAt:{arm:[.82,1.62],leg:[.80]},art:'spacesuit',accent:'#ee7a2f',loose:1.62}),
    wizard:O('#4a3a92',{sleeve:'#4a3a92',skirt:'#4a3a92',skirtLen:1.86,flare:.050,shoes:'#29213b',cuff:'#f0c84b',art:'robe',accent:'#f4c93f',trim:'#f0c84b',loose:1.4}),
    pirate:O('#f4efe2',{sleeve:'#93303c',pants:'#2f3b55',shoes:'#3b2620',boots:1.0,coat:'#93303c',coatLen:1.10,art:'buccaneer',accent:'#e7bb4c',cuff:'#e7bb4c',loose:1.15}),
    ninja:O('#2c3146',{sleeve:'#2c3146',pants:'#2c3146',shoes:'#1c2030',bands:'#8189a6',bandsAt:{arm:[1.25,1.42,1.59],leg:[1.22,1.38,1.54]},art:'gi',accent:'#d23f4d',loose:1.12}),
    businesswoman:O('#fffaf0',{jacket:'#7c345f',sleeve:'#7c345f',skirt:'#5e2648',skirtLen:.96,pants:'skin',pantsLen:1.92,shoes:'#2b1e2a',art:'blazer',accent:'#fff6e6'}),
    nurse:O('#8fd0cc',{sleeve:'#8fd0cc',sleeveLen:.86,pants:'#8fd0cc',shoes:'#ffffff',art:'scrubs',accent:'#e8465a',loose:1.12}),
    security:O('#2e3440',{sleeve:'#2e3440',pants:'#252a35',shoes:'#17191f',boots:.5,art:'hivis',vest:'#d9e84a',accent:'#f5f7f2'}),
    tea:O('#f7f4ea',{sleeve:'#f7f4ea',vest:'#8a2f3a',pants:'#33313d',shoes:'#231f26',apron:'#fbfaf5',art:'clerk',accent:'#231f26',cuff:'#ffffff'}),
    realtor:O('#ffffff',{jacket:'#2f86a6',sleeve:'#2f86a6',pants:'#3a4052',shoes:'#24202a',art:'suit',accent:'#f0a92f',cuff:'#ffffff'}),
    anchor:O('#ffffff',{jacket:'#273f70',sleeve:'#273f70',pants:'#273f70',shoes:'#23202a',art:'suit',accent:'#d8364a',cuff:'#ffffff'}),
    janitor:O('#e6d9b8',{sleeve:'#e6d9b8',sleeveLen:1.3,pants:'#3f6db0',shoes:'#302e2b',boots:.5,art:'overall',accent:'#eac250'}),
    child:O('#f4d04a',{sleeve:'#f4d04a',sleeveLen:.8,rings:'#e0483c',pants:'#4b72b1',pantsLen:1.1,shoes:'#e0483c',art:'hoops',accent:'#e0483c'}),
    toddler:O('#8fd3e8',{sleeve:'#8fd3e8',sleeveLen:1.2,pants:'skin',pantsLen:1.92,shorts:'#ffffff',shortsLen:.46,shoes:'skin',art:'bib',accent:'#fffaf0',loose:1.3}),
    ancient:O('#f7f1e0',{sleeve:null,skirt:'#f7f1e0',skirtLen:1.62,sandals:'#8b542f',shoes:'#8b542f',art:'toga',accent:'#5a3f94',accent2:'#7a5bb5'}),
    viking:O('#a9764a',{sleeve:'#6b7883',pants:'#565046',shoes:'#5b3928',boots:.9,skirt:'#a9764a',skirtLen:.52,ragged:true,cape:'#6d5038',art:'fur',accent:'#e9dcc2',cuff:'#c79b45'}),
    royal:O('#8d2f86',{sleeve:'#8d2f86',skirt:'#8d2f86',skirtLen:1.86,flare:.150,shoes:'#6b3a2f',art:'stomacher',accent:'#f2ca4c',trim:'#f2ca4c',cuff:'#fffaf0',loose:1.35}),
    farmer2:O('#c94f46',{sleeve:'#c94f46',check:'#8d2f33',pants:'#49614a',shoes:'#6a432d',boots:.62,art:'overall',accent:'#e8c34d'}),
    musician:O('#f4f1e8',{jacket:'#2c2a36',sleeve:'#2c2a36',pants:'#44598c',shoes:'#c23b3b',art:'leather',accent:'#d7dce2'}),
    samurai:O('#2f3f73',{sleeve:'#2f3f73',sleeveLen:1.3,skirt:'#3a3340',skirtLen:1.72,flare:.075,shoes:'#d8c08c',art:'gi',accent:'#d8b04a',loose:1.35}),
    robe:O('#c79be0',{sleeve:'#c79be0',skirt:'#c79be0',skirtLen:1.34,flare:.02,dots:'#efe0f8',shoes:'#ff8fb0',art:'bathrobe',accent:'#fff4fb',loose:1.25})
  });
  Object.assign(outfitAlias,{bakkal:'shopkeeper',muhtar:'mayor',taksici:'taxi',kurye:'courier',influencer:'influencer',hirsiz:'thief',polis:'police',itfaiyeci:'firefighter',berber:'barber',fotografci:'photographer',gelin:'wedding',damat:'groom',sporcu:'athlete',yuzucu:'swim',astronot:'astronaut',buyucu:'wizard',korsan:'pirate',ninja:'ninja',iskadini:'businesswoman',hemsire:'nurse',guvenlik:'security',cayci:'tea',emlakci:'realtor',spiker:'anchor',kapici:'janitor',cocuk:'child',bebek:'toddler',antik:'ancient',viking:'viking',muzisyen:'musician',samuray:'samurai',sabahlik:'robe'});
  function outfitOf(v,skin=SKIN){
    if(!v)return null;
    const type=typeof v==='string'?v:v.type,key=outfitAlias[type]??type;
    if(!Object.hasOwn(outfits,key))throw RangeError('Unknown outfit '+type);
    const f={...outfits[key]};
    if(typeof v==='object'){
      const main=f.top;
      // `color` recolours every part that shared the garment's main colour.
      if(v.color){
        const from=f.jacket??f.top;
        for(const k of ['top','sleeve','pants','skirt','jacket'])if(f[k]===from||(k==='sleeve'&&f[k]===main))f[k]=v.color;
      }
      for(const [k,x] of Object.entries(v))if(!['type','color'].includes(k))f[k]=x;
    }
    for(const k of Object.keys(f))if(f[k]==='skin')f[k]=skin;
    f.skin=skin;return f;
  }
  // Point along root -> joint -> end, u in 0..2.
  const along=(l,u)=>u<=1?[lerp(l.root[0],l.joint[0],u),lerp(l.root[1],l.joint[1],u)]:
    [lerp(l.joint[0],l.end[0],u-1),lerp(l.joint[1],l.end[1],u-1)];
  function tube(c,l,from,to,w,col,outline=.016){
    const p=[along(l,from)];if(from<1&&to>1)p.push(l.joint);p.push(along(l,to));
    for(const [width,color] of outline?[[w+outline*2,INK],[w,col]]:[[w,col]]){
      c.beginPath();p.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));
      c.lineWidth=width;c.strokeStyle=color;c.lineCap='round';c.lineJoin='round';c.stroke();
    }
  }
  function cuff(c,l,u,w,col){
    const p=along(l,u),q=along(l,max(0,u-.06)),n=hypot(p[0]-q[0],p[1]-q[1])||1,x=-(p[1]-q[1])/n*w,y=(p[0]-q[0])/n*w;
    line(c,p[0]-x,p[1]-y,p[0]+x,p[1]+y,.034,INK);line(c,p[0]-x,p[1]-y,p[0]+x,p[1]+y,.018,col);
  }
  // Hem of a skirt, coat or robe. It hangs between both legs and always
  // covers them down to `len`, including raised knees and long strides.
  function hem(R,T,len,flare){
    const at=['L','R'].map(k=>along(R.legs[k],len)),knee=['L','R'].map(k=>along(R.legs[k],min(1,len)));
    const pad=.052*T.g+flare,low=max(at[0][1],at[1][1]);
    const L=at[0][0]<at[1][0]?at[0]:at[1],Q=L===at[0]?at[1]:at[0];
    // T.waist gives different front and rear depths in the side view.
    const [wl,w]=T.waist??[T.half(.86),T.half(.86)];
    return {wl,L:[min(L[0]-pad,-wl*.98),lerp(L[1],low,.45)],Q:[max(Q[0]+pad,w*.98),lerp(Q[1],low,.45)],
      kl:[min(knee[0][0],knee[1][0])-pad*.9,min(knee[0][1],knee[1][1])],kr:[max(knee[0][0],knee[1][0])+pad*.9,min(knee[0][1],knee[1][1])],w,low};
  }
  function skirt(c,R,T,{len,color,flare=.012,open=0,ragged,dots,trim}){
    const H=hem(R,T,len,flare),top=T.bot-.085,mid=[(H.L[0]+H.Q[0])/2,max(H.L[1],H.Q[1])+.012];
    const shape=()=>{
      c.beginPath();c.moveTo(-H.wl,top);
      c.quadraticCurveTo(min(H.kl[0],-H.wl),min(H.kl[1],H.L[1]-.02),...H.L);
      if(ragged){
        const n=7;for(let i=1;i<=n;i++){const u=i/n,x=lerp(H.L[0],H.Q[0],u),y=lerp(H.L[1],H.Q[1],u);
          c.lineTo(lerp(H.L[0],H.Q[0],u-.5/n),lerp(H.L[1],H.Q[1],u-.5/n)+.040);c.lineTo(x,y)}
      }else if(open){
        const x=mid[0]+.012;c.quadraticCurveTo((H.L[0]+x)/2,H.L[1]+.014,x-open,mid[1]-.004);c.lineTo(.012,top+.05);c.lineTo(x+open,mid[1]-.004);
        c.quadraticCurveTo((H.Q[0]+x)/2,H.Q[1]+.014,...H.Q);
      }else c.quadraticCurveTo(...mid,...H.Q);
      c.quadraticCurveTo(max(H.kr[0],H.w),min(H.kr[1],H.Q[1]-.02),H.w,top);c.closePath();
    };
    shape();c.fillStyle=color;c.fill();c.save();shape();c.clip();
    if(dots)for(let i=0;i<7;i++)for(let j=0;j<6;j++){circle(c,-.2+i*.062+(j%2)*.031,top+.04+j*.048,.010);c.fillStyle=dots;c.fill()}
    if(trim){c.beginPath();c.moveTo(H.L[0]-.02,H.L[1]);c.quadraticCurveTo(...mid,H.Q[0]+.02,H.Q[1]);c.lineWidth=.052;c.strokeStyle=trim;c.stroke()}
    for(const u of [.3,.68]){
      c.beginPath();c.moveTo(lerp(-H.wl,H.w,lerp(.5,u,.7)),top+.09);c.quadraticCurveTo(lerp(-H.wl,H.w,u),(top+H.low)/2,lerp(H.L[0],H.Q[0],u),H.low+.02);
      c.lineWidth=.008;c.strokeStyle=dark(color,.38);c.stroke();
    }
    c.fillStyle='rgba(30,10,40,.16)';c.beginPath();c.moveTo(.035,top);c.lineTo(lerp(H.L[0],H.Q[0],.66),H.low+.08);c.lineTo(H.Q[0]+.2,H.low+.08);c.lineTo(H.Q[0]+.2,top);c.closePath();c.fill();
    c.restore();shape();fillStroke(c,null,.016);
  }
  function cape(c,R,T,color,t){
    const H=hem(R,T,1.62,.05),sway=.012*sin(t*2.6)-.45*(R.motion?.lie!=null?clamp(R.lean,-.3,.3)*(1-R.motion.lie):R.lean),y=T.top+.1;
    c.beginPath();c.moveTo(-T.half(.2)*.7,y);c.bezierCurveTo(-T.half(.4)-.09,y+.12,H.L[0]-.05+sway,H.low-.16,H.L[0]-.055+sway,H.low-.012);
    c.quadraticCurveTo((H.L[0]+H.Q[0])/2,H.low+.018,H.Q[0]+.012+sway*.5,H.low-.02);c.bezierCurveTo(H.Q[0]+.01,H.low-.2,T.half(.4)+.05,y+.12,T.half(.2)*.7,y);c.closePath();
    fillStroke(c,color,.017);
  }
  function torsoShape(B,R){
    const top=-.3-.32*R.torso,bot=-.27,H=bot-top,g=B.girth*(R.slim??1),ws=.104*(B.belly?lerp(1,g,.62):g),wb=.104*g*(1+.42*B.belly),s=.034*B.stoop,f=.03*B.belly;
    const shape=c=>{
      c.beginPath();c.moveTo(-ws+s,top+.1);c.quadraticCurveTo(-ws+s,top,-.02+s,top);c.lineTo(.02+s,top);c.quadraticCurveTo(ws+s,top,ws+s,top+.1);
      c.bezierCurveTo(ws+.01+s*.6,top+.4*H,wb+f,top+.42*H,wb+f,top+.71*H);c.bezierCurveTo(wb+f,bot-.012,.07+f,bot,f*.5,bot);
      c.bezierCurveTo(-.07,bot,-wb+f*.4,bot-.012,-wb+f*.4,top+.71*H);c.bezierCurveTo(-wb+f*.4,top+.42*H,-ws-.004+s*.6,top+.4*H,-ws+s,top+.1);c.closePath();
    };
    const half=v=>lerp(ws,wb,clamp((v-.25)/.45));
    return {top,bot,H,g,s,f,shape,half,rear:half,fore:half,p:(x,y)=>[x*half(y)+s*(1-y)+f*y*.7,top+H*y]};
  }
  const poly=(c,pts,fill,lw=.010)=>{path(c,pts);fillStroke(c,fill,lw)};
  const dot=(c,p,r,fill,lw=.006)=>{circle(c,...p,r);fillStroke(c,fill,lw)};
  function tie(c,T,col,lean,len=.72){
    const [x,y]=T.p(.06,.17);c.save();c.translate(x,y);c.rotate(-lean*.8);const L=T.H*(len-.17);
    path(c,[[-.017,0],[.017,0],[.012,.026],[.026,L-.03],[0,L],[-.026,L-.03],[-.012,.026]]);fillStroke(c,col,.010);c.restore();
  }
  function lapels(c,T,jacket,shirt,edge=.62){
    // Jacket halves leave a V of shirt; the front edge sits right of centre.
    const P=T.p;path(c,[P(-.52,0),P(.70,0),P(.10,edge)]);c.fillStyle=shirt;c.fill();
    const l=light(jacket,.16);
    poly(c,[P(-.62,.02),P(-.34,.10),P(.10,edge),P(-.40,.42),P(-.32,.34),P(-.62,.32)],l,.009);
    poly(c,[P(.80,.02),P(.52,.10),P(.10,edge),P(.62,.42),P(.54,.34),P(.84,.32)],l,.009);
    line(c,...P(.10,edge),...P(.12,1),.010,INK);
  }
  const art={
    clerk(c,T,f,R){
      const P=T.p,v=f.vest;path(c,[P(-1.2,.18),P(-.46,.10),P(.08,.52),P(.62,.10),P(1.2,.18),P(1.2,.95),P(-1.2,.95)]);fillStroke(c,v,.010);
      poly(c,[P(-.46,.06),P(-.02,.20),P(-.26,.34)],'#ffffff',.008);poly(c,[P(.62,.06),P(.14,.20),P(.42,.34)],'#ffffff',.008);
      tie(c,T,f.accent,R.lean,.66);for(const y of [.62,.76])dot(c,P(.14,y),.008,'#f3e3b0',.004);
      line(c,...P(-.72,.55),...P(-.40,.55),.010,INK);line(c,...P(-.64,.55),...P(-.64,.44),.012,'#e8c04a');
    },
    overall(c,T,f){
      const P=T.p,d=f.pants;path(c,[P(-1.3,.66),P(-.58,.60),P(-.52,.32),P(.64,.32),P(.70,.60),P(1.3,.66),P(1.3,1.1),P(-1.3,1.1)]);fillStroke(c,d,.012);
      for(const x of [-.44,.56]){line(c,...P(x,.36),...P(x*1.28,.02),.042,INK);line(c,...P(x,.36),...P(x*1.28,.02),.024,d);dot(c,P(x,.38),.013,f.accent)}
      c.beginPath();c.moveTo(...P(-.24,.50));c.lineTo(...P(.38,.50));c.lineTo(...P(.34,.70));c.lineTo(...P(-.20,.70));c.closePath();fillStroke(c,dark(d,.14),.009);
    },
    soldier(c,T,f){
      const P=T.p,l=light(f.top,.14);poly(c,[P(-.44,.06),P(.06,.22),P(-.30,.34)],l,.009);poly(c,[P(.62,.06),P(.10,.22),P(.46,.34)],l,.009);
      line(c,...P(.10,.24),...P(.12,1),.009,INK);
      for(const x of [-.86,.34])  {const [a,b]=P(x,.40);rrect(c,a,b,.050*T.g,.054,.008);fillStroke(c,l,.009);line(c,a,b+.018,a+.05*T.g,b+.018,.007,INK)}
      line(c,...P(-1.1,.80),...P(1.1,.80),.052,INK);line(c,...P(-1.1,.80),...P(1.1,.80),.034,'#4b3a27');const [x,y]=P(.10,.80);rrect(c,x-.022,y-.020,.044,.040,.006);fillStroke(c,f.accent,.008);
      line(c,...P(-1,.14),...P(.86,.78),.032,INK);line(c,...P(-1,.14),...P(.86,.78),.017,'#4b3a27');
    },
    doctor(c,T,f){
      const P=T.p,w=f.coat;path(c,[P(-1.3,-.1),P(-.42,.02),P(-.06,.64),P(-.12,1.1),P(-1.3,1.1)]);fillStroke(c,w,.010);
      path(c,[P(1.3,-.1),P(.62,.02),P(.28,.64),P(.32,1.1),P(1.3,1.1)]);fillStroke(c,w,.010);
      poly(c,[P(-.46,.02),P(-.06,.62),P(-.62,.42),P(-.50,.34),P(-.74,.28)],'#ffffff',.008);poly(c,[P(.66,.02),P(.28,.62),P(.80,.42),P(.70,.34),P(.92,.28)],'#ffffff',.008);
      c.beginPath();c.moveTo(...P(-.40,.10));c.bezierCurveTo(...P(-.36,.62),...P(.56,.62),...P(.60,.10));c.moveTo(...P(.10,.49));c.lineTo(...P(.06,.70));c.lineWidth=.012;c.strokeStyle=f.accent;c.stroke();
      dot(c,P(.05,.75),.021,'#dfe7ee',.010);
      const [x,y]=P(.52,.60);rrect(c,x-.004,y,.044,.046,.005);fillStroke(c,w,.008);line(c,x+.012,y-.02,x+.012,y+.01,.010,'#3264b8');
    },
    toga(c,T,f){
      const P=T.p;path(c,[P(.98,-.05),P(.36,-.05),P(-1.25,.52),P(-1.3,1.15),P(-.7,1.15),P(1.06,.30)]);fillStroke(c,f.accent2??'#efe4cd',.010);
      line(c,...P(.34,.0),...P(-1.2,.56),.030,f.accent);
      for(const k of [.30,.58]){c.beginPath();c.moveTo(...P(.92-k*.3,.10+k*.2));c.quadraticCurveTo(...P(.1,.52+k*.2),...P(-1.0,.78+k*.35));c.lineWidth=.008;c.strokeStyle='#b7a683';c.stroke()}
      dot(c,P(.66,.17),.019,'#e8bd42',.010);
    },
    caveman(c,T,f){
      const P=T.p;path(c,[P(.98,-.05),P(.36,-.02),P(.10,.32),P(-.42,.46),P(-1.25,.56),P(-1.3,1.15),P(1.3,1.15),P(1.3,.2)]);fillStroke(c,f.top,.012);
      for(const [x,y,r] of [[.52,.36,.020],[-.5,.72,.024],[.16,.70,.018],[.66,.74,.022],[-.1,.94,.017]]){const [a,b]=P(x,y);ellipse(c,a,b,r*1.15,r*.8,x);c.fillStyle=f.accent;c.fill()}
      for(let i=0;i<5;i++){const [a,b]=P(-.60+i*.28,.18+.045*(2-abs(i-2)));path(c,[[a-.012,b-.008],[a+.012,b-.008],[a,b+.030]]);fillStroke(c,'#fffaf0',.007)}
    },
    pajamas(c,T,f){
      const P=T.p;line(c,...P(.10,.20),...P(.10,1),.009,INK);for(const y of [.38,.58,.78])dot(c,P(.17,y),.011,'#ffffff',.007);
      poly(c,[P(-.50,.05),P(.04,.22),P(-.34,.32)],f.top,.009);poly(c,[P(.68,.05),P(.14,.22),P(.52,.32)],f.top,.009);
      const [x,y]=P(-.78,.40);rrect(c,x,y,.048,.050,.008);fillStroke(c,f.top,.008);
    },
    suit(c,T,f,R){
      const P=T.p;lapels(c,T,f.jacket,f.top,.66);tie(c,T,f.accent,R.lean,.60);
      poly(c,[P(-.36,.03),P(.03,.19),P(-.22,.28)],'#fff',.007);poly(c,[P(.52,.03),P(.13,.19),P(.38,.28)],'#fff',.007);
      dot(c,P(.0,.76),.010,'#e9d9a8',.006);poly(c,[P(-.74,.42),P(-.54,.42),P(-.60,.34),P(-.67,.38)],'#f2d14a',.006);
    },
    chef(c,T,f){
      const P=T.p;for(const [x,y] of [[-.30,.42],[-.30,.58],[.42,.42],[.42,.58]])dot(c,P(x,y),.011,'#444b58',.004);
      line(c,...P(.50,.26),...P(.62,.70),.008,'#b7b3a4');
      path(c,[P(-.56,.02),P(.70,.02),P(.30,.20),P(.16,.40),P(.0,.20)]);fillStroke(c,f.accent,.010);dot(c,P(.12,.20),.018,f.accent,.010);
      line(c,...P(-1.1,.80),...P(1.1,.80),.030,INK);line(c,...P(-1.1,.80),...P(1.1,.80),.014,'#d9d5c7');
    },
    student(c,T,f,R){
      const P=T.p;lapels(c,T,f.jacket,f.top,.72);tie(c,T,f.accent,R.lean,.60);
      for(let i=0;i<2;i++){const [x,y]=P(.06,.34+i*.12);line(c,x-.016,y+.006,x+.016,y-.006,.008,'#a83a3a')}
      dot(c,P(-.60,.44),.017,f.accent,.008);
      for(const x of [-.82,.90]){line(c,...P(x,.08),...P(x*1.02,.70),.036,INK);line(c,...P(x,.08),...P(x*1.02,.70),.020,f.pack)}
    },
    auntie(c,T,f){
      const P=T.p;path(c,[P(-.62,.34),P(.74,.34),P(.96,.78),P(1.02,1.1),P(-.90,1.1),P(-.86,.78)]);fillStroke(c,f.apron,.011);
      for(const x of [-.56,.68]){line(c,...P(x,.36),...P(x*.92,.06),.032,INK);line(c,...P(x,.36),...P(x*.92,.06),.016,f.apron)}
      line(c,...P(-1.1,.80),...P(1.1,.80),.030,INK);line(c,...P(-1.1,.80),...P(1.1,.80),.016,f.accent);
      const [x,y]=P(.06,.56);for(let i=0;i<5;i++){const a=i*TAU/5;circle(c,x+.017*cos(a),y+.017*sin(a),.012);c.fillStyle=f.accent;c.fill()}circle(c,x,y,.009);c.fillStyle='#ffe07a';c.fill();
    },
    king(c,T,f){
      const P=T.p;for(const x of [.02])for(const y of [.46,.62,.78])dot(c,P(x+.08,y),.014,f.accent,.007);
      line(c,...P(-1.1,.88),...P(1.1,.88),.040,INK);line(c,...P(-1.1,.88),...P(1.1,.88),.023,f.accent);
      path(c,[P(-1.2,-.02),P(1.2,-.02),P(1.18,.20),P(.62,.38),P(.10,.42),P(-.46,.38),P(-1.12,.20)]);fillStroke(c,'#fdf9ee',.012);
      for(const [x,y] of [[-.84,.18],[-.42,.29],[.02,.33],[.50,.30],[.92,.18]]){const [a,b]=P(x,y);ellipse(c,a,b,.007,.012,0);c.fillStyle=INK;c.fill()}
      dot(c,P(.10,.46),.022,'#3fa0d8',.010);
    },
    tee(c,T,f){const [x,y]=T.p(.10,.54);star5(c,x,y,.044*min(1.2,T.g),0,f.accent)},
    dress(c,T,f){
      const P=T.p;poly(c,[P(-.50,.04),P(.08,.20),P(-.20,.36)],f.accent,.009);poly(c,[P(.66,.04),P(.08,.20),P(.40,.36)],f.accent,.009);
      line(c,...P(-1.1,.82),...P(1.1,.82),.036,INK);line(c,...P(-1.1,.82),...P(1.1,.82),.020,f.accent);
    },
    hoodie(c,T,f){
      const P=T.p,d=dark(f.top,.16);c.beginPath();c.moveTo(...P(-.92,.10));c.quadraticCurveTo(...P(.08,.52),...P(1.06,.10));c.lineTo(...P(.7,-.1));c.lineTo(...P(-.6,-.1));c.closePath();fillStroke(c,d,.012);
      for(const x of [-.16,.32]){line(c,...P(x,.26),...P(x-.02,.50),.012,f.accent)}
      path(c,[P(-.50,.66),P(.66,.66),P(.86,.90),P(-.70,.90)]);fillStroke(c,d,.010);
    },
    judge(c,T,f){
      const P=T.p;path(c,[P(-.60,.0),P(.76,.0),P(.40,.30),P(.34,1.1),P(-.16,1.1),P(-.22,.30)]);fillStroke(c,f.accent,.010);
      poly(c,[P(-.12,.12),P(.28,.12),P(.24,.46),P(.08,.52),P(-.08,.46)],'#ffffff',.009);
    }
  };

  // Chest art of the role wardrobe.
  const stripe=(c,T,y,col,w=.030,x0=-1.12,x1=1.12)=>{line(c,...T.p(x0,y),...T.p(x1,y),w+.018,INK);line(c,...T.p(x0,y),...T.p(x1,y),w,col)};
  const hoops=(c,T,col,from=.12)=>{for(let y=from;y<1;y+=.17)line(c,...T.p(-1.15,y),...T.p(1.15,y),.026,col)};
  const heartAt=(c,x,y,s,col)=>{c.beginPath();c.moveTo(x,y+s);c.bezierCurveTo(x-s*1.7,y-s*.1,x-s*.9,y-s*1.4,x,y-s*.45);c.bezierCurveTo(x+s*.9,y-s*1.4,x+s*1.7,y-s*.1,x,y+s);c.closePath();fillStroke(c,col,.007)};
  Object.assign(art,{
    grocer(c,T,f){
      const P=T.p;poly(c,[P(-.50,.02),P(.02,.18),P(-.26,.30)],'#ffffff',.008);poly(c,[P(.66,.02),P(.14,.18),P(.42,.30)],'#ffffff',.008);
      path(c,[P(-.64,.34),P(.78,.34),P(1.0,.80),P(1.06,1.1),P(-.96,1.1),P(-.90,.80)]);fillStroke(c,f.apron,.012);
      for(const x of [-.58,.72]){line(c,...P(x,.36),...P(x*.88,.02),.034,INK);line(c,...P(x,.36),...P(x*.88,.02),.018,f.apron)}
      const [x,y]=P(-.24,.52);rrect(c,x,y,.078*T.g,.062,.010);fillStroke(c,dark(f.apron,.18),.009);for(const [u,col] of [[.018,'#e2473f'],[.038,'#f7f4ea'],[.056,'#f2b52a']])line(c,x+u*T.g,y+.012,x+u*T.g,y-.030,.011,col);
    },
    crop(c,T,f){
      const P=T.p;path(c,[P(-1.25,-.1),P(1.25,-.1),P(1.25,.56),P(.1,.62),P(-1.25,.56)]);fillStroke(c,f.top,.012);heartAt(c,...P(.10,.36),.024,f.accent);
      path(c,[P(-1.25,.80),P(1.25,.80),P(1.25,1.1),P(-1.25,1.1)]);fillStroke(c,f.pants,.011);const [x,y]=P(.10,.70);circle(c,x,y,.006);c.fillStyle=INK;c.fill();stripe(c,T,.84,'#f4c93f',.012);
    },
    hoops(c,T,f){hoops(c,T,f.accent)},
    patrol(c,T,f,R){
      const P=T.p,l=light(f.top,.14);poly(c,[P(-.50,.03),P(.04,.20),P(-.32,.32)],l,.009);poly(c,[P(.66,.03),P(.12,.20),P(.46,.32)],l,.009);tie(c,T,'#1b2340',R.lean,.66);
      const [x,y]=P(.60,.42);star5(c,x,y,.030*min(1.2,T.g),0,f.accent);{const [a,b]=P(-.86,.40);rrect(c,a,b,.046*T.g,.046,.007);fillStroke(c,l,.009)}
      stripe(c,T,.82,'#1b1d28',.040);const [u,v]=P(.10,.82);rrect(c,u-.022,v-.020,.044,.040,.006);fillStroke(c,f.accent,.008);
    },
    bunker(c,T,f){
      const P=T.p;stripe(c,T,.52,f.accent,.034);stripe(c,T,.92,f.accent,.034);line(c,...P(.10,.10),...P(.12,1),.016,INK);line(c,...P(.10,.10),...P(.12,1),.006,'#dfe5ea');
      poly(c,[P(-.60,-.02),P(.08,.12),P(-.24,.28),P(-.66,.16)],dark(f.top,.2),.010);poly(c,[P(.78,-.02),P(.12,.12),P(.44,.28),P(.84,.16)],dark(f.top,.2),.010);
      {const [x,y]=P(-.84,.30);rrect(c,x,y,.042*T.g,.050,.008);fillStroke(c,'#e2473f',.009)}
    },
    tunic(c,T,f){
      const P=T.p;path(c,[P(-.72,-.05),P(.88,-.05),P(.70,.12),P(-.54,.12)]);fillStroke(c,f.accent,.011);line(c,...P(.56,.12),...P(.62,1),.014,f.accent);for(const y of [.28,.48,.68,.88])dot(c,P(.42,y),.010,f.accent,.005);
      const [x,y]=P(-.78,.46);rrect(c,x,y,.066*T.g,.058,.008);fillStroke(c,'#ffffff',.010);rrect(c,x+.012,y-.034,.034*T.g,.032,.004);fillStroke(c,'#e2572f',.008);for(let i=0;i<3;i++)line(c,x+.018+i*.010*T.g,y-.030,x+.018+i*.010*T.g,y-.014,.004,INK);
    },
    pockets(c,T,f){
      const P=T.p,v=f.vest;poly(c,[P(-.46,.02),P(.06,.18),P(-.24,.30)],f.top,.008);poly(c,[P(.62,.02),P(.10,.18),P(.40,.30)],f.top,.008);
      path(c,[P(-1.3,-.1),P(-.46,-.02),P(-.14,.44),P(-.14,1.1),P(-1.3,1.1)]);fillStroke(c,v,.011);path(c,[P(1.3,-.1),P(.62,-.02),P(.32,.44),P(.32,1.1),P(1.3,1.1)]);fillStroke(c,v,.011);
      for(const [a,b,w] of [[-.90,.34,.046],[-.92,.64,.056],[.44,.34,.036],[.42,.64,.046]]){const [x,y]=P(a,b);rrect(c,x,y,w*T.g,.062,.007);fillStroke(c,light(v,.16),.009);line(c,x,y+.020,x+w*T.g,y+.020,.007,INK)}
    },
    gown(c,T,f){
      const P=T.p;c.beginPath();c.moveTo(...P(-1.2,-.1));c.lineTo(...P(-.78,.10));c.quadraticCurveTo(...P(-.40,.06),...P(.08,.26));c.quadraticCurveTo(...P(.56,.06),...P(.94,.10));c.lineTo(...P(1.2,-.1));c.closePath();fillStroke(c,'#f6e2da',.011);
      stripe(c,T,.80,f.accent,.030);dot(c,P(.08,.80),.022,'#ffffff',.009);for(const [x,y] of [[-.42,.44],[.10,.42],[.58,.44],[-.16,.60],[.36,.60]])dot(c,P(x,y),.007,'#e6c6d2',0);
      for(const x of [-.36,-.14,.08,.30,.52])dot(c,P(x,.03),.010,'#ffffff',.005);
    },
    tux(c,T,f){
      const P=T.p;lapels(c,T,f.jacket,f.top,.78);for(const y of [.38,.52,.66])dot(c,P(.10,y),.008,INK,0);
      const [x,y]=P(.09,.15);for(const s of [-1,1]){path(c,[[x,y],[x+s*.056,y-.034],[x+s*.056,y+.034]]);fillStroke(c,'#1a1820',.010)}dot(c,[x,y],.013,'#1a1820',.006);
      {const [a,b]=P(-.70,.36);c.save();c.translate(a,b);c.scale(.001,.001);flowerAt(c,0,0,26,f.accent);c.restore()}
    },
    tank(c,T,f,R){
      const P=T.p,skin=f.skin;for(const s of [-1,1]){path(c,[P(s*1.3+.04,-.12),P(s*.60+.05,-.12),P(s*.66+.05,.20),P(s*1.3+.04,.40)]);fillStroke(c,skin,.010)}
      c.beginPath();c.moveTo(...P(-.44,-.05));c.quadraticCurveTo(...P(.08,.34),...P(.60,-.05));c.closePath();fillStroke(c,skin,.010);
      const [x,y]=P(-.42,.40);rrect(c,x,y,.110*T.g,.104,.010);fillStroke(c,'#ffffff',.010);line(c,x+.034*T.g,y+.026,x+.076*T.g,y+.026,.015,f.accent);line(c,x+.076*T.g,y+.026,x+.050*T.g,y+.080,.015,f.accent);
      path(c,[P(-1.3,.88),P(1.3,.88),P(1.3,1.1),P(-1.3,1.1)]);fillStroke(c,f.shorts,.010);
    },
    trunks(c,T,f){
      const P=T.p;path(c,[P(-1.3,.76),P(1.3,.76),P(1.3,1.1),P(-1.3,1.1)]);fillStroke(c,f.shorts,.012);line(c,...P(-1.2,.81),...P(1.2,.81),.012,f.accent);
      c.lineWidth=.009;c.strokeStyle=dark(f.skin??SKIN,.45);for(const s of [-1,1]){c.beginPath();c.moveTo(...P(.08+s*.10,.34));c.quadraticCurveTo(...P(.08+s*.46,.42),...P(.08+s*.66,.26));c.stroke()}circle(c,...P(.09,.62),.006);c.fillStyle=INK;c.fill();
    },
    spacesuit(c,T,f){
      const P=T.p;stripe(c,T,.05,'#8fa5b6',.040);stripe(c,T,.90,'#8fa5b6',.030);const [x,y]=P(-.58,.30);rrect(c,x,y,.125*T.g,.120,.014);fillStroke(c,'#cbd8e0',.012);
      rrect(c,x+.012,y+.014,.060*T.g,.038,.006);fillStroke(c,'#2c4560',.008);for(const [u,v,col] of [[.092,.024,'#e2473f'],[.092,.052,'#f2b52a'],[.024,.082,'#46ad6b'],[.050,.082,'#4aa3e0'],[.078,.088,f.accent]])dot(c,[x+u*T.g,y+v],.011,col,.007);
      line(c,x-.004,y+.09,...P(-1.1,.62),.020,INK);line(c,x-.004,y+.09,...P(-1.1,.62),.009,f.accent);
    },
    robe(c,T,f){
      const P=T.p;path(c,[P(-.60,-.05),P(.76,-.05),P(.12,.52)]);fillStroke(c,'#cdbdf0',.011);for(const [x,y,r] of [[-.62,.42,.021],[.62,.40,.018],[-.24,.70,.016]])star5(c,...P(x,y),r,.2,f.accent);
      stripe(c,T,.84,f.accent,.026);const [x,y]=P(.12,.84);line(c,x,y,x+.02,y+.10,.026,INK);line(c,x,y,x+.02,y+.10,.012,f.accent);
    },
    buccaneer(c,T,f){
      const P=T.p,k=f.coat??f.vest??f.sleeve;hoops(c,T,'#2f5f9a',.10);path(c,[P(-1.3,-.1),P(-.56,-.02),P(-.36,.50),P(-.44,1.1),P(-1.3,1.1)]);fillStroke(c,k,.012);path(c,[P(1.3,-.1),P(.72,-.02),P(.52,.50),P(.60,1.1),P(1.3,1.1)]);fillStroke(c,k,.012);
      for(const y of [.30,.50,.70]){dot(c,P(-.62,y),.010,f.accent,.006);dot(c,P(.80,y),.010,f.accent,.006)}
      stripe(c,T,.84,'#2b2226',.044);const [x,y]=P(.08,.84);rrect(c,x-.034,y-.030,.068,.060,.008);fillStroke(c,f.accent,.010);rrect(c,x-.014,y-.012,.028,.024,.004);c.fillStyle='#2b2226';c.fill();
    },
    gi(c,T,f){
      const P=T.p,l=light(f.top,.22);path(c,[P(-.42,-.05),P(.58,-.05),P(.12,.36)]);fillStroke(c,'#f1ede2',.009);
      for(const [a,b] of [[P(-.46,-.02),P(.62,.78)],[P(.62,-.02),P(-.44,.78)]]){line(c,...a,...b,.036,INK);line(c,...a,...b,.020,l)}
      stripe(c,T,.82,f.accent,.044);const [x,y]=P(.10,.82);for(const s of [-1,1]){line(c,x,y,x+s*.030,y+.075,.028,INK);line(c,x,y,x+s*.030,y+.075,.013,f.accent)}dot(c,[x,y],.018,f.accent,.010);
    },
    blazer(c,T,f){
      const P=T.p;lapels(c,T,f.jacket,f.top,.60);for(let i=0;i<7;i++){const u=i/6-.5;dot(c,P(.10+u*.86,.20-.52*u*u),.010,'#ffffff',.006)}dot(c,P(.12,.72),.012,'#f4c93f',.007);const [x,y]=P(-.72,.50);line(c,x,y,x+.050*T.g,y-.006,.012,light(f.jacket,.3));
    },
    scrubs(c,T,f){
      const P=T.p;path(c,[P(-.42,-.05),P(.58,-.05),P(.08,.34)]);fillStroke(c,'#ffffff',.010);const [x,y]=P(-.80,.44);rrect(c,x,y,.062*T.g,.060,.008);fillStroke(c,light(f.top,.25),.009);heartAt(c,x+.031*T.g,y+.030,.014,f.accent);
      c.beginPath();c.moveTo(...P(.50,.08));c.quadraticCurveTo(...P(.72,.40),...P(.52,.60));c.lineWidth=.012;c.strokeStyle='#3f4a5a';c.stroke();dot(c,P(.52,.64),.019,'#dfe7ee',.009);
    },
    hivis(c,T,f){
      const P=T.p,v=f.vest;path(c,[P(-1.3,-.1),P(-.52,-.02),P(.02,.42),P(.02,1.1),P(-1.3,1.1)]);fillStroke(c,v,.012);path(c,[P(1.3,-.1),P(.70,-.02),P(.20,.42),P(.20,1.1),P(1.3,1.1)]);fillStroke(c,v,.012);
      line(c,...P(-1.2,.60),...P(0,.60),.034,f.accent);line(c,...P(.22,.60),...P(1.2,.60),.034,f.accent);for(const x of [-.66,.84])line(c,...P(x,-.02),...P(x,1.1),.030,f.accent);
      const [x,y]=P(-.50,.30);rrect(c,x,y,.040*T.g,.040,.005);fillStroke(c,'#ffffff',.008);
    },
    bib(c,T,f){
      const P=T.p;path(c,[P(-1.3,.72),P(1.3,.72),P(1.3,1.1),P(-1.3,1.1)]);fillStroke(c,'#ffffff',.012);dot(c,P(-.60,.80),.012,'#f2b52a',.007);
      const [x,y]=P(.10,.26);ellipse(c,x,y,.074*T.g,.066);fillStroke(c,f.accent,.012);ellipse(c,x-.006,y+.010,.030,.021);c.fillStyle='#f4c93f';c.fill();circle(c,x+.020,y-.012,.016);c.fill();path(c,[[x+.034,y-.014],[x+.052,y-.008],[x+.034,y-.002]]);c.fillStyle='#ee7a2f';c.fill();
    },
    fur(c,T,f){
      const P=T.p;path(c,[P(-1.2,-.08),P(1.2,-.08),P(1.2,.18),P(.86,.34),P(.70,.22),P(.44,.44),P(.24,.28),P(.02,.50),P(-.20,.28),P(-.42,.44),P(-.62,.22),P(-.84,.36),P(-1.2,.18)]);fillStroke(c,f.accent,.012);
      stripe(c,T,.82,'#4b3126',.050);const [x,y]=P(.08,.82);circle(c,x,y,.034);fillStroke(c,'#c79b45',.011);circle(c,x,y,.014);fillStroke(c,'#8a6426',.007);
    },
    stomacher(c,T,f){
      const P=T.p;path(c,[P(-.60,.08),P(.76,.08),P(.40,.78),P(.08,1.02),P(-.24,.78)]);fillStroke(c,'#fbe9c8',.012);for(const [y,w] of [[.30,.34],[.48,.27],[.66,.18]]){line(c,...P(.08-w,y-.04),...P(.08+w,y+.04),.010,f.accent);line(c,...P(.08+w,y-.04),...P(.08-w,y+.04),.010,f.accent)}
      dot(c,P(.08,.20),.020,'#3fa0d8',.009);
    },
    leather(c,T,f){
      const P=T.p,k=f.jacket;path(c,[P(-.52,-.05),P(.70,-.05),P(.44,1.1),P(-.28,1.1)]);fillStroke(c,f.top,.011);const [x,y]=P(.08,.50);c.save();c.translate(x,y);c.scale(.001,.001);bez(c,[12,-52,-34,4,-10,0,-4,0,-16,56,40,-18,20,-14,12,-14,12,-52]);fillStroke(c,'#f2b52a',9);c.restore();
      poly(c,[P(-.66,.0),P(-.30,.10),P(-.30,.42),P(-.62,.30)],light(k,.16),.010);poly(c,[P(.84,.0),P(.46,.10),P(.48,.42),P(.80,.30)],light(k,.16),.010);for(const x0 of [-.30,.48])line(c,...P(x0,.46),...P(x0+(x0<0?.02:-.03),1),.008,f.accent);
    },
    bathrobe(c,T,f){
      const P=T.p;path(c,[P(-.40,-.05),P(.56,-.05),P(.10,.44)]);fillStroke(c,SKIN,.010);for(const [a,b] of [[P(-.48,-.02),P(.24,.80)],[P(.64,-.02),P(.02,.80)]]){line(c,...a,...b,.052,INK);line(c,...a,...b,.035,f.accent)}
      stripe(c,T,.82,f.accent,.034);const [x,y]=P(.12,.82);for(const s of [-1,1]){ellipse(c,x+s*.030,y,.026,.018,s*.3);fillStroke(c,f.accent,.010)}
    }
  });
  // Seen from behind. fill replaces the torso colour, bow ties at the waist.
  const yoke=(c,T,col)=>poly(c,[T.p(-.60,-.02),T.p(.60,-.02),T.p(.48,.10),T.p(-.48,.10)],col,.009);
  const seam=(c,T,col,from=.12)=>line(c,...T.p(0,from),...T.p(0,.99),.009,col);
  const rearArt={
    grocer:{art(c,T,f){yoke(c,T,'#ffffff');const P=T.p;for(const s of [-1,1]){line(c,...P(s*.62,.0),...P(-s*.12,.76),.034,INK);line(c,...P(s*.62,.0),...P(-s*.12,.76),.018,f.apron)}stripe(c,T,.80,f.apron,.018,-1.02,1.02)},bow:f=>f.apron},
    crop:{art(c,T,f){path(c,[T.p(-1.1,-.1),T.p(1.1,-.1),T.p(1.1,.56),T.p(-1.1,.56)]);fillStroke(c,f.top,.012);path(c,[T.p(-1.1,.80),T.p(1.1,.80),T.p(1.1,1.1),T.p(-1.1,1.1)]);fillStroke(c,f.pants,.011);seam(c,T,INK,.84)}},
    hoops:{art(c,T,f){hoops(c,T,f.accent)}},
    patrol:{art(c,T,f){yoke(c,T,light(f.top,.14));stripe(c,T,.82,'#1b1d28',.040,-1.02,1.02);const [x,y]=T.p(.46,.90);rrect(c,x-.02,y-.02,.046,.056,.006);fillStroke(c,'#1b1d28',.009)}},
    bunker:{fill:f=>f.coat,art(c,T,f){yoke(c,T,dark(f.top,.2));stripe(c,T,.40,f.accent,.034,-1.02,1.02);stripe(c,T,.92,f.accent,.034,-1.02,1.02)}},
    tunic:{art(c,T,f){yoke(c,T,f.accent);seam(c,T,dark(f.top,.2));stripe(c,T,.70,f.accent,.016,-.5,.5)}},
    pockets:{fill:f=>f.vest,art(c,T,f){yoke(c,T,f.top);const [x,y]=T.p(-.52,.52);rrect(c,x,y,.108*T.g,.092,.010);fillStroke(c,light(f.vest,.16),.010);line(c,x,y+.030,x+.108*T.g,y+.030,.008,INK)}},
    gown:{art(c,T,f){for(const y of [.18,.34,.50,.66])dot(c,T.p(0,y),.009,'#ffffff',.005);stripe(c,T,.80,f.accent,.030,-1.02,1.02)},bow:f=>f.accent},
    tux:{fill:f=>f.jacket,art(c,T,f){yoke(c,T,light(f.jacket,.16));seam(c,T,light(f.jacket,.3))}},
    tank:{art(c,T,f){for(const s of [-1,1]){path(c,[T.p(s*1.1,-.12),T.p(s*.46,-.12),T.p(s*.30,.34),T.p(s*1.1,.52)]);fillStroke(c,f.skin,.010)}path(c,[T.p(-1.1,.88),T.p(1.1,.88),T.p(1.1,1.1),T.p(-1.1,1.1)]);fillStroke(c,f.shorts,.010)}},
    trunks:{art(c,T,f){seam(c,T,dark(f.skin??SKIN,.3),.10);path(c,[T.p(-1.1,.76),T.p(1.1,.76),T.p(1.1,1.1),T.p(-1.1,1.1)]);fillStroke(c,f.shorts,.012)}},
    spacesuit:{art(c,T,f){stripe(c,T,.05,'#8fa5b6',.040,-1.02,1.02);stripe(c,T,.90,'#8fa5b6',.030,-1.02,1.02)}},
    robe:{art(c,T,f){for(const [x,y,r] of [[-.46,.30,.022],[.40,.48,.019],[-.10,.64,.015]])star5(c,...T.p(x,y),r,.2,f.accent);stripe(c,T,.84,f.accent,.026,-1.02,1.02)}},
    buccaneer:{fill:f=>f.coat??f.vest??f.sleeve,art(c,T,f){const k=f.coat??f.vest??f.sleeve;yoke(c,T,light(k,.16));seam(c,T,dark(k,.4));stripe(c,T,.78,dark(k,.25),.026,-.6,.6);for(const s of [-1,1])dot(c,T.p(s*.5,.78),.011,f.accent,.006)}},
    gi:{art(c,T,f){yoke(c,T,light(f.top,.22));stripe(c,T,.82,f.accent,.044,-1.02,1.02)}},
    blazer:{fill:f=>f.jacket,art(c,T,f){yoke(c,T,light(f.jacket,.16));seam(c,T,dark(f.jacket,.4))}},
    scrubs:{art(c,T,f){yoke(c,T,'#ffffff');stripe(c,T,.66,light(f.top,.3),.018,-.6,.6)}},
    hivis:{fill:f=>f.vest,art(c,T,f){for(const s of [-1,1])line(c,...T.p(s*.56,-.02),...T.p(s*.56,.60),.030,f.accent);line(c,...T.p(-1.02,.60),...T.p(1.02,.60),.034,f.accent)}},
    bib:{art(c,T,f){path(c,[T.p(-1.1,.72),T.p(1.1,.72),T.p(1.1,1.1),T.p(-1.1,1.1)]);fillStroke(c,'#ffffff',.012)}},
    fur:{art(c,T,f){stripe(c,T,.82,'#4b3126',.050,-1.02,1.02)}},
    stomacher:{art(c,T,f){for(const y of [.22,.38,.54,.70]){line(c,...T.p(-.14,y),...T.p(.14,y+.10),.010,f.accent);line(c,...T.p(.14,y),...T.p(-.14,y+.10),.010,f.accent)}},bow:f=>f.accent},
    leather:{fill:f=>f.jacket,art(c,T,f){yoke(c,T,light(f.jacket,.16));star5(c,...T.p(0,.46),.050*min(1.2,T.g),0,f.accent);stripe(c,T,.88,light(f.jacket,.2),.018,-1.02,1.02)}},
    bathrobe:{art(c,T,f){yoke(c,T,f.accent);stripe(c,T,.82,f.accent,.030,-1.02,1.02)}}
  };

  // ------------------------------------------------- limb details
  function legWear(c,l,F,shade,loose){
    if(F.socks)tube(c,l,1.46,1.9,.045*loose,shade(F.socks));
    if(F.bands)for(const u of F.bandsAt?.leg??[1.2])cuff(c,l,u,.021*loose,shade(F.bands));
    if(F.shorts)tube(c,l,0,F.shortsLen??.8,.062*loose,shade(F.shorts));
  }
  function armWear(c,a,F,shade,loose){
    if(F.rings)for(let u=.2;u<(F.sleeveLen??1.74)-.05;u+=.30)cuff(c,a,u,.016*loose,shade(F.rings));
    if(F.bands)for(const u of F.bandsAt?.arm??[1.2])cuff(c,a,u,.020*loose,shade(F.bands));
  }
  // Swim fins keep the ankle and the sole line of the shoe they replace.
  function fin(c,l,col,side=0){
    const d=l.facing??side,k=sign0(d||1)*max(.55,abs(d));
    c.save();c.translate(...l.end);c.rotate(l.angle??0);
    c.beginPath();c.moveTo(-.030*k,.021);c.quadraticCurveTo(-.034*k,-.034,.010*k,-.034);c.quadraticCurveTo(.070*k,-.034,.146*k,-.012);c.lineTo(.166*k,.021);c.closePath();fillStroke(c,col,.013);
    line(c,.050*k,.006,.126*k,.012,.007,dark(col,.4));c.restore();
  }
  const sign0=v=>v<0?-1:1;

  // ---------------------------------------------------------- worn gear
  // Body space, figure height 1. behind: before the body (after it when the
  // actor is seen from the back), over: on the chest, front: above the head
  // and the arms. q is 0 in front or from behind and 1 in profile.
  const space=(c,x,y,r,fn,k=1)=>{c.save();c.translate(x,y);c.rotate(r);c.scale(.001*k,.001*k);fn();c.restore()};
  const bar=(c,x1,y1,x2,y2,w,col,e=13)=>{line(c,x1,y1,x2,y2,w+2*e,INK);line(c,x1,y1,x2,y2,w,col)};
  const box0=(c,x,y,w,h,col,r=12,lw=14)=>{rrect(c,x,y,w,h,r);fillStroke(c,col,lw)};
  const rearX=(T,v,q,out)=>T.s*(1-q)-q*(T.rear(v)+out);
  const katana=(c,L=430)=>{bar(c,0,0,0,L,20,'#2d2a38');line(c,0,60,0,L-10,6,'#8d2f3a');ellipse(c,0,0,34,13);fillStroke(c,'#d8b04a',12);bar(c,0,-14,0,-136,15,'#8d2f3a');for(const y of [-40,-74,-108])line(c,-7,y-8,7,y+8,6,'#f4efe2')};
  const gears={
    oxygen:{behind(c,T,R,{q}){
      const w=lerp(.430,.170,q),x=rearX(T,.4,q,.080),y=T.top+.012;space(c,x,y,0,()=>{const W=w*1000;box0(c,-W/2,0,W,318,'#dfe7ec',44,16);box0(c,-W/2+20,30,W-40,60,'#b9c8d2',18,11);box0(c,-W*.30,128,W*.60,120,'#c6d3dc',18,12);for(const s of [-1,1])if(q<.6||s<0)bar(c,s*W*.40,296,s*W*.40,330,18,'#8fa5b6',11)})}},
    cube:{behind(c,T,R,{q,b,o}){
      const w=lerp(.470,.330,q),x=rearX(T,.4,q,.165),y=T.top-.070,col='#2d6f9a';space(c,x,y,0,()=>{const W=w*1000;box0(c,-W/2,0,W,392,col,30,17);box0(c,-W/2,0,W,74,light(col,.18),26,14);line(c,-W/2+16,316,W/2-16,316,26,'#fff3d6');
        c.save();c.translate(0,196);c.scale(1.15,1.15);circle(c,0,0,56);fillStroke(c,'#fff3d6',12);bez(c,[-34,2,-34,-40,34,-40,34,2]);fillStroke(c,'#e0a04a',9);line(c,-34,10,34,10,14,'#5c9a4a');line(c,-32,24,32,24,16,'#c9803a');c.restore()});
      if(b<100)for(const s of q>.5?[0]:[-1,1]){}},
      over(c,T,R,{q,b}){if(b>90)return;const col='#234f70';if(q<.5)for(const s of [-1,1]){const [x,y]=T.p(s*.74+.06,.0),[u,v]=T.p(s*.80+.06,.72);line(c,x,y+.01,u,v,.044,INK);line(c,x,y+.01,u,v,.026,col)}else{c.beginPath();c.moveTo(T.s-.01,T.top+.02);c.quadraticCurveTo(T.fore(.3)*.9,T.top+.10,-.02,T.top+.25);c.lineWidth=.044;c.strokeStyle=INK;c.stroke();c.lineWidth=.026;c.strokeStyle=col;c.stroke()}}},
    backblade:{behind(c,T,R,{q,b}){const s=b>90?-1:1;space(c,lerp(.155*s,-T.rear(.2)-.035,q)+T.s,T.top+.000,lerp(.62*s,.10,q),()=>katana(c,430))},
      over(c,T,R,{q,b}){if(b>90||q>.7)return;line(c,...T.p(.86,-.02),...T.p(-1.02,.74),.034,INK);line(c,...T.p(.86,-.02),...T.p(-1.02,.74),.018,'#8d2f3a')}},
    swords:{behind(c,T,R,{q,b}){const s=b>90?-1:1,x=lerp(-.05*s,-.02,q),y=T.bot-.045;for(const [d,L,a] of [[0,330,1.12],[.030,250,1.02]])space(c,x,y+d,lerp(a*s,a,q),()=>bar(c,0,0,0,L,20,'#2d2a38'))},
      over(c,T,R,{q,b}){if(b>90&&q<.6)return;const x=lerp(-T.half(.8)*.62,.03,q),y=T.bot-.045;for(const [d,a] of [[0,1.12],[.034,1.02]])space(c,x,y+d,a-PI,()=>{ellipse(c,0,0,32,12);fillStroke(c,'#d8b04a',12);bar(c,0,14,0,120-d*900,15,'#8d2f3a');for(const v of [40,72])line(c,-7,v-8,7,v+8,6,'#f4efe2')},1)}},
    tripod:{behind(c,T,R,{q,b}){const s=b>90?-1:1;space(c,lerp(.225*s,-T.rear(.2)-.050,q)+T.s,T.top-.030,lerp(.92*s,.08,q),()=>{for(const d of [-26,26,0])bar(c,d*.3,40,d*2.2,470,13,'#4a5162',11);for(const d of [-26,26,0])bar(c,d*2.1,440,d*2.25,476,13,'#d9543f',9);box0(c,-34,-16,68,70,'#4a5162',12,13);box0(c,-46,-44,92,30,'#8892a6',8,12);bar(c,30,14,86,34,11,'#8892a6',10)})}},
    camera:{over(c,T,R,{q,b}){if(b>100)return;for(const s of q<.5?[-1,1]:[1]){line(c,...T.p(s*.52+.06,-.02),...T.p(.08+s*.20,.46),.020,'#2b2226')}
      const [x,y]=T.p(.08,.56);space(c,x+.012*q,y,0,()=>{c.scale(lerp(1,.62,q),1);box0(c,-74,-46,148,96,'#2c3040',16,14);box0(c,-30,-68,60,28,'#8892a6',8,11);circle(c,0,4,38);fillStroke(c,'#8892a6',12);circle(c,0,4,21);fillStroke(c,'#4aa3e0',9)})}},
    sack:{behind(c,T,R,{q,b}){const s=b>90?1:-1,x=lerp(.215*s,-T.rear(.4)-.120,q),y=T.top+.150;
        space(c,x,y,lerp(.30*s*-1,.34,q),()=>{bez(c,[-34,-196,-60,-150,-190,-100,-196,40,-200,190,-96,214,0,212,110,212,204,180,196,36,190,-100,66,-150,34,-196]);fillStroke(c,'#c69a5e',17);strands(c,[[-90,-60,-130,10,-120,90],[70,-90,124,-20,126,70]],dark('#c69a5e',.35),10);path(c,[[-34,-196],[-66,-262],[-14,-240],[18,-270],[60,-250],[34,-196]]);fillStroke(c,'#c69a5e',14);bar(c,-36,-192,36,-192,16,'#7a4a2b',11);circle(c,4,66,54);fillStroke(c,'#f0c23c',13);star5(c,4,66,30,0,'#fff3b8')},.92)}},
    guitar:{over(c,T,R,o){if(o.b<=90)gears.guitar.art(c,T,o)},behind(c,T,R,o){if(o.b>90)gears.guitar.art(c,T,o)},
      art(c,T,{q,b}){const s=b>90?-1:1;space(c,lerp(-.052*s,T.fore(.7)+.020,q),T.bot-.045,lerp(1.02*s,1.02,q),()=>{
        bar(c,0,-60,0,-360,24,'#7a4a2b');for(const y of [-120,-170,-220,-270])line(c,-11,y,11,y,5,'#e8d6a8');box0(c,-26,-428,52,76,'#5b3524',10,13);for(const s of [-1,1])for(const y of [-410,-376]){circle(c,s*36,y,9);fillStroke(c,'#e8e2d0',8)}
        bez(c,[0,-104,70,-112,98,-62,74,-14,70,14,132,40,124,116,112,184,-112,184,-124,116,-132,40,-70,14,-74,-14,-98,-62,-70,-112,0,-104]);fillStroke(c,'#e0913c',16);bez(c,[30,-60,64,-50,50,0,44,20,80,60,90,90,80,130,60,150,20,158,44,90,30,20,30,-60]);c.fillStyle='rgba(60,20,20,.18)';c.fill();circle(c,0,24,36);fillStroke(c,'#3a2420',11);box0(c,-40,96,80,20,'#5b3524',6,9);for(const x of [-7,7])line(c,x,-340,x,100,4,'#fff6df')})}},
    ring:{over(c,T,R,o){gears.ring.half(c,T,o,o.b>90?2:0)},behind(c,T,R,o){gears.ring.half(c,T,o,o.b>90?0:2)},
      half(c,T,{q,b,t},part){
        const x=0,y=T.top+T.H*.80,rx=lerp(T.half(.8)+.105,T.half(.8)+.085,q),ry=.062,arc=()=>{c.beginPath();part?c.ellipse(x,y,rx,ry,0,PI,TAU):c.ellipse(x,y,rx,ry,0,0,PI)},dir=b>90?-1:1;
        c.lineCap='round';arc();c.lineWidth=.118;c.strokeStyle=INK;c.stroke();arc();c.lineWidth=.086;c.strokeStyle='#ffd23f';c.stroke();
        if(!part){c.lineCap='butt';for(const a of [.5,1.35,2.2,2.95]){c.beginPath();c.ellipse(x,y,rx,ry,0,a-.13,a+.13);c.lineWidth=.086;c.strokeStyle='#fffaf0';c.stroke()}c.beginPath();c.ellipse(x,y-.018,rx,ry,0,.4,2.7);c.lineWidth=.010;c.strokeStyle='rgba(255,255,255,.75)';c.lineCap='round';c.stroke()}
        // The duck looks where the swimmer looks.
        if(!part===(b<=90)){const f=lerp(.88,1,q);space(c,x+dir*rx*f+.026*dir,y-.030,0,()=>{c.scale(dir*1.18,1.18);bez(c,[-46,20,-52,-60,-30,-90,-14,-104,-30,-190,96,-198,92,-108,90,-70,56,-60,52,20]);fillStroke(c,'#ffd23f',15);bez(c,[80,-134,120,-146,150,-134,146,-120,140,-100,110,-94,84,-98]);fillStroke(c,'#f07a2f',12);circle(c,46,-136,12);c.fillStyle=INK;c.fill();circle(c,42,-140,4);c.fillStyle='#fff';c.fill()})}
      }},
    sash:{over(c,T,R,{q,b}){const s=b>90?-1:1,P=(b>90?T.back:T).p;c.save();T.shape(c);c.clip();for(const [w,col] of [[.082,INK],[.062,'#fff6e6'],[.034,'#c4303c']])line(c,...P(-1.0*s,.0),...P(1.0*s,.88),w,col);c.restore();T.shape(c);fillStroke(c,null,.017);
      if(b<100){const [x,y]=T.p(.78,.76);space(c,x,y,0,()=>{for(const s of [-1,1]){path(c,[[0,10],[s*34,86],[s*8,74]]);fillStroke(c,'#c4303c',10)}blobs(c,Array.from({length:8},(_,i)=>[34*cos(i*TAU/8),34*sin(i*TAU/8),17]),'#c4303c',11);circle(c,0,0,25);fillStroke(c,'#f4c93f',10)})}},behind(c,T,R,o){if(o.b>90)gears.sash.over(c,T,R,o)}},
    towel:{front(c,T,R,{q,b}){const a=R.arms.L.root;space(c,lerp(b>90?R.arms.R.root[0]:a[0],-.010,q),a[1]-.050,0,()=>{bez(c,[-52,-14,-20,-34,30,-30,50,-6,56,40,50,110,54,172,20,184,-20,184,-54,172,-50,110,-62,40,-52,-14]);fillStroke(c,'#fdfbf4',14);for(const y of [128,150])line(c,-42,y,42,y,9,'#d9543f')})}},
    keys:{over(c,T,R,{q,b}){const [x,y]=(b>90?T.back:T).p(b>90?.6:-.62,.82);space(c,x,y,0,()=>{circle(c,0,30,34);c.lineWidth=26;c.strokeStyle=INK;c.stroke();c.lineWidth=8;c.strokeStyle='#d7dce2';c.stroke();for(const [a,col] of [[-.45,'#f0c23c'],[.05,'#c7ced6'],[.5,'#e2843c']]){c.save();c.translate(0,58);c.rotate(a);circle(c,0,18,18);fillStroke(c,col,10);bar(c,0,38,0,92,11,col,9);line(c,8,80,20,80,12,INK);c.restore()}})},behind(c,T,R,o){if(o.b>90)gears.keys.over(c,T,R,o)}},
    ruff:{over(c,T,R,o){gears.ruff.art(c,T)},behind(c,T,R,o){if(o.b>90)gears.ruff.art(c,T)},
      art(c,T){space(c,T.s*1.5,T.top+.022,0,()=>{const n=15,l=Array.from({length:n},(_,i)=>{const a=i*TAU/n;return [168*cos(a),38*sin(a),42]});blobs(c,l,'#fffaf0',14);ellipse(c,0,0,170,44);c.fillStyle='#fffaf0';c.fill();for(const [x,y] of l)line(c,x*.45,y*.5,x*1.05,y*1.4,6,'#d9c7b8')})}},
    shoulders:{front(c,T,R,{q,b,f}){for(const k of q>.55?['R']:['L','R']){const a=R.arms[k],s=k==='L'?-1:1,[x,y]=a.root;space(c,x+s*.022*(1-q),y-.028,s*-.22*(1-q),()=>{for(let i=3;i>=0;i--){box0(c,-62-i*4,i*36-10,124+i*8,46,i%2?'#d8b04a':'#a8303c',10,13)}box0(c,-66,-26,132,34,'#2f3f73',14,13)})}}},
    parrot:{front(c,T,R,{q,b,t}){const L=R.arms.L.root,x=lerp((b>90?1:-1)*(abs(L[0])+.075),-.175,q),y=L[1]-.040;space(c,x,y+.004*sin(t*3),0,()=>{const m=b>90||q>.5?1:-1;c.scale(m,1);
        bez(c,[-44,40,-96,110,-104,170,-84,210,-60,190,-20,130,0,60]);fillStroke(c,'#2f7fc4',13);bez(c,[-60,-30,-66,-120,-40,-172,16,-176,74,-176,88,-116,66,-70,84,0,50,72,0,78,-46,74,-66,30,-60,-30]);fillStroke(c,'#e2473f',15);bez(c,[-52,-24,-20,-50,26,-20,14,34,0,66,-40,64,-56,40]);fillStroke(c,'#46ad6b',12);
        bez(c,[62,-150,116,-156,124,-108,92,-84,86,-100,72,-104,60,-106]);fillStroke(c,'#f4c93f',12);circle(c,30,-132,20);fillStroke(c,'#fff',9);circle(c,34,-131,8);c.fillStyle=INK;c.fill();for(const d of [-14,16])line(c,d,78,d,100,13,INK)})}},
    necklace:{over(c,T,R,{b}){if(b>100)return;c.beginPath();c.moveTo(...T.p(-.40,.02));c.quadraticCurveTo(...T.p(.08,.66),...T.p(.56,.02));c.lineWidth=.012;c.strokeStyle='#c79b45';c.stroke();dot(c,T.p(.08,.36),.024,'#c79b45',.010)}},
    medal:{over(c,T,R,{b}){if(b>100)return;const a=T.p(.08,.52);for(const s of [-1,1]){line(c,...T.p(.08+s*.40,-.02),...a,.032,INK);line(c,...T.p(.08+s*.40,-.02),...a,.018,s<0?'#2f6fd0':'#e2473f')}dot(c,a,.036,'#f4c93f',.012);star5(c,...a,.018,0,'#fff6c4')}}
  };
  const gearAlias={oksijen:'oxygen',kutucanta:'cube',katana:'backblade',kiliclar:'swords',ucayak:'tripod',kamera:'camera',cuval:'sack',gitar:'guitar',simit:'ring',kusak:'sash',havlu:'towel',anahtarlik:'keys',yakalik:'ruff',omuzluk:'shoulders',papagan:'parrot',kolye:'necklace',madalya:'medal'};
  function gearOf(o){
    const list=o.gear?Array.isArray(o.gear)?o.gear:[o.gear]:[];
    return list.filter(v=>v&&v!=='none').map(v=>{const k=gearAlias[v]??v;if(!Object.hasOwn(gears,k))throw RangeError('Unknown gear '+v);return gears[k]});
  }

  // ---------------------------------------------------------- held items
  // Drawn upright in 1/1000 units from the palm, +x away from the body.
  // at: resting palm from the shoulder in arm lengths, [out,down] in front and
  // [forward,down] in profile. A hand that a scene commits to an object, a
  // target or a desk always puts its own item away.
  const comic=(id,s)=>c=>StickComicProps.draw(c,id,{s,anchor:'grip',shadow:false,lw:14/s,alpha:c.globalAlpha});
  const steel='#cfd8df',wood='#b9793f';
  const tulip=(c,x,y,s=1)=>{c.save();c.translate(x,y);c.scale(s,s);ellipse(c,0,4,40,11);fillStroke(c,'#fffaf0',10);const q=()=>bez(c,[-25,-78,-22,-50,-10,-46,-14,-34,-24,-20,-22,0,0,0,22,0,24,-20,14,-34,10,-46,22,-50,25,-78]);q();fillStroke(c,'#b5381f',11);c.save();q();c.clip();c.fillStyle='rgba(255,255,255,.72)';c.fillRect(-40,-84,80,16);c.restore();c.restore()};
  const board=(c,shape,col)=>{shape();fillStroke(c,col,16)};
  const held={
    mic:{at:[.72,.02],side:[.70,.16],tip:.30,size:1.3,front:true,draw(c){c.save();c.rotate(-.52);bar(c,0,44,0,-58,30,'#2c3040',12);box0(c,-34,-92,68,48,'#e2473f',10,13);circle(c,0,-126,47);fillStroke(c,'#8892a6',14);strands(c,[[-34,-140,0,-120,34,-140],[-34,-114,0,-96,34,-114],[0,-168,-8,-126,0,-84]],'#5b6478',7);c.restore()}},
    scissors:{at:[.74,.04],side:[.90,.16],tip:.25,front:true,draw(c){c.save();c.rotate(.20);for(const s of [-1,1]){c.save();c.translate(0,-66);c.rotate(s*.34);path(c,[[-17,20],[-15,-150],[s*6,-206],[17,-150],[17,20]]);fillStroke(c,steel,14);c.restore()}for(const s of [-1,1]){c.beginPath();c.moveTo(0,-60);c.quadraticCurveTo(s*12,-20,s*34,-8);c.lineWidth=40;c.strokeStyle=INK;c.stroke();ellipse(c,s*48,34,34,46,s*-.3);c.lineWidth=44;c.strokeStyle=INK;c.stroke();ellipse(c,s*48,34,34,46,s*-.3);c.lineWidth=18;c.strokeStyle='#e2473f';c.stroke()}circle(c,0,-66,15);fillStroke(c,'#f2c23c',10);c.restore()}},
    comb:{at:[.62,.30],side:[.36,.66],draw(c){c.save();c.rotate(-.3);box0(c,-20,-170,30,230,'#e2843c',10,12);for(let i=0;i<8;i++)bar(c,12,-158+i*20,46,-158+i*20,5,'#e2843c',6);c.restore()}},
    tray:{at:[.80,-.30],side:[.82,-.24],draw(c,{t}){c.save();c.rotate(.05*sin(t*2.6));const y=250;for(const x of [-104,104,0])line(c,0,-6,x,y-10,20,INK);tulip(c,-62,y-14,1.05);tulip(c,62,y-14,1.05);for(const x of [-104,104,0])line(c,0,-6,x,y-10,7,'#d7dce2');tulip(c,0,y-4,1.15);ellipse(c,0,y,146,30);c.save();c.beginPath();c.rect(-180,y,360,60);c.clip();ellipse(c,0,y,146,30);fillStroke(c,'#d9b154',16);c.restore();bar(c,-140,y+4,140,y+4,14,'#f1cf74',11);circle(c,0,-22,20);c.lineWidth=24;c.strokeStyle=INK;c.stroke();c.lineWidth=8;c.strokeStyle='#d7dce2';c.stroke();c.restore()}},
    axe:{at:[.80,.34],side:[.95,.34],tip:.10,draw(c){c.save();c.rotate(.10);bar(c,0,250,0,-330,22,wood);bez(c,[-24,-320,30,-330,70,-340,132,-384,166,-310,166,-250,132,-180,70,-226,30,-236,-24,-244]);fillStroke(c,'#e2473f',15);bez(c,[128,-372,158,-310,158,-250,128,-192,176,-230,184,-330,128,-372]);fillStroke(c,steel,11);path(c,[[-24,-310],[-112,-282],[-24,-254]]);fillStroke(c,'#e2473f',14);c.restore()}},
    battleaxe:{at:[.80,.34],side:[.95,.34],tip:.10,draw(c){c.save();c.rotate(.08);bar(c,0,250,0,-340,22,'#7a4a2b');for(const s of [-1,1]){bez(c,[s*10,-318,s*60,-316,s*110,-350,s*130,-388,s*176,-310,s*176,-230,s*130,-150,s*110,-196,s*60,-226,s*10,-224]);fillStroke(c,steel,15)}box0(c,-28,-330,56,118,'#8d7a55',10,13);c.restore()}},
    photo:{at:[.86,.06],side:[.98,.06],front:true,draw(c){box0(c,-86,-112,196,136,'#2c3040',22,16);box0(c,-86,-112,196,38,'#8892a6',18,13);box0(c,-44,-200,112,70,'#f4f1e6',12,15);box0(c,-30,-186,84,42,'#fffbd6',8,9);bar(c,12,-130,12,-112,30,'#2c3040',12);circle(c,14,-34,56);fillStroke(c,'#aeb8c6',15);circle(c,14,-34,34);fillStroke(c,'#3f86c4',11);circle(c,2,-46,10);c.fillStyle='#fff';c.fill();circle(c,-64,-128,14);fillStroke(c,'#e2473f',10)}},
    selfie:{at:[.74,-.24],side:[.80,-.22],draw(c){c.save();c.rotate(.30);bar(c,0,60,0,-250,14,'#3b3f4f',12);bar(c,0,50,0,-10,24,'#ff7fb2',12);c.translate(0,-300);c.rotate(-.34);box0(c,-62,-96,124,192,'#2b2f3a',24,15);box0(c,-46,-76,92,142,'#8fdcff',8,0);heartAt(c,0,0,26,'#ff5b8f');c.lineWidth=9;c.strokeStyle=INK;c.stroke();circle(c,0,-86,6);c.fillStyle='#fff';c.fill();c.restore()}},
    wheel:{at:[.78,.12],side:[.98,.16],front:true,draw(c){c.save();c.translate(18,-104);c.rotate(-.2);circle(c,0,0,118);c.lineWidth=58;c.strokeStyle=INK;c.stroke();for(const a of [PI/2,PI+.35,-.35])bar(c,0,0,108*cos(a),108*sin(a),24,'#8892a6',12);circle(c,0,0,118);c.lineWidth=30;c.strokeStyle='#3a3f50';c.stroke();for(const a of [.2,1.3,2.4,3.5,4.6,5.7]){c.beginPath();c.arc(0,0,118,a,a+.34);c.lineWidth=30;c.strokeStyle='#5a6178';c.stroke()}circle(c,0,0,38);fillStroke(c,'#f0c83c',14);c.restore()}},
    cutlass:{at:[.82,.26],side:[.78,.26],draw(c){c.save();c.rotate(.30);bez(c,[-20,-26,-24,-140,-18,-260,64,-400,60,-280,64,-140,24,-26]);fillStroke(c,steel,15);strands(c,[[0,-60,2,-180,34,-300]],'#ffffff',9);bar(c,0,-10,0,54,20,'#5b3524',12);bez(c,[-64,-28,-20,-44,30,-44,56,-26,86,20,60,72,6,76,40,50,46,10,30,-6,0,-14,-30,-14,-64,-28]);fillStroke(c,'#e7bb4c',13);c.restore()}},
    shuriken:{at:[.86,-.06],side:[.86,-.06],draw(c,{t}){c.save();c.translate(20,-64);c.rotate(.3);const p=[];for(let i=0;i<8;i++){const a=i*PI/4,d=i%2?36:120;p.push([d*cos(a),d*sin(a)])}path(c,p);fillStroke(c,steel,15);circle(c,0,0,20);fillStroke(c,'#5b6478',11);c.restore()}},
    bouquet:{at:[.74,.30],side:[.86,.26],size:1.12,front:true,draw(c){path(c,[[-52,-60],[52,-60],[20,78],[-20,78]]);fillStroke(c,'#fff3e6',14);for(const s of [-1,1]){bez(c,[0,16,s*20,40,s*50,80,s*40,128,s*30,110,s*12,80,0,16]);fillStroke(c,'#f3a9bd',11)}for(const [x,y] of [[-120,-86],[118,-88],[-78,-160],[84,-160]]){ellipse(c,x,y,40,17,x>0?-.6:.6);fillStroke(c,'#5aa466',11)}for(const [x,y,r,col] of [[-74,-84,44,'#ef7f9d'],[74,-86,44,'#ffffff'],[-46,-148,42,'#ffffff'],[52,-148,42,'#ef7f9d'],[0,-104,52,'#ffd1dd']])flowerAt(c,x,y,r,col)}},
    ringbox:{at:[.74,.04],side:[.98,.16],draw(c){path(c,[[-74,-34],[-62,-128],[78,-128],[74,-34]]);fillStroke(c,'#7a1f34',15);path(c,[[-54,-44],[-46,-114],[62,-114],[56,-44]]);fillStroke(c,'#fff3f3',9);box0(c,-78,-38,156,62,'#b02a45',14,15);c.beginPath();c.arc(0,-82,40,0,TAU);c.lineWidth=40;c.strokeStyle=INK;c.stroke();c.lineWidth=15;c.strokeStyle='#f4c93f';c.stroke();path(c,[[-46,-160],[-26,-190],[26,-190],[46,-160],[0,-106]]);fillStroke(c,'#a8ecff',13);line(c,-24,-160,24,-160,7,'#ffffff')}},
    dumbbell:{at:[.86,.02],side:[.90,.06],front:true,draw(c){c.save();c.rotate(-.12);bar(c,-120,0,130,0,22,steel);for(const s of [-1,1]){box0(c,s*100-24,-86,48,172,'#3a3f50',14,15);box0(c,s*146-19,-56,38,112,'#5a6178',12,14)}c.restore()}},
    trophy:{at:[.74,-.10],side:[.78,-.08],draw(c){for(const s of [-1,1]){c.beginPath();c.moveTo(s*56,-170);c.bezierCurveTo(s*130,-180,s*120,-80,s*30,-84);c.lineWidth=38;c.strokeStyle=INK;c.stroke();c.lineWidth=14;c.strokeStyle='#f4c93f';c.stroke()}bez(c,[-74,-200,-70,-90,-40,-50,0,-46,40,-50,70,-90,74,-200]);fillStroke(c,'#f4c93f',15);bar(c,0,-44,0,0,22,'#d9a72e');box0(c,-50,-6,100,34,'#5b3524',8,14);star5(c,0,-136,32,0,'#fff6c4')}},
    briefcase:{at:[.38,.88],side:[.34,.92],draw(c){box0(c,-34,0,68,48,'#5b3524',14,26);box0(c,-120,34,240,166,'#8a4f2f',20,17);line(c,-108,104,108,104,14,INK);box0(c,-22,84,44,42,'#f2c23c',8,12);for(const x of [-84,84])line(c,x,48,x,186,8,dark('#8a4f2f',.4))}},
    phone:{at:[.60,.06],side:[.72,.06],front:true,draw(c){c.save();c.rotate(.14);box0(c,-46,-128,92,166,'#2b2f3a',18,14);box0(c,-34,-110,68,122,'#8fdcff',6,0);c.restore()}},
    coffee:{at:[.66,.14],side:[.74,.14],draw(c){path(c,[[-44,-120],[44,-120],[32,36],[-32,36]]);fillStroke(c,'#fffaf0',15);path(c,[[-41,-76],[41,-76],[35,-10],[-35,-10]]);fillStroke(c,'#9a6238',11);box0(c,-54,-146,108,32,'#3a3f50',10,13)}},
    house:{at:[.76,.06],side:[.92,.26],tip:.34,draw(c){bar(c,0,100,0,-150,22,wood);bez(c,[0,-430,40,-394,120,-326,166,-282]);path(c,[[-160,-272],[0,-420],[160,-272],[118,-272],[118,-122],[-118,-122],[-118,-272]]);fillStroke(c,'#fff6e2',17);path(c,[[-166,-268],[0,-424],[166,-268],[128,-256],[0,-372],[-128,-256]]);fillStroke(c,'#e2572f',14);box0(c,-26,-206,52,82,'#2f86a6',6,12);box0(c,48,-236,46,44,'#8fdcff',4,11);box0(c,-94,-236,46,44,'#8fdcff',4,11)}},
    bigkey:{at:[.52,.44],side:[.46,.60],draw(c){c.save();c.rotate(.16);bar(c,0,30,0,200,20,'#f2c23c');bar(c,10,150,50,150,14,'#f2c23c',12);bar(c,10,190,58,190,14,'#f2c23c',12);circle(c,0,-10,42);c.lineWidth=50;c.strokeStyle=INK;c.stroke();c.lineWidth=24;c.strokeStyle='#f2c23c';c.stroke();c.restore()}},
    stamp:{at:[.72,.04],side:[.78,.04],draw(c){circle(c,0,-86,44);fillStroke(c,wood,15);bar(c,0,-50,0,26,34,wood);box0(c,-84,24,168,50,dark(wood,.25),12,15);box0(c,-72,72,144,24,'#c4303c',6,12)}},
    ledger:{at:[.42,.52],side:[.44,.60],front:true,draw(c){c.save();c.rotate(-.10);box0(c,-62,-120,176,220,'#2f6f64',14,16);box0(c,-62,-120,34,220,'#c79b45',10,13);box0(c,6,-78,76,54,'#fff6e2',6,11);c.restore()}},
    groceries:{at:[.58,.42],side:[.80,.42],front:true,draw(c){c.save();c.translate(16,-8);c.save();c.translate(52,-110);c.rotate(.24);bez(c,[-26,60,-34,-120,-30,-190,0,-196,30,-190,34,-120,26,60]);fillStroke(c,'#e0a04a',14);strands(c,[[-14,-140,0,-130,14,-146],[-14,-96,0,-86,14,-102]],'#a8662a',8);c.restore();c.save();c.translate(-34,-100);c.rotate(-.22);bar(c,0,40,0,-70,22,'#f3f6e4');for(const a of [-.5,0,.5]){c.save();c.translate(0,-70);c.rotate(a);bez(c,[-14,0,-22,-60,-14,-110,0,-128,14,-110,22,-60,14,0]);fillStroke(c,'#5aa466',12);c.restore()}c.restore();path(c,[[-92,-92],[92,-92],[80,112],[-80,112]]);fillStroke(c,'#cfa36a',16);path(c,[[-92,-92],[-60,-74],[-30,-92],[0,-74],[30,-92],[60,-74],[92,-92],[88,-50],[-88,-50]]);fillStroke(c,'#dcb681',10);circle(c,0,30,36);fillStroke(c,'#e2473f',12);line(c,0,-4,10,-20,11,INK);c.restore()}},
    parcel:{at:[.60,.44],side:[.62,.44],front:true,draw(c){c.save();c.translate(14,-6);box0(c,-112,-94,224,176,'#d19a5b',12,17);box0(c,-24,-94,48,176,'#f0d49a',2,11);box0(c,46,20,50,42,'#fffaf0',5,9);line(c,-112,-60,-24,-60,8,dark('#d19a5b',.3));c.restore()}},
    broom:{at:[.80,.30],side:[.92,.32],draw(c){bar(c,0,-330,0,268,20,wood);path(c,[[-44,262],[44,262],[94,412],[-94,412]]);fillStroke(c,'#e8b64a',16);line(c,-54,296,54,296,16,'#c4303c');for(const x of [-46,-16,16,46])line(c,x*.7,320,x*1.4,398,8,dark('#e8b64a',.35))}},
    torch:{at:[.76,.18],side:[.80,.16],size:1.25,draw(c){c.save();c.rotate(.62);path(c,[[-40,-120],[40,-120],[118,-330],[-118,-330]]);c.fillStyle='rgba(255,236,140,.42)';c.fill();bar(c,0,60,0,-56,38,'#2c3040');path(c,[[-28,-54],[28,-54],[50,-120],[-50,-120]]);fillStroke(c,'#f2b52a',14);c.restore()}},
    walkie:{at:[.62,.10],side:[.70,.12],draw(c){bar(c,-22,-100,-22,-196,14,'#3a3f50',12);box0(c,-46,-112,92,160,'#3a3f50',14,15);box0(c,-30,-94,60,38,'#9be08a',5,9);for(const y of [-34,-16,2])line(c,-24,y,24,y,8,'#8892a6')}},
    paddle:{at:[.78,-.14],side:[.94,.16],tip:.40,draw(c){bar(c,0,70,0,-60,22,'#f4f1e6');circle(c,0,-150,100);fillStroke(c,'#fff',17);circle(c,0,-150,76);c.fillStyle='#e2362f';c.fill();box0(c,-50,-168,100,36,'#ffffff',6,0)}},
    baton:{at:[.42,.86],side:[.40,.86],draw(c){c.save();c.rotate(-.5);bar(c,0,-40,0,200,24,'#2b2f3a');bar(c,0,10,46,10,18,'#2b2f3a',12);c.restore()}},
    syringe:{at:[.76,.04],side:[.82,.06],draw(c){c.save();c.rotate(.24);line(c,0,-190,0,-290,17,INK);line(c,0,-190,0,-286,6,'#d7dce2');box0(c,-34,-180,68,180,'#dff4fb',10,15);c.fillStyle='#ff9ab0';c.fillRect(-26,-112,52,104);for(const y of [-150,-120,-90,-60])line(c,2,y,26,y,7,INK);box0(c,-54,-4,108,20,'#8fd0cc',6,13);bar(c,0,18,0,66,16,'#d7dce2',12);box0(c,-40,66,80,18,'#8fd0cc',6,13);c.restore()}},
    staff:{at:[.80,.30],side:[.98,.30],draw(c,{t}){bar(c,0,420,0,-250,24,'#7a4a2b');bez(c,[-20,-240,-90,-260,-100,-340,-60,-380,-66,-330,-40,-300,0,-296,40,-300,66,-330,60,-380,100,-340,90,-260,20,-240]);fillStroke(c,'#7a4a2b',14);circle(c,0,-356,56);fillStroke(c,'#6fe0f2',15);ellipse(c,-18,-374,15,10,-.6);c.fillStyle='#fff';c.fill();for(let i=0;i<3;i++){const a=t*2+i*TAU/3;star5(c,104*cos(a),-356+60*sin(a),17,a,'#fff0a0')}}},
    crook:{at:[.80,.30],side:[.98,.30],draw(c){bar(c,0,420,0,-250,22,'#8a5a34');c.beginPath();c.moveTo(0,-244);c.bezierCurveTo(-4,-400,150,-400,140,-300);c.bezierCurveTo(134,-250,70,-256,74,-300);c.lineWidth=48;c.strokeStyle=INK;c.lineCap='round';c.stroke();c.lineWidth=22;c.strokeStyle='#8a5a34';c.stroke()}},
    scepter:{at:[.76,.12],side:[.94,.20],tip:.22,draw(c){c.save();c.rotate(.14);bar(c,0,180,0,-170,20,'#f2ca4c');circle(c,0,184,22);fillStroke(c,'#e2473f',12);for(const s of [-1,1]){bez(c,[0,-160,s*70,-170,s*76,-240,s*40,-270,s*50,-230,s*30,-206,0,-200]);fillStroke(c,'#f2ca4c',13)}circle(c,0,-246,42);fillStroke(c,'#b060d0',14);line(c,-24,-306,24,-306,34,INK);line(c,0,-330,0,-282,34,INK);line(c,-22,-306,22,-306,11,'#f2ca4c');line(c,0,-328,0,-284,11,'#f2ca4c');c.restore()}},
    fan:{at:[.62,.10],side:[.74,.10],front:true,draw(c){c.save();c.rotate(.3);const p=()=>{c.beginPath();c.moveTo(0,16);for(let i=0;i<=8;i++){const a=-PI/2-1.05+i*2.1/8;c.lineTo(190*cos(a),190*sin(a))}c.closePath()};p();fillStroke(c,'#fbe3ee',15);for(let i=0;i<=8;i++){const a=-PI/2-1.05+i*2.1/8;line(c,0,10,184*cos(a),184*sin(a),8,'#8d2f86')}c.beginPath();c.arc(0,16,158,-PI/2-1.0,-PI/2+1.0);c.lineWidth=20;c.strokeStyle='#f2ca4c';c.stroke();c.restore()}},
    cane:{at:[.56,.56],side:[.66,.56],draw(c){bar(c,0,4,0,430,20,'#7a4a2b');c.beginPath();c.moveTo(0,10);c.bezierCurveTo(-2,-62,-86,-62,-84,2);c.lineWidth=46;c.strokeStyle=INK;c.lineCap='round';c.stroke();c.lineWidth=20;c.strokeStyle='#7a4a2b';c.stroke()}},
    pitchfork:{at:[.80,.26],side:[.98,.28],draw(c){bar(c,0,420,0,-190,20,wood);for(const x of [-64,0,64])bar(c,x,-210,x,-352,12,steel,12);c.beginPath();c.moveTo(-64,-216);c.quadraticCurveTo(0,-160,64,-216);c.lineWidth=38;c.strokeStyle=INK;c.stroke();c.lineWidth=14;c.strokeStyle=steel;c.stroke();for(const x of [-64,0,64])line(c,x,-216,x,-346,12,steel)}},
    rollingpin:{at:[.76,-.06],side:[.92,.06],tip:.20,front:true,draw(c){c.save();c.rotate(.50);bar(c,0,56,0,-300,20,'#8a5a34');box0(c,-38,-244,76,214,'#e0b070',30,16);line(c,-14,-210,-14,-70,10,light('#e0b070',.45));c.restore()}},
    slipper:{at:[.86,-.14],side:[.94,.06],tip:.55,front:true,draw(c){c.save();c.rotate(-.42);bez(c,[-34,40,-54,-40,-64,-150,-40,-196,-10,-226,50,-216,58,-160,64,-90,40,-20,36,40,20,66,-20,66,-34,40]);fillStroke(c,'#f3c9d6',16);bez(c,[-54,-108,-20,-76,30,-76,60,-108,64,-160,54,-206,6,-214,-40,-206,-62,-160,-54,-108]);fillStroke(c,'#e2577f',14);flowerAt(c,2,-150,24,'#fff');c.restore()}},
    teaglass:{at:[.62,.14],side:[.72,.14],draw(c){c.scale(1.75,1.75);tulip(c,4,-6)}},
    netbag:{at:[.44,.84],side:[.40,.86],draw(c){for(const s of [-1,1]){c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(s*30,40,s*70,76);c.lineWidth=16;c.strokeStyle=INK;c.stroke()}c.save();c.translate(54,70);c.rotate(.5);bar(c,0,40,0,-70,18,'#f3f6e4');for(const a of [-.4,.1,.6]){c.save();c.translate(0,-70);c.rotate(a);bez(c,[-12,0,-18,-50,-12,-90,0,-106,12,-90,18,-50,12,0]);fillStroke(c,'#5aa466',11);c.restore()}c.restore();bez(c,[-78,66,-140,150,-110,244,0,246,110,244,140,150,78,66,30,84,-30,84,-78,66]);fillStroke(c,'#f0a92f',15);for(const [x,y,col] of [[-46,170,'#e2473f'],[44,176,'#e2473f'],[0,126,'#8fc04a']]){circle(c,x,y,38);fillStroke(c,col,10)}for(let i=-3;i<=3;i++){line(c,i*30-30,90,i*30+34,236,5,'#fff3d6');line(c,i*30+30,90,i*30-34,236,5,'#fff3d6')}}},
    balloon:{at:[.72,.06],side:[.98,.10],tip:.25,draw(c,{t}){const w=14*sin(t*2);c.beginPath();c.moveTo(0,70);c.bezierCurveTo(20,-60,-20,-140,30+w,-236);c.lineWidth=10;c.strokeStyle=INK;c.stroke();c.save();c.translate(34+w,-330);c.rotate(w*.006);path(c,[[-16,112],[16,112],[0,90]]);fillStroke(c,'#e2473f',11);bez(c,[0,104,-110,60,-122,-108,0,-110,122,-108,110,60,0,104]);fillStroke(c,'#e2473f',16);ellipse(c,-42,-46,16,30,.4);c.fillStyle='rgba(255,255,255,.75)';c.fill();c.restore()}},
    teddy:{at:[.50,.70],side:[.52,.66],front:true,draw(c){c.save();c.translate(10,128);const f='#b9793f',l='#e8c08a';for(const s of [-1,1]){ellipse(c,s*56,104,34,42,s*-.5);fillStroke(c,f,14);ellipse(c,s*72,20,26,44,s*-.9);fillStroke(c,f,14)}ellipse(c,0,50,66,72);fillStroke(c,f,15);ellipse(c,0,58,36,44);c.fillStyle=l;c.fill();for(const s of [-1,1]){circle(c,s*48,-92,26);fillStroke(c,f,13)}circle(c,0,-46,66);fillStroke(c,f,15);ellipse(c,0,-26,30,23);fillStroke(c,l,8);circle(c,0,-34,9);c.fillStyle=INK;c.fill();for(const s of [-1,1]){circle(c,s*25,-60,8);c.fill()}c.restore()}},
    skateboard:{at:[.44,.62],side:[.38,.66],front:true,draw(c){c.save();c.translate(20,-20);c.rotate(.12);for(const y of [-120,140])for(const s of [1]){circle(c,s*62,y,30);fillStroke(c,'#f4f1e6',14);circle(c,s*62,y,9);c.fillStyle=INK;c.fill()}bez(c,[-34,-196,-40,-250,40,-262,46,-206,48,-60,48,80,46,206,40,262,-40,250,-34,196,-34,80,-34,-60,-34,-196]);fillStroke(c,'#e2843c',16);line(c,6,-190,6,190,14,'#2c3040');c.restore()}},
    rattle:{at:[.92,.02],side:[.98,.02],tip:.2,draw(c){c.save();c.rotate(.24);bar(c,0,40,0,-70,18,'#fffaf0');circle(c,0,56,22);c.lineWidth=36;c.strokeStyle=INK;c.stroke();c.lineWidth=12;c.strokeStyle='#8fd3e8';c.stroke();circle(c,0,-126,64);fillStroke(c,'#f7a9bf',16);c.save();circle(c,0,-126,56);c.clip();c.fillStyle='#fffaf0';c.fillRect(-70,-144,140,34);c.restore();circle(c,0,-126,64);fillStroke(c,null,16);c.restore()}},
    shield:{at:[.62,.42],side:[.50,.40],front:true,draw(c){circle(c,20,10,166);fillStroke(c,'#a4452f',18);c.save();circle(c,20,10,158);c.clip();c.fillStyle='#e9dcc2';c.fillRect(20,-160,170,170);c.fillRect(-150,10,170,170);c.restore();line(c,-140,10,180,10,10);line(c,20,-150,20,170,10);circle(c,20,10,166);c.lineWidth=44;c.strokeStyle=INK;c.stroke();c.lineWidth=20;c.strokeStyle='#98a5b1';c.stroke();for(let i=0;i<8;i++){circle(c,20+166*cos(i*TAU/8+.2),10+166*sin(i*TAU/8+.2),7);c.fillStyle='#fff1c4';c.fill()}circle(c,20,10,48);fillStroke(c,'#98a5b1',15)}},
    flag:{at:[.84,.24],side:[.95,.26],draw(c,{t}){const w=k=>12*sin(t*3+k);bar(c,0,400,0,-320,16,'#d7dce2');bez(c,[8,-316,70,-340+w(0),130,-290+w(1),214,-312+w(2),210,-260,212,-220,214,-172+w(2),130,-150+w(1),70,-200+w(0),8,-176]);fillStroke(c,'#ee7a2f',15);star5(c,108,-244+w(1)*.6,42,0,'#fff6c4');circle(c,0,-330,18);fillStroke(c,'#f2c23c',11)}},
    strum:{at:[.10,.78],side:[.52,.80],front:true,draw(){}},
    fret:{at:[-.02,.40],side:[.84,.24],front:true,draw(){}},
    icecream:{at:[.92,.10],side:[.98,.10],draw(c){path(c,[[-48,-76],[48,-76],[0,60]]);fillStroke(c,'#e0a04a',15);strands(c,[[-30,-62,0,-30,18,0],[30,-62,0,-30,-18,0]],'#a8662a',7);blobs(c,[[-34,-108,42],[34,-108,42]],'#ff9ab8',15);circle(c,0,-168,48);fillStroke(c,'#fff3d6',15);circle(c,8,-224,18);fillStroke(c,'#e2473f',12)}},
    knitting:{at:[.40,.42],side:[.62,.42],front:true,draw(c){for(const [x,r] of [[-16,-.62],[22,.50]]){c.save();c.translate(x,0);c.rotate(r);bar(c,0,30,0,-190,11,'#d7dce2',11);circle(c,0,-196,17);fillStroke(c,'#e2473f',11);c.restore()}path(c,[[-58,-24],[62,-24],[70,142],[-50,142]]);fillStroke(c,'#6fae8e',15);for(const y of [10,46,82,118])line(c,-46,y,58,y,9,y%36===10?'#fff3d6':'#4f8f70')}},
    newspaper:{at:[.66,.12],side:[.80,.14],size:1.2,front:true,draw(c){comic('newspaper',1.95)(c)}},
    mug:{at:[.66,.12],side:[.72,.12],draw(c){comic('cup',1.6)(c)}},
    notes:{at:[.48,.50],side:[.56,.50],front:true,draw(c){c.save();c.rotate(-.16);comic('paper',1.55)(c);c.restore()}}
  };
  // How the hand meets an item: a fist round an upright handle unless listed.
  // hang: a carrying handle below the fist. lay: hand and forearm rest on the
  // near face. clamp: thumb in front, fingers behind. pinch: finger tips.
  // behind: the item hides the hand.
  for(const [wrap,ids] of Object.entries({hang:['briefcase','netbag','tray','cane','teddy'],lay:['parcel','groceries','skateboard'],clamp:['newspaper','notes','ledger'],behind:['shield'],pinch:['shuriken','balloon']}))
    for(const id of ids)held[id].wrap=wrap;
  held.fret.wrap='lay';held.strum.turn=.95;held.strum.at=[.28,.44];
  const heldAlias={bayrak:'flag',mikrofon:'mic',makas:'scissors',tarak:'comb',tepsi:'tray',caytepsisi:'tray',balta:'axe',savasbaltasi:'battleaxe',fotografmakinesi:'photo',ozcekim:'selfie',direksiyon:'wheel',kilic:'cutlass',yildiz:'shuriken',cicek:'bouquet',yuzuk:'ringbox',dambil:'dumbbell',kupa:'trophy',evrakcantasi:'briefcase',telefon:'phone',kahve:'coffee',ev:'house',anahtar:'bigkey',muhur:'stamp',defter:'ledger',alisveris:'groceries',koli:'parcel',supurge:'broom',fener:'torch',telsiz:'walkie',dur:'paddle',cop:'baton',siringa:'syringe',asa:'staff',degnek:'crook',kraliyetasasi:'scepter',yelpaze:'fan',baston:'cane',yaba:'pitchfork',oklava:'rollingpin',terlik:'slipper',cay:'teaglass',file:'netbag',balon:'balloon',ayicik:'teddy',kaykay:'skateboard',cingirak:'rattle',kalkan:'shield',dondurma:'icecream',orgu:'knitting',gazete:'newspaper',bardak:'mug',notlar:'notes'};
  // Names of any StickComicProps item work as well, in a hanging hand.
  const spare=new Map();
  function itemOf(v){
    const type=typeof v==='string'?v:v.type,k=heldAlias[type]??type;
    if(Object.hasOwn(held,k))return typeof v==='object'?{...held[k],...v}:held[k];
    if(typeof StickComicProps==='undefined'||!StickComicProps.ids.includes(k))throw RangeError('Unknown held item '+type);
    if(!spare.has(k))spare.set(k,{at:[.60,.30],side:[.66,.32],front:true,draw:comic(k,1.7)});
    return typeof v==='object'?{...spare.get(k),...v}:spare.get(k);
  }
  function heldOf(o){
    const h=o.held;if(!h||h==='none')return null;
    const list=typeof h==='string'||h.type?{R:h}:h,out={};
    for(const k of ['L','R'])if(list[k]&&list[k]!=='none')out[k]=itemOf(list[k]);
    // Clips and callers that bring their own objects keep both hands.
    if(o.acting||o.hand&&!o.sequence||o.prop&&!o.sequence||o.sequence&&!['sceneActor','conversation'].includes(o.sequence))return null;
    return out.L||out.R?out:null;
  }
  const glide=u=>(u=clamp(u),u*u*(3-2*u));
  // Rest the free arms in the pose of their item. Gestures, contacts, gags and
  // lying bodies take the arm back smoothly; returns what is still visible.
  function grip(o,R,T,B,q=0){
    const H=heldOf(o);if(!H)return null;
    const out={},gag=clamp(o.physics?.pose?.gagWeight??0),head=[T.s*1.9,T.top-.145*B.head];
    for(const k of ['L','R'])if(H[k]){
      const a=R.arms[k],item=H[k],P=hypot(a.joint[0]-a.root[0],a.joint[1]-a.root[1]),Q=hypot(a.end[0]-a.joint[0],a.end[1]-a.joint[1]),len=P+Q,s=k==='L'?-1:1;
      const hold=clamp(R.hold[k]),hang=(a.end[1]-a.root[1])/len;
      const idle=glide((hang-.50)/.28)*(1-glide(hold*2.5))*(1-gag)*(1-clamp(poseLie*3));
      if(idle>0){
        const to=[a.root[0]+lerp(s*item.at[0],item.side[0],q)*len,a.root[1]+lerp(item.at[1],item.side[1],q)*len],end=[lerp(a.end[0],to[0],idle),lerp(a.end[1],to[1],idle)];
        const low=[1,-1].map(b=>solve(a.root,to,P,Q,b)).sort((m,n)=>n.joint[1]-m.joint[1]||s*(n.joint[0]-m.joint[0]))[0];
        const m=solve(a.root,end,P,Q,bend(a.root,a.joint,a.end)||1),n=solve(a.root,end,P,Q,bend(a.root,low.joint,to)||1);
        a.joint=[lerp(m.joint[0],n.joint[0],idle),lerp(m.joint[1],n.joint[1],idle)];a.end=end;
        a.angle=s*atan2(end[0]-a.joint[0],end[1]-a.joint[1]);
      }
      const near=1-glide((hypot(a.end[0]-head[0],a.end[1]-head[1])/(.19*B.head)-1.0)/.35);
      out[k]={item,idle,show:(1-glide((hold-.3)/.4))*(1-(1-idle)*near)*(1-clamp(poseLie*3)),size:clamp(len/.27,.62,1.12)*(item.size??1)};
    }
    return out;
  }
  function drawHeld(c,G,k,end,lean,t,q=0){
    const g=G?.[k];if(!g||g.show<.03)return;
    const m=lerp(k==='L'?-1:1,1,q),z=.001*g.show*g.size;
    c.save();c.translate(...end);c.rotate(-lean);c.scale(z*sign0(m)*max(.2,abs(m)),z);if(q&&g.item.tip)c.rotate(q*g.item.tip);g.item.draw(c,{t});c.restore();
  }
  // Grip of the hand on its own item, null while the item is put away.
  function heldHand(G,k){
    const g=G?.[k];if(!g||g.show<.5)return null;
    const {wrap,turn}=g.item;return wrap==='lay'?{grip:.22}:wrap==='clamp'?{grip:0,turn:0,layer:'front'}:wrap==='pinch'?{grip:.7,pinch:1,turn:0}:{grip:1,turn:turn??(wrap==='hang'?0:PI/2)};
  }
  const laid=(G,k)=>['lay','clamp'].includes(G?.[k]?.item.wrap)&&G[k].show>.03,covers=(G,k)=>G?.[k]?.item.wrap==='behind'&&G[k].show>.03;
  // Bare forearms and wrists carry the skin, as thick as the sleeve allows.
  function wristWear(c,a,F,loose,col){
    const from=F.sleeve?F.sleeveLen??1.74:0;
    tube(c,a,from,2,.034*lerp(1,loose,.5),col);
  }
  const inFront=(G,k)=>!!G?.[k]&&!!G[k].item.front&&G[k].idle>.5;

  // ------------------------------------------------------------------ hair
  // Head art uses 1/1000 units around the skull centre, radius 190, facing +x.
  function crown(c,R,a,b,hairline,fill,lw=16){
    c.beginPath();c.arc(0,0,R,a,b);
    let p=hairline[0];c.lineTo(...p);
    for(let i=1;i<hairline.length;i++){const q=hairline[i],n=hairline[i+1];if(n)c.quadraticCurveTo(...q,(q[0]+n[0])/2,(q[1]+n[1])/2);else c.lineTo(...q)}
    c.closePath();fillStroke(c,fill,lw);
  }
  const strands=(c,list,col,w=8)=>{for(const [x,y,u,v,p,q] of list){c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,p,q);c.lineWidth=w;c.strokeStyle=col;c.lineCap='round';c.stroke()}};
  const blobs=(c,list,fill,lw=15)=>{
    // One silhouette for all curls: ink first, colour second.
    c.beginPath();for(const [x,y,r] of list){c.moveTo(x+r+lw/2,y);c.arc(x,y,r+lw/2,0,TAU)}c.fillStyle=INK;c.fill();
    c.beginPath();for(const [x,y,r] of list){c.moveTo(x+r-lw/2,y);c.arc(x,y,r-lw/2,0,TAU)}c.fillStyle=fill;c.fill();
  };
  const spikes=(c,pts,fill)=>{path(c,pts);fillStroke(c,fill,16)};
  const line0=[[193,-26],[172,-92],[96,-132],[-20,-134],[-128,-110],[-172,-52],[-186,16]];
  const hairs={
    short:{front(c,h){crown(c,198,PI-.10,TAU-.12,line0,h);strands(c,[[-92,-168,-30,-190,52,-172],[-140,-126,-96,-152,-52,-154]],light(h,.28))}},
    side:{front(c,h){crown(c,203,PI-.16,TAU-.14,[[194,-30],[176,-88],[120,-116],[20,-104],[-84,-160],[-122,-112],[-176,-50],[-184,32]],h);
      strands(c,[[-84,-158,20,-180,150,-116],[-76,-176,40,-200,150,-146]],dark(h,.45))}},
    messy:{front(c,h){spikes(c,[[-196,22],[-224,-46],[-196,-62],[-222,-134],[-168,-136],[-168,-212],[-104,-188],[-70,-256],[-22,-204],[42,-258],[66,-194],[136,-214],[142,-150],[206,-134],[186,-78],[214,-26],[180,-48],[150,-100],[112,-76],[84,-132],[30,-92],[-6,-138],[-62,-94],[-88,-136],[-136,-68],[-156,-100],[-172,-24]],h)}},
    spiky:{front(c,h){spikes(c,[[-190,0],[-250,-74],[-186,-90],[-226,-190],[-134,-164],[-128,-276],[-46,-198],[8,-306],[52,-196],[142,-266],[138,-156],[232,-172],[178,-84],[194,-26],[150,-92],[60,-126],[-60,-124],[-150,-82]],h)}},
    curly:{back(c,h){blobs(c,[[-176,30,48],[-190,-40,50],[182,-30,42]],h)},front(c,h){blobs(c,[[-176,-60,50],[-150,-130,56],[-88,-184,60],[-10,-206,60],[70,-190,58],[136,-144,54],[176,-82,42],[-60,-140,42],[30,-150,44],[100,-136,38]],h);
      strands(c,[[-120,-196,-86,-222,-56,-196],[-20,-222,14,-240,42,-212],[92,-176,120,-190,140,-160]],light(h,.25))}},
    afro:{back(c,h){blobs(c,[[-190,0,86],[-216,-90,96],[-160,-190,110],[-50,-254,112],[70,-252,112],[168,-182,106],[214,-82,92],[190,4,80],[0,-120,170]],h,17)},front(c,h){crown(c,206,PI-.10,TAU+.06,[[200,0],[168,-84],[92,-128],[-20,-132],[-126,-108],[-170,-56],[-196,16]],h,0)}},
    bald:{front(c,h){for(const s of [-1,1]){blobs(c,[[s*184,8,30],[s*192,-32,31],[s*178,40,22]],h,13)}strands(c,[[-88,-138,-52,-164,-8,-164]],'#ffffff',13)}},
    combover:{front(c,h){for(const s of [-1,1])blobs(c,[[s*184,6,28],[s*190,-32,28]],h,13);
      for(const [w,col] of [[22,INK],[9,h]])for(const k of [0,1,2]){c.beginPath();c.moveTo(-168,-86-k*8);c.bezierCurveTo(-110,-206-k*22,60,-218-k*24,148-k*18,-124-k*26);c.lineWidth=w;c.strokeStyle=col;c.lineCap='round';c.stroke()}}},
    bun:{back(c,h){circle(c,-70,-226,70);fillStroke(c,h,16);strands(c,[[-104,-240,-70,-278,-34,-240],[-96,-212,-66,-236,-40,-208]],dark(h,.45))},
      front(c,h){crown(c,200,PI-.32,TAU+.16,[[186,44],[182,-54],[110,-118],[36,-150],[-60,-120],[-160,-62],[-180,62]],h);strands(c,[[36,-150,-30,-196,-96,-172],[36,-150,110,-176,160,-108]],dark(h,.45))}},
    long:{back(c,h){const hang=1-.7*poseLie;c.beginPath();c.moveTo(-170,-110);c.bezierCurveTo(-268,40*hang,-226,220*hang,-250,330*hang);c.quadraticCurveTo(-120,372*hang,-40,318*hang);c.lineTo(60,318*hang);c.quadraticCurveTo(140,362*hang,238,310*hang);c.bezierCurveTo(214,200*hang,252,30*hang,170,-110);c.closePath();fillStroke(c,h,17)},
      front(c,h){crown(c,202,PI-.46,TAU+.42,[[168,86],[180,-40],[120,-112],[28,-154],[-70,-112],[-166,-44],[-174,92]],h);strands(c,[[28,-154,-60,-190,-140,-128],[28,-154,110,-182,166,-104]],dark(h,.45))}},
    bob:{back(c,h){c.beginPath();c.moveTo(-150,-130);c.bezierCurveTo(-256,-40,-232,90,-232,164);c.quadraticCurveTo(-120,196,0,176);c.quadraticCurveTo(120,196,232,164);c.bezierCurveTo(232,90,256,-40,150,-130);c.closePath();fillStroke(c,h,17)},
      front(c,h){crown(c,203,PI-.52,TAU+.50,[[176,104],[172,-26],[166,-98],[60,-100],[-60,-100],[-162,-92],[-172,-20],[-176,108]],h);strands(c,[[-60,-190,-70,-150,-66,-112],[50,-194,62,-150,58,-112]],dark(h,.4))}},
    ponytail:{back(c,h,t){const s=16*sin(t*3.1),hang=1-.72*poseLie;c.beginPath();c.moveTo(-150,-150);c.bezierCurveTo(-330,-214,-372+s,-20*hang,-300+s*1.6,140*hang);c.quadraticCurveTo(-268+s,60*hang,-238+s,96*hang);c.bezierCurveTo(-262,-10,-222,-70,-140,-90);c.closePath();fillStroke(c,h,16);circle(c,-168,-124,26);fillStroke(c,'#e5533d',13)},
      front(c,h){crown(c,199,PI-.10,TAU+.02,[[194,2],[176,-76],[90,-128],[10,-148],[-90,-116],[-168,-60],[-186,14]],h);strands(c,[[10,-148,-60,-184,-132,-138],[60,-136,20,-196,-80,-178]],dark(h,.45))}},
    pigtails:{back(c,h,t){const hang=1-.78*poseLie;for(const s of [-1,1]){const w=12*sin(t*3.4+s);c.beginPath();c.moveTo(s*150,-120);c.bezierCurveTo(s*300,-190,s*330+w,30*hang,s*250+w,120*hang);c.quadraticCurveTo(s*190,40*hang,s*150,-30);c.closePath();fillStroke(c,h,16);circle(c,s*186,-98,24);fillStroke(c,'#e5533d',13)}},
      front(c,h){crown(c,199,PI-.06,TAU+.06,[[196,8],[170,-84],[80,-126],[0,-158],[-80,-126],[-170,-84],[-196,8]],h);strands(c,[[0,-158,0,-180,0,-196]],INK,9)}},
    bowl:{front(c,h){crown(c,208,PI-.12,TAU+.12,[[208,22],[190,-34],[176,-94],[80,-88],[-80,-88],[-176,-94],[-190,-34],[-206,22]],h);strands(c,[[-110,-176,-40,-208,40,-196]],light(h,.32),11)}},
    mohawk:{front(c,h){spikes(c,[[-150,-128],[-196,-226],[-118,-206],[-112,-312],[-40,-244],[6,-344],[52,-244],[128,-306],[118,-200],[186,-206],[126,-132],[60,-152],[-40,-158]],h)}},
    slick:{front(c,h){c.beginPath();c.moveTo(-190,30);c.bezierCurveTo(-232,-120,-130,-232,40,-226);c.bezierCurveTo(150,-222,214,-150,196,-52);c.quadraticCurveTo(170,-118,96,-138);c.quadraticCurveTo(-50,-152,-140,-96);c.quadraticCurveTo(-174,-44,-176,30);c.closePath();fillStroke(c,h,16);
      strands(c,[[100,-150,-40,-206,-156,-96],[150,-140,40,-222,-110,-168]],light(h,.35),8)}},
    braid:{back(c,h){const hang=1-.7*poseLie;for(let i=5;i>=0;i--){ellipse(c,-196-8*sin(i),(60+i*46)*hang,42-i*3,34,.5*(i%2?1:-1));fillStroke(c,h,14)}},
      front(c,h){hairs.bun.front(c,h)}},
    curtain:{back(c,h){hairs.bob.back(c,h)},front(c,h){crown(c,202,PI-.44,TAU+.44,[[172,92],[166,-20],[116,-66],[14,-156],[-96,-66],[-160,-20],[-172,92]],h);strands(c,[[14,-156,14,-180,14,-198]],INK,9)}}
  };
  const hairAlias={kisa:'short',yandan:'side',daginik:'messy',dikenli:'spiky',kivircik:'curly',kel:'bald',uctel:'combover',topuz:'bun',uzun:'long',kut:'bob',
    atkuyrugu:'ponytail',ikikuyruk:'pigtails',kase:'bowl',jole:'slick',orgu:'braid',ortadan:'curtain'};
  // Hanging ropes: [x0,y0,x1,y1] in head units, an optional bead at the end.
  const ropes=(c,h,list,t=0,g=1,w=42,bead)=>{for(const [i,[x,y,u,v]] of list.entries()){
    const e=u+9*sin(t*2.8+i),d=lerp(y,v,g);
    for(const [m,col] of [[w+24,INK],[w-6,i%2?light(h,.10):h]]){c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(lerp(x,u,.8),lerp(y,d,.4),e,d);c.lineWidth=m;c.strokeStyle=col;c.lineCap='round';c.stroke()}
    for(const k of [.35,.6,.85])line(c,lerp(x,e,k)-w*.24,lerp(y,d,k)-3,lerp(x,e,k)+w*.24,lerp(y,d,k)+5,6,dark(h,.45));
    if(bead){circle(c,e,d,15);fillStroke(c,bead,10)}}};
  Object.assign(hairs,{
    undercut:{front(c,h){hairs.short.front(c,h);strands(c,[[-150,-82,-40,-116,100,-96]],dark(h,.55),15)}},
    quiff:{puff(c,h){c.beginPath();c.moveTo(-128,-108);c.bezierCurveTo(-214,-250,-10,-338,150,-286);c.bezierCurveTo(262,-250,250,-128,176,-92);c.bezierCurveTo(176,-150,90,-148,-20,-138);c.quadraticCurveTo(-90,-132,-128,-108);c.closePath();fillStroke(c,h,16);strands(c,[[-90,-150,0,-280,150,-236],[-40,-156,40,-232,176,-182]],light(h,.3),9)},
      front(c,h){hairs.slick.front(c,h);hairs.quiff.puff(c,h)}},
    waves:{front(c,h){hairs.side.front(c,h);strands(c,[[-170,-60,-80,-170,20,-128],[0,-150,80,-198,166,-108]],light(h,.25),12)}},
    pixie:{front(c,h){crown(c,198,PI-.18,TAU-.1,[[190,30],[150,-102],[64,-122],[-28,-92],[-106,-126],[-180,-42],[-188,56]],h);strands(c,[[-100,-136,-32,-178,56,-142]],light(h,.25),10)}},
    dreadlocks:{back(c,h,t){ropes(c,h,[[-120,-120,-232,196],[120,-120,232,190],[-90,-90,-176,240],[90,-90,178,236],[-60,-60,-116,258],[60,-60,118,254]],t,1-.7*poseLie)},
      front(c,h,t){crown(c,205,PI-.24,TAU+.24,[[190,60],[180,-50],[120,-112],[36,-146],[-60,-116],[-164,-50],[-180,60]],h);ropes(c,h,[[-168,-70,-196,116],[168,-70,196,112]],t,1-.7*poseLie);strands(c,[[36,-146,-30,-196,-130,-140],[36,-146,96,-186,150,-120],[-10,-150,-60,-176,-160,-80]],dark(h,.45),9)}},
    spacebun:{back(c,h){hairs.bun.back(c,h);circle(c,-140,-214,58);fillStroke(c,h,14);circle(c,140,-214,58);fillStroke(c,h,14)},front(c,h){hairs.bun.front(c,h);circle(c,-146,-202,52);fillStroke(c,h,14);circle(c,146,-202,52);fillStroke(c,h,14)}},
    sidebraid:{back(c,h,t){hairs.braid.back(c,h,t)},front(c,h){hairs.side.front(c,h);strands(c,[[-118,-118,-170,-10,-152,120]],dark(h,.28),15)}},
    cornrows:{back(c,h,t){ropes(c,h,[[-150,60,-226,206],[-120,90,-176,236],[150,60,226,200],[120,90,176,232]],t,1-.7*poseLie,30,'#f2c23c')},
      front(c,h){crown(c,200,PI-.16,TAU+.12,[[194,20],[168,-84],[92,-128],[-20,-134],[-126,-108],[-170,-56],[-192,26]],h);strands(c,[-2,-1,0,1,2].map(i=>[i*62,-124+abs(i)*16,i*70,-160+abs(i)*12,i*74,-190+abs(i)*24]),dark(h,.6),10)}},
    chonmage:{knot(c,h){ellipse(c,-40,-236,34,46,-.5);fillStroke(c,h,15);c.beginPath();c.moveTo(-70,-262);c.bezierCurveTo(-60,-320,60,-306,112,-242);c.bezierCurveTo(70,-226,0,-226,-34,-212);c.closePath();fillStroke(c,h,15);line(c,-62,-222,-12,-230,24,INK);line(c,-60,-222,-14,-230,11,'#d8b04a')},
      front(c,h){hairs.slick.front(c,h);hairs.chonmage.knot(c,h)}},
    veil:{back(c,h){hairs.long.back(c,h);strands(c,[[-190,40,-120,160,-40,230],[190,40,120,160,40,230]],light(h,.25),10)},front(c,h){hairs.long.front(c,h);strands(c,[[-150,-80,-60,-120,30,-84]],light(h,.28),11)}}
  });
  Object.assign(hairAlias,{altkesim:'undercut',pompadour:'quiff',dalgali:'waves',pixie:'pixie',dread:'dreadlocks',ikiztopuz:'spacebun',yanorgu:'sidebraid',orgu:'braid',cornrow:'cornrows',samuray:'chonmage',duvak:'veil'});

  // --------------------------------------------------------------- beards
  // k.mouth is the live mouth centre, so beards open with speech.
  const beards={
    mustache:{over(c,h,k){const [x,y]=k.lip;c.beginPath();c.moveTo(x,y-14);c.bezierCurveTo(x+26,y-34,x+66,y-22,x+80,y+10);c.quadraticCurveTo(x+34,y+14,x,y+4);c.quadraticCurveTo(x-34,y+14,x-80,y+10);c.bezierCurveTo(x-66,y-22,x-26,y-34,x,y-14);c.closePath();fillStroke(c,h,11)}},
    handlebar:{over(c,h,k){const [x,y]=k.lip;for(const s of [-1,1]){c.beginPath();c.moveTo(x,y-12);c.bezierCurveTo(x+s*50,y-34,x+s*76,y+22,x+s*116,y-26);c.bezierCurveTo(x+s*112,y+34,x+s*40,y+24,x,y+6);c.closePath();fillStroke(c,h,11)}}},
    walrus:{over(c,h,k){const [x,y]=k.lip;c.beginPath();c.moveTo(x,y-20);c.bezierCurveTo(x+50,y-46,x+100,y-4,x+92,y+48);c.quadraticCurveTo(x+66,y+18,x+44,y+34);c.quadraticCurveTo(x+22,y+10,x,y+24);c.quadraticCurveTo(x-22,y+10,x-44,y+34);c.quadraticCurveTo(x-66,y+18,x-92,y+48);c.bezierCurveTo(x-100,y-4,x-50,y-46,x,y-20);c.closePath();fillStroke(c,h,12)}},
    goatee:{under(c,h,k){const [x]=k.mouth;c.beginPath();c.moveTo(x-46,128);c.quadraticCurveTo(x,110,x+46,128);c.quadraticCurveTo(x+40,214,x+4,238);c.quadraticCurveTo(x-40,214,x-46,128);c.closePath();fillStroke(c,h,12)}},
    stubble:{under(c,h){c.save();circle(c,0,0,183);c.clip();const r=rng(11);for(let i=0;i<120;i++){const a=.12+r()*2.9,d=118+r()*62;line(c,d*cos(a),d*sin(a),d*cos(a)+2,d*sin(a)+8,6,h)}c.restore()},lip:SKIN},
    full:{under(c,h){c.beginPath();c.moveTo(-190,-4);c.bezierCurveTo(-208,150,-112,240,0,242);c.bezierCurveTo(112,240,208,150,190,-4);c.quadraticCurveTo(172,84,112,76);c.quadraticCurveTo(0,32,-112,76);c.quadraticCurveTo(-172,84,-190,-4);c.closePath();fillStroke(c,h,15)},lip:'#f3d3bd'},
    long:{under(c,h,k){const s=k.sway;c.beginPath();c.moveTo(-190,-6);c.bezierCurveTo(-212,150,-150,250,-98+s*.5,330);c.quadraticCurveTo(-40+s,420,14+s,436);c.quadraticCurveTo(62+s,410,102+s*.5,330);c.bezierCurveTo(154,250,212,150,190,-6);c.quadraticCurveTo(172,84,112,76);c.quadraticCurveTo(0,32,-112,76);c.quadraticCurveTo(-172,84,-190,-6);c.closePath();fillStroke(c,h,15);
      strands(c,[[-60,210,-50+s*.4,290,-22+s,372],[58,210,50+s*.4,290,28+s,372],[0,220,0,300,6+s,350]],dark(h,.28),9)},lip:'#f3d3bd'}
  };
  const beardAlias={biyik:'mustache',pala:'handlebar',pos:'walrus',keci:'goatee',kirli:'stubble',sakal:'full',uzunsakal:'long'};

  const glass={
    round:{shape:(c,x,y)=>circle(c,x,y,68)},square:{shape:(c,x,y)=>rrect(c,x-66,y-56,132,112,24)},
    half:{shape:(c,x,y)=>rrect(c,x-44,y-12,88,32,[6,6,18,18]),drop:54,low:true},
    sun:{shape:(c,x,y)=>rrect(c,x-68,y-46,136,98,[14,14,46,46]),fill:'#241f2c',shine:true},
    cat:{shape:(c,x,y,s)=>{c.beginPath();c.moveTo(x-s*56,y-34);c.lineTo(x+s*78,y-62);c.quadraticCurveTo(x+s*70,y+50,x,y+50);c.quadraticCurveTo(x-s*60,y+48,x-s*56,y-34);c.closePath()}},
    monocle:{shape:(c,x,y)=>circle(c,x,y,68),one:true},
    goggles:{shape:(c,x,y)=>rrect(c,x-68,y-46,136,94,42),fill:'rgba(120,214,242,.42)',color:'#1f5fae',rim:22,shine:true},
    // The patch covers the far eye, so a profile keeps its visible eye.
    patch:{shape:(c,x,y)=>{c.beginPath();c.moveTo(x-54,y-34);c.quadraticCurveTo(x,y-56,x+54,y-34);c.quadraticCurveTo(x+50,y+46,x,y+56);c.quadraticCurveTo(x-50,y+46,x-54,y-34);c.closePath()},one:true,fill:'#1d1a22',color:'#1d1a22',strap:true}
  };
  const glassAlias={gozluk:'goggles',deniz:'goggles',bant:'patch',gozbandi:'patch',yuvarlak:'round',kare:'square',yakin:'half',gunes:'sun',kedi:'cat',tek:'monocle'};

  // ----------------------------------------------------------------- hats
  // cut: hair above this line is hidden under the hat.
  const band=(c,x,y,w,h,col,r=14)=>{rrect(c,x-w/2,y-h/2,w,h,r);fillStroke(c,col,15)};
  const dome=(c,w,base,top,col)=>{c.beginPath();c.moveTo(-w,base);c.bezierCurveTo(-w,top*.72+base*.28-40,-w*.62,top,0,top);c.bezierCurveTo(w*.62,top,w,top*.72+base*.28-40,w,base);c.closePath();fillStroke(c,col,16)};
  const brim=(c,w,h,y,col,dy=0)=>{ellipse(c,0,y+dy,w,h);fillStroke(c,col,16)};
  const hats={
    cap:{cut:-92,color:'#d8452f',front(c,h){dome(c,196,-92,-232,h);c.beginPath();c.moveTo(40,-112);c.quadraticCurveTo(210,-140,302,-84);c.quadraticCurveTo(200,-66,44,-82);c.closePath();fillStroke(c,dark(h,.18),15);circle(c,0,-232,16);fillStroke(c,h,12);strands(c,[[0,-222,30,-160,30,-104]],dark(h,.35),8)}},
    beanie:{cut:-88,color:'#3f7f8f',front(c,h){blobs(c,[[-10,-262,40],[-34,-272,24],[16,-276,24]],light(h,.7),13);dome(c,194,-104,-248,h);for(const x of [-90,-30,30,90])line(c,x,-222+abs(x)*.25,x*1.2,-138,8,dark(h,.25));band(c,0,-108,410,54,light(h,.22),22)}},
    fedora:{cut:-104,color:'#8a5f3c',front(c,h){brim(c,268,42,-112,h);c.beginPath();c.moveTo(-160,-118);c.lineTo(-136,-252);c.quadraticCurveTo(-70,-296,0,-258);c.quadraticCurveTo(76,-298,140,-248);c.lineTo(160,-118);c.quadraticCurveTo(0,-92,-160,-118);c.closePath();fillStroke(c,h,16);c.beginPath();c.moveTo(-155,-142);c.quadraticCurveTo(0,-112,155,-142);c.lineWidth=34;c.strokeStyle='#3a2a2a';c.stroke()}},
    tophat:{cut:-104,color:'#2b2634',front(c,h){brim(c,258,38,-112,h);path(c,[[-150,-116],[-164,-372],[164,-372],[150,-116]]);fillStroke(c,h,16);ellipse(c,0,-372,164,24);fillStroke(c,light(h,.14),14);c.beginPath();c.moveTo(-150,-146);c.quadraticCurveTo(0,-122,150,-146);c.lineWidth=40;c.strokeStyle='#b8323f';c.stroke();line(c,-112,-330,-104,-190,12,light(h,.35))}},
    bowler:{cut:-104,color:'#3a3340',front(c,h){dome(c,166,-112,-276,h);c.beginPath();c.moveTo(-164,-136);c.quadraticCurveTo(0,-112,164,-136);c.lineWidth=28;c.strokeStyle=dark(h,.6);c.stroke();c.beginPath();c.moveTo(-244,-146);c.quadraticCurveTo(-210,-92,0,-94);c.quadraticCurveTo(210,-92,244,-146);c.quadraticCurveTo(200,-116,0,-120);c.quadraticCurveTo(-200,-116,-244,-146);c.closePath();fillStroke(c,h,14)}},
    chef:{cut:-100,color:'#fffdf6',front(c,h){blobs(c,[[-122,-268,74],[-40,-320,86],[62,-316,86],[132,-258,70],[0,-250,96]],h,16);path(c,[[-152,-116],[-158,-232],[158,-232],[152,-116]]);fillStroke(c,h,16);c.fillStyle=h;c.fillRect(-149,-270,298,58);strands(c,[[-70,-226,-66,-190,-68,-160],[0,-226,0,-190,0,-160],[70,-226,66,-190,68,-160]],'#bdb8a8',8);band(c,0,-116,330,46,h,14)}},
    crown:{cut:-118,color:'#f5c431',front(c,h){path(c,[[-168,-110],[-196,-268],[-104,-196],[-58,-300],[0,-204],[58,-300],[104,-196],[196,-268],[168,-110]]);fillStroke(c,h,16);for(const [x,y] of [[-196,-272],[-58,-306],[58,-306],[196,-272]]){circle(c,x,y,17);fillStroke(c,'#e4483a',11)}band(c,0,-122,350,46,dark(h,.13),12);for(const [x,col] of [[-104,'#3fa0d8'],[0,'#e4483a'],[104,'#46a864']]){ellipse(c,x,-122,17,14);fillStroke(c,col,9)}}},
    straw:{cut:-100,color:'#e9c46a',front(c,h){brim(c,322,54,-108,h);dome(c,158,-112,-268,h);c.beginPath();c.moveTo(-156,-138);c.quadraticCurveTo(0,-108,156,-138);c.lineWidth=32;c.strokeStyle='#c2452f';c.stroke();for(const s of [-1,1])for(const k of [0,1,2])line(c,s*(190+k*36),-118+k*2,s*(204+k*36),-90-k*2,8,dark(h,.35));strands(c,[[-88,-196,0,-172,88,-196],[-70,-232,0,-212,70,-232]],dark(h,.3),7)}},
    helmet:{cut:-84,color:'#66743f',front(c,h){dome(c,218,-88,-268,h);c.beginPath();c.moveTo(-238,-82);c.quadraticCurveTo(0,-44,238,-82);c.quadraticCurveTo(0,-122,-238,-82);c.closePath();fillStroke(c,dark(h,.18),15);for(const [x,y,r] of [[-92,-168,32],[20,-214,38],[106,-156,34]]){ellipse(c,x,y,r*1.2,r*.62,.3);c.fillStyle=dark(h,.28);c.fill()}for(const s of [-1,1]){c.beginPath();c.moveTo(s*186,-70);c.quadraticCurveTo(s*196,90,s*60,176);c.lineWidth=11;c.strokeStyle='#4b3a27';c.stroke()}}},
    roman:{cut:-104,color:'#e2b13c',back(c,h){},front(c,h){c.beginPath();c.moveTo(-196,-120);c.bezierCurveTo(-268,-330,40,-420,196,-262);c.bezierCurveTo(150,-262,110,-244,70,-226);c.lineTo(-150,-120);c.closePath();fillStroke(c,'#cf2f3a',16);for(let i=0;i<7;i++)line(c,-190+i*52,-218-52*sin(i*.55+.3),-150+i*38,-190-24*sin(i*.5),9,'#8d1c2a');dome(c,197,-100,-252,h);band(c,0,-104,404,42,dark(h,.14),12);for(const s of [-1,1]){path(c,[[s*200,-88],[s*204,60],[s*148,128],[s*150,-4],[s*176,-88]]);fillStroke(c,h,14)}}},
    laurel:{cut:null,color:'#5d9b49',front(c,h){for(const s of [-1,1])for(let i=0;i<6;i++){const a=-PI/2+s*(.24+i*.27),x=196*cos(a),y=196*sin(a);ellipse(c,x,y,38,17,a+s*(PI/2-.55));fillStroke(c,i%2?light(h,.2):h,11)}circle(c,0,-196,14);fillStroke(c,'#e8bd42',9)}},
    fez:{cut:-112,color:'#b5283a',front(c,h){path(c,[[-138,-116],[-104,-292],[104,-292],[138,-116]]);fillStroke(c,h,16);ellipse(c,0,-292,104,18);fillStroke(c,light(h,.12),13);ellipse(c,0,-118,138,20);c.fillStyle=h;c.fill();c.beginPath();c.moveTo(-138,-118);c.quadraticCurveTo(0,-88,138,-118);c.lineWidth=16;c.strokeStyle=INK;c.stroke();c.beginPath();c.moveTo(0,-294);c.quadraticCurveTo(-116,-316,-132,-214);c.lineWidth=11;c.stroke();path(c,[[-148,-216],[-116,-216],[-108,-150],[-156,-150]]);fillStroke(c,'#2b2634',10)}},
    nightcap:{cut:-100,color:'#6f8fd6',front(c,h,t){const s=12*sin(t*2.2);c.beginPath();c.moveTo(-178,-112);c.bezierCurveTo(-170,-300,40,-360,170,-286);c.quadraticCurveTo(286,-226,276+s,-88);c.quadraticCurveTo(228,-190,168,-190);c.lineTo(176,-112);c.closePath();fillStroke(c,h,16);strands(c,[[-120,-214,-20,-196,70,-300],[-60,-140,80,-150,156,-262]],'#f5f6ff',17);circle(c,276+s,-70,33);fillStroke(c,'#fffdf6',14);band(c,0,-114,392,50,'#fffdf6',24)}},
    graduate:{cut:-104,color:'#2c2a3c',front(c,h){path(c,[[-162,-100],[-150,-190],[150,-190],[162,-100]]);fillStroke(c,h,15);path(c,[[-262,-206],[0,-270],[262,-206],[0,-142]]);fillStroke(c,light(h,.08),16);c.beginPath();c.moveTo(0,-206);c.quadraticCurveTo(170,-216,196,-110);c.lineWidth=12;c.strokeStyle='#f0bd3a';c.stroke();path(c,[[180,-112],[212,-112],[220,-52],[174,-52]]);fillStroke(c,'#f0bd3a',10)}},
    scarf:{cut:-78,sides:false,color:'#d9486a',back(c,h){path(c,[[-60,150],[-150,262],[-66,250],[-24,300],[30,160]]);fillStroke(c,dark(h,.12),15)},
      front(c,h){const R=()=>{c.beginPath();c.moveTo(-104,176);c.bezierCurveTo(-246,120,-250,-130,-120,-200);c.bezierCurveTo(-40,-246,60,-244,130,-196);c.bezierCurveTo(250,-120,240,120,104,176);c.quadraticCurveTo(178,90,170,-10);c.bezierCurveTo(166,-86,96,-112,0,-112);c.bezierCurveTo(-96,-112,-166,-86,-170,-10);c.quadraticCurveTo(-178,90,-104,176);c.closePath()};
        R();c.fillStyle=h;c.fill();c.save();R();c.clip();for(const [x,y] of [[-196,-60],[-176,-140],[-110,-172],[-40,-150],[-60,-216],[20,-190],[84,-150],[120,-200],[176,-110],[204,-30],[196,60],[-206,30],[-180,110],[160,130]]){for(let i=0;i<5;i++){circle(c,x+9*cos(i*TAU/5),y+9*sin(i*TAU/5),7);c.fillStyle='#fff1d2';c.fill()}circle(c,x,y,5);c.fillStyle='#f0bd3a';c.fill()}c.restore();R();fillStroke(c,null,16);
        path(c,[[-22,176],[-78,226],[-30,232],[4,196],[52,236],[80,212],[26,172]]);fillStroke(c,h,13);circle(c,2,182,19);fillStroke(c,dark(h,.1),12)}},
    turban:{cut:-86,color:'#f2ead8',front(c,h){dome(c,214,-88,-292,h);c.save();c.beginPath();c.rect(-192,-262,384,184);c.clip();for(const [a,b,d] of [[-206,-130,150],[-190,-196,176],[-130,-256,160]]){c.beginPath();c.moveTo(a,b+20);c.quadraticCurveTo(0,b-10,d+40,b-52+abs(a)*.12);c.lineWidth=9;c.strokeStyle=dark(h,.4);c.stroke()}c.restore();c.beginPath();c.moveTo(-216,-88);c.quadraticCurveTo(0,-128,216,-88);c.quadraticCurveTo(0,-54,-216,-88);c.closePath();fillStroke(c,dark(h,.08),14);ellipse(c,34,-178,26,32);fillStroke(c,'#2f9c8c',11);path(c,[[22,-212],[34,-322],[58,-214]]);fillStroke(c,'#d9486a',11)}},
    party:{cut:null,color:'#ef5a8b',front(c,h){path(c,[[-96,-162],[16,-396],[116,-150]]);fillStroke(c,h,16);c.save();path(c,[[-96,-162],[16,-396],[116,-150]]);c.clip();for(const y of [-190,-250,-310,-370])line(c,-140,y+34,150,y-24,20,'#ffe07a');c.restore();path(c,[[-96,-162],[16,-396],[116,-150]]);fillStroke(c,null,16);blobs(c,[[16,-396,26],[0,-410,17],[34,-412,17]],'#7fd3ee',11)}},
    beret:{cut:-104,color:'#8f2f3c',front(c,h){c.beginPath();c.moveTo(-176,-108);c.bezierCurveTo(-300,-160,-200,-290,20,-268);c.bezierCurveTo(200,-262,236,-160,170,-112);c.quadraticCurveTo(0,-150,-176,-108);c.closePath();fillStroke(c,h,16);line(c,10,-268,18,-300,16,INK);band(c,-2,-116,344,30,dark(h,.25),12)}},
    judgewig:{cut:-60,sides:false,color:'#efeae0',back(c,h){for(const s of [-1,1])for(let i=0;i<4;i++){ellipse(c,s*(206+4*i),-34+i*62,46,33);fillStroke(c,h,14)}},front(c,h){blobs(c,[[-176,-70,48],[-140,-140,54],[-70,-188,56],[10,-204,58],[90,-182,56],[150,-130,52],[180,-62,46],[-50,-146,42],[50,-150,44]],h);strands(c,[[-94,-196,-66,-222,-40,-192],[-14,-212,14,-236,42,-206],[74,-188,104,-206,126,-172]],'#b9b0a0',8)}}
  };
  const hatAlias={kasket:'cap',bere:'beanie',fotr:'fedora',silindir:'tophat',melon:'bowler',asci:'chef',tac:'crown',hasir:'straw',migfer:'helmet',
    romamigferi:'roman',defne:'laurel',fes:'fez',uykutakkesi:'nightcap',kep:'graduate',yazma:'scarf',sarik:'turban',parti:'party',ressam:'beret',hakimperugu:'judgewig'};
  // Signature hats. Layers: far (behind the whole body), back (behind the
  // skull), front (on the hair, below the face) and over (on top of the face).
  // side*/rear* replace them in views.js. high: units above the bare skull.
  const flowerAt=(c,x,y,r,col,mid='#f4c542')=>{c.beginPath();for(let i=0;i<5;i++){const a=i*TAU/5-PI/2;c.moveTo(x+r*.62*cos(a)+r*.62,y+r*.62*sin(a));c.arc(x+r*.62*cos(a),y+r*.62*sin(a),r*.62,0,TAU)}c.fillStyle=INK;c.lineWidth=16;c.strokeStyle=INK;c.stroke();c.fillStyle=col;c.fill();circle(c,x,y,r*.42);c.fillStyle=mid;c.fill()};
  const bez=(c,p,close=true)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=6)c.bezierCurveTo(p[i],p[i+1],p[i+2],p[i+3],p[i+4],p[i+5]);if(close)c.closePath()};
  const tailsAt=(c,x,y,s,col,t,l=1)=>{for(const [a,b] of [[150,70],[176,4]]){const w=12*sin(t*3+b);bez(c,[x,y-14,x+s*50,y-26+w*.3,x+s*a*.6*l,y+b*.3-34+w,x+s*a*l,y+b+w,x+s*(a-26)*l,y+b+16+w,x+s*(a*.6)*l,y+b*.4+22+w,x,y+16]);fillStroke(c,col,13)}circle(c,x,y,20);fillStroke(c,dark(col,.12),13)};
  const checks=(c,shape,x,y,n,s,col)=>{c.save();shape();c.clip();c.fillStyle=col;for(let i=0;i<n;i++)for(let j=0;j<2;j++)if((i+j)%2)c.fillRect(x+i*s,y+j*s,s,s);c.restore()};
  const veilCloth=(c,h,x0,x1,w0,w1,len)=>{
    const L=len*(1-.72*poseLie),shape=()=>{c.beginPath();c.moveTo(x0,-196);c.bezierCurveTo(x0-(x0-w0)*.9,-150,w0,L*.4,w0,L);const n=6;for(let i=1;i<=n;i++){const a=lerp(w0,w1,(i-.5)/n),b=lerp(w0,w1,i/n);c.quadraticCurveTo(a,L+44,b,L)}c.bezierCurveTo(w1,L*.4,x1+(w1-x1)*.9,-150,x1,-196);c.closePath()};
    shape();c.fillStyle=h;c.fill();c.save();shape();c.clip();for(const u of [.2,.4,.6,.8]){c.beginPath();c.moveTo(lerp(x0,x1,u),-190);c.quadraticCurveTo(lerp(w0,w1,u),L*.3,lerp(w0,w1,u),L+40);c.lineWidth=9;c.strokeStyle='#e0cdd8';c.stroke()}c.restore();shape();fillStroke(c,null,15);
  };
  const shell=(c,h)=>{circle(c,0,16,262);fillStroke(c,h,17)};
  const glassGloss=c=>{circle(c,0,16,236);c.fillStyle='rgba(150,214,244,.16)';c.fill();c.lineCap='round';for(const [a,b,w] of [[3.5,4.25,20],[4.38,4.5,20]]){c.beginPath();c.arc(0,16,206,a,b);c.lineWidth=w;c.strokeStyle='rgba(255,255,255,.88)';c.stroke()}circle(c,0,16,238);c.lineWidth=12;c.strokeStyle=INK;c.stroke()};
  const antenna=(c,x,s)=>{line(c,x,-40,x+s*34,-214,24,INK);line(c,x,-40,x+s*34,-214,9,'#aebfca');circle(c,x+s*34,-226,22);fillStroke(c,'#ee4a3c',13)};
  const helmetArc=(c,h,R,edge)=>{c.beginPath();c.arc(0,20,R,PI-.30,TAU+.30);edge();c.closePath();fillStroke(c,h,17)};
  const brimBack=(c,h)=>{bez(c,[-278,-92,-200,-150,200,-150,278,-92,300,-40,160,-34,0,-34,-160,-34,-300,-40,-278,-92]);fillStroke(c,h,16)};
  const peak={
    // Flared service cap: k narrows the crown, tip leans it forward.
    top(c,h,tip=0){bez(c,[-186,-118,-200,-160,-262,-176,-256,-214,-250,-256,-90,-276+tip,20,-276+tip,120,-276+tip,252,-262+tip,256,-214+tip,262,-176,200,-160,186,-118]);fillStroke(c,h,16)},
    band(c,h){path(c,[[-188,-148],[188,-148],[186,-104],[-186,-104]]);fillStroke(c,h,14)},
    badge(c,x,y){star5(c,x,y,40,0,'#f4c93f')}
  };
  Object.assign(hats,{
    bucket:{cut:-104,high:66,color:'#4a8eb0',front(c,h){dome(c,176,-124,-248,h);bez(c,[-176,-136,-230,-124,-262,-104,-268,-84,-180,-122,180,-122,268,-84,262,-104,230,-124,176,-136,90,-116,-90,-116,-176,-136]);fillStroke(c,dark(h,.12),15);strands(c,[[-150,-168,0,-146,150,-168]],light(h,.3),9)}},
    cowboy:{cut:-104,high:92,color:'#a86d3e',front(c,h){dome(c,164,-122,-272,h);c.beginPath();c.moveTo(-46,-262);c.quadraticCurveTo(0,-216,46,-262);c.lineWidth=12;c.strokeStyle=dark(h,.4);c.stroke();line(c,-158,-140,158,-140,30,'#4e3028');bez(c,[-318,-176,-250,-96,-120,-92,0,-92,120,-92,250,-96,318,-176,230,-138,120,-126,0,-126,-120,-126,-230,-138,-318,-176]);fillStroke(c,h,16)}},
    police:{cut:-104,high:80,color:'#31569b',
      front(c,h){peak.top(c,h);peak.band(c,dark(h,.35));bez(c,[-168,-112,-100,-86,100,-86,168,-112,150,-66,60,-62,0,-62,-60,-62,-150,-66,-168,-112]);c.save();c.translate(0,-22);fillStroke(c,'#1f222c',14);c.restore();peak.badge(c,0,-196)},
      side(c,h){peak.top(c,h,-14);peak.band(c,dark(h,.35));bez(c,[90,-116,170,-124,236,-112,300,-70,240,-80,160,-92,90,-94]);fillStroke(c,'#1f222c',14);peak.badge(c,196,-206)},
      rear(c,h){peak.top(c,h);peak.band(c,dark(h,.35));line(c,-60,-126,60,-126,9,'#f4c93f')}},
    fire:{cut:-100,high:100,color:'#d33a32',
      front(c,h){dome(c,186,-116,-268,h);for(const s of [-1,1])strands(c,[[s*30,-262,s*96,-220,s*120,-130]],dark(h,.35),9);rrect(c,-24,-288,48,150,22);fillStroke(c,dark(h,.12),14);bez(c,[-300,-84,-250,-140,-120,-132,0,-132,120,-132,250,-140,300,-84,200,-108,100,-104,0,-104,-100,-104,-200,-108,-300,-84]);fillStroke(c,h,16);
        path(c,[[-58,-262],[0,-284],[58,-262],[50,-158],[0,-122],[-50,-158]]);fillStroke(c,'#f4c542',14);bez(c,[0,-240,34,-206,30,-164,0,-158,-32,-164,-26,-200,-8,-206,-4,-218,-8,-230,0,-240]);c.fillStyle='#d33a32';c.fill()},
      side(c,h){dome(c,190,-112,-266,h);bez(c,[-168,-150,-190,-300,150,-330,196,-176,120,-270,-90,-270,-150,-140]);fillStroke(c,dark(h,.12),14);path(c,[[140,-256],[204,-236],[212,-150],[160,-132]]);fillStroke(c,'#f4c542',13);bez(c,[264,-116,180,-146,-120,-146,-200,-116,-290,-90,-344,-40,-352,6,-280,-40,-200,-86,-120,-94,60,-100,180,-96,264,-116]);fillStroke(c,h,16)},
      rear(c,h){dome(c,186,-116,-268,h);rrect(c,-24,-288,48,180,22);fillStroke(c,dark(h,.12),14);brimBack(c,h)}},
    taxi:{cut:-104,high:112,color:'#f0c83c',
      front(c,h){hats.flatcap.front(c,h);const b=()=>path(c,[[-196,-150],[196,-150],[200,-106],[-200,-106]]);b();c.fillStyle='#fff8df';c.fill();checks(c,b,-200,-150,10,40,INK);b();fillStroke(c,null,13);hats.taxi.sign(c)},
      sign(c){rrect(c,-84,-304,168,70,18);fillStroke(c,'#fff3b8',15);checks(c,()=>rrect(c,-78,-298,156,58,14),-78,-284,8,20,INK);line(c,-40,-234,40,-234,16,INK)},
      side(c,h){hats.flatcap.side(c,h);const b=()=>path(c,[[-206,-146],[150,-150],[156,-108],[-204,-100]]);b();c.fillStyle='#fff8df';c.fill();checks(c,b,-206,-148,10,38,INK);b();fillStroke(c,null,13);hats.taxi.sign(c)},
      rear(c,h){hats.taxi.front(c,h)}},
    flatcap:{cut:-104,high:78,color:'#6b6256',
      front(c,h){bez(c,[-200,-104,-268,-150,-236,-262,-60,-270,90,-282,262,-250,252,-160,250,-124,220,-108,200,-104]);fillStroke(c,h,16);strands(c,[[-40,-262,-70,-190,-140,-130],[60,-266,90,-200,150,-136]],dark(h,.35),8);circle(c,4,-270,15);fillStroke(c,h,11);bez(c,[-150,-122,-60,-100,60,-100,150,-122,190,-96,120,-84,0,-84,-120,-84,-190,-96,-150,-122]);c.save();c.translate(0,-10);fillStroke(c,dark(h,.2),14);c.restore()},
      side(c,h){bez(c,[-206,-92,-270,-150,-220,-264,-60,-268,80,-276,230,-220,236,-124,120,-104,-60,-90,-206,-92]);fillStroke(c,h,16);strands(c,[[-40,-262,-90,-190,-130,-108],[0,-264,90,-220,130,-124]],dark(h,.35),8);circle(c,-20,-270,15);fillStroke(c,h,11);bez(c,[110,-126,190,-146,270,-128,310,-84,230,-92,170,-96,110,-98]);fillStroke(c,dark(h,.2),14)},
      rear(c,h){bez(c,[-200,-96,-270,-150,-240,-262,-60,-270,60,-276,240,-262,270,-150,200,-96,120,-80,-120,-80,-200,-96]);fillStroke(c,h,16);strands(c,[[-30,-262,-60,-190,-90,-100],[30,-262,60,-190,90,-100]],dark(h,.35),8)}},
    courier:{cut:-60,sides:false,high:64,color:'#e05b3f',
      front(c,h){helmetArc(c,h,226,()=>{c.lineTo(168,96);c.bezierCurveTo(196,-40,150,-104,0,-104);c.bezierCurveTo(-150,-104,-196,-40,-168,96)});c.save();c.beginPath();c.arc(0,20,218,PI+.3,TAU-.3);c.lineTo(150,-104);c.lineTo(-150,-104);c.closePath();c.clip();c.fillStyle='#fff3d6';c.fillRect(-34,-230,68,150);c.restore();
        bez(c,[-176,-120,-150,-190,150,-190,176,-120,120,-146,-120,-146,-176,-120]);fillStroke(c,'#5b6f86',14);strands(c,[[-120,-146,-60,-162,-10,-162]],'#ffffff',9);for(const s of [-1,1]){circle(c,s*182,-104,20);fillStroke(c,'#2b2f3a',11)}},
      side(c,h){c.beginPath();c.arc(0,20,226,PI*.72,TAU-.42);c.bezierCurveTo(120,-92,64,-50,60,60);c.bezierCurveTo(58,120,40,170,-20,206);c.closePath();fillStroke(c,h,17);bez(c,[-226,0,-120,-20,-20,-30,66,-30,66,-6,64,16,62,30,-20,30,-130,34,-224,52]);fillStroke(c,'#fff3d6',11);c.beginPath();c.arc(0,20,238,-1.42,-.50);c.lineTo(166,-70);c.arc(0,20,188,-.50,-1.30,true);c.closePath();fillStroke(c,'#5b6f86',14);c.beginPath();c.arc(0,20,214,-1.25,-.9);c.lineWidth=9;c.strokeStyle='#fff';c.stroke();circle(c,150,-66,20);fillStroke(c,'#2b2f3a',11)},
      rear(c,h){c.beginPath();c.arc(0,20,226,PI-.72,TAU+.72);c.closePath();fillStroke(c,h,17);c.fillStyle='#fff3d6';c.fillRect(-34,-196,68,340);line(c,-34,-198,-34,148,9);line(c,34,-198,34,148,9)}},
    visor:{cut:null,high:0,color:'#4b9b76',front(c,h){band(c,0,-104,374,46,h,14);bez(c,[-150,-104,-60,-84,60,-84,150,-104,220,-96,240,-78,236,-62,120,-92,-120,-92,-236,-62,-240,-78,-220,-96,-150,-104]);fillStroke(c,light(h,.14),13)}},
    astronaut:{cut:null,high:84,color:'#eef3f6',
      back(c,h){for(const s of [-1,1]){rrect(c,s*262-34,-44,68,124,26);fillStroke(c,'#8fa5b6',15)}antenna(c,270,1);shell(c,h);circle(c,0,16,232);c.fillStyle='#2c4560';c.fill()},
      over(c){glassGloss(c);c.beginPath();c.arc(0,16,250,.55,PI-.55);c.lineWidth=40;c.strokeStyle=INK;c.stroke();c.lineWidth=16;c.strokeStyle='#8fa5b6';c.stroke()},
      sideBack(c,h){shell(c,h);circle(c,0,16,232);c.fillStyle='#2c4560';c.fill()},
      sideOver(c,h){glassGloss(c);c.beginPath();c.arc(0,16,262,.95,TAU-1.15);c.bezierCurveTo(-10,-150,-60,-40,-56,60);c.bezierCurveTo(-54,140,20,210,152,229);c.closePath();fillStroke(c,h,17);circle(c,-116,30,46);fillStroke(c,'#8fa5b6',14);antenna(c,-120,-1)},
      rear(c,h){antenna(c,-240,-1);shell(c,h);rrect(c,-120,-60,240,150,34);fillStroke(c,'#cfdbe3',13);for(const y of [-24,14,52])line(c,-76,y,76,y,11,'#7d93a5')}},
    wizard:{cut:-104,high:122,color:'#503b93',
      front(c,h){bez(c,[-168,-122,-130,-230,-70,-306,40,-312,130,-316,196,-268,214,-196,160,-236,130,-232,118,-212,140,-180,156,-150,168,-122,80,-100,-80,-100,-168,-122]);fillStroke(c,h,16);for(const [x,y,r] of [[-40,-196,26],[62,-246,20],[60,-164,16]])star5(c,x,y,r,.2,'#f4c93f');circle(c,214,-186,22);fillStroke(c,'#f4c93f',12);line(c,-160,-134,160,-134,30,'#c9a22e');bez(c,[-320,-96,-210,-146,-100,-128,0,-128,100,-128,210,-146,320,-96,200,-94,100,-88,0,-88,-100,-88,-200,-94,-320,-96]);fillStroke(c,h,16)},
      side(c,h){c.save();c.scale(-1,1);hats.wizard.front(c,h);c.restore()}},
    pirate:{cut:-104,high:104,color:'#23262f',
      front(c,h){bez(c,[-322,-112,-250,-190,-160,-220,-110,-268,-70,-314,70,-314,110,-268,160,-220,250,-190,322,-112,220,-104,120,-92,0,-92,-120,-92,-220,-104,-322,-112]);fillStroke(c,h,17);c.beginPath();c.moveTo(-296,-124);c.bezierCurveTo(-190,-120,-110,-112,0,-112);c.bezierCurveTo(110,-112,190,-120,296,-124);c.lineWidth=14;c.strokeStyle='#e7bb4c';c.stroke();
        for(const s of [-1,1])line(c,-s*58,-160,s*58,-222,18,'#f7f1e2');circle(c,0,-208,42);c.fillStyle='#f7f1e2';c.fill();rrect(c,-24,-184,48,34,8);c.fill();for(const s of [-1,1]){circle(c,s*16,-208,11);c.fillStyle=h;c.fill()}},
      side(c,h){bez(c,[330,-120,220,-150,160,-240,80,-270,0,-300,-90,-280,-130,-236,-180,-190,-230,-170,-290,-190,-262,-120,-200,-88,-60,-84,80,-84,230,-92,330,-120]);fillStroke(c,h,17);c.beginPath();c.moveTo(300,-126);c.bezierCurveTo(160,-118,-120,-92,-266,-168);c.lineWidth=14;c.strokeStyle='#e7bb4c';c.stroke()},
      rear(c,h){bez(c,[-322,-112,-250,-190,-160,-220,-110,-268,-70,-314,70,-314,110,-268,160,-220,250,-190,322,-112,220,-84,120,-64,0,-64,-120,-64,-220,-84,-322,-112]);fillStroke(c,h,17);c.beginPath();c.moveTo(-296,-120);c.bezierCurveTo(-150,-78,150,-78,296,-120);c.lineWidth=14;c.strokeStyle='#e7bb4c';c.stroke()}},
    ninja:{cut:null,sides:false,high:0,mask:true,color:'#3a4058',
      back(c,h,t){tailsAt(c,-196,-66,-1,'#d23f4d',t)},
      front(c,h,t,o){circle(c,0,20,205);fillStroke(c,h,17);rrect(c,-170,-46,340,128,58);fillStroke(c,o?.skin??SKIN,13);c.save();circle(c,0,20,197);c.clip();c.fillStyle='#d23f4d';c.fillRect(-220,-98,440,48);line(c,-220,-98,220,-98,12);line(c,-220,-50,220,-50,12);c.restore();rrect(c,-62,-104,124,58,10);fillStroke(c,'#cfd6de',12)},
      sideBack(c,h,t){tailsAt(c,-200,-60,-1,'#d23f4d',t)},
      side(c,h,t,o){circle(c,0,20,205);fillStroke(c,h,17);c.save();circle(c,0,20,197);c.clip();rrect(c,14,-46,260,128,50);fillStroke(c,o?.skin??SKIN,13);c.fillStyle='#d23f4d';c.fillRect(-220,-98,440,48);line(c,-220,-98,220,-98,12);line(c,-220,-50,220,-50,12);c.restore();circle(c,0,20,205);c.lineWidth=17;c.strokeStyle=INK;c.stroke();circle(c,-196,-70,22);fillStroke(c,'#d23f4d',13)},
      rear(c,h,t){circle(c,0,20,205);fillStroke(c,h,17);c.save();circle(c,0,20,197);c.clip();c.fillStyle='#d23f4d';c.fillRect(-220,-98,440,48);line(c,-220,-98,220,-98,12);line(c,-220,-50,220,-50,12);c.restore();c.save();c.translate(0,-74);c.rotate(PI/2-.25);tailsAt(c,0,0,1,'#d23f4d',t,1.2);c.restore()}},
    veil:{cut:null,high:34,color:'#fdf6f8',
      far(c,h){veilCloth(c,h,-150,150,-330,330,560)},
      front(c,h){c.beginPath();c.arc(0,20,212,PI+.62,TAU-.62);c.lineWidth=52;c.strokeStyle=INK;c.lineCap='round';c.stroke();c.lineWidth=24;c.strokeStyle=h;c.stroke();for(const [a,r,col] of [[-2.36,30,'#f3a9bd'],[-.78,30,'#f3a9bd'],[-1.97,36,'#fff'],[-1.17,36,'#fff'],[-1.57,42,'#ef7f9d']])flowerAt(c,206*cos(a),20+206*sin(a),r,col)},
      sideFar(c,h){veilCloth(c,h,-140,20,-430,-70,560)},
      side(c,h){bez(c,[34,-196,-60,-240,-210,-190,-226,-20,-236,90,-226,170,-250,230,-190,250,-150,220,-120,170,-110,40,-90,-120,34,-196]);fillStroke(c,h,15);strands(c,[[-60,-180,-170,-120,-190,120]],'#e0cdd8',9);for(const [x,y,r,col] of [[104,-160,28,'#f3a9bd'],[52,-190,36,'#fff'],[-10,-200,40,'#ef7f9d']])flowerAt(c,x,y,r,col)},
      rear(c,h){veilCloth(c,h,-150,150,-330,330,560);for(const [x,r,col] of [[-110,32,'#f3a9bd'],[110,32,'#f3a9bd'],[-58,36,'#fff'],[58,36,'#fff'],[0,42,'#ef7f9d']])flowerAt(c,x,-186+abs(x)*.14,r,col)}},
    silk:{cut:-104,high:122,color:'#262330',front(c,h){path(c,[[-140,-126],[-160,-296],[160,-296],[140,-126]]);fillStroke(c,h,16);ellipse(c,0,-296,160,20);fillStroke(c,light(h,.16),13);line(c,-134,-150,134,-150,34,'#d9dbe4');line(c,-112,-268,-104,-190,12,light(h,.35));bez(c,[-262,-150,-220,-96,-120,-92,0,-92,120,-92,220,-96,262,-150,200,-124,120,-122,0,-122,-120,-122,-200,-124,-262,-150]);fillStroke(c,h,15)}},
    swimcap:{cut:-90,high:20,color:'#f0c02f',
      front(c,h){const q=()=>{c.beginPath();c.arc(0,20,206,PI+.42,TAU-.42);c.quadraticCurveTo(0,-128,-188,-64);c.closePath()};q();fillStroke(c,h,16);c.save();q();c.clip();c.fillStyle='#2c6fb8';c.fillRect(-42,-220,84,170);c.restore();q();fillStroke(c,null,16);strands(c,[[-128,-112,-110,-150,-76,-164]],'#ffffff',12)},
      side(c,h){const q=()=>{c.beginPath();c.arc(0,20,206,PI-.28,TAU-.60);c.quadraticCurveTo(40,-90,-40,-60);c.quadraticCurveTo(-90,-20,-100,40);c.quadraticCurveTo(-130,90,-196,78);c.closePath()};q();fillStroke(c,h,16);c.save();q();c.clip();c.beginPath();c.arc(0,20,172,PI-.3,TAU-.5);c.lineWidth=40;c.strokeStyle='#2c6fb8';c.stroke();c.restore();q();fillStroke(c,null,16)},
      rear(c,h){const q=()=>{c.beginPath();c.arc(0,20,206,PI-.34,TAU+.34);c.quadraticCurveTo(0,140,-194,88);c.closePath()};q();fillStroke(c,h,16);c.save();q();c.clip();c.fillStyle='#2c6fb8';c.fillRect(-42,-220,84,400);c.restore();q();fillStroke(c,null,16);line(c,-200,-6,200,-6,30,INK);line(c,-200,-6,200,-6,12,'#e2572f')}},
    curlers:{cut:null,high:66,color:'#f08bb0',
      roll(c,h,x,y,a){c.save();c.translate(x,y);c.rotate(a);rrect(c,-46,-28,92,56,22);fillStroke(c,h,14);for(const u of [-20,0,20])line(c,u,-20,u,20,8,dark(h,.3));c.restore()},
      front(c,h){for(const [a,r] of [[-2.78,196],[-.36,196],[-2.32,212],[-.82,212],[-1.85,224],[-1.29,224]])hats.curlers.roll(c,h,r*cos(a),20+r*sin(a),a+PI/2);hats.curlers.roll(c,light(h,.3),0,-150,0)},
      rear(c,h){for(let j=0;j<3;j++)for(let i=-1;i<=1;i++)hats.curlers.roll(c,j%2?light(h,.25):h,i*112,-176+j*78,i*.25);hats.curlers.front(c,h)}},
    nurse:{cut:null,high:52,color:'#ffffff',
      front(c,h){bez(c,[-128,-136,-150,-190,-176,-220,-190,-246,-100,-262,100,-262,190,-246,176,-220,150,-190,128,-136,60,-158,-60,-158,-128,-136]);fillStroke(c,h,16);line(c,-162,-216,162,-216,14,'#6fb7c4');c.save();c.translate(0,-184);c.scale(1.05,1.05);bez(c,[0,24,-40,-4,-26,-32,0,-12,26,-32,40,-4,0,24]);c.fillStyle='#e8465a';c.fill();c.restore()},
      side(c,h){bez(c,[90,-160,40,-190,40,-220,60,-252,-20,-268,-130,-250,-170,-214,-150,-180,-130,-150,-110,-128,-40,-160,30,-166,90,-160]);fillStroke(c,h,16);strands(c,[[46,-226,-40,-236,-150,-196]],'#6fb7c4',14)}},
    shades:{cut:null,high:24,color:'#e8407e',
      lens(c,h,x,y,s,k=1){c.save();c.translate(x,y);c.scale(s*k,s);bez(c,[0,66,-96,0,-70,-74,0,-34,70,-74,96,0,0,66]);fillStroke(c,h,16);bez(c,[0,44,-66,-4,-48,-48,0,-16,48,-48,66,-4,0,44]);c.fillStyle='#5b2350';c.fill();line(c,-30,-10,-14,-24,11,'rgba(255,255,255,.7)');c.restore()},
      front(c,h){for(const s of [-1,1])line(c,s*130,-140,s*190,-70,16,h);for(const s of [-1,1])hats.shades.lens(c,h,s*76,-144,1);line(c,-18,-160,18,-160,16,h)},
      side(c,h){line(c,90,-140,-60,-60,30,INK);line(c,90,-140,-60,-60,14,h);hats.shades.lens(c,h,112,-150,1,.6)},rear(c,h){line(c,-196,-80,-170,-110,16,h);line(c,196,-80,170,-110,16,h)}},
    burglar:{cut:-96,high:44,mask:true,color:'#31343f',
      dome(c,h){dome(c,200,-112,-236,h);for(const x of [-100,-36,36,100])line(c,x*.9,-214+abs(x)*.25,x*1.1,-150,9,light(h,.18));band(c,0,-116,410,50,light(h,.14),22)},
      front(c,h){bez(c,[-196,-34,-120,-66,120,-66,196,-34,204,30,180,96,120,96,60,96,40,60,0,60,-40,60,-60,96,-120,96,-180,96,-204,30,-196,-34]);fillStroke(c,'#565d78',13);hats.burglar.dome(c,h)},
      side(c,h){bez(c,[-60,4,20,-60,120,-66,196,-40,208,20,196,84,130,92,70,96,20,70,-60,36]);fillStroke(c,'#565d78',13);line(c,-60,20,-196,10,22,INK);line(c,-60,20,-196,10,9,'#565d78');hats.burglar.dome(c,h)},
      rear(c,h){line(c,-196,14,196,14,26,INK);line(c,-196,14,196,14,12,'#565d78');hats.burglar.dome(c,h)}},
    viking:{cut:-96,high:110,color:'#98a5b1',
      horn(c,s,x=196,y=-128){bez(c,[s*(x-26),y+30,s*(x+70),y+20,s*(x+128),y-60,s*(x+100),y-182,s*(x+80),y-110,s*(x+40),y-70,s*(x-30),y-44]);fillStroke(c,'#f3e6c4',16);strands(c,[[s*(x+34),y-46,s*(x+44),y-30,s*(x+46),y-2]],'#b9a67a',9)},
      front(c,h){for(const s of [-1,1])hats.viking.horn(c,s);dome(c,198,-110,-254,h);line(c,0,-246,0,-120,44,INK);line(c,0,-246,0,-120,24,dark(h,.2));band(c,0,-114,414,46,'#c79b45',14);for(const x of [-150,-75,75,150]){circle(c,x,-114,9);c.fillStyle='#fff1c4';c.fill()}},
      side(c,h){dome(c,198,-110,-254,h);band(c,0,-114,414,46,'#c79b45',14);hats.viking.horn(c,-1,30,-150);circle(c,-24,-152,36);fillStroke(c,dark(h,.2),14)}},
    headphones:{cut:null,high:56,color:'#e2503f',
      front(c,h){c.beginPath();c.arc(0,20,226,PI+.18,TAU-.18);c.lineWidth=52;c.strokeStyle=INK;c.lineCap='butt';c.stroke();c.lineWidth=24;c.strokeStyle='#2c3040';c.stroke();for(const s of [-1,1]){rrect(c,s*222-38,-50,76,150,34);fillStroke(c,h,16);line(c,s*250,-10,s*250,58,10,light(h,.45))}},
      side(c,h){c.beginPath();c.arc(-40,26,238,-PI/2-.22,-PI/2+.22);c.lineWidth=1;const b=[-40,-206,-40,-40];line(c,...b,52,INK);line(c,...b,26,'#2c3040');circle(c,-40,36,82);fillStroke(c,h,17);circle(c,-40,36,42);fillStroke(c,'#2c3040',12)},
      rear(c,h){hats.headphones.front(c,h)}},
    propeller:{cut:-92,high:112,color:'#3f78c9',
      top(c,t){line(c,0,-236,0,-284,26,INK);line(c,0,-236,0,-284,9,'#d7dce2');const k=.55+.45*abs(cos(t*5));for(const s of [-1,1]){ellipse(c,s*78*k,-288,78*k,20,s*.10);fillStroke(c,s<0?'#f0b63a':'#46ad6b',13)}circle(c,0,-290,16);fillStroke(c,'#fff',11)},
      dome(c,h){dome(c,198,-104,-238,h);c.save();c.beginPath();c.moveTo(-196,-104);c.bezierCurveTo(-196,-210,-120,-236,0,-236);c.bezierCurveTo(120,-236,196,-210,196,-104);c.closePath();c.clip();c.fillStyle='#f0b63a';c.beginPath();c.moveTo(0,-240);c.quadraticCurveTo(-110,-200,-112,-90);c.lineTo(-10,-90);c.closePath();c.fill();c.fillStyle='#e0483c';c.beginPath();c.moveTo(0,-240);c.quadraticCurveTo(110,-200,112,-90);c.lineTo(230,-90);c.lineTo(230,-240);c.closePath();c.fill();c.restore();dome(c,198,-104,-238,null)},
      front(c,h,t=0){hats.propeller.top(c,t);hats.propeller.dome(c,h);bez(c,[-140,-116,-60,-96,60,-96,140,-116,180,-78,90,-74,0,-74,-90,-74,-180,-78,-140,-116]);c.save();c.translate(0,-12);fillStroke(c,'#e0483c',14);c.restore()},
      side(c,h,t=0){hats.propeller.top(c,t);hats.propeller.dome(c,h);bez(c,[100,-118,190,-136,280,-116,318,-72,230,-82,170,-88,100,-90]);fillStroke(c,'#e0483c',14)},
      rear(c,h,t=0){hats.propeller.top(c,t);hats.propeller.dome(c,h)}},
    bonnet:{cut:-78,sides:false,high:44,color:'#fdf3f6',
      back(c,h){blobs(c,Array.from({length:13},(_,i)=>{const a=PI-.62+i*(PI+1.24)/12;return [214*cos(a),20+214*sin(a),40]}),h,15);circle(c,0,20,214);c.fillStyle=h;c.fill()},
      front(c,h){c.beginPath();c.arc(0,20,196,PI-.3,TAU+.3);c.bezierCurveTo(190,-60,120,-104,0,-104);c.bezierCurveTo(-120,-104,-190,-60,-187,78);c.closePath();fillStroke(c,'#f7a9bf',14)},
      sideBack(c,h){blobs(c,Array.from({length:7},(_,i)=>[lerp(86,-40,i/6)-30*sin(i/6*PI),lerp(-196,220,i/6),38]),h,15)},
      side(c,h){c.beginPath();c.arc(0,20,206,PI*.62,TAU-1.1);c.bezierCurveTo(40,-120,10,60,-78,216);c.closePath();fillStroke(c,'#f7a9bf',16);blobs(c,Array.from({length:7},(_,i)=>[lerp(84,-70,i/6)-26*sin(i/6*PI),lerp(-166,204,i/6),30]),h,14)},
      rear(c,h){hats.bonnet.back(c,h);circle(c,0,20,200);fillStroke(c,'#f7a9bf',15);for(const s of [-1,1]){bez(c,[0,196,s*40,150,s*96,150,s*92,196,s*96,240,s*40,236,0,196]);fillStroke(c,h,12)}}},
    pencil:{cut:null,high:0,color:'#f2b52a',
      stick(c,h){rrect(c,-104,-15,150,30,6);fillStroke(c,h,13);path(c,[[-104,-15],[-146,0],[-104,15]]);fillStroke(c,'#f2dcb4',12);path(c,[[-133,-5],[-146,0],[-133,5]]);fillStroke(c,INK,6);rrect(c,44,-17,30,34,8);fillStroke(c,'#ee7f92',12)},
      over(c,h){c.save();c.translate(212,-66);c.rotate(-.52);c.scale(-1.15,1.15);hats.pencil.stick(c,h);c.restore()},
      sideOver(c,h){c.save();c.translate(-20,-44);c.rotate(-.24);c.scale(-1.15,1.15);hats.pencil.stick(c,h);c.restore()},
      rearOver(c,h){c.save();c.translate(-212,-66);c.rotate(.52);c.scale(1.15,1.15);hats.pencil.stick(c,h);c.restore()}},
    sweatband:{cut:null,high:0,color:'#f4f1e6',
      front(c,h){const q=()=>{c.beginPath();c.arc(0,20,200,PI+.22,PI+.60);c.quadraticCurveTo(0,-122,200*cos(-.60),20+200*sin(-.60));c.arc(0,20,200,-.60,-.22);c.quadraticCurveTo(0,-62,-195,-24);c.closePath()};q();fillStroke(c,h,14);c.save();q();c.clip();c.beginPath();c.moveTo(-200,-60);c.quadraticCurveTo(0,-122,200,-60);c.lineWidth=16;c.strokeStyle='#e2473f';c.stroke();c.restore();q();fillStroke(c,null,14)}}
  });
  // Cap with a breathing tube that stands clear of the head.
  const pipe=(c,p)=>{for(const [w,col] of [[46,INK],[22,'#ef6a2e']]){bez(c,p,false);c.lineWidth=w;c.strokeStyle=col;c.lineCap='butt';c.stroke()}const [x,y]=p.slice(-2);line(c,x,y,x,y+30,44,INK);line(c,x,y+4,x,y+26,24,'#fff6e2')};
  hats.snorkel={...hats.swimcap,high:92,over(c){pipe(c,[96,136,150,176,246,150,246,40,246,-60,262,-190,250,-282])},
    sideOver(c){pipe(c,[150,128,90,170,-20,170,-30,60,-34,-60,-60,-180,-78,-282])},rearOver(c){pipe(c,[-196,120,-246,110,-250,60,-250,20,-250,-60,-262,-190,-250,-282])}};
  hats.sweatband.rear=hats.sweatband.side=hats.sweatband.front;
  Object.assign(hatAlias,{sapka:'bucket',kovboy:'cowboy',polis:'police',yangin:'fire',taksi:'taxi',kurye:'courier',kask:'courier',siperlik:'visor',uzay:'astronaut',sihirbaz:'wizard',korsan:'pirate',ninja:'ninja',duvak:'veil',
    kasketli:'flatcap',damat:'silk',bone:'swimcap',bigudi:'curlers',hemsire:'nurse',gozluklu:'shades',maske:'burglar',boynuzlu:'viking',kulaklik:'headphones',pervane:'propeller',bebek:'bonnet',kalem:'pencil',terbandi:'sweatband'});
  const native={bandana:-60,sailor:-128,captain:-118};

  // Ready-made cast. Every field can be overridden in the same style object.
  const characters={
    memur:{outfit:'clerk',hair:{type:'combover',color:'#5a4338'},glasses:'square',beard:{type:'mustache',color:'#5a4338'},build:'thin'},
    ciftci:{outfit:'farmer',hat:'straw',hair:{type:'short',color:'#8a5a34'},beard:{type:'stubble',color:'#9d7a5f'},build:'chubby'},
    asker:{outfit:'soldier',hat:'helmet',hair:{type:'short',color:'#4a3830'}},
    doktor:{outfit:'doctor',hair:{type:'side',color:'#6b4a35'},glasses:'round',build:'tall'},
    romali:{outfit:'toga',hat:'laurel',hair:{type:'bowl',color:'#8a5a34'},nose:'long'},
    lejyoner:{outfit:{type:'soldier',top:'#b5303c',sleeve:'#b5303c',pants:null,skirt:'#b5303c',skirtLen:.86,shoes:'#7a4a2b'},hat:'roman',build:'short'},
    magara:{outfit:'caveman',hair:{type:'messy',color:'#5b3a27'},beard:{type:'full',color:'#5b3a27'},build:{type:'chubby',belly:.25}},
    pijamali:{outfit:'pajamas',hat:'nightcap',hair:{type:'messy',color:'#c98b3a'}},
    patron:{outfit:'suit',hair:{type:'slick',color:'#2f2a33'},beard:{type:'handlebar',color:'#2f2a33'},build:'chubby'},
    sef:{outfit:'chef',hat:'chef',beard:{type:'walrus',color:'#8a4a2a'},hair:{type:'short',color:'#8a4a2a'},build:'chubby'},
    ogrenci:{outfit:'student',hair:{type:'messy',color:'#3f2f2b'},build:'child'},
    kiz:{outfit:'dress',hair:{type:'pigtails',color:'#a5562f'},build:'child'},
    teyze:{outfit:'auntie',hat:'scarf',hair:{type:'bun',color:'#6d5148'},build:['short','chubby']},
    nine:{outfit:{type:'auntie',top:'#5d8a7f',sleeve:'#5d8a7f',skirt:'#7b5a48'},hair:{type:'bun',color:'#d5d0ca'},glasses:'half',build:['elder','short']},
    kral:{outfit:'king',hat:'crown',hair:{type:'curtain',color:'#a8642f'},beard:{type:'full',color:'#a8642f'},build:'chubby'},
    dede:{outfit:{type:'clerk',vest:'#7a5a3c',accent:'#4d6b4f'},hair:{type:'bald',color:'#d5d0ca'},beard:{type:'long',color:'#e4e0da'},glasses:'half',build:'elder'},
    hakim:{outfit:'judge',hat:'judgewig',glasses:'half',build:'tall'},
    profesor:{outfit:{type:'suit',jacket:'#7a5b3f',sleeve:'#7a5b3f',pants:'#5a5148',accent:'#3f7f6a'},hair:{type:'spiky',color:'#dedad4'},glasses:'round',beard:{type:'mustache',color:'#dedad4'}},
    genc:{outfit:'hoodie',hat:'cap',hair:{type:'short',color:'#3f2f2b'},build:'thin'},
    sairane:{outfit:{type:'suit',jacket:'#6a4a7f',sleeve:'#6a4a7f',pants:'#3f3a4c',accent:'#e9b949'},hat:'beret',hair:{type:'curtain',color:'#3a2c2a'},beard:{type:'goatee',color:'#3a2c2a'},build:'thin'}
  };
  Object.assign(characters,{
    baba:{outfit:{type:'clerk',vest:'#8a5a44',accent:'#3f7f6a'},hair:{type:'combover',color:'#6b4d3c'},beard:{type:'mustache',color:'#6b4d3c'},glasses:'round',build:'chubby',held:{R:'newspaper'}},
    baba2:{outfit:'pajamas',hat:'nightcap',hair:{type:'bald',color:'#cfc8be'},beard:{type:'stubble',color:'#8c6a55'},build:['elder','chubby'],held:{R:'mug'}},
    dede2:{outfit:{type:'clerk',vest:'#5d4a66'},hat:'fez',hair:{type:'bald',color:'#d9d2c8'},beard:{type:'full',color:'#eee7dc'},build:'elder',held:{R:'cane'}},
    dede3:{outfit:'farmer2',hat:'straw',hair:{type:'combover',color:'#d3c7ba'},beard:{type:'long',color:'#d3c7ba'},build:['elder','chubby'],held:{R:'pitchfork'}},
    bakkal:{outfit:'shopkeeper',hat:'pencil',hair:{type:'combover',color:'#52392e'},beard:{type:'mustache',color:'#52392e'},build:'chubby',held:{R:'groceries'}},
    muhtar:{outfit:'mayor',hat:'flatcap',hair:{type:'slick',color:'#392c2d'},beard:{type:'handlebar',color:'#392c2d'},build:'chubby',gear:['sash'],held:{L:'ledger',R:'stamp'}},
    taksici:{outfit:'taxi',hat:'taxi',hair:{type:'waves',color:'#4d362e'},beard:{type:'stubble',color:'#4d362e'},build:'chubby',held:{R:'wheel'}},
    kurye:{outfit:'courier',hat:'courier',hair:{type:'undercut',color:'#30272a'},build:'thin',gear:['cube'],held:{R:'parcel'}},
    influencer:{outfit:'influencer',hat:'shades',hair:{type:'long',color:'#d9a05a'},build:'thin',held:{R:'selfie'}},
    hirsiz:{outfit:'thief',hat:'burglar',hair:{type:'short',color:'#25212a'},build:'thin',gear:['sack'],held:{R:'torch'}},
    polis:{outfit:'police',hat:'police',hair:{type:'short',color:'#44342d'},build:'tall',held:{R:'paddle'}},
    itfaiyeci:{outfit:'firefighter',hat:'fire',hair:{type:'short',color:'#5a3c2f'},beard:{type:'mustache',color:'#5a3c2f'},build:'chubby',held:{R:'axe'}},
    berber:{outfit:'barber',hair:{type:'slick',color:'#32282b'},beard:{type:'handlebar',color:'#32282b'},build:'thin',held:{L:'comb',R:'scissors'}},
    fotografci:{outfit:'photographer',hat:'bucket',hair:{type:'side',color:'#6b4635'},beard:{type:'goatee',color:'#6b4635'},build:'thin',gear:['tripod'],held:{R:'photo'}},
    gelin:{outfit:'wedding',hat:'veil',hair:{type:'bun',color:'#6b3d32'},build:'thin',held:{R:'bouquet'}},
    damat:{outfit:'groom',hat:'silk',hair:{type:'short',color:'#33292b'},beard:{type:'mustache',color:'#33292b'},build:'tall',held:{R:'ringbox'}},
    sporcu:{outfit:'athlete',hat:'sweatband',hair:{type:'curly',color:'#3b2a28'},build:'tall',held:{R:'dumbbell'}},
    yuzucu:{outfit:'swim',hat:'snorkel',hair:'none',glasses:'goggles',build:'thin',gear:['ring']},
    astronot:{outfit:'astronaut',hat:'astronaut',hair:{type:'short',color:'#5b4034'},gear:['oxygen'],held:{R:'flag'}},
    buyucu:{outfit:'wizard',hat:'wizard',hair:{type:'long',color:'#d5c4a0'},beard:{type:'long',color:'#d5c4a0'},build:'elder',held:{R:'staff'}},
    korsan:{outfit:'pirate',hat:'pirate',hair:{type:'long',color:'#3b2b2c'},beard:{type:'full',color:'#3b2b2c'},glasses:'patch',build:'chubby',gear:['parrot'],held:{R:'cutlass'}},
    ninja:{outfit:'ninja',hat:'ninja',hair:{type:'short',color:'#25212a'},build:'thin',gear:['backblade'],held:{R:'shuriken'}},
    iskadini:{outfit:'businesswoman',hair:{type:'bob',color:'#5d372f'},glasses:'cat',build:'tall',held:{L:'coffee',R:'briefcase'}},
    hemsire:{outfit:'nurse',hat:'nurse',hair:{type:'bob',color:'#7a4c3b'},build:'thin',held:{R:'syringe'}},
    guvenlik:{outfit:'security',hat:{type:'police',color:'#2e3440'},hair:{type:'short',color:'#332a29'},beard:{type:'walrus',color:'#332a29'},build:'chubby',held:{L:'walkie',R:'torch'}},
    cayci:{outfit:'tea',hair:{type:'bald',color:'#9a785e'},beard:{type:'mustache',color:'#76533d'},build:'short',gear:['towel'],held:{R:'tray'}},
    emlakci:{outfit:'realtor',hair:{type:'side',color:'#3d3030'},glasses:'square',build:'tall',held:{L:'bigkey',R:'house'}},
    spiker:{outfit:'anchor',hair:{type:'side',color:'#573832'},build:'thin',held:{L:'notes',R:'mic'}},
    kapici:{outfit:'janitor',hat:'beanie',hair:{type:'bald',color:'#76543e'},beard:{type:'full',color:'#76543e'},build:'chubby',gear:['keys'],held:{R:'broom'}},
    komsu_teyze:{outfit:'robe',hat:'curlers',hair:{type:'short',color:'#7d4d43'},glasses:'round',build:['short','chubby'],held:{R:'rollingpin'}},
    komsu_teyze2:{outfit:{type:'auntie',top:'#3f7d8c',sleeve:'#3f7d8c',skirt:'#7a4a3f',dots:'#bfe3e6'},hat:{type:'scarf',color:'#e2a33c'},hair:{type:'bun',color:'#8a6a5a'},glasses:'half',build:'short',held:{R:'teaglass'}},
    komsu_teyze3:{outfit:{type:'dress',top:'#4e8e83',sleeve:'#4e8e83',skirt:'#4e8e83',skirtLen:1.3,dots:'#d8efe6'},hair:{type:'bun',color:'#c38c70'},build:['short','chubby'],gear:['necklace'],held:{L:'netbag',R:'slipper'}},
    cocuk:{outfit:'child',hat:'propeller',hair:{type:'spiky',color:'#4d3029'},build:'child',held:{R:'balloon'}},
    cocuk_kiz:{outfit:{type:'dress',top:'#8c6fd0',sleeve:'#8c6fd0',skirt:'#8c6fd0',dots:'#efe6ff'},hair:{type:'pigtails',color:'#a95d3d'},build:'child',held:{R:'teddy'}},
    ergen:{outfit:'hoodie',hat:'headphones',hair:{type:'messy',color:'#2d2528'},build:'thin',held:{R:'skateboard'}},
    toddler:{outfit:'toddler',hat:'bonnet',hair:{type:'bald',color:'#8a5a3e'},build:['child','short'],held:{R:'rattle'}},
    antik_kahin:{outfit:'ancient',hat:'laurel',hair:{type:'curly',color:'#e4dfd6'},beard:{type:'long',color:'#e4dfd6'},build:'elder',held:{R:'crook'}},
    viking:{outfit:'viking',hat:'viking',hair:{type:'braid',color:'#c78b4f'},beard:{type:'long',color:'#c78b4f'},build:'chubby',held:{L:'shield',R:'battleaxe'}},
    kraliyet_kadini:{outfit:'royal',hat:'crown',hair:{type:'curly',color:'#b65e3e'},build:'tall',gear:['ruff'],held:{L:'fan',R:'scepter'}},
    muzisyen:{outfit:'musician',hat:{type:'fedora',color:'#3a3040'},hair:{type:'dreadlocks',color:'#3b2c2b'},beard:{type:'goatee',color:'#3b2c2b'},build:'thin',gear:['guitar'],held:{L:'fret',R:'strum'}},
    samuray:{outfit:'samurai',hair:{type:'chonmage',color:'#2b2426'},beard:{type:'goatee',color:'#2b2426'},build:'tall',gear:['shoulders','swords']},
    korsan_kadin:{outfit:{type:'pirate',sleeve:'#f4efe2',coat:null,skirt:'#2f5f73',skirtLen:.9,ragged:true,cuff:null,vest:'#7a3b2c'},hat:'bandana',hair:{type:'sidebraid',color:'#743e32'},glasses:'patch',build:'thin',held:{R:'cutlass'}},
    cocuk_ikiz:{outfit:{type:'child',top:'#6bbf8a',sleeve:'#6bbf8a',rings:'#ffffff',accent:'#ffffff',pants:'#c2503f'},hair:{type:'cornrows',color:'#382a28'},build:'child',held:{R:'icecream'}},
    nine2:{outfit:{type:'auntie',top:'#7f6aa8',sleeve:'#7f6aa8',skirt:'#4d5a78',dots:'#d9cdf0'},hair:{type:'bun',color:'#ded7cf'},glasses:'half',build:['elder','short'],gear:['necklace'],held:{R:'knitting'}}
  });
  let poseLie=0;
  const keys=['gear','held','character','hair','beard','glasses','outfit','build','skin','nose','expression','mood','faces'];
  const viewed=o=>typeof StickViews!=='undefined'&&StickViews.wants(o);
  // faces.js: features that belong to the person. Absent in older copies.
  const faces=()=>typeof StickFaces==='undefined'?null:StickFaces;
  const wants=o=>viewed(o)||!!faces()?.wants(o)||keys.some(k=>o[k]!=null)||(typeof o.hat==='string'?Object.hasOwn(hats,hatAlias[o.hat]??o.hat):!!o.hat?.type);
  function part(table,alias,v,color,label){
    if(!v||v==='none')return null;
    const type=typeof v==='string'?v:v.type,key=alias[type]??type;
    if(!Object.hasOwn(table,key))throw RangeError('Unknown '+label+' '+type);
    return {...table[key],color:v.color??table[key].color??color,key};
  }
  function resolve(o){
    let base={};
    if(o.character){
      if(!Object.hasOwn(characters,o.character))throw RangeError('Unknown character '+o.character);
      base=characters[o.character];
    }
    // Callers often pass hat:'none' as a default. A character keeps its hat;
    // hat:false removes it.
    const hat=o.hat===false?null:(o.hat==null||o.hat==='none')&&base.hat?base.hat:o.hat??null;
    if(faces()){o=faces().prepare(o,base);if(o.faceId?.nose)o={...o,nose:false}}
    const q={...o,hat};
    for(const [k,v] of Object.entries(base))if(k!=='hat'&&k!=='face'&&q[k]==null)q[k]=v;
    return q;
  }

  // Face for this frame. Scene and clip motions keep their acting; `faces`
  // adds a timeline and `expression` pins one pose.
  function faceOf(o){
    if(faces())o=faces().prepare(o);
    const t=o.time??o.t??0;
    let f=o.face;
    if(f&&!f.acting&&(f.eyes||f.mouth)&&!o.faces&&!o.expression&&!o.mood)return f;
    const timeline=o.faces?.length||o.expression||(!f?.acting&&o.mood);
    if(!f?.acting||timeline){
      const rest=StickExpressions.resolve?StickExpressions.resolve(o.mood??'calm'):(o.mood??'calm');
      const pose=o.expression&&StickExpressions.has(o.expression)?o.expression:o.expression?'calm':null;
      const cues=o.faces??(pose?[{at:0,pose,blend:0}]:[]);
      const s=StickExpressions.sample(t,cues,{seed:o.seed??0,sceneCues:o.sceneCues,rest});
      const talk=o.sequence&&f?.acting&&o.physics?.pose?.props?.vowel!=null;
      if(talk){for(const i of [6,8])s.acting[i]=max(i===8?f.acting[8]:20,lerp(s.acting[i],f.acting[i],.85));s.round=f.round}
      const pinned=s.look.some(v=>v)?s.look:f?.look??s.look;
      f={...s,look:o.look2??pinned,blink:max(s.blink,f?.acting?f.blink??0:0),yaw:f?.yaw??(o.sequence||o.gait?.35:.12)};
    }
    if(!(f.acting[12]>0)){f={...f,acting:f.acting.slice()};f.acting[12]=1}
    return faces()?.tune(f,o.faceId,o.hat&&haloHat(o))??f;
  }

  // Hats ride a little high so the brows stay readable below the brim.
  const LIFT=20,wide={fedora:-72,tophat:-74,straw:-56,helmet:-62,turban:-70,scarf:-104,laurel:-150,party:-150,cap:-72,judgewig:-104,sweatband:-52,shades:-86,ninja:-60,swimcap:-66,snorkel:-66,courier:-66};
  // Height above the bare skull, for symbols and framing.
  const tall={cap:76,beanie:130,fedora:106,tophat:224,bowler:106,chef:236,crown:150,straw:97,helmet:97,roman:171,fez:137,nightcap:146,graduate:99,scarf:63,turban:149,party:256,beret:129,judgewig:91,laurel:40,bandana:20,sailor:60,captain:60};
  const keyOf=hat=>hat?(hatAlias[hat.type??hat]??hat.type??hat):'none';
  const highOf=hat=>hats[keyOf(hat)]?.high??tall[keyOf(hat)]??0;
  // hatFit:n squashes a tall hat until it ends n units above the skull centre.
  // Hats that wrap the whole head keep their shape.
  const whole=new Set(['astronaut','courier','ninja','veil','snorkel','bonnet','headphones','pencil','judgewig','helmet']);
  const fitOf=(hat,n)=>{if(whole.has(keyOf(hat)))return 1;const top=190+LIFT+highOf(hat);return n&&top>n?clamp((n-110)/(top-110),.35,1):1};
  // expressions.js knows the height of the first hats only. Newer and squashed
  // ones borrow the closest known height, so halos sit right above them.
  const known=['scarf','cap','graduate','fedora','beanie','fez','crown','roman','tophat'];
  const hatHeight=o=>o.hat?max(0,110+(100+highOf(o.hat))*fitOf(o.hat,o.hatFit)-210):0;
  function haloHat(o){
    const key=keyOf(o.hat);if(hats[key]?.high==null&&!o.hatFit)return key;
    const y=hatHeight(o)+LIFT;return y<30?'none':known.reduce((a,b)=>abs(tall[b]+LIFT-y)<abs(tall[a]+LIFT-y)?b:a);
  }
  const fit=(c,o)=>{const k=o?.hatFit?fitOf(o.hat,o.hatFit):1;if(k<1){c.translate(0,-110);c.scale(1,k);c.translate(0,110)}};
  const fringe={bob:-98,bowl:-88,messy:-104,curly:-106,short:-116,side:-108,curtain:-126,afro:-120,slick:-122,ponytail:-118,pigtails:-122,spiky:-112,bun:-122,braid:-122,long:-116};
  function drawHat(c,hat,o,side,t){
    if(!hat)return;
    const h=hats[hatAlias[hat.type??hat]??(hat.type??hat)];
    if(!h)return;
    c.save();c.translate(0,-LIFT);
    // Lying heads rest on the floor; tall hats fold back toward the skull.
    if(poseLie>.2)c.scale(1,1-.28*poseLie);
    fit(c,o);h[side]?.(c,hat.color??h.color,t,o);c.restore();
  }
  function drawHead(c,o,f,R,T,t){
    // Hooks and face art keep the original head coordinates.
    const hx=0,hy=-.765,hr=.19,Bh=o.B.head;
    const hatName=o.hat?(o.hat.type??o.hat):'none',hat=hats[hatAlias[hatName]??hatName];
    if(o.hat&&hatName!=='none'&&!hat&&!Object.hasOwn(native,hatName))throw RangeError('Unknown hat '+hatName);
    const hair=part(hairs,hairAlias,o.hair,'#4a352d','hair'),beard=part(beards,beardAlias,o.beard,hair?.color??'#4a352d','beard');
    const lens=part(glass,glassAlias,o.glasses,'#2b2530','glasses'),skin=o.skin??SKIN;
    const cut=hat?(hat.cut==null?null:hat.cut-LIFT):native[hatName]??null,acting=!!f.acting;
    // Under a hat or fringe the features move down as a group.
    const low=hat?14:fringe[hair?.key]>-107?12:hair?6:0;
    const local=fn=>{c.save();c.translate(hx,hy);c.scale(.001,.001);fn();c.restore()};
    const under=fn=>{
      if(cut==null)return fn();
      // Everything above the hat line belongs to the hat.
      c.save();c.beginPath();c.rect(-600,cut-8,1200,1400);c.clip();fn();c.restore();
    };
    const back=()=>local(()=>{
      if(hair?.back&&!(hat?.sides===false))under(()=>hair.back(c,hair.color,t));
      drawHat(c,o.hat,o,'back',t);
    });
    const FX=o.faceId&&faces(),bareEars=hat?.sides!==false&&!FX?.hidesEars.includes(hair?.key)&&hatName!=='judgewig';
    const front=()=>{
      if(FX)local(()=>FX.skull(c,o.faceId,{skin,shade:skin===SKIN?'#dcd5ca':dark(skin,.16),ears:bareEars}));
      else{
      circle(c,hx,hy,hr);c.fillStyle=skin;c.fill();
      c.save();circle(c,hx,hy,hr);c.clip();c.beginPath();c.arc(hx,hy,hr+.01,0,TAU);c.arc(hx-.045,hy-.04,hr,0,TAU,true);c.fillStyle=skin===SKIN?'#dcd5ca':dark(skin,.16);c.fill();c.restore();
      circle(c,hx,hy,hr);fillStroke(c,null,.018);
      }
      if(acting)StickExpressions.skinArt(c,hx,hy+low*.001,f,{skin});
      const mouth=acting?StickAct.mouth(f):[(f.turn||0)*60,85],q=f.acting;
      const jaw=q?q[StickExpressions.at.jaw]??0:0,yaw=f.yaw??(f.look?.[0]??0)*.5;
      const k={mouth,lip:[mouth[0]*.9,min(mouth[1]+jaw+(q?min(0,q[7]):0)*.6,88)+low-(q?q[8]*.10:0)-13],sway:-R.lean*150+8*sin(t*2.4)};
      local(()=>{
        if(hair&&!(hat?.sides===false))under(()=>hair.front?.(c,hair.color,t));
        beard?.under?.(c,beard.color,k);
      });
      if(o.headwear)o.headwear(c,hx,hy,hr);
      if(hatName==='bandana')drawBandana(c,hx,hy,hr,o.hatCol||'#d8312b',o.dotCol||'#fff',.017);
      else if(hatName==='sailor')drawSailorHat(c,hx,hy,hr,.017);
      else if(hatName==='captain')drawCaptainHat(c,hx,hy,hr,.017);
      else local(()=>drawHat(c,o.hat,o,'front',t));
      const edge=hat?(wide[hatAlias[hatName]??hatName]??(hat.cut==null?-150:hat.cut+14))-LIFT+12:cut!=null?cut+16:fringe[hair?.key]??-150;
      const top=(hat?.cut==null&&fringe[hair?.key]?max(edge,fringe[hair.key]):edge)-low;
      if(acting)StickAct.drawFaceArt(c,hx,hy+low*.001,f,t,{skin,under:false,browTop:top,lip:beard?.lip?(beard.key==='stubble'?skin:beard.lip):null});
      else drawFace(c,hx,hy,hr,f,o,null);
      local(()=>{
        if(FX)FX.nose(c,o.faceId,{x:12+41.6*yaw,y:34+low,skin,red:q?.[StickExpressions.at.rednose]});
        if(o.nose){
          const x=24+52*yaw*.8,y=34+low,n=o.nose===true?'button':o.nose;
          c.beginPath();
          if(n==='long')c.ellipse(x+12,y+2,46,19,.16,0,TAU);
          else if(n==='big')ellipse(c,x-20,y+4,32,27);
          else ellipse(c,x-12,y,18,15);
          fillStroke(c,blend(skin,'#f0997f',.42),11);
        }
        beard?.over?.(c,beard.color,k);
        if(lens){
          const cx=52*yaw,dy=-10+low+7*(f.look?.[1]??0)+(lens.drop??0),rx=73-10*abs(yaw);
          for(const s of lens.one?[1]:[-1,1]){
            const shape=()=>lens.shape(c,cx+s*rx,dy,s);
            shape();if(lens.fill){c.fillStyle=lens.fill;c.fill()}
            if(lens.shine){c.save();shape();c.clip();line(c,cx+s*rx-34,dy+40,cx+s*rx+10,dy-44,14,'rgba(255,255,255,.35)');c.restore()}
            if(lens.rim){shape();c.lineWidth=lens.rim+16;c.strokeStyle=INK;c.stroke()}
            shape();c.lineWidth=lens.rim??13;c.strokeStyle=lens.color;c.lineJoin='round';c.stroke();
          }
          if(lens.strap)for(const [x,y,u,v] of [[cx+rx-50,dy-32,-150,-116],[cx+rx+50,dy-30,184,-44]])line(c,x,y,u,v,15,lens.color);
          else if(lens.one){c.beginPath();c.moveTo(cx+rx+50,dy+34);c.quadraticCurveTo(cx+rx+90,dy+150,130,190);c.lineWidth=7;c.strokeStyle=lens.color;c.stroke()}
          else{c.beginPath();c.moveTo(cx-rx+56,dy-2);c.quadraticCurveTo(cx,dy-20,cx+rx-56,dy-2);c.lineWidth=12;c.strokeStyle=lens.color;c.stroke();
            const e=lens.low?44:64,yy=lens.low?dy-6:dy-8;line(c,cx-rx-e,yy,-184,-14,11,lens.color);line(c,cx+rx+e,yy,185,-14,11,lens.color)}
        }
      });
      local(()=>drawHat(c,o.hat,o,'over',t));
      if(o.faceOverlay)o.faceOverlay(c,hx,hy,hr);
    };
    const place=fn=>{
      const m=acting?StickExpressions.head(f,t):{tilt:0,x:0,y:0};
      const [dx,dy]=R.motion?.headShift??[0,0],y=T.top-.145*lerp(1,Bh,1)+.018*o.B.stoop+dy*.001,x=T.s*1.9+dx*.001;
      c.save();c.translate(x+m.x,y+m.y);c.rotate((o.headTilt??(R.motion?-.75*R.lean:0))+m.tilt);
      // Pivot at the skull centre, as in the original drawing.
      const [sx,sy]=R.motion?.headScale??[1,1],[kx,ky]=FX?FX.scale(o.faceId):[1,1];c.scale(Bh*sx*kx,Bh*sy*ky);c.translate(-hx,-hy);fn();c.restore();
    };
    return {far:()=>hat?.far&&place(()=>local(()=>drawHat(c,o.hat,o,'far',t))),back:()=>place(back),front:()=>place(front)};
  }

  function draw(c,o,motion){
    // Living objects share the actor API but bring their own body.
    if(o.character&&typeof StickObjects!=='undefined'&&StickObjects.has(o.character))return StickObjects.draw(c,o,motion);
    // Side and back views, and the turns between them, live in views.js.
    if(viewed(o)){const V=StickViews.at(o);if(!V.front)return StickViews.draw(c,o,motion,V,kit)}
    o=resolve(o);
    const B=o.B=buildOf(o.build),R=rigOf(o,motion,B),T=torsoShape(B,R),F=outfitOf(o.outfit,o.skin??SKIN),t=o.time??o.t??0;
    R.motion=motion;const layers=motion?.layers??{};
    poseLie=motion?.lie??0;
    const worn=gearOf(o),G=grip(o,R,T,B),tilt=motion?R.lean:o.lean||0,wear=layer=>{for(const g of worn)g[layer]?.(c,T,R,{q:0,b:0,t,f:F,o})};
    const s=o.s||400,flip=o.flip||1,limb=.028*B.limb*(1+.22*poseLie),skin=o.skin??SKIN,f=faceOf(o);
    const loose=(F?.loose??1)*lerp(1,B.limb,.8)*(1+.16*poseLie);
    c.save();c.translate(motion?motion.x:o.x,o.y);
    if(o.alpha!=null)c.globalAlpha=o.alpha;
    if(o.shadow!==false){c.save();c.scale(s,s);const k=(o.shadowScale||1)*lerp(1,B.girth,.6)*lerp(1,B.leg,.4);ellipse(c,0,0,.2*k,.035*k);c.fillStyle='rgba(40,20,30,.22)';c.fill();c.restore()}
    // Hats, hair and aprons must stop at the floor. Shoes may kiss the line.
    c.save();c.beginPath();c.rect(-s*3,-s*4,s*6,s*4+max(2,s*.006));c.clip();
    if(motion){c.scale(s*flip,s);c.translate(0,-R.h);c.rotate(R.lean);c.translate(0,.3)}
    else{c.scale(s*flip,s*(o.squash||1));c.rotate(o.lean||0);c.translate(0,(o.bob||0)+.3-R.h)}
    const head=drawHead(c,o,f,R,T,t);
    const far=col=>motion?dark(col,.20):col;
    head.far();wear('behind');
    if(F?.cape)cape(c,R,T,F.cape,t);
    if(F?.pack){const [x,y]=T.p(-1.05,.18);rrect(c,x-.085,y,.135,.205,.035);fillStroke(c,F.pack,.016);rrect(c,x-.066,y+.115,.085,.066,.014);fillStroke(c,dark(F.pack,.18),.010)}
    for(const [k,side] of [['L',-1],['R',1]]){
      const l=R.legs[k],shade=k==='L'?far:x=>x;
      tube(c,l,0,2,limb,F?.barefoot||F?.skirt?shade(motion&&k==='L'?'#514e5b':INK):motion&&k==='L'?'#514e5b':INK,0);
      if(F?.pants){
        tube(c,l,0,F.pantsLen??1.74,.046*loose,shade(F.pants));
        if(F.stripes){for(let u=.12;u<1.75;u+=.16){const p=along(l,u),q=along(l,u+.05);line(c,p[0]-.017*loose,p[1],q[0]+.017*loose,q[1],.012,shade(F.stripes))}}
      }
      if(F?.boots)tube(c,l,2-F.boots*.62,1.98,.044*loose,shade(F.shoes));
      if(F)legWear(c,l,F,shade,loose);
      const shoe=F?.barefoot?skin:F?.sandals??F?.shoes??INK;
      if(F?.flippers)fin(c,l,shade(F.flippers),motion?1:side);
      else if(motion){
        // Enlarge about the sole line, which stays on the ground.
        const big=F?1.30:1;
        c.save();c.translate(...l.end);c.rotate(l.angle);c.translate(0,.02);c.scale(big,big);c.translate(0,-.02);c.rotate(-l.angle);c.translate(-l.end[0],-l.end[1]);
        StickMotion.shoe(c,l,F?INK:motion&&k==='L'?'#514e5b':INK);
        if(F){c.save();c.translate(...l.end);c.rotate(l.angle);c.translate(.001,.0035);c.scale(.70,.62);c.rotate(-l.angle);c.translate(-l.end[0],-l.end[1]);StickMotion.shoe(c,l,shade(shoe));c.restore()}
        c.restore();
      }else{ellipse(c,l.end[0]+side*.020,l.end[1]+.003,.046,.025);fillStroke(c,F?shoe:INK,.013)}
      if(F?.sandals)for(const u of [1.62,1.78])cuff(c,l,u,.020,F.sandals);
    }
    function drawArm(k,side){
      const a=R.arms[k],end=a.end,shade=k==='L'?far:x=>x;
      if(o.propBehind)o.propBehind(c,k,end,a.angle,side);
      const glove=o.gloves??F?.gloves??skin,held=heldHand(G,k);
      if(laid(G,k))drawHeld(c,G,k,end,tilt,t);
      tube(c,a,0,2,limb,motion&&k==='L'?'#514e5b':INK,0);
      const tone=motion&&k==='L'?dark(glove,.10):glove;if(F)wristWear(c,a,F,loose,glove===skin?tone:shade(skin));
      if(F?.sleeve){
        const len=F.sleeveLen??1.74;tube(c,a,0,len,.043*loose,shade(F.sleeve));
        if(F.check||F.stripes)for(let u=.16;u<len-.06;u+=.20){const p=along(a,u),q=along(a,u+.05);line(c,p[0]-.014,p[1],q[0]+.014,q[1],.011,shade(F.check??F.stripes))}
        armWear(c,a,F,shade,loose);if(F.cuff)cuff(c,a,len,.022*loose,shade(F.cuff));
      }
      if(!laid(G,k)&&!covers(G,k))drawHeld(c,G,k,end,tilt,t);
      if(o.prop)o.prop(c,k,end,a.angle,side);
      StickHands.on(c,{joint:a.joint,end,side,skin:tone,size:lerp(1,B.limb,.5),pose:o.handPose?.[k],held},()=>{
        if(o.hand)o.hand(c,k,end,a.angle,side);
        else if(o.sequence)StickSequence.drawHand(c,{...motion,lean:R.lean},k,end);
        else StickHands.at(c,end,tilt);
      });
      if(covers(G,k))drawHeld(c,G,k,end,tilt,t);
    }
    if(motion&&!layers.L&&!inFront(G,'L'))drawArm('L',-1);
    head.back();
    if(F?.skirt)skirt(c,R,T,{len:F.skirtLen,color:F.skirt,flare:F.flare??.012,ragged:F.ragged,dots:['dress','bathrobe'].includes(F.art)?F.dots:null,trim:F.trim??(F.art==='king'?'#fdf9ee':F.art==='toga'?F.accent:null)});
    if(F?.coat)skirt(c,R,T,{len:F.coatLen,color:F.coat,flare:.014,open:.030});
    // Torso: outfit, or the original striped/vest shirt.
    const shape=()=>T.shape(c);
    const cols=o.cols||PAL.red,main=F?(F.skinTop?skin:F.jacket??F.top):cols[0];
    shape();c.fillStyle=main;c.fill();c.save();shape();c.clip();
    if(F){
      const [x0,y0]=T.p(-1.4,0);
      if(F.check)for(let i=0;i<9;i++){c.globalAlpha=.75;c.fillStyle=F.check;c.fillRect(-.3,y0+i*.052,.6,.015);c.fillRect(-.24+i*.055,y0,.015,.4);c.globalAlpha=1}
      if(F.stripes)for(let i=0;i<9;i++){c.fillStyle=F.stripes;c.fillRect(-.225+i*.052,y0,.017,.4)}
      if(F.dots)for(let i=0;i<8;i++)for(let j=0;j<8;j++){circle(c,-.22+i*.062+(j%2)*.031,y0+.02+j*.045,.0095);c.fillStyle=F.dots;c.fill()}
      art[F.art]?.(c,T,F,R);
    }else{
      if(cols[1]!==cols[0])for(let i=0;i<6;i++){c.fillStyle=cols[1];c.fillRect(-.4,T.top+.035+i*.07,.8,.035)}
      if(o.vest){c.fillStyle=o.vest;c.fillRect(-.4,T.top,.4-T.half(.6)+.07,1);c.fillRect(T.half(.6)-.06,T.top,.4,1)}
      if(o.belt!==false){c.fillStyle='#4a2c1c';c.fillRect(-.4,T.bot-.07,.8,.035);c.fillStyle='#e8c04a';c.fillRect(-.022,T.bot-.073,.044,.041)}
    }
    c.fillStyle='rgba(30,10,40,.17)';c.fillRect(T.half(.6)*.30+T.f*.5,T.top,.4,1);
    c.restore();shape();fillStroke(c,null,.017);
    // Aprons hang over the skirt, below the torso line.
    if(F?.apron){
      const sit=max(poseLie,clamp((R.lean+.15)/.9),R.h<.22?1:0);
      const H=hem(R,T,(F.art==='auntie'?1.02:.92)*(1-.38*sit),0),y=T.bot-.03,w=T.half(.9)*.80;
      const low=H.low-.012*sit;
      c.beginPath();c.moveTo(-w,y);c.quadraticCurveTo(min(-w,H.L[0]*.86),(y+low)/2,lerp(H.L[0],H.Q[0],.12),low-.004);c.quadraticCurveTo((H.L[0]+H.Q[0])/2,low+.020,lerp(H.L[0],H.Q[0],.88),low-.004);c.quadraticCurveTo(max(w,H.Q[0]*.86),(y+low)/2,w,y);c.closePath();fillStroke(c,F.apron,.014);
      c.beginPath();c.moveTo(-w+.008,y+.002);c.lineTo(w-.008,y+.002);c.lineWidth=.022;c.strokeStyle=F.apron;c.stroke();
      if(F.art==='auntie'){rrect(c,-.052,y+.03,.10,.058,.014);fillStroke(c,light(F.apron,.35),.010)}
    }
    wear('over');
    const high={L:inFront(G,'L'),R:inFront(G,'R')};
    if(!motion&&!high.L)drawArm('L',-1);
    if(o.acting&&o.beforeNearArm)o.beforeNearArm(c,motion);
    if(layers.L==='body')drawArm('L',-1);
    if(!o.armInFront&&layers.R!=='front'&&!high.R)drawArm('R',1);
    head.front();
    if(layers.L==='front'||high.L&&layers.L!=='body')drawArm('L',-1);
    if(o.armInFront||layers.R==='front'||high.R)drawArm('R',1);
    wear('front');
    c.restore();
    c.restore();
    poseLie=0;
    if(!motion)return;
    // Callers may read joints or project points after drawing.
    const C=cos(R.lean),D=sin(R.lean);
    return {...motion,h:R.h,arms:R.arms,legs:R.legs,
      world:([u,v])=>[motion.x+flip*s*(C*u-D*(v+.3)),motion.y+s*(D*u+C*(v+.3)-R.h)]};
  }
  // Shared drawing parts for views.js.
  const kit={ropes,SKIN,dark,light,blend,solve,bend,along,tube,cuff,hem,skirt,art,poly,dot,crown,strands,blobs,spikes,dome,brim,band,
    hairs,hairAlias,beards,beardAlias,glass,glassAlias,hats,hatAlias,native,fringe,wide,LIFT,fit,rearArt,legWear,armWear,fin,gearOf,grip,drawHeld,heldHand,laid,covers,wristWear,inFront,part,resolve,buildOf,rigOf,outfitOf,faceOf,
    lie:v=>{poseLie=v}};
  const list=(t,a)=>Object.freeze(Object.keys(t));
  // Units above the skull centre a frame needs: hat, or a halo over it.
  function headroom(o={}){
    o=resolve(o);const h=210+hatHeight(o);
    return {hat:h,signs:h+130,scale:buildOf(o.build).head};
  }
  const hatArt=(c,hat,side,t=0)=>{poseLie=0;drawHat(c,hat,null,side,t)};
  const gloveOf=o=>{o=resolve(o);const F=outfitOf(o.outfit,o.skin??SKIN);return o.gloves??F?.gloves??o.skin??SKIN};
  return Object.freeze({wants,draw,resolve,gloveOf,faceOf,hatArt,headroom,hatHeight:o=>hatHeight(resolve(o)),rig:(o,motion)=>rigOf(o,motion,buildOf(resolve(o).build)),
    hairs:list(hairs),beards:list(beards),glasses:list(glass),hats:list(hats),outfits:list(outfits),gears:list(gears),helds:list(held),builds:list(builds),characters:list(characters),
    aliases:Object.freeze({hair:hairAlias,beard:beardAlias,glasses:glassAlias,hat:hatAlias,outfit:outfitAlias,gear:gearAlias,held:heldAlias,build:buildAlias})});
})();
