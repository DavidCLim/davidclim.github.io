// The Goalie's looks: the Soldier himself (the same egg, face, pack and belt), only grey instead of blue, and wearing a
// hockey goalie's helmet with its cage in place of the army one, holding a hockey stick. (Art units: the egg is centred on the origin,
// y down. He is drawn GOALIE.size times the size, so his lines are drawn that much thinner to come out like everyone else's.)
import { TAU, GOALIE } from './config.js?v=760';
import { OUT, drawSoldierTorso } from './sprites.js?v=760';

const W = (w) => w / GOALIE.size; // a line as wide as the other units' lines come out

const ink = (g, fill, width = 1.6) => {
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = W(width);
  g.strokeStyle = OUT;
  g.lineJoin = 'round';
  g.stroke();
};
const white = (g, y0, y1) => {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, '#ffffff');
  gr.addColorStop(1, '#cdd4e2');
  return gr;
};

// the helmet: a white shell down over his ears, and the cage across his face. `cx` is the middle of his face.
const BIG = 1.14; // how much bigger than his head's own size it is drawn
function goalieHelmet(g, cx) {
  g.save();
  g.translate(cx, -3);
  g.scale(BIG, BIG);
  g.translate(-cx, 3);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(-21.2, -10);
  g.bezierCurveTo(-20.5, -32.5, 20.5, -32.5, 21.2, -10);
  g.quadraticCurveTo(22.6, 3.4, 17.6, 3.6);
  g.quadraticCurveTo(cx + 12.6, 3, cx + 13.4, -9.6);
  g.quadraticCurveTo(cx, -13.6, cx - 13.4, -9.6);
  g.quadraticCurveTo(cx - 12.6, 3, Math.min(-16.4, cx - 16), 3.6);
  g.quadraticCurveTo(-22.6, 3.4, -21.2, -10);
  g.closePath();
  ink(g, white(g, -27, 4), 1.7 / BIG);
  // air slots along the top
  g.fillStyle = '#2b3242';
  for (const at of [-6, 0, 6]) {
    g.beginPath();
    g.ellipse(cx * 0.6 + at, -20 + Math.abs(at) * 0.18, 1.4, 3, at * 0.05, 0, TAU);
    g.fill();
  }
  // the cage
  const cage = () => {
    g.moveTo(cx - 13.4, -9.6);
    g.bezierCurveTo(cx - 13.6, 13, cx + 13.6, 13, cx + 13.4, -9.6);
    g.moveTo(cx - 12, 1.6);
    g.quadraticCurveTo(cx, 3.2, cx + 12, 1.6);
    g.moveTo(cx, -11.4);
    g.lineTo(cx, 2.4);
    g.moveTo(cx - 6, 2.4);
    g.lineTo(cx - 5, 8);
    g.moveTo(cx + 6, 2.4);
    g.lineTo(cx + 5, 8);
  };
  for (const [colour, width] of [[OUT, 2.5], ['#c3cad8', 0.9]]) {
    g.strokeStyle = colour;
    g.lineWidth = W(width) / BIG;
    g.beginPath();
    cage();
    g.stroke();
  }
  g.restore();
}

export function drawGoalieBody(g, front, gz) {
  drawSoldierTorso(g, front, gz, {
    top: '#b4bac6',
    bottom: '#808694',
    blanket: '#6c727f',
    thin: 1 / GOALIE.size,
    helmet: () => goalieHelmet(g, front ? 0 : 4.4),
  });
}

// his hockey stick, held where its middle is at the origin: a long thin black shaft with red chevrons down the top of it, and
// a flat curved blade turned back along the ice
export function drawGoalieStick(g) {
  g.scale(-1, 1); // (the blade turned forward)
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const shape = () => {
    g.beginPath();
    g.moveTo(-2.3, -50);
    g.lineTo(2.3, -50);
    g.lineTo(2.3, 9);
    g.quadraticCurveTo(2.2, 17.8, -5.5, 18.4);
    g.lineTo(-18, 19);
    g.quadraticCurveTo(-23.6, 18, -21.4, 13.4); // the toe
    g.lineTo(-8, 13);
    g.quadraticCurveTo(-2.3, 11.8, -2.3, 6);
    g.closePath();
  };
  shape();
  ink(g, '#2a2b33', 1.6);
  g.save();
  shape();
  g.clip();
  g.fillStyle = '#c22332';
  for (let y = -49; y < -14; y += 6.4) {
    g.beginPath();
    g.moveTo(-3, y);
    g.lineTo(0, y + 3);
    g.lineTo(3, y);
    g.lineTo(3, y + 3.6);
    g.lineTo(0, y + 6.6);
    g.lineTo(-3, y + 3.6);
    g.closePath();
    g.fill();
  }
  // a pale flash where the maker's lettering would be, and the grey face of the blade
  g.fillStyle = '#e9ecf2';
  g.fillRect(-0.8, -12, 1.6, 13);
  g.fillStyle = '#5b5e68';
  g.fillRect(-23, 14.6, 19, 2.6);
  g.restore();
  shape();
  g.lineWidth = W(1.6);
  g.strokeStyle = OUT;
  g.stroke();
}

// the helmet, left behind when he goes down
export function drawGoalieDrop(g) {
  g.scale(0.55, 0.55);
  g.translate(0, 14);
  goalieHelmet(g, 0);
}
