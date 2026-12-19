// Pantheon's looks (an original design): an egg like the rest, a master of weapons. A marble-pale egg with a gold laurel
// round his head and a crimson sash and cape, and five weapons of his that float in a fan behind him. (Art units: the egg
// is centred on the origin, y down. He is drawn PANTHEON.size times the size, so his lines are drawn that much thinner to
// come out like everyone else's.)
import { TAU, PANTHEON } from './config.js?v=669';
import { OUT, FEET_POSES } from './sprites.js?v=669';
import { bigEyes } from './art_units.js?v=669';

const W = (w) => w / PANTHEON.size; // a line as wide as the other units' lines come out

const GOLD = '#f2c14e';
const GOLD_DARK = '#c08a2a';
const STEEL = '#e4e9f4';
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

export function drawPantheonBody(g, front, gz) {
  const cx = front ? 0 : 4.6;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const marble = g.createLinearGradient(0, -23, 0, 23);
  marble.addColorStop(0, '#fffaf0');
  marble.addColorStop(1, '#d9cbac');
  g.beginPath();
  g.ellipse(0, 0, 20.7, 23, 0, 0, TAU);
  ink(g, marble, 1.8);
  // the sash, from one shoulder down to the other hip, edged with gold
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 20.1, 22.4, 0, 0, TAU);
  g.clip();
  path(g, [[-24, 3], [-19, -1], [24, 17], [24, 26], [8, 26]]);
  ink(g, CRIMSON, 1.3);
  g.strokeStyle = GOLD;
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(-21, 3);
  g.lineTo(21, 20);
  g.stroke();
  g.restore();
  // its clasp, a blue stone set in gold
  dot(g, -15.2, 3.4, 4, GOLD, 1.3);
  dot(g, -15.2, 3.4, 1.9, '#3fb8ff', 0.9);
  // his face: big eyes under level brows, and a small sure smile
  bigEyes(g, [cx - 7.2, cx + 7.2], gz, -3.4, 4.4, 4.4, W(1.8), 2.7);
  g.strokeStyle = OUT;
  g.lineWidth = W(2.4);
  g.beginPath();
  for (const side of [-1, 1]) {
    g.moveTo(cx + side * 12, -10.6);
    g.lineTo(cx + side * 3.4, -8.6);
  }
  g.stroke();
  g.lineWidth = W(1.6);
  g.beginPath();
  g.moveTo(cx - 3.6, 4.6);
  g.quadraticCurveTo(cx + 0.6, 7.4, cx + 4.6, 3.8);
  g.stroke();
  // the laurel: two sprays of gold leaves meeting over his brow
  for (const side of [-1, 1]) {
    g.strokeStyle = GOLD_DARK;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(cx * 0.6 + side * 2, -18);
    g.quadraticCurveTo(cx * 0.6 + side * 14, -20, cx * 0.3 + side * 20, -8);
    g.stroke();
    for (const [x, y, turn] of [[6, -18.6, -0.15], [11.4, -17.8, 0.25], [15.8, -15, 0.7], [18.8, -10.6, 1.05]]) {
      for (const [dy, lean] of [[-2.2, -0.55], [1.7, 0.55]]) {
        g.save();
        g.translate(cx * (x > 14 ? 0.35 : 0.6) + side * x, y + dy);
        g.scale(side, 1);
        g.rotate(turn + lean);
        g.beginPath();
        g.moveTo(-3.6, 0);
        g.quadraticCurveTo(0, -2.6, 3.6, 0);
        g.quadraticCurveTo(0, 2.6, -3.6, 0);
        g.closePath();
        ink(g, GOLD, 0.9);
        g.restore();
      }
    }
  }
  dot(g, cx * 0.6, -18.6, 3, CRIMSON, 1.2);
  dot(g, cx * 0.6 - 0.8, -19.4, 0.9, '#ffb3c0', 0);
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
    ink(g, '#8a5a2c', 1.3);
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
      ink(g, side < 0 ? STEEL_DARK : STEEL, 1.4);
    }
    dot(g, 0, -7, 2.6, GOLD);
    dot(g, 0, 15.4, 2, GOLD);
  },
  // the sword
  (g) => {
    path(g, [[-2.8, 4], [-2.8, -11.6], [0, -17], [2.8, -11.6], [2.8, 4]]);
    ink(g, STEEL, 1.4);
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
    ink(g, STEEL, 1.4);
    box(g, -2.4, -5.6, 4.8, 2.8, GOLD, 1.1);
    for (const side of [-1, 1]) {
      path(g, [[side * 1.4, -2.6], [side * 6, 3], [side * 1.4, 1.4]]);
      ink(g, CRIMSON, 1);
    }
  },
  // the war hammer
  (g) => {
    box(g, -1.5, -6, 3, 22, WOOD);
    box(g, -8.6, -15, 17.2, 10, STEEL_DARK, 1.5);
    box(g, -6.4, -15, 3, 10, GOLD, 1);
    box(g, 3.4, -15, 3, 10, GOLD, 1);
    dot(g, 0, 16, 2.1, GOLD);
  },
  // the trident
  (g) => {
    box(g, -1.3, -5, 2.6, 22, GOLD_DARK);
    for (const side of [-1, 1]) {
      path(g, [[side * 5, -5], [side * 5.2, -10.4], [side * 3.6, -10], [side * 6.4, -15.4], [side * 9.2, -10], [side * 7.6, -10.4], [side * 7.6, -3]]);
      ink(g, GOLD, 1.2);
    }
    box(g, -7.6, -5.6, 15.2, 3, GOLD, 1.2);
    path(g, [[-1.4, -5], [-1.4, -12], [-3.6, -11.6], [0, -18], [3.6, -11.6], [1.4, -12], [1.4, -5]]);
    ink(g, GOLD, 1.2);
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
