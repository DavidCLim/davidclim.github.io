// The Magician. He opens a circle of fire and lets a phoenix out of it, which swoops through his enemies, and now and then does his vanishing act: in a puff of smoke he is
// somewhere else, and two doubles of him stand where he was. The doubles can do no harm, but enemies can't tell them
// apart and waste their attacks on them; each bursts into confetti when it is knocked down or its time is up, which
// stings those standing close.
import { TAU, FEET } from './config.js?v=298';
import { WALL, WATER } from './terrain.js?v=298';
import { shieldCross, shieldHit } from './shield.js?v=298';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const CONFETTI = ['#e8384f', '#ffc531', '#3fa7f5', '#5cc95c', '#c25ad8', '#ff8a3a'];

export function resetMagicianFx(world) {
  world.mgBirds = []; // phoenixes in the air
  world.mgFlares = []; // bursts of their fire
  world.mgEmbers = []; // embers
  world.mgConfetti = [];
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
    world.mgConfetti.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7 - rand(30, 80), rot: rand(0, TAU), spin: rand(-11, 11), colour: CONFETTI[i % CONFETTI.length], floor: y + FEET + rand(-4, 6), age: 0, life: rand(0.6, 1.1) });
  }
}

// ---------------------------------------------------------------- the phoenix
// where the magic circle opens as he casts: out in front of him, on the side he faces
export const CAST_AT = { x: 17, y: -6 };
const TAIL = 18; // how many places it has been that its tail runs back through

function loose(world, u, t) {
  const m = u.def.phoenix;
  const sx = u.x + u.facing * CAST_AT.x;
  const sy = u.y + CAST_AT.y;
  const ang = Math.atan2(t.y - 2 - sy, t.x - sx);
  world.mgBirds.push({ x: sx, y: sy, px: sx, py: sy, ang, head: ang, side: u.side, owner: u, spec: m, gone: 0, age: 0, struck: new Set(), mote: 0, past: [] });
  world.mgFlares.push({ x: sx, y: sy, age: 0, life: 0.3, r: 15 });
  if (world.sfx) world.sfx('flame', u.x);
}

// the next one it hasn't been through yet, somewhere ahead of it
function ahead(world, k) {
  let best = null;
  let bd = k.spec.seek;
  world.eachEnemyNear(k.side, k.px, k.py, k.spec.seek, (o) => {
    if (o.buried || k.struck.has(o)) return;
    const dist = Math.hypot(o.x - k.px, o.y - 2 - k.py);
    let turn = Math.atan2(o.y - 2 - k.py, o.x - k.px) - k.ang;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    if (dist < bd && Math.abs(turn) < 1.15) {
      best = o;
      bd = dist;
    }
  });
  return best;
}

// where it ends: a last blaze and a scatter of embers
function expire(world, k, x, y) {
  world.mgFlares.push({ x, y, age: 0, life: 0.36, r: 19 });
  for (let i = 0; i < 14; i++) {
    const a = rand(0, TAU);
    const sp = rand(25, 85);
    world.mgEmbers.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 15, r: rand(1.2, 2.6), age: 0, life: rand(0.3, 0.6) });
  }
}

// It swoops in a long weaving line, leaning after whoever is ahead, and goes through one after another, setting each
// alight. Each one it has been through takes a little of its fire. Returns false once it is spent
function fly(world, k, dt) {
  const m = k.spec;
  k.age += dt;
  const t = ahead(world, k);
  if (t) {
    let turn = Math.atan2(t.y - 2 - k.py, t.x - k.px) - k.ang;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    k.ang += clamp(turn, -m.steer * dt, m.steer * dt);
  }
  const step = m.speed * Math.min(1, 0.45 + k.age * 3) * dt;
  // (px, py: the line it follows; it weaves from side to side of that)
  k.px += Math.cos(k.ang) * step;
  k.py += Math.sin(k.ang) * step;
  k.gone += step;
  const sway = Math.sin(k.gone / 17) * m.weave * Math.min(1, k.gone / 30);
  const wasX = k.x;
  const wasY = k.y;
  k.x = k.px - Math.sin(k.ang) * sway;
  k.y = k.py + Math.cos(k.ang) * sway;
  k.head = Math.atan2(k.y - wasY, k.x - wasX);
  k.past.unshift([k.x, k.y]);
  if (k.past.length > TAIL) k.past.pop();
  k.mote -= step;
  if (k.mote <= 0) {
    k.mote = 8;
    world.mgEmbers.push({ x: k.x + rand(-5, 5), y: k.y + rand(-5, 5), vx: rand(-14, 14), vy: rand(-26, -6), r: rand(0.9, 2), age: 0, life: rand(0.3, 0.55) });
  }
  // an energy shield stops it like anything else that comes flying
  const wall = world.shields.length ? shieldCross(world, k.side, wasX, wasY, k.x, k.y) : null;
  if (wall) {
    shieldHit(world, wall.s, m.damage, wall.x, wall.y);
    expire(world, k, wall.x, wall.y);
    return false;
  }
  world.eachEnemyNear(k.side, k.x, k.y, m.wide + 16, (o) => {
    if (o.buried || k.struck.has(o) || k.struck.size >= m.most) return;
    if (Math.hypot(o.x - k.x, o.y - 2 - k.y) > o.def.radius + m.wide) return;
    const damage = m.damage * m.keep ** k.struck.size;
    k.struck.add(o);
    world.mgFlares.push({ x: o.x, y: o.y - 3, age: 0, life: 0.28, r: 11 });
    if (!o.def.noKnock) {
      o.kx += Math.cos(k.head) * m.knock;
      o.ky += Math.sin(k.head) * m.knock * 0.7;
    }
    o.burn = Math.max(o.burn || 0, m.burn);
    o.burnSrc = k.owner;
    world.hurt(o, damage * rand(0.9, 1.1), o.x, o.y, 'magic', k.owner);
  });
  if (k.struck.size >= m.most || k.gone >= m.reach || world.shotBlocked(k.x, k.y + 6, 12)) {
    expire(world, k, k.x, k.y);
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
      u.spell = 'phoenix';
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
        loose(world, u, t);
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
      u.spell = 'phoenix';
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
  if (world.mgBirds.length) world.mgBirds = world.mgBirds.filter((k) => fly(world, k, dt));
  for (const e of world.mgFlares) e.age += dt;
  if (world.mgFlares.some((e) => e.age >= e.life)) world.mgFlares = world.mgFlares.filter((e) => e.age < e.life);
  for (const e of world.mgEmbers) {
    e.age += dt;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.vy += 45 * dt;
  }
  if (world.mgEmbers.some((e) => e.age >= e.life)) world.mgEmbers = world.mgEmbers.filter((e) => e.age < e.life);
  if (!world.mgConfetti.length) return;
  for (const c of world.mgConfetti) {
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
  world.mgConfetti = world.mgConfetti.filter((c) => c.age < c.life);
}

// ---------------------------------------------------------------- drawing
function glow(ctx, x, y, r, rgb, a) {
  const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb}, ${a})`);
  gr.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

// The circle of fire-coloured runes that opens in front of him: two rings turning against each other, round a star.
// `grown` 0..1
export function drawMagicCircle(ctx, x, y, grown, turn) {
  if (grown <= 0.04) return;
  const r = 11.5 * grown;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.62, 1); // (seen at a slant, standing up facing the way he casts)
  glow(ctx, 0, 0, r * 1.7, '255, 150, 30', 0.5 * grown);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [rgb, wide] of [['170, 62, 6', 2.5], ['255, 166, 28', 1.35]]) {
    ctx.strokeStyle = `rgba(${rgb}, ${Math.min(1, grown * 1.5)})`;
    ctx.lineWidth = wide;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.moveTo(r * 0.68, 0);
    ctx.arc(0, 0, r * 0.68, 0, TAU);
    // a plain five-pointed star turning in the middle, like the one on the Wizard's hat
    for (let i = 0; i <= 10; i++) {
      const a = turn + (i / 10) * TAU;
      const far = r * (i % 2 ? 0.26 : 0.58);
      if (i) ctx.lineTo(Math.cos(a) * far, Math.sin(a) * far);
      else ctx.moveTo(Math.cos(a) * far, Math.sin(a) * far);
    }
    // marks between the rings, turning the other way
    for (let i = 0; i < 8; i++) {
      const a = -turn * 1.3 + (i / 8) * TAU;
      ctx.moveTo(Math.cos(a) * r * 0.76, Math.sin(a) * r * 0.76);
      ctx.lineTo(Math.cos(a) * r * 0.93, Math.sin(a) * r * 0.93);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// one wing: its front edge sweeps out from the shoulder to a high tip, and the back of it is a row of long pointed
// flight feathers. `lift` -1..1 as it beats: spread wide at 0, drawn in and back at either end
function wing(ctx, side, lift) {
  const span = 1 - Math.abs(lift) * 0.3;
  const back = lift * 3.5;
  const P = (x, y) => [x - back * (y / 22), side * y * span];
  ctx.beginPath();
  ctx.moveTo(...P(5, 2));
  ctx.bezierCurveTo(...P(11, 10), ...P(8, 19), ...P(-3, 24));
  // down the back of it, feather by feather
  for (const [tx, ty, nx, ny] of [[-2.5, 18.6, -9, 20], [-5.5, 14.6, -12.6, 14.6], [-6.4, 10.4, -13, 9], [-6, 6.4, -10, 3.6]]) {
    ctx.quadraticCurveTo(...P(tx + 1.4, ty + 1), ...P(tx, ty));
    ctx.quadraticCurveTo(...P(tx - 3, ty + 0.4), ...P(nx, ny));
  }
  ctx.quadraticCurveTo(...P(-6, 2.6), ...P(-3, 1.6));
  ctx.closePath();
}

function drawBird(ctx, k) {
  // its tail: three streamers running back along where it has been
  const past = k.past;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (past.length > 3) {
    for (const [off, rgb, wide, long] of [[0, '230, 62, 20', 8.5, 1], [-1, '255, 138, 20', 3.6, 0.82], [1, '255, 138, 20', 3.6, 0.82], [0, '255, 214, 70', 3.8, 0.62]]) {
      const n = Math.max(3, Math.round(past.length * long));
      // one smooth ribbon, thinning to nothing: up one side of it and back down the other
      const edge = [[], []];
      for (let i = 0; i < n; i++) {
        const q = i / (n - 1);
        const [ax, ay] = past[Math.max(0, i - 1)];
        const [bx, by] = past[Math.min(n - 1, i + 1)];
        const len = Math.hypot(bx - ax, by - ay) || 1;
        const nx = -(by - ay) / len;
        const ny = (bx - ax) / len;
        const mid = off * 7 * q; // (the outer two spread apart as they go)
        const half = (wide / 2) * (1 - q);
        const [x, y] = past[i];
        edge[0].push([x + nx * (mid + half), y + ny * (mid + half)]);
        edge[1].push([x + nx * (mid - half), y + ny * (mid - half)]);
      }
      const [ex, ey] = past[n - 1];
      const gr = ctx.createLinearGradient(past[0][0], past[0][1], ex, ey);
      gr.addColorStop(0, `rgba(${rgb}, 0.95)`);
      gr.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = gr;
      ctx.beginPath();
      edge[0].concat(edge[1].reverse()).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fill();
    }
  }
  const size = k.spec.scale * Math.min(1, 0.55 + k.age * 3);
  const lift = Math.sin(k.age * 17); // its wings beat
  ctx.save();
  ctx.translate(k.x, k.y);
  ctx.rotate(k.head);
  if (Math.cos(k.head) < 0) ctx.scale(1, -1);
  ctx.scale(size, size);
  glow(ctx, 0, 0, 24, '255, 140, 30', 0.5);
  // wings: red outside, orange within, gold at the shoulder
  for (const side of [-1, 1]) {
    wing(ctx, side, lift);
    ctx.fillStyle = '#f0531c';
    ctx.fill();
    ctx.strokeStyle = '#8c2408';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.save();
    ctx.translate(1, 0);
    ctx.scale(0.68, 0.68);
    wing(ctx, side, lift);
    ctx.fillStyle = '#ff9a1f';
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(1.6, 0);
    ctx.scale(0.38, 0.38);
    wing(ctx, side, lift);
    ctx.fillStyle = '#ffe263';
    ctx.fill();
    ctx.restore();
  }
  // body, neck and head, with a hooked beak and a crest swept back
  ctx.fillStyle = '#ff8a1a';
  ctx.strokeStyle = '#8c2408';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-9, 0);
  ctx.quadraticCurveTo(-2, -5.4, 5, -2.6);
  ctx.quadraticCurveTo(8, -6, 12, -3.6);
  ctx.quadraticCurveTo(13.6, -2.6, 13.4, -1.2);
  ctx.lineTo(18, 0.6);
  ctx.quadraticCurveTo(14.6, 1.4, 12.6, 2.4);
  ctx.quadraticCurveTo(8, 4.2, 4, 3.2);
  ctx.quadraticCurveTo(-3, 5, -9, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(9, -4);
  ctx.quadraticCurveTo(3, -9.5, -4, -8.4);
  ctx.quadraticCurveTo(1.6, -7, 3, -5.4);
  ctx.quadraticCurveTo(-0.6, -5.6, -3.4, -4);
  ctx.quadraticCurveTo(3, -4.4, 6.4, -2.8);
  ctx.fillStyle = '#f0531c';
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff3ad';
  ctx.beginPath();
  ctx.ellipse(0.6, 0.2, 6.4, 2.3, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(10.6, -1.5, 1.35, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#5a1404';
  ctx.beginPath();
  ctx.arc(11, -1.5, 0.65, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawMagicianAir(ctx, world) {
  if (!world.mgBirds || (!world.mgBirds.length && !world.mgFlares.length && !world.mgEmbers.length && !world.mgConfetti.length)) return;
  ctx.save();
  for (const e of world.mgEmbers) {
    const fade = 1 - (e.age / e.life) ** 2;
    ctx.fillStyle = `rgba(232, 84, 14, ${fade})`;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r * fade + 0.3, 0, TAU);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 222, 90, ${fade})`;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r * fade * 0.5, 0, TAU);
    ctx.fill();
  }
  for (const k of world.mgBirds) drawBird(ctx, k);
  // a burst of flame: a bright heart, and licks of fire flung out round it
  for (const e of world.mgFlares) {
    const q = e.age / e.life;
    const grow = 1 - (1 - q) ** 2;
    const fade = 1 - q;
    glow(ctx, e.x, e.y, e.r * (0.5 + 0.9 * grow), '255, 160, 30', 0.85 * fade);
    ctx.lineCap = 'round';
    for (const [rgb, wide] of [['226, 70, 16', 2.8], ['255, 206, 60', 1.4]]) {
      ctx.strokeStyle = `rgba(${rgb}, ${fade})`;
      ctx.lineWidth = wide * fade + 0.2;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + e.x;
        const from = e.r * (0.2 + 0.75 * grow);
        const to = e.r * (0.55 + 0.85 * grow);
        ctx.moveTo(e.x + Math.cos(a) * from, e.y + Math.sin(a) * from);
        ctx.quadraticCurveTo(e.x + Math.cos(a + 0.28) * to * 0.9, e.y + Math.sin(a + 0.28) * to * 0.9, e.x + Math.cos(a + 0.12) * to, e.y + Math.sin(a + 0.12) * to);
      }
      ctx.stroke();
    }
  }
  for (const c of world.mgConfetti) {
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
