// Two of the admin's biggest tricks.
// REWIND: the game remembers the last few seconds, and runs them backwards: the fallen get up and everyone walks back to
// where they were.
// SNAP: half of everyone on the field crumbles to dust, sweeping across from one side to the other.
import { FEET } from './config.js?v=617';
import { TAU, clamp01, ease, frac, hash } from './toon.js?v=617';
import { glow } from './smoke.js?v=617';
import { fxAt } from './events.js?v=617';

const PAST = 12; // seconds remembered
const TICK = 0.1; // one look back this often
const OUT = 0.6; // the flash as time starts again
const INK = '#26232c';

const homeSide = (world, u) => (world.mode === 'team' ? u.team : u.def.faction || u.species);

// ================================================================ remembering
function look(world) {
  const units = world.units.filter((u) => !u.dead && !u.def.double);
  return { units, at: units.map((u) => ({ x: u.x, y: u.y, hp: u.hp, facing: u.facing, lamped: u.lamped })) };
}

export function remember(world, dt) {
  const H = world.past || (world.past = { list: [], wait: 0 });
  H.wait -= dt;
  if (H.wait > 0) return;
  H.wait = TICK;
  const now = look(world);
  // (nothing is noted of an empty field, so that after everyone has gone there is still something to go back to)
  if (!now.units.length) return;
  H.list.push(now);
  if (H.list.length > PAST / TICK) H.list.shift();
}

export function forgetTime(world) {
  world.past = null;
  world.warp = null;
  world.snapping = null;
}

// ================================================================ rewind
export function startRewind(world) {
  const list = world.past?.list;
  if (world.warp || !list || list.length < 2) return false;
  const now = look(world);
  if (now.units.length) list.push(now);
  world.warp = { t: 0, list, dur: Math.max(1.8, Math.min(4, list.length * TICK * 0.4)), at: list.length - 1, done: false, alive: new Set(now.units) };
  world.past = null;
  world.clearFlight(); // (whatever was in the air is gone)
  world.sfx?.('whoosh', world.w / 2);
  return true;
}

// whatever they were in the middle of, then or now, is dropped
function settle(world, u) {
  u.target = u.marchTarget = u.form = u.bubble = u.soapShield = u.swept = u.mired = u.sip = u.popT = u.gzPop = null;
  u.bitten = undefined;
  u.held = u.lofted = u.buried = u.zombie = u.charred = false;
  u.crumble = 0;
  u.acid = false;
  u.firing = u.dashing = u.laser = u.charging = u.moving = u.atkHit = false;
  u.burn = u.poison = u.slow = u.dazed = u.stun = u.doze = u.slip = u.disarmed = u.shake = u.pale = u.spirit = u.wardUntil = u.sandT = 0;
  u.kx = u.ky = u.lift = u.roll = u.shrink = u.tilt = u.flash = u.hit = u.lunge = 0;
  u.atk = u.burstLeft = u.throwT = u.castT = u.prone = u.aimT = u.drawT = u.reloadT = u.charge = u.pose = 0;
  u.cdT = 0.6;
  if (u.perch?.p?.dead) u.perch = null;
  const side = homeSide(world, u);
  if (!world.grids.has(side)) world.grids.set(side, world.makeCells());
  u.side = side;
}

// put the field as it was `pos` looks in
function wind(world, W, pos, dt) {
  const i = Math.max(0, Math.min(W.list.length - 1, Math.floor(pos)));
  const then = W.list[i];
  const next = W.list[Math.min(W.list.length - 1, i + 1)];
  if (!next.where) next.where = new Map(next.units.map((u, k) => [u, next.at[k]]));
  const f = clamp01(pos - i);
  W.at = pos;
  world.units = then.units.slice();
  then.units.forEach((u, k) => {
    const a = then.at[k];
    const b = next.where.get(u) || a;
    u.dead = false;
    u.x = a.x + (b.x - a.x) * f;
    u.y = a.y + (b.y - a.y) * f;
    u.hp = a.hp;
    u.facing = a.facing;
    u.lamped = a.lamped;
    u.moving = Math.hypot(b.x - a.x, b.y - a.y) > 0.6;
    u.anim += dt * (u.moving ? 9 : 1);
    u.breath += dt;
    u.kx = u.ky = u.lift = u.roll = u.shrink = 0;
    u.held = u.zombie = false;
    u.bitten = undefined;
    u.swept = null;
  });
}

function arrive(world, W) {
  wind(world, W, 0, 0);
  W.done = true;
  let shown = 0;
  for (const u of world.units) {
    settle(world, u);
    u.moving = false;
    // (those who were gone a moment ago come back in a flash of light)
    if (!W.alive.has(u) && world.admin && shown++ < 60) fxAt(world.admin, 'revive', u.x, u.y + FEET);
  }
  const back = new Set(world.units.map((u) => u.id));
  world.fallen = (world.fallen || []).filter((f) => !back.has(f.id));
  world.anyDead = false;
  world.rebuild();
  world.sfx?.('pop', world.w / 2);
}

export function stepRewind(world, dt) {
  const W = world.warp;
  W.t += dt;
  if (W.done) {
    if (W.t > W.dur + OUT) world.warp = null;
    return false; // (time runs again while the flash fades)
  }
  if (W.t >= W.dur) {
    arrive(world, W);
    return false;
  }
  const q = W.t / W.dur;
  wind(world, W, (1 - q * q * (3 - 2 * q)) * (W.list.length - 1), dt);
  world.rebuild();
  return true;
}

// called off part-way: it jumps to the far end
export function endRewind(world) {
  if (world.warp && !world.warp.done) arrive(world, world.warp);
  world.warp = null;
}

function outlined(ctx, width, colour, path) {
  ctx.beginPath();
  path();
  ctx.lineWidth = width + 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = width;
  ctx.strokeStyle = colour;
  ctx.stroke();
}

export function drawRewind(ctx, world) {
  const W = world.warp;
  const see = clamp01(W.t / 0.25) * (1 - clamp01((W.t - W.dur) / OUT));
  const cx = world.w / 2;
  const cy = world.h * 0.44;
  const big = Math.hypot(world.w, world.h);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.fillStyle = `rgba(52, 78, 196, ${0.26 * see})`;
  ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  // rings drawing in: time falling back into the middle
  for (let i = 0; i < 4; i++) {
    const p = frac(W.t * 0.85 + i / 4);
    ctx.strokeStyle = `rgba(176, 222, 255, ${0.6 * p * see})`;
    ctx.lineWidth = 2 + 5 * p;
    ctx.beginPath();
    ctx.arc(cx, cy, (1 - p) * big * 0.6, 0, TAU);
    ctx.stroke();
  }
  // each one trails where it has just come from
  if (!W.done) {
    for (const j of [3, 6, 9]) {
      const later = W.list[Math.min(W.list.length - 1, Math.floor(W.at) + j)];
      if (!later.where) later.where = new Map(later.units.map((u, k) => [u, later.at[k]]));
      ctx.fillStyle = `rgba(140, 224, 255, ${(0.62 - j * 0.05) * see})`;
      ctx.beginPath();
      for (const u of world.units) {
        const was = later.where.get(u);
        if (!was || Math.hypot(was.x - u.x, was.y - u.y) < 2) continue;
        const r = 6.5 - j * 0.45;
        ctx.moveTo(was.x + r, was.y);
        ctx.arc(was.x, was.y, r, 0, TAU);
      }
      ctx.fill();
    }
  }
  // a great clock, its hands flying backwards
  const R = Math.min(world.w, world.h) * 0.2 * (0.7 + 0.3 * ease(W.t / 0.35));
  ctx.globalAlpha = 0.85 * see;
  glow(ctx, cx, cy, R * 1.9, '120, 170, 255', 0.5);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.fill();
  outlined(ctx, 6, '#ffffff', () => ctx.arc(cx, cy, R, 0, TAU));
  outlined(ctx, 3.5, '#ffffff', () => {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const inner = i % 3 ? 0.84 : 0.74;
      ctx.moveTo(cx + Math.cos(a) * R * inner, cy + Math.sin(a) * R * inner);
      ctx.lineTo(cx + Math.cos(a) * R * 0.9, cy + Math.sin(a) * R * 0.9);
    }
  });
  for (const [speed, long, width] of [[-1.3, 0.46, 8], [-11, 0.7, 5]]) {
    const a = W.t * speed - Math.PI / 2;
    outlined(ctx, width, '#ffffff', () => {
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * R * long, cy + Math.sin(a) * R * long);
    });
  }
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, TAU);
  ctx.fillStyle = '#ffc62e';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // and the sign for it under the clock
  const s = R * 0.19;
  const y = cy + R + s * 1.6;
  for (const x of [cx - s * 0.9, cx + s * 0.9]) {
    ctx.beginPath();
    ctx.moveTo(x - s * 0.8, y);
    ctx.lineTo(x + s * 0.7, y - s);
    ctx.lineTo(x + s * 0.7, y + s);
    ctx.closePath();
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // and time starts again with a flash
  if (W.done) {
    const p = clamp01((W.t - W.dur) / OUT);
    ctx.fillStyle = `rgba(255, 255, 255, ${0.6 * (1 - p * 3)})`;
    if (p < 0.33) ctx.fillRect(0, 0, world.w + 2, world.h + 2);
    ctx.strokeStyle = `rgba(255, 255, 255, ${1 - p})`;
    ctx.lineWidth = 16 * (1 - p);
    ctx.beginPath();
    ctx.arc(cx, cy, 20 + big * 0.6 * ease(p), 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

// ================================================================ the snap
// Those it takes come apart where they stand: the edge of them breaks up into grey ash, eating across the body, and the
// grit and the dust of it drift up and away.
const CRUMBLE = 1.25; // seconds from the first flake to nothing left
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
      doomed.push({ u, at: 0.7 + Math.random() * 1.9, p: 0, owed: 0 }); // (they go one by one, in no order)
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
  if (!P.doomed.length && !P.flakes.length && P.t > 1) world.snapping = null;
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
  // the colour drains out of the day a little while it happens
  const see = clamp01(P.t / 0.3) * (P.doomed.length ? 1 : 0.6);
  ctx.fillStyle = `rgba(48, 46, 52, ${0.16 * see})`;
  ctx.fillRect(0, 0, world.w + 2, world.h + 2);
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
  if (P.t < 0.45) {
    ctx.fillStyle = `rgba(255, 252, 244, ${0.85 * (1 - P.t / 0.45)})`;
    ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  }
  ctx.restore();
}
