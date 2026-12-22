// The admin's wildest doings: a black hole, lava from the ground, a zombie outbreak, a tidal wave, gravity switched off,
// fireworks, and the show that runs the lot. What is going on is kept on world.admin.abuse; all of it is soft light and
// smoke, and every shape is worked out from its age.
import { FEET, SECRETS } from './config.js?v=765';
import { igniteTree } from './fire.js?v=765';
import { TAU, clamp01, ease, frac, hash } from './toon.js?v=765';
import { puff, glow, wave, spark } from './smoke.js?v=765';

const fresh = () => ({ hole: null, lava: null, plague: null, jets: null, sea: null, float: null, works: [], show: null, t: 0 });
const of = (A) => A.abuse || (A.abuse = fresh());

const free = (o) => !o.dead && !o.buried && !o.lamped && o.popT == null && !o.soapShield && !o.held && !o.bubble && !o.lofted && !o.isSafe && !o.isLamp && !(o.perch && o.perch.state !== 'walk');
// (the secrets are big, but the admin's doings treat them like anyone else)
const huge = (o) => !SECRETS.has(o.species) && (o.boss || o.def.noKnock || o.def.hp > 1200);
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
      world.hurt(o, Math.max(110, o.def.hp * 0.3), o.x, o.y, 'magic');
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
    // nothing is too big for it
    if (!free(o)) continue;
    if (far < R * 2.8 && h.held.length < 140) {
      o.wardUntil = 0;
      o.soapShield = null;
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
    // torn at all the way round, and at the middle there is no coming back
    if (c.r <= R * 0.55) world.hurt(o, 1e9, o.x, o.y, 'magic');
    else if (bite) world.hurt(o, Math.max(22, o.def.hp * 0.07), o.x, o.y, 'magic');
    // (nothing is left lying there: the ghost goes up and that is all)
    if (o.dead) world.corpses = world.corpses.filter((k) => k.u.id !== o.id);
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
  burstHole(ctx, world, h, x, y, R0);
}

// the end of it: two crisp rings running out over the floor and sparks like a firework's, with the flash, the waves and
// the streaks over the top of them
function burstHole(ctx, world, h, x, y, R0) {
  const e = h.t - HOLE;
  const big = Math.hypot(world.w, world.h);
  // the rings
  for (const [wait, rgb] of [[0, '186, 130, 255'], [0.18, '255, 184, 90']]) {
    const p = (e - wait) / 0.9;
    if (p <= 0 || p >= 1) continue;
    const r = 16 + big * 0.62 * ease(p);
    for (const [width, colour] of [[22, `rgba(${rgb}, ${0.3 * (1 - p)})`], [9, `rgba(${rgb}, ${1 - p})`], [3, `rgba(255, 255, 255, ${1 - p})`]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width * (1 - 0.6 * p);
      ctx.beginPath();
      ctx.ellipse(x, y + FEET, r, r * 0.45, 0, 0, TAU);
      ctx.stroke();
    }
  }
  // sparks thrown out, like a firework's
  const fade = clamp01((1.5 - e) / 0.6);
  for (const [rgb, side] of [['196, 150, 255', 0], ['255, 196, 90', 1]]) {
    const list = [];
    for (let i = side; i < 44; i += 2) {
      const a = (i / 44) * TAU + hash(i + 40) * 0.2;
      const far = R0 * (4 + 5 * hash(i + 41));
      const at = (t) => {
        const out = 1 - Math.exp(-3.4 * Math.max(0, t));
        return [x + Math.cos(a) * far * out, y + Math.sin(a) * far * out * 0.66];
      };
      const p0 = at(e - 0.2);
      const p1 = at(e);
      list.push([p0[0], p0[1], p1[0], p1[1], 3.8 * (0.4 + 0.6 * fade)]);
    }
    drops(ctx, list, rgb, fade);
  }
  if (e > 0.45) {
    ctx.fillStyle = `rgba(255, 250, 255, ${fade})`;
    for (let i = 0; i < 9; i++) {
      const a = hash(i + 90) * TAU;
      const far = R0 * (1.5 + 5 * hash(i + 91));
      const r = 9 * Math.sin((e - 0.45) * 6 + i * 2);
      if (r > 1) twinkle(ctx, x + Math.cos(a) * far, y + Math.sin(a) * far * 0.6, r);
    }
  }
  // over it all: the flash, three waves and a shower of streaks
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
  ctx.fillStyle = `rgba(86, 176, 34, ${0.2 * gloom})`;
  ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  const thick = Math.max(40, Math.min(100, Math.round((world.w * world.h) / 9000)));
  for (let i = 0; i < thick; i++) {
    const x = frac(hash(i) + P.t * (0.018 + 0.022 * hash(i + 1)) * (i % 2 ? 1 : -1)) * (world.w + 260) - 130;
    const y = world.h * (0.08 + 0.92 * hash(i + 2));
    puff(ctx, i % 3 ? 'rot' : 'bile', i, x, y, 46 + 50 * hash(i + 3), 0.38 * gloom, i + P.t * 0.12);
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
  // and wisps of it drifting over their heads, thin enough to see who is who
  for (let i = 0; i < 22; i++) {
    const x = frac(hash(i + 70) + P.t * (0.03 + 0.03 * hash(i + 71)) * (i % 2 ? 1 : -1)) * (world.w + 300) - 150;
    const y = world.h * (0.15 + 0.85 * hash(i + 72)) + Math.sin(P.t * 0.7 + i) * 8;
    puff(ctx, i % 2 ? 'rot' : 'bile', i + 3, x, y, 52 + 46 * hash(i + 73), 0.17 * gloom, i - P.t * 0.1);
  }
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
const COLOURS = ['255, 82, 108', '255, 196, 60', '92, 222, 128', '80, 176, 255', '184, 120, 255', '255, 118, 210'];
const RISE = 0.85;
const BURST = 2;
const SHOW = 10; // seconds the launchers go on spraying for
const INK = '#26232c';

export function fireworks(world, A) {
  const S = of(A);
  if (S.works.length > 14) return false;
  const size = Math.max(0.65, Math.min(1.2, world.w / 800));
  let n = 0;
  const add = (t, x, y, kind, big) => {
    const c = (Math.random() * COLOURS.length) | 0;
    const gold = kind === 'willow' || kind === 'crown';
    S.works.push({
      t, x, y, kind, size: size * big, lite: big < 0.95, // (the small ones are drawn more cheaply: there are a lot of them)
      pad: Math.min(3, Math.floor((x / world.w) * 4)), tube: n++ % 3, seed: 1 + Math.random() * 100, up: false, bang: false,
      life: kind === 'crown' || kind === 'willow' ? 2.7 : BURST,
      rgb: gold ? '255, 196, 60' : kind === 'heart' ? '255, 82, 130' : COLOURS[c],
      rgb2: gold ? '255, 240, 190' : COLOURS[(c + 2) % COLOURS.length],
    });
  };
  const at = (f) => world.w * f;
  const high = (f) => world.h * f;
  // one after another, with a smaller one between each
  [[0.3, 0.3, 'ball'], [0.72, 0.24, 'double'], [0.5, 0.36, 'ring'], [0.2, 0.2, 'star'], [0.8, 0.34, 'ball'], [0.46, 0.2, 'heart']]
    .forEach(([x, y, kind], i) => add(-i * 0.72, at(x), high(y), kind, 1));
  [[0.6, 0.44, 'ring'], [0.12, 0.36, 'ball'], [0.9, 0.18, 'double'], [0.38, 0.14, 'ball'], [0.64, 0.42, 'star'], [0.26, 0.42, 'heart']]
    .forEach(([x, y, kind], i) => add(-0.36 - i * 0.72, at(x), high(y), kind, 0.75));
  // then in threes
  [['ball', 'ball', 'star'], ['ring', 'ring', 'heart'], ['double', 'double', 'ball']].forEach(([a, b, c], i) => {
    add(-4.4 - i * 0.7, at(0.22 + i * 0.05), high(0.24 + i * 0.05), a, 0.95);
    add(-4.4 - i * 0.7, at(0.78 - i * 0.05), high(0.24 + i * 0.05), b, 0.95);
    add(-4.7 - i * 0.7, at(0.5), high(0.14 + i * 0.09), c, 0.85);
  });
  // a barrage, all over the sky
  [0.12, 0.62, 0.34, 0.86, 0.5, 0.22, 0.74, 0.44, 0.92, 0.08, 0.68, 0.3, 0.56, 0.82]
    .forEach((x, i) => add(-6.6 - i * 0.14, at(x), high(0.14 + 0.32 * frac(i * 0.618)), ['ball', 'ring', 'double', 'star'][i % 4], 0.7 + 0.25 * frac(i * 0.382)));
  // to finish: gold willows either side and a crown between
  add(-8.7, at(0.18), high(0.22), 'willow', 1.1);
  add(-8.7, at(0.82), high(0.22), 'willow', 1.1);
  add(-8.95, at(0.5), high(0.3), 'crown', 1.5);
  S.jets = { t: 0, bye: 0, kick: [0, 0, 0, 0] };
  return true;
}

// where the four launchers stand, and how big they are
// (one size on any screen, to go with the fighters, who do not grow with it either)
const PAD = 0.54;
const TUBE = 22; // how long a tube is
const padAt = (world, i) => ({ x: world.w * [0.1, 0.36, 0.64, 0.9][i], y: Math.min(world.h * 0.87, world.h - 118) });
// the mouth of one of a launcher's three tubes, and the way it points
function mouth(world, i, tube) {
  const p = padAt(world, i);
  const a = (tube - 1) * 0.34;
  return { x: p.x + ((tube - 1) * 11 + Math.sin(a) * TUBE) * PAD, y: p.y - (15 + Math.cos(a) * TUBE) * PAD, a };
}

function stepWorks(world, A, S, dt) {
  const j = S.jets;
  if (j) {
    j.t += dt;
    j.kick = j.kick.map((v) => Math.max(0, v - dt));
    if (j.t > SHOW && !S.works.length) j.bye += dt;
  }
  for (const f of S.works) {
    f.t += dt;
    if (f.t >= 0 && !f.up) {
      f.up = true;
      if (j) j.kick[f.pad] = 0.22;
      sound(world, 'whoosh', f.x);
    }
    if (f.t >= RISE && !f.bang) {
      f.bang = true;
      sound(world, 'boom', f.x);
      if (f.kind === 'crown' && world.onQuake) world.onQuake(true);
    }
  }
  S.works = S.works.filter((f) => f.t < RISE + f.life);
  if (j && j.bye > 0.5) S.jets = null;
}

// sparks, each a drop with its tail thinning away behind: all of one colour are filled at once
function drops(ctx, list, rgb, alpha) {
  if (alpha <= 0.01) return;
  ctx.fillStyle = `rgba(${rgb}, ${alpha})`;
  ctx.beginPath();
  for (const [x0, y0, x1, y1, r] of list) {
    const d = Math.hypot(x1 - x0, y1 - y0);
    if (d > 0.5) {
      const nx = ((y0 - y1) / d) * r;
      const ny = ((x1 - x0) / d) * r;
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1 + nx, y1 + ny);
      ctx.lineTo(x1 - nx, y1 - ny);
      ctx.closePath();
    }
    ctx.moveTo(x1 + r, y1);
    ctx.arc(x1, y1, r, 0, TAU);
  }
  ctx.fill('nonzero');
}

// a four-pointed twinkle
function twinkle(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const d = i % 2 ? r * 0.22 : r;
    ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
}

// the launchers: a wooden crate on the ground with three painted tubes, and the little fountains that play from them
function drawJets(ctx, world, j) {
  const k = 0.8; // (the sparks' size; the crate itself is drawn to PAD)
  const here = ease(j.t / 0.35) * (1 - clamp01(j.bye / 0.5));
  if (here <= 0) return;
  ctx.save();
  ctx.lineJoin = 'round';
  const inked = (fill) => {
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 1.15; // (as fine as a fighter's outline, once shrunk)
    ctx.strokeStyle = INK;
    ctx.stroke();
  };
  for (let i = 0; i < 4; i++) {
    const p = padAt(world, i);
    // the fountain: two seconds on, two off, each launcher in its turn
    const beat = (j.t + i * 1.0) % 4;
    const on = j.t < SHOW ? clamp01(beat / 0.25) * clamp01((2 - beat) / 0.4) : 0;
    if (on > 0) {
      const m = mouth(world, i, 1);
      const list = [];
      for (let n = 0; n < 26; n++) {
        const q = frac(n / 26 + j.t * 1.25 + hash(n + i * 40) * 0.05);
        const vx = (hash(n + i * 61) - 0.5) * 62 * k;
        const vy = (105 + 45 * hash(n + 7)) * k * on;
        const at = (s) => [m.x + vx * s, m.y - vy * 2 * s + vy * 1.7 * s * s];
        const a = at(Math.max(0, q - 0.09));
        const b = at(q);
        list.push([a[0], a[1], b[0], b[1], 2.1 * k * (1 - q * 0.5)]);
      }
      glow(ctx, m.x, m.y, 26 * k, COLOURS[(i * 2 + 1) % COLOURS.length], 0.5 * on);
      drops(ctx, list, COLOURS[(i * 2 + 1) % COLOURS.length], on);
    }
    const kick = Math.sin(clamp01(j.kick[i] / 0.22) * Math.PI) * 4 * k; // (it jumps as it fires)
    ctx.save();
    ctx.translate(p.x, p.y + kick);
    ctx.scale(PAD * here, PAD * here);
    // seen from the same way up as the floor: its shadow flat under it, the lid showing above the front
    glow(ctx, 0, 4, 32, '0, 0, 0', 0.4, 0.4);
    ctx.beginPath();
    ctx.moveTo(-18, -23);
    ctx.lineTo(18, -23);
    ctx.lineTo(20, -9);
    ctx.lineTo(-20, -9);
    ctx.closePath();
    inked('#d9995c');
    ctx.beginPath();
    ctx.roundRect(-20, -9, 40, 16, 2);
    inked('#a5672f');
    ctx.beginPath();
    ctx.moveTo(-12, -9);
    ctx.lineTo(-12, 7);
    ctx.moveTo(12, -9);
    ctx.lineTo(12, 7);
    ctx.lineWidth = 0.9;
    ctx.stroke();
    for (let tube = 0; tube < 3; tube++) {
      ctx.save();
      ctx.translate((tube - 1) * 11, -15);
      // the hole in the lid that it stands in
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.4, 3.4, 0, 0, TAU);
      ctx.fillStyle = '#5a3a1e';
      ctx.fill();
      ctx.rotate((tube - 1) * 0.34);
      // the tube, round at its foot, with a yellow collar and its open mouth
      ctx.beginPath();
      ctx.moveTo(-4.6, -TUBE);
      ctx.lineTo(-4.6, 0);
      ctx.ellipse(0, 0, 4.6, 2.4, 0, Math.PI, 0, true);
      ctx.lineTo(4.6, -TUBE);
      ctx.closePath();
      inked(['#4a86c8', '#e2453c', '#5f9f45'][tube]);
      ctx.beginPath();
      ctx.moveTo(-5.4, -TUBE);
      ctx.lineTo(-5.4, -TUBE + 4.5);
      ctx.ellipse(0, -TUBE + 4.5, 5.4, 2.8, 0, Math.PI, 0, true);
      ctx.lineTo(5.4, -TUBE);
      ctx.closePath();
      inked('#ffc62e');
      ctx.beginPath();
      ctx.ellipse(0, -TUBE, 5.4, 2.8, 0, 0, TAU);
      inked('#ffdc6a');
      ctx.beginPath();
      ctx.ellipse(0, -TUBE, 3.2, 1.6, 0, 0, TAU);
      ctx.fillStyle = INK;
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.restore();
}

// the evening that comes over the field for them, with a few stars
function drawNight(ctx, world, night, clock) {
  ctx.fillStyle = `rgba(22, 20, 52, ${0.7 * night})`;
  ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  for (let i = 0; i < 40; i++) {
    const see = night * (0.5 + 0.35 * Math.sin(clock * (0.8 + hash(i + 500)) + i * 2.1));
    ctx.fillStyle = `rgba(232, 236, 255, ${see})`;
    ctx.beginPath();
    ctx.arc(hash(i + 300) * world.w, hash(i + 400) * world.h * 0.6, 0.8 + hash(i + 600), 0, TAU);
    ctx.fill();
  }
}

// where each spark of a burst is headed, as parts of its full spread: [across, down, second colour]
function spread(f) {
  const out = [];
  const ball = (n, r, two) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + f.seed;
      const far = r * (i % 2 ? 1 : 0.86);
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
    ball(30, 1.05, false);
    ball(18, 0.58, true);
  } else if (f.kind === 'ring') {
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * TAU;
      out.push([Math.cos(a) * 1.08, Math.sin(a) * 1.08, false]);
    }
    ball(10, 0.34, true);
  } else if (f.kind === 'heart') {
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * TAU;
      out.push([Math.sin(a) ** 3, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16, false]);
    }
  } else if (f.kind === 'star') {
    const tips = [];
    for (let k = 0; k <= 10; k++) {
      const a = -Math.PI / 2 + (k / 10) * TAU;
      const r = k % 2 ? 0.48 : 1.15;
      tips.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    outline(tips, 4, false);
  } else if (f.kind === 'crown') {
    outline([[-0.95, 0.55], [-1.1, -0.55], [-0.52, -0.05], [0, -0.9], [0.52, -0.05], [1.1, -0.55], [0.95, 0.55], [-0.95, 0.55]], 8, false);
    outline([[-0.93, 0.3], [0.93, 0.3]], 14, false);
    for (const [x, y] of [[-1.1, -0.72], [0, -1.08], [1.1, -0.72]]) out.push([x, y, true]);
  } else ball(f.kind === 'willow' ? 34 : 36, 1, false);
  return out;
}

function drawRocket(ctx, world, f) {
  const m = mouth(world, f.pad, f.tube);
  // it leaves the tube the way the tube points, and bends to where it is going
  const lead = world.h * 0.24;
  const cx = m.x + Math.sin(m.a) * lead;
  const cy = m.y - Math.cos(m.a) * lead;
  const at = (t) => {
    const u = ease(t / RISE);
    const v = 1 - u;
    return [v * v * m.x + 2 * v * u * cx + u * u * f.x, v * v * m.y + 2 * v * u * cy + u * u * f.y];
  };
  if (f.t < 0.18) glow(ctx, m.x, m.y, 20, '255, 220, 150', 1 - f.t / 0.18);
  const list = [];
  for (let i = 0; i < 6; i++) {
    const a = at(Math.max(0, f.t - (i + 1) * 0.035));
    const b = at(Math.max(0, f.t - i * 0.035));
    list.push([a[0], a[1], b[0], b[1], 3.2 - i * 0.46]);
  }
  drops(ctx, list, f.rgb, 0.95);
  const [x, y] = at(f.t);
  glow(ctx, x, y, 15, f.rgb, 0.7);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, 2.2, 0, TAU);
  ctx.fill();
}

function drawWork(ctx, world, f) {
  if (f.t < 0) return;
  if (f.t < RISE) {
    drawRocket(ctx, world, f);
    return;
  }
  const e = f.t - RISE;
  const R = 118 * f.size;
  const fade = clamp01((f.life - e) / 0.7);
  const willow = f.kind === 'willow';
  const crown = f.kind === 'crown';
  const drop = willow ? 48 : crown ? 5 : 20;
  const lag = willow ? 0.5 : crown ? 0.07 : 0.27;
  const at = (v, t) => {
    const out = 1 - Math.exp(-3.6 * t);
    return [f.x + v[0] * R * out, f.y + v[1] * R * out + drop * t * t];
  };
  // one short flash, and a faint wash of its colour behind
  if (e < 0.3) glow(ctx, f.x, f.y, R * (0.35 + e), '255, 250, 225', 0.8 * (1 - e / 0.3));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter'; // (light on light, so that it shines out of the dusk)
  glow(ctx, f.x, f.y, R * 1.4, f.rgb, 0.42 * fade);
  const sparks = spread(f);
  const tips = [];
  for (const two of [false, true]) {
    const list = [];
    for (const v of sparks) {
      if (!!v[2] !== two) continue;
      const a = at(v, Math.max(0, e - lag));
      const b = at(v, e);
      list.push([a[0], a[1], b[0], b[1], (crown ? 3.6 : 3) * (0.45 + 0.55 * fade)]);
      tips.push(b);
    }
    // (a light round each, wide and faint and then close and bright)
    if (!f.lite) drops(ctx, list.map(([a, b, c, d, r]) => [a, b, c, d, r * 3.6]), two ? f.rgb2 : f.rgb, 0.17 * fade);
    drops(ctx, list.map(([a, b, c, d, r]) => [a, b, c, d, r * 2]), two ? f.rgb2 : f.rgb, 0.34 * fade);
    drops(ctx, list, two ? f.rgb2 : f.rgb, fade);
    for (let i = 0; i < list.length; i += f.lite ? 3 : 1) glow(ctx, list[i][2], list[i][3], (f.lite ? 13 : 9) * f.size, two ? f.rgb2 : f.rgb, 0.75 * fade);
  }
  // white hot at the tips while they are fresh
  if (e < 0.55) {
    ctx.fillStyle = `rgba(255, 255, 255, ${1 - e / 0.55})`;
    ctx.beginPath();
    for (const [x, y] of tips) {
      ctx.moveTo(x + 1.5, y);
      ctx.arc(x, y, 1.5, 0, TAU);
    }
    ctx.fill();
  }
  // a few twinkles left as it dies
  if (e > 0.7) {
    ctx.fillStyle = `rgba(255, 252, 230, ${fade})`;
    for (let i = 3; i < tips.length; i += 7) {
      const r = 6 * Math.sin(e * 7 + i);
      if (r > 1) twinkle(ctx, tips[i][0], tips[i][1] + 6, r);
    }
  }
  ctx.restore();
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
