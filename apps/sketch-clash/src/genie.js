// The Genie. Put him down and there is only his lamp. The first thing that damages it brings him bursting out of the
// spout; he lands on his feet and the lamp is gone. From then on he has three things he can do:
//   the tornado    sent into the thickest crowd of enemies: it sweeps up whoever it reaches, whirls them round and flings
//                  them out again. While they are in it they can do nothing, but everyone else can still shoot at them
//   quicksand      a swirling pit under a knot of enemies: they sink in it and can't walk out
//   the sand ring  when someone gets close or he is hit: sand whirls round him, stopping shots outright, softening
//                  everything else and shoving off whoever is near
// The very big are too heavy to be lifted or held: the tornado and the quicksand only scour them.
import { TAU, K, FEET } from './config.js?v=306';
import { WALL } from './terrain.js?v=306';
import { interrupt, tooHeavy } from './bubble.js?v=306';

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

function dust(world, x, y, n, wide) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU);
    world.gnDust.push({ x: x + Math.cos(a) * wide * rand(0.15, 0.7), y: y + FEET + Math.sin(a) * wide * 0.25, vx: Math.cos(a) * rand(12, 32), vy: Math.sin(a) * 8 - rand(3, 12), age: 0, life: rand(0.35, 0.75), size: rand(2, 4), deep: i % 3 === 0 });
  }
}

// grains of sand thrown out from a spot (`gold`: how many of them are sparks of magic instead)
function spray(world, x, y, n, speed, gold = 0) {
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
  spray(world, x, y + FEET - 4, 40, 90);
  if (world.sfx) world.sfx('whoosh', x);
}

function castPit(world, u, spot) {
  const m = u.def.quicksand;
  world.gnPits.push({ x: clamp(spot.x, 12, world.w - 12), y: clamp(spot.y, 20, world.h - 14), age: 0, tick: 0.2, held: new Map(), side: u.side, owner: u, spec: m, turn: rand(0, TAU) });
  dust(world, spot.x, spot.y, 14, m.radius);
  spray(world, spot.x, spot.y + FEET - 3, 34, 62);
  if (world.sfx) world.sfx('slam', spot.x);
}

function raiseRing(world, u) {
  const m = u.def.sandring;
  u.sandT = m.time;
  u.sandBeat = 0;
  dust(world, u.x, u.y, 14, m.radius);
  spray(world, u.x, u.y - 2, 40, 95);
  if (world.sfx) world.sfx('whoosh', u.x);
}

// What gets through to him while the sand is whirling round him. Shots are stopped dead; anything else is softened
export function sandSoak(world, u, dmg, x, y, kind) {
  if (!(u.sandT > 0)) return dmg;
  const shot = kind === 'bullet' || kind === 'arrow' || kind === 'snipe';
  spray(world, x + rand(-3, 3), (y ?? u.y) - 2, shot ? 7 : 11, 55);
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
    spray(world, o.x, o.y - 2, 10, 50);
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
  spray(world, o.x, o.y - 6, 18, 70);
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
    spray(world, w.x + rand(-14, 14), w.y + FEET - 3, 3, 46);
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
    spray(world, w.x, w.y - 10, 55, 120);
    spray(world, w.x, w.y - 34, 40, 100);
    spray(world, w.x, w.y - 60, 30, 90);
    return false;
  }
  return true;
}

// ---------------------------------------------------------------- the quicksand at work
function release(world, o, pit) {
  if (o.mired !== pit) return;
  o.mired = null;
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
// All of his sand is made the same way: soft clouds with no edges, thin streaks showing which way it is moving, and
// thousands of little grains in five shades. Nothing is outlined. Every grain follows its own steady path, worked out
// from its number and the time, so that none of it flickers
const TONES = ['#a8693f', '#c4854f', '#dc9f66', '#eebb80', '#fbd9a6'];
const SAND = { deep: '154, 96, 54', shade: '190, 126, 78', body: '220, 162, 104', light: '240, 194, 134', pale: '253, 226, 182' };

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
function cloud(ctx, x, y, rx, ry, rgb, alpha) {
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

// Thousands of grains are slow to draw many times over: with a crowd of tornadoes or pits about, each is made of fewer
// (nobody could pick them out in all that, and the field keeps moving smoothly)
const fineness = (crowd) => (crowd <= 2 ? 1 : crowd <= 4 ? 0.6 : 0.34);

// ---------------------------------------------------------------- the tornado
const HIGH = 82; // how tall a tornado stands

// half its width at height q (0 at the foot, 1 at the top): splayed where it meets the ground, pinched to a thin stem,
// then opening out wider and wider to a broad flat head
function girth(q) {
  if (q < 0.18) return 7.6 - 4.2 * Math.sin((Math.min(1, q / 0.18) * Math.PI) / 2);
  const s = (q - 0.18) / 0.82;
  return 3.4 + 22 * s ** 1.75 + (q > 0.84 ? 6 * ((q - 0.84) / 0.16) ** 2 : 0);
}

// A funnel of whirling sand, its foot at (x, y). `grown` 0..1; `t` turns it; `high` is how tall it is (the little one
// in his hands leaves off some of the finer things)
export function drawFunnel(ctx, x, y, grown, t, high = HIGH, detail = 1) {
  if (grown <= 0.04) return;
  const k = (high / HIGH) * grown;
  const fine = high > 20;
  // its middle and half width at height q: the stem snakes from side to side, the foot stays put
  const at = (q) => ({
    cx: x + (Math.sin(t * 2.9 + q * 5.4) * 5.2 + Math.sin(t * 1.6 + q * 10) * 1.8) * q ** 0.8 * k,
    cy: y - q * high * grown,
    rx: girth(Math.min(1.04, q)) * k,
  });
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // a haze of fine sand hanging round it
  const hazes = detail < 0.5 ? 6 : 11;
  for (let i = 0; i <= hazes; i++) {
    const l = at(i / hazes);
    cloud(ctx, l.cx, l.cy, l.rx * 1.75 + 3 * k, l.rx * 0.5 + 5.5 * k, SAND.light, 0.3);
  }

  // the loose coils that wind round it, standing well off the stem: first the halves that pass behind
  const coil = (front) => {
    for (const [from, to, turns, off, speed, wide] of [[0.03, 0.72, 4.3, 0, 7.5, 1], [0.1, 0.62, 2.6, 2.6, 9.5, 0.62]]) {
      const N = Math.round(turns * (detail < 0.5 ? 18 : 26));
      const thin = new Path2D();
      const thick = new Path2D();
      const under = new Path2D();
      const b = bags();
      let last = null;
      for (let i = 0; i <= N; i++) {
        const s = i / N;
        const q = from + (to - from) * s;
        const l = at(q);
        const a = t * speed + off - s * turns * TAU;
        const R = l.rx + (4.6 + 5.4 * Math.sin(Math.PI * s) + Math.sin(s * 17 + t * 2) * 1.2) * k;
        const here = [l.cx + Math.cos(a) * R, l.cy + Math.sin(a) * R * 0.3, Math.sin(a) >= 0];
        if (last && here[2] === front && last[2] === front) {
          const path = Math.sin(Math.PI * s) > 0.6 ? thick : thin;
          path.moveTo(last[0], last[1]);
          path.lineTo(here[0], here[1]);
          under.moveTo(last[0], last[1] + 0.9 * k);
          under.lineTo(here[0], here[1] + 0.9 * k);
          // grains shaken loose along it
          if (fine && detail > 0.5 && i % 2 === 0) grain(b, 1 + ((i + (front ? 1 : 0)) % 4), here[0] + (hash(i + off * 31) - 0.5) * 4.5 * k, here[1] + (hash(i * 3.1 + off) - 0.5) * 3.5 * k, (0.3 + hash(i * 7.7) * 0.5) * k);
        }
        last = here;
      }
      const seen = front ? 1 : 0.55;
      ctx.strokeStyle = `rgba(${SAND.shade}, ${0.6 * seen})`;
      ctx.lineWidth = 1.7 * wide * k;
      ctx.stroke(under);
      ctx.strokeStyle = `rgba(${SAND.light}, ${0.92 * seen})`;
      ctx.lineWidth = 1.2 * wide * k;
      ctx.stroke(thin);
      ctx.lineWidth = 2.2 * wide * k;
      ctx.stroke(thick);
      ctx.strokeStyle = `rgba(${SAND.pale}, ${0.85 * seen})`;
      ctx.lineWidth = 0.7 * wide * k;
      ctx.stroke(thick);
      pour(ctx, b, seen);
    }
  };
  coil(false);

  // the body of it: a soft outer skin, then the thick of it, lit from the upper left
  const shape = (swell) => {
    ctx.beginPath();
    for (let i = 0; i <= 22; i++) {
      const l = at(i / 22);
      const rag = 1 + Math.sin(i * 2.3 - t * 11) * 0.07;
      if (i) ctx.lineTo(l.cx - l.rx * swell * rag, l.cy);
      else ctx.moveTo(l.cx - l.rx * swell * rag, l.cy);
    }
    const lid = at(1);
    ctx.ellipse(lid.cx, lid.cy, lid.rx * swell, lid.rx * 0.2 * swell, 0, Math.PI, TAU);
    for (let i = 21; i >= 0; i--) {
      const l = at(i / 22);
      const rag = 1 + Math.sin(i * 1.9 - t * 9 + 2) * 0.07;
      ctx.lineTo(l.cx + l.rx * swell * rag, l.cy);
    }
    ctx.closePath();
  };
  const across = (a) => {
    const gr = ctx.createLinearGradient(x - 26 * k, 0, x + 26 * k, 0);
    gr.addColorStop(0, `rgba(${SAND.body}, ${a})`);
    gr.addColorStop(0.36, `rgba(${SAND.light}, ${a})`);
    gr.addColorStop(0.66, `rgba(${SAND.body}, ${a})`);
    gr.addColorStop(1, `rgba(${SAND.shade}, ${a})`);
    return gr;
  };
  shape(1.2);
  ctx.fillStyle = across(0.3);
  ctx.fill();
  shape(1);
  ctx.fillStyle = across(0.86);
  ctx.fill();

  // streaks of sand racing round the face of it
  const dark = [new Path2D(), new Path2D()];
  const pale = [new Path2D(), new Path2D()];
  const streaks = fine ? Math.round(62 * (0.4 + 0.6 * detail)) : 14;
  for (let n = 0; n < streaks; n++) {
    const q = frac(n * 0.618 + t * (0.05 + (n % 4) * 0.018));
    const l = at(q);
    const rx = l.rx * (0.76 + hash(n) * 0.36);
    const ry = rx * 0.22 + 0.8 * k;
    const a = frac((n * 2.4 + t * (7 + (n % 5))) / TAU) * TAU;
    const long = 0.7 + hash(n + 9) * 1.5;
    // (only what is on the near side of it)
    const from = Math.max(a, 0);
    const to = Math.min(a + long, Math.PI);
    if (to - from < 0.12) continue;
    const path = (n % 5 < 2 ? dark : pale)[n % 2];
    const drop = (hash(n + 21) - 0.5) * 2.4 * k;
    path.moveTo(l.cx + Math.cos(from) * rx, l.cy + drop + Math.sin(from) * ry);
    path.ellipse(l.cx, l.cy + drop, rx, ry, 0, from, to);
  }
  [[dark, `rgba(${SAND.deep}, 0.42)`, `rgba(${SAND.shade}, 0.75)`], [pale, `rgba(${SAND.pale}, 0.9)`, `rgba(${SAND.light}, 0.95)`]].forEach(([paths, one, two]) => {
    ctx.strokeStyle = one;
    ctx.lineWidth = 0.75 * k;
    ctx.stroke(paths[0]);
    ctx.strokeStyle = two;
    ctx.lineWidth = 1.7 * k;
    ctx.stroke(paths[1]);
  });

  // the grain of it, carried round and up; one in five has been flung clear
  const body = bags();
  const grains = fine ? Math.round(460 * detail) : 70;
  for (let n = 0; n < grains; n++) {
    const h = hash(n);
    const q = frac(hash(n + 0.3) + t * (0.1 + h * 0.2));
    const l = at(q);
    const a = hash(n + 0.7) * TAU + t * (5.5 + h * 5);
    const clear = n % 5 === 0;
    const r = l.rx * (clear ? 1.12 + hash(n + 1.9) * 0.62 : 0.4 + 0.68 * Math.sqrt(hash(n + 2.2))) + (clear ? hash(n + 4) * 3 * k : 0);
    if (!clear && Math.sin(a) < -0.15) continue; // (round the back, out of sight)
    const light = Math.cos(a) < -0.25 ? 1 : 0;
    const tone = Math.min(4, Math.floor(hash(n + 5.5) * 4) + light);
    grain(body, tone, l.cx + Math.cos(a) * r, l.cy + Math.sin(a) * r * 0.24 + (hash(n + 3.3) - 0.5) * 3.4 * k, (0.2 + hash(n + 6.1) ** 3 * 0.74) * k);
  }
  pour(ctx, body, 0.95);
  coil(true);

  // its head: broad flat sweeps of sand spinning off the top and thinning away
  const head = at(1);
  cloud(ctx, head.cx, head.cy - 1.5 * k, head.rx * 1.5, head.rx * 0.46, SAND.body, 0.5);
  cloud(ctx, head.cx, head.cy - 0.5 * k, head.rx * 0.92, head.rx * 0.2, SAND.deep, 0.42);
  const flung = bags();
  for (let n = 0; n < (fine ? 9 : 4); n++) {
    const q = 0.86 + (n / 9) * 0.2;
    const l = at(q);
    const rx = l.rx * (1.04 + hash(n + 40) * 0.5);
    const ry = rx * (0.15 + hash(n + 41) * 0.07);
    const a = t * (6 + (n % 4) * 1.3) + n * 2.2;
    const long = 2.4 + hash(n + 42) * 2;
    for (const [part, alpha, wide] of [[0, 0.3, 0.9], [1, 0.62, 1.8], [2, 0.92, 2.4]]) {
      ctx.strokeStyle = `rgba(${n % 3 === 0 ? SAND.shade : n % 3 === 1 ? SAND.light : SAND.pale}, ${alpha})`;
      ctx.lineWidth = wide * (n % 2 ? 0.65 : 1) * k;
      ctx.beginPath();
      ctx.ellipse(l.cx, l.cy, rx, ry, Math.sin(n) * 0.07, a + (long * part) / 3, a + (long * (part + 1)) / 3);
      ctx.stroke();
    }
    if (!fine || detail < 0.5) continue;
    for (let i = 0; i < 9; i++) {
      const ga = a + long + hash(n * 11 + i) * 1.4 - 0.5;
      const out = 1 + hash(n * 13 + i) * 0.24;
      grain(flung, 1 + (i % 4), l.cx + Math.cos(ga) * rx * out, l.cy + Math.sin(ga) * ry * out + (hash(n + i * 5) - 0.5) * 3 * k, (0.3 + hash(i + n) * 0.55) * k);
    }
  }
  pour(ctx, flung, 0.9);

  // where it tears at the ground: a boil of dust, and clods and grit thrown up and falling back
  for (let n = 0; n < (fine ? (detail < 0.5 ? 6 : 13) : 4); n++) {
    const a = n * 2.4 + t * (2.4 + (n % 3));
    const far = (4 + hash(n + 60) * 17) * k;
    const lift = Math.abs(Math.sin(t * 5 + n)) * 4.5 * k;
    cloud(ctx, x + Math.cos(a) * far, y + Math.sin(a) * far * 0.28 - lift - 2 * k, (6 + hash(n + 61) * 7) * k, (3.6 + hash(n + 62) * 3.6) * k, n % 3 ? SAND.light : SAND.body, 0.72);
  }
  const grit = bags();
  const flying = fine ? Math.round(70 * detail) : 10;
  for (let n = 0; n < flying; n++) {
    const h = hash(n + 80);
    const p = frac(hash(n + 81) + t * (0.75 + h * 0.8));
    const a = hash(n + 82) * TAU + t * 1.2;
    const far = (3 + p * (12 + h * 22)) * k;
    const up = Math.sin(Math.PI * p) * (2 + hash(n + 83) ** 2 * 19) * k;
    grain(grit, Math.floor(hash(n + 84) * 4), x + Math.cos(a) * far, y + Math.sin(a) * far * 0.3 - up, (n % 9 === 0 ? 1.25 : 0.4 + h * 0.5) * k * (1 - p * 0.35));
  }
  pour(ctx, grit);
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
  cloud(ctx, w.x, foot, 40 * grown, 13 * grown, SAND.shade, 0.5);
  cloud(ctx, w.x, foot, 24 * grown, 8 * grown, SAND.deep, 0.34);
  const swell = 1 + (1 - fade) * 0.35;
  ctx.translate(w.x, foot);
  ctx.scale(swell, 1 - (1 - fade) * 0.25);
  drawFunnel(ctx, 0, 0, grown, w.age, HIGH, fineness(crowd));
  ctx.restore();
}

// ---------------------------------------------------------------- the quicksand
const FLAT = 0.58; // how squashed the pit looks, seen from where we are

// It has no edge anywhere: the sand is deepest in colour at the middle and thins out to nothing, in a ragged way, with
// scattered grains going on past it into the ground
const pitGrown = (p) => Math.min(1, ease(Math.min(1, p.age / 0.35)), Math.max(0, (p.spec.life - p.age) / 0.45));

// a pit of radius `r` about (cx, y), as it is `age` seconds on, turned `turn`, at strength `grown`
function paintPit(ctx, cx, y, r, turn, age, grown, detail) {
  const p = { turn, age };
  ctx.save();
  ctx.globalAlpha = grown;
  ctx.translate(cx, y);
  ctx.scale(1, FLAT);
  // the spread of it: one long soft fade, made uneven by drifts round the outside
  const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.5);
  gr.addColorStop(0, `rgba(${SAND.shade}, 0.96)`);
  gr.addColorStop(0.2, `rgba(${SAND.body}, 0.94)`);
  gr.addColorStop(0.42, `rgba(${SAND.light}, 0.93)`);
  gr.addColorStop(0.62, `rgba(${SAND.light}, 0.66)`);
  gr.addColorStop(0.82, `rgba(${SAND.pale}, 0.24)`);
  gr.addColorStop(1, `rgba(${SAND.pale}, 0)`);
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.5, 0, TAU);
  ctx.fill();
  for (let n = 0; n < 16; n++) {
    const a = n * 2.4 + p.turn + p.age * 0.22;
    const far = r * (0.78 + hash(n + 100) * 0.42);
    const size = r * (0.22 + hash(n + 101) * 0.2);
    cloud(ctx, Math.cos(a) * far, Math.sin(a) * far, size, size, n % 3 ? SAND.light : SAND.body, 0.4);
  }
  // sunk in the middle: shadowed on its near wall, catching the light on the far one
  cloud(ctx, 0, 0, r * 0.52, r * 0.52, SAND.deep, 0.78);
  cloud(ctx, 0, -r * 0.08, r * 0.26, r * 0.24, '110, 66, 36', 0.8);
  cloud(ctx, r * 0.04, r * 0.26, r * 0.36, r * 0.14, SAND.pale, 0.7);
  // ridges sliding slowly down into it, each a line of light with its shadow beside it
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const q = frac(p.age * 0.36 + i / 4);
    const rr = r * (1.02 - q * 0.84);
    const see = Math.sin(Math.PI * q) * 0.6;
    for (const [rgb, off, wide, a] of [[SAND.deep, 1.4, 2.4, 0.55], [SAND.pale, -0.6, 1.8, 1]]) {
      ctx.strokeStyle = `rgba(${rgb}, ${see * a})`;
      ctx.lineWidth = wide;
      // broken into stretches, so that no ring closes up into a line round it
      for (let j = 0; j < 3; j++) {
        const from = p.turn + i * 1.7 + j * 2.09 + p.age * (0.8 + q);
        ctx.beginPath();
        ctx.ellipse(0, off, rr, rr, 0, from, from + 1.25);
        ctx.stroke();
      }
    }
  }
  // the pull of it: long faint trails winding in
  for (const [rgb, wide, a, shift] of [[SAND.deep, 3.2, 0.2, 0], [SAND.pale, 1.6, 0.42, 0.22]]) {
    ctx.strokeStyle = `rgba(${rgb}, ${a})`;
    ctx.lineWidth = wide;
    ctx.beginPath();
    for (let n = 0; n < 5; n++) {
      for (let i = 0; i <= 14; i++) {
        const s = i / 14;
        const ang = p.turn + p.age * 2.2 + (n / 5) * TAU + s * 2.7 + shift;
        const rr = r * (0.9 - s * 0.74);
        if (i) ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        else ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
  // the grain: thick in the pit, thinning to a few strays well outside it, all creeping inward and round
  const near = bags();
  const mid = bags();
  const out = bags();
  const grains = Math.round(520 * detail);
  for (let n = 0; n < grains; n++) {
    const q = frac(hash(n + 200) - p.age * (0.05 + hash(n + 201) * 0.09));
    const far = r * (0.07 + q ** 0.8 * 1.52);
    const a = hash(n + 202) * TAU + p.turn + p.age * (0.35 + (1 - q) * 2.1);
    const tone = far < r * 0.4 ? Math.floor(hash(n + 203) * 3) : Math.floor(hash(n + 203) * 5);
    grain(far < r * 0.85 ? near : far < r * 1.18 ? mid : out, tone, cx + Math.cos(a) * far, y + Math.sin(a) * far * FLAT, 0.26 + hash(n + 204) ** 3 * 0.8);
  }
  ctx.save();
  pour(ctx, near, 0.85 * grown);
  pour(ctx, mid, 0.62 * grown);
  pour(ctx, out, 0.34 * grown);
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
  cloud(ctx, x + wide * 0.1, y + wide * 0.24, wide * 0.8, wide * 0.15, SAND.deep, 0.32);
  const b = bags();
  for (let n = 0; n < 60; n++) {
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
// Streams of sand whirling about him at three heights, tipped this way and that: each a soft trail with its grains
// strung along it. Drawn about the middle of his body, in two halves, behind him or in front. `grown` 0..1
export function drawSandRing(ctx, grown, t, front) {
  if (grown <= 0.04) return;
  ctx.save();
  ctx.lineCap = 'round';
  const b = bags();
  [[-3.4, 13, 4.4, -0.16, 10, 0], [1.6, 15.5, 5.4, 0.12, 8.4, 2.1], [6.2, 12.5, 4, -0.06, 12, 4.2]].forEach(([cy, rx, ry, tip, speed, off], band) => {
    const turn = t * speed + off;
    const cos = Math.cos(tip);
    const sin = Math.sin(tip);
    const on = (a, out = 1, drop = 0) => {
      const px = Math.cos(a) * rx * out * grown;
      const py = Math.sin(a) * ry * out * grown + drop;
      return [px * cos - py * sin, cy + px * sin + py * cos];
    };
    // two streams to a band, thickest at their heads and trailing away behind
    for (const shift of [0, Math.PI]) {
      for (let part = 0; part < 6; part++) {
        const lead = (part + 1) / 6;
        const path = new Path2D();
        let drawing = false;
        for (let i = 0; i <= 5; i++) {
          const a = turn + shift - 2.6 * (1 - (part + i / 5) / 6);
          if ((Math.sin(a) >= 0) !== front) {
            drawing = false;
            continue;
          }
          const [px, py] = on(a);
          if (drawing) path.lineTo(px, py);
          else path.moveTo(px, py);
          drawing = true;
        }
        for (const [rgb, wide, alpha] of [[SAND.body, 4.4, 0.3], [front ? SAND.light : SAND.body, 2.1, 0.8], [SAND.pale, 0.8, 0.9]]) {
          ctx.strokeStyle = `rgba(${rgb}, ${alpha * lead})`;
          ctx.lineWidth = wide * (0.35 + 0.65 * lead) * grown;
          ctx.stroke(path);
        }
      }
    }
    for (let n = 0; n < 58; n++) {
      const id = band * 100 + n;
      const a = turn * (0.9 + hash(id) * 0.22) + hash(id + 0.5) * TAU;
      if ((Math.sin(a) >= 0) !== front) continue;
      const [px, py] = on(a, 0.86 + hash(id + 1.5) * 0.34, (hash(id + 2.5) - 0.5) * 3.4);
      grain(b, Math.floor(hash(id + 3.5) * 5), px, py, (0.26 + hash(id + 4.5) ** 3 * 0.75) * grown);
    }
  });
  pour(ctx, b, front ? 1 : 0.7);
  if (front) {
    for (let n = 0; n < 6; n++) {
      const a = t * 3.2 + n * 1.05;
      cloud(ctx, Math.cos(a) * 13 * grown, 9 + Math.sin(a) * 3.2, 6 * grown, 3.6 * grown, SAND.light, 0.55);
    }
  }
  ctx.restore();
}
