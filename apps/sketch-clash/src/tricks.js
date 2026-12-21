// The admin's smaller tricks: the blasts of those made EXPLOSIVE, the life LIFESTEAL draws out, the pair of PORTALS, and
// CONVERT, which talks a fighter into changing sides. What is going on is kept on world.tricks.
import { FEET } from './config.js?v=722';
import { TAU, clamp01, ease, hash } from './toon.js?v=722';
import { puff, glow } from './smoke.js?v=722';

const of = (world) => world.tricks || (world.tricks = { pops: [], blasts: [], sips: [], swaps: [], portals: [], clock: 0 });

// ================================================================ explosive
const REACH = 40;

// (a moment after it dies, so that in a crowd they go off one after another)
export function queueBlowUp(world, u) {
  const T = of(world);
  if (T.pops.length < 200) T.pops.push({ x: u.x, y: u.y, t: 0.12 + Math.random() * 0.06 });
}

function explode(world, T, p) {
  if (T.blasts.length < 60) T.blasts.push({ x: p.x, y: p.y, age: 0, seed: (Math.random() * 40) | 0 });
  for (const o of [...world.units]) {
    if (o.dead || Math.hypot(o.x - p.x, o.y - p.y) > REACH + o.def.radius) continue;
    world.hurt(o, 55, o.x, o.y, 'blast');
  }
  world.hitProps(p.x, p.y, REACH * 0.6, 60);
  world.onQuake?.(true);
  world.sfx?.('boom', p.x);
}

// ================================================================ lifesteal
const SIP = 0.5; // how long the life takes to get across

export function drain(world, src, dealt, from) {
  if (dealt <= 0 || src.hp >= src.def.hp) return;
  src.hp = Math.min(src.def.hp, src.hp + dealt * 0.6);
  const T = of(world);
  if (T.clock - (src.drained || -9) < 0.4 || T.sips.length >= 60) return;
  src.drained = T.clock;
  T.sips.push({ x: from.x, y: from.y - from.def.radius, to: src, bend: Math.random() < 0.5 ? 1 : -1, age: 0 });
}

// ================================================================ portals
const WIDE = 24; // a portal's reach across the floor, and up and down it
const DEEP = 13;

export function placePortal(world, x, y) {
  const T = of(world);
  // (the third one takes the oldest's place)
  T.portals.push({ x, y: y + FEET, born: T.clock });
  if (T.portals.length > 2) T.portals.shift();
  world.sfx?.('magic', x);
}

function stepPortals(world, T) {
  if (T.portals.length < 2) return;
  for (const o of world.units) {
    if (o.dead || o.buried || o.held || o.lamped || o.isSafe || o.isLamp || o.popT != null || (o.warpT || 0) > T.clock) continue;
    const i = T.portals.findIndex((p) => Math.abs(o.x - p.x) < 20 && Math.abs(o.y + FEET - p.y) < 13);
    if (i < 0) continue;
    const to = T.portals[1 - i];
    world.forget?.(o);
    o.x = to.x;
    o.y = to.y - FEET;
    o.target = o.marchTarget = o.form = null;
    o.kx = o.ky = 0;
    o.warpT = T.clock + 1.8; // (time to walk clear before the other one takes them back)
    world.sfx?.('pop', to.x);
  }
}

// ================================================================ convert
// in a team battle, to the other team; otherwise over to whoever is nearest that they were fighting
export function convert(world, u) {
  let side;
  if (world.mode === 'team') {
    u.team = u.team === 'red' ? 'blue' : 'red';
    side = u.team;
  } else {
    let near = null;
    let best = Infinity;
    for (const o of world.units) {
      if (o === u || o.dead || o.side === u.side) continue;
      const d = (o.x - u.x) ** 2 + (o.y - u.y) ** 2;
      if (d < best) {
        best = d;
        near = o;
      }
    }
    if (!near) return false;
    side = near.side;
  }
  if (!world.grids.has(side)) world.grids.set(side, world.makeCells());
  world.forget?.(u);
  u.side = side;
  u.target = u.marchTarget = u.form = null;
  // whoever was after them as a foe thinks again
  for (const o of world.units) if (o.target === u) o.target = null;
  const T = of(world);
  T.swaps.push({ x: u.x, y: u.y - u.def.radius * 2, age: 0 });
  world.sfx?.('magic', u.x);
  return true;
}

// ================================================================
export function stepTricks(world, dt) {
  const T = world.tricks;
  if (!T) return;
  T.clock += dt;
  for (const p of T.pops) p.t -= dt;
  const due = T.pops.filter((p) => p.t <= 0);
  T.pops = T.pops.filter((p) => p.t > 0);
  for (const p of due) explode(world, T, p);
  for (const b of T.blasts) b.age += dt;
  T.blasts = T.blasts.filter((b) => b.age < 0.6);
  for (const q of T.sips) q.age += dt;
  T.sips = T.sips.filter((q) => q.age < SIP + 0.2);
  for (const h of T.swaps) h.age += dt;
  T.swaps = T.swaps.filter((h) => h.age < 0.8);
  stepPortals(world, T);
}

// two ovals of light flat on the floor, the first blue and the second orange
const LOOKS = [
  { rgb: '30, 150, 255', rim: '#1f9bff', deep: '#04204f', mid: '#0b57c2', pale: '#d8efff' },
  { rgb: '255, 140, 20', rim: '#ff8c12', deep: '#4f1d00', mid: '#c25400', pale: '#ffe9cc' },
];

export function drawTricksGround(ctx, world) {
  const T = world.tricks;
  if (!T) return;
  ctx.save();
  ctx.lineCap = 'round';
  T.portals.forEach((p, i) => {
    const L = LOOKS[i];
    const k = ease((T.clock - p.born) / 0.25);
    if (k < 0.05) return;
    const rx = WIDE * k;
    const ry = DEEP * k;
    glow(ctx, p.x, p.y, rx * 1.9, L.rgb, 0.65, 0.58);
    // dark at the middle, lit toward the rim
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, L.deep);
    g.addColorStop(0.55, L.deep);
    g.addColorStop(1, L.mid);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rx, ry, 0, 0, TAU);
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = L.rim;
    ctx.stroke();
    // a bright streak running round the rim
    const turn = T.clock * 2.6 * (i ? -1 : 1);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = L.pale;
    for (const half of [0, Math.PI]) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, rx, ry, 0, turn + half, turn + half + 1.1);
      ctx.stroke();
    }
  });
  ctx.restore();
}

// life drawn out of one and into the other: two red streams that cross over to the thief
function sip(ctx, q) {
  const tx = q.to.x;
  const ty = q.to.y - q.to.def.radius;
  const dx = tx - q.x;
  const dy = ty - q.y;
  const far = Math.hypot(dx, dy) || 1;
  const head = (q.age / SIP) ** 1.4 * 1.35;
  // (close enough together to run as one ribbon, thinning away behind the head)
  const step = Math.min(0.03, 1.6 / far);
  for (const side of [q.bend, -q.bend * 0.55]) {
    const bow = side * Math.min(26, 8 + far * 0.22);
    const mx = q.x + dx / 2 - (dy / far) * bow;
    const my = q.y + dy / 2 + (dx / far) * bow - 10;
    const at = (s) => [(1 - s) * (1 - s) * q.x + 2 * (1 - s) * s * mx + s * s * tx, (1 - s) * (1 - s) * q.y + 2 * (1 - s) * s * my + s * s * ty];
    ctx.strokeStyle = '#e0142f';
    for (let j = 17; j >= 0; j--) {
      const a = Math.max(0, head - (j + 1) * step);
      const b = Math.min(1, head - j * step);
      if (b <= a) continue;
      ctx.lineWidth = 5.4 * (1 - j / 19) * (side === q.bend ? 1 : 0.65);
      ctx.beginPath();
      ctx.moveTo(...at(a));
      ctx.lineTo(...at(b));
      ctx.stroke();
    }
    if (head <= 1) {
      const [x, y] = at(head);
      glow(ctx, x, y, side === q.bend ? 9 : 6, '255, 40, 70', 0.9);
      ctx.fillStyle = '#ff8a9b';
      ctx.beginPath();
      ctx.arc(x, y, side === q.bend ? 2.4 : 1.6, 0, TAU);
      ctx.fill();
    }
  }
  // the thief glows as it arrives
  if (head > 1) glow(ctx, tx, ty, 18, '255, 40, 70', 0.8 * clamp01(1 - (q.age - SIP * 0.82) / 0.28));
}

export function drawTricks(ctx, world) {
  const T = world.tricks;
  if (!T) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // fire and smoke where one has blown up
  for (const b of T.blasts) {
    const p = b.age / 0.6;
    glow(ctx, b.x, b.y, REACH * (0.6 + 0.9 * ease(p)), '255, 150, 40', 0.9 * (1 - p));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + b.seed;
      const far = REACH * (0.2 + 0.65 * ease(p)) * (0.7 + 0.3 * hash(b.seed + i));
      const tone = p < 0.25 ? 'gold' : p < 0.45 ? 'orange' : i % 2 ? 'red' : 'smoke';
      puff(ctx, tone, i, b.x + Math.cos(a) * far, b.y + Math.sin(a) * far * 0.7 - 8 * p, 9 + 11 * p, 0.95 * (1 - p), a);
    }
    glow(ctx, b.x, b.y, REACH * 0.5, '255, 250, 220', clamp01(1 - p * 3));
  }
  for (const q of T.sips) sip(ctx, q);
  // pink turning arrows over one who has changed sides
  for (const h of T.swaps) {
    const p = h.age / 0.8;
    ctx.globalAlpha = 1 - p * p;
    const y = h.y - 18 * ease(p);
    ctx.strokeStyle = '#ff4fb0';
    ctx.fillStyle = '#ff4fb0';
    ctx.lineWidth = 3;
    for (const half of [0, Math.PI]) {
      const a = half + h.age * 7;
      ctx.beginPath();
      ctx.arc(h.x, y, 9, a, a + 2.3);
      ctx.stroke();
      const tip = a + 2.3;
      const tx = h.x + Math.cos(tip) * 9;
      const ty = y + Math.sin(tip) * 9;
      ctx.beginPath();
      ctx.moveTo(tx + Math.cos(tip + Math.PI / 2) * 5, ty + Math.sin(tip + Math.PI / 2) * 5);
      ctx.lineTo(tx + Math.cos(tip) * 4, ty + Math.sin(tip) * 4);
      ctx.lineTo(tx - Math.cos(tip) * 4, ty - Math.sin(tip) * 4);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}
