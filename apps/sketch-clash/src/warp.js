// Two of the admin's biggest tricks.
// REWIND: the game remembers the last few seconds, and runs them backwards: the fallen get up and everyone walks back to
// where they were.
// SNAP: half of everyone on the field crumbles to dust, sweeping across from one side to the other.
import { FEET } from './config.js?v=615';
import { TAU, clamp01, ease, frac, hash } from './toon.js?v=615';
import { glow } from './smoke.js?v=615';
import { fxAt } from './events.js?v=615';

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
  u.held = u.lofted = u.buried = u.zombie = u.charred = u.dusting = false;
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
const WAIT = 0.9; // the hush before the first of them goes
const SWEEP = 1.6; // and how long it takes to cross the field
const GRAINS = ['#e9c27a', '#c99a62', '#9a7250', '#fbe3a6', '#6f5c50'];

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
      u.held = u.dusting = true;
      u.swept = 'snap';
      u.moving = false;
      u.kx = u.ky = 0;
      doomed.push({ u, at: WAIT + SWEEP * clamp01(u.x / world.w) + Math.random() * 0.12 });
    }
  }
  if (!doomed.length) return false;
  world.snapping = { t: 0, doomed, dust: [], grains: Math.max(28, Math.min(90, Math.round(3600 / doomed.length))) };
  world.sfx?.('magic', world.w / 2);
  world.onQuake?.();
  return true;
}

function crumble(world, P, u) {
  const rx = u.def.radius * 1.35 * (u.big || 1);
  const ry = u.def.radius * 1.6 * (u.big || 1);
  const n = Math.round(P.grains * Math.max(1, Math.min(3, u.def.radius / 6)));
  const grains = [];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU;
    const r = Math.sqrt(Math.random());
    const dx = Math.cos(a) * r * rx;
    const dy = Math.sin(a) * r * ry;
    grains.push({ x: u.x + dx, y: u.y - 2 + dy, wait: ((dx / rx + 1) / 2) * 0.5 + Math.random() * 0.12, vx: 26 + Math.random() * 70, vy: -8 - Math.random() * 40, c: (Math.random() * GRAINS.length) | 0, size: 2.8 + Math.random() * 3.4, seed: Math.random() * TAU });
  }
  P.dust.push({ grains, age: 0 });
}

export function stepSnap(world, dt) {
  const P = world.snapping;
  P.t += dt;
  for (const d of P.doomed) {
    const u = d.u;
    if (u.dead || P.t < d.at) continue;
    crumble(world, P, u);
    u.dead = true;
    world.anyDead = true;
    // (Revive can still bring them back)
    if (!u.def.becomes && u.species !== 'deckhand' && u.species !== 'magicdouble') {
      (world.fallen || (world.fallen = [])).push({ id: u.id, species: u.species, team: u.team, x: u.x, y: u.y });
    }
    if (Math.random() < 0.25) world.sfx?.('whoosh', u.x);
  }
  P.doomed = P.doomed.filter((d) => !d.u.dead);
  for (const d of P.dust) d.age += dt;
  P.dust = P.dust.filter((d) => d.age < 2.2);
  if (!P.doomed.length && !P.dust.length) world.snapping = null;
}

export function endSnap(world) {
  for (const { u } of world.snapping?.doomed || []) {
    u.held = u.dusting = false;
    u.swept = null;
  }
  world.snapping = null;
}

export function drawSnap(ctx, world) {
  const P = world.snapping;
  const end = WAIT + SWEEP;
  const see = clamp01(P.t / 0.15) * (1 - clamp01((P.t - end - 0.5) / 0.9));
  ctx.save();
  // the light goes out of the day
  ctx.fillStyle = `rgba(30, 10, 66, ${0.52 * see})`;
  ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  // those it has chosen stand in a gold light
  for (const { u } of P.doomed) glow(ctx, u.x, u.y, u.def.radius * 3.2, '255, 190, 80', 0.55 * clamp01(P.t / 0.6));
  // a veil of light crossing the field, taking them as it goes
  const q = (P.t - WAIT) / SWEEP;
  if (q > -0.04 && q < 1.06) {
    const x = q * world.w;
    const g = ctx.createLinearGradient(x - 110, 0, x + 26, 0);
    g.addColorStop(0, 'rgba(255, 190, 80, 0)');
    g.addColorStop(0.82, 'rgba(255, 206, 110, 0.4)');
    g.addColorStop(0.94, 'rgba(255, 246, 214, 0.9)');
    g.addColorStop(1, 'rgba(255, 246, 214, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 110, 0, 136, world.h + 2);
  }
  // the dust, holding their shape for a moment and then blowing away
  const byColour = GRAINS.map(() => []);
  for (const d of P.dust) {
    for (const p of d.grains) {
      const a = Math.max(0, d.age - p.wait);
      const fade = 1 - clamp01((a - 0.75) / 0.9);
      if (fade <= 0.05) continue;
      byColour[p.c].push([p.x + p.vx * a * (0.4 + a) + Math.sin(a * 5 + p.seed) * 7 * a, p.y + p.vy * a + Math.cos(a * 4 + p.seed) * 5 * a, p.size * fade]);
    }
  }
  byColour.forEach((list, c) => {
    ctx.fillStyle = GRAINS[c];
    for (const [x, y, s] of list) ctx.fillRect(x - s / 2, y - s / 2, s, s);
  });
  // the snap itself: a white flash and one ring
  if (P.t < 0.6) {
    const p = P.t / 0.6;
    ctx.fillStyle = `rgba(255, 250, 235, ${0.9 * (1 - p * 1.8)})`;
    if (p < 0.55) ctx.fillRect(0, 0, world.w + 2, world.h + 2);
    ctx.strokeStyle = `rgba(255, 214, 120, ${1 - p})`;
    ctx.lineWidth = 18 * (1 - p) + 1;
    ctx.beginPath();
    ctx.arc(world.w / 2, world.h * 0.5, 30 + Math.hypot(world.w, world.h) * 0.6 * ease(p), 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}
