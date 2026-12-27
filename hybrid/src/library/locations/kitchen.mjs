import {BACK, LINEN, METAL, cabinet, location, pendant, plant, room, rug, tiles, windowView} from './kit.mjs';
import {rep} from '../../bridge/paint.ts';

export default location('kitchen', (d) => {
  const {box, cylinder, rod} = d;
  room(d, '#d9bf9e', '#a59478', rep(tiles('#c7b7a1', '#a39686'), 4, 5), '#e9dfd2');
  box('#ffffff', 0, 1.46, BACK + .024, 6.5, 1.13, .047, rep(tiles('#d9ccb4', '#b4a998'), 5, 1));
  const z = -3.13;
  for (const x of [-2.62, -1.7, -.78, .14, 1.06]) cabinet(d, x, z, .918, .92, .69, '#809083', LINEN);
  windowView(d, -.75, 2.36, 1.37, 1.42);
  for (const x of [.52, 1.24, -2.35]) cabinet(d, x, -3.33, .7, .85, .35, '#9b9a7f', '#ac9c80', 1.96);
  cabinet(d, 2.1, -3.08, .98, 2, .79, '#b4a998', '#c9bcaa');
  box('#c3b7a2', 2.1, 1.42, -2.64, .91, .76, .055);
  box(METAL, 1.77, 1.23, -2.595, .046, .32, .048);
  box(METAL, 1.77, .60, -2.595, .046, .22, .048);
  box('#6f6860', -2.13, .971, z, .73, .045, .55);
  for (const x of [-2.34, -1.92]) for (const depth of [-.14, .12]) {
    cylinder('#484743', x, 1.002, z + depth, .103, .107, .021);
  }
  box('#857b6a', -.76, .962, z, .56, .028, .47);
  box('#605e56', -.76, .978, z, .45, .012, .32);
  rod(METAL, [-.76, .98, z - .22], [-.76, 1.23, z - .22], .024);
  rod(METAL, [-.76, 1.23, z - .22], [-.76, 1.23, z - .05], .024);
  for (let i = 0; i < 3; i++) {
    cylinder(['#a7826b', '#b99869', '#8c8974'][i], .40 + i * .25, 1.07 + i * .028, -3.14, .096, .106, .23 + i * .056);
    cylinder('#c6ae8d', .40 + i * .25, 1.19 + i * .056, -3.14, .1, .1, .035);
  }
  pendant(d, .72, 3.36, -1.54, 1.14, '#94745a');
  rug(d, -.53, -1.55, 2.99, .54, '#a49c82', '#bbab90');
  cabinet(d, -2.66, -.43, .95, .89, 1.42, '#8d9279', '#c7ad8a');
  plant(d, -2.38, .95, -.79, .57);
});
