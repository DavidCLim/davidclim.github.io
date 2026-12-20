// Two of the admin's biggest tricks.
// WORLD FLIP: the field turns upside down and everyone falls.
// SNAP: the gauntlet drops onto one of them, he raises it and snaps, and half of everyone (him too) goes to ash.
import { FEET } from './config.js?v=694';
import { TAU, clamp01, ease, hash } from './toon.js?v=694';
import { puff, glow, wave } from './smoke.js?v=694';

export function forgetTricks(world) {
  world.upside = null;
  world.snapping = null;
  world.tricks = null;
  if (world.admin) world.admin.stopped = false;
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
  world.hurt(u, Math.max(40, u.def.hp * 0.14), u.x, u.y, 'blast');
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
  // the dust where they land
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
const GET = 0.9; // the gauntlet lands on him
const RAISE = 1.25; // up it goes
const SNAP = 2.6; // and the fingers go
// the six stones in it
const BLUE = '#2a86ff';
const PURPLE = '#a646f2';
const RED = '#f5343a';
const YELLOW = '#ffe02c';
const ORANGE = '#ff8a16';
const GREEN = '#30d454';
const INK = '#26232c';
const ASH = ['#38373b', '#57555a', '#7b797c', '#a19e9d', '#c3bfbb'];

// `spare(u)`: who it cannot touch
const takeable = (u, spare) => !u.dead && !u.def.double && !u.isSafe && !u.isLamp && !u.buried && !spare(u);

export function startSnap(world, spare) {
  if (world.snapping) return false;
  const able = world.units.filter((u) => takeable(u, spare));
  if (!able.length) return false;
  // one of them is picked to have it: well out on the field, so that there is room to see
  const free = able.filter((u) => !u.held && !u.lamped && !u.bubble && !u.lofted && u.popT == null && !u.alt && !(u.perch && u.perch.state !== 'walk'));
  const placed = free.filter((u) => u.x > world.w * 0.15 && u.x < world.w * 0.85 && u.y > world.h * 0.35 && u.y < world.h * 0.8);
  const from = placed.length ? placed : free.length ? free : able;
  const hero = from[(Math.random() * from.length) | 0];
  world.forget?.(hero);
  hero.held = true;
  hero.swept = 'snap';
  hero.wielder = true; // (nothing can hurt him or take hold of him until he has done it)
  hero.moving = false;
  hero.kx = hero.ky = hero.tilt = 0;
  world.snapping = { t: 0, hero, spare, at: null, snapped: false, doomed: [], flakes: [], each: 200 };
  world.sfx?.('magic', hero.x);
  return true;
}

// the fingers go: half of each side is picked out of the hat, and he is one of his side's half
function snapNow(world, P) {
  const hero = P.hero;
  P.snapped = true;
  hero.wielder = false;
  const sides = new Map();
  for (const u of world.units) {
    if (u === hero || !takeable(u, P.spare)) continue;
    const key = world.mode === 'team' ? u.team : 'all';
    if (!sides.has(key)) sides.set(key, []);
    sides.get(key).push(u);
  }
  const mine = world.mode === 'team' ? hero.team : 'all';
  if (!sides.has(mine)) sides.set(mine, []);
  const doomed = [{ u: hero, at: SNAP + 0.75, p: 0, owed: 0 }];
  for (const [key, those] of sides) {
    for (let i = those.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [those[i], those[j]] = [those[j], those[i]];
    }
    const count = key === mine ? Math.ceil((those.length + 1) / 2) - 1 : Math.ceil(those.length / 2);
    for (const u of those.slice(0, count)) {
      world.forget?.(u);
      u.held = true;
      u.swept = 'snap';
      u.moving = false;
      u.kx = u.ky = 0;
      doomed.push({ u, at: SNAP + 0.25 + Math.random() * 0.9, p: 0, owed: 0 });
    }
  }
  P.doomed = doomed;
  P.each = Math.max(110, Math.min(420, Math.round(12000 / doomed.length)));
  world.onQuake?.(false);
  world.sfx?.('boom', hero.x);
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
      x, y: u.y - (u.lift || 0) + FEET * u.def.radius * 0.1 - Math.random() * body * 1.7 + body * 0.55,
      vx: 8 + Math.random() * 36 + (loose ? 30 : 0), vy: -4 - Math.random() * 26 - (loose ? 18 : 0),
      size: soft ? 4 + Math.random() * 5 : 0.45 + Math.random() * (Math.random() < 0.06 ? 1.6 : 0.85), turn: Math.random() * TAU, spin: (Math.random() - 0.5) * 7,
      c: (Math.random() * ASH.length) | 0, soft, life: 1.3 + Math.random() * 1.2, age: 0, seed: Math.random() * TAU,
    });
  }
}

export function stepSnap(world, dt) {
  const P = world.snapping;
  const h = P.hero;
  const was = P.t;
  P.t += dt;
  if (!h.dead && world.units.includes(h)) {
    P.at = { x: h.x, y: h.y, r: h.def.radius, big: h.big || 1, facing: h.facing || 1 };
    h.breath += dt;
    h.flash = h.hit = 0;
  } else if (!P.snapped) {
    // (cleared away before he could do it)
    endSnap(world);
    return;
  }
  if (was < GET && P.t >= GET) world.sfx?.('magic', h.x);
  if (!P.snapped && P.t >= SNAP) snapNow(world, P);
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
  if (P.snapped && !P.doomed.length && !P.flakes.length && P.t > SNAP + 2.2) world.snapping = null;
}

export function endSnap(world) {
  const P = world.snapping;
  if (P?.hero) {
    P.hero.held = P.hero.wielder = false;
    P.hero.swept = null;
  }
  for (const { u } of P?.doomed || []) {
    u.held = false;
    u.swept = null;
    u.crumble = 0;
  }
  world.snapping = null;
}

// ---------- the gauntlet: the left hand, seen from the back, so the thumb is to the right. Gold armour in three joints to a
// finger and two to the thumb, a flared guard up the arm, a stone on each knuckle, one on the thumb and the big one in the
// middle of the back of the hand. Drawn from the wrist, fingers upward.
const mix = (a, b, q) => a + (b - a) * q;
// every finger's joints, knuckle to tip: at rest (open), wound up to snap, and snapped
const FINGERS = [
  { w: 3.7, poses: [ // little
    [[-6.6, -13], [-7.5, -17.4], [-8.2, -20.8], [-8.8, -23.8]],
    [[-6.6, -13], [-7.4, -17], [-6.2, -16.4], [-5.4, -13.4]],
    [[-6.6, -13], [-7.4, -17], [-6.2, -16.4], [-5.4, -13.4]] ] },
  { w: 4.2, poses: [ // ring
    [[-2.3, -14.8], [-2.7, -20.2], [-3, -24.4], [-3.2, -28]],
    [[-2.3, -14.8], [-2.8, -19.6], [-1.6, -18.8], [-1, -15.6]],
    [[-2.3, -14.8], [-2.8, -19.6], [-1.6, -18.8], [-1, -15.6]] ] },
  { w: 4.3, poses: [ // index
    [[6.4, -14], [7.1, -19.2], [7.6, -23.4], [8, -26.8]],
    [[6.4, -14], [7.2, -19.2], [7.9, -23.2], [8.8, -26.2]],
    [[6.4, -14], [7.1, -19.2], [7.6, -23.6], [8.1, -27.2]] ] },
  { w: 4.4, poses: [ // middle: the one that snaps, so it lies over the others
    [[2.1, -15.4], [2.2, -21.2], [2.3, -25.8], [2.4, -29.6]],
    [[2.1, -15.4], [4.6, -21], [8.4, -21.8], [11.6, -19.6]],
    [[2.1, -15.4], [4.6, -18.6], [6.8, -14.2], [7.8, -9.6]] ] },
];
const THUMB = { w: 5, poses: [
  [[6.6, -4.6], [11.6, -9.4], [13.8, -16.4]],
  [[6.6, -4.6], [12.6, -11.6], [11.8, -19.4]],
  [[6.6, -4.6], [12.2, -10.6], [15.4, -17.6]] ] };
const GOLD = '#e2a52c';
const BRIGHT = '#ffd873';
const DEEP = '#b07a17';

// `pose` from 0 (open) through 1 (wound up) to 2 (snapped)
function gauntlet(ctx, pose) {
  const a = pose <= 1 ? 0 : 1;
  const q = pose - a;
  const line = 1.3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const joints = (f) => f.poses[a].map(([x, y], i) => [mix(x, f.poses[a + 1][i][0], q), mix(y, f.poses[a + 1][i][1], q)]);
  const stroke = (pts, colour, width) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  const finger = (f) => {
    const pts = joints(f);
    // (thinner toward the tip)
    for (let i = 0; i < pts.length - 1; i++) stroke([pts[i], pts[i + 1]], INK, f.w * (1 - i * 0.09) + line * 2);
    for (let i = 0; i < pts.length - 1; i++) stroke([pts[i], pts[i + 1]], GOLD, f.w * (1 - i * 0.09));
    // where the plates meet, and the light along them
    for (let i = 1; i < pts.length - 1; i++) {
      const dx = pts[i + 1][0] - pts[i - 1][0];
      const dy = pts[i + 1][1] - pts[i - 1][1];
      const l = Math.hypot(dx, dy) || 1;
      const h = (f.w * (1 - i * 0.09)) / 2;
      stroke([[pts[i][0] - (dy / l) * h, pts[i][1] + (dx / l) * h], [pts[i][0] + (dy / l) * h, pts[i][1] - (dx / l) * h]], INK, 0.8);
    }
    stroke(pts.map(([x, y]) => [x - 0.8, y]), BRIGHT, 0.9);
    return pts;
  };
  const plate = (pts, fill, width = line) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  FINGERS.slice(0, 2).forEach(finger);
  finger(FINGERS[2]);
  // the guard over the forearm, flaring toward the elbow, with its ridges and rim
  plate([[-6.8, -1], [6.8, -1], [8.4, 5], [10.8, 17.5], [5, 15.4], [0, 18], [-5, 15.4], [-10.8, 17.5], [-8.4, 5]], DEEP);
  plate([[-4.6, 1.5], [4.6, 1.5], [6, 13.6], [0, 11.6], [-6, 13.6]], GOLD, 0.9);
  stroke([[0, 3], [0, 11]], BRIGHT, 1.1);
  stroke([[-8.2, 7], [-9.6, 15.2]], BRIGHT, 1);
  plate([[-7.6, -2.6], [7.6, -2.6], [7.9, 1.8], [-7.9, 1.8]], GOLD);
  // the back of the hand
  plate([[-6.8, -2], [-8.8, -9], [-8.6, -13], [-5.4, -15.4], [-1.6, -16.8], [2.6, -17.2], [7.2, -15.6], [8.8, -12.6], [8.8, -7], [6.8, -2]], GOLD);
  stroke([[-7, -6], [-7, -11.6], [-4.6, -13]], BRIGHT, 1);
  // the raised lines running up to the knuckles
  for (const [x, y] of [[-6.2, -12.4], [-2.2, -13.8], [2.1, -14.4], [6.2, -13]]) stroke([[x * 0.45, -3.4], [x * 0.75, -9], [x, y]], DEEP, 0.8);
  finger(FINGERS[3]);
  const thumb = finger(THUMB);
  // the stones: power, space, reality, soul along the knuckles, time on the thumb, mind in the middle
  const stone = (x, y, r, colour) => {
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 1.14, 0, 0, TAU);
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.4, r * 0.32, 0, TAU);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  };
  stone(6.2, -13.4, 1.8, PURPLE);
  stone(2.1, -14.8, 1.8, BLUE);
  stone(-2.2, -14.2, 1.75, RED);
  stone(-6.3, -12.6, 1.6, ORANGE);
  stone((thumb[0][0] + thumb[1][0]) / 2 + 0.4, (thumb[0][1] + thumb[1][1]) / 2, 1.55, GREEN);
  plate([[0, -11.8], [3.9, -7.6], [0, -3.4], [-3.9, -7.6]], DEEP, 0.9);
  stone(0, -7.6, 2.5, YELLOW);
}

// where it is just now: dropping to him, on his hand, held up, and at last falling from him. Always the size of him.
function wear(P) {
  const h = P.at;
  const s = Math.max(0.85, Math.min(2.2, h.r / 8)) * 0.36 * h.big;
  const side = h.x - h.facing * (h.r + 4) * h.big;
  const feet = h.y + FEET;
  const low = h.y + 1;
  const t = P.t;
  if (t < GET) {
    const q = (t / GET) ** 2;
    return { x: side, y: mix(-30, low, q), s, turn: (1 - q) * TAU, pose: 0, see: 1 };
  }
  const rise = ease((t - RAISE) / 0.7);
  const at = { x: side, y: mix(low, h.y - h.r * 0.9 * h.big, rise), s, turn: 0, pose: rise, see: 1 };
  if (t >= SNAP) at.pose = 1 + clamp01((t - SNAP) / 0.07);
  const gone = t - SNAP - 1;
  if (gone > 0) {
    const q = clamp01(gone / 0.5);
    at.y = mix(at.y, feet - 2, q * q);
    at.turn = -h.facing * q * 1.6;
    at.see = 1 - clamp01((gone - 0.8) / 0.4);
  }
  return at;
}

// under the fighters: the day going dark
export function drawSnapGround(ctx, world) {
  const P = world.snapping;
  if (!P) return;
  const see = clamp01(P.t / 0.4) * (1 - clamp01((P.t - SNAP - 1.1) / 0.8));
  ctx.fillStyle = `rgba(18, 10, 38, ${0.64 * see})`;
  ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  // (a little light left about the one who has it)
  if (P.at) glow(ctx, P.at.x, P.at.y + FEET, 46 * P.at.big, '255, 214, 120', 0.8 * see, 0.5);
}

export function drawSnap(ctx, world) {
  const P = world.snapping;
  ctx.save();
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
  const G = P.at && wear(P);
  if (G && G.see > 0) {
    ctx.save();
    ctx.globalAlpha = G.see;
    const lit = P.t > RAISE ? 0.7 : 0.45;
    glow(ctx, G.x, G.y - 9 * G.s, 30 * G.s, '255, 210, 80', lit * G.see);
    ctx.translate(G.x, G.y);
    ctx.rotate(G.turn);
    ctx.scale(G.s, G.s);
    gauntlet(ctx, G.pose);
    ctx.restore();
    // the stones flare as it lands on him
    const land = P.t - GET;
    if (land > 0 && land < 0.45) {
      const p = land / 0.45;
      wave(ctx, G.x, G.y - 9 * G.s, 5 + 22 * ease(p), '255, 220, 100', 1 - p, 1, 0.25);
    }
  }
  // the snap itself: a ring from his fingers and one white flash over everything
  const since = P.t - SNAP;
  if (since >= 0 && since < 0.7) {
    const p = since / 0.7;
    if (G) wave(ctx, G.x, G.y - 20 * G.s, 8 + Math.hypot(world.w, world.h) * ease(p), '255, 240, 190', 1 - p, 1, 0.12);
    ctx.fillStyle = `rgba(255, 252, 240, ${0.9 * (1 - clamp01(since / 0.55))})`;
    ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  }
  ctx.restore();
}
