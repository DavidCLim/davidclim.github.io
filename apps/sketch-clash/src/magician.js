// The Magician. He conjures a giant white glove that flies off and punches, and now and then does his vanishing act: in a puff of smoke he is
// somewhere else, and two doubles of him stand where he was. The doubles can do no harm, but enemies can't tell them
// apart and waste their attacks on them; each bursts into confetti when it is knocked down or its time is up, which
// stings those standing close.
import { TAU, FEET } from './config.js?v=297';
import { WALL, WATER } from './terrain.js?v=297';
import { shieldCross, shieldHit } from './shield.js?v=297';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const CONFETTI = ['#e8384f', '#ffc531', '#3fa7f5', '#5cc95c', '#c25ad8', '#ff8a3a'];

export function resetMagicianFx(world) {
  world.gloves = []; // giant gloves in the air
  world.pows = []; // where they land
  world.glints = []; // the sparkles they leave behind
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

// ---------------------------------------------------------------- the giant glove
// where it takes shape as he conjures it: beside him and a little above, on the side he faces
export const GLOVE_AT = { x: 19, y: -13 };

function throwGlove(world, u, t) {
  const g = u.def.glove;
  const sx = u.x + u.facing * GLOVE_AT.x;
  const sy = u.y + GLOVE_AT.y;
  const ang = Math.atan2(t.y - 2 - sy, t.x - sx);
  world.gloves.push({ x: sx, y: sy, ang, target: t, side: u.side, owner: u, spec: g, gone: 0, age: 0, trail: 0 });
  if (world.sfx) world.sfx('whoosh', u.x);
}

// it lands: whoever it struck takes the full punch, and those packed round them are knocked about too
function punch(world, k, struck, x, y) {
  const g = k.spec;
  const kx = Math.cos(k.ang);
  const ky = Math.sin(k.ang);
  world.pows.push({ x, y, age: 0, life: 0.34, turn: rand(0, TAU), r: g.radius });
  const strike = (o, damage, knock) => {
    if (!o.def.noKnock) {
      o.kx += kx * knock;
      o.ky += ky * knock * 0.7;
    }
    world.hurt(o, damage * rand(0.9, 1.1), o.x, o.y, undefined, k.owner);
  };
  if (struck) strike(struck, g.damage, g.knock);
  world.eachEnemyNear(k.side, x, y, g.radius + 16, (o) => {
    if (o === struck || o.buried || Math.hypot(o.x - x, o.y - 2 - y) > g.radius + o.def.radius) return;
    strike(o, g.splash, g.knock * 0.6);
  });
  world.hitProps(x, y + 4, g.radius * 0.6, g.damage);
  if (world.sfx) world.sfx('smash', x);
}

// false once it has landed
function flyGlove(world, k, dt) {
  const g = k.spec;
  const wasX = k.x;
  const wasY = k.y;
  k.age += dt;
  // it steers a little after the one it was sent at
  const t = k.target;
  if (t && !t.dead && !t.buried) {
    let turn = Math.atan2(t.y - 2 - k.y, t.x - k.x) - k.ang;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    k.ang += clamp(turn, -g.steer * dt, g.steer * dt);
  }
  // it gathers speed as it goes
  const speed = g.speed * Math.min(1, 0.4 + k.age * 3.5);
  k.x += Math.cos(k.ang) * speed * dt;
  k.y += Math.sin(k.ang) * speed * dt;
  k.gone += speed * dt;
  // gold sparkles are left hanging behind it
  k.trail -= speed * dt;
  if (k.trail <= 0) {
    k.trail = 11;
    world.glints.push({ x: k.x - Math.cos(k.ang) * 11 + rand(-4, 4), y: k.y - Math.sin(k.ang) * 11 + rand(-4, 4), r: rand(1.8, 3.4), age: 0, life: rand(0.22, 0.4) });
  }
  // an energy shield stops it like anything else that comes flying
  const wall = world.shields.length ? shieldCross(world, k.side, wasX, wasY, k.x, k.y) : null;
  if (wall) {
    shieldHit(world, wall.s, g.damage, wall.x, wall.y);
    world.pows.push({ x: wall.x, y: wall.y, age: 0, life: 0.34, turn: rand(0, TAU), r: g.radius * 0.7 });
    return false;
  }
  let hit = null;
  let best = Infinity;
  world.eachEnemyNear(k.side, k.x, k.y, g.size + 14, (o) => {
    const d2 = (o.x - k.x) ** 2 + (o.y - 2 - k.y) ** 2;
    if (!o.buried && d2 <= (o.def.radius + g.size) ** 2 && d2 < best) {
      hit = o;
      best = d2;
    }
  });
  if (hit) {
    punch(world, k, hit, (k.x + hit.x) / 2, (k.y + hit.y - 2) / 2);
    return false;
  }
  if (k.gone >= g.reach || world.shotBlocked(k.x, k.y + 6, 12)) {
    punch(world, k, null, k.x, k.y);
    return false;
  }
  return true;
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
      u.spell = 'glove';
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
        throwGlove(world, u, t);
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

// A double: it walks at them as bold as you like and goes through the motions of conjuring, with nothing to show for it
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
      u.spell = 'glove';
      u.castT = 0.4;
      u.castFire = true;
      u.cdT = rand(1.2, 1.9);
    }
    if (u.castT <= 0) u.castFire = false;
  } else world.marchStep(u, dt, speed * 0.85);
  if (u.moving) u.anim += dt * 7.3;
  u.pose = 1;
}

export function stepMagicianFx(world, dt) {
  if (world.gloves.length) world.gloves = world.gloves.filter((k) => flyGlove(world, k, dt));
  for (const list of [world.pows, world.glints]) for (const e of list) e.age += dt;
  if (world.pows.some((e) => e.age >= e.life)) world.pows = world.pows.filter((e) => e.age < e.life);
  if (world.glints.some((e) => e.age >= e.life)) world.glints = world.glints.filter((e) => e.age < e.life);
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
// A white show glove made into a fist, knuckles forward, with a crimson cuff and a gold button. It points the way of
// `angle` (and is never upside down). About 22 across at size 1
export function drawGlove(ctx, x, y, angle, size = 1) {
  if (size <= 0.03) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (Math.cos(angle) < 0) ctx.scale(1, -1);
  ctx.scale(size, size);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#1c1a22';
  ctx.lineWidth = 1.3;
  // the cuff, flaring at the wrist
  ctx.fillStyle = '#d62f45';
  ctx.beginPath();
  ctx.moveTo(-13.5, -7.4);
  ctx.lineTo(-6.4, -5.4);
  ctx.lineTo(-6.4, 5.4);
  ctx.lineTo(-13.5, 7.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffc531';
  ctx.beginPath();
  ctx.arc(-10, 0, 1.7, 0, TAU);
  ctx.fill();
  ctx.stroke();
  // the hand, with four knuckles down its front
  ctx.fillStyle = '#fdfcff';
  ctx.beginPath();
  ctx.moveTo(-6.4, -6.2);
  ctx.quadraticCurveTo(-1, -9.6, 5, -8.8);
  ctx.bezierCurveTo(10.5, -9.4, 11.6, -5.4, 8.8, -4.4);
  ctx.bezierCurveTo(12.6, -4.2, 12.6, -0.2, 9.2, 0.2);
  ctx.bezierCurveTo(12.6, 0.6, 12.2, 4.4, 8.4, 4.6);
  ctx.bezierCurveTo(10.8, 5.6, 9.2, 9, 5, 8.4);
  ctx.quadraticCurveTo(-1.6, 8.8, -6.4, 6.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // the creases between the fingers
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const [kx, ky] of [[8.8, -4.4], [9.2, 0.2], [8.4, 4.6]]) {
    ctx.moveTo(kx, ky);
    ctx.lineTo(kx - 4.4, ky - 0.2);
  }
  ctx.stroke();
  // the thumb, folded across
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-3.6, 7.6);
  ctx.bezierCurveTo(-4.4, 2.6, 0.2, 1.6, 4.4, 2.8);
  ctx.bezierCurveTo(7.4, 3.8, 6.4, 6.8, 3.4, 6.4);
  ctx.quadraticCurveTo(0.6, 6.2, 0.4, 8.2);
  ctx.fill();
  ctx.stroke();
  // shaded along its underside
  ctx.strokeStyle = 'rgba(150, 140, 190, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-5, -4.8);
  ctx.quadraticCurveTo(-3.8, 0, -5, 4.4);
  ctx.stroke();
  ctx.restore();
}

// a star with `n` points
function burst(ctx, x, y, n, out, inner, turn) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = turn + (i / (n * 2)) * TAU;
    const r = i % 2 ? inner : out;
    if (i) ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    else ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
}

export function drawMagicianAir(ctx, world) {
  if (!world.gloves || (!world.gloves.length && !world.pows.length && !world.glints.length && !world.confetti.length)) return;
  ctx.save();
  ctx.lineJoin = 'round';
  for (const e of world.glints) {
    const q = e.age / e.life;
    ctx.globalAlpha = 1 - q * q;
    burst(ctx, e.x, e.y, 4, e.r * (1.2 - 0.6 * q), e.r * 0.34, 0);
    ctx.fillStyle = '#ffd447';
    ctx.fill();
    ctx.strokeStyle = '#b07400';
    ctx.lineWidth = 0.5;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const k of world.gloves) {
    const size = k.spec.scale * Math.min(1, 0.85 + k.age * 1.4);
    // two faint copies of it trail behind, and lines of speed
    for (const back of [2, 1]) {
      ctx.globalAlpha = 0.34 / back;
      drawGlove(ctx, k.x - Math.cos(k.ang) * 10 * back, k.y - Math.sin(k.ang) * 10 * back, k.ang, size * (1 - 0.09 * back));
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(k.x, k.y);
    ctx.rotate(k.ang);
    ctx.strokeStyle = 'rgba(120, 112, 168, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [off, from, to] of [[-9, -17, -31], [0, -20, -39], [9, -17, -29]]) {
      ctx.moveTo(from, off * size * 0.8);
      ctx.lineTo(to, off * size * 0.8);
    }
    ctx.stroke();
    ctx.restore();
    drawGlove(ctx, k.x, k.y, k.ang, size);
  }
  // where one lands: a jagged white-and-gold burst snapping outwards, and a ring beyond it
  for (const e of world.pows) {
    const q = e.age / e.life;
    const grow = 1 - (1 - Math.min(1, q * 2.2)) ** 2;
    ctx.globalAlpha = 1 - q * q;
    burst(ctx, e.x, e.y, 9, e.r * (0.35 + 0.75 * grow), e.r * (0.18 + 0.36 * grow), e.turn);
    ctx.fillStyle = '#ffc531';
    ctx.fill();
    ctx.strokeStyle = '#a4560c';
    ctx.lineWidth = 1;
    ctx.stroke();
    burst(ctx, e.x, e.y, 9, e.r * (0.2 + 0.46 * grow) * (1 - 0.4 * q), e.r * (0.1 + 0.22 * grow) * (1 - 0.4 * q), e.turn + 0.2);
    ctx.fillStyle = '#fffdf4';
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 196, 70, ${1 - q})`;
    ctx.lineWidth = 2.4 * (1 - q) + 0.3;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r * (0.6 + 1.05 * grow), 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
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
