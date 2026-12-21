// Pantheon's looks (an original design), drawn the way the rest of the cast are: a midnight-blue egg with the big eyes they
// all have, in a knight's helm with gold horns and a blue flame for a plume, gold-edged shoulder plates and breastplate, a
// royal cape, and one greatsword as tall as he is, held upright at his side. (Art units: the egg is centred on the origin,
// y down. He is drawn PANTHEON.size times the size, so his lines are drawn that much thinner to come out like everyone else's.)
import { TAU, PANTHEON } from './config.js?v=737';
import { OUT, FEET_POSES } from './sprites.js?v=737';
import { bigEyes } from './art_units.js?v=737';

const W = (w) => w / PANTHEON.size; // a line as wide as the other units' lines come out

const BLUE = '#2f8cf0';
const BLUE_LIGHT = '#8fdcff';

const path = (g, points) => {
  g.beginPath();
  points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
  g.closePath();
};
const ink = (g, fill, width = 1.5) => {
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = W(width);
  g.strokeStyle = OUT;
  g.lineJoin = 'round';
  g.stroke();
};
// a plain two-tone shading, light at the top, as everyone's gear has
const shade = (g, y0, y1, top, bot) => {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, top);
  gr.addColorStop(1, bot);
  return gr;
};
const steel = (g, y0, y1) => shade(g, y0, y1, '#eef1fa', '#9aa4c2');
const gold = (g, y0, y1) => shade(g, y0, y1, '#ffe27a', '#e0a020');
const line = (g, colour, width, make) => {
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.beginPath();
  make();
  g.stroke();
};
const gem = (g, x, y, r) => {
  path(g, [[x, y - r * 1.3], [x + r, y], [x, y + r * 1.3], [x - r, y]]);
  ink(g, BLUE_LIGHT, 1.1);
};

export function drawPantheonBody(g, front, gz) {
  const cx = front ? 0 : 4.6;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  // the gold horns of his helm
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(side * 16, -13);
    g.quadraticCurveTo(side * 29, -16, side * 27, -31);
    g.quadraticCurveTo(side * 21.5, -22, side * 11, -20);
    g.closePath();
    ink(g, gold(g, -31, -13), 1.6);
  }
  // the egg himself
  g.beginPath();
  g.ellipse(0, 0, 20.7, 23, 0, 0, TAU);
  ink(g, shade(g, -23, 23, '#4d5ba8', '#252c5c'), 1.8);
  // his face: the big eyes, fierce brows and a sure little grin
  bigEyes(g, [cx - 7, cx + 7], gz, -1.6, 4.5, 4.7, W(1.7), 2.9);
  line(g, OUT, W(3), () => {
    for (const side of [-1, 1]) {
      g.moveTo(cx + side * 12, -7.6);
      g.lineTo(cx + side * 3, -5);
    }
  });
  line(g, OUT, W(1.6), () => {
    g.moveTo(cx - 3.2, 6.2);
    g.quadraticCurveTo(cx + 0.8, 8.4, cx + 4.6, 5.2);
  });
  // the breastplate, edged in gold
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 20.1, 22.4, 0, 0, TAU);
  g.clip();
  g.beginPath();
  g.moveTo(-24, 8);
  g.quadraticCurveTo(cx, 15, 24, 8);
  g.lineTo(24, 26);
  g.lineTo(-24, 26);
  g.closePath();
  ink(g, steel(g, 9, 23), 1.5);
  line(g, '#f2bc36', 1.7, () => {
    g.moveTo(-22, 10.4);
    g.quadraticCurveTo(cx, 17.4, 22, 10.4);
  });
  g.restore();
  gem(g, cx, 17.6, 2.7);
  // the helm: a cap of steel with a guard down each cheek
  g.beginPath();
  g.ellipse(0, 0, 21.4, 23.6, 0, Math.PI * 0.87, Math.PI * 2.13);
  g.lineTo(cx + 13.6, 4);
  g.lineTo(cx + 13, -8);
  g.lineTo(cx, -7);
  g.lineTo(cx - 13, -8);
  g.lineTo(cx - 13.6, 4);
  g.closePath();
  ink(g, steel(g, -23, 8), 1.7);
  line(g, '#ffffff', 1.6, () => g.ellipse(0, 0, 17.4, 19.6, 0, Math.PI * 1.1, Math.PI * 1.32));
  // its gold brow, dipping between his eyes, with a stone set in it, and the crest over the crown
  path(g, [[-20.4, -10.4], [-19, -14.4], [cx - 2.6, -14.6], [cx + 2.6, -14.6], [19, -14.4], [20.4, -10.4], [cx + 6, -11], [cx, -6], [cx - 6, -11]]);
  ink(g, gold(g, -15, -6), 1.4);
  path(g, [[cx * 0.5 - 2, -23.4], [cx * 0.5 + 2, -23.4], [cx + 1.6, -14.6], [cx - 1.6, -14.6]]);
  ink(g, gold(g, -23, -14), 1.1);
  gem(g, cx, -11.4, 2.2);
  // his shoulder plates
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(side * 14, 6);
    g.quadraticCurveTo(side * 19, -0.6, side * 27.4, 0.4);
    g.quadraticCurveTo(side * 27.6, 11, side * 20, 14);
    g.quadraticCurveTo(side * 14.6, 13, side * 14, 6);
    g.closePath();
    ink(g, steel(g, 0, 14), 1.6);
    line(g, '#f2bc36', 1.6, () => {
      g.moveTo(side * 16.4, 6.4);
      g.quadraticCurveTo(side * 20, 2.4, side * 25, 2.8);
    });
  }
}

// his feet, as everyone's are, with their shadow
export function drawPantheonFeet(g, frame) {
  g.save();
  g.translate(1, 28);
  g.scale(1, 0.27);
  const gr = g.createRadialGradient(0, 0, 2, 0, 0, 31);
  gr.addColorStop(0, 'rgba(0, 0, 0, 0.45)');
  gr.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.fillStyle = gr;
  g.beginPath();
  g.arc(0, 0, 31, 0, TAU);
  g.fill();
  g.restore();
  for (const [x, y] of FEET_POSES[frame]) {
    g.beginPath();
    g.ellipse(x, y + 0.9, 6.6, 3.8, 0, 0, TAU);
    ink(g, '#25232e', 1.3);
  }
}

// the cape that hangs from his shoulders, royal blue with a gold hem
export function drawPantheonCape(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const hem = [[-31, 24], [-23.6, 20.6], [-18, 27], [-9, 22], [0, 27.4], [9, 22], [18, 27], [23.6, 20.6], [31, 24]];
  path(g, [[-15, -9], [-24, 4], ...hem, [24, 4], [15, -9]]);
  ink(g, shade(g, -8, 27, '#3b6fe0', '#22409c'), 1.8);
  line(g, '#f2bc36', 1.8, () => hem.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * 0.93, y - 2)));
}

// the flame on his helm, in three tongues one inside another (each is swayed on its own: draw_units.js). Its root is at y -18.
const tongue = (g, k) => {
  const P = (x, y) => [x * k, -18 + y * k];
  g.beginPath();
  g.moveTo(...P(-8, 0));
  g.bezierCurveTo(...P(-13, -9), ...P(-5, -12), ...P(-12, -22));
  g.bezierCurveTo(...P(-3, -19), ...P(-4, -14), ...P(-1, -16));
  g.bezierCurveTo(...P(3, -20), ...P(-3, -25), ...P(2, -32));
  g.bezierCurveTo(...P(2, -23), ...P(12, -19), ...P(9, -11));
  g.bezierCurveTo(...P(12, -12), ...P(13, -15), ...P(14, -18));
  g.bezierCurveTo(...P(15, -9), ...P(11, -2), ...P(7, 0));
  g.closePath();
};
export const PANTHEON_FLAMES = 3;
export function drawPantheonFlame(g, i) {
  g.lineJoin = 'round';
  if (!i) {
    const halo = g.createRadialGradient(0, -30, 3, 0, -30, 22);
    halo.addColorStop(0, 'rgba(90, 170, 255, 0.4)');
    halo.addColorStop(1, 'rgba(90, 170, 255, 0)');
    g.fillStyle = halo;
    g.beginPath();
    g.arc(0, -30, 22, 0, TAU);
    g.fill();
  }
  tongue(g, [1, 0.66, 0.36][i]);
  if (!i) ink(g, BLUE, 1.6);
  else {
    g.fillStyle = i === 1 ? BLUE_LIGHT : '#f2fdff';
    g.fill();
  }
}

// the greatsword, point up, with his gauntlet round its grip (the origin)
export function drawPantheonSword(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.save();
  g.translate(0, -30);
  g.scale(0.4, 1);
  const glow = g.createRadialGradient(0, 0, 4, 0, 0, 27);
  glow.addColorStop(0, 'rgba(90, 180, 255, 0.45)');
  glow.addColorStop(1, 'rgba(90, 180, 255, 0)');
  g.fillStyle = glow;
  g.beginPath();
  g.arc(0, 0, 27, 0, TAU);
  g.fill();
  g.restore();
  // the blade, one face lit
  const blade = [[-5.6, -8], [-5.6, -46], [0, -56], [5.6, -46], [5.6, -8]];
  path(g, blade);
  g.fillStyle = '#b6bfd8';
  g.fill();
  path(g, [[-5.6, -8], [-5.6, -46], [0, -56], [0, -8]]);
  g.fillStyle = '#f2f4fb';
  g.fill();
  path(g, blade);
  g.lineWidth = W(1.7);
  g.strokeStyle = OUT;
  g.stroke();
  line(g, BLUE, 2.4, () => {
    g.moveTo(0, -12);
    g.lineTo(0, -42);
  });
  line(g, BLUE_LIGHT, 1, () => {
    g.moveTo(0, -12);
    g.lineTo(0, -42);
  });
  // the gold guard, its arms turned up
  g.beginPath();
  g.moveTo(-12.4, -12.6);
  g.quadraticCurveTo(-8, -7.4, 0, -10);
  g.quadraticCurveTo(8, -7.4, 12.4, -12.6);
  g.quadraticCurveTo(11.4, -4, 0, -4);
  g.quadraticCurveTo(-11.4, -4, -12.4, -12.6);
  g.closePath();
  ink(g, gold(g, -13, -3), 1.5);
  gem(g, 0, -7.2, 2.2);
  // the grip and pommel
  g.beginPath();
  g.roundRect(-2.1, -4.4, 4.2, 13, 1.4);
  ink(g, '#8a5634', 1.2);
  g.beginPath();
  g.arc(0, 10.6, 3.2, 0, TAU);
  ink(g, gold(g, 8, 13), 1.3);
  // his gauntlet
  g.beginPath();
  g.ellipse(0, 1.2, 6.2, 5.4, 0, 0, TAU);
  ink(g, steel(g, -4, 7), 1.5);
  for (const y of [-0.6, 2]) {
    line(g, OUT, W(1), () => {
      g.moveTo(-5.4, y);
      g.quadraticCurveTo(-1, y + 1.2, 1.8, y);
    });
  }
}

// what falls from him: a flicker of his flame
export function drawPantheonDrop(g) {
  g.scale(0.75, 0.75);
  g.translate(0, 34);
  g.lineJoin = 'round';
  tongue(g, 1);
  g.fillStyle = BLUE;
  g.fill();
  g.lineWidth = 1.8;
  g.strokeStyle = OUT;
  g.stroke();
  tongue(g, 0.55);
  g.fillStyle = BLUE_LIGHT;
  g.fill();
}
