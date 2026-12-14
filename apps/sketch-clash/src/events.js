// The look of the admin's other doings: the wind tornado (and what it does), the thunderstorm, and the flourishes for
// arrivals, the boss, the fallen getting up, healing, striking down and the powers. All soft light and billowing smoke.
import { FEET } from './config.js?v=576';
import { TAU, clamp01, ease, frac, hash, star, rock } from './toon.js?v=576';
import { puff, glow, wave, spark } from './smoke.js?v=576';

export const fxAt = (A, kind, x, y, more = {}) => {
  A.fx.push({ kind, x, y, age: 0, seed: 1 + Math.random() * 100, ...more });
  if (A.fx.length > 220) A.fx.shift();
};
const LASTS = { poof: 0.8, revive: 1.5, boss: 2.6, heal: 1.2, doom: 1.3, scorch: 3.5 };

// ================================================================ the wind tornado
const TALL = (world) => Math.min(world.h * 0.6, 270);
// half its width at height q (0 at the foot, 1 at the top)
const girth = (q) => 11 + 16 * q + 60 * q ** 2.3;

export function spinUp(world, A) {
  const left = Math.random() < 0.5;
  A.twisters.push({ x: left ? 40 : world.w - 40, y: world.h * (0.5 + Math.random() * 0.2), vx: left ? 60 : -60, vy: 0, age: 0, life: 11, held: [], think: 0, aim: null, hum: 0, scour: 0 });
}

const loose = (o) => !o.dead && !o.buried && !o.lamped && o.popT == null && !o.soapShield && !(o.perch && o.perch.state !== 'walk');
const tooBig = (o) => o.boss || o.def.noKnock || o.def.hp > 1200;

// throws one out of it, to fall where the throwing takes them
function hurl(world, A, w, h) {
  const o = h.o;
  o.swept = 'hand';
  o.windProof = A.clock + 2.2;
  const a = h.a + Math.PI / 2;
  const speed = 190 + Math.random() * 170;
  A.thrown.push({ u: o, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed * 0.6, z: o.lift || 20, vz: 40 + Math.random() * 130 });
}

export function stepTwisters(world, A, dt) {
  for (const w of A.twisters) {
    w.age += dt;
    const ending = w.age >= w.life;
    w.think -= dt;
    if (w.think <= 0) {
      // off to where they are thickest
      w.think = 0.5;
      let best = 0;
      w.aim = { x: world.w / 2, y: world.h * 0.6 };
      const up = world.units.filter((o) => loose(o) && !o.held);
      for (let i = 0; i < up.length; i += Math.max(1, Math.floor(up.length / 24))) {
        const near = up.filter((o) => Math.hypot(o.x - up[i].x, o.y - up[i].y) < 80).length;
        if (near > best) {
          best = near;
          w.aim = { x: up[i].x, y: up[i].y };
        }
      }
    }
    const dx = w.aim.x - w.x;
    const dy = w.aim.y - w.y;
    const d = Math.hypot(dx, dy) || 1;
    const speed = d < 20 ? 25 : 85;
    w.vx += ((dx / d) * speed - w.vx) * Math.min(1, dt * 1.4);
    w.vy += ((dy / d) * speed - w.vy) * Math.min(1, dt * 1.4);
    w.x = Math.max(30, Math.min(world.w - 30, w.x + w.vx * dt));
    w.y = Math.max(world.h * 0.3, Math.min(world.h - 30, w.y + w.vy * dt));

    if (!ending && w.age > 0.4) {
      for (const o of world.units) {
        if (!loose(o) || o.held) continue;
        const ox = w.x - o.x;
        const oy = w.y - o.y;
        const far = Math.hypot(ox, oy);
        if (far > 190) continue;
        if (tooBig(o)) {
          if (far < 60 + o.def.radius && !(o.windHit > A.clock)) {
            o.windHit = A.clock + 0.5;
            world.hurt(o, 34, o.x, o.y, 'magic');
          }
          continue;
        }
        if (far < 46 + o.def.radius && w.held.length < 34 && !(o.windProof > A.clock)) {
          if (world.forget) world.forget(o);
          o.held = true;
          o.swept = w;
          o.mired = null;
          o.kx = o.ky = 0;
          const slot = w.held.length;
          w.held.push({ o, t: 0, tick: 0.5, a: Math.atan2(o.y - w.y, o.x - w.x), r: far, slot, up: 1.7 + (slot % 5) * 0.35 });
        } else if (far > 4) {
          // drawn in from further off
          const step = Math.min(far, 135 * (1.1 - far / 200) * dt);
          o.x += (ox / far) * step;
          o.y += (oy / far) * step;
        }
      }
    }

    w.held = w.held.filter((h) => {
      const o = h.o;
      if (o.dead || o.swept !== w) return false;
      h.t += dt;
      h.a += dt * (7.5 - (h.slot % 3));
      const q = Math.min(0.92, 0.12 + (h.t / h.up) * 0.7 + (h.slot % 4) * 0.04);
      h.r += (girth(q) * 0.95 - h.r) * Math.min(1, dt * 5);
      o.x = Math.max(8, Math.min(world.w - 8, w.x + Math.cos(h.a) * h.r));
      o.y = Math.max(14, Math.min(world.h - 10, w.y + Math.sin(h.a) * h.r * 0.3));
      o.lift = q * TALL(world) * Math.min(1, h.t / 0.55);
      o.roll = (o.roll || 0) + dt * 10;
      h.tick -= dt;
      if (h.tick <= 0) {
        h.tick = 0.5;
        world.hurt(o, 13, o.x, o.y, 'magic');
        if (o.dead) return false;
      }
      if (h.t < h.up && !ending) return true;
      hurl(world, A, w, h);
      return false;
    });

    w.scour -= dt;
    if (w.scour <= 0) {
      w.scour = 0.4;
      world.hitProps(w.x, w.y, 40, 45);
    }
    w.hum -= dt;
    if (w.hum <= 0 && !ending) {
      w.hum = 0.65;
      if (world.sfx) world.sfx('whoosh', w.x);
    }
  }
  if (A.twisters.length) A.twisters = A.twisters.filter((w) => w.age < w.life + 0.8 || w.held.length);
}

// bits caught up in it: leaves, stones, splinters
function bit(ctx, x, y, kind, turn) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.beginPath();
  if (kind === 1) {
    rock(ctx, 0, 0, 4, 0, turn > 0 ? 3 : 7);
    ctx.fillStyle = '#8d7d78';
  } else if (kind === 2) {
    ctx.rect(-6.5, -1.6, 13, 3.2);
    ctx.fillStyle = '#a06c40';
  } else {
    ctx.moveTo(-5.5, 0);
    ctx.quadraticCurveTo(0, -4.4, 5.5, 0);
    ctx.quadraticCurveTo(0, 4.4, -5.5, 0);
    ctx.fillStyle = kind ? '#9bc95a' : '#66a844';
  }
  ctx.fill();
  ctx.restore();
}

export function drawTwister(ctx, world, w) {
  const grown = ease(w.age / 0.8) * clamp01((w.life + 0.8 - w.age) / 0.8);
  if (grown <= 0.02) return;
  const t = w.age;
  const high = TALL(world) * grown;
  const base = w.y + FEET;
  const at = (q) => [w.x + Math.sin(t * 2.6 + q * 4.6) * 17 * q, base - q * high, girth(q) * grown];

  glow(ctx, w.x, base, 96 * grown, '40, 46, 80', 0.5, 0.42);
  const dust = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU + t * 3.6;
    const far = (24 + 30 * hash(i)) * grown;
    dust.push({ i, deep: Math.sin(a), x: w.x + Math.cos(a) * far, y: base + Math.sin(a) * far * 0.34 - 6, r: (11 + 9 * hash(i + 4)) * grown });
  }
  const bits = [];
  for (let i = 0; i < 30; i++) {
    const q = frac(hash(i + 11) + t * (0.12 + 0.1 * hash(i + 17)));
    const a = hash(i + 23) * TAU + t * (6.5 - q * 2.5);
    const [cx, cy, rx] = at(q);
    bits.push({ x: cx + Math.cos(a) * rx * (1.1 + 0.4 * hash(i + 29)), y: cy + Math.sin(a) * rx * 0.3, front: Math.sin(a) >= 0, kind: i % 4, turn: t * 7 + i });
  }
  for (const p of dust) if (p.deep < 0) puff(ctx, 'dust', p.i, p.x, p.y, p.r, 0.8 * grown, p.i + t);
  for (const b of bits) if (!b.front) bit(ctx, b.x, b.y, b.kind, b.turn);

  // the body of it: a haze, thickened with cloud going round and up
  const skin = ctx.createLinearGradient(w.x - 80, 0, w.x + 80, 0);
  skin.addColorStop(0, 'rgba(120, 146, 190, 0.34)');
  skin.addColorStop(0.36, 'rgba(228, 242, 255, 0.55)');
  skin.addColorStop(1, 'rgba(104, 126, 170, 0.34)');
  ctx.beginPath();
  for (let i = 0; i <= 16; i++) {
    const [cx, cy, rx] = at(i / 16);
    ctx[i ? 'lineTo' : 'moveTo'](cx - rx * 0.82, cy);
  }
  for (let i = 16; i >= 0; i--) {
    const [cx, cy, rx] = at(i / 16);
    ctx.lineTo(cx + rx * 0.82, cy);
  }
  ctx.closePath();
  ctx.fillStyle = skin;
  ctx.fill();
  const swirl = [];
  for (let i = 0; i < 130; i++) {
    const q = frac(i / 130 + t * 0.17);
    const a = i * 2.39996 + t * (7 - 3.4 * q);
    const [cx, cy, rx] = at(q);
    swirl.push({ i, q, deep: Math.sin(a), x: cx + Math.cos(a) * rx * 0.68, y: cy + Math.sin(a) * rx * 0.27, r: (rx * 0.46 + 7) * grown });
  }
  swirl.sort((a, b) => a.deep - b.deep);
  for (const p of swirl) {
    const tone = p.deep > 0.35 ? 'mist' : p.deep > -0.35 ? 'slate' : 'deep';
    puff(ctx, tone, p.i, p.x, p.y, p.r, 0.6 * Math.min(1, (1 - p.q) * 6) * grown, p.i + t * 4);
  }
  // streaks of air wound round it, climbing as they go
  ctx.lineCap = 'round';
  for (let n = 0; n < 22; n++) {
    const q = frac(n / 22 + t * 0.3);
    const [cx, cy, rx] = at(q);
    const a = frac(n * 0.381 + t * 1.5) * TAU - 1.4;
    const from = Math.max(a, 0.05);
    const to = Math.min(a + 2.2, Math.PI - 0.05);
    if (to - from < 0.25) continue;
    const see = Math.min(1, (to - from) / 1.4) * Math.min(1, Math.sin(Math.PI * q) * 3);
    for (const [colour, width] of [[`rgba(150, 196, 255, ${0.32 * see})`, 9 + 6 * q], [`rgba(255, 255, 255, ${0.92 * see})`, 1.6 + 2.6 * q]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 1.02, rx * 0.3, 0, from, to);
      ctx.stroke();
    }
  }
  // gusts flung wide of it
  for (let n = 0; n < 9; n++) {
    const q = frac(hash(n + 41) + t * 0.2);
    const [cx, cy, rx] = at(q);
    const a = frac(hash(n + 47) + t * (1.1 + 0.3 * hash(n))) * TAU;
    const r = rx * 1.55 + 14;
    for (const [colour, width] of [['rgba(150, 190, 245, 0.25)', 7], ['rgba(255, 255, 255, 0.85)', 1.8]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * 0.26, 0, a, a + 1.1);
      ctx.stroke();
    }
  }
  // the cloud it hangs from
  const [tx, ty, tr] = at(1);
  const cap = [];
  for (let i = 0; i < 34; i++) {
    const a = i * 2.39996 + t * 1.2;
    const far = 0.35 + 0.75 * hash(i + 5);
    cap.push({ i, deep: Math.sin(a), x: tx + Math.cos(a) * tr * far, y: ty - 8 + Math.sin(a) * tr * far * 0.3 - (1 - far) * 26, r: (19 + 13 * hash(i + 9)) * grown });
  }
  cap.sort((a, b) => a.deep - b.deep);
  for (const p of cap) puff(ctx, p.deep < -0.2 ? 'storm' : p.deep < 0.4 ? 'deep' : 'lit', p.i, p.x, p.y, p.r, 0.95 * grown, p.i + t * 0.6);

  for (const b of bits) if (b.front) bit(ctx, b.x, b.y, b.kind, b.turn);
  for (const p of dust) if (p.deep >= 0) puff(ctx, 'dust', p.i, p.x, p.y, p.r, 0.8 * grown, p.i + t);
}

// ================================================================ the thunderstorm
export function boltAt(world, x, y, storming) {
  const foot = y + FEET;
  const top = Math.max(34, foot - 210);
  const pts = [];
  for (let i = 0; i <= 7; i++) {
    const q = i / 7;
    pts.push([x + (i === 7 ? 0 : (Math.random() - 0.5) * 34 + (1 - q) * 18), top + (foot - top) * q]);
  }
  const forks = [2, 4].map((k) => {
    const dir = Math.random() < 0.5 ? -1 : 1;
    const [fx, fy] = pts[k];
    return [pts[k], [fx + dir * (16 + Math.random() * 14), fy + 14], [fx + dir * (20 + Math.random() * 26), fy + 36 + Math.random() * 18]];
  });
  return { x, y: foot, top, pts, forks, age: 0, seed: 1 + Math.random() * 100, storming };
}

const BOLT = 0.6;

// a heap of thundercloud
function cloud(ctx, x, y, size, seed, alpha = 1) {
  if (size <= 0.05) return;
  for (let i = 0; i < 16; i++) {
    const across = (hash(seed * 7 + i) - 0.5) * 2;
    const down = hash(seed * 7 + i + 30) - 0.5;
    const tone = down > 0.18 ? 'lit' : down > -0.15 ? 'deep' : 'storm';
    puff(ctx, tone, i, x + across * 46 * size, y + down * 26 * size - (1 - across * across) * 8 * size, (19 + 12 * hash(seed + i)) * size, 0.95 * alpha, i + seed);
  }
}

export function drawBolt(ctx, b) {
  const q = b.age / BOLT;
  const fade = 1 - q;
  // a lone bolt brings its own little cloud (in a storm the sky is full of them already)
  if (!b.storming) cloud(ctx, b.x + 18, b.top - 6, ease(q * 4), b.seed, clamp01((1 - q) * 2.5));
  glow(ctx, b.x + 18, b.top, 70, '190, 180, 255', 0.8 * clamp01(1 - q * 2));
  // where it lands
  if (q < 0.6) {
    const s = 1 - q / 0.6;
    glow(ctx, b.x, b.y - 4, 78, '255, 232, 130', 0.95 * s);
    glow(ctx, b.x, b.y - 4, 30, '255, 255, 255', s);
    wave(ctx, b.x, b.y, 16 + 78 * ease(q / 0.6), '190, 180, 255', s, 0.42, 0.4);
  }
  for (let i = 0; i < 4; i++) puff(ctx, 'smoke', i, b.x + (i - 1.5) * 9, b.y - 6 - q * 22 - (i % 2) * 6, 6 + 13 * q, 0.7 * fade, i + q * 3);
  if (q < 0.7) {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const thin = 1 - q * 0.9;
    const trace = (list) => {
      ctx.beginPath();
      list.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    };
    for (const [colour, width] of [['rgba(150, 130, 255, 0.2)', 24], ['rgba(170, 160, 255, 0.45)', 12], ['#cfd4ff', 5.6], ['#ffffff', 2.4]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width * thin;
      trace(b.pts);
      ctx.stroke();
      ctx.lineWidth = width * thin * 0.5;
      for (const f of b.forks) {
        trace(f);
        ctx.stroke();
      }
    }
  }
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU + b.seed;
    const r = 12 + 60 * ease(q) * (0.5 + 0.8 * hash(b.seed + i));
    spark(ctx, b.x + Math.cos(a) * r * 0.7, b.y - 4 + Math.sin(a) * r * 0.38, b.x + Math.cos(a) * r, b.y - 4 + Math.sin(a) * r * 0.55, 1.6, '255, 214, 70', fade);
  }
}

export const stepBolts = (A, dt) => {
  for (const b of A.bolts) b.age += dt;
  if (A.bolts.length) A.bolts = A.bolts.filter((b) => b.age < BOLT);
};

// the gloom, the rain and the clouds gathered along the top: `g` is how far the storm has closed in (0 to 1)
export function drawStorm(ctx, world, g, t) {
  if (g <= 0.01) return;
  const sky = ctx.createLinearGradient(0, 0, 0, world.h);
  sky.addColorStop(0, `rgba(20, 22, 58, ${0.55 * g})`);
  sky.addColorStop(1, `rgba(34, 44, 76, ${0.26 * g})`);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  ctx.strokeStyle = `rgba(176, 204, 250, ${0.7 * g})`;
  ctx.lineWidth = 1.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const drops = Math.min(190, Math.round((world.w * world.h) / 2200));
  for (let i = 0; i < drops; i++) {
    const x = frac(hash(i) - t * (0.16 + 0.05 * hash(i + 5))) * (world.w + 40) - 20;
    const y = frac(hash(i + 200) + t * (1.25 + 0.5 * hash(i + 7))) * (world.h + 40) - 20;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 3.2, y + 13);
  }
  ctx.stroke();
  const n = Math.ceil(world.w / 92) + 1;
  for (let i = 0; i < n; i++) {
    const x = (i * world.w) / (n - 1) + Math.sin(t * 0.5 + i * 2) * 16;
    const y = -52 + 82 * ease(g) + (i % 2) * 17 + Math.sin(t * 1.1 + i) * 3;
    cloud(ctx, x, y, 1.5 + 0.35 * hash(i + 3), i + 1, g);
  }
}

// ================================================================ flourishes
export const stepFx = (A, dt) => {
  for (const f of A.fx) f.age += dt;
  if (A.fx.length) A.fx = A.fx.filter((f) => f.age < LASTS[f.kind]);
};

// the parts of them that lie flat, under everyone
export function drawFxGround(ctx, world, A) {
  for (const f of A.fx) {
    if (f.age < 0) continue;
    const q = clamp01(f.age / LASTS[f.kind]);
    if (f.kind === 'scorch') {
      glow(ctx, f.x, f.y, 24, '40, 28, 44', 0.65 * (1 - q), 0.45);
      glow(ctx, f.x, f.y, 14, '255, 140, 40', 0.8 * clamp01(1 - f.age / 0.8), 0.45);
    } else if (f.kind === 'poof') {
      glow(ctx, f.x, f.y, 14 + 22 * ease(q * 1.5), '166, 130, 255', 0.75 * (1 - q), 0.45);
      wave(ctx, f.x, f.y, 8 + 28 * ease(q * 1.4), '170, 140, 250', 1 - q, 0.45, 0.45);
    } else if (f.kind === 'boss') {
      const see = 1 - q * q;
      glow(ctx, f.x, f.y, 120 * ease(f.age / 0.4), '255, 50, 24', 0.5 * see, 0.45);
      ctx.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + hash(f.seed + i);
        const len = (46 + 46 * hash(f.seed + i + 9)) * ease(f.age / 0.3);
        ctx.beginPath();
        ctx.moveTo(f.x, f.y);
        ctx.lineTo(f.x + Math.cos(a + 0.2) * len * 0.55, f.y + Math.sin(a + 0.2) * len * 0.27);
        ctx.lineTo(f.x + Math.cos(a) * len, f.y + Math.sin(a) * len * 0.48);
        for (const [colour, width] of [[`rgba(255, 90, 30, ${0.4 * see})`, 7], [`rgba(255, 214, 110, ${see})`, 2]]) {
          ctx.strokeStyle = colour;
          ctx.lineWidth = width;
          ctx.stroke();
        }
      }
      for (let i = 0; i < 3; i++) {
        const p = (f.age - i * 0.28) / 0.9;
        if (p > 0 && p < 1) wave(ctx, f.x, f.y, 24 + 150 * ease(p), '255, 60, 30', 1 - p, 0.45, 0.35);
      }
    }
  }
}

export function drawFx(ctx, world, A) {
  for (const f of A.fx) {
    if (f.age < 0) continue;
    const q = clamp01(f.age / LASTS[f.kind]);
    const { x, y, seed, age } = f;
    if (f.kind === 'poof') {
      glow(ctx, x, y - 9, 30, '255, 255, 255', 0.9 * clamp01(1 - q * 3));
      const out = ease(q * 1.7);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + seed;
        puff(ctx, i % 2 ? 'lilac' : 'violet', i, x + Math.cos(a) * 14 * out, y - 9 + Math.sin(a) * 8 * out - 6 * q, 9 + 7 * q, 0.8 * (1 - q), a + age * 3);
      }
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + seed * 2;
        const r = 8 + 28 * ease(q);
        const px = x + Math.cos(a) * r;
        const py = y - 13 + Math.sin(a) * r * 0.7 - 10 * q;
        glow(ctx, px, py, 6 * (1 - q), '255, 214, 80', 1);
        star(ctx, px, py, 4, 5 * (1 - q), 1.2 * (1 - q), age * 6);
        ctx.fillStyle = '#fff6c8';
        ctx.fill();
      }
    } else if (f.kind === 'revive') {
      const see = Math.min(1, age * 6) * clamp01((1 - q) * 2);
      const w = 17 * ease(age * 4) * (1 - 0.55 * q) + 2;
      for (const [wide, colour, alpha] of [[w * 1.8, '255, 196, 60', 0.45], [w * 0.7, '255, 250, 210', 0.9]]) {
        const g = ctx.createLinearGradient(x - wide, 0, x + wide, 0);
        g.addColorStop(0, `rgba(${colour}, 0)`);
        g.addColorStop(0.5, `rgba(${colour}, ${alpha * see})`);
        g.addColorStop(1, `rgba(${colour}, 0)`);
        ctx.fillStyle = g;
        ctx.fillRect(x - wide, 0, wide * 2, y);
      }
      glow(ctx, x, y, 30, '255, 220, 90', 0.8 * see, 0.45);
      for (let i = 0; i < 2; i++) {
        const p = frac(age * 1.1 + i / 2);
        wave(ctx, x, y - p * 34, 17 - 5 * p, '255, 200, 50', see * (1 - p * 0.5), 0.4, 0.55);
      }
      for (let i = 0; i < 6; i++) {
        const p = frac(age * 0.9 + hash(seed + i));
        const px = x + (hash(seed + i + 4) - 0.5) * 34;
        const py = y - 6 - p * 56;
        glow(ctx, px, py, 7 * (1 - p), '255, 220, 90', see);
        glow(ctx, px, py, 2.4, '255, 255, 240', see * (1 - p));
      }
    } else if (f.kind === 'boss') {
      const see = clamp01((1 - q) * 2.4);
      const w = 52 * ease(age * 5) * (1 - 0.55 * q);
      for (const [wide, colour, alpha] of [[w * 1.5, '230, 30, 20', 0.55], [w * 0.55, '255, 190, 90', 0.85]]) {
        const g = ctx.createLinearGradient(x - wide - 1, 0, x + wide + 1, 0);
        g.addColorStop(0, `rgba(${colour}, 0)`);
        g.addColorStop(0.5, `rgba(${colour}, ${alpha * see})`);
        g.addColorStop(1, `rgba(${colour}, 0)`);
        ctx.fillStyle = g;
        ctx.fillRect(x - wide - 1, 0, (wide + 1) * 2, y);
      }
      for (let i = 0; i < 22; i++) {
        const p = frac(age * (0.8 + 0.4 * hash(seed + i)) + hash(seed + i + 30));
        const px = x + (hash(seed + i + 60) - 0.5) * 80 * (1 - p * 0.4);
        puff(ctx, p < 0.3 ? 'gold' : p < 0.6 ? 'orange' : 'red', i, px, y - p * 90, 15 * (1 - p * 0.7), see * (1 - p), i + age * 3);
      }
      for (let i = 0; i < 12; i++) {
        const p = frac(age * (1 + 0.5 * hash(seed + i + 90)) + hash(seed + i + 100));
        const px = x + (hash(seed + i + 110) - 0.5) * 120;
        spark(ctx, px, y - p * 130, px, y - p * 130 - 8, 1.6, '255, 200, 70', see * (1 - p));
      }
    } else if (f.kind === 'heal') {
      const see = clamp01((1 - q) * 2.5);
      glow(ctx, x, y - 10, 22, '110, 240, 130', 0.6 * see * clamp01(1 - q * 1.4));
      for (let i = 0; i < 3; i++) {
        const p = clamp01(q * 1.3 - i * 0.15);
        if (p <= 0 || p >= 1) continue;
        const cx = x + (i - 1) * 9;
        const cy = y - 10 - p * 30 - (i === 1 ? 5 : 0);
        const s = 4.4 * Math.min(1, p * 5);
        glow(ctx, cx, cy, s * 2.6, '80, 225, 110', 0.85 * see);
        ctx.fillStyle = `rgba(232, 255, 232, ${see})`;
        ctx.fillRect(cx - s * 0.3, cy - s, s * 0.6, s * 2);
        ctx.fillRect(cx - s, cy - s * 0.3, s * 2, s * 0.6);
      }
    } else if (f.kind === 'doom') {
      // dark smoke boiling up, a pale skull in it
      const see = clamp01((1 - q) * 2.2);
      for (let i = 0; i < 6; i++) {
        const p = clamp01(q * 1.4 - i * 0.08);
        puff(ctx, i % 2 ? 'gloom' : 'ash', i, x + Math.sin(seed + i * 2 + age * 5) * 10, y - 5 - p * 34, 8 + 8 * p, see * (1 - p * 0.6), i + age * 2);
      }
      const cy = y - 22 - 26 * ease(q);
      const s = ease(age * 6);
      glow(ctx, x, cy, 17 * s, '170, 110, 240', 0.75 * see);
      ctx.fillStyle = `rgba(248, 244, 255, ${see})`;
      ctx.beginPath();
      ctx.arc(x, cy, 6.4 * s, Math.PI * 0.75, Math.PI * 2.25);
      ctx.lineTo(x + 3.2 * s, cy + 8.4 * s);
      ctx.lineTo(x - 3.2 * s, cy + 8.4 * s);
      ctx.closePath();
      ctx.fill();
      for (const dx of [-2.6, 2.6]) glow(ctx, x + dx * s, cy + 0.5 * s, 3.2 * s, '60, 20, 90', see);
    }
  }
}

// ================================================================ what shows on those under a power, and on the boss
// `has(u, power)` says who has which, `size(u)` how much bigger or smaller they are drawn
export function drawAuras(ctx, world, t, has, size) {
  for (const u of world.units) {
    if (u.dead || u.buried || u.lamped) continue;
    const god = has(u, 'god');
    const freeze = has(u, 'freeze');
    const fast = has(u, 'fast');
    const strong = has(u, 'strong');
    if (!(god || freeze || fast || strong || u.boss)) continue;
    const k = size(u);
    const tall = (u.def.radius * 2.1 + 8) * k;
    const wide = (u.def.radius * 1.25 + 4) * k;
    const x = u.x;
    const feet = u.y + FEET - (u.lift || 0);
    const top = feet - tall;
    const phase = (u.x + u.y) * 0.01; // (so that a crowd does not move as one)
    if (strong) {
      glow(ctx, x, feet, wide * 1.6, '255, 70, 30', 0.6, 0.45);
      for (let i = 0; i < 6; i++) {
        const p = frac(t * 1.5 + i / 6 + phase);
        const px = x + (i % 2 ? 1 : -1) * wide * (0.9 + 0.2 * Math.sin(p * 6 + i)) * (1 - p * 0.35);
        puff(ctx, p < 0.3 ? 'gold' : p < 0.6 ? 'orange' : 'red', i, px, feet - p * tall * 1.15, (6 - 3 * p) * k, 1 - p, i + t * 3);
      }
    }
    if (fast) {
      const behind = -(u.facing || 1);
      for (let i = 0; i < 3; i++) {
        const p = frac(t * 3.2 + i / 3 + phase);
        const px = x + behind * (wide * 0.7 + p * 12);
        const py = feet - tall * (0.22 + 0.27 * i);
        spark(ctx, px, py, px + behind * 12 * (1 - p), py, 1.8 * (1 - p * 0.5), '255, 196, 40', 1 - p * 0.7);
      }
    }
    if (god) {
      const cy = feet - tall * 0.5;
      ctx.save();
      ctx.translate(x, cy);
      ctx.scale(wide * 1.3, tall * 0.72);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0.35, 'rgba(255, 220, 90, 0)');
      g.addColorStop(0.82, 'rgba(255, 204, 50, 0.55)');
      g.addColorStop(1, 'rgba(255, 190, 30, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, TAU);
      ctx.fill();
      ctx.restore();
      const hy = top - 5 * k + Math.sin(t * 3 + phase * 9) * 1.4;
      ctx.beginPath();
      ctx.ellipse(x, hy, wide * 0.62, wide * 0.22, 0, 0, TAU);
      for (const [colour, width] of [['rgba(255, 200, 40, 0.35)', 6], ['#ffc41e', 2.4], ['#fff8cc', 0.9]]) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = width * k;
        ctx.stroke();
      }
    }
    if (freeze) {
      const w = wide * 1.15;
      ctx.lineJoin = 'round';
      glow(ctx, x, feet - tall * 0.45, w * 2, '140, 210, 255', 0.5);
      ctx.beginPath();
      ctx.moveTo(x - w, feet + 2);
      ctx.lineTo(x - w * 1.08, feet - tall * 0.7);
      ctx.lineTo(x - w * 0.55, top - 4 * k);
      ctx.lineTo(x - w * 0.1, top - 1);
      ctx.lineTo(x + w * 0.45, top - 6 * k);
      ctx.lineTo(x + w * 1.05, feet - tall * 0.66);
      ctx.lineTo(x + w, feet + 2);
      ctx.closePath();
      const ice = ctx.createLinearGradient(x - w, top, x + w, feet);
      ice.addColorStop(0, 'rgba(236, 250, 255, 0.72)');
      ice.addColorStop(0.45, 'rgba(150, 214, 255, 0.34)');
      ice.addColorStop(1, 'rgba(70, 150, 224, 0.62)');
      ctx.fillStyle = ice;
      ctx.fill();
      ctx.strokeStyle = 'rgba(220, 244, 255, 0.95)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      spark(ctx, x - w * 0.68, feet - tall * 0.24, x - w * 0.56, top + 3, 1.3 * k, '255, 255, 255', 0.9);
      puff(ctx, 'white', 1, x - w * 0.6, feet, 7 * k, 0.7, phase * 9 + t);
      puff(ctx, 'mist', 2, x + w * 0.6, feet + 1, 8 * k, 0.7, phase * 4 - t);
    }
    if (u.boss) {
      const cy = top - 13 * k + Math.sin(t * 2.6) * 3;
      const s = 11 + u.def.radius * 0.3;
      glow(ctx, x, cy - s * 0.5, s * 2.6, '255, 200, 50', 0.75);
      const gold = ctx.createLinearGradient(x, cy - s * 1.2, x, cy);
      gold.addColorStop(0, '#fff6b0');
      gold.addColorStop(0.5, '#ffcf2e');
      gold.addColorStop(1, '#e08a10');
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x - s, cy);
      ctx.lineTo(x - s * 1.12, cy - s * 0.95);
      ctx.lineTo(x - s * 0.52, cy - s * 0.45);
      ctx.lineTo(x, cy - s * 1.2);
      ctx.lineTo(x + s * 0.52, cy - s * 0.45);
      ctx.lineTo(x + s * 1.12, cy - s * 0.95);
      ctx.lineTo(x + s, cy);
      ctx.closePath();
      ctx.fillStyle = gold;
      ctx.fill();
      glow(ctx, x, cy - s * 0.3, s * 0.34, '255, 40, 30', 1);
    }
  }
}

// the red light the boss stands in
export function drawBossRings(ctx, world, t) {
  for (const u of world.units) {
    if (!u.boss || u.dead || u.buried) continue;
    const r = u.def.radius * 2.4 + 16;
    const y = u.y + FEET;
    glow(ctx, u.x, y, r * 1.5, '255, 40, 20', 0.55, 0.45);
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const a = t * 1.4 + (i / 4) * TAU;
      ctx.beginPath();
      ctx.ellipse(u.x, y, r, r * 0.45, 0, a, a + 1);
      for (const [colour, width] of [['rgba(255, 60, 30, 0.3)', 8], ['rgba(255, 150, 80, 0.95)', 2.4]]) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.stroke();
      }
    }
  }
}
