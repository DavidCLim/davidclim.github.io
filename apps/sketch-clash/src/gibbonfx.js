// Gibbondore The Great: how he fights, and what his magic does to the world.
// Like the original's ape he goes straight in and hits the ground hard enough to send everyone flying; being a gibbon
// he also swings himself across the gap in one great leap, and being a wizard he throws stars from his staff on the way.
import { TAU, K, FEET } from './config.js?v=543';
import { drawArcLine } from './sprites.js?v=543';

const rand = (a, b) => a + Math.random() * (b - a);
const lerp = (a, b, t) => a + (b - a) * t;
// where the orb of his staff is as he lets a spell go, in his own art px
const ORB = { x: 96, y: -42 };

export function resetGibbonFx(world) {
  world.storms = [];
  world.stars = [];
  world.quakes = [];
  world.glints = [];
}

function glints(world, x, y, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU;
    const sp = speed * (0.4 + Math.random() * 0.8);
    world.glints.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - speed * 0.3, age: 0, life: 0.25 + Math.random() * 0.35 });
  }
}

// both fists and the staff come down: everyone close is flattened and flung
function slam(world, u, big) {
  const d = u.def;
  const m = d.slam;
  const cx = u.x + u.facing * d.reach * (big > 1 ? 0.45 : 0.85);
  const cy = u.y;
  const radius = m.radius * big;
  world.eachEnemyNear(u.side, cx, cy, radius + 14, (o) => {
    const dx = o.x - cx;
    const dy = o.y - cy;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > radius + o.def.radius) return;
    const share = Math.max(0.4, 1 - dist / (radius + o.def.radius));
    if (!o.def.noKnock) {
      o.kx += (dx / dist) * m.knock * share;
      o.ky += (dy / dist) * m.knock * share;
    }
    world.hurt(o, m.damage * big * share * rand(0.9, 1.1), o.x, o.y, undefined, u);
  });
  world.hitProps(cx, cy, radius * 0.6, m.damage);
  world.quakes.push({ x: cx, y: cy + FEET, r: radius, age: 0, life: 1.4, seed: Math.random() * TAU });
  // the beige cloud the original's ape throws up
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + Math.random() * 0.3;
    world.puffs.push({ x: cx + Math.cos(a) * radius * 0.3, y: cy + FEET - 1 + Math.sin(a) * radius * 0.12, vx: Math.cos(a) * radius * rand(1.6, 2.4), vy: Math.sin(a) * radius * 0.8 - rand(2, 9), age: 0, life: rand(0.45, 0.75), size: rand(2, 3.6), dust: true });
  }
  glints(world, cx, cy + FEET - 3, 12, 95);
  if (world.sfx) world.sfx('slam', cx);
}

// three stars off the end of his staff, each after its own mark where there are enough to go round
function throwStars(world, u) {
  const d = u.def;
  const m = d.spell;
  const t = u.target;
  if (!t) return;
  const near = [];
  world.eachEnemyNear(u.side, t.x, t.y, 70, (o) => near.push(o));
  if (!near.length) near.push(t);
  near.sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y));
  const x = u.x + u.facing * ORB.x * K * d.scale;
  const y = u.y + FEET + (ORB.y * K - FEET) * d.scale;
  const ahead = Math.atan2(t.y - y, t.x - x);
  for (let i = 0; i < m.bolts; i++) {
    // they fan out as they leave, then swing round onto their marks
    const a = ahead + (i - (m.bolts - 1) / 2) * 0.75 - 0.18 * u.facing;
    world.stars.push({ x, y, vx: Math.cos(a) * m.speed * 0.8, vy: Math.sin(a) * m.speed * 0.8, o: near[i % near.length], side: u.side, owner: u, wait: i * 0.07, age: 0, trail: [], spin: Math.random() * TAU });
  }
  glints(world, x, y, 9, 70);
  if (world.sfx) world.sfx('magic', x);
}

function burst(world, s) {
  const m = s.owner.def.spell;
  world.eachEnemyNear(s.side, s.x, s.y, m.blast + 20, (o) => {
    const dx = o.x - s.x;
    const dy = o.y - 2 - s.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > m.blast + o.def.radius) return;
    const share = 1 - 0.5 * (dist / (m.blast + o.def.radius));
    if (!o.def.noKnock) {
      o.kx += (dx / dist) * 120 * share;
      o.ky += (dy / dist) * 120 * share;
    }
    world.hurt(o, m.damage * share, o.x, o.y, 'blast', s.owner);
  });
  world.hitProps(s.x, s.y + 8, m.blast, m.damage);
  world.quakes.push({ x: s.x, y: s.y, r: m.blast * 1.3, age: 0, life: 0.34, air: true });
  glints(world, s.x, s.y, 8, 85);
}

// ---------------------------------------------------------------- the storm
// He beats the ground with his staff twice and raises it, and lightning leaps off its orb to the few enemies nearest
// him, one hard on the heels of another, each ending in the same burst as one of his stars.
export const STORM = { tap1: 0.36, tap2: 0.8, strike: 0.9, time: 1.68 };
const LEAD = 0.14; // after the second blow, the moment it takes him to get the staff up
const GAP = 0.09; // between one bolt and the next
const GLOW = 0.36; // how long each is seen (as long as the Wizard's)

// where the end of his staff lands in the slam pose
function staffEnd(u) {
  return { x: u.x + u.facing * 92 * K * u.def.scale, y: u.y + FEET };
}

function tap(world, u, big) {
  const at = staffEnd(u);
  glints(world, at.x, at.y - 3, big ? 14 : 8, 90);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    world.puffs.push({ x: at.x + Math.cos(a) * 4, y: at.y + Math.sin(a) * 2, vx: Math.cos(a) * 34, vy: Math.sin(a) * 11 - 5, age: 0, life: 0.4, size: 1.8 + Math.random(), dust: true });
  }
  if (world.sfx) world.sfx('slam', at.x);
}

// where the orb of his staff is as he holds it to the sky
function raisedOrb(u) {
  return { x: u.x + u.facing * 17 * K * u.def.scale, y: u.y + FEET + (-124 * K - FEET) * u.def.scale };
}

function callDown(world, u) {
  const m = u.def.storm;
  const all = [];
  world.eachEnemyNear(u.side, u.x, u.y, m.range + 40, (o) => {
    if (Math.hypot(o.x - u.x, o.y - u.y) <= m.range + o.def.radius) all.push(o);
  });
  all.sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y));
  const bolts = all.slice(0, m.targets).map((o, i) => ({ o, x: o.x, y: o.y, at: LEAD + i * GAP, struck: false, seed: Math.floor(Math.random() * 9000) }));
  if (!bolts.length) return;
  world.storms.push({ bolts, age: 0, life: LEAD + (bolts.length - 1) * GAP + GLOW, owner: u, orb: raisedOrb(u) });
}

function stepStorm(world, u, dt) {
  const before = u.stormT;
  u.stormT += dt;
  if (before < STORM.tap1 && u.stormT >= STORM.tap1) tap(world, u, false);
  if (before < STORM.tap2 && u.stormT >= STORM.tap2) tap(world, u, true);
  if (before < STORM.strike && u.stormT >= STORM.strike) callDown(world, u);
  if (u.stormT >= STORM.time) u.stormT = null;
}

function stepStorms(world, dt) {
  for (const s of world.storms) {
    s.age += dt;
    // the bolts stay on the orb while he has hold of it
    if (!s.owner.dead) s.orb = raisedOrb(s.owner);
    for (const bolt of s.bolts) {
      if (bolt.struck || s.age < bolt.at) continue;
      bolt.struck = true;
      const o = bolt.o;
      bolt.x = o.x;
      bolt.y = o.y;
      if (!o.dead) world.hurt(o, s.owner.def.storm.damage * rand(0.9, 1.1), o.x, o.y, 'blast', s.owner);
      world.hitProps(o.x, o.y, 6, s.owner.def.storm.damage * 0.5);
      // it ends just as one of his stars does: the same ring and flash of a star, and the same gold sparks
      world.quakes.push({ x: o.x, y: o.y - 2, r: 13, age: 0, life: 0.34, air: true });
      glints(world, o.x, o.y - 2, 8, 85);
      glints(world, s.orb.x, s.orb.y, 5, 70);
      if (world.sfx) world.sfx('zap', o.x);
    }
  }
  if (world.storms.some((s) => s.age >= s.life)) world.storms = world.storms.filter((s) => s.age < s.life);
}

// the Wizard's lightning in the gold of his stars, leaping from his staff
const GOLD_ARC = [['255, 210, 40', 0.3, 6.5], ['250, 188, 10', 0.9, 3], ['255, 255, 232', 1, 1.1]];

function drawStormAir(ctx, s) {
  for (const b of s.bolts) {
    const since = s.age - b.at;
    if (!b.struck || since < 0 || since >= GLOW) continue;
    drawArcLine(ctx, [[s.orb.x, s.orb.y], [b.x, b.y - 2]], since, b.seed, Math.min(1, (GLOW - since) / 0.2), GOLD_ARC);
  }
}

export function stepGibbon(world, u, dt) {
  const d = u.def;
  u.cdT -= dt;
  u.leapCd = (u.leapCd === undefined ? 0.7 : u.leapCd) - dt;
  u.spellCd = (u.spellCd === undefined ? 0.5 : u.spellCd) - dt;
  u.stormCd = (u.stormCd === undefined ? d.storm.first : u.stormCd) - dt;
  u.castFlash = Math.max(0, (u.castFlash || 0) - dt);
  u.landT = Math.max(0, (u.landT || 0) - dt);

  // in mid air: nothing steers or shoves him until he comes down
  if (u.leap) {
    const l = u.leap;
    l.t += dt;
    const p = Math.min(1, l.t / d.leap.time);
    u.x = lerp(l.x0, l.x1, p);
    u.y = lerp(l.y0, l.y1, p);
    u.alt = Math.max(0.001, Math.sin(Math.PI * p));
    // a trail of gold sparks hangs in the air behind him
    glints(world, u.x - u.facing * 9 + rand(-5, 5), u.y - u.alt * d.leap.height + rand(-8, 8), 1, 34);
    u.kx = u.ky = 0;
    u.pose = 1;
    if (p >= 1) {
      u.leap = null;
      u.alt = 0;
      u.landT = 0.4;
      u.cdT = Math.max(u.cdT, rand(d.slam.cooldown[0], d.slam.cooldown[1]));
      slam(world, u, 1.15);
    }
    return;
  }

  const t = world.acquire(u, dt);
  // in the middle of calling down the storm he stands where he is
  if (u.stormT !== null && u.stormT !== undefined) {
    stepStorm(world, u, dt);
    u.pose = 1;
    return;
  }
  if (u.slamT > 0) {
    u.slamT -= dt;
    // the blow lands as his fists reach the ground
    if (u.slamHit && u.slamT <= d.slam.time * 0.42) {
      u.slamHit = false;
      slam(world, u, 1);
    }
  } else if (u.castT > 0) {
    u.castT -= dt;
    if (u.castT <= 0) {
      u.castFlash = 0.28;
      throwStars(world, u);
    }
  } else if (u.landT <= 0) {
    if (t) {
      const dx = t.x - u.x;
      const dy = t.y - u.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
      const reach = d.reach + t.def.radius * 0.5;
      if (u.stormCd <= 0 && dist <= d.storm.range) {
        u.stormT = 0;
        u.stormCd = STORM.time + rand(d.storm.cooldown[0], d.storm.cooldown[1]);
      } else if (dist <= reach) {
        if (u.cdT <= 0) {
          u.slamT = d.slam.time;
          u.slamHit = true;
          u.cdT = d.slam.time + rand(d.slam.cooldown[0], d.slam.cooldown[1]);
        }
      } else if (u.leapCd <= 0 && dist >= d.leap.min && dist <= d.leap.max) {
        u.leap = { t: 0, x0: u.x, y0: u.y, x1: t.x - (dx / dist) * reach * 0.55, y1: t.y - (dy / dist) * reach * 0.55 };
        u.leapCd = d.leap.cooldown * rand(0.85, 1.15);
        if (world.sfx) world.sfx('whoosh', u.x);
      } else if (u.spellCd <= 0 && dist <= d.spell.range && dist > reach * 1.6) {
        u.castT = d.spell.cast;
        u.spellCd = d.spell.cast + rand(d.spell.cooldown[0], d.spell.cooldown[1]);
      } else {
        const s = d.speed * u.speedMul * dt;
        u.x += (dx / dist) * s;
        u.y += (dy / dist) * s;
        u.moving = true;
      }
    } else world.marchStep(u, dt, d.speed * u.speedMul * 0.85);
  }
  if (u.moving) u.anim += dt * 7.3;
  u.pose = u.target || u.moving ? Math.min(1, u.pose + dt * 6) : Math.max(0, u.pose - dt * 5);
}

export function stepGibbonFx(world, dt) {
  stepStorms(world, dt);
  for (const s of world.stars) {
    if (s.wait > 0) {
      s.wait -= dt;
      continue;
    }
    s.age += dt;
    const m = s.owner.def.spell;
    if (!s.o || s.o.dead) {
      let best = null;
      let bd = 90;
      world.eachEnemyNear(s.side, s.x, s.y, 90, (o) => {
        const dist = Math.hypot(o.x - s.x, o.y - s.y);
        if (dist < bd) {
          bd = dist;
          best = o;
        }
      });
      s.o = best;
    }
    if (s.o) {
      const dx = s.o.x - s.x;
      const dy = s.o.y - 2 - s.y;
      const dist = Math.hypot(dx, dy) || 1;
      // the longer it flies the harder it turns, so it can't circle for ever
      const f = Math.min(1, dt * (4 + s.age * 22));
      s.vx += ((dx / dist) * m.speed - s.vx) * f;
      s.vy += ((dy / dist) * m.speed - s.vy) * f;
    }
    s.trail.push([s.x, s.y]);
    if (s.trail.length > 9) s.trail.shift();
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.spin += dt * 13;
    if ((s.o && Math.hypot(s.o.x - s.x, s.o.y - 2 - s.y) <= s.o.def.radius + 3) || s.age > 1.5) {
      s.dead = true;
      burst(world, s);
    }
  }
  if (world.stars.some((s) => s.dead)) world.stars = world.stars.filter((s) => !s.dead);
  for (const q of world.quakes) q.age += dt;
  for (const g of world.glints) {
    g.age += dt;
    g.x += g.vx * dt;
    g.y += g.vy * dt;
    g.vx *= 0.94;
    g.vy = g.vy * 0.94 + 90 * dt;
  }
  const live = (o) => o.age < o.life;
  if (!world.quakes.every(live)) world.quakes = world.quakes.filter(live);
  if (!world.glints.every(live)) world.glints = world.glints.filter(live);
}

function ring(ctx, x, y, rx, ry, col, wide) {
  ctx.strokeStyle = col;
  ctx.lineWidth = wide;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.stroke();
}

function fivePoint(ctx, x, y, r, turn) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = turn + (i / 10) * TAU;
    const k = i % 2 ? r * 0.45 : r;
    if (i) ctx.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
    else ctx.moveTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  ctx.closePath();
}

// a number from 0 to 1 that is always the same for the same blow and the same n, so the break holds its shape
const chance = (seed, n) => {
  const v = Math.sin(seed * 91.7 + n * 12.9898) * 43758.5453;
  return v - Math.floor(v);
};

// a jagged split running through these points, `wide` where it starts and closing to nothing at its end
function split(ctx, pts, wide) {
  const last = pts.length - 1;
  const side = (i, s) => {
    const [ax, ay] = pts[Math.max(0, i - 1)];
    const [bx, by] = pts[Math.min(last, i + 1)];
    const d = Math.hypot(bx - ax, by - ay) || 1;
    const w = (wide / 2) * (1 - i / last) * s;
    return [pts[i][0] - ((by - ay) / d) * w, pts[i][1] + ((bx - ax) / d) * w];
  };
  ctx.moveTo(...side(0, 1));
  for (let i = 1; i <= last; i++) ctx.lineTo(...side(i, 1));
  for (let i = last - 1; i >= 0; i--) ctx.lineTo(...side(i, -1));
  ctx.closePath();
}

// under the units: the ground he has struck, burst open. Splits run out from a broken hollow, gold light still in them,
// slabs of earth are thrown up and drop back round it, and a ring of light races out across the lot
export function drawGibbonGround(ctx, world) {
  for (const q of world.quakes) {
    if (q.air) continue;
    const p = q.age / q.life;
    const out = 1 - (1 - Math.min(1, p * 3)) ** 3;
    const fade = p < 0.65 ? 1 : (1 - p) / 0.35;
    const grow = Math.min(1, p * 9);
    const lines = [];
    for (let i = 0; i < 8; i++) {
      const a = q.seed + (i / 8) * TAU + (chance(q.seed, i) - 0.5) * 0.45;
      const len = q.r * (0.7 + chance(q.seed, i + 20) * 0.55) * grow;
      const pts = [[q.x, q.y]];
      for (let j = 1; j <= 4; j++) {
        const bend = j < 4 ? (j % 2 ? 1 : -1) * len * (0.05 + chance(q.seed, i * 7 + j) * 0.09) : 0;
        const far = (len * j) / 4;
        pts.push([q.x + Math.cos(a) * far - Math.sin(a) * bend, q.y + (Math.sin(a) * far + Math.cos(a) * bend) * 0.45]);
      }
      lines.push({ pts, wide: 4.6 });
      if (i % 2 === 0) {
        // a smaller split forking off it
        const fork = a + (chance(q.seed, i + 40) < 0.5 ? -0.8 : 0.8);
        const [fx, fy] = pts[2];
        lines.push({ pts: [[fx, fy], [fx + Math.cos(fork) * len * 0.18, fy + Math.sin(fork) * len * 0.08], [fx + Math.cos(fork - 0.25) * len * 0.34, fy + Math.sin(fork - 0.25) * len * 0.16]], wide: 2.2 });
      }
    }
    ctx.save();
    ctx.globalAlpha = fade * 0.85;
    ctx.fillStyle = '#4b3626';
    ctx.beginPath();
    for (const l of lines) split(ctx, l.pts, l.wide);
    // the hollow in the middle
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU;
      const r = q.r * grow * (0.17 + chance(q.seed, i + 60) * 0.13);
      if (i) ctx.lineTo(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r * 0.45);
      else ctx.moveTo(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r * 0.45);
    }
    ctx.closePath();
    ctx.fill();
    // the light left in it, dying away
    const glow = Math.max(0, 1 - p * 2.2);
    if (glow > 0) {
      ctx.globalAlpha = glow;
      ctx.fillStyle = '#ffc238';
      ctx.beginPath();
      for (const l of lines) split(ctx, l.pts, l.wide * 0.45);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(q.x, q.y, q.r * 0.13 * grow, q.r * 0.06 * grow, 0, 0, TAU);
      ctx.fillStyle = '#ffe9a0';
      ctx.fill();
    }
    // slabs thrown up, turning as they go, that lie where they fall
    const hop = Math.min(1, p * 2.6);
    ctx.globalAlpha = fade;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 1.5 * K;
    for (let i = 0; i < 10; i++) {
      const a = q.seed * 1.7 + (i / 10) * TAU + chance(q.seed, i + 80) * 0.5;
      const far = q.r * (0.2 + (0.35 + chance(q.seed, i + 90) * 0.55) * hop);
      const up = Math.sin(hop * Math.PI) * (7 + chance(q.seed, i + 100) * 17);
      const size = 2 + chance(q.seed, i + 110) * 2.8;
      const turn = chance(q.seed, i + 120) * TAU + hop * (i % 2 ? 5 : -5);
      const x = q.x + Math.cos(a) * far;
      const y = q.y + Math.sin(a) * far * 0.45;
      ctx.fillStyle = 'rgba(60, 44, 32, 0.25)';
      ctx.beginPath();
      ctx.ellipse(x, y + 1, size, size * 0.4, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      for (let j = 0; j < 5; j++) {
        const at = turn + (j / 5) * TAU;
        const r = size * (0.7 + chance(q.seed, i * 5 + j + 130) * 0.55);
        if (j) ctx.lineTo(x + Math.cos(at) * r, y - up + Math.sin(at) * r * 0.75);
        else ctx.moveTo(x + Math.cos(at) * r, y - up + Math.sin(at) * r * 0.75);
      }
      ctx.closePath();
      ctx.fillStyle = i % 3 ? '#c2a27c' : '#9b7b5a';
      ctx.fill();
      ctx.strokeStyle = '#4b3626';
      ctx.stroke();
    }
    ctx.restore();
    if (p < 0.4) {
      const k = 1 - p / 0.4;
      ring(ctx, q.x, q.y, q.r * (0.25 + 0.95 * out), q.r * (0.25 + 0.95 * out) * 0.4, `rgba(255, 190, 48, ${0.9 * k})`, 3.4 * k + 0.5);
      ring(ctx, q.x, q.y, q.r * (0.18 + 0.72 * out), q.r * (0.18 + 0.72 * out) * 0.4, `rgba(255, 246, 200, ${0.9 * k})`, 1.2);
    }
  }
}

// over the units: his stars, where they burst, and the gold sparks
export function drawGibbonAir(ctx, world) {
  ctx.save();
  for (const s of world.storms) drawStormAir(ctx, s);
  ctx.restore();
  for (const s of world.stars) {
    if (s.wait > 0) continue;
    for (let i = 0; i < s.trail.length; i++) {
      const k = (i + 1) / s.trail.length;
      ctx.fillStyle = `rgba(255, ${Math.round(150 + 80 * k)}, 50, ${0.75 * k})`;
      ctx.beginPath();
      ctx.arc(s.trail[i][0], s.trail[i][1], 0.6 + 2 * k, 0, TAU);
      ctx.fill();
    }
    ctx.lineJoin = 'round';
    fivePoint(ctx, s.x, s.y, 4.6, s.spin);
    ctx.fillStyle = '#ffd23c';
    ctx.strokeStyle = '#b86a0c';
    ctx.lineWidth = 0.9;
    ctx.fill();
    ctx.stroke();
    fivePoint(ctx, s.x, s.y, 2.2, s.spin);
    ctx.fillStyle = '#fffbe0';
    ctx.fill();
  }
  for (const q of world.quakes) {
    if (!q.air) continue;
    const p = q.age / q.life;
    const r = q.r * (0.3 + 0.8 * (1 - (1 - p) ** 2));
    ring(ctx, q.x, q.y, r, r, `rgba(255, 184, 40, ${0.95 * (1 - p)})`, 2.6 * (1 - p) + 0.4);
    ctx.fillStyle = `rgba(255, 236, 150, ${0.85 * (1 - p)})`;
    fivePoint(ctx, q.x, q.y, r * 0.9, p * 2.4);
    ctx.fill();
  }
  // (the gold sparks, gathered by brightness and each lot drawn in one go)
  const lots = [null, null, null, null, null];
  for (const g of world.glints) {
    const bright = Math.ceil(Math.max(0, 1 - (g.age / g.life) ** 2) * 4);
    if (!bright) continue;
    const path = lots[bright] || (lots[bright] = new Path2D());
    path.moveTo(g.x - g.vx * 0.024, g.y - g.vy * 0.024);
    path.lineTo(g.x, g.y);
  }
  ctx.lineCap = 'round';
  lots.forEach((path, bright) => {
    if (!path) return;
    for (const [rgb, wide] of [['236, 150, 20', 1.8], ['255, 240, 170', 0.8]]) {
      ctx.strokeStyle = `rgba(${rgb}, ${bright / 4})`;
      ctx.lineWidth = wide;
      ctx.stroke(path);
    }
  });
}
