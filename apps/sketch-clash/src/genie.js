// The Genie. He whirls his hands and sends a sand tornado off into the thickest crowd of enemies. It sweeps up whoever
// it reaches, whirls them round and round, and flings them out again. While they are in it they can do nothing, but
// everyone else can still shoot at them. The very big are too heavy to lift: it only scours them.
import { TAU, K, FEET } from './config.js?v=302';
import { WALL } from './terrain.js?v=302';
import { interrupt, tooHeavy } from './bubble.js?v=302';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function resetGenieFx(world) {
  world.gnTwisters = [];
}

// the middle of the thickest crowd of this side's enemies within `reach` of each other (the nearer of two alike)
function crowd(world, side, from, reach) {
  let spot = null;
  let best = 0;
  for (const o of world.units) {
    if (o.side === side || o.dead || o.buried) continue;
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
      spot = { x: x / n, y: y / n };
    }
  }
  return spot;
}

function dust(world, x, y, n, wide) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU);
    world.puffs.push({ x: x + Math.cos(a) * wide * rand(0.2, 0.7), y: y + FEET + Math.sin(a) * wide * 0.25, vx: Math.cos(a) * rand(14, 34), vy: Math.sin(a) * 8 - rand(3, 11), age: 0, life: rand(0.3, 0.55), size: rand(1.5, 2.8), dust: true });
  }
}

function cast(world, u, t) {
  const m = u.def.twister;
  const x = clamp(u.x + u.facing * 20, 10, world.w - 10);
  const y = u.y;
  world.gnTwisters.push({ twister: true, x, y, ang: Math.atan2(t.y - y, t.x - x), age: 0, aim: null, think: 0, puff: 0, held: [], side: u.side, owner: u, spec: m });
  dust(world, x, y, 8, 18);
  if (world.sfx) world.sfx('whoosh', x);
}

export function stepGenie(world, u, dt) {
  const d = u.def;
  const t = world.acquire(u, dt);
  const speed = d.speed * u.speedMul;
  u.cdT -= dt;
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
      } else if (dist < d.holdDist * 0.55) {
        u.x -= (dx / dist) * speed * 0.8 * dt;
        u.y -= (dy / dist) * speed * 0.8 * dt;
        u.moving = true;
      }
    }
    if (!u.castFire && u.castT <= 0 && u.cdT <= 0 && dist <= d.range) {
      u.castT = d.castTime;
      u.castFire = true;
    }
  }
  if (u.castFire && u.castT <= 0) {
    u.castFire = false;
    if (t) {
      u.castFlash = 0.3;
      cast(world, u, t);
      u.cdT = rand(d.cooldownMin, d.cooldownMax);
    }
  }
  if (!t && !u.castFire) world.marchStep(u, dt, speed * 0.85);
  if (u.moving) u.anim += dt * 7.3;
  u.pose = u.target || u.moving ? Math.min(1, u.pose + dt * 6) : Math.max(0, u.pose - dt * 5);
}

// ---------------------------------------------------------------- the tornado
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
  dust(world, o.x, o.y, 4, 8);
  world.hurt(o, m.damage * rand(0.9, 1.1), o.x, o.y, 'magic', w.owner);
}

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
    w.puff = 0.09;
    dust(world, w.x, w.y, 1, 14);
  }
  // catching more
  if (!ending && w.age < m.life - 0.35) {
    world.eachEnemyNear(w.side, w.x, w.y, m.pull + 20, (o) => {
      if (o.buried || o.swept || Math.hypot(o.x - w.x, o.y - w.y) > m.pull + o.def.radius) return;
      if (o.perch && o.perch.state !== 'walk') return; // (behind a tower's walls)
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
    h.r += (8 + (h.slot % 3) * 3 - h.r) * Math.min(1, dt * 5);
    o.x = clamp(w.x + Math.cos(h.a) * h.r, 6, world.w - 6);
    o.y = clamp(w.y + Math.sin(h.a) * h.r * 0.45, 10, world.h - 10);
    o.lift = Math.min(1, h.t / 0.4) * (8 + (h.slot % 4) * 6 + Math.sin(h.t * 5 + h.slot) * 2);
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
      world.hurt(o, m.tick * rand(0.9, 1.1), o.x, o.y, 'magic', w.owner);
      if (o.dead) return false;
    }
    return true;
  });
  if (ending) {
    dust(world, w.x, w.y, 10, 20);
    return false;
  }
  return true;
}

export function stepGenieFx(world, dt) {
  if (world.gnTwisters.length) world.gnTwisters = world.gnTwisters.filter((w) => whirl(world, w, dt));
}

// ---------------------------------------------------------------- drawing
const LAYERS = 9;

// A funnel of sand with its foot at (x, y). `grown` 0..1; `t` turns it
export function drawFunnel(ctx, x, y, grown, t, high = 46) {
  if (grown <= 0.04) return;
  const at = (i) => {
    const q = i / (LAYERS - 1);
    return {
      cx: x + Math.sin(t * 5 + i * 0.75) * 2.6 * q * grown,
      cy: y - q * high * grown,
      rx: (3.6 + 17.5 * q ** 1.25) * grown * (high / 46),
    };
  };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // the body of it, one soft shape from foot to mouth
  ctx.beginPath();
  for (let i = 0; i < LAYERS; i++) {
    const l = at(i);
    if (i) ctx.lineTo(l.cx - l.rx, l.cy);
    else ctx.moveTo(l.cx - l.rx, l.cy);
  }
  for (let i = LAYERS - 1; i >= 0; i--) {
    const l = at(i);
    ctx.lineTo(l.cx + l.rx, l.cy);
  }
  ctx.closePath();
  const gr = ctx.createLinearGradient(x, y - high, x, y);
  gr.addColorStop(0, 'rgba(246, 214, 138, 0.5)');
  gr.addColorStop(1, 'rgba(214, 160, 76, 0.66)');
  ctx.fillStyle = gr;
  ctx.fill();
  ctx.strokeStyle = 'rgba(138, 94, 36, 0.9)';
  ctx.lineWidth = 1.5 * K;
  ctx.stroke();
  // bands of sand wheeling round it
  for (let i = 0; i < LAYERS; i++) {
    const l = at(i);
    const ry = l.rx * 0.3;
    const turn = t * 11 + i * 1.15;
    for (const [off, rgb, wide, long] of [[0, '150, 104, 40', 2.1, 2.2], [Math.PI, '255, 233, 170', 1.6, 1.7]]) {
      ctx.strokeStyle = `rgba(${rgb}, 0.95)`;
      ctx.lineWidth = wide * Math.min(1, 0.45 + i / 7) * grown;
      ctx.beginPath();
      ctx.ellipse(l.cx, l.cy, l.rx, ry, 0, turn + off, turn + off + long);
      ctx.stroke();
    }
  }
  // its mouth
  const top = at(LAYERS - 1);
  ctx.fillStyle = 'rgba(180, 128, 52, 0.45)';
  ctx.beginPath();
  ctx.ellipse(top.cx, top.cy, top.rx, top.rx * 0.3, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(138, 94, 36, 0.9)';
  ctx.lineWidth = 1.5 * K;
  ctx.stroke();
  // grains flung round with it, each on its own steady path
  for (let n = 0; n < 16; n++) {
    const q = ((n * 0.618 + t * (0.28 + (n % 3) * 0.09)) % 1);
    const l = at(q * (LAYERS - 1));
    const a = t * (8 + (n % 4)) + n * 2.4;
    const out = 1.05 + (n % 3) * 0.14;
    ctx.fillStyle = n % 3 ? '#c8944a' : '#f4d68c';
    ctx.beginPath();
    ctx.arc(l.cx + Math.cos(a) * l.rx * out, l.cy + Math.sin(a) * l.rx * 0.34, (0.7 + (n % 3) * 0.35) * grown, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// one on the field, in its place among the units so that those it carries pass in front of it and behind
export function drawTwisterUnit(ctx, dpr, w) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const grown = Math.min(1, w.age / 0.35, Math.max(0, (w.spec.life - w.age) / 0.3));
  ctx.fillStyle = `rgba(110, 76, 30, ${0.18 * grown})`;
  ctx.beginPath();
  ctx.ellipse(w.x, w.y + FEET + 1, 17 * grown, 5 * grown, 0, 0, TAU);
  ctx.fill();
  drawFunnel(ctx, w.x, w.y + FEET + 1, grown, w.age);
}
