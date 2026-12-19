// The admin's events: an EARTHQUAKE that throws everyone off their feet, ACID RAIN that eats away at them,
// TELEPORT CHAOS, which drops every fighter somewhere else, again and again, ROLLING BOULDERS that flatten them, RAGE, and a GIANT TNT.
import { FEET } from './config.js?v=683';
import { WALL, WATER } from './terrain.js?v=683';
import { TAU, clamp01, ease, frac, hash, rock, star } from './toon.js?v=683';
import { puff, glow, wave } from './smoke.js?v=683';

const INK = '#26232c';
const of = (world) => world.havoc || (world.havoc = { quake: null, acid: null, jump: null, roll: null, rage: null, tnt: null });
const around = (o) => !o.dead && !o.buried;
// (whoever is held, floating, up a tower or in a lamp stays where they are)
const movable = (o) => around(o) && !o.held && !o.bubble && !o.lofted && !o.lamped && o.popT == null && !o.isSafe && !o.isLamp && !(o.perch && o.perch.state !== 'walk');

// ================================================================ the earthquake
const JOLTS = [0.2, 1.2, 2.2, 3.3, 4.4];
const QUAKE = 6;

export function earthquake(world) {
  const H = of(world);
  if (H.quake) return false;
  H.quake = { t: 0, next: 0, rocks: [], dust: [] };
  return true;
}

function jolt(world, Q, spare) {
  world.onQuake?.();
  world.sfx?.('boom', world.w * Math.random());
  for (const o of [...world.units]) {
    if (!movable(o) || spare(o)) continue;
    world.trip?.(o, (Math.random() - 0.5) * 90, (Math.random() - 0.5) * 45);
    world.hurt(o, Math.max(11, o.def.hp * 0.025), o.x, o.y, 'blast');
  }
  world.hitProps(world.w * Math.random(), world.h * (0.3 + Math.random() * 0.5), 60, 60);
  // stones and dust burst up out of the ground all over
  const spots = 7 + Math.round(world.w / 40);
  for (let i = 0; i < spots; i++) {
    const x = Math.random() * world.w;
    const y = world.h * (0.14 + 0.8 * Math.random());
    const wait = Math.random() * 0.3;
    Q.dust.push({ x, y, age: -wait, life: 0.8 + Math.random() * 0.6, r: 10 + Math.random() * 14 });
    for (let k = 0; k < 2; k++) {
      Q.rocks.push({ x: x + (Math.random() - 0.5) * 16, y: y + (Math.random() - 0.5) * 8, z: 0, wait, vx: (Math.random() - 0.5) * 80, vz: 130 + Math.random() * 200, size: 2.4 + Math.random() * 4.6, turn: Math.random() * TAU, spin: (Math.random() - 0.5) * 9, seed: (Math.random() * 12) | 0 });
    }
  }
}

function stepQuake(world, H, dt, spare) {
  const Q = H.quake;
  Q.t += dt;
  while (Q.next < JOLTS.length && Q.t >= JOLTS[Q.next]) {
    jolt(world, Q, spare);
    Q.next++;
  }
  for (const r of Q.rocks) {
    if (r.wait > 0) {
      r.wait -= dt;
      continue;
    }
    r.vz -= 520 * dt;
    r.z += r.vz * dt;
    r.x += r.vx * dt;
    r.turn += r.spin * dt;
  }
  Q.rocks = Q.rocks.filter((r) => r.z >= 0);
  for (const d of Q.dust) d.age += dt;
  Q.dust = Q.dust.filter((d) => d.age < d.life);
  if (Q.t >= QUAKE) H.quake = null;
}

function drawQuake(ctx, world, Q) {
  const see = clamp01(Q.t / 0.4) * clamp01((QUAKE - Q.t) / 0.8);
  ctx.fillStyle = `rgba(122, 86, 50, ${0.13 * see})`;
  ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  for (const d of Q.dust) {
    if (d.age < 0) continue;
    const p = d.age / d.life;
    puff(ctx, 'dust', (d.x | 0) % 4, d.x, d.y - 14 * p, d.r * (0.6 + 1.1 * ease(p)), 0.75 * (1 - p), d.x + p);
  }
  for (const r of Q.rocks) {
    if (r.wait > 0) continue;
    glow(ctx, r.x, r.y + FEET, r.size * 1.6, '40, 28, 20', 0.3, 0.4);
    rock(ctx, r.x, r.y + FEET - r.z, r.size, r.turn, r.seed);
    ctx.fillStyle = r.seed % 3 ? '#94806c' : '#b19c84';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
}

// ================================================================ acid rain
const POUR = 10;
const BITE = 0.5; // how often it eats at them

export function acidRain(world) {
  const H = of(world);
  if (H.acid) return false;
  H.acid = { t: 0, tick: 1.1 };
  world.sfx?.('whoosh', world.w / 2);
  return true;
}

function stepAcid(world, H, dt) {
  const R = H.acid;
  R.t += dt;
  R.tick -= dt;
  if (R.t > 0.9 && R.t < POUR - 0.6) {
    const bite = R.tick <= 0;
    if (bite) R.tick = BITE;
    for (const o of [...world.units]) {
      if (!around(o)) continue;
      o.acid = true;
      o.burn = 0; // (it puts fires out, at least)
      if (bite) world.hurt(o, Math.max(8, o.def.hp * 0.055), o.x, o.y, 'poison');
    }
    if (bite && Math.random() < 0.6) world.sfx?.('whoosh', world.w * Math.random());
  }
  if (R.t >= POUR) endAcid(world, H);
}

function endAcid(world, H) {
  for (const u of world.units) u.acid = false;
  H.acid = null;
}

const acidSee = (R) => clamp01(R.t / 1) * clamp01((POUR - R.t) / 1);

// puddles that gather and spit, and rings where the drops land
function drawAcidGround(ctx, world, R) {
  const see = acidSee(R);
  const pools = Math.max(10, Math.min(26, Math.round((world.w * world.h) / 30000)));
  for (let i = 0; i < pools; i++) {
    const x = hash(i + 5) * world.w;
    const y = world.h * (0.14 + 0.8 * hash(i + 55));
    const r = (16 + 22 * hash(i + 9)) * ease((R.t - 1 - hash(i) * 2) / 3);
    if (r <= 1) continue;
    glow(ctx, x, y, r * 1.5, '120, 220, 20', 0.7 * see, 0.45);
    glow(ctx, x, y, r * 0.8, '214, 255, 60', 0.75 * see, 0.45);
    for (let k = 0; k < 2; k++) {
      const p = frac(R.t * 0.9 + hash(i * 3 + k));
      ctx.strokeStyle = `rgba(232, 255, 150, ${(1 - p) * see})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x + (hash(i * 7 + k) - 0.5) * r, y - p * 9, 1 + 3 * p, 0, TAU);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = `rgba(150, 230, 40, ${0.8 * see})`;
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 70; i++) {
    const beat = R.t * 2.4 + hash(i + 300);
    const p = frac(beat);
    const k = Math.floor(beat);
    const x = hash(i * 13 + k * 7) * world.w;
    const y = world.h * (0.1 + 0.88 * hash(i * 17 + k * 3));
    ctx.globalAlpha = 1 - p;
    ctx.beginPath();
    ctx.ellipse(x, y, 2 + 9 * p, (2 + 9 * p) * 0.42, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawAcid(ctx, world, R) {
  const see = acidSee(R);
  const sky = ctx.createLinearGradient(0, 0, 0, world.h);
  sky.addColorStop(0, `rgba(30, 56, 8, ${0.52 * see})`);
  sky.addColorStop(1, `rgba(60, 96, 14, ${0.2 * see})`);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  // the rain, slanting: a soft green streak with a bright one down it
  const drops = Math.min(230, Math.round((world.w * world.h) / 2000));
  ctx.beginPath();
  for (let i = 0; i < drops; i++) {
    const x = frac(hash(i) - R.t * (0.14 + 0.05 * hash(i + 5))) * (world.w + 40) - 20;
    const y = frac(hash(i + 200) + R.t * (1.05 + 0.4 * hash(i + 7))) * (world.h + 40) - 20;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 3.4, y + 15);
  }
  ctx.strokeStyle = `rgba(130, 230, 20, ${0.45 * see})`;
  ctx.lineWidth = 3.4;
  ctx.stroke();
  ctx.strokeStyle = `rgba(226, 255, 120, ${0.95 * see})`;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  // the clouds it falls from
  const n = Math.ceil(world.w / 92) + 1;
  for (let i = 0; i < n; i++) {
    const x = (i * world.w) / (n - 1) + Math.sin(R.t * 0.6 + i * 2) * 16;
    const y = -50 + 84 * ease(R.t / 1.2) + (i % 2) * 18;
    for (let k = 0; k < 11; k++) {
      const across = (hash(i * 7 + k) - 0.5) * 2;
      const down = hash(i * 7 + k + 30) - 0.5;
      puff(ctx, down > 0.1 ? 'bile' : 'rot', k, x + across * 68, y + down * 38 - (1 - across * across) * 12, 29 + 17 * hash(i + k), 0.92 * see, k + i);
    }
    glow(ctx, x, y + 14, 52, '190, 255, 60', 0.35 * see, 0.6);
  }
}

// ================================================================ teleport chaos
const HOPS = [0.7, 1.9, 3.1];
const CHARGE = 0.55;
const JUMPS = 4;
const TRIP = 0.85; // how long the light of one jump lasts, from leaving to the last spark

export function teleport(world) {
  const H = of(world);
  if (H.jump || !world.units.some(movable)) return false;
  H.jump = { t: 0, next: 0, hops: [] };
  world.sfx?.('magic', world.w / 2);
  return true;
}

// somewhere to put one down: half the time right beside somebody of another side
function spot(world, o) {
  if (Math.random() < 0.5) {
    const others = world.units.filter((e) => movable(e) && e.side !== o.side);
    if (others.length) {
      const e = others[(Math.random() * others.length) | 0];
      const a = Math.random() * TAU;
      const x = Math.max(20, Math.min(world.w - 20, e.x + Math.cos(a) * 30));
      const y = Math.max(30, Math.min(world.h - 30, e.y + Math.sin(a) * 18));
      if (!(world.terrain.at(x, y + FEET) & (WALL | WATER))) return { x, y };
    }
  }
  for (let i = 0; i < 12; i++) {
    const x = 24 + Math.random() * (world.w - 48);
    const y = world.h * (0.18 + Math.random() * 0.64);
    if (!(world.terrain.at(x, y + FEET) & (WALL | WATER))) return { x, y };
  }
  return { x: o.x, y: o.y };
}

function stepJump(world, H, dt) {
  const J = H.jump;
  J.t += dt;
  while (J.next < HOPS.length && J.t >= HOPS[J.next]) {
    J.next++;
    let n = 0;
    for (const o of world.units) {
      if (!movable(o)) continue;
      const to = spot(world, o);
      // (r: half as wide as they are drawn)
      if (n++ < 90) J.hops.push({ x0: o.x, y0: o.y, x1: to.x, y1: to.y, r: Math.min(26, 8 * (o.def.size || 1)), seed: n * 7, age: 0 });
      world.forget?.(o);
      o.x = to.x;
      o.y = to.y;
      o.target = o.marchTarget = o.form = null;
      o.kx = o.ky = 0;
    }
    world.sfx?.('pop', world.w / 2);
    world.sfx?.('magic', world.w / 2);
  }
  for (const b of J.hops) b.age += dt;
  J.hops = J.hops.filter((b) => b.age < TRIP);
  if (J.t > HOPS[HOPS.length - 1] + TRIP + 0.1) H.jump = null;
}

// how far the next jump has wound up (0 to 1)
function charge(J) {
  return J.next < HOPS.length ? clamp01((J.t - (HOPS[J.next] - CHARGE)) / CHARGE) : 0;
}

// with a great many to move at once, each one's share is drawn more simply, so that the game keeps up
const CROWD = 24;
const COMETS = 30; // (and only so many of them trail a comet)
const crowded = (world) => world.units.length > CROWD;

// the shaft of light they land in, painted once and stretched to fit
let shaftPic = null;
function shaft() {
  if (shaftPic) return shaftPic;
  shaftPic = document.createElement('canvas');
  shaftPic.width = 64;
  shaftPic.height = 4;
  const q = shaftPic.getContext('2d');
  const g = q.createLinearGradient(0, 0, 64, 0);
  for (const [at, colour] of [[0, 'rgba(120, 222, 255, 0)'], [0.3, 'rgba(150, 140, 255, 0.7)'], [0.5, '#ffffff'], [0.7, 'rgba(150, 140, 255, 0.7)'], [1, 'rgba(120, 222, 255, 0)']]) g.addColorStop(at, colour);
  q.fillStyle = g;
  q.fillRect(0, 0, 64, 4);
  return shaftPic;
}

// a ring of power drawing in under each one who is about to go: two circles turning against each other, studded with stars
function drawJumpGround(ctx, world, J) {
  const q = charge(J);
  if (q <= 0) return;
  ctx.save();
  ctx.lineCap = 'round';
  const many = crowded(world);
  let n = 0;
  for (const o of world.units) {
    if (!movable(o) || n++ > 140) continue;
    const r = o.def.radius * (4.2 - 2.2 * q);
    const y = o.y + FEET;
    if (many) {
      glow(ctx, o.x, y, r * 2, '150, 60, 255', q, 0.45);
      ctx.strokeStyle = `rgba(150, 70, 255, ${q})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(o.x, y, r, r * 0.45, 0, 0, TAU);
      ctx.stroke();
      continue;
    }
    glow(ctx, o.x, y, r * 2, '150, 60, 255', q, 0.45);
    for (const [size, way, dash, colour, wide] of [[1, 1, [r * 0.9, r * 0.5], '150, 70, 255', 2.6], [0.68, -1, [r * 0.3, r * 0.32], '110, 220, 255', 1.6]]) {
      ctx.strokeStyle = `rgba(${colour}, ${q})`;
      ctx.lineWidth = wide;
      ctx.setLineDash(dash);
      ctx.lineDashOffset = -J.t * way * r * 5;
      ctx.beginPath();
      ctx.ellipse(o.x, y, r * size, r * size * 0.45, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.fillStyle = `rgba(236, 224, 255, ${q})`;
    for (let k = 0; k < JUMPS; k++) {
      const a = J.t * 5 + (k / JUMPS) * TAU;
      star(ctx, o.x + Math.cos(a) * r, y + Math.sin(a) * r * 0.45, 4, 1.2 + 2.4 * q, 0.7, 0);
      ctx.fill();
    }
  }
  ctx.restore();
}

// sparks winding up round each one who is about to go, faster and higher as it comes
function drawJumpCharge(ctx, world, J) {
  const q = charge(J);
  if (q <= 0) return;
  let n = 0;
  for (const o of world.units) {
    if (!movable(o) || n++ > (crowded(world) ? COMETS : 90)) continue;
    const r = Math.min(26, 8 * (o.def.size || 1));
    glow(ctx, o.x, o.y, r * 1.5, '190, 150, 255', 0.55 * q * q);
    for (let k = 0; k < (crowded(world) ? 2 : 7); k++) {
      const up = frac(J.t * 1.5 + k / 7 + hash(k + n));
      const a = J.t * 8 + k * 2.4;
      const x = o.x + Math.cos(a) * r * 1.45 * (1 - up * 0.55);
      const y = o.y + FEET - up * r * 3 + Math.sin(a) * r * 0.35;
      ctx.fillStyle = k % 2 ? `rgba(120, 222, 255, ${q * (1 - up)})` : `rgba(172, 100, 255, ${q * (1 - up)})`;
      star(ctx, x, y, 4, (1.4 + 2 * q) * (1 - up * 0.5), 0.8, 0);
      ctx.fill();
    }
  }
}

// the comet each one rides: an arc from where they were to where they are, thick at its head and thinning behind
function comet(ctx, b, many) {
  const head = ease(b.age / 0.3);
  const tail = ease((b.age - 0.1) / 0.36);
  if (head - tail < 0.01) return;
  const lift = 24 + Math.hypot(b.x1 - b.x0, b.y1 - b.y0) * 0.14;
  const mx = (b.x0 + b.x1) / 2;
  const my = Math.min(b.y0, b.y1) - lift;
  const at = (t) => {
    const k = 1 - t;
    return [k * k * b.x0 + 2 * k * t * mx + t * t * b.x1, k * k * b.y0 + 2 * k * t * my + t * t * b.y1];
  };
  if (many) {
    // one plain line apiece
    ctx.strokeStyle = 'rgba(150, 110, 255, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(...at(tail));
    for (let i = 1; i <= 4; i++) ctx.lineTo(...at(tail + ((head - tail) * i) / 4));
    ctx.stroke();
    return;
  }
  const STEPS = 9;
  for (const [colour, wide] of [['rgba(150, 70, 255, 0.55)', 7], ['rgba(120, 222, 255, 0.85)', 3.4], ['rgba(255, 255, 255, 0.95)', 1.4]]) {
    ctx.strokeStyle = colour;
    for (let i = 0; i < STEPS; i++) {
      ctx.lineWidth = wide * ((i + 1) / STEPS);
      ctx.beginPath();
      ctx.moveTo(...at(tail + ((head - tail) * i) / STEPS));
      ctx.lineTo(...at(tail + ((head - tail) * (i + 1)) / STEPS));
      ctx.stroke();
    }
  }
  if (head < 0.98) {
    const [x, y] = at(head);
    glow(ctx, x, y, 11, '200, 170, 255', 1);
    ctx.fillStyle = '#ffffff';
    star(ctx, x, y, 4, 6, 1.8, b.age * 9);
    ctx.fill();
  }
}

function drawJump(ctx, world, J) {
  const last = J.next ? J.t - HOPS[J.next - 1] : 9;
  if (last < 0.3) {
    ctx.fillStyle = `rgba(176, 110, 255, ${0.22 * (1 - last / 0.3)})`;
    ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  }
  ctx.save();
  drawJumpCharge(ctx, world, J);
  const many = J.hops.length > CROWD;
  for (const b of J.hops) {
    // leaving: a shell of light left standing, pinched thin and shot upward
    const out = b.age / 0.26;
    if (out < 1) {
      const rx = b.r * 1.15 * (1 - out) + 0.6;
      const ry = b.r * 1.25 * (1 + 2.2 * out * out);
      const y = b.y0 - b.r * 2.4 * out * out;
      if (!many) glow(ctx, b.x0, y, ry, '170, 100, 255', 1 - out);
      ctx.fillStyle = `rgba(255, 255, 255, ${1 - out * 0.6})`;
      ctx.strokeStyle = `rgba(160, 90, 255, ${1 - out * 0.4})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(b.x0, y, rx, ry, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      if (!many) wave(ctx, b.x0, b.y0 + FEET, b.r * 2.6 * (1 - out) + 2, '150, 80, 255', 1 - out, 0.45, 0.35);
    }
    if (!many || b.seed <= COMETS * 7) comet(ctx, b, many);
    // landing: a shaft of light, a ring racing out over the ground, and stars thrown off
    const p = clamp01((b.age - 0.24) / (TRIP - 0.24));
    if (p <= 0) continue;
    const y = b.y1 + FEET;
    const wide = b.r * 1.5 * (1 - ease(p)) + 0.3;
    const tall = 110;
    const was = ctx.globalAlpha;
    ctx.globalAlpha = was * (1 - p);
    ctx.drawImage(shaft(), b.x1 - wide, y - tall, wide * 2, tall);
    ctx.globalAlpha = was;
    if (!many) {
      glow(ctx, b.x1, b.y1, b.r * (1.6 + p), '200, 170, 255', (1 - p) ** 2);
      wave(ctx, b.x1, y, b.r * (0.8 + 3.2 * ease(p)), '190, 130, 255', 1 - p, 0.45, 0.4);
    }
    ctx.strokeStyle = `rgba(120, 222, 255, ${1 - p})`;
    ctx.lineWidth = 2.4 * (1 - p) + 0.4;
    ctx.beginPath();
    ctx.ellipse(b.x1, y, b.r * (0.6 + 2.4 * ease(p)), b.r * (0.6 + 2.4 * ease(p)) * 0.45, 0, 0, TAU);
    ctx.stroke();
    const stars = many ? 3 : 6;
    for (let k = 0; k < stars; k++) {
      const a = (k / stars) * TAU + hash(b.seed + k) * 0.7;
      const d = b.r * (0.7 + 2.3 * ease(p));
      const sx = b.x1 + Math.cos(a) * d;
      const sy = b.y1 + Math.sin(a) * d * 0.7 - 12 * ease(p) + 16 * p * p;
      ctx.fillStyle = k % 2 ? '#8fe4ff' : '#ffffff';
      ctx.strokeStyle = 'rgba(110, 50, 210, 0.9)';
      ctx.lineWidth = 0.9;
      star(ctx, sx, sy, 4, (2.4 + hash(b.seed - k) * 2.4) * (1 - p), 0.9 * (1 - p), p * 4 + k);
      ctx.fill();
      if (!many) ctx.stroke();
    }
  }
  ctx.restore();
}

// ================================================================ rolling boulders
const STONES = 9;
const EVERY = 0.42; // one sets off this often

export function boulders(world) {
  const H = of(world);
  if (H.roll) return false;
  const folk = world.units.filter(around);
  const list = [];
  for (let i = 0; i < STONES; i++) {
    const r = 21 + Math.random() * 15;
    const dir = Math.random() < 0.5 ? -1 : 1;
    // (two in three are aimed along somebody's row, the rest anywhere)
    const at = folk.length && i % 3 ? folk[(Math.random() * folk.length) | 0].y + FEET : world.h * (0.2 + 0.65 * Math.random());
    list.push({ r, dir, x: dir > 0 ? -r - 8 : world.w + r + 8, y: at, speed: 210 + Math.random() * 90, wait: i * EVERY, gone: false, hit: new Set(), puff: 0, seed: i * 13 + 2, hops: null });
  }
  H.roll = { list, dust: [], shake: 0 };
  return true;
}

function stepRoll(world, H, dt, spare) {
  const B = H.roll;
  B.shake -= dt;
  for (const b of B.list) {
    if (b.gone) continue;
    if (b.wait > 0) {
      b.wait -= dt;
      if (b.wait <= 0) {
        world.sfx?.('boom', b.dir > 0 ? 0 : world.w);
        world.onQuake?.(true);
      }
      continue;
    }
    b.x += b.dir * b.speed * dt;
    b.puff -= dt;
    if (b.puff <= 0 && B.dust.length < 140) {
      b.puff = 0.11;
      B.dust.push({ x: b.x - b.dir * b.r * 0.7, y: b.y - 3, age: 0, r: b.r * (0.3 + Math.random() * 0.25), seed: (Math.random() * 30) | 0 });
    }
    // every time it comes down off a bounce it throws up dust and shakes the field
    const hops = Math.floor(b.x / (b.r * BOUND));
    if (b.hops !== null && hops !== b.hops && b.x > 0 && b.x < world.w) {
      for (let i = -2; i <= 2; i++) B.dust.push({ x: b.x + i * b.r * 0.5, y: b.y - 3, age: 0, r: b.r * (0.5 + Math.random() * 0.25), seed: (Math.random() * 30) | 0 });
      // (now and then, not on every one of nine boulders' bounces)
      if (B.shake <= 0) {
        world.onQuake?.(true);
        B.shake = 0.6;
      }
    }
    b.hops = hops;
    for (const o of [...world.units]) {
      if (!around(o) || o.held || o.lofted || o.bubble || b.hit.has(o.id)) continue;
      const dx = o.x - b.x;
      const dy = o.y + FEET - b.y;
      if (Math.abs(dx) > b.r * 0.95 || Math.abs(dy) > b.r * 0.7) continue;
      b.hit.add(o.id);
      B.dust.push({ x: o.x, y: o.y, age: 0, r: b.r * 0.6, seed: (Math.random() * 30) | 0 });
      if (spare(o)) continue;
      world.trip?.(o, b.dir * 150, dy * 5);
      world.hurt(o, Math.max(45, o.def.hp * 0.12), o.x, o.y, 'blast');
    }
    world.hitProps(b.x, b.y, b.r, 40 * dt * 10);
    if (b.dir > 0 ? b.x > world.w + b.r + 20 : b.x < -b.r - 20) b.gone = true;
  }
  for (const d of B.dust) d.age += dt;
  B.dust = B.dust.filter((d) => d.age < 0.65);
  if (!B.dust.length && B.list.every((b) => b.gone)) H.roll = null;
}

function drawRollGround(ctx, B) {
  for (const b of B.list) {
    if (b.gone || b.wait > 0) continue;
    // (the shadow draws in as it leaves the ground)
    glow(ctx, b.x, b.y, b.r * (1.35 - (0.35 * hop(b)) / (b.r * 0.75)), '40, 28, 20', 0.55, 0.32);
  }
}

// a craggy lump of stone, bounding along as it turns
const BOUND = 3.4; // how far one bounce carries it, in its own radii
const hop = (b) => Math.abs(Math.sin((b.x / (b.r * BOUND)) * Math.PI)) * b.r * 0.75;
// its cracks, as turns round it and how far out from the middle
const SEAMS = [[[0.25, 0.45], [-0.1, 0.72], [0.15, 1.2]], [[2.4, 0.55], [2.05, 0.82], [2.25, 1.2]], [[4.45, 0.62], [4.2, 0.85], [4.35, 1.2]]];

// the same lumpy outline as a rough rock, with the corners worn round
function lump(ctx, x, y, r, turn, seed) {
  const at = (i) => {
    const a = turn + ((i % 9) / 9) * TAU;
    const far = r * (0.78 + 0.34 * hash(seed + (i % 9) * 3));
    return [x + Math.cos(a) * far, y + Math.sin(a) * far];
  };
  const toward = ([ax, ay], [bx, by]) => [ax + (bx - ax) * 0.45, ay + (by - ay) * 0.45];
  ctx.beginPath();
  for (let i = 1; i <= 9; i++) {
    const here = at(i);
    ctx.lineTo(...toward(here, at(i + 8)));
    ctx.quadraticCurveTo(...here, ...toward(here, at(i + 1)));
  }
  ctx.closePath();
}

function drawStone(ctx, b) {
  const { r, x } = b;
  const y = b.y - r - hop(b);
  const turn = b.x / r;
  ctx.save();
  lump(ctx, x, y, r, turn, b.seed);
  ctx.fillStyle = '#9a8f84';
  ctx.fill();
  ctx.clip();
  // the side away from the light
  ctx.fillStyle = '#7d7369';
  ctx.beginPath();
  ctx.arc(x, y, r * 1.3, -0.25, Math.PI * 0.85);
  ctx.quadraticCurveTo(x + r * 0.45, y + r * 0.45, x + Math.cos(-0.25) * r * 1.3, y + Math.sin(-0.25) * r * 1.3);
  ctx.fill();
  ctx.strokeStyle = '#5f574f';
  ctx.lineWidth = r * 0.07;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const seam of SEAMS) {
    ctx.beginPath();
    for (const [a, far] of seam) ctx.lineTo(x + Math.cos(turn + a) * r * far, y + Math.sin(turn + a) * r * far);
    ctx.stroke();
  }
  ctx.fillStyle = '#6a6159';
  for (const [at, far, size] of [[1.1, 0.4, 0.14], [3.5, 0.45, 0.1]]) {
    ctx.beginPath();
    ctx.arc(x + Math.cos(turn + at) * r * far, y + Math.sin(turn + at) * r * far, r * size, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  lump(ctx, x, y, r, turn, b.seed);
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function drawRoll(ctx, B) {
  for (const d of B.dust) {
    const p = d.age / 0.65;
    puff(ctx, 'dust', d.seed % 4, d.x, d.y - 8 * p, d.r * (0.6 + 1.1 * ease(p)), 0.7 * (1 - p), d.seed + p);
  }
  // (the ones further down the field are in front)
  for (const b of B.list.filter((s) => !s.gone && s.wait <= 0).sort((a, c) => a.y - c.y)) drawStone(ctx, b);
}

// ================================================================ giant TNT
// A block of it as big as a house drops in the middle, its fuse burns down (3, 2, 1) and it takes the whole field
const FALL = 0.85;
const FUSE = 3;
const BOOM = FALL + FUSE;
const AFTER = 2.6;
const FIRE = ['#ffffff', '#fff1a8', '#ffc22e', '#ff7a18', '#e23b14', '#6b625c', '#97908a'];
// our own block letters and numbers, a row of squares at a time
const GLYPHS = {
  T: ['111', '010', '010', '010', '010'],
  N: ['10001', '11001', '10101', '10011', '10001'],
  1: ['010', '110', '010', '010', '111'],
  2: ['111', '001', '111', '100', '111'],
  3: ['111', '001', '011', '001', '111'],
};

export function giantTnt(world) {
  const H = of(world);
  if (H.tnt) return false;
  const size = Math.min(180, world.w * 0.3, world.h * 0.32);
  H.tnt = { t: 0, x: world.w / 2, y: world.h * 0.62, size, landed: false, blown: false, sparks: [], spark: 0, bits: [], smoke: [], dust: [] };
  return true;
}

function stepTnt(world, H, dt, spare) {
  const B = H.tnt;
  const S = B.size;
  B.t += dt;
  if (!B.landed && B.t >= FALL) {
    B.landed = true;
    world.onQuake?.();
    world.sfx?.('boom', B.x);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU;
      B.dust.push({ x: B.x + Math.cos(a) * S * 0.6, y: B.y + Math.sin(a) * S * 0.32, vx: Math.cos(a) * 90, vy: Math.sin(a) * 46, age: 0, r: S * (0.1 + Math.random() * 0.08), seed: (Math.random() * 30) | 0 });
    }
    // whoever it would have come down on is knocked out from under it
    for (const o of [...world.units]) {
      if (!movable(o)) continue;
      const dx = o.x - B.x;
      const dy = o.y + FEET - B.y;
      if (Math.abs(dx) < S * 0.62 && Math.abs(dy) < S * 0.36) world.trip?.(o, (dx < 0 ? -1 : 1) * 190, dy * 4);
    }
  }
  // the spark at the end of the fuse spits
  if (B.landed && !B.blown) {
    B.spark -= dt;
    if (B.spark <= 0) {
      B.spark = 0.04;
      const tip = fuseTip(B);
      const a = -Math.PI * Math.random();
      const go = 40 + Math.random() * 90;
      B.sparks.push({ x: tip.x, y: tip.y, vx: Math.cos(a) * go, vy: Math.sin(a) * go, age: 0 });
    }
  }
  if (!B.blown && B.t >= BOOM) {
    B.blown = true;
    world.onQuake?.();
    for (const at of [B.x, 0, world.w]) world.sfx?.('boom', at);
    for (const o of [...world.units]) {
      if (!around(o) || o.held || o.bubble || spare(o)) continue;
      const dx = o.x - B.x;
      const dy = o.y + FEET - B.y;
      const d = Math.hypot(dx, dy) || 1;
      if (movable(o)) world.trip?.(o, (dx / d) * 320, (dy / d) * 200);
      const near = Math.hypot(dx, dy * 1.5) < S * 1.8;
      world.hurt(o, near ? Math.max(260, o.def.hp * 0.5) : Math.max(90, o.def.hp * 0.2), o.x, o.y, 'blast');
    }
    world.hitProps(B.x, B.y, Math.max(world.w, world.h), 260);
    const far = Math.max(world.w, world.h);
    // square gobs of fire and smoke, and the block itself in pieces
    for (let i = 0; i < 110; i++) {
      const a = Math.random() * TAU;
      const go = far * (0.15 + Math.random() * 0.75);
      B.bits.push({ x: B.x, y: B.y - S * 0.4, z: 0, vx: Math.cos(a) * go, vy: Math.sin(a) * go * 0.62, vz: 0, size: S * (i < 40 ? 0.14 + Math.random() * 0.14 : 0.05 + Math.random() * 0.11), life: 0.5 + Math.random() * 0.8, age: 0, colour: FIRE[(Math.random() * FIRE.length) | 0], solid: false });
    }
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * TAU;
      const go = 70 + Math.random() * 280;
      B.bits.push({ x: B.x + (Math.random() - 0.5) * S, y: B.y + (Math.random() - 0.5) * S * 0.4, z: Math.random() * S * 0.8, vx: Math.cos(a) * go, vy: Math.sin(a) * go * 0.6, vz: 160 + Math.random() * 340, size: S * (0.035 + Math.random() * 0.05), life: 1.6 + Math.random() * 0.8, age: 0, colour: ['#d8321f', '#a81f14', '#ffd21f', '#4a4650'][i % 4], solid: true });
    }
    for (let i = 0; i < 26; i++) {
      B.smoke.push({ x: B.x + (Math.random() - 0.5) * S * 1.3, y: B.y - Math.random() * S * 0.4, rise: 30 + Math.random() * 120, drift: (Math.random() - 0.5) * 60, r: S * (0.2 + Math.random() * 0.28), wait: Math.random() * 0.35, seed: (Math.random() * 30) | 0 });
    }
  }
  for (const s of B.sparks) {
    s.age += dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 220 * dt;
  }
  B.sparks = B.sparks.filter((s) => s.age < 0.35);
  for (const d of B.dust) {
    d.age += dt;
    d.x += d.vx * dt * (1 - clamp01(d.age));
    d.y += d.vy * dt * (1 - clamp01(d.age));
  }
  B.dust = B.dust.filter((d) => d.age < 0.8);
  for (const b of B.bits) {
    b.age += dt;
    if (b.solid) {
      if (b.z <= 0 && b.vz < 0) continue; // (lies where it fell)
      b.vz -= 700 * dt;
      b.z = Math.max(0, b.z + b.vz * dt);
    } else {
      const drag = Math.exp(-2.2 * dt);
      b.vx *= drag;
      b.vy *= drag;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  B.bits = B.bits.filter((b) => b.age < b.life);
  if (B.t >= BOOM + AFTER) H.tnt = null;
}

// how far the block still is above the ground
const height = (B) => (B.t < FALL ? (1 - (B.t / FALL) ** 2) * B.y * 1.25 : 0);
// the fuse: a curl of rope out of the middle of the lid, shorter as it burns
function fuseAt(B, p) {
  const S = B.size;
  const x0 = B.x;
  const y0 = B.y - S * 0.75 - height(B);
  const q = 1 - p;
  return { x: x0 * q * q + (x0 - S * 0.04) * 2 * q * p + (x0 + S * 0.26) * p * p, y: y0 * q * q + (y0 - S * 0.46) * 2 * q * p + (y0 - S * 0.3) * p * p };
}
const fuseTip = (B) => fuseAt(B, 1 - 0.85 * clamp01((B.t - FALL) / FUSE));

function letters(ctx, word, cx, top, px) {
  const wide = [...word].reduce((n, c) => n + GLYPHS[c][0].length + 1, -1);
  let x = cx - (wide * px) / 2;
  for (const c of word) {
    GLYPHS[c].forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (row[i] === '1') ctx.fillRect(x + i * px, top + j * px, px + 0.4, px + 0.4);
    });
    x += (GLYPHS[c][0].length + 1) * px;
  }
}

// sticks of dynamite packed into a cube, in big square dots, with iron corners and a yellow plate
function drawBlock(ctx, B) {
  const S = B.size;
  const px = S / 16;
  const left = B.x - S / 2;
  const front = B.y + S * 0.25 - height(B); // its near edge on the ground
  const top = front - S * 0.75;
  const back = top - S * 0.5;
  // the near side: four squares to a stick, lit down one side and dark down the other
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 12; j++) {
      const n = hash(i * 31 + j * 7);
      ctx.fillStyle = [n > 0.8 ? '#ff7a5c' : '#f4533a', '#dc3220', n > 0.82 ? '#e8452f' : '#c9271a', '#8f170f'][i % 4];
      ctx.fillRect(left + i * px, top + j * px, px + 0.4, px + 0.4);
    }
  }
  // the lid: the ends of the sticks
  ctx.fillStyle = '#b9251a';
  ctx.fillRect(left, back, S, S * 0.5);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 2; j++) {
      const cx = left + (i * 4 + 2) * px;
      const cy = back + (j * 4 + 2) * px;
      ctx.fillStyle = '#ef4a32';
      ctx.fillRect(cx - px * 1.5, cy - px * 1.5, px * 3, px * 3);
      ctx.fillStyle = '#f0c48a';
      ctx.fillRect(cx - px, cy - px, px * 2, px * 2);
      ctx.fillStyle = '#7a4a26';
      ctx.fillRect(cx - px * 0.4, cy - px * 0.4, px * 0.8, px * 0.8);
    }
  }
  // the plate
  ctx.fillStyle = '#ffd21f';
  ctx.fillRect(left + px, top + px * 2.5, px * 14, px * 7);
  ctx.fillStyle = INK;
  letters(ctx, 'TNT', B.x, top + px * 3.5, px);
  // iron corners, with a rivet each
  for (const [x, y] of [[left, top], [left + S - px * 2, top], [left, front - px * 2], [left + S - px * 2, front - px * 2], [left, back], [left + S - px * 2, back]]) {
    ctx.fillStyle = '#4a4650';
    ctx.fillRect(x, y, px * 2, px * 2);
    ctx.fillStyle = '#b7b2bd';
    ctx.fillRect(x + px * 0.65, y + px * 0.65, px * 0.7, px * 0.7);
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.strokeRect(left, back, S, S * 1.25);
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.lineTo(left + S, top);
  ctx.stroke();
}

function drawTntGround(ctx, B) {
  const S = B.size;
  if (!B.blown) {
    const near = 1 - clamp01(height(B) / B.y);
    glow(ctx, B.x, B.y + S * 0.1, S * (0.5 + 0.45 * near), '30, 20, 18', 0.25 + 0.4 * near, 0.45);
    return;
  }
  const left = 1 - clamp01((B.t - BOOM) / AFTER);
  glow(ctx, B.x, B.y, S * 1.6, '38, 26, 22', Math.min(1, left * 2) * 0.8, 0.45);
  glow(ctx, B.x, B.y, S * 1.1, '255, 110, 20', left * left, 0.45);
}

function drawTnt(ctx, world, B) {
  const S = B.size;
  for (const d of B.dust) {
    const p = d.age / 0.8;
    puff(ctx, 'dust', d.seed % 4, d.x, d.y - 10 * p, d.r * (1 + p), 0.75 * (1 - p), d.seed + p);
  }
  if (!B.blown) {
    const lit = Math.max(0, B.t - FALL);
    const beat = frac(lit);
    // one soft flash of white at each count, and it swells as the fuse gets short
    const flash = B.landed ? Math.max(0, 1 - beat / 0.45) : 0;
    const grow = 1 + 0.05 * (lit / FUSE) + 0.035 * flash;
    glow(ctx, B.x, B.y - S * 0.4, S * 1.15, '255, 120, 30', (0.55 * lit) / FUSE);
    ctx.save();
    ctx.translate(B.x, B.y + S * 0.25);
    ctx.scale(grow, grow);
    ctx.translate(-B.x, -B.y - S * 0.25);
    drawBlock(ctx, B);
    ctx.fillStyle = `rgba(255, 255, 255, ${0.6 * flash * flash})`;
    ctx.fillRect(B.x - S / 2, B.y - S - height(B), S, S * 1.25);
    // the fuse
    ctx.lineCap = 'round';
    const tip = 1 - 0.85 * clamp01(lit / FUSE);
    for (const [colour, width] of [[INK, S * 0.055], ['#d9c49a', S * 0.03]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (let i = 0; i <= 12; i++) {
        const q = fuseAt(B, (tip * i) / 12);
        ctx.lineTo(q.x, q.y);
      }
      ctx.stroke();
    }
    ctx.restore();
    if (B.landed) {
      const q = fuseTip(B);
      glow(ctx, q.x, q.y, S * 0.2, '255, 170, 30', 1);
      glow(ctx, q.x, q.y, S * 0.08, '255, 255, 210', 1);
      for (const s of B.sparks) {
        ctx.fillStyle = s.age < 0.15 ? '#ffd21f' : '#ff7a18';
        const w = S * 0.028 * (1 - s.age / 0.35);
        ctx.fillRect(s.x - w / 2, s.y - w / 2, w, w);
      }
      const left = Math.max(1, Math.ceil(FUSE - lit));
      const px = (S / 17) * (1 + 0.25 * flash);
      const at = Math.max(4, B.y - S * 1.45);
      glow(ctx, B.x, at + px * 2.5, px * 6, '255, 205, 40', 0.9);
      ctx.fillStyle = '#d4230f';
      letters(ctx, String(left), B.x, at, px);
    }
    return;
  }
  const t = B.t - BOOM;
  const far = Math.max(world.w, world.h);
  for (const s of B.smoke) {
    const p = clamp01((t - s.wait) / (AFTER - s.wait));
    if (t < s.wait || p >= 1) continue;
    const up = ease(p);
    puff(ctx, 'dust', s.seed % 4, s.x + s.drift * up, s.y - s.rise * up * 1.6, s.r * (0.6 + up), 0.85 * (1 - p) * clamp01(p * 6), s.seed + p);
  }
  const ball = clamp01(t / 0.9);
  if (ball < 1) {
    const r = S * 0.8 + far * 0.5 * ease(ball);
    glow(ctx, B.x, B.y - S * 0.4, r, '255, 110, 20', 1 - ball);
    glow(ctx, B.x, B.y - S * 0.4, r * 0.82, '232, 52, 12', 1 - ball);
    glow(ctx, B.x, B.y - S * 0.4, r * 0.62, '255, 200, 50', 1 - ball);
    glow(ctx, B.x, B.y - S * 0.4, r * 0.32, '255, 255, 225', 1 - ball);
    wave(ctx, B.x, B.y, far * 0.85 * ease(ball), '255, 160, 50', 1 - ball, 0.55);
  }
  for (const b of B.bits) {
    const p = b.age / b.life;
    const side = b.size * (b.solid ? 1 : 1 - 0.7 * p);
    ctx.globalAlpha = clamp01((1 - p) * 2.2);
    ctx.fillStyle = b.colour;
    ctx.fillRect(b.x - side / 2, b.y - b.z - side / 2, side, side);
    if (b.solid) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(b.x - side / 2, b.y - b.z - side / 2, side, side);
    }
  }
  ctx.globalAlpha = 1;
  // and for a moment there is nothing but the flash
  if (t < 0.26) {
    ctx.fillStyle = `rgba(255, 250, 225, ${1 - t / 0.26})`;
    ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  }
}

// ================================================================ rage
const FURY = 10;

export function rage(world) {
  const H = of(world);
  if (H.rage) return false;
  H.rage = { t: 0 };
  world.onQuake?.(true);
  world.sfx?.('boom', world.w / 2);
  return true;
}

// (world.js quickens them and lets them hit harder; draw_units.js turns them red)
// While it lasts it is everyone for themselves. Who is a foe goes by "side", so each gets a side of their own; `clan` keeps
// the real one, which the counters and the team score go on using.
const OWN = 'rage#';
const rethink = (u) => {
  u.target = u.marchTarget = null;
  u.retargetT = 0;
};

function stepRage(world, H, dt) {
  H.rage.t += dt;
  for (const u of world.units) {
    u.rage = !u.dead;
    if (u.dead || u.side === OWN + u.id) continue;
    if (!String(u.side).startsWith(OWN)) u.clan = u.side;
    if (!world.grids.has(OWN + u.id)) world.grids.set(OWN + u.id, world.makeCells());
    u.side = OWN + u.id;
    u.form = null; // (no holding ranks now)
    rethink(u);
  }
  if (H.rage.t >= FURY) endRage(world, H);
}

function endRage(world, H) {
  for (const u of world.units) {
    u.rage = false;
    if (u.clan === undefined) continue;
    u.side = u.clan;
    u.clan = undefined;
    rethink(u);
  }
  for (const side of world.grids.keys()) if (String(side).startsWith(OWN)) world.grids.delete(side);
  H.rage = null;
}

function drawRage(ctx, world, G) {
  const see = clamp01(G.t / 0.2) * clamp01((FURY - G.t) / 0.8);
  const beat = 0.75 + 0.25 * Math.sin(G.t * 5);
  const cx = world.w / 2;
  const cy = world.h / 2;
  const far = Math.hypot(cx, cy);
  const g = ctx.createRadialGradient(cx, cy, far * 0.35, cx, cy, far);
  g.addColorStop(0, 'rgba(220, 20, 20, 0)');
  g.addColorStop(1, `rgba(220, 20, 20, ${0.55 * see * beat})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  if (G.t < 0.6) {
    ctx.fillStyle = `rgba(255, 40, 30, ${0.45 * (1 - G.t / 0.6)})`;
    ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  }
  // a cross mark of temper over each head
  ctx.strokeStyle = '#e8231c';
  ctx.lineWidth = 2;
  ctx.globalAlpha = see;
  ctx.beginPath();
  let n = 0;
  for (const u of world.units) {
    if (!around(u) || n++ > 150) continue;
    const x = u.x + u.def.radius * 0.9;
    const y = u.y - u.def.radius * 2.2 - 4 - (u.lift || 0);
    const r = 4.4 * beat;
    for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      ctx.moveTo(x + a * r, y + b * 1.2);
      ctx.quadraticCurveTo(x + a * 1.2, y + b * 1.2, x + a * 1.2, y + b * r);
    }
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = INK;
}

// ================================================================ the lot
// `spare(o)`: who the quake and the boulders cannot hurt
export function stepHavoc(world, dt, spare) {
  const H = world.havoc;
  if (!H) return;
  if (H.quake) stepQuake(world, H, dt, spare);
  if (H.acid) stepAcid(world, H, dt);
  if (H.jump) stepJump(world, H, dt);
  if (H.roll) stepRoll(world, H, dt, spare);
  if (H.rage) stepRage(world, H, dt);
  if (H.tnt) stepTnt(world, H, dt, spare);
}

export function endHavoc(world) {
  if (world.havoc?.acid) endAcid(world, world.havoc);
  if (world.havoc?.rage) endRage(world, world.havoc);
  world.havoc = null;
}

export function drawHavocGround(ctx, world) {
  const H = world.havoc;
  if (!H) return;
  if (H.acid) drawAcidGround(ctx, world, H.acid);
  if (H.jump) drawJumpGround(ctx, world, H.jump);
  if (H.roll) drawRollGround(ctx, H.roll);
  if (H.tnt) drawTntGround(ctx, H.tnt);
}

export function drawHavoc(ctx, world) {
  const H = world.havoc;
  if (!H) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  if (H.quake) drawQuake(ctx, world, H.quake);
  if (H.acid) drawAcid(ctx, world, H.acid);
  if (H.jump) drawJump(ctx, world, H.jump);
  if (H.roll) drawRoll(ctx, H.roll);
  if (H.rage) drawRage(ctx, world, H.rage);
  if (H.tnt) drawTnt(ctx, world, H.tnt);
  ctx.restore();
}
