// The Magician. In a puff of smoke there are three of him, any one of which may be the real one, and they all run in
// and set about the enemy with their wands (only his does any harm). When he has taken a beating he does his vanishing
// act: a double appears in smoke right where he stands, and he slips away unseen while they attack it. Nobody on the
// field can see or touch him then; the player sees him as a dotted outline.
import { TAU, K, FEET } from './config.js?v=498';
import { WALL, WATER } from './terrain.js?v=498';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// how long a double takes to twirl itself away
export const POP_TWIRL = 0.34;
// how long the wand stays up, on him and on each new double, once the casting is done
export const FLOURISH = 0.4;
// how long the double takes to draw the planted wand out of the ground
export const UNPLANT = 0.3;

export function resetMagicianFx(world) {
  world.mgSparks = []; // little gold stars
  world.mgPops = []; // doubles on their way out
  world.mgPlants = []; // the magic that springs up where he plants his wand
}

function smoke(world, x, y, n = 9, size = 1) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rand(-0.3, 0.3);
    const far = rand(3, 8) * size;
    world.puffs.push({ x: x + Math.cos(a) * far, y: y + Math.sin(a) * far * 0.9, vx: Math.cos(a) * rand(16, 30) * size, vy: Math.sin(a) * rand(10, 18) * size - 12, age: 0, life: rand(0.45, 0.75), size: rand(4.5, 7.5) * size, white: true });
  }
}

function stars(world, x, y, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU);
    const sp = speed * rand(0.4, 1.2);
    world.mgSparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - speed * 0.5, r: rand(1.4, 2.8), turn: rand(0, TAU), age: 0, life: rand(0.25, 0.5) });
  }
}

const blocked = (world, x, y) => !!(world.terrain.at(x, y + FEET) & (WALL | WATER));

// free to do as he likes: not in anybody's grip, nor off his feet
const atEase = (o) => !o.dead && !o.buried && !o.swept && !o.mired && !o.vined && !(o.dazed > 0) && !(o.slip > 0) && !o.roll && !o.squash && !o.tilt && !(o.perch && o.perch.state !== 'walk');

// how far the nearest enemy is from a spot, for one of this side
function safety(world, side, x, y) {
  let near = Infinity;
  for (const o of world.units) {
    if (o.side === side || o.dead || o.buried) continue;
    const d = (o.x - x) ** 2 + (o.y - y) ** 2;
    if (d < near) near = d;
  }
  return Math.sqrt(near);
}

// ---------------------------------------------------------------- the doubles
// one more of him: stands and moves just as he does
function double(world, u, x, y, life) {
  const k = world.addUnit('magicdouble', u.team, x, y);
  k.owner = u;
  k.mpOwner = u.mpOwner; // (in a group, his doubles wear his player's outline)
  for (const key of ['facing', 'anim', 'breath', 'gaze', 'gazeT', 'sway']) k[key] = u[key];
  k.pose = u.pose = 1;
  k.flourish = u.flourish = FLOURISH;
  k.left = life * rand(0.9, 1.1);
  k.cdT = rand(0.1, 0.45);
  k.speedMul = u.speedMul * rand(0.92, 1.08); // (so they drift apart as they go)
  return k;
}

// Three where there was one, each in its own puff of smoke, and which of them is the real one is anybody's guess
function summon(world, u) {
  const m = u.def.trick;
  // the ones he already has stay on, but no more than `most` of them: the oldest go to make room
  const mine = world.units.filter((o) => o.def.double && o.owner === u && !o.dead).sort((a, b) => a.left - b.left);
  for (const o of mine.slice(0, Math.max(0, mine.length + m.doubles - m.most))) popDouble(world, o);
  if (u.sway === undefined) u.sway = (u.id || 0) * 0.53;
  const first = rand(0, TAU);
  const spots = [];
  for (let i = 0; i <= m.doubles; i++) {
    const turn = first + (i / (m.doubles + 1)) * TAU;
    const x = clamp(u.x + Math.cos(turn) * m.spread, 16, world.w - 16);
    const y = clamp(u.y + Math.sin(turn) * m.spread * 0.75, 26, world.h - 26);
    spots.push(blocked(world, x, y) ? { x: u.x, y: u.y } : { x, y });
  }
  for (let i = spots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [spots[i], spots[j]] = [spots[j], spots[i]];
  }
  smoke(world, u.x, u.y);
  u.x = spots[0].x;
  u.y = spots[0].y;
  u.kx = u.ky = 0;
  u.hit = u.flash = 0;
  for (const s of spots) smoke(world, s.x, s.y);
  for (let i = 0; i < m.doubles; i++) double(world, u, spots[i + 1].x, spots[i + 1].y, m.life);
  if (world.sfx) world.sfx('pop', u.x);
}

// (quietly: when he steps back into one there is only the smoke)
export function popDouble(world, k, quiet) {
  if (k.popped) return;
  k.popped = true;
  k.dead = true;
  world.anyDead = true;
  if (quiet) smoke(world, k.x, k.y);
  else world.mgPops.push({ x: k.x, y: k.y, who: k, age: 0, life: 0.95, turn: rand(0, TAU), poofed: false });
  if (world.sfx) world.sfx('pop', k.x);
}

// ---------------------------------------------------------------- the vanishing act
// a double takes his place, and he is gone from sight
function hide(world, u) {
  const m = u.def.hide;
  if (u.sway === undefined) u.sway = (u.id || 0) * 0.53;
  const k = double(world, u, u.x, u.y, m.time + 1.5);
  // whoever was after him is after the double now
  for (const o of world.units) if (o.side !== u.side && o.target === u) o.target = k;
  k.flourish = u.flourish = u.unplant = 0;
  k.unplant = UNPLANT;
  u.decoy = k;
  u.unseen = m.time;
  u.buried = true; // (nothing can see him, aim at him or hurt him)
  u.castFire = false;
  u.castT = u.castFlash = 0;
  u.burn = u.poison = u.slow = 0;
  u.hit = u.flash = 0;
  u.kx = u.ky = 0;
  u.taken = 0;
  u.target = null;
  u.form = null;
  u.fleeT = 0;
  u.fleeAng = null;
  u.hideCd = rand(m.cooldown[0], m.cooldown[1]);
  smoke(world, u.x, u.y + 2, 12, 1.1); // and up goes the smoke
  if (world.sfx) world.sfx('pop', u.x);
}

// the way that takes him furthest from trouble, holding to the way he is already going when it is all one
function wayOut(world, u) {
  let best = null;
  let score = -Infinity;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const x = u.x + Math.cos(a) * 50;
    const y = u.y + Math.sin(a) * 50;
    if (x < 14 || x > world.w - 14 || y < 24 || y > world.h - 24) continue;
    if (blocked(world, x, y) || blocked(world, (x + u.x) / 2, (y + u.y) / 2)) continue;
    const s = Math.min(safety(world, u.side, x, y), 220) + (u.fleeAng == null ? 0 : Math.cos(a - u.fleeAng) * 14);
    if (s > score) {
      score = s;
      best = a;
    }
  }
  return best;
}

// one step along `ang` at his running pace, if the ground there will have him
function step(world, u, ang, dt) {
  const v = u.def.hide.speed * u.speedMul * dt;
  const x = clamp(u.x + Math.cos(ang) * v, 8, world.w - 8);
  const y = clamp(u.y + Math.sin(ang) * v, 14, world.h - 14);
  if (blocked(world, x, y)) return false;
  u.x = x;
  u.y = y;
  u.moving = true;
  if (Math.abs(Math.cos(ang)) > 0.25) u.facing = Math.cos(ang) > 0 ? 1 : -1;
  u.anim += dt * 10;
  return true;
}

// the clone he left in his place, or failing that the nearest of his others
function homeFor(world, u) {
  if (u.decoy && !u.decoy.dead) return u.decoy;
  let best = null;
  let bd = Infinity;
  for (const o of world.units) {
    if (!o.def.double || o.owner !== u || o.dead) continue;
    const d = Math.hypot(o.x - u.x, o.y - u.y);
    if (d < bd) {
      bd = d;
      best = o;
    }
  }
  return best;
}

// there he is again
function show(world, u) {
  u.unseen = 0;
  u.buried = false;
  u.decoy = null;
  u.lastHp = u.hp;
  u.taken = 0;
  u.retargetT = 0;
  u.cdT = 0.2;
  smoke(world, u.x, u.y, 7, 0.8);
}

function flee(world, u, dt) {
  u.pose = 1;
  const home = homeFor(world, u);
  const clear = u.def.hide.clear;
  // (he runs for a moment first, however it looks)
  const won = u.def.hide.time - u.unseen > 0.7 && safety(world, u.side, u.x, u.y) > clear && (!home || safety(world, u.side, home.x, home.y) > clear);
  if (won) {
    // nobody left to hide from: back he runs to his clone, and the two are one again
    if (!home) {
      show(world, u);
      return;
    }
    home.waiting = true;
    home.left = Math.max(home.left, 3);
    const dx = home.x - u.x;
    const dy = home.y - u.y;
    if (Math.hypot(dx, dy) > 7) {
      const to = Math.atan2(dy, dx);
      [0, 0.7, -0.7, 1.4, -1.4].some((bend) => step(world, u, to + bend, dt));
      return;
    }
    u.x = home.x;
    u.y = home.y;
    popDouble(world, home, true);
    stars(world, u.x, u.y - 6, 10, 70);
    show(world, u);
    return;
  }
  if (home) home.waiting = false;
  u.unseen -= dt;
  u.fleeT -= dt;
  if (u.fleeT <= 0) {
    u.fleeT = 0.35;
    u.fleeAng = wayOut(world, u);
  }
  if (u.fleeAng !== null && !step(world, u, u.fleeAng, dt)) u.fleeT = 0;
  if (u.unseen <= 0) show(world, u);
}

// ---------------------------------------------------------------- the man himself
// the wand comes down on whoever is in front of him
function strike(world, u, t) {
  const m = u.def.wand;
  if (!t || t.dead || t.buried) return;
  const dx = t.x - u.x;
  const dy = t.y - u.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (dist > m.reach + t.def.radius + 14) return;
  if (!t.def.noKnock && !t.isSafe) {
    t.kx += (dx / dist) * m.knock;
    t.ky += (dy / dist) * m.knock * 0.7;
  }
  world.hurt(t, m.damage * rand(0.9, 1.1), t.x, t.y, undefined, u);
  if (world.sfx) world.sfx('pop', t.x);
}

// what he and his doubles both do: run in and swing. A double goes through every motion, with no harm in it
function act(world, u, dt) {
  const d = u.def;
  const t = world.acquire(u, dt);
  u.cdT -= dt;
  u.castT = Math.max(0, u.castT - dt);
  u.flourish = Math.max(0, (u.flourish || 0) - dt);
  u.unplant = Math.max(0, (u.unplant || 0) - dt);
  if (u.unplant > 0) return; // (still drawing his wand out of the ground)
  u.castFlash = Math.max(0, (u.castFlash || 0) - dt);
  if (t) {
    const dx = t.x - u.x;
    const dy = t.y - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
    // (he keeps after one who backs off while the wand is drawn back)
    if (u.castFire && u.spell === 'wand' && dist > d.wand.reach * 0.6 + t.def.radius) {
      const v = d.wand.rush * u.speedMul * dt;
      u.x += (dx / dist) * v;
      u.y += (dy / dist) * v;
      u.moving = true;
    }
    if (!u.castFire) {
      if (!d.double && u.trickCd <= 0 && dist <= d.range) {
        u.spell = 'trick';
        u.castT = d.trick.castTime;
        u.castFire = true;
        u.trickCd = rand(d.trick.cooldown[0], d.trick.cooldown[1]);
      } else if (dist > d.wand.reach + t.def.radius) {
        const v = d.wand.rush * u.speedMul * dt;
        u.x += (dx / dist) * v;
        u.y += (dy / dist) * v;
        u.moving = true;
      } else if (u.cdT <= 0) {
        u.spell = 'wand';
        u.castT = d.wand.windup;
        u.castFire = true;
      }
    }
  }
  if (u.castFire && u.castT <= 0) {
    u.castFire = false;
    if (u.spell === 'trick') {
      summon(world, u);
      u.cdT = 0.25;
    } else {
      u.castFlash = 0.24;
      u.cdT = d.wand.every;
      if (!d.double) strike(world, u, t);
    }
  }
  if (!t && !u.castFire && !u.waiting) world.marchStep(u, dt, d.speed * u.speedMul * 0.85); // (one waited for stays put)
  if (u.moving) u.anim += dt * 10;
  u.pose = u.target || u.moving || u.castFire ? Math.min(1, u.pose + dt * 6) : Math.max(0, u.pose - dt * 5);
}

export function stepMagician(world, u, dt) {
  const d = u.def;
  if (u.unseen > 0) {
    flee(world, u, dt);
    return;
  }
  u.trickCd = (u.trickCd === undefined ? d.trick.first : u.trickCd) - dt;
  u.hideCd = (u.hideCd || 0) - dt;
  // how much he has been hurt since he last got away
  if (u.lastHp !== undefined && u.hp < u.lastHp) u.taken = (u.taken || 0) + u.lastHp - u.hp;
  u.lastHp = u.hp;
  // he is in the middle of waving himself away
  if (u.castFire && u.spell === 'vanish') {
    u.castT -= dt;
    u.pose = 1;
    // the point strikes the ground
    if (!u.planted && u.castT <= d.hide.wave * 0.32) {
      u.planted = true;
      world.mgPlants.push({ x: u.x, y: u.y, face: u.facing, age: 0, life: 0.65 });
    }
    if (u.castT <= 0) hide(world, u);
    return;
  }
  if (u.taken >= d.hide.after && u.hideCd <= 0 && atEase(u)) {
    u.spell = 'vanish';
    u.castT = d.hide.wave;
    u.castFire = true;
    u.castFlash = u.flourish = u.unplant = 0;
    u.planted = false;
    u.wardUntil = world.clock + d.hide.wave + 0.05; // (nothing can touch him as he does it)
    u.burn = u.poison = 0;
    u.kx = u.ky = 0;
    if (world.sfx) world.sfx('magic', u.x);
    return;
  }
  act(world, u, dt);
}

export function stepDouble(world, u, dt) {
  u.left -= dt;
  if (u.left <= 0) {
    popDouble(world, u);
    return;
  }
  act(world, u, dt);
}

export function stepMagicianFx(world, dt) {
  for (const e of world.mgPlants) e.age += dt;
  if (world.mgPlants.some((e) => e.age >= e.life)) world.mgPlants = world.mgPlants.filter((e) => e.age < e.life);
  for (const p of world.mgPops) {
    p.age += dt;
    if (!p.poofed && p.age >= POP_TWIRL) {
      // twirled away to nothing: and out goes the smoke
      p.poofed = true;
      smoke(world, p.x, p.y - 8, 7, 0.8);
      stars(world, p.x, p.y - 8, 8, 70);
    }
  }
  if (world.mgPops.some((p) => p.age >= p.life)) world.mgPops = world.mgPops.filter((p) => p.age < p.life);
  for (const s of world.mgSparks) {
    s.age += dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 110 * dt;
    s.turn += dt * 6;
  }
  if (world.mgSparks.some((s) => s.age >= s.life)) world.mgSparks = world.mgSparks.filter((s) => s.age < s.life);
}

// ---------------------------------------------------------------- drawing
function star(ctx, x, y, points, out, inner, turn) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = turn + (i / (points * 2)) * TAU;
    const r = i % 2 ? inner : out;
    if (i) ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    else ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
}

export function drawMagicianAir(ctx, world) {
  if (!world.mgSparks || (!world.mgSparks.length && !world.mgPlants.length)) return;
  ctx.save();
  ctx.lineJoin = 'round';
  // where the wand went in: a shaft of light that covers the swap and thins to nothing, and motes going up out of it
  for (const e of world.mgPlants) {
    const ground = e.y + FEET + 1;
    const t = (e.age - 0.05) / 0.28;
    if (t > 0 && t < 1) {
      const half = 11.5 * Math.sin(Math.PI * t) ** 0.6;
      const high = 24 + 12 * t;
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.moveTo(e.x - half, ground);
      ctx.lineTo(e.x - half * 0.8, ground - high);
      ctx.quadraticCurveTo(e.x, ground - high - half * 1.3, e.x + half * 0.8, ground - high);
      ctx.lineTo(e.x + half, ground);
      ctx.quadraticCurveTo(e.x, ground + half * 0.4, e.x - half, ground);
      ctx.fillStyle = '#fff3bd';
      ctx.fill();
      ctx.strokeStyle = '#ffc23a';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    const q = (e.age - 0.14) / (e.life - 0.14);
    if (q <= 0 || q >= 1) continue;
    ctx.globalAlpha = 1 - q * q;
    for (let i = 0; i < 6; i++) {
      const x = e.x + ((i * 7) % 6 - 2.5) * 4.2;
      const y = ground - 6 - (16 + (i % 3) * 8) * (1 - (1 - q) ** 2) - (i % 2) * 4;
      const r = (2 - (i % 3) * 0.35) * (1 - q * 0.5);
      ctx.beginPath();
      ctx.moveTo(x, y - r * 1.5);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x, y + r * 1.5);
      ctx.lineTo(x - r, y);
      ctx.closePath();
      ctx.fillStyle = '#ffd447';
      ctx.fill();
      ctx.strokeStyle = '#a86b00';
      ctx.lineWidth = 0.4;
      ctx.stroke();
    }
  }
  for (const s of world.mgSparks) {
    ctx.globalAlpha = 1 - (s.age / s.life) ** 2;
    star(ctx, s.x, s.y, 4, s.r * 1.2, s.r * 0.38, s.turn);
    ctx.fillStyle = '#ffd447';
    ctx.fill();
    ctx.strokeStyle = '#a86b00';
    ctx.lineWidth = 0.45;
    ctx.stroke();
  }
  ctx.restore();
}

// under the units: a ring of magic turning round his feet, and another running out from the point of the wand
export function drawMagicianGround(ctx, world) {
  if (!world.mgPlants || !world.mgPlants.length) return;
  ctx.save();
  for (const e of world.mgPlants) {
    const q = e.age / e.life;
    const ground = e.y + FEET + 0.5;
    const open = 1 - (1 - Math.min(1, e.age / 0.14)) ** 3;
    ctx.globalAlpha = q < 0.55 ? 1 : (1 - q) / 0.45;
    for (const [r, colour, wide, dash, turn] of [[17, '#e8930c', 1.6, [], 0], [13.5, '#ffc23a', 1.2, [5, 3.5], 26], [9.5, '#ffe45c', 1, [2, 3], -20]]) {
      ctx.setLineDash(dash);
      ctx.lineDashOffset = -e.age * turn;
      ctx.strokeStyle = colour;
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.ellipse(e.x, ground, r * open, r * open * 0.4, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    const out = 1 - (1 - q) ** 3;
    ctx.globalAlpha = 1 - q;
    ctx.strokeStyle = '#ffc23a';
    ctx.lineWidth = 2.2 * (1 - q) + 0.4;
    ctx.beginPath();
    ctx.ellipse(e.x + e.face * 23 * K, ground, 3 + 27 * out, (3 + 27 * out) * 0.4, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}
