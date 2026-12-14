// The admin's meteors: a burning rock in a stream of soft fire and smoke, the fireball where it lands, and the crater it
// leaves. All of it glows and billows; every shape is worked out from its age.
import { FEET } from './config.js?v=574';
import { TAU, clamp01, ease, frac, hash, rock } from './toon.js?v=574';
import { puff, glow, wave, spark } from './smoke.js?v=574';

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
  const r = m.big ? 30 : 14;
  const back = Math.atan2(-(m.big ? 520 : 440), side * (m.big ? 250 : 220)); // the way the tail points
  const ux = Math.cos(back);
  const uy = Math.sin(back);
  const to = (d, s) => [x + ux * d - uy * s, y + uy * d + ux * s];

  glow(ctx, x, y, r * 4.6, '255, 130, 40', 0.7);
  // smoke boiling off behind
  for (let k = 0; k < 14; k++) {
    const p = frac(m.t * 1.4 - k / 14);
    const [px, py] = to(r * (3.2 + p * 9), Math.sin(k * 2.7 + m.seed) * r * (0.3 + p * 1.3));
    puff(ctx, k % 3 ? 'smoke' : 'ash', k, px, py, r * (0.8 + 1.6 * p), 0.8 * (1 - p), k + m.t);
  }
  // the fire: a stream of it, white at the rock, then gold, orange and red as it falls behind
  const n = m.big ? 38 : 28;
  const flames = [];
  for (let k = 0; k < n; k++) flames.push({ k, p: frac(m.t * 2.7 + k / n) });
  flames.sort((a, b) => b.p - a.p);
  for (const { k, p } of flames) {
    const [px, py] = to(r * (-0.1 + 6.6 * p), Math.sin(k * 2.4 + m.seed + m.t * 9) * r * 0.85 * p);
    const tone = p < 0.14 ? 'cream' : p < 0.34 ? 'gold' : p < 0.64 ? 'orange' : 'red';
    puff(ctx, tone, k, px, py, r * (1.55 - 1.15 * p), (1 - p) ** 0.55, k * 1.7 + m.t * 5);
  }
  glow(ctx, ...to(-r * 0.2, 0), r * 2.3, '255, 236, 160', 0.85);
  // sparks shaken loose
  for (let k = 0; k < 9; k++) {
    const p = frac(m.t * 2.1 + k / 9);
    const s = Math.sin(k * 4.1 + m.seed) * r * (1.3 + 2 * p);
    spark(ctx, ...to(r * (1 + p * 8), s), ...to(r * (1.7 + p * 8), s * 1.04), 1.8, '255, 190, 60', 1 - p);
  }

  // the rock, dark against the glare, its cracks alight
  const turn = m.t * 5 + m.seed;
  const lead = back + Math.PI;
  const body = ctx.createRadialGradient(x + Math.cos(lead) * r * 0.6, y + Math.sin(lead) * r * 0.6, r * 0.1, x, y, r * 1.25);
  body.addColorStop(0, '#c2603a');
  body.addColorStop(0.45, '#6e3a30');
  body.addColorStop(1, '#2e1a1e');
  rock(ctx, x, y, r, turn, m.seed);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (let i = 0; i < 4; i++) {
    const a = turn + i * 1.7;
    glow(ctx, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * (0.42 - i * 0.05), '30, 14, 18', 0.85);
  }
  ctx.lineJoin = 'round';
  for (const [colour, width] of [['rgba(255, 110, 30, 0.35)', r * 0.42], ['#ff8a22', r * 0.17], ['#ffe878', r * 0.06]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    for (let i = 0; i < 3; i++) {
      const a = turn + 1.1 + i * 2.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a + 0.45) * r * 0.55, y + Math.sin(a + 0.45) * r * 0.55);
      ctx.lineTo(x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 1.2);
      ctx.stroke();
    }
  }
  ctx.restore();
  // the face of it that meets the air, white hot
  glow(ctx, x + Math.cos(lead) * r * 0.9, y + Math.sin(lead) * r * 0.9, r * 0.95, '255, 250, 214', 0.95);
}

// ---------------------------------------------------------------- the burst where it lands
export const impactAt = (m) => ({ x: m.x, y: m.y + FEET, age: 0, seed: m.seed, big: m.big });
export const impactLife = (i) => (i.big ? 3.4 : 2.3);

export function drawImpact(ctx, i) {
  const { x, y, age, seed, big } = i;
  const R = big ? 112 : 46;
  const life = impactLife(i);
  const thin = clamp01((life - age) / (life * 0.55)); // the smoke wearing away
  const hot = clamp01(1 - (age - 0.12) / (big ? 1.5 : 0.95));

  // dust rolling out along the ground
  const skirt = [];
  const many = big ? 30 : 18;
  for (let k = 0; k < many; k++) {
    const a = (k / many) * TAU + hash(seed + k) * 0.4;
    const far = R * (0.25 + 1.35 * ease(age / (big ? 1.6 : 1))) * (0.75 + 0.4 * hash(seed + k + 40));
    skirt.push({ k, deep: Math.sin(a), x: x + Math.cos(a) * far, y: y + Math.sin(a) * far * 0.4, r: R * (0.26 + 0.2 * hash(seed + k + 60)) * (0.4 + 0.6 * ease(age * 3)) });
  }
  skirt.sort((p, q) => p.deep - q.deep);
  const dust = (p) => {
    puff(ctx, 'dust', p.k, p.x, p.y - p.r * 0.3, p.r, 0.75 * thin, p.k + age * 0.4);
    if (p.k % 3 === 0) puff(ctx, 'orange', p.k + 1, p.x, p.y - p.r * 0.2, p.r * 0.7, hot * hot * 0.8);
  };
  skirt.filter((p) => p.deep < 0).forEach(dust);
  if (age < (big ? 0.7 : 0.5)) wave(ctx, x, y, R * (0.4 + 2.7 * ease(age / (big ? 0.7 : 0.5))), '255, 160, 80', 1 - age / (big ? 0.7 : 0.5), 0.45);
  // rays out of the first of it
  const rays = age / (big ? 0.9 : 0.5);
  if (rays < 1) {
    ctx.fillStyle = `rgba(255, 196, 80, ${0.34 * (1 - rays)})`;
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * TAU + seed + age * 0.6;
      const far = R * (1.8 + 2 * hash(seed + k + 30)) * ease(rays * 3);
      ctx.beginPath();
      ctx.moveTo(x, y - R * 0.3);
      ctx.arc(x, y - R * 0.3, far, a - 0.06, a + 0.06);
      ctx.closePath();
      ctx.fill();
    }
  }

  // the column and the billowing head of fire that turns to smoke
  const rise = ease(age / (big ? 2 : 1.4));
  const cy = y - R * 0.38 - R * 0.95 * rise;
  const swell = ease(age / 0.32);
  for (let k = 0; k < 9; k++) {
    const q = k / 9;
    const px = x + Math.sin(k * 2.4 + seed) * R * 0.14;
    const py = y - (y - cy) * q;
    const rr = R * (0.34 - 0.14 * Math.sin(q * Math.PI)) * swell;
    puff(ctx, k % 2 ? 'smoke' : 'ash', k, px, py, rr, 0.8 * thin, k + age);
    puff(ctx, k % 2 ? 'red' : 'orange', k + 2, px, py, rr * 0.85, hot * 0.9, k - age);
  }
  const head = [];
  const count = big ? 44 : 22;
  for (let k = 0; k < count; k++) {
    const a = hash(seed + k + 100) * TAU;
    const far = Math.sqrt(hash(seed + k + 200));
    head.push({ k, deep: Math.sin(a) * far, far, x: x + Math.cos(a) * far * R * 0.85 * swell, y: cy + Math.sin(a) * far * R * 0.5 * swell - (1 - far * far) * R * 0.34, r: R * (0.27 + 0.22 * hash(seed + k + 300)) * (0.45 + 0.55 * swell) * (1 + 0.35 * clamp01(age - 0.8)) });
  }
  head.sort((p, q) => p.deep - q.deep);
  for (const p of head) {
    puff(ctx, p.y < cy - R * 0.25 ? 'pale' : p.y < cy ? 'smoke' : 'ash', p.k, p.x, p.y, p.r, 0.9 * thin * clamp01(age * 6), p.k + age * (p.k % 2 ? 0.5 : -0.5));
    const burn = clamp01(hot * 1.5 - p.far * 0.5);
    puff(ctx, p.far < 0.45 ? 'gold' : p.far < 0.78 ? 'orange' : 'red', p.k + 1, p.x, p.y, p.r * 0.84, burn * 0.92, p.k - age);
  }
  glow(ctx, x, cy, R * 1.25, '255, 190, 60', 0.8 * hot);
  glow(ctx, x, cy, R * 0.7, '255, 248, 190', hot * hot);
  skirt.filter((p) => p.deep >= 0).forEach(dust);

  // the fireball at the very start, and the one white flash
  if (age < 0.6) glow(ctx, x, y - R * 0.35, R * (0.5 + 1.5 * ease(age / 0.25)), '255, 170, 40', clamp01((0.6 - age) / 0.35));
  if (age < 0.16) glow(ctx, x, y - R * 0.35, R * 2.7, '255, 255, 240', 1 - age / 0.16);

  // sparks and lumps of rock thrown out
  const fall = R * 9;
  const shot = (k, t) => {
    const a = hash(seed + k + 400) * TAU;
    const speed = R * (0.8 + 2.4 * hash(seed + k + 500));
    const up = R * (2.4 + 3.6 * hash(seed + k + 600));
    const held = Math.max(0, Math.min(t, (2 * up) / fall));
    return [x + Math.cos(a) * speed * held, y + Math.sin(a) * speed * held * 0.45 - (up * held - (fall / 2) * held * held), (2 * up) / fall];
  };
  for (let k = 0; k < (big ? 56 : 26); k++) {
    const [px, py, land] = shot(k, age);
    const fade = clamp01(1 - (age - land) / 0.6);
    const [qx, qy] = shot(k, age - 0.055);
    spark(ctx, qx, qy, px + 0.1, py, (big ? 2.4 : 1.6) * (0.6 + 0.6 * hash(k)), age < 0.6 ? '255, 228, 110' : '255, 130, 40', fade);
  }
  for (let k = 0; k < (big ? 14 : 6); k++) {
    const [px, py, land] = shot(k + 70, age);
    const fade = clamp01((life - age) / 0.5);
    if (fade <= 0) continue;
    const size = (big ? 4 : 2.2) + 2.6 * hash(seed + k + 27);
    if (age < land) glow(ctx, px, py, size * 3, '255, 140, 40', 0.7 * fade);
    ctx.globalAlpha = fade;
    rock(ctx, px, py, size, Math.min(age, land) * 9 + k, seed + k);
    ctx.fillStyle = '#452a28';
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------- the crater, on the ground under everyone
export function drawCrater(ctx, c) {
  const { x, y, r, seed } = c;
  const hot = clamp01(1 - c.age / Math.max(4, c.life * 0.4));
  const fade = clamp01((c.life - c.age) / 1.8);
  glow(ctx, x, y, r * 2.1, '46, 28, 30', 0.6 * fade, 0.5);
  glow(ctx, x, y, r * 1.15, '34, 18, 22', 0.85 * fade, 0.5);
  glow(ctx, x, y, r * 1.5, '255, 110, 30', 0.4 * hot * fade, 0.5);
  // cracks, glowing and then going dark
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + hash(seed + i) * 0.6;
    const len = r * (1 + 0.7 * hash(seed + i + 20));
    const bend = (hash(seed + i + 40) - 0.5) * 0.7;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.15, y + Math.sin(a) * r * 0.07);
    ctx.lineTo(x + Math.cos(a + bend) * len * 0.6, y + Math.sin(a + bend) * len * 0.3);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len * 0.48);
    if (hot > 0.02) {
      ctx.strokeStyle = `rgba(255, 120, 30, ${0.35 * hot * fade})`;
      ctx.lineWidth = 5.5;
      ctx.stroke();
    }
    ctx.strokeStyle = `rgba(${Math.round(44 + 211 * hot)}, ${Math.round(26 + 144 * hot)}, ${Math.round(28 + 24 * hot)}, ${0.85 * fade})`;
    ctx.lineWidth = 1 + hot * 1.2;
    ctx.stroke();
  }
  glow(ctx, x, y, r * 0.75, '255, 140, 30', hot * fade, 0.5);
  glow(ctx, x, y, r * 0.34, '255, 244, 170', hot * hot * fade, 0.5);
  // a little smoke still coming off it
  for (let i = 0; i < 4; i++) {
    const p = frac(c.age * 0.45 + i / 4 + hash(seed));
    puff(ctx, 'smoke', i, x + Math.sin(seed + i * 2) * r * 0.35, y - p * r * 1.3, r * (0.2 + 0.3 * p), 0.5 * (1 - p) * fade * clamp01(hot * 2), i + c.age);
  }
}
