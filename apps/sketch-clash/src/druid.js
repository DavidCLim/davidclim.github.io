// The Druid, a wizard of plants. Three things he can do:
//   grabbing vines    he strikes the ground, a root races along under it to the thickest crowd, and vines burst up and
//                     wrap round them: held fast, they can neither move nor attack, but everyone else can still shoot them
//   snapping flower   a great flower sprouts among his enemies and lunges at whoever comes in reach until it withers
//   leaf wall         when he is hit or someone gets close, a hedge springs up in front of him that stops shots and
//                     pricks whoever pushes against it
// The very big are too strong to be held: the vines only lash at them.
import { TAU, K, FEET } from './config.js?v=307';
import { WALL, WATER } from './terrain.js?v=307';
import { interrupt, tooHeavy } from './bubble.js?v=307';
import { popLamp } from './genie.js?v=307';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ease = (q) => 1 - (1 - q) ** 3;
// springs up past full size and settles back
const spring = (q) => (q >= 1 ? 1 : 1 - Math.cos(q * Math.PI * 2.4) * (1 - q) ** 1.6);

export function resetDruidFx(world) {
  world.drRoots = []; // roots on their way under the ground
  world.drVines = []; // the vines round each one they hold
  world.drFlowers = [];
  world.drWalls = [];
  world.drBits = []; // leaves, petals and crumbs of earth in the air
}

const LEAVES = ['#7cc23e', '#559a2c', '#9ed452', '#3f7d24'];
const EARTH = ['#8a5f3a', '#6e4a2c', '#a9794c'];
const PETALS = ['#ff77b4', '#ffa2cc', '#e64f95'];

function scatter(world, x, y, n, speed, colours, kind = 'leaf') {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU);
    const sp = speed * rand(0.35, 1.15);
    world.drBits.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - speed * 0.6, turn: rand(0, TAU), spin: rand(-9, 9), size: rand(1.6, 3), colour: colours[i % colours.length], kind, floor: y + rand(4, 11), age: 0, life: rand(0.45, 0.95) });
  }
}

// can the vines or a flower get hold of them at all (a lamp only takes the knock, and one up in a tower is behind walls)
const reachable = (o) => !o.dead && !o.buried && !(o.perch && o.perch.state !== 'walk');

// the middle of the thickest crowd of this side's enemies within `far` of him (the nearer of two alike)
function crowd(world, u, reach, far) {
  let spot = null;
  let best = 0;
  for (const o of world.units) {
    if (o.side === u.side || !reachable(o) || o.vined || Math.hypot(o.x - u.x, o.y - u.y) > far) continue;
    let n = 0;
    let x = 0;
    let y = 0;
    world.eachEnemyNear(u.side, o.x, o.y, reach, (p) => {
      if (!reachable(p) || p.vined || Math.hypot(p.x - o.x, p.y - o.y) > reach) return;
      n++;
      x += p.x;
      y += p.y;
    });
    const score = n - Math.hypot(o.x - u.x, o.y - u.y) / 260;
    if (n && (spot === null || score > best)) {
      best = score;
      spot = { x: x / n, y: y / n, n };
    }
  }
  return spot;
}

const nearestFoe = (world, u) => {
  let best = Infinity;
  for (const o of world.units) {
    if (o.side === u.side || o.dead || o.buried) continue;
    best = Math.min(best, Math.hypot(o.x - u.x, o.y - u.y));
  }
  return best;
};

// ---------------------------------------------------------------- casting
function sendRoot(world, u, spot) {
  const m = u.def.vines;
  const sx = u.x + u.facing * 11;
  const far = Math.hypot(spot.x - sx, spot.y - u.y);
  world.drRoots.push({ x0: sx, y0: u.y, x1: spot.x, y1: spot.y, age: 0, time: clamp(far / m.speed, 0.15, 0.6), seed: rand(0, TAU), side: u.side, owner: u, spec: m, crumb: 0 });
  scatter(world, sx, u.y + FEET, 8, 55, EARTH, 'earth');
  if (world.sfx) world.sfx('slam', u.x);
}

function erupt(world, r) {
  const m = r.spec;
  const x = r.x1;
  const y = r.y1;
  scatter(world, x, y + FEET, 14, 75, EARTH, 'earth');
  scatter(world, x, y, 10, 60, LEAVES);
  const found = [];
  world.eachEnemyNear(r.side, x, y, m.radius + 20, (o) => {
    if (reachable(o) && Math.hypot(o.x - x, o.y - y) <= m.radius + o.def.radius) found.push(o);
  });
  found.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
  let held = 0;
  for (const o of found) {
    if (o.lamped) popLamp(world, o);
    else if (tooHeavy(o)) world.hurt(o, m.lash * rand(0.9, 1.1), o.x, o.y, 'magic', r.owner);
    else if (held < m.most && !o.vined && !o.swept && !o.mired && !(o.drDry > world.clock) && o.popT == null) {
      interrupt(o);
      const v = { vine: true, o, x: o.x, y: o.y, age: 0, tick: m.every, seed: rand(0, TAU), spec: m, side: r.side, owner: r.owner, wide: 4.5 + o.def.radius * 0.75, going: null };
      o.vined = v;
      o.kx = o.ky = 0;
      world.drVines.push(v);
      held++;
    }
  }
  if (world.sfx) world.sfx('smash', x);
}

function sprout(world, u, spot) {
  const m = u.def.flower;
  // his oldest withers if he already has as many as he can keep
  const mine = world.drFlowers.filter((f) => f.owner === u && f.life - f.age > 0.4);
  if (mine.length >= m.most) mine[0].life = mine[0].age + 0.4;
  // a little to his side of the crowd, and never in water or a wall
  const toward = Math.atan2(u.y - spot.y, u.x - spot.x);
  let x = clamp(spot.x + Math.cos(toward) * 12, 12, world.w - 12);
  let y = clamp(spot.y + Math.sin(toward) * 12, 22, world.h - 14);
  if (world.terrain.at(x, y + FEET) & (WALL | WATER)) {
    x = spot.x;
    y = spot.y;
  }
  world.drFlowers.push({ flower: true, x, y, age: 0, life: m.life, spec: m, side: u.side, owner: u, face: u.facing, cd: 0.45, bite: null, prey: null, seed: rand(0, TAU) });
  scatter(world, x, y + FEET, 12, 65, EARTH, 'earth');
  scatter(world, x, y - 4, 12, 55, PETALS, 'petal');
  if (world.sfx) world.sfx('magic', x);
}

function raiseWall(world, u, from) {
  const m = u.def.wall;
  const face = from ? (from.x >= u.x ? 1 : -1) : u.facing;
  // (it stands among the shields, so every kind of shot is stopped by it just as by one of those)
  const w = { wall: true, leafWall: true, x: clamp(u.x + face * m.ahead, 8, world.w - 8), y: u.y, facing: face, side: u.side, owner: u, spec: m, def: { guard: { ahead: 0, half: m.half } }, shieldHp: m.hp, age: 0, life: m.life, down: null, flash: 0, tick: 0, seed: rand(0, TAU) };
  world.drWalls.push(w);
  scatter(world, w.x, w.y + FEET, 14, 60, EARTH, 'earth');
  scatter(world, w.x, w.y - 4, 16, 70, LEAVES);
  if (world.sfx) world.sfx('whoosh', u.x);
}

// something has struck a wall
export function wallHit(world, w, dmg, x, y) {
  if (w.down !== null) return;
  w.shieldHp -= dmg;
  w.flash = 0.16;
  scatter(world, x, y, 4, 55, LEAVES);
  if (w.shieldHp <= 0) {
    w.shieldHp = 0;
    w.down = 0;
    scatter(world, w.x, w.y - 5, 26, 90, LEAVES);
    if (world.sfx) world.sfx('smash', w.x);
  } else if (world.sfx) world.sfx('hit', x);
}

export function stepDruid(world, u, dt) {
  const d = u.def;
  const t = world.acquire(u, dt);
  const speed = d.speed * u.speedMul;
  u.cdT -= dt;
  u.bloomCd = (u.bloomCd === undefined ? d.flower.first : u.bloomCd) - dt;
  u.wallCd = (u.wallCd || 0) - dt;
  u.castT = Math.max(0, u.castT - dt);
  u.castFlash = Math.max(0, (u.castFlash || 0) - dt);
  u.hedging = Math.max(0, (u.hedging || 0) - dt);
  const hurtNow = u.druidHp !== undefined && u.hp < u.druidHp;
  u.druidHp = u.hp;
  // the wall springs up of its own accord, whatever else he is doing
  if (u.wallCd <= 0 && t && (hurtNow || nearestFoe(world, u) < d.wall.near)) {
    raiseWall(world, u, t);
    u.wallCd = d.wall.cooldown;
    u.hedging = 0.4;
  }
  if (t) {
    const dx = t.x - u.x;
    const dy = t.y - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
    if (u.castT <= 0) {
      if (dist > d.holdDist) {
        u.x += (dx / dist) * speed * dt;
        u.y += (dy / dist) * speed * dt;
        u.moving = true;
      } else if (dist < d.holdDist * 0.55) {
        u.x -= (dx / dist) * speed * 0.8 * dt;
        u.y -= (dy / dist) * speed * 0.8 * dt;
        u.moving = true;
      }
    }
    if (!u.castFire && u.castT <= 0) {
      const bloom = u.bloomCd <= 0 ? crowd(world, u, d.flower.reach, d.flower.range) : null;
      if (bloom) {
        u.spell = 'flower';
        u.spot = bloom;
        u.castT = d.flower.castTime;
        u.castFire = true;
        u.bloomCd = rand(d.flower.cooldown[0], d.flower.cooldown[1]);
      } else if (u.cdT <= 0 && dist <= d.range) {
        const spot = crowd(world, u, d.vines.radius, d.range);
        if (spot) {
          u.spell = 'vines';
          u.spot = spot;
          u.castT = d.castTime;
          u.castFire = true;
        }
      }
    }
  }
  if (u.castFire && u.castT <= 0) {
    u.castFire = false;
    u.castFlash = 0.3;
    if (u.spell === 'flower') {
      sprout(world, u, u.spot);
      u.cdT = Math.max(u.cdT, 0.6);
    } else {
      sendRoot(world, u, u.spot);
      u.cdT = rand(d.cooldownMin, d.cooldownMax);
    }
  }
  if (!t && !u.castFire) world.marchStep(u, dt, speed * 0.85);
  if (u.moving) u.anim += dt * 7.3;
  u.pose = u.target || u.moving ? Math.min(1, u.pose + dt * 6) : Math.max(0, u.pose - dt * 5);
}

// ---------------------------------------------------------------- the plants at work
function loosen(world, v) {
  const o = v.o;
  if (o.vined === v) {
    o.vined = null;
    o.drDry = world.clock + v.spec.again;
  }
  if (v.going === null) v.going = 0;
}

// false once they have slid back into the ground
function gripping(world, v, dt) {
  v.age += dt;
  if (v.going !== null) {
    v.going += dt;
    return v.going < 0.3;
  }
  const m = v.spec;
  const o = v.o;
  // (gone, or something else has hold of them now)
  if (o.dead || o.buried || o.swept || o.mired || o.vined !== v) {
    loosen(world, v);
    return true;
  }
  if (v.age >= m.hold) {
    scatter(world, v.x, v.y, 6, 45, LEAVES);
    loosen(world, v);
    return true;
  }
  // held where they stand, with nothing they can do
  o.x = v.x;
  o.y = v.y;
  o.moving = false;
  o.kx = o.ky = 0;
  o.dazed = Math.max(o.dazed || 0, 0.1);
  v.tick -= dt;
  if (v.tick <= 0) {
    v.tick = m.every;
    // (a quiet kind of hurt, so that they don't flash white at every squeeze)
    world.hurt(o, m.damage * rand(0.9, 1.1), o.x, o.y, 'poison', v.owner);
    scatter(world, o.x, o.y - 2, 2, 35, LEAVES);
  }
  return true;
}

function tunnelling(world, r, dt) {
  r.age += dt;
  const q = Math.min(1, r.age / r.time);
  r.crumb -= dt;
  if (r.crumb <= 0) {
    r.crumb = 0.045;
    const [x, y] = rootAt(r, q);
    scatter(world, x, y + FEET, 2, 34, EARTH, 'earth');
  }
  if (q < 1) return true;
  erupt(world, r);
  return false;
}

// the wavy way a root takes, `q` of the way along
function rootAt(r, q) {
  const dx = r.x1 - r.x0;
  const dy = r.y1 - r.y0;
  const len = Math.hypot(dx, dy) || 1;
  const sway = Math.sin(q * Math.PI * 3 + r.seed) * 5 * Math.sin(q * Math.PI);
  return [r.x0 + dx * q - (dy / len) * sway, r.y0 + dy * q + (dx / len) * sway];
}

const BITE = 0.34; // seconds a lunge takes

function blooming(world, f, dt) {
  f.age += dt;
  const m = f.spec;
  if (f.age >= f.life) {
    scatter(world, f.x, f.y - 6, 14, 55, PETALS, 'petal');
    scatter(world, f.x, f.y, 8, 40, LEAVES);
    return false;
  }
  if (f.age < 0.35) return true; // still coming up
  f.cd -= dt;
  if (f.bite !== null) {
    const was = f.bite;
    f.bite += dt;
    // halfway through the lunge the jaws snap shut
    if (was < BITE * 0.5 && f.bite >= BITE * 0.5) {
      const o = f.prey;
      if (o && reachable(o) && Math.hypot(o.x - f.x, o.y - f.y) <= m.reach + o.def.radius + 8) {
        if (!o.def.noKnock) {
          const away = Math.atan2(o.y - f.y, o.x - f.x);
          o.kx += Math.cos(away) * m.knock;
          o.ky += Math.sin(away) * m.knock * 0.7;
        }
        scatter(world, o.x, o.y - 4, 7, 55, PETALS, 'petal');
        world.hurt(o, m.bite * rand(0.9, 1.1), o.x, o.y, undefined, f.owner);
        if (world.sfx) world.sfx('smash', o.x);
      }
    }
    if (f.bite >= BITE) f.bite = null;
    return true;
  }
  let prey = null;
  let best = Infinity;
  world.eachEnemyNear(f.side, f.x, f.y, m.reach + 18, (o) => {
    if (!reachable(o)) return;
    const dist = Math.hypot(o.x - f.x, o.y - f.y);
    if (dist <= m.reach + o.def.radius && dist < best) {
      best = dist;
      prey = o;
    }
  });
  if (prey) {
    if (Math.abs(prey.x - f.x) > 2) f.face = prey.x > f.x ? 1 : -1;
    f.look = Math.atan2(prey.y - f.y, prey.x - f.x);
    if (f.cd <= 0) {
      f.prey = prey;
      f.bite = 0;
      f.cd = m.every;
    }
  }
  f.near = prey;
  return true;
}

// false once it has dropped to nothing
function standing(world, w, dt) {
  w.age += dt;
  if (w.flash > 0) w.flash -= dt;
  if (w.down !== null) {
    w.down += dt;
    return w.down < 0.28;
  }
  if (w.age >= w.life) {
    w.down = 0;
    scatter(world, w.x, w.y - 4, 14, 45, LEAVES);
    return true;
  }
  const m = w.spec;
  w.tick -= dt;
  if (w.tick <= 0 && w.age > 0.15) {
    w.tick = m.every;
    // whoever is pushing against it gets pricked and shoved back
    world.eachEnemyNear(w.side, w.x, w.y, m.half + 20, (o) => {
      if (o.buried || Math.abs(o.y - w.y) > m.half || Math.abs(o.x - w.x) > m.thorns + o.def.radius) return;
      if (!o.def.noKnock) o.kx += (o.x >= w.x ? 1 : -1) * m.knock;
      scatter(world, o.x, o.y - 2, 3, 40, LEAVES);
      world.hurt(o, m.prick * rand(0.9, 1.1), o.x, o.y, undefined, w.owner);
    });
  }
  return true;
}

// the walls take their places among the shields each frame
export function findWalls(world) {
  for (const w of world.drWalls) if (w.down === null && w.age > 0.12) world.shields.push(w);
}

export function stepDruidFx(world, dt) {
  if (world.drRoots.length) world.drRoots = world.drRoots.filter((r) => tunnelling(world, r, dt));
  if (world.drVines.length) world.drVines = world.drVines.filter((v) => gripping(world, v, dt));
  if (world.drFlowers.length) world.drFlowers = world.drFlowers.filter((f) => blooming(world, f, dt));
  if (world.drWalls.length) world.drWalls = world.drWalls.filter((w) => standing(world, w, dt));
  for (const b of world.drBits) {
    b.age += dt;
    if (b.y < b.floor || b.vy < 0) {
      // leaves and petals flutter down; earth falls like a stone
      const light = b.kind !== 'earth';
      b.vy = light ? Math.min(b.vy + 220 * dt, 46) : b.vy + 330 * dt;
      b.vx *= light ? 0.95 : 0.985;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.turn += b.spin * dt;
    }
  }
  if (world.drBits.some((b) => b.age >= b.life)) world.drBits = world.drBits.filter((b) => b.age < b.life);
}

// ---------------------------------------------------------------- drawing
// outlined like everything else in the game: 1.8 art px round the big shapes, 1.5 round the small
const EDGE = 1.8 * K;
const FINE = 1.5 * K;
const INK = '#1c1a22';
const STEM = '#4f8f2a';
const STEM_LITE = '#86c445';

// a leaf from its stalk at (x, y), pointing `angle`
export function drawLeaf(ctx, x, y, angle, long, wide, fill, line = FINE) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(long * 0.22, -wide, long * 0.72, -wide * 0.82, long, 0);
  ctx.bezierCurveTo(long * 0.72, wide * 0.82, long * 0.22, wide, 0, 0);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = line;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.strokeStyle = 'rgba(232, 255, 190, 0.7)';
  ctx.lineWidth = line * 0.7;
  ctx.beginPath();
  ctx.moveTo(long * 0.14, 0);
  ctx.lineTo(long * 0.74, 0);
  ctx.stroke();
  ctx.restore();
}

const bez = (a, b, c, d, t) => {
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
};

// A vine or stem along a curve [x0, y0, x1, y1, x2, y2, x3, y3], drawn out to `upTo` of its length, thick at the root
// and thin at the tip. Returns the points along it
function tendril(ctx, c, thick, upTo, fill = STEM, thin = 0.22) {
  if (upTo <= 0.02) return [];
  const N = 18;
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * upTo;
    pts.push([bez(c[0], c[2], c[4], c[6], t), bez(c[1], c[3], c[5], c[7], t)]);
  }
  const sides = [[], []];
  const normals = [];
  for (let i = 0; i <= N; i++) {
    const [ax, ay] = pts[Math.max(0, i - 1)];
    const [bx, by] = pts[Math.min(N, i + 1)];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    const half = (thick / 2) * (1 - (1 - thin) * (i / N));
    normals.push([nx, ny]);
    sides[0].push([pts[i][0] + nx * half, pts[i][1] + ny * half]);
    sides[1].push([pts[i][0] - nx * half, pts[i][1] - ny * half]);
  }
  ctx.beginPath();
  sides[0].concat(sides[1].slice().reverse()).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = FINE * 1.7;
  ctx.lineJoin = 'round';
  ctx.stroke(); // (stroked first and filled over, so that half the line shows, outside the shape)
  ctx.fill();
  ctx.strokeStyle = STEM_LITE;
  ctx.lineWidth = thick * 0.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 1; i < N - 1; i++) {
    const half = (thick / 2) * (1 - (1 - thin) * (i / N)) * 0.4;
    const x = pts[i][0] + normals[i][0] * half;
    const y = pts[i][1] + normals[i][1] * half;
    if (i === 1) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  return pts.map((p, i) => [p[0], p[1], normals[i][0], normals[i][1]]);
}

function thorn(ctx, [x, y, nx, ny], side, size) {
  ctx.beginPath();
  ctx.moveTo(x - ny * size * 0.6, y + nx * size * 0.6);
  ctx.lineTo(x + nx * side * size * 1.9, y + ny * side * size * 1.9);
  ctx.lineTo(x + ny * size * 0.6, y - nx * size * 0.6);
  ctx.closePath();
  ctx.fillStyle = '#e8d9a8';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = FINE * 0.7;
  ctx.stroke();
}

// the broken earth where something has come up
function mound(ctx, x, y, wide, grown) {
  if (grown <= 0.05) return;
  const w = wide * grown;
  ctx.beginPath();
  ctx.moveTo(x - w, y + 1);
  ctx.quadraticCurveTo(x - w * 0.62, y - w * 0.3, x - w * 0.2, y - w * 0.16);
  ctx.quadraticCurveTo(x, y - w * 0.4, x + w * 0.28, y - w * 0.18);
  ctx.quadraticCurveTo(x + w * 0.7, y - w * 0.28, x + w, y + 1);
  ctx.quadraticCurveTo(x, y + w * 0.34, x - w, y + 1);
  ctx.closePath();
  ctx.fillStyle = '#96683f';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = FINE;
  ctx.stroke();
  ctx.fillStyle = '#6a4628';
  for (const [dx, dy, r] of [[-0.52, 0.04, 0.12], [0.1, 0.1, 0.15], [0.56, 0.02, 0.1]]) {
    ctx.beginPath();
    ctx.ellipse(x + dx * w, y + dy * w, r * w, r * w * 0.6, 0, 0, TAU);
    ctx.fill();
  }
}

// The vines round someone, in two halves: what goes up behind them, and what is wound across their front
export function drawVineUnit(ctx, dpr, item) {
  const { v, front } = item;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const up = v.going === null ? Math.min(1, spring(Math.min(1, v.age / 0.38))) : Math.max(0, 1 - v.going / 0.3);
  if (up <= 0.03) return;
  const x = v.x;
  const foot = v.y + FEET;
  const w = v.wide;
  const high = w * 1.75;
  // they tighten with each squeeze
  const squeeze = v.going === null ? Math.max(0, 1 - (v.spec.every - v.tick) * 6) * 0.9 : 0;
  const sway = Math.sin(v.age * 4 + v.seed) * 0.8;
  if (!front) {
    mound(ctx, x, foot + 1, w * 1.15, up);
    for (const side of [-1, 1]) {
      const pts = tendril(ctx, [x + side * w * 0.95, foot, x + side * (w * 1.5), foot - high * 0.45, x + side * (w * 0.3 - squeeze), foot - high * 0.8, x - side * w * 0.45 + sway, foot - high * 1.06], 3.3, up);
      if (pts.length > 12) {
        drawLeaf(ctx, pts[6][0], pts[6][1], side > 0 ? -0.35 : Math.PI + 0.35, 5.6, 2.2, LEAVES[0]);
        drawLeaf(ctx, pts[17] ? pts[17][0] : pts[12][0], pts[17] ? pts[17][1] : pts[12][1], side > 0 ? Math.PI + 0.6 : -0.6, 4, 1.6, LEAVES[2]);
        thorn(ctx, pts[10], side, 0.75);
      }
    }
    return;
  }
  // two bands round their middle, one above the other, each winding up from one side to the other
  for (const [side, low, rise] of [[1, 0.16, 0.34], [-1, 0.46, 0.3]]) {
    const a = x - side * (w * 1.02);
    const b = x + side * (w * 0.98 - squeeze);
    const pts = tendril(ctx, [a, foot - high * low * 0.6, a + side * w * 0.45, foot - high * (low - 0.16), b - side * w * 0.45, foot - high * (low + rise * 0.55), b, foot - high * (low + rise)], 2.8 - (side < 0 ? 0.4 : 0), up, STEM, 0.4);
    if (pts.length > 12) {
      thorn(ctx, pts[5], side, 0.7);
      thorn(ctx, pts[12], -side, 0.65);
      drawLeaf(ctx, pts[18][0], pts[18][1], side > 0 ? -0.7 : Math.PI + 0.7, 4.8, 1.9, LEAVES[side > 0 ? 2 : 0]);
    }
  }
}

// one half of the flower's mouth, hinged at the origin and opening away to one side. Its mouth faces +x
function jaw(ctx, side, size) {
  ctx.save();
  ctx.scale(1, side);
  // the teeth along its edge
  ctx.fillStyle = '#fffbe8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = FINE * 0.75;
  for (let i = 0; i < 4; i++) {
    const tx = (3.2 + i * 2.5) * size;
    ctx.beginPath();
    ctx.moveTo(tx - 1.15 * size, -0.2 * size);
    ctx.lineTo(tx + 0.25 * size, 2.5 * size);
    ctx.lineTo(tx + 1.25 * size, -0.2 * size);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(13.6 * size, 0);
  ctx.bezierCurveTo(14.6 * size, -5.6 * size, 7.4 * size, -9.4 * size, 1.4 * size, -6.4 * size);
  ctx.quadraticCurveTo(-1.6 * size, -3.6 * size, 0, 0);
  ctx.closePath();
  ctx.fillStyle = side > 0 ? '#e64f95' : '#ff77b4';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = EDGE;
  ctx.lineJoin = 'round';
  ctx.stroke();
  // the soft lining along the inside, and freckles on the outside
  ctx.strokeStyle = '#ffc9df';
  ctx.lineWidth = 1.5 * size;
  ctx.beginPath();
  ctx.moveTo(1.8 * size, -1.3 * size);
  ctx.lineTo(11.8 * size, -1.3 * size);
  ctx.stroke();
  ctx.fillStyle = '#ffe3ee';
  for (const [dx, dy, r] of [[5, -5.6, 0.95], [8.8, -5, 0.75], [2.8, -3.9, 0.6]]) {
    ctx.beginPath();
    ctx.arc(dx * size, dy * size, r * size, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

export function drawFlowerUnit(ctx, dpr, f) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const grown = Math.max(0, Math.min(spring(Math.min(1, f.age / 0.45)), (f.life - f.age) / 0.35));
  if (grown <= 0.03) return;
  const foot = f.y + FEET + 1;
  const face = f.face;
  ctx.fillStyle = 'rgba(40, 42, 54, 0.2)';
  ctx.beginPath();
  ctx.ellipse(f.x, foot + 0.5, 11 * grown, 3.2 * grown, 0, 0, TAU);
  ctx.fill();
  // where its head is: swaying as it waits, flung at its prey as it bites
  const sway = Math.sin(f.age * 3.2 + f.seed);
  let hx = f.x + face * (3 + sway * 2.2) * grown;
  let hy = foot - (21 + Math.cos(f.age * 3.2 + f.seed) * 1.2) * grown;
  let aim = Math.sin(f.age * 2.1 + f.seed) * 0.12;
  let gape = 0.34 + Math.sin(f.age * 4.4) * 0.1;
  if (f.bite !== null && f.prey) {
    const q = f.bite / BITE;
    const out = Math.sin(Math.PI * Math.min(1, q));
    const tx = clamp(f.prey.x - f.x, -f.spec.reach, f.spec.reach);
    const ty = clamp(f.prey.y - 5 - (foot - 21), -16, 20);
    hx += (f.x + tx * 0.72 - hx) * out;
    hy += (foot - 21 + ty * 0.8 - hy) * out;
    aim = clamp(Math.atan2(ty + 10, Math.abs(tx) + 6) * out, -0.5, 0.95);
    gape = q < 0.5 ? 0.35 + q * 1.5 : 0.04;
  } else if (f.near) gape = 0.5 + Math.sin(f.age * 9) * 0.12;
  mound(ctx, f.x, foot, 9, Math.min(1, grown));
  // broad leaves at its foot
  for (const [angle, long, fill] of [[-2.75, 12, LEAVES[1]], [-0.4, 12.5, LEAVES[0]], [-2.2, 8.5, LEAVES[2]]]) {
    drawLeaf(ctx, f.x, foot - 1.5, angle + sway * 0.06, long * grown, long * 0.36 * grown, fill, EDGE);
  }
  const stem = tendril(ctx, [f.x, foot - 1, f.x - face * 9 * grown, foot - 9 * grown, hx - face * 11, hy + 8, hx - face * 3.5 * grown, hy + 0.5], 4.6 * grown, 1, STEM, 0.62);
  if (stem.length) {
    drawLeaf(ctx, stem[8][0], stem[8][1], face > 0 ? Math.PI + 0.5 : -0.5, 7 * grown, 2.6 * grown, LEAVES[0]);
    thorn(ctx, stem[12], face, 0.8);
  }
  ctx.save();
  ctx.translate(hx - face * 3.5 * grown, hy);
  ctx.scale(face * grown, grown);
  ctx.rotate(aim);
  // a ruff of petals behind its head
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.52 + (i / 6) * 0.96);
    drawLeaf(ctx, 1, 0, a + Math.sin(f.age * 5 + i) * 0.05, 9.4, 3.2, i % 2 ? '#ffd23f' : '#ffb41f', FINE);
  }
  // the dark of its mouth
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 11, -gape, gape);
  ctx.closePath();
  ctx.fillStyle = '#6a1236';
  ctx.fill();
  for (const side of [1, -1]) {
    ctx.save();
    ctx.rotate(-side * gape);
    jaw(ctx, side, 1.06);
    ctx.restore();
  }
  // two leafy tufts where the jaws join
  drawLeaf(ctx, 0, 0, Math.PI - 0.5, 6, 2.4, LEAVES[1]);
  drawLeaf(ctx, 0, 0, Math.PI + 0.5, 6, 2.4, LEAVES[0]);
  ctx.restore();
}

const CLUMP = [[-3, -17, -0.9], [4, -14, -0.2], [-4, -9, -2.5], [3.5, -6, 0.35], [-3.5, -1, 2.9], [4, 2, 0.15], [-4.5, 7, -2.8], [3, 9, 0.7], [-1, 14, 2.2], [1, -11, -1.6], [-1, -4, -2], [1.5, 4.5, -0.8], [0, 11, 1.3], [0, -19, -1.57]];

export function drawWallUnit(ctx, dpr, w) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const up = w.down === null ? spring(Math.min(1, w.age / 0.32)) : Math.max(0, 1 - w.down / 0.28);
  if (up <= 0.03) return;
  const high = (w.spec.half / 22) * 0.78;
  const foot = w.y + FEET + 1;
  const shake = w.flash > 0 ? Math.sin(w.flash * 95) * 1.1 : 0;
  const x = w.x + shake;
  ctx.fillStyle = 'rgba(40, 42, 54, 0.18)';
  ctx.beginPath();
  ctx.ellipse(w.x, foot + 1, 13.5 * up, 4 * up, 0, 0, TAU);
  ctx.fill();
  ctx.save();
  ctx.translate(x, foot);
  ctx.scale(up, up);
  ctx.translate(-x, -foot);
  const mid = foot - 15 * high;
  // (nothing of it shows below the ground it grows out of)
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 34, foot - 80, 68, 80.5);
  ctx.clip();
  // thorny stems woven up through it
  for (const [bx, lean, tall] of [[-5, 6, 36], [4, -7, 33], [0, 3, 39]]) {
    const pts = tendril(ctx, [x + bx, foot + 2, x + bx + lean, foot - tall * 0.32 * high, x + bx - lean, foot - tall * 0.68 * high, x + bx + lean * 0.4, foot - tall * high], 3.2, 1, '#7a5a32', 0.3);
    if (pts.length > 12) {
      thorn(ctx, pts[6], lean > 0 ? 1 : -1, 0.9);
      thorn(ctx, pts[12], lean > 0 ? -1 : 1, 0.8);
    }
  }
  // the thick of the leaves, back ones darker
  for (let i = 0; i < CLUMP.length; i++) {
    const [dx, dy, a] = CLUMP[i];
    const stir = Math.sin(w.age * 3.4 + i * 1.7 + w.seed) * 0.09;
    for (const [turn, long, shade] of [[0.5, 10.5, 3], [-0.28, 11.5, i % 3 === 0 ? 2 : i % 3 === 1 ? 0 : 1]]) {
      drawLeaf(ctx, x + dx * 0.55, mid + dy * high, a + turn + stir, long, 4.3, LEAVES[shade], shade === 3 ? FINE : EDGE);
    }
  }
  // little blossoms on it
  for (const [dx, dy, s] of [[-2, -13, 1], [3.6, -2, 0.85], [-3.4, 8, 0.9]]) {
    const cx = x + dx;
    const cy = mid + dy * high;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + w.seed;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 1.8 * s, cy + Math.sin(a) * 1.8 * s, 1.5 * s, 0, TAU);
      ctx.fillStyle = '#ffa2cc';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = FINE * 0.7;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, 1.2 * s, 0, TAU);
    ctx.fillStyle = '#ffd23f';
    ctx.fill();
  }
  ctx.restore();
  mound(ctx, x, foot, 12, 1);
  ctx.restore();
}

// under the units: roots racing along beneath the ground, heaving it up behind them
export function drawDruidGround(ctx, world) {
  if (!world.drRoots || !world.drRoots.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const r of world.drRoots) {
    const q = Math.min(1, r.age / r.time);
    const pts = [];
    for (let i = 0; i <= 22; i++) {
      const [x, y] = rootAt(r, (i / 22) * q);
      pts.push([x, y + FEET]);
    }
    for (const [colour, wide] of [[INK, 4.6 + FINE * 2], ['#96683f', 4.6], ['#c3905c', 1.5]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = wide;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
    // sprigs poking out of it as it goes, and the heave at its head
    for (let i = 4; i < pts.length - 2; i += 5) {
      drawLeaf(ctx, pts[i][0], pts[i][1], -Math.PI / 2 + (i % 2 ? 0.7 : -0.7), 4.4, 1.7, LEAVES[i % 2 ? 0 : 2]);
    }
    const [hx, hy] = pts[pts.length - 1];
    mound(ctx, hx, hy + 0.5, 7, 1);
  }
  ctx.restore();
}

// over the units: leaves, petals and crumbs of earth
export function drawDruidAir(ctx, world) {
  if (!world.drBits || !world.drBits.length) return;
  ctx.save();
  for (const b of world.drBits) {
    ctx.globalAlpha = Math.min(1, (b.life - b.age) * 4);
    if (b.kind === 'earth') {
      ctx.fillStyle = b.colour;
      ctx.fillRect(b.x - b.size * 0.4, b.y - b.size * 0.4, b.size * 0.8, b.size * 0.8);
    } else drawLeaf(ctx, b.x, b.y, b.turn, b.size * (b.kind === 'petal' ? 1.7 : 2), b.size * (b.kind === 'petal' ? 0.85 : 0.68), b.colour, FINE * 0.65);
  }
  ctx.restore();
}
