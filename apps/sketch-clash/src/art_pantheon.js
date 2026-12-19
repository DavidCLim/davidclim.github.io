// Pantheon's looks (an original design): an egg like the rest, in dark blue and gold, under a helm shaped like a cat's head with
// pricked ears and eyes of cold light, a great white ruff round his neck, six-sided gold shoulder plates, and bladed claws on
// his gauntlet. (Art units: the egg is centred on the origin, y down. He is drawn 2.2 times the size, so his lines are thinner
// here to come out like everyone else's.)
import { TAU } from './config.js?v=658';
import { OUT } from './sprites.js?v=658';
import { eggBody } from './art_units.js?v=658';

const LINE = 1;
const FINE = 0.75;
const GOLD = '#f6c955';
const DEEP = '#b47a24';
const SHINE = '#ffeeb0';

const path = (g, points) => {
  g.beginPath();
  points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
  g.closePath();
};
const ink = (g, fill, width = LINE) => {
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = width;
  g.strokeStyle = OUT;
  g.stroke();
};
const gold = (g, top, bottom) => {
  const gr = g.createLinearGradient(0, top, 0, bottom);
  gr.addColorStop(0, SHINE);
  gr.addColorStop(0.35, GOLD);
  gr.addColorStop(1, DEEP);
  return gr;
};
const gem = (g, x, y, r, colour) => {
  path(g, [[x, y - r], [x + r * 0.8, y], [x, y + r], [x - r * 0.8, y]]);
  ink(g, colour, FINE);
  g.fillStyle = 'rgba(255, 255, 255, 0.85)';
  path(g, [[x, y - r * 0.62], [x + r * 0.2, y - r * 0.1], [x - r * 0.36, y]]);
  g.fill();
};

// the mane: tufts blown back behind him
export function drawPantheonMane(g) {
  const fur = g.createLinearGradient(-44, -18, 20, 22);
  fur.addColorStop(0, '#b4bce8');
  fur.addColorStop(0.6, '#e0e5ff');
  fur.addColorStop(1, '#ffffff');
  for (const tufts of [
    [[-8, -17], [-23, -21], [-21, -13], [-35, -15], [-30, -8], [-42, -3], [-33, 1], [-44, 10], [-33, 9], [-40, 21], [-28, 16], [-29, 26], [-18, 18], [-6, 19]],
    [[8, -17], [23, -18], [21, -10], [31, -8], [24, -3], [30, 5], [21, 4], [23, 13], [10, 12]],
  ]) {
    path(g, tufts);
    ink(g, fur);
  }
  g.strokeStyle = '#98a1d6';
  g.lineWidth = FINE;
  g.beginPath();
  for (const [x0, y0, x1, y1] of [[-20, -9, -32, -10], [-24, -1, -37, 2], [-23, 8, -35, 13], [-21, 14, -27, 21], [19, -8, 26, -7], [18, 2, 24, 7]]) {
    g.moveTo(x0, y0);
    g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - 2, x1, y1);
  }
  g.stroke();
}

const NAVY = '#27408c';
const NAVY_DEEP = '#111a48';
const CYAN = '#5be8ff';

// one pointed ear, gold inside
function ear(g, side, cx) {
  path(g, [[cx + side * 4, -19], [cx + side * 7.5, -38], [cx + side * 19.5, -16]]);
  ink(g, NAVY);
  path(g, [[cx + side * 8, -22], [cx + side * 9.2, -32], [cx + side * 15, -19.5]]);
  ink(g, gold(g, -32, -19), 0.6);
}

export function drawPantheonBody(g, front, gz) {
  const cx = front ? 0 : 4.6;
  const o = cx * 0.6;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  eggBody(g, '#3f68c9', NAVY_DEEP);
  // the armour of the belly: darker plates, in a pattern of hexagons
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 20.7, 23, 0, 0, TAU);
  g.clip();
  path(g, [[-24, 8], [-12, 11], [0, 14], [12, 11], [24, 8], [24, 26], [-24, 26]]);
  ink(g, '#0d1438', FINE);
  g.strokeStyle = '#2d4496';
  g.lineWidth = 0.6;
  g.beginPath();
  for (let x = -18; x <= 18; x += 9) {
    for (const y of [18, 25]) {
      g.moveTo(x + 4.5, y - 3.5);
      g.lineTo(x + 9, y - 1);
      g.lineTo(x + 9, y + 3);
      g.lineTo(x + 4.5, y + 5.5);
      g.lineTo(x, y + 3);
      g.lineTo(x, y - 1);
      g.closePath();
    }
  }
  g.stroke();
  g.restore();
  // a gold plate low on the chest with a bright stone in it
  gem(g, cx, 19.6, 2.4, CYAN);

  // the helm: a cat's head in dark blue, ears pricked, coming down to the muzzle
  ear(g, -1, cx);
  ear(g, 1, cx);
  const helm = () => {
    g.beginPath();
    g.ellipse(0, 0, 21.3, 23.7, 0, Math.PI, TAU);
    g.lineTo(cx + 14, 2);
    g.lineTo(cx + 9, 8.6);
    g.lineTo(cx, 12.4);
    g.lineTo(cx - 9, 8.6);
    g.lineTo(cx - 14, 2);
    g.closePath();
  };
  helm();
  const shell = g.createLinearGradient(0, -23, 0, 16);
  shell.addColorStop(0, '#3a58b4');
  shell.addColorStop(1, '#14205a');
  ink(g, shell);
  g.save();
  helm();
  g.clip();
  g.fillStyle = 'rgba(8, 12, 40, 0.35)';
  for (const side of [-1, 1]) {
    path(g, [[cx + side * 17, -14], [side * 26, -20], [side * 26, 8], [cx + side * 12, 4]]);
    g.fill();
  }
  g.restore();
  // the muzzle, lighter, with a gold nose
  path(g, [[cx - 11.5, 3.4], [cx - 3.5, 0.5], [cx, 2], [cx + 3.5, 0.5], [cx + 11.5, 3.4], [cx + 7.8, 8.4], [cx, 12], [cx - 7.8, 8.4]]);
  const muzzle = g.createLinearGradient(0, 0, 0, 12);
  muzzle.addColorStop(0, '#31509f');
  muzzle.addColorStop(1, '#1b2a70');
  ink(g, muzzle, FINE);
  path(g, [[cx - 2.6, 1.2], [cx + 2.6, 1.2], [cx, 4.6]]);
  ink(g, gold(g, 1, 5), 0.5);
  // the mouth, a glow of cyan going to violet
  const mouth = [[cx - 4.8, 5.6], [cx, 7.4], [cx + 4.8, 5.6], [cx + 3.2, 9.2], [cx, 10.2], [cx - 3.2, 9.2]];
  const lit = g.createRadialGradient(cx, 8, 0, cx, 8, 8);
  lit.addColorStop(0, 'rgba(110, 235, 255, 0.55)');
  lit.addColorStop(1, 'rgba(110, 160, 255, 0)');
  g.fillStyle = lit;
  g.beginPath();
  g.arc(cx, 8, 8, 0, TAU);
  g.fill();
  path(g, mouth);
  const lips = g.createLinearGradient(0, 5, 0, 10);
  lips.addColorStop(0, '#8cf2ff');
  lips.addColorStop(1, '#9a70ff');
  ink(g, lips, 0.5);
  // a gold seal on the brow, and the trim running down from it
  path(g, [[cx, -19.4], [cx + 3.6, -16.6], [cx + 3.6, -12.8], [cx, -10], [cx - 3.6, -12.8], [cx - 3.6, -16.6]]);
  ink(g, gold(g, -19, -10), FINE);
  path(g, [[cx, -17], [cx + 1.6, -15.4], [cx, -12.4], [cx - 1.6, -15.4]]);
  ink(g, '#16205a', 0.4);
  g.strokeStyle = GOLD;
  g.lineWidth = 0.9;
  g.beginPath();
  for (const side of [-1, 1]) {
    g.moveTo(cx + side * 4.4, -19);
    g.quadraticCurveTo(cx + side * 13, -21, cx + side * 17.5, -13);
    g.moveTo(cx + side * 19, 0);
    g.quadraticCurveTo(cx + side * 17, 5, cx + side * 11, 7.4);
  }
  g.stroke();
  // the eyes: narrow slits of cold light
  const look = gz ? gz[0] * 0.25 : 0;
  for (const side of [-1, 1]) {
    const eye = (grow) => path(g, [[cx + side * (2.6 - grow), -3.2 + grow * 0.3], [cx + side * (8 + grow * 0.2), -6 - grow], [cx + side * (15.6 + grow), -10.6 - grow], [cx + side * (13.4 + grow * 0.6), -2.6 + grow * 0.6], [cx + side * 7, 0.2 + grow]]);
    eye(1.2);
    g.fillStyle = '#060a24';
    g.fill();
    const glow = g.createRadialGradient(cx + side * 9, -4, 0, cx + side * 9, -4, 10);
    glow.addColorStop(0, 'rgba(110, 235, 255, 0.7)');
    glow.addColorStop(1, 'rgba(110, 235, 255, 0)');
    g.fillStyle = glow;
    g.beginPath();
    g.arc(cx + side * 9, -4, 10, 0, TAU);
    g.fill();
    eye(0);
    g.fillStyle = '#7ff0ff';
    g.fill();
    path(g, [[cx + side * (4.6 + look), -3], [cx + side * (13 + look), -8], [cx + side * (11 + look), -3], [cx + side * (7 + look), -1]]);
    g.fillStyle = '#eafdff';
    g.fill();
  }
  // the brow ridge, gold, over the eyes
  for (const side of [-1, 1]) {
    path(g, [[cx + side * 2, -8], [cx + side * 18.5, -15.4], [cx + side * 18.5, -12.6], [cx + side * 4.6, -6]]);
    ink(g, gold(g, -15, -6), FINE);
  }
  // the white ruff round his neck, in front of the helm's lower edge, a notch left for the chin
  const outer = [[24, -2], [27, 4], [22.5, 5], [26, 11], [19.5, 11], [20.5, 17], [14, 14], [11.5, 19], [6, 15], [0, 17]];
  const inner = [[-15, -1], [-12, 6], [-6, 11], [0, 13.5], [6, 11], [12, 6], [15, -1]];
  path(g, [...outer.map(([x, y]) => [x + o, y]), ...outer.slice(0, -1).reverse().map(([x, y]) => [o - x, y]), ...inner.map(([x, y]) => [x + o, y])]);
  const fur = g.createLinearGradient(0, -3, 0, 19);
  fur.addColorStop(0, '#ffffff');
  fur.addColorStop(1, '#b9c2f0');
  ink(g, fur, FINE);
  g.strokeStyle = '#8f98d8';
  g.lineWidth = 0.55;
  g.beginPath();
  for (const side of [-1, 1]) {
    for (const [x0, y0, x1, y1] of [[18, -1, 23, -1.6], [17, 4, 22.5, 6.5], [16, 9, 21, 12], [12, 12, 14, 17], [7, 12.5, 8.5, 16.5]]) {
      g.moveTo(o + side * x0, y0);
      g.lineTo(o + side * x1, y1);
    }
  }
  g.stroke();
  // the shoulder plates: gold, six-sided, a light let into each
  for (const side of [-1, 1]) {
    const x = side * 21.5;
    const hex = (r) => path(g, [[x - r, 10.5 - r * 0.5], [x - r * 0.45, 10.5 - r], [x + r * 0.45, 10.5 - r], [x + r, 10.5 - r * 0.5], [x + r, 10.5 + r * 0.5], [x + r * 0.45, 10.5 + r], [x - r * 0.45, 10.5 + r], [x - r, 10.5 + r * 0.5]]);
    hex(7.4);
    ink(g, gold(g, 3, 18));
    hex(4.4);
    ink(g, '#16205a', FINE);
    g.fillStyle = CYAN;
    g.beginPath();
    g.arc(x, 10.5, 1.3, 0, TAU);
    g.fill();
  }
}

// His claws, hanging from a dark gauntlet at his side. Origin: the middle of the fist
export function drawPantheonClaws(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const halo = g.createRadialGradient(0, 10, 0, 0, 10, 14);
  halo.addColorStop(0, 'rgba(110, 230, 255, 0.5)');
  halo.addColorStop(1, 'rgba(110, 230, 255, 0)');
  g.fillStyle = halo;
  g.beginPath();
  g.ellipse(0, 10, 11, 14, 0, 0, TAU);
  g.fill();
  for (const k of [-1, 0, 1]) {
    const x = k * 3.4;
    g.beginPath();
    g.moveTo(x - 1.5, 2);
    g.bezierCurveTo(x - 1.2, 11, x + k * 2 - 0.4, 17, x + k * 3.4 + 1.2, 23);
    g.bezierCurveTo(x + k * 3.6 + 2.4, 15, x + 2, 9, x + 1.5, 2);
    g.closePath();
    const blade = g.createLinearGradient(0, 2, 0, 23);
    blade.addColorStop(0, '#ffffff');
    blade.addColorStop(0.6, '#a9e8ff');
    blade.addColorStop(1, '#8c8cff');
    ink(g, blade, FINE);
  }
  g.beginPath();
  g.roundRect(-6.2, -7, 12.4, 11, 3.4);
  ink(g, '#1b2a70');
  g.beginPath();
  g.roundRect(-6.2, -7, 12.4, 3.2, 1.4);
  ink(g, gold(g, -7, -4), FINE);
  g.strokeStyle = CYAN;
  g.lineWidth = 0.7;
  g.beginPath();
  g.moveTo(-3.6, -1);
  g.lineTo(-3.6, 2);
  g.moveTo(0, -1);
  g.lineTo(0, 2.4);
  g.moveTo(3.6, -1);
  g.lineTo(3.6, 2);
  g.stroke();
}

// what falls from him: one of his claws
export function drawPantheonDrop(g) {
  g.scale(0.7, 0.7);
  g.translate(0, 22);
  g.beginPath();
  g.moveTo(-5, -34);
  g.bezierCurveTo(-4, -22, 2, -14, 9, -6);
  g.bezierCurveTo(8, -18, 4, -28, 3, -34);
  g.closePath();
  const blade = g.createLinearGradient(0, -34, 0, -6);
  blade.addColorStop(0, '#ffffff');
  blade.addColorStop(1, '#8cd8ff');
  ink(g, blade, 1.8);
}
