import {BACK, LINEN, WOOD, art, cabinet, lamp, location, plant, room, rug, windowView} from './kit.mjs';

export default location('bedroom', (d) => {
  const {box, ball} = d;
  room(d, '#c7ada5', '#97827f');
  windowView(d, 1.34, 2.72, 1.61, 1.79, 'evening');
  for (const x of [.50, 2.15]) for (let i = 0; i < 5; i++) {
    ball(['#aa8c86', '#b59991'][i % 2], x + i * .074, 2.55, BACK + .34, .088, 1.29, .078);
  }
  art(d, -1.07, 2.77, 1.13, .84, ['#cdbba9', '#a297a0', '#887b87', '#ac887d']);
  box(WOOD, -1.15, .56, -3.24, 1.58, 1.12, .11);
  box('#967875', -1.15, .81, -3.154, 1.42, .54, .075);
  box(WOOD, -1.15, .24, -2.33, 1.60, .36, 1.91);
  box(LINEN, -1.15, .46, -2.33, 1.58, .17, 1.91);
  const quilt = '#8a8d9b';
  box(quilt, -1.15, .58, -2.06, 1.60, .11, 1.43);
  box(quilt, -1.15, .47, -1.355, 1.60, .23, .15);
  box('#a9a4aa', -1.15, .64, -2.64, 1.60, .033, .22);
  for (const x of [-1.51, -.78]) ball('#d8c3b5', x, .65, -2.92, .33, .086, .22);
  cabinet(d, .04, -2.91, .53, .55, .49, '#987866');
  lamp(d, .04, .59, -2.89, .52);
  cabinet(d, 2.3, -2.19, .58, .8, .75, '#947969');
  plant(d, 2.18, .84, -2.03, .84);
  rug(d, .33, -.47, 3.15, 2.98, '#9e888c', '#baa2a0');
});
