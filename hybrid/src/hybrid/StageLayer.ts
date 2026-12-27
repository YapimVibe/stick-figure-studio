import * as THREE from 'three';
import Legacy from '../generated/legacy.mjs';
import {SCALE,inverseDrawTransform} from './scene-config.mjs';
import {headCenter} from './camera.mjs';
import {NOINK} from '../bridge/ink';
import {ctex} from '../bridge/paint';

export type LegacyPlan=ReturnType<typeof Legacy.StickScene.compile>;
export type FxCue={at:number;type:string;actor?:number;duration?:number;strength?:number;color?:string;x?:number;y?:number;scale?:number;seed?:number};
/** Painted extent in StickScene units. */
export type Box={left:number;right:number;top:number;bottom:number};
type Bounds={minX:number;maxX:number;minY:number;maxY:number};

const PLANE_Z=.078;
// Effects may leave the frame. Bodies and the objects they handle may not.
const LOOSE=new Set(['ring','rays','flash','swoosh','whirl','puff','zed','orbit','crumbs','quake','scratch','strain','sweat','track','burp','ringing','bolt',
 'beam','bits','blast','boom','burst','coins','confetti','drop','flake','gasp','glow','gust','heat','note','ooh','pain','quiver','rose','snap','spark','spray','sun','swing','tear','whip']);
// The first sixteen gags carry no effects of their own. Later clips and the
// interactions already draw theirs, so they must not get a second set here.
const GAG_FX:Record<string,{type:string;at:'start'|'peak';duration:number;delay?:number}[]>={
 panicRun:[{type:'speedLines',at:'start',duration:Infinity},{type:'dust',at:'start',duration:.55}],
 slipFall:[{type:'dust',at:'peak',delay:.14,duration:.55}],
 laughFall:[{type:'dust',at:'peak',delay:-.5,duration:.55}],
 faint:[{type:'dust',at:'peak',delay:.05,duration:.55}],
 stompAngry:[{type:'dust',at:'peak',duration:.55}],
 victoryDance:[{type:'confetti',at:'start',duration:1.8}],
};

/** All actors that touch the same object are kept on one registered 3D interaction plane. Pixel contacts are not reimplemented. */
export class StageLayer {
 root=new THREE.Group();
 canvas:HTMLCanvasElement; ctx:CanvasRenderingContext2D; texture:THREE.CanvasTexture;
 plane:THREE.Mesh; apron:THREE.Mesh; shadows:THREE.Mesh[]=[];
 bounds:Bounds; ppu:number;
 private comicItems:Map<string,string>;
 private fxCues:FxCue[];
 private probe:CanvasRenderingContext2D;
 private boxes=new Map<string,Box|null>();

 constructor(public plan:LegacyPlan, sourceProps:Array<Record<string,unknown>>=[], options:{fxCues?:FxCue[]}={}) {
  this.comicItems=new Map(sourceProps.map((prop,index)=>[String(prop.id??`prop-${index+1}`),resolveComicItem(prop)]).filter(([,item])=>Boolean(item)) as [string,string][]);
  const commands=(plan as any).commands??[];
  const automatic=commands.filter((c:any)=>c.motion).flatMap((c:any)=>(GAG_FX[c.motion]??[]).map(fx=>({
   type:fx.type,actor:c.actor,at:c.start+(fx.at==='peak'?Legacy.GagMotions.peak(c.motion)*c.duration:0)+(fx.delay??0),
   duration:Math.min(fx.duration,c.duration)})));
  this.fxCues=[...(options.fxCues??[]),...automatic].filter(c=>Number.isFinite(c.at));
  this.bounds=this.room(commands);
  this.probe=this.probeCanvas();
  this.fitPainted(commands);
  const {minX,maxX,minY,maxY}=this.bounds,w=maxX-minX,h=maxY-minY;
  this.ppu=Math.min(1.1,4096/w,Math.sqrt(8e6/(w*h)));
  this.canvas=document.createElement('canvas');
  this.canvas.width=Math.ceil(w*this.ppu);this.canvas.height=Math.ceil(h*this.ppu);
  this.ctx=this.canvas.getContext('2d')!;
  this.texture=new THREE.CanvasTexture(this.canvas);
  this.texture.colorSpace=THREE.SRGBColorSpace;
  this.texture.minFilter=this.texture.magFilter=THREE.LinearFilter;
  this.texture.generateMipmaps=false;
  this.plane=this.sheet(minY,0,THREE.LessEqualDepth);
  // Feet, puddles and lying figures reach a little below the floor line. The
  // floor would swallow that part, so it is drawn over the ground instead.
  this.apron=this.sheet(-6,maxY,THREE.AlwaysDepth);
  this.apron.renderOrder=10;
  const shadowMap=ctex('hybrid-contact-blob',128,128,g=>{
   const a=g.createRadialGradient(64,64,0,64,64,60);
   a.addColorStop(0,'rgba(35,31,43,.72)');a.addColorStop(.42,'rgba(35,31,43,.42)');a.addColorStop(.78,'rgba(35,31,43,.13)');a.addColorStop(1,'rgba(35,31,43,0)');
   g.fillStyle=a;g.fillRect(0,0,128,128);
  });
  for(let i=0;i<plan.sample(0).actors.length;i++){
   const o=new THREE.Mesh(new THREE.PlaneGeometry(.78,.44),new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,toneMapped:false}));
   o.rotation.x=-Math.PI/2;o.layers.set(NOINK);this.root.add(o);this.shadows.push(o);
  }
 }

 /** World rectangle that every actor, object and clip stays inside. */
 private room(commands:any[]):Bounds {
  const {plan}=this;let min=Infinity,max=-Infinity,top=-1650;
  for(let i=0;i<=Math.ceil(plan.duration*12);i++){
   const s=plan.sample(Math.min(plan.duration,i/12));
   for(const a of s.actors){min=Math.min(min,a.x-600);max=Math.max(max,a.x+600);}
   for(const p of s.props){min=Math.min(min,p.center[0]-600);max=Math.max(max,p.center[0]+600);}
  }
  for(const c of commands){
   const a=c.from,e=c.motion?Legacy.GagMotions.extent(c.motion,c.distance,a.style)
    :c.interaction?Legacy.StickInteractions.extent(c.interaction,c.gap??undefined):null;
   if(!e)continue;
   for(const x of e.x){min=Math.min(min,a.x+a.flip*x-60);max=Math.max(max,a.x+a.flip*x+60);}
   top=Math.min(top,e.top-60);
  }
  // Standing water fills the frame down to its lower edge.
  return {minX:min,maxX:max,minY:top,maxY:this.fxCues.some(c=>c.type==='water')?1000:180};
 }

 private probeCanvas() {
  const {minX,maxX,minY,maxY}=this.bounds,probe=document.createElement('canvas');
  probe.width=Math.ceil((maxX-minX)*.05);probe.height=Math.ceil((maxY-minY)*.05);
  return probe.getContext('2d',{willReadFrequently:true})!;
 }

 /** Clip extents assume a human partner. A lifted fridge is far taller, so grow the sheet to what is really painted. */
 private fitPainted(commands:any[]) {
  const clips=commands.filter(c=>c.motion||c.interaction);
  if(!clips.length)return;
  const tight={...this.bounds},everyone=this.plan.sample(0).actors.map((_:any,i:number)=>i);
  this.bounds={...tight,minX:tight.minX-600,maxX:tight.maxX+600,minY:tight.minY-1400};
  this.probe=this.probeCanvas();
  for(const c of clips)for(let i=0;i<=Math.ceil(c.duration*8);i++){
   const box=this.measure(everyone,Math.min(c.start+i/8,c.start+c.duration));
   if(!box)continue;
   tight.minX=Math.min(tight.minX,box.left-60);tight.maxX=Math.max(tight.maxX,box.right+60);tight.minY=Math.min(tight.minY,box.top-60);
  }
  this.bounds=tight;this.boxes.clear();this.probe=this.probeCanvas();
 }

 private sheet(from:number,to:number,depthFunc:THREE.DepthModes) {
  const {minX,maxX,minY,maxY}=this.bounds,h=maxY-minY;
  const geometry=new THREE.PlaneGeometry((maxX-minX)*SCALE,(to-from)*SCALE),uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)?1-(from-minY)/h:1-(to-minY)/h);
  const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map:this.texture,transparent:false,alphaTest:.2,depthWrite:true,depthFunc,toneMapped:false,side:THREE.DoubleSide}));
  mesh.position.set((minX+maxX)*SCALE/2,-(from+to)*SCALE/2,PLANE_Z);
  mesh.layers.set(NOINK);this.root.add(mesh);
  return mesh;
 }

 private paint(ctx:CanvasRenderingContext2D,ppu:number,t:number,extra:Record<string,unknown>={}) {
  const camera=this.plan.camera(t);
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
  inverseDrawTransform(ctx,camera,this.bounds,ppu);
  // A held object waits for the hand that holds it. Painted before the actors
  // it would disappear behind a veil, a cape or a wide body.
  const {actors}=this.plan.sample(t),held=new Map<number,{p:any;matrix:DOMMatrix}[]>();
  const depth=(i:number)=>(actors[i]?.z??0)*100+i;
  return this.plan.draw(ctx,t,{drawSet:()=>{},drawTable:()=>{},
   drawActor:(c:any,o:any)=>{
    if((extra as any).hidden?.(o))return;
    const index=actors.findIndex((a:any)=>a.x===o.x&&a.flip===o.flip&&(a.y??0)===o.y),items=held.get(index)??[];
    const near=(o.contact?.L??0)>(o.contact?.R??0)?'L':'R';
    Legacy.drawDirectedStick(c,{...o,shadow:false,prop:(q:any,k:string,...rest:any[])=>{
     o.prop?.(q,k,...rest);
     if(k===near)for(const item of items.splice(0)){q.save();q.setTransform(item.matrix);this.drawObject(q,item.p);q.restore();}
    }});
    // A pose without that hand still shows what it carries.
    for(const item of items.splice(0)){c.save();c.setTransform(item.matrix);this.drawObject(c,item.p);c.restore();}
   },
   drawObject:(c:any,p:any)=>{
    if((extra as any).hidden&&p.holders?.length&&p.holders.every((i:number)=>(extra as any).hidden(actors[i])))return;
    const holder=[...(p.holders??[])].sort((a:number,b:number)=>depth(b)-depth(a))[0];
    if(holder==null||!actors[holder]){this.drawObject(c,p);return;}
    held.set(holder,[...(held.get(holder)??[]),{p,matrix:c.getTransform()}]);
   },...extra});
 }

 update(t:number,hidden:Set<number>=new Set()) {
  const everyone=this.plan.sample(t).actors;
  const gone=(o:any)=>everyone.some((a:any,i:number)=>hidden.has(i)&&a.x===o.x&&a.flip===o.flip&&(a.y??0)===o.y);
  const state=this.paint(this.ctx,this.ppu,t,hidden.size?{hidden:gone}:{});
  // World units again: the scene leaves its transform as it found it.
  this.ctx.setTransform(this.ppu,0,0,this.ppu,-this.bounds.minX*this.ppu,-this.bounds.minY*this.ppu);
  this.drawFx(this.ctx,t,state);
  this.texture.needsUpdate=true;
  state.actors.forEach((a:any,i:number)=>{
   const size=a.scale??1;
   this.shadows[i].visible=!hidden.has(i);
   this.shadows[i].position.set((a.x+a.flip*a.pose.hip[0]*size)*SCALE,.014-(a.y??0)*SCALE,.075);
   this.shadows[i].scale.setScalar(size);
  });
  return state;
 }

 /** What the chosen actors really paint at time t, including the objects of their clips. */
 measure(indices:number[],t:number):Box|null {
  const key=indices.join()+'@'+t.toFixed(4);
  if(this.boxes.has(key))return this.boxes.get(key)!;
  const {actors}=this.plan.sample(t),chosen=indices.map(i=>actors[i]).filter(Boolean),{ctx,ppu}={ctx:this.probe,ppu:.05};
  this.paint(ctx,ppu,t,{
   drawActor:(c:any,o:any)=>{if(chosen.some((a:any)=>a.x===o.x&&a.flip===o.flip&&(a.y??0)===o.y))Legacy.drawDirectedStick(c,{...o,shadow:false});},
   drawObject:(c:any,p:any)=>{if(p.holders?.some((i:number)=>indices.includes(i)))this.drawObject(c,p);},
   drawEffect:(c:any,p:any)=>{
    if(p.fx||LOOSE.has(p.art??p.g)||!(indices.includes(p.actor)||indices.includes(p.to)))return;
    (p.origin?Legacy.GagMotions:Legacy.StickInteractions).draw(c,p);
   },
  });
  const {width,height}=ctx.canvas,data=ctx.getImageData(0,0,width,height).data;
  let x0=width,x1=-1,y0=height,y1=-1;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(data[(y*width+x)*4+3]>70){
   if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
  }
  const {minX,minY}=this.bounds;
  const box=x1<0?null:{left:minX+x0/ppu,right:minX+(x1+1)/ppu,top:minY+y0/ppu,bottom:minY+(y1+1)/ppu};
  this.boxes.set(key,box);
  return box;
 }

 setLighting(preset:string) {
  const colors:Record<string,string>={day:'#ffffff',evening:'#fff4e8',night:'#d9e5ff',dramatic:'#eef0ff'};
  for(const mesh of [this.plane,this.apron])(mesh.material as THREE.MeshBasicMaterial).color.set(colors[preset]??colors.day);
 }

 private drawFx(ctx:CanvasRenderingContext2D,t:number,state:any) {
  const fx=Legacy.StickComicFx as any,stage=Legacy.StickStage as any,{bounds}=this;
  for(const cue of this.fxCues){
   const duration=Math.max(.1,cue.duration??.6),local=t-cue.at,u=local/duration;
   if(u<0||u>1)continue;
   const index=cue.actor??0,actor=state.actors[index]??state.actors[0];
   const box=this.measure([state.actors[index]?index:0],Math.round(t*30)/30);
   const flip=actor.flip,top=box?.top??-1000,[headX]=headCenter(actor),face=top+230;
   const alpha=Math.min(1,u/.12,(1-u)/.18),scale=cue.scale??1;
   const put=(name:string,x:number,y:number,s:number,more:Record<string,unknown>={})=>fx[name](ctx,{
    x:Number.isFinite(cue.x)?cue.x:x,y:Number.isFinite(cue.y)?cue.y:y,s:s*scale,t:local,alpha,seed:cue.seed,color:cue.color,...more});
   switch(cue.type){
    case 'rain':case 'water':{
     const middle=Number.isFinite(cue.x)?cue.x!:(bounds.minX+bounds.maxX)/2,level=Number.isFinite(cue.y)?cue.y!:cue.type==='water'?-70:0;
     ctx.save();ctx.globalAlpha*=alpha;ctx.translate(middle,level);
     const width=bounds.maxX-bounds.minX,k=2.2;
     // The drops are authored for a tighter frame, so the whole field is enlarged.
     if(cue.type==='rain'){ctx.scale(k,k);stage.rain(ctx,t,{wind:cue.strength??0,seed:cue.seed??19,width:width/k,height:-bounds.minY/k,density:Math.round(width/12*scale)});}
     else stage.water(ctx,t,{wind:cue.strength??0,seed:cue.seed??29,width});
     ctx.restore();break;
    }
    case 'dust':case 'walk':case 'slipFall':case 'laughFall':case 'faint':put('dust',actor.x+flip*actor.pose.hip[0],-20,3.4,{life:duration});break;
    case 'stompAngry':case 'smoke':put('smoke',actor.x,-60,4.5);break;
    case 'speedLines':case 'panicRun':put('speedLines',actor.x-flip*250,actor.pose.hip[1]-150,2.6,{dir:flip>0?0:Math.PI});break;
    case 'confetti':case 'victoryDance':put('confetti',headX,top-60,3.2);break;
    case 'heart':case 'beg':put('heart',headX+flip*200,top+40-160*u,3.2);break;
    case 'sweat':case 'surpriseJump':case 'facepalm':put('sweat',headX+flip*210,face-60+90*u,2.4);break;
    case 'question':case 'bang':case 'mark':case 'jawDrop':put(cue.type==='jawDrop'?'bang':cue.type,headX,top-90,2.6);break;
    case 'angerSteam':put('angerSteam',headX,top+30,3);break;
    case 'fire':put('fire',actor.x-flip*330,0,4);break;
    case 'give':case 'take':case 'place':case 'sparkle':put('sparkle',headX+flip*240,face-60,5);break;
    case 'impactStar':put('impactStar',headX+flip*230,face,3);break;
    // Screen effects (shake, vignette) belong to the camera and the overlay.
   }
  }
 }

 private drawObject(ctx:CanvasRenderingContext2D,p:any) {
  const comicId=this.comicItems.get(String(p.id)),comic=Legacy.StickComicProps;
  if(!comicId||!comic?.ids?.includes(comicId)){Legacy.StickPickup.object(ctx,p);return;}
  // The caller's origin is the left end of the grip span; items sit at its centre.
  // Resting on a table, the drawing stands on the 354-unit top and rises into the hand.
  // Small things are drawn larger, or the fist that holds them would hide them.
  const meta=comic.meta(comicId),[x0,y0,w,h]=meta.box??[-40,-40,80,80],[gripX,grip]=meta.grip??[0,0];
  const s=Math.max(1.2,Math.min(2.6,180/Math.max(w,h)));
  const resting=1-Math.max(0,Math.min(1,(-430-p.center[1])/60)),drop=resting*(76-s*(y0+h-grip));
  comic.draw(ctx,comicId,{x:p.half+(gripX-x0-w/2)*s,y:drop,s,anchor:'grip',rot:0,shade:.18,lw:4,shadow:false});
 }

 dispose() {
  this.texture.dispose();
  for(const mesh of [this.plane,this.apron,...this.shadows]){(mesh.material as THREE.Material).dispose();mesh.geometry.dispose();}
 }
}

/** Comic drawings are held at their own grip, so both hands belong near the centre. */
export function gripProps(props:Array<Record<string,unknown>>=[]) {
 return props.map(prop=>prop.half==null&&Legacy.StickComicProps.ids.includes(resolveComicItem(prop))?{...prop,half:14}:prop);
}

const COMIC_ALIASES:Record<string,string>={cable:'charger',charger:'charger',kablo:'charger',phone:'phone',telefon:'phone',paper:'paper',medal:'medal',letter:'letter',parcel:'briefcase',spacecraft:'briefcase',rocket:'briefcase',cup:'cup',book:'book',newspaper:'newspaper'};
function resolveComicItem(prop:Record<string,unknown>):string {
 const raw=prop.comicItem??prop.prop??prop.type??prop.kind??prop.item;
 // An authored drawing wins over a guess from the prop's name.
 if(typeof prop.comicItem==='string')return COMIC_ALIASES[prop.comicItem.toLocaleLowerCase('tr-TR')]??prop.comicItem;
 const id=typeof prop.id==='string'?prop.id.toLocaleLowerCase('tr-TR'):'';
 if(id.includes('cable')||id.includes('kablo'))return 'charger';
 if(id.includes('phone')||id.includes('telefon'))return 'phone';
 if(typeof raw!=='string')return '';
 return COMIC_ALIASES[raw.toLocaleLowerCase('tr-TR')]??raw;
}
