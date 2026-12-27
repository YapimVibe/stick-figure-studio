import {location, floor, plant, skyline} from './kit.mjs';
import {cobbleHD, facadeHD, rep} from '../../bridge/paint.ts';

export default location('city-street', (d) => {
  const {box, cylinder, rod} = d;
  skyline(d, 'street');
  floor(d, '#bba898', rep(cobbleHD(), 5, 6), 2, 25, 30);
  box('#c4b09a', 0, .06, -3.16, 16, .12, 2.7);
  box('#978575', 0, .047, -1.79, 16, .12, .14);
  const buildings = [
    [-4.1, -4, 3.65, 5.8, '#bd9178', '#777d70'],
    [-.65, -4.35, 3.1, 6.3, '#d4ad83', '#778276'],
    [2.87, -4.1, 3.9, 5.5, '#c09b83', '#768581'],
    [6.45, -4.75, 3.2, 6.7, '#a7887b', '#767878'],
  ];
  for (const [i, [x, z, w, h, wall, shutter]] of buildings.entries()) {
    const face = facadeHD('loc-street-' + i, w, h, {wall, shutter, door:true});
    box('#ffffff', x, h / 2, z, w, h, .48, face).castShadow = false;
    box('#9f705d', x, h, z, w + .17, .19, .67);
    box('#c6a58d', x, h * .5, z + .25, w, .075, .10);
  }
  for (const x of [-2.34, 3.25]) {
    rod('#575651', [x,.13,-2.3], [x,3.45,-2.3], .046);
    rod('#575651', [x,3.45,-2.3], [x + .32,3.61,-2.3], .037);
    cylinder('#78675a', x + .32, 3.53, -2.3, .18, .24, .13, 8);
    cylinder('#e6cc9b', x + .32, 3.42, -2.3, .17, .14, .17, 8);
  }
  plant(d, -1.54, .12, -2.8, .95);
  plant(d, 2.34, .12, -2.54, .91);
}, {outdoors:true});
