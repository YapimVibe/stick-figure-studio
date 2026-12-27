import {METAL, floor, location, tiles} from './kit.mjs';
import {rep} from '../../bridge/paint.ts';

export default location('elevator', (d) => {
  const {box, ball, cylinder} = d;
  const steel = tiles('#8a9094', '#5c6266', 6);
  floor(d, '#6a7074', rep(tiles('#7a8084', '#4e5458', 8), 3, 3), 0, 8, 10);
  // The side walls stand outside the widest two-actor gag.
  box('#9aa0a4', 0, 2.2, -1.85, 6.2, 4.4, .12, rep(steel, 3, 3)).castShadow = false;
  box('#9aa0a4', -3.1, 2.2, .1, .12, 4.4, 4.1, rep(steel, 2, 3)).castShadow = false;
  box('#9aa0a4', 3.1, 2.2, .1, .12, 4.4, 4.1, rep(steel, 2, 3)).castShadow = false;
  box('#7a8084', 0, 4.35, .05, 6.3, .12, 4.2).castShadow = false;
  box('#efe4c4', 0, 4.24, -.2, 1.5, .06, .55);

  box('#4a5258', -.78, 1.9, -1.76, 1.48, 3.6, .08);
  box('#4a5258', .78, 1.9, -1.76, 1.48, 3.6, .08);
  box('#e0c45a', 0, 1.9, -1.7, .07, 3.6, .04);
  box('#c8b070', -.78, .22, -1.7, 1.4, .18, .04);
  box('#c8b070', .78, .22, -1.7, 1.4, .18, .04);
  box('#3a4044', 0, 3.82, -1.7, 1.2, .32, .06);
  box('#7ec8a0', 0, 3.82, -1.66, .78, .18, .03);

  box('#4a5054', 1.55, 1.7, -1.72, .42, 1.7, .08);
  for (let i = 0; i < 6; i++) {
    const y = 1.15 + (i % 3) * .38;
    const x = 1.46 + Math.floor(i / 3) * .18;
    cylinder('#d8c070', x, y, -1.66, .065, .065, .04);
    ball('#efe4c4', x, y, -1.63, .04, .04, .02);
  }
  box('#3a4044', 1.55, 2.62, -1.66, .28, .16, .03);
  box('#7ec8a0', 1.55, 2.62, -1.63, .2, .1, .02);

  box(METAL, -2.98, 1.08, .05, .06, .06, 2.8);
  box(METAL, 2.98, 1.08, .05, .06, .06, 2.8);
  box('#8a9094', 0, .03, .05, 5.8, .04, 3.5).castShadow = false;
  box('#4a5054', 0, .08, -1.68, 6.0, .16, .12);
});
