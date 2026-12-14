// Four of the admin's events: an EARTHQUAKE that throws everyone off their feet, ACID RAIN that eats away at them,
// TELEPORT CHAOS, which drops every fighter somewhere else, again and again, and ROLLING BOULDERS that flatten them.
import { FEET } from './config.js?v=633';
import { WALL, WATER } from './terrain.js?v=633';
import { TAU, clamp01, ease, frac, hash, rock } from './toon.js?v=633';
import { puff, glow, wave } from './smoke.js?v=633';

const INK = '#26232c';
const of = (world) => world.havoc || (world.havoc = { quake: null, acid: null, jump: null, roll: null, rage: null, paint: null });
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

// ================================================================ paint bombs
const BOMBS = 16;
const GAP = 0.3; // between one and the next
const DROP = 0.85; // how long each is in the air
const DYED = 9; // and how long the paint stays
const SPLASH = 48; // how far it reaches
// each colour, and a deeper shade of it for the edge
const PAINTS = [['255, 61, 154', '#c4136a'], ['42, 164, 255', '#0f6fc4'], ['255, 210, 31', '#c99a00'], ['62, 212, 90', '#1f9a3a'], ['164, 92, 245', '#6f2fc0'], ['255, 138, 30', '#c45a00']];

export function paintBombs(world) {
  const H = of(world);
  const P = H.paint || (H.paint = { t: 0, bombs: [], splats: [], bits: [] });
  // (one lot at a time)
  if (P.bombs.length) return false;
  const folk = world.units.filter(around);
  const from = (Math.random() * PAINTS.length) | 0;
  for (let i = 0; i < BOMBS; i++) {
    // (two in three come down on somebody, the rest anywhere)
    const on = folk.length && i % 3 ? folk[(Math.random() * folk.length) | 0] : null;
    const x = on ? on.x + (Math.random() - 0.5) * 24 : world.w * (0.08 + 0.84 * Math.random());
    const y = on ? on.y + FEET + (Math.random() - 0.5) * 16 : world.h * (0.2 + 0.68 * Math.random());
    P.bombs.push({ x, y, at: P.t + i * GAP, paint: (from + i) % PAINTS.length, seed: (Math.random() * 97) | 0 });
  }
  return true;
}

function burst(world, P, b, spare) {
  P.splats.push({ x: b.x, y: b.y, paint: b.paint, seed: b.seed, age: 0 });
  for (let i = 0; i < 16 && P.bits.length < 260; i++) {
    const a = (i / 16) * TAU + Math.random() * 0.4;
    const go = 50 + Math.random() * 110;
    P.bits.push({ x: b.x, y: b.y, z: 4, vx: Math.cos(a) * go, vy: Math.sin(a) * go * 0.6, vz: 80 + Math.random() * 150, r: 1.6 + Math.random() * 2.6, paint: b.paint, age: 0 });
  }
  for (const o of [...world.units]) {
    if (!around(o)) continue;
    const dx = o.x - b.x;
    const dy = o.y + FEET - b.y;
    const far = Math.hypot(dx, dy * 1.5);
    if (far > SPLASH + o.def.radius) continue;
    o.paint = PAINTS[b.paint][0];
    o.paintT = DYED;
    if (spare(o)) continue;
    if (movable(o)) world.trip?.(o, (dx / (far || 1)) * 110, (dy / (far || 1)) * 110);
    world.hurt(o, Math.max(8, o.def.hp * 0.07), o.x, o.y, 'blast');
  }
  world.onQuake?.(true);
  world.sfx?.('pop', b.x);
}

function stepPaint(world, H, dt, spare) {
  const P = H.paint;
  P.t += dt;
  P.bombs = P.bombs.filter((b) => {
    if (P.t < b.at + DROP) return true;
    burst(world, P, b, spare);
    return false;
  });
  for (const u of world.units) {
    if (!(u.paintT > 0)) continue;
    u.paintT -= dt;
    if (u.paintT <= 0) u.paint = null;
  }
  for (const s of P.splats) s.age += dt;
  P.splats = P.splats.filter((s) => s.age < DYED);
  for (const d of P.bits) {
    d.age += dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.z += d.vz * dt;
    d.vz -= 620 * dt;
  }
  P.bits = P.bits.filter((d) => d.z > 0);
  if (!P.bombs.length && !P.splats.length) endPaint(world, H);
}

function endPaint(world, H) {
  for (const u of world.units) {
    u.paint = null;
    u.paintT = 0;
  }
  H.paint = null;
}

// a splat on the floor: a lumpy pool with blobs thrown out round it
function splat(ctx, s) {
  const [rgb, edge] = PAINTS[s.paint];
  const grow = 0.45 + 0.55 * ease(s.age / 0.14);
  const R = 30 * grow;
  ctx.save();
  ctx.globalAlpha = 0.92 * clamp01((DYED - s.age) / 2);
  ctx.translate(s.x, s.y);
  ctx.scale(1, 0.62);
  ctx.fillStyle = `rgb(${rgb})`;
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  const N = 18;
  const at = (i) => {
    const a = (i / N) * TAU;
    const r = R * (i % 2 ? 0.72 + 0.16 * hash(s.seed + i) : 1 + 0.42 * hash(s.seed + i * 3));
    return [Math.cos(a) * r, Math.sin(a) * r];
  };
  ctx.beginPath();
  // (rounded through the middle of each side, so it is all lobes and no corners)
  for (let i = 0; i <= N; i++) {
    const [ax, ay] = at(i % N);
    const [bx, by] = at((i + 1) % N);
    if (!i) ctx.moveTo((ax + bx) / 2, (ay + by) / 2);
    else ctx.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2);
  }
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = hash(s.seed + i + 40) * TAU;
    const far = R * (1.5 + 0.55 * hash(s.seed + i + 50));
    ctx.beginPath();
    ctx.arc(Math.cos(a) * far, Math.sin(a) * far, (2 + 3.4 * hash(s.seed + i + 60)) * grow, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.55, 3.5, 4.6);
  ctx.stroke();
  ctx.restore();
}

// under the fighters: the paint on the floor, and the shadow of each one coming down
function drawPaintGround(ctx, P) {
  for (const s of P.splats) splat(ctx, s);
  for (const b of P.bombs) {
    const q = (P.t - b.at) / DROP;
    if (q <= 0) continue;
    ctx.fillStyle = `rgba(38, 35, 44, ${0.12 + 0.2 * q})`;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y, 5 + 12 * q, (5 + 12 * q) * 0.45, 0, 0, TAU);
    ctx.fill();
  }
}

function drawPaint(ctx, P) {
  ctx.save();
  ctx.lineCap = 'round';
  // the flying drops
  for (const d of P.bits) {
    ctx.beginPath();
    ctx.arc(d.x, d.y - d.z, d.r, 0, TAU);
    ctx.fillStyle = `rgb(${PAINTS[d.paint][0]})`;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = PAINTS[d.paint][1];
    ctx.stroke();
  }
  // a flash of the colour as one goes off
  for (const s of P.splats) if (s.age < 0.22) glow(ctx, s.x, s.y - 6, 30 + 160 * s.age, PAINTS[s.paint][0], 1 - s.age / 0.22);
  for (const b of P.bombs) {
    const q = (P.t - b.at) / DROP;
    if (q <= 0) continue;
    const y = b.y - 12 - (1 - q * q) * (b.y + 30);
    ctx.save();
    ctx.translate(b.x, y);
    // (it tumbles over as it comes)
    ctx.rotate((b.seed % 2 ? 1 : -1) * (q * 2.4 - 1));
    paintBomb(ctx, PAINTS[b.paint], q);
    ctx.restore();
  }
  ctx.restore();
}

// an iron bomb with a lit fuse, its paint slopping over the top and running down
function paintBomb(ctx, [rgb, edge], q) {
  const R = 13;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, TAU);
  ctx.fillStyle = '#413d52';
  ctx.fill();
  ctx.save();
  ctx.clip();
  // the paint: all over the top, with three long runs
  ctx.beginPath();
  ctx.moveTo(-R - 2, -R - 2);
  ctx.lineTo(R + 2, -R - 2);
  ctx.lineTo(R + 2, -2);
  ctx.quadraticCurveTo(10, 0, 8.5, -3);
  ctx.bezierCurveTo(7, -3, 7.5, 5, 5, 5);
  ctx.bezierCurveTo(2.5, 5, 3.5, -3, 1, -2);
  ctx.bezierCurveTo(-1, -1, 0, 9, -3, 9);
  ctx.bezierCurveTo(-6, 9, -4, -2, -6.5, -2.5);
  ctx.bezierCurveTo(-8.5, -3, -8, 3, -10, 3);
  ctx.quadraticCurveTo(-12, 3, -R - 2, -3);
  ctx.closePath();
  ctx.fillStyle = `rgb(${rgb})`;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = edge;
  ctx.stroke();
  ctx.restore();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.66, 3.5, 4.5);
  ctx.stroke();
  // the collar, the fuse and its spark
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = INK;
  ctx.fillStyle = '#8c87a6';
  ctx.beginPath();
  ctx.roundRect(-4.5, -R - 4.5, 9, 6, 1.5);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -R - 4.5);
  ctx.quadraticCurveTo(0.5, -R - 11, 7, -R - 10);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.6;
  ctx.stroke();
  ctx.strokeStyle = '#d9b77a';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  glow(ctx, 7, -R - 10, 10, '255, 170, 40', 0.95);
  // (the spark turns over as the fuse burns)
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + q * 7;
    const r = i % 2 ? 1.8 : 5;
    ctx.lineTo(7 + Math.cos(a) * r, -R - 10 + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = '#ffe45c';
  ctx.fill();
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
  if (H.rage) stepRage(world, H, dt);
  if (H.paint) stepPaint(world, H, dt, spare);
}

export function endHavoc(world) {
  if (world.havoc?.acid) endAcid(world, world.havoc);
  if (world.havoc?.rage) endRage(world, world.havoc);
  if (world.havoc?.paint) endPaint(world, world.havoc);
  world.havoc = null;
}

export function drawHavocGround(ctx, world) {
  const H = world.havoc;
  if (!H) return;
  if (H.quake) drawQuakeGround(ctx, world, H.quake);
  if (H.acid) drawAcidGround(ctx, world, H.acid);
  if (H.jump) drawJumpGround(ctx, world, H.jump);
  if (H.roll) drawRollGround(ctx, H.roll);
  if (H.paint) drawPaintGround(ctx, H.paint);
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
  if (H.paint) drawPaint(ctx, H.paint);
  ctx.restore();
}
