// The Goalie's looks (an original design), drawn the way the rest of the cast are: a teal egg with the big eyes they all have,
// looking out of a plain white mask, with two leg pads over his skates, a catching glove on one side, and the blocker and
// goalie stick on the other. (Art units: the egg is centred on the origin, y down. He is drawn GOALIE.size times the size, so
// his lines are drawn that much thinner to come out like everyone else's.)
import { TAU, GOALIE } from './config.js?v=689';
import { OUT, FEET_POSES, drawFeet } from './sprites.js?v=689';
import { bigEyes } from './art_units.js?v=689';

const W = (w) => w / GOALIE.size; // a line as wide as the other units' lines come out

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
const teal = (g, y0, y1) => shade(g, y0, y1, '#3fc4bd', '#1f7f86');
const white = (g, y0, y1) => shade(g, y0, y1, '#ffffff', '#cfd6e4');
const line = (g, colour, width, make) => {
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.beginPath();
  make();
  g.stroke();
};
const box = (g, x, y, w, h, r) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};

export function drawGoalieBody(g, front, gz) {
  const cx = front ? 0 : 4.6;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  // the egg himself
  g.beginPath();
  g.ellipse(0, 0, 20.7, 23, 0, 0, TAU);
  ink(g, teal(g, -23, 23), 1.8);
  // the white mask, over the top of him and round his face
  g.beginPath();
  g.moveTo(-18.6, -10);
  g.bezierCurveTo(-17, -29, 17, -29, 18.6, -10);
  g.quadraticCurveTo(20, 0, cx + 10, 5);
  g.quadraticCurveTo(cx, 8.6, cx - 10, 5);
  g.quadraticCurveTo(-20, 0, -18.6, -10);
  g.closePath();
  ink(g, white(g, -26, 7), 1.7);
  // the opening he looks out of
  g.beginPath();
  g.ellipse(cx, -4, 13.4, 8.2, 0, 0, TAU);
  ink(g, '#2b3242', 1.4);
  bigEyes(g, [cx - 6.2, cx + 6.2], gz, -4.6, 4.4, 4.6, W(1.7), 2.8);
  // two bars of the cage, clear of his eyes
  const cage = () => {
    g.moveTo(cx - 11.6, 0.2);
    g.quadraticCurveTo(cx, 3.2, cx + 11.6, 0.2);
    g.moveTo(cx, -12);
    g.lineTo(cx, 4);
  };
  line(g, OUT, W(2.8), cage);
  line(g, '#c3cad8', W(1.1), cage);
}

// his skates, in the same places everyone's feet are, so that he walks without sliding
export function drawGoalieFeet(g, pose) {
  drawFeet(g, FEET_POSES[pose], true, '#2b2b36');
  for (const [x, y] of FEET_POSES[pose]) {
    line(g, OUT, W(3.4), () => {
      g.moveTo(x - 5, y + 5);
      g.lineTo(x + 7, y + 5);
    });
    line(g, '#dfe5f0', W(1.5), () => {
      g.moveTo(x - 5, y + 5);
      g.lineTo(x + 7, y + 5);
    });
  }
}

// the two leg pads, one over each skate
export function drawGoaliePads(g, pose) {
  g.lineCap = 'round';
  FEET_POSES[pose].forEach(([x, y], i) => {
    const left = x - 6 + (i ? 1.5 : -1.5);
    const top = y - 14.6;
    box(g, left, top, 12.4, 16.6, 4.5);
    ink(g, white(g, top, top + 16.6), 1.7);
    line(g, OUT, W(1.2), () => {
      g.moveTo(left + 1, top + 6);
      g.quadraticCurveTo(left + 6.2, top + 7.8, left + 11.4, top + 6);
    });
  });
}

// the catching glove, centred on where it is held
export function drawGoalieGlove(g) {
  g.lineJoin = 'round';
  g.beginPath();
  g.ellipse(-1, -1, 9.4, 10.4, -0.2, 0, TAU);
  ink(g, white(g, -12, 10), 1.7);
  g.beginPath();
  g.ellipse(-2, -2.4, 5, 5.8, -0.2, 0, TAU);
  ink(g, '#2b3242', 1.3);
}

// the goalie stick and the blocker on the hand that holds it, centred on that hand (the blade rests on the ice)
export function drawGoalieStick(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const wood = () => shade(g, -18, 26, '#f1cf8c', '#c99247');
  // the thin shaft above the hand
  box(g, -2, -17, 4, 16, 1.6);
  ink(g, wood(), 1.4);
  // the wide paddle, and the blade turned along the ice
  g.beginPath();
  g.moveTo(-3, 0);
  g.lineTo(3, 0);
  g.lineTo(4.4, 18);
  g.quadraticCurveTo(4.8, 20.4, 7.4, 20.6);
  g.lineTo(17, 21);
  g.quadraticCurveTo(19, 24, 16.6, 26);
  g.lineTo(2, 26);
  g.quadraticCurveTo(-1.6, 25.4, -1.8, 21);
  g.closePath();
  ink(g, wood(), 1.6);
  // the blocker
  box(g, -5.6, -6.4, 11.6, 14, 3.5);
  ink(g, white(g, -6.4, 7.6), 1.7);
}

// the mask, left behind when he goes down
export function drawGoalieDrop(g) {
  g.scale(0.5, 0.5);
  g.translate(0, 12);
  g.beginPath();
  g.ellipse(0, -10, 16, 17, 0, 0, TAU);
  ink(g, white(g, -27, 7), 1.7);
  g.beginPath();
  g.ellipse(0, -6, 11, 8, 0, 0, TAU);
  ink(g, '#2b3242', 1.4);
  line(g, '#c3cad8', W(1.4), () => {
    g.moveTo(-11, -6);
    g.lineTo(11, -6);
    g.moveTo(0, -14);
    g.lineTo(0, 2);
  });
}
