import {BACK, LINEN, METAL, WOOD, cabinet, floor, location, pendant, plant, tiles} from './kit.mjs';
import {rep} from '../../bridge/paint.ts';

function crate({box}, x, y, z, color) {
  box(WOOD, x, y, z, .58, .34, .44);
  box(color, x, y + .22, z, .5, .14, .38);
}

function fruit({ball}, x, y, z, color) {
  ball(color, x, y, z, .1, .1, .1);
}

export default location('market', (d) => {
  const {box, ball, cylinder} = d;
  floor(d, '#c8b090', rep(tiles('#c4b090', '#8a7860', 8), 4, 5), 0, 18, 24);
  box('#e0c8a0', 0, 3.3, BACK - .08, 10.2, 6.6, .18).castShadow = false;
  for (const side of [-1, 1]) {
    box('#e0c8a0', side * 4.95, 3.3, .3, .18, 6.6, 7.8).castShadow = false;
  }
  box('#c45a3a', 0, 4.2, BACK + .25, 9.4, .2, 1.5);
  box('#e8d070', 0, 4.06, BACK + .95, 9.4, .08, .12);
  for (let i = 0; i < 9; i++) {
    box(i % 2 ? '#c45a3a' : '#e8d070', -4.2 + i * 1.05, 3.88, BACK + .78, 1.0, .3, .08);
  }

  box(WOOD, 0, 1.7, -3.2, 3.4, 3.4, .38);
  for (const y of [.45, 1.25, 2.05, 2.85]) {
    box('#c4a070', 0, y, -2.98, 3.28, .07, .46);
  }
  crate(d, -1.15, .7, -2.92, '#c45a3a');
  crate(d, -.4, .7, -2.92, '#d8a040');
  crate(d, .4, .7, -2.92, '#6a8a40');
  crate(d, 1.15, .7, -2.92, '#c47840');
  fruit(d, -1.15, .92, -2.86, '#c43a32');
  fruit(d, -1.0, .92, -2.8, '#d4543a');
  fruit(d, .4, .92, -2.86, '#6aaa40');
  fruit(d, .55, .92, -2.8, '#88b84a');
  fruit(d, 1.15, .92, -2.86, '#e09030');
  box('#d8c070', -1.1, 1.5, -2.9, .7, .28, .28);
  box('#c45a3a', .2, 1.5, -2.9, .55, .32, .28);
  box('#6a8a70', 1.15, 1.52, -2.9, .6, .3, .28);
  box('#e8dcc4', -.3, 2.28, -2.9, .8, .22, .26);
  box('#c47840', .9, 2.3, -2.9, .7, .26, .26);

  cabinet(d, 0, -1.85, 2.5, 1.02, .72, '#8a6a48', LINEN);
  box('#c4a070', 0, 1.1, -1.7, 2.6, .08, .52);
  cylinder('#8a8478', .85, 1.26, -1.65, .16, .18, .12);
  box('#d8c8a0', .85, 1.36, -1.65, .28, .04, .22);
  box('#e8dcc4', -.7, 1.16, -1.6, .4, .06, .28);

  crate(d, -2.15, .17, -.15, '#c45a3a');
  crate(d, -2.15, .51, -.15, '#d8a040');
  plant(d, 2.25, 0, -.2, .85);
  pendant(d, 0, 3.5, -1.05, 1.1, '#8a6a48');
  box('#d8c8a8', 0, .015, .15, 3.4, .02, 2.2).castShadow = false;
});
