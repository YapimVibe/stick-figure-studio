import {location, floor, skyline} from './kit.mjs';
import {grassHD, rep, stone} from '../../bridge/paint.ts';

export default location('park', (d) => {
  const {box, ball, rock, cylinder, rod} = d;
  skyline(d);
  floor(d, '#9ca96d', rep(grassHD(), 5, 7), 1, 25, 30);
  const gravel = rep(stone('loc-park-path', ['#c1a682','#cbb498','#bda180','#c5ad8b']), 4, 2);
  box('#f6e1ba', 0, .007, .76, 19, .014, 2.95, gravel).castShadow = false;
  for (const [x, z, size] of [[-3.6,-3.4,1.12],[-1.7,-6.6,1.13],[.2,-7.4,1.04],[1.5,-3.4,.93],[4.6,-4.5,1.23]]) {
    cylinder('#947457',x,1.17*size,z,.09*size,.17*size,2.36*size,10);
    rod('#927357',[x,1.44*size,z],[x-.52*size,2.51*size,z],.077*size);
    for (let i=0;i<5;i++) {
      const angle = i * 2.399;
      ball(['#81975b','#70884f','#9ca569'][i%3],x+Math.cos(angle)*.59*size,(2.81+(i%3)*.22)*size,z+Math.sin(angle)*.43*size,.78*size,.69*size,.72*size);
    }
  }
  for(const [i,x] of [-4.5,-3.0,-.75,2.7,3.75,5.1].entries()) {
    ball(i%2?'#829265':'#91a075',x,.37,-4.87+(i%3)*.55,.81,.56,.48);
    rock('#9a947d',x,.11,-1.48-(i%3)*.23,.29,.17,.22);
  }
  const x = .58, z = -2.07;
  for (let i=0;i<3;i++) {
    box('#b78c61',x,.52,z+i*.135,1.36,.065,.109);
    box('#b78c61',x,.64+i*.115,z-.075,1.36,.085,.055);
  }
  for (const side of [-1,1]) {
    const end = x+side*.54;
    rod('#6a6254',[end,.02,z+.25],[end,.53,z+.22],.031);
    rod('#6a6254',[end,.02,z-.09],[end,.92,z-.09],.033);
  }
}, {outdoors:true});
