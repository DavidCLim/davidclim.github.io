// Four of the admin's events: an EARTHQUAKE that throws everyone off their feet, ACID RAIN that eats away at them,
// TELEPORT CHAOS, which drops every fighter somewhere else, again and again, and ROLLING BOULDERS that flatten them.
import { FEET } from './config.js?v=628';
import { WALL, WATER } from './terrain.js?v=628';
import { TAU, clamp01, ease, frac, hash, rock } from './toon.js?v=628';
import { puff, glow, wave } from './smoke.js?v=628';

const INK = '#26232c';
const of = (world) => world.havoc || (world.havoc = { quake: null, acid: null, jump: null, roll: null, disco: null, rage: null });
const around = (o) => !o.dead && !o.buried;
// (whoever is held, floating, up a tower or in a lamp stays where they are)
const movable = (o) => around(o) && !o.held && !o.bubble && !o.lofted && !o.lamped && o.popT == null && !o.isSafe && !o.isLamp && !(o.perch && o.perch.state !== 'walk');

// ================================================================ the earthquake
const JOLTS = [0.2, 1.2, 2.2, 3.3, 4.4];
const QUAKE = 6;

export function earthquake(world) {
  const H = of(world);
  if (H.quake) return false;
  H.quake = { t: 0, next: 0, rocks: [], dust: [], cracks: [] };
  return true;
}

// a jagged split across the field, with a fork or two off it (made once, so that it holds its shape)
function split(world, k) {
  const dir = k % 2 ? -1 : 1;
  const long = world.w * (0.55 + 0.35 * Math.random());
  let x = dir > 0 ? world.w * Math.random() * 0.25 : world.w * (0.75 + 0.25 * Math.random());
  let y = world.h * (0.2 + 0.15 * ((k * 2) % 5) + 0.05 * Math.random()); // (each in its own band down the field)
  const pts = [[x, y]];
  for (let i = 0, gone = 0; gone < long; i++) {
    const step = 20 + Math.random() * 20;
    gone += step;
    x += dir * step;
    y += (i % 2 ? 1 : -1) * (6 + Math.random() * 15) + (Math.random() - 0.5) * 8;
    pts.push([x, y]);
  }
  const forks = [0.3, 0.65].map((at) => {
    const i = Math.max(1, Math.round(at * (pts.length - 1)));
    const side = Math.random() < 0.5 ? -1 : 1;
    let [fx, fy] = pts[i];
    const fork = [[fx, fy]];
    for (let j = 0; j < 3; j++) {
      fx += dir * (10 + Math.random() * 16);
      fy += side * (12 + Math.random() * 14) * (j % 2 ? 0.4 : 1);
      fork.push([fx, fy]);
    }
    return { at, pts: fork };
  });
  return { pts, forks, age: 0, wide: 15 + Math.random() * 7 };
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
  const c = split(world, Q.cracks.length);
  Q.cracks.push(c);
  // stones and dust burst up out of the new split, and a few elsewhere
  const spots = c.pts.map(([x, y]) => [x, y]);
  for (let i = 0; i < 7; i++) spots.push([Math.random() * world.w, world.h * (0.14 + 0.8 * Math.random())]);
  spots.forEach(([x, y], i) => {
    const wait = i < c.pts.length ? (i / c.pts.length) * 0.3 : Math.random() * 0.2;
    Q.dust.push({ x, y, age: -wait, life: 0.8 + Math.random() * 0.6, r: 10 + Math.random() * 14 });
    for (let k = 0; k < 2; k++) {
      Q.rocks.push({ x: x + (Math.random() - 0.5) * 16, y: y + (Math.random() - 0.5) * 8, z: 0, wait, vx: (Math.random() - 0.5) * 80, vz: 130 + Math.random() * 200, size: 2.4 + Math.random() * 4.6, turn: Math.random() * TAU, spin: (Math.random() - 0.5) * 9, seed: (Math.random() * 12) | 0 });
    }
  });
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
  for (const c of Q.cracks) c.age += dt;
  if (Q.t >= QUAKE) H.quake = null;
}

// a split as a shape: the line `pts`, as far along as `upto` (0 to 1), `wide` at its middle and sharp at both ends
function gash(ctx, pts, upto, wide, drop) {
  const last = (pts.length - 1) * clamp01(upto);
  const line = pts.slice(0, Math.floor(last) + 1);
  const f = frac(last);
  if (f > 0.01 && line.length < pts.length) {
    const [ax, ay] = pts[line.length - 1];
    const [bx, by] = pts[line.length];
    line.push([ax + (bx - ax) * f, ay + (by - ay) * f]);
  }
  const n = line.length - 1;
  if (n < 1) return;
  const half = (i) => (i === 0 || i === n ? 0 : (wide / 2) * (0.35 + 0.65 * Math.sin((i / n) * Math.PI)));
  ctx.beginPath();
  line.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y - half(i) + drop));
  for (let i = n; i >= 0; i--) ctx.lineTo(line[i][0], line[i][1] + half(i) * 0.7 + drop);
  ctx.closePath();
  ctx.fill();
}

// the ground splits open, and snaps shut again as it ends
function drawQuakeGround(ctx, world, Q) {
  const shut = clamp01((QUAKE - Q.t) / 0.6);
  for (const c of Q.cracks) {
    const run = ease(c.age / 0.35);
    const wide = c.wide * shut * (0.55 + 0.45 * ease(c.age / 0.8));
    if (wide < 0.5) continue;
    const forks = c.forks.map((f) => ({ pts: f.pts, upto: clamp01((run - f.at) * 3) }));
    // (the broken lip below, lit; then the dark of it, deeper down the middle)
    for (const [colour, scale, drop] of [['#c79c72', 1.25, 2.6], ['#5a4030', 1, 0], ['#24170f', 0.55, 0.6]]) {
      ctx.fillStyle = colour;
      gash(ctx, c.pts, run, wide * scale, drop);
      for (const f of forks) if (f.upto > 0) gash(ctx, f.pts, f.upto, wide * 0.55 * scale, drop);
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
    list.push({ r, dir, x: dir > 0 ? -r - 8 : world.w + r + 8, y: at, speed: 210 + Math.random() * 90, wait: i * EVERY, gone: false, hit: new Set(), puff: 0 });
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
    b.puff -= dt;
    if (b.puff <= 0 && B.dust.length < 140) {
      b.puff = 0.11;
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
    glow(ctx, b.x, b.y, b.r * 1.35, '40, 28, 20', 0.55, 0.32);
  }
}

// a plain round stone: one colour, a shaded side, and two pits that show it turning
function drawStone(ctx, b) {
  const { r } = b;
  const x = b.x;
  const y = b.y - r;
  const turn = b.x / r;
  ctx.fillStyle = '#9a8f84';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#7d7369';
  ctx.beginPath();
  ctx.arc(x, y, r, -0.25, Math.PI * 0.85);
  ctx.quadraticCurveTo(x + r * 0.45, y + r * 0.45, x + Math.cos(-0.25) * r, y + Math.sin(-0.25) * r);
  ctx.fill();
  ctx.fillStyle = '#6a6159';
  for (const [at, far, size] of [[0, 0.52, 0.17], [2.5, 0.5, 0.11]]) {
    ctx.beginPath();
    ctx.arc(x + Math.cos(turn + at) * r * far, y + Math.sin(turn + at) * r * far, r * size, 0, TAU);
    ctx.fill();
  }
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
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

// ================================================================ disco
const DANCE = 9;
const LIGHTS = ['255, 60, 160', '60, 190, 255', '255, 210, 40', '130, 255, 90', '180, 90, 255', '255, 120, 40'];

export function disco(world) {
  const H = of(world);
  if (H.disco) return false;
  H.disco = { t: 0, dancers: new Set() };
  world.sfx?.('magic', world.w / 2);
  return true;
}

function stepDisco(world, H, dt) {
  const D = H.disco;
  D.t += dt;
  for (const u of world.units) {
    // (newcomers join in)
    if (!D.dancers.has(u)) {
      if (!movable(u)) continue;
      world.forget?.(u);
      u.held = true;
      u.swept = 'disco';
      u.kx = u.ky = u.tilt = u.slip = 0;
      D.dancers.add(u);
    }
    if (u.dead || u.swept !== 'disco') continue;
    const step = D.t * 5.2 + (u.id % 2) * Math.PI;
    u.moving = true;
    u.anim += dt * 9;
    u.breath += dt;
    u.hit = Math.max(0, u.hit - dt);
    u.flash = Math.max(0, (u.flash || 0) - dt);
    u.lift = Math.abs(Math.sin(step)) * 7;
    u.roll = Math.sin(step) * 0.2;
    u.facing = Math.floor(D.t * 1.3 + u.id * 0.5) % 2 ? 1 : -1;
  }
  if (D.t >= DANCE) endDisco(H);
}

function endDisco(H) {
  for (const u of H.disco.dancers) {
    if (u.swept !== 'disco') continue;
    u.held = false;
    u.swept = null;
    u.lift = u.roll = 0;
  }
  H.disco = null;
}

const discoSee = (D) => clamp01(D.t / 0.6) * clamp01((DANCE - D.t) / 0.6);

// the lights go down: concert lamps along the front swing their beams about, and a mirror ball drops in

// each lamp: where it stands across the field, its colour, and how its swinging is timed
const LAMPS = [0.07, 0.21, 0.35, 0.65, 0.79, 0.93].map((at, i) => ({ at, rgb: LIGHTS[i], late: i * 0.9 }));

// where a lamp's head is, and which way it points just now
function aim(world, D, L) {
  const x = world.w * L.at;
  const y = world.h - 118;
  // (all together they open into a fan and close again; each also wanders on its own)
  const fan = (L.at - 0.5) * 1.5 * Math.sin(D.t * 0.8);
  const a = -Math.PI / 2 + fan + 0.55 * Math.sin(D.t * 1.7 + L.late);
  return { x, y, a };
}

function drawBeam(ctx, world, D, L, see) {
  const { x, y, a } = aim(world, D, L);
  const long = world.h * 1.15;
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const x0 = x + dx * 18;
  const y0 = y + dy * 18;
  const x1 = x0 + dx * long;
  const y1 = y0 + dy * long;
  // three cones one inside the other: haze round the outside, a hot core down the middle
  for (const [near, far, alpha, rgb] of [[9, 74, 0.34, L.rgb], [6, 40, 0.45, L.rgb], [3, 11, 0.55, '255, 255, 255']]) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, `rgba(${rgb}, ${alpha * 1.6 * see})`);
    g.addColorStop(0.55, `rgba(${rgb}, ${alpha * 0.65 * see})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0 - dy * near, y0 + dx * near);
    ctx.lineTo(x1 - dy * far, y1 + dx * far);
    ctx.lineTo(x1 + dy * far, y1 - dx * far);
    ctx.lineTo(x0 + dy * near, y0 - dx * near);
    ctx.closePath();
    ctx.fill();
  }
}

// a moving-head lamp: a box on the floor, two arms, and the drum that turns with its beam
function drawLamp(ctx, world, D, L, see) {
  const { x, y, a } = aim(world, D, L);
  ctx.save();
  ctx.globalAlpha = see;
  ctx.translate(x, y);
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.fillStyle = '#6d6886';
  ctx.beginPath();
  ctx.roundRect(-13, 10, 26, 10, 3);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(-12, 8);
  ctx.quadraticCurveTo(0, 14, 12, 8);
  ctx.lineTo(12, 0);
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#8c87a6';
  ctx.stroke();
  ctx.rotate(a);
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = INK;
  ctx.fillStyle = '#4b4662';
  ctx.beginPath();
  ctx.roundRect(-11, -10, 28, 20, 6);
  ctx.fill();
  ctx.stroke();
  // the lens at its front
  ctx.beginPath();
  ctx.ellipse(17, 0, 4.5, 9, 0, 0, TAU);
  ctx.fillStyle = `rgb(${L.rgb})`;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  glow(ctx, x + Math.cos(a) * 19, y + Math.sin(a) * 19, 22, L.rgb, 0.9 * see);
  glow(ctx, x + Math.cos(a) * 19, y + Math.sin(a) * 19, 8, '255, 255, 255', see);
}

function drawDiscoGround(ctx, world, D) {
  const see = discoSee(D);
  ctx.fillStyle = `rgba(14, 8, 34, ${0.92 * see})`;
  ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  // (under the fighters, so that they stay crisp against it)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const L of LAMPS) drawBeam(ctx, world, D, L, see);
  ctx.restore();
  for (const L of LAMPS) drawLamp(ctx, world, D, L, see);
}

// ---------- the mirror ball, drawn as in a sketch: ink lines round a white globe, some squares scratched in
const BALL = 40;
const BANDS = [-90, -54, -27, 0, 27, 54, 90].map((d) => (d * Math.PI) / 180);
const COLUMNS = 11;

// a spot on the globe to where it shows (seen a little from above); z is how much it faces us
function onBall(lat, lon) {
  const x = Math.cos(lat) * Math.sin(lon);
  const y = Math.sin(lat);
  const z = Math.cos(lat) * Math.cos(lon);
  const c = Math.cos(0.34);
  const n = Math.sin(0.34);
  return { x: x * BALL, y: -(y * c - z * n) * BALL, z: y * n + z * c };
}

// a line over the globe, only as far as it is on the near side
function trace(ctx, spot) {
  let down = false;
  for (let i = 0; i <= 28; i++) {
    const p = spot(i / 28);
    if (p.z < -0.02) down = false;
    else if (down) ctx.lineTo(p.x, p.y);
    else {
      ctx.moveTo(p.x, p.y);
      down = true;
    }
  }
}

function sparkle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.35);
  for (const [cx, cy, ex, ey] of [[0, 0, r, 0], [0, 0, 0, r * 1.35], [0, 0, -r, 0], [0, 0, 0, -r * 1.35]]) ctx.quadraticCurveTo(x + cx, y + cy, x + ex, y + ey);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.fill();
  ctx.stroke();
}

function drawDisco(ctx, world, D) {
  const see = discoSee(D);
  const bx = world.w / 2;
  const by = Math.max(96, world.h * 0.18) - (1 - ease(D.t / 0.7)) * 150;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = see;
  glow(ctx, bx, by, BALL * 2.3, '220, 230, 255', 0.55 * see);
  // the string, with the odd stroke beside it
  ctx.strokeStyle = '#eef0ff';
  for (const [x, a, b, w] of [[0, -by - 8, -BALL, 1.8], [3.5, -BALL - 62, -BALL - 40, 1.2], [-4, -BALL - 30, -BALL - 9, 1.2]]) {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(bx + x, by + a);
    ctx.lineTo(bx + x, by + b);
    ctx.stroke();
  }
  ctx.translate(bx, by);
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, BALL, 0, TAU);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.clip();
  ctx.rotate(-0.2);
  const turn = D.t * 0.8;
  const step = TAU / COLUMNS;
  ctx.strokeStyle = INK;
  // the scratched-in squares, every other one
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  for (let row = 0; row < BANDS.length - 1; row++) {
    for (let k = 0; k < COLUMNS; k++) {
      if ((row + k) % 2) continue;
      const at = (u, v) => onBall(BANDS[row] + (BANDS[row + 1] - BANDS[row]) * v, turn + (k + u) * step);
      if (at(0.5, 0.5).z < 0.25) continue;
      for (const [u0, v0, u1, v1] of [[0.16, 0.5, 0.46, 0.84], [0.3, 0.24, 0.72, 0.72], [0.6, 0.18, 0.84, 0.46]]) {
        const a = at(u0, v0);
        const b = at(u1, v1);
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
    }
  }
  ctx.stroke();
  // the lines round it and down it
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let row = 1; row < BANDS.length - 1; row++) trace(ctx, (q) => onBall(BANDS[row], q * TAU));
  for (let k = 0; k < COLUMNS; k++) trace(ctx, (q) => onBall(-Math.PI / 2 + q * Math.PI, turn + k * step));
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, BALL, 0, TAU);
  ctx.stroke();
  // loose strokes round the outside, and two little sparkles
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  for (const [r, a, b] of [[BALL + 4.5, 2.85, 4.25], [BALL + 4, 0.2, 1.15]]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, a, b);
    ctx.stroke();
  }
  ctx.lineWidth = 1.4;
  sparkle(ctx, -BALL - 20, -BALL * 0.7, 6 + 1.5 * Math.sin(D.t * 3.1));
  sparkle(ctx, BALL + 21, BALL * 0.25, 7 + 1.5 * Math.sin(D.t * 3.1 + 2.4));
  ctx.restore();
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
function stepRage(world, H, dt) {
  H.rage.t += dt;
  for (const u of world.units) u.rage = !u.dead;
  if (H.rage.t >= FURY) endRage(world, H);
}

function endRage(world, H) {
  for (const u of world.units) u.rage = false;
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
  if (H.disco) stepDisco(world, H, dt);
  if (H.rage) stepRage(world, H, dt);
}

export function endHavoc(world) {
  if (world.havoc?.acid) endAcid(world, world.havoc);
  if (world.havoc?.disco) endDisco(world.havoc);
  if (world.havoc?.rage) endRage(world, world.havoc);
  world.havoc = null;
}

export function drawHavocGround(ctx, world) {
  const H = world.havoc;
  if (!H) return;
  if (H.quake) drawQuakeGround(ctx, world, H.quake);
  if (H.acid) drawAcidGround(ctx, world, H.acid);
  if (H.jump) drawJumpGround(ctx, world, H.jump);
  if (H.roll) drawRollGround(ctx, H.roll);
  if (H.disco) drawDiscoGround(ctx, world, H.disco);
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
  if (H.disco) drawDisco(ctx, world, H.disco);
  if (H.rage) drawRage(ctx, world, H.rage);
  ctx.restore();
}
