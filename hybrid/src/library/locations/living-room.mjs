import {BACK, LINEN, WOOD, art, cabinet, lamp, location, plant, room, rug, shelf, windowView} from './kit.mjs';

export default location('living-room', (d) => {
  const {box, ball} = d;
  room(d, '#d2ae91', '#9e7e6b');
  windowView(d, -1.38, 2.71, 1.48, 1.75);
  for (const x of [-2.17, -.59]) {
    for (let i = 0; i < 4; i++) ball(['#b4856b', '#bc9278'][i % 2], x + i * .064, 2.66, BACK + .32, .076, 1.08, .08);
  }
  art(d, .8, 2.8, 1.38, 1.02);
  shelf(d, 2.48, -3.13, 1.11, 2.29);
  const sofa = '#9b6a58';
  box(WOOD, -.65, .14, -2.75, 2.64, .28, .83);
  box(sofa, -.65, .34, -2.75, 2.69, .36, .9);
  box(sofa, -.65, .75, -3.16, 2.69, .72, .2);
  for (const x of [-1.47, -.65, .17]) {
    ball('#b47e69', x, .53, -2.7, .43, .115, .38);
    ball('#a77160', x, .82, -3.01, .43, .34, .16);
  }
  for (const side of [-1, 1]) {
    ball(sofa, -.65 + side * 1.32, .59, -2.73, .15, .20, .48);
    ball(side === 1 ? LINEN : '#828c76', -.65 + side * .94, .79, -2.84, .248, .25, .107).rotation.z = side * -.25;
  }
  lamp(d, 1.37, 0, -2.67, 1.24);
  rug(d, -.15, -.52, 3.95, 3.36, '#a28473', '#bda98b');
  cabinet(d, -2.51, -.98, .61, .52, .55, '#9a7867');
  plant(d, -2.51, .56, -.91, .93);
});
