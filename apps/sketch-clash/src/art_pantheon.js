// Pantheon's looks (an original design): a tall tribal hunter, built the way MechaZaur is: a broad egg for his body with a
// black cat-pelt hood, a necklace of fangs, a belt hung with tusks and a fur kilt, and long legs and heavy arms painted live so
// that they can move. (Art units: the body egg is centred on the origin, y down, facing +x. He is drawn PANTHEON.size
// times the size, so his lines are drawn that much thinner to come out like everyone else's.)
import { TAU, K, PANTHEON } from './config.js?v=664';
import { OUT } from './sprites.js?v=664';
import { bigEyes } from './art_units.js?v=664';

export const PANTHEON_LIFT = 16; // how much higher his legs carry his body
const W = (w) => w / PANTHEON.size; // a line as wide as the other units' lines come out

const SKIN = '#b07650';
const SKIN_LIGHT = '#c98d63';
const SKIN_DARK = '#6a432c';
const SKIN_FAR = '#85583a';
const FUR = '#2b2631';
const FUR_LIGHT = '#4a4352';
const FUR_FAR = '#221e27';
const BONE = '#f1e8d2';
const BONE_FAR = '#cfc6b0';
const LEATHER = '#3d2c24';

const lerp = (a, b, t) => a + (b - a) * t;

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

// ---------------------------------------------------------------- the body
// (the body, hood and kilt; the arms and legs are drawn live, below)
export function drawPantheonTorso(g, gz) {
  const cx = 4.6;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  // the ears of the pelt, behind the head
  for (const side of [-1, 1]) {
    path(g, [[cx + side * 6, -21], [cx + side * 10.5, -35], [cx + side * 19.5, -16]]);
    ink(g, FUR, 1.6);
    path(g, [[cx + side * 9, -22], [cx + side * 11.4, -30], [cx + side * 16, -18.4]]);
    ink(g, '#6e5472', 0.7);
  }
  // the body
  const skin = g.createLinearGradient(0, -26, 0, 26);
  skin.addColorStop(0, SKIN_LIGHT);
  skin.addColorStop(1, SKIN_DARK);
  g.beginPath();
  g.ellipse(0, 0, 21.5, 26, 0, 0, TAU);
  g.fillStyle = skin;
  g.fill();
  g.lineWidth = W(1.8);
  g.strokeStyle = OUT;
  g.stroke();
  // the muscles of his chest and belly
  g.strokeStyle = SKIN_DARK;
  g.lineWidth = W(0.9);
  g.beginPath();
  for (const side of [-1, 1]) {
    g.moveTo(cx * 0.4 + side * 1, 8);
    g.quadraticCurveTo(cx * 0.4 + side * 9, 14, cx * 0.4 + side * 15, 9);
  }
  g.moveTo(cx * 0.4, 9);
  g.lineTo(cx * 0.4, 15);
  g.stroke();

  // the belt, with a tusk hung from each side
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 21.5, 26, 0, 0, TAU);
  g.clip();
  g.beginPath();
  g.rect(-26, 15.4, 52, 5);
  ink(g, LEATHER, 1.1);
  g.fillStyle = BONE;
  for (const x of [-16, -8, 8, 16]) {
    g.beginPath();
    g.arc(x, 17.9, 1.1, 0, TAU);
    g.fill();
  }
  g.restore();
  for (const side of [-1, 1]) {
    const x = side * 9.5;
    g.beginPath();
    g.moveTo(x - 2.2, 19);
    g.quadraticCurveTo(x + side * 6.2, 23.4, x + side * 1.6, 30);
    g.quadraticCurveTo(x + side * 1.6, 25.4, x + 2.2, 19);
    g.closePath();
    ink(g, BONE, 1.1);
  }
  // the fur kilt
  path(g, [[-10, 19], [10, 19], [12, 24.4], [9.4, 23.6], [7.6, 29.6], [3.6, 25.2], [0, 30.4], [-3.6, 25.2], [-7.6, 29.6], [-9.4, 23.6], [-12, 24.4]]);
  ink(g, FUR, 1.4);

  // the face, with the pelt hood over his head and drawn down over his shoulders
  const cap = () => {
    g.beginPath();
    g.ellipse(0, 0, 23.5, 27.5, 0, Math.PI - 0.0728, TAU + 0.0728);
    for (const [x, y] of [[20.6, 5.4], [18.8, 1.4], [17.2, 7], [14.4, 1.8], [cx + 9, 2.4], [cx - 9, 2.4], [-14.4, 1.8], [-17.2, 7], [-18.8, 1.4], [-20.6, 5.4]]) g.lineTo(x, y);
    g.closePath();
  };
  cap();
  const pelt = g.createLinearGradient(0, -28, 0, 14);
  pelt.addColorStop(0, FUR_LIGHT);
  pelt.addColorStop(1, FUR);
  ink(g, pelt, 1.8);
  g.save();
  cap();
  g.clip();
  g.strokeStyle = '#5c5466';
  g.lineWidth = W(0.7);
  g.beginPath();
  for (const side of [-1, 1]) {
    for (const [x0, y0, x1, y1] of [[14, -20, 18, -4], [18.4, -12, 21.4, 4], [11, -23, 12.6, -13], [21, -2, 22.6, 11]]) {
      g.moveTo(side * x0, y0);
      g.lineTo(side * x1, y1);
    }
  }
  g.stroke();
  g.restore();
  g.beginPath();
  g.ellipse(cx, -2.6, 13.6, 12, 0, 0, TAU);
  const face = g.createLinearGradient(0, -14, 0, 9);
  face.addColorStop(0, '#c58a60');
  face.addColorStop(1, '#a96f49');
  ink(g, face, 1.4);
  // the fringe of the pelt over his brow, and his eyes under it
  path(g, [[cx - 13.4, -12.8], [cx - 10.8, -8.4], [cx - 7.4, -11.6], [cx - 3.6, -9.2], [cx, -12.2], [cx + 3.6, -9.2], [cx + 7.4, -11.6], [cx + 10.8, -8.4], [cx + 13.4, -12.8], [cx + 9, -16], [cx - 9, -16]]);
  ink(g, FUR, 1.2);
  bigEyes(g, [cx - 6.2, cx + 6.2], gz, -4.6, 4.1, 4.2, W(1.4), 2.4);
  // a dark nose, and a snarl with two fangs
  path(g, [[cx - 1.9, 1], [cx + 1.9, 1], [cx, 3.2]]);
  ink(g, '#3a2418', 0.8);
  g.beginPath();
  g.moveTo(cx - 5.2, 5.2);
  g.quadraticCurveTo(cx, 11.6, cx + 5.2, 5.2);
  g.closePath();
  ink(g, '#4a1a1e', 1.1);
  for (const side of [-1, 1]) {
    path(g, [[cx + side * 4.2, 5.4], [cx + side * 2.2, 5.6], [cx + side * 3.2, 8.4]]);
    ink(g, BONE, 0.7);
  }
  // the necklace of fangs
  const A = [-13.5, 9.4];
  const C = [cx * 0.4, 19.5];
  const B = [13.5, 9.4];
  g.strokeStyle = LEATHER;
  g.lineWidth = W(1);
  g.beginPath();
  g.moveTo(A[0], A[1]);
  g.quadraticCurveTo(C[0], C[1], B[0], B[1]);
  g.stroke();
  for (let i = 1; i <= 7; i++) {
    const t = i / 8;
    const x = (1 - t) * (1 - t) * A[0] + 2 * (1 - t) * t * C[0] + t * t * B[0];
    const y = (1 - t) * (1 - t) * A[1] + 2 * (1 - t) * t * C[1] + t * t * B[1];
    const big = 1 - Math.abs(t - 0.5) * 0.9;
    path(g, [[x - 1.5, y], [x + 1.5, y], [x, y + 3.4 + 2 * big]]);
    ink(g, BONE, 0.8);
  }
}

// ---------------------------------------------------------------- the live limbs
function shape(g, fill, lw, make) {
  g.beginPath();
  make();
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (!lw) return;
  g.strokeStyle = OUT;
  g.lineWidth = W(lw);
  g.lineJoin = 'round';
  g.stroke();
}
const ball = (g, fill, x, y, r, lw = 1.7) => shape(g, fill, lw, () => g.arc(x, y, r, 0, TAU));

// one tapered length from a (radius ra) to b (radius rb)
function segment(g, a, b, ra, rb, fill, lw = 1.8) {
  const an = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const side = an + Math.PI / 2;
  shape(g, fill, lw, () => {
    g.moveTo(a[0] + Math.cos(side) * ra, a[1] + Math.sin(side) * ra);
    g.lineTo(b[0] + Math.cos(side) * rb, b[1] + Math.sin(side) * rb);
    g.arc(b[0], b[1], rb, side, side - Math.PI, true);
    g.lineTo(a[0] - Math.cos(side) * ra, a[1] - Math.sin(side) * ra);
    g.arc(a[0], a[1], ra, side - Math.PI, side - TAU, true);
  });
}

// a long bone claw hooking down from (x, y)
function claw(g, x, y, lean, len, fill) {
  shape(g, fill, 1.1, () => {
    g.moveTo(x - 1.8, y - 1);
    g.quadraticCurveTo(x + 2.8 + lean, y + len * 0.2, x + 0.9 + lean * 1.4, y + len);
    g.quadraticCurveTo(x + 0.2 + lean * 0.4, y + len * 0.4, x - 1.4, y + 1.6);
  });
}

// a cuff of fur, ragged along one edge, wrapped about a limb from a to b
function cuff(g, a, b, r, fill, jag) {
  const an = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const nx = Math.cos(an + Math.PI / 2);
  const ny = Math.sin(an + Math.PI / 2);
  const dx = Math.cos(an);
  const dy = Math.sin(an);
  const pts = [];
  pts.push([a[0] + nx * r, a[1] + ny * r]);
  pts.push([b[0] + nx * r, b[1] + ny * r]);
  const n = 4;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const px = lerp(b[0] + nx * r, b[0] - nx * r, t);
    const py = lerp(b[1] + ny * r, b[1] - ny * r, t);
    const out = i % 2 ? jag : 0.3;
    pts.push([px + dx * out, py + dy * out]);
  }
  pts.push([a[0] - nx * r, a[1] - ny * r]);
  shape(g, fill, 1.5, () => pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))));
}

// one leg: a bare thigh, then a boot of fur laced with bone, and a foot with three claws. hip: where it joins him. foot:
// where it stands. far: the leg on the other side of him
function leg(g, hip, foot, far) {
  const mx = (hip[0] + foot[0]) / 2;
  const my = (hip[1] + foot[1]) / 2;
  const dx = foot[0] - hip[0];
  const dy = foot[1] - hip[1];
  const d = Math.hypot(dx, dy) || 1;
  const out = Math.sqrt(Math.max(0, 8 * 8 - (d / 2) * (d / 2)));
  // the knee sticks out forward
  const knee = [mx + (dy / d) * out, my - (dx / d) * out];
  const skin = far ? SKIN_FAR : SKIN;
  const fur = far ? FUR_FAR : FUR;
  const bone = far ? BONE_FAR : BONE;
  segment(g, hip, knee, 6, 4.8, skin);
  // the boot: from just below the knee to the foot, with a ragged cuff at the top
  segment(g, [lerp(knee[0], foot[0], 0.32), lerp(knee[1], foot[1], 0.32)], [foot[0] + 0.4, foot[1] - 2], 5.5, 4.4, fur);
  cuff(g, [lerp(knee[0], foot[0], 0.2), lerp(knee[1], foot[1], 0.2)], [lerp(knee[0], foot[0], 0.42), lerp(knee[1], foot[1], 0.42)], 5.6, far ? FUR_FAR : FUR_LIGHT, 1.6);
  g.strokeStyle = bone;
  g.lineWidth = W(0.9);
  g.beginPath();
  for (const k of [0.58, 0.74]) {
    const x = lerp(knee[0], foot[0], k);
    const y = lerp(knee[1], foot[1], k);
    g.moveTo(x - 4.2, y - 0.8);
    g.lineTo(x + 4.2, y + 0.8);
  }
  g.stroke();
  // the foot, and the claws out of it
  shape(g, fur, 1.7, () => {
    g.moveTo(foot[0] - 4.4, foot[1] - 1.4);
    g.quadraticCurveTo(foot[0] + 1.6, foot[1] - 4.8, foot[0] + 8.2, foot[1] - 1.2);
    g.quadraticCurveTo(foot[0] + 9.8, foot[1] + 2.2, foot[0] + 6, foot[1] + 2.6);
    g.lineTo(foot[0] - 3.4, foot[1] + 2.6);
  });
  for (const [ox, lean] of [[-1.4, -1.5], [3, 0], [7, 1.3]]) claw(g, foot[0] + ox, foot[1] + 1.4, lean, 4.4, bone);
  // the thick hip
  ball(g, skin, hip[0], hip[1], far ? 5.6 : 6.4, 1.7);
}

// One of his legs, in the space of the ground he stands on. i: 0 near, 1 far. m: { phase, move (0..1 walking), ride (how far
// his body has bobbed), spread (a wider stance), clock }
export function drawPantheonLeg(g, i, m) {
  const far = i === 1;
  const a = (m.phase || 0) + i * Math.PI;
  const lift = Math.max(0, Math.sin(a));
  const hip = [far ? 9 : -7, (far ? 8 : 9) + (m.ride || 0)];
  const foot = [(far ? 11 : -7) + (far ? 1 : -1) * (m.spread || 0) * 0.6 - Math.cos(a) * 7.5 * (m.move || 0), (far ? 22.5 : 24.5) - lift * 6.5 * (m.move || 0) + Math.min(0, m.hop || 0)];
  g.save();
  g.scale(K, K);
  leg(g, hip, foot, far);
  g.restore();
}

// One of his arms, in his body's space. far: the arm on the other side, behind him. m: { swing (-1..1, as he walks), up
// (a raised hand) }
export function drawPantheonArm(g, far, m = {}) {
  const sw = (m.swing || 0) * (far ? -1 : 1);
  const shoulder = [far ? 17 : -16, 4];
  const hand = [(far ? 24 : -22) + sw * 4.5, 27.5 - Math.abs(sw) * 1.6 - (m.up || 0)];
  const elbow = [(shoulder[0] + hand[0]) / 2 + (far ? 3.4 : -3.4), (shoulder[1] + hand[1]) / 2 + 0.6];
  const skin = far ? SKIN_FAR : SKIN;
  const bone = far ? BONE_FAR : BONE;
  g.save();
  g.scale(K, K);
  segment(g, shoulder, elbow, 7, 5.8, skin);
  // the swell of the muscle
  ball(g, far ? SKIN_FAR : SKIN_LIGHT, lerp(shoulder[0], elbow[0], 0.45) + (far ? 1.8 : -1.8), lerp(shoulder[1], elbow[1], 0.45), 4.4, 0);
  segment(g, elbow, hand, 5.8, 4.8, skin);
  // a bracer of fur and bone about the forearm
  cuff(g, [lerp(elbow[0], hand[0], 0.46), lerp(elbow[1], hand[1], 0.46)], [lerp(elbow[0], hand[0], 0.8), lerp(elbow[1], hand[1], 0.8)], 5.7, far ? FUR_FAR : FUR, 1.7);
  // the great fist, and its claws
  ball(g, far ? SKIN_FAR : SKIN, hand[0], hand[1], 5.6, 1.8);
  g.strokeStyle = far ? SKIN_DARK : '#8a5a3c';
  g.lineWidth = W(0.8);
  g.beginPath();
  for (const k of [-1.7, 1.7]) {
    g.moveTo(hand[0] + k, hand[1] - 1.6);
    g.lineTo(hand[0] + k, hand[1] + 2.8);
  }
  g.stroke();
  for (const [ox, lean] of [[-3, -1.2], [0, 0], [3, 1.2]]) claw(g, hand[0] + ox, hand[1] + 3.6, lean, 6.4, bone);
  // the fur over his shoulder
  const tuft = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const r = i % 2 ? 5.8 : 8.2;
    tuft.push([shoulder[0] + Math.cos(a) * r, shoulder[1] - 0.6 + Math.sin(a) * r * 0.9]);
  }
  shape(g, far ? FUR_FAR : FUR, 1.8, () => tuft.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))));
  g.strokeStyle = far ? '#38323f' : FUR_LIGHT;
  g.lineWidth = W(0.7);
  g.beginPath();
  g.moveTo(shoulder[0] - 2.4, shoulder[1] - 4);
  g.lineTo(shoulder[0] - 3, shoulder[1] + 2);
  g.moveTo(shoulder[0] + 2, shoulder[1] - 4.4);
  g.lineTo(shoulder[0] + 2.8, shoulder[1] + 1.6);
  g.stroke();
  g.restore();
}

// what falls from him: one of his claws
export function drawPantheonDrop(g) {
  g.scale(0.7, 0.7);
  g.translate(0, 22);
  g.beginPath();
  g.moveTo(-5, -34);
  g.bezierCurveTo(-4, -22, 2, -14, 9, -6);
  g.bezierCurveTo(8, -18, 4, -28, 3, -34);
  g.closePath();
  g.fillStyle = BONE;
  g.fill();
  g.lineWidth = 1.8;
  g.strokeStyle = OUT;
  g.stroke();
}
