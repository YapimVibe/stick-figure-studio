import {METAL, floor, location} from './kit.mjs';
import {ctex, rep} from '../../bridge/paint.ts';

function dust() {
  return ctex('loc-mars-dust', 512, 512, (g, r) => {
    g.fillStyle = '#b85a38';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 18000; i++) {
      g.fillStyle = i % 3 ? '#c46a44aa' : '#8a3e28aa';
      g.fillRect(r() * 512, r() * 512, 1 + r() * 4, 1 + r() * 3);
    }
    for (let i = 0; i < 18; i++) {
      g.strokeStyle = '#9a4a30aa';
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(r() * 512, r() * 512, 18 + r() * 40, 8 + r() * 16, r() * 3, 0, Math.PI * 2);
      g.stroke();
    }
  });
}

function sky() {
  return ctex('loc-mars-sky', 640, 480, (g, r) => {
    const grad = g.createLinearGradient(0, 0, 0, 480);
    grad.addColorStop(0, '#1c1028');
    grad.addColorStop(.4, '#5a2840');
    grad.addColorStop(1, '#d08058');
    g.fillStyle = grad;
    g.fillRect(0, 0, 640, 480);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = '#fff6d8';
      g.fillRect(r() * 640, r() * 240, 1.6, 1.6);
    }
    g.fillStyle = '#efe0b8';
    g.beginPath();
    g.arc(500, 70, 26, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#c9b090';
    g.beginPath();
    g.arc(130, 100, 12, 0, Math.PI * 2);
    g.fill();
  });
}

export default location('mars-surface', (d) => {
  const {box, ball, rock, cylinder, rod} = d;
  floor(d, '#b85a38', rep(dust(), 4, 5), 0, 22, 28);
  box('#c47858', 0, 4.2, -8.2, 24, 10, .3, rep(sky(), 1, 1)).castShadow = false;
  box('#8a4030', 0, 1.05, -7.2, 20, 2.1, .5).castShadow = false;
  for (let i = 0; i < 9; i++) {
    const x = -8 + i * 2;
    rock('#9a4a34', x, .5 + (i % 3) * .18, -6.4, 1.5, 1.05 + (i % 3) * .3, 1.15);
  }

  const shipX = 1.48;
  const shipZ = -2.55;
  cylinder('#e4dcd0', shipX, 1.85, shipZ, .7, .88, 2.9, 16);
  cylinder('#c45a3a', shipX, 3.5, shipZ, .1, .7, .85, 16);
  cylinder('#8a8478', shipX, .32, shipZ, .95, 1.02, .26, 16);
  for (const a of [.4, 2.5, 4.6]) {
    const fx = shipX + Math.cos(a) * .82;
    const fz = shipZ + Math.sin(a) * .82;
    rod(METAL, [shipX, .7, shipZ], [fx, .08, fz], .055);
    box('#6a645c', fx, .08, fz, .26, .12, .26);
  }
  ball('#7ec8e0', shipX, 2.35, shipZ + .72, .26, .26, .1);
  box('#a84830', shipX, 1.25, shipZ + .8, .48, .82, .08);
  cylinder('#e8c45a', shipX - .62, 2.0, shipZ, .09, .09, 1.05);
  box('#4a6a78', shipX, 1.05, shipZ + .82, .32, .2, .04);

  ball('#9a4a34', -2.15, .24, -1.9, .75, .3, .58);
  rock('#8a4030', -2.9, .38, -1.45, .5, .44, .42);
  rock('#a05038', -1.15, .2, -3.5, .55, .28, .4);
  rock('#7a3828', 2.7, .22, -1.5, .48, .3, .4);
  cylinder('#8a8478', -3.15, .62, -2.5, .38, .44, 1.24);
  ball('#6a8a70', -3.15, 1.35, -2.5, .46, .3, .46);
  rod(METAL, [-3.15, 1.5, -2.5], [-3.15, 2.05, -2.5], .03);
  ball('#d8c45a', -3.15, 2.1, -2.5, .09, .09, .09);
  box('#c46a44', -.2, .04, -.85, 2.8, .06, .7);
}, {outdoors: true});
