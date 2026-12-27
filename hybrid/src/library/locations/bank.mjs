import {BACK, LINEN, METAL, WOOD, floor, location, pendant, room, tiles} from './kit.mjs';
import {rep} from '../../bridge/paint.ts';

export default location('bank', (d) => {
  const {box, ball, cylinder, rod} = d;
  room(d, '#d4c8b0', '#8a7a60', rep(tiles('#c8bca4', '#9a8c74', 8), 4, 5), '#e4d8c4');
  box('#c8b898', 0, 1.35, BACK + .04, 9.6, 2.7, .08);
  box('#8a7a60', 0, .22, BACK + .08, 9.6, .44, .1);

  const vaultX = -1.05;
  const vaultY = 1.85;
  for (const [color, z, r, h, sides] of [
    ['#5a6064', BACK + .2, 1.22, .2, 28],
    ['#8a9094', BACK + .32, 1.02, .1, 28],
    ['#3a4044', BACK + .4, .28, .07, 16],
  ]) {
    const disc = cylinder(color, vaultX, vaultY, z, r, r, h, sides);
    disc.rotation.x = Math.PI / 2;
  }
  rod(METAL, [vaultX, vaultY, BACK + .46], [vaultX + .48, vaultY, BACK + .46], .045);
  rod(METAL, [vaultX, vaultY, BACK + .46], [vaultX, vaultY + .48, BACK + .46], .045);
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    ball(METAL, vaultX + Math.cos(a) * .92, vaultY + Math.sin(a) * .92, BACK + .36, .065, .065, .04);
  }
  box('#4a5054', vaultX, .48, BACK + .22, 2.55, .96, .22);

  box(WOOD, .55, .58, -2.45, 3.1, 1.16, .72);
  box('#c4b090', .55, 1.2, -2.45, 3.25, .1, .84);
  box('#d8e8f0', .55, 1.62, -2.62, 2.9, .72, .06);
  box(LINEN, .55, 1.62, -2.58, .06, .72, .04);
  box('#8a7a60', -.4, 1.26, -2.1, .7, .08, .4);
  box('#3a4044', 1.35, 1.28, -2.12, .5, .06, .32);

  for (const x of [-1.5, -.4, .7]) {
    cylinder(METAL, x, .45, -.35, .05, .06, .9);
    ball('#c4a050', x, .92, -.35, .08, .08, .08);
  }
  rod('#8a3a38', [-1.5, .78, -.35], [-.4, .78, -.35], .025);
  rod('#8a3a38', [-.4, .78, -.35], [.7, .78, -.35], .025);

  box('#c4a050', 2.55, .75, -3.1, .72, 1.5, .42);
  box('#8a7a40', 2.55, 1.55, -3.1, .8, .1, .48);
  pendant(d, .2, 3.5, -1.2, 1.15, '#8a7a60');
  box('#e8dcc4', .1, .015, -.15, 3.6, .02, 2.4).castShadow = false;
});
