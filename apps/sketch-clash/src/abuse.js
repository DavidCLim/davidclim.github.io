// The admin's wildest doings: a black hole, a sky dragon, a giant rubber duck, a tidal wave, gravity switched off,
// fireworks, and the show that runs the lot. What is going on is kept on world.admin.abuse; all of it is soft light and
// smoke, and every shape is worked out from its age.
import { FEET } from './config.js?v=592';
import { igniteTree } from './fire.js?v=592';
import { TAU, clamp01, ease, frac, hash } from './toon.js?v=592';
import { puff, glow, wave, spark } from './smoke.js?v=592';

const fresh = () => ({ hole: null, dragon: null, duck: null, jets: null, sea: null, float: null, works: [], show: null, t: 0 });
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

// ================================================================ the sky dragon
// where its head goes, as parts of the field (it turns round out of sight, off the sides, and leaves by the top)
const WAY = [[-0.95, 0.2], [-0.14, 0.3], [0.2, 0.46], [0.52, 0.27], [0.84, 0.46], [1.24, 0.3], [1.34, 0.56], [0.88, 0.58], [0.55, 0.72], [0.2, 0.5], [-0.24, 0.66], [-0.32, 0.36], [0.16, 0.22], [0.66, 0.3], [0.78, 0.62], [0.44, 0.68], [0.22, 0.44], [0.5, 0.26], [0.62, -0.1], [0.66, -0.7], [0.7, -1.4], [0.72, -2.1]];
const PACE = 0.52; // seconds from one mark to the next
const SPIT = 8.2; // it breathes until it turns for home
const AWAY = (WAY.length - 3) * PACE;
const LINE = '#2a1014';

function flight(world, t) {
  const k = Math.max(0, Math.min(WAY.length - 1.001, t / PACE + 1));
  const i = Math.floor(k);
  const u = k - i;
  const at = (j) => WAY[Math.max(0, Math.min(WAY.length - 1, j))];
  const curve = (n) => {
    const [a, b, c, d] = [at(i - 1)[n], at(i)[n], at(i + 1)[n], at(i + 2)[n]];
    return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
  };
  return [curve(0) * world.w, curve(1) * world.h];
}

// its backbone: points an even step apart, back along the way the head has come
function spine(world, t, many, step) {
  const pts = [flight(world, t)];
  let prev = pts[0];
  let need = step;
  for (let back = t - 0.012; pts.length < many && back > t - 3; back -= 0.012) {
    const p = flight(world, back);
    let d = Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    while (d >= need && pts.length < many) {
      const k = need / d;
      prev = [prev[0] + (p[0] - prev[0]) * k, prev[1] + (p[1] - prev[1]) * k];
      pts.push(prev);
      d -= need;
      need = step;
    }
    need -= d;
    prev = p;
  }
  return pts;
}

// the head's size, way of facing, and where its mouth and breath are
function pose(world, d) {
  const f = Math.max(0.62, Math.min(1.25, Math.min(world.w, world.h) / 760));
  const [x, y] = flight(world, d.t);
  const [bx, by] = flight(world, d.t - 0.05);
  const a = Math.atan2(y - by, x - bx);
  const flip = Math.cos(a) < 0 ? -1 : 1;
  const R = 36 * f;
  const mouth = [x + Math.cos(a) * R * 2.3 - Math.sin(a) * R * 0.45 * flip, y + Math.sin(a) * R * 2.3 + Math.cos(a) * R * 0.45 * flip];
  const spit = d.t < SPIT && x > -10 && x < world.w + 10 && y > 0 && y < world.h ? clamp01((SPIT - d.t) / 0.4) : 0;
  const hit = [Math.max(10, Math.min(world.w - 10, mouth[0] + flip * 135 * f)), Math.max(30, Math.min(world.h - 16, mouth[1] + 190 * f))];
  return { f, x, y, a, flip, R, mouth, hit, spit };
}

export function skyDragon(world, A) {
  const S = of(A);
  if (S.dragon) return false;
  S.dragon = { t: 0, tick: 0, roar: 0, fires: [] };
  return true;
}

function stepDragon(world, A, S, dt) {
  const d = S.dragon;
  d.t += dt;
  d.roar -= dt;
  if (d.roar <= 0 && d.t < SPIT) {
    d.roar = 3.3;
    sound(world, 'roar', world.w / 2);
    if (world.onQuake) world.onQuake(true);
  }
  for (const m of d.fires) m.age += dt;
  d.fires = d.fires.filter((m) => m.age < 2);
  if (d.t >= AWAY) {
    S.dragon = null;
    return;
  }
  d.tick -= dt;
  if (d.tick > 0) return;
  d.tick = 0.16;
  const p = pose(world, d);
  if (!p.spit) return;
  const [x, y] = p.hit;
  sound(world, 'flame', x);
  d.fires.push({ x: x + (Math.random() - 0.5) * 34 * p.f, y: y + (Math.random() - 0.5) * 16, age: 0, seed: Math.random() * 100 });
  world.hitProps(x, y, 50 * p.f, 14);
  for (const q of world.props) if (q.type === 'tree' && Math.hypot(q.x - x, q.y - y) < 60 * p.f) igniteTree(world, q, null);
  for (const o of [...world.units]) {
    if (o.dead || o.held || o.isSafe || o.isLamp || Math.hypot(o.x - x, o.y - y) > 78 * p.f + o.def.radius) continue;
    o.burn = Math.max(o.burn || 0, 3);
    world.hurt(o, 16, o.x, o.y, 'fire');
  }
}

function drawDragonGround(ctx, world, d) {
  const p = pose(world, d);
  for (let i = 0; i < 10; i += 3) {
    const [x, y] = flight(world, d.t - i * 0.05);
    glow(ctx, x, Math.min(world.h - 10, y + 190 * p.f), 60 * p.f, '40, 10, 20', 0.28, 0.35);
  }
  for (const m of d.fires) {
    const left = 1 - m.age / 2;
    glow(ctx, m.x, m.y + FEET, 46 * p.f, '255, 120, 30', 0.8 * left, 0.42);
    for (let i = 0; i < 4; i++) {
      const q = frac(m.age * 1.7 + i / 4 + m.seed);
      puff(ctx, q < 0.35 ? 'gold' : q < 0.7 ? 'orange' : 'red', i, m.x + (hash(m.seed + i) - 0.5) * 30 * p.f, m.y + FEET - 26 * q * p.f, (11 - 6 * q) * p.f * (0.4 + 0.6 * left), Math.min(1, left * 1.6), m.seed + i + q * 2);
    }
  }
}

function drawBreath(ctx, p, t) {
  const [mx, my] = p.mouth;
  const [hx, hy] = p.hit;
  glow(ctx, hx, hy, 90 * p.f, '255, 140, 30', 0.85 * p.spit, 0.55);
  glow(ctx, mx, my, 34 * p.f, '255, 235, 170', p.spit);
  const dx = hx - mx;
  const dy = hy - my;
  const long = Math.hypot(dx, dy) || 1;
  // oldest (furthest out) first, so the white heart of it lies on top
  const motes = [];
  for (let i = 0; i < 46; i++) motes.push({ i, q: frac(i / 46 + t * 2.1) });
  motes.sort((a, b) => b.q - a.q);
  for (const { i, q } of motes) {
    const wide = (hash(i + 3) - 0.5) * 120 * q * p.f;
    const tone = q < 0.18 ? 'cream' : q < 0.42 ? 'gold' : q < 0.72 ? 'orange' : 'red';
    puff(ctx, tone, i, mx + dx * q - (dy / long) * wide, my + dy * q + (dx / long) * wide, (8 + 36 * q) * p.f, p.spit * (q < 0.85 ? 0.95 : (1 - q) / 0.15), i + t * 5);
  }
  for (let i = 0; i < 14; i++) {
    const q = frac(hash(i + 7) + t * 1.5);
    const a = hash(i + 8) * TAU;
    const far = (20 + 60 * q) * p.f;
    spark(ctx, hx + Math.cos(a) * far * 0.6, hy + Math.sin(a) * far * 0.3 - 20 * q, hx + Math.cos(a) * far, hy + Math.sin(a) * far * 0.5 - 30 * q, 2, '255, 190, 60', p.spit * (1 - q));
  }
}

function drawHead(ctx, p, t) {
  const h = p.R;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.a);
  ctx.scale(1, p.flip);
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2.4;
  const shape = (fill, pts) => {
    ctx.beginPath();
    ctx.moveTo(pts[0] * h, pts[1] * h);
    for (let i = 2; i < pts.length; i += 4) ctx.quadraticCurveTo(pts[i] * h, pts[i + 1] * h, pts[i + 2] * h, pts[i + 3] * h);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
  };
  // a mane of flame streaming back from its head
  for (let i = 0; i < 5; i++) {
    const wag = Math.sin(t * 11 + i * 1.3) * 0.18;
    const y = -0.95 + i * 0.47;
    shape(i % 2 ? '#ffd23c' : '#ff8a1e', [-0.1, y - 0.25, -1.1, y - 0.55 + wag, -2.1 - (i % 2) * 0.35, y - 0.3 + wag * 2, -1.0, y + 0.05, -0.1, y + 0.3]);
  }
  // horns of gold
  for (const [ox, lift] of [[0.35, -0.2], [-0.15, 0]]) {
    shape('#ffd23c', [ox, -0.85, ox - 0.5, -1.75 + lift, ox - 1.55, -1.85 + lift, ox - 0.75, -1.5 + lift, ox - 0.7, -1.25 + lift, ox - 0.95, -1.05, ox - 0.55, -1.05, ox - 0.45, -0.85, ox - 0.4, -0.7]);
  }
  // the lower jaw, wide while it breathes
  const gape = 0.12 + 0.32 * p.spit;
  ctx.save();
  ctx.translate(0.3 * h, 0.35 * h);
  ctx.rotate(gape);
  shape('#b3201f', [-0.4, -0.05, 1.0, 0.0, 2.05, 0.12, 2.0, 0.5, 1.3, 0.62, 0.3, 0.8, -0.4, 0.4]);
  ctx.fillStyle = '#ffffff';
  for (const x of [1.15, 1.65]) {
    ctx.beginPath();
    ctx.moveTo(x * h, 0.1 * h);
    ctx.lineTo((x + 0.12) * h, -0.24 * h);
    ctx.lineTo((x + 0.26) * h, 0.11 * h);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  // skull and snout
  shape('#d8342c', [-0.55, -0.55, -0.2, -1.2, 0.65, -1.1, 1.05, -1.0, 1.3, -0.55, 1.75, -0.45, 2.15, -0.62, 2.75, -0.45, 2.55, 0.12, 2.45, 0.42, 1.7, 0.4, 0.8, 0.36, 0.1, 0.6, -0.6, 0.45, -0.75, -0.1]);
  ctx.fillStyle = '#ffffff';
  for (const x of [1.3, 1.8]) {
    ctx.beginPath();
    ctx.moveTo(x * h, 0.38 * h);
    ctx.lineTo((x + 0.13) * h, 0.72 * h);
    ctx.lineTo((x + 0.28) * h, 0.39 * h);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = LINE;
  ctx.beginPath();
  ctx.ellipse(2.3 * h, -0.28 * h, 0.1 * h, 0.07 * h, -0.4, 0, TAU);
  ctx.fill();
  // a bright gold eye under a heavy brow
  glow(ctx, 0.75 * h, -0.48 * h, 0.85 * h, '255, 210, 60', 0.8);
  ctx.fillStyle = '#ffe14a';
  ctx.beginPath();
  ctx.ellipse(0.75 * h, -0.45 * h, 0.34 * h, 0.3 * h, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = LINE;
  ctx.beginPath();
  ctx.ellipse(0.83 * h, -0.43 * h, 0.1 * h, 0.23 * h, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0.68 * h, -0.55 * h, 0.07 * h, 0, TAU);
  ctx.fill();
  shape('#a81c1c', [0.25, -0.78, 0.8, -1.15, 1.35, -0.6, 0.8, -0.82, 0.25, -0.78]);
  // long whiskers trailing from the snout
  for (const [y, side] of [[-0.3, -1], [0.1, 1]]) {
    const wag = Math.sin(t * 8 + side) * 0.35;
    ctx.beginPath();
    ctx.moveTo(2.35 * h, y * h);
    ctx.bezierCurveTo(2.0 * h, (y + side * 1.1) * h, 0.6 * h, (y + side * (0.9 + wag)) * h, -1.1 * h, (y + side * (1.5 - wag)) * h);
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = '#ffd23c';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
  ctx.restore();
}

function drawDragon(ctx, world, d) {
  const p = pose(world, d);
  const many = 34;
  const raw = spine(world, d.t, many, 21 * p.f);
  const side = Math.max(-1, Math.min(1, Math.cos(p.a) * 2.5)) || 1; // which side its back is, turning over smoothly
  const pts = [];
  const nor = [];
  const wide = [];
  for (let i = 0; i < raw.length; i++) {
    const a = raw[Math.max(0, i - 1)];
    const b = raw[Math.min(raw.length - 1, i + 1)];
    const long = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    const n = [(a[1] - b[1]) / long, -(a[0] - b[0]) / long];
    const sway = Math.sin(i * 0.55 - d.t * 9) * 8 * p.f * Math.min(1, i / 6);
    nor.push(n);
    pts.push([raw[i][0] + n[0] * sway, raw[i][1] + n[1] * sway]);
    wide.push(p.R * (i < 3 ? 0.82 + 0.06 * i : Math.max(0.12, 1 - 0.9 * ((i - 3) / (many - 3)) ** 1.5)));
  }
  const at = (i, k) => [pts[i][0] + nor[i][0] * wide[i] * k * side, pts[i][1] + nor[i][1] * wide[i] * k * side];
  if (p.spit) drawBreath(ctx, p, d.t);
  glow(ctx, p.x, p.y, 120 * p.f, '255, 90, 40', 0.4);
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2.4;
  const poly = (fill, list) => {
    ctx.beginPath();
    list.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
  };
  const n = pts.length;
  // the fork of flame at the end of its tail
  if (n > 2) {
    const [tx, ty] = pts[n - 1];
    const dir = Math.atan2(ty - pts[n - 3][1], tx - pts[n - 3][0]);
    for (const [turn, long, colour] of [[-0.55, 68, '#ff8a1e'], [0.55, 68, '#ff8a1e'], [0, 92, '#ffd23c']]) {
      const a = dir + turn + Math.sin(d.t * 10 + turn * 3) * 0.16;
      poly(colour, [[tx, ty], [tx + Math.cos(a - 0.4) * long * 0.5 * p.f, ty + Math.sin(a - 0.4) * long * 0.5 * p.f], [tx + Math.cos(a) * long * p.f, ty + Math.sin(a) * long * p.f], [tx + Math.cos(a + 0.4) * long * 0.5 * p.f, ty + Math.sin(a + 0.4) * long * 0.5 * p.f]]);
    }
  }
  // fins down its back
  for (let i = n - 3; i >= 2; i -= 2) {
    const peak = 1.9 + 0.25 * Math.sin(i - d.t * 8);
    const tip = at(i + 1, peak);
    poly('#ffb02a', [at(i - 1, 0.7), tip, at(i + 2, 0.7)]);
  }
  // four clawed legs, paddling as it goes
  for (const i of [21, 7]) {
    if (i >= n) continue;
    const swing = Math.sin(d.t * 7 + i) * 0.5;
    const hip = at(i, -0.6);
    const knee = [at(i, -1.9)[0] + (pts[i][0] - pts[i - 2][0]) * swing * 0.6, at(i, -1.9)[1] + (pts[i][1] - pts[i - 2][1]) * swing * 0.6];
    const paw = [knee[0] + (pts[i - 3][0] - pts[i][0]) * 0.55, knee[1] + (pts[i - 3][1] - pts[i][1]) * 0.55];
    for (const [colour, width] of [[LINE, 20 * p.f], ['#c22a26', 14 * p.f]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(hip[0], hip[1]);
      ctx.lineTo(knee[0], knee[1]);
      ctx.lineTo(paw[0], paw[1]);
      ctx.stroke();
    }
    const dir = Math.atan2(paw[1] - knee[1], paw[0] - knee[0]);
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 1.8;
    for (const turn of [-0.7, 0, 0.7]) poly('#ffe9a8', [[paw[0] + Math.cos(dir + 1.5) * 4 * p.f, paw[1] + Math.sin(dir + 1.5) * 4 * p.f], [paw[0] + Math.cos(dir + turn) * 23 * p.f, paw[1] + Math.sin(dir + turn) * 23 * p.f], [paw[0] + Math.cos(dir - 1.5) * 4 * p.f, paw[1] + Math.sin(dir - 1.5) * 4 * p.f]]);
  }
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2.6;
  const top = pts.map((q, i) => at(i, 1));
  const under = pts.map((q, i) => at(i, -1));
  poly('#d8342c', top.concat(under.slice().reverse()));
  // the gold belly, ridged
  ctx.lineWidth = 1.6;
  poly('#ffd45a', pts.map((q, i) => at(i, -0.18)).concat(under.slice().reverse()));
  ctx.beginPath();
  for (let i = 1; i < n - 2; i++) {
    const a = at(i, -0.18);
    const b = at(i, -0.96);
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
  }
  ctx.strokeStyle = 'rgba(150, 80, 10, 0.6)';
  ctx.stroke();
  // scales, and a shine along its back
  ctx.strokeStyle = 'rgba(110, 8, 14, 0.75)';
  for (let i = 2; i < n - 3; i++) {
    for (const k of i % 2 ? [0.55, 0.12] : [0.34, 0.75]) {
      const [x, y] = at(i, k);
      const back = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]);
      ctx.beginPath();
      ctx.arc(x, y, wide[i] * 0.22, back - 1.5, back + 1.5);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(255, 190, 150, 0.7)';
  ctx.lineWidth = 3 * p.f;
  ctx.beginPath();
  for (let i = 1; i < n - 6; i++) {
    const [x, y] = at(i, 0.82);
    if (i === 1) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  drawHead(ctx, p, d.t);
}

// ================================================================ the giant rubber duck
const FALL = 0.95;
const HOP = 1.1;
const HOPS = 5;
const duckSize = (world) => Math.max(0.6, Math.min(1.4, Math.min(world.w, world.h) / 600));

export function giantDuck(world, A) {
  const S = of(A);
  if (S.duck) return false;
  const to = crowd(world, 110);
  S.duck = { t: 0, leg: 0, k: 0, from: to, to, x: to.x, y: to.y, z: world.h, dir: to.x < world.w / 2 ? 1 : -1, land: -9, marks: [] };
  sound(world, 'whoosh', to.x);
  return true;
}

function squash(world, A, d) {
  const f = duckSize(world);
  const R = 112 * f;
  d.land = d.t;
  d.marks.push({ x: d.to.x, y: d.to.y, age: 0 });
  sound(world, 'slam', d.to.x);
  sound(world, 'squeak', d.to.x);
  if (world.onQuake) world.onQuake();
  world.hitProps(d.to.x, d.to.y, R, 90);
  for (const o of [...world.units]) {
    if (o.dead) continue;
    const dx = o.x - d.to.x;
    const dy = (o.y - d.to.y) / 0.6;
    const far = Math.hypot(dx, dy);
    if (far > R + o.def.radius) continue;
    if (huge(o)) {
      if (!o.held) world.hurt(o, 70, o.x, o.y, 'blast');
      continue;
    }
    if (!free(o)) continue;
    const a = far > 4 ? Math.atan2(dy, dx) : Math.random() * TAU;
    const speed = 200 + Math.random() * 220;
    take(world, o);
    fling(A, o, Math.cos(a) * speed, Math.sin(a) * speed * 0.6, 8, 130 + Math.random() * 130);
    world.hurt(o, 75, o.x, o.y, 'blast');
  }
}

function stepDuck(world, A, S, dt) {
  const d = S.duck;
  d.t += dt;
  d.k += dt;
  for (const m of d.marks) m.age += dt;
  d.marks = d.marks.filter((m) => m.age < 0.8);
  if (d.leg === 0) {
    const q = clamp01(d.k / FALL);
    d.z = world.h * 1.1 * (1 - q * q);
  } else {
    const q = clamp01(d.k / HOP);
    d.x = d.from.x + (d.to.x - d.from.x) * q;
    d.y = d.from.y + (d.to.y - d.from.y) * q;
    d.z = 4 * 165 * duckSize(world) * q * (1 - q);
  }
  if (d.k < (d.leg === 0 ? FALL : HOP)) return;
  if (d.leg > HOPS) {
    S.duck = null;
    return;
  }
  squash(world, A, d);
  d.leg++;
  d.k = -0.16; // (it sits a moment in its own squash before it springs again)
  d.from = d.to;
  if (d.leg > HOPS) d.to = { x: d.dir > 0 ? world.w + 260 : -260, y: d.y };
  else {
    const next = crowd(world, 110);
    // (with everyone gathered where it already is, it goes somewhere else)
    d.to = Math.hypot(next.x - d.from.x, next.y - d.from.y) > 70 ? next : { x: world.w * (0.18 + Math.random() * 0.64), y: world.h * (0.4 + Math.random() * 0.4) };
    d.dir = d.to.x >= d.from.x ? 1 : -1;
  }
}

function drawDuckGround(ctx, world, d) {
  const f = duckSize(world);
  const high = clamp01(d.z / (320 * f));
  glow(ctx, d.x, d.y + FEET, (135 - 60 * high) * f, '40, 24, 10', 0.55 - 0.3 * high, 0.34);
  for (const m of d.marks) {
    const q = m.age / 0.8;
    wave(ctx, m.x, m.y + FEET, (70 + 170 * ease(q)) * f, '255, 226, 130', 1 - q, 0.42, 0.3);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      const far = (60 + 110 * ease(q)) * f;
      puff(ctx, 'dust', i, m.x + Math.cos(a) * far, m.y + FEET + Math.sin(a) * far * 0.42 - 14 * q, (19 - 10 * q) * f, 0.85 * (1 - q), i + q * 2);
    }
  }
}

function drawDuck(ctx, world, d) {
  const f = duckSize(world);
  const since = d.t - d.land;
  // it squashes flat as it lands and springs back; in the air it stretches
  const flat = since < 0.7 ? Math.exp(-since * 6) * Math.cos(since * 20) * 0.3 : 0;
  const air = d.leg === 0 ? 0.08 : -0.02;
  ctx.save();
  ctx.translate(d.x, d.y + FEET - d.z);
  if (d.leg > 0 && d.z > 0) ctx.rotate(d.dir * (clamp01(d.k / HOP) - 0.5) * 0.3 * Math.min(1, d.z / (60 * f)));
  ctx.scale(d.dir * f * (1 + flat - (d.z > 40 ? air : 0)), f * (1 - flat + (d.z > 40 ? air : 0)));
  ctx.strokeStyle = '#17141a';
  ctx.lineWidth = 2.6 / f;
  const yellow = (x, y, r) => {
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.15);
    g.addColorStop(0, '#fff27a');
    g.addColorStop(0.55, '#ffd61f');
    g.addColorStop(1, '#eea000');
    return g;
  };
  // body and upturned tail
  ctx.fillStyle = yellow(0, -62, 118);
  ctx.beginPath();
  ctx.moveTo(-124, -112);
  ctx.bezierCurveTo(-92, -86, -72, -126, -18, -114);
  ctx.bezierCurveTo(40, -104, 112, -122, 116, -62);
  ctx.bezierCurveTo(118, -12, 66, 2, 0, 2);
  ctx.bezierCurveTo(-78, 2, -122, -36, -124, -112);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // wing
  ctx.fillStyle = '#f7b90a';
  ctx.beginPath();
  ctx.moveTo(-58, -74);
  ctx.quadraticCurveTo(-4, -100, 46, -72);
  ctx.quadraticCurveTo(26, -28, -34, -34);
  ctx.quadraticCurveTo(-70, -44, -92, -74);
  ctx.quadraticCurveTo(-74, -70, -58, -74);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // head
  ctx.fillStyle = yellow(50, -150, 60);
  ctx.beginPath();
  ctx.arc(50, -148, 58, 0, TAU);
  ctx.fill();
  ctx.stroke();
  // beak
  ctx.fillStyle = '#ff8a1e';
  ctx.beginPath();
  ctx.moveTo(95, -158);
  ctx.quadraticCurveTo(142, -166, 162, -138);
  ctx.quadraticCurveTo(140, -118, 94, -122);
  ctx.quadraticCurveTo(108, -138, 95, -158);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(103, -139);
  ctx.quadraticCurveTo(132, -134, 160, -139);
  ctx.stroke();
  // eye and rosy cheek
  ctx.fillStyle = '#17141a';
  ctx.beginPath();
  ctx.ellipse(70, -168, 9.5, 13, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(67, -173, 4, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 110, 110, 0.55)';
  ctx.beginPath();
  ctx.ellipse(62, -136, 13, 8, 0, 0, TAU);
  ctx.fill();
  // the shine of rubber
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  for (const [x, y, rx, ry, turn] of [[26, -184, 17, 9, -0.6], [50, -198, 5, 4, 0], [-52, -96, 26, 7, -0.12], [92, -68, 8, 17, 0.3]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, turn, 0, TAU);
    ctx.fill();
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
const COLOURS = ['255, 82, 108', '255, 188, 52', '92, 222, 128', '70, 176, 255', '184, 112, 255', '255, 112, 214', '80, 236, 230'];
const RISE = 0.85;
const BURST = 2.3;
const JETS = 8; // seconds the fountains along the ground play for
const KINDS = ['palm', 'double', 'spiral', 'heart', 'multi', 'willow', 'ring', 'star', 'crackle'];

export function fireworks(world, A) {
  const S = of(A);
  if (S.works.length > 36) return false;
  const add = (t, x, y, kind, size) => {
    const c = (Math.random() * COLOURS.length) | 0;
    const gold = kind === 'willow' || kind === 'crown';
    S.works.push({ t, x, y, kind, size, life: kind === 'crown' ? 3.4 : BURST, rgb: gold ? '255, 196, 60' : kind === 'heart' ? '255, 76, 128' : COLOURS[c], rgb2: kind === 'crown' ? '255, 82, 130' : COLOURS[(c + 3) % COLOURS.length], seed: 1 + Math.random() * 100, up: false, bang: false });
  };
  const size = Math.max(0.65, Math.min(1.2, world.w / 800));
  for (let i = 0; i < 24; i++) add(-i * 0.24 - Math.random() * 0.14, world.w * (0.12 + Math.random() * 0.76), world.h * (0.15 + Math.random() * 0.33), KINDS[i % KINDS.length], size * (0.9 + Math.random() * 0.35));
  // to finish, a barrage, and in the thick of it a great golden crown
  for (let i = 0; i < 9; i++) add(-6.2 - (i % 3) * 0.17, world.w * (0.06 + (i / 8) * 0.88), world.h * (0.14 + (i % 2) * 0.28), i % 2 ? 'palm' : 'double', size * 1.2);
  add(-7.5, world.w * 0.5, world.h * 0.32, 'crown', size * 1.65);
  S.jets = { t: 0 };
  return true;
}

function stepWorks(world, A, S, dt) {
  if (S.jets && (S.jets.t += dt) > JETS) S.jets = null;
  for (const f of S.works) {
    f.t += dt;
    if (f.t >= 0 && !f.up) {
      f.up = true;
      sound(world, 'whoosh', f.x);
    }
    if (f.t >= RISE && !f.bang) {
      f.bang = true;
      sound(world, 'boom', f.x);
      if (f.size > 1.3 && world.onQuake) world.onQuake(f.kind !== 'crown');
    }
  }
  S.works = S.works.filter((f) => f.t < RISE + f.life);
}

// fountains of sparks playing up from the ground
function drawJets(ctx, world, j) {
  const on = clamp01(j.t / 0.5) * clamp01((JETS - j.t) / 0.8);
  if (on <= 0) return;
  const base = world.h * 0.87;
  const fit = Math.max(0.6, Math.min(1.1, world.w / 800));
  ctx.lineCap = 'round';
  [0.07, 0.29, 0.71, 0.93].forEach((place, i) => {
    const x = world.w * place;
    const rgb = COLOURS[(i * 2 + Math.floor(j.t / 2)) % COLOURS.length];
    const high = world.h * 0.3 * (0.75 + 0.25 * Math.sin(j.t * 2.6 + i * 1.9)) * on;
    glow(ctx, x, base, 95 * fit * on, rgb, 0.95, 0.5);
    glow(ctx, x, base - 8, 30 * fit * on, '255, 255, 230', 1);
    const at = (k, p) => [x + (hash(k + i * 61) - 0.5) * 150 * fit * p, base - high * 1.15 * (2.5 * p - 1.8 * p * p)];
    const motes = [];
    for (let k = 0; k < 30; k++) motes.push([k, frac(k / 30 + j.t * 1.05 + hash(k) * 0.05)]);
    ctx.beginPath();
    for (const [k, p] of motes) {
      const a = at(k, Math.max(0, p - 0.07));
      const b = at(k, p);
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0] + 0.1, b[1]);
    }
    for (const [width, alpha] of [[8, 0.3], [2.8, 1]]) {
      ctx.strokeStyle = `rgba(${rgb}, ${alpha * on})`;
      ctx.lineWidth = width * fit;
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(255, 255, 255, ${on})`;
    ctx.beginPath();
    for (const [k, p] of motes) {
      const [px, py] = at(k, p);
      ctx.moveTo(px + 1.7, py);
      ctx.arc(px, py, 1.7, 0, TAU);
    }
    ctx.fill();
  });
}

// where each spark of a burst is headed, as parts of its full spread: [across, down, second colour]
function spread(f) {
  const out = [];
  const tilt = hash(f.seed + 9) * 2 - 1;
  const ball = (n, r, two, ragged = 0) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + hash(f.seed) * 6;
      const far = r * (1 - ragged * hash(f.seed + i));
      out.push([Math.cos(a) * far, Math.sin(a) * far, two]);
    }
  };
  const outline = (corners, each, two) => {
    for (let k = 0; k + 1 < corners.length; k++) {
      const p = corners[k];
      const q = corners[k + 1];
      for (let j = 0; j < each; j++) out.push([p[0] + (q[0] - p[0]) * (j / each), p[1] + (q[1] - p[1]) * (j / each), two]);
    }
  };
  if (f.kind === 'double') {
    ball(48, 1, false, 0.12);
    ball(30, 0.55, true);
  } else if (f.kind === 'ring') {
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * TAU;
      const x = Math.cos(a) * 1.15;
      const y = Math.sin(a) * 0.34;
      out.push([x * Math.cos(tilt * 0.6) - y * Math.sin(tilt * 0.6), x * Math.sin(tilt * 0.6) + y * Math.cos(tilt * 0.6), false]);
    }
    ball(26, 0.4, true, 0.4);
  } else if (f.kind === 'heart') {
    for (const [r, two] of [[1, false], [0.55, true]]) {
      for (let i = 0; i < 46; i++) {
        const a = (i / 46) * TAU;
        out.push([(r * 16 * Math.sin(a) ** 3) / 16, (-r * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))) / 16, two]);
      }
    }
  } else if (f.kind === 'star') {
    const tips = [];
    for (let k = 0; k <= 10; k++) {
      const a = -Math.PI / 2 + (k / 10) * TAU;
      const r = k % 2 ? 0.48 : 1.15;
      tips.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    outline(tips, 6, false);
    ball(18, 0.25, true);
  } else if (f.kind === 'palm') {
    // thick arms, like the fronds of a palm
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * TAU + hash(f.seed) * 6;
      for (const [r, off, two] of [[1.18, 0, true], [1.02, 0.05, false], [1.02, -0.05, false], [0.82, 0, false]]) out.push([Math.cos(a + off) * r, Math.sin(a + off) * r, two]);
    }
  } else if (f.kind === 'spiral') {
    for (let k = 0; k < 4; k++) for (let j = 1; j <= 15; j++) {
      const r = (j / 15) * 1.2;
      const a = (k / 4) * TAU + r * 2.5;
      out.push([Math.cos(a) * r, Math.sin(a) * r, k % 2 === 1]);
    }
  } else if (f.kind === 'crown') {
    outline([[-0.95, 0.55], [-1.1, -0.55], [-0.52, -0.05], [0, -0.9], [0.52, -0.05], [1.1, -0.55], [0.95, 0.55], [-0.95, 0.55]], 11, false);
    outline([[-0.93, 0.34], [0.93, 0.34]], 20, false);
    for (const [jx, jy] of [[-1.1, -0.68], [0, -1.05], [1.1, -0.68], [-0.45, 0.14], [0, 0.14], [0.45, 0.14]]) for (let i = 0; i < 7; i++) out.push([jx + Math.cos((i / 7) * TAU) * 0.07, jy + Math.sin((i / 7) * TAU) * 0.07, true]);
  } else if (f.kind === 'multi') ball(9, 0.85, false);
  else if (f.kind === 'willow') ball(56, 1.1, false, 0.45);
  else ball(36, 0.95, false, 0.3);
  return out;
}

function drawWork(ctx, world, f) {
  if (f.t < 0) return;
  if (f.t < RISE) {
    const at = (t) => [f.x + Math.sin(t * 19 + f.seed) * 4 * (1 - t / RISE), world.h + 10 + (f.y - world.h - 10) * ease(t / RISE)];
    for (let i = 3; i >= 1; i--) spark(ctx, ...at(Math.max(0, f.t - i * 0.06)), ...at(Math.max(0, f.t - (i - 1) * 0.06)), 5 - i, f.rgb, 1 - i * 0.22);
    // two motes winding up about it
    for (let k = 0; k < 14; k++) {
      const back = f.t - k * 0.018;
      if (back < 0) break;
      const [px, py] = at(back);
      const swing = Math.sin(back * 26) * (5 + k * 0.7);
      for (const side of [-1, 1]) glow(ctx, px + swing * side, py + 6, 6 * (1 - k / 16), side > 0 ? f.rgb : f.rgb2, 1 - k / 15);
    }
    const [x, y] = at(f.t);
    glow(ctx, x, y, 22, '255, 230, 170', 1);
    glow(ctx, x, y, 6, '255, 255, 255', 1);
    return;
  }
  const e = f.t - RISE;
  const R = 132 * f.size;
  const fade = clamp01((f.life - e) / 0.85);
  const flash = clamp01(1 - e / 0.45);
  // the sky and the field lit by it
  if (flash > 0) {
    glow(ctx, f.x, f.y, R * 1.8, f.rgb, 0.85 * flash);
    glow(ctx, f.x, f.y, R * 0.6, '255, 255, 255', flash);
    glow(ctx, f.x, world.h, world.w * 0.55, f.rgb, 0.36 * flash, 0.4);
    wave(ctx, f.x, f.y, R * (0.2 + 1.2 * ease(e / 0.45)), f.rgb, flash, 1, 0.2);
  }
  const willow = f.kind === 'willow';
  const crown = f.kind === 'crown';
  const palm = f.kind === 'palm';
  const turn = f.kind === 'spiral' ? 1.5 : 0;
  const drop = willow ? 54 : crown ? 4 : palm ? 26 : 17;
  const lag = willow ? 0.48 : crown ? 0.07 : palm ? 0.36 : 0.22;
  const fat = palm ? 1.5 : 1;
  const at = (v, t) => {
    const out = 1 - Math.exp(-3.4 * t);
    const c = Math.cos(turn * t);
    const s = Math.sin(turn * t);
    return [f.x + (v[0] * c - v[1] * s) * R * out, f.y + (v[0] * s + v[1] * c) * R * out + drop * t * t];
  };
  if (crown) glow(ctx, f.x, f.y, R * 1.35, '255, 180, 40', 0.45 * fade * ease(e / 0.6), 0.8);
  const sparks = spread(f);
  // (all the tails of one colour go down in a single stroke: there are hundreds of them)
  ctx.lineCap = 'round';
  for (const two of [false, true]) {
    const mine = sparks.filter((v) => !!v[2] === two);
    if (!mine.length) continue;
    const rgb = two ? f.rgb2 : f.rgb;
    const pts = mine.map((v) => [at(v, Math.max(0, e - lag)), at(v, Math.max(0, e - lag / 2)), at(v, e)]);
    for (const [from, width, alpha] of [[0, 1.8 * fat, 0.55], [1, 9 * fat, 0.3], [1, 3 * fat, 1]]) {
      ctx.beginPath();
      for (const p of pts) {
        ctx.moveTo(p[from][0], p[from][1]);
        ctx.lineTo(p[from + 1][0] + 0.1, p[from + 1][1]);
      }
      ctx.strokeStyle = `rgba(${rgb}, ${alpha * fade})`;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    for (const p of pts) glow(ctx, p[2][0], p[2][1], willow ? 6 : crown ? 12 : 10, rgb, fade);
    ctx.fillStyle = `rgba(255, 255, 255, ${fade})`;
    ctx.beginPath();
    for (const p of pts) {
      ctx.moveTo(p[2][0] + 1.7, p[2][1]);
      ctx.arc(p[2][0], p[2][1], 1.7, 0, TAU);
    }
    ctx.fill();
  }
  // glitter left hanging, each grain brightening and dimming at its own slow pace
  const after = clamp01((e - 0.8) / 0.4) * fade;
  if (after > 0) {
    for (let i = 0; i < 22; i++) {
      const a = hash(f.seed + i) * TAU;
      const far = R * 0.95 * Math.sqrt(hash(f.seed + i + 30));
      const see = Math.max(0, Math.sin(e * 6 + hash(f.seed + i + 60) * TAU)) * after;
      const x = f.x + Math.cos(a) * far;
      const y = f.y + Math.sin(a) * far * 0.85 + e * 22;
      glow(ctx, x, y, 8 * see, i % 2 ? '255, 244, 190' : f.rgb2, see);
    }
  }
  // each arm of a many-headed one bursts again at its tip
  if (f.kind === 'multi' && e > 0.45 && e < 1.55) {
    const k = e - 0.45;
    const far = 46 * f.size * (1 - Math.exp(-5 * k));
    const see = clamp01((1.1 - k) / 0.6);
    for (const two of [false, true]) {
      const rgb = two ? f.rgb2 : f.rgb;
      ctx.beginPath();
      for (let i = two ? 1 : 0; i < sparks.length; i += 2) {
        const [cx, cy] = at(sparks[i], 0.45);
        glow(ctx, cx, cy, 34, rgb, see * see);
        for (let j = 0; j < 12; j++) {
          const a = (j / 12) * TAU + i;
          ctx.moveTo(cx + Math.cos(a) * far * 0.55, cy + Math.sin(a) * far * 0.55 + 14 * k * k);
          ctx.lineTo(cx + Math.cos(a) * far, cy + Math.sin(a) * far + 24 * k * k);
        }
      }
      for (const [width, alpha] of [[8, 0.3], [2.6, 1]]) {
        ctx.strokeStyle = `rgba(${rgb}, ${alpha * see})`;
        ctx.lineWidth = width;
        ctx.stroke();
      }
    }
  }
  // some go off a second time
  const later = e - 0.7;
  if (f.kind !== 'crackle' || later <= 0 || later >= 0.8) return;
  for (let i = 0; i < sparks.length; i += 3) {
    const [cx, cy] = at(sparks[i], 0.7);
    const see = 1 - later / 0.8;
    glow(ctx, cx, cy, 24, f.rgb2, see * see);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * TAU + i;
      const far = 26 * ease(later / 0.5);
      spark(ctx, cx + Math.cos(a) * far * 0.4, cy + Math.sin(a) * far * 0.4, cx + Math.cos(a) * far, cy + Math.sin(a) * far + 20 * later * later, 1.8, k % 2 ? '255, 255, 220' : f.rgb2, see);
    }
  }
}

// ================================================================ the whole show
// what happens, and when (seconds from the start)
const SCRIPT = [[0, 'fireworks'], [3, 'dragon'], [10.5, 'tsunami'], [16, 'revive'], [16.5, 'float'], [25, 'storm'], [25.4, 'tornado'], [36, 'blackhole'], [46, 'revive'], [46.5, 'duck'], [54, 'meteors'], [64, 'nuke'], [74, 'revive'], [74.5, 'fireworks']];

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
  if (S.dragon) stepDragon(world, A, S, dt);
  if (S.duck) stepDuck(world, A, S, dt);
  if (S.sea) stepSea(world, A, S, dt);
  if (S.float) stepFloat(world, A, S, dt);
  if (S.works.length || S.jets) stepWorks(world, A, S, dt);
  // dusk falls while the fireworks are up, so that they show
  S.night = (S.night || 0) + ((S.works.length ? 1 : 0) - (S.night || 0)) * Math.min(1, dt * 2.2);
}

export function drawAbuseGround(ctx, world, A) {
  const S = A.abuse;
  if (!S) return;
  if (S.float) drawFloatGround(ctx, S.float);
  if (S.hole && !S.hole.burst) glow(ctx, S.hole.x, S.hole.y + FEET, core(world) * 3.4 * ease(S.hole.t), '40, 14, 70', 0.6, 0.55);
  if (S.duck) drawDuckGround(ctx, world, S.duck);
  if (S.dragon) drawDragonGround(ctx, world, S.dragon);
}

export function drawAbuse(ctx, world, A) {
  const S = A.abuse;
  if (!S) return;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (S.sea) drawSea(ctx, world, S.sea);
  if (S.float) drawFloat(ctx, world, S.float);
  if (S.hole) drawHole(ctx, world, S.hole);
  if (S.night > 0.02) {
    ctx.fillStyle = `rgba(22, 16, 58, ${0.72 * S.night})`;
    ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  }
  if (S.jets) drawJets(ctx, world, S.jets);
  for (const f of S.works) drawWork(ctx, world, f);
  if (S.duck) drawDuck(ctx, world, S.duck);
  if (S.dragon) drawDragon(ctx, world, S.dragon);
}

// called off: whoever is caught up in any of it is let go
export function calmAbuse(world, A) {
  for (const o of world.units) if (o.swept === 'abuse') letGo(o);
  A.abuse = null;
}
