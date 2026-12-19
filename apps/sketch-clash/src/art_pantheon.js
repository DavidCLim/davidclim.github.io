// Pantheon's looks (an original design): an egg like the rest, a knight and master of weapons. All in polished steel: a helm
// open at the face, with a crimson plume and a gold band, a breastplate and round shoulder plates, a crimson cape, steel boots,
// and his weapons floating in a fan behind him. (Art units: the egg is centred on the origin, y down. He is drawn PANTHEON.size
// times the size, so his lines are drawn that much thinner to come out like everyone else's.)
import { TAU, PANTHEON } from './config.js?v=671';
import { OUT, FEET_POSES } from './sprites.js?v=671';
import { bigEyes } from './art_units.js?v=671';

const W = (w) => w / PANTHEON.size; // a line as wide as the other units' lines come out

const GOLD = '#f2c14e';
const GOLD_DARK = '#c08a2a';
const STEEL_DARK = '#a7b0c8';
const WOOD = '#8a5634';
const CRIMSON = '#a32238';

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
const box = (g, x, y, w, h, fill, width = 1.3) => {
  g.beginPath();
  g.roundRect(x, y, w, h, Math.min(w, h) * 0.3);
  ink(g, fill, width);
};
const dot = (g, x, y, r, fill, width = 1.1) => {
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  ink(g, fill, width);
};

// polished steel: bright and dark bands across it, as metal catches the light
const steel = (g, x0, y0, x1, y1) => {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  for (const [at, colour] of [[0, '#ffffff'], [0.24, '#c3ccdd'], [0.42, '#8791a9'], [0.56, '#eef2fa'], [0.72, '#a3aec5'], [1, '#56607a']]) gr.addColorStop(at, colour);
  return gr;
};
const rivet = (g, x, y) => dot(g, x, y, 1.05, '#eef2fa', 0.7);
const shine = (g, width, make) => {
  g.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  g.lineWidth = width;
  g.beginPath();
  make();
  g.stroke();
};

export function drawPantheonBody(g, front, gz) {
  const cx = front ? 0 : 4.6;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  // the plume, sweeping back off the top of his helm
  path(g, [[cx * 0.5 + 2, -22], [cx * 0.5 + 4, -31], [cx * 0.5 - 3, -37.6], [-12, -39], [-20, -35], [-25, -26], [-19.4, -29], [-19, -23.6], [-13.6, -29], [-9, -24], [cx * 0.5 - 4, -21]]);
  const feather = g.createLinearGradient(0, -39, 0, -21);
  feather.addColorStop(0, '#e8455c');
  feather.addColorStop(1, '#8f1a2e');
  ink(g, feather, 1.6);
  g.strokeStyle = '#ff8a98';
  g.lineWidth = 0.9;
  g.beginPath();
  g.moveTo(0, -31);
  g.quadraticCurveTo(-10, -36, -19, -31);
  g.stroke();
  // the armoured egg
  g.beginPath();
  g.ellipse(0, 0, 20.7, 23, 0, 0, TAU);
  ink(g, steel(g, -15, -21, 17, 22), 1.8);
  shine(g, 1.7, () => g.ellipse(0, 0, 17.6, 19.8, 0, Math.PI * 1.08, Math.PI * 1.36));
  // the gorget and the ridge down his breastplate
  g.strokeStyle = OUT;
  g.lineWidth = W(1.2);
  g.beginPath();
  g.moveTo(-18.6, 10.2);
  g.quadraticCurveTo(cx, 16.4, 18.6, 10.2);
  g.moveTo(cx, 13.6);
  g.lineTo(cx * 0.6, 22.4);
  g.stroke();
  // a gold crest on his chest
  path(g, [[cx - 4.6, 14.4], [cx + 4.6, 14.4], [cx + 4, 18.4], [cx, 21.6], [cx - 4, 18.4]]);
  ink(g, GOLD, 1.1);
  dot(g, cx, 17.2, 1.5, CRIMSON, 0.7);
  // the face, in the opening of the helm
  const face = () => path(g, [[cx - 13.4, -9.6], [cx + 13.4, -9.6], [cx + 13, 3.4], [cx + 7, 9.6], [cx - 7, 9.6], [cx - 13, 3.4]]);
  face();
  ink(g, '#f4dcc0', 1.5);
  g.save();
  face();
  g.clip();
  g.fillStyle = 'rgba(70, 60, 90, 0.28)';
  g.fillRect(cx - 14, -10, 28, 3.6);
  g.restore();
  bigEyes(g, [cx - 7.2, cx + 7.2], gz, -2.8, 4.4, 4.4, W(1.8), 2.7);
  g.strokeStyle = OUT;
  g.lineWidth = W(2.4);
  g.beginPath();
  for (const side of [-1, 1]) {
    g.moveTo(cx + side * 11.6, -8.8);
    g.lineTo(cx + side * 3.6, -7);
  }
  g.stroke();
  g.lineWidth = W(1.6);
  g.beginPath();
  g.moveTo(cx - 3.4, 5.8);
  g.quadraticCurveTo(cx + 0.6, 7.8, cx + 4.4, 5);
  g.stroke();
  // the nose guard, and the gold band round the helm with its rivets
  path(g, [[cx - 1.8, -11], [cx + 1.8, -11], [cx + 1.3, -0.4], [cx, 1], [cx - 1.3, -0.4]]);
  ink(g, steel(g, cx - 2, -10, cx + 2, 1), 1);
  path(g, [[-19.4, -8.6], [-18.4, -12.8], [cx, -16], [18.4, -12.8], [19.4, -8.6], [cx, -10.6]]);
  ink(g, GOLD, 1.2);
  for (const x of [-12.6, -5.4, 5.4, 12.6]) rivet(g, x + cx * 0.6, -12.4 + Math.abs(x) * 0.1);
  // the comb over the crown, and a light on the dome
  g.strokeStyle = OUT;
  g.lineWidth = W(1.2);
  g.beginPath();
  g.moveTo(cx * 0.5, -22.6);
  g.quadraticCurveTo(cx * 0.8 + 1.4, -18, cx, -14.6);
  g.stroke();
  shine(g, 1.3, () => {
    g.moveTo(cx - 11, -16.4);
    g.quadraticCurveTo(cx - 7, -19.8, cx - 2.6, -20.6);
  });
  // the round plates on his shoulders
  for (const side of [-1, 1]) {
    g.beginPath();
    g.ellipse(side * 17.6, 8.6, 6.4, 6, side * 0.3, 0, TAU);
    ink(g, steel(g, side * 17.6 - 5, 3, side * 17.6 + 5, 14), 1.5);
    g.strokeStyle = GOLD;
    g.lineWidth = 1.2;
    g.beginPath();
    g.ellipse(side * 17.6, 8.6, 4, 3.7, side * 0.3, 0, TAU);
    g.stroke();
    rivet(g, side * 17.6, 8.6);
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
    ink(g, steel(g, x - 6, y - 3, x + 6, y + 5), 1.3);
  }
}

// the cape that hangs from his shoulders, crimson lined with gold
export function drawPantheonCape(g) {
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(-15, -9);
  g.quadraticCurveTo(-27, 6, -31, 23);
  g.quadraticCurveTo(-22, 19.6, -17, 25);
  g.quadraticCurveTo(-8, 20, 0, 25.6);
  g.quadraticCurveTo(8, 20, 17, 25);
  g.quadraticCurveTo(22, 19.6, 31, 23);
  g.quadraticCurveTo(27, 6, 15, -9);
  g.closePath();
  ink(g, CRIMSON, 1.8);
  g.strokeStyle = GOLD;
  g.lineWidth = 1.6;
  g.beginPath();
  for (const side of [-1, 1]) {
    g.moveTo(side * 19, -1);
    g.quadraticCurveTo(side * 25, 9, side * 27.4, 19.4);
  }
  g.stroke();
}

// ---------------------------------------------------------------- his weapons (each drawn point up, about its middle)
const WEAPONS = [
  // the axe
  (g) => {
    box(g, -1.4, -11, 2.8, 26, WOOD);
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(side * 1.2, -11.6);
      g.quadraticCurveTo(side * 6, -11.6, side * 9.4, -15);
      g.quadraticCurveTo(side * 12.6, -7, side * 9.4, 1);
      g.quadraticCurveTo(side * 6, -2.4, side * 1.2, -2.4);
      g.closePath();
      ink(g, steel(g, side * 2, -14, side * 11, 0), 1.4);
    }
    dot(g, 0, -7, 2.6, GOLD);
    dot(g, 0, 15.4, 2, GOLD);
  },
  // the sword
  (g) => {
    path(g, [[-2.8, 4], [-2.8, -11.6], [0, -17], [2.8, -11.6], [2.8, 4]]);
    ink(g, steel(g, -4, -16, 4, 4), 1.4);
    g.strokeStyle = STEEL_DARK;
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(0, -12);
    g.lineTo(0, 2);
    g.stroke();
    box(g, -6.6, 3.4, 13.2, 3, GOLD);
    box(g, -1.5, 6.4, 3, 7, WOOD);
    dot(g, 0, 14.6, 2.2, GOLD);
  },
  // the spear
  (g) => {
    box(g, -1.2, -7, 2.4, 24, WOOD);
    path(g, [[0, -18], [4.2, -10], [0, -4.6], [-4.2, -10]]);
    ink(g, steel(g, -4, -18, 4, -5), 1.4);
    box(g, -2.4, -5.6, 4.8, 2.8, GOLD, 1.1);
    for (const side of [-1, 1]) {
      path(g, [[side * 1.4, -2.6], [side * 6, 3], [side * 1.4, 1.4]]);
      ink(g, CRIMSON, 1);
    }
  },
  // the war hammer
  (g) => {
    box(g, -1.5, -6, 3, 22, WOOD);
    box(g, -8.6, -15, 17.2, 10, steel(g, -8, -15, 8, -5), 1.5);
    box(g, -6.4, -15, 3, 10, GOLD, 1);
    box(g, 3.4, -15, 3, 10, GOLD, 1);
    dot(g, 0, 16, 2.1, GOLD);
  },
  // the shield
  (g) => {
    const face = (s) => path(g, [[-10 * s, -12 * s], [0, -14.4 * s], [10 * s, -12 * s], [9 * s, 2 * s], [0, 14.6 * s], [-9 * s, 2 * s]]);
    face(1);
    ink(g, steel(g, -10, -13, 10, 13), 1.6);
    face(0.66);
    ink(g, CRIMSON, 1);
    box(g, -1.3, -8, 2.6, 15, GOLD, 0.9);
    box(g, -5.4, -4.6, 10.8, 2.6, GOLD, 0.9);
  },
];
export const PANTHEON_ARMS = WEAPONS.length;

// one of them, in the soft gold light that holds it up
export function drawPantheonWeapon(g, i) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const glow = g.createRadialGradient(0, 0, 2, 0, 0, 18);
  glow.addColorStop(0, 'rgba(255, 205, 80, 0.55)');
  glow.addColorStop(1, 'rgba(255, 205, 80, 0)');
  g.fillStyle = glow;
  g.beginPath();
  g.ellipse(0, 0, 13, 19, 0, 0, TAU);
  g.fill();
  WEAPONS[i](g);
}

// what falls from him: one of the leaves of his laurel
export function drawPantheonDrop(g) {
  g.scale(0.7, 0.7);
  g.translate(0, 8);
  g.beginPath();
  g.moveTo(-16, -6);
  g.quadraticCurveTo(0, -20, 16, -6);
  g.quadraticCurveTo(0, 8, -16, -6);
  g.closePath();
  g.fillStyle = GOLD;
  g.fill();
  g.lineWidth = 1.8;
  g.strokeStyle = OUT;
  g.stroke();
}
