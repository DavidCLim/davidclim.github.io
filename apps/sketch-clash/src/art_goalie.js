// The Goalie's looks: the Soldier himself (the same egg, face, pack and belt), only grey instead of blue, and wearing a
// hockey goalie's helmet with its cage in place of the army one, holding a hockey stick. (Art units: the egg is centred on the origin,
// y down. He is drawn GOALIE.size times the size, so his lines are drawn that much thinner to come out like everyone else's.)
import { TAU, GOALIE } from './config.js?v=694';
import { OUT, drawSoldierTorso } from './sprites.js?v=694';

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
function goalieHelmet(g, cx) {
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
  ink(g, white(g, -27, 4), 1.7);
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
    g.lineWidth = W(width);
    g.beginPath();
    cage();
    g.stroke();
  }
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

// his hockey stick, held where its middle is at the origin: a long shaft with a taped knob, and the blade turned forward
export function drawGoalieStick(g) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const wood = g.createLinearGradient(-3, 0, 3, 0);
  wood.addColorStop(0, '#f1cf8c');
  wood.addColorStop(1, '#c08c43');
  // shaft and blade, in one piece
  g.beginPath();
  g.moveTo(-3, -40);
  g.lineTo(3, -40);
  g.lineTo(3, 9);
  g.quadraticCurveTo(3.4, 11.4, 6, 11.6);
  g.lineTo(17, 12);
  g.quadraticCurveTo(20, 15, 17, 18);
  g.lineTo(2, 18);
  g.quadraticCurveTo(-3, 17.4, -3, 12);
  g.closePath();
  ink(g, wood, 1.6);
  // black tape round the blade, and on the knob at the top
  g.beginPath();
  g.rect(7.4, 12.4, 7.2, 5);
  ink(g, '#2b2b36', 1);
  g.beginPath();
  g.roundRect(-4.2, -43, 8.4, 9, 2.6);
  ink(g, '#2b2b36', 1.5);
}

// the helmet, left behind when he goes down
export function drawGoalieDrop(g) {
  g.scale(0.55, 0.55);
  g.translate(0, 14);
  goalieHelmet(g, 0);
}
