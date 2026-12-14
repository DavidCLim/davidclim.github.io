// The admin's wildest doings: a black hole, flying saucers, a tidal wave, gravity switched off,
// fireworks, and the show that runs the lot. What is going on is kept on world.admin.abuse; all of it is soft light and
// smoke, and every shape is worked out from its age.
import { FEET } from './config.js?v=583';
import { TAU, clamp01, ease, frac, hash } from './toon.js?v=583';
import { puff, glow, wave, spark } from './smoke.js?v=583';

const fresh = () => ({ hole: null, ufos: [], sea: null, float: null, works: [], show: null, t: 0 });
const of = (A) => A.abuse || (A.abuse = fresh());

const free = (o) => !o.dead && !o.buried && !o.lamped && o.popT == null && !o.soapShield && !o.held && !o.bubble && !o.lofted && !o.isSafe && !o.isLamp && !(o.perch && o.perch.state !== 'walk');
const huge = (o) => o.boss || o.def.noKnock || o.def.hp > 1200;
const mine = (o) => !o.dead && o.swept === 'abuse';
const sound = (world, name, x) => world.sfx && world.sfx(name, x);

function take(world, o) {
  if (world.forget) world.forget(o);
  o.held = true;
  o.swept = 'abuse';
  o.mired = null;
  o.kx = o.ky = 0;
}
function letGo(o) {
  o.held = false;
  o.swept = null;
  o.lift = 0;
  o.roll = 0;
  o.shrink = undefined;
}
// sent flying; admin.js brings them down again
function fling(A, o, vx, vy, z, vz) {
  o.swept = 'hand';
  o.shrink = undefined;
  A.thrown.push({ u: o, vx, vy, z, vz });
}

// somewhere there are people, or else anywhere sensible
function crowd(world, near = 90) {
  const up = world.units.filter((o) => free(o));
  if (!up.length) return { x: world.w * (0.2 + Math.random() * 0.6), y: world.h * (0.4 + Math.random() * 0.35) };
  let best = up[0];
  let most = 0;
  for (let i = 0; i < 8; i++) {
    const o = up[(Math.random() * up.length) | 0];
    const n = up.filter((p) => Math.hypot(p.x - o.x, p.y - o.y) < near).length;
    if (n > most) {
      most = n;
      best = o;
    }
  }
  return { x: best.x, y: best.y };
}

// someone for a saucer to hang over, well away from where the others hang
function apart(world, others) {
  const up = world.units.filter((o) => free(o) && !huge(o));
  let best = null;
  let room = -1;
  for (let i = 0; i < 14; i++) {
    const p = up.length && i < 10 ? up[(Math.random() * up.length) | 0] : { x: world.w * (0.12 + Math.random() * 0.76), y: world.h * (0.4 + Math.random() * 0.4) };
    const d = Math.min(150, ...others.map((o) => Math.hypot(o.x - p.x, o.y - p.y))) + (up.includes(p) ? 40 : 0);
    if (d > room) {
      room = d;
      best = p;
    }
  }
  return { x: best.x, y: best.y };
}

// ================================================================ the black hole
const HOLE = 7.5; // seconds until it collapses
const core = (world) => Math.max(42, Math.min(92, Math.min(world.w, world.h) * 0.1));

export function blackHole(world, A) {
  const S = of(A);
  if (S.hole) return false;
  S.hole = { t: 0, x: world.w / 2, y: world.h * 0.52, held: [], burst: false, tick: 0 };
  sound(world, 'summon', world.w / 2);
  return true;
}

function stepHole(world, A, S, dt) {
  const h = S.hole;
  h.t += dt;
  const R = core(world);
  if (!h.burst && h.t >= HOLE) {
    // it goes off, and everything it had is flung out again
    h.burst = true;
    for (const c of h.held) {
      const o = c.o;
      if (!mine(o)) continue;
      const a = Math.random() * TAU;
      const speed = 260 + Math.random() * 300;
      fling(A, o, Math.cos(a) * speed, Math.sin(a) * speed * 0.6, 20, 120 + Math.random() * 170);
      world.hurt(o, 110, o.x, o.y, 'magic');
    }
    h.held = [];
    sound(world, 'nuke', h.x);
    if (world.onQuake) world.onQuake();
  }
  if (h.burst) {
    if (h.t > HOLE + 1.6) S.hole = null;
    return;
  }
  h.tick -= dt;
  const bite = h.tick <= 0;
  if (bite) {
    h.tick = 0.5;
    sound(world, 'whoosh', h.x);
    world.hitProps(h.x, h.y, R * 1.6, 60);
  }
  const strength = ease(h.t / 3.5);
  for (const o of [...world.units]) {
    if (o.dead) continue;
    const dx = h.x - o.x;
    const dy = h.y - o.y;
    const far = Math.hypot(dx, dy) || 1;
    if (huge(o)) {
      if (bite && far < R * 3 && !o.held) world.hurt(o, 40, o.x, o.y, 'magic');
      continue;
    }
    if (!free(o)) continue;
    if (far < R * 2.8 && h.held.length < 70) {
      take(world, o);
      h.held.push({ o, r: far, a: Math.atan2(dy / -0.55, -dx) });
    } else {
      const step = Math.min(far, (50 + 330 * strength) * dt);
      o.x += (dx / far) * step;
      o.y += (dy / far) * step;
    }
  }
  h.held = h.held.filter((c) => {
    const o = c.o;
    if (!mine(o)) return false;
    c.r = Math.max(R * 0.2, c.r - c.r * 0.42 * dt);
    c.a += (1.8 + 190 / (c.r + 34)) * dt;
    o.x = Math.max(8, Math.min(world.w - 8, h.x + Math.cos(c.a) * c.r));
    o.y = Math.max(14, Math.min(world.h - 10, h.y + Math.sin(c.a) * c.r * 0.55));
    o.lift = 6 + 16 * clamp01(1 - c.r / (R * 2.8));
    o.roll = (o.roll || 0) + 7 * dt;
    o.shrink = Math.max(0.22, Math.min(1, c.r / (R * 2.2)));
    if (bite) world.hurt(o, 11, o.x, o.y, 'magic');
    return !o.dead;
  });
}

function drawHole(ctx, world, h) {
  const R0 = core(world);
  const { x, t } = h;
  const y = h.y - FEET;
  const end = clamp01((t - (HOLE - 0.9)) / 0.9); // drawing itself in before it bursts
  if (!h.burst) {
    const grown = ease(t / 1.1);
    const R = R0 * grown * (1 - 0.82 * end * end);
    // the world dimming round it
    const dim = ctx.createRadialGradient(x, y, R0 * 1.5, x, y, Math.hypot(world.w, world.h) * 0.62);
    dim.addColorStop(0, `rgba(20, 6, 40, ${0.12 * grown})`);
    dim.addColorStop(1, `rgba(12, 4, 30, ${0.6 * grown})`);
    ctx.fillStyle = dim;
    ctx.fillRect(0, 0, world.w + 2, world.h + 2);
    glow(ctx, x, y, R0 * 4.6 * grown, '132, 66, 230', 0.55);
    // everything going in: streaks winding down to it
    for (let i = 0; i < 54; i++) {
      const p = frac(hash(i) + t * (0.34 + 0.3 * hash(i + 1)));
      const far = R0 * (1 + 6.5 * (1 - p) ** 1.5);
      const a = hash(i + 2) * TAU + p * 3.6 + t * 0.5;
      const back = a - 0.22;
      const out = far * 1.14;
      spark(ctx, x + Math.cos(back) * out, y + Math.sin(back) * out * 0.62, x + Math.cos(a) * far, y + Math.sin(a) * far * 0.62, 1.6, i % 3 ? '196, 150, 255' : '255, 200, 130', p * grown);
    }
    // the disc of fire about it, far side first
    const disc = [];
    for (let i = 0; i < 110; i++) {
      const q = hash(i + 10);
      const far = R * (1.15 + 2.1 * q);
      const a = i * 2.39996 + t * (5.2 - 3.4 * q);
      disc.push({ i, q, deep: Math.sin(a), x: x + Math.cos(a) * far, y: y + Math.sin(a) * far * 0.3 + Math.cos(a) * far * 0.07, r: R * (0.46 - 0.16 * q) + 3 });
    }
    disc.sort((a, b) => a.deep - b.deep);
    const dust = (p) => puff(ctx, p.q < 0.14 ? 'cream' : p.q < 0.3 ? 'gold' : p.q < 0.52 ? 'orange' : p.q < 0.78 ? 'violet' : 'gloom', p.i, p.x, p.y, p.r, 0.85 * grown, p.i + t * 3);
    disc.filter((p) => p.deep < 0).forEach(dust);
    // the hole itself: nothing at all, with a ring of light held round it
    glow(ctx, x, y, R * 2.1, '255, 170, 90', 0.85);
    const black = ctx.createRadialGradient(x, y, 0, x, y, R * 1.34);
    black.addColorStop(0, 'rgba(3, 0, 8, 1)');
    black.addColorStop(0.68, 'rgba(3, 0, 8, 1)');
    black.addColorStop(0.75, 'rgba(255, 238, 200, 0.95)');
    black.addColorStop(0.84, 'rgba(255, 150, 60, 0.7)');
    black.addColorStop(1, 'rgba(140, 60, 230, 0)');
    ctx.fillStyle = black;
    ctx.beginPath();
    ctx.arc(x, y, R * 1.34, 0, TAU);
    ctx.fill();
    disc.filter((p) => p.deep >= 0).forEach(dust);
    if (end > 0) {
      wave(ctx, x, y, R0 * 6 * (1 - end), '186, 140, 255', end, 0.66, 0.4);
      glow(ctx, x, y, R0 * (0.3 + end * end), '255, 255, 255', end);
    }
    return;
  }
  const e = t - HOLE;
  const big = Math.hypot(world.w, world.h);
  glow(ctx, x, y, R0 * (2 + 9 * ease(e / 0.4)), '190, 130, 255', clamp01(1 - e / 0.9));
  glow(ctx, x, y, R0 * (1 + 5 * ease(e / 0.3)), '255, 255, 255', clamp01(1 - e / 0.55));
  for (let k = 0; k < 3; k++) {
    const p = (e - k * 0.14) / 1.1;
    if (p > 0 && p < 1) wave(ctx, x, y, 20 + big * 0.7 * ease(p), k === 1 ? '255, 170, 90' : '170, 120, 255', 1 - p, 0.6, 0.3);
  }
  for (let i = 0; i < 70; i++) {
    const a = hash(i + 40) * TAU;
    const far = R0 * (1 + 11 * hash(i + 41)) * ease(e / 0.9);
    spark(ctx, x + Math.cos(a) * far * 0.82, y + Math.sin(a) * far * 0.55, x + Math.cos(a) * far, y + Math.sin(a) * far * 0.67, 2.4, i % 2 ? '255, 196, 110' : '190, 150, 255', clamp01(1 - e / 1.4));
  }
}

// ================================================================ the flying saucers
const HIGH = 165; // how far up they hang
const ARRIVE = 1.3;
const BEAM = 3.6;
const LEAVE = 1.2;

export function saucers(world, A) {
  const S = of(A);
  if (S.ufos.length) return false;
  for (let i = 0; i < 5; i++) {
    S.ufos.push({ t: -i * 0.45, i, x: 0, y: 0, fromX: world.w * (i % 2 ? 1.15 : -0.15), held: [], aimed: false, hum: 0 });
  }
  return true;
}

function stepSaucers(world, A, S, dt) {
  for (const u of S.ufos) {
    u.t += dt;
    if (u.t < 0) continue;
    if (!u.aimed) {
      u.aimed = true;
      const at = apart(world, S.ufos.filter((o) => o !== u && o.aimed));
      u.x = at.x;
      u.y = Math.max(world.h * 0.3, at.y);
      sound(world, 'magic', u.x);
    }
    if (u.t > ARRIVE && u.t < ARRIVE + BEAM) {
      u.hum -= dt;
      if (u.hum <= 0) {
        u.hum = 0.55;
        sound(world, 'magic', u.x);
      }
      for (const o of world.units) {
        if (u.held.length >= 9) break;
        if (!free(o) || huge(o) || Math.hypot(o.x - u.x, o.y - u.y) > 62) continue;
        take(world, o);
        u.held.push({ o, k: 0 });
      }
    }
    u.held = u.held.filter((c) => {
      const o = c.o;
      if (!mine(o)) return false;
      c.k += dt / 1.5;
      o.x += (u.x - o.x) * Math.min(1, dt * 2.6);
      o.y += (u.y - o.y) * Math.min(1, dt * 2.6);
      o.lift = (HIGH - 12) * clamp01(c.k) ** 1.5;
      o.roll = Math.sin(c.k * 9) * 0.5;
      o.shrink = 1 - 0.7 * clamp01(c.k);
      if (c.k < 1) return true;
      // taken aboard: gone, though the admin can still bring them back
      o.dead = true;
      world.anyDead = true;
      (world.fallen || (world.fallen = [])).push({ species: o.species, team: o.team, x: u.x, y: u.y });
      return false;
    });
  }
  S.ufos = S.ufos.filter((u) => {
    if (u.t < ARRIVE + BEAM + LEAVE) return true;
    for (const c of u.held) if (mine(c.o)) letGo(c.o);
    return false;
  });
}

// where a saucer is: swooping in, hanging, and away
function place(u) {
  const hang = [u.x + Math.sin(u.t * 2.2 + u.i) * 7, u.y + FEET - HIGH + Math.sin(u.t * 3.1 + u.i * 2) * 4];
  if (u.t < ARRIVE) {
    const q = ease(u.t / ARRIVE);
    return [u.fromX + (hang[0] - u.fromX) * q, -90 + (hang[1] + 90) * q, (1 - q) * (u.fromX < u.x ? 0.45 : -0.45), 1];
  }
  const away = clamp01((u.t - ARRIVE - BEAM) / LEAVE);
  if (away > 0) return [hang[0] + away * away * (u.i % 2 ? -520 : 520), hang[1] - away * away * 620, (u.i % 2 ? -0.5 : 0.5) * away, 1 - away * 0.5];
  return [hang[0], hang[1], Math.sin(u.t * 2) * 0.05, 1];
}

function drawSaucer(ctx, u) {
  if (u.t < 0 || !u.aimed) return;
  const [x, y, tilt, size] = place(u);
  const on = clamp01((u.t - ARRIVE + 0.25) / 0.4) * clamp01((ARRIVE + BEAM + 0.15 - u.t) / 0.35);
  // the beam down to the ground, rings of it riding up
  if (on > 0) {
    const foot = u.y + FEET;
    const g = ctx.createLinearGradient(0, y, 0, foot);
    g.addColorStop(0, `rgba(190, 255, 200, ${0.8 * on})`);
    g.addColorStop(1, `rgba(90, 240, 150, ${0.16 * on})`);
    for (const [top, low] of [[20, 66], [10, 36]]) {
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - top, y + 6);
      ctx.lineTo(x + top, y + 6);
      ctx.lineTo(u.x + low, foot);
      ctx.lineTo(u.x - low, foot);
      ctx.closePath();
      ctx.fill();
    }
    glow(ctx, u.x, foot, 76, '120, 255, 160', 0.7 * on, 0.36);
    for (let i = 0; i < 4; i++) {
      const p = frac(u.t * 0.85 + i / 4);
      wave(ctx, x + (u.x - x) * (1 - p), foot + (y - foot) * p, 62 - 42 * p, '150, 255, 180', on * Math.sin(Math.PI * p), 0.3, 0.3);
    }
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(size, size);
  glow(ctx, 0, 10, 62, '110, 255, 170', 0.65, 0.55);
  ctx.strokeStyle = '#17141a';
  ctx.lineWidth = 1.8;
  // the glass on top
  const glass = ctx.createRadialGradient(-7, -20, 2, 0, -10, 24);
  glass.addColorStop(0, '#eaffff');
  glass.addColorStop(0.55, '#7fe0ee');
  glass.addColorStop(1, '#3a8fb8');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.ellipse(0, -6, 21, 20, 0, Math.PI, TAU);
  ctx.fill();
  ctx.stroke();
  // the dish
  const hull = ctx.createLinearGradient(0, -12, 0, 14);
  hull.addColorStop(0, '#f2f4fa');
  hull.addColorStop(0.5, '#aab2c8');
  hull.addColorStop(1, '#4e5670');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.ellipse(0, 0, 52, 14, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3c4258';
  ctx.beginPath();
  ctx.ellipse(0, 8, 24, 6, 0, 0, TAU);
  ctx.fill();
  // lamps going round its rim (they travel, they do not blink)
  for (let i = 0; i < 9; i++) {
    const a = frac(i / 9 + u.t * 0.35) * TAU;
    if (Math.sin(a) < -0.15) continue;
    const lx = Math.cos(a) * 44;
    const ly = Math.sin(a) * 8 + 1;
    const rgb = i % 3 === 0 ? '255, 226, 90' : i % 3 === 1 ? '120, 255, 170' : '255, 120, 210';
    glow(ctx, lx, ly, 9, rgb, 1);
    glow(ctx, lx, ly, 3, '255, 255, 255', 1);
  }
  ctx.restore();
}

// ================================================================ the tidal wave
const SWEEP = 3.6;
const BACK = 340; // how far the water trails behind the crest

export function tsunami(world, A) {
  const S = of(A);
  if (S.sea) return false;
  S.sea = { t: 0, dir: Math.random() < 0.5 ? 1 : -1, held: [], hum: 0 };
  sound(world, 'nuke', world.w / 2);
  return true;
}

const crest = (world, s) => {
  const q = s.t / SWEEP;
  return s.dir > 0 ? -80 + q * (world.w + 200) : world.w + 80 - q * (world.w + 200);
};

function stepSea(world, A, S, dt) {
  const s = S.sea;
  s.t += dt;
  const x = crest(world, s);
  const past = s.t / SWEEP;
  if (s.t < SWEEP) {
    s.hum -= dt;
    if (s.hum <= 0) {
      s.hum = 0.3;
      sound(world, 'whoosh', x);
      world.hitProps(Math.max(0, Math.min(world.w, x)), world.h * 0.6, 60, 40);
      if (world.onQuake) world.onQuake(true);
    }
    for (const o of [...world.units]) {
      if (o.dead) continue;
      const behind = (x - o.x) * s.dir;
      if (behind < 0 || behind > 50) continue;
      if (huge(o)) {
        if (!(o.seaHit > A.clock)) {
          o.seaHit = A.clock + 2;
          world.hurt(o, 160, o.x, o.y, 'blast');
        }
        continue;
      }
      if (!free(o)) continue;
      take(world, o);
      world.hurt(o, 70, o.x, o.y, 'blast');
      s.held.push({ o, off: 4 + Math.random() * 46, phase: Math.random() * TAU, spin: 3 + Math.random() * 6 });
    }
  }
  s.held = s.held.filter((c) => {
    const o = c.o;
    if (!mine(o)) return false;
    o.x = Math.max(10, Math.min(world.w - 10, x - s.dir * c.off));
    o.lift = 16 + Math.sin(s.t * 6 + c.phase) * 11;
    o.roll = (o.roll || 0) + c.spin * s.dir * dt;
    if (past < 0.82 && s.t < SWEEP) return true;
    // thrown up on the far side
    fling(A, o, s.dir * (40 + Math.random() * 120), (Math.random() - 0.5) * 140, o.lift, 90 + Math.random() * 130);
    return false;
  });
  if (s.t > SWEEP + 1.2) S.sea = null;
}

function drawSea(ctx, world, s) {
  const x = crest(world, s);
  const d = s.dir;
  const fade = clamp01((SWEEP + 1.2 - s.t) / 1.2);
  // the body of water behind the crest
  const g = ctx.createLinearGradient(x, 0, x - d * BACK, 0);
  g.addColorStop(0, `rgba(36, 128, 214, ${0.72 * fade})`);
  g.addColorStop(0.3, `rgba(52, 160, 232, ${0.5 * fade})`);
  g.addColorStop(1, 'rgba(90, 190, 240, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(Math.min(x, x - d * BACK), 0, BACK, world.h + 2);
  // light lying in long lines on it
  for (let i = 0; i < 26; i++) {
    const back = 30 + hash(i) * (BACK - 90);
    const y = hash(i + 1) * world.h + Math.sin(s.t * 3 + i) * 7;
    spark(ctx, x - d * back, y, x - d * (back + 26 + 30 * hash(i + 2)), y + 4, 2, '224, 246, 255', (1 - back / BACK) * fade);
  }
  // the wall of it, rolling over at the front
  const n = Math.ceil(world.h / 26) + 2;
  for (const [back, tone, r, seed] of [[52, 'sea', 40, 20], [24, 'aqua', 34, 40], [0, 'foam', 25, 60]]) {
    for (let i = 0; i < n; i++) {
      const y = i * 26 - 12;
      const roll = Math.sin(s.t * 7 + i * 1.1 + seed);
      puff(ctx, tone, i + seed, x - d * (back - roll * 9) + d * Math.sin(y * 0.021 + s.t * 2.4) * 20, y + roll * 4, r + 9 * hash(i + seed), fade, i + d * s.t * 4);
    }
  }
  // spray leaping ahead of it
  for (let i = 0; i < 46; i++) {
    const p = frac(hash(i + 90) + s.t * (1.2 + hash(i + 91)));
    const y = hash(i + 92) * world.h;
    const sx = x + d * (8 + p * 74) + d * Math.sin(y * 0.021 + s.t * 2.4) * 20;
    glow(ctx, sx, y - Math.sin(Math.PI * p) * 34, 4 + 4 * hash(i + 93), '240, 252, 255', (1 - p) * fade);
  }
}

// ================================================================ gravity switched off
const FLOAT = 6.5;

export function antiGravity(world, A) {
  const S = of(A);
  if (S.float) return false;
  const f = { t: 0, held: [] };
  for (const o of world.units) {
    if (!free(o) || huge(o)) continue;
    take(world, o);
    f.held.push({ o, high: 70 + Math.random() * 190, phase: Math.random() * TAU, sx: (Math.random() - 0.5) * 24, spin: (Math.random() - 0.5) * 3, delay: Math.random() * 0.7 });
  }
  S.float = f;
  sound(world, 'magic', world.w / 2);
  return true;
}

function stepFloat(world, A, S, dt) {
  const f = S.float;
  f.t += dt;
  const down = f.t >= FLOAT;
  f.held = f.held.filter((c) => {
    const o = c.o;
    if (!mine(o)) return false;
    if (down) {
      // and it comes back on
      const high = o.lift;
      fling(A, o, c.sx, 0, high, -60);
      world.hurt(o, high * 0.55, o.x, o.y, 'blast');
      return false;
    }
    const up = ease((f.t - c.delay) / 2.2);
    o.lift = (c.high + Math.sin(f.t * 1.8 + c.phase) * 12) * up;
    o.x = Math.max(10, Math.min(world.w - 10, o.x + c.sx * dt));
    o.roll += c.spin * dt * up;
    return true;
  });
  if (down) {
    if (world.onQuake) world.onQuake();
    sound(world, 'boom', world.w / 2);
    S.float = null;
  }
}

function drawFloat(ctx, world, f) {
  const on = ease(f.t / 0.8) * clamp01((FLOAT - f.t) / 0.5);
  const sky = ctx.createLinearGradient(0, 0, 0, world.h);
  sky.addColorStop(0, `rgba(108, 70, 220, ${0.3 * on})`);
  sky.addColorStop(1, `rgba(80, 200, 255, ${0.12 * on})`);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  for (let i = 0; i < 70; i++) {
    const p = frac(hash(i) + f.t * (0.14 + 0.2 * hash(i + 1)));
    const x = hash(i + 2) * world.w + Math.sin(f.t * 1.3 + i) * 12;
    const y = world.h * (1.04 - p * 1.08);
    const see = on * Math.sin(Math.PI * p);
    glow(ctx, x, y, 5 + 6 * hash(i + 3), i % 2 ? '168, 130, 255' : '120, 224, 255', see);
    glow(ctx, x, y, 2, '255, 255, 255', see);
  }
}

// the ring under each of the floating
function drawFloatGround(ctx, f) {
  const on = ease(f.t / 0.8) * clamp01((FLOAT - f.t) / 0.5);
  for (const c of f.held) if (mine(c.o)) wave(ctx, c.o.x, c.o.y + FEET, 15 + 5 * Math.sin(f.t * 4 + c.phase), '150, 120, 255', on, 0.4, 0.45);
}

// ================================================================ fireworks
const COLOURS = ['255, 82, 108', '255, 188, 52', '92, 222, 128', '70, 176, 255', '184, 112, 255', '255, 112, 214'];
const RISE = 0.85;
const BURST = 1.7;

export function fireworks(world, A) {
  const S = of(A);
  if (S.works.length > 30) return false;
  for (let i = 0; i < 26; i++) {
    S.works.push({ t: -i * 0.24 - Math.random() * 0.2, x: world.w * (0.08 + Math.random() * 0.84), y: world.h * (0.12 + Math.random() * 0.38), rgb: COLOURS[(i + ((Math.random() * 3) | 0)) % COLOURS.length], seed: 1 + Math.random() * 100, up: false, bang: false });
  }
  return true;
}

function stepWorks(world, A, S, dt) {
  for (const f of S.works) {
    f.t += dt;
    if (f.t >= 0 && !f.up) {
      f.up = true;
      sound(world, 'whoosh', f.x);
    }
    if (f.t >= RISE && !f.bang) {
      f.bang = true;
      sound(world, 'boom', f.x);
    }
  }
  S.works = S.works.filter((f) => f.t < RISE + BURST);
}

function drawWork(ctx, world, f) {
  if (f.t < 0) return;
  if (f.t < RISE) {
    const at = (t) => world.h + 10 + (f.y - world.h - 10) * ease(t / RISE);
    spark(ctx, f.x, at(Math.max(0, f.t - 0.12)), f.x, at(f.t), 3, f.rgb, 0.9);
    glow(ctx, f.x, at(f.t), 13, '255, 246, 210', 1);
    return;
  }
  const e = f.t - RISE;
  const fade = clamp01(1 - e / BURST);
  glow(ctx, f.x, f.y, 130, f.rgb, 0.7 * clamp01(1 - e / 0.45));
  const at = (i, t) => {
    const a = (i / 44) * TAU + hash(f.seed) * 6;
    const far = (i % 3 === 0 ? 46 : 86 + 22 * hash(f.seed + i)) * ease(t / 0.75);
    return [f.x + Math.cos(a) * far, f.y + Math.sin(a) * far + 46 * t * t];
  };
  for (let i = 0; i < 44; i++) {
    const [x, y] = at(i, e);
    spark(ctx, ...at(i, Math.max(0, e - 0.1)), x + 0.1, y, 2.4, f.rgb, fade);
    glow(ctx, x, y, 6, f.rgb, fade);
    if (i % 2 === 0) glow(ctx, x, y, 2.2, '255, 255, 255', fade);
  }
}

// ================================================================ the whole show
// what happens, and when (seconds from the start)
const SCRIPT = [[0, 'fireworks'], [3, 'ufo'], [10.5, 'tsunami'], [16, 'revive'], [16.5, 'float'], [25, 'storm'], [25.4, 'tornado'], [36, 'blackhole'], [46, 'revive'], [47, 'meteors'], [57, 'nuke'], [67, 'revive'], [67.5, 'fireworks']];

export function startShow(A) {
  const S = of(A);
  if (S.show) return false;
  S.show = { t: 0, next: 0 };
  return true;
}

// ================================================================ the lot
// `act(cmd)` sets off one of the admin's events, for the show
export function stepAbuse(world, A, dt, act) {
  const S = A.abuse;
  if (!S) return;
  const show = S.show;
  if (show) {
    show.t += dt;
    while (show.next < SCRIPT.length && show.t >= SCRIPT[show.next][0]) act(SCRIPT[show.next++][1]);
    if (show.next >= SCRIPT.length) S.show = null;
  }
  if (S.hole) stepHole(world, A, S, dt);
  if (S.ufos.length) stepSaucers(world, A, S, dt);
  if (S.sea) stepSea(world, A, S, dt);
  if (S.float) stepFloat(world, A, S, dt);
  if (S.works.length) stepWorks(world, A, S, dt);
  // dusk falls while the fireworks are up, so that they show
  S.night = (S.night || 0) + ((S.works.length ? 1 : 0) - (S.night || 0)) * Math.min(1, dt * 2.2);
}

export function drawAbuseGround(ctx, world, A) {
  const S = A.abuse;
  if (!S) return;
  if (S.float) drawFloatGround(ctx, S.float);
  if (S.hole && !S.hole.burst) glow(ctx, S.hole.x, S.hole.y + FEET, core(world) * 3.4 * ease(S.hole.t), '40, 14, 70', 0.6, 0.55);
  for (const u of S.ufos) if (u.t >= 0 && u.aimed) glow(ctx, u.x, u.y + FEET, 40, '30, 30, 50', 0.35, 0.4);
}

export function drawAbuse(ctx, world, A) {
  const S = A.abuse;
  if (!S) return;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (S.sea) drawSea(ctx, world, S.sea);
  if (S.float) drawFloat(ctx, world, S.float);
  if (S.hole) drawHole(ctx, world, S.hole);
  for (const u of S.ufos) drawSaucer(ctx, u);
  if (S.night > 0.02) {
    ctx.fillStyle = `rgba(22, 16, 58, ${0.55 * S.night})`;
    ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  }
  for (const f of S.works) drawWork(ctx, world, f);
}

// called off: whoever is caught up in any of it is let go
export function calmAbuse(world, A) {
  for (const o of world.units) if (o.swept === 'abuse') letGo(o);
  A.abuse = null;
}
