import {location, floor, plant, skyline} from './kit.mjs';
import {cobbleHD, stoneHD, rep} from '../../bridge/paint.ts';

export default location('ancient-rome', d=>{
  const {box,cylinder}=d;
  skyline(d,'rome');
  floor(d,'#c1ab8b',rep(cobbleHD(),5,6),2,25,30);
  const marble=rep(stoneHD('loc-rome-limestone'),2.4,1.8);
  const z=-3.5;
  box('#bb9b7c',0,.12,z,12,.24,1.4,marble);
  box('#e0c7a3',0,.25,z-.24,12,.08,1.1,marble);
  box('#d5b78f',0,5.85,z,12,1.02,.78,marble);
  box('#e1c4a2',0,5.31,z,12,.18,.98);
  for(const x of [-4.55,-2.48,1.43,3.72,5.91]) {
    box('#d3b896',x,.38,z,.78,.15,.81);
    cylinder('#d8c09d',x,2.14,z,.28,.37,3.41,16);
    cylinder('#e0c5a0',x,3.80,z,.39,.31,.18,16);
    box('#c2a385',x,3.97,z,.81,.27,.77,marble);
  }
  for(const [center, radius] of [[-.525,1.95],[2.575,1.15],[-3.515,1.04]]) {
    for(let i=0;i<11;i++){
      const a=(i+.5)*Math.PI/11;
      const segment=box(i%3 ? '#caaa87' : '#e0c5a0',center+radius*Math.cos(a),
        3.85+(1.42/radius)*radius*Math.sin(a),z,.46,.39,.66,marble);
      segment.rotation.z=a-Math.PI/2;
    }
  }
  for(const x of [-2.9,-1.26,.26,2.75,4.54]) plant(d,x,.29,-3.14,.78);
},{outdoors:true});
