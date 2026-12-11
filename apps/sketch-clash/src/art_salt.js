import { TAU } from './config.js?v=405';
import { bigEyes } from './art_units.js?v=405';

// Captain Saltbeard, a ghost pirate, and his deckhands: pale sea-green eggs. He wears a tricorn hat, an eyepatch and a great
// salt-white beard with barnacles in it, and a dripping navy coat with gold buttons. Drawn side-on like every other egg.

// (classic ghost green, and see-through: the fills carry some alpha so the ground shows faintly through him)
const SALT = { skin: 'rgba(130, 238, 112, 0.6)', shade: 'rgba(38, 168, 62, 0.68)', coat: 'rgba(20, 132, 52, 0.76)', coatDark: 'rgba(10, 92, 36, 0.84)', gold: 'rgba(196, 255, 120, 0.96)', beard: 'rgba(200, 255, 170, 0.86)', beardShade: 'rgba(112, 218, 112, 0.86)', hat: 'rgba(26, 128, 52, 0.84)', drip: 'rgba(130, 255, 110, 0.85)', nose: 'rgba(160, 244, 122, 0.92)', glow: 'rgba(110, 255, 90, 0.95)', pale: 'rgba(226, 255, 200, 0.95)' };
// (every line he is drawn with is a deep green too, like the rest of him)
const LINE = 'rgba(8, 78, 32, 0.9)';

function drip(g, x, y, s = 1) {
  g.beginPath();
  g.moveTo(x, y - 3.2 * s);
  g.quadraticCurveTo(x + 2.6 * s, y + 0.2 * s, x, y + 2.8 * s);
  g.quadraticCurveTo(x - 2.6 * s, y + 0.2 * s, x, y - 3.2 * s);
  g.closePath();
  g.fillStyle = SALT.drip;
  g.fill();
  g.strokeStyle = LINE;
  g.lineWidth = 1;
  g.stroke();
}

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

// a captain's hat: a big bicorne. A crescent brim swept up to a point on each side, a tall dome of a crown rising out of it,
// braid along the edges, an anchor badge on the front and a long plume curling off one side
export function drawTricorn(g, cx) {
  g.save();
  g.translate(cx, -15);
  g.rotate(-0.05);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  // the plume, behind the hat: a long feather sweeping up and over, with its quill and barbs
  const feather = () => {
    g.beginPath();
    g.moveTo(24, -8);
    g.quadraticCurveTo(42, -10, 40, -29);
    g.quadraticCurveTo(44, -19, 33, -13);
    g.quadraticCurveTo(30, -11, 22, -4);
    g.closePath();
  };
  g.save();
  g.shadowColor = SALT.glow;
  g.shadowBlur = 7;
  feather();
  g.fillStyle = 'rgba(150, 255, 120, 0.85)';
  g.fill();
  g.restore();
  feather();
  g.strokeStyle = LINE;
  g.lineWidth = 1.3;
  g.stroke();
  g.strokeStyle = SALT.pale;
  g.lineWidth = 0.9;
  g.beginPath();
  g.moveTo(23, -7);
  g.quadraticCurveTo(38, -10, 40, -26);
  for (const [x0, y0, x1, y1] of [[30, -9, 32, -13], [35, -11, 38, -15], [38, -17, 41, -20], [28, -7, 29, -2], [34, -10, 37, -4]]) {
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
  }
  g.stroke();
  // the crown: a tall dome
  g.save();
  g.shadowColor = SALT.glow;
  g.shadowBlur = 6;
  g.beginPath();
  g.moveTo(-18, -2);
  g.quadraticCurveTo(-19, -20, 0, -23);
  g.quadraticCurveTo(19, -20, 18, -2);
  g.closePath();
  g.fillStyle = SALT.hat;
  g.fill();
  g.restore();
  g.strokeStyle = LINE;
  g.lineWidth = 1.7;
  g.beginPath();
  g.moveTo(-18, -2);
  g.quadraticCurveTo(-19, -20, 0, -23);
  g.quadraticCurveTo(19, -20, 18, -2);
  g.stroke();
  // the brim: a crescent, both ends swept up to points
  g.save();
  g.shadowColor = SALT.glow;
  g.shadowBlur = 6;
  g.beginPath();
  g.moveTo(-33, -10);
  g.quadraticCurveTo(-26, 7, 0, 7);
  g.quadraticCurveTo(26, 7, 33, -10);
  g.quadraticCurveTo(26, -1, 0, -1);
  g.quadraticCurveTo(-26, -1, -33, -10);
  g.closePath();
  g.fillStyle = 'rgba(52, 168, 76, 0.94)';
  g.fill();
  g.restore();
  g.strokeStyle = LINE;
  g.lineWidth = 1.7;
  g.beginPath();
  g.moveTo(-33, -10);
  g.quadraticCurveTo(-26, 7, 0, 7);
  g.quadraticCurveTo(26, 7, 33, -10);
  g.quadraticCurveTo(26, -1, 0, -1);
  g.quadraticCurveTo(-26, -1, -33, -10);
  g.closePath();
  g.stroke();
  // lime braid along the edge of the brim
  g.strokeStyle = SALT.gold;
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(-31.4, -9);
  g.quadraticCurveTo(-25, 5, 0, 5);
  g.quadraticCurveTo(25, 5, 31.4, -9);
  g.stroke();
  // the badge: a round plate with an anchor on it
  g.beginPath();
  g.arc(0, -12, 6.4, 0, TAU);
  g.fillStyle = 'rgba(36, 140, 62, 0.97)';
  g.fill();
  g.strokeStyle = SALT.gold;
  g.lineWidth = 1.5;
  g.stroke();
  g.strokeStyle = SALT.pale;
  g.lineWidth = 1.1;
  g.beginPath();
  g.moveTo(0, -16);
  g.lineTo(0, -8.6);
  g.moveTo(-2.4, -14);
  g.lineTo(2.4, -14);
  g.moveTo(-3.2, -10.6);
  g.quadraticCurveTo(0, -7.4, 3.2, -10.6);
  g.stroke();
  g.restore();
}

// Captain Saltbeard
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
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 20.2, 22.5, 0, 0, TAU);
  g.clip();
  // his coat, buttoned down the front from under the beard
  g.fillStyle = SALT.coat;
  g.beginPath();
  g.moveTo(-26, 9);
  g.quadraticCurveTo(cx, 13, 26, 9);
  g.lineTo(26, 28);
  g.lineTo(-26, 28);
  g.closePath();
  g.fill();
  g.strokeStyle = LINE;
  g.lineWidth = 1.3;
  g.stroke();
  g.strokeStyle = SALT.gold;
  g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(-24, 10.6);
  g.quadraticCurveTo(cx, 14.6, 24, 10.6);
  g.stroke();
  // a belt with a gold buckle
  g.fillStyle = SALT.coatDark;
  g.fillRect(-26, 18.4, 52, 3.4);
  g.fillStyle = SALT.gold;
  g.fillRect(cx - 3, 17.8, 6, 4.6);
  g.restore();
  for (const dx of [-5, 5]) {
    g.beginPath();
    g.arc(cx + dx, 19.4, 1.5, 0, TAU);
    g.fillStyle = SALT.gold;
    g.fill();
  }
  // epaulettes: a fringed lime pad on each shoulder, with a gold edge
  for (const side of [-1, 1]) {
    const ex = cx + side * 19.4;
    g.save();
    g.translate(ex, 5.6);
    g.rotate(side * 0.5);
    for (let i = -2; i <= 2; i++) {
      g.strokeStyle = SALT.gold;
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(i * 1.8, 2);
      g.lineTo(i * 1.9, 6.4);
      g.stroke();
    }
    g.beginPath();
    g.ellipse(0, 0, 5.4, 3, 0, 0, TAU);
    g.fillStyle = 'rgba(40, 150, 64, 0.95)';
    g.fill();
    g.strokeStyle = LINE;
    g.lineWidth = 1.2;
    g.stroke();
    g.strokeStyle = SALT.gold;
    g.lineWidth = 1.1;
    g.beginPath();
    g.ellipse(0, 0, 3.4, 1.7, 0, 0, TAU);
    g.stroke();
    g.restore();
  }
  // water running off him
  drip(g, cx - 12, 24.4, 1);
  drip(g, cx + 1, 25.4, 0.8);
  drip(g, cx + 13, 23.6, 0.9);
  // a nose, over the beard
  g.beginPath();
  g.ellipse(cx + 0.6, -0.6, 3.4, 2.9, 0, 0, TAU);
  g.fillStyle = SALT.nose;
  g.fill();
  g.strokeStyle = LINE;
  g.lineWidth = 1.2;
  g.stroke();
  // the beard: a great scalloped cloud over his chin and down his front, with barnacles in it
  g.beginPath();
  g.moveTo(cx - 17, 1.6);
  g.quadraticCurveTo(cx - 19.6, 9.4, cx - 12, 13.4);
  g.quadraticCurveTo(cx - 9, 19.2, cx - 3, 16);
  g.quadraticCurveTo(cx + 1, 21.2, cx + 5, 16.4);
  g.quadraticCurveTo(cx + 12, 19.2, cx + 13.4, 13);
  g.quadraticCurveTo(cx + 20, 9, cx + 17, 1.6);
  g.quadraticCurveTo(cx + 11, 6.2, cx + 5.4, 3.6);
  g.quadraticCurveTo(cx, 5.4, cx - 5.4, 3.6);
  g.quadraticCurveTo(cx - 11, 6.2, cx - 17, 1.6);
  g.closePath();
  const gr = g.createLinearGradient(0, 2, 0, 20);
  gr.addColorStop(0, SALT.beard);
  gr.addColorStop(1, SALT.beardShade);
  g.fillStyle = gr;
  g.fill();
  g.strokeStyle = LINE;
  g.lineWidth = 1.5;
  g.stroke();
  // the nose again, in front of his moustache, and the moustache's curl
  g.beginPath();
  g.ellipse(cx + 0.6, 0.2, 3.4, 2.9, 0, 0, TAU);
  g.fillStyle = SALT.nose;
  g.fill();
  g.stroke();
  g.strokeStyle = 'rgba(50, 150, 66, 0.85)';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(cx - 6, 8);
  g.quadraticCurveTo(cx - 5.4, 11, cx - 7.4, 13);
  g.moveTo(cx + 6.4, 8.4);
  g.quadraticCurveTo(cx + 7, 11.4, cx + 9.2, 12.8);
  g.stroke();
  // barnacles: little grey cones with a dark mouth, stuck to his beard
  for (const [bx, by, s] of [[cx - 10, 9.4, 1], [cx + 9.4, 7.6, 0.8], [cx - 1, 14, 0.9], [cx + 11.2, 12.2, 0.7]]) {
    g.beginPath();
    g.ellipse(bx, by, 2.6 * s, 2.1 * s, 0, 0, TAU);
    g.fillStyle = 'rgba(150, 224, 130, 0.95)';
    g.fill();
    g.strokeStyle = LINE;
    g.lineWidth = 0.9;
    g.stroke();
    g.beginPath();
    g.ellipse(bx, by - 0.2 * s, 1 * s, 0.7 * s, 0, 0, TAU);
    g.fillStyle = '#0e4020';
    g.fill();
  }
  // his eyes: one under a real leather patch, held by straps over his brow and round his head; thick white brows
  const xs = [cx - 7.4, cx + 7.4];
  bigEyes(g, xs, gz, -6.4, 4.2, 4.3, 1.4, 2.6);
  // (the other eye burns a little green)
  g.strokeStyle = 'rgba(140, 255, 100, 0.9)';
  g.lineWidth = 0.9;
  g.beginPath();
  g.ellipse(xs[1], -6.4, 5.2, 5.3, 0, 0, TAU);
  g.stroke();
  const strap = (w, col) => {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(cx - 21, -7);
    g.lineTo(xs[0] - 3, -8);
    g.moveTo(xs[0] + 2, -10.4);
    g.quadraticCurveTo(cx + 3, -14.8, cx + 20, -15.6);
    g.stroke();
  };
  strap(3.4, LINE);
  strap(1.8, '#0e3a1c');
  // the patch itself: a rounded leather piece, tipped a little, with a shine and a stitch
  g.save();
  g.translate(xs[0] - 0.4, -6.2);
  g.rotate(-0.3);
  g.beginPath();
  g.ellipse(0, 0, 6.6, 5.6, 0, 0, TAU);
  g.fillStyle = '#0a2a14';
  g.fill();
  g.strokeStyle = LINE;
  g.lineWidth = 1.5;
  g.stroke();
  g.strokeStyle = 'rgba(170, 255, 140, 0.6)';
  g.lineWidth = 0.9;
  g.beginPath();
  g.arc(0, 0, 4.2, Math.PI * 1.05, Math.PI * 1.65);
  g.stroke();
  g.strokeStyle = 'rgba(110, 200, 100, 0.75)';
  g.lineWidth = 0.7;
  g.setLineDash([1.2, 1.2]);
  g.beginPath();
  g.ellipse(0, 0, 5, 4.1, 0, 0.3, TAU - 0.3);
  g.stroke();
  g.restore();
  // an old scar down through it
  g.strokeStyle = SALT.pale;
  g.lineWidth = 1.1;
  g.beginPath();
  g.moveTo(xs[0] + 3.4, -14);
  g.lineTo(xs[0] + 1.2, -7);
  g.lineTo(xs[0] - 1.4, 0.6);
  g.stroke();
  // bushy white brow over the good eye
  g.fillStyle = SALT.pale;
  g.strokeStyle = LINE;
  g.lineWidth = 1;
  g.beginPath();
  g.ellipse(xs[1] + 0.4, -12.8, 5.6, 2.2, -0.16, 0, TAU);
  g.fill();
  g.stroke();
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
  // a knuckle guard curving down from the cross-piece, and a bright gem in the pommel
  g.strokeStyle = LINE;
  g.lineWidth = 3.2;
  g.beginPath();
  g.moveTo(-6, -3);
  g.quadraticCurveTo(-8.4, 5, -1.2, 7);
  g.stroke();
  g.strokeStyle = SALT.gold;
  g.lineWidth = 1.6;
  g.stroke();
  g.beginPath();
  g.arc(0, 8, 2.3, 0, TAU);
  g.fillStyle = '#c4ff78';
  g.fill();
  g.strokeStyle = LINE;
  g.lineWidth = 1;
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
