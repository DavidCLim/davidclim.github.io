// Two of the admin's biggest tricks.
// SUPERNOVA: a star swells over the field, falls in on itself to a point, and blows.
// SNAP: a ring goes out, then a rainbow line crosses the field, and half of those it passes crumble to ash.
import { FEET } from './config.js?v=618';
import { TAU, clamp01, ease, frac, hash } from './toon.js?v=618';
import { puff, glow, wave } from './smoke.js?v=618';

export function forgetTricks(world) {
  world.nova = null;
  world.snapping = null;
}

// ================================================================ the supernova
const GROW = 1.7;
const FALL = 0.9;
const BOOM = GROW + FALL; // when it goes off
const AFTER = 3.2;

// `spare(u)`: who it cannot hurt
export function startSupernova(world, spare) {
  if (world.nova) return false;
  world.nova = { t: 0, gone: false, spare };
  world.sfx?.('magic', world.w / 2);
  return true;
}

const heart = (world) => [world.w / 2, world.h * 0.44];

function burst(world, N) {
  const [cx, cy] = heart(world);
  const near = Math.min(world.w, world.h) * 0.35;
  for (const o of [...world.units]) {
    if (o.dead || o.buried || N.spare(o)) continue;
    const dx = o.x - cx;
    const dy = o.y - cy;
    const far = Math.hypot(dx, dy) || 1;
    world.trip?.(o, (dx / far) * 210, (dy / far) * 140);
    world.hurt(o, far < near ? 750 : 450, o.x, o.y, 'blast');
  }
  world.hitProps(cx, cy, Math.hypot(world.w, world.h), 500);
  world.onQuake?.();
  world.sfx?.('boom', cx);
  world.sfx?.('boom', world.w * 0.3);
}

export function stepSupernova(world, dt) {
  const N = world.nova;
  N.t += dt;
  if (!N.gone && N.t >= BOOM) {
    N.gone = true;
    burst(world, N);
  }
  if (N.t >= BOOM + AFTER) world.nova = null;
}

export function endSupernova(world) {
  world.nova = null;
}

// spikes of light round a middle: every other one longer, all turning slowly
function rays(ctx, x, y, inner, outer, n, turn, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * TAU;
    const far = outer * (i % 2 ? 0.6 : 1);
    const half = 0.09;
    ctx.moveTo(x + Math.cos(a - half) * inner, y + Math.sin(a - half) * inner);
    ctx.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far);
    ctx.lineTo(x + Math.cos(a + half) * inner, y + Math.sin(a + half) * inner);
    ctx.closePath();
  }
  ctx.fill();
}

// the star itself: white hot in the middle, through yellow to a soft orange rim
function ball(ctx, x, y, r, hot) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.45, hot ? '#eef8ff' : '#fff3b0');
  g.addColorStop(0.78, hot ? '#8fd4ff' : '#ffb02e');
  g.addColorStop(0.94, hot ? '#4a86ff' : '#ff6a1c');
  g.addColorStop(1, 'rgba(255, 90, 30, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

export function drawSupernova(ctx, world) {
  const N = world.nova;
  const t = N.t;
  const [cx, cy] = heart(world);
  const big = Math.hypot(world.w, world.h);
  const R = Math.min(world.w, world.h) * 0.15;
  const since = t - BOOM;
  ctx.save();
  // night falls so that it can shine
  const night = clamp01(t / 0.7) * (1 - clamp01((since - 2.1) / 1.1));
  ctx.fillStyle = `rgba(10, 4, 34, ${0.74 * night})`;
  ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  if (since < 0) {
    const q = clamp01((t - GROW) / FALL); // how far it has fallen in
    const swell = R * ease(t / GROW) * (1 + 0.05 * Math.sin(t * 9));
    const r = swell * (1 - q * q * 0.94) + 2;
    const hot = q > 0.45;
    glow(ctx, cx, cy, r * 3.6 + 40 * q, hot ? '90, 160, 255' : '255, 130, 40', 0.8);
    glow(ctx, cx, cy, r * 2.1 + 20 * q, hot ? '190, 230, 255' : '255, 208, 82', 0.9);
    rays(ctx, cx, cy, r * 0.8, r * 2.5 + 50 * q, 14, t * 0.5, hot ? 'rgba(200, 235, 255, 0.6)' : 'rgba(255, 214, 110, 0.55)');
    ball(ctx, cx, cy, r * 1.15, hot);
    // light drawn in out of the dark as it falls
    if (q > 0) {
      ctx.lineCap = 'round';
      for (let i = 0; i < 36; i++) {
        const p = frac(t * 1.8 + hash(i));
        const a = hash(i + 40) * TAU;
        const far = (1 - p) * big * 0.42 + r;
        ctx.strokeStyle = `rgba(200, 232, 255, ${p * q})`;
        ctx.lineWidth = 1 + 2.4 * p;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * far, cy + Math.sin(a) * far);
        ctx.lineTo(cx + Math.cos(a) * (far + 14 + 40 * p), cy + Math.sin(a) * (far + 14 + 40 * p));
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }
  // what is left of it: three arms of coloured gas winding out, lit from the middle
  const open = ease(since / AFTER);
  const fade = 1 - clamp01((since - 1.3) / (AFTER - 1.3));
  const arms = [['violet', '176, 110, 255'], ['aqua', '60, 200, 255'], ['orange', '255, 150, 50']];
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 48; i++) {
    const [tone, rgb] = arms[i % 3];
    const k = Math.floor(i / 3) / 16; // how far out along its arm
    const a = (i % 3) * (TAU / 3) + k * 3.4 + since * 0.9;
    const far = (0.08 + k) * big * 0.3 * open;
    const x = cx + Math.cos(a) * far;
    const y = cy + Math.sin(a) * far * 0.8;
    const r = (13 + 30 * k) * (0.4 + open);
    glow(ctx, x, y, r * 1.5, rgb, 0.42 * fade * clamp01(since * 3));
    puff(ctx, tone, i, x, y, r * 0.8, 0.26 * fade * clamp01(since * 3), a);
  }
  // three shockwaves, one behind the other, each with a crisp edge
  for (const [late, rgb, thick] of [[0, '255, 190, 60', 0.34], [0.16, '190, 110, 255', 0.26], [0.34, '70, 190, 255', 0.22]]) {
    const p = clamp01((since - late) / 1.3);
    if (p <= 0 || p >= 1) continue;
    const r = 20 + big * 0.68 * ease(p);
    wave(ctx, cx, cy, r, rgb, 1 - p, 0.8, thick);
    ctx.strokeStyle = `rgba(${rgb}, ${1 - p})`;
    ctx.lineWidth = 9 * (1 - p) + 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r * 0.8, 0, 0, TAU);
    ctx.stroke();
  }
  const out = clamp01(since / 1.1);
  if (out < 1) {
    rays(ctx, cx, cy, 10, 40 + big * 0.55 * ease(out), 22, 0.2, `rgba(255, 244, 205, ${0.75 * (1 - out)})`);
    glow(ctx, cx, cy, R * (2 + 4 * ease(out)), '255, 220, 140', 1 - out);
  }
  // sparks of every colour flung the length of the field
  const sparks = ['#ffffff', '#ffd23c', '#ff7a3c', '#c58bff', '#66d6ff'];
  ctx.lineCap = 'round';
  for (let i = 0; i < 110; i++) {
    const life = 1.1 + 1.6 * hash(i + 300);
    const p = since / life;
    if (p >= 1) continue;
    const a = hash(i + 100) * TAU;
    const reach = big * (0.16 + 0.42 * hash(i + 200));
    const d = reach * ease(p);
    const tail = Math.max(0, d - 26 * (1 - p));
    ctx.strokeStyle = sparks[i % 5];
    ctx.globalAlpha = 1 - p * p;
    ctx.lineWidth = 3.4 * (1 - p) + 0.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * tail, cy + Math.sin(a) * tail * 0.85);
    ctx.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.85);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // the small white star it leaves behind, turning
  glow(ctx, cx, cy, R * 1.3, '170, 220, 255', fade);
  rays(ctx, cx, cy, 3, R * 1.1 * fade, 8, since * 1.6, `rgba(225, 242, 255, ${0.9 * fade})`);
  glow(ctx, cx, cy, R * 0.35, '255, 255, 255', fade);
  ctx.globalCompositeOperation = 'source-over';
  if (since < 0.7) {
    ctx.fillStyle = `rgba(255, 255, 255, ${1 - since / 0.7})`;
    ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  }
  ctx.restore();
}

// ================================================================ the snap
// Those it takes come apart where they stand: the edge of them breaks up into grey ash, eating across the body, and the
// grit and the dust of it drift up and away.
const CRUMBLE = 1.25; // seconds from the first flake to nothing left
const RING = 1.1; // how long the ring takes to go out
const WAIT = 0.9; // then the line sets off
const SWEEP = 1.6; // and takes this long to cross
// the six colours of the line and of the sparks off the ring, not in a rainbow's order
const SIX = ['38, 130, 255', '164, 68, 240', '245, 52, 56', '255, 222, 40', '255, 138, 22', '48, 208, 82'];
const ASH = ['#38373b', '#57555a', '#7b797c', '#a19e9d', '#c3bfbb'];

// `spare(u)`: who it cannot touch
export function startSnap(world, spare) {
  if (world.snapping) return false;
  const sides = new Map();
  for (const u of world.units) {
    if (u.dead || u.def.double || u.isSafe || u.isLamp || u.buried || spare(u)) continue;
    const key = world.mode === 'team' ? u.team : 'all';
    if (!sides.has(key)) sides.set(key, []);
    sides.get(key).push(u);
  }
  const doomed = [];
  for (const those of sides.values()) {
    // (half of each team, picked out of the hat)
    for (let i = those.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [those[i], those[j]] = [those[j], those[i]];
    }
    for (const u of those.slice(0, Math.ceil(those.length / 2))) {
      world.forget?.(u);
      u.held = true;
      u.swept = 'snap';
      u.moving = false;
      u.kx = u.ky = 0;
      doomed.push({ u, at: WAIT + SWEEP * clamp01(u.x / world.w) + Math.random() * 0.12, p: 0, owed: 0 }); // (as the line reaches them)
    }
  }
  if (!doomed.length) return false;
  world.snapping = { t: 0, doomed, flakes: [], each: Math.max(110, Math.min(420, Math.round(12000 / doomed.length))) };
  world.sfx?.('magic', world.w / 2);
  return true;
}

// how far a unit reaches either side of its middle, weapon and all
const halfOf = (u) => (u.def.radius * 2.4 + 12) * (u.big || 1);

// what is left of one that is going: everything to the near side of a ragged edge (main.js draws it through this)
export function ashClip(ctx, dpr, u) {
  const half = halfOf(u);
  const edge = u.x + half - u.crumble * half * 2;
  const top = u.y - half * 2.2;
  const bottom = u.y + half;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.beginPath();
  ctx.moveTo(u.x - half * 3, top);
  for (let y = top, i = 0; y <= bottom; y += 2.6, i++) ctx.lineTo(edge + (hash(u.id * 17 + i) - 0.5) * half * 0.5, y);
  ctx.lineTo(u.x - half * 3, bottom);
  ctx.closePath();
  ctx.clip();
}

function shed(P, u, from, to, n) {
  const half = halfOf(u);
  const body = u.def.radius * 1.5 * (u.big || 1);
  for (let i = 0; i < n; i++) {
    const at = from + (to - from) * Math.random();
    // (off the edge as it is now, but never from thin air past the body)
    const x = Math.max(u.x - body, Math.min(u.x + body, u.x + half - at * half * 2)) + Math.random() * 4;
    const loose = Math.random() < 0.12;
    const soft = Math.random() < 0.07; // (a breath of dust among the grit)
    P.flakes.push({
      x, y: u.y + FEET * u.def.radius * 0.1 - Math.random() * body * 1.7 + body * 0.55,
      vx: 8 + Math.random() * 36 + (loose ? 30 : 0), vy: -4 - Math.random() * 26 - (loose ? 18 : 0),
      size: soft ? 4 + Math.random() * 5 : 0.45 + Math.random() * (Math.random() < 0.06 ? 1.6 : 0.85), turn: Math.random() * TAU, spin: (Math.random() - 0.5) * 7,
      c: (Math.random() * ASH.length) | 0, soft, life: 1.3 + Math.random() * 1.2, age: 0, seed: Math.random() * TAU,
    });
  }
}

export function stepSnap(world, dt) {
  const P = world.snapping;
  P.t += dt;
  for (const d of P.doomed) {
    const u = d.u;
    if (u.dead || P.t < d.at) continue;
    const was = d.p;
    d.p = Math.min(1, (P.t - d.at) / CRUMBLE);
    u.crumble = d.p;
    d.owed += (d.p - was) * P.each * Math.max(1, Math.min(3, u.def.radius / 6));
    const n = Math.floor(d.owed);
    d.owed -= n;
    shed(P, u, was, d.p, n);
    if (d.p < 1) continue;
    u.dead = true;
    u.crumble = 0;
    world.anyDead = true;
    // (Revive can still bring them back)
    if (!u.def.becomes && u.species !== 'deckhand' && u.species !== 'magicdouble') {
      (world.fallen || (world.fallen = [])).push({ id: u.id, species: u.species, team: u.team, x: u.x, y: u.y });
    }
    if (Math.random() < 0.2) world.sfx?.('whoosh', u.x);
  }
  P.doomed = P.doomed.filter((d) => !d.u.dead);
  for (const f of P.flakes) f.age += dt;
  P.flakes = P.flakes.filter((f) => f.age < f.life);
  if (!P.doomed.length && !P.flakes.length && P.t > WAIT + SWEEP * 1.4) world.snapping = null;
}

export function endSnap(world) {
  for (const { u } of world.snapping?.doomed || []) {
    u.held = false;
    u.swept = null;
    u.crumble = 0;
  }
  world.snapping = null;
}

export function drawSnap(ctx, world) {
  const P = world.snapping;
  ctx.save();
  // the colour drains out of the day while it happens
  const see = clamp01(P.t / 0.2) * (1 - clamp01((P.t - WAIT - SWEEP - 0.5) / 0.9));
  ctx.fillStyle = `rgba(26, 18, 52, ${0.36 * see})`;
  ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  drawLine(ctx, world, (P.t - WAIT) / SWEEP);
  // the grit, all of one grey filled at once, and the soft dust hanging among it
  const paths = ASH.map(() => []);
  for (const f of P.flakes) {
    const a = f.age;
    const fade = 1 - clamp01((a / f.life - 0.55) / 0.45);
    const x = f.x + f.vx * a * (0.5 + a * 0.55) + Math.sin(a * 3.4 + f.seed) * 6 * a;
    const y = f.y + f.vy * a * (0.7 + a * 0.3) + Math.cos(a * 2.6 + f.seed) * 4 * a;
    if (f.soft) glow(ctx, x, y, f.size * (1 + a * 1.2), '112, 108, 110', 0.42 * fade * clamp01(a * 6));
    else paths[f.c].push([x, y, f.size * fade, f.turn + f.spin * a]);
  }
  paths.forEach((list, i) => {
    ctx.fillStyle = ASH[i];
    ctx.beginPath();
    for (const [x, y, s, t] of list) {
      const c = Math.cos(t) * s;
      const d = Math.sin(t) * s;
      // (a crumb, as near round as not)
      ctx.moveTo(x + c, y + d);
      ctx.lineTo(x - d, y + c);
      ctx.lineTo(x - c, y - d);
      ctx.lineTo(x + d * 0.7, y - c * 0.7);
      ctx.closePath();
    }
    ctx.fill();
  });
  // the snap itself: a white flash, and the ring going out from it
  if (P.t < 0.25) {
    ctx.fillStyle = `rgba(255, 252, 244, ${0.75 * (1 - P.t / 0.25)})`;
    ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  }
  if (P.t < RING) drawRing(ctx, world, P.t / RING);
  ctx.restore();
}

// a ring of gold with a white-hot edge, a violet one chasing it, and splinters of all six colours thrown off its front
function drawRing(ctx, world, p) {
  const cx = world.w / 2;
  const cy = world.h * 0.5;
  const r = 24 + Math.hypot(world.w, world.h) * 0.6 * ease(p);
  const left = 1 - p;
  const hoop = (radius, colour, width) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.stroke();
  };
  glow(ctx, cx, cy, 70 + 150 * p, '255, 208, 96', clamp01(1 - p * 2.2));
  wave(ctx, cx, cy, r, '255, 176, 40', left, 1, 0.42);
  hoop(r, `rgba(255, 164, 24, ${Math.min(1, left * 1.8)})`, 20 * left + 3);
  hoop(r, `rgba(255, 255, 255, ${Math.min(1, left * 2)})`, 7 * left + 1);
  hoop(r * 0.8, `rgba(178, 96, 255, ${left * 0.9})`, 9 * left + 1);
  hoop(r * 0.8, `rgba(236, 214, 255, ${left * 0.9})`, 2.5 * left + 0.5);
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TAU + hash(i) * 0.1;
    const c = Math.cos(a);
    const d = Math.sin(a);
    const from = r + 8 + 20 * hash(i + 11) * p;
    const long = (20 + 44 * hash(i + 23)) * left;
    const half = 3.2 * left;
    ctx.fillStyle = `rgba(${SIX[i % 6]}, ${Math.min(1, left * 1.6)})`;
    ctx.beginPath();
    ctx.moveTo(cx + c * (from + long), cy + d * (from + long));
    ctx.lineTo(cx + c * from - d * half, cy + d * from + c * half);
    ctx.lineTo(cx + c * (from - 8 * left), cy + d * (from - 8 * left));
    ctx.lineTo(cx + c * from + d * half, cy + d * from - c * half);
    ctx.closePath();
    ctx.fill();
  }
}

// the line across the screen: the six colours side by side, led by a white edge, their light trailing behind
function drawLine(ctx, world, q) {
  if (q <= -0.05 || q >= 1.4) return;
  const x = q * world.w;
  const wide = 108;
  const g = ctx.createLinearGradient(x - wide, 0, x + 10, 0);
  const at = (d) => (d + wide) / (wide + 10); // (d: how far behind or ahead of the leading edge)
  g.addColorStop(0, `rgba(${SIX[5]}, 0)`);
  for (let i = 0; i < 6; i++) g.addColorStop(at(-9 - i * 15), `rgba(${SIX[i]}, ${0.95 - i * 0.07})`);
  g.addColorStop(at(0), 'rgba(255, 255, 255, 1)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - wide, 0, wide + 10, world.h + 2);
  // a fainter light ahead of it and behind, and the bright thread down its edge
  for (const [from, to, rgb, a] of [[x, x + 46, SIX[0], 0.45], [x - wide - 70, x - wide + 14, SIX[5], 0.3]]) {
    const h = ctx.createLinearGradient(from, 0, to, 0);
    h.addColorStop(0, `rgba(${rgb}, ${from === x ? a : 0})`);
    h.addColorStop(1, `rgba(${rgb}, ${from === x ? 0 : a})`);
    ctx.fillStyle = h;
    ctx.fillRect(from, 0, to - from, world.h + 2);
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 2.5, 0, 4, world.h + 2);
}
