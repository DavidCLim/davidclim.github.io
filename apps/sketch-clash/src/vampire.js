// The Vampire. He gets in close in a way nobody can stop:
//   the bats    he bursts into a flock of them, which nothing can touch, and they pour over walls and water to right
//               behind an enemy, where he is himself again. He does it to get to his prey, and to be gone when hit
//   the bite    from right behind them, great bat's wings open round the pair, his cape wraps round, and he sinks his
//               fangs in. They go pale and limp while he drinks, and it heals him (the very big don't go limp, but
//               still lose by it). His wings shield him from everyone else meanwhile. Then they snap open and he lets
//               them drop. With one enemy alone he takes less, waits longer before the next, and they soon shake off the
//               swoon and fight him while he hangs on
//   the carry   he sends his bats to seize one of them: they haul it high into the air, fly it over its friends and let
//               go. It comes down on top of them, hurting and flattening whoever it lands among. (The very big are too
//               heavy to be carried)
import { TAU, K, FEET } from './config.js?v=329';
import { WALL, WATER } from './terrain.js?v=329';
import { interrupt, tooHeavy } from './bubble.js?v=329';
import { popLamp } from './genie.js?v=329';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, q) => a + (b - a) * q;
const smooth = (q) => {
  const c = q < 0 ? 0 : q > 1 ? 1 : q;
  return c * c * (3 - 2 * c);
};

const INK = '#1c1a22';
const FINE = 1.5 * K;
const BATS = 13;

// his mouth, in art px from his middle (facing right)
export const MOUTH_AT = [7, 5];

export function resetVampireFx(world) {
  world.vmDrinkers = []; // those with their fangs in someone just now
  world.vmBits = []; // dark mist, plus signs as he heals, drops of blood, the flash of the bite, bats let loose
  world.vmPale = []; // those still pale from it
  world.vmCarries = []; // flocks off carrying somebody
  world.vmThumps = []; // where one has come down
}

const soil = (world, x, y) => !(world.terrain.at(x, y + FEET) & (WALL | WATER));
const inside = (o) => !!(o.perch && o.perch.state !== 'walk');
const prey = (o) => !o.dead && !o.buried && o.popT == null && !inside(o);

function mist(world, x, y, n, wide) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rand(-0.3, 0.3);
    world.vmBits.push({ mist: true, x: x + Math.cos(a) * rand(1, wide * 0.5), y: y + Math.sin(a) * rand(1, wide * 0.4), vx: Math.cos(a) * rand(14, 34), vy: Math.sin(a) * rand(8, 20) - 8, size: rand(4, 7), age: 0, life: rand(0.3, 0.55) });
  }
}

// ---------------------------------------------------------------- the bats
// whom to drop in behind: someone near who has few friends by them, and whom no other vampire has in a swoon already
function pickPrey(world, u, far) {
  let best = null;
  let score = -Infinity;
  for (const o of world.units) {
    if (o.side === u.side || !prey(o)) continue;
    const dist = Math.hypot(o.x - u.x, o.y - u.y);
    if (dist > far) continue;
    let by = 0;
    world.eachEnemyNear(u.side, o.x, o.y, 46, (p) => {
      if (p !== o && prey(p) && Math.hypot(p.x - o.x, p.y - o.y) < 46) by++;
    });
    // (there is only room for one at their back)
    const s = -by * 0.8 - dist / 130 - (o.sipped && o.sipped !== u ? 3 : 0);
    if (s > score) {
      score = s;
      best = o;
    }
  }
  return best;
}

// how far behind them his middle is when his fangs are in
const gapFor = (u, o) => u.def.bite.gap + Math.max(0, (o.def.radius || 6) - 6) * 0.9;

// right at their back, if there is room to stand there
function atBack(world, u, o, face = o.facing || 1) {
  const x = o.x - face * gapFor(u, o);
  const y = o.y + 0.4;
  return x > 8 && x < world.w - 8 && soil(world, x, y) ? { x, y } : null;
}

// a clear spot just beyond them, going the way he is going (or as near to that as there is room)
function behind(world, u, o) {
  const m = u.def.bats;
  const away = Math.atan2(o.y - u.y, o.x - u.x);
  for (const turn of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, Math.PI]) {
    const x = clamp(o.x + Math.cos(away + turn) * (m.behind + (o.def.radius || 6)), 14, world.w - 14);
    const y = clamp(o.y + Math.sin(away + turn) * (m.behind + (o.def.radius || 6)) * 0.75, 24, world.h - 14);
    if (soil(world, x, y) && Math.hypot(x - o.x, y - o.y) > 14) return { x, y };
  }
  return null;
}

// `swoop`: just a quick flit round to their back, to bite
function takeWing(world, u, o, swoop = false) {
  const m = u.def.bats;
  const t = swoop ? m.swoop : m;
  const back = atBack(world, u, o);
  const to = back || behind(world, u, o) || { x: u.x, y: u.y };
  const dist = Math.hypot(to.x - u.x, to.y - u.y);
  endBite(world, u);
  interrupt(u);
  u.calling = 0;
  const bend = (swoop ? rand(10, 18) : rand(26, 48)) * (Math.random() < 0.5 ? -1 : 1);
  u.flight = { t: 0, burst: t.burst, fly: clamp(dist / m.speed, t.least, t.most), form: t.form, from: { x: u.x, y: u.y }, to, bend, after: o, bite: !!back, seed: rand(0, TAU) };
  u.buried = true; // (nothing can see them, aim at them or hurt them)
  u.kx = u.ky = 0;
  u.burn = u.poison = u.slow = 0;
  if (!swoop) u.batCd = rand(m.cooldown[0], m.cooldown[1]);
  mist(world, u.x, u.y, swoop ? 5 : 9, 16);
  if (world.sfx) world.sfx('whoosh', u.x);
}

// where the flock has got to, `t` seconds after he burst
function flockAt(world, f, t) {
  const q = smooth((t - f.burst) / f.fly);
  const dx = f.to.x - f.from.x;
  const dy = f.to.y - f.from.y;
  const len = Math.hypot(dx, dy) || 1;
  const out = Math.sin(q * Math.PI) * f.bend;
  return {
    x: clamp(f.from.x + dx * q - (dy / len) * out, 8, world.w - 8),
    y: clamp(f.from.y + dy * q + (dx / len) * out * 0.7, 16, world.h - 10),
  };
}

function winging(world, u, dt) {
  const f = u.flight;
  f.t += dt;
  // (the flock keeps making for their back, however they move)
  if (f.bite && f.after && prey(f.after)) f.to = atBack(world, u, f.after) || f.to;
  const at = flockAt(world, f, f.t);
  u.x = at.x;
  u.y = at.y;
  u.moving = false;
  u.kx = u.ky = 0;
  // where it was a moment ago, for the stragglers
  f.trail = [at];
  for (let i = 1; i <= 4; i++) f.trail.push(flockAt(world, f, Math.max(0, f.t - i * 0.045)));
  if (f.t < f.burst + f.fly + f.form) return;
  u.x = f.to.x;
  u.y = f.to.y;
  u.flight = null;
  u.buried = false;
  u.reform = 0.24;
  u.drainCd = Math.min(u.drainCd || 0, 0.08);
  const o = f.after;
  if (o && !o.dead && Math.abs(o.x - u.x) > 2) u.facing = o.x > u.x ? 1 : -1;
  u.target = o && !o.dead ? o : null;
  mist(world, u.x, u.y, 8, 14);
  if (world.sfx) world.sfx('pop', u.x);
  // straight on to the bite, if he has come down at their back
  if (f.bite && o && u.drainCd <= 0.08 && biteable(o, u)) {
    const back = atBack(world, u, o);
    if (back && Math.hypot(back.x - u.x, back.y - u.y) < 10) latch(world, u, o);
  }
}

// ---------------------------------------------------------------- the bite
const free = (o) => prey(o) && !o.swept && !o.mired;
const biteable = (o, u) => free(o) && !o.latched && (!o.sipped || o.sipped === u);

// hold the two of them in their places: he right at their back, up on his toes and leaning in over them; they, if they
// have gone limp, sagging back against him
function clasp(u) {
  const s = u.sip;
  const o = s.o;
  const m = u.def.bite;
  // (the very big turn as they please, and he goes round with them; anyone else is held just as he caught them)
  const face = s.heavy ? o.facing || s.face : s.face;
  const grown = smooth(s.t / 0.16);
  s.face = face;
  u.x = o.x - face * gapFor(u, o);
  u.y = o.y + 0.4;
  u.facing = face;
  u.kx = u.ky = 0;
  u.moving = false;
  u.roll = face * 0.34 * grown;
  s.lift = (m.lift + Math.max(0, (o.def.radius || 6) - 6) * 0.9) * grown;
  if (!s.heavy) {
    o.facing = face;
    o.kx = o.ky = 0;
  }
  if (s.swoons) {
    o.moving = false;
    o.dazed = Math.max(o.dazed || 0, 0.1);
  }
  if (!s.heavy) o.roll = -face * 0.2 * grown;
  o.pale = Math.max(o.pale || 0, smooth(s.t / (m.time * 0.8)));
}

// where the fangs go in
const neckOf = (u) => ({ x: u.sip.o.x - u.sip.face * 3.6, y: u.sip.o.y - 4.5 });

function drink(world, u, amount) {
  const o = u.sip.o;
  const got = Math.min(o.hp, amount * (u.sip.alone ? u.def.bite.alone : 1));
  // (a quiet kind of hurt: no white flash, or they would blink the whole time)
  world.hurt(o, got, o.x, o.y, 'poison', u);
  if (u.hp < u.def.hp) {
    u.hp = Math.min(u.def.hp, u.hp + got * u.def.bite.heal);
    u.vmHp = u.hp;
    world.vmBits.push({ plus: true, x: u.x + rand(-7, 5), y: u.y - rand(10, 15), vx: rand(-5, 5), vy: -rand(14, 22), size: rand(1.8, 2.6), age: 0, life: rand(0.55, 0.8) });
  }
  // drops spurt from the bite and are drawn back into his mouth
  const neck = neckOf(u);
  for (let i = 0; i < 4; i++) {
    const a = -Math.PI / 2 + rand(-1.5, 1.5);
    world.vmBits.push({ drop: true, x: neck.x, y: neck.y, ax: neck.x, ay: neck.y, ox: neck.x + Math.cos(a) * rand(7, 15), oy: neck.y + Math.sin(a) * rand(7, 15), by: u, vx: 0, vy: 0, size: rand(1.2, 2), age: -i * 0.035, life: rand(0.3, 0.42) });
  }
}

function latch(world, u, o) {
  if (o.lamped) {
    popLamp(world, o);
    return false;
  }
  if (!biteable(o, u)) return false;
  const swoons = !tooHeavy(o);
  if (swoons) interrupt(o);
  o.sipped = u;
  o.latched = u.latched = true; // (the two are pressed together: nothing shoves them apart)
  // who else is about? Nobody, and it is only the two of them; the more there are, the closer he wraps his wings
  const m = u.def.bite;
  let others = 0;
  for (const p of world.units) if (p !== o && p.side !== u.side && !p.dead && !p.buried && Math.hypot(p.x - o.x, p.y - o.y) < m.company) others++;
  const shield = lerp(m.shield[0], m.shield[1], clamp((others - m.crowd[0]) / (m.crowd[1] - m.crowd[0]), 0, 1));
  u.sip = { o, t: 0, tick: m.every, face: o.facing || 1, heavy: !swoons, swoons, lift: 0, alone: !others, shield };
  world.vmDrinkers.push(u);
  if (!world.vmPale.includes(o)) world.vmPale.push(o);
  clasp(u);
  const neck = neckOf(u);
  world.vmBits.push({ chomp: true, x: neck.x, y: neck.y, face: u.sip.face, vx: 0, vy: 0, age: 0, life: 0.3 });
  drink(world, u, u.def.bite.chomp);
  if (world.sfx) {
    world.sfx('hit', u.x);
    world.sfx('magic', u.x);
  }
  return true;
}

function endBite(world, u) {
  const s = u.sip;
  if (!s) return;
  const o = s.o;
  u.sip = null;
  u.latched = false;
  u.roll = 0;
  u.drainCd = rand(u.def.bite.cooldown[0], u.def.bite.cooldown[1]) + (s.alone ? u.def.bite.wait : 0);
  if (o.sipped === u) {
    o.sipped = null;
    o.latched = false;
    if (!s.heavy) {
      o.roll = 0;
      // (they come round seeing stars)
      if (!o.dead) o.dazed = Math.max(o.dazed || 0, u.def.bite.reel);
    }
  }
  if (u.dead) return;
  u.satisfied = 0.7;
  // the wings snap open, and a few bats burst out from between them
  world.vmBits.push({ wings: true, x: (u.x + o.x) / 2, y: o.y, face: s.face, big: bigness(o), vx: 0, vy: 0, age: 0, life: 0.26 });
  for (let i = 0; i < 4; i++) {
    const a = -Math.PI / 2 + (i - 1.5) * 0.75;
    world.vmBits.push({ bat: true, x: (u.x + o.x) / 2, y: o.y - 8, vx: Math.cos(a) * rand(45, 75), vy: Math.sin(a) * rand(35, 65), seed: rand(0, TAU), size: rand(0.55, 0.78), age: 0, life: rand(0.45, 0.65) });
  }
  if (world.sfx) world.sfx('whoosh', u.x);
}

// false once he has let go
function biting(world, u, dt) {
  const m = u.def.bite;
  const s = u.sip;
  const o = s.o;
  // (dead, taken from him, or got away)
  if (!free(o) || o.sipped !== u || Math.hypot(o.x - u.x, o.y - u.y) > m.reach) {
    endBite(world, u);
    return false;
  }
  s.t += dt;
  s.tick -= dt;
  // one with nobody by shakes the swoon off, and fights back with him still on their back
  if (s.alone && s.swoons && s.t >= m.struggle) {
    s.swoons = false;
    if (o.dazed <= 0.1) o.dazed = 0;
  }
  clasp(u);
  if (s.tick <= 0) {
    s.tick = m.every;
    drink(world, u, m.damage * rand(0.9, 1.1));
  }
  if (s.t < m.time && !o.dead) return true;
  endBite(world, u);
  return false;
}

// ---------------------------------------------------------------- the carry
// can the bats get hold of them just now (not the very big, nor one up in a tower, in another's grip or being bitten)
const liftable = (o) => prey(o) && !o.lamped && !tooHeavy(o) && !o.leap && !o.swept && !o.mired && !o.vined && !o.latched && !o.sipped && !o.dancing && !(o.slip > 0) && !(o.rise !== undefined && o.rise < 1);

// whom to seize, and where to drop them: someone near, and the thickest knot of their friends the bats can reach with
// them. With no friends about, they go straight up and straight down again
function pickCarry(world, u) {
  const m = u.def.carry;
  const near = [];
  for (const o of world.units) {
    if (o.side === u.side || !liftable(o) || o.vmCarried > world.clock) continue;
    const far = Math.hypot(o.x - u.x, o.y - u.y);
    if (far <= m.range) near.push({ o, far });
  }
  near.sort((a, b) => a.far - b.far);
  let best = null;
  let score = -Infinity;
  for (const { o, far } of near.slice(0, 8)) {
    let drop = { x: o.x, y: o.y, n: 0 };
    let tried = 0;
    world.eachEnemyNear(u.side, o.x, o.y, m.reach, (p) => {
      if (tried >= 14 || p === o || !prey(p)) return;
      const d = Math.hypot(p.x - o.x, p.y - o.y);
      // (it has to be a real flight: dropping them where they stood would be no use)
      if (d > m.reach || d < m.splash * 0.8 || !soil(world, p.x, p.y)) return;
      tried++;
      let n = 0;
      world.eachEnemyNear(u.side, p.x, p.y, m.splash + 14, (q) => {
        if (q !== o && prey(q) && Math.hypot(q.x - p.x, q.y - p.y) <= m.splash) n++;
      });
      if (n > drop.n) drop = { x: p.x, y: p.y, n };
    });
    const mine = drop.n * 10 - far / 30;
    if (mine > score) {
      score = mine;
      best = { o, x: drop.x, y: drop.y, n: drop.n };
    }
  }
  return best;
}

function sendBats(world, u, plan) {
  const m = u.def.carry;
  const o = plan.o;
  const dist = Math.hypot(plan.x - o.x, plan.y - o.y);
  world.vmCarries.push({ carry: true, o, toX: plan.x, toY: plan.y, alone: !plan.n, age: 0, fly: clamp(dist / m.speed, m.least, m.most), taken: false, dropped: false, fromX: 0, fromY: 0, endAt: null, grip: { x: o.x, y: o.y, up: 0 }, fx: u.x, fy: u.y - 4, home: { x: u.x, y: u.y - 4 }, seed: rand(0, TAU), spec: m, side: u.side, owner: u });
  mist(world, u.x, u.y - 3, 5, 12);
  if (world.sfx) world.sfx('whoosh', u.x);
}

// when each part of a carry ends, in seconds from the bats leaving him
function legs(c) {
  const m = c.spec;
  const reach = m.out;
  const lift = reach + m.grab + m.lift;
  const fly = lift + c.fly;
  const fall = fly + m.fall;
  return { reach, grab: reach + m.grab, lift, fly, fall };
}

function release(world, c) {
  const o = c.o;
  if (o.swept !== c) return false;
  o.swept = null;
  o.lift = 0;
  o.roll = 0;
  if (o.dazed <= 0.1) o.dazed = 0;
  o.vmCarried = world.clock + c.spec.again;
  return true;
}

// the bats give up (or have let go) and start for home
function quit(world, c) {
  release(world, c);
  if (c.endAt === null) c.endAt = c.age;
}

// down they come, on whoever is underneath
function thump(world, c) {
  const m = c.spec;
  const o = c.o;
  c.dropped = true;
  o.x = c.toX;
  o.y = c.toY;
  release(world, c);
  c.endAt = c.age;
  const u = c.owner;
  if (!o.dead) {
    o.dazed = Math.max(o.dazed || 0, m.daze);
    world.hurt(o, m.damage * rand(0.9, 1.1), o.x, o.y, undefined, u);
  }
  world.eachEnemyNear(c.side, c.toX, c.toY, m.splash + 20, (p) => {
    const dx = p.x - c.toX;
    const dy = p.y - c.toY;
    const far = Math.hypot(dx, dy);
    if (p === o || p.dead || p.buried || far > m.splash + p.def.radius) return;
    if (p.lamped) {
      popLamp(world, p);
      return;
    }
    // (so soon after another has been dropped among them, it knocks them about less)
    const less = p.vmFlat > world.clock ? m.stack : 1;
    p.vmFlat = world.clock + 2.5;
    if (!p.def.noKnock && !p.swept && !p.vined && !p.latched) {
      const a = far > 1 ? Math.atan2(dy, dx) : rand(0, TAU);
      p.kx += Math.cos(a) * m.knock * less;
      p.ky += Math.sin(a) * m.knock * 0.7 * less;
      if (!tooHeavy(p) && less === 1) p.dazed = Math.max(p.dazed || 0, m.daze);
    }
    world.hurt(p, m.crush * less * rand(0.9, 1.1), p.x, p.y, undefined, u);
  });
  const ground = c.toY + FEET;
  world.vmThumps.push({ x: c.toX, y: ground, age: 0, life: 0.42 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + rand(-0.2, 0.2);
    world.puffs.push({ x: c.toX + Math.cos(a) * 8, y: ground + Math.sin(a) * 3.6, vx: Math.cos(a) * rand(30, 62), vy: Math.sin(a) * rand(12, 22) - rand(3, 12), age: 0, life: rand(0.35, 0.6), size: rand(2.4, 4.4), dust: true });
  }
  if (world.sfx) world.sfx('slam', c.toX);
}

// false once the bats are home
function carrying(world, c, dt) {
  const m = c.spec;
  const o = c.o;
  const u = c.owner;
  const t = legs(c);
  const was = c.age;
  c.age += dt;
  // (home is wherever he is now; if he is gone, wherever he was last seen)
  if (!u.dead && !u.flight) c.home = { x: u.x, y: u.y - 4 - (u.sip ? u.sip.lift : 0) };
  if (c.endAt !== null) return c.age - c.endAt < m.back;
  if (!c.taken) {
    if (o.dead || o.buried) {
      quit(world, c);
      return true;
    }
    // making for them, wherever they have got to
    c.grip = { x: o.x, y: o.y, up: 0 };
    if (c.age < t.reach) return true;
    // with nobody to drop them on, it is straight up from where they are caught, and straight back down
    if (c.alone) {
      c.toX = o.x;
      c.toY = o.y;
    }
    // (never one to be let go over water or into a wall)
    if (!liftable(o) || !soil(world, c.toX, c.toY)) {
      quit(world, c);
      return true;
    }
    interrupt(o);
    o.swept = c;
    o.dazed = Math.max(o.dazed || 0, 0.1);
    c.taken = true;
    c.fromX = o.x;
    c.fromY = o.y;
    if (world.sfx) world.sfx('hit', o.x);
    return true;
  }
  // (shot out of their grasp, or something else has them)
  if (o.dead || o.buried || o.swept !== c) {
    quit(world, c);
    return true;
  }
  o.moving = false;
  o.kx = o.ky = 0;
  o.dazed = Math.max(o.dazed || 0, 0.1);
  const heave = smooth((c.age - t.grab) / m.lift);
  const across = smooth((c.age - t.lift) / c.fly);
  const down = clamp((c.age - t.fly) / m.fall, 0, 1);
  o.x = lerp(c.fromX, c.toX, across);
  o.y = lerp(c.fromY, c.toY, across);
  // up in jerks as the wings beat, a swoop higher on the way over, then straight down
  const high = m.high * heave + Math.sin(across * Math.PI) * 9 + (heave < 1 ? Math.sin(heave * Math.PI * 4) * 2.4 * (1 - heave) : Math.sin(c.age * 15) * 1.6);
  o.lift = high * (1 - down * down);
  o.roll = Math.sin(c.age * 7.4) * 0.3 * heave * (1 - down) + down * 1.1;
  if (down <= 0) c.grip = { x: o.x, y: o.y, up: o.lift };
  if (was < t.fall && c.age >= t.fall) thump(world, c);
  return true;
}

// where each bat takes hold, about the middle of whoever they have
const HOLDS = [[-9.6, -11.6], [9.6, -11.6], [-3.6, -15.4], [3.6, -15.4], [-13, -4.4], [13, -4.4], [-9, -21], [9, -21], [0, -23.4]];

function batOf(c, i) {
  const m = c.spec;
  const [hx, hy] = HOLDS[i % HOLDS.length];
  const big = 1 + Math.max(0, (c.o.def.radius || 6) - 6) * 0.07;
  // gripping on, and straining
  const tug = Math.sin(c.age * 19 + i * 2.1) * 1.3;
  const gx = c.grip.x + hx * big + Math.cos(c.age * 11 + i) * 0.7;
  const gy = c.grip.y - c.grip.up + hy * big + tug;
  const lag = (i / m.bats) * 0.12;
  if (c.endAt !== null) {
    // off they go: scattering up, and home
    const q = smooth((c.age - c.endAt - lag) / (m.back - 0.14));
    if (q >= 1) return null;
    return [lerp(gx, c.home.x, q) + hx * Math.sin(q * Math.PI) * 1.5, lerp(gy, c.home.y, q) - Math.sin(q * Math.PI) * 20];
  }
  if (c.age < lag) return null;
  const q = smooth((c.age - lag) / (m.out - 0.12));
  return [lerp(c.fx, gx, q) + Math.sin(i * 2.9) * 12 * Math.sin(q * Math.PI), lerp(c.fy, gy, q) - Math.sin(q * Math.PI) * 18];
}

function drawCarry(ctx, c) {
  const m = c.spec;
  const flock = [];
  for (let i = 0; i < m.bats; i++) {
    const at = batOf(c, i);
    // (they beat hardest while they have the weight)
    if (at) flock.push([at[0], at[1], 0.6 + (i % 3) * 0.08, c.age * (c.taken && c.endAt === null ? 34 : 27) + i * 1.9]);
  }
  flock.sort((a, b) => a[1] - b[1]);
  for (const [x, y, size, beat] of flock) drawBat(ctx, x, y, size, beat);
}

// under everyone: the shadow of the one aloft, and where they are about to land
export function drawVampireGround(ctx, world) {
  if (!world.vmCarries || !world.vmCarries.length) return;
  for (const c of world.vmCarries) {
    if (!c.taken || c.endAt !== null) continue;
    const o = c.o;
    const up = clamp(c.grip.up / c.spec.high, 0, 1);
    ctx.fillStyle = `rgba(34, 24, 52, ${0.3 - 0.12 * up})`;
    ctx.beginPath();
    ctx.ellipse(o.x, o.y + FEET + 1, (o.def.radius || 6) * (1.25 - 0.45 * up), (o.def.radius || 6) * (0.4 - 0.14 * up), 0, 0, TAU);
    ctx.fill();
  }
}

// the smack of landing: a spiked white-and-gold burst along the ground, with lines flying off it
function smack(ctx, b) {
  const q = b.age / b.life;
  ctx.globalAlpha = 1 - q * q;
  const r = 6 + 17 * smooth(q * 2.1);
  ctx.beginPath();
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU + 0.17;
    const far = r * (i % 2 ? 0.58 : i % 4 ? 0.9 : 1.14);
    const x = b.x + Math.cos(a) * far;
    const y = b.y - 2 + Math.sin(a) * far * 0.5;
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = '#ffe27a';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = FINE;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(b.x, b.y - 2, r * 0.46, r * 0.22, 0, 0, TAU);
  ctx.fill();
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * (0.08 + (i / 5) * 0.84);
    const from = r * 1.15 + q * 8;
    for (const [colour, wide] of [[INK, 1.3 + FINE], ['#ffffff', 1.3]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.moveTo(b.x + Math.cos(a) * from, b.y - 3 + Math.sin(a) * from * 0.75);
      ctx.lineTo(b.x + Math.cos(a) * (from + 6 * (1 - q)), b.y - 3 + Math.sin(a) * (from + 6 * (1 - q)) * 0.75);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- the man himself
export function stepVampire(world, u, dt) {
  const d = u.def;
  u.batCd = (u.batCd === undefined ? d.bats.first : u.batCd) - dt;
  u.drainCd = (u.drainCd || 0) - dt;
  u.carryCd = (u.carryCd === undefined ? d.carry.first : u.carryCd) - dt;
  if (u.reform > 0) u.reform -= dt;
  if (u.satisfied > 0) u.satisfied -= dt;
  if (u.flight) {
    winging(world, u, dt);
    return;
  }
  const hurtNow = u.vmHp !== undefined && u.hp < u.vmHp;
  u.vmHp = u.hp;
  const t = world.acquire(u, dt);
  const speed = d.speed * u.speedMul;
  if (u.sip) {
    // badly hurt in the middle of a bite, he is off
    if (hurtNow && u.batCd <= 0 && u.hp < d.hp * d.bats.flee) {
      const o = pickPrey(world, u, d.bats.range);
      if (o) {
        takeWing(world, u, o);
        return;
      }
    }
    if (biting(world, u, dt)) {
      u.pose = 1;
      return;
    }
  }
  // sending the bats off: he rears back and flings them at the one he means. (A knock he can dodge breaks it off)
  if (u.calling > 0) {
    if (hurtNow && u.batCd <= 0) u.calling = 0;
    else {
      u.calling -= dt;
      u.pose = 1;
      if (u.calling <= 0) {
        u.calling = 0;
        // (thinking again, if things have changed)
        const plan = (u.plan && liftable(u.plan.o) ? u.plan : null) || pickCarry(world, u);
        if (plan) sendBats(world, u, plan);
      }
      return;
    }
  }
  if (t && u.carryCd <= 0) {
    const plan = pickCarry(world, u);
    if (plan) {
      u.plan = plan;
      u.calling = d.carry.call;
      u.carryCd = rand(d.carry.cooldown[0], d.carry.cooldown[1]);
      if (Math.abs(plan.o.x - u.x) > 3) u.facing = plan.o.x > u.x ? 1 : -1;
      u.pose = 1;
      if (world.sfx) world.sfx('magic', u.x);
      return;
    }
    u.carryCd = 0.3;
  }
  if (t) {
    const dx = t.x - u.x;
    const dy = t.y - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
    const near = d.bite.near + (t.def.radius || 0);
    // to the bats: to get to someone out of reach, or to be elsewhere when something hits him
    if (u.batCd <= 0 && (hurtNow || dist > near + 10)) {
      const o = pickPrey(world, u, d.bats.range);
      if (o) {
        takeWing(world, u, o);
        return;
      }
      u.batCd = 0.3;
    }
    if (dist <= near && u.drainCd <= 0) {
      // only ever from right behind: if he isn't there yet, he flits round
      const back = biteable(t, u) ? atBack(world, u, t) : null;
      if (back && !t.lamped) {
        if (Math.hypot(back.x - u.x, back.y - u.y) < 7) latch(world, u, t);
        else takeWing(world, u, t, true);
        return;
      }
      if (t.lamped) popLamp(world, t);
      u.drainCd = 0.3;
    }
    if (dist > d.holdDist) {
      u.x += (dx / dist) * speed * dt;
      u.y += (dy / dist) * speed * dt;
      u.moving = true;
    }
  } else world.marchStep(u, dt, speed * 0.85);
  if (u.moving) u.anim += dt * 7.3;
  u.pose = u.target || u.moving ? Math.min(1, u.pose + dt * 6) : Math.max(0, u.pose - dt * 5);
}

export function stepVampireFx(world, dt) {
  if (world.vmCarries.length) world.vmCarries = world.vmCarries.filter((c) => carrying(world, c, dt));
  for (const b of world.vmThumps) b.age += dt;
  if (world.vmThumps.some((b) => b.age >= b.life)) world.vmThumps = world.vmThumps.filter((b) => b.age < b.life);
  // (one who has died or been seized lets go; the rest hold on, wherever the day's shoving has put them)
  if (world.vmDrinkers.length) {
    world.vmDrinkers = world.vmDrinkers.filter((u) => {
      if (!u.sip) return false;
      if (u.dead || u.swept || u.dazed > 0 || u.sip.o.dead || u.sip.o.swept) {
        endBite(world, u);
        return false;
      }
      clasp(u);
      return true;
    });
  }
  // the colour comes back to those he has let go
  if (world.vmPale.length) {
    world.vmPale = world.vmPale.filter((o) => {
      if (o.latched) return true;
      o.pale = Math.max(0, (o.pale || 0) - dt * 0.7);
      return o.pale > 0 && !o.dead;
    });
  }
  if (!world.vmBits.length) return;
  for (const b of world.vmBits) {
    b.age += dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.mist || b.bat) {
      b.vx *= 1 - Math.min(1, dt * (b.mist ? 4 : 1.6));
      b.vy *= 1 - Math.min(1, dt * (b.mist ? 4 : 1.6));
    }
  }
  world.vmBits = world.vmBits.filter((b) => b.age < b.life);
}

// ---------------------------------------------------------------- drawing
// A little bat, facing out of the page. `beat` turns round as its wings go up and down
export function drawBat(ctx, x, y, size, beat) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.lineJoin = 'round';
  const line = FINE / size;
  const up = Math.sin(beat) * 3.6;
  ctx.fillStyle = '#4b3570';
  ctx.strokeStyle = INK;
  ctx.lineWidth = line;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 1.2, -1.4);
    ctx.quadraticCurveTo(side * 4.6, -4.6 - up * 0.7, side * 8.6, -2.4 - up);
    // its scalloped under edge
    ctx.quadraticCurveTo(side * 6.9, -1.6 - up * 0.6, side * 6.4, 0.6 - up * 0.55);
    ctx.quadraticCurveTo(side * 5, -0.8 - up * 0.4, side * 3.9, 1.3 - up * 0.25);
    ctx.quadraticCurveTo(side * 2.7, 0.1, side * 1.1, 1.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#34234f';
  ctx.beginPath();
  ctx.moveTo(-2, -1.6);
  ctx.lineTo(-2.3, -4.9);
  ctx.lineTo(-0.4, -2.9);
  ctx.lineTo(0.4, -2.9);
  ctx.lineTo(2.3, -4.9);
  ctx.lineTo(2, -1.6);
  ctx.bezierCurveTo(2.9, 1, 1.4, 3, 0, 3);
  ctx.bezierCurveTo(-1.4, 3, -2.9, 1, -2, -1.6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff6a7e';
  ctx.beginPath();
  ctx.arc(-0.85, -0.7, 0.56, 0, TAU);
  ctx.arc(0.85, -0.7, 0.56, 0, TAU);
  ctx.fill();
  ctx.restore();
}

// him as a flock: it bursts outward from where he stood, streams along its way, and draws together where he'll be again
export function drawFlock(ctx, dpr, u) {
  const f = u.flight;
  if (!f || !f.trail) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const end = f.burst + f.fly + f.form;
  const opening = smooth(f.t / (f.burst + 0.12));
  const closing = smooth((end - f.t) / (f.form + 0.12));
  const spread = 3 + 17 * Math.min(opening, closing);
  ctx.fillStyle = 'rgba(34, 24, 52, 0.18)';
  ctx.beginPath();
  ctx.ellipse(u.x, u.y + FEET + 1, 6 + spread * 0.55, 2 + spread * 0.14, 0, 0, TAU);
  ctx.fill();
  const flock = [];
  for (let i = 0; i < BATS; i++) {
    // each has its own place wheeling round the middle, and some lag a little behind
    const lag = f.trail[Math.min(f.trail.length - 1, i % 5)];
    const a = f.seed + i * 2.4 + f.t * (7 + (i % 4) * 1.3) * (i % 2 ? 1 : -1);
    const out = spread * (0.28 + ((i * 7) % BATS) / BATS * 0.95);
    flock.push([lag.x + Math.cos(a) * out * 1.2, lag.y - 3 + Math.sin(a) * out * 0.62 + Math.sin(f.t * 9 + i) * 1.6, 0.68 + (i % 3) * 0.15, f.t * 27 + i * 1.9]);
  }
  flock.sort((a, b) => a[1] - b[1]);
  const show = clamp((end - f.t) / 0.1, 0, 1);
  ctx.globalAlpha = show;
  for (const [x, y, size, beat] of flock) drawBat(ctx, x, y, size * (0.6 + 0.4 * Math.min(opening, 1)), beat);
  ctx.globalAlpha = 1;
}

// a stout plus sign, `r` from its middle to the end of an arm
function plus(ctx, x, y, r) {
  const t = r * 0.36; // half as thick as an arm is across
  ctx.beginPath();
  for (const [i, [px, py]] of [[-t, -r], [t, -r], [t, -t], [r, -t], [r, t], [t, t], [t, r], [-t, r], [-t, t], [-r, t], [-r, -t], [-t, -t]].entries()) {
    if (i) ctx.lineTo(x + px, y + py);
    else ctx.moveTo(x + px, y + py);
  }
  ctx.closePath();
}

// ---------------------------------------------------------------- the wrap round them
const bigness = (o) => 1 + Math.max(0, (o.def.radius || 6) - 6) * 0.09;

// how big they are beside the pair
const SPAN = 0.7;

// One great bat's wing, spreading out to the right from its root
function wing(ctx) {
  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(0, 3);
    ctx.quadraticCurveTo(3, -11, 13, -18.5);
    ctx.quadraticCurveTo(23, -24, 35, -13.5);
    // the three points of its trailing edge
    ctx.quadraticCurveTo(27.6, -12.4, 28.2, -0.6);
    ctx.quadraticCurveTo(22.4, -7.4, 18.4, 4.4);
    ctx.quadraticCurveTo(13.6, -1.4, 8.4, 10.4);
    ctx.quadraticCurveTo(4.6, 6, 0, 9);
    ctx.closePath();
  };
  shape();
  ctx.fillStyle = '#1f1828';
  ctx.fill();
  ctx.save();
  shape();
  ctx.clip();
  const f = ctx.createLinearGradient(4, 8, 28, -18);
  f.addColorStop(0, '#b01c3a');
  f.addColorStop(1, '#58102a');
  ctx.fillStyle = f;
  ctx.beginPath();
  ctx.moveTo(2, 4);
  ctx.quadraticCurveTo(5, -8, 13.6, -15);
  ctx.quadraticCurveTo(22, -20, 31, -13.4);
  ctx.quadraticCurveTo(25, -13, 26.4, -3.6);
  ctx.quadraticCurveTo(21, -10, 17.4, 1);
  ctx.quadraticCurveTo(13, -4, 8.6, 6.4);
  ctx.quadraticCurveTo(5, 3, 2, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // its finger bones, and the little claw at the bend
  ctx.strokeStyle = '#1f1828';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (const [x, y, cx, cy] of [[28.2, -0.6, 23, -15], [18.4, 4.4, 17, -11], [8.4, 10.4, 11, -8]]) {
    ctx.moveTo(13, -17.4);
    ctx.quadraticCurveTo(cx, cy, x, y);
  }
  ctx.stroke();
  shape();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8 * K;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(12, -18);
  ctx.quadraticCurveTo(12.6, -23.4, 17, -23.6);
  ctx.quadraticCurveTo(14.6, -21.6, 15.4, -19.2);
  ctx.closePath();
  ctx.fillStyle = '#e9e2f6';
  ctx.fill();
  ctx.lineWidth = FINE * 0.8;
  ctx.stroke();
}

function wings(ctx, x, y, face, big, open, flex, alpha) {
  ctx.globalAlpha = alpha;
  // (the one on his side of them is the greater)
  for (const side of [-face, face]) {
    ctx.save();
    ctx.translate(x + side * 1.5, y);
    ctx.scale(side * big * SPAN * (side === -face ? 1.04 : 0.9) * open, big * SPAN * (0.4 + 0.6 * open));
    ctx.rotate(flex + (1 - open) * 0.7);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    wing(ctx);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// the two small bats and the red motes that wheel round the pair; `front` picks the half of their way that is nearer
function wheel(ctx, x, ground, big, t, front, show) {
  for (let i = 0; i < 2; i++) {
    const a = t * 4.2 + i * Math.PI;
    if ((Math.sin(a) > 0) !== front) continue;
    ctx.globalAlpha = show;
    drawBat(ctx, x + Math.cos(a) * 24 * big, ground - 15 * big + Math.sin(a) * 6 + Math.sin(t * 7 + i * 3) * 2, 0.55, t * 26 + i * 2);
  }
  for (let i = 0; i < 5; i++) {
    const p = (t * 0.9 + i / 5) % 1;
    const a = p * TAU * 1.4 + i * 2.3;
    if ((Math.sin(a) > 0) !== front) continue;
    ctx.globalAlpha = Math.sin(p * Math.PI) * show;
    const mx = x + Math.cos(a) * (19 - p * 6) * big;
    const my = ground - p * 27 * big + Math.sin(a) * 4;
    ctx.fillStyle = '#ff3a5c';
    ctx.beginPath();
    ctx.arc(mx, my, 1.5 - p * 0.5, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

const clasped = (u) => {
  const s = u.sip;
  const o = s.o;
  const t = s.t;
  const q = Math.min(1, t / 0.28);
  return {
    o, t, face: s.face, big: bigness(o),
    x: (u.x + o.x) / 2,
    ground: o.y + FEET + 1,
    // out with a snap, a little past, and back
    open: 1 - Math.cos(q * Math.PI * 2.4) * (1 - q) ** 1.6,
    beat: (1 - ((u.def.bite.every - s.tick) / u.def.bite.every) % 1) ** 2,
  };
};

// behind the pair: a dark red glow that throbs like a heartbeat, and the great wings
export function drawBiteBack(ctx, dpr, u) {
  if (!u.sip || u.dead) return;
  const c = clasped(u);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const show = Math.min(1, c.t / 0.12);
  const beat = clamp(1 - (u.def.bite.every - u.sip.tick) / 0.16, 0, 1);
  const r = (21 + 5 * beat) * c.big;
  const glow = ctx.createRadialGradient(c.x, c.o.y - 5, 2, c.x, c.o.y - 5, r);
  glow.addColorStop(0, `rgba(190, 20, 56, ${(0.4 + 0.25 * beat) * show})`);
  glow.addColorStop(1, 'rgba(120, 10, 50, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(c.x, c.o.y - 5, r, 0, TAU);
  ctx.fill();
  // they draw in round the two of them as he drinks
  const draw = smooth(c.t / u.def.bite.time);
  wings(ctx, c.x, c.o.y - 4, c.face, c.big, c.open * (1 - 0.08 * draw), Math.sin(c.t * 5) * 0.045 + draw * 0.1 - beat * 0.05, 1);
  wheel(ctx, c.x, c.ground, c.big, c.t, false, show);
}

// in front of the pair: the hem of his cape wrapped round from behind
export function drawBiteFront(ctx, dpr, u) {
  if (!u.sip || u.dead) return;
  const c = clasped(u);
  const f = c.face;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const round = smooth(c.t / 0.24);
  const o = c.o;
  const g = c.ground;
  const w = c.big;
  const backX = u.x - f * 6.2 * w;
  const tipX = u.x + (o.x + f * 7.4 * w - u.x) * round;
  const tipY = o.y + 3.4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(backX, u.y - 1);
  ctx.bezierCurveTo(backX - f * 1.6, g - 2, u.x - f * 2, g + 1.4, (u.x + tipX) / 2, g + 0.6);
  ctx.quadraticCurveTo(tipX - f * 2, g + 0.4, tipX, tipY);
  // the inner edge, coming back
  ctx.quadraticCurveTo(tipX - f * 4, o.y + 7, (u.x + tipX) / 2, o.y + 6.4);
  ctx.quadraticCurveTo(u.x - f * 1.4, o.y + 5.6, backX, u.y - 1);
  ctx.closePath();
  ctx.fillStyle = '#201929';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8 * K;
  ctx.stroke();
  // its red lining turned out along the top edge
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.quadraticCurveTo(tipX - f * 4, o.y + 7, (u.x + tipX) / 2, o.y + 6.4);
  ctx.quadraticCurveTo(u.x - f * 1.4, o.y + 5.6, backX, u.y - 1);
  ctx.lineCap = 'round';
  for (const [colour, wide] of [[INK, 1.7 + FINE], ['#d3213f', 1.3]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = wide;
    ctx.stroke();
  }
  wheel(ctx, c.x, c.ground, c.big, c.t, true, Math.min(1, c.t / 0.12));
}

// a drop of blood, pointed behind, the way it is going
function droplet(ctx, x, y, r, ang) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.moveTo(-r * 2.3, 0);
  ctx.quadraticCurveTo(-r * 0.5, -r, 0, -r);
  ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
  ctx.quadraticCurveTo(-r * 0.5, r, -r * 2.3, 0);
  ctx.closePath();
  ctx.fillStyle = '#e81f45';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = FINE * 0.7;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

// the flash as the fangs go in: a spiked red burst, and two white fangs flashing down through it
function chomp(ctx, b) {
  const q = b.age / b.life;
  const fade = 1 - q * q;
  ctx.globalAlpha = fade;
  const r = 2.4 + 5.2 * smooth(q * 2.2);
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + 0.2;
    const far = r * (i % 2 ? 0.45 : i % 4 ? 0.86 : 1.18);
    if (i) ctx.lineTo(b.x + Math.cos(a) * far, b.y + Math.sin(a) * far);
    else ctx.moveTo(b.x + Math.cos(a) * far, b.y + Math.sin(a) * far);
  }
  ctx.closePath();
  ctx.fillStyle = '#ff2f52';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = FINE;
  ctx.lineJoin = 'round';
  ctx.stroke();
  const drop = smooth(q * 3.4);
  for (const dx of [-3.2, 3.2]) {
    const top = b.y - 9 + drop * 4;
    ctx.beginPath();
    ctx.moveTo(b.x + dx * 0.7 - 1.3, top);
    ctx.quadraticCurveTo(b.x + dx * 0.7, top - 0.9, b.x + dx * 0.7 + 1.3, top);
    ctx.quadraticCurveTo(b.x + dx * 0.7 + b.face * 0.8, top + 3.2, b.x + dx * 0.4, top + 6.6);
    ctx.quadraticCurveTo(b.x + dx * 0.7 - 0.7, top + 3.2, b.x + dx * 0.7 - 1.3, top);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// over the units: the flash of the bite, the drops running into his mouth, mist, plus signs and bats let loose
export function drawVampireAir(ctx, world) {
  if (!world.vmBits || (!world.vmBits.length && !world.vmCarries.length && !world.vmThumps.length)) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const b of world.vmThumps) smack(ctx, b);
  for (const c of world.vmCarries) drawCarry(ctx, c);
  for (const b of world.vmBits) {
    if (b.age < 0) continue;
    const q = b.age / b.life;
    if (b.mist) {
      const r = b.size * (0.7 + q * 1.1);
      const f = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
      f.addColorStop(0, `rgba(62, 40, 96, ${0.62 * (1 - q)})`);
      f.addColorStop(1, 'rgba(62, 40, 96, 0)');
      ctx.fillStyle = f;
      ctx.beginPath();
      ctx.arc(b.x, b.y, r, 0, TAU);
      ctx.fill();
    } else if (b.wings) {
      wings(ctx, b.x, b.y - 4, b.face, b.big * (1 + q * 0.35), 1, -q * 0.4, (1 - q) ** 1.4);
    } else if (b.chomp) {
      chomp(ctx, b);
    } else if (b.bat) {
      ctx.globalAlpha = Math.min(1, (1 - q) * 2.2);
      drawBat(ctx, b.x, b.y, b.size, b.age * 30 + b.seed);
      ctx.globalAlpha = 1;
    } else if (b.drop) {
      const u = b.by;
      if (!u.sip) continue;
      // out in a little spurt, and then sucked in
      const mx = u.x + u.facing * MOUTH_AT[0] * K + u.facing * 1.6;
      const my = u.y - u.sip.lift + MOUTH_AT[1] * K + 1.4;
      const at = (p) => [(1 - p) ** 2 * b.ax + 2 * (1 - p) * p * b.ox + p * p * mx, (1 - p) ** 2 * b.ay + 2 * (1 - p) * p * b.oy + p * p * my];
      const p = q * q * 0.35 + q * 0.65;
      const [x, y] = at(p);
      const [px, py] = at(Math.max(0, p - 0.06));
      ctx.globalAlpha = Math.min(1, q * 8, (1 - q) * 5);
      droplet(ctx, x, y, b.size * (1 - 0.35 * q), Math.atan2(y - py, x - px));
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = Math.min(1, (1 - q) * 2.4);
      plus(ctx, b.x, b.y, b.size * 1.35);
      ctx.fillStyle = '#ff2f45';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = FINE * 0.75;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}
