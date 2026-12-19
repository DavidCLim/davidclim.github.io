// Pantheon's looks (an original design): a tall tribal beast, built the way MechaZaur is, seen from the side: a broad egg for
// his body, with the long head of a snarling black cat reaching out in front (its jaw hinged, so that it can open), a mane of
// black fur, a necklace of fangs, a belt hung with tusks and a fur kilt, and long legs, heavy arms and a tail painted live so
// that they can move. (Art units: the body egg is centred on the origin, y down, facing +x. He is drawn PANTHEON.size
// times the size, so his lines are drawn that much thinner to come out like everyone else's.)
import { TAU, K, PANTHEON } from './config.js?v=667';
import { OUT } from './sprites.js?v=667';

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

// ---------------------------------------------------------------- the body and the head
export const PANTHEON_NECK = [8, 4]; // where the head turns
export const PANTHEON_JAW = [19, 2]; // the hinge of his lower jaw

// the black fur of the pelt, with the light along it
const pelt = (g, top, bottom) => {
  const gr = g.createLinearGradient(0, top, 0, bottom);
  gr.addColorStop(0, FUR_LIGHT);
  gr.addColorStop(1, FUR);
  return gr;
};
// shapes drawn so that the line goes round the whole of them and not between them
function union(g, fill, lw, shapes) {
  g.lineWidth = W(lw) * 2;
  g.strokeStyle = OUT;
  g.lineJoin = 'round';
  for (const make of shapes) {
    make();
    g.stroke();
  }
  g.fillStyle = fill;
  for (const make of shapes) {
    make();
    g.fill();
  }
}

// his body, seen from the side: a broad brown egg with a mane of black fur over the shoulders, a belt hung with tusks, a fur
// kilt and a necklace of fangs. (His head, jaw, arms, legs and tail are separate: they move.)
export function drawPantheonBody(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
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
  // the muscle of his chest
  g.strokeStyle = SKIN_DARK;
  g.lineWidth = W(0.9);
  g.beginPath();
  g.moveTo(-3, 10.6);
  g.quadraticCurveTo(7, 15.6, 17, 11);
  g.moveTo(7, 12.8);
  g.lineTo(7, 17);
  g.stroke();
  // the belt
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 21.5, 26, 0, 0, TAU);
  g.clip();
  g.beginPath();
  g.rect(-26, 16.4, 52, 4.6);
  ink(g, LEATHER, 1.1);
  g.fillStyle = BONE;
  for (const x of [-14, -6, 12, 18]) {
    g.beginPath();
    g.arc(x, 18.7, 1, 0, TAU);
    g.fill();
  }
  g.restore();
  // the fur kilt, and a tusk hung from each side of the belt
  path(g, [[-12, 20], [14, 20], [15, 25.4], [11, 24.6], [9, 30], [4, 26], [0, 30.6], [-4, 26], [-9, 30], [-11, 24.6], [-14, 25.4]]);
  ink(g, FUR, 1.4);
  for (const x of [-8, 11]) {
    g.beginPath();
    g.moveTo(x - 2, 20);
    g.quadraticCurveTo(x + 5.6, 24, x + 1.8, 30.4);
    g.quadraticCurveTo(x + 1.4, 25.6, x + 2, 20);
    g.closePath();
    ink(g, BONE, 1);
  }
  // the mane: black fur over his shoulders and down his back
  path(g, [[10, -24], [3, -29.4], [-2, -24.6], [-9, -28], [-11.4, -21], [-19.6, -21], [-18, -13], [-26, -9.6], [-19.6, -3.6], [-24.6, 3], [-16, 3], [-18, 11.6], [-9, 7.4], [-6, 14], [1, 6.6], [6, 12], [10, 6], [18, 10], [19, -6]]);
  ink(g, pelt(g, -22, 14), 1.8);
  g.strokeStyle = '#5c5466';
  g.lineWidth = W(0.7);
  g.beginPath();
  for (const [x0, y0, x1, y1] of [[2, -24, -5, -19], [-7, -18, -14, -11], [-9, -9, -17, -2], [-7, -1, -12, 6], [1, -4, -3, 4], [-1, -16, -7, -9]]) {
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
  }
  g.stroke();
  // the inside of his mouth, which shows as the jaw opens
  g.beginPath();
  g.moveTo(17, 1);
  g.lineTo(36.5, 2.6);
  g.lineTo(35, 11.4);
  g.lineTo(20, 11);
  g.closePath();
  g.fillStyle = '#5a1a26';
  g.fill();
  // the necklace of fangs
  const A = [0, 9.6];
  const C = [10, 23];
  const B = [22, 11];
  g.strokeStyle = LEATHER;
  g.lineWidth = W(1);
  g.beginPath();
  g.moveTo(A[0], A[1]);
  g.quadraticCurveTo(C[0], C[1], B[0], B[1]);
  g.stroke();
  for (let i = 1; i <= 6; i++) {
    const t = i / 7;
    const x = (1 - t) * (1 - t) * A[0] + 2 * (1 - t) * t * C[0] + t * t * B[0];
    const y = (1 - t) * (1 - t) * A[1] + 2 * (1 - t) * t * C[1] + t * t * B[1];
    const big = 1 - Math.abs(t - 0.5) * 0.9;
    path(g, [[x - 1.6, y], [x + 1.6, y], [x + 0.4, y + 3.6 + 2.2 * big]]);
    ink(g, BONE, 0.8);
  }
}

// the head of a great black cat, snarling, its jaw left off (drawn separately, so that it can open)
export function drawPantheonHead(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  // the ears, short and round-tipped as a cat's
  for (const [x, shade] of [[1, FUR_FAR], [9, FUR]]) {
    g.beginPath();
    g.moveTo(x, -18);
    g.quadraticCurveTo(x - 1, -30, x + 3, -32);
    g.quadraticCurveTo(x + 10, -29, x + 12, -18);
    g.closePath();
    ink(g, shade, 1.6);
    g.beginPath();
    g.moveTo(x + 2.6, -20);
    g.quadraticCurveTo(x + 2, -27, x + 4, -28.4);
    g.quadraticCurveTo(x + 8, -26, x + 9, -20);
    g.closePath();
    ink(g, '#8a6478', 0.7);
  }
  // the ruff under and behind the jaw
  path(g, [[2, -2], [-5, 2], [1, 4], [-4, 10], [4, 8], [3, 15], [10, 9], [14, 14], [17, 5]]);
  ink(g, FUR, 1.5);
  // the broad skull and the short deep muzzle, in one outline
  const skull = () => {
    g.beginPath();
    g.ellipse(11.4, -8, 15.6, 14, 0, 0, TAU);
  };
  const snout = () => {
    g.beginPath();
    g.moveTo(17, -19.6);
    g.quadraticCurveTo(29, -17.4, 32.6, -10.6);
    g.quadraticCurveTo(39.6, -9, 39.4, -2.4);
    g.quadraticCurveTo(39.4, 2.4, 35.4, 3.4);
    g.lineTo(23, 3.8);
    g.lineTo(14, 2);
    g.closePath();
  };
  union(g, pelt(g, -22, 4), 1.8, [skull, snout]);
  // the light along the fur, and the wrinkles of the snarl
  g.strokeStyle = '#5c5466';
  g.lineWidth = W(0.7);
  g.beginPath();
  for (const [x0, y0, x1, y1] of [[5, -18, 9, -10], [11, -20, 14, -13], [0, -9, 3, -2]]) {
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
  }
  g.stroke();
  // the muscle of the muzzle, a shade lighter
  g.beginPath();
  g.ellipse(32.4, -1.2, 6.4, 4.4, -0.08, 0, TAU);
  g.fillStyle = '#453d4d';
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = W(0.9);
  g.beginPath();
  g.moveTo(26.2, -0.6);
  g.quadraticCurveTo(28, -5.4, 33, -5.6);
  for (const k of [0, 1]) {
    g.moveTo(28 + k * 3, -10.6 + k * 1.2);
    g.lineTo(29.6 + k * 3, -7.4 + k * 1.2);
  }
  g.stroke();
  // the nose
  g.beginPath();
  g.moveTo(34.6, -8.4);
  g.quadraticCurveTo(39.6, -9.6, 40.4, -6.6);
  g.quadraticCurveTo(39.4, -4.2, 37.4, -4);
  g.quadraticCurveTo(35, -5.6, 34.6, -8.4);
  g.closePath();
  ink(g, '#8a5a6a', 1);
  // the upper fangs, long ones
  for (const [x, h] of [[33.2, 7], [25.4, 4.6]]) {
    path(g, [[x - 1.8, 3.2], [x + 1.8, 3.2], [x + 0.2, 3.2 + h]]);
    ink(g, BONE, 0.8);
  }
  // whiskers
  g.strokeStyle = '#e8e2ee';
  g.lineWidth = W(0.55);
  g.beginPath();
  for (const [x1, y1, lift] of [[47, -4.4, -2], [48, 0.4, -1], [46, 5, 0.6]]) {
    g.moveTo(34, -0.6);
    g.quadraticCurveTo(41, -0.6 + lift * 1.6, x1, y1);
  }
  g.stroke();
  g.fillStyle = '#17141a';
  for (const [x, y] of [[30.6, -1.8], [32.6, 0.2], [34.8, -1.6]]) {
    g.beginPath();
    g.arc(x, y, 0.6, 0, TAU);
    g.fill();
  }
  // the eye, a slit of yellow under a heavy brow
  const eye = () => path(g, [[14.4, -7.4], [19.6, -11.6], [26.4, -10.6], [21.2, -6.6]]);
  const glow = g.createRadialGradient(20.4, -9, 0, 20.4, -9, 8);
  glow.addColorStop(0, 'rgba(255, 215, 70, 0.55)');
  glow.addColorStop(1, 'rgba(255, 215, 70, 0)');
  g.fillStyle = glow;
  g.beginPath();
  g.arc(20.4, -9, 8, 0, TAU);
  g.fill();
  eye();
  ink(g, '#ffd23a', 1);
  g.beginPath();
  g.ellipse(21.6, -8.8, 0.9, 2.3, 0.5, 0, TAU);
  g.fillStyle = '#17141a';
  g.fill();
  path(g, [[13.4, -13.6], [28, -13.4], [26.6, -9.4], [20, -11.4]]);
  ink(g, FUR, 0.9);
}

// his lower jaw, hinged at PANTHEON_JAW: it carries two fangs and a tongue
export function drawPantheonJaw(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(17, 3);
  g.lineTo(33.6, 4.2);
  g.quadraticCurveTo(38, 6.6, 34.6, 10.8);
  g.lineTo(26, 12.6);
  g.quadraticCurveTo(20, 12.4, 16, 9);
  g.closePath();
  ink(g, pelt(g, 3, 12), 1.6);
  g.beginPath();
  g.ellipse(26.6, 4.8, 5.4, 1.7, 0.03, 0, TAU);
  ink(g, '#c4566a', 0.8);
  for (const x of [31.4, 22.6]) {
    path(g, [[x - 1.5, 4.4], [x + 1.5, 4.4], [x + 0.2, 0]]);
    ink(g, BONE, 0.8);
  }
}

// his tail, a long run of black fur hanging behind him, swaying. Drawn in his body's space.
export function drawPantheonTail(g, wag, k) {
  const REST = [[-17, 13, 4.4], [-23, 18, 4], [-28, 23, 3.6], [-31, 29, 3.1], [-32, 34.4, 2.5]];
  const pts = REST.map(([x, y, r], i) => [x + Math.sin(wag - i * 0.8) * i * k * 0.9, y, r]);
  g.save();
  g.scale(K, K);
  for (let i = 0; i < pts.length - 1; i++) segment(g, [pts[i][0], pts[i][1]], [pts[i + 1][0], pts[i + 1][1]], pts[i][2], pts[i + 1][2], i % 2 ? FUR : '#37313e', 1.8);
  const [ex, ey] = pts[pts.length - 1];
  ball(g, FUR_LIGHT, ex, ey + 0.4, 3.1, 1.6);
  g.restore();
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
  const shoulder = [far ? 7 : -5, 7];
  const hand = [(far ? 21 : 14) + sw * 5.5, (far ? 23 : 25) - Math.abs(sw) * 1.6 - (m.up || 0)];
  const elbow = [(shoulder[0] + hand[0]) / 2 - 3.4, (shoulder[1] + hand[1]) / 2 + 0.6];
  const skin = far ? SKIN_FAR : SKIN;
  const bone = far ? BONE_FAR : BONE;
  g.save();
  g.scale(K, K);
  segment(g, shoulder, elbow, 7, 5.8, skin);
  // the swell of the muscle
  ball(g, far ? SKIN_FAR : SKIN_LIGHT, lerp(shoulder[0], elbow[0], 0.45) - 1.8, lerp(shoulder[1], elbow[1], 0.45), 4.4, 0);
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
