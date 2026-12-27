import {BACK, LINEN, METAL, WOOD, location, pendant, plant, room, tiles, windowView} from './kit.mjs';
import {rep, stone} from '../../bridge/paint.ts';

export default location('apartment-stairwell', (d) => {
  const {box, rod} = d;
  const trim = '#a39781';
  room(d, '#cabc9e', trim, rep(tiles('#b4aa97', '#928777'), 3, 4), '#dfd4c5');
  box('#8d9a8c', 0, .52, BACK + .037, 9.76, .9, .065);
  box(trim, 0, .995, BACK + .076, 9.8, .091, .08);
  const doorZ = BACK + .14;
  box(WOOD, -.68, 1.14, doorZ, 1.12, 2.28, .19);
  box('#8f7766', -.68, 1.12, doorZ + .1, .95, 2.15, .045);
  for (const y of [.55, 1.57]) box('#9f8773', -.68, y, doorZ + .13, .73, .75, .037);
  box(METAL, -.39, 1.07, doorZ + .17, .11, .055, .07);
  for (const x of [-1.92, -1.57]) for (const y of [1.19, 1.45, 1.71]) {
    box('#888781', x, y, doorZ, .33, .23, .13);
    box('#665e54', x, y + .038, doorZ + .072, .18, .022, .018);
    box(LINEN, x, y - .045, doorZ + .073, .104, .029, .018);
  }
  const texture = rep(stone('loc-stair-stone', ['#b6ad9c', '#a99f8d', '#c3b8a7', '#b0a595']), .34, .4);
  const z = -2.88;
  for (let i = 0; i < 10; i++) {
    const x = .38 + i * .304;
    const h = .19 * (i + 1);
    box('#aaa08e', x, h / 2, z, .305, h, 1.12);
    box('#e8ddce', x, h, z, .328, .071, 1.23, texture);
    if (i % 2 === 0) rod(METAL, [x, h, z + .57], [x, h + .87, z + .57], .025);
  }
  rod(WOOD, [.18, .94, z + .57], [3.21, 2.83, z + .57], .045);
  box('#9d927e', 3.81, 1.44, z, .99, .92, 1.13);
  box('#c0b29d', 3.81, 1.91, z, 1, .09, 1.22);
  windowView(d, 1.42, 3.14, 1.28, 1.52, 'city');
  pendant(d, -.69, 3.33, -1.4, .81);
  plant(d, -2.39, 0, -1.1, 1.21);
});
