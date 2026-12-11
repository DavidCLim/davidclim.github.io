import { TAU } from './config.js?v=406';
import { bigEyes } from './art_units.js?v=406';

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

// Captain Saltbeard: kept simple. A see-through green egg with big eyes, a nose, a wide grin in a dark green beard, and the hat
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
  g.save();
  g.shadowColor = SALT.glow;
  g.shadowBlur = 9;
  eggBody(g, SALT.skin, SALT.shade);
  g.restore();
  // the beard: one smooth dark shape from ear to ear, round over the chin
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 20.2, 22.5, 0, 0, TAU);
  g.clip();
  g.beginPath();
  g.moveTo(cx - 24, -1);
  g.quadraticCurveTo(cx - 14, 4, cx - 8, 1.6);
  g.quadraticCurveTo(cx, 3.4, cx + 8, 1.6);
  g.quadraticCurveTo(cx + 14, 4, cx + 24, -1);
  g.lineTo(cx + 26, 30);
  g.lineTo(cx - 26, 30);
  g.closePath();
  g.fillStyle = SALT.beard;
  g.fill();
  g.strokeStyle = LINE;
  g.lineWidth = 1.6;
  g.stroke();
  g.restore();
  // a wide open grin
  g.beginPath();
  g.moveTo(cx - 8, 7);
  g.quadraticCurveTo(cx, 8.4, cx + 8, 7);
  g.quadraticCurveTo(cx + 6, 15.6, cx, 15.6);
  g.quadraticCurveTo(cx - 6, 15.6, cx - 8, 7);
  g.closePath();
  g.fillStyle = SALT.coatDark;
  g.fill();
  g.strokeStyle = LINE;
  g.lineWidth = 1.3;
  g.stroke();
  // a round nose
  g.beginPath();
  g.ellipse(cx + 0.6, 2.4, 3.4, 2.8, 0, 0, TAU);
  g.fillStyle = SALT.nose;
  g.fill();
  g.strokeStyle = LINE;
  g.lineWidth = 1.2;
  g.stroke();
  // his eyes
  bigEyes(g, [cx - 7.4, cx + 7.4], gz, -5, 4.4, 4.6, 1.4, 2.7);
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
