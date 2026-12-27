import {BACK, LINEN, METAL, WOOD, books, cabinet, location, pendant, room, shelf, windowView} from './kit.mjs';
import {ctex} from '../../bridge/paint.ts';

function desk({box}, x, z, teacher = false) {
  const {width, height} = teacher ? {width: 1.29, height: .87} : {width: .82, height: .68};
  box('#a58467', x, height, z, width, .066, .54);
  box('#8b745f', x, height - .15, z - .11, width - .09, .19, .31);
  for (const side of [-1, 1]) for (const end of [-1, 1]) {
    box(METAL, x + side * (width / 2 - .1), height / 2, z + end * .18, .043, height, .043);
  }
  if (!teacher) {
    box(WOOD, x, .41, z + .49, .48, .065, .4);
    box('#9b805e', x, .72, z + .67, .47, .28, .053);
    for (const side of [-1, 1]) for (const end of [-1, 1]) {
      box(METAL, x + side * .18, .205, z + .49 + end * .14, .036, .41, .036);
    }
    for (const side of [-1, 1]) box(METAL, x + side * .17, .58, z + .67, .037, .34, .037);
  }
}

export default location('classroom', (d) => {
  const {box, panel} = d;
  room(d, '#cec5aa', '#a39a82');
  windowView(d, -2.50, 2.75, 1.49, 1.73);
  const chalk = ctex('loc-class-chalk', 640, 320, (g, r) => {
    g.fillStyle = '#5a6a61';
    g.fillRect(0, 0, 640, 320);
    for (let i = 0; i < 160; i++) {
      g.fillStyle = '#dbd9ba0d';
      g.fillRect(r() * 640, r() * 320, r() * 90, 3 + r() * 11);
    }
    g.strokeStyle = '#bdc3aa';
    g.lineWidth = 2.3;
    g.beginPath();
    g.moveTo(92, 203); g.lineTo(172, 92); g.lineTo(254, 202); g.closePath(); g.stroke();
    g.setLineDash([5, 6]);
    g.beginPath(); g.moveTo(172, 92); g.lineTo(172, 202); g.stroke();
    g.setLineDash([]);
    g.beginPath(); g.arc(171, 203, 61, Math.PI, Math.PI * 2); g.stroke();
    g.globalAlpha = .65;
    g.fillStyle = '#cbd1b4';
    g.font = 'italic 26px serif';
    g.fillText('a² + b² = c²', 325, 148);
    g.fillText('A = ½ b h', 339, 207);
  });
  box(WOOD, .29, 2.38, BACK + .1, 3.03, 1.54, .14);
  panel(chalk, .29, 2.38, BACK + .172, 2.87, 1.4);
  box('#9d8466', .29, 1.58, BACK + .19, 3.05, .07, .24);
  box(LINEN, .73, 1.636, BACK + .24, .15, .033, .03);
  shelf(d, 2.62, -3.17, .94, 1.68);
  cabinet(d, -2.45, -2.93, .62, .84, .5, '#9e9076');
  desk(d, -.76, -2.72, true);
  books(d, -.95, .905, -2.7, 4);
  desk(d, 2.48, -.85);
  desk(d, -2.52, -.32);
  pendant(d, -.55, 3.61, -1.85, 1.13, '#a49e7c');
});
