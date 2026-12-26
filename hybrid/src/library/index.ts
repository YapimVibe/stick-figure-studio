/** Shared animation studio assets. Check catalog.json BEFORE making a new asset. */
import * as THREE from 'three';
import {HanoiWorld, actorTex, ratTex, Card, outfits, signTex, mesh, box, rod} from '../hanoi/World';
import {World as BridgeWorld, loadKit} from '../bridge/world';
export {Pen,bodyFront,bodySide,swingKid,soldier,townsfolk,OFFICER,KID,PARENT,fxSign,fxSplash,fxPuff,fxStars,fxCreak,fxRing,fxCloud,fxShadow,fxContact,fxNote,fxBurst,fxPlank,fxDrum} from '../bridge/toon';
export type {Outfit,Expr,FrontOpts,SideOpts,Prop} from '../bridge/toon';
export {Pool,Actor,Fx,swingAmp,swingAngle,stage} from '../bridge/cast';
export {facadeHD,roofHD,stoneHD,cobbleHD,planksHD,beamHD,grassHD,waterNear,waterFar,cloudHD,chainHD,ctex,rep} from '../bridge/paint';
export {Batch,Strand,boxGeo,house,buildTown,prop,kitClone,flagTex} from '../bridge/build';
export {camAt,dofAt,glide,bridgeState,deckY,marchPhase} from '../bridge/story';
export {InkPass,noInkFallback,NOINK} from '../bridge/ink';
export {LensBlur} from '../bridge/lensblur';
export {GradeEffect,gradeFor,GRADES} from '../bridge/grade';
export {HanoiWorld,actorTex,ratTex,Card,outfits,signTex,mesh,box,rod};
export type HanoiLocation='street'|'sewer'|'office'|'farm';
/** Create a location pack with the existing artistic assets, lights and reusable actor/rat slots. */
export function createHanoiLocation(location:HanoiLocation) {
  const world=new HanoiWorld();
  const sets=[world.street,world.sewer,world.office,world.farm];
  for(const s of sets){s.reset();s.g.visible=false;}
  const selected=world[location];selected.g.visible=true;
  return {root:world.root,group:selected.g,actors:selected.actors,rats:selected.rats,world};
}
/** The original bridge example scene is a proven reference-quality pack, not a universal room. */
export async function createBridgeLocation(){ const world=new BridgeWorld(await loadKit());return {root:world.root,world}; }
export type HanoiProp='coin-pile'|'street-coins'|'exchange-coins'|'tail-bundle'|'reward-poster'|'poster-cancel-cross'|'ledger'|'crates'|'coin-plate'|'sewer-water';
/** Clone a present scene prop into another location. Geometry/material are shared by design. */
export function cloneHanoiProp(w:HanoiWorld,id:HanoiProp):THREE.Object3D {const table:Record<HanoiProp,THREE.Object3D>={
'coin-pile':w.coinPile,'street-coins':w.streetCoins,'exchange-coins':w.coins,'tail-bundle':w.tailPile,'reward-poster':w.poster,'poster-cancel-cross':w.cross,'ledger':w.officeLedger,'crates':w.farmCrates,'coin-plate':w.plate,'sewer-water':w.water};const clone=table[id].clone(true);clone.visible=true;clone.position.set(0,0,0);return clone;}

export {createCourierWorkroom,createContactTable,createBookStack,createPottedPlant} from "../hybrid/room";
export {StageLayer} from "../hybrid/StageLayer";
