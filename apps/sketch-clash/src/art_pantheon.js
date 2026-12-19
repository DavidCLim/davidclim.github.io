// Pantheon's looks (an original design): an egg like the rest, a knight in black steel. A closed helm with nothing behind the
// visor but two blue eyes, a blue flame burning where a plume would be, swept horns, pointed shoulder plates, a torn night
// cape, and one greatsword as tall as he is, held upright at his side. (Art units: the egg is centred on the origin, y down.
// He is drawn PANTHEON.size times the size, so his lines are drawn that much thinner to come out like everyone else's.)
import { TAU, PANTHEON } from './config.js?v=673';
import { OUT, FEET_POSES } from './sprites.js?v=673';

const W = (w) => w / PANTHEON.size; // a line as wide as the other units' lines come out

const BLUE = '#2f7de0';
const BLUE_LIGHT = '#7fd4ff';
const VOID = '#0a0c18';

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
// metal: bright and dark bands across it, as polished steel catches the light
const bands = (g, x0, y0, x1, y1, colours) => {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  [0, 0.24, 0.42, 0.56, 0.72, 1].forEach((at, i) => gr.addColorStop(at, colours[i]));
  return gr;
};
const black = (g, x0, y0, x1, y1) => bands(g, x0, y0, x1, y1, ['#aab6d6', '#56607f', '#282e45', '#7b88ad', '#333a55', '#171b2b']);
const silver = (g, x0, y0, x1, y1) => bands(g, x0, y0, x1, y1, ['#ffffff', '#c3ccdd', '#8791a9', '#eef2fa', '#a3aec5', '#56607a']);
const line = (g, colour, width, make) => {
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.beginPath();
  make();
  g.stroke();
};
const gem = (g, x, y, r) => {
  path(g, [[x, y - r * 1.3], [x + r, y], [x, y + r * 1.3], [x - r, y]]);
  ink(g, BLUE_LIGHT, 1);
};

export function drawPantheonBody(g, front, gz) {
  const cx = front ? 0 : 4.6;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  // the horns, sweeping up and back from his temples
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(side * 16, -13);
    g.quadraticCurveTo(side * 28, -16, side * 26.5, -31);
    g.quadraticCurveTo(side * 21, -22, side * 11, -19.6);
    g.closePath();
    ink(g, silver(g, side * 12, -30, side * 27, -14), 1.6);
  }
  // the armoured egg
  g.beginPath();
  g.ellipse(0, 0, 20.7, 23, 0, 0, TAU);
  ink(g, black(g, -15, -21, 17, 22), 1.8);
  line(g, 'rgba(225, 236, 255, 0.85)', 1.6, () => g.ellipse(0, 0, 17.8, 20, 0, Math.PI * 1.08, Math.PI * 1.34));
  // the plates round his middle, edged in silver, and the stone on his chest
  for (const [y, sag] of [[9.4, 6.4], [15.4, 5]]) {
    const wide = 20.7 * Math.sqrt(1 - (y / 23) ** 2) - 0.6;
    line(g, OUT, W(2.4), () => {
      g.moveTo(-wide, y);
      g.quadraticCurveTo(cx, y + sag, wide, y);
    });
    line(g, '#c3ccdd', 0.8, () => {
      g.moveTo(-wide + 1, y - 0.1);
      g.quadraticCurveTo(cx, y + sag - 0.1, wide - 1, y - 0.1);
    });
  }
  gem(g, cx, 14.6, 2.6);
  // the visor: a dark slot across and down, with nothing to see in it but his eyes
  path(g, [[cx - 14.4, -9.4], [cx - 5, -7.4], [cx, -6], [cx + 5, -7.4], [cx + 14.4, -9.4], [cx + 13, 0.6], [cx + 3, 1.6], [cx + 2, 9.4], [cx - 2, 9.4], [cx - 3, 1.6], [cx - 13, 0.6]]);
  ink(g, VOID, 1.6);
  const ex = (gz && gz[0]) || 0;
  const ey = (gz && gz[1]) || 0;
  for (const side of [-1, 1]) {
    const x = cx + side * 7.4 + ex * 0.7;
    const y = -3.4 + ey * 0.5;
    const glow = g.createRadialGradient(x, y, 0.5, x, y, 6.4);
    glow.addColorStop(0, 'rgba(90, 190, 255, 0.9)');
    glow.addColorStop(1, 'rgba(90, 190, 255, 0)');
    g.fillStyle = glow;
    g.beginPath();
    g.ellipse(x, y, 6.4, 4.6, 0, 0, TAU);
    g.fill();
    path(g, [[x + side * 4.4, y - 3], [x + side * 3, y + 1.6], [x - side * 2.6, y + 2], [x - side * 3.8, y + 0.2]]);
    g.fillStyle = '#e9fbff';
    g.fill();
    line(g, BLUE_LIGHT, 0.8, () => path(g, [[x + side * 4.4, y - 3], [x + side * 3, y + 1.6], [x - side * 2.6, y + 2], [x - side * 3.8, y + 0.2]]));
  }
  // the brow of the helm, pointed down between his eyes, and the ridge over its crown
  path(g, [[-19.6, -9.4], [-18, -13.6], [cx - 3, -14.6], [cx, -18], [cx + 3, -14.6], [18, -13.6], [19.6, -9.4], [cx + 5, -9.6], [cx, -5.4], [cx - 5, -9.6]]);
  ink(g, silver(g, -16, -18, 14, -6), 1.3);
  gem(g, cx, -11.6, 2);
  line(g, OUT, W(1.4), () => {
    g.moveTo(cx * 0.5, -22.6);
    g.lineTo(cx, -17.6);
  });
  // his shoulder plates, each drawn out to a point
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(side * 13, 5);
    g.quadraticCurveTo(side * 20, 0, side * 28, -0.6);
    g.quadraticCurveTo(side * 26, 9, side * 21, 13.6);
    g.quadraticCurveTo(side * 15, 13, side * 13, 5);
    g.closePath();
    ink(g, black(g, side * 14, 0, side * 24, 13), 1.6);
    line(g, '#c3ccdd', 1, () => {
      g.moveTo(side * 15, 5.4);
      g.quadraticCurveTo(side * 20, 2, side * 25.4, 1.4);
    });
  }
}

// his feet, as everyone's are, with their shadow (cold light in it, from the flame)
export function drawPantheonFeet(g, frame) {
  g.save();
  g.translate(1, 28);
  g.scale(1, 0.27);
  const gr = g.createRadialGradient(0, 0, 2, 0, 0, 31);
  gr.addColorStop(0, 'rgba(10, 16, 46, 0.5)');
  gr.addColorStop(1, 'rgba(10, 16, 46, 0)');
  g.fillStyle = gr;
  g.beginPath();
  g.arc(0, 0, 31, 0, TAU);
  g.fill();
  g.restore();
  for (const [x, y] of FEET_POSES[frame]) {
    g.beginPath();
    g.ellipse(x, y + 0.9, 6.6, 3.8, 0, 0, TAU);
    ink(g, black(g, x - 6, y - 3, x + 6, y + 5), 1.3);
  }
}

// the cape that hangs from his shoulders, the colour of night, torn along its foot and lined with blue
export function drawPantheonCape(g) {
  g.lineJoin = 'round';
  path(g, [[-15, -9], [-24, 4], [-32, 24], [-25, 20], [-22, 28], [-15, 21], [-10, 26], [0, 21], [10, 26], [15, 21], [22, 28], [25, 20], [32, 24], [24, 4], [15, -9]]);
  const night = g.createLinearGradient(0, -8, 0, 27);
  night.addColorStop(0, '#141a38');
  night.addColorStop(1, '#24408a');
  ink(g, night, 1.8);
  for (const side of [-1, 1]) {
    line(g, BLUE, 1.5, () => {
      g.moveTo(side * 19, -1);
      g.quadraticCurveTo(side * 26, 10, side * 28.4, 20);
    });
  }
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
    halo.addColorStop(0, 'rgba(90, 170, 255, 0.55)');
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
  glow.addColorStop(0, 'rgba(90, 180, 255, 0.6)');
  glow.addColorStop(1, 'rgba(90, 180, 255, 0)');
  g.fillStyle = glow;
  g.beginPath();
  g.arc(0, 0, 27, 0, TAU);
  g.fill();
  g.restore();
  // the blade
  path(g, [[-5.2, -8], [-5.2, -20], [-6.4, -23], [-5.2, -26], [-5.2, -47], [0, -56], [5.2, -47], [5.2, -26], [6.4, -23], [5.2, -20], [5.2, -8]]);
  ink(g, silver(g, -7, -52, 7, -10), 1.6);
  path(g, [[-1.9, -9], [-1.9, -43], [0, -48], [1.9, -43], [1.9, -9]]);
  ink(g, '#1b2142', 0.9);
  line(g, BLUE_LIGHT, 1.5, () => {
    g.moveTo(0, -12);
    g.lineTo(0, -43);
  });
  // the guard, its arms turned up, with a stone at the heart of it
  g.beginPath();
  g.moveTo(-12.4, -12.6);
  g.quadraticCurveTo(-8, -7.4, 0, -10);
  g.quadraticCurveTo(8, -7.4, 12.4, -12.6);
  g.quadraticCurveTo(11.4, -4, 0, -4);
  g.quadraticCurveTo(-11.4, -4, -12.4, -12.6);
  g.closePath();
  ink(g, black(g, -12, -13, 12, -3), 1.5);
  gem(g, 0, -7.2, 2.2);
  // the grip and pommel
  g.beginPath();
  g.roundRect(-2.1, -4.4, 4.2, 13, 1.4);
  ink(g, '#24408a', 1.2);
  g.beginPath();
  g.arc(0, 10.6, 3.2, 0, TAU);
  ink(g, silver(g, -3, 8, 3, 13), 1.3);
  // his gauntlet
  g.beginPath();
  g.ellipse(0, 1.2, 6.2, 5.4, 0, 0, TAU);
  ink(g, black(g, -5, -4, 5, 6), 1.5);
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
