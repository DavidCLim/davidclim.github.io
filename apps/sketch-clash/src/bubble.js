import { TAU, FEET } from './config.js?v=504';
import { WALL, WATER } from './terrain.js?v=504';

// The Bubble Witch. She blows a bubble that drifts to an enemy and shuts them in: it floats them up, pops, and the fall
// hurts them. Now and then she blows a huge one that scoops up everyone standing close together, and sets them down
// still bunched up. While they are in a bubble nobody can do anything to them, nor they to anybody (`buried` is what
// everything else already looks at to leave someone alone). The very big are too heavy: a bubble just pops on them.

const rand = (a, b) => a + Math.random() * (b - a);
const ease = (q) => 1 - (1 - q) ** 2;

const HEAVY = 900; // anyone with this much health or more (or who can't be knocked about) is too heavy to lift
const LIFT = 20; // how high a bubble carries them
const RISE = 0.6; // seconds going up
const FALL = 0.24; // and coming down, once it has popped
const POP = 0.42; // how long the splash lasts

export const tooHeavy = (o) => !!o.def.noKnock || o.def.hp >= HEAVY;

// can a bubble take hold of them at all just now (one up in a tower is behind its walls)
const loose = (o) => !o.dead && !o.buried && !o.soapShield && !o.leap && !(o.slip > 0) && !(o.rise !== undefined && o.rise < 1) && !(o.perch && o.perch.state !== 'walk');
const catchable = (o) => loose(o) && !tooHeavy(o) && !(o.bubbleProof > 0);
// worth starting on: someone just down may be fair game again by the time her bubble reaches them
const soon = (o, d) => loose(o) && !tooHeavy(o) && !(o.bubbleProof > d.castTime + 0.4);

// how big a bubble it takes to go round one
const around = (o) => 14.5 + (o.def.robot ? 3.5 : 0) + (o.def.hp >= 350 ? 2.5 : 0) + (o.def.guard ? 3 : 0);

export function resetBubbleFx(world) {
  world.soap = []; // bubbles on their way
  world.catches = []; // bubbles with someone in them
  world.soapPops = []; // splashes
  world.pinballs = []; // her bouncing bubbles
  world.soapPings = []; // bullets and arrows glancing off her shield
}

// where the ring of her wand is as she lets a bubble go
const wandTip = (u) => [u.x + u.facing * 12.2, u.y - 3.2];

// the nearest one worth a bubble: not too heavy, and not already spoken for by another witch
function pickCatch(world, u, reach) {
  let best = null;
  let bd = reach;
  for (const o of world.units) {
    if (o.side === u.side || !soon(o, u.def) || (o.wanted > world.clock && u.prey !== o)) continue;
    const dist = Math.hypot(o.x - u.x, o.y - u.y);
    if (dist < bd) {
      bd = dist;
      best = o;
    }
  }
  return best;
}

// the thickest knot of enemies within reach: where a big bubble would take the most
function pickKnot(world, u) {
  const d = u.def;
  let best = null;
  for (const o of world.units) {
    if (o.side === u.side || !soon(o, d) || Math.hypot(o.x - u.x, o.y - u.y) > d.range) continue;
    let n = 0;
    let x = 0;
    let y = 0;
    world.eachEnemyNear(u.side, o.x, o.y, d.big.radius, (p) => {
      if (!soon(p, d) || Math.hypot(p.x - o.x, p.y - o.y) > d.big.radius) return;
      n++;
      x += p.x;
      y += p.y;
    });
    if (n >= d.big.least && (!best || n > best.n)) best = { x: x / n, y: y / n, n, o };
  }
  return best;
}

export function stepBubbleWitch(world, u, dt) {
  const d = u.def;
  const t = world.acquire(u, dt);
  const speed = d.speed * u.speedMul;
  u.cdT -= dt;
  u.bigCd = (u.bigCd === undefined ? d.big.first : u.bigCd) - dt;
  u.pinCd = (u.pinCd === undefined ? d.pin.first : u.pinCd) - dt;
  u.castT = Math.max(0, u.castT - dt);
  u.castFlash = Math.max(0, (u.castFlash || 0) - dt);
  if (u.soapShield) return floatAbout(u, t, dt);
  u.shieldCd = (u.shieldCd === undefined ? d.shield.first : u.shieldCd) - dt;
  if (u.shieldCd <= 0 && threatened(world, u)) return raise(world, u);
  if (t) {
    const dx = t.x - u.x;
    const dy = t.y - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    const casting = u.castT > 0 && u.castFire;
    const mark = casting ? (u.spell === 'big' ? u.knot : u.spell === 'pin' ? u.mark : u.prey) : null;
    const lx = (mark ? mark.x : t.x) - u.x;
    if (Math.abs(lx) > 3) u.facing = lx > 0 ? 1 : -1;
    // she stands her ground while she blows
    if (!casting) {
      if (dist > d.holdDist) {
        u.x += (dx / dist) * speed * dt;
        u.y += (dy / dist) * speed * dt;
        u.moving = true;
      } else if (dist < d.holdDist * 0.5) {
        u.x -= (dx / dist) * speed * 0.7 * dt;
        u.y -= (dy / dist) * speed * 0.7 * dt;
        u.moving = true;
      }
    }
    if (u.cdT <= 0 && u.castT <= 0 && !u.castFire) {
      const knot = u.bigCd <= 0 ? pickKnot(world, u) : null;
      if (knot) {
        u.spell = 'big';
        u.knot = knot;
        u.castT = d.big.castTime;
        u.castFire = true;
        u.bigCd = rand(d.big.cooldown[0], d.big.cooldown[1]);
      } else if (u.pinCd <= 0 && dist <= d.range) {
        u.spell = 'pin';
        u.mark = t;
        u.castT = d.pin.castTime;
        u.castFire = true;
        u.pinCd = rand(d.pin.cooldown[0], d.pin.cooldown[1]);
      } else {
        u.prey = null;
        // (with nobody she can lift in reach, she tries it on whoever is there, and it pops on the heavy ones)
        const prey = pickCatch(world, u, d.range) || (tooHeavy(t) && dist <= d.range ? t : null);
        if (prey) {
          u.spell = 'one';
          u.prey = prey;
          if (!tooHeavy(prey)) prey.wanted = world.clock + d.castTime + 1.6;
          u.castT = d.castTime;
          u.castFire = true;
        }
      }
    }
    if (u.castFire && u.castT <= 0) {
      u.castFire = false;
      if (blow(world, u)) u.castFlash = u.spell === 'pin' ? 0.36 : 0.24;
      u.cdT = rand(d.cooldownMin, d.cooldownMax);
    }
  } else {
    u.castFire = false;
    u.castT = 0;
    world.marchStep(u, dt, speed * 0.85);
  }
  if (u.moving) u.anim += dt * 7.3;
  u.pose = u.target || u.moving ? Math.min(1, u.pose + dt * 6) : Math.max(0, u.pose - dt * 5);
}

// lets the bubble go; false if there is nobody left to send it to
function blow(world, u) {
  if (u.spell === 'pin') return flick(world, u);
  const d = u.def;
  const big = u.spell === 'big';
  let prey = null;
  let tx;
  let ty;
  if (big) {
    tx = u.knot.x;
    ty = u.knot.y - 2;
  } else {
    prey = u.prey && loose(u.prey) ? u.prey : pickCatch(world, u, d.range);
    if (!prey) return false;
    tx = prey.x;
    ty = prey.y - 2;
  }
  const [x, y] = wandTip(u);
  const speed = big ? d.big.speed : d.bubble.speed;
  world.soap.push({
    x,
    y,
    tx,
    ty,
    prey,
    big,
    speed,
    r: big ? 15 : 6,
    side: u.side,
    owner: u,
    age: 0,
    gone: 0,
    far: Math.hypot(tx - x, ty - y) + 60,
    seed: Math.random() * TAU,
  });
  if (world.sfx) world.sfx('blow', u.x);
  return true;
}

function splash(world, x, y, r) {
  world.soapPops.push({ x, y, r, age: 0, life: POP, seed: Math.random() * TAU });
  if (world.sfx) world.sfx('pop', x);
}

// one bubble on its way: it follows whoever it is meant for, and takes the first enemy it touches (a big one goes on to
// where it was sent). Returns false once it is used up
function drift(world, b, dt) {
  b.age += dt;
  if (b.prey && loose(b.prey)) {
    b.tx = b.prey.x;
    b.ty = b.prey.y - 2;
  }
  const dx = b.tx - b.x;
  const dy = b.ty - b.y;
  const left = Math.hypot(dx, dy);
  // it eases away from the wand and picks up speed
  const step = Math.min(left, b.speed * Math.min(1, 0.35 + b.age * 2.2) * dt);
  if (left > 0.01) {
    b.x += (dx / left) * step;
    b.y += (dy / left) * step;
    b.gone += step;
  }
  let hit = null;
  let weight = null;
  world.eachEnemyNear(b.side, b.x, b.y, b.r + 16, (o) => {
    if (hit || weight || !loose(o)) return;
    if (Math.hypot(o.x - b.x, o.y - 2 - b.y) > o.def.radius + b.r * (b.big ? 0.7 : 1)) return;
    if (tooHeavy(o)) weight = o;
    else if (!(o.bubbleProof > 0)) hit = o;
  });
  const there = left - step < 2;
  if (weight) {
    // too heavy to lift, but bursting against them still stings
    splash(world, b.x, b.y, b.r * 1.3);
    const w = b.owner.def;
    world.hurt(weight, (b.big ? w.big.damage : w.bubble.damage) * w.bubble.onHeavy * rand(0.9, 1.1), weight.x, weight.y, 'magic', b.owner);
    return false;
  }
  if (b.big) {
    if (there || (hit && left < 16)) {
      scoop(world, b);
      return false;
    }
  } else if (hit) {
    shut(world, b, [hit]);
    return false;
  }
  if (there || b.gone >= b.far || b.age > 5 || (world.terrain.at(b.x, b.y + 10) & WALL)) {
    splash(world, b.x, b.y, b.r);
    return false;
  }
  return true;
}

function scoop(world, b) {
  const a = b.owner.def.big;
  const found = [];
  world.eachEnemyNear(b.side, b.x, b.y, a.radius + 16, (o) => {
    if (!catchable(o)) return;
    const dist = Math.hypot(o.x - b.x, o.y - 2 - b.y);
    if (dist <= a.radius + o.def.radius) found.push({ o, dist });
  });
  if (!found.length) {
    splash(world, b.x, b.y, b.r * 1.4);
    return;
  }
  found.sort((p, q) => p.dist - q.dist);
  shut(world, b, found.slice(0, a.most).map((f) => f.o));
}

// whatever they were in the middle of is lost
export function interrupt(o) {
  o.moving = o.atkHit = o.slamHit = o.castFire = o.charging = o.firing = o.laser = o.drilling = o.dashing = o.air = false;
  o.burstLeft = o.castT = o.atk = o.slamT = o.throwT = o.drawT = o.aimT = o.prone = o.flyT = o.alt = o.salvo = o.chargeT = o.pose = 0;
  o.atkKind = o.beam = o.stormT = o.leap = o.swipeT = o.digState = null;
  o.form = o.act = null;
}

// places for several to hang in one bubble, round its middle
const SLOTS = [
  [[0, 0]],
  [[-6.5, 0], [6.5, 0]],
  [[-7.5, 2.5], [7.5, 2.5], [0, -5]],
  [[-9.5, 0], [0, 5.5], [9.5, 0], [0, -5.5]],
  [[-11.5, 0], [0, 7], [11.5, 0], [0, -7], [0, 0]],
];

function shut(world, b, list) {
  const d = b.owner.def;
  const n = list.length;
  const cx = list.reduce((s, o) => s + o.x, 0) / n;
  const cy = list.reduce((s, o) => s + o.y, 0) / n;
  // each takes the free place nearest to where they stand, so that nobody crosses over
  const free = SLOTS[Math.min(n, SLOTS.length) - 1].slice();
  const held = list.map((o) => {
    let at = 0;
    for (let i = 1; i < free.length; i++) {
      if (Math.hypot(cx + free[i][0] - o.x, cy + free[i][1] - o.y) < Math.hypot(cx + free[at][0] - o.x, cy + free[at][1] - o.y)) at = i;
    }
    const [sx, sy] = free.splice(at, 1)[0];
    let x = Math.max(14, Math.min(world.w - 14, cx + sx));
    let y = Math.max(24, Math.min(world.h - 24, cy + sy));
    // (the bunching up never moves anyone into water or a wall)
    if (world.terrain.at(x, y + FEET) & (WATER | WALL)) {
      x = o.x;
      y = o.y;
    }
    return { u: o, fx: o.x, fy: o.y, x, y };
  });
  const r = held.reduce((m, h) => Math.max(m, Math.hypot(h.x - cx, h.y - cy) + around(h.u) * (n > 1 ? 0.9 : 1)), b.big ? 22 : 0);
  const c = {
    held,
    x: cx,
    y: cy,
    r,
    from: b.r, // it swells from the size it flew at to go round them
    bx: b.x,
    by: b.y,
    big: b.big,
    hold: b.big ? d.big.hold : d.bubble.hold,
    damage: b.big ? d.big.damage : d.bubble.damage,
    owner: b.owner,
    age: 0,
    lift: 0,
    fall: null,
    seed: b.seed,
  };
  for (const h of held) {
    const o = h.u;
    interrupt(o);
    o.buried = true;
    o.bubble = c;
    o.lift = 0;
    o.wanted = 0;
    // (the soapy water puts out whatever was burning them)
    o.burn = o.poison = o.dazed = o.slow = o.spirit = o.kx = o.ky = o.hit = o.flash = 0;
  }
  for (const o of world.units) {
    if (o.target && o.target.bubble) o.target = null;
    if (o.marchTarget && o.marchTarget.bubble) o.marchTarget = null;
  }
  world.catches.push(c);
  if (world.sfx) world.sfx('blow', cx);
}

// one bubble with someone in it. Returns false once they are back on the ground
function carry(world, c, dt) {
  c.age += dt;
  c.held = c.held.filter((h) => !h.u.dead && h.u.bubble === c);
  if (!c.held.length) {
    splash(world, c.x, c.y - 2 - c.lift, c.r);
    return false;
  }
  const into = ease(Math.min(1, c.age / 0.45));
  if (c.fall === null) {
    c.lift = LIFT * ease(Math.min(1, c.age / RISE)) + (c.age > RISE ? Math.sin((c.age - RISE) * 3.4) * 1.5 : 0);
    if (c.age >= c.hold) {
      c.fall = 0;
      c.top = c.lift;
      splash(world, c.x, c.y - 3 - c.lift, c.r);
    }
  } else {
    c.fall += dt;
    const q = Math.min(1, c.fall / FALL);
    c.lift = c.top * (1 - q * q);
  }
  for (const h of c.held) {
    h.u.x = h.fx + (h.x - h.fx) * into;
    h.u.y = h.fy + (h.y - h.fy) * into;
    h.u.lift = c.lift;
    h.u.kx = h.u.ky = 0;
  }
  if (c.fall === null || c.fall < FALL) return true;
  for (const { u: o } of c.held) {
    o.bubble = null;
    o.buried = false;
    o.lift = 0;
    o.bubbleProof = c.owner.def.bubble.rest; // a moment before another can take them
    o.cdT = Math.max(o.cdT || 0, 0.35); // and a moment to find their feet
    o.retargetT = 0;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + c.seed;
      world.puffs.push({ x: o.x + Math.cos(a) * 5, y: o.y + FEET + Math.sin(a) * 2, vx: Math.cos(a) * 24, vy: Math.sin(a) * 7 - 3, age: 0, life: 0.34, size: 1.4 + Math.random(), dust: true });
    }
    world.hurt(o, c.damage * rand(0.9, 1.1), o.x, o.y, 'magic', c.owner);
  }
  if (world.sfx) world.sfx('hit', c.x);
  return false;
}

// ---------------------------------------------------------------- the pinball
// whoever it can go to next: the nearest it has not hit yet, or failing that the nearest it did not just come off
function nextMark(world, b, from, reach) {
  let best = null;
  let score = Infinity;
  for (const o of world.units) {
    if (o.side === b.side || o === from || !loose(o)) continue;
    const dist = Math.hypot(o.x - b.x, o.y - 2 - b.y);
    if (dist > reach) continue;
    const s = dist + (b.done.has(o) ? 1000 : 0);
    if (s < score) {
      score = s;
      best = o;
    }
  }
  return best;
}

function flick(world, u) {
  const m = u.def.pin;
  const x = u.x + u.facing * 14.6;
  const y = u.y - 1;
  const b = { x, y, vx: u.facing * m.speed, vy: 0, o: null, side: u.side, owner: u, r: m.r, hits: 0, age: 0, since: 9, done: new Set() };
  b.o = u.mark && loose(u.mark) ? u.mark : nextMark(world, b, null, u.def.range + 30);
  if (!b.o) return false;
  world.pinballs.push(b);
  world.soapPops.push({ x, y, r: 9, age: 0, life: 0.28, seed: Math.random() * TAU });
  if (world.sfx) world.sfx('blow', u.x);
  return true;
}

function knock(o, dx, dy, force) {
  if (o.def.noKnock) return;
  o.kx = (o.kx || 0) + dx * force;
  o.ky = (o.ky || 0) + dy * force;
}

// the last of it: a great soapy splash
function burst(world, b) {
  const m = b.owner.def.pin;
  splash(world, b.x, b.y, Math.max(22, b.r * 2.1));
  world.eachEnemyNear(b.side, b.x, b.y, m.blast + 16, (o) => {
    if (!loose(o)) return;
    const dx = o.x - b.x;
    const dy = o.y - 2 - b.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > m.blast + o.def.radius) return;
    knock(o, dx / dist, dy / dist, m.knock * 0.7);
    world.hurt(o, m.burst * rand(0.9, 1.1), o.x, o.y, 'magic', b.owner);
  });
}

// one pinball on its way. Returns false once it has burst
function bounce(world, b, dt) {
  const m = b.owner.def.pin;
  b.age += dt;
  b.since += dt;
  if (!b.o || !loose(b.o)) b.o = nextMark(world, b, null, m.leap);
  if (!b.o || b.age > 9 || (world.terrain.at(b.x, b.y + 10) & WALL)) {
    burst(world, b);
    return false;
  }
  const dx = b.o.x - b.x;
  const dy = b.o.y - 2 - b.y;
  const dist = Math.hypot(dx, dy) || 1;
  // it swings round onto its mark, turning harder the longer it takes
  const turn = Math.min(1, dt * (5 + b.since * 30));
  b.vx += ((dx / dist) * m.speed - b.vx) * turn;
  b.vy += ((dy / dist) * m.speed - b.vy) * turn;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (Math.hypot(b.o.x - b.x, b.o.y - 2 - b.y) > b.o.def.radius + b.r * 0.8) return true;
  // ping!
  const o = b.o;
  const speed = Math.hypot(b.vx, b.vy) || 1;
  const ax = b.vx / speed;
  const ay = b.vy / speed;
  knock(o, ax, ay, m.knock);
  world.hurt(o, m.damage * rand(0.9, 1.1), o.x, o.y, 'magic', b.owner);
  b.done.add(o);
  b.hits++;
  b.r += m.grow;
  b.since = 0;
  world.soapPops.push({ x: (b.x + o.x) / 2, y: (b.y + o.y - 2) / 2, r: 6 + b.hits, age: 0, life: 0.24, seed: Math.random() * TAU });
  if (world.sfx) world.sfx('clink', b.x);
  b.o = b.hits < m.bounces ? nextMark(world, b, o, m.leap) : null;
  if (!b.o) {
    burst(world, b);
    return false;
  }
  // off it springs, to one side or the other, before it curves round to the next
  const side = b.hits % 2 ? 1 : -1;
  b.vx = (-ax * 0.45 - ay * 0.75 * side) * m.speed;
  b.vy = (-ay * 0.45 + ax * 0.75 * side) * m.speed;
  return true;
}

// ---------------------------------------------------------------- her shield
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const shieldAt = (u) => [u.x, u.y - 2 - (u.lift || 0)];

function threatened(world, u) {
  if (u.swept || u.mired || u.vined || u.sipped) return false;
  const s = u.def.shield;
  let close = false;
  world.eachEnemyNear(u.side, u.x, u.y, s.near + 16, (o) => {
    if (!o.dead && !o.buried && Math.hypot(o.x - u.x, o.y - u.y) < s.near) close = true;
  });
  return close || (u.hit > 0 && u.hp < u.def.hp * s.hurtBelow);
}

function raise(world, u) {
  u.castT = 0;
  u.castFire = false;
  u.castFlash = 0;
  u.shieldLand = 0;
  u.soapShield = { age: 0, left: u.def.shield.soak, wob: 9, from: 0 };
  u.burn = u.poison = u.slow = u.dazed = u.kx = u.ky = u.hit = u.flash = 0;
  if (world.sfx) world.sfx('blow', u.x);
}

// inside it: once it has closed she drifts off, away from whoever is nearest
function floatAbout(u, t, dt) {
  const s = u.def.shield;
  if (!t || u.soapShield.age < s.form) return;
  const dx = u.x - t.x;
  const dy = u.y - t.y;
  const dist = Math.hypot(dx, dy) || 1;
  u.facing = dx > 0 ? -1 : 1;
  if (dist < 150) {
    u.x += (dx / dist) * s.drift * dt;
    u.y += (dy / dist) * s.drift * dt;
  }
}

function holdShield(world, u, dt) {
  const s = u.def.shield;
  const h = u.soapShield;
  h.age += dt;
  h.wob += dt;
  u.burn = u.poison = u.slow = u.dazed = u.kx = u.ky = 0; // (the soap keeps all that off her)
  const up = ease(clamp01((h.age - s.form * 0.85) / 0.35));
  u.lift = up * (s.float + Math.sin(h.age * 3.2) * 1.2);
  if (h.age >= s.time || h.left <= 0) popShield(world, u);
}

// something has struck it
export function soapSoak(world, u, dmg, kind, src) {
  if (kind === 'drown') return;
  const h = u.soapShield;
  h.left -= dmg;
  if (kind === 'burn' || kind === 'poison') return;
  const r = u.def.shield.r;
  const [x, y] = shieldAt(u);
  const a = src ? Math.atan2(src.y - 2 - y, src.x - x) : Math.random() * TAU;
  if (kind === 'bullet' || kind === 'arrow') {
    const off = a + (Math.random() < 0.5 ? -1 : 1) * rand(0.6, 1.2);
    world.soapPings.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, a: off, arrow: kind === 'arrow', age: 0, life: 0.28 });
  }
  if (h.wob < 0.14) return; // (one wobble at a time)
  h.wob = 0;
  h.from = a;
  if (world.sfx) world.sfx('clink', u.x);
}

function popShield(world, u) {
  const s = u.def.shield;
  const [x, y] = shieldAt(u);
  u.soapShield = null;
  u.shieldLand = 0.3;
  u.shieldCd = rand(s.cooldown[0], s.cooldown[1]);
  u.cdT = Math.max(u.cdT, 0.35);
  splash(world, x, y, s.r);
  world.eachEnemyNear(u.side, u.x, u.y, s.blast + 16, (o) => {
    if (!loose(o)) return;
    const dx = o.x - u.x;
    const dy = o.y - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist <= s.blast + o.def.radius) knock(o, dx / dist, dy / dist, s.shove);
  });
}

// the soapy ring she draws round her feet, and her shadow while she is up
function drawShieldGround(ctx, u) {
  const s = u.def.shield;
  const h = u.soapShield;
  const gy = u.y + FEET;
  if (h.age > s.form) {
    const k = 1 - 0.03 * (u.lift || 0);
    ctx.fillStyle = 'rgba(30, 40, 70, 0.16)';
    ctx.beginPath();
    ctx.ellipse(u.x, gy + 1, 9 * k, 2.8 * k, 0, 0, TAU);
    ctx.fill();
  }
  const fade = 1 - clamp01((h.age - s.form) / 0.25);
  const p = clamp01(h.age / (s.form * 0.6));
  if (fade <= 0 || p <= 0) return;
  const from = u.facing > 0 ? 0 : Math.PI;
  const way = u.facing > 0 ? 1 : -1;
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.lineCap = 'round';
  for (const [colour, wide] of [['#5b86d8', 2.8], ['#a9d6ff', 1.7], ['#ffffff', 0.6]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = wide;
    ctx.beginPath();
    for (let i = 0; i <= 30; i++) {
      const a = from + way * TAU * p * (i / 30);
      const x = u.x + Math.cos(a) * s.r;
      const y = gy + Math.sin(a) * s.r * 0.38;
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// the shield itself: the film climbs from the ring and closes over her head, and turns pinker the more it has taken
function drawShield(ctx, u) {
  const s = u.def.shield;
  const h = u.soapShield;
  const rise = clamp01((h.age - s.form * 0.5) / (s.form * 0.5));
  if (rise <= 0) return;
  const [x, y] = shieldAt(u);
  const r = s.r;
  const worn = clamp01(1 - h.left / s.soak);
  const mix = (a, b) => Math.round(a + (b - a) * worn);
  const upDown = Math.abs(Math.sin(h.from)) > 0.7 ? 1 : -1;
  const squash = Math.sin(h.age * 5) * 0.025 + upDown * Math.cos(h.wob * 34) * 0.14 * Math.exp(-h.wob * 7);
  const level = y + r * (1 - 2 * ease(rise));
  const oval = () => {
    ctx.beginPath();
    ctx.ellipse(x, y, r * (1 + squash), r * (1 - squash), 0, 0, TAU);
  };
  ctx.save();
  if (rise < 1) {
    ctx.beginPath();
    ctx.rect(x - r * 2, level, r * 4, y + r * 2 - level);
    ctx.clip();
  }
  oval();
  ctx.fillStyle = `rgba(${mix(160, 255)}, ${mix(208, 120)}, ${mix(255, 190)}, ${0.14 + 0.2 * worn})`;
  ctx.fill();
  drawSoap(ctx, x, y, r, squash, 1, 0.7);
  oval();
  ctx.strokeStyle = `rgba(${mix(92, 226)}, ${mix(138, 78)}, ${mix(212, 150)}, 0.9)`;
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.restore();
  if (rise < 1) {
    // the bright lip of the film as it climbs
    const w = Math.max(2, Math.sqrt(Math.max(0, r * r - (level - y) ** 2)));
    for (const [colour, wide] of [['#5b86d8', 2.2], ['#ffffff', 0.9]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.ellipse(x, level, w, w * 0.28, 0, 0, TAU);
      ctx.stroke();
    }
    return;
  }
  // a twinkle where it closes
  const twinkle = 1 - (h.age - s.form) / 0.3;
  if (twinkle > 0) {
    const size = 7 * Math.sin(twinkle * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#5b86d8';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const d = i % 2 ? size * 0.24 : size;
      ctx.lineTo(x + Math.cos(a) * d, y - r + Math.sin(a) * d);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // three little ones circling it, small and faint round the back
  for (let i = 0; i < 3; i++) {
    const a = h.age * 2.6 + (i * TAU) / 3;
    const near = (Math.sin(a) + 1) / 2;
    drawSoap(ctx, x + Math.cos(a) * (r + 4), y + Math.sin(a) * r * 0.32, 1.4 + 1.3 * near, 0, 0.45 + 0.55 * near, 0.45);
  }
}

// a shot glancing off
function drawPing(ctx, p) {
  const q = p.age / p.life;
  const cos = Math.cos(p.a);
  const sin = Math.sin(p.a);
  const d = 3 + q * 22;
  ctx.save();
  ctx.globalAlpha = 1 - q * q;
  ctx.lineCap = 'round';
  ctx.strokeStyle = p.arrow ? '#7a5634' : '#3a3f4a';
  ctx.lineWidth = p.arrow ? 1.1 : 1.6;
  ctx.beginPath();
  ctx.moveTo(p.x + cos * d, p.y + sin * d);
  ctx.lineTo(p.x + cos * (d + (p.arrow ? 8 : 4)), p.y + sin * (d + (p.arrow ? 8 : 4)));
  ctx.stroke();
  ctx.restore();
}

export function stepBubbleFx(world, dt) {
  for (const u of world.units) {
    if (u.bubbleProof > 0) u.bubbleProof -= dt;
    if (u.soapShield) holdShield(world, u, dt);
    else if (u.shieldLand > 0) {
      u.shieldLand = Math.max(0, u.shieldLand - dt);
      u.lift = u.def.shield.float * clamp01((u.shieldLand - 0.15) / 0.15) ** 0.6;
    }
  }
  if (world.soapPings.length) {
    for (const p of world.soapPings) p.age += dt;
    world.soapPings = world.soapPings.filter((p) => p.age <= p.life);
  }
  if (world.soap.length) {
    // (one that catches someone adds to `catches`, never to this list)
    world.soap = world.soap.filter((b) => drift(world, b, dt));
  }
  if (world.catches.length) world.catches = world.catches.filter((c) => carry(world, c, dt));
  if (world.pinballs.length) world.pinballs = world.pinballs.filter((b) => bounce(world, b, dt));
  if (world.soapPops.length) {
    for (const p of world.soapPops) p.age += dt;
    world.soapPops = world.soapPops.filter((p) => p.age <= p.life);
  }
}

// ------------------------------------------------------------ drawing

// The skin of a bubble: nearly clear in the middle, a faint rainbow round the edge, and two shines. Painted once and
// stamped, thicker-edged for the little ones so their edge still shows
const skins = new Map();
const SKIN = 96; // its radius in picture px

function skin(thick) {
  let pic = skins.get(thick);
  if (pic) return pic;
  pic = document.createElement('canvas');
  pic.width = pic.height = SKIN * 2 + 8;
  const g = pic.getContext('2d');
  g.translate(SKIN + 4, SKIN + 4);
  const fill = g.createRadialGradient(0, 0, 0, 0, 0, SKIN);
  fill.addColorStop(0, 'rgba(205, 238, 255, 0.05)');
  fill.addColorStop(0.66, 'rgba(190, 230, 255, 0.11)');
  fill.addColorStop(0.9, 'rgba(206, 205, 255, 0.28)');
  fill.addColorStop(1, 'rgba(165, 208, 255, 0.48)');
  g.fillStyle = fill;
  g.beginPath();
  g.arc(0, 0, SKIN, 0, TAU);
  g.fill();
  const wide = thick ? 13 : 6;
  const hues = ['255, 150, 214', '255, 214, 120', '140, 240, 190', '120, 205, 255', '185, 150, 255', '255, 150, 214'];
  let band = hues[3];
  let round = `rgba(${band}, 0.85)`;
  if (g.createConicGradient) {
    round = g.createConicGradient(0.6, 0, 0);
    hues.forEach((h, i) => round.addColorStop(i / (hues.length - 1), `rgba(${h}, 0.92)`));
  }
  g.strokeStyle = round;
  g.lineWidth = wide;
  g.beginPath();
  g.arc(0, 0, SKIN - wide / 2 - 1, 0, TAU);
  g.stroke();
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(255, 255, 255, 0.96)';
  g.lineWidth = SKIN * (thick ? 0.17 : 0.1);
  g.beginPath();
  g.arc(0, 0, SKIN * 0.7, Math.PI * 1.1, Math.PI * 1.38);
  g.stroke();
  g.fillStyle = 'rgba(255, 255, 255, 0.96)';
  g.beginPath();
  g.arc(Math.cos(Math.PI * 1.52) * SKIN * 0.7, Math.sin(Math.PI * 1.52) * SKIN * 0.7, SKIN * (thick ? 0.09 : 0.055), 0, TAU);
  g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  g.lineWidth = SKIN * 0.05;
  g.beginPath();
  g.arc(0, 0, SKIN * 0.77, Math.PI * 0.16, Math.PI * 0.36);
  g.stroke();
  skins.set(thick, pic);
  return pic;
}

// a bubble `r` across from the middle, squashed by `squash` (positive: wider than tall). `line` is its fine dark edge
export function drawSoap(ctx, x, y, r, squash = 0, alpha = 1, line = 0.7) {
  if (r <= 0.3 || alpha <= 0) return;
  const rx = r * (1 + squash);
  const ry = r * (1 - squash);
  const pic = skin(r < 9);
  const kx = rx / SKIN;
  const ky = ry / SKIN;
  const was = ctx.globalAlpha;
  ctx.globalAlpha = was * alpha;
  ctx.drawImage(pic, x - (pic.width / 2) * kx, y - (pic.height / 2) * ky, pic.width * kx, pic.height * ky);
  ctx.strokeStyle = 'rgba(84, 112, 178, 0.72)';
  ctx.lineWidth = line;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.stroke();
  ctx.globalAlpha = was;
}

// her pinball: a bubble like the rest, with a blush of her violet in it so that it can be told apart
export function drawPinSoap(ctx, x, y, r, squash = 0) {
  if (r <= 0.3) return;
  const oval = () => {
    ctx.beginPath();
    ctx.ellipse(x, y, r * (1 + squash), r * (1 - squash), 0, 0, TAU);
  };
  oval();
  ctx.fillStyle = 'rgba(190, 120, 250, 0.26)';
  ctx.fill();
  drawSoap(ctx, x, y, r, squash, 1, 0.5);
  oval();
  ctx.strokeStyle = 'rgba(132, 74, 190, 0.85)';
  ctx.lineWidth = 0.9;
  ctx.stroke();
}

// the shadows of the bubbles, on the ground under them
export function drawBubbleGround(ctx, world) {
  for (const u of world.units) if (u.soapShield) drawShieldGround(ctx, u);
  ctx.fillStyle = 'rgba(30, 40, 70, 0.16)';
  for (const c of world.catches) {
    const k = 1 - 0.28 * Math.min(1, c.lift / LIFT);
    for (const h of c.held) {
      ctx.beginPath();
      ctx.ellipse(h.u.x, h.u.y + FEET + 1, 8.5 * k, 2.7 * k, 0, 0, TAU);
      ctx.fill();
    }
  }
}

export function drawBubbleAir(ctx, world) {
  ctx.save();
  for (const u of world.units) if (u.soapShield) drawShield(ctx, u);
  for (const p of world.soapPings) drawPing(ctx, p);
  for (const b of world.soap) {
    const wob = Math.sin(b.age * 9 + b.seed);
    const grow = Math.min(1, 0.75 + b.age * 1.5);
    drawSoap(ctx, b.x, b.y + Math.sin(b.age * 6 + b.seed) * 1.3, b.r * grow, wob * 0.05);
  }
  for (const c of world.catches) {
    if (c.fall !== null) continue; // (popped: they are on their way down)
    const q = ease(Math.min(1, c.age / 0.28));
    const r = c.from + (c.r - c.from) * q;
    const x = c.bx + (c.x - c.bx) * q;
    const y = c.by + (c.y - 3 - c.lift - c.by) * q;
    // it jiggles as it closes round them, then settles to a slow wobble
    const squash = Math.sin(c.age * 17) * 0.11 * Math.exp(-c.age * 4.5) + Math.sin(c.age * 4.6 + c.seed) * 0.028;
    drawSoap(ctx, x, y, r, squash);
  }
  // the pinball: a bubble like her others, only it squashes and springs back each time it comes off somebody
  for (const b of world.pinballs) {
    const squash = Math.sin(b.age * 9) * 0.05 + Math.cos(b.since * 24) * 0.2 * Math.exp(-b.since * 8);
    drawPinSoap(ctx, b.x, b.y, b.r, squash);
  }
  for (const p of world.soapPops) {
    const q = p.age / p.life;
    const out = ease(q);
    const fade = 1 - q;
    // just a thin ring opening out, and a few small drops
    ctx.strokeStyle = `rgba(110, 160, 225, ${0.8 * fade})`;
    ctx.lineWidth = 1.2 * fade + 0.2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (0.9 + 0.35 * out), 0, TAU);
    ctx.stroke();
    ctx.fillStyle = `rgba(110, 160, 225, ${0.8 * fade})`;
    for (let i = 0; i < 5; i++) {
      const a = p.seed + (i / 5) * TAU;
      const far = p.r * (1.05 + 0.55 * out);
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(a) * far, p.y + Math.sin(a) * far, 1.1 * fade + 0.2, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}
