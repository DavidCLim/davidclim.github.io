// King Dracula's own tricks, on top of everything the Vampire does (vampire.js). They are rare, and big:
//   his court      every Vampire on the field, whatever side it was on, swears itself to him and goes over to his: they
//                  serve him: they follow him about and fall on whoever comes near him (the same in a sandbox, where they take
//                  his side), until he falls and they go back to what they were
//   bat storm      he sends a great whirl of bats (and only bats) down on the thickest knot of them: it drags them
//                  into it and tears at them for a few seconds, and he drinks some of what it takes
import { TAU, K, FEET } from './config.js?v=419';
import { tooHeavy } from './bubble.js?v=419';
import { drawBat } from './vampire.js?v=419';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (q) => {
  const c = q < 0 ? 0 : q > 1 ? 1 : q;
  return c * c * (3 - 2 * c);
};
const prey = (o) => !o.dead && !o.buried && o.popT == null && !(o.perch && o.perch.state !== 'walk');
// the same number for the same seed, every time: so that what is drawn holds its shape from frame to frame
const hash = (a, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function resetKingFx(world) {
  world.kdFx = []; // storms in progress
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
  const s = u.kd || (u.kd = { storm: k.storm.first, cast: null });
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
  if (s.storm > 0) return false;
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
  if (c.type === 'storm') {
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
  u.following = false;
  u.target = null;
}

// who serves him: every Vampire on the field, the nearest king to each
function courtStep(world) {
  const kings = world.units.filter((u) => u.species === 'kingdracula' && !u.dead);
  for (const u of world.units) {
    if (u.species !== 'vampire' || u.dead) continue;
    if (u.liege && (u.liege.dead || !kings.includes(u.liege))) forsake(u);
    if (u.liege || !kings.length) continue;
    // (not while the world is only being set up, nor in the middle of a bite or a flight)
    if (!world.live || u.sip || u.flight || u.latched || u.sipped || u.swept) continue;
    let best = null;
    let far = Infinity;
    for (const k of kings) {
      const d = Math.hypot(k.x - u.x, k.y - u.y);
      if (d < far) {
        far = d;
        best = k;
      }
    }
    swear(world, u, best);
  }
  // each king's court: a rough ring round him, evenly shared out, but every one of them a little off his mark, in angle
  // and in distance, so that it is never a neat circle
  const courts = new Map();
  for (const u of world.units) {
    if (!u.liege || u.dead || u.species !== 'vampire') continue;
    if (!courts.has(u.liege)) courts.set(u.liege, []);
    courts.get(u.liege).push(u);
  }
  for (const members of courts.values()) {
    members.sort((a, b) => a.id - b.id);
    // (close in round him however many there are: when a ring is full the next goes round outside it)
    const rings = [];
    let left = members.length;
    for (let r = 0; left > 0; r++) {
      const R = 52 + r * 32;
      const cap = Math.min(left, Math.max(5, Math.floor((TAU * R * 0.85) / 30)));
      rings.push({ R, n: cap, i: 0 });
      left -= cap;
    }
    let ri = 0;
    for (const u of members) {
      if (rings[ri].i >= rings[ri].n) ri++;
      const g = rings[ri];
      const phase = ri * 0.9; // (each ring a little turned from the one inside it)
      u.slot = { a: (g.i / g.n) * TAU - Math.PI / 2 + phase + (hash(u.id, 3) - 0.5) * 0.9 * (TAU / g.n), R: g.R + (hash(u.id, 4) - 0.5) * 18 };
      g.i++;
    }
  }
}

// A sworn Vampire's turn: true if he has spent it, false if he is free to fight whoever it is he has.
// They are his retinue, not a parade: each has a place of his own on a rough ring round him, a little off the true circle,
// and when he moves off they trail after him, hurrying if they have fallen behind; they stand about at their ease between,
// facing the way he does. Anyone who comes near him they fall on, however they like, and then come back.
export function guard(world, u, dt) {
  const k = u.liege;
  if (!k) return false;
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
  if (!u.slot) return false;
  // (the place for him is on the ring, and a little way off it is near enough: he only sets off when he is well away from it)
  const sx = clamp(k.x + Math.cos(u.slot.a) * u.slot.R, 12, world.w - 12);
  const sy = clamp(k.y + Math.sin(u.slot.a) * u.slot.R * 0.7, 24, world.h - 14);
  const off = Math.hypot(sx - u.x, sy - u.y);
  if (off > 40) u.following = true;
  else if (off < 12) u.following = false;
  if (u.following) {
    const dx = sx - u.x;
    const dy = sy - u.y;
    const d = Math.hypot(dx, dy) || 1;
    const sp = u.def.speed * u.speedMul * (off > 120 ? 1.6 : 1.1);
    u.x += (dx / d) * sp * dt;
    u.y += (dy / d) * sp * dt;
    u.moving = true;
    u.anim += dt * 7.3;
    if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
    u.pose = Math.min(1, u.pose + dt * 6);
  } else {
    u.moving = false;
    u.facing = k.facing || u.facing;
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
    if (f.type === 'storm') {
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

// the storm: nothing but bats, two hundred of them, spiralling up from the ground, wider the higher they get, with a ring of
// them skimming the ground and a faint copy trailing behind each third one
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

// the swarm in flight from him to the spot: a long arc of bats
function swarmFlight(ctx, f) {
  const q = f.age / f.fly;
  const arc = (qq) => ({ x: f.from.x + (f.x - f.from.x) * smooth(qq), y: f.from.y + (f.y - 6 - f.from.y) * smooth(qq) - Math.sin(qq * Math.PI) * 46 });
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
    if (c.type === 'storm' && !c.fired) {
      // bats pouring up out of his cape and over his head
      const cx = u.x;
      const cyy = u.y - 54 - 6 * w;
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
