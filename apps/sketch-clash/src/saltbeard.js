import { TAU, FEET } from './config.js?v=431';
import { WATER } from './terrain.js?v=431';
import { tooHeavy } from './bubble.js?v=431';

// Captain Saltbeard's own tricks, on top of the cutlass that sweeps in front of him (world.stepBeast does that, as it does
// for the skeletons and the giant). They are rare, and each holds him still while he gets it ready:
//   broadside   he wheels out a little cannon and sends a few shells arcing down on the thickest knot of them; each throws
//               everyone round it back, and leaves a small puddle of water
//   the anchor  he flings his anchor on its chain at the strongest one in reach and hauls them all the way in to him
//   the crew    he whistles and a few deckhands come up out of the ground in splashes
// And in water he is not slowed the way the rest are, and slowly heals.

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (q) => {
  const c = q < 0 ? 0 : q > 1 ? 1 : q;
  return c * c * (3 - 2 * c);
};
const prey = (o) => !o.dead && !o.buried && o.popT == null && !(o.perch && o.perch.state !== 'walk');
const hash = (a, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const INK = 'rgba(8, 78, 32, 0.9)';

export function resetSaltFx(world) {
  world.sbFx = []; // shells, anchors, ripples and splashes
  world.sbCasts = []; // captains mid-trick (for what is drawn beside them)
  world.sbPools = 0; // puddles made so far this battle
}

// ---------------------------------------------------------------- choosing and casting
// the thickest knot of them in reach: { o, n }
function densest(world, u, range, radius) {
  let best = null;
  let score = 0;
  world.eachEnemyNear(u.side, u.x, u.y, range, (p) => {
    if (!prey(p) || Math.hypot(p.x - u.x, p.y - u.y) > range) return;
    let n = 0;
    world.eachEnemyNear(u.side, p.x, p.y, radius, (q) => {
      if (prey(q) && Math.hypot(q.x - p.x, q.y - p.y) < radius) n++;
    });
    if (p.def.hp > 1000) n += 2;
    if (n > score) {
      score = n;
      best = p;
    }
  });
  return best ? { o: best, n: score } : null;
}

// the strongest one he can haul in
function strongest(world, u, m) {
  let best = null;
  let hp = 0;
  world.eachEnemyNear(u.side, u.x, u.y, m.range, (p) => {
    if (!prey(p) || p.swept || p.latched || p.def.noKnock || tooHeavy(p) || p.def.hp > m.heavy) return;
    const d = Math.hypot(p.x - u.x, p.y - u.y);
    if (d > m.range || d < m.min) return;
    if (p.hp > hp) {
      hp = p.hp;
      best = p;
    }
  });
  return best;
}

function begin(world, u, type, spec, extra) {
  const s = u.sb;
  s[type] = rand(spec.cooldown[0], spec.cooldown[1]);
  s.cast = { type, t: 0, wind: spec.wind, after: spec.after, spec, fired: false, shots: 0, ...extra };
  if (extra.face) u.facing = extra.face;
  if (!world.sbCasts.includes(u)) world.sbCasts.push(u);
  if (world.sfx) world.sfx(type === 'crew' ? 'summon' : 'clink', u.x);
}

export function stepSaltbeard(world, u, dt) {
  const d = u.def;
  const s = u.sb || (u.sb = { cannon: d.cannon.first, anchor: d.anchor.first, crew: d.crew.first, cast: null, ripple: 0 });
  s.cannon -= dt;
  s.anchor -= dt;
  s.crew -= dt;
  const wet = !!(world.terrain.at(u.x, u.y + FEET) & WATER);
  u.wet = wet;
  if (wet && u.hp < d.hp) u.hp = Math.min(d.hp, u.hp + d.hp * d.sea.heal * dt);
  // (he has moved if he is not where he was; u.moving is cleared before this is called)
  const moved = s.lx !== undefined && Math.hypot(u.x - s.lx, u.y - s.ly) > 0.2;
  s.lx = u.x;
  s.ly = u.y;
  if (wet && moved) {
    s.ripple -= dt;
    if (s.ripple <= 0) {
      s.ripple = 0.28;
      world.sbFx.push({ type: 'ripple', x: u.x, y: u.y + FEET + 1, age: 0, life: 0.7 });
    }
  }
  const c = s.cast;
  if (c) {
    c.t += dt;
    u.pose = 1;
    u.moving = false;
    cast(world, u, c, dt);
    const total = c.type === 'cannon' ? c.wind + (c.spec.shells - 1) * c.spec.gap + c.after : c.wind + c.after;
    if (c.t >= total) {
      s.cast = null;
      world.sbCasts = world.sbCasts.filter((k) => k !== u);
    } else return;
  }
  const t = u.target;
  if (t && !t.dead && !u.disarmed) {
    // the anchor: someone strong, out of arm's reach
    if (s.anchor <= 0) {
      const v = strongest(world, u, d.anchor);
      if (v) {
        begin(world, u, 'anchor', d.anchor, { victim: v, face: v.x > u.x ? 1 : -1 });
        return;
      }
      s.anchor = 0.6;
    }
    // the broadside: a crowd, in range
    if (s.cannon <= 0) {
      const b = densest(world, u, d.cannon.range, 44);
      if (b && b.n >= 2 && Math.hypot(b.o.x - u.x, b.o.y - u.y) > 60) {
        begin(world, u, 'cannon', d.cannon, { x: b.o.x, y: b.o.y, face: b.o.x > u.x ? 1 : -1 });
        return;
      }
      s.cannon = 0.6;
    }
    // the crew
    if (s.crew <= 0) {
      const have = world.units.reduce((n, k) => n + (k.owner === u && !k.dead ? 1 : 0), 0);
      if (have <= d.crew.most - d.crew.count) {
        begin(world, u, 'crew', d.crew, { face: t.x > u.x ? 1 : -1 });
        return;
      }
      s.crew = 1;
    }
  }
  // otherwise he is a swordsman: the cutlass (and the water does not slow him: see `swim` in config.js)
  world.stepBeast(u, dt);
}

// what a trick does, as it goes
function cast(world, u, c, dt) {
  const sp = c.spec;
  if (c.type === 'cannon') {
    // (a shell for every `gap` seconds once the cannon is out)
    while (c.shots < sp.shells && c.t >= c.wind + c.shots * sp.gap) {
      c.shots++;
      const face = c.face || u.facing;
      const mx = u.x + face * 34;
      const my = u.y + FEET - 9;
      const a = Math.random() * TAU;
      const r = Math.random() * sp.scatter;
      const tx = clamp(c.x + Math.cos(a) * r, 12, world.w - 12);
      const ty = clamp(c.y + Math.sin(a) * r * 0.6, 24, world.h - 14);
      world.sbFx.push({ type: 'shell', owner: u, side: u.side, x0: mx, y0: my, x1: tx, y1: ty, age: 0, life: sp.fly, spec: sp });
      c.kick = c.t;
      world.sbFx.push({ type: 'puff', x: mx + face * 8, y: my - 2, age: 0, life: 0.4 });
      if (world.sfx) world.sfx('boom', u.x);
    }
    return;
  }
  if (c.fired || c.t < c.wind) return;
  c.fired = true;
  if (c.type === 'anchor') {
    const v = c.victim;
    if (!v || !prey(v)) return;
    world.sbFx.push({ type: 'anchor', owner: u, side: u.side, victim: v, age: 0, life: 6, fly: sp.fly, phase: 'out', spec: sp, seed: rand(0, TAU), back: 0 });
    if (world.sfx) world.sfx('whoosh', u.x);
  } else if (c.type === 'crew') {
    for (let i = 0; i < sp.count; i++) {
      const a = (i / sp.count) * TAU + rand(-0.4, 0.4);
      const x = clamp(u.x + Math.cos(a) * rand(22, 34), 16, world.w - 16);
      const y = clamp(u.y + Math.sin(a) * rand(14, 22), 26, world.h - 26);
      const k = world.addUnit('deckhand', u.team, x, y);
      k.owner = u;
      k.rise = 0;
      k.facing = u.facing;
      world.sbFx.push({ type: 'splash', x, y: y + FEET, age: 0, life: 0.7 });
      for (let j = 0; j < 3; j++) {
        world.puffs.push({ x: x + (Math.random() - 0.5) * 8, y: y + FEET - 2, vx: (Math.random() - 0.5) * 24, vy: -rand(6, 16), age: 0, life: 0.8 + Math.random() * 0.5, size: 7 + Math.random() * 5, white: true });
      }
    }
    if (world.sfx) world.sfx('summon', u.x);
  }
}

// ---------------------------------------------------------------- what is in the air, each step
export function stepSaltFx(world, dt) {
  if (!world.sbFx.length) return;
  const keep = [];
  for (const f of world.sbFx) {
    f.age += dt;
    if (f.type === 'shell') {
      if (f.age >= f.life) {
        land(world, f);
        continue;
      }
    } else if (f.type === 'anchor') {
      if (!stepAnchor(world, f, dt)) continue;
    }
    if (f.age < f.life) keep.push(f);
  }
  world.sbFx = keep;
}

// a shell comes down: everyone round it is hurt and flung, and a puddle is left
function land(world, f) {
  const sp = f.spec;
  const u = f.owner;
  world.eachEnemyNear(f.side, f.x1, f.y1, sp.radius + 14, (p) => {
    if (!prey(p)) return;
    const dx = p.x - f.x1;
    const dy = p.y - f.y1;
    const far = Math.hypot(dx, dy);
    if (far > sp.radius + (p.def.radius || 6)) return;
    world.hurt(p, sp.damage * (1 - 0.4 * Math.min(1, far / sp.radius)) * rand(0.92, 1.08), p.x, p.y, undefined, u);
    if (!p.def.noKnock && !p.swept && !p.latched && !tooHeavy(p)) {
      const a = far > 1 ? Math.atan2(dy, dx) : rand(0, TAU);
      p.kx += Math.cos(a) * sp.knock;
      p.ky += Math.sin(a) * sp.knock * 0.7;
    }
  });
  if (world.hitProps) world.hitProps(f.x1, f.y1 + 4, sp.radius * 0.7, sp.damage);
  world.sbFx.push({ type: 'splash', x: f.x1, y: f.y1 + FEET, age: 0, life: 0.8, big: true });
  if (sp.pool && world.sbPools < 14) {
    world.sbPools++;
    world.terrain.begin('water', f.x1, f.y1 + FEET, sp.pool);
  }
  if (world.sfx) world.sfx('slam', f.x1);
}

// the anchor: out to the one it is thrown at, then they are dragged in on the chain, then it comes back. false when it is over
function stepAnchor(world, f, dt) {
  const u = f.owner;
  const v = f.victim;
  const sp = f.spec;
  if (u.dead || !v || !prey(v) || v.swept || v.latched) {
    f.back += dt;
    f.phase = 'back';
    return f.back < 0.2;
  }
  if (f.phase === 'out') {
    if (f.age >= f.fly) {
      f.phase = 'pull';
      world.hurt(v, sp.damage * rand(0.9, 1.1), v.x, v.y, undefined, u);
      if (world.sfx) world.sfx('hit', v.x);
    }
    return true;
  }
  if (f.phase === 'pull') {
    const dx = u.x + u.facing * sp.stop - v.x;
    const dy = u.y - v.y;
    const d = Math.hypot(dx, dy);
    v.kx = v.ky = 0;
    if (d > 3) {
      const step = Math.min(d, sp.pull * dt);
      v.x += (dx / d) * step;
      v.y += (dy / d) * step;
      v.moving = false;
    }
    if (d <= sp.stop * 0.4 + 3 || f.age > 3) {
      v.dazed = Math.max(v.dazed || 0, sp.daze);
      f.phase = 'back';
      world.sbFx.push({ type: 'splash', x: v.x, y: v.y + FEET, age: 0, life: 0.5 });
    }
    return true;
  }
  f.back += dt;
  return f.back < 0.2;
}

// ---------------------------------------------------------------- how he holds himself (read by his drawing)
// what he is doing with his hands: 'cannon' / 'anchor' / 'crew', and how far in it he is, 0..1 (or null)
export function saltPose(u) {
  const c = u.sb && u.sb.cast;
  if (!c) return null;
  return { type: c.type, w: clamp(c.t / c.wind, 0, 1), fired: c.fired || (c.type === 'cannon' && c.t >= c.wind), t: c.t };
}

// ---------------------------------------------------------------- drawing
function anchorShape(ctx, x, y, s, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [wide, col] of [[4.4, INK], [2.4, '#a6f08a']]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = wide;
    ctx.beginPath();
    ctx.arc(0, -2, 2.2, 0, TAU);
    ctx.moveTo(0, 0.2);
    ctx.lineTo(0, 15);
    ctx.moveTo(-4.4, 4);
    ctx.lineTo(4.4, 4);
    ctx.moveTo(-9, 9.6);
    ctx.quadraticCurveTo(-8, 17, 0, 16.6);
    ctx.quadraticCurveTo(8, 17, 9, 9.6);
    ctx.stroke();
  }
  ctx.restore();
}

function chain(ctx, x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0);
  const n = Math.max(2, Math.floor(d / 4.6));
  ctx.lineWidth = 1;
  ctx.strokeStyle = INK;
  ctx.fillStyle = '#a6f08a';
  for (let i = 1; i < n; i++) {
    const q = i / n;
    ctx.beginPath();
    ctx.ellipse(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q + Math.sin(q * Math.PI) * 3, 2.3, i % 2 ? 1.3 : 2.1, Math.atan2(y1 - y0, x1 - x0), 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
}

function cannonAt(ctx, x, y, face, out, kick) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(face, 1);
  ctx.globalAlpha *= out;
  const slide = -kick * 3;
  ctx.lineJoin = 'round';
  // the carriage and the barrel, tipped up a little
  ctx.fillStyle = 'rgba(28, 120, 56, 0.9)';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-9, -4, 18, 6, 1.6);
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.translate(slide, -5);
  ctx.rotate(-0.32);
  ctx.fillStyle = 'rgba(16, 90, 42, 0.92)';
  ctx.beginPath();
  ctx.roundRect(-7, -3.2, 20, 6.4, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#a6f08a';
  ctx.fillRect(10.4, -3.1, 2, 6.2);
  ctx.restore();
  // the wheels
  ctx.fillStyle = 'rgba(28, 120, 56, 0.9)';
  for (const wx of [-6, 6]) {
    ctx.beginPath();
    ctx.arc(wx, 3, 4.4, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c4ff78';
    ctx.beginPath();
    ctx.arc(wx, 3, 1.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(28, 120, 56, 0.9)';
  }
  ctx.restore();
}

// over the units
export function drawSaltAir(ctx, world) {
  if (!world.sbFx || (!world.sbFx.length && !world.sbCasts.length)) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const u of world.sbCasts) {
    const c = u.sb && u.sb.cast;
    if (!c || u.dead || c.type !== 'cannon') continue;
    const face = c.face || u.facing;
    const out = smooth(c.t / 0.4);
    const sinceKick = c.kick !== undefined ? clamp(1 - (c.t - c.kick) / 0.18, 0, 1) : 0;
    const fade = 1 - smooth((c.t - (c.wind + (c.spec.shells - 1) * c.spec.gap + 0.1)) / (c.after - 0.1));
    cannonAt(ctx, u.x + face * 30, u.y + FEET - 5, face, out * clamp(fade, 0, 1), sinceKick);
  }
  for (const f of world.sbFx) {
    if (f.type === 'shell') {
      const q = f.age / f.life;
      const x = f.x0 + (f.x1 - f.x0) * q;
      const gy = f.y0 + (f.y1 - f.y0) * q;
      const y = gy - Math.sin(q * Math.PI) * 80;
      // its shadow on the ground, and the ball
      ctx.fillStyle = 'rgba(10, 80, 30, 0.2)';
      ctx.beginPath();
      ctx.ellipse(x, gy + FEET * 0.2, 4.4 * (1 - 0.3 * Math.sin(q * Math.PI)), 2, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(16, 90, 42, 0.95)';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, 3.6, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.beginPath();
      ctx.arc(x - 1.1, y - 1.2, 1, 0, TAU);
      ctx.fill();
    } else if (f.type === 'puff') {
      const q = f.age / f.life;
      ctx.globalAlpha = 1 - q;
      ctx.fillStyle = 'rgba(200, 255, 170, 0.9)';
      ctx.beginPath();
      ctx.arc(f.x, f.y - q * 5, 3 + q * 6, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (f.type === 'splash' || f.type === 'ripple') {
      const q = f.age / f.life;
      const big = f.big ? 1.7 : f.type === 'ripple' ? 0.7 : 1;
      ctx.strokeStyle = `rgba(160, 225, 240, ${(1 - q) * 0.9})`;
      ctx.lineWidth = 1.6 * (1 - q) + 0.5;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y, (6 + 20 * q) * big, (3 + 10 * q) * big, 0, 0, TAU);
      ctx.stroke();
      if (f.type === 'splash') {
        // drops thrown up and falling
        ctx.fillStyle = `rgba(190, 236, 248, ${1 - q})`;
        for (let i = 0; i < (f.big ? 9 : 6); i++) {
          const a = (i / (f.big ? 9 : 6)) * TAU + hash(i, 2);
          const r = (6 + 14 * q) * big;
          ctx.beginPath();
          ctx.arc(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * 0.5 - Math.sin(q * Math.PI) * 14 * big, 1.5 * (1 - q * 0.5), 0, TAU);
          ctx.fill();
        }
      }
    } else if (f.type === 'anchor') {
      const u = f.owner;
      const v = f.victim;
      if (!v) continue;
      const hx = u.x + u.facing * 13;
      const hy = u.y - 6;
      let ax = v.x;
      let ay = v.y - 6;
      if (f.phase === 'out') {
        const q = smooth(f.age / f.fly);
        ax = hx + (v.x - hx) * q;
        ay = hy + (v.y - 6 - hy) * q;
      } else if (f.phase === 'back') {
        const q = smooth(f.back / 0.2);
        ax = v.x + (hx - v.x) * q;
        ay = v.y - 6 + (hy - v.y + 6) * q;
      }
      chain(ctx, hx, hy, ax, ay);
      anchorShape(ctx, ax, ay, 0.9, f.phase === 'out' ? f.age * 22 : 0);
    }
  }
  ctx.restore();
}
