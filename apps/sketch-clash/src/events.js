// The look of the admin's other doings: the wind tornado (and what it does), the thunderstorm, and the flourishes for
// arrivals, the boss, the fallen getting up, healing, striking down and the powers.
import { FEET } from './config.js?v=570';
import { TAU, INK, clamp01, ease, frac, hash, paint, lumps, star, rock } from './toon.js?v=570';

export const fxAt = (A, kind, x, y, more = {}) => {
  A.fx.push({ kind, x, y, age: 0, seed: 1 + Math.random() * 100, ...more });
  if (A.fx.length > 220) A.fx.shift();
};
const LASTS = { poof: 0.6, revive: 1.5, boss: 2.6, heal: 1.2, doom: 1.3, scorch: 3.5 };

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

// bits caught up in it: leaves, stones, splinters, tufts
function bit(ctx, x, y, kind, turn) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.beginPath();
  if (kind === 0) {
    ctx.moveTo(-6, 0);
    ctx.quadraticCurveTo(0, -5, 6, 0);
    ctx.quadraticCurveTo(0, 5, -6, 0);
    paint(ctx, '#72b84a', 1.5);
  } else if (kind === 1) {
    rock(ctx, 0, 0, 4.5, 0, turn > 0 ? 3 : 7);
    paint(ctx, '#9b8b84', 1.5);
  } else if (kind === 2) {
    ctx.rect(-7, -2, 14, 4);
    paint(ctx, '#b07a48', 1.5);
  } else {
    for (const a of [-2.3, -1.57, -0.85]) {
      ctx.moveTo(0, 2);
      ctx.lineTo(Math.cos(a) * 7, 2 + Math.sin(a) * 7);
    }
    paint(ctx, null, 2, '#4f8f3a');
  }
  ctx.restore();
}

export function drawTwister(ctx, world, w) {
  const grown = ease(w.age / 0.8) * clamp01((w.life + 0.8 - w.age) / 0.8);
  if (grown <= 0.02) return;
  const t = w.age;
  const high = TALL(world) * grown;
  const base = w.y + FEET;
  const at = (q) => [w.x + Math.sin(t * 2.6 + q * 4.6) * 17 * q, base - q * high, girth(q) * grown];

  ctx.fillStyle = 'rgba(30, 36, 60, 0.26)';
  ctx.beginPath();
  ctx.ellipse(w.x, base, 62 * grown, 24 * grown, 0, 0, TAU);
  ctx.fill();

  const dust = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + t * 4;
    const far = (30 + 12 * hash(i)) * grown;
    dust.push([w.x + Math.cos(a) * far, base + Math.sin(a) * far * 0.36 - 5, (8 + 6 * hash(i + 4)) * grown, Math.sin(a)]);
  }
  dust.sort((p, q) => p[3] - q[3]);
  const bits = [];
  for (let i = 0; i < 26; i++) {
    const q = frac(hash(i + 11) + t * (0.12 + 0.1 * hash(i + 17)));
    const a = hash(i + 23) * TAU + t * (6.5 - q * 2.5);
    const [cx, cy, rx] = at(q);
    bits.push({ x: cx + Math.cos(a) * rx * (1.12 + 0.35 * hash(i + 29)), y: cy + Math.sin(a) * rx * 0.3, front: Math.sin(a) >= 0, kind: i % 4, turn: t * 7 + i });
  }
  lumps(ctx, dust.filter((p) => p[3] < 0), '#d8ccbb', '#efe6d8', 1.5);
  for (const b of bits) if (!b.front) bit(ctx, b.x, b.y, b.kind, b.turn);

  // the body of the wind
  const shape = () => {
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) {
      const [cx, cy, rx] = at(i / 16);
      ctx[i ? 'lineTo' : 'moveTo'](cx - rx, cy);
    }
    const [tx, ty, tr] = at(1);
    ctx.ellipse(tx, ty, tr, tr * 0.24, 0, Math.PI, TAU);
    for (let i = 16; i >= 0; i--) {
      const [cx, cy, rx] = at(i / 16);
      ctx.lineTo(cx + rx, cy);
    }
    ctx.quadraticCurveTo(w.x, base + 7, w.x - at(0)[2], base);
    ctx.closePath();
  };
  const skin = ctx.createLinearGradient(w.x - 80, 0, w.x + 80, 0);
  skin.addColorStop(0, 'rgba(168, 196, 222, 0.82)');
  skin.addColorStop(0.36, 'rgba(236, 247, 255, 0.86)');
  skin.addColorStop(1, 'rgba(142, 170, 204, 0.82)');
  ctx.lineJoin = 'round';
  shape();
  ctx.fillStyle = skin;
  ctx.fill();
  paint(ctx, null, 2);
  // streams of air wound round it, climbing as they go
  ctx.lineCap = 'round';
  for (let n = 0; n < 20; n++) {
    const q = frac(n / 20 + t * 0.3);
    const [cx, cy, rx] = at(q);
    const a = frac(n * 0.381 + t * 1.5) * TAU - 1.4;
    const from = Math.max(a, 0.05);
    const to = Math.min(a + 2.2, Math.PI - 0.05);
    if (to - from < 0.25) continue;
    const wide = 2 + 4.4 * q;
    for (const [colour, width] of [['rgba(23, 20, 26, 0.75)', wide + 2.2], [n % 3 ? '#ffffff' : '#bcd9f2', wide]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width * Math.min(1, (to - from) / 1.2);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 1.04, rx * 0.3, 0, from, to);
      ctx.stroke();
    }
  }
  // gusts flung wide of it
  for (let n = 0; n < 7; n++) {
    const q = frac(hash(n + 41) + t * 0.2);
    const [cx, cy, rx] = at(q);
    const a = frac(hash(n + 47) + t * (1.1 + 0.3 * hash(n))) * TAU;
    const r = rx * 1.55 + 14;
    for (const [colour, width] of [['rgba(23, 20, 26, 0.45)', 4], ['#ffffff', 2.2]]) {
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
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * TAU + t * 1.3;
    cap.push([tx + Math.cos(a) * tr * 0.96, ty - 6 + Math.sin(a) * tr * 0.27, (15 + 9 * hash(i + 5)) * grown, Math.sin(a)]);
  }
  cap.push([tx - tr * 0.3, ty - 17, 27 * grown, 0], [tx + tr * 0.3, ty - 19, 30 * grown, 0], [tx, ty - 26, 26 * grown, 0]);
  cap.sort((p, q) => p[3] - q[3]);
  lumps(ctx, cap, '#96a2bd', '#b7c2da');

  for (const b of bits) if (b.front) bit(ctx, b.x, b.y, b.kind, b.turn);
  lumps(ctx, dust.filter((p) => p[3] >= 0), '#d8ccbb', '#efe6d8', 1.5);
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

function cloud(ctx, x, y, size, seed, fill = '#666d8c', light = '#8a91af') {
  if (size <= 0.05) return;
  lumps(ctx, [[x - 34, y + 4, 17], [x - 14, y - 8, 24], [x + 14, y - 5, 22], [x + 36, y + 5, 15], [x + 2, y + 8, 20], [x - 20 + 6 * hash(seed), y + 10, 14]].map(([cx, cy, r]) => [x + (cx - x) * size, y + (cy - y) * size, r * size]), fill, light);
}

export function drawBolt(ctx, b) {
  const q = b.age / BOLT;
  const fade = 1 - q;
  // the flash where it lands
  if (q < 0.55) {
    const s = 1 - q / 0.55;
    const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, 62);
    g.addColorStop(0, `rgba(255, 240, 150, ${0.85 * s})`);
    g.addColorStop(1, 'rgba(255, 220, 90, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 62, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(b.x, b.y, 14 + 70 * q, (14 + 70 * q) * 0.42, 0, 0, TAU);
    paint(ctx, null, 5 * s + 1.5);
    paint(ctx, null, 4 * s, '#fff6c0');
  }
  if (q < 0.7) {
    ctx.lineJoin = 'miter';
    ctx.lineCap = 'round';
    const thin = 1 - q * 0.9;
    const trace = (list) => {
      ctx.beginPath();
      list.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    };
    for (const [colour, width] of [[INK, 10], ['#ffd83c', 6.6], ['#ffffff', 2.6]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width * thin;
      trace(b.pts);
      ctx.stroke();
      ctx.lineWidth = width * thin * 0.55;
      for (const f of b.forks) {
        trace(f);
        ctx.stroke();
      }
    }
    star(ctx, b.x, b.y - 3, 8, 25 * thin, 9 * thin, b.seed, b.seed, 0.72);
    ctx.lineJoin = 'round';
    paint(ctx, '#ffe45c', 1.8);
    star(ctx, b.x, b.y - 3, 6, 11 * thin, 4 * thin, b.seed + 1, 0, 0.72);
    paint(ctx, '#ffffff', 0);
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + b.seed;
    const r = 16 + 46 * ease(q) * (0.6 + 0.6 * hash(b.seed + i));
    ctx.strokeStyle = `rgba(255, 210, 40, ${fade})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(b.x + Math.cos(a) * r * 0.72, b.y - 4 + Math.sin(a) * r * 0.4);
    ctx.lineTo(b.x + Math.cos(a) * r, b.y - 4 + Math.sin(a) * r * 0.55);
    ctx.stroke();
  }
  // a lone bolt brings its own little cloud (in a storm the sky is full of them already)
  if (!b.storming) cloud(ctx, b.x + 18, b.top - 6, ease(q * 4) * clamp01((1 - q) * 3), b.seed);
}

export const stepBolts = (A, dt) => {
  for (const b of A.bolts) b.age += dt;
  if (A.bolts.length) A.bolts = A.bolts.filter((b) => b.age < BOLT);
};

// the gloom, the rain and the clouds gathered along the top: `g` is how far the storm has closed in (0 to 1)
export function drawStorm(ctx, world, g, t) {
  if (g <= 0.01) return;
  ctx.fillStyle = `rgba(26, 32, 64, ${0.34 * g})`;
  ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  ctx.strokeStyle = `rgba(150, 186, 240, ${0.75 * g})`;
  ctx.lineWidth = 1.3;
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
    const y = -52 + 80 * ease(g) + (i % 2) * 17 + Math.sin(t * 1.1 + i) * 3;
    cloud(ctx, x, y, 1.45 + 0.35 * hash(i + 3), i, i % 2 ? '#575e7e' : '#666d8c', i % 2 ? '#747b9c' : '#8a91af');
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
    const q = clamp01(f.age / LASTS[f.kind]);
    if (f.age < 0) continue;
    if (f.kind === 'scorch') {
      ctx.fillStyle = `rgba(40, 30, 40, ${0.45 * (1 - q)})`;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y, 15, 6.5, 0, 0, TAU);
      ctx.fill();
    } else if (f.kind === 'poof') {
      ctx.globalAlpha = 1 - q;
      for (let i = 0; i < 3; i++) {
        const a = f.seed + q * 7 + (i / 3) * TAU;
        const r = 9 + 15 * ease(q * 1.5);
        ctx.strokeStyle = '#8b63e8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(f.x, f.y, r, r * 0.45, 0, a, a + 1.5);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (f.kind === 'boss') {
      ctx.strokeStyle = 'rgba(23, 20, 26, 0.8)';
      ctx.lineWidth = 2;
      ctx.globalAlpha = 1 - q * q;
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + hash(f.seed + i);
        const len = (46 + 46 * hash(f.seed + i + 9)) * ease(f.age / 0.3);
        ctx.beginPath();
        ctx.moveTo(f.x, f.y);
        ctx.lineTo(f.x + Math.cos(a + 0.2) * len * 0.55, f.y + Math.sin(a + 0.2) * len * 0.27);
        ctx.lineTo(f.x + Math.cos(a) * len, f.y + Math.sin(a) * len * 0.48);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < 3; i++) {
        const p = (f.age - i * 0.28) / 0.9;
        if (p <= 0 || p >= 1) continue;
        const r = 20 + 130 * ease(p);
        ctx.beginPath();
        ctx.ellipse(f.x, f.y, r, r * 0.45, 0, 0, TAU);
        paint(ctx, null, 8 * (1 - p) + 2);
        paint(ctx, null, 8 * (1 - p), '#ff3b28');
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
      // one fat puff of cloud that swells and is gone (fading, not breaking up into specks)
      const puffs = [];
      const out = ease(q * 1.8);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + seed;
        puffs.push([x + Math.cos(a) * 11 * out, y - 8 + Math.sin(a) * 6 * out, 8.5 - 2 * q]);
      }
      ctx.globalAlpha = clamp01((0.75 - q) * 2.6);
      lumps(ctx, puffs, '#e9e2f8', null, 1.4);
      ctx.globalAlpha = 1;
      if (q < 0.9) {
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * TAU + seed * 2 + 0.5;
          const r = 8 + 28 * ease(q);
          star(ctx, x + Math.cos(a) * r, y - 14 + Math.sin(a) * r * 0.7 - 10 * q, 4, 5.5 * (1 - q), 1.8 * (1 - q), age * 6);
          paint(ctx, '#ffd83c', 1.2);
        }
      }
    } else if (f.kind === 'revive') {
      const see = Math.min(1, age * 6) * clamp01((1 - q) * 2);
      const w = 13 * ease(age * 4) * (1 - 0.6 * q) + 2;
      const g = ctx.createLinearGradient(x - w, 0, x + w, 0);
      g.addColorStop(0, 'rgba(255, 210, 70, 0)');
      g.addColorStop(0.5, `rgba(255, 236, 130, ${0.8 * see})`);
      g.addColorStop(1, 'rgba(255, 210, 70, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - w, 0, w * 2, y);
      ctx.globalAlpha = see;
      for (let i = 0; i < 2; i++) {
        const p = frac(age * 1.1 + i / 2);
        ctx.beginPath();
        ctx.ellipse(x, y - p * 34, 13 - 4 * p, 5 - 1.5 * p, 0, 0, TAU);
        paint(ctx, null, 3.4);
        paint(ctx, null, 2, '#ffd83c');
      }
      for (let i = 0; i < 3; i++) {
        const p = frac(age * 0.9 + hash(seed + i));
        star(ctx, x + (hash(seed + i + 4) - 0.5) * 30, y - 6 - p * 46, 4, 5 * (1 - p), 1.5 * (1 - p), 0);
        paint(ctx, '#fff3a0', 1.1);
      }
      ctx.globalAlpha = 1;
    } else if (f.kind === 'boss') {
      const see = clamp01((1 - q) * 2.4);
      const w = 40 * ease(age * 5) * (1 - 0.55 * q);
      const g = ctx.createLinearGradient(x - w - 1, 0, x + w + 1, 0);
      g.addColorStop(0, 'rgba(230, 30, 20, 0)');
      g.addColorStop(0.5, `rgba(255, 92, 40, ${0.72 * see})`);
      g.addColorStop(1, 'rgba(230, 30, 20, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - w - 1, 0, (w + 1) * 2, y);
      for (let i = 0; i < 18; i++) {
        const p = frac(age * (0.7 + 0.5 * hash(seed + i)) + hash(seed + i + 30));
        const px = x + (hash(seed + i + 60) - 0.5) * 90;
        ctx.globalAlpha = see * (1 - p);
        star(ctx, px, y - p * 100, 4, 4.5, 1.4, age * 4 + i);
        paint(ctx, i % 2 ? '#ff7a1a' : '#ffd23c', 1);
      }
      ctx.globalAlpha = 1;
    } else if (f.kind === 'heal') {
      ctx.globalAlpha = clamp01((1 - q) * 2.5);
      for (let i = 0; i < 3; i++) {
        const p = clamp01(q * 1.3 - i * 0.15);
        if (p <= 0 || p >= 1) continue;
        const cx = x + (i - 1) * 9;
        const cy = y - 10 - p * 30 - (i === 1 ? 5 : 0);
        const s = 4.6 * Math.min(1, p * 5);
        ctx.beginPath();
        for (const [dx, dy] of [[-0.35, -1], [0.35, -1], [0.35, -0.35], [1, -0.35], [1, 0.35], [0.35, 0.35], [0.35, 1], [-0.35, 1], [-0.35, 0.35], [-1, 0.35], [-1, -0.35], [-0.35, -0.35]]) ctx.lineTo(cx + dx * s, cy + dy * s);
        ctx.closePath();
        paint(ctx, '#56d364', 1.4);
      }
      ctx.globalAlpha = 1;
    } else if (f.kind === 'doom') {
      // a little skull rising out of a dark swirl
      ctx.globalAlpha = clamp01((1 - q) * 2.2);
      for (let i = 0; i < 2; i++) {
        const a = seed + age * 8 + i * Math.PI;
        ctx.strokeStyle = '#5b3a86';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(x, y - 4, 13, 6, 0, a, a + 2);
        ctx.stroke();
      }
      const cy = y - 20 - 26 * ease(q);
      const s = ease(age * 6);
      ctx.beginPath();
      ctx.arc(x, cy, 7 * s, Math.PI * 0.75, Math.PI * 2.25);
      ctx.lineTo(x + 3.5 * s, cy + 9 * s);
      ctx.lineTo(x - 3.5 * s, cy + 9 * s);
      ctx.closePath();
      paint(ctx, '#f4f0fa', 1.5);
      ctx.fillStyle = INK;
      for (const dx of [-2.8, 2.8]) {
        ctx.beginPath();
        ctx.arc(x + dx * s, cy + 0.5 * s, 2 * s, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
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
      for (let i = 0; i < 4; i++) {
        const p = frac(t * 1.3 + i / 4 + phase);
        const px = x + (i % 2 ? 1 : -1) * wide * (0.85 + 0.25 * (i > 1));
        const py = feet - p * tall * 0.9;
        const s = 3.6 * (1 - p) * k;
        if (s < 0.8) continue;
        ctx.beginPath();
        ctx.moveTo(px, py - s * 2.4);
        ctx.quadraticCurveTo(px + s * 1.4, py - s * 0.2, px, py + s * 0.8);
        ctx.quadraticCurveTo(px - s * 1.4, py - s * 0.2, px, py - s * 2.4);
        paint(ctx, i % 2 ? '#ff4a2a' : '#ff8a1c', 1.2);
      }
    }
    if (fast) {
      const behind = -(u.facing || 1);
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const p = frac(t * 3.2 + i / 3 + phase);
        const px = x + behind * (wide * 0.8 + p * 12);
        const py = feet - tall * (0.22 + 0.27 * i);
        for (const [colour, width] of [[INK, 3.4], ['#ffd83c', 2]]) {
          ctx.strokeStyle = colour;
          ctx.lineWidth = width * (1 - p * 0.6);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + behind * 10 * (1 - p), py);
          ctx.stroke();
        }
      }
    }
    if (god) {
      ctx.beginPath();
      ctx.ellipse(x, feet - tall * 0.5, wide * 1.2, tall * 0.68, 0, 0, TAU);
      paint(ctx, 'rgba(255, 222, 90, 0.16)', 1.3, 'rgba(232, 168, 20, 0.75)');
      ctx.beginPath();
      ctx.ellipse(x, top - 5 * k + Math.sin(t * 3 + phase * 9) * 1.4, wide * 0.62, wide * 0.22, 0, 0, TAU);
      paint(ctx, null, 4.4 * k);
      paint(ctx, null, 2.4 * k, '#ffd83c');
    }
    if (freeze) {
      const w = wide * 1.15;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x - w, feet + 2);
      ctx.lineTo(x - w * 1.08, feet - tall * 0.7);
      ctx.lineTo(x - w * 0.55, top - 4 * k);
      ctx.lineTo(x - w * 0.1, top - 1);
      ctx.lineTo(x + w * 0.45, top - 6 * k);
      ctx.lineTo(x + w * 1.05, feet - tall * 0.66);
      ctx.lineTo(x + w, feet + 2);
      ctx.closePath();
      paint(ctx, 'rgba(160, 222, 255, 0.46)', 1.5, '#2f6f9f');
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 1.8 * k;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.68, feet - tall * 0.2);
      ctx.lineTo(x - w * 0.72, feet - tall * 0.64);
      ctx.lineTo(x - w * 0.4, top + 2);
      ctx.stroke();
    }
    if (u.boss) {
      const cy = top - 13 * k + Math.sin(t * 2.6) * 3;
      const s = 11 + u.def.radius * 0.3;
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
      paint(ctx, '#ffd83c', 1.8);
      ctx.beginPath();
      ctx.arc(x, cy - s * 0.3, s * 0.18, 0, TAU);
      paint(ctx, '#e8331f', 1.3);
    }
  }
}

// the red ring the boss stands in
export function drawBossRings(ctx, world, t) {
  for (const u of world.units) {
    if (!u.boss || u.dead || u.buried) continue;
    const r = u.def.radius * 2.4 + 16;
    ctx.fillStyle = 'rgba(255, 40, 25, 0.13)';
    ctx.beginPath();
    ctx.ellipse(u.x, u.y + FEET, r, r * 0.45, 0, 0, TAU);
    ctx.fill();
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const a = t * 1.4 + (i / 4) * TAU;
      ctx.beginPath();
      ctx.ellipse(u.x, u.y + FEET, r, r * 0.45, 0, a, a + 1);
      paint(ctx, null, 4.6);
      paint(ctx, null, 2.8, '#ff3b28');
    }
  }
}
