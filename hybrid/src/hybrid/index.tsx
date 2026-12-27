import React,{useMemo,useEffect} from 'react';
import * as THREE from 'three';
import {Composition,AbsoluteFill,registerRoot,useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {EffectComposer} from '@react-three/postprocessing';
import {BlendFunction,BloomEffect} from 'postprocessing';
import {ToneMappingEffect,ToneMappingMode} from 'postprocessing';
import Legacy from '../generated/legacy.mjs';
import {defaultScene,LIGHTING_PRESETS} from './scene-config.mjs';
import {StageLayer,gripProps} from './StageLayer';
import {buildLocation} from './locations';
import {CAMERA_FOV,createCameraDirector,positionStageCamera} from './camera.mjs';
import {InkPass,noInkFallback,NOINK} from '../bridge/ink';
import {LensBlur} from '../bridge/lensblur';
import {GradeEffect,GRADES,GRADE_STRENGTH,gradeFor} from '../bridge/grade';
import {stagePlan} from './staging.mjs';
import {applyLocationLighting} from './lighting.mjs';

export type SceneProps=typeof defaultScene & {
  captions?:{start:number;end:number;text:string;speaker?:string;words?:{text:string;start:number;end:number}[]}[];
  audioFile?:string|null;
  locationCues?:{at:number;location:string}[];
  lightingCues?:{at:number;preset:string}[];
  fxCues?:{at:number;type:string;actor?:number;duration?:number;strength?:number;color?:string;x?:number;y?:number;scale?:number;seed?:number}[];
  captionStyle?:{fontFamily?:string;fontSize?:number;color?:string;highlightColor?:string;speakerColors?:Record<string,string>;position?:'top'|'bottom'};
};
function compile(props:SceneProps){
  const plan={...props.plan,props:gripProps(props.plan.props as any)} as typeof props.plan;
  // Compiled episodes are staged already. Moving the cast again would pull
  // tables and hand-overs out of reach.
  if((props as any).metadata?.format?.startsWith?.('bolum'))return Legacy.StickScene.compile(plan);
  return Legacy.StickScene.compile(stagePlan(plan,{warn:true}));
}

export function resolveTimedCue<T extends {at:number}>(cues:T[]|undefined,t:number):T|undefined{
  let selected:T|undefined;
  for(const cue of cues??[]) if(Number.isFinite(cue.at)&&cue.at<=t&&(!selected||cue.at>=selected.at)) selected=cue;
  return selected;
}
function tablesForScene(plan:SceneProps['plan']):Record<string,number>{
  const used=new Set<string>();
  const visit=(command:any)=>{if(!command||typeof command!=='object')return;if(typeof command.table==='string')used.add(command.table);for(const nested of command.parallel??[])visit(nested);};
  for(const command of plan.actions??[])visit(command);
  for(const prop of plan.props??[]) if(typeof prop.table==='string') used.add(prop.table);
  return Object.fromEntries(Object.entries(plan.tables??{}).filter(([key])=>used.has(key)));
}

const Inner=({plan,props}:{plan:ReturnType<typeof compile>;props:SceneProps})=>{
  const frame=useCurrentFrame(),t=frame/30,{camera,scene}=useThree();
  const layer=useMemo(()=>new StageLayer(plan,(props.plan.props??[]) as Array<Record<string,unknown>>,{fxCues:resolveFxCues(props.fxCues,plan)}),[plan,props.plan.props,props.fxCues]);
  const director=useMemo(()=>{
    const shakes=resolveFxCues(props.fxCues,plan).filter(c=>c.type==='shake').map(c=>({at:c.at,duration:c.duration??.5,strength:c.strength??.8}));
    return createCameraDirector(plan,{...props,impacts:[...(props.impacts??[]),...shakes]},{wardrobe:Legacy.StickWardrobe,measure:(who:number[],at:number)=>layer.measure(who,at)});
  },[plan,layer,props.shots,props.impacts,props.fxCues,props.camera]);
  const cueLocations=useMemo(()=>[...(props.locationCues??[])].sort((a,b)=>a.at-b.at),[props.locationCues]);
  const cueLighting=useMemo(()=>[...(props.lightingCues??[])].sort((a,b)=>a.at-b.at),[props.lightingCues]);
  const tables=useMemo(()=>tablesForScene(props.plan),[props.plan]);
  const locations=useMemo(()=>{
    const ids=[props.location,...cueLocations.map(c=>c.location)];
    return new Map([...new Set(ids)].map(id=>[id,buildLocation(id,tables)]));
  },[props.location,cueLocations,tables]);
  const activeLocation=resolveTimedCue(cueLocations,t)?.location??props.location;
  const location=locations.get(activeLocation)??locations.get(props.location)!;
  const room=location.group;
  const preset=resolveTimedCue(cueLighting,t)?.preset??props.lighting;
  const light=LIGHTING_PRESETS[preset as keyof typeof LIGHTING_PRESETS]??LIGHTING_PRESETS.day;
  const fx=useMemo(()=>({
    ink:new InkPass(scene,camera as THREE.PerspectiveCamera),
    lens:new LensBlur({maxCoC:18,nearScale:1.15}),
    tone:new ToneMappingEffect({mode:ToneMappingMode.NEUTRAL}),
    grade:new GradeEffect(GRADES[light.grade]??GRADES.day,GRADE_STRENGTH[light.grade]??1),
    bloom:new BloomEffect({blendFunction:BlendFunction.ADD,intensity:.32,luminanceThreshold:1.05,luminanceSmoothing:.18,mipmapBlur:true,levels:5,radius:.55})
  }),[scene,camera]);
  useEffect(()=>()=>{fx.ink.dispose();layer.dispose();},[fx,layer]);
  const state=layer.update(t,director.hidden(t));
  location.update?.(t);
  gradeFor(fx.grade,light.grade);
  layer.setLighting(preset);
  applyLocationLighting(room,light,preset);
  scene.background=new THREE.Color(light.background);
  const p=director(t,state);const cam=camera as THREE.PerspectiveCamera;
  fx.lens.focus=positionStageCamera(cam,p,t,new THREE.Vector3());cam.layers.enable(NOINK);fx.lens.cInf=props.camera==='flat'?0:6;noInkFallback(room);
  return <><primitive object={room} dispose={null}/><primitive object={layer.root} dispose={null}/><EffectComposer multisampling={0}><primitive object={fx.ink} dispose={null}/><primitive object={fx.lens.pre} dispose={null}/><primitive object={fx.lens.main} dispose={null}/><primitive object={fx.bloom} dispose={null}/><primitive object={fx.tone} dispose={null}/><primitive object={fx.grade} dispose={null}/></EffectComposer></>;
};

const HybridDelivery=(props:SceneProps)=>{
  const plan=useMemo(()=>compile(props),[props.plan]);const f=useCurrentFrame(),t=f/30;const p=plan.sample(t).props[0];let label='';const caption=props.captions?.find(c=>t>=c.start&&t<c.end);
  if(props.showCues){if(t<1.8)label='YAKLAŞMA';else if(t<3.4)label='NESNEYİ AL';else if(t<6.5)label='İNCELE VE TAŞI';else if(t<9.0)label=p?.holders?.length>1?'İKİ EL AYNI ANDA TEMASTA':'NESNEYİ TESLİM ET';else if(t<13.5)label='NESNE ALICIDA';else label='MASAYA BIRAK';}
  const captionSize=props.resolution==='1080p'?84:60;
  const words=caption?.words?.length?caption.words:caption?.text?.split(/\s+/u).map((word,i,all)=>({text:word,start:caption.start+(caption.end-caption.start)*i/all.length,end:caption.start+(caption.end-caption.start)*(i+1)/all.length}));
  const style=props.captionStyle??{}; const faceState=plan.sample(t).actors; const facesLow=faceState.some(a=>(a.pose?.hip?.[1]??0)>-850); const captionBottom=style.position==='top'?undefined:(facesLow?150:116);
  // One short page at a time: a whole sentence buries the actors' legs.
  const pages:NonNullable<typeof words>[]=[];
  for(const word of words??[]){const page=pages[pages.length-1];
   if(!page||page.length>=5||page.map(w=>w.text).join(' ').length+word.text.length>26||(/[.!?…]$/.test(page[page.length-1].text)&&page.length>1))pages.push([word]);else page.push(word);}
  const shown=pages.findLast(page=>t>=page[0].start)??pages[0];
  const captionContent=shown?.map((word,i)=><React.Fragment key={`${word.text}-${i}`}>{i?' ':''}<span style={{color:i===shown.findIndex(w=>t>=w.start&&t<w.end)?(style.highlightColor??'#ffd23a'):(style.speakerColors?.[caption.speaker??'']??style.color??'#fff9db')}}>{word.text}</span></React.Fragment>);
  const shot=props.shots?.slice().sort((a,b)=>resolveShotTime(a,plan)-resolveShotTime(b,plan)).findLast(s=>t>=resolveShotTime(s,plan));
  const transition=shot?.transition; const td=Math.max(.1,shot?.duration??.5); const tu=Math.max(0,Math.min(1,(t-resolveShotTime(shot,plan))/td));
  const overlay=transition==='iris'&&tu<1?<div style={{position:'absolute',inset:0,background:'#17131b',maskImage:`radial-gradient(circle at 50% 44%,transparent ${tu*100}%,#000 ${tu*100+.4}%)`,pointerEvents:'none'}}/>:transition==='smash'&&tu<.3?<div style={{position:'absolute',inset:0,background:`rgba(255,247,213,${(1-tu/.3)*.7})`,pointerEvents:'none'}}/>:null;
  const vignette=resolveFxCues(props.fxCues,plan).filter(c=>c.type==='vignette').reduce((amount,c)=>{const u=(t-c.at)/Math.max(.1,c.duration??1);return u<0||u>1?amount:Math.max(amount,Math.min(1,u/.15,(1-u)/.15)*(c.strength??.7));},0);
  return <AbsoluteFill><ThreeCanvas width={props.resolution==='1080p'?1080:720} height={props.resolution==='1080p'?1920:1280} shadows gl={{antialias:false,stencil:false,powerPreference:'high-performance',toneMappingExposure:1}} camera={{fov:CAMERA_FOV,near:.12,far:90}}><Inner plan={plan} props={props}/></ThreeCanvas>{vignette>0&&<div style={{position:'absolute',inset:0,background:`radial-gradient(circle at 50% 45%,transparent 32%,rgba(8,4,12,${vignette}) 78%)`,pointerEvents:'none'}}/>}{overlay}{(!props.showCues&&caption)&&<div style={{position:'absolute',...(style.position==='top'?{top:116}:{bottom:captionBottom}),left:48,right:48,textAlign:'center',fontSize:style.fontSize??captionSize,fontFamily:style.fontFamily??'Arial',fontWeight:900,lineHeight:1.05,textWrap:'balance',overflowWrap:'anywhere',color:style.color??'#fff9db',WebkitTextStroke:'2px #352c30',textShadow:'0 3px 0 #352c30, 0 0 8px #352c30',padding:0,pointerEvents:'none'}}>{captionContent}</div>}{props.showTitle&&<><div style={{position:'absolute',top:64,left:35,padding:'8px 14px',background:'#d5a651',color:'#2b2528',fontFamily:'Arial',fontWeight:900,fontSize:18,borderRadius:5,border:'2px solid #342d2b'}}>STICK FIGURE STUDIO · 3D HİBRİT</div><div style={{position:'absolute',bottom:152,left:40,right:40,textAlign:'center',fontSize:31,fontFamily:'Arial',fontWeight:700,color:'#fff9db',textShadow:'0 2px 4px #292124',padding:14,borderRadius:12,background:'#352c30d9'}}>{label}</div></>}</AbsoluteFill>;
};
function resolveShotTime(shot:any,plan:any){if(!shot)return Infinity;return typeof shot.at==='string'?plan.cues[shot.at]??0:Number.isFinite(shot.at)?shot.at:0;}
function resolveFxCues(cues:any[]|undefined,plan:any){return (cues??[]).map(c=>({...c,at:typeof c.at==='string'?plan.cues[c.at]:c.at})).filter(c=>Number.isFinite(c.at));}
registerRoot(()=> <Composition id="HybridDelivery" component={HybridDelivery} width={720} height={1280} fps={30} durationInFrames={480} defaultProps={defaultScene} calculateMetadata={({props})=>({durationInFrames:compile(props).frames,width:props.resolution==='1080p'?1080:720,height:props.resolution==='1080p'?1920:1280})}/>);
