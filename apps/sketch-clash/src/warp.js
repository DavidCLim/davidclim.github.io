// Two of the admin's biggest tricks.
// WORLD FLIP: the field turns upside down and everyone falls.
// SNAP: a flash, then a many-coloured line crosses the field, and half of those it passes crumble to ash.
import { FEET } from './config.js?v=621';
import { TAU, clamp01, ease, frac, hash } from './toon.js?v=621';
import { puff, glow } from './smoke.js?v=621';

export function forgetTricks(world) {
  world.upside = null;
  world.snapping = null;
}

// ================================================================ world flip
// The field swings round on the screen. Everyone falls to what is now the floor, then it swings back and they fall
// again, home to where they were. (main.js turns the canvases by world.upside.angle.)
const TURN = 0.9; // one swing
const BACK = 3.5; // when it swings round again
const FALL = 1400; // how hard they drop

export function startFlip(world) {
  if (world.upside) return false;
  world.upside = { t: 0, angle: 0, phase: 0, bodies: [], puffs: [] };
  world.sfx?.('whoosh', world.w / 2);
  return true;
}

const loose = (o) => !o.dead && !o.buried && !o.held && !o.bubble && !o.lofted && !o.lamped && o.popT == null && !o.isSafe && !o.isLamp && !(o.perch && o.perch.state !== 'walk');

// a swing that goes a touch past and comes back
function swing(q) {
  const c = 1.4;
  const p = clamp01(q) * 2;
  return p < 1 ? (p * p * ((c + 1) * p - c)) / 2 : ((p - 2) * (p - 2) * ((c + 1) * (p - 2) + c) + 2) / 2;
}

// set one falling to `to`, to land turned `turn` radians (tumbling over on the way)
function drop(b, to, turn) {
  b.from = b.u.y;
  b.to = to;
  b.vy = 0;
  b.wait = Math.random() * 0.35;
  b.was = b.u.roll || 0;
  b.turn = turn + (Math.random() < 0.6 ? (Math.random() < 0.5 ? -1 : 1) * TAU : 0);
  b.land = turn;
  b.hit = b.down = false;
}

function letGo(world, F) {
  for (const u of world.units) {
    if (!loose(u)) continue;
    world.forget?.(u);
    u.held = true;
    u.swept = 'flip';
    u.moving = false;
    u.kx = u.ky = u.tilt = u.slip = 0;
    const b = { u, home: u.y };
    // (the field's top is the floor now: kept clear of the toolbar)
    drop(b, Math.min(u.y, world.h * (0.13 + 0.09 * Math.random())), Math.PI);
    F.bodies.push(b);
  }
}

function crash(world, F, u) {
  if (F.puffs.length < 90) F.puffs.push({ x: u.x, y: u.y, age: 0, r: (u.def.radius * 1.6 + 6) * (u.big || 1), seed: (Math.random() * 40) | 0 });
  world.hurt(u, Math.max(18, u.def.hp * 0.05), u.x, u.y, 'blast');
  if (Math.random() < 0.15) world.sfx?.('boom', u.x);
}

function fall(world, F, b, dt) {
  const u = b.u;
  u.flash = Math.max(0, (u.flash || 0) - dt);
  u.hit = Math.max(0, (u.hit || 0) - dt);
  u.breath += dt;
  if (b.down) return;
  if (b.wait > 0) {
    b.wait -= dt;
    return;
  }
  const dir = b.land ? -1 : 1; // (up the field while it is over, back down when it is upright)
  b.vy += dir * FALL * dt;
  u.y += b.vy * dt;
  if (!b.hit) {
    const k = clamp01((u.y - b.from) / (b.to - b.from || 1));
    u.roll = b.was + (b.turn - b.was) * k;
  }
  if ((u.y - b.to) * dir < 0 || b.vy * dir <= 0) return;
  u.y = b.to;
  u.roll = b.land;
  if (b.hit) {
    b.vy = 0;
    b.down = true;
    return;
  }
  b.hit = true;
  b.vy *= -0.24; // (one little bounce)
  crash(world, F, u);
}

function release(F) {
  for (const { u, home } of F.bodies) {
    u.y = home;
    u.roll = 0;
    u.held = false;
    u.swept = null;
  }
  F.bodies = [];
}

export function stepFlip(world, dt) {
  const F = world.upside;
  F.t += dt;
  const t = F.t;
  if (t < BACK) F.angle = 180 * swing(t / TURN);
  else F.angle = t < BACK + TURN ? 180 + 180 * swing((t - BACK) / TURN) : 0;
  if (F.phase === 0 && t >= TURN * 0.8) {
    F.phase = 1;
    letGo(world, F);
    world.onQuake?.(true);
  } else if (F.phase === 1 && t >= BACK + TURN * 0.8) {
    F.phase = 2;
    for (const b of F.bodies) drop(b, b.home, 0);
    world.onQuake?.(true);
  }
  F.bodies = F.bodies.filter((b) => !b.u.dead);
  for (const b of F.bodies) fall(world, F, b, dt);
  for (const p of F.puffs) p.age += dt;
  F.puffs = F.puffs.filter((p) => p.age < 0.7);
  if (F.phase === 2 && t > BACK + TURN && (F.bodies.every((b) => b.down) || t > BACK + TURN + 4)) {
    release(F);
    if (!F.puffs.length) world.upside = null;
  }
}

// called off part-way: everyone is put back where they were
export function endFlip(world) {
  if (world.upside) release(world.upside);
  world.upside = null;
}

export function drawFlip(ctx, world) {
  const F = world.upside;
  ctx.save();
  ctx.lineCap = 'round';
  // pencil strokes trailing those on the way down
  ctx.strokeStyle = 'rgba(38, 35, 44, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (const b of F.bodies) {
    if (b.hit || b.wait > 0 || Math.abs(b.vy) < 180) continue;
    const dir = Math.sign(b.vy);
    for (const k of [-6, 0, 6]) {
      const near = 17 - Math.abs(k) * 0.5;
      ctx.moveTo(b.u.x + k, b.u.y - dir * near);
      ctx.lineTo(b.u.x + k, b.u.y - dir * (near + Math.min(34, Math.abs(b.vy) * 0.05)));
    }
  }
  ctx.stroke();
  // and the dust where they land
  for (const p of F.puffs) {
    const q = p.age / 0.7;
    for (const side of [-1, 1]) puff(ctx, 'dust', p.seed + side + 1, p.x + side * p.r * (0.4 + 1.1 * ease(q)), p.y + 4, p.r * (0.5 + 0.7 * ease(q)), 0.75 * (1 - q), p.seed + q * side);
  }
  ctx.restore();
}

// ================================================================ the snap
// Those it takes come apart where they stand: the edge of them breaks up into grey ash, eating across the body, and the
// grit and the dust of it drift up and away.
const CRUMBLE = 1.25; // seconds from the first flake to nothing left
const WAIT = 0.9; // how long before the line sets off
const SWEEP = 1.6; // and takes this long to cross
// the six colours of the line, not in a rainbow's order
const SIX = ['38, 130, 255', '164, 68, 240', '245, 52, 56', '255, 222, 40', '255, 138, 22', '48, 208, 82'];
const ASH = ['#38373b', '#57555a', '#7b797c', '#a19e9d', '#c3bfbb'];

// `spare(u)`: who it cannot touch
export function startSnap(world, spare) {
  if (world.snapping) return false;
  const sides = new Map();
  for (const u of world.units) {
    if (u.dead || u.def.double || u.isSafe || u.isLamp || u.buried || spare(u)) continue;
    const key = world.mode === 'team' ? u.team : 'all';
    if (!sides.has(key)) sides.set(key, []);
    sides.get(key).push(u);
  }
  const doomed = [];
  for (const those of sides.values()) {
    // (half of each team, picked out of the hat)
    for (let i = those.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [those[i], those[j]] = [those[j], those[i]];
    }
    for (const u of those.slice(0, Math.ceil(those.length / 2))) {
      world.forget?.(u);
      u.held = true;
      u.swept = 'snap';
      u.moving = false;
      u.kx = u.ky = 0;
      doomed.push({ u, at: WAIT + SWEEP * clamp01(u.x / world.w) + Math.random() * 0.12, p: 0, owed: 0 }); // (as the line reaches them)
    }
  }
  if (!doomed.length) return false;
  world.snapping = { t: 0, doomed, flakes: [], each: Math.max(110, Math.min(420, Math.round(12000 / doomed.length))) };
  world.sfx?.('magic', world.w / 2);
  return true;
}

// how far a unit reaches either side of its middle, weapon and all
const halfOf = (u) => (u.def.radius * 2.4 + 12) * (u.big || 1);

// what is left of one that is going: everything to the near side of a ragged edge (main.js draws it through this)
export function ashClip(ctx, dpr, u) {
  const half = halfOf(u);
  const edge = u.x + half - u.crumble * half * 2;
  const top = u.y - half * 2.2;
  const bottom = u.y + half;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.beginPath();
  ctx.moveTo(u.x - half * 3, top);
  for (let y = top, i = 0; y <= bottom; y += 2.6, i++) ctx.lineTo(edge + (hash(u.id * 17 + i) - 0.5) * half * 0.5, y);
  ctx.lineTo(u.x - half * 3, bottom);
  ctx.closePath();
  ctx.clip();
}

function shed(P, u, from, to, n) {
  const half = halfOf(u);
  const body = u.def.radius * 1.5 * (u.big || 1);
  for (let i = 0; i < n; i++) {
    const at = from + (to - from) * Math.random();
    // (off the edge as it is now, but never from thin air past the body)
    const x = Math.max(u.x - body, Math.min(u.x + body, u.x + half - at * half * 2)) + Math.random() * 4;
    const loose = Math.random() < 0.12;
    const soft = Math.random() < 0.07; // (a breath of dust among the grit)
    P.flakes.push({
      x, y: u.y + FEET * u.def.radius * 0.1 - Math.random() * body * 1.7 + body * 0.55,
      vx: 8 + Math.random() * 36 + (loose ? 30 : 0), vy: -4 - Math.random() * 26 - (loose ? 18 : 0),
      size: soft ? 4 + Math.random() * 5 : 0.45 + Math.random() * (Math.random() < 0.06 ? 1.6 : 0.85), turn: Math.random() * TAU, spin: (Math.random() - 0.5) * 7,
      c: (Math.random() * ASH.length) | 0, soft, life: 1.3 + Math.random() * 1.2, age: 0, seed: Math.random() * TAU,
    });
  }
}

export function stepSnap(world, dt) {
  const P = world.snapping;
  P.t += dt;
  for (const d of P.doomed) {
    const u = d.u;
    if (u.dead || P.t < d.at) continue;
    const was = d.p;
    d.p = Math.min(1, (P.t - d.at) / CRUMBLE);
    u.crumble = d.p;
    d.owed += (d.p - was) * P.each * Math.max(1, Math.min(3, u.def.radius / 6));
    const n = Math.floor(d.owed);
    d.owed -= n;
    shed(P, u, was, d.p, n);
    if (d.p < 1) continue;
    u.dead = true;
    u.crumble = 0;
    world.anyDead = true;
    // (Revive can still bring them back)
    if (!u.def.becomes && u.species !== 'deckhand' && u.species !== 'magicdouble') {
      (world.fallen || (world.fallen = [])).push({ id: u.id, species: u.species, team: u.team, x: u.x, y: u.y });
    }
    if (Math.random() < 0.2) world.sfx?.('whoosh', u.x);
  }
  P.doomed = P.doomed.filter((d) => !d.u.dead);
  for (const f of P.flakes) f.age += dt;
  P.flakes = P.flakes.filter((f) => f.age < f.life);
  if (!P.doomed.length && !P.flakes.length && P.t > WAIT + SWEEP * 1.4) world.snapping = null;
}

export function endSnap(world) {
  for (const { u } of world.snapping?.doomed || []) {
    u.held = false;
    u.swept = null;
    u.crumble = 0;
  }
  world.snapping = null;
}

export function drawSnap(ctx, world) {
  const P = world.snapping;
  ctx.save();
  // the colour drains out of the day while it happens
  const see = clamp01(P.t / 0.2) * (1 - clamp01((P.t - WAIT - SWEEP - 0.5) / 0.9));
  ctx.fillStyle = `rgba(26, 18, 52, ${0.36 * see})`;
  ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  drawLine(ctx, world, (P.t - WAIT) / SWEEP);
  // the grit, all of one grey filled at once, and the soft dust hanging among it
  const paths = ASH.map(() => []);
  for (const f of P.flakes) {
    const a = f.age;
    const fade = 1 - clamp01((a / f.life - 0.55) / 0.45);
    const x = f.x + f.vx * a * (0.5 + a * 0.55) + Math.sin(a * 3.4 + f.seed) * 6 * a;
    const y = f.y + f.vy * a * (0.7 + a * 0.3) + Math.cos(a * 2.6 + f.seed) * 4 * a;
    if (f.soft) glow(ctx, x, y, f.size * (1 + a * 1.2), '112, 108, 110', 0.42 * fade * clamp01(a * 6));
    else paths[f.c].push([x, y, f.size * fade, f.turn + f.spin * a]);
  }
  paths.forEach((list, i) => {
    ctx.fillStyle = ASH[i];
    ctx.beginPath();
    for (const [x, y, s, t] of list) {
      const c = Math.cos(t) * s;
      const d = Math.sin(t) * s;
      // (a crumb, as near round as not)
      ctx.moveTo(x + c, y + d);
      ctx.lineTo(x - d, y + c);
      ctx.lineTo(x - c, y - d);
      ctx.lineTo(x + d * 0.7, y - c * 0.7);
      ctx.closePath();
    }
    ctx.fill();
  });
  // the snap itself: one white flash
  if (P.t < 0.25) {
    ctx.fillStyle = `rgba(255, 252, 244, ${0.75 * (1 - P.t / 0.25)})`;
    ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  }
  ctx.restore();
}

// the line across the screen: one line, its colour running through all six from the top to the bottom
function drawLine(ctx, world, q) {
  if (q <= -0.02 || q >= 1.02) return;
  const x = q * world.w;
  const g = ctx.createLinearGradient(0, 0, 0, world.h);
  SIX.forEach((rgb, i) => g.addColorStop(i / (SIX.length - 1), `rgb(${rgb})`));
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.moveTo(x, -2);
  ctx.lineTo(x, world.h + 2);
  ctx.strokeStyle = '#26232c';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.strokeStyle = g;
  ctx.lineWidth = 6;
  ctx.stroke();
}
