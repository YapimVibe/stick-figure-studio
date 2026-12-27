import {LINEN, METAL, WOOD, floor, location, tiles} from './kit.mjs';
import {rep, water} from '../../bridge/paint.ts';

function block({box, cylinder}, x, z) {
  box('#d8c4a4', x, .11, z, .7, .22, .78);
  box('#c4ae8a', x, .34, z - .04, .6, .26, .62);
  box('#efe4cf', x, .5, z + .06, .56, .07, .54);
  cylinder(METAL, x, .62, z - .24, .035, .035, .24);
  box('#3d6a7a', x, .76, z - .24, .2, .14, .05);
}

function lounger({box, rod}, x, z) {
  box(WOOD, x, .18, z, .7, .08, 1.7);
  box('#e0a45c', x, .3, z + .1, .64, .09, 1.28);
  box('#c9844e', x, .52, z - .68, .64, .46, .1);
  for (const side of [-1, 1]) {
    rod(WOOD, [x + side * .28, .02, z + .68], [x + side * .28, .24, z + .68], .03);
    rod(WOOD, [x + side * .28, .02, z - .68], [x + side * .28, .24, z - .68], .03);
  }
}

export default location('swimming-pool', (d) => {
  const {box, ball, cylinder, rod} = d;
  const tile = tiles('#c9d6d4', '#8aa0a0', 10);
  floor(d, '#d7e4e2', rep(tile, 5, 6), .6, 18, 24);
  box('#e8f0ee', 0, 3.5, -6.4, 14, 7, .22, rep(tile, 6, 4)).castShadow = false;
  for (const side of [-1, 1]) {
    box('#e8f0ee', side * 6.2, 3.5, .2, .22, 7, 12, rep(tile, 5, 4)).castShadow = false;
    box('#7aa0b0', side * 6.02, .16, .2, .1, .32, 12);
  }
  box('#9ec4d4', 0, 5.15, -1.4, 12.4, .18, 10).castShadow = false;
  box('#6f93a4', 0, 4.95, -6.2, 12.4, .28, .2);

  const waterMap = rep(water(), 3.4, 2.6);
  box('#2f7eb8', 0, -.38, -3.7, 8.6, .5, 5.4, waterMap).castShadow = false;
  box('#4aa0d8', 0, -.08, -3.7, 8.4, .05, 5.2, waterMap).castShadow = false;
  box('#3a92cc', 0, .72, -6.22, 8.5, 1.55, .08, waterMap).castShadow = false;
  box('#dfe8e4', 0, .05, -.92, 8.8, .1, .32);
  box('#8eb8c8', 0, -.18, -.78, 8.6, .36, .12);
  box('#c5d4d0', 0, -.02, -6.35, 8.6, .18, .24);

  for (const x of [-2.15, -.72, .72, 2.15]) block(d, x, -.55);
  for (let lane = 0; lane < 3; lane++) {
    const x = -1.45 + lane * 1.45;
    rod('#efe8d8', [x, .04, -1.05], [x, .04, -6.15], .035);
    for (let i = 0; i < 16; i++) {
      const z = -1.2 - i * .3;
      ball(i % 2 ? '#d4544a' : '#f4f0e4', x, .05, z, .09, .09, .09);
    }
  }

  lounger(d, 2.75, -.55); // beside the cast, not in front of their feet
  box('#c9b48a', -2.05, .24, .7, .72, .48, .72);
  cylinder('#7aa8b8', -2.05, .54, .7, .2, .22, .16);
  cylinder(METAL, -2.55, 1.2, -.15, .055, .065, 2.4);
  box('#e8dcc4', -2.55, 2.38, -.15, .62, .09, .62);
  box('#d4544a', -2.55, 2.54, -.15, .2, .24, .2);

  for (const x of [-3.3, 0, 3.3]) {
    box('#9ec8dc', x, 3.2, -6.22, 2.3, 1.8, .08);
    box('#e8f4f8', x, 3.2, -6.16, 2.1, 1.6, .03);
    box(LINEN, x, 3.2, -6.13, .06, 1.6, .04);
    box(LINEN, x, 3.2, -6.13, 2.1, .06, .04);
  }
  box('#f0c14a', 0, 1.7, -6.2, 1.55, .78, .06);
  box('#2f6a7a', 0, 1.7, -6.16, 1.35, .58, .03);
});
