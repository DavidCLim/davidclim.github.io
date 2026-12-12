import { TAU } from './config.js?v=423';
import { bigEyes } from './art_units.js?v=423';

// Captain Saltbeard, a ghost pirate, and his deckhands: green ghost eggs. He wears a big pirate tricorn and a great
// beard. Kept simple, all in see-through ghost green. Drawn side-on like every other egg.

// (classic ghost green, and see-through: the fills carry some alpha so the ground shows faintly through him)
const SALT = { skin: 'rgba(130, 238, 112, 0.6)', shade: 'rgba(38, 168, 62, 0.68)', coat: 'rgba(20, 132, 52, 0.76)', coatDark: 'rgba(10, 92, 36, 0.84)', gold: 'rgba(196, 255, 120, 0.96)', beard: 'rgba(28, 134, 76, 0.94)', beardShade: 'rgba(18, 100, 60, 0.95)', hat: 'rgba(28, 118, 64, 0.92)', drip: 'rgba(130, 255, 110, 0.85)', nose: 'rgba(160, 244, 122, 0.92)', glow: 'rgba(110, 255, 90, 0.95)', pale: 'rgba(226, 255, 200, 0.95)' };
// (every line he is drawn with is a deep green too, like the rest of him)
const LINE = 'rgba(8, 78, 32, 0.9)';

// the egg: see-through green, a green glow, and a dark green line
function eggBody(g, top, bot) {
  const gr = g.createLinearGradient(0, -23, 0, 23);
  gr.addColorStop(0, top);
  gr.addColorStop(1, bot);
  g.fillStyle = gr;
  g.strokeStyle = LINE;
  g.lineWidth = 1.8;
  g.beginPath();
  g.ellipse(0, 0, 20.7, 23, 0, 0, TAU);
  g.fill();
  g.stroke();
}

// his hat: a big pirate tricorn, wide over his eyes, one side of the brim curled up, a pale line running just inside its edge,
// and a little skull and crossbones on the front
function hatShape(g) {
  g.beginPath();
  g.moveTo(-35, 1);
  g.quadraticCurveTo(-37, -9, -27, -9.4);
  g.quadraticCurveTo(-20, -9, -16, -13);
  g.quadraticCurveTo(-8, -27, 4, -26);
  g.quadraticCurveTo(14, -26, 17, -15);
  g.quadraticCurveTo(26, -17, 32, -12);
  g.quadraticCurveTo(39, -9, 37, -1);
  g.quadraticCurveTo(34, 3, 31, 0);
  g.quadraticCurveTo(0, 12, -35, 1);
  g.closePath();
}
export function drawTricorn(g, cx) {
  g.save();
  g.translate(cx, -14);
  g.rotate(-0.04);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.save();
  g.shadowColor = SALT.glow;
  g.shadowBlur = 6;
  hatShape(g);
  g.fillStyle = SALT.hat;
  g.fill();
  g.restore();
  g.strokeStyle = LINE;
  g.lineWidth = 1.8;
  hatShape(g);
  g.stroke();
  // the pale line just inside the edge
  g.save();
  g.translate(0, -0.6);
  g.scale(0.93, 0.88);
  g.strokeStyle = SALT.gold;
  g.lineWidth = 1.5;
  hatShape(g);
  g.stroke();
  g.restore();
  // skull and crossbones
  g.strokeStyle = LINE;
  g.lineWidth = 3.6;
  g.beginPath();
  g.moveTo(-6.4, -12);
  g.lineTo(6.4, -4.6);
  g.moveTo(6.4, -12);
  g.lineTo(-6.4, -4.6);
  g.stroke();
  g.strokeStyle = SALT.pale;
  g.lineWidth = 1.9;
  g.stroke();
  g.beginPath();
  g.arc(0, -13.4, 4.4, 0, TAU);
  g.fillStyle = SALT.pale;
  g.fill();
  g.strokeStyle = LINE;
  g.lineWidth = 1.2;
  g.stroke();
  g.fillStyle = LINE;
  g.beginPath();
  g.arc(-1.8, -13.8, 1, 0, TAU);
  g.arc(1.8, -13.8, 1, 0, TAU);
  g.fill();
  g.restore();
}

// Captain Saltbeard: a stern old sea captain. A see-through green egg inside a tall-collared coat, narrowed eyes under the
// hat, a long dark beard and moustache, a belt, and a pair of epaulettes
export function drawSaltBody(g, front, gz) {
  const cx = front ? 0 : 4.6;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  // a soft green glow all round him
  const aura = g.createRadialGradient(0, 2, 8, 0, 2, 36);
  aura.addColorStop(0, 'rgba(110, 255, 90, 0.44)');
  aura.addColorStop(1, 'rgba(110, 255, 90, 0)');
  g.fillStyle = aura;
  g.beginPath();
  g.arc(0, 2, 36, 0, TAU);
  g.fill();
  // the tall collar of his coat, flaring out behind his head on each side
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(side * 10, 13);
    g.quadraticCurveTo(side * 23, 8, side * 29.4, -7);
    g.quadraticCurveTo(side * 32, 8, side * 20.4, 19);
    g.closePath();
    g.fillStyle = SALT.coatDark;
    g.fill();
    g.strokeStyle = LINE;
    g.lineWidth = 1.6;
    g.stroke();
    g.beginPath();
    g.moveTo(side * 15, 11);
    g.quadraticCurveTo(side * 23.6, 6, side * 27.4, -2);
    g.quadraticCurveTo(side * 28, 8, side * 20, 15.6);
    g.closePath();
    g.fillStyle = SALT.coat;
    g.fill();
  }
  g.save();
  g.shadowColor = SALT.glow;
  g.shadowBlur = 9;
  eggBody(g, SALT.skin, SALT.shade);
  g.restore();
  // the coat over his belly: lapels opening on a pale shirt, a belt and its buckle
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 20.2, 22.5, 0, 0, TAU);
  g.clip();
  g.fillStyle = SALT.coat;
  g.beginPath();
  g.moveTo(-26, 9.4);
  g.quadraticCurveTo(cx, 12.4, 26, 9.4);
  g.lineTo(26, 28);
  g.lineTo(-26, 28);
  g.closePath();
  g.fill();
  g.strokeStyle = LINE;
  g.lineWidth = 1.3;
  g.stroke();
  g.fillStyle = SALT.pale;
  g.beginPath();
  g.moveTo(cx - 7.6, 10.4);
  g.quadraticCurveTo(cx, 11.8, cx + 7.6, 10.4);
  g.lineTo(cx, 24);
  g.closePath();
  g.fill();
  g.stroke();
  g.strokeStyle = SALT.gold;
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(cx - 9.2, 11.4);
  g.lineTo(cx - 1.2, 24);
  g.moveTo(cx + 9.2, 11.4);
  g.lineTo(cx + 1.2, 24);
  g.stroke();
  g.fillStyle = SALT.coatDark;
  g.fillRect(-26, 18.6, 52, 3.4);
  g.strokeStyle = LINE;
  g.lineWidth = 1;
  g.strokeRect(-26, 18.6, 52, 3.4);
  g.fillStyle = SALT.gold;
  g.fillRect(cx - 3, 17.8, 6, 5);
  g.strokeRect(cx - 3, 17.8, 6, 5);
  g.restore();
  // epaulettes on the shoulders
  for (const side of [-1, 1]) {
    g.save();
    g.translate(cx + side * 19, 5.4);
    g.rotate(side * 0.55);
    g.beginPath();
    g.ellipse(0, 0, 5.2, 2.9, 0, 0, TAU);
    g.fillStyle = SALT.coatDark;
    g.fill();
    g.strokeStyle = LINE;
    g.lineWidth = 1.2;
    g.stroke();
    g.strokeStyle = SALT.gold;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(-3.4, 2.2);
    g.lineTo(-3.4, 6);
    g.moveTo(0, 2.9);
    g.lineTo(0, 6.6);
    g.moveTo(3.4, 2.2);
    g.lineTo(3.4, 6);
    g.stroke();
    g.restore();
  }
  // the beard: long and dark, ending in points, with a few pale strands in it
  g.beginPath();
  g.moveTo(cx - 19, -0.5);
  g.quadraticCurveTo(cx - 21, 10, cx - 13, 15);
  g.quadraticCurveTo(cx - 9, 20.4, cx - 4.6, 16.6);
  g.quadraticCurveTo(cx, 23.6, cx + 4.6, 16.6);
  g.quadraticCurveTo(cx + 9, 20.4, cx + 13, 15);
  g.quadraticCurveTo(cx + 21, 10, cx + 19, -0.5);
  g.quadraticCurveTo(cx + 12, 5.6, cx + 5, 3.4);
  g.quadraticCurveTo(cx, 5.2, cx - 5, 3.4);
  g.quadraticCurveTo(cx - 12, 5.6, cx - 19, -0.5);
  g.closePath();
  g.fillStyle = SALT.beard;
  g.fill();
  g.strokeStyle = LINE;
  g.lineWidth = 1.6;
  g.stroke();
  g.strokeStyle = 'rgba(150, 240, 150, 0.7)';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(cx - 11, 8);
  g.quadraticCurveTo(cx - 10.4, 12, cx - 12, 14.4);
  g.moveTo(cx - 4, 11);
  g.quadraticCurveTo(cx - 3.4, 15, cx - 4.4, 17.4);
  g.moveTo(cx + 5, 11);
  g.quadraticCurveTo(cx + 5.6, 15, cx + 4.6, 17.4);
  g.moveTo(cx + 11.6, 8);
  g.quadraticCurveTo(cx + 12, 12, cx + 10.6, 14.4);
  g.stroke();
  // a thick moustache over a stern, flat mouth
  g.fillStyle = SALT.beardShade;
  g.strokeStyle = LINE;
  g.lineWidth = 1.3;
  for (const side of [-1, 1]) {
    g.beginPath();
    g.ellipse(cx + side * 4.8, 6.4, 5.2, 2.4, side * 0.3, 0, TAU);
    g.fill();
    g.stroke();
  }
  // a round nose
  g.beginPath();
  g.ellipse(cx + 0.6, 2.2, 3.4, 2.8, 0, 0, TAU);
  g.fillStyle = SALT.nose;
  g.fill();
  g.strokeStyle = LINE;
  g.lineWidth = 1.2;
  g.stroke();
  // narrowed eyes, glaring from under the hat
  bigEyes(g, [cx - 7.4, cx + 7.4], gz, -4.4, 4.4, 4.6, 1.4, 2.7, true);
  drawTricorn(g, cx - 0.4);
}

// a curved cutlass, the grip at the origin, the blade straight up
export function drawSaltCutlass(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  // the blade: a curve, thick at the base and tapering to a point
  g.beginPath();
  g.moveTo(-2, -3);
  g.quadraticCurveTo(-5, -20, 4, -38);
  g.quadraticCurveTo(5, -22, 2.6, -3);
  g.closePath();
  g.save();
  g.shadowColor = SALT.glow;
  g.shadowBlur = 7;
  g.fillStyle = 'rgba(190, 255, 160, 0.92)';
  g.fill();
  g.restore();
  g.strokeStyle = LINE;
  g.lineWidth = 1.5;
  g.stroke();
  g.strokeStyle = SALT.pale;
  g.lineWidth = 0.9;
  g.beginPath();
  g.moveTo(-0.6, -6);
  g.quadraticCurveTo(-2.4, -20, 2.4, -32);
  g.stroke();
  // the guard and the grip
  g.fillStyle = SALT.gold;
  g.strokeStyle = LINE;
  g.lineWidth = 1.4;
  g.beginPath();
  g.roundRect(-6, -4.6, 12, 3.4, 1.4);
  g.fill();
  g.stroke();
  g.fillStyle = '#1c6a34';
  g.beginPath();
  g.roundRect(-1.8, -1.4, 3.6, 8, 1.4);
  g.fill();
  g.stroke();
}

// an anchor, small, the ring at the top at the origin
export function drawSaltAnchor(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const line = (wide, col) => {
    g.strokeStyle = col;
    g.lineWidth = wide;
    g.beginPath();
    g.arc(0, -2, 2.2, 0, TAU);
    g.moveTo(0, 0.2);
    g.lineTo(0, 15);
    g.moveTo(-4.4, 4);
    g.lineTo(4.4, 4);
    g.moveTo(-9, 9.6);
    g.quadraticCurveTo(-8, 17, 0, 16.6);
    g.quadraticCurveTo(8, 17, 9, 9.6);
    g.stroke();
  };
  line(4.4, LINE);
  line(2.4, '#a6f08a');
}

// A deckhand: a smaller green-white egg in a striped shirt with a red bandana, grinning
export function drawDeckBody(g, front, gz) {
  const cx = front ? 0 : 4.6;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.save();
  g.shadowColor = 'rgba(110, 255, 90, 0.85)';
  g.shadowBlur = 6;
  eggBody(g, 'rgba(150, 242, 120, 0.62)', 'rgba(46, 176, 66, 0.7)');
  g.restore();
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 20.2, 22.5, 0, 0, TAU);
  g.clip();
  g.fillStyle = 'rgba(206, 255, 178, 0.82)';
  g.fillRect(-26, 8, 52, 24);
  g.fillStyle = 'rgba(20, 128, 52, 0.85)';
  for (let i = 0; i < 4; i++) g.fillRect(-26, 10 + i * 6, 52, 2.8);
  g.strokeStyle = LINE;
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(-26, 8);
  g.quadraticCurveTo(cx, 11, 26, 8);
  g.stroke();
  g.restore();
  const xs = [cx - 7, cx + 7];
  bigEyes(g, xs, gz, -4.4, 4.3, 4.4, 1.4, 2.6);
  g.strokeStyle = LINE;
  g.lineWidth = 1.4;
  g.beginPath();
  g.arc(cx + 0.4, 3.4, 3.8, Math.PI * 0.15, Math.PI * 0.85);
  g.stroke();
  // the bandana, tied at the side
  g.beginPath();
  g.moveTo(cx - 20, -8);
  g.quadraticCurveTo(cx, -26, cx + 20, -8);
  g.quadraticCurveTo(cx, -14, cx - 20, -8);
  g.closePath();
  g.fillStyle = 'rgba(34, 150, 62, 0.92)';
  g.fill();
  g.strokeStyle = LINE;
  g.lineWidth = 1.5;
  g.stroke();
  g.beginPath();
  g.moveTo(cx - 19, -11);
  g.lineTo(cx - 28, -9);
  g.lineTo(cx - 25, -16);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = SALT.pale;
  for (const [dx, dy] of [[-8, -14], [0, -16.6], [8, -14]]) {
    g.beginPath();
    g.arc(cx + dx, dy, 1.1, 0, TAU);
    g.fill();
  }
}

// the little cutlass of a deckhand
export function drawDeckSword(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-1.6, -2);
  g.quadraticCurveTo(-3.4, -12, 2.4, -21);
  g.quadraticCurveTo(3, -12, 1.8, -2);
  g.closePath();
  g.fillStyle = 'rgba(190, 255, 160, 0.95)';
  g.fill();
  g.strokeStyle = LINE;
  g.lineWidth = 1.3;
  g.stroke();
  g.fillStyle = '#1c6a34';
  g.beginPath();
  g.roundRect(-3.4, -3, 7, 2.6, 1);
  g.fill();
  g.stroke();
  g.beginPath();
  g.roundRect(-1.2, -0.6, 2.4, 5, 1);
  g.fill();
  g.stroke();
}

// What Saltbeard drops: his tricorn, on the ground. And the deckhand's bandana
export function saltDrop(g) {
  g.scale(0.5, 0.5);
  g.translate(0, 14);
  drawTricorn(g, 0);
}
export function deckDrop(g) {
  g.beginPath();
  g.moveTo(-9, -3);
  g.quadraticCurveTo(0, -11, 9, -3);
  g.quadraticCurveTo(0, -1, -9, -3);
  g.closePath();
  g.fillStyle = 'rgba(34, 150, 62, 0.92)';
  g.fill();
  g.strokeStyle = LINE;
  g.lineWidth = 1.3;
  g.stroke();
}
