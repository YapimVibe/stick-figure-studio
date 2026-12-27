import {BACK, LINEN, METAL, WOOD, cabinet, location, plant, room, tiles, windowView} from './kit.mjs';
import {rep} from '../../bridge/paint.ts';

export default location('hospital', (d) => {
  const {box, ball, cylinder, rod} = d;
  room(d, '#d8e4dc', '#8aa090', rep(tiles('#d0dcd4', '#a8b8b0', 10), 4, 5), '#e4ece6');
  box('#c4d4cc', 0, 1.15, BACK + .04, 9.6, 2.3, .08);
  windowView(d, 2.45, 2.75, 1.45, 1.55);

  box(METAL, -.85, .3, -2.45, 1.85, .16, 2.35);
  box('#e8f0ea', -.85, .5, -2.45, 1.76, .24, 2.25);
  box('#c8d8d0', -.85, .66, -2.05, 1.72, .1, 1.45);
  box('#d8e8e0', -.85, .74, -3.28, 1.62, .2, .52);
  box(METAL, -.85, .9, -3.55, 1.85, .78, .08);
  for (const x of [-1.6, -.1]) {
    cylinder(METAL, x, .2, -1.4, .04, .04, .4);
    cylinder(METAL, x, .2, -3.45, .04, .04, .4);
  }

  rod(METAL, [-1.85, 0, -2.15], [-1.85, 2.05, -2.15], .03);
  cylinder('#d8e8f0', -1.85, 1.88, -2.15, .12, .14, .32);
  rod('#c8d8e0', [-1.85, 1.7, -2.15], [-1.25, 1.15, -2.05], .012);

  box('#4a5850', 1.35, 1.4, -3.15, .78, .55, .1);
  box('#7ec8a0', 1.35, 1.4, -3.09, .64, .42, .03);
  rod(METAL, [1.35, .4, -3.15], [1.35, 1.12, -3.15], .03);
  box(METAL, 1.35, .08, -3.15, .42, .08, .32);

  box('#e8f0ea', .15, 2.6, BACK + .12, 3.6, 1.9, .06);
  box('#c8d8d0', -1.55, 2.6, BACK + .18, .08, 1.9, .08);
  box('#c8d8d0', 1.85, 2.6, BACK + .18, .08, 1.9, .08);
  for (let i = 0; i < 9; i++) {
    box('#d8e8e0', -1.4 + i * .4, 2.6, BACK + .2, .06, 1.8, .04);
  }

  cabinet(d, 2.5, -3.05, .9, 1.1, .5, '#c8d4cc', LINEN);
  plant(d, 2.5, 1.14, -3.0, .55);
  box(WOOD, 2.35, .28, -.85, .55, .56, .55);
  ball('#e8f0ea', 2.35, .62, -.85, .16, .1, .16);
  cylinder('#d0dcd4', 0, 3.55, -1.3, .42, .42, .08);
  box('#f4f8f4', 0, 3.48, -1.3, .74, .04, .74);
});
