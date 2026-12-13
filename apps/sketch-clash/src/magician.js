// The Magician. In a puff of smoke there are three of him, any one of which may be the real one, and they all run in
// and set about the enemy with their wands (only his does any harm). When he has taken a beating he does his vanishing
// act: a double appears in smoke right where he stands, and he slips away unseen while they attack it. Nobody on the
// field can see or touch him then; the player sees him as a dotted outline.
import { TAU, K, FEET } from './config.js?v=489';
import { WALL, WATER } from './terrain.js?v=489';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function resetMagicianFx(world) {
  world.mgSparks = []; // little gold stars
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
  k.left = life * rand(0.9, 1.1);
  k.cdT = rand(0.1, 0.45);
  k.speedMul = u.speedMul * rand(0.92, 1.08); // (so they drift apart as they go)
  return k;
}

// Three where there was one, each in its own puff of smoke, and which of them is the real one is anybody's guess
function summon(world, u) {
  const m = u.def.trick;
  // his last lot of doubles go as the new ones come
  for (const o of world.units) if (o.def.double && o.owner === u && !o.dead) popDouble(world, o);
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

export function popDouble(world, k) {
  if (k.popped) return;
  k.popped = true;
  k.dead = true;
  world.anyDead = true;
  smoke(world, k.x, k.y);
  if (world.sfx) world.sfx('pop', k.x);
}

// ---------------------------------------------------------------- the vanishing act
// a double takes his place, and he is gone from sight
function hide(world, u) {
  const m = u.def.hide;
  if (u.sway === undefined) u.sway = (u.id || 0) * 0.53;
  const k = double(world, u, u.x, u.y, m.time + 1.5);
  smoke(world, u.x, u.y, 14, 1.25);
  // whoever was after him is after the double now
  for (const o of world.units) if (o.side !== u.side && o.target === u) o.target = k;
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

function flee(world, u, dt) {
  u.unseen -= dt;
  u.fleeT -= dt;
  if (u.fleeT <= 0) {
    u.fleeT = 0.35;
    u.fleeAng = wayOut(world, u);
  }
  if (u.fleeAng !== null) {
    const v = u.def.hide.speed * u.speedMul * dt;
    const x = clamp(u.x + Math.cos(u.fleeAng) * v, 8, world.w - 8);
    const y = clamp(u.y + Math.sin(u.fleeAng) * v, 14, world.h - 14);
    if (blocked(world, x, y)) u.fleeT = 0;
    else {
      u.x = x;
      u.y = y;
      u.moving = true;
      if (Math.abs(Math.cos(u.fleeAng)) > 0.25) u.facing = Math.cos(u.fleeAng) > 0 ? 1 : -1;
      u.anim += dt * 10;
    }
  }
  u.pose = 1;
  if (u.unseen > 0) return;
  // and there he is again
  u.unseen = 0;
  u.buried = false;
  u.lastHp = u.hp;
  u.taken = 0;
  u.retargetT = 0;
  u.cdT = 0.2;
  smoke(world, u.x, u.y, 7, 0.8);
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
  stars(world, t.x - (dx / dist) * t.def.radius * 0.6, t.y - 4, 6, 55);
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
  if (!t && !u.castFire) world.marchStep(u, dt, d.speed * u.speedMul * 0.85);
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
  if (u.taken >= d.hide.after && u.hideCd <= 0 && atEase(u)) {
    hide(world, u);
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
// What the player sees of him while nobody else can: a dotted line round him, his feet, his hat and his wand
export function drawUnseen(ctx, dpr, u) {
  ctx.setTransform(u.facing * dpr, 0, 0, dpr, u.x * dpr, u.y * dpr);
  ctx.strokeStyle = 'rgba(28, 26, 34, 0.85)';
  ctx.lineWidth = 2.4 * K;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash([1.6, 1.4]);
  ctx.lineDashOffset = -((performance.now() / 1000) * 7) % 3; // (the dots crawl round him)
  const bob = u.moving ? -Math.abs(Math.sin((u.anim * Math.PI) / 2)) * 1.5 : 0;
  const step = u.moving ? Math.sin((u.anim * Math.PI) / 2) * 4 : 0;
  for (const x of [-8, 9]) {
    ctx.beginPath();
    ctx.ellipse((x + (x < 0 ? step : -step)) * K, 25 * K, 7 * K, 4 * K, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.translate(0, bob);
  ctx.beginPath();
  ctx.ellipse(0, 0, 20.7 * K, 23 * K, 0, 0, TAU);
  ctx.stroke();
  // his hat
  ctx.save();
  ctx.translate(0, -19 * K);
  ctx.rotate(-0.13);
  ctx.beginPath();
  ctx.moveTo(-19 * K, 0);
  ctx.lineTo(-12 * K, 0);
  ctx.lineTo(-13 * K, -20 * K);
  ctx.lineTo(13 * K, -20 * K);
  ctx.lineTo(12 * K, 0);
  ctx.lineTo(19 * K, 0);
  ctx.stroke();
  ctx.restore();
  // and his wand
  ctx.beginPath();
  ctx.moveTo(19 * K, 10 * K);
  ctx.lineTo(31 * K, -23 * K);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineDashOffset = 0;
}

export function drawMagicianAir(ctx, world) {
  if (!world.mgSparks || !world.mgSparks.length) return;
  ctx.save();
  ctx.lineJoin = 'round';
  for (const s of world.mgSparks) {
    ctx.globalAlpha = 1 - (s.age / s.life) ** 2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = s.turn + (i / 8) * TAU;
      const r = s.r * (i % 2 ? 0.38 : 1.2);
      if (i) ctx.lineTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r);
      else ctx.moveTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = '#ffd447';
    ctx.fill();
    ctx.strokeStyle = '#a86b00';
    ctx.lineWidth = 0.45;
    ctx.stroke();
  }
  ctx.restore();
}
