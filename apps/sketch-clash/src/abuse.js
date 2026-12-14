// The admin's wildest doings: a black hole, lava from the ground, a zombie outbreak, a tidal wave, gravity switched off,
// fireworks, and the show that runs the lot. What is going on is kept on world.admin.abuse; all of it is soft light and
// smoke, and every shape is worked out from its age.
import { FEET } from './config.js?v=610';
import { igniteTree } from './fire.js?v=610';
import { TAU, clamp01, ease, frac, hash } from './toon.js?v=610';
import { puff, glow, wave, spark } from './smoke.js?v=610';

const fresh = () => ({ hole: null, lava: null, plague: null, jets: null, sea: null, float: null, works: [], show: null, t: 0 });
const of = (A) => A.abuse || (A.abuse = fresh());

const free = (o) => !o.dead && !o.buried && !o.lamped && o.popT == null && !o.soapShield && !o.held && !o.bubble && !o.lofted && !o.isSafe && !o.isLamp && !(o.perch && o.perch.state !== 'walk');
const huge = (o) => o.boss || o.def.noKnock || o.def.hp > 1200;
const mine = (o) => !o.dead && o.swept === 'abuse';
const sound = (world, name, x) => world.sfx && world.sfx(name, x);

function take(world, o) {
  if (world.forget) world.forget(o);
  o.held = true;
  o.swept = 'abuse';
  o.mired = null;
  o.kx = o.ky = 0;
}
function letGo(o) {
  o.held = false;
  o.swept = null;
  o.lift = 0;
  o.roll = 0;
  o.shrink = undefined;
}
// sent flying; admin.js brings them down again
function fling(A, o, vx, vy, z, vz) {
  o.swept = 'hand';
  o.shrink = undefined;
  A.thrown.push({ u: o, vx, vy, z, vz });
}

// somewhere there are people, or else anywhere sensible
function crowd(world, near = 90) {
  const up = world.units.filter((o) => free(o));
  if (!up.length) return { x: world.w * (0.2 + Math.random() * 0.6), y: world.h * (0.4 + Math.random() * 0.35) };
  let best = up[0];
  let most = 0;
  for (let i = 0; i < 8; i++) {
    const o = up[(Math.random() * up.length) | 0];
    const n = up.filter((p) => Math.hypot(p.x - o.x, p.y - o.y) < near).length;
    if (n > most) {
      most = n;
      best = o;
    }
  }
  return { x: best.x, y: best.y };
}

// ================================================================ the black hole
const HOLE = 7.5; // seconds until it collapses
const core = (world) => Math.max(42, Math.min(92, Math.min(world.w, world.h) * 0.1));

export function blackHole(world, A) {
  const S = of(A);
  if (S.hole) return false;
  S.hole = { t: 0, x: world.w / 2, y: world.h * 0.52, held: [], burst: false, tick: 0 };
  sound(world, 'summon', world.w / 2);
  return true;
}

function stepHole(world, A, S, dt) {
  const h = S.hole;
  h.t += dt;
  const R = core(world);
  if (!h.burst && h.t >= HOLE) {
    // it goes off, and everything it had is flung out again
    h.burst = true;
    for (const c of h.held) {
      const o = c.o;
      if (!mine(o)) continue;
      const a = Math.random() * TAU;
      const speed = 260 + Math.random() * 300;
      fling(A, o, Math.cos(a) * speed, Math.sin(a) * speed * 0.6, 20, 120 + Math.random() * 170);
      world.hurt(o, 110, o.x, o.y, 'magic');
    }
    h.held = [];
    sound(world, 'nuke', h.x);
    if (world.onQuake) world.onQuake();
  }
  if (h.burst) {
    if (h.t > HOLE + 1.6) S.hole = null;
    return;
  }
  h.tick -= dt;
  const bite = h.tick <= 0;
  if (bite) {
    h.tick = 0.5;
    sound(world, 'whoosh', h.x);
    world.hitProps(h.x, h.y, R * 1.6, 60);
  }
  const strength = ease(h.t / 3.5);
  for (const o of [...world.units]) {
    if (o.dead) continue;
    const dx = h.x - o.x;
    const dy = h.y - o.y;
    const far = Math.hypot(dx, dy) || 1;
    if (huge(o)) {
      if (bite && far < R * 3 && !o.held) world.hurt(o, 40, o.x, o.y, 'magic');
      continue;
    }
    if (!free(o)) continue;
    if (far < R * 2.8 && h.held.length < 70) {
      take(world, o);
      h.held.push({ o, r: far, a: Math.atan2(dy / -0.55, -dx) });
    } else {
      const step = Math.min(far, (50 + 330 * strength) * dt);
      o.x += (dx / far) * step;
      o.y += (dy / far) * step;
    }
  }
  h.held = h.held.filter((c) => {
    const o = c.o;
    if (!mine(o)) return false;
    c.r = Math.max(R * 0.2, c.r - c.r * 0.42 * dt);
    c.a += (1.8 + 190 / (c.r + 34)) * dt;
    o.x = Math.max(8, Math.min(world.w - 8, h.x + Math.cos(c.a) * c.r));
    o.y = Math.max(14, Math.min(world.h - 10, h.y + Math.sin(c.a) * c.r * 0.55));
    o.lift = 6 + 16 * clamp01(1 - c.r / (R * 2.8));
    o.roll = (o.roll || 0) + 7 * dt;
    o.shrink = Math.max(0.22, Math.min(1, c.r / (R * 2.2)));
    if (bite) world.hurt(o, 11, o.x, o.y, 'magic');
    return !o.dead;
  });
}

function drawHole(ctx, world, h) {
  const R0 = core(world);
  const { x, t } = h;
  const y = h.y - FEET;
  const end = clamp01((t - (HOLE - 0.9)) / 0.9); // drawing itself in before it bursts
  if (!h.burst) {
    const grown = ease(t / 1.1);
    const R = R0 * grown * (1 - 0.82 * end * end);
    // the world dimming round it
    const dim = ctx.createRadialGradient(x, y, R0 * 1.5, x, y, Math.hypot(world.w, world.h) * 0.62);
    dim.addColorStop(0, `rgba(20, 6, 40, ${0.12 * grown})`);
    dim.addColorStop(1, `rgba(12, 4, 30, ${0.6 * grown})`);
    ctx.fillStyle = dim;
    ctx.fillRect(0, 0, world.w + 2, world.h + 2);
    glow(ctx, x, y, R0 * 4.6 * grown, '132, 66, 230', 0.55);
    // everything going in: streaks winding down to it
    for (let i = 0; i < 54; i++) {
      const p = frac(hash(i) + t * (0.34 + 0.3 * hash(i + 1)));
      const far = R0 * (1 + 6.5 * (1 - p) ** 1.5);
      const a = hash(i + 2) * TAU + p * 3.6 + t * 0.5;
      const back = a - 0.22;
      const out = far * 1.14;
      spark(ctx, x + Math.cos(back) * out, y + Math.sin(back) * out * 0.62, x + Math.cos(a) * far, y + Math.sin(a) * far * 0.62, 1.6, i % 3 ? '196, 150, 255' : '255, 200, 130', p * grown);
    }
    // the disc of fire about it, far side first
    const disc = [];
    for (let i = 0; i < 110; i++) {
      const q = hash(i + 10);
      const far = R * (1.15 + 2.1 * q);
      const a = i * 2.39996 + t * (5.2 - 3.4 * q);
      disc.push({ i, q, deep: Math.sin(a), x: x + Math.cos(a) * far, y: y + Math.sin(a) * far * 0.3 + Math.cos(a) * far * 0.07, r: R * (0.46 - 0.16 * q) + 3 });
    }
    disc.sort((a, b) => a.deep - b.deep);
    const dust = (p) => puff(ctx, p.q < 0.14 ? 'cream' : p.q < 0.3 ? 'gold' : p.q < 0.52 ? 'orange' : p.q < 0.78 ? 'violet' : 'gloom', p.i, p.x, p.y, p.r, 0.85 * grown, p.i + t * 3);
    disc.filter((p) => p.deep < 0).forEach(dust);
    // the hole itself: nothing at all, with a ring of light held round it
    glow(ctx, x, y, R * 2.1, '255, 170, 90', 0.85);
    const black = ctx.createRadialGradient(x, y, 0, x, y, R * 1.34);
    black.addColorStop(0, 'rgba(3, 0, 8, 1)');
    black.addColorStop(0.68, 'rgba(3, 0, 8, 1)');
    black.addColorStop(0.75, 'rgba(255, 238, 200, 0.95)');
    black.addColorStop(0.84, 'rgba(255, 150, 60, 0.7)');
    black.addColorStop(1, 'rgba(140, 60, 230, 0)');
    ctx.fillStyle = black;
    ctx.beginPath();
    ctx.arc(x, y, R * 1.34, 0, TAU);
    ctx.fill();
    disc.filter((p) => p.deep >= 0).forEach(dust);
    if (end > 0) {
      wave(ctx, x, y, R0 * 6 * (1 - end), '186, 140, 255', end, 0.66, 0.4);
      glow(ctx, x, y, R0 * (0.3 + end * end), '255, 255, 255', end);
    }
    return;
  }
  const e = t - HOLE;
  const big = Math.hypot(world.w, world.h);
  glow(ctx, x, y, R0 * (2 + 9 * ease(e / 0.4)), '190, 130, 255', clamp01(1 - e / 0.9));
  glow(ctx, x, y, R0 * (1 + 5 * ease(e / 0.3)), '255, 255, 255', clamp01(1 - e / 0.55));
  for (let k = 0; k < 3; k++) {
    const p = (e - k * 0.14) / 1.1;
    if (p > 0 && p < 1) wave(ctx, x, y, 20 + big * 0.7 * ease(p), k === 1 ? '255, 170, 90' : '170, 120, 255', 1 - p, 0.6, 0.3);
  }
  for (let i = 0; i < 70; i++) {
    const a = hash(i + 40) * TAU;
    const far = R0 * (1 + 11 * hash(i + 41)) * ease(e / 0.9);
    spark(ctx, x + Math.cos(a) * far * 0.82, y + Math.sin(a) * far * 0.55, x + Math.cos(a) * far, y + Math.sin(a) * far * 0.67, 2.4, i % 2 ? '255, 196, 110' : '190, 150, 255', clamp01(1 - e / 1.4));
  }
}

// ================================================================ lava bursting up out of the ground
const WARN = 0.75; // the ground glows this long before it goes
const BLAST = 1.15;
const SPOUTS = 14;
const lavaSize = (world) => Math.max(0.62, Math.min(1.2, Math.min(world.w, world.h) / 700));
const reach = (world, p) => 80 * lavaSize(world) * p.big;

export function eruption(world, A) {
  const S = of(A);
  if (S.lava) return false;
  const spouts = [];
  for (let i = 0; i < SPOUTS; i++) spouts.push({ t: -i * 0.38, i, x: 0, y: 0, big: 1, aimed: false, gone: false, seed: 1 + Math.random() * 100 });
  // and to finish, an enormous one in the middle
  spouts.push({ t: -SPOUTS * 0.38 - 0.8, i: SPOUTS, x: 0, y: 0, big: 2.1, aimed: false, gone: false, seed: 1 + Math.random() * 100 });
  S.lava = { t: 0, heat: 0, spouts };
  sound(world, 'summon', world.w / 2);
  return true;
}

function blow(world, A, p) {
  p.gone = true;
  const R = reach(world, p);
  sound(world, p.big > 1 ? 'nuke' : 'boom', p.x);
  sound(world, 'flame', p.x);
  if (world.onQuake) world.onQuake(p.big <= 1);
  world.hitProps(p.x, p.y, R, 60 * p.big);
  for (const q of world.props) if (q.type === 'tree' && Math.hypot(q.x - p.x, q.y - p.y) < R * 1.2) igniteTree(world, q, null);
  for (const o of [...world.units]) {
    if (o.dead) continue;
    const far = Math.hypot(o.x - p.x, (o.y - p.y) / 0.65);
    if (far > R + o.def.radius) continue;
    if (huge(o)) {
      if (!o.held) world.hurt(o, 60 * p.big, o.x, o.y, 'fire');
      o.burn = Math.max(o.burn || 0, 3);
      continue;
    }
    if (!free(o)) continue;
    const a = far > 4 ? Math.atan2(o.y - p.y, o.x - p.x) : Math.random() * TAU;
    const speed = 50 + Math.random() * 120;
    take(world, o);
    fling(A, o, Math.cos(a) * speed, Math.sin(a) * speed * 0.6, 10, (210 + Math.random() * 130) * Math.sqrt(p.big));
    o.burn = Math.max(o.burn || 0, 3);
    world.hurt(o, 55 * p.big, o.x, o.y, 'fire');
  }
}

function stepLava(world, A, S, dt) {
  const L = S.lava;
  L.t += dt;
  for (const p of L.spouts) {
    p.t += dt;
    if (p.t < 0) continue;
    if (!p.aimed) {
      p.aimed = true;
      // every other one under a crowd, the rest wherever they please
      const at = p.big > 1 ? { x: world.w / 2, y: world.h * 0.55 } : p.i % 2 ? crowd(world, 80) : { x: world.w * (0.1 + Math.random() * 0.8), y: world.h * (0.36 + Math.random() * 0.46) };
      p.x = Math.max(20, Math.min(world.w - 20, at.x + (Math.random() - 0.5) * 30));
      p.y = Math.max(30, Math.min(world.h - 20, at.y + (Math.random() - 0.5) * 20));
    }
    if (!p.gone && p.t >= WARN) blow(world, A, p);
  }
  L.spouts = L.spouts.filter((p) => p.t < WARN + BLAST + 1.1);
  L.heat += ((L.spouts.length ? 1 : 0) - L.heat) * Math.min(1, dt * 2);
  if (!L.spouts.length) S.lava = null;
}

function drawLavaGround(ctx, world, L) {
  for (const p of L.spouts) {
    if (p.t < 0 || !p.aimed) continue;
    const R = reach(world, p);
    const y = p.y + FEET;
    if (!p.gone) {
      // the ground coming up red hot, and a ring closing on the spot
      const q = p.t / WARN;
      glow(ctx, p.x, y, R * (0.5 + 0.8 * q), '255, 70, 10', 0.35 + 0.6 * q, 0.45);
      glow(ctx, p.x, y, R * 0.55 * q, '255, 220, 90', q, 0.45);
      wave(ctx, p.x, y, R * (2 - q), '255, 120, 30', q, 0.45, 0.3);
      for (let i = 0; i < 9; i++) {
        const k = frac(p.t * 2.4 + i / 9);
        glow(ctx, p.x + (hash(p.seed + i) - 0.5) * R * 1.3, y + (hash(p.seed + i + 20) - 0.5) * R * 0.45 - 10 * k, 7 * Math.sin(Math.PI * k) * q, '255, 200, 80', 1);
      }
      continue;
    }
    const left = 1 - clamp01((p.t - WARN) / (BLAST + 1.1));
    glow(ctx, p.x, y, R * 1.35, '255, 80, 10', 0.85 * left, 0.45);
    glow(ctx, p.x, y, R * 0.6, '255, 215, 80', left, 0.45);
  }
}

function drawLava(ctx, world, L) {
  ctx.fillStyle = `rgba(120, 30, 0, ${0.2 * L.heat})`;
  ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  const f = lavaSize(world);
  for (const p of L.spouts) {
    const a = p.t - WARN;
    if (!p.gone || a < 0) continue;
    const R = reach(world, p);
    const base = p.y + FEET;
    const up = ease(a / 0.16) * (1 - ease((a - BLAST * 0.62) / (BLAST * 0.38)));
    const H = 250 * f * p.big ** 0.8 * up;
    const flash = clamp01(1 - a / 0.3);
    if (flash > 0) glow(ctx, p.x, base - 20, R * 2.6, '255, 200, 90', 0.9 * flash);
    if (a < 0.7) wave(ctx, p.x, base, R * (0.3 + 2.4 * ease(a / 0.7)), '255, 150, 50', 1 - a / 0.7, 0.45, 0.25);
    // smoke rolling off the top of it
    const fume = clamp01((a - 0.2) * 2) * (1 - clamp01((a - BLAST) / 1.1));
    for (let i = 0; i < 9 && fume > 0; i++) {
      const k = frac(i / 9 + a * 0.55);
      puff(ctx, i % 2 ? 'smoke' : 'ash', i, p.x + (hash(p.seed + i + 4) - 0.5) * R * 1.4 * (0.4 + k), base - (170 * p.big ** 0.8 + 150 * k) * f, R * (0.28 + 0.34 * k), 0.75 * fume * (1 - k), i + a);
    }
    if (H > 4) {
      glow(ctx, p.x, base - H * 0.45, R * 1.25, '255, 90, 10', 0.9, (H * 0.66) / (R * 1.25));
      for (let i = 0; i < 34; i++) {
        const k = frac(i / 34 + a * 2.3 + hash(p.seed + i) * 0.04);
        const wide = R * (0.46 - 0.14 * k + 0.26 * clamp01((k - 0.75) * 4));
        const tone = k < 0.22 ? 'cream' : k < 0.48 ? 'gold' : k < 0.76 ? 'orange' : 'red';
        puff(ctx, tone, i, p.x + Math.sin(k * 8 - a * 14 + i) * wide * 0.42 + (hash(p.seed + i + 1) - 0.5) * wide, base - H * k, wide * (0.75 + 0.4 * hash(i)), 0.95, i + a * 4);
      }
      glow(ctx, p.x, base - H * 0.3, R * 0.32, '255, 250, 220', 0.95, (H * 0.4) / (R * 0.32));
    }
    // molten rock thrown out of it
    for (let i = 0; i < 16; i++) {
      const vx = (hash(p.seed + i + 8) - 0.5) * R * 4.6;
      const vy = (250 + 330 * hash(p.seed + i + 9)) * f * Math.sqrt(p.big);
      const at = (t) => [p.x + vx * t, base - (vy * t - 470 * f * t * t)];
      const [x, y] = at(a);
      if (y > base + 6) continue;
      const [bx, by] = at(Math.max(0, a - 0.07));
      spark(ctx, bx, by, x, y, 3.4 * f * p.big ** 0.4, '255, 140, 30', 1);
      glow(ctx, x, y, (11 + 6 * hash(i)) * f * p.big ** 0.4, '255, 120, 20', 1);
      glow(ctx, x, y, 4 * f, '255, 240, 180', 1);
    }
  }
}

// ================================================================ the zombie outbreak
// A few become zombies, and from then on it only spreads by their bites. They look like themselves, but each wears a
// zombie badge over its head, and all it does is go after the others and bite. Then a golden light cures them.
const BEGIN = 1.2; // the fog gathers, and the first of them turn
const OUTBREAK = 20; // then the cure comes down
const CURE = 1.4;
const HEALTHY = 0.3; // this much of the field is never taken, so there is always a fight
const TURNING = 0.9; // from the bite to getting up a zombie
const BITE = { speed: 40, reach: 11, damage: 6, lunge: 0.25 };
const catches = (o) => !o.zombie && o.bitten === undefined && free(o) && !huge(o) && !o.sip && !o.lift && !o.def.creature && !o.def.prop && o.species !== 'magicdouble';

export function outbreak(world, A) {
  const S = of(A);
  if (S.plague) return false;
  S.plague = { t: 0, turns: [] };
  sound(world, 'summon', world.w / 2);
  return true;
}

function side(world, u, to) {
  if (u.side === to) return;
  if (!world.grids.has(to)) world.grids.set(to, world.makeCells());
  u.side = to;
  u.target = null;
}

// whatever they were in the middle of is dropped
function still(o) {
  o.target = null;
  o.firing = o.dashing = o.laser = o.charging = o.moving = o.atkHit = false;
  o.atk = o.burstLeft = o.throwT = o.castT = o.prone = o.aimT = o.drawT = o.reloadT = o.charge = o.pose = o.stun = 0;
  o.cdT = 0.6;
  o.lunge = 0;
  o.form = null;
}

function turnOne(world, P, o) {
  o.bitten = undefined;
  o.zombie = true;
  o.hp = o.def.hp;
  still(o);
  side(world, o, 'plague');
  P.turns.push({ x: o.x, y: o.y, age: 0, cured: false });
  sound(world, 'bite', o.x);
}

function cureOne(world, o) {
  o.bitten = undefined;
  if (!o.zombie) return;
  o.zombie = false;
  still(o);
  side(world, o, world.mode === 'team' ? o.team : o.def.faction || o.species);
}

// what a zombie does in place of its own fighting: makes for the nearest of the others and bites
export function stepZombie(world, u, dt) {
  u.cdT -= dt;
  u.retargetT -= dt;
  u.lunge = Math.max(0, u.lunge - dt);
  u.pose = Math.max(0, u.pose - dt * 5); // (weapons down)
  u.moving = false;
  let v = u.target;
  if (!v || v.dead || v.zombie || v.bitten !== undefined || u.retargetT <= 0) {
    u.retargetT = 0.3;
    v = null;
    let near = Infinity;
    for (const o of world.units) {
      if (o.dead || o.zombie || o.bitten !== undefined || o.buried || o.isSafe || o.isLamp) continue;
      // (one that can't be turned is only gone for when there is nobody else)
      const d = Math.hypot(o.x - u.x, o.y - u.y) + (catches(o) ? 0 : 5000);
      if (d < near) {
        near = d;
        v = o;
      }
    }
    u.target = v;
  }
  if (!v) return;
  const dx = v.x - u.x;
  const dy = v.y - u.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
  const reach = BITE.reach + v.def.radius * 0.5 + u.def.radius * 0.5;
  if (dist > reach * 0.85) {
    const step = BITE.speed * u.speedMul * dt;
    u.x += (dx / dist) * step;
    u.y += (dy / dist) * step;
    u.moving = true;
    u.anim += dt * 6;
  }
  if (dist <= reach && u.cdT <= 0) {
    u.cdT = 0.8 + Math.random() * 0.3;
    u.lunge = BITE.lunge;
    if (!zombieBite(world, v)) world.hurt(v, BITE.damage, v.x, v.y, undefined, u);
  }
}

// a zombie's teeth have found someone: true if it was the plague they got, and not a wound
export function zombieBite(world, o) {
  const P = world.admin?.abuse?.plague;
  if (!P || P.t >= OUTBREAK) return false;
  if (o.bitten !== undefined || o.wardUntil > world.clock) return true;
  const A = world.admin;
  if (!catches(o) || A.all.god || (o.team && A[o.team].god)) return false;
  const living = world.units.filter((u) => !u.dead);
  if (living.filter((u) => u.zombie || u.bitten !== undefined).length >= Math.floor(living.length * (1 - HEALTHY))) return false;
  o.bitten = TURNING;
  o.hit = 0.2;
  sound(world, 'bite', o.x);
  return true;
}

function stepPlague(world, A, S, dt) {
  const P = S.plague;
  const was = P.t;
  P.t += dt;
  for (const k of P.turns) k.age += dt;
  P.turns = P.turns.filter((k) => k.age < 0.7);
  if (P.t >= OUTBREAK) {
    if (was < OUTBREAK) {
      for (const o of world.units) o.bitten = undefined;
      sound(world, 'magic', world.w / 2);
    }
    const line = ((P.t - OUTBREAK) / CURE) * (world.h + 60);
    for (const o of world.units) {
      if (o.dead || !o.zombie || (o.y > line && P.t < OUTBREAK + CURE)) continue;
      cureOne(world, o);
      P.turns.push({ x: o.x, y: o.y, age: 0, cured: true });
    }
    if (P.t > OUTBREAK + CURE + 0.6) S.plague = null;
    return;
  }
  const living = world.units.filter((o) => !o.dead);
  for (const o of living) {
    // (the dead are hard to put down: they knit back together)
    if (o.zombie) o.hp = Math.min(o.def.hp, o.hp + o.def.hp * 0.12 * dt);
    else if (o.bitten !== undefined && (o.bitten -= dt) <= 0) turnOne(world, P, o);
  }
  if (P.t < BEGIN) return;
  // the first to turn, well apart from one another (and again if they have all been put down)
  if (was < BEGIN || !living.some((o) => o.zombie || o.bitten !== undefined)) {
    const first = [];
    const can = living.filter(catches);
    const want = Math.min(can.length, Math.max(1, Math.round(living.length * 0.1)));
    while (living.length > 1 && first.length < want) {
      let best = null;
      let far = -1;
      for (const o of can) {
        if (first.includes(o)) continue;
        const d = first.length ? Math.min(...first.map((p) => Math.hypot(p.x - o.x, p.y - o.y))) : Math.random();
        if (d > far) {
          far = d;
          best = o;
        }
      }
      first.push(best);
    }
    for (const o of first) turnOne(world, P, o);
  }
}

const gloomOf = (P) => clamp01(P.t / BEGIN) * (1 - clamp01((P.t - OUTBREAK) / CURE));

function drawPlagueGround(ctx, world, P) {
  const gloom = gloomOf(P);
  // fog crawling along the ground, under everyone's feet
  for (let i = 0; i < 26; i++) {
    const x = frac(hash(i) + P.t * (0.018 + 0.022 * hash(i + 1)) * (i % 2 ? 1 : -1)) * (world.w + 260) - 130;
    const y = world.h * (0.12 + 0.86 * hash(i + 2));
    puff(ctx, i % 3 ? 'rot' : 'bile', i, x, y, 34 + 40 * hash(i + 3), 0.2 * gloom, i + P.t * 0.12);
  }
  for (const o of world.units) {
    if (o.dead || !o.zombie) continue;
    const y = o.y + FEET;
    glow(ctx, o.x, y, 28, '110, 230, 40', 0.9, 0.42);
    wave(ctx, o.x, y, 17, '90, 200, 30', 0.9, 0.42, 0.2);
  }
}

// the mark over an infected head: a green zombie face on a pin. While the bite is still taking, the pin fills up green
function badge(ctx, x, y, full) {
  const r = 9;
  const pin = () => {
    ctx.beginPath();
    ctx.arc(x, y, r, Math.PI * 0.68, Math.PI * 2.32);
    ctx.lineTo(x, y + r + 6);
    ctx.closePath();
  };
  ctx.lineJoin = 'round';
  pin();
  ctx.fillStyle = full < 1 ? '#ffffff' : '#8edb35';
  ctx.fill();
  if (full < 1) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#8edb35';
    ctx.fillRect(x - r - 1, y + r + 6 - (2 * r + 6) * full, 2 * r + 2, (2 * r + 6) * full);
    ctx.restore();
    pin();
  }
  ctx.strokeStyle = '#26232c';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (full < 1) return;
  // one eye wide, one crossed out, and a stitched mouth
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x - 3.4, y - 1.6, 2.7, 0, TAU);
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#26232c';
  ctx.beginPath();
  ctx.arc(x - 3.2, y - 1.4, 1.1, 0, TAU);
  ctx.fill();
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const [a, b] of [[-1, -1], [1, -1]]) {
    ctx.moveTo(x + 3.4 + a * 2, y - 1.6 + b * 2);
    ctx.lineTo(x + 3.4 - a * 2, y - 1.6 - b * 2);
  }
  ctx.moveTo(x - 4.5, y + 4);
  ctx.lineTo(x + 4.5, y + 4);
  for (const d of [-2.5, 0, 2.5]) {
    ctx.moveTo(x + d, y + 2.6);
    ctx.lineTo(x + d, y + 5.4);
  }
  ctx.stroke();
}

function drawPlague(ctx, world, P) {
  const gloom = gloomOf(P);
  // a sick green dusk round the edges only, so that who is which stays easy to see
  const rim = ctx.createRadialGradient(world.w / 2, world.h / 2, Math.min(world.w, world.h) * 0.42, world.w / 2, world.h / 2, Math.hypot(world.w, world.h) * 0.58);
  rim.addColorStop(0, 'rgba(16, 40, 8, 0)');
  rim.addColorStop(1, `rgba(16, 40, 8, ${0.6 * gloom})`);
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  // a burst as each one turns, and a golden one as each is cured
  for (const k of P.turns) {
    const q = k.age / 0.7;
    const rgb = k.cured ? '255, 224, 110' : '130, 240, 50';
    wave(ctx, k.x, k.y + FEET, 12 + 42 * ease(q), rgb, 1 - q, 0.45, 0.35);
    glow(ctx, k.x, k.y - 8, 34, rgb, 0.9 * (1 - q * 2.2));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      puff(ctx, k.cured ? 'cream' : 'rot', i, k.x + Math.cos(a) * 26 * ease(q), k.y - 8 + Math.sin(a) * 15 * ease(q) - 12 * q, 7 * (1 - q) + 2, 1 - q, i + q * 3);
    }
  }
  for (const o of world.units) {
    if (o.dead || !(o.zombie || o.bitten !== undefined)) continue;
    const high = 29 * (o.def.scale || 1) + Math.sin(P.t * 3 + o.id) * 1.5;
    badge(ctx, o.x, o.y - high, o.zombie ? 1 : clamp01(1 - o.bitten / TURNING));
  }
  // the cure: a curtain of gold light coming down the field
  if (P.t > OUTBREAK && P.t < OUTBREAK + CURE) {
    const line = ((P.t - OUTBREAK) / CURE) * (world.h + 60);
    const g = ctx.createLinearGradient(0, line - 150, 0, line + 14);
    g.addColorStop(0, 'rgba(255, 214, 90, 0)');
    g.addColorStop(0.85, 'rgba(255, 226, 120, 0.6)');
    g.addColorStop(0.95, 'rgba(255, 255, 235, 0.95)');
    g.addColorStop(1, 'rgba(255, 255, 235, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, line - 150, world.w + 2, 164);
    for (let i = 0; i < 30; i++) {
      const x = hash(i + 70) * world.w;
      glow(ctx, x, line - 20 - 110 * frac(hash(i + 71) + P.t), 7, '255, 248, 200', 0.95);
    }
  }
}

// ================================================================ the tidal wave
const SWEEP = 3.6;
const BACK = 340; // how far the water trails behind the crest

export function tsunami(world, A) {
  const S = of(A);
  if (S.sea) return false;
  S.sea = { t: 0, dir: Math.random() < 0.5 ? 1 : -1, held: [], hum: 0 };
  sound(world, 'nuke', world.w / 2);
  return true;
}

const crest = (world, s) => {
  const q = s.t / SWEEP;
  return s.dir > 0 ? -80 + q * (world.w + 200) : world.w + 80 - q * (world.w + 200);
};

function stepSea(world, A, S, dt) {
  const s = S.sea;
  s.t += dt;
  const x = crest(world, s);
  const past = s.t / SWEEP;
  if (s.t < SWEEP) {
    s.hum -= dt;
    if (s.hum <= 0) {
      s.hum = 0.3;
      sound(world, 'whoosh', x);
      world.hitProps(Math.max(0, Math.min(world.w, x)), world.h * 0.6, 60, 40);
      if (world.onQuake) world.onQuake(true);
    }
    for (const o of [...world.units]) {
      if (o.dead) continue;
      const behind = (x - o.x) * s.dir;
      if (behind < 0 || behind > 50) continue;
      if (huge(o)) {
        if (!(o.seaHit > A.clock)) {
          o.seaHit = A.clock + 2;
          world.hurt(o, 160, o.x, o.y, 'blast');
        }
        continue;
      }
      if (!free(o)) continue;
      take(world, o);
      world.hurt(o, 70, o.x, o.y, 'blast');
      s.held.push({ o, off: 4 + Math.random() * 46, phase: Math.random() * TAU, spin: 3 + Math.random() * 6 });
    }
  }
  s.held = s.held.filter((c) => {
    const o = c.o;
    if (!mine(o)) return false;
    o.x = Math.max(10, Math.min(world.w - 10, x - s.dir * c.off));
    o.lift = 16 + Math.sin(s.t * 6 + c.phase) * 11;
    o.roll = (o.roll || 0) + c.spin * s.dir * dt;
    if (past < 0.82 && s.t < SWEEP) return true;
    // thrown up on the far side
    fling(A, o, s.dir * (40 + Math.random() * 120), (Math.random() - 0.5) * 140, o.lift, 90 + Math.random() * 130);
    return false;
  });
  if (s.t > SWEEP + 1.2) S.sea = null;
}

function drawSea(ctx, world, s) {
  const x = crest(world, s);
  const d = s.dir;
  const fade = clamp01((SWEEP + 1.2 - s.t) / 1.2);
  // the body of water behind the crest
  const g = ctx.createLinearGradient(x, 0, x - d * BACK, 0);
  g.addColorStop(0, `rgba(36, 128, 214, ${0.72 * fade})`);
  g.addColorStop(0.3, `rgba(52, 160, 232, ${0.5 * fade})`);
  g.addColorStop(1, 'rgba(90, 190, 240, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(Math.min(x, x - d * BACK), 0, BACK, world.h + 2);
  // light lying in long lines on it
  for (let i = 0; i < 26; i++) {
    const back = 30 + hash(i) * (BACK - 90);
    const y = hash(i + 1) * world.h + Math.sin(s.t * 3 + i) * 7;
    spark(ctx, x - d * back, y, x - d * (back + 26 + 30 * hash(i + 2)), y + 4, 2, '224, 246, 255', (1 - back / BACK) * fade);
  }
  // the wall of it, rolling over at the front
  const n = Math.ceil(world.h / 26) + 2;
  for (const [back, tone, r, seed] of [[52, 'sea', 40, 20], [24, 'aqua', 34, 40], [0, 'foam', 25, 60]]) {
    for (let i = 0; i < n; i++) {
      const y = i * 26 - 12;
      const roll = Math.sin(s.t * 7 + i * 1.1 + seed);
      puff(ctx, tone, i + seed, x - d * (back - roll * 9) + d * Math.sin(y * 0.021 + s.t * 2.4) * 20, y + roll * 4, r + 9 * hash(i + seed), fade, i + d * s.t * 4);
    }
  }
  // spray leaping ahead of it
  for (let i = 0; i < 46; i++) {
    const p = frac(hash(i + 90) + s.t * (1.2 + hash(i + 91)));
    const y = hash(i + 92) * world.h;
    const sx = x + d * (8 + p * 74) + d * Math.sin(y * 0.021 + s.t * 2.4) * 20;
    glow(ctx, sx, y - Math.sin(Math.PI * p) * 34, 4 + 4 * hash(i + 93), '240, 252, 255', (1 - p) * fade);
  }
}

// ================================================================ gravity switched off
const FLOAT = 6.5;

export function antiGravity(world, A) {
  const S = of(A);
  if (S.float) return false;
  const f = { t: 0, held: [] };
  for (const o of world.units) {
    if (!free(o) || huge(o)) continue;
    take(world, o);
    f.held.push({ o, high: 70 + Math.random() * 190, phase: Math.random() * TAU, sx: (Math.random() - 0.5) * 24, spin: (Math.random() - 0.5) * 3, delay: Math.random() * 0.7 });
  }
  S.float = f;
  sound(world, 'magic', world.w / 2);
  return true;
}

function stepFloat(world, A, S, dt) {
  const f = S.float;
  f.t += dt;
  const down = f.t >= FLOAT;
  f.held = f.held.filter((c) => {
    const o = c.o;
    if (!mine(o)) return false;
    if (down) {
      // and it comes back on
      const high = o.lift;
      fling(A, o, c.sx, 0, high, -60);
      world.hurt(o, high * 0.55, o.x, o.y, 'blast');
      return false;
    }
    const up = ease((f.t - c.delay) / 2.2);
    o.lift = (c.high + Math.sin(f.t * 1.8 + c.phase) * 12) * up;
    o.x = Math.max(10, Math.min(world.w - 10, o.x + c.sx * dt));
    o.roll += c.spin * dt * up;
    return true;
  });
  if (down) {
    if (world.onQuake) world.onQuake();
    sound(world, 'boom', world.w / 2);
    S.float = null;
  }
}

function drawFloat(ctx, world, f) {
  const on = ease(f.t / 0.8) * clamp01((FLOAT - f.t) / 0.5);
  const sky = ctx.createLinearGradient(0, 0, 0, world.h);
  sky.addColorStop(0, `rgba(108, 70, 220, ${0.3 * on})`);
  sky.addColorStop(1, `rgba(80, 200, 255, ${0.12 * on})`);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  for (let i = 0; i < 70; i++) {
    const p = frac(hash(i) + f.t * (0.14 + 0.2 * hash(i + 1)));
    const x = hash(i + 2) * world.w + Math.sin(f.t * 1.3 + i) * 12;
    const y = world.h * (1.04 - p * 1.08);
    const see = on * Math.sin(Math.PI * p);
    glow(ctx, x, y, 5 + 6 * hash(i + 3), i % 2 ? '168, 130, 255' : '120, 224, 255', see);
    glow(ctx, x, y, 2, '255, 255, 255', see);
  }
}

// the ring under each of the floating
function drawFloatGround(ctx, f) {
  const on = ease(f.t / 0.8) * clamp01((FLOAT - f.t) / 0.5);
  for (const c of f.held) if (mine(c.o)) wave(ctx, c.o.x, c.o.y + FEET, 15 + 5 * Math.sin(f.t * 4 + c.phase), '150, 120, 255', on, 0.4, 0.45);
}

// ================================================================ fireworks
const COLOURS = ['255, 82, 108', '255, 188, 52', '92, 222, 128', '70, 176, 255', '184, 112, 255', '255, 112, 214', '80, 236, 230'];
const RISE = 0.85;
const BURST = 2.6;
const JETS = 10; // seconds the fountains along the ground play for
const KINDS = ['palm', 'double', 'spiral', 'heart', 'multi', 'willow', 'ring', 'star', 'crackle'];

export function fireworks(world, A) {
  const S = of(A);
  if (S.works.length > 36) return false;
  const add = (t, x, y, kind, size) => {
    const c = (Math.random() * COLOURS.length) | 0;
    const gold = kind === 'willow' || kind === 'crown';
    S.works.push({ t, x, y, kind, size, life: kind === 'crown' ? 3.4 : BURST, rgb: gold ? '255, 196, 60' : kind === 'heart' ? '255, 76, 128' : COLOURS[c], rgb2: kind === 'crown' ? '255, 82, 130' : COLOURS[(c + 3) % COLOURS.length], seed: 1 + Math.random() * 100, up: false, bang: false });
  };
  const size = Math.max(0.65, Math.min(1.2, world.w / 800));
  for (let i = 0; i < 24; i++) add(-i * 0.24 - Math.random() * 0.14, world.w * (0.12 + Math.random() * 0.76), world.h * (0.15 + Math.random() * 0.33), KINDS[i % KINDS.length], size * (0.9 + Math.random() * 0.35));
  // to finish, a barrage, and in the thick of it a great golden crown
  for (let i = 0; i < 9; i++) add(-6.2 - (i % 3) * 0.17, world.w * (0.06 + (i / 8) * 0.88), world.h * (0.14 + (i % 2) * 0.28), i % 2 ? 'palm' : 'double', size * 1.2);
  add(-7.5, world.w * 0.5, world.h * 0.32, 'crown', size * 1.65);
  // and golden rain right across the sky
  for (let i = 0; i < 5; i++) add(-8.3 - Math.abs(i - 2) * 0.12, world.w * (0.1 + i * 0.2), world.h * (0.15 + (i % 2) * 0.05), 'willow', size * 1.15);
  S.jets = { t: 0 };
  return true;
}

function stepWorks(world, A, S, dt) {
  if (S.jets && (S.jets.t += dt) > JETS) S.jets = null;
  for (const f of S.works) {
    f.t += dt;
    if (f.t >= 0 && !f.up) {
      f.up = true;
      sound(world, 'whoosh', f.x);
    }
    if (f.t >= RISE && !f.bang) {
      f.bang = true;
      sound(world, 'boom', f.x);
      if (f.size > 1.3 && world.onQuake) world.onQuake(f.kind !== 'crown');
    }
  }
  S.works = S.works.filter((f) => f.t < RISE + f.life);
}

// a four-pointed glint, added to the path being drawn
function drawRocket(ctx, world, f) {
  const at = (t) => [f.x + Math.sin(t * 17 + f.seed) * 5 * (1 - t / RISE), world.h + 10 + (f.y - world.h - 10) * ease(t / RISE)];
  ctx.globalCompositeOperation = 'lighter';
  // the flash it leaves the ground with
  if (f.t < 0.22) glow(ctx, f.x, world.h - 4, 90, f.rgb, 1 - f.t / 0.22, 0.45);
  // a comet's tail, thinning away behind
  for (let i = 9; i >= 0; i--) {
    const a = at(Math.max(0, f.t - (i + 1) * 0.032));
    const b = at(Math.max(0, f.t - i * 0.032));
    spark(ctx, a[0], a[1], b[0], b[1], 5.5 * (1 - i / 11), i < 3 ? '255, 236, 190' : f.rgb, 1 - i / 11);
  }
  // embers shed along the way, drifting down
  for (let k = 0; k < 24; k++) {
    const born = f.t - k * 0.022;
    if (born < 0) break;
    const age = k * 0.022;
    const [x, y] = at(born);
    glow(ctx, x + (hash(f.seed + k) - 0.5) * 70 * age, y + 80 * age * age + 12 * age, 5 * (1 - k / 25), k % 3 ? '255, 210, 120' : f.rgb2, 1 - k / 25);
  }
  const [x, y] = at(f.t);
  glow(ctx, x, y, 34, f.rgb, 0.9);
  glow(ctx, x, y, 11, '255, 255, 255', 1);
  ctx.beginPath();
  glint(ctx, x, y, 16);
  ctx.strokeStyle = 'rgba(255, 255, 245, 0.9)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function glint(ctx, x, y, r) {
  ctx.moveTo(x - r, y);
  ctx.lineTo(x + r, y);
  ctx.moveTo(x, y - r);
  ctx.lineTo(x, y + r);
}

// fountains of sparks playing up from the ground
function drawJets(ctx, world, j) {
  const on = clamp01(j.t / 0.5) * clamp01((JETS - j.t) / 0.8);
  if (on <= 0) return;
  const base = world.h * 0.87;
  const fit = Math.max(0.6, Math.min(1.15, world.w / 800));
  ctx.save();
  ctx.lineCap = 'round';
  ctx.globalCompositeOperation = 'lighter';
  [0.07, 0.29, 0.71, 0.93].forEach((place, i) => {
    const x = world.w * place;
    const rgb = COLOURS[(i * 2 + 1) % COLOURS.length];
    const high = world.h * 0.34 * (0.75 + 0.25 * Math.sin(j.t * 2.6 + i * 1.9)) * on;
    glow(ctx, x, base, 100 * fit * on, rgb, 0.65, 0.42);
    glow(ctx, x, base - high * 0.3, 42 * fit * on, rgb, 0.5, 2.2);
    glow(ctx, x, base - 8, 18 * fit * on, '255, 240, 200', 0.8);
    const at = (k, p) => [x + (hash(k + i * 61) - 0.5) * 170 * fit * p, base - high * 1.15 * (2.5 * p - 1.8 * p * p) * (0.75 + 0.35 * hash(k + 7))];
    const motes = [];
    for (let k = 0; k < 54; k++) motes.push([k, frac(k / 54 + j.t * 0.95 + hash(k) * 0.05)]);
    for (const [back, width, alpha] of [[0.13, 1.4, 0.35], [0.07, 2.6, 0.8]]) {
      ctx.beginPath();
      for (const [k, p] of motes) {
        const a = at(k, Math.max(0, p - back));
        const b = at(k, p);
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0] + 0.1, b[1]);
      }
      ctx.strokeStyle = `rgba(${rgb}, ${alpha * on})`;
      ctx.lineWidth = width * fit;
      ctx.stroke();
    }
    ctx.beginPath();
    for (const [k, p] of motes) if (k % 4 === 0) {
      const [px, py] = at(k, p);
      glint(ctx, px, py, 6 * fit * Math.sin(Math.PI * p));
    }
    ctx.strokeStyle = `rgba(255, 255, 240, ${on})`;
    ctx.lineWidth = 1.3;
    ctx.stroke();
  });
  ctx.restore();
}

// the night that falls for them: deep overhead, with stars, and lighter down where the fighting is
function drawNight(ctx, world, night, clock) {
  const g = ctx.createLinearGradient(0, 0, 0, world.h);
  g.addColorStop(0, `rgba(6, 6, 30, ${0.93 * night})`);
  g.addColorStop(0.55, `rgba(18, 14, 54, ${0.86 * night})`);
  g.addColorStop(1, `rgba(36, 24, 76, ${0.62 * night})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  for (let i = 0; i < 90; i++) {
    const x = hash(i + 300) * world.w;
    const y = hash(i + 400) ** 1.4 * world.h * 0.7;
    const see = night * (0.45 + 0.4 * Math.sin(clock * (0.8 + hash(i + 500)) + i * 2.1));
    ctx.fillStyle = `rgba(232, 236, 255, ${see})`;
    ctx.beginPath();
    ctx.arc(x, y, 0.7 + 1.1 * hash(i + 600) ** 3, 0, TAU);
    ctx.fill();
    if (i % 17 === 0) glow(ctx, x, y, 9, '190, 200, 255', see);
  }
}

// where each spark of a burst is headed, as parts of its full spread: [across, down, second colour]
function spread(f) {
  const out = [];
  const tilt = hash(f.seed + 9) * 2 - 1;
  const ball = (n, r, two, ragged = 0) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + hash(f.seed) * 6;
      const far = r * (1 - ragged * hash(f.seed + i));
      out.push([Math.cos(a) * far, Math.sin(a) * far, two]);
    }
  };
  const outline = (corners, each, two) => {
    for (let k = 0; k + 1 < corners.length; k++) {
      const p = corners[k];
      const q = corners[k + 1];
      for (let j = 0; j < each; j++) out.push([p[0] + (q[0] - p[0]) * (j / each), p[1] + (q[1] - p[1]) * (j / each), two]);
    }
  };
  if (f.kind === 'double') {
    ball(56, 1.05, false, 0.12);
    ball(32, 0.6, true);
  } else if (f.kind === 'ring') {
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * TAU;
      const x = Math.cos(a) * 1.15;
      const y = Math.sin(a) * 0.34;
      out.push([x * Math.cos(tilt * 0.6) - y * Math.sin(tilt * 0.6), x * Math.sin(tilt * 0.6) + y * Math.cos(tilt * 0.6), false]);
    }
    ball(26, 0.4, true, 0.4);
  } else if (f.kind === 'heart') {
    for (const [r, two] of [[1, false], [0.55, true]]) {
      for (let i = 0; i < 46; i++) {
        const a = (i / 46) * TAU;
        out.push([(r * 16 * Math.sin(a) ** 3) / 16, (-r * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))) / 16, two]);
      }
    }
  } else if (f.kind === 'star') {
    const tips = [];
    for (let k = 0; k <= 10; k++) {
      const a = -Math.PI / 2 + (k / 10) * TAU;
      const r = k % 2 ? 0.48 : 1.15;
      tips.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    outline(tips, 6, false);
    ball(18, 0.25, true);
  } else if (f.kind === 'palm') {
    // thick arms, like the fronds of a palm
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * TAU + hash(f.seed) * 6;
      for (const [r, off, two] of [[1.18, 0, true], [1.02, 0.05, false], [1.02, -0.05, false], [0.82, 0, false]]) out.push([Math.cos(a + off) * r, Math.sin(a + off) * r, two]);
    }
  } else if (f.kind === 'spiral') {
    for (let k = 0; k < 4; k++) for (let j = 1; j <= 15; j++) {
      const r = (j / 15) * 1.2;
      const a = (k / 4) * TAU + r * 2.5;
      out.push([Math.cos(a) * r, Math.sin(a) * r, k % 2 === 1]);
    }
  } else if (f.kind === 'crown') {
    outline([[-0.95, 0.55], [-1.1, -0.55], [-0.52, -0.05], [0, -0.9], [0.52, -0.05], [1.1, -0.55], [0.95, 0.55], [-0.95, 0.55]], 11, false);
    outline([[-0.93, 0.34], [0.93, 0.34]], 20, false);
    for (const [jx, jy] of [[-1.1, -0.68], [0, -1.05], [1.1, -0.68], [-0.45, 0.14], [0, 0.14], [0.45, 0.14]]) for (let i = 0; i < 7; i++) out.push([jx + Math.cos((i / 7) * TAU) * 0.07, jy + Math.sin((i / 7) * TAU) * 0.07, true]);
  } else if (f.kind === 'multi') ball(11, 0.9, false);
  else if (f.kind === 'willow') ball(68, 1.15, false, 0.45);
  else {
    ball(48, 1.05, false, 0.22);
    ball(20, 0.62, true, 0.3);
  }
  // a bright heart to the plainer ones
  if (f.kind === 'palm' || f.kind === 'multi' || f.kind === 'willow' || f.kind === 'spiral') ball(16, 0.3, true, 0.4);
  return out;
}

function drawWork(ctx, world, f) {
  if (f.t < 0) return;
  ctx.save();
  ctx.lineCap = 'round';
  if (f.t < RISE) {
    drawRocket(ctx, world, f);
    ctx.restore();
    return;
  }
  const e = f.t - RISE;
  const R = 150 * f.size;
  const fade = clamp01((f.life - e) / 0.9);
  const flash = clamp01(1 - e / 0.45);
  const willow = f.kind === 'willow';
  const crown = f.kind === 'crown';
  const palm = f.kind === 'palm';
  // smoke left hanging, lit its colour
  const smoke = clamp01(e / 0.25) * fade;
  if (smoke > 0.05) for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + f.seed;
    const far = R * (0.2 + 0.25 * hash(f.seed + i)) * (1 + e * 0.25);
    glow(ctx, f.x + Math.cos(a) * far, f.y + Math.sin(a) * far * 0.7 + e * 10, R * (0.5 + 0.14 * e), i % 2 ? f.rgb : f.rgb2, 0.17 * smoke);
  }
  ctx.globalCompositeOperation = 'lighter';
  // the sky and the field lit by it
  if (flash > 0) {
    glow(ctx, f.x, f.y, R * 1.8, f.rgb, 0.5 * flash);
    glow(ctx, f.x, f.y, R * 0.34, '255, 255, 255', 0.75 * flash * flash);
    glow(ctx, f.x, world.h, world.w * 0.6, f.rgb, 0.42 * flash, 0.4);
    wave(ctx, f.x, f.y, R * (0.2 + 1.3 * ease(e / 0.45)), f.rgb, 0.55 * flash, 1, 0.14);
    // long rays at the instant it goes
    const ray = clamp01(1 - e / 0.22);
    if (ray > 0) for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI + f.seed;
      spark(ctx, f.x - Math.cos(a) * R * 1.3, f.y - Math.sin(a) * R * 1.3, f.x + Math.cos(a) * R * 1.3, f.y + Math.sin(a) * R * 1.3, 1.6, '255, 255, 240', ray);
    }
  }
  // a glow that stays at the middle while the sparks fly
  glow(ctx, f.x, f.y, R * 0.55, f.rgb, 0.4 * fade * clamp01(1 - e / 1.6));
  const turn = f.kind === 'spiral' ? 1.5 : 0;
  const drop = willow ? 54 : crown ? 4 : palm ? 26 : 19;
  const lag = willow ? 0.85 : crown ? 0.1 : palm ? 0.6 : 0.48;
  const fat = palm ? 1.45 : willow ? 0.85 : 1;
  const at = (v, t) => {
    const out = 1 - Math.exp(-3.4 * t);
    const c = Math.cos(turn * t);
    const s = Math.sin(turn * t);
    return [f.x + (v[0] * c - v[1] * s) * R * out, f.y + (v[0] * s + v[1] * c) * R * out + drop * t * t];
  };
  if (crown) glow(ctx, f.x, f.y, R * 1.35, '255, 180, 40', 0.4 * fade * ease(e / 0.6), 0.8);
  const sparks = spread(f);
  // (all the tails of one colour go down in a few strokes: there are hundreds of them)
  for (const two of [false, true]) {
    const mine = sparks.filter((v) => !!v[2] === two);
    if (!mine.length) continue;
    const rgb = two ? f.rgb2 : f.rgb;
    const pts = mine.map((v) => [at(v, Math.max(0, e - lag)), at(v, Math.max(0, e - lag * 0.62)), at(v, Math.max(0, e - lag * 0.28)), at(v, e)]);
    // (from, to: which of the four points along the tail each stroke runs between)
    for (const [from, to, width, alpha] of [[0, 2, 1.6, 0.5], [2, 3, 3.6, 1]]) {
      ctx.beginPath();
      for (const p of pts) {
        ctx.moveTo(p[from][0], p[from][1]);
        for (let k = from + 1; k <= to; k++) ctx.lineTo(p[k][0] + 0.1, p[k][1]);
      }
      ctx.strokeStyle = `rgba(${rgb}, ${alpha * fade})`;
      ctx.lineWidth = width * fat;
      ctx.stroke();
    }
    for (const p of pts) glow(ctx, p[3][0], p[3][1], willow ? 5 : 7, rgb, 0.85 * fade);
    // they burn down to gold embers
    const ember = clamp01((e - 1.2) / 0.7) * fade;
    if (ember > 0) for (const p of pts) glow(ctx, p[3][0], p[3][1], 7, '255, 190, 80', ember);
    ctx.fillStyle = `rgba(255, 255, 255, ${fade})`;
    ctx.beginPath();
    for (const p of pts) {
      ctx.moveTo(p[3][0] + 1.6, p[3][1]);
      ctx.arc(p[3][0], p[3][1], 1.6, 0, TAU);
    }
    ctx.fill();
    // glints swelling and dying on their tips, each in its own time
    ctx.beginPath();
    pts.forEach((p, i) => {
      if (i % 3) return;
      const r = 9 * Math.sin(e * 7 + i * 1.7) * fade;
      if (r > 1) glint(ctx, p[3][0], p[3][1], r);
    });
    ctx.strokeStyle = `rgba(255, 255, 245, ${0.95 * fade})`;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  // glitter left hanging, each grain brightening and dimming at its own slow pace
  const after = clamp01((e - 0.8) / 0.4) * fade;
  if (after > 0) {
    ctx.beginPath();
    for (let i = 0; i < 38; i++) {
      const a = hash(f.seed + i) * TAU;
      const far = R * 1.05 * Math.sqrt(hash(f.seed + i + 30));
      const see = Math.max(0, Math.sin(e * 6 + hash(f.seed + i + 60) * TAU)) * after;
      const x = f.x + Math.cos(a) * far;
      const y = f.y + Math.sin(a) * far * 0.85 + e * 24;
      glow(ctx, x, y, 7 * see, i % 2 ? '255, 244, 190' : f.rgb2, see);
      if (see > 0.4) glint(ctx, x, y, 6 * see);
    }
    ctx.strokeStyle = `rgba(255, 250, 220, ${0.8 * after})`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  // each arm of a many-headed one bursts again at its tip
  if (f.kind === 'multi' && e > 0.45 && e < 1.55) {
    const k = e - 0.45;
    const far = 46 * f.size * (1 - Math.exp(-5 * k));
    const see = clamp01((1.1 - k) / 0.6);
    for (const two of [false, true]) {
      const rgb = two ? f.rgb2 : f.rgb;
      ctx.beginPath();
      for (let i = two ? 1 : 0; i < sparks.length; i += 2) {
        const [cx, cy] = at(sparks[i], 0.45);
        glow(ctx, cx, cy, 34, rgb, see * see);
        for (let j = 0; j < 12; j++) {
          const a = (j / 12) * TAU + i;
          ctx.moveTo(cx + Math.cos(a) * far * 0.55, cy + Math.sin(a) * far * 0.55 + 14 * k * k);
          ctx.lineTo(cx + Math.cos(a) * far, cy + Math.sin(a) * far + 24 * k * k);
        }
      }
      for (const [width, alpha] of [[8, 0.3], [2.6, 1]]) {
        ctx.strokeStyle = `rgba(${rgb}, ${alpha * see})`;
        ctx.lineWidth = width;
        ctx.stroke();
      }
    }
  }
  // some go off a second time
  const later = e - 0.7;
  if (f.kind === 'crackle' && later > 0 && later < 0.8) crackle(ctx, f, sparks, at, later);
  ctx.restore();
}

function crackle(ctx, f, sparks, at, later) {
  for (let i = 0; i < sparks.length; i += 3) {
    const [cx, cy] = at(sparks[i], 0.7);
    const see = 1 - later / 0.8;
    glow(ctx, cx, cy, 24, f.rgb2, see * see);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * TAU + i;
      const far = 26 * ease(later / 0.5);
      spark(ctx, cx + Math.cos(a) * far * 0.4, cy + Math.sin(a) * far * 0.4, cx + Math.cos(a) * far, cy + Math.sin(a) * far + 20 * later * later, 1.8, k % 2 ? '255, 255, 220' : f.rgb2, see);
    }
  }
}

// ================================================================ the whole show
// what happens, and when (seconds from the start)
const SCRIPT = [[0, 'fireworks'], [3, 'lava'], [10.5, 'tsunami'], [16, 'revive'], [16.5, 'float'], [25, 'storm'], [25.4, 'tornado'], [36, 'blackhole'], [46, 'revive'], [46.5, 'zombie'], [54, 'meteors'], [64, 'nuke'], [74, 'revive'], [74.5, 'fireworks']];

export function startShow(A) {
  const S = of(A);
  if (S.show) return false;
  S.show = { t: 0, next: 0 };
  return true;
}

// ================================================================ the lot
// `act(cmd)` sets off one of the admin's events, for the show
export function stepAbuse(world, A, dt, act) {
  const S = A.abuse;
  if (!S) return;
  const show = S.show;
  if (show) {
    show.t += dt;
    while (show.next < SCRIPT.length && show.t >= SCRIPT[show.next][0]) act(SCRIPT[show.next++][1]);
    if (show.next >= SCRIPT.length) S.show = null;
  }
  if (S.hole) stepHole(world, A, S, dt);
  if (S.lava) stepLava(world, A, S, dt);
  if (S.plague) stepPlague(world, A, S, dt);
  if (S.sea) stepSea(world, A, S, dt);
  if (S.float) stepFloat(world, A, S, dt);
  if (S.works.length || S.jets) stepWorks(world, A, S, dt);
  // dusk falls while the fireworks are up, so that they show
  S.clock = (S.clock || 0) + dt;
  S.night = (S.night || 0) + ((S.works.length ? 1 : 0) - (S.night || 0)) * Math.min(1, dt * 2.2);
}

export function drawAbuseGround(ctx, world, A) {
  const S = A.abuse;
  if (!S) return;
  if (S.float) drawFloatGround(ctx, S.float);
  if (S.hole && !S.hole.burst) glow(ctx, S.hole.x, S.hole.y + FEET, core(world) * 3.4 * ease(S.hole.t), '40, 14, 70', 0.6, 0.55);
  if (S.plague) drawPlagueGround(ctx, world, S.plague);
  if (S.lava) drawLavaGround(ctx, world, S.lava);
}

export function drawAbuse(ctx, world, A) {
  const S = A.abuse;
  if (!S) return;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (S.sea) drawSea(ctx, world, S.sea);
  if (S.float) drawFloat(ctx, world, S.float);
  if (S.hole) drawHole(ctx, world, S.hole);
  if (S.night > 0.02) drawNight(ctx, world, S.night, S.clock || 0);
  if (S.jets) drawJets(ctx, world, S.jets);
  for (const f of S.works) drawWork(ctx, world, f);
  if (S.lava) drawLava(ctx, world, S.lava);
  if (S.plague) drawPlague(ctx, world, S.plague);
}

// called off: whoever is caught up in any of it is let go
export function calmAbuse(world, A) {
  for (const o of world.units) if (o.swept === 'abuse') letGo(o);
  for (const o of world.units) cureOne(world, o);
  A.abuse = null;
}
