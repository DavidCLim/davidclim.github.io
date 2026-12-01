// The Genie. Put him down and there is only his lamp. The first thing that damages it brings him bursting out of the
// spout; he lands on his feet and the lamp is gone. From then on he has three things he can do:
//   the tornado    sent into the thickest crowd of enemies: it sweeps up whoever it reaches, whirls them round and flings
//                  them out again. While they are in it they can do nothing, but everyone else can still shoot at them
//   quicksand      a swirling pit under a knot of enemies: they sink in it and can't walk out
//   the sand ring  when someone gets close or he is hit: sand whirls round him, stopping shots outright, softening
//                  everything else and shoving off whoever is near
// The very big are too heavy to be lifted or held: the tornado and the quicksand only scour them.
import { TAU, K, FEET } from './config.js?v=303';
import { WALL } from './terrain.js?v=303';
import { interrupt, tooHeavy } from './bubble.js?v=303';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ease = (q) => 1 - (1 - q) ** 3;

export function resetGenieFx(world) {
  world.gnTwisters = [];
  world.gnPits = [];
  world.gnLamps = []; // lamps he has just left
  world.gnSparks = [];
}

function dust(world, x, y, n, wide) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU);
    world.puffs.push({ x: x + Math.cos(a) * wide * rand(0.2, 0.7), y: y + FEET + Math.sin(a) * wide * 0.25, vx: Math.cos(a) * rand(14, 34), vy: Math.sin(a) * 8 - rand(3, 11), age: 0, life: rand(0.3, 0.55), size: rand(1.5, 2.8), dust: true });
  }
}

// flecks of sand and gold thrown out from a spot
function spray(world, x, y, n, speed, gold = 0.3) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU);
    const sp = speed * rand(0.35, 1.15);
    world.gnSparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7 - speed * 0.55, r: rand(0.8, 1.9), star: Math.random() < gold, turn: rand(0, TAU), age: 0, life: rand(0.35, 0.75) });
  }
}

// ---------------------------------------------------------------- the lamp
// does anyone stand against this side who isn't a lamp too?
function anyAwake(world, side) {
  let enemies = false;
  for (const o of world.units) {
    if (o.side === side || o.dead) continue;
    if (!o.lamped) return true;
    enemies = true;
  }
  return !enemies; // (with no enemies at all he may as well stay in)
}

// Out he comes: up from the spout in a puff of smoke, over, and down on his feet. The lamp lies there a moment and goes
export function popLamp(world, u) {
  if (!u.lamped) return;
  const m = u.def.lamp;
  u.lamped = false;
  u.popT = 0;
  u.burn = u.poison = 0;
  const face = u.facing || 1;
  world.gnLamps.push({ lampLeft: true, x: u.x, y: u.y, face, age: 0, life: m.linger, gone: false });
  // he lands a step in front of it
  const lx = clamp(u.x + face * m.step, 10, world.w - 10);
  u.leapFrom = { x: u.x + face * 5, y: u.y };
  u.leapTo = { x: world.terrain.at(lx, u.y + FEET) & WALL ? u.x : lx, y: u.y };
  smoke(world, u.x + face * 6, u.y - 2, 12);
  spray(world, u.x + face * 6, u.y - 3, 16, 85, 0.65);
  if (world.sfx) {
    world.sfx('magic', u.x);
    world.sfx('whoosh', u.x);
  }
}

function smoke(world, x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rand(-0.3, 0.3);
    const far = rand(2, 8);
    world.puffs.push({ x: x + Math.cos(a) * far, y: y + Math.sin(a) * far * 0.8, vx: Math.cos(a) * rand(18, 34), vy: Math.sin(a) * rand(10, 20) - 14, age: 0, life: rand(0.45, 0.75), size: rand(4, 7), white: true });
  }
}

// part way out of his lamp: nothing can touch him till he's down
function leaping(world, u, dt) {
  const m = u.def.lamp;
  u.popT += dt;
  const q = Math.min(1, u.popT / m.leap);
  u.x = u.leapFrom.x + (u.leapTo.x - u.leapFrom.x) * q;
  u.y = u.leapFrom.y + (u.leapTo.y - u.leapFrom.y) * q;
  u.kx = u.ky = 0;
  if (q >= 1) {
    u.popT = null;
    u.landT = 0.22;
    u.cdT = 0.35;
    dust(world, u.x, u.y, 12, 17);
    if (world.sfx) world.sfx('smash', u.x);
  }
}

// ---------------------------------------------------------------- finding them
// the middle of the thickest crowd of this side's enemies (the nearer of two alike), within `far` of `from` if given
function crowd(world, side, from, reach, far = Infinity) {
  let spot = null;
  let best = 0;
  for (const o of world.units) {
    if (o.side === side || o.dead || o.buried || Math.hypot(o.x - from.x, o.y - from.y) > far) continue;
    let n = 0;
    let x = 0;
    let y = 0;
    world.eachEnemyNear(side, o.x, o.y, reach, (p) => {
      if (p.buried || p.swept || Math.hypot(p.x - o.x, p.y - o.y) > reach) return;
      n++;
      x += p.x;
      y += p.y;
    });
    const score = n - Math.hypot(o.x - from.x, o.y - from.y) / 260;
    if (n && (spot === null || score > best)) {
      best = score;
      spot = { x: x / n, y: y / n, n };
    }
  }
  return spot;
}

const nearestFoe = (world, u) => {
  let best = Infinity;
  for (const o of world.units) {
    if (o.side === u.side || o.dead || o.buried) continue;
    best = Math.min(best, Math.hypot(o.x - u.x, o.y - u.y));
  }
  return best;
};

// ---------------------------------------------------------------- casting
function castTornado(world, u, t) {
  const m = u.def.twister;
  const x = clamp(u.x + u.facing * 20, 10, world.w - 10);
  const y = u.y;
  world.gnTwisters.push({ twister: true, x, y, ang: Math.atan2(t.y - y, t.x - x), age: 0, aim: null, think: 0, puff: 0, held: [], side: u.side, owner: u, spec: m });
  dust(world, x, y, 12, 24);
  spray(world, x, y + FEET - 4, 18, 90, 0.45);
  if (world.sfx) world.sfx('whoosh', x);
}

function castPit(world, u, spot) {
  const m = u.def.quicksand;
  world.gnPits.push({ x: clamp(spot.x, 12, world.w - 12), y: clamp(spot.y, 20, world.h - 14), age: 0, tick: 0.2, held: new Map(), side: u.side, owner: u, spec: m, turn: rand(0, TAU) });
  dust(world, spot.x, spot.y, 14, m.radius);
  if (world.sfx) world.sfx('slam', spot.x);
}

function raiseRing(world, u) {
  const m = u.def.sandring;
  u.sandT = m.time;
  u.sandBeat = 0;
  dust(world, u.x, u.y, 14, m.radius);
  spray(world, u.x, u.y - 2, 20, 95, 0.35);
  if (world.sfx) world.sfx('whoosh', u.x);
}

// What gets through to him while the sand is whirling round him. Shots are stopped dead; anything else is softened
export function sandSoak(world, u, dmg, x, y, kind) {
  if (!(u.sandT > 0)) return dmg;
  const shot = kind === 'bullet' || kind === 'arrow' || kind === 'snipe';
  spray(world, x + rand(-3, 3), (y ?? u.y) - 2, shot ? 3 : 5, 55, 0.15);
  return shot ? 0 : dmg * u.def.sandring.soften;
}

function stepRing(world, u, dt) {
  const m = u.def.sandring;
  u.sandT -= dt;
  u.sandBeat -= dt;
  if (u.sandBeat > 0) return;
  u.sandBeat = m.every;
  // and whoever has come too close is shoved off
  world.eachEnemyNear(u.side, u.x, u.y, m.radius + 16, (o) => {
    const dx = o.x - u.x;
    const dy = o.y - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (o.buried || dist > m.radius + o.def.radius) return;
    if (!o.def.noKnock) {
      o.kx += (dx / dist) * m.knock;
      o.ky += (dy / dist) * m.knock * 0.7;
    }
    spray(world, o.x, o.y - 2, 4, 50, 0.1);
    world.hurt(o, m.damage * rand(0.9, 1.1), o.x, o.y, 'magic', u);
  });
}

export function stepGenie(world, u, dt) {
  const d = u.def;
  if (u.lamped) {
    u.kx = u.ky = 0;
    // (if all that is left against him is more lamps, someone has to come out first)
    u.waited = anyAwake(world, u.side) ? 0 : (u.waited || 0) + dt;
    if (u.waited > d.lamp.alone) popLamp(world, u);
    return;
  }
  if (u.popT != null) {
    leaping(world, u, dt);
    return;
  }
  if (u.landT > 0) u.landT -= dt;
  const t = world.acquire(u, dt);
  const speed = d.speed * u.speedMul;
  u.cdT -= dt;
  u.pitCd = (u.pitCd === undefined ? d.quicksand.first : u.pitCd) - dt;
  u.ringCd = (u.ringCd || 0) - dt;
  u.castT = Math.max(0, u.castT - dt);
  u.castFlash = Math.max(0, (u.castFlash || 0) - dt);
  const hurtNow = u.sandHp !== undefined && u.hp < u.sandHp;
  u.sandHp = u.hp;
  if (u.sandT > 0) stepRing(world, u, dt);
  // the sand ring goes up of its own accord, whatever else he is doing
  else if (u.ringCd <= 0 && (hurtNow || nearestFoe(world, u) < d.sandring.near)) {
    raiseRing(world, u);
    u.ringCd = d.sandring.cooldown;
  }
  if (t) {
    const dx = t.x - u.x;
    const dy = t.y - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
    if (u.castT <= 0) {
      if (dist > d.holdDist) {
        u.x += (dx / dist) * speed * dt;
        u.y += (dy / dist) * speed * dt;
        u.moving = true;
      } else if (dist < d.holdDist * 0.55) {
        u.x -= (dx / dist) * speed * 0.8 * dt;
        u.y -= (dy / dist) * speed * 0.8 * dt;
        u.moving = true;
      }
    }
    if (!u.castFire && u.castT <= 0) {
      // quicksand whenever it is ready and there is a knot of them worth it; otherwise the tornado
      const knot = u.pitCd <= 0 ? crowd(world, u.side, u, d.quicksand.radius, d.quicksand.range) : null;
      if (knot && knot.n >= d.quicksand.least) {
        u.spell = 'sand';
        u.spot = knot;
        u.castT = d.quicksand.castTime;
        u.castFire = true;
        u.pitCd = rand(d.quicksand.cooldown[0], d.quicksand.cooldown[1]);
      } else if (u.cdT <= 0 && dist <= d.range) {
        u.spell = 'tornado';
        u.castT = d.castTime;
        u.castFire = true;
      }
    }
  }
  if (u.castFire && u.castT <= 0) {
    u.castFire = false;
    u.castFlash = 0.3;
    if (u.spell === 'sand') {
      castPit(world, u, u.spot);
      u.cdT = Math.max(u.cdT, 0.5);
    } else if (t) {
      castTornado(world, u, t);
      u.cdT = rand(d.cooldownMin, d.cooldownMax);
    }
  }
  if (!t && !u.castFire) world.marchStep(u, dt, speed * 0.85);
  if (u.moving) u.anim += dt * 7.3;
  u.pose = u.target || u.moving ? Math.min(1, u.pose + dt * 6) : Math.max(0, u.pose - dt * 5);
}

// ---------------------------------------------------------------- the tornado at work
function setDown(o) {
  o.swept = null;
  o.lift = 0;
  o.roll = 0;
}

// out it throws them: away from its middle, to land hard and dizzy
function fling(world, w, h) {
  const m = w.spec;
  const o = h.o;
  setDown(o);
  o.gnProof = world.clock + m.again; // (a moment before one can catch them again)
  o.dazed = Math.max(o.dazed || 0, m.dizzy);
  const a = h.a + rand(-0.4, 0.4);
  if (!o.def.noKnock) {
    o.kx = Math.cos(a) * m.fling;
    o.ky = Math.sin(a) * m.fling * 0.65;
  }
  dust(world, o.x, o.y, 5, 9);
  spray(world, o.x, o.y - 6, 6, 70, 0.25);
  world.hurt(o, m.damage * rand(0.9, 1.1), o.x, o.y, 'magic', w.owner);
}

const free = (o) => !(o.perch && o.perch.state !== 'walk') && !o.lamped && o.popT == null;

// false once it has blown itself out
function whirl(world, w, dt) {
  const m = w.spec;
  w.age += dt;
  const ending = w.age >= m.life;
  // off to where they are thickest
  w.think -= dt;
  if (w.think <= 0) {
    w.think = 0.4;
    w.aim = crowd(world, w.side, w, m.horde);
  }
  if (w.aim && Math.hypot(w.aim.x - w.x, w.aim.y - w.y) > 4) {
    let turn = Math.atan2(w.aim.y - w.y, w.aim.x - w.x) - w.ang;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    w.ang += clamp(turn, -m.steer * dt, m.steer * dt);
    const step = m.speed * Math.min(1, w.age * 1.6) * dt;
    const nx = clamp(w.x + Math.cos(w.ang) * step, 8, world.w - 8);
    const ny = clamp(w.y + Math.sin(w.ang) * step, 20, world.h - 12);
    if (!(world.terrain.at(nx, ny + FEET) & WALL)) {
      w.x = nx;
      w.y = ny;
    }
  }
  w.puff -= dt;
  if (w.puff <= 0) {
    w.puff = 0.07;
    dust(world, w.x, w.y, 1, 20);
    spray(world, w.x + rand(-14, 14), w.y + FEET - 3, 1, 42, 0.35);
  }
  // catching more (and a lamp it passes over is a lamp damaged)
  if (!ending && w.age < m.life - 0.35) {
    world.eachEnemyNear(w.side, w.x, w.y, m.pull + 20, (o) => {
      if (o.buried || o.swept || Math.hypot(o.x - w.x, o.y - w.y) > m.pull + o.def.radius) return;
      if (o.lamped) {
        popLamp(world, o);
        return;
      }
      if (!free(o)) return;
      if (tooHeavy(o)) {
        if (!(o.gnScour > world.clock)) {
          o.gnScour = world.clock + m.every;
          world.hurt(o, m.heavy * rand(0.9, 1.1), o.x, o.y, 'magic', w.owner);
        }
        return;
      }
      if (w.held.length >= m.most || o.gnProof > world.clock || o.dead) return;
      interrupt(o);
      o.swept = w;
      o.mired = null;
      const slot = w.held.length;
      w.held.push({ o, t: 0, tick: m.every, slot, a: Math.atan2(o.y - w.y, o.x - w.x), r: Math.max(6, Math.hypot(o.x - w.x, o.y - w.y)) });
    });
  }
  // and round and round they go
  w.held = w.held.filter((h) => {
    const o = h.o;
    // (gone, or something else has hold of them now)
    if (o.dead || o.swept !== w) return false;
    if (o.buried) {
      o.swept = null;
      return false;
    }
    h.t += dt;
    h.a += dt * m.spin;
    h.r += (9 + (h.slot % 3) * 4 - h.r) * Math.min(1, dt * 5);
    o.x = clamp(w.x + Math.cos(h.a) * h.r, 6, world.w - 6);
    o.y = clamp(w.y + Math.sin(h.a) * h.r * 0.45, 10, world.h - 10);
    o.lift = Math.min(1, h.t / 0.4) * (10 + (h.slot % 4) * 8 + Math.sin(h.t * 5 + h.slot) * 2);
    o.roll = Math.sin(h.a) * 0.75 * Math.min(1, h.t / 0.3);
    o.kx = o.ky = 0;
    o.dazed = Math.max(o.dazed || 0, 0.1); // (whatever they meant to do must wait)
    h.tick -= dt;
    if (ending || h.t >= m.hold) {
      fling(world, w, h);
      return false;
    }
    if (h.tick <= 0) {
      h.tick = m.every;
      // (a quiet kind of hurt: no white flash, or they would blink all the way round)
      world.hurt(o, m.tick * rand(0.9, 1.1), o.x, o.y, 'poison', w.owner);
      if (o.dead) return false;
    }
    return true;
  });
  if (ending) {
    // it blows apart
    dust(world, w.x, w.y, 18, 30);
    spray(world, w.x, w.y - 10, 26, 120, 0.4);
    spray(world, w.x, w.y - 34, 18, 100, 0.4);
    return false;
  }
  return true;
}

// ---------------------------------------------------------------- the quicksand at work
function release(o, pit) {
  if (o.mired === pit) o.mired = null;
}

function churn(world, p, dt) {
  const m = p.spec;
  p.age += dt;
  const ending = p.age >= m.life;
  // whoever steps (or is knocked) into it is caught
  if (!ending && p.age > 0.15) {
    world.eachEnemyNear(p.side, p.x, p.y, m.radius + 16, (o) => {
      if (o.buried || o.swept || o.mired || !free(o) || tooHeavy(o)) return;
      if (Math.hypot(o.x - p.x, (o.y - p.y) / 0.62) > m.radius) return;
      o.mired = p;
      p.held.set(o, { x: o.x, y: o.y, t: 0 });
      o.kx = o.ky = 0;
      dust(world, o.x, o.y, 4, 8);
    });
  }
  for (const [o, h] of p.held) {
    if (o.dead || o.buried || o.swept || o.mired !== p || ending) {
      release(o, p);
      p.held.delete(o);
      continue;
    }
    h.t += dt;
    // held fast, and drawn slowly round toward the middle of it
    const dx = p.x - h.x;
    const dy = p.y - h.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > 6) {
      h.x += (dx / dist) * m.drag * dt - (dy / dist) * m.drag * 0.6 * dt;
      h.y += (dy / dist) * m.drag * dt + (dx / dist) * m.drag * 0.35 * dt;
    }
    o.x = h.x;
    o.y = h.y;
    o.moving = false;
    o.kx = o.ky = 0;
    // sinking, and coming back up as it dries out
    o.sunk = Math.min(1, h.t / 0.55, Math.max(0, (m.life - p.age) / 0.3));
  }
  p.tick -= dt;
  if (!ending && p.tick <= 0) {
    p.tick = m.every;
    for (const [o] of p.held) world.hurt(o, m.damage * rand(0.9, 1.1), o.x, o.y, 'poison', p.owner); // (no white flash)
    // (it scours the ones too heavy for it, too)
    world.eachEnemyNear(p.side, p.x, p.y, m.radius + 16, (o) => {
      if (o.lamped) popLamp(world, o);
      else if (tooHeavy(o) && !o.buried && Math.hypot(o.x - p.x, o.y - p.y) <= m.radius) world.hurt(o, m.damage * rand(0.9, 1.1), o.x, o.y, 'magic', p.owner);
    });
  }
  if (ending) {
    dust(world, p.x, p.y, 10, m.radius);
    return false;
  }
  return true;
}

export function stepGenieFx(world, dt) {
  if (world.gnPits.length) world.gnPits = world.gnPits.filter((p) => churn(world, p, dt));
  if (world.gnTwisters.length) world.gnTwisters = world.gnTwisters.filter((w) => whirl(world, w, dt));
  for (const l of world.gnLamps) {
    l.age += dt;
    if (!l.gone && l.age >= l.life) {
      l.gone = true;
      smoke(world, l.x, l.y + FEET - 5, 8);
      spray(world, l.x, l.y + FEET - 6, 14, 70, 0.75);
      if (world.sfx) world.sfx('pop', l.x);
    }
  }
  if (world.gnLamps.length && world.gnLamps.some((l) => l.gone)) world.gnLamps = world.gnLamps.filter((l) => !l.gone);
  for (const s of world.gnSparks) {
    s.age += dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 190 * dt;
    s.vx *= 0.98;
    s.turn += dt * 8;
  }
  if (world.gnSparks.some((s) => s.age >= s.life)) world.gnSparks = world.gnSparks.filter((s) => s.age < s.life);
}

// ---------------------------------------------------------------- drawing
const HIGH = 66; // how tall a tornado stands
const SAND = { dark: '#8a5a1e', mid: '#cf9438', light: '#f2c568', pale: '#ffe9ae' };

// A ribbon of sand winding up round a funnel, drawn in two halves: what passes behind it, or in front. It is thickest in
// the middle of its length. `at(q)` gives the funnel's middle and half-width at height q
function ribbon(ctx, at, phase, wraps, from, to, front, colour, wide) {
  const N = 46;
  const paths = [new Path2D(), new Path2D(), new Path2D()];
  let last = null;
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    const q = from + (to - from) * s;
    const l = at(q);
    const a = phase + s * wraps * TAU;
    const here = [l.cx + Math.cos(a) * l.rx * 1.06, l.cy + Math.sin(a) * l.rx * 0.32, Math.sin(a) >= 0, Math.sin(Math.PI * s)];
    if (last && here[2] === front && last[2] === front) {
      const thick = here[3] > 0.75 ? 2 : here[3] > 0.38 ? 1 : 0;
      paths[thick].moveTo(last[0], last[1]);
      paths[thick].lineTo(here[0], here[1]);
    }
    last = here;
  }
  ctx.strokeStyle = colour;
  paths.forEach((path, i) => {
    ctx.lineWidth = wide * (0.38 + i * 0.31);
    ctx.stroke(path);
  });
}

// A funnel of whirling sand, its foot at (x, y). `grown` 0..1; `t` turns it. `big` is its height; small ones (in his
// hands) leave off the finer things
export function drawFunnel(ctx, x, y, grown, t, high = HIGH) {
  if (grown <= 0.04) return;
  const k = (high / HIGH) * grown;
  const fine = high > 20;
  const at = (q) => ({
    cx: x + (Math.sin(t * 4.2 + q * 4.6) * 5 + Math.sin(t * 2.3 + q * 8) * 2) * q * k,
    cy: y - q * high * grown,
    rx: (4.2 + 25 * q ** 1.35 + Math.sin(q * 21 - t * 9) * 1.1 * q) * k,
  });
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (fine) {
    // a warm magic light about it
    const gl = ctx.createRadialGradient(x, y - high * 0.55 * grown, 2, x, y - high * 0.55 * grown, high * 0.78 * grown);
    gl.addColorStop(0, 'rgba(255, 205, 90, 0.34)');
    gl.addColorStop(1, 'rgba(255, 190, 60, 0)');
    ctx.fillStyle = gl;
    ctx.beginPath();
    ctx.arc(x, y - high * 0.55 * grown, high * 0.78 * grown, 0, TAU);
    ctx.fill();
  }
  // the ribbons round the back of it
  for (let n = 0; n < 4; n++) ribbon(ctx, at, t * 10 + (n * TAU) / 4, 1.7, 0.02 + (n % 2) * 0.06, 0.96 - (n % 3) * 0.07, false, SAND.dark, 4.4 * k);
  // the body of it, one shape from foot to mouth
  const side = (dir) => {
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const l = at(i / 16);
      pts.push([l.cx + dir * l.rx, l.cy]);
    }
    return pts;
  };
  const left = side(-1);
  const right = side(1).reverse();
  ctx.beginPath();
  left.concat(right).forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.closePath();
  const gr = ctx.createLinearGradient(x - 22 * k, y, x + 22 * k, y - high * grown);
  gr.addColorStop(0, 'rgba(178, 120, 40, 0.8)');
  gr.addColorStop(0.5, 'rgba(240, 190, 90, 0.62)');
  gr.addColorStop(1, 'rgba(255, 226, 150, 0.5)');
  ctx.fillStyle = gr;
  ctx.fill();
  ctx.strokeStyle = OUTLINE_SAND;
  ctx.lineWidth = 1.8 * K;
  ctx.stroke();
  // the bright ribbons round the front, with a white-gold thread through each
  for (let n = 0; n < 4; n++) {
    const phase = t * 10 + (n * TAU) / 4;
    const from = 0.02 + (n % 2) * 0.06;
    const to = 0.96 - (n % 3) * 0.07;
    ribbon(ctx, at, phase, 1.7, from, to, true, OUTLINE_SAND, 5.6 * k);
    ribbon(ctx, at, phase, 1.7, from, to, true, n % 2 ? SAND.mid : SAND.light, 4.2 * k);
    ribbon(ctx, at, phase + 0.12, 1.7, from + 0.05, to - 0.05, true, SAND.pale, 1.5 * k);
  }
  // its mouth, with the sand still winding into it
  const top = at(1);
  ctx.fillStyle = 'rgba(150, 98, 30, 0.5)';
  ctx.beginPath();
  ctx.ellipse(top.cx, top.cy, top.rx, top.rx * 0.31, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_SAND;
  ctx.lineWidth = 1.8 * K;
  ctx.stroke();
  for (const [colour, wide, off] of [[SAND.light, 2.6, 0], [SAND.pale, 1.4, Math.PI]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = wide * k;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const s = i / 24;
      const a = -t * 12 + off + s * 4.4;
      const r = top.rx * (1 - s * 0.75);
      const px = top.cx + Math.cos(a) * r;
      const py = top.cy + Math.sin(a) * r * 0.31;
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.stroke();
  }
  // stones, grains and sparks of gold, each flung round on its own steady path
  const bits = fine ? 30 : 8;
  for (let n = 0; n < bits; n++) {
    const q = (n * 0.618 + t * (0.3 + (n % 3) * 0.1)) % 1;
    const l = at(q);
    const a = t * (8 + (n % 5)) + n * 2.4;
    const out = 1.08 + (n % 4) * 0.13;
    const px = l.cx + Math.cos(a) * l.rx * out;
    const py = l.cy + Math.sin(a) * l.rx * 0.34;
    if (fine && n % 5 === 0) {
      // a four-pointed star of gold
      const r = (2.4 + (n % 3) * 0.7) * k;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = t * 5 + n + (i / 8) * TAU;
        const rr = i % 2 ? r * 0.34 : r * 1.25;
        if (i) ctx.lineTo(px + Math.cos(ang) * rr, py + Math.sin(ang) * rr);
        else ctx.moveTo(px + Math.cos(ang) * rr, py + Math.sin(ang) * rr);
      }
      ctx.closePath();
      ctx.fillStyle = '#fff3b0';
      ctx.fill();
      ctx.strokeStyle = '#b06f00';
      ctx.lineWidth = 0.5;
      ctx.stroke();
    } else if (fine && n % 7 === 3) {
      // a tumbling stone
      const r = (1.7 + (n % 3) * 0.6) * k;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const ang = t * 9 + n + (i / 5) * TAU;
        const rr = r * (i % 2 ? 0.75 : 1.15);
        if (i) ctx.lineTo(px + Math.cos(ang) * rr, py + Math.sin(ang) * rr);
        else ctx.moveTo(px + Math.cos(ang) * rr, py + Math.sin(ang) * rr);
      }
      ctx.closePath();
      ctx.fillStyle = '#a8794a';
      ctx.fill();
      ctx.strokeStyle = OUTLINE_SAND;
      ctx.lineWidth = 0.55;
      ctx.stroke();
    } else {
      ctx.fillStyle = n % 3 ? SAND.mid : SAND.pale;
      ctx.beginPath();
      ctx.arc(px, py, (0.75 + (n % 3) * 0.4) * k, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}
const OUTLINE_SAND = '#6e4516';

// on the ground round its foot: arms of sand being dragged in
function drawSwirl(ctx, x, y, r, turn, alpha, arms = 5) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.36);
  ctx.lineCap = 'round';
  for (const [colour, wide] of [[`rgba(138, 90, 30, ${0.75 * alpha})`, 4.2], [`rgba(242, 197, 104, ${0.95 * alpha})`, 2.2]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = wide;
    ctx.beginPath();
    for (let n = 0; n < arms; n++) {
      for (let i = 0; i <= 12; i++) {
        const s = i / 12;
        const a = turn + (n / arms) * TAU + s * 2.5;
        const rr = r * (1 - s * 0.82);
        if (i) ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

// one on the field, in its place among the units so that those it carries pass in front of it and behind
export function drawTwisterUnit(ctx, dpr, w) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const life = w.spec.life;
  // it spins up from the ground, and at the last it swells and thins away
  const grown = Math.min(1, ease(Math.min(1, w.age / 0.45)));
  const fade = Math.min(1, Math.max(0, (life - w.age) / 0.32));
  const foot = w.y + FEET + 1;
  ctx.save();
  ctx.globalAlpha = 0.25 + 0.75 * fade;
  ctx.fillStyle = `rgba(110, 76, 30, ${0.2 * grown})`;
  ctx.beginPath();
  ctx.ellipse(w.x, foot, 27 * grown, 8.4 * grown, 0, 0, TAU);
  ctx.fill();
  drawSwirl(ctx, w.x, foot, 36 * grown, w.age * 9, grown * fade);
  const swell = 1 + (1 - fade) * 0.35;
  ctx.translate(w.x, foot);
  ctx.scale(swell, 1 - (1 - fade) * 0.25);
  drawFunnel(ctx, 0, 0, grown, w.age);
  ctx.restore();
}

// under the units: the quicksand
export function drawGenieGround(ctx, world) {
  if (!world.gnPits || !world.gnPits.length) return;
  ctx.save();
  for (const p of world.gnPits) {
    const m = p.spec;
    const grown = Math.min(1, ease(Math.min(1, p.age / 0.3)), Math.max(0, (m.life - p.age) / 0.35));
    if (grown <= 0.02) continue;
    const r = m.radius * grown;
    const y = p.y + FEET - 1;
    ctx.save();
    ctx.translate(p.x, y);
    ctx.scale(1, 0.62);
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.08);
    gr.addColorStop(0, 'rgba(112, 70, 20, 0.95)');
    gr.addColorStop(0.35, 'rgba(182, 126, 46, 0.92)');
    gr.addColorStop(0.85, 'rgba(232, 188, 96, 0.9)');
    gr.addColorStop(1, 'rgba(242, 207, 124, 0.15)');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.08, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(110, 69, 22, 0.85)';
    ctx.lineWidth = 1.8 * K;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.stroke();
    // rings sliding in toward the middle
    for (let i = 0; i < 3; i++) {
      const q = (p.age * 0.9 + i / 3) % 1;
      ctx.strokeStyle = `rgba(255, 233, 174, ${0.85 * Math.sin(Math.PI * q)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, r * (1 - q * 0.86), 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
    // the whirl of it (the swirl is squashed flatter than the pit, so it is stretched to match)
    ctx.save();
    ctx.translate(p.x, y);
    ctx.scale(1, 0.62 / 0.36);
    drawSwirl(ctx, 0, 0, r * 0.94, p.turn + p.age * 6.5, grown, 6);
    ctx.restore();
    // grains spiralling down into it
    for (let n = 0; n < 12; n++) {
      const q = (n * 0.618 + p.age * 0.65) % 1;
      const a = p.turn + n * 2.4 + p.age * 3 + q * 5;
      ctx.fillStyle = n % 3 ? '#8a5a1e' : '#fff0c0';
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(a) * r * (1 - q), y + Math.sin(a) * r * (1 - q) * 0.62, 1.3 * (1 - q * 0.5), 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

// over the units: the flecks of sand and sparks of gold
export function drawGenieAir(ctx, world) {
  if (!world.gnSparks || !world.gnSparks.length) return;
  ctx.save();
  for (const s of world.gnSparks) {
    ctx.globalAlpha = 1 - (s.age / s.life) ** 2;
    if (s.star) {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = s.turn + (i / 8) * TAU;
        const r = s.r * (i % 2 ? 0.45 : 1.7);
        if (i) ctx.lineTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r);
        else ctx.moveTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = '#ffe16a';
      ctx.fill();
      ctx.strokeStyle = '#a86b00';
      ctx.lineWidth = 0.45;
      ctx.stroke();
    } else {
      ctx.fillStyle = '#c8913c';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

// The ring of sand about him: bands of it whirling at three heights, tipped this way and that. Drawn about the middle of
// his body, in two halves, behind him or in front. `grown` 0..1
export function drawSandRing(ctx, grown, t, front) {
  if (grown <= 0.04) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (const [cy, rx, ry, tip, speed, off] of [[-3.4, 12.5, 4.2, -0.16, 11, 0], [1.6, 15, 5.2, 0.12, 9, 2.1], [6, 12, 3.8, -0.06, 13, 4.2]]) {
    const turn = t * speed + off;
    for (const [shift, long] of [[0, 2.5], [Math.PI, 2.1]]) {
      // only the part of this band on the wanted side of him
      const from = turn + shift;
      const steps = 18;
      const path = new Path2D();
      let drawing = false;
      for (let i = 0; i <= steps; i++) {
        const a = from + (long * i) / steps;
        if ((Math.sin(a) >= 0) !== front) {
          drawing = false;
          continue;
        }
        const px = Math.cos(a) * rx * grown;
        const py = Math.sin(a) * ry * grown;
        const rxp = px * Math.cos(tip) - py * Math.sin(tip);
        const ryp = cy + px * Math.sin(tip) + py * Math.cos(tip);
        if (drawing) path.lineTo(rxp, ryp);
        else path.moveTo(rxp, ryp);
        drawing = true;
      }
      for (const [colour, wide] of [[OUTLINE_SAND, 2.9], [front ? SAND.light : SAND.mid, 2], [SAND.pale, 0.7]]) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = wide * grown;
        ctx.stroke(path);
      }
    }
    for (let n = 0; n < 5; n++) {
      const a = turn * 1.15 + n * 1.26;
      if ((Math.sin(a) >= 0) !== front) continue;
      ctx.fillStyle = n % 2 ? SAND.pale : SAND.mid;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * rx * 1.16 * grown, cy + Math.sin(a) * ry * 1.2 * grown, 0.9, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}
