// The look of the admin's other doings: the wind tornado (and what it does), the thunderstorm, and the flourishes for
// arrivals, the boss, the fallen getting up, healing, striking down and the powers. All soft light and billowing smoke.
import { SECRETS, FEET } from './config.js?v=682';
import { TAU, clamp01, ease, frac, hash, star, rock } from './toon.js?v=682';
import { puff, glow, wave, spark } from './smoke.js?v=682';

export const fxAt = (A, kind, x, y, more = {}) => {
  A.fx.push({ kind, x, y, age: 0, seed: 1 + Math.random() * 100, ...more });
  if (A.fx.length > 220) A.fx.shift();
};
const LASTS = { poof: 0.8, revive: 1.5, boss: 2.6, heal: 1.2, scorch: 3.5 };

// ================================================================ the wind tornado
const TALL = (world) => Math.min(world.h * 0.6, 270);
// half its width at height q (0 at the foot, 1 at the top)
const girth = (q) => 11 + 16 * q + 60 * q ** 2.3;

export function spinUp(world, A) {
  const left = Math.random() < 0.5;
  A.twisters.push({ x: left ? 40 : world.w - 40, y: world.h * (0.5 + Math.random() * 0.2), vx: left ? 60 : -60, vy: 0, age: 0, life: 11, held: [], think: 0, aim: null, hum: 0, scour: 0 });
}

const loose = (o) => !o.dead && !o.buried && !o.lamped && o.popT == null && !o.soapShield && !(o.perch && o.perch.state !== 'walk');
// (the secrets are big but the admin's wind takes them like anyone)
const tooBig = (o) => !SECRETS.has(o.species) && (o.boss || o.def.noKnock || o.def.hp > 1200);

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
        if (far > 290) continue;
        if (tooBig(o)) {
          if (far < 60 + o.def.radius && !(o.windHit > A.clock)) {
            o.windHit = A.clock + 0.5;
            world.hurt(o, 34, o.x, o.y, 'magic');
          }
          continue;
        }
        if (far < 80 + o.def.radius && w.held.length < 110 && !(o.windProof > A.clock)) {
          if (world.forget) world.forget(o);
          o.held = true;
          o.swept = w;
          o.mired = null;
          o.kx = o.ky = 0;
          const slot = w.held.length;
          w.held.push({ o, t: 0, tick: 0.5, a: Math.atan2(o.y - w.y, o.x - w.x), r: far, slot, up: 2.6 + (slot % 7) * 0.4 });
        } else if (far > 4) {
          // drawn in from further off
          const step = Math.min(far, 210 * (1.12 - far / 300) * dt);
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
const BOLT = 0.75; // seconds a bolt lasts
const LEAD = 0.07; // of which this long is spent reaching down
const SKY = 40; // where a storm's bolts come from, up inside its clouds

// a jagged way from `a` to `b`: halved again and again, each halfway point knocked to one side
// the shape is settled once, as it strikes: a few sharp zigzags from the cloud down to where it lands
export function boltAt(world, x, y, storming) {
  const foot = y + FEET;
  const top = storming ? Math.min(SKY, foot - 60) : Math.max(56, foot - 230);
  const from = x + (Math.random() - 0.5) * 70;
  const n = Math.max(3, Math.min(7, Math.round((foot - top) / 40)));
  const pts = [[from, top]];
  for (let i = 1; i < n; i++) {
    const q = i / n;
    pts.push([from + (x - from) * q + (i % 2 ? 1 : -1) * (9 + Math.random() * 11), top + (foot - top) * (q + (Math.random() - 0.5) * 0.35 / n)]);
  }
  pts.push([x, foot]);
  return { x, y: foot, top, pts, age: 0, seed: 1 + Math.random() * 100, storming };
}

// how brightly it burns: full as it lands, then dying away
const burning = (b) => 1 - clamp01((b.age - LEAD - 0.1) / (BOLT - LEAD - 0.1));

// a heap of thundercloud
function cloud(ctx, x, y, size, seed, alpha = 1) {
  if (size <= 0.05) return;
  for (let i = 0; i < 16; i++) {
    const across = (hash(seed * 7 + i) - 0.5) * 2;
    const down = hash(seed * 7 + i + 30) - 0.5;
    const tone = down > 0.18 ? 'storm' : down > -0.15 ? 'deep' : 'lit';
    puff(ctx, tone, i, x + across * 46 * size, y + down * 26 * size - (1 - across * across) * 8 * size, (19 + 12 * hash(seed + i)) * size, 0.95 * alpha, i + seed);
  }
}

// the flat zigzag shape: wide where it leaves the cloud, a point where it lands
function zig(ctx, pts, wide) {
  const n = pts.length - 1;
  const half = (i) => (wide / 2) * (1 - (i / n) ** 1.6);
  ctx.beginPath();
  ctx.moveTo(pts[0][0] - half(0), pts[0][1]);
  for (let i = 1; i < n; i++) ctx.lineTo(pts[i][0] - half(i), pts[i][1] - half(i) * 0.35);
  ctx.lineTo(pts[n][0], pts[n][1]);
  for (let i = n - 1; i >= 0; i--) ctx.lineTo(pts[i][0] + half(i), pts[i][1] + half(i) * 0.35);
  ctx.closePath();
}

// electric blue with a white-hot heart, and no line round it
function drawBolt(ctx, b) {
  const see = burning(b);
  if (see <= 0) return;
  const reach = clamp01(b.age / LEAD);
  const since = b.age - LEAD;
  const alpha = Math.min(1, see * 1.8);
  const thin = 0.4 + 0.6 * see;
  ctx.save();
  ctx.lineJoin = 'miter';
  ctx.miterLimit = 3;
  ctx.lineCap = 'round';
  // the column of light it comes down in
  const flash = clamp01(1 - since / 0.22);
  if (since >= 0 && flash > 0) {
    const g = ctx.createLinearGradient(b.x - 52, 0, b.x + 52, 0);
    g.addColorStop(0, 'rgba(90, 180, 255, 0)');
    g.addColorStop(0.5, `rgba(150, 214, 255, ${0.5 * flash})`);
    g.addColorStop(1, 'rgba(90, 180, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(b.x - 52, b.top, 104, b.y - b.top);
  }
  ctx.beginPath();
  ctx.rect(b.x - 200, b.top - 20, 400, 20 + (b.y - b.top) * reach);
  ctx.clip();
  // the blue light round it
  ctx.beginPath();
  b.pts.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y));
  for (const [width, a] of [[40, 0.18], [22, 0.34]]) {
    ctx.strokeStyle = `rgba(48, 150, 255, ${a * see})`;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  ctx.globalAlpha = alpha;
  // two thin branches off the sides, then the bolt itself over them
  const shapes = [[b.pts, 22 * thin]];
  for (const [k, turn] of [[1, 1], [Math.max(2, b.pts.length - 3), -1]]) {
    const [fx, fy] = b.pts[k];
    const side = (b.pts[k][0] > b.pts[k - 1][0] ? 1 : -1) * turn;
    shapes.unshift([[[fx, fy], [fx + side * 24, fy + 10], [fx + side * 18, fy + 22], [fx + side * 44, fy + 44]], 9 * thin]);
  }
  for (const [pts, wide] of shapes) {
    for (const [part, colour] of [[1, '#2f8cff'], [0.62, '#7fd0ff'], [0.3, '#ffffff']]) {
      zig(ctx, pts, wide * part);
      ctx.fillStyle = colour;
      ctx.fill();
    }
  }
  ctx.restore();
  if (since < 0) return;
  // where it lands: a flash, a ring of light across the floor, shards of it thrown off and arcs crawling away
  const s = clamp01(1 - since / 0.48);
  if (s <= 0) return;
  ctx.save();
  ctx.lineCap = 'round';
  glow(ctx, b.x, b.y - 4, 84, '70, 170, 255', 0.95 * s);
  glow(ctx, b.x, b.y - 4, 34, '255, 255, 255', s);
  const p = ease(since / 0.48);
  wave(ctx, b.x, b.y, 14 + 68 * p, '110, 196, 255', s, 0.45, 0.35);
  ctx.globalAlpha = s;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + b.seed;
    const far = 16 + 34 * p;
    const mid = [b.x + Math.cos(a + 0.22) * far * 0.6, b.y + Math.sin(a + 0.22) * far * 0.27];
    for (const [colour, width] of [['#2f8cff', 4.5], ['#e8f8ff', 1.6]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width * s;
      ctx.beginPath();
      ctx.moveTo(b.x + Math.cos(a) * 6, b.y + Math.sin(a) * 3);
      ctx.lineTo(...mid);
      ctx.lineTo(b.x + Math.cos(a) * far, b.y + Math.sin(a) * far * 0.45);
      ctx.stroke();
    }
  }
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + ((i + 0.5) / 9) * Math.PI;
    const far = 12 + 50 * p * (0.65 + 0.6 * hash(b.seed + i));
    const c = Math.cos(a);
    const d = Math.sin(a) * 0.8;
    const x = b.x + c * far;
    const y = b.y - 4 + d * far;
    const long = 13 * s;
    ctx.fillStyle = i % 2 ? '#7fd0ff' : '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x + c * long, y + d * long);
    ctx.lineTo(x - d * 3 * s, y + c * 3 * s);
    ctx.lineTo(x - c * long * 0.7, y - d * long * 0.7);
    ctx.lineTo(x + d * 3 * s, y - c * 3 * s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export const stepBolts = (A, dt) => {
  for (const b of A.bolts) b.age += dt;
  if (A.bolts.length) A.bolts = A.bolts.filter((b) => b.age < BOLT);
};

// the gloom and the rain, the lightning, and then the clouds over the top of it, so that it comes out from under them:
// `g` is how far the storm has closed in (0 to 1)
export function drawStorm(ctx, world, g, t, bolts) {
  const storm = g > 0.01;
  if (storm) {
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
  }
  for (const b of bolts) drawBolt(ctx, b);
  if (storm) {
    const n = Math.ceil(world.w / 92) + 1;
    for (let i = 0; i < n; i++) {
      const x = (i * world.w) / (n - 1) + Math.sin(t * 0.5 + i * 2) * 16;
      const y = -52 + 82 * ease(g) + (i % 2) * 17 + Math.sin(t * 1.1 + i) * 3;
      cloud(ctx, x, y, 1.5 + 0.35 * hash(i + 3), i + 1, g);
    }
  }
  // a lone bolt brings its own cloud
  for (const b of bolts) if (!b.storming) cloud(ctx, b.pts[0][0], b.top - 6, 1.3 * ease((b.age / BOLT) * 5), b.seed, clamp01((1 - b.age / BOLT) * 2.5));
  // and the cloud is lit from inside where each one comes out of it
  for (const b of bolts) {
    const see = burning(b);
    glow(ctx, b.pts[0][0], b.top + 6, 90, '96, 180, 255', 0.75 * see, 0.6);
    glow(ctx, b.pts[0][0], b.top + 18, 34, '255, 255, 255', 0.85 * see * clamp01(1 - (b.age - LEAD) / 0.25), 0.6);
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
    const boom = has(u, 'boom');
    const drain = has(u, 'drain');
    if (!(god || freeze || fast || strong || boom || drain || u.boss)) continue;
    const k = size(u);
    const tall = (u.def.radius * 2.1 + 8) * k;
    const wide = (u.def.radius * 1.25 + 4) * k;
    const x = u.x;
    const feet = u.y + FEET - (u.lift || 0);
    const top = feet - tall;
    const phase = (u.x + u.y) * 0.01; // (so that a crowd does not move as one)
    if (boom) {
      // a little bomb over the head, its fuse spitting
      const bx = x - wide * 0.55;
      const by = top - 2 * k;
      ctx.beginPath();
      ctx.arc(bx, by, 4.2 * k, 0, TAU);
      ctx.fillStyle = '#34303c';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#16141a';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx + 2 * k, by - 3.4 * k);
      ctx.quadraticCurveTo(bx + 4 * k, by - 7 * k, bx + 7 * k, by - 6 * k);
      ctx.strokeStyle = '#8a6b45';
      ctx.stroke();
      glow(ctx, bx + 7 * k, by - 6 * k, (4 + Math.sin(t * 9 + phase * 20)) * k, '255, 170, 30', 1);
    }
    if (drain) {
      // a heart with fangs over the head, beating
      const hx = x + wide * 0.62;
      const hy = top - 3 * k;
      const r = (6 + 0.6 * Math.sin(t * 6 + phase * 9)) * k;
      glow(ctx, hx, hy, r * 2.2, '255, 40, 70', 0.55);
      ctx.beginPath();
      ctx.moveTo(hx, hy + r);
      ctx.bezierCurveTo(hx - r * 1.6, hy - r * 0.2, hx - r * 0.6, hy - r * 1.3, hx, hy - r * 0.35);
      ctx.bezierCurveTo(hx + r * 0.6, hy - r * 1.3, hx + r * 1.6, hy - r * 0.2, hx, hy + r);
      ctx.closePath();
      ctx.fillStyle = '#d5102c';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#26232c';
      ctx.stroke();
      // its mouth, and the two fangs hanging from it
      ctx.fillStyle = '#ffffff';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(hx + side * r * 0.62, hy - r * 0.08);
        ctx.lineTo(hx + side * r * 0.14, hy - r * 0.08);
        ctx.lineTo(hx + side * r * 0.4, hy + r * 0.56);
        ctx.closePath();
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(hx - r * 0.7, hy - r * 0.1);
      ctx.lineTo(hx + r * 0.7, hy - r * 0.1);
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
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
      const mid = feet - tall * 0.5;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const p = frac(t * 0.5 + i / 4 + phase);
        const a = i * 2.39996 + phase * 7;
        const far = wide * (0.75 + 1.05 * p);
        const px = x + Math.cos(a) * far + Math.sin(p * 6 + i) * 2;
        const py = mid + Math.sin(a) * far * 0.6 - p * 9 * k;
        const r = (2.4 - 0.8 * p) * k * Math.min(1, p * 5) * Math.min(1, (1 - p) * 3);
        if (r < 0.5) continue;
        ctx.beginPath();
        for (let j = 0; j < 3; j++) {
          const q = (j / 3) * Math.PI + p * 1.6;
          ctx.moveTo(px - Math.cos(q) * r, py - Math.sin(q) * r);
          ctx.lineTo(px + Math.cos(q) * r, py + Math.sin(q) * r);
        }
        ctx.strokeStyle = '#4f9bd8';
        ctx.lineWidth = 1.7;
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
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
