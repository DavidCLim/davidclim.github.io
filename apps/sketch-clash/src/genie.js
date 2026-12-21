// The Genie. Put him down and there is only his lamp. The first thing that damages it brings him bursting out of the
// spout; he lands on his feet and the lamp is gone. From then on he has three things he can do:
//   the tornado    sent into the thickest crowd of enemies: it sweeps up whoever it reaches, whirls them round and flings
//                  them out again. While they are in it they can do nothing, but everyone else can still shoot at them
//   quicksand      a swirling pit under a knot of enemies: they sink in it and can't walk out
//   the sand ring  when someone gets close or he is hit: sand whirls round him, stopping shots outright, softening
//                  everything else and shoving off whoever is near
// The very big are too heavy to be lifted or held: the tornado and the quicksand only scour them.
import { TAU, K, FEET } from './config.js?v=723';
import { WALL } from './terrain.js?v=723';
import { strikePlaced } from './gizard.js?v=723';
import { interrupt, tooHeavy } from './bubble.js?v=723';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ease = (q) => 1 - (1 - q) ** 3;

export function resetGenieFx(world) {
  world.gnTwisters = [];
  world.gnPits = [];
  world.gnLamps = []; // lamps he has just left
  world.gnSparks = [];
  world.gnDust = []; // soft clouds of it
}

export function dust(world, x, y, n, wide) {
  for (let i = 0; i < Math.ceil(n / 2); i++) {
    const a = rand(0, TAU);
    world.gnDust.push({ x: x + Math.cos(a) * wide * rand(0.15, 0.7), y: y + FEET + Math.sin(a) * wide * 0.25, vx: Math.cos(a) * rand(12, 32), vy: Math.sin(a) * 8 - rand(3, 12), age: 0, life: rand(0.35, 0.75), size: rand(2, 4), deep: i % 3 === 0 });
  }
}

// grains of sand thrown out from a spot (`gold`: how many of them are sparks of magic instead)
export function spray(world, x, y, n, speed, gold = 0) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU);
    const sp = speed * rand(0.35, 1.15);
    world.gnSparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7 - speed * 0.55, r: rand(0.7, 1.7), star: Math.random() < gold, tone: Math.floor(Math.random() * 5), turn: rand(0, TAU), age: 0, life: rand(0.35, 0.75) });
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
  if (u.def.kind === 'gizard') {
    strikePlaced(world, u); // (his lamp goes off in its own way)
    return;
  }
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
export function crowd(world, side, from, reach, far = Infinity) {
  let spot = null;
  let best = 0;
  for (const o of world.units) {
    if (o.side === side || o.cloaked || o.dead || o.buried || Math.hypot(o.x - from.x, o.y - from.y) > far) continue;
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
    if (o.side === u.side || o.cloaked || o.dead || o.buried) continue;
    best = Math.min(best, Math.hypot(o.x - u.x, o.y - u.y));
  }
  return best;
};

// ---------------------------------------------------------------- casting
export function castTornado(world, u, t, spec = u.def.twister) {
  const m = spec;
  const x = clamp(u.x + u.facing * 20, 10, world.w - 10);
  const y = u.y;
  const w = { twister: true, x, y, ang: Math.atan2(t.y - y, t.x - x), age: 0, aim: null, think: 0, puff: 0, held: [], side: u.side, owner: u, spec: m };
  world.gnTwisters.push(w);
  dust(world, x, y, 12, 24);
  spray(world, x, y + FEET - 4, 9, 90);
  if (world.sfx) world.sfx('whoosh', x);
  return w;
}

export function castPit(world, u, spot, spec = u.def.quicksand) {
  const m = spec;
  world.gnPits.push({ x: clamp(spot.x, 12, world.w - 12), y: clamp(spot.y, 20, world.h - 14), age: 0, tick: 0.2, held: new Map(), side: u.side, owner: u, spec: m, turn: rand(0, TAU) });
  dust(world, spot.x, spot.y, 14, m.radius);
  spray(world, spot.x, spot.y + FEET - 3, 7, 62);
  if (world.sfx) world.sfx('slam', spot.x);
}

function raiseRing(world, u) {
  const m = u.def.sandring;
  u.sandT = m.time;
  u.sandBeat = 0;
  dust(world, u.x, u.y, 14, m.radius);
  spray(world, u.x, u.y - 2, 9, 95);
  if (world.sfx) world.sfx('whoosh', u.x);
}

// What gets through to him while the sand is whirling round him. Shots are stopped dead; anything else is softened
export function sandSoak(world, u, dmg, x, y, kind) {
  if (!(u.sandT > 0)) return dmg;
  const shot = kind === 'bullet' || kind === 'arrow' || kind === 'snipe';
  spray(world, x + rand(-3, 3), (y ?? u.y) - 2, shot ? 2 : 3, 55);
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
    spray(world, o.x, o.y - 2, 3, 50);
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
  spray(world, o.x, o.y - 6, 4, 70);
  world.hurt(o, m.damage * rand(0.9, 1.1), o.x, o.y, 'magic', w.owner);
}

const free = (o) => !o.soapShield && !(o.perch && o.perch.state !== 'walk') && !o.lamped && o.popT == null;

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
    spray(world, w.x + rand(-14, 14), w.y + FEET - 3, 1, 46);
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
  // and drags in those a little further off (not the heavy ones)
  if (m.suck && !ending && w.age > 0.25) {
    world.eachEnemyNear(w.side, w.x, w.y, m.suck, (o) => {
      if (o.dead || o.buried || o.swept || o.def.noKnock || o.gnProof > world.clock || !free(o) || tooHeavy(o)) return;
      const dx = w.x - o.x;
      const dy = w.y - o.y;
      const d = Math.hypot(dx, dy);
      if (d > m.suck || d < 4) return;
      const step = Math.min(d, m.draw * (1.15 - d / m.suck) * dt);
      const nx = o.x + (dx / d) * step;
      const ny = o.y + (dy / d) * step;
      if (world.terrain.at(nx, ny + FEET) & WALL) return;
      o.x = nx;
      o.y = ny;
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
    h.r += ((9 + (h.slot % 3) * 4) * (m.wide || 1) - h.r) * Math.min(1, dt * 5);
    o.x = clamp(w.x + Math.cos(h.a) * h.r, 6, world.w - 6);
    o.y = clamp(w.y + Math.sin(h.a) * h.r * 0.45, 10, world.h - 10);
    o.lift = Math.min(1, h.t / 0.4) * ((10 + (h.slot % 4) * 8) * (m.wide || 1) + Math.sin(h.t * 5 + h.slot) * 2);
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
    spray(world, w.x, w.y - 10, 12, 120);
    spray(world, w.x, w.y - 34, 8, 100);
    spray(world, w.x, w.y - 60, 6, 90);
    return false;
  }
  return true;
}

// ---------------------------------------------------------------- the quicksand at work
function release(world, o, pit) {
  if (o.mired !== pit) return;
  o.mired = null;
  o.choke = 0;
  if (pit.spec.smother) o.roll = 0;
  o.gnDry = world.clock + pit.spec.again; // (a breather, so that one pit can't hand them straight on to the next)
}

function churn(world, p, dt) {
  const m = p.spec;
  p.age += dt;
  const ending = p.age >= m.life;
  // whoever steps (or is knocked) into it is caught
  if (!ending && p.age > 0.15) {
    world.eachEnemyNear(p.side, p.x, p.y, m.radius + 16, (o) => {
      if (o.buried || o.swept || o.mired || o.gnDry > world.clock || !free(o) || tooHeavy(o)) return;
      if (Math.hypot(o.x - p.x, (o.y - p.y) / 0.62) > m.radius) return;
      o.mired = p;
      p.held.set(o, { x: o.x, y: o.y, t: 0 });
      o.kx = o.ky = 0;
      dust(world, o.x, o.y, 4, 8);
    });
  }
  for (const [o, h] of p.held) {
    if (o.dead || o.buried || o.swept || o.mired !== p || ending) {
      release(world, o, p);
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
    const air = m.smother;
    const down = Math.min(1, h.t / 0.55) + (air ? air.deep * clamp((h.t - 0.55) / air.over, 0, 1) : 0);
    o.sunk = down * clamp((m.life - p.age) / (air ? 0.6 : 0.3), 0, 1);
    // (how short of breath they are, 0 to 1; and they struggle, more weakly as it goes)
    o.choke = air ? clamp(h.t / (air.over + 0.55), 0, 1) * clamp((m.life - p.age) / 0.6, 0, 1) : 0;
    if (air) o.roll = Math.sin(h.t * (7 - 4 * o.choke)) * 0.2 * (1 - 0.6 * o.choke);
  }
  p.tick -= dt;
  if (!ending && p.tick <= 0) {
    p.tick = m.every;
    for (const [o, h] of p.held) world.hurt(o, m.damage * (1 + (m.smother ? m.smother.ramp * h.t : 0)) * rand(0.9, 1.1), o.x, o.y, 'poison', p.owner); // (no white flash)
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
  for (const d of world.gnDust) {
    d.age += dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vx *= 0.95;
    d.vy *= 0.95;
  }
  if (world.gnDust.some((d) => d.age >= d.life)) world.gnDust = world.gnDust.filter((d) => d.age < d.life);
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
// All of his sand is made the same way, and kept very plain: soft shapes with no hard edges, a few broad bands showing
// which way it is moving, and a few little grains in five shades. Nothing is outlined. Every grain follows its own steady path, worked out
// from its number and the time, so that none of it flickers
export const TONES = ['#a8693f', '#c4854f', '#dc9f66', '#eebb80', '#fbd9a6'];
export const SAND = { deep: '154, 96, 54', shade: '190, 126, 78', body: '220, 162, 104', light: '240, 194, 134', pale: '253, 226, 182' };

const frac = (v) => v - Math.floor(v);
const hash = (n) => frac(Math.sin(n * 12.9898 + 4.137) * 43758.5453);

// a round puff that fades to nothing at its edge, painted once for each colour and then stamped
const puffs = new Map();
function puffArt(rgb) {
  let c = puffs.get(rgb);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${rgb}, 1)`);
  gr.addColorStop(0.45, `rgba(${rgb}, 0.62)`);
  gr.addColorStop(1, `rgba(${rgb}, 0)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  puffs.set(rgb, c);
  return c;
}

// (alpha is on top of whatever the context is already faded to)
export function cloud(ctx, x, y, rx, ry, rgb, alpha) {
  if (alpha <= 0.01 || rx <= 0.1) return;
  const was = ctx.globalAlpha;
  ctx.globalAlpha = was * Math.min(1, alpha);
  ctx.drawImage(puffArt(rgb), x - rx, y - ry, rx * 2, ry * 2);
  ctx.globalAlpha = was;
}

// grains are gathered by shade and each shade painted in one go
const bags = () => TONES.map(() => new Path2D());
const grain = (b, tone, x, y, r) => b[tone].rect(x - r, y - r, r * 2, r * 2);
function pour(ctx, b, alpha = 1) {
  const was = ctx.globalAlpha;
  ctx.globalAlpha = was * alpha;
  b.forEach((path, i) => {
    ctx.fillStyle = TONES[i];
    ctx.fill(path);
  });
  ctx.globalAlpha = was;
}

// Grains are slow to draw many times over: with a crowd of tornadoes or pits about, each is made of fewer
// (nobody could pick them out in all that, and the field keeps moving smoothly)
const fineness = (crowd) => (crowd <= 2 ? 1 : crowd <= 4 ? 0.6 : 0.34);

// ---------------------------------------------------------------- the tornado
export const HIGH = 82; // how tall a tornado stands

// half its width at height q (0 at the foot, 1 at the top): splayed where it meets the ground, pinched to a thin stem,
// then opening out wider and wider to a broad flat head
function girth(q) {
  if (q < 0.18) return 7.6 - 4.2 * Math.sin((Math.min(1, q / 0.18) * Math.PI) / 2);
  const s = (q - 0.18) / 0.82;
  return 3.4 + 22 * s ** 1.75 + (q > 0.84 ? 6 * ((q - 0.84) / 0.16) ** 2 : 0);
}

// the grain of the funnel's skin, painted once: a tile of fine specks, dark and pale
let speckled = null;
function speckle() {
  if (speckled) return speckled;
  speckled = document.createElement('canvas');
  speckled.width = speckled.height = 96;
  const g = speckled.getContext('2d');
  for (let n = 0; n < 420; n++) {
    const side = 1.2 + hash(n + 900) ** 2 * 2;
    g.fillStyle = `rgb(${[SAND.deep, SAND.shade, SAND.pale, SAND.deep][n % 4]})`;
    g.fillRect(Math.floor(hash(n + 901) * 94), Math.floor(hash(n + 902) * 94), side, side);
  }
  return speckled;
}

// A funnel of whirling sand, its foot at (x, y). `grown` 0..1; `t` turns it; `high` is how tall it is (the little one
// in his hands leaves off some of the finer things)
// (from: it is coming out of a spout at (x, y), not standing on the ground: { bend(q): how far over it has curved at
// height q, wide: how much it has filled out })
export function drawFunnel(ctx, x, y, grown, t, high = HIGH, detail = 1, from = null) {
  if (grown <= 0.04) return;
  const k = (high / HIGH) * grown;
  const fine = high > 20;
  // its middle and half width at height q: the stem snakes from side to side, the foot stays put
  const at = (q) => ({
    cx: x + (Math.sin(t * 2.9 + q * 5.4) * 5.2 + Math.sin(t * 1.6 + q * 10) * 1.8) * q ** 0.8 * k + (from ? from.bend(q) : 0),
    cy: y - q * high * grown,
    rx: girth(Math.min(1.04, q)) * k * (from ? from.wide * Math.min(1, 0.14 + q / 0.32) : 1), // (narrow where it leaves the spout)
  });
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // the body of it: a soft outer skin, then the thick of it, lit from the upper left
  const shape = (swell) => {
    ctx.beginPath();
    for (let i = 0; i <= 18; i++) {
      const l = at(i / 18);
      if (i) ctx.lineTo(l.cx - l.rx * swell, l.cy);
      else ctx.moveTo(l.cx - l.rx * swell, l.cy);
    }
    const lid = at(1);
    ctx.ellipse(lid.cx, lid.cy, lid.rx * swell, lid.rx * 0.2 * swell, 0, Math.PI, TAU);
    for (let i = 17; i >= 0; i--) {
      const l = at(i / 18);
      ctx.lineTo(l.cx + l.rx * swell, l.cy);
    }
    ctx.closePath();
  };
  const across = (a) => {
    const mid = x + (from ? from.bend(0.7) : 0);
    const gr = ctx.createLinearGradient(mid - 26 * k, 0, mid + 26 * k, 0);
    gr.addColorStop(0, `rgba(${SAND.body}, ${a})`);
    gr.addColorStop(0.3, `rgba(${SAND.light}, ${a})`);
    gr.addColorStop(0.65, `rgba(${SAND.body}, ${a})`);
    gr.addColorStop(1, `rgba(${SAND.shade}, ${a})`);
    return gr;
  };
  shape(1.2);
  ctx.fillStyle = across(0.3);
  ctx.fill();
  shape(1);
  ctx.fillStyle = across(0.9);
  ctx.fill();
  // grain all through it, streaming round and up
  const grainy = ctx.createPattern(speckle(), 'repeat');
  grainy.setTransform(new DOMMatrix([0.5, 0, 0, 0.5, x + ((t * 34) % 48), y - ((t * 22) % 48)]));
  ctx.fillStyle = grainy;
  ctx.globalAlpha *= 0.5;
  ctx.fill();
  ctx.globalAlpha *= 2;

  // a few broad bands going round it, climbing as it spins, light and dark by turns
  const bands = fine ? 9 : 4;
  for (let n = 0; n < bands; n++) {
    const q = frac(n / bands + t * 0.16);
    const l = at(q);
    const rx = l.rx * 0.96;
    const a = frac((n * 2.4 + t * 6.5) / TAU) * TAU - 2.5;
    // (only what is on the near side of it, and each fading away at the foot and the top)
    const from = Math.max(a, 0);
    const to = Math.min(a + 2.5, Math.PI);
    if (to - from < 0.15) continue;
    const see = Math.min(1, Math.sin(Math.PI * q) * 2.2);
    ctx.strokeStyle = n % 2 ? `rgba(${SAND.pale}, ${see})` : `rgba(${SAND.deep}, ${0.55 * see})`;
    ctx.lineWidth = (2 + 1.4 * q) * k;
    ctx.beginPath();
    ctx.ellipse(l.cx, l.cy, rx, rx * 0.22 + 0.8 * k, 0, from, to);
    ctx.stroke();
  }

  // its head: a soft spread off the top
  const head = at(1);
  cloud(ctx, head.cx, head.cy - 1.5 * k, head.rx * 1.45, head.rx * 0.44, SAND.light, 0.75);
  cloud(ctx, head.cx, head.cy - 0.5 * k, head.rx * 0.9, head.rx * 0.2, SAND.deep, 0.4);

  // a little dust where it meets the ground
  for (let n = 0; n < (from ? 0 : 3); n++) {
    const a = n * 2.1 + t * 2.6;
    cloud(ctx, x + Math.cos(a) * 11 * k, y + Math.sin(a) * 3 * k - 2.5 * k, 11 * k, 5.6 * k, n % 2 ? SAND.light : SAND.body, 0.75);
  }

  // the sand it is made of: grain all over its near side, racing round and climbing
  const skin = bags();
  const specks = fine ? Math.round(110 * detail * Math.max(1, high / HIGH)) : 24;
  for (let n = 0; n < specks; n++) {
    const q = frac(hash(n + 40.3) + t * (0.12 + hash(n + 41) * 0.14));
    const a = hash(n + 42.7) * TAU + t * (5.5 + hash(n + 43) * 2);
    if (Math.sin(a) < 0) continue; // (round the back)
    const l = at(q);
    grain(skin, Math.floor(hash(n + 44.5) * 4), l.cx + Math.cos(a) * l.rx * 0.96, l.cy + Math.sin(a) * l.rx * 0.22, (0.4 + hash(n + 45.1) ** 2 * 0.75) * k);
  }
  pour(ctx, skin, 0.9);
  // loose sand torn off its sides
  for (let n = 0; n < (fine ? 7 : 3); n++) {
    const q = frac(n / 7 + t * 0.22);
    const l = at(q);
    cloud(ctx, l.cx + (n % 2 ? 1 : -1) * l.rx * 1.05, l.cy, (4 + 4 * q) * k, 2.6 * k, n % 3 ? SAND.body : SAND.shade, 0.6 * Math.sin(Math.PI * q));
  }

  // and grains flung round it
  const body = bags();
  const grains = fine ? Math.round(44 * detail) : 12;
  for (let n = 0; n < grains; n++) {
    const q = frac(hash(n + 0.3) + t * (0.1 + hash(n) * 0.18));
    const l = at(q);
    const a = hash(n + 0.7) * TAU + t * (5 + hash(n) * 4);
    const r = l.rx * (1.14 + hash(n + 1.9) * 0.55);
    grain(body, 1 + Math.floor(hash(n + 5.5) * 3), l.cx + Math.cos(a) * r, l.cy + Math.sin(a) * r * 0.24, (0.45 + hash(n + 6.1) * 0.55) * k);
  }
  pour(ctx, body, 0.95);
  ctx.restore();
}

// one on the field, in its place among the units so that those it carries pass in front of it and behind. `crowd` is
// how many there are altogether
export function drawTwisterUnit(ctx, dpr, w, crowd = 1) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const life = w.spec.life;
  // it spins up from the ground, and at the last it swells and thins away
  const grown = Math.min(1, ease(Math.min(1, w.age / 0.45)));
  const fade = Math.min(1, Math.max(0, (life - w.age) / 0.32));
  const foot = w.y + FEET + 1;
  ctx.save();
  ctx.globalAlpha = 0.2 + 0.8 * fade;
  // the ground beneath it, scoured: a soft stain with no edge
  const broad = w.spec.wide || 1;
  cloud(ctx, w.x, foot, 36 * grown * broad, 11.5 * grown * broad, SAND.shade, 0.5);
  const swell = 1 + (1 - fade) * 0.35;
  ctx.translate(w.x, foot);
  ctx.scale(swell, 1 - (1 - fade) * 0.25);
  drawFunnel(ctx, 0, 0, grown, w.age, HIGH * (w.spec.tall || 1), fineness(crowd));
  ctx.restore();
}

// ---------------------------------------------------------------- the quicksand
const FLAT = 0.58; // how squashed the pit looks, seen from where we are

// It has no edge anywhere: the sand is deepest in colour at the middle and thins out to nothing, in a ragged way, with
// scattered grains going on past it into the ground
const pitGrown = (p) => Math.min(1, ease(Math.min(1, p.age / (0.35 * Math.max(1, p.spec.radius / 50)))), Math.max(0, (p.spec.life - p.age) / 0.45));

// a pit of radius `r` about (cx, y), as it is `age` seconds on, turned `turn`, at strength `grown`
export function paintPit(ctx, cx, y, r, turn, age, grown, detail) {
  const p = { turn, age };
  const big = Math.max(1, r / 42); // (the Gizard's great pool: more arms, broader, and grain to match)
  const arms = big > 1.6 ? 4 : 2;
  const broad = big ** 0.8;
  ctx.save();
  ctx.globalAlpha = grown;
  ctx.translate(cx, y);
  ctx.scale(1, FLAT);
  // the spread of it: one long soft fade
  const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.5);
  gr.addColorStop(0, `rgba(${SAND.shade}, 0.96)`);
  gr.addColorStop(0.22, `rgba(${SAND.body}, 0.94)`);
  gr.addColorStop(0.46, `rgba(${SAND.light}, 0.92)`);
  gr.addColorStop(0.68, `rgba(${SAND.light}, 0.6)`);
  gr.addColorStop(1, `rgba(${SAND.pale}, 0)`);
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.5, 0, TAU);
  ctx.fill();
  // sunk in the middle
  cloud(ctx, 0, 0, r * 0.5, r * 0.5, SAND.deep, 0.75);
  // sand turning slowly round in a great one
  if (big > 1.6) {
    for (let n = 0; n < 14; n++) {
      const ang = hash(n + 90) * TAU + p.turn + p.age * (0.5 + hash(n + 91) * 0.6);
      const rr = r * (0.2 + hash(n + 92) * 0.75);
      cloud(ctx, Math.cos(ang) * rr, Math.sin(ang) * rr, r * 0.24, r * 0.24, n % 2 ? SAND.pale : SAND.shade, 0.5);
    }
  }
  // the pull of it: soft arms winding slowly in, thinning to nothing at both ends
  ctx.lineCap = 'butt';
  for (let n = 0; n < arms; n++) {
    for (let part = 0; part < 4; part++) {
      const path = new Path2D();
      for (let i = 0; i <= 5; i++) {
        const along = (part + i / 5) / 4;
        const ang = p.turn + p.age * 1.9 + (n / arms) * TAU + along * 3.4;
        const rr = r * (0.94 - along * 0.74);
        if (i) path.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        else path.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
      const see = [0.4, 1, 1, 0.55][part];
      for (const [rgb, off, wide, a] of [[SAND.deep, 1.8, 3.4, 0.28], [SAND.pale, -0.6, 3, 0.7]]) {
        ctx.strokeStyle = `rgba(${rgb}, ${a * see})`;
        ctx.lineWidth = wide * broad * (0.55 + 0.45 * see);
        ctx.save();
        ctx.translate(0, off);
        ctx.stroke(path);
        ctx.restore();
      }
    }
  }
  ctx.restore();
  // a few grains, creeping inward and round
  const near = bags();
  const out = bags();
  const grains = Math.round(36 * detail * (big > 1 ? big * big * 0.7 : 1));
  for (let n = 0; n < grains; n++) {
    const q = frac(hash(n + 200) - p.age * (0.05 + hash(n + 201) * 0.09));
    const far = r * (0.12 + q ** 0.8 * 1.3);
    const a = hash(n + 202) * TAU + p.turn + p.age * (0.35 + (1 - q) * 2.1);
    grain(far < r * 0.9 ? near : out, Math.floor(hash(n + 203) * 4), cx + Math.cos(a) * far, y + Math.sin(a) * far * FLAT, (0.45 + hash(n + 204) ** 2 * 0.65) * Math.min(1.5, big));
  }
  ctx.save();
  pour(ctx, near, 0.8 * grown);
  pour(ctx, out, 0.4 * grown);
  ctx.restore();
}

// under the units: the quicksand
export function drawGenieGround(ctx, world) {
  if (!world.gnPits || !world.gnPits.length) return;
  const detail = fineness(world.gnPits.length);
  for (const p of world.gnPits) {
    const grown = pitGrown(p);
    if (grown > 0.02) paintPit(ctx, p.x, p.y + FEET - 1, p.spec.radius * (0.55 + 0.45 * grown), p.turn, p.age, grown, detail);
  }
}

// where someone goes into the quicksand: sand banked softly round them, hiding where they are cut off
export function drawSandLip(ctx, x, y, wide, sunk, t) {
  if (sunk <= 0.04) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, sunk * 1.4);
  cloud(ctx, x, y + 1.3, wide * 1.45, wide * 0.36, SAND.body, 0.85);
  cloud(ctx, x, y + 0.7, wide * 1.06, wide * 0.23, SAND.light, 1);
  cloud(ctx, x, y + 0.6, wide * 0.8, wide * 0.16, SAND.light, 1);
  const b = bags();
  for (let n = 0; n < 7; n++) {
    const a = hash(n + 300) * TAU + t * 0.7;
    const far = Math.sqrt(hash(n + 301)) * wide * 1.3;
    grain(b, Math.floor(hash(n + 302) * 5), x + Math.cos(a) * far, y + 0.6 + Math.sin(a) * far * 0.24, 0.28 + hash(n + 303) ** 3 * 0.65);
  }
  pour(ctx, b, 0.85);
  ctx.restore();
}

// over the units: dust, flying grains, and the gold sparks of his lamp
export function drawGenieAir(ctx, world) {
  if (!world.gnSparks || (!world.gnSparks.length && !world.gnDust.length)) return;
  ctx.save();
  for (const d of world.gnDust) {
    const q = d.age / d.life;
    const size = d.size * (1 + q * 1.5);
    cloud(ctx, d.x, d.y, size * 1.7, size * 1.25, d.deep ? SAND.body : SAND.light, 0.75 * (1 - q) * Math.min(1, q * 6 + 0.3));
  }
  // grains in three batches by how faded they are
  const fading = [bags(), bags(), bags()];
  for (const s of world.gnSparks) {
    const fade = 1 - (s.age / s.life) ** 2;
    if (!s.star) {
      grain(fading[fade > 0.7 ? 0 : fade > 0.35 ? 1 : 2], s.tone, s.x, s.y, s.r * 0.62);
      continue;
    }
    ctx.globalAlpha = fade;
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
    ctx.globalAlpha = 1;
  }
  pour(ctx, fading[0], 1);
  pour(ctx, fading[1], 0.65);
  pour(ctx, fading[2], 0.32);
  ctx.restore();
}

// ---------------------------------------------------------------- the ring of sand
// One ring of sand whirling about him, tipped a little: two soft trails chasing each other with a few grains along it.
// Drawn about the middle of his body, in two halves, behind him or in front. `grown` 0..1
export function drawSandRing(ctx, grown, t, front) {
  if (grown <= 0.04) return;
  ctx.save();
  ctx.lineCap = 'round';
  const cy = 2.4;
  const rx = 15;
  const ry = 5.4;
  const tip = -0.1;
  const turn = t * 8.6;
  const cos = Math.cos(tip);
  const sin = Math.sin(tip);
  const on = (a, out = 1) => {
    const px = Math.cos(a) * rx * out * grown;
    const py = Math.sin(a) * ry * out * grown;
    return [px * cos - py * sin, cy + px * sin + py * cos];
  };
  // two streams, thickest at their heads and trailing away behind
  for (const shift of [0, Math.PI]) {
    for (let part = 0; part < 4; part++) {
      const lead = (part + 1) / 4;
      const path = new Path2D();
      let drawing = false;
      for (let i = 0; i <= 5; i++) {
        const a = turn + shift - 2.7 * (1 - (part + i / 5) / 4);
        if ((Math.sin(a) >= 0) !== front) {
          drawing = false;
          continue;
        }
        const [px, py] = on(a);
        if (drawing) path.lineTo(px, py);
        else path.moveTo(px, py);
        drawing = true;
      }
      ctx.lineCap = part === 3 ? 'round' : 'butt';
      for (const [rgb, wide, alpha] of [[SAND.body, 5.4, 0.34], [front ? SAND.light : SAND.body, 2.7, 0.95]]) {
        ctx.strokeStyle = `rgba(${rgb}, ${alpha * lead})`;
        ctx.lineWidth = wide * (0.35 + 0.65 * lead) * grown;
        ctx.stroke(path);
      }
    }
  }
  const b = bags();
  for (let n = 0; n < 9; n++) {
    const a = turn * (0.9 + hash(n) * 0.22) + hash(n + 0.5) * TAU;
    if ((Math.sin(a) >= 0) !== front) continue;
    const [px, py] = on(a, 0.9 + hash(n + 1.5) * 0.34);
    grain(b, Math.floor(hash(n + 3.5) * 4), px, py, (0.45 + hash(n + 4.5) * 0.55) * grown);
  }
  pour(ctx, b, front ? 1 : 0.7);
  ctx.restore();
}
