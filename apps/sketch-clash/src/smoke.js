// Soft fire, smoke and light, shared by the admin's effects: nothing here draws an edge. Puffs are painted once and
// stamped; glows and waves are gradients.
import { TAU, hash } from './toon.js?v=622';

export const TONES = {
  ash: [86, 76, 80], smoke: [124, 111, 108], pale: [164, 150, 142], dust: [172, 147, 124],
  red: [208, 66, 26], orange: [255, 138, 34], gold: [255, 208, 82], cream: [255, 244, 196],
  white: [240, 242, 250], mist: [186, 208, 236], slate: [128, 148, 188], deep: [92, 104, 146],
  storm: [74, 80, 112], lit: [122, 130, 166], violet: [170, 142, 236], lilac: [222, 210, 250],
  gloom: [88, 58, 124], rot: [92, 152, 52], bile: [172, 228, 86], sea: [36, 118, 204], aqua: [78, 184, 232], foam: [236, 248, 255],
};

const sprites = new Map();
// a ragged puff of one colour: soft blobs heaped up (the same way every time), lighter on top and darker underneath
function wisp(name, kind) {
  const key = name + kind;
  let c = sprites.get(key);
  if (c) return c;
  const [r, g, b] = TONES[name];
  c = document.createElement('canvas');
  c.width = c.height = 128;
  // painted off the graphics card and handed over as plain pixels, or the browser paints all 23 strokes again at
  // every stamp
  const q = c.getContext('2d', { willReadFrequently: true });
  const blob = (x, y, rad, lift, alpha) => {
    const col = [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v + lift)))).join(', ');
    const grad = q.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, `rgba(${col}, ${alpha})`);
    grad.addColorStop(0.5, `rgba(${col}, ${alpha * 0.72})`);
    grad.addColorStop(1, `rgba(${col}, 0)`);
    q.fillStyle = grad;
    q.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };
  blob(64, 64, 48, 0, 0.9);
  for (let i = 0; i < 22; i++) {
    const n = kind * 61 + i * 7;
    const a = hash(n) * TAU;
    const far = 14 + hash(n + 1) * 28;
    const x = 64 + Math.cos(a) * far;
    const y = 64 + Math.sin(a) * far;
    blob(x, y, Math.min(9 + hash(n + 2) * 15, 63 - far), ((64 - y) / 42) * 30 + (hash(n + 3) - 0.5) * 30, 0.75);
  }
  const flat = document.createElement('canvas');
  flat.width = flat.height = 128;
  flat.getContext('2d').putImageData(q.getImageData(0, 0, 128, 128), 0, 0);
  c = flat;
  sprites.set(key, c);
  return c;
}

export function puff(ctx, tone, i, x, y, r, alpha, turn = 0) {
  if (alpha <= 0.01 || r <= 0.2) return;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, alpha);
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.drawImage(wisp(tone, i % 4), -r, -r, r * 2, r * 2);
  ctx.restore();
}

// a round light fading to nothing (`rgb` as "255, 200, 60"), flattened by `flat`. Each colour is painted once and
// stamped, which is far quicker than making a gradient every time
const lights = new Map();
function light(rgb) {
  let c = lights.get(rgb);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = 128;
  const q = c.getContext('2d', { willReadFrequently: true });
  const g = q.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, `rgba(${rgb}, 1)`);
  g.addColorStop(0.45, `rgba(${rgb}, 0.6)`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  q.fillStyle = g;
  q.fillRect(0, 0, 128, 128);
  const flat = document.createElement('canvas');
  flat.width = flat.height = 128;
  flat.getContext('2d').putImageData(q.getImageData(0, 0, 128, 128), 0, 0);
  c = flat;
  lights.set(rgb, c);
  return c;
}
export function glow(ctx, x, y, r, rgb, alpha = 1, flat = 1) {
  if (alpha <= 0.01 || r <= 0.2) return;
  const was = ctx.globalAlpha;
  ctx.globalAlpha = was * Math.min(1, alpha);
  ctx.drawImage(light(rgb), x - r, y - r * flat, r * 2, r * 2 * flat);
  ctx.globalAlpha = was;
}

// a soft ring, white along its crest: a wave going out
export function wave(ctx, x, y, r, rgb, alpha, flat = 0.5, thick = 0.3) {
  if (alpha <= 0.01 || r <= 1) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, flat);
  const g = ctx.createRadialGradient(0, 0, r * (1 - thick), 0, 0, r * 1.08);
  g.addColorStop(0, `rgba(${rgb}, 0)`);
  g.addColorStop(0.6, `rgba(${rgb}, ${0.55 * alpha})`);
  g.addColorStop(0.85, `rgba(255, 255, 255, ${0.95 * alpha})`);
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.08, 0, TAU);
  ctx.fill();
  ctx.restore();
}

// a spark: a streak with a haze about it
export function spark(ctx, x0, y0, x1, y1, width, rgb, alpha = 1) {
  if (alpha <= 0.01) return;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.strokeStyle = `rgba(${rgb}, ${0.3 * alpha})`;
  ctx.lineWidth = width * 3;
  ctx.stroke();
  ctx.strokeStyle = `rgba(${rgb}, ${alpha})`;
  ctx.lineWidth = width;
  ctx.stroke();
}
