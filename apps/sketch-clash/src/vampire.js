// The Vampire. He gets in close in a way nobody can stop:
//   the bats    he bursts into a flock of them, which nothing can touch, and they pour over walls and water to right
//               behind an enemy, where he is himself again. He does it to get to his prey, and to be gone when hit
//   the bite    from right behind them, great bat's wings open round the pair, his cape wraps round, and he sinks his
//               fangs in. They go pale and limp while he drinks, and it heals him (the very big don't go limp, but
//               still lose by it). His wings shield him from everyone else meanwhile. Then they snap open and he lets
//               them drop. With one enemy alone he takes less, waits longer before the next, and they soon shake off the
//               swoon and fight him while he hangs on
//   the swarm   he flings his cape wide and a flock pours out of it, swoops into a knot of enemies, wheels round them
//               nipping, and then flies home to him. As it arrives they flinch and flail at it, and for that moment can do
//               nothing else (the very big only get nipped)
import { TAU, K, FEET } from './config.js?v=327';
import { WALL, WATER } from './terrain.js?v=327';
import { interrupt, tooHeavy } from './bubble.js?v=327';
import { popLamp } from './genie.js?v=327';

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
  world.vmBits = []; // dark mist, hearts, drops of blood, the flash of the bite, bats let loose
  world.vmPale = []; // those still pale from it
  world.vmSwarms = []; // flocks he has let loose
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
    world.vmBits.push({ heart: true, x: u.x + rand(-7, 5), y: u.y - rand(10, 15), vx: rand(-5, 5), vy: -rand(14, 22), size: rand(1.8, 2.6), age: 0, life: rand(0.55, 0.8) });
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

// ---------------------------------------------------------------- the swarm
// the thickest knot of this side's enemies within `far` of him (the nearer of two alike)
function knot(world, u, reach, far) {
  let spot = null;
  let best = -Infinity;
  for (const o of world.units) {
    if (o.side === u.side || !prey(o) || Math.hypot(o.x - u.x, o.y - u.y) > far) continue;
    let n = 0;
    let x = 0;
    let y = 0;
    world.eachEnemyNear(u.side, o.x, o.y, reach, (p) => {
      if (!prey(p) || Math.hypot(p.x - o.x, p.y - o.y) > reach) return;
      n++;
      x += p.x;
      y += p.y;
    });
    const score = n - Math.hypot(o.x - u.x, o.y - u.y) / 260;
    if (n && score > best) {
      best = score;
      spot = { x: x / n, y: y / n, n };
    }
  }
  return spot;
}

function loose(world, u, spot) {
  const m = u.def.swarm;
  world.vmSwarms.push({ x: spot.x, y: spot.y, fx: u.x, fy: u.y - 4, age: 0, tick: 0, arrived: false, held: [], seed: rand(0, TAU), spec: m, side: u.side, owner: u, home: { x: u.x, y: u.y - 4 } });
  u.flung = 0.34;
  mist(world, u.x, u.y - 3, 8, 15);
  if (world.sfx) world.sfx('whoosh', u.x);
}

// done flailing (or something else has them now, and what becomes of them is its affair)
function unswat(world, sw, h) {
  const o = h.o;
  if (o.batted !== sw) return;
  o.batted = null;
  o.vmBatDry = world.clock + sw.spec.again;
  if (o.sipped || o.latched || o.swept || o.vined) return;
  o.roll = 0;
  // (the flinch goes with the flailing: no stars flashing up for an instant as it stops)
  if (o.dazed <= 0.1) o.dazed = 0;
}

// as the flock arrives, those in its way throw up their guard and flail at it
function descend(world, sw) {
  const m = sw.spec;
  const caught = [];
  world.eachEnemyNear(sw.side, sw.x, sw.y, m.radius + 20, (o) => {
    const far = Math.hypot(o.x - sw.x, o.y - sw.y);
    if (far <= m.radius + o.def.radius && !o.dead && !o.buried) caught.push({ o, far });
  });
  caught.sort((a, b) => a.far - b.far);
  for (const { o } of caught) {
    if (o.lamped) {
      popLamp(world, o);
      continue;
    }
    if (sw.held.length >= m.most || !prey(o) || tooHeavy(o) || o.sipped || o.latched || o.swept || o.mired || o.vined || o.batted || o.vmBatDry > world.clock) continue;
    interrupt(o);
    o.batted = sw;
    o.dazed = Math.max(o.dazed || 0, 0.1);
    sw.held.push({ o, i: sw.held.length });
  }
  if (world.sfx) world.sfx('hit', sw.x);
}

// false once the flock is home
function swarming(world, sw, dt) {
  const m = sw.spec;
  sw.age += dt;
  const u = sw.owner;
  // (home is wherever he is now; if he is gone, wherever he was last seen)
  if (!u.dead && !u.flight) sw.home = { x: u.x, y: u.y - 4 - (u.sip ? u.sip.lift : 0) };
  const circling = sw.age >= m.fly && sw.age < m.fly + m.circle;
  if (!sw.arrived && sw.age >= m.fly) {
    sw.arrived = true;
    descend(world, sw);
  }
  sw.held = sw.held.filter((h) => {
    const o = h.o;
    if (o.dead || o.buried || o.sipped || o.latched || o.swept || o.mired || o.vined || o.batted !== sw || sw.age >= m.fly + m.distract) {
      unswat(world, sw, h);
      return false;
    }
    o.moving = false;
    o.dazed = Math.max(o.dazed || 0, 0.1);
    // ducking and weaving as they flail at the bats
    o.roll = Math.sin(sw.age * 12 + h.i * 2.1) * 0.16 * Math.min(1, (sw.age - m.fly) / 0.12, (m.fly + m.distract - sw.age) / 0.15);
    return true;
  });
  if (circling) {
    // it drifts after them
    const at = knot(world, u, m.radius, Infinity);
    let near = null;
    let n = 0;
    let x = 0;
    let y = 0;
    world.eachEnemyNear(sw.side, sw.x, sw.y, m.radius * 1.8, (o) => {
      if (!prey(o) || Math.hypot(o.x - sw.x, o.y - sw.y) > m.radius * 1.8) return;
      n++;
      x += o.x;
      y += o.y;
    });
    near = n ? { x: x / n, y: y / n } : at;
    if (near) {
      const d = Math.hypot(near.x - sw.x, near.y - sw.y);
      const step = Math.min(d, m.follow * dt);
      if (d > 0.5) {
        sw.x += ((near.x - sw.x) / d) * step;
        sw.y += ((near.y - sw.y) / d) * step;
      }
    }
    sw.tick -= dt;
    if (sw.tick <= 0) {
      sw.tick = m.every;
      world.eachEnemyNear(sw.side, sw.x, sw.y, m.radius + 20, (o) => {
        // (two flocks on one spot nip no harder than one)
        if (o.dead || o.buried || o.vmNip > world.clock || Math.hypot(o.x - sw.x, o.y - sw.y) > m.radius + o.def.radius) return;
        o.vmNip = world.clock + m.every * 0.9;
        world.vmBits.push({ nip: true, x: o.x + rand(-4, 4), y: o.y + rand(-9, 1), turn: rand(-0.6, 0.6), vx: 0, vy: 0, age: 0, life: 0.22 });
        world.hurt(o, m.nip * rand(0.9, 1.1), o.x, o.y, 'poison', u);
      });
    }
  }
  if (sw.age < m.fly + m.circle + m.back) return true;
  for (const h of sw.held) unswat(world, sw, h);
  sw.held = [];
  if (!u.dead && !u.flight) mist(world, sw.home.x, sw.home.y, 5, 10);
  return false;
}

// where the i-th bat of a flock is: out of his cape, round and round them, and home again
function batAt(sw, i) {
  const m = sw.spec;
  const t = sw.age;
  const lag = (i / m.bats) * 0.16;
  const a = sw.seed + i * 2.4 + t * (4.4 + (i % 4) * 0.9) * (i % 3 ? 1 : -1);
  // in to nip and out again
  const far = m.radius * (0.28 + 0.8 * Math.abs(Math.sin(t * 2.7 + i * 1.7)));
  const ox = sw.x + Math.cos(a) * far;
  const oy = sw.y - 8 + Math.sin(a) * far * 0.55 + Math.sin(t * 7 + i * 1.3) * 3.4;
  const wide = Math.sin(i * 2.9) * 15;
  const home = t - m.fly - m.circle;
  if (home > 0) {
    const q = smooth((home - lag) / (m.back - 0.16));
    if (q >= 1) return null;
    return [lerp(ox, sw.home.x, q) + wide * Math.sin(q * Math.PI), lerp(oy, sw.home.y, q) - Math.sin(q * Math.PI) * 15];
  }
  if (t < lag) return null;
  const q = smooth((t - lag) / (m.fly - 0.04));
  return [lerp(sw.fx, ox, q) + wide * Math.sin(q * Math.PI), lerp(sw.fy, oy, q) - Math.sin(q * Math.PI) * 20];
}

function drawSwarm(ctx, sw) {
  const m = sw.spec;
  const flock = [];
  for (let i = 0; i < m.bats; i++) {
    const at = batAt(sw, i);
    if (at) flock.push([at[0], at[1], 0.66 + (i % 3) * 0.13, sw.age * 27 + i * 1.9]);
  }
  ctx.fillStyle = 'rgba(34, 24, 52, 0.15)';
  for (const [x, y] of flock) {
    ctx.beginPath();
    ctx.ellipse(x, y + FEET + 9, 4, 1.2, 0, 0, TAU);
    ctx.fill();
  }
  flock.sort((a, b) => a[1] - b[1]);
  for (const [x, y, size, beat] of flock) drawBat(ctx, x, y, size, beat);
}

// two quick little tooth-marks where a bat has nipped
function nipMark(ctx, b) {
  const q = b.age / b.life;
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.turn);
  ctx.globalAlpha = 1 - q * q;
  ctx.lineCap = 'round';
  const long = 2 + 3.6 * smooth(q * 2.4);
  for (const [colour, wide] of [[INK, 1.5 + FINE], ['#ff3a5c', 1.5], ['#ffffff', 0.5]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = wide;
    ctx.beginPath();
    for (const x of [-1.9, 1.9]) {
      ctx.moveTo(x - 0.8, -long / 2);
      ctx.lineTo(x + 0.8, long / 2);
    }
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

// his cape flung open into wings behind him, as the flock pours out. Drawn about his own middle
export function drawCapeWings(ctx, open, flex, alpha, big = 0.92) {
  wings(ctx, 0, -1, 1, big, open, flex, alpha);
}

// ---------------------------------------------------------------- the man himself
export function stepVampire(world, u, dt) {
  const d = u.def;
  u.batCd = (u.batCd === undefined ? d.bats.first : u.batCd) - dt;
  u.drainCd = (u.drainCd || 0) - dt;
  u.swarmCd = (u.swarmCd === undefined ? d.swarm.first : u.swarmCd) - dt;
  if (u.reform > 0) u.reform -= dt;
  if (u.satisfied > 0) u.satisfied -= dt;
  if (u.flung > 0) u.flung -= dt;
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
  // calling up the swarm: he plants his feet and flings his cape open. (A knock he can dodge breaks it off)
  if (u.calling > 0) {
    if (hurtNow && u.batCd <= 0) u.calling = 0;
    else {
      u.calling -= dt;
      u.pose = 1;
      if (u.calling <= 0) {
        u.calling = 0;
        // (where they are now, if they have moved on)
        loose(world, u, knot(world, u, d.swarm.radius, d.swarm.range + 30) || u.callAt);
      }
      return;
    }
  }
  if (t && u.swarmCd <= 0) {
    const spot = knot(world, u, d.swarm.radius, d.swarm.range);
    if (spot) {
      u.callAt = spot;
      u.calling = d.swarm.call;
      u.swarmCd = rand(d.swarm.cooldown[0], d.swarm.cooldown[1]);
      if (Math.abs(spot.x - u.x) > 3) u.facing = spot.x > u.x ? 1 : -1;
      u.pose = 1;
      if (world.sfx) world.sfx('magic', u.x);
      return;
    }
    u.swarmCd = 0.3;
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
  if (world.vmSwarms.length) world.vmSwarms = world.vmSwarms.filter((sw) => swarming(world, sw, dt));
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

function heart(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.bezierCurveTo(x - r * 1.7, y - r * 0.15, x - r * 0.85, y - r * 1.35, x, y - r * 0.4);
  ctx.bezierCurveTo(x + r * 0.85, y - r * 1.35, x + r * 1.7, y - r * 0.15, x, y + r);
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

// over the units: the flash of the bite, the drops running into his mouth, mist, hearts and bats let loose
export function drawVampireAir(ctx, world) {
  if (!world.vmBits || (!world.vmBits.length && !world.vmSwarms.length)) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const sw of world.vmSwarms) drawSwarm(ctx, sw);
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
    } else if (b.nip) {
      nipMark(ctx, b);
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
      heart(ctx, b.x, b.y, b.size);
      ctx.fillStyle = '#ff4d6d';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = FINE * 0.75;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}
