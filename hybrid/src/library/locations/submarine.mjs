import {METAL, floor, location, tiles} from './kit.mjs';
import {rep} from '../../bridge/paint.ts';

function valve({cylinder, rod, ball}, x, y, z) {
  cylinder(METAL, x, y, z, .09, .09, .07);
  rod('#d4543a', [x - .18, y, z + .05], [x + .18, y, z + .05], .028);
  rod('#d4543a', [x, y - .18, z + .05], [x, y + .18, z + .05], .028);
  ball('#d4543a', x, y, z + .06, .055, .055, .055);
}

export default location('submarine', (d) => {
  const {box, ball, cylinder, rod} = d;
  const plate = tiles('#7a8a80', '#4a5a52', 8);
  floor(d, '#5a6a60', rep(tiles('#627268', '#3a4840', 10), 3, 4), 0, 10, 14);
  box('#6a7a70', 0, 2.25, -2.7, 5.4, 4.5, .16, rep(plate, 3, 3)).castShadow = false;
  box('#6a7a70', -2.65, 2.25, .05, .16, 4.5, 5.6, rep(plate, 3, 3)).castShadow = false;
  box('#6a7a70', 2.65, 2.25, .05, .16, 4.5, 5.6, rep(plate, 3, 3)).castShadow = false;
  box('#4e5e56', 0, 4.2, 0, 5.5, .18, 5.7).castShadow = false;
  box('#8a9a90', 0, 4.02, 0, 4.8, .08, 5).castShadow = false;

  for (const [color, z, r, h, sides] of [
    ['#8a9a88', -2.56, .78, .14, 24],
    ['#1a3040', -2.47, .6, .07, 24],
    ['#5ec0e0', -2.42, .52, .04, 24],
    ['#d8f0f8', -2.39, .12, .02, 12],
  ]) {
    const port = cylinder(color, color === '#d8f0f8' ? -.14 : 0, 2.4, z, r, r, h, sides);
    port.rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    ball(METAL, Math.cos(a) * .7, 2.4 + Math.sin(a) * .7, -2.4, .045, .045, .045);
  }

  rod('#c4b060', [-2.4, 3.45, -2.3], [-2.4, 3.45, 1.7], .08);
  rod('#c47850', [2.4, 3.2, -2.3], [2.4, 3.2, 1.7], .07);
  rod('#7aa0b0', [-2.4, 3.35, -2.35], [2.4, 3.35, -2.35], .06);
  valve(d, -1.55, 1.55, -2.52);
  valve(d, 1.55, 1.55, -2.52);
  valve(d, -2.45, 1.85, -.2);

  cylinder(METAL, 1.05, 2.45, -1.45, .09, .09, 2.5);
  cylinder('#8a9a88', 1.05, 3.65, -1.45, .24, .2, .18);
  box('#4a5a52', -1.6, .58, -2.25, 1.15, 1.16, .52);
  box('#d4543a', -1.6, 1.2, -1.96, .44, .14, .08);
  box('#4a5a52', 1.7, .42, -2.2, .95, .84, .58);
  cylinder('#d4b050', 1.7, .94, -2.2, .2, .22, .18);

  box('#d4543a', 0, 3.9, -1.15, .4, .14, .4);
  ball('#f0c14a', 0, 3.76, -1.15, .14, .09, .14);
  box('#3a4840', 0, .03, .05, 4.8, .04, 4.6).castShadow = false;
});
