import {BACK, LINEN, METAL, WOOD, books, cabinet, location, pendant, plant, room, rug, tiles, windowView} from './kit.mjs';
import {rep} from '../../bridge/paint.ts';

export default location('office', (d) => {
  const {box, cylinder, rod} = d;
  room(d, '#bdc0b3', '#8e9a90', rep(tiles('#a9a698', '#989589', 12), 4, 4));
  windowView(d, .21, 2.69, 3.1, 1.73, 'city');
  for (let i = 0; i < 6; i++) box('#b5b09e', .2, 3.45 - i * .112, BACK + .277, 3.22, .084, .09);
  const z = -2.72;
  cabinet(d, -1.21, z, .51, .75, .65, '#8c8a7c');
  cabinet(d, 1.07, z, .51, .75, .65, '#8c8a7c');
  box('#a48d71', -.07, .79, z, 2.99, .071, .77);
  box(WOOD, -.07, .69, z - .34, 2.31, .15, .06);
  box(METAL, -.63, .853, z, .31, .045, .25);
  box(METAL, -.63, .982, z - .04, .069, .23, .065);
  box('#626663', -.63, 1.17, z, .73, .44, .094);
  box('#8c9c99', -.63, 1.17, z + .05, .65, .354, .015);
  box('#777874', -.61, .843, z + .276, .51, .03, .17);
  box(LINEN, .59, .845, z + .14, .27, .022, .32).rotation.y = -.14;
  books(d, .80, .83, z - .19, 4);
  cylinder(METAL, .23, .225, -2.05, .045, .045, .43);
  cylinder('#74786e', .23, .45, -2.05, .276, .25, .102);
  box('#798478', .23, .74, -1.85, .52, .47, .099);
  rod(METAL, [.23, .45, -2.1], [.23, .55, -1.85], .04);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    rod(METAL, [.23, .07, -2.05], [.23 + .26 * Math.cos(a), .05, -2.05 + .26 * Math.sin(a)], .038);
  }
  for (let i = 0; i < 4; i++) cabinet(d, 2.39, -3.03, .68, .4, .69, '#8f9a91', '#9ca69a', i * .411);
  plant(d, 2.42, 1.65, -2.98, .74);
  plant(d, -2.53, 0, -.71, 1.51);
  rug(d, -.13, -.38, 3.26, 2.87, '#9a9e96', '#ada99a');
  pendant(d, .3, 3.42, -1.05, 1.1, '#8d8980');
});
