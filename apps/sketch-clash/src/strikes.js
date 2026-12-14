// The admin panel's two big strikes: meteors (a burning rock with a tail of fire and smoke, and the crater it leaves) and
// the nuke (a bomb down on the middle of the field, a breath drawn in, the white of it, a shock over the ground and a
// mushroom cloud with fire in it). What they keep is on world.admin (admin.js). Every shape is worked out from its age,
// so nothing flickers.
import { FEET } from './config.js?v=611';
import { drawScope, drawSight, drawMark } from './target.js?v=611';
import { meteorAt, fallTime, drawMeteor, impactAt, impactLife, drawImpact, drawCrater } from './meteor.js?v=611';
import { TAU, INK, clamp01, ease, frac, hash, rock } from './toon.js?v=611';
import { puff, glow, wave, spark } from './smoke.js?v=611';

export { meteorAt };

const DROP = 2.6; // when the bomb goes off
const LAND = 2.15; // and when it reaches the ground: in between, everything is drawn in to where it lies
const GONE = 7.5; // seconds after it goes off that the last of the cloud has cleared

const cloudSize = (world) => Math.min(world.h * 0.145, world.w * 0.195); // how wide the head of the cloud grows
const headAt = (world, n, e) => n.y - cloudSize(world) * (0.35 + 2.25 * ease(e / 2.2)); // and how high it has climbed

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
    A.craters.push({ x: n.x, y: n.y, r: Math.min(world.w, world.h) * 0.12, age: 0, life: 18, seed: 3 });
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
  if (n && n.t < LAND) {
    const q = clamp01(n.t / LAND);
    const s = world.h / 360;
    ctx.fillStyle = `rgba(30, 20, 36, ${0.08 + 0.3 * q})`;
    ctx.beginPath();
    ctx.ellipse(n.x, n.y, (6 + 16 * q) * s, (3 + 7 * q) * s, 0, 0, TAU);
    ctx.fill();
  }
}

// ---------------------------------------------------------------- the nuke
// the bomb itself, its nose at (0, 0) and pointing down: black steel, a red-hot nose, a green heart, rings about it
function drawBomb(ctx, x, y, s, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const pulse = 0.85 + 0.15 * Math.sin(t * 9);
  glow(ctx, 0, -44, 84 * pulse, '120, 255, 80', 0.5);
  // the two rings of power about it, a bead running round each: the far half first, the near half last
  const rings = (near) => {
    for (const [lean, turn] of [[-0.42, 6], [0.42, -7.4]]) {
      ctx.save();
      ctx.translate(0, -44);
      ctx.rotate(lean);
      for (const [colour, width] of [['rgba(130, 255, 90, 0.35)', 7], ['rgba(230, 255, 210, 0.95)', 2]]) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.ellipse(0, 0, 40, 12, 0, near ? 0 : Math.PI, near ? Math.PI : TAU);
        ctx.stroke();
      }
      const a = frac((t * turn) / TAU) * TAU;
      if (Math.sin(a) >= 0 === near) {
        glow(ctx, Math.cos(a) * 40, Math.sin(a) * 12, 13, '170, 255, 120', 1);
        glow(ctx, Math.cos(a) * 40, Math.sin(a) * 12, 4.5, '255, 255, 255', 1);
      }
      ctx.restore();
    }
  };
  rings(false);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  // swept fins, and the mouth the fire comes from
  ctx.fillStyle = '#d93a2b';
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(d * 11, -56);
    ctx.lineTo(d * 29, -80);
    ctx.lineTo(d * 27, -100);
    ctx.lineTo(d * 9, -82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#2b2f3a';
  ctx.beginPath();
  ctx.moveTo(-9, -70);
  ctx.lineTo(9, -70);
  ctx.lineTo(12, -86);
  ctx.lineTo(-12, -86);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // the body
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.bezierCurveTo(14, -5, 18, -22, 17, -42);
    ctx.bezierCurveTo(16, -62, 11, -72, 0, -73);
    ctx.bezierCurveTo(-11, -72, -16, -62, -17, -42);
    ctx.bezierCurveTo(-18, -22, -14, -5, 0, 2);
    ctx.closePath();
  };
  const steel = ctx.createLinearGradient(-18, 0, 18, 0);
  steel.addColorStop(0, '#171a22');
  steel.addColorStop(0.3, '#8e97ad');
  steel.addColorStop(0.45, '#4a5166');
  steel.addColorStop(1, '#14161d');
  body();
  ctx.fillStyle = steel;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // warning stripes going round it, which shows it spinning
  ctx.fillStyle = '#ffd23c';
  ctx.fillRect(-20, -64, 40, 11);
  ctx.fillStyle = INK;
  for (let i = -4; i < 5; i++) {
    const at = i * 11 + frac(t * 3) * 11;
    ctx.beginPath();
    ctx.moveTo(at, -64);
    ctx.lineTo(at + 5.5, -64);
    ctx.lineTo(at - 0.5, -53);
    ctx.lineTo(at - 6, -53);
    ctx.fill();
  }
  // the nose, hot from the fall
  const hot = ctx.createLinearGradient(0, -20, 0, 2);
  hot.addColorStop(0, 'rgba(200, 40, 20, 0)');
  hot.addColorStop(0.45, '#e2391f');
  hot.addColorStop(0.8, '#ffb02e');
  hot.addColorStop(1, '#fff7d0');
  ctx.fillStyle = hot;
  ctx.fillRect(-20, -20, 40, 24);
  ctx.restore();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = INK;
  body();
  ctx.stroke();
  // the window on its heart, with the sign for it
  const heart = ctx.createRadialGradient(0, -36, 0, 0, -36, 11);
  heart.addColorStop(0, '#f4ffe0');
  heart.addColorStop(0.55, '#8dff4e');
  heart.addColorStop(1, '#2c9a2a');
  ctx.fillStyle = heart;
  ctx.beginPath();
  ctx.arc(0, -36, 11, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + (i / 3) * TAU + t * 3;
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.arc(0, -36, 8, a - 0.5, a + 0.5);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, -36, 2, 0, TAU);
  ctx.fill();
  glow(ctx, 0, -36, 24 * pulse, '150, 255, 100', 0.6);
  // the air heaped up ahead of its nose
  for (const [colour, width] of [['rgba(255, 130, 40, 0.3)', 11], ['rgba(255, 196, 90, 0.75)', 4.5], ['rgba(255, 255, 240, 0.95)', 1.6]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(0, -18, 25, 26, 0, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.stroke();
  }
  rings(true);
  ctx.restore();
}

// embers lifting off the burnt ground, long after
function drawEmbers(ctx, n, big, e) {
  const on = clamp01((e - 0.9) / 0.8) * clamp01((GONE - 0.5 - e) / 2);
  if (on <= 0) return;
  for (let i = 0; i < 46; i++) {
    const p = frac(hash(i + 40) + e * (0.17 + 0.16 * hash(i + 41)));
    const x = n.x + (hash(i + 42) - 0.5) * big * 5 + Math.sin(e * 1.4 + i) * big * 0.16;
    const y = n.y + (hash(i + 43) - 0.5) * big * 1.1 - p * big * (1.2 + 2.2 * hash(i + 44));
    const see = on * Math.sin(Math.PI * p);
    glow(ctx, x, y, 3 + 4 * hash(i + 45), '255, 128, 30', see);
    glow(ctx, x, y, 1.8, '255, 244, 190', see);
  }
}

function drawCloud(ctx, world, n, e) {
  const gx = n.x;
  const gy = n.y;
  const big = cloudSize(world);
  const head = headAt(world, n, e);
  const R = big * (0.55 + 0.45 * ease(e / 1.2));
  const hot = clamp01(1 - (e - 0.3) / 3.8); // fire at first, then cooling to smoke
  const ember = clamp01(1 - (e - 0.8) / 4.6); // the glow that stays longest, under the cap and up the stem
  const loose = clamp01((e - 2.8) / 4.3); // and at last coming apart
  const tall = gy - head;
  const roll = e * 1.5; // the cap turning itself inside out

  // the dust and smoke rolling out along the ground, and a ring of fire running out ahead of it
  const out = ease(e / 2.2) + 0.12 * loose;
  const skirt = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * TAU + hash(i + 3) * 0.3;
    const far = big * (0.4 + 1.6 * out) * (0.72 + 0.42 * hash(i + 50));
    skirt.push({ i, deep: Math.sin(a), x: gx + Math.cos(a) * far, y: gy + Math.sin(a) * far * 0.3, r: big * (0.24 + 0.22 * hash(i + 70)) * (0.5 + 0.5 * ease(e / 0.5)) * (1 + 0.35 * loose) });
  }
  const run = e / 1.25;
  if (run < 1) {
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * TAU + hash(i + 7) * 0.12;
      const far = big * (0.5 + 3.3 * ease(run)) * (0.94 + 0.12 * hash(i + 11));
      skirt.push({ i, flame: true, deep: Math.sin(a) + 0.001, x: gx + Math.cos(a) * far, y: gy + Math.sin(a) * far * 0.34, r: big * (0.34 - 0.14 * run) * (0.8 + 0.5 * hash(i + 13)) });
    }
  }
  skirt.sort((a, b) => a.deep - b.deep);
  const ground = (p) => {
    if (p.flame) {
      const fade = clamp01((1 - run) * 1.8);
      puff(ctx, run < 0.4 ? 'orange' : 'red', p.i, p.x, p.y - p.r * 0.55, p.r, fade, p.i + e * 3);
      puff(ctx, run < 0.55 ? 'gold' : 'orange', p.i + 1, p.x, p.y - p.r * 0.3, p.r * 0.62, fade, p.i - e * 3);
      return;
    }
    puff(ctx, 'dust', p.i, p.x, p.y - p.r * 0.2, p.r, 0.72 - 0.3 * loose, hash(p.i) * TAU + e * 0.2);
    if (p.i % 3 === 0) puff(ctx, 'orange', p.i + 1, p.x, p.y - p.r * 0.1, p.r * 0.7, hot * hot * 0.85);
  };
  glow(ctx, gx, gy, big * 3.2, '255, 110, 30', 0.6 * ember, 0.36); // the ground lit by it
  skirt.filter((p) => p.deep < 0).forEach(ground);

  // the stem: smoke being drawn up off the ground, pinched in the middle, fire twisting up through it
  for (let i = 0; i < 34; i++) {
    const q = frac(i / 34 + e * 0.3);
    const wide = R * (q < 0.5 ? 0.6 - 0.66 * q : 0.27 + 0.36 * (q - 0.5));
    const twist = i * 2.4 + q * 8 - e * 2.6;
    const x = gx + Math.sin(twist) * wide * 0.6;
    const r = wide * (0.85 + 0.35 * hash(i + 9)) * (1 + 0.2 * loose);
    const there = Math.min(1, q * 9, (1 - q) * 6);
    puff(ctx, i % 3 ? 'smoke' : 'ash', i, x, gy - q * tall, r, there * 0.85, hash(i) * TAU + e * 0.5);
    puff(ctx, i % 2 ? 'red' : 'orange', i + 2, x, gy - q * tall, r * 0.8, there * Math.max(hot * 0.85, ember * 0.4 * Math.max(0, Math.cos(twist))), hash(i) * TAU - e * 0.6);
  }
  glow(ctx, gx, gy - tall * 0.5, R * 0.34, '255, 190, 80', 0.75 * ember, (tall * 0.62) / Math.max(1, R * 0.34));
  // the foot of it, thick where it leaves the ground
  for (let i = 0; i < 9; i++) {
    const x = gx + (i - 4) * R * 0.17;
    puff(ctx, 'smoke', i, x, gy - R * 0.12, R * 0.34, 0.75, i + e * 0.2);
    puff(ctx, 'orange', i + 1, x, gy - R * 0.14, R * 0.27, hot * 0.85);
  }

  // the head: a bank of puffs for the crown, and a ring round its rim rolling up through the middle and over
  const bank = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU + e * 0.4;
    const t = i * 2.39996 + roll;
    const wide = R * (0.95 + 0.16 * Math.cos(t));
    bank.push({ i, rim: true, under: Math.sin(t), deep: Math.sin(a), k: 1, x: gx + Math.cos(a) * wide, y: head + R * 0.22 + Math.sin(a) * R * 0.3 + Math.sin(t) * R * 0.16, r: R * (0.33 + 0.1 * hash(i + 5)) });
  }
  for (let i = 0; i < 36; i++) {
    const a = hash(i + 200) * TAU + e * 0.12;
    const k = Math.sqrt(hash(i + 300));
    bank.push({ i: i + 26, deep: Math.sin(a) * k * 0.8, k, x: gx + Math.cos(a) * k * R * 0.88, y: head - R * 0.14 + Math.sin(a) * k * R * 0.34 - (1 - k * k) * R * 0.6 + (hash(i + 400) - 0.5) * R * 0.2, r: R * (0.3 + 0.18 * hash(i + 500)) });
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
    // the fire in it, which lasts longest towards the middle and on the underside of the rim
    const burn = p.rim ? Math.max(hot * 0.7, ember * clamp01(p.under * 1.4)) : clamp01(hot * 1.5 - p.k * 0.55);
    puff(ctx, p.k < 0.45 ? 'gold' : p.k < 0.8 || p.rim ? 'orange' : 'red', p.i + 1, x, p.rim ? y + r * 0.16 : y, r * 0.8, burn * 0.85 * (1 - loose), hash(p.i + 9) * TAU - e * 0.4);
  }
  // lit from inside, and from underneath
  glow(ctx, gx, head + R * 0.42, R * 1.35, '255, 120, 24', 0.75 * ember, 0.42);
  glow(ctx, gx, head + R * 0.3, R * 0.6, '255, 214, 110', 0.85 * ember, 0.6);
  glow(ctx, gx, head, R * 1.15, '255, 176, 50', 0.6 * hot);
  glow(ctx, gx, head - R * 0.1, R * 0.62, '255, 250, 210', 0.9 * hot * hot);
  skirt.filter((p) => p.deep >= 0).forEach(ground);
  drawEmbers(ctx, n, big, e);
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
  const s = (world.h / 360) * 0.3; // (the bomb and its trail; the blast goes by cloudSize)
  const q = clamp01(n.t / LAND);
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
  glow(ctx, n.x, y - 40 * s, 62 * s, '255, 140, 40', 0.7);
  for (let k = 11; k >= 0; k--) {
    const p = frac(k / 12 + n.t * 3.1);
    puff(ctx, p < 0.18 ? 'cream' : p < 0.4 ? 'gold' : p < 0.7 ? 'orange' : 'red', k, n.x + Math.sin(k * 2.3 + n.t * 9) * 4 * p * s, y - (86 + 56 * p) * s, (14 - 9 * p) * s, 1 - p * p, k + n.t * 6);
  }
  drawBomb(ctx, n.x, y, s, n.t);
}

// it lies where it fell and draws the light in: streaks and a ring closing on a point that grows whiter
function drawCharge(ctx, world, n) {
  const c = clamp01((n.t - LAND) / (DROP - LAND));
  const big = cloudSize(world);
  const y = n.y - 8;
  wave(ctx, n.x, n.y, big * 3.2 * (1 - c * c), '255, 190, 120', c, 0.5, 0.45);
  for (let i = 0; i < 34; i++) {
    const p = clamp01(c * 1.5 - hash(i + 20) * 0.5);
    if (p <= 0 || p >= 1) continue;
    const a = (i / 34) * TAU + hash(i + 21) * 0.4;
    const far = big * (1.6 + 2.2 * hash(i + 22)) * (1 - p * p);
    const long = big * (0.2 + 0.9 * p);
    spark(ctx, n.x + Math.cos(a) * (far + long), y + Math.sin(a) * (far + long) * 0.7, n.x + Math.cos(a) * far, y + Math.sin(a) * far * 0.7, 3, '255, 180, 60', p);
  }
  glow(ctx, n.x, y, big * (0.5 + 1.1 * c), '255, 130, 40', 0.85);
  glow(ctx, n.x, y, big * (0.16 + 0.5 * c * c), '255, 255, 236', 1);
  glow(ctx, n.x, y, big * (0.1 + 0.25 * c * c), '255, 255, 255', 1);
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

// pale rings of cloud thrown out round the column: a wide one at its neck and a small one over the top
function drawHalo(ctx, world, n, e) {
  const big = cloudSize(world);
  const head = headAt(world, n, e);
  const p = (e - 0.45) / 2.2;
  if (p > 0 && p < 1) wave(ctx, n.x, head + big * 1.1, big * (0.9 + 2 * ease(p)), '196, 208, 236', 1 - p, 0.27, 0.34);
  const q = (e - 0.9) / 2;
  if (q > 0 && q < 1) wave(ctx, n.x, head - big * 0.55, big * (0.55 + 1.1 * ease(q)), '222, 214, 255', (1 - q) * 0.9, 0.25, 0.4);
}

// three bolts inside the smoke, one at a time, each holding its shape while it fades
function drawArcs(ctx, world, n, e) {
  const big = cloudSize(world);
  const head = headAt(world, n, e);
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
    glow(ctx, pts[3][0], pts[3][1], big * 0.8, '170, 140, 255', 0.75 * (1 - age));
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
    spark(ctx, px, py, x + 0.1, y, 1.4 + 1.4 * hash(i + 900), e < 0.9 ? '255, 228, 92' : e < 1.9 ? '255, 146, 43' : '226, 73, 31', fade);
  }
  ctx.globalAlpha = clamp01((2.8 - e) / 0.5);
  for (let i = 0; i < 14; i++) {
    const [x, y, land] = where(i + 90, e);
    rock(ctx, x, y, 2 + 2.4 * hash(i + 950), Math.min(e, land) * 8 + i, i);
    ctx.fillStyle = '#4a302b';
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// a wave going out over the whole field, `e` seconds old
function drawWave(ctx, world, n, e, strength) {
  if (e < 0 || e >= 1.3) return;
  const r = 30 + e * Math.hypot(world.w, world.h) * 0.85;
  wave(ctx, n.x, n.y, r, '255, 160, 80', (1 - e / 1.3) * strength, 0.55, 0.3);
}

function drawNuke(ctx, world, n) {
  const R = world.h * 0.085; // the size of the sight
  if (n.t < DROP) {
    const q = clamp01(n.t / DROP);
    const drawn = clamp01((n.t - LAND) / (DROP - LAND));
    drawScope(ctx, world, n.x, n.y, R, 0.5 * ease(n.t / 0.6) + 0.22 * drawn);
    ctx.save();
    ctx.globalAlpha = 1 - drawn; // (the sight goes as it is drawn in)
    if (drawn < 1) drawSight(ctx, n.x, n.y, R, q, n.t);
    ctx.restore();
    if (n.t < LAND) drawFall(ctx, world, n);
    else drawCharge(ctx, world, n);
    return;
  }
  const e = n.t - DROP;
  const big = cloudSize(world);
  // the sky stays dark a moment, so that the fire stands out of it
  drawScope(ctx, world, n.x, n.y - big, big, 0.55 * clamp01((2.6 - e) / 1.7));
  drawRays(ctx, n.x, n.y - big * 0.5, big, e);
  drawFading(ctx, world, n, e);
  drawHalo(ctx, world, n, e);
  drawArcs(ctx, world, n, e);
  // the fireball it starts as, swelling out from the ground
  if (e < 1.3) {
    const r = 12 + big * 2 * ease(e / 0.8);
    const fade = clamp01((1.3 - e) / 0.75);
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
  if (e < 0.9) {
    const w = big * 0.8 * (1 - e / 0.9) + 2;
    const g = ctx.createLinearGradient(n.x - w, 0, n.x + w, 0);
    g.addColorStop(0, 'rgba(255, 210, 110, 0)');
    g.addColorStop(0.5, `rgba(255, 253, 235, ${1 - e / 0.9})`);
    g.addColorStop(1, 'rgba(255, 210, 110, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(n.x - w, 0, w * 2, n.y);
  }
  drawWave(ctx, world, n, e, 1);
  drawWave(ctx, world, n, e - 0.3, 0.7);
  drawDebris(ctx, world, n, e);
  // the flash: white from where it went off, burning away through yellow (once only, no flicker)
  if (e < 0.6) {
    const white = e < 0.08 ? 1 : 1 - (e - 0.08) / 0.52;
    const g = ctx.createRadialGradient(n.x, n.y - big, 0, n.x, n.y - big, Math.hypot(world.w, world.h) * 0.7);
    g.addColorStop(0, `rgba(255, 255, 250, ${white})`);
    g.addColorStop(1, `rgba(255, ${Math.round(240 - 90 * clamp01(e * 1.6))}, ${Math.round(210 - 150 * clamp01(e * 1.6))}, ${white * 0.85})`);
    ctx.fillStyle = g;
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
