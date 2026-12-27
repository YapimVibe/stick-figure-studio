import {location, floor} from './kit.mjs';
import {rep, stoneHD} from '../../bridge/paint.ts';

export default location('cave', (d) => {
  const {T, group, box, rock, ball, rod} = d;
  floor(d,'#a38b71',rep(stoneHD('loc-cave-floor'),4,5),2,25,30);
  box('#534746',0,6,-4.8,22,12,.5,rep(stoneHD('loc-cave-wall'),3,2)).castShadow=false;
  for (const [i,[x,y,w,h]] of [[-5,4,1.3,6.5],[-3.1,4.7,1.6,4.8],[-.8,5.2,1.5,4.5],[.8,5.9,1.6,5.16],[3.4,4.63,1.55,5],[5.1,3.82,1.05,5.2]].entries()) {
    const stratum=rock(['#635356','#796457','#6e5a53'][i%3],x,y,-4.19,w,h,.85);
    stratum.rotation.z=(i%2 ? .21 : -.35);
  }
  for (const [i,x] of [-4.5,-2.8,-1.9,.9,2.13,3.4,4.7].entries()) {
    const w=.32+(i%3)*.19;
    const stone=rock(['#857367','#675b54','#9b816a'][i%3],x,.1+(i%3)*.08,-2.8-(i%2)*.39,w,w*.67,.53);
    stone.rotation.set(.37, i*.93, .18);
  }
  const x=-.87,z=-2.24;
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    rock('#70625b',x+.30*Math.cos(a),.10,z+.25*Math.sin(a),.13,.11,.13);
  }
  rod('#563d32',[x-.24,.075,z-.13],[x+.25,.19,z+.12],.049);
  rod('#614437',[x-.27,.09,z+.13],[x+.21,.18,z-.15],.055);
  ball('#e98846',x,.22,z,.18,.23,.15);
  ball('#f8c273',x+.03,.20,z+.034,.10,.16,.10);
  const ember=new T.PointLight('#ff9d58',8,4,2);
  ember.position.set(x,.35,z);
  group.add(ember);
},{dark:true});
