// The Vampire. He gets in close in a way nobody can stop:
//   the bats    he bursts into a flock of them, which nothing can touch, and they pour over walls and water to behind an
//               enemy, where he is himself again. He does it to get to his prey, and to be gone when something hits him
//   the drain   up close he draws the life out of as many as three at once: it runs from them to him and heals him.
//               The one he has fixed his eyes on swoons for a moment as he starts, and can do nothing (the very big don't
//               swoon, but still lose by it); then it wears off. The other two can fight back all along
import { TAU, K, FEET } from './config.js?v=324';
import { WALL, WATER } from './terrain.js?v=324';
import { interrupt, tooHeavy } from './bubble.js?v=324';
import { popLamp } from './genie.js?v=324';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, q) => a + (b - a) * q;
const smooth = (q) => {
  const c = q < 0 ? 0 : q > 1 ? 1 : q;
  return c * c * (3 - 2 * c);
};

const INK = '#1c1a22';
const FINE = 1.5 * K;
const BATS = 13;

// where it all runs to: his mouth, in art px from his middle (facing right)
export const MOUTH_AT = [7, 5];

export function resetVampireFx(world) {
  world.vmDrinkers = []; // those drawing the life out of someone just now
  world.vmBits = []; // puffs of dark mist, and the little hearts that rise off him as he heals
}

const soil = (world, x, y) => !(world.terrain.at(x, y + FEET) & (WALL | WATER));
const inside = (o) => !!(o.perch && o.perch.state !== 'walk');
const prey = (o) => !o.dead && !o.buried && o.popT == null && !inside(o);

function mist(world, x, y, n, wide) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rand(-0.3, 0.3);
    world.vmBits.push({ mist: true, x: x + Math.cos(a) * rand(1, wide * 0.5), y: y + Math.sin(a) * rand(1, wide * 0.4), vx: Math.cos(a) * rand(14, 34), vy: Math.sin(a) * rand(8, 20) - 8, size: rand(4, 7), age: 0, life: rand(0.3, 0.55) });
  }
}

// ---------------------------------------------------------------- the bats
// whom to drop in behind: someone near who has few friends by them, and whom no other vampire has in a swoon already
function pickPrey(world, u, far) {
  let best = null;
  let score = -Infinity;
  for (const o of world.units) {
    if (o.side === u.side || !prey(o)) continue;
    const dist = Math.hypot(o.x - u.x, o.y - u.y);
    if (dist > far) continue;
    let by = 0;
    world.eachEnemyNear(u.side, o.x, o.y, 46, (p) => {
      if (p !== o && prey(p) && Math.hypot(p.x - o.x, p.y - o.y) < 46) by++;
    });
    const s = -by * 0.8 - dist / 130 - (o.sipped && o.sipped !== u ? 1.4 : 0);
    if (s > score) {
      score = s;
      best = o;
    }
  }
  return best;
}

// a clear spot just beyond them, going the way he is going (or as near to that as there is room)
function behind(world, u, o) {
  const m = u.def.bats;
  const away = Math.atan2(o.y - u.y, o.x - u.x);
  for (const turn of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, Math.PI]) {
    const x = clamp(o.x + Math.cos(away + turn) * (m.behind + (o.def.radius || 6)), 14, world.w - 14);
    const y = clamp(o.y + Math.sin(away + turn) * (m.behind + (o.def.radius || 6)) * 0.75, 24, world.h - 14);
    if (soil(world, x, y) && Math.hypot(x - o.x, y - o.y) > 14) return { x, y };
  }
  return null;
}

function takeWing(world, u, o) {
  const m = u.def.bats;
  const to = behind(world, u, o) || { x: u.x, y: u.y };
  const dist = Math.hypot(to.x - u.x, to.y - u.y);
  endDrain(world, u);
  interrupt(u);
  u.flight = { t: 0, burst: m.burst, fly: clamp(dist / m.speed, m.least, m.most), form: m.form, from: { x: u.x, y: u.y }, to, bend: rand(26, 48) * (Math.random() < 0.5 ? -1 : 1), after: o, seed: rand(0, TAU) };
  u.buried = true; // (nothing can see them, aim at them or hurt them)
  u.kx = u.ky = 0;
  u.burn = u.poison = u.slow = 0;
  u.batCd = rand(m.cooldown[0], m.cooldown[1]);
  mist(world, u.x, u.y, 9, 16);
  if (world.sfx) world.sfx('whoosh', u.x);
}

// where the flock has got to, `t` seconds after he burst
function flockAt(world, f, t) {
  const q = smooth((t - f.burst) / f.fly);
  const dx = f.to.x - f.from.x;
  const dy = f.to.y - f.from.y;
  const len = Math.hypot(dx, dy) || 1;
  const out = Math.sin(q * Math.PI) * f.bend;
  return {
    x: clamp(f.from.x + dx * q - (dy / len) * out, 8, world.w - 8),
    y: clamp(f.from.y + dy * q + (dx / len) * out * 0.7, 16, world.h - 10),
  };
}

function winging(world, u, dt) {
  const f = u.flight;
  f.t += dt;
  const at = flockAt(world, f, f.t);
  u.x = at.x;
  u.y = at.y;
  u.moving = false;
  u.kx = u.ky = 0;
  // where it was a moment ago, for the stragglers
  f.trail = [at];
  for (let i = 1; i <= 4; i++) f.trail.push(flockAt(world, f, Math.max(0, f.t - i * 0.045)));
  if (f.t < f.burst + f.fly + f.form) return;
  u.x = f.to.x;
  u.y = f.to.y;
  u.flight = null;
  u.buried = false;
  u.reform = 0.24;
  u.drainCd = Math.min(u.drainCd || 0, 0.08);
  const o = f.after;
  if (o && !o.dead && Math.abs(o.x - u.x) > 2) u.facing = o.x > u.x ? 1 : -1;
  u.target = o && !o.dead ? o : null;
  mist(world, u.x, u.y, 8, 14);
  if (world.sfx) world.sfx('pop', u.x);
}

// ---------------------------------------------------------------- the drain
// any number of vampires may drink from one at once, but only the first of them has them in a swoon (`sipped` is whose)
const free = (o) => prey(o) && !o.swept && !o.mired;

function startDrain(world, u, target) {
  const m = u.def.drain;
  // (if another vampire has the one he faces in a swoon already, he fixes on someone near who is still free: between
  // them they can hold more)
  let first = target;
  if (first.sipped && first.sipped !== u) {
    let best = Infinity;
    world.eachEnemyNear(u.side, u.x, u.y, m.range + 20, (o) => {
      const far = Math.hypot(o.x - u.x, o.y - u.y);
      if (!o.sipped && !o.lamped && free(o) && !tooHeavy(o) && far <= m.range + o.def.radius && far < best) {
        best = far;
        first = o;
      }
    });
  }
  if (first.lamped) {
    popLamp(world, first);
    return false;
  }
  if (!free(first)) return false;
  const others = [];
  world.eachEnemyNear(u.side, u.x, u.y, m.range + 20, (o) => {
    if (o === first || o.lamped || !free(o)) return;
    const far = Math.hypot(o.x - u.x, o.y - u.y);
    if (far <= m.range + o.def.radius) others.push({ o, far });
  });
  others.sort((a, b) => !!a.o.sipped - !!b.o.sipped || a.far - b.far);
  const list = [first, ...others.slice(0, m.most - 1).map((x) => x.o)].map((o, i) => {
    // (one who has only just come round from it can still act, though the drain goes on all the same)
    const swoons = i === 0 && !o.sipped && !tooHeavy(o) && !(o.vmDry > world.clock);
    if (swoons) {
      o.sipped = u;
      interrupt(o);
    }
    return { o, first: i === 0, swoons };
  });
  // (with only the one to feed on, he takes less)
  u.sip = { t: 0, tick: 0.12, list, share: list.length === 1 ? m.lone : 1 };
  world.vmDrinkers.push(u);
  if (world.sfx) world.sfx('magic', u.x);
  return true;
}

function letGo(world, u, v) {
  const o = v.o;
  if (o.sipped !== u) return;
  o.sipped = null;
  if (v.swoons) {
    // (the swoon goes with the drinking: no stars flashing up for an instant as it stops)
    if (o.dazed <= 0.1) o.dazed = 0;
    o.vmDry = world.clock + u.def.drain.again;
  }
}

function endDrain(world, u) {
  if (!u.sip) return;
  for (const v of u.sip.list) letGo(world, u, v);
  u.sip = null;
  const m = u.def.drain;
  u.drainCd = rand(m.cooldown[0], m.cooldown[1]);
}

// false once he has stopped
function drinking(world, u, dt) {
  const m = u.def.drain;
  const s = u.sip;
  s.t += dt;
  s.tick -= dt;
  const beat = s.tick <= 0;
  if (beat) s.tick = m.every;
  s.list = s.list.filter((v) => {
    const o = v.o;
    // (gone, taken from him, or got out of reach)
    if (!free(o) || (v.swoons && o.sipped !== u) || Math.hypot(o.x - u.x, o.y - u.y) > m.range * m.stretch + o.def.radius) {
      letGo(world, u, v);
      return false;
    }
    // the swoon wears off part way through, though he goes on drinking
    if (v.swoons && s.t >= m.swoon) {
      letGo(world, u, v);
      v.swoons = false;
    }
    if (v.swoons) {
      o.moving = false;
      o.dazed = Math.max(o.dazed || 0, 0.1);
    }
    if (beat) {
      const got = Math.min(o.hp, m.damage * (v.first ? s.share : m.side) * rand(0.9, 1.1));
      // (a quiet kind of hurt: no white flash, or they would blink the whole time)
      world.hurt(o, got, o.x, o.y, 'poison', u);
      if (u.hp < u.def.hp) {
        u.hp = Math.min(u.def.hp, u.hp + got * m.heal);
        u.vmHp = u.hp;
        world.vmBits.push({ heart: true, x: u.x + rand(-6, 6), y: u.y - rand(4, 9), vx: rand(-5, 5), vy: -rand(14, 22), size: rand(1.7, 2.4), age: 0, life: rand(0.5, 0.75) });
      }
      if (o.dead) {
        letGo(world, u, v);
        return false;
      }
    }
    return true;
  });
  if (s.t < m.time && s.list.length) return true;
  endDrain(world, u);
  return false;
}

// ---------------------------------------------------------------- the man himself
export function stepVampire(world, u, dt) {
  const d = u.def;
  u.batCd = (u.batCd === undefined ? d.bats.first : u.batCd) - dt;
  u.drainCd = (u.drainCd || 0) - dt;
  if (u.reform > 0) u.reform -= dt;
  if (u.flight) {
    winging(world, u, dt);
    return;
  }
  const hurtNow = u.vmHp !== undefined && u.hp < u.vmHp;
  u.vmHp = u.hp;
  const t = world.acquire(u, dt);
  const speed = d.speed * u.speedMul;
  if (u.sip) {
    // badly hurt in the middle of a drink, he is off
    if (hurtNow && u.batCd <= 0 && u.hp < d.hp * d.bats.flee) {
      const o = pickPrey(world, u, d.bats.range);
      if (o) {
        takeWing(world, u, o);
        return;
      }
    }
    if (drinking(world, u, dt)) {
      const o = u.sip.list[0].o;
      if (Math.abs(o.x - u.x) > 3) u.facing = o.x > u.x ? 1 : -1;
      u.pose = 1;
      return;
    }
  }
  if (t) {
    const dx = t.x - u.x;
    const dy = t.y - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
    const near = d.drain.range + (t.def.radius || 0);
    // to the bats: to get to someone out of reach, or to be elsewhere when something hits him
    if (u.batCd <= 0 && (hurtNow || dist > near + 10)) {
      const o = pickPrey(world, u, d.bats.range);
      if (o) {
        takeWing(world, u, o);
        return;
      }
      u.batCd = 0.3;
    }
    if (dist <= near && u.drainCd <= 0) {
      if (startDrain(world, u, t)) return;
      u.drainCd = 0.25;
    }
    if (dist > d.holdDist) {
      u.x += (dx / dist) * speed * dt;
      u.y += (dy / dist) * speed * dt;
      u.moving = true;
    }
  } else world.marchStep(u, dt, speed * 0.85);
  if (u.moving) u.anim += dt * 7.3;
  u.pose = u.target || u.moving ? Math.min(1, u.pose + dt * 6) : Math.max(0, u.pose - dt * 5);
}

export function stepVampireFx(world, dt) {
  // (one who has died or been seized lets go of whoever he had)
  if (world.vmDrinkers.length) {
    world.vmDrinkers = world.vmDrinkers.filter((u) => {
      if (!u.sip) return false;
      if (u.dead || u.swept || u.dazed > 0) {
        endDrain(world, u);
        return false;
      }
      return true;
    });
  }
  if (!world.vmBits.length) return;
  for (const b of world.vmBits) {
    b.age += dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.mist) {
      b.vx *= 1 - Math.min(1, dt * 4);
      b.vy *= 1 - Math.min(1, dt * 4);
    }
  }
  world.vmBits = world.vmBits.filter((b) => b.age < b.life);
}

// ---------------------------------------------------------------- drawing
// A little bat, facing out of the page. `beat` turns round as its wings go up and down
export function drawBat(ctx, x, y, size, beat) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.lineJoin = 'round';
  const line = FINE / size;
  const up = Math.sin(beat) * 3.6;
  ctx.fillStyle = '#4b3570';
  ctx.strokeStyle = INK;
  ctx.lineWidth = line;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 1.2, -1.4);
    ctx.quadraticCurveTo(side * 4.6, -4.6 - up * 0.7, side * 8.6, -2.4 - up);
    // its scalloped under edge
    ctx.quadraticCurveTo(side * 6.9, -1.6 - up * 0.6, side * 6.4, 0.6 - up * 0.55);
    ctx.quadraticCurveTo(side * 5, -0.8 - up * 0.4, side * 3.9, 1.3 - up * 0.25);
    ctx.quadraticCurveTo(side * 2.7, 0.1, side * 1.1, 1.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#34234f';
  ctx.beginPath();
  ctx.moveTo(-2, -1.6);
  ctx.lineTo(-2.3, -4.9);
  ctx.lineTo(-0.4, -2.9);
  ctx.lineTo(0.4, -2.9);
  ctx.lineTo(2.3, -4.9);
  ctx.lineTo(2, -1.6);
  ctx.bezierCurveTo(2.9, 1, 1.4, 3, 0, 3);
  ctx.bezierCurveTo(-1.4, 3, -2.9, 1, -2, -1.6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff6a7e';
  ctx.beginPath();
  ctx.arc(-0.85, -0.7, 0.56, 0, TAU);
  ctx.arc(0.85, -0.7, 0.56, 0, TAU);
  ctx.fill();
  ctx.restore();
}

// him as a flock: it bursts outward from where he stood, streams along its way, and draws together where he'll be again
export function drawFlock(ctx, dpr, u) {
  const f = u.flight;
  if (!f || !f.trail) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const end = f.burst + f.fly + f.form;
  const opening = smooth(f.t / (f.burst + 0.12));
  const closing = smooth((end - f.t) / (f.form + 0.12));
  const spread = 3 + 17 * Math.min(opening, closing);
  ctx.fillStyle = 'rgba(34, 24, 52, 0.18)';
  ctx.beginPath();
  ctx.ellipse(u.x, u.y + FEET + 1, 6 + spread * 0.55, 2 + spread * 0.14, 0, 0, TAU);
  ctx.fill();
  const flock = [];
  for (let i = 0; i < BATS; i++) {
    // each has its own place wheeling round the middle, and some lag a little behind
    const lag = f.trail[Math.min(f.trail.length - 1, i % 5)];
    const a = f.seed + i * 2.4 + f.t * (7 + (i % 4) * 1.3) * (i % 2 ? 1 : -1);
    const out = spread * (0.28 + ((i * 7) % BATS) / BATS * 0.95);
    flock.push([lag.x + Math.cos(a) * out * 1.2, lag.y - 3 + Math.sin(a) * out * 0.62 + Math.sin(f.t * 9 + i) * 1.6, 0.68 + (i % 3) * 0.15, f.t * 27 + i * 1.9]);
  }
  flock.sort((a, b) => a[1] - b[1]);
  const show = clamp((end - f.t) / 0.1, 0, 1);
  ctx.globalAlpha = show;
  for (const [x, y, size, beat] of flock) drawBat(ctx, x, y, size * (0.6 + 0.4 * Math.min(opening, 1)), beat);
  ctx.globalAlpha = 1;
}

function heart(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.bezierCurveTo(x - r * 1.7, y - r * 0.15, x - r * 0.85, y - r * 1.35, x, y - r * 0.4);
  ctx.bezierCurveTo(x + r * 0.85, y - r * 1.35, x + r * 1.7, y - r * 0.15, x, y + r);
  ctx.closePath();
}

// over the units: the life running from those he is drinking from, the mist, and the hearts
export function drawVampireAir(ctx, world) {
  if (!world.vmDrinkers || (!world.vmDrinkers.length && !world.vmBits.length)) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const u of world.vmDrinkers) {
    const s = u.sip;
    if (!s || u.dead) continue;
    const mx = u.x + u.facing * MOUTH_AT[0] * K;
    const my = u.y + MOUTH_AT[1] * K;
    const grown = smooth(s.t / 0.18);
    const ebb = smooth((u.def.drain.time - s.t) / 0.15);
    s.list.forEach((v, n) => {
      const o = v.o;
      const sx = o.x;
      const sy = o.y - 2;
      const far = Math.hypot(mx - sx, my - sy);
      // a bowed ribbon from them to him, its bow gently swaying
      const bow = Math.min(22, far * 0.3) * (n % 2 ? -0.55 : 1) + Math.sin(s.t * 6 + n * 2) * 2.2;
      const cx = (sx + mx) / 2;
      const cy = (sy + my) / 2 - bow;
      const at = (q) => [(1 - q) ** 2 * sx + 2 * (1 - q) * q * cx + q * q * mx, (1 - q) ** 2 * sy + 2 * (1 - q) * q * cy + q * q * my];
      const wide = v.first ? 1 : 0.72;
      for (const [colour, thick] of [['rgba(255, 60, 90, 0.28)', 4.6], ['rgba(214, 24, 62, 0.92)', 1.5], ['rgba(255, 170, 180, 0.9)', 0.55]]) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = thick * wide * ebb;
        ctx.beginPath();
        // (it reaches out from him to them as the drink begins)
        for (let i = 0; i <= 14; i++) {
          const [x, y] = at(1 - (i / 14) * grown);
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      // drops of it running along to him
      for (let i = 0; i < 4; i++) {
        const q = (s.t * 1.7 + i / 4 + n * 0.13) % 1;
        if (q < 1 - grown) continue;
        const [x, y] = at(q);
        ctx.globalAlpha = Math.min(1, Math.sin(q * Math.PI) * 2.2) * ebb;
        ctx.beginPath();
        ctx.arc(x, y, (2.1 - q * 0.7) * wide, 0, TAU);
        ctx.fillStyle = '#ff3257';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = FINE * 0.75;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    });
  }
  for (const b of world.vmBits) {
    const q = b.age / b.life;
    if (b.mist) {
      const r = b.size * (0.7 + q * 1.1);
      const f = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
      f.addColorStop(0, `rgba(62, 40, 96, ${0.62 * (1 - q)})`);
      f.addColorStop(1, 'rgba(62, 40, 96, 0)');
      ctx.fillStyle = f;
      ctx.beginPath();
      ctx.arc(b.x, b.y, r, 0, TAU);
      ctx.fill();
    } else {
      ctx.globalAlpha = Math.min(1, (1 - q) * 2.4);
      heart(ctx, b.x, b.y, b.size);
      ctx.fillStyle = '#ff4d6d';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = FINE * 0.75;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}
