// The admin's meteors: a burning rock trailing cel-shaded fire, the burst where it lands, and the crater it leaves.
// Every shape is worked out from its age.
import { FEET } from './config.js?v=570';
import { TAU, INK, clamp01, ease, frac, hash, paint, lumps, star, rock } from './toon.js?v=570';

export const meteorAt = (x, y, wait = 0, big = false) => ({ x, y, t: -wait, seed: 1 + Math.random() * 100, big });
export const fallTime = (m) => (m.big ? 2.2 : 1.15); // seconds it takes to come down

// where it is `t` seconds into its fall: in from high up to one side, gathering speed
export function along(m, t) {
  const left = 1 - clamp01(t / fallTime(m)) ** 1.5;
  const side = hash(m.seed) < 0.7 ? 1 : -1;
  return [m.x + left * side * (m.big ? 250 : 220), m.y - left * (m.big ? 520 : 440), side];
}

// ---------------------------------------------------------------- coming down
export function drawMeteor(ctx, m) {
  const [x, y, side] = along(m, m.t);
  const r = m.big ? 34 : 16;
  const back = Math.atan2(-(m.big ? 520 : 440), side * (m.big ? 250 : 220)); // the way the tail points
  const ux = Math.cos(back);
  const uy = Math.sin(back);
  const to = (d, s) => [x + ux * d - uy * s, y + uy * d + ux * s];

  const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 3.6);
  glow.addColorStop(0, 'rgba(255, 190, 60, 0.75)');
  glow.addColorStop(1, 'rgba(255, 90, 20, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 3.6, 0, TAU);
  ctx.fill();

  // smoke hanging back along the way it came
  const smoke = [];
  for (let k = 7; k >= 0; k--) {
    const p = frac(m.t * 2.2 + k / 8);
    const [px, py] = to(r * (3.6 + p * 6.4), Math.sin(k * 2.7 + m.seed) * r * (0.4 + p));
    smoke.push([px, py, r * (0.75 - 0.6 * p)]);
  }
  lumps(ctx, smoke, '#8a7a80', '#ab9aa0', 1.5);

  // the fire: four tongued shapes one inside another, only the outermost inked
  for (const [colour, wide, long, line, beat] of [['#e8331f', 1.55, 7.4, 1.8, 0], ['#ff7a1a', 1.18, 5.6, 0, 2], ['#ffc22e', 0.82, 3.9, 0, 4], ['#fff3b0', 0.48, 2.2, 0, 1]]) {
    const w = r * wide;
    const L = r * long;
    const wave = (i) => Math.sin(m.t * 19 + m.seed + beat + i * 2.3) * r * 0.22;
    ctx.beginPath();
    ctx.moveTo(...to(0, w));
    ctx.quadraticCurveTo(...to(L * 0.3, w * 1.15), ...to(L * 0.66, w * 0.82 + wave(1)));
    ctx.quadraticCurveTo(...to(L * 0.4, w * 0.55), ...to(L * 0.42, w * 0.3));
    ctx.quadraticCurveTo(...to(L * 0.7, w * 0.28), ...to(L, wave(2) * 1.4));
    ctx.quadraticCurveTo(...to(L * 0.66, -w * 0.16), ...to(L * 0.45, -w * 0.3));
    ctx.quadraticCurveTo(...to(L * 0.52, -w * 0.6), ...to(L * 0.74, -w * 0.74 + wave(3)));
    ctx.quadraticCurveTo(...to(L * 0.3, -w * 1.15), ...to(0, -w));
    ctx.arc(x, y, w, back - Math.PI / 2, back + Math.PI / 2, true);
    ctx.closePath();
    paint(ctx, colour, line);
  }
  // flames torn off the end of it, and sparks
  for (let k = 0; k < 5; k++) {
    const p = frac(m.t * 2.6 + k / 5);
    const [px, py] = to(r * (5.2 + p * 4.2), Math.sin(k * 3.1 + m.seed) * r * 1.1);
    ctx.beginPath();
    ctx.arc(px, py, r * 0.34 * (1 - p), 0, TAU);
    if (r * 0.34 * (1 - p) > 0.8) paint(ctx, k % 2 ? '#ff7a1a' : '#ffc22e', 1.4);
    const [sx, sy] = to(r * (1.5 + p * 6), Math.cos(k * 1.9 + m.seed) * r * (1.6 + p));
    star(ctx, sx, sy, 4, r * 0.3 * (1 - p * 0.6), r * 0.09, m.t * 5 + k);
    paint(ctx, '#ffe45c', 1);
  }

  // the rock itself, tumbling: faceted, pitted and split with fire
  const turn = m.t * 5 + m.seed;
  rock(ctx, x, y, r, turn, m.seed);
  paint(ctx, '#6e443a', 0);
  ctx.save();
  ctx.clip();
  rock(ctx, x - r * 0.3, y - r * 0.34, r * 0.74, turn + 1, m.seed + 5);
  paint(ctx, '#93624b', 0);
  rock(ctx, x + r * 0.55, y + r * 0.55, r * 0.7, turn + 2, m.seed + 9);
  paint(ctx, '#472a27', 0);
  for (let i = 0; i < 3; i++) {
    const a = turn + i * 2.25;
    const px = x + Math.cos(a) * r * 0.46;
    const py = y + Math.sin(a) * r * 0.46;
    ctx.beginPath();
    ctx.arc(px, py, r * (0.24 - i * 0.045), 0, TAU);
    paint(ctx, '#3a2222', 1.3, 'rgba(23, 20, 26, 0.6)');
  }
  for (const [colour, width] of [['#ff7a1a', r * 0.2], ['#ffe45c', r * 0.08]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    for (let i = 0; i < 3; i++) {
      const a = turn + 1.1 + i * 2.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a + 0.45) * r * 0.55, y + Math.sin(a + 0.45) * r * 0.55);
      ctx.lineTo(x + Math.cos(a) * r * 1.1, y + Math.sin(a) * r * 1.1);
      ctx.stroke();
    }
  }
  ctx.restore();
  rock(ctx, x, y, r, turn, m.seed);
  paint(ctx, null, 2.2);
  // the face of it that meets the air, white hot
  ctx.strokeStyle = 'rgba(255, 244, 190, 0.95)';
  ctx.lineWidth = r * 0.16;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.14, back + Math.PI - 0.9, back + Math.PI + 0.9);
  ctx.stroke();
}

// ---------------------------------------------------------------- the burst where it lands
export const impactAt = (m) => ({ x: m.x, y: m.y + FEET, age: 0, seed: m.seed, big: m.big });
export const impactLife = (i) => (i.big ? 3.2 : 2.2);

export function drawImpact(ctx, i) {
  const { x, y, age, seed } = i;
  const R = i.big ? 112 : 46;
  // dust rolling out along the ground
  const ring = [];
  const life = i.big ? 2.2 : 1.4;
  if (age < life) {
    const far = R * (0.35 + 1.15 * ease(age / (life * 0.7)));
    const size = R * 0.24 * (1 - (age / life) ** 2);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * TAU + hash(seed + k) * 0.3;
      ring.push([x + Math.cos(a) * far, y + Math.sin(a) * far * 0.45 - size * 0.4, size * (0.75 + 0.5 * hash(seed + k + 40)), Math.sin(a)]);
    }
    ring.sort((p, q) => p[3] - q[3]);
    lumps(ctx, ring.filter((p) => p[3] < 0), '#c9b09a', '#e3d0bb', 1.5);
  }
  // the flat ring of the blow
  if (age < 0.4) {
    const q = age / 0.4;
    const r = R * (0.5 + 2 * ease(q));
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.45, 0, 0, TAU);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9 * (1 - q) + 2;
    ctx.stroke();
    ctx.strokeStyle = '#fff6d8';
    ctx.lineWidth = 9 * (1 - q) + 0.4;
    ctx.stroke();
  }
  // the burst of fire
  if (age > 0.07 && age < 0.62) {
    const q = (age - 0.07) / 0.55;
    const size = R * ease(q * 1.7) * (q > 0.55 ? 1 - ((q - 0.55) / 0.45) ** 1.5 : 1);
    const cy = y - R * (0.3 + 0.25 * q);
    for (const [colour, k, n, line] of [['#e8331f', 1.15, 11, 2], ['#ff8a1c', 0.86, 10, 1.4], ['#ffd23c', 0.56, 9, 0], ['#fffbe0', 0.28, 8, 0]]) {
      star(ctx, x, cy, n, size * k, size * k * 0.66, seed + q * k, seed + n);
      ctx.lineJoin = 'round';
      paint(ctx, colour, size > 4 ? line : 0);
    }
  }
  // the first instant: a white crack of a star
  if (age < 0.09) {
    star(ctx, x, y - R * 0.3, 11, R * 1.35, R * 0.42, seed, seed);
    paint(ctx, '#ffffff', 2);
  }
  // smoke climbing after
  if (age > 0.3) {
    const rise = ease((age - 0.3) / (i.big ? 2 : 1.4));
    const gone = clamp01((age - impactLife(i) * 0.45) / (impactLife(i) * 0.55));
    const up = [];
    for (let k = 0; k < 8; k++) {
      const high = k / 8;
      up.push([x + Math.sin(seed + k * 2.3) * R * 0.22 * (1 + high), y - R * 0.2 - rise * R * (0.2 + 1.5 * high), R * (0.17 + 0.2 * high) * (1 - gone) * ease((age - 0.3) * 4)]);
    }
    lumps(ctx, up, '#776a73', '#998b93', 1.5);
  }
  if (ring.length) lumps(ctx, ring.filter((p) => p[3] >= 0), '#c9b09a', '#e3d0bb', 1.5);
  // lumps of rock thrown out, bouncing once
  const gone = impactLife(i) - age;
  ctx.globalAlpha = clamp01(gone / 0.4);
  for (let k = 0; k < (i.big ? 20 : 10); k++) {
    const a = (k / (i.big ? 20 : 10)) * TAU + hash(seed + k) * 0.9;
    const speed = R * (0.8 + 1.8 * hash(seed + k + 9));
    const up = R * (2.6 + 3 * hash(seed + k + 18));
    const fall = R * 9;
    const first = (2 * up) / fall;
    const held = Math.min(age, first * 1.5);
    const z = age < first ? up * age - (fall / 2) * age * age : Math.max(0, up * 0.45 * (age - first) - (fall / 2) * (age - first) ** 2);
    const px = x + Math.cos(a) * speed * held;
    const py = y + Math.sin(a) * speed * held * 0.45 - z;
    const size = (i.big ? 4 : 2.4) + 2.8 * hash(seed + k + 27);
    if (age < first && k % 2 === 0) {
      for (let j = 3; j >= 1; j--) {
        const t = Math.max(0, age - j * 0.035);
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * speed * t, y + Math.sin(a) * speed * t * 0.45 - (up * t - (fall / 2) * t * t), size * (1 - j * 0.22), 0, TAU);
        ctx.fillStyle = j > 1 ? '#ff7a1a' : '#ffd23c';
        ctx.fill();
      }
    }
    rock(ctx, px, py, size, held * 9 + k, seed + k);
    paint(ctx, '#5b3830', 1.4);
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- the crater, on the ground under everyone
export function drawCrater(ctx, c) {
  const { x, y, r, seed } = c;
  const hot = clamp01(1 - c.age / Math.max(4, c.life * 0.4));
  ctx.globalAlpha = clamp01((c.life - c.age) / 1.8);
  // cracks running out from it
  ctx.strokeStyle = 'rgba(23, 20, 26, 0.75)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + hash(seed + i) * 0.7;
    const len = r * (1.35 + 0.6 * hash(seed + i + 20));
    const bend = (hash(seed + i + 40) - 0.5) * 0.6;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.48);
    ctx.lineTo(x + Math.cos(a + bend) * len * 0.82, y + Math.sin(a + bend) * len * 0.4);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len * 0.48);
    ctx.stroke();
  }
  // the thrown-up rim, the hollow, and what glows at the bottom of it
  const bowl = (k, lift) => {
    ctx.beginPath();
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU;
      const rr = r * k * (0.9 + 0.2 * hash(seed + i + 60));
      ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + lift + Math.sin(a) * rr * 0.48);
    }
    ctx.closePath();
  };
  ctx.lineJoin = 'round';
  bowl(1.16, 0);
  paint(ctx, '#b6957c', 1.8);
  bowl(0.86, 0);
  paint(ctx, '#66463f', 1.5);
  bowl(0.6, r * 0.05);
  const cold = [58, 36, 36];
  const warm = [255, 122, 26];
  paint(ctx, `rgb(${cold.map((v, i) => Math.round(v + (warm[i] - v) * hot)).join(', ')})`, 0);
  if (hot > 0.2) {
    bowl(0.3 * hot, r * 0.07);
    paint(ctx, '#ffe45c', 0);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + hash(seed + i + 80) * 0.6;
    const k = 1.12 + 0.2 * hash(seed + i + 90);
    rock(ctx, x + Math.cos(a) * r * k, y + Math.sin(a) * r * k * 0.48 - 1, r * (0.09 + 0.08 * hash(seed + i + 95)), i, seed + i);
    paint(ctx, '#8a6a5c', 1.4);
  }
  ctx.globalAlpha = 1;
}
