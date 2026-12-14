// The admin panel's two big strikes: meteors (a burning rock with a tail of fire and smoke, and the crater it leaves) and
// the nuke (a bomb down on the middle of the field, the white of it, a shock over the ground and a mushroom cloud).
// What they keep is on world.admin (admin.js). Every shape is worked out from its age, so nothing flickers.
import { FEET } from './config.js?v=570';
import { drawScope, drawSight, drawMark } from './target.js?v=570';
import { meteorAt, fallTime, drawMeteor, impactAt, impactLife, drawImpact, drawCrater } from './meteor.js?v=570';
import { TAU, INK, clamp01, ease, hash, rock } from './toon.js?v=570';

export { meteorAt };


const DROP = 2.6; // and the bomb
const GONE = 7.5; // seconds after it goes off that the last of the cloud has cleared

const cloudSize = (world) => Math.min(world.h * 0.16, world.w * 0.21); // how wide the head of the cloud grows


export function launchNuke(world, A) {
  if (A.nuke) return false;
  A.nuke = { t: 0, x: world.w / 2, y: world.h * 0.7, hit: 0, beep: 0, locked: false };
  if (world.sfx) world.sfx('fall', A.nuke.x);
  return true;
}

export const clearStrikes = (A) => Object.assign(A, { meteors: [], craters: [], impacts: [], nuke: null, heat: 0 });

// `strike()` strikes down everyone on the field
export function stepStrikes(world, A, dt, strike) {
  for (const m of A.meteors) {
    m.t += dt;
    if (m.t < fallTime(m)) continue;
    // (no side of their own, so they fall on everyone alike; the burst is drawn by meteor.js)
    world.explode({ x1: m.x, y1: m.y, radius: m.big ? 125 : 52, damage: m.big ? 900 : 220, side: 'admin', owner: null, quiet: true });
    A.craters.push({ x: m.x, y: m.y + FEET, r: m.big ? 66 : 25, age: 0, life: m.big ? 15 : 9, seed: m.seed });
    A.impacts.push(impactAt(m));
    if (world.sfx) world.sfx(m.big ? 'nuke' : 'boom', m.x);
    if (world.onQuake) world.onQuake(!m.big);
  }
  if (A.meteors.length) A.meteors = A.meteors.filter((m) => m.t < fallTime(m));
  for (const c of A.craters) c.age += dt;
  if (A.craters.length) A.craters = A.craters.filter((c) => c.age < c.life).slice(-30);
  for (const i of A.impacts) i.age += dt;
  if (A.impacts.length) A.impacts = A.impacts.filter((i) => i.age < impactLife(i));
  // the sky reddens while they are coming
  A.heat += ((A.meteors.length > 1 ? 1 : 0) - A.heat) * Math.min(1, dt * 2.2);

  const n = A.nuke;
  if (!n) return;
  n.t += dt;
  // the sight beeping faster and faster, and then the long note of having locked on
  const q = n.t / DROP;
  if (!n.hit && q >= 0.72 && !n.locked) {
    n.locked = true;
    if (world.sfx) world.sfx('lock', n.x);
  } else if (!n.locked && n.t >= n.beep) {
    if (world.sfx) world.sfx('beep', n.x);
    n.beep = n.t + Math.max(0.09, 0.42 - 0.46 * q);
  }
  if (n.t >= DROP && !n.hit) {
    n.hit = 1;
    strike();
    world.hitProps(n.x, n.y, Math.max(world.w, world.h), 400);
    A.craters.push({ x: n.x, y: n.y, r: Math.min(world.w, world.h) * 0.18, age: 0, life: 18, seed: 3 });
    if (world.sfx) world.sfx('nuke', n.x);
    if (world.onQuake) world.onQuake();
  } else if (n.t >= DROP + 0.5 && n.hit === 1) {
    n.hit = 2;
    strike(); // (and whoever that somehow missed)
  }
  if (n.t >= DROP + GONE) A.nuke = null;
}

// ---------------------------------------------------------------- on the ground, under everyone
export function drawStrikesGround(ctx, dpr, world) {
  const A = world.admin;
  if (!A) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const c of A.craters) drawCrater(ctx, c);
  // the shadow of each meteor, gathering where it is coming down
  for (const m of A.meteors) {
    if (m.t < 0) continue;
    const q = clamp01(m.t / fallTime(m));
    const k = m.big ? 2.6 : 1;
    ctx.fillStyle = `rgba(30, 20, 36, ${0.1 + 0.34 * q})`;
    ctx.beginPath();
    ctx.ellipse(m.x, m.y + FEET, (8 + 18 * q) * k, (4 + 9 * q) * k, 0, 0, TAU);
    ctx.fill();
  }
  const n = A.nuke;
  if (n && !n.hit) {
    const q = clamp01(n.t / DROP);
    const s = world.h / 360;
    ctx.fillStyle = `rgba(30, 20, 36, ${0.08 + 0.3 * q})`;
    ctx.beginPath();
    ctx.ellipse(n.x, n.y, (14 + 40 * q) * s, (6 + 18 * q) * s, 0, 0, TAU);
    ctx.fill();
  }
}

// ---------------------------------------------------------------- the nuke
// the bomb itself, its nose at (0, 0) and pointing down
function drawBomb(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  // the tail fins
  ctx.fillStyle = '#4a5240';
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(d * 6, -52);
    ctx.lineTo(d * 22, -76);
    ctx.lineTo(d * 22, -92);
    ctx.lineTo(d * 7, -82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillRect(-7, -86, 14, 30);
  ctx.strokeRect(-7, -86, 14, 30);
  // the body
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(20, -4, 22, -40, 12, -60);
  ctx.quadraticCurveTo(7, -68, 0, -68);
  ctx.quadraticCurveTo(-7, -68, -12, -60);
  ctx.bezierCurveTo(-22, -40, -20, -4, 0, 0);
  ctx.fillStyle = '#626b50';
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#7c8664';
  ctx.fillRect(-20, -70, 13, 72);
  ctx.fillStyle = '#ffd23c';
  ctx.fillRect(-24, -44, 48, 22);
  ctx.restore();
  ctx.stroke();
  // the sign for it
  ctx.fillStyle = INK;
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + (i / 3) * TAU;
    ctx.beginPath();
    ctx.moveTo(0, -33);
    ctx.arc(0, -33, 8.5, a - 0.52, a + 0.52);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd23c';
  ctx.beginPath();
  ctx.arc(0, -33, 3.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(0, -33, 1.8, 0, TAU);
  ctx.fill();
  ctx.restore();
}

// ---------- smoke: the cloud is nothing but soft puffs of it, with no edge drawn anywhere ----------
const sprites = new Map();
// a ragged puff of one colour: soft blobs heaped up (the same way every time), lighter on top and darker underneath
function wisp(name, [r, g, b], kind) {
  const key = name + kind;
  let c = sprites.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = 128;
  const q = c.getContext('2d');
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
  sprites.set(key, c);
  return c;
}
const TONES = {
  ash: [86, 76, 80], smoke: [124, 111, 108], pale: [164, 150, 142], dust: [172, 147, 124],
  red: [208, 66, 26], orange: [255, 138, 34], gold: [255, 208, 82],
};
function puff(ctx, tone, i, x, y, r, alpha, turn = 0) {
  if (alpha <= 0.01 || r <= 0) return;
  ctx.globalAlpha = Math.min(1, alpha);
  const kind = i % 4;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.drawImage(wisp(tone, TONES[tone], kind), -r, -r, r * 2, r * 2);
  ctx.restore();
}

function drawCloud(ctx, world, n, e) {
  const gx = n.x;
  const gy = n.y;
  const big = cloudSize(world);
  const rise = ease(e / 2.6);
  const head = gy - big * 0.35 - world.h * 0.29 * rise;
  const R = big * (0.55 + 0.45 * ease(e / 1.4));
  const hot = clamp01(1 - (e - 0.3) / 3.6); // fire at first, then cooling to smoke
  const loose = clamp01((e - 2.6) / 4.5); // and at last coming apart
  const tall = gy - head;

  // the dust and smoke rolling out along the ground
  const out = ease(e / 2.4) + 0.12 * loose;
  const skirt = [];
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * TAU + hash(i + 3) * 0.3;
    const far = big * (0.4 + 1.75 * out) * (0.72 + 0.42 * hash(i + 50));
    skirt.push({ i, deep: Math.sin(a), x: gx + Math.cos(a) * far, y: gy + Math.sin(a) * far * 0.3, r: big * (0.24 + 0.24 * hash(i + 70)) * (0.5 + 0.5 * ease(e / 0.5)) * (1 + 0.35 * loose) });
  }
  skirt.sort((a, b) => a.deep - b.deep);
  const ground = (p) => {
    puff(ctx, 'dust', p.i, p.x, p.y - p.r * 0.2, p.r, 0.72 - 0.3 * loose, hash(p.i) * TAU + e * 0.2);
    if (p.i % 3 === 0) puff(ctx, 'orange', p.i + 1, p.x, p.y - p.r * 0.1, p.r * 0.7, hot * hot * 0.85);
  };
  skirt.filter((p) => p.deep < 0).forEach(ground);

  // the stem: smoke being drawn up off the ground, pinched in the middle
  for (let i = 0; i < 40; i++) {
    const q = (i / 40 + e * 0.22) % 1;
    const wide = R * (q < 0.5 ? 0.62 - 0.66 * q : 0.29 + 0.36 * (q - 0.5));
    const x = gx + Math.sin(i * 2.4 + q * 6) * wide * 0.55;
    const r = wide * (0.85 + 0.35 * hash(i + 9)) * (1 + 0.2 * loose);
    const there = Math.min(1, q * 9, (1 - q) * 6);
    puff(ctx, i % 3 ? 'smoke' : 'ash', i, x, gy - q * tall, r, there * 0.85, hash(i) * TAU + e * 0.5);
    puff(ctx, i % 2 ? 'red' : 'orange', i + 2, x, gy - q * tall, r * 0.8, there * hot * 0.8, hash(i) * TAU - e * 0.6);
  }
  // the foot of it, thick where it leaves the ground
  for (let i = 0; i < 9; i++) {
    const x = gx + (i - 4) * R * 0.17;
    puff(ctx, 'smoke', i, x, gy - R * 0.12, R * 0.34, 0.75, i + e * 0.2);
    puff(ctx, 'orange', i + 1, x, gy - R * 0.14, R * 0.27, hot * 0.85);
  }

  // the head: a great bank of puffs, with a ring of them rolling over and under round its rim
  const bank = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU + e * 0.4;
    bank.push({ i, deep: Math.sin(a), k: 1, x: gx + Math.cos(a) * R * 1.02, y: head + R * 0.2 + Math.sin(a) * R * 0.32 + Math.sin(e * 1.7 + i * 2) * R * 0.05, r: R * (0.34 + 0.12 * hash(i + 5)) });
  }
  for (let i = 0; i < 44; i++) {
    const a = hash(i + 200) * TAU + e * 0.12;
    const k = Math.sqrt(hash(i + 300));
    bank.push({ i: i + 18, deep: Math.sin(a) * k * 0.8, k, x: gx + Math.cos(a) * k * R * 0.9, y: head - R * 0.14 + Math.sin(a) * k * R * 0.34 - (1 - k * k) * R * 0.55 + (hash(i + 400) - 0.5) * R * 0.2, r: R * (0.3 + 0.18 * hash(i + 500)) });
  }
  bank.sort((a, b) => a.deep - b.deep);
  for (const p of bank) {
    // coming apart: the puffs drift out from the middle, swell and thin
    const x = gx + (p.x - gx) * (1 + 0.35 * loose);
    const y = head + (p.y - head) * (1 + 0.25 * loose) - loose * R * 0.15;
    const r = p.r * (1 + 0.3 * loose);
    const high = clamp01((head + R * 0.25 - p.y) / (R * 0.9)); // (near the top of it the light catches)
    const tone = high > 0.55 ? 'pale' : high > 0.15 ? 'smoke' : 'ash';
    puff(ctx, tone, p.i, x, y, r, 0.92 - 0.35 * loose, hash(p.i) * TAU + e * (p.i % 2 ? 0.25 : -0.25));
    // the fire in it, which lasts longest towards the middle
    const burn = clamp01(hot * 1.5 - p.k * 0.55);
    puff(ctx, p.k < 0.45 ? 'gold' : p.k < 0.8 ? 'orange' : 'red', p.i + 1, x, y, r * 0.82, burn * 0.85, hash(p.i + 9) * TAU - e * 0.4);
  }
  // the heart of it still burning
  ctx.globalAlpha = 1;
  if (hot > 0) {
    const g = ctx.createRadialGradient(gx, head, 0, gx, head, R * 1.1);
    g.addColorStop(0, `rgba(255, 246, 190, ${0.8 * hot})`);
    g.addColorStop(0.45, `rgba(255, 176, 50, ${0.45 * hot})`);
    g.addColorStop(1, 'rgba(255, 90, 30, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(gx, head, R * 1.1, 0, TAU);
    ctx.fill();
  }
  skirt.filter((p) => p.deep >= 0).forEach(ground);
  ctx.globalAlpha = 1;
}

// The cloud is made of many shapes laid over one another, so to thin it away as one thing it is painted whole into a
// picture of its own first, and that picture faded
let buffer = null;
function drawFading(ctx, world, n, e) {
  const see = clamp01((GONE - e) / 2.2);
  if (see >= 1) {
    drawCloud(ctx, world, n, e);
    return;
  }
  if (!buffer) buffer = document.createElement('canvas');
  const { width, height } = ctx.canvas;
  if (buffer.width !== width || buffer.height !== height) Object.assign(buffer, { width, height });
  const own = buffer.getContext('2d');
  own.setTransform(1, 0, 0, 1, 0, 0);
  own.clearRect(0, 0, width, height);
  own.setTransform(ctx.getTransform());
  own.lineCap = 'round';
  own.lineJoin = 'round';
  drawCloud(own, world, n, e);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = see;
  ctx.drawImage(buffer, 0, 0);
  ctx.restore();
}

// the bomb on its way: fire and smoke behind it, and a red line from its nose to the mark
function drawFall(ctx, world, n) {
  const s = (world.h / 360) * 0.72;
  const q = clamp01(n.t / DROP);
  const y = -10 + (n.y + 10) * q * q;
  ctx.strokeStyle = 'rgba(255, 32, 22, 0.6)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(n.x, y);
  ctx.lineTo(n.x, n.y);
  ctx.stroke();
  for (let k = 9; k >= 0; k--) {
    puff(ctx, k < 2 ? 'orange' : k % 2 ? 'smoke' : 'pale', k, n.x + Math.sin(n.t * 3 + k * 2.1) * (2 + k) * s, y - (108 + k * 20) * s, (13 + k * 3.2) * s, 0.85 * (1 - k / 11), k + n.t);
  }
  ctx.globalAlpha = 1;
  for (const [colour, wide, long] of [['#ef4a22', 12, 58], ['#ff922b', 8, 42], ['#ffe45c', 4.5, 26]]) {
    const tip = long * (1 + 0.12 * Math.sin(n.t * 24 + wide));
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(n.x - wide * s, y - 84 * s);
    ctx.quadraticCurveTo(n.x - wide * s, y - (84 + tip * 0.55) * s, n.x, y - (84 + tip) * s);
    ctx.quadraticCurveTo(n.x + wide * s, y - (84 + tip * 0.55) * s, n.x + wide * s, y - 84 * s);
    ctx.fill();
  }
  drawBomb(ctx, n.x, y, s);
}

// rays of light turning out of the fireball
function drawRays(ctx, x, y, big, e) {
  if (e >= 1.4) return;
  ctx.fillStyle = `rgba(255, 196, 80, ${0.34 * (1 - e / 1.4)})`;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + e * 0.5 + hash(i) * 0.2;
    const far = big * (3 + 3.5 * hash(i + 30)) * ease(e / 0.35);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, far, a - 0.055, a + 0.055);
    ctx.closePath();
    ctx.fill();
  }
}

// a pale ring of cloud thrown out round the neck of the column
function drawHalo(ctx, world, n, e) {
  const p = (e - 0.5) / 2.3;
  if (p <= 0 || p >= 1) return;
  const big = cloudSize(world);
  const head = n.y - big * 0.35 - world.h * 0.29 * ease(e / 2.6);
  const r = big * (0.9 + 1.9 * ease(p));
  ctx.save();
  ctx.translate(n.x, head + big * 1.05);
  ctx.scale(1, 0.27);
  const g = ctx.createRadialGradient(0, 0, r * 0.66, 0, 0, r);
  g.addColorStop(0, 'rgba(196, 208, 236, 0)');
  g.addColorStop(0.6, `rgba(196, 208, 236, ${0.8 * (1 - p)})`);
  g.addColorStop(0.82, `rgba(255, 255, 255, ${0.9 * (1 - p)})`);
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  ctx.restore();
}

// three bolts inside the smoke, one at a time, each holding its shape while it fades
function drawArcs(ctx, world, n, e) {
  const big = cloudSize(world);
  const head = n.y - big * 0.35 - world.h * 0.29 * ease(e / 2.6);
  [1.15, 1.95, 2.8].forEach((when, k) => {
    const age = (e - when) / 0.32;
    if (age < 0 || age >= 1) return;
    const pts = [];
    let x = n.x + (hash(k * 9 + 1) - 0.5) * big * 1.3;
    let y = head - big * 0.3;
    for (let i = 0; i < 7; i++) {
      pts.push([x, y]);
      x += (hash(k * 9 + i + 2) - 0.5) * big * 0.7;
      y += big * 0.24;
    }
    ctx.globalAlpha = 1 - age * age;
    for (const [colour, width] of [['rgba(150, 120, 255, 0.45)', 7], ['#d9ccff', 2.8], ['#ffffff', 1.2]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });
}

// sparks and lumps of the ground thrown high, coming down all over the field
function drawDebris(ctx, world, n, e) {
  if (e >= 3.8) return;
  const big = cloudSize(world);
  const fall = big * 5;
  const where = (i, t) => {
    const a = hash(i + 600) * TAU;
    const speed = big * (0.4 + 2.6 * hash(i + 700));
    const up = big * (2 + 4.6 * hash(i + 800));
    const held = Math.max(0, Math.min(t, (2 * up) / fall));
    return [n.x + Math.cos(a) * speed * held, n.y + Math.sin(a) * speed * held * 0.45 - (up * held - (fall / 2) * held * held), (2 * up) / fall];
  };
  for (let i = 0; i < 80; i++) {
    const [x, y, land] = where(i, e);
    const fade = clamp01(1 - (e - land) / 0.8) * clamp01((3.8 - e) / 0.8);
    if (fade <= 0) continue;
    const [px, py] = where(i, e - 0.06);
    ctx.globalAlpha = fade;
    ctx.strokeStyle = e < 0.9 ? '#ffe45c' : e < 1.9 ? '#ff922b' : '#e2491f';
    ctx.lineWidth = 1.6 + 1.6 * hash(i + 900);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(x + 0.1, y);
    ctx.stroke();
  }
  ctx.globalAlpha = clamp01((2.8 - e) / 0.5);
  for (let i = 0; i < 14; i++) {
    const [x, y, land] = where(i + 90, e);
    rock(ctx, x, y, 2.6 + 3 * hash(i + 950), Math.min(e, land) * 8 + i, i);
    ctx.fillStyle = '#4a302b';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// a wave going out over the whole field, `e` seconds old
function drawWave(ctx, world, n, e, strength) {
  if (e < 0 || e >= 1.3) return;
  const r = 30 + e * Math.hypot(world.w, world.h) * 0.85;
  const fade = (1 - e / 1.3) * strength;
  ctx.save();
  ctx.translate(n.x, n.y);
  ctx.scale(1, 0.55);
  const g = ctx.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.08);
  g.addColorStop(0, 'rgba(255, 170, 90, 0)');
  g.addColorStop(0.6, `rgba(255, 160, 80, ${0.45 * fade})`);
  g.addColorStop(0.85, `rgba(255, 255, 255, ${0.95 * fade})`);
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.08, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawNuke(ctx, world, n) {
  const R = world.h * 0.135; // the size of the sight
  if (n.t < DROP) {
    const q = clamp01(n.t / DROP);
    drawScope(ctx, world, n.x, n.y, R, 0.5 * ease(n.t / 0.6));
    drawSight(ctx, n.x, n.y, R, q, n.t);
    drawFall(ctx, world, n);
    return;
  }
  const e = n.t - DROP;
  const big = cloudSize(world);
  // the sky stays dark a moment, so that the fire stands out of it
  drawScope(ctx, world, n.x, n.y - big, big, 0.46 * clamp01((2.4 - e) / 1.6));
  drawRays(ctx, n.x, n.y - big * 0.5, big, e);
  drawFading(ctx, world, n, e);
  drawHalo(ctx, world, n, e);
  drawArcs(ctx, world, n, e);
  // the fireball it starts as, swelling out from the ground
  if (e < 1.5) {
    const r = 16 + big * 1.9 * ease(e / 0.9);
    const fade = clamp01((1.5 - e) / 0.8);
    const y = n.y - r * 0.3;
    const g = ctx.createRadialGradient(n.x, y, 0, n.x, y, r);
    g.addColorStop(0, `rgba(255, 252, 220, ${fade})`);
    g.addColorStop(0.35, `rgba(255, 214, 70, ${fade})`);
    g.addColorStop(0.7, `rgba(255, 122, 30, ${0.9 * fade})`);
    g.addColorStop(1, 'rgba(230, 60, 20, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(n.x, y, r, 0, TAU);
    ctx.fill();
  }
  // a pillar of light standing where it hit
  if (e < 0.8) {
    const w = big * 0.75 * (1 - e / 0.8) + 2;
    const g = ctx.createLinearGradient(n.x - w, 0, n.x + w, 0);
    g.addColorStop(0, 'rgba(255, 210, 110, 0)');
    g.addColorStop(0.5, `rgba(255, 253, 235, ${1 - e / 0.8})`);
    g.addColorStop(1, 'rgba(255, 210, 110, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(n.x - w, 0, w * 2, n.y);
  }
  drawWave(ctx, world, n, e, 1);
  drawWave(ctx, world, n, e - 0.3, 0.7);
  drawDebris(ctx, world, n, e);
  // the flash: everything white, then the white burning off through yellow (once only, no flicker)
  if (e < 0.85) {
    const white = e < 0.12 ? 1 : 1 - (e - 0.12) / 0.73;
    ctx.fillStyle = `rgba(255, ${Math.round(255 - 40 * clamp01(e))}, ${Math.round(255 - 150 * clamp01(e))}, ${white})`;
    ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  }
}

// over everyone
export function drawStrikes(ctx, dpr, world) {
  const A = world.admin;
  if (!A) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (A.heat > 0.01) {
    const g = ctx.createRadialGradient(world.w / 2, world.h * 0.6, world.h * 0.2, world.w / 2, world.h * 0.6, Math.hypot(world.w, world.h) * 0.7);
    g.addColorStop(0, `rgba(255, 110, 40, ${0.07 * A.heat})`);
    g.addColorStop(1, `rgba(150, 26, 12, ${0.42 * A.heat})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  }
  for (const i of A.impacts) drawImpact(ctx, i);
  if (A.nuke) drawNuke(ctx, world, A.nuke);
  for (const m of A.meteors) if (m.t >= 0) drawMark(ctx, m.x, m.y + FEET, clamp01(m.t / fallTime(m)), m.big ? 2.7 : 1);
  for (const m of A.meteors) if (m.t >= 0) drawMeteor(ctx, m);
}
