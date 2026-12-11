// King Dracula's own tricks, on top of everything the Vampire does (vampire.js). They are rare, and big:
//   crimson nova   when they crowd him (or he is hurt) he rises off the ground, a sigil spinning under him and the ground
//                  cracking, lightning drawn in to him, then bursts: shock-rings sweep out, flinging everyone back
//   his court      every Vampire on the field, whatever side it was on, swears itself to him and goes over to his: they
//                  ring him round, follow him and fall on whoever comes near him (the same in a sandbox, where they take
//                  his side), until he falls and they go back to what they were
//   bat storm      he sends a great whirl of bats down on the thickest knot of them: a dark cyclone that drags them
//                  into it and tears at them for a few seconds, and he drinks some of what it takes
import { TAU, K, FEET } from './config.js?v=390';
import { tooHeavy } from './bubble.js?v=390';
import { drawBat } from './vampire.js?v=390';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (q) => {
  const c = q < 0 ? 0 : q > 1 ? 1 : q;
  return c * c * (3 - 2 * c);
};
const INK = '#1c1a22';
const FINE = 1.5 * K;
const prey = (o) => !o.dead && !o.buried && o.popT == null && !(o.perch && o.perch.state !== 'walk');
// the same number for the same seed, every time: so that what is drawn holds its shape from frame to frame
const hash = (a, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function resetKingFx(world) {
  world.kdFx = []; // novas and storms in progress
  world.kdCasts = []; // kings in the middle of casting (for what is drawn under and over them)
}

// ---------------------------------------------------------------- choosing and casting
function startCast(world, u, type, spec, extra) {
  const s = u.kd;
  s[type] = rand(spec.cooldown[0], spec.cooldown[1]);
  s.cast = { type, t: 0, wind: spec.wind, after: spec.after, fired: false, spec, ...extra };
  if (extra.face) u.facing = extra.face;
  if (!world.kdCasts.includes(u)) world.kdCasts.push(u);
  if (world.sfx) world.sfx('magic', u.x);
}

// the thickest knot of them in reach (or one big one): { o, n }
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

// false when he is free to walk and bite as the Vampire does
export function stepKing(world, u, dt, t) {
  const k = u.def.king;
  const s = u.kd || (u.kd = { nova: k.nova.first, storm: k.storm.first, cast: null });
  s.nova -= dt;
  s.storm -= dt;
  const c = s.cast;
  if (c) {
    c.t += dt;
    u.pose = 1;
    u.moving = false;
    if (!c.fired && c.t >= c.wind) {
      c.fired = true;
      fire(world, u, c);
    }
    if (c.t >= c.wind + c.after) s.cast = null;
    else return true;
  }
  if (!t || u.sip || u.dead) return false;
  if (Math.min(s.nova, s.storm) > 0) return false;
  // the nova: with a crowd on him, or badly hurt and anyone at all
  if (s.nova <= 0) {
    let near = 0;
    world.eachEnemyNear(u.side, u.x, u.y, k.nova.radius * 0.8, (p) => {
      if (prey(p) && Math.hypot(p.x - u.x, p.y - u.y) < k.nova.radius * 0.8) near++;
    });
    if (near >= k.nova.crowd || (near >= 1 && u.hp < u.def.hp * 0.6)) {
      startCast(world, u, 'nova', k.nova, { x: u.x, y: u.y, face: t.x > u.x ? 1 : -1 });
      return true;
    }
    s.nova = 0.4;
  }
  if (s.storm <= 0) {
    const b = densest(world, u, k.storm.range, k.storm.radius);
    if (b && b.n >= 2) {
      startCast(world, u, 'storm', k.storm, { x: b.o.x, y: b.o.y, aim: b.o, face: b.o.x > u.x ? 1 : -1 });
      return true;
    }
    s.storm = 0.5;
  }
  return false;
}

function fire(world, u, c) {
  const sp = c.spec;
  if (c.type === 'nova') {
    const cracks = [];
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU + rand(-0.2, 0.2);
      const pts = [];
      const len = sp.radius * rand(0.7, 1.05);
      for (let j = 1; j <= 7; j++) pts.push([(len * j) / 7, rand(-5, 5)]);
      cracks.push({ a, pts });
    }
    world.kdFx.push({ type: 'nova', owner: u, side: u.side, x: u.x, y: u.y, spec: sp, age: 0, life: sp.speed + 1.3, hit: new Set(), seed: rand(0, TAU), cracks, chunks: Array.from({ length: 14 }, () => ({ a: rand(0, TAU), v: rand(40, 95), up: rand(40, 85), s: rand(1.2, 2.4) })) });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU + rand(-0.15, 0.15);
      const v = rand(70, 130);
      world.vmBits.push({ bat: true, x: u.x, y: u.y - 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.55 - 10, seed: rand(0, TAU), size: rand(0.6, 0.95), age: 0, life: rand(0.7, 1.0) });
    }
    mistAt(world, u.x, u.y + FEET, 10, 36);
    if (world.sfx) {
      world.sfx('slam', u.x);
      world.sfx('whoosh', u.x);
    }
  } else if (c.type === 'storm') {
    const o = c.aim && prey(c.aim) ? c.aim : null;
    // (the swarm first streams over from him to the spot, and only then does the storm itself begin)
    world.kdFx.push({ type: 'storm', owner: u, side: u.side, x: o ? o.x : c.x, y: o ? o.y : c.y, from: { x: u.x, y: u.y - 22 }, spec: sp, age: 0, fly: 0.45, life: sp.time + 0.45, tick: 0.12, seed: rand(0, TAU), dir: Math.random() < 0.5 ? 1 : -1, marks: [] });
    mistAt(world, u.x, u.y - 18, 5, 14);
    if (world.sfx) {
      world.sfx('whoosh', u.x);
      world.sfx('magic', u.x);
    }
  }
}

// a puff of bats and a ring of red where he turns into a flock, lands, or sinks his fangs in (the Vampire has none of it)
export function kingPuff(world, x, y, big) {
  world.kdFx.push({ type: 'ring', x, y, age: 0, life: big ? 0.55 : 0.4, big });
  mistAt(world, x, y + FEET * 0.5, big ? 7 : 3, big ? 16 : 8);
  if (big) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + rand(-0.3, 0.3);
      world.vmBits.push({ bat: true, x, y: y - 4, vx: Math.cos(a) * rand(50, 90), vy: Math.sin(a) * rand(30, 55) - 12, seed: rand(0, TAU), size: rand(0.5, 0.75), age: 0, life: rand(0.4, 0.65) });
    }
  }
}

// ---------------------------------------------------------------- what the casts do, each step
function heal(u, amount) {
  if (u.dead || amount <= 0) return;
  u.hp = Math.min(u.def.hp, u.hp + amount);
  u.vmHp = u.hp;
}

function mistAt(world, x, y, n, wide = 5) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU);
    world.vmBits.push({ mist: true, x: x + Math.cos(a) * rand(0, wide), y, vx: Math.cos(a) * rand(10, 30), vy: -rand(6, 18), size: rand(3, 6), age: 0, life: rand(0.25, 0.5) });
  }
}

// ---------------------------------------------------------------- his court
function swear(world, u, k) {
  u.vmOrig = { team: u.team, side: u.side };
  u.team = k.team;
  u.side = k.side;
  u.liege = k;
  u.target = null;
  mistAt(world, u.x, u.y, 4, 10);
  if (world.sfx) world.sfx('magic', u.x);
}

function forsake(u) {
  if (u.vmOrig) {
    u.team = u.vmOrig.team;
    u.side = u.vmOrig.side;
  }
  u.vmOrig = null;
  u.liege = null;
  u.slot = null;
  u.target = null;
}

// who is a Vampire's liege, and where in the ring round him he stands
function courtStep(world) {
  const kings2 = world.units.filter((u) => u.species === 'kingdracula' && !u.dead);
  const ring = new Map();
  for (const u of world.units) {
    if (u.species !== 'vampire' || u.dead) continue;
    if (u.liege && (u.liege.dead || !kings2.includes(u.liege))) forsake(u);
    if (!u.liege) {
      // (not while the world is only being set up, nor in the middle of a bite or a flight)
      if (!kings2.length || !world.live || u.sip || u.flight || u.latched || u.sipped || u.swept) continue;
      let best = null;
      let far = Infinity;
      for (const k of kings2) {
        const d = Math.hypot(k.x - u.x, k.y - u.y);
        if (d < far) {
          far = d;
          best = k;
        }
      }
      swear(world, u, best);
    }
    if (!ring.has(u.liege)) ring.set(u.liege, []);
    ring.get(u.liege).push(u);
  }
  for (const [k, members] of ring) {
    members.sort((a, b) => a.id - b.id);
    const n = members.length;
    // (far enough out that they are not shoulder to shoulder, and wider the more of them there are)
    const R = Math.max(54, (n * 17) / TAU);
    members.forEach((u, i) => {
      u.slot = { a: (i / n) * TAU - Math.PI / 2, R };
    });
  }
}

// A sworn Vampire's turn: true if he has spent it, false if he is free to fight whoever it is he has.
// With nobody near the king he goes to his place in the ring and stands there; with somebody he falls on them.
export function guard(world, u, dt) {
  const k = u.liege;
  if (!k || !u.slot) return false;
  const kd = Math.hypot(u.x - k.x, u.y - k.y);
  const closeToKing = (o) => !o.dead && !o.buried && Math.hypot(o.x - k.x, o.y - k.y) < 190;
  if (!(u.target && closeToKing(u.target))) {
    // the nearest of them to the king
    let best = null;
    let far = Infinity;
    world.eachEnemyNear(k.side, k.x, k.y, 190, (o) => {
      if (o.buried || o.popT != null) return;
      const d = Math.hypot(o.x - k.x, o.y - k.y);
      if (d < far) {
        far = d;
        best = o;
      }
    });
    u.target = best;
  }
  if (u.target && kd < 260) return false;
  // back to his place
  const sx = clamp(k.x + Math.cos(u.slot.a) * u.slot.R, 12, world.w - 12);
  const sy = clamp(k.y + Math.sin(u.slot.a) * u.slot.R * 0.8, 24, world.h - 14);
  const dx = sx - u.x;
  const dy = sy - u.y;
  const d = Math.hypot(dx, dy);
  if (d > 3) {
    const sp = u.def.speed * u.speedMul * (d > 60 ? 1.5 : 1.1);
    const step = Math.min(d, sp * dt);
    u.x += (dx / d) * step;
    u.y += (dy / d) * step;
    u.moving = true;
    u.anim += dt * 7.3;
    if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
    u.pose = Math.min(1, u.pose + dt * 6);
  } else {
    u.moving = false;
    // (standing guard, facing outwards)
    u.facing = u.x >= k.x ? 1 : -1;
    u.pose = Math.max(0, u.pose - dt * 5);
  }
  return true;
}

export function stepKingFx(world, dt) {
  courtStep(world);
  if (world.kdCasts.length) world.kdCasts = world.kdCasts.filter((u) => !u.dead && u.kd && u.kd.cast);
  if (!world.kdFx.length) return;
  const keep = [];
  for (const f of world.kdFx) {
    f.age += dt;
    const sp = f.spec;
    const u = f.owner;
    if (f.type === 'nova') {
      const r = sp.radius * smooth(f.age / sp.speed);
      world.eachEnemyNear(f.side, f.x, f.y, r + 14, (p) => {
        if (f.hit.has(p) || !prey(p)) return;
        const dx = p.x - f.x;
        const dy = p.y - f.y;
        const far = Math.hypot(dx, dy);
        if (far > r + (p.def.radius || 6)) return;
        f.hit.add(p);
        world.hurt(p, sp.damage * rand(0.92, 1.08), p.x, p.y, undefined, u);
        heal(u, sp.damage * 0.12);
        if (!p.def.noKnock && !p.swept && !p.latched && !tooHeavy(p)) {
          const a = far > 1 ? Math.atan2(dy, dx) : rand(0, TAU);
          p.kx += Math.cos(a) * sp.knock;
          p.ky += Math.sin(a) * sp.knock * 0.7;
          p.dazed = Math.max(p.dazed || 0, sp.daze);
        }
      });
    } else if (f.type === 'storm') {
      if (u.dead) f.life = Math.min(f.life, f.age + 0.35);
      const lt = f.age - f.fly; // (time since the storm itself began)
      if (lt > 0) {
        f.tick -= dt;
        const grown = smooth(lt / 0.5);
        if (f.tick <= 0 && lt < sp.time - 0.3) {
          f.tick += sp.tick;
          let hurt = 0;
          const r = sp.radius * grown;
          world.eachEnemyNear(f.side, f.x, f.y, r + 14, (p) => {
            const dx = f.x - p.x;
            const dy = f.y - p.y;
            const far = Math.hypot(dx, dy);
            if (!prey(p) || far > r + (p.def.radius || 6)) return;
            const d = sp.damage * rand(0.9, 1.1);
            // (a quiet kind of hurt: no white flash, or they would blink the whole time)
            world.hurt(p, d, p.x, p.y, 'poison', u);
            hurt += d;
            if (f.marks.length < 14 && !f.marks.some((m) => m.o === p && f.age - m.t0 < 0.3)) f.marks.push({ o: p, t0: f.age });
            if (!p.def.noKnock && !p.swept && !p.latched && !tooHeavy(p) && far > 6) {
              p.kx += (dx / far) * sp.pull;
              p.ky += (dy / far) * sp.pull * 0.7;
            }
          });
          if (hurt > 0) {
            heal(u, hurt * sp.heal);
            world.vmBits.push({ plus: true, x: u.x + rand(-7, 5), y: u.y - rand(10, 15), vx: rand(-5, 5), vy: -rand(14, 22), size: rand(1.8, 2.6), age: 0, life: rand(0.55, 0.8) });
          }
        }
        f.marks = f.marks.filter((m) => f.age - m.t0 < 0.5);
        // as it ends the bats break out of it
        if (lt > sp.time - 0.3 && !f.burst) {
          f.burst = true;
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * TAU + rand(-0.2, 0.2);
            world.vmBits.push({ bat: true, x: f.x, y: f.y - 8, vx: Math.cos(a) * rand(60, 120), vy: Math.sin(a) * rand(30, 65) - 18, seed: rand(0, TAU), size: rand(0.55, 0.9), age: 0, life: rand(0.5, 0.85) });
          }
        }
      }
    }
    if (f.age < f.life) keep.push(f);
  }
  world.kdFx = keep;
}

// ---------------------------------------------------------------- how he holds himself (read by his drawing)
// lift: off the ground. spread: his wings. raise: the scepter, 0 = at his side. lean: it tipping forward. glow: 0..1, red
export function kingPose(u, clock) {
  const c = u.kd && u.kd.cast;
  const calm = 1 + 0.05 * Math.sin(clock * 3.1);
  if (!c) return { lift: 0, spread: calm, raise: 0, lean: 0, glow: 0, red: 0, spin: 0 };
  const w = clamp(c.t / c.wind, 0, 1);
  const after = c.fired ? smooth((c.t - c.wind) / c.after) : 0;
  const up = c.fired ? 1 - after : smooth(w);
  if (c.type === 'nova') {
    return { lift: 10 * up + Math.sin(clock * 24) * 0.45 * up * (c.fired ? 0 : 1), spread: 1 + 0.6 * up, raise: up, lean: 0, glow: up, red: up, spin: 0 };
  }
  // the storm: scepter high over his head, spinning, and a little off the ground
  return { lift: 4 * up, spread: 1 + 0.4 * up, raise: up, lean: 0, glow: up * 0.8, red: 0.35 * up, spin: up };
}

// ---------------------------------------------------------------- drawing
// light that adds to what is under it
function glow(ctx, x, y, r, rgb, a) {
  if (a <= 0.005 || r <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb}, ${a})`);
  g.addColorStop(0.45, `rgba(${rgb}, ${a * 0.4})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.restore();
}

// a bolt of lightning that keeps its shape for a little (`seed` changes only a few times a second)
function bolt(ctx, x0, y0, x1, y1, seed, jag, width, alpha) {
  if (alpha <= 0.01) return;
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const nx = -(y1 - y0) / len;
  const ny = (x1 - x0) / len;
  const pts = [[x0, y0]];
  for (let i = 1; i < 6; i++) {
    const o = (hash(seed, i) - 0.5) * jag;
    pts.push([x0 + ((x1 - x0) * i) / 6 + nx * o, y0 + ((y1 - y0) * i) / 6 + ny * o]);
  }
  pts.push([x1, y1]);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [col, w] of [[`rgba(255, 50, 90, ${0.55 * alpha})`, width * 3], [`rgba(255, 235, 240, ${alpha})`, width]]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }
  ctx.restore();
}

// a flat spinning sigil: two rings with ticks round them, a star between, and a second smaller one turning the other way
function sigil(ctx, x, y, r, spin, a) {
  if (a <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.4);
  ctx.globalAlpha = a;
  ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(80, 6, 34, 0.3)';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.84, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#e0173f';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.moveTo(r * 0.84, 0);
  ctx.arc(0, 0, r * 0.84, 0, TAU);
  ctx.stroke();
  for (const [dir, rr, pts] of [[1, 0.8, 5], [-1, 0.42, 6]]) {
    ctx.save();
    ctx.rotate(spin * dir);
    ctx.beginPath();
    for (let i = 0; i < pts; i++) {
      const p = (i * 2 * TAU) / pts - Math.PI / 2;
      const px = Math.cos(p) * r * rr;
      const py = Math.sin(p) * r * rr;
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.rotate(spin);
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 16; i++) {
    const p = (i / 16) * TAU;
    ctx.beginPath();
    ctx.moveTo(Math.cos(p) * r * 0.9, Math.sin(p) * r * 0.9);
    ctx.lineTo(Math.cos(p) * r * (i % 2 ? 1.05 : 1.12), Math.sin(p) * r * (i % 2 ? 1.05 : 1.12));
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

// a crack in the ground, running out from its middle along `c.a`, drawn as far as `reach`, on the ground's flat plane
function crack(ctx, cx, cy, c, reach, a) {
  if (a <= 0.01) return;
  const cs = Math.cos(c.a);
  const sn = Math.sin(c.a);
  const at = (d, p) => [cx + cs * d - sn * p, cy + (sn * d + cs * p) * 0.62];
  ctx.globalAlpha = a;
  for (const [col, w] of [['rgba(255, 40, 80, 0.55)', 3.4], ['#ffb0c0', 1]]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(...at(8, 0));
    for (const [d, p] of c.pts) {
      if (d > reach) break;
      ctx.lineTo(...at(d, p));
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// under everyone
export function drawKingGround(ctx, world) {
  if (!world.kdFx) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const u of world.kdCasts) {
    const c = u.kd.cast;
    if (!c || u.dead) continue;
    const w = clamp(c.t / c.wind, 0, 1);
    const gx = u.x;
    const gy = u.y + FEET + 1;
    if (c.type === 'nova' && !c.fired) {
      const R = c.spec.radius;
      sigil(ctx, gx, gy, 12 + 46 * smooth(w), c.t * 5, 0.3 + 0.6 * w);
      // the ground splitting under him, a little more every moment
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + 0.3;
        const len = R * 0.55 * smooth(w * 1.3 - i * 0.05);
        crack(ctx, gx, gy, { a, pts: [[len * 0.3, (hash(i, 1) - 0.5) * 6], [len * 0.55, (hash(i, 2) - 0.5) * 8], [len * 0.8, (hash(i, 3) - 0.5) * 8], [len, (hash(i, 4) - 0.5) * 6]] }, len, 0.7 * w);
      }
      // rings closing in on him from where it will reach, one after another
      ctx.strokeStyle = '#ff3a5c';
      for (let j = 0; j < 3; j++) {
        const p = (c.t * 0.9 + j / 3) % 1;
        const rr = R * (1 - 0.92 * p);
        ctx.globalAlpha = (0.15 + 0.5 * w) * Math.sin(p * Math.PI);
        ctx.lineWidth = 1.4 + 1.6 * p;
        ctx.beginPath();
        ctx.ellipse(gx, gy, rr, rr * 0.62, 0, 0, TAU);
        ctx.stroke();
      }
      // how far it will reach
      ctx.globalAlpha = 0.14 + 0.24 * w;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 5]);
      ctx.lineDashOffset = -c.t * 20;
      ctx.beginPath();
      ctx.ellipse(gx, gy, R, R * 0.62, 0, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    } else if (c.type === 'storm' && !c.fired) {
      const o = c.aim && prey(c.aim) ? c.aim : c;
      sigil(ctx, o.x, o.y + FEET + 1, c.spec.radius * (1.3 - 0.3 * smooth(w)), -c.t * 4, 0.25 + 0.55 * w);
    }
  }
  for (const f of world.kdFx) {
    if (f.type === 'nova') {
      const q = f.age / f.spec.speed;
      const r = f.spec.radius * smooth(q);
      const fade = 1 - clamp((f.age - f.spec.speed - 0.2) / 1.1, 0, 1);
      const gy = f.y + FEET + 1;
      ctx.globalAlpha = 0.16 * fade;
      ctx.fillStyle = '#58102a';
      ctx.beginPath();
      ctx.ellipse(f.x, gy, r, r * 0.62, 0, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
      for (const c of f.cracks) crack(ctx, f.x, gy, c, r, 0.9 * fade);
      sigil(ctx, f.x, gy, 58, f.seed + f.age * 3.2, 0.75 * fade);
    } else if (f.type === 'storm') {
      const lt = f.age - f.fly;
      const gy = f.y + FEET + 1;
      if (lt <= 0) {
        // the spot, marked before the swarm gets there
        sigil(ctx, f.x, gy, f.spec.radius * (1.4 - 0.4 * (f.age / f.fly)), -f.age * 5, 0.8);
        continue;
      }
      const grown = smooth(lt / 0.5) * clamp((f.spec.time - lt) / 0.35, 0, 1);
      const r = f.spec.radius * grown;
      ctx.fillStyle = `rgba(30, 14, 50, ${0.5 * grown})`;
      ctx.beginPath();
      ctx.ellipse(f.x, gy, r * 1.12, r * 0.64, 0, 0, TAU);
      ctx.fill();
      glow(ctx, f.x, gy, r * 1.15, '200, 20, 70', 0.22 * grown * (0.75 + 0.25 * Math.sin(lt * 9)));
      sigil(ctx, f.x, gy, r * 1.05, -lt * 3, 0.45 * grown);
      // streaks of blood-red and violet running round the ground
      for (let i = 0; i < 6; i++) {
        const a0 = f.seed + lt * (4 + i * 0.5) * f.dir + (i * TAU) / 6;
        ctx.strokeStyle = `rgba(${i % 2 ? '200, 30, 80' : '120, 50, 170'}, ${0.55 * grown})`;
        ctx.lineWidth = 1.5 + (i % 2);
        const rr = r * (0.35 + i * 0.12);
        ctx.beginPath();
        ctx.ellipse(f.x, gy, rr, rr * 0.58, 0, a0, a0 + 1.4);
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// the funnel of the storm: a dark cone, and bats, a hundred and more, spiralling up it from the ground, wider the higher
// they get, with a ring of them skimming the ground and trails behind the quickest
const FUNNEL = 84;
function tornado(ctx, f) {
  const sp = f.spec;
  const lt = f.age - f.fly;
  if (lt <= 0) return;
  const ends = clamp((lt - (sp.time - 0.35)) / 0.35, 0, 1);
  const grow = smooth(lt / 0.5);
  const grown = grow * (1 - ends);
  const R = sp.radius * grow * (1 + 0.5 * ends);
  const cy = f.y + FEET + 1;
  const top = FUNNEL * grown;
  // a dark funnel, built of soft discs stacked up from the foot (wider the higher), with a red heart
  for (let i = 0; i < 9; i++) {
    const p = i / 8;
    const rr = R * (0.28 + 0.78 * p) * (1 + 0.06 * Math.sin(lt * 4 + i));
    const yy = cy - top * p * 0.95;
    const sway = Math.sin(lt * 3 * f.dir + i * 0.8) * 5 * p;
    const g = ctx.createRadialGradient(f.x + sway, yy, 0, f.x + sway, yy, rr);
    g.addColorStop(0, `rgba(36, 16, 58, ${0.34 * grown})`);
    g.addColorStop(1, 'rgba(36, 16, 58, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(f.x + sway, yy, rr, rr * 0.5, 0, 0, TAU);
    ctx.fill();
  }
  glow(ctx, f.x, cy - 10, R * 0.8, '255, 30, 80', 0.3 * grown * (0.7 + 0.3 * Math.sin(lt * 11)));
  const flock = [];
  const N = 200;
  for (let i = 0; i < N; i++) {
    const sd = hash(i, 1);
    const speed = 0.32 + hash(i, 2) * 0.3;
    const p = (lt * speed + sd) % 1;
    const rad = R * (0.2 + 0.8 * p ** 1.15) * (0.75 + 0.25 * hash(i, 3));
    const h = p * FUNNEL * (0.92 + 0.16 * hash(i, 4));
    // (turning faster the nearer the middle and the lower down)
    const wv = (2.6 + 3.4 * (1 - p)) * (0.8 + 0.4 * hash(i, 5)) * f.dir;
    const a = f.seed + sd * TAU + lt * wv + p * 5 * f.dir;
    const vis = Math.min(1, p * 7) * Math.min(1, (1 - p) * 6);
    const size = (0.62 + 0.36 * hash(i, 6)) * (0.8 + 0.4 * p);
    const beat = lt * 28 + i * 1.9;
    if (i % 3 === 0) {
      const a2 = a - wv * 0.05;
      flock.push([f.x + Math.cos(a2) * rad, cy - h + Math.sin(a2) * rad * 0.42, size * 0.9, beat - 3, vis * 0.22]);
    }
    flock.push([f.x + Math.cos(a) * rad, cy - h + Math.sin(a) * rad * 0.42, size, beat, vis]);
  }
  for (let i = 0; i < 30; i++) {
    const a = f.seed + i * 0.21 + lt * 5 * f.dir;
    const rr = R * (0.95 + 0.1 * Math.sin(i * 1.7));
    flock.push([f.x + Math.cos(a) * rr, cy - 2 - (i % 3) * 3 + Math.sin(a) * rr * 0.42, 0.6, lt * 30 + i * 2.3, 1]);
  }
  flock.sort((a, b) => a[1] - b[1]);
  const show = Math.min(1, grown * 1.6 + ends * (1 - ends));
  for (const [x, y, size, beat, a] of flock) {
    ctx.globalAlpha = a * show;
    drawBat(ctx, x, y, size, beat);
  }
  ctx.globalAlpha = 1;
  // red lightning through it, holding its shape a little
  if (grown > 0.5) {
    const step = Math.floor(lt * 8);
    for (let i = 0; i < 3; i++) {
      const a = hash(step, i) * TAU;
      const rr = R * (0.5 + hash(step, i + 5) * 0.5);
      bolt(ctx, f.x + Math.cos(a) * rr * 0.5, cy - top * 0.95, f.x + Math.cos(a + 1.1) * rr * 0.3, cy - 4 + Math.sin(a) * rr * 0.2, step * 11 + i, 10, 0.8, 0.85 * grown);
    }
  }
  // a swarm of bats worrying each one that it is biting
  for (const m of f.marks) {
    const o = m.o;
    const q = (f.age - m.t0) / 0.5;
    if (o.dead || q >= 1) continue;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + f.age * 14;
      ctx.globalAlpha = 1 - q;
      drawBat(ctx, o.x + Math.cos(a) * 9, o.y - 7 + Math.sin(a) * 4 - q * 5, 0.5, f.age * 30 + i * 2);
    }
  }
  ctx.globalAlpha = 1;
}

// the swarm in flight from him to the spot: a long arc of bats, the head of it glowing
function swarmFlight(ctx, f) {
  const q = f.age / f.fly;
  const arc = (qq) => ({ x: f.from.x + (f.x - f.from.x) * smooth(qq), y: f.from.y + (f.y - 6 - f.from.y) * smooth(qq) - Math.sin(qq * Math.PI) * 46 });
  const head = arc(q);
  glow(ctx, head.x, head.y, 30, '255, 40, 90', 0.55);
  const flock = [];
  for (let i = 0; i < 56; i++) {
    const lag = (i / 56) * 0.42;
    const qq = q - lag;
    if (qq < 0) continue;
    const pt = arc(qq);
    flock.push([pt.x + Math.cos(i * 2.3 + f.age * 10) * (4 + lag * 34), pt.y + Math.sin(i * 1.7 + f.age * 12) * (3 + lag * 20), 0.5 + 0.2 * (i % 3), f.age * 30 + i * 1.7]);
  }
  flock.sort((a, b) => a[1] - b[1]);
  for (const [x, y, size, beat] of flock) drawBat(ctx, x, y, size, beat);
}

// over the units
export function drawKingAir(ctx, world) {
  if (!world.kdFx) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // what he is gathering, round him
  for (const u of world.kdCasts) {
    const c = u.kd.cast;
    if (!c || u.dead) continue;
    const w = c.fired ? 1 - clamp((c.t - c.wind) / c.after, 0, 1) : clamp(c.t / c.wind, 0, 1);
    if (c.type === 'nova') {
      const pulse = 0.8 + 0.2 * Math.sin(c.t * (14 + 10 * w));
      glow(ctx, u.x, u.y - 6 - 6 * w, 22 + 26 * w, '255, 50, 90', 0.7 * w * pulse);
      if (!c.fired) {
        // pillars of red light going up from the sigil, all the way round him
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + c.t * 1.2;
          const rr = 14 + 40 * smooth(w);
          const px = u.x + Math.cos(a) * rr;
          const py = u.y + FEET + Math.sin(a) * rr * 0.4;
          const h = (18 + 50 * w) * (0.6 + 0.4 * Math.sin(c.t * 8 + i * 1.3) ** 2);
          const g = ctx.createLinearGradient(0, py - h, 0, py);
          g.addColorStop(0, 'rgba(255, 60, 90, 0)');
          g.addColorStop(1, `rgba(255, 70, 100, ${0.65 * w})`);
          ctx.fillStyle = g;
          ctx.fillRect(px - 1.8, py - h, 3.6, h);
        }
        ctx.restore();
        // lightning drawn in from the sigil, six at a time, each holding its shape a little
        const step = Math.floor(c.t * 9);
        for (let i = 0; i < 6; i++) {
          const a = i * 1.047 + hash(step, i) * 0.5 + c.t * 1.5;
          const rr = (30 + 28 * w) * (0.8 + 0.2 * hash(i, 9));
          bolt(ctx, u.x + Math.cos(a) * rr, u.y + FEET + Math.sin(a) * rr * 0.4, u.x, u.y - 8, step * 7 + i, 8, 0.8, 0.85 * w);
        }
        // blood rising off the sigil and into him
        for (let i = 0; i < 16; i++) {
          const p = (c.t * 1.2 + i / 16) % 1;
          const a = i * 2.4 + p * 3.2;
          const rr = (50 - 44 * p) * (0.4 + w * 0.6);
          ctx.globalAlpha = Math.sin(p * Math.PI) * w;
          ctx.fillStyle = i % 3 ? '#ff3a5c' : '#ffc0cc';
          ctx.beginPath();
          ctx.arc(u.x + Math.cos(a) * rr, u.y + FEET - 2 + Math.sin(a) * rr * 0.45 - p * 22, 1.7 - p * 0.7, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    } else if (c.type === 'storm' && !c.fired) {
      // bats pouring up out of his cape into a dark cloud over his head
      const cx = u.x;
      const cyy = u.y - 54 - 6 * w;
      for (let i = 0; i < 6; i++) {
        const dr = Math.sin(c.t * 1.3 + i * 1.7) * 6;
        const g = ctx.createRadialGradient(cx + (i - 2.5) * 7 + dr, cyy + (i % 2) * 3, 0, cx + (i - 2.5) * 7 + dr, cyy + (i % 2) * 3, 16 + (i % 3) * 4);
        g.addColorStop(0, `rgba(34, 16, 56, ${0.55 * w})`);
        g.addColorStop(1, 'rgba(34, 16, 56, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx + (i - 2.5) * 7 + dr, cyy + (i % 2) * 3, 20, 0, TAU);
        ctx.fill();
      }
      glow(ctx, cx, cyy, 30, '150, 40, 210', 0.45 * w);
      const flock = [];
      for (let i = 0; i < 34; i++) {
        const p = (c.t * 1.15 + i / 34) % 1;
        flock.push([cx + Math.sin(i * 2.1 + p * 7) * (4 + 22 * p), u.y - 6 - p * 48 - 6 * w * p, 0.45 + 0.2 * (i % 3), c.t * 30 + i * 2, Math.sin(p * Math.PI) * w]);
      }
      flock.sort((a, b) => a[1] - b[1]);
      for (const [x, y, size, beat, a] of flock) {
        ctx.globalAlpha = a;
        drawBat(ctx, x, y, size, beat);
      }
      ctx.globalAlpha = 1;
    }
  }
  for (const f of world.kdFx) {
    if (f.type === 'ring') {
      const q = f.age / f.life;
      const r = (f.big ? 10 : 6) + (f.big ? 42 : 22) * smooth(q);
      const gy = f.y + FEET * 0.6;
      if (q < 0.4) glow(ctx, f.x, f.y - 2, (f.big ? 36 : 20) * (0.6 + q), '255, 190, 205', 0.8 * (1 - q / 0.4));
      ctx.globalAlpha = 1 - q;
      ctx.strokeStyle = '#ff4a6e';
      ctx.lineWidth = 2.8 * (1 - q) + 0.6;
      ctx.beginPath();
      ctx.ellipse(f.x, gy, r, r * 0.5, 0, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(f.x, gy, r * 0.97, r * 0.5 * 0.97, 0, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (f.type === 'nova') {
      const cy = f.y + FEET + 1;
      // the white flash of it going off
      if (f.age < 0.35) {
        const fq = f.age / 0.35;
        glow(ctx, f.x, f.y - 6, 110 * (0.4 + fq), '255, 225, 232', 0.95 * (1 - fq));
      }
      // three shock-rings, each a little behind the last: a thin crimson band with a white edge, taller than the ground it sweeps
      for (const [lag, wid] of [[0, 1], [0.1, 0.7], [0.24, 0.45]]) {
        const rq = smooth((f.age - lag) / f.spec.speed);
        if (rq <= 0) continue;
        const rr = f.spec.radius * rq * (1 - lag * 0.4);
        const fd = (1 - clamp((f.age - lag - f.spec.speed) / 0.5, 0, 1)) * wid;
        if (fd <= 0.01) continue;
        ctx.save();
        ctx.translate(f.x, cy);
        ctx.scale(1, 0.62);
        ctx.globalAlpha = 0.45 * fd;
        const g = ctx.createRadialGradient(0, 0, rr * 0.7, 0, 0, rr + 1);
        g.addColorStop(0, 'rgba(190, 20, 56, 0)');
        g.addColorStop(1, 'rgba(255, 60, 90, 0.9)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rr, 0, TAU);
        ctx.fill();
        ctx.restore();
        ctx.globalAlpha = fd;
        ctx.strokeStyle = '#ff2f52';
        ctx.lineWidth = 5 * (1 - 0.6 * rq);
        ctx.beginPath();
        ctx.ellipse(f.x, cy, rr, rr * 0.62, 0, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(f.x, cy, rr * 0.985, rr * 0.62 * 0.985, 0, 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      // streaks racing out along the ground ahead of the wave
      const sq = smooth(f.age / f.spec.speed);
      const sfade = 1 - clamp((f.age - f.spec.speed) / 0.3, 0, 1);
      if (sfade > 0.01) {
        ctx.strokeStyle = '#ffd0da';
        ctx.lineWidth = 1.1;
        ctx.globalAlpha = 0.8 * sfade;
        for (let i = 0; i < 22; i++) {
          const a = (i / 22) * TAU + hash(i, 5) * 0.2;
          const r1 = f.spec.radius * sq;
          const r0 = r1 * (0.62 + 0.2 * hash(i, 6));
          ctx.beginPath();
          ctx.moveTo(f.x + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.62);
          ctx.lineTo(f.x + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.62);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      // a column of light where he stood, narrowing as it climbs, with a white core
      if (f.age < 0.7) {
        const lq = f.age / 0.7;
        const wd = 24 * (1 - lq * 0.7);
        const h = 140 * smooth(Math.min(1, lq * 4)) * (1 - lq * 0.2);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const col = ctx.createLinearGradient(0, cy - h, 0, cy);
        col.addColorStop(0, 'rgba(255, 60, 90, 0)');
        col.addColorStop(1, `rgba(255, 90, 120, ${0.85 * (1 - lq)})`);
        ctx.fillStyle = col;
        ctx.fillRect(f.x - wd / 2, cy - h, wd, h);
        ctx.fillStyle = `rgba(255, 235, 240, ${0.7 * (1 - lq)})`;
        ctx.fillRect(f.x - wd / 6, cy - h * 0.8, wd / 3, h * 0.8);
        ctx.restore();
      }
      // embers lifting off the cracks for a while after, and chunks of the ground flung up
      for (let i = 0; i < 18; i++) {
        const t = f.age - 0.2 - hash(i, 7) * 0.5;
        const life = 0.9 + hash(i, 8) * 0.6;
        if (t < 0 || t > life) continue;
        const a = hash(i, 9) * TAU;
        const rr = f.spec.radius * (0.2 + 0.7 * hash(i, 10));
        ctx.globalAlpha = Math.sin((t / life) * Math.PI) * 0.9;
        ctx.fillStyle = i % 3 ? '#ff5a6e' : '#ffd0d8';
        ctx.beginPath();
        ctx.arc(f.x + Math.cos(a) * rr + Math.sin(t * 5 + i) * 3, cy + Math.sin(a) * rr * 0.62 - t * 34, 1.5, 0, TAU);
        ctx.fill();
      }
      for (const ch of f.chunks) {
        const t = f.age;
        if (t > 1) continue;
        const x = f.x + Math.cos(ch.a) * ch.v * t;
        const y = cy - ch.up * t + 150 * t * t + Math.sin(ch.a) * ch.v * t * 0.35;
        ctx.globalAlpha = 1 - t;
        ctx.fillStyle = '#3a1a2a';
        ctx.strokeStyle = INK;
        ctx.lineWidth = FINE;
        ctx.beginPath();
        ctx.rect(x - ch.s, y - ch.s, ch.s * 2, ch.s * 1.6);
        ctx.fill();
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (f.type === 'storm') {
      if (f.age < f.fly) swarmFlight(ctx, f);
      else tornado(ctx, f);
    }
  }
  ctx.restore();
}

// a soft aura round him, drawn in his own space (before everything else of his): faint violet always, red as he gathers
export function drawKingAura(ctx, u, pose, clock) {
  const r = (34 + 7 * Math.sin(clock * 2.3)) * K * (1 + pose.glow * 1.1);
  const g = ctx.createRadialGradient(0, -2 * K, 2 * K, 0, -2 * K, r);
  const red = pose.red;
  g.addColorStop(0, `rgba(${Math.round(150 + 105 * red)}, ${Math.round(80 - 30 * red)}, ${Math.round(220 - 130 * red)}, ${0.34 + 0.3 * red})`);
  g.addColorStop(1, `rgba(${Math.round(110 + 80 * red)}, 30, ${Math.round(170 - 100 * red)}, 0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, -2 * K, r, 0, TAU);
  ctx.fill();
}
