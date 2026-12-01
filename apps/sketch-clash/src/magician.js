// The Magician. He throws fans of playing cards, and now and then does his vanishing act: in a puff of smoke he is
// somewhere else, and two doubles of him stand where he was. The doubles can do no harm, but enemies can't tell them
// apart and waste their attacks on them; each bursts into confetti when it is knocked down or its time is up, which
// stings those standing close.
import { TAU, FEET } from './config.js?v=296';
import { WALL, WATER } from './terrain.js?v=296';
import { shieldCross, shieldHit } from './shield.js?v=296';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const CONFETTI = ['#e8384f', '#ffc531', '#3fa7f5', '#5cc95c', '#c25ad8', '#ff8a3a'];

export function resetMagicianFx(world) {
  world.cards = []; // playing cards in the air
  world.confetti = [];
}

function smoke(world, x, y) {
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + rand(-0.3, 0.3);
    const far = rand(3, 8);
    world.puffs.push({ x: x + Math.cos(a) * far, y: y + Math.sin(a) * far * 0.9, vx: Math.cos(a) * rand(16, 30), vy: Math.sin(a) * rand(10, 18) - 12, age: 0, life: rand(0.45, 0.75), size: rand(4.5, 7.5), white: true });
  }
}

function shower(world, x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU);
    const sp = rand(25, 95);
    world.confetti.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7 - rand(30, 80), rot: rand(0, TAU), spin: rand(-11, 11), colour: CONFETTI[i % CONFETTI.length], floor: y + FEET + rand(-4, 6), age: 0, life: rand(0.6, 1.1) });
  }
}

// ---------------------------------------------------------------- cards
function throwCards(world, u, t) {
  const c = u.def.cards;
  const sx = u.x + u.facing * 8;
  const sy = u.y - 1;
  const aim = Math.atan2(t.y - 2 - sy, t.x - sx);
  const far = Math.min(c.reach, Math.hypot(t.x - sx, t.y - sy) + 45);
  for (let i = 0; i < c.n; i++) {
    const a = aim + (i - (c.n - 1) / 2) * c.spread + rand(-0.025, 0.025);
    world.cards.push({ x: sx, y: sy, vx: Math.cos(a) * c.speed, vy: Math.sin(a) * c.speed, rot: rand(0, TAU), side: u.side, owner: u, damage: c.damage, far, gone: 0, red: (i + (u.id || 0)) % 2 === 0 });
  }
  if (world.sfx) world.sfx('whoosh', u.x);
}

// false once it is used up
function flyCard(world, k, dt) {
  const wasX = k.x;
  const wasY = k.y;
  k.x += k.vx * dt;
  k.y += k.vy * dt;
  k.rot += 17 * dt;
  k.gone += Math.hypot(k.vx, k.vy) * dt;
  // an energy shield stops them like anything else that is thrown
  const wall = world.shields.length ? shieldCross(world, k.side, wasX, wasY, k.x, k.y) : null;
  if (wall) {
    shieldHit(world, wall.s, k.damage, wall.x, wall.y);
    return false;
  }
  let hit = null;
  world.eachEnemyNear(k.side, k.x, k.y, 14, (o) => {
    const r = o.def.radius + 3;
    if (!hit && !o.buried && (o.x - k.x) ** 2 + (o.y - 2 - k.y) ** 2 <= r * r) hit = o;
  });
  if (hit) {
    world.hurt(hit, k.damage * rand(0.9, 1.1), k.x, k.y, 'arrow', k.owner);
    return false;
  }
  return k.gone < k.far && !world.shotBlocked(k.x, k.y + 6, 12);
}

// ---------------------------------------------------------------- the vanishing act
// somewhere clear to turn up: away from whoever is nearest, or off to one side if that way is shut
function landing(world, u, from) {
  const hop = u.def.trick.hop;
  const away = from ? Math.atan2(u.y - from.y, u.x - from.x) : u.facing > 0 ? Math.PI : 0;
  for (const turn of [rand(-0.5, 0.5), 1.2, -1.2, 2, -2]) {
    for (const far of [hop, hop * 0.6]) {
      const x = clamp(u.x + Math.cos(away + turn) * far, 16, world.w - 16);
      const y = clamp(u.y + Math.sin(away + turn) * far, 26, world.h - 26);
      if (Math.hypot(x - u.x, y - u.y) > far * 0.5 && !(world.terrain.at(x, y + FEET) & (WATER | WALL))) return { x, y };
    }
  }
  return null;
}

function vanish(world, u, from) {
  const m = u.def.trick;
  const to = landing(world, u, from);
  const ox = u.x;
  const oy = u.y;
  // his last lot of doubles go as the new ones come
  for (const o of world.units) if (o.def.double && o.owner === u && !o.dead) popDouble(world, o);
  smoke(world, ox, oy);
  if (to) {
    u.x = to.x;
    u.y = to.y;
    u.kx = u.ky = 0;
    u.form = null;
    smoke(world, to.x, to.y);
  }
  for (let i = 0; i < m.doubles; i++) {
    const side = i % 2 ? 1 : -1;
    let x = clamp(ox + (i ? 2 : -2), 16, world.w - 16);
    let y = clamp(oy + side * 13, 26, world.h - 26);
    if (world.terrain.at(x, y + FEET) & (WATER | WALL)) {
      x = ox;
      y = oy;
    }
    const k = world.addUnit('magicdouble', u.team, x, y);
    k.owner = u;
    k.facing = u.facing;
    k.pose = 1;
    k.left = m.life * rand(0.9, 1.1);
    k.cdT = rand(0.2, 0.9);
    k.speedMul = u.speedMul * (i % 2 ? 1.12 : 0.9); // (so they drift apart as they go)
  }
  if (world.sfx) world.sfx('magic', ox);
}

export function popDouble(world, k) {
  if (k.popped) return;
  k.popped = true;
  k.dead = true;
  world.anyDead = true;
  smoke(world, k.x, k.y);
  shower(world, k.x, k.y - 4, 22);
  const p = k.def.pop;
  world.eachEnemyNear(k.side, k.x, k.y, p.radius + 16, (o) => {
    if (o.buried || Math.hypot(o.x - k.x, o.y - k.y) > p.radius + o.def.radius) return;
    world.hurt(o, p.damage * rand(0.9, 1.1), o.x, o.y, 'magic', k.owner);
  });
  if (world.sfx) world.sfx('pop', k.x);
}

export function stepMagician(world, u, dt) {
  const d = u.def;
  const t = world.acquire(u, dt);
  const speed = d.speed * u.speedMul;
  u.cdT -= dt;
  u.trickCd = (u.trickCd === undefined ? d.trick.first : u.trickCd) - dt;
  u.castT = Math.max(0, u.castT - dt);
  u.castFlash = Math.max(0, (u.castFlash || 0) - dt);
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
      } else if (dist < d.holdDist * 0.5) {
        u.x -= (dx / dist) * speed * 0.75 * dt;
        u.y -= (dy / dist) * speed * 0.75 * dt;
        u.moving = true;
      }
    }
    // the act: as soon as it is ready and there is a fight on, or at once if anyone gets close
    if (!u.castFire && u.castT <= 0 && u.trickCd <= 0 && (dist <= d.range || dist < d.trick.close + t.def.radius)) {
      u.spell = 'trick';
      u.castT = d.trick.castTime;
      u.castFire = true;
      u.trickCd = rand(d.trick.cooldown[0], d.trick.cooldown[1]);
    } else if (!u.castFire && u.castT <= 0 && u.cdT <= 0 && dist <= d.range) {
      u.spell = 'cards';
      u.castT = d.castTime;
      u.castFire = true;
    }
    if (u.castFire && u.castT <= 0) {
      u.castFire = false;
      u.castFlash = 0.24;
      if (u.spell === 'trick') {
        vanish(world, u, t);
        u.cdT = 0.45;
      } else {
        throwCards(world, u, t);
        u.cdT = rand(d.cooldownMin, d.cooldownMax);
      }
    }
  } else {
    u.castFire = false;
    u.castT = 0;
    world.marchStep(u, dt, speed * 0.85);
  }
  if (u.moving) u.anim += dt * 7.3;
  u.pose = u.target || u.moving ? Math.min(1, u.pose + dt * 6) : Math.max(0, u.pose - dt * 5);
}

// A double: it walks at them as bold as you like and goes through the motions of throwing, with nothing to throw
export function stepDouble(world, u, dt) {
  const d = u.def;
  u.left -= dt;
  if (u.left <= 0) {
    popDouble(world, u);
    return;
  }
  const t = world.acquire(u, dt);
  const speed = d.speed * u.speedMul;
  u.cdT -= dt;
  u.castT = Math.max(0, u.castT - dt);
  if (t) {
    const dx = t.x - u.x;
    const dy = t.y - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
    if (u.castT <= 0 && dist > d.holdDist) {
      u.x += (dx / dist) * speed * dt;
      u.y += (dy / dist) * speed * dt;
      u.moving = true;
    }
    if (u.cdT <= 0) {
      u.spell = 'cards';
      u.castT = 0.35;
      u.castFire = true;
      u.cdT = rand(1.2, 1.9);
    }
    if (u.castT <= 0) u.castFire = false;
  } else world.marchStep(u, dt, speed * 0.85);
  if (u.moving) u.anim += dt * 7.3;
  u.pose = 1;
}

export function stepMagicianFx(world, dt) {
  if (world.cards.length) world.cards = world.cards.filter((k) => flyCard(world, k, dt));
  if (!world.confetti.length) return;
  for (const c of world.confetti) {
    c.age += dt;
    if (c.y < c.floor) {
      // it flutters down
      c.vy = Math.min(c.vy + 260 * dt, 55);
      c.vx *= 0.96;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.spin * dt;
    }
  }
  world.confetti = world.confetti.filter((c) => c.age < c.life);
}

// ---------------------------------------------------------------- drawing
function pip(ctx, red) {
  ctx.fillStyle = red ? '#e0303f' : '#24202e';
  ctx.beginPath();
  if (red) {
    // a heart
    ctx.moveTo(0, 2.1);
    ctx.bezierCurveTo(-3.2, -0.2, -1.8, -2.7, 0, -1);
    ctx.bezierCurveTo(1.8, -2.7, 3.2, -0.2, 0, 2.1);
  } else {
    ctx.moveTo(0, -2.3);
    ctx.lineTo(1.9, 0);
    ctx.lineTo(0, 2.3);
    ctx.lineTo(-1.9, 0);
    ctx.closePath();
  }
  ctx.fill();
}

// a playing card, `s` times the size of one in the air
export function drawCard(ctx, x, y, rot, red, s = 0.68) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ctx.fillStyle = '#fffdf6';
  ctx.strokeStyle = '#2a2433';
  ctx.lineWidth = 0.9;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.roundRect(-3.4, -4.7, 6.8, 9.4, 1.2);
  ctx.fill();
  ctx.stroke();
  pip(ctx, red);
  ctx.restore();
}

export function drawMagicianAir(ctx, world) {
  if (!world.cards || (!world.cards.length && !world.confetti.length)) return;
  ctx.save();
  for (const k of world.cards) {
    // two faint copies trail behind it
    for (const back of [2, 1]) {
      ctx.globalAlpha = 0.22 / back + 0.04;
      drawCard(ctx, k.x - k.vx * 0.017 * back, k.y - k.vy * 0.017 * back, k.rot - 0.5 * back, k.red);
    }
    ctx.globalAlpha = 1;
    drawCard(ctx, k.x, k.y, k.rot, k.red);
  }
  for (const c of world.confetti) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (c.life - c.age) * 4);
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.colour;
    ctx.fillRect(-1.7, -1, 3.4, 2);
    ctx.restore();
  }
  ctx.restore();
}
