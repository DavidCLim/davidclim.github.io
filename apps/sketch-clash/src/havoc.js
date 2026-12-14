// Four of the admin's events: an EARTHQUAKE that throws everyone off their feet, ACID RAIN that eats away at them,
// TELEPORT CHAOS, which drops every fighter somewhere else, again and again, and ROLLING BOULDERS that flatten them.
import { FEET } from './config.js?v=622';
import { WALL, WATER } from './terrain.js?v=622';
import { TAU, clamp01, ease, frac, hash, rock } from './toon.js?v=622';
import { puff, glow, wave } from './smoke.js?v=622';

const INK = '#26232c';
const of = (world) => world.havoc || (world.havoc = { quake: null, acid: null, jump: null, roll: null });
const around = (o) => !o.dead && !o.buried;
// (whoever is held, floating, up a tower or in a lamp stays where they are)
const movable = (o) => around(o) && !o.held && !o.bubble && !o.lofted && !o.lamped && o.popT == null && !o.isSafe && !o.isLamp && !(o.perch && o.perch.state !== 'walk');

// ================================================================ the earthquake
const JOLTS = [0.25, 1.35, 2.45, 3.55, 4.65];
const QUAKE = 6;

export function earthquake(world) {
  const H = of(world);
  if (H.quake) return false;
  H.quake = { t: 0, next: 0, rocks: [], dust: [], rings: [] };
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
  Q.rings.push({ x: world.w * (0.2 + Math.random() * 0.6), y: world.h * (0.3 + Math.random() * 0.45), age: 0 });
  // the ground spits up stones and dust all over
  const spots = Math.max(14, Math.min(34, Math.round((world.w * world.h) / 24000)));
  for (let i = 0; i < spots; i++) {
    const x = Math.random() * world.w;
    const y = world.h * (0.14 + 0.8 * Math.random());
    Q.dust.push({ x, y, age: -Math.random() * 0.18, life: 0.8 + Math.random() * 0.6, r: 11 + Math.random() * 16 });
    for (let k = 0; k < 3; k++) {
      Q.rocks.push({ x: x + (Math.random() - 0.5) * 20, y: y + (Math.random() - 0.5) * 8, z: 0, vx: (Math.random() - 0.5) * 70, vz: 90 + Math.random() * 170, size: 2.6 + Math.random() * 4.2, turn: Math.random() * TAU, spin: (Math.random() - 0.5) * 9, age: 0, seed: (Math.random() * 12) | 0 });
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
    r.age += dt;
    r.vz -= 520 * dt;
    r.z += r.vz * dt;
    r.x += r.vx * dt;
    r.turn += r.spin * dt;
  }
  Q.rocks = Q.rocks.filter((r) => r.z >= 0);
  for (const d of Q.dust) d.age += dt;
  Q.dust = Q.dust.filter((d) => d.age < d.life);
  for (const r of Q.rings) r.age += dt;
  Q.rings = Q.rings.filter((r) => r.age < 1);
  if (Q.t >= QUAKE) H.quake = null;
}

function drawQuakeGround(ctx, world, Q) {
  for (const r of Q.rings) {
    for (let k = 0; k < 2; k++) {
      const p = clamp01(r.age - k * 0.16);
      if (p > 0) wave(ctx, r.x, r.y, 20 + Math.max(world.w, world.h) * 0.55 * ease(p), '150, 112, 74', 0.85 * (1 - p), 0.45, 0.22);
    }
  }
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
      if (bite) world.hurt(o, Math.max(2.6, o.def.hp * 0.018), o.x, o.y, 'poison');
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

export function teleport(world) {
  const H = of(world);
  if (H.jump || !world.units.some(movable)) return false;
  H.jump = { t: 0, next: 0, beams: [] };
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
      if (n++ < 90) J.beams.push({ x: o.x, y: o.y, age: 0, gone: true }, { x: to.x, y: to.y, age: 0, gone: false });
      world.forget?.(o);
      o.x = to.x;
      o.y = to.y;
      o.target = o.marchTarget = o.form = null;
      o.kx = o.ky = 0;
    }
    world.sfx?.('pop', world.w / 2);
    world.sfx?.('magic', world.w / 2);
  }
  for (const b of J.beams) b.age += dt;
  J.beams = J.beams.filter((b) => b.age < 0.6);
  if (J.t > HOPS[HOPS.length - 1] + 0.7) H.jump = null;
}

// how far the next jump has wound up (0 to 1)
function charge(J) {
  return J.next < HOPS.length ? clamp01((J.t - (HOPS[J.next] - CHARGE)) / CHARGE) : 0;
}

// a whirl closing under each one who is about to go
function drawJumpGround(ctx, world, J) {
  const q = charge(J);
  if (q <= 0) return;
  ctx.lineCap = 'round';
  let n = 0;
  for (const o of world.units) {
    if (!movable(o) || n++ > 140) continue;
    const r = o.def.radius * (4.2 - 2.2 * q);
    glow(ctx, o.x, o.y + FEET, r * 2, '150, 60, 255', q, 0.45);
    glow(ctx, o.x, o.y, r, '200, 150, 255', 0.7 * q * q);
    ctx.strokeStyle = `rgba(150, 70, 255, ${q})`;
    ctx.lineWidth = 3.2;
    for (let k = 0; k < JUMPS; k++) {
      const a = J.t * 9 + (k / JUMPS) * TAU;
      ctx.beginPath();
      ctx.ellipse(o.x, o.y + FEET, r, r * 0.45, 0, a, a + 0.9);
      ctx.stroke();
    }
  }
}

function drawJump(ctx, world, J) {
  const last = J.next ? J.t - HOPS[J.next - 1] : 9;
  if (last < 0.3) {
    ctx.fillStyle = `rgba(176, 110, 255, ${0.26 * (1 - last / 0.3)})`;
    ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  }
  for (const b of J.beams) {
    const p = b.age / 0.6;
    const y = b.y + FEET;
    const wide = 15 * (b.gone ? 1 - p : 1 - p * p) + 0.5;
    const tall = 120 + 90 * ease(p);
    const g = ctx.createLinearGradient(b.x - wide, 0, b.x + wide, 0);
    g.addColorStop(0, 'rgba(160, 90, 255, 0)');
    g.addColorStop(0.3, `rgba(186, 120, 255, ${0.75 * (1 - p)})`);
    g.addColorStop(0.5, `rgba(255, 255, 255, ${1 - p})`);
    g.addColorStop(0.7, `rgba(186, 120, 255, ${0.75 * (1 - p)})`);
    g.addColorStop(1, 'rgba(160, 90, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(b.x - wide, y - tall, wide * 2, tall);
    glow(ctx, b.x, y, 26, '190, 130, 255', 1 - p, 0.45);
    wave(ctx, b.x, y, 6 + 24 * ease(p), '190, 130, 255', 1 - p, 0.45, 0.4);
  }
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
    list.push({ r, dir, x: dir > 0 ? -r - 8 : world.w + r + 8, y: at, z: 0, speed: 210 + Math.random() * 90, wait: i * EVERY, seed: (Math.random() * 90) | 0, gone: false, hit: new Set(), puff: 0 });
  }
  H.roll = { list, dust: [] };
  return true;
}

function stepRoll(world, H, dt, spare) {
  const B = H.roll;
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
    b.z = Math.abs(Math.sin(b.x * 0.028 + b.seed)) * b.r * 0.2; // (it hops as it goes)
    b.puff -= dt;
    if (b.puff <= 0 && B.dust.length < 140) {
      b.puff = 0.055;
      B.dust.push({ x: b.x - b.dir * b.r * 0.7, y: b.y - 3, age: 0, r: b.r * (0.3 + Math.random() * 0.25), seed: (Math.random() * 30) | 0 });
    }
    for (const o of [...world.units]) {
      if (!around(o) || o.held || o.lofted || o.bubble || b.hit.has(o.id)) continue;
      const dx = o.x - b.x;
      const dy = o.y + FEET - b.y;
      if (Math.abs(dx) > b.r * 0.95 || Math.abs(dy) > b.r * 0.7) continue;
      b.hit.add(o.id);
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
    glow(ctx, b.x, b.y, b.r * 1.35, '40, 28, 20', 0.6 - b.z / (b.r * 1.5), 0.32);
  }
}

// a lumpy ball of stone, its pits and cracks turning as it rolls; the light on it stays put
function drawStone(ctx, b) {
  const { r, seed } = b;
  const x = b.x;
  const y = b.y - r - b.z;
  const turn = b.x / r;
  const edge = () => {
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = turn + (i / 16) * TAU;
      const rr = r * (0.93 + 0.13 * hash(seed + i * 3));
      ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
  };
  ctx.save();
  edge();
  ctx.fillStyle = '#8d8175';
  ctx.fill();
  ctx.clip();
  // shade below, a shine above
  ctx.fillStyle = '#6c6157';
  ctx.beginPath();
  ctx.arc(x, y, r * 1.3, 0, TAU);
  ctx.arc(x - r * 0.22, y - r * 0.28, r * 1.04, 0, TAU, true);
  ctx.fill();
  ctx.fillStyle = '#ab9f90';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.34, y - r * 0.44, r * 0.42, r * 0.27, -0.6, 0, TAU);
  ctx.fill();
  // pits
  for (let i = 0; i < 4; i++) {
    const a = turn + i * 1.7 + hash(seed + i);
    const far = r * (0.28 + 0.42 * hash(seed + i + 20));
    const size = r * (0.1 + 0.1 * hash(seed + i + 40));
    ctx.fillStyle = '#5c534b';
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * far, y + Math.sin(a) * far, size, size * 0.8, a, 0, TAU);
    ctx.fill();
  }
  // and a crack or two
  ctx.strokeStyle = '#4d453f';
  ctx.lineWidth = 1.6;
  for (const k of [0, 3]) {
    const a = turn + k + 0.9;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.lineTo(x + Math.cos(a + 0.25) * r * 0.6, y + Math.sin(a + 0.25) * r * 0.6);
    ctx.lineTo(x + Math.cos(a - 0.05) * r * 0.34, y + Math.sin(a - 0.05) * r * 0.34);
    ctx.stroke();
  }
  ctx.restore();
  edge();
  ctx.lineWidth = 2.2;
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

// ================================================================ the lot
// `spare(o)`: who the quake and the boulders cannot hurt
export function stepHavoc(world, dt, spare) {
  const H = world.havoc;
  if (!H) return;
  if (H.quake) stepQuake(world, H, dt, spare);
  if (H.acid) stepAcid(world, H, dt);
  if (H.jump) stepJump(world, H, dt);
  if (H.roll) stepRoll(world, H, dt, spare);
}

export function endHavoc(world) {
  if (world.havoc?.acid) endAcid(world, world.havoc);
  world.havoc = null;
}

export function drawHavocGround(ctx, world) {
  const H = world.havoc;
  if (!H) return;
  if (H.quake) drawQuakeGround(ctx, world, H.quake);
  if (H.acid) drawAcidGround(ctx, world, H.acid);
  if (H.jump) drawJumpGround(ctx, world, H.jump);
  if (H.roll) drawRollGround(ctx, H.roll);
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
  ctx.restore();
}
