// Pantheon's looks (an original design, kept as simple as the other eggs): a dark blue egg with a pale cat face, pricked ears
// with gold inside, a gold stone on the brow, and a white fur ruff round the middle. (Art units: the egg is centred on the
// origin, y down. He is drawn 2.2 times the size, so his lines are thinner here to come out like everyone else's.)
import { TAU } from './config.js?v=660';
import { OUT } from './sprites.js?v=660';
import { eggBody, bigEyes } from './art_units.js?v=660';

const GOLD = '#f6c955';
const NAVY = '#2c4aa6';

const path = (g, points) => {
  g.beginPath();
  points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
  g.closePath();
};
const ink = (g, fill, width) => {
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = width;
  g.strokeStyle = OUT;
  g.stroke();
};

export function drawPantheonBody(g, front, gz) {
  const cx = front ? 0 : 4.6;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  // the ears, behind the head
  for (const side of [-1, 1]) {
    path(g, [[cx + side * 2, -17], [cx + side * 10, -32.5], [cx + side * 20, -11]]);
    ink(g, NAVY, 1.6);
    path(g, [[cx + side * 8, -19], [cx + side * 11, -27.4], [cx + side * 16, -15.6]]);
    ink(g, GOLD, 0.9);
  }
  eggBody(g, '#4a76d6', '#1a2870');
  // the pale face
  g.beginPath();
  g.ellipse(cx, -2.6, 15, 11.4, 0, 0, TAU);
  ink(g, '#e9f1ff', 1.4);
  bigEyes(g, [cx - 6.6, cx + 6.6], gz, -4.4, 4.2, 4.5, 1.4, 2.6);
  // a small gold nose and a little smile
  path(g, [[cx - 1.8, 1.4], [cx + 1.8, 1.4], [cx, 3.6]]);
  ink(g, GOLD, 0.9);
  g.strokeStyle = OUT;
  g.lineWidth = 1.1;
  g.beginPath();
  g.moveTo(cx - 3.4, 5.4);
  g.quadraticCurveTo(cx, 7.6, cx + 3.4, 5.4);
  g.stroke();
  // a gold stone on the brow
  path(g, [[cx, -20.4], [cx + 2.6, -17.6], [cx, -14.8], [cx - 2.6, -17.6]]);
  ink(g, GOLD, 1);
  // the white ruff round his middle
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 20.7, 23, 0, 0, TAU);
  g.clip();
  const o = cx * 0.5;
  const edge = [[24, 6], [24, 14], [20, 16.5], [17, 14], [14, 19], [10, 16], [7, 21], [3, 17.4], [0, 22]];
  path(g, [
    [o + 24, 6], [o + 12, 9], [o, 10.4], [o - 12, 9],
    ...edge.map(([x, y]) => [o - x, y]),
    ...edge.slice(0, -1).reverse().map(([x, y]) => [o + x, y]),
  ]);
  const fur = g.createLinearGradient(0, 8, 0, 22);
  fur.addColorStop(0, '#ffffff');
  fur.addColorStop(1, '#bcc6f0');
  ink(g, fur, 1.3);
  g.restore();
  path(g, [[cx, 11.6], [cx + 2.6, 14.4], [cx, 17.2], [cx - 2.6, 14.4]]);
  ink(g, '#5be8ff', 1);
}

// what falls from him: a gold-lined ear
export function drawPantheonDrop(g) {
  g.scale(0.7, 0.7);
  g.translate(0, 22);
  path(g, [[-9, -12], [-3, -36], [11, -10]]);
  ink(g, NAVY, 1.8);
  path(g, [[-4, -15], [-1.6, -28], [6, -13]]);
  ink(g, GOLD, 1.2);
}
