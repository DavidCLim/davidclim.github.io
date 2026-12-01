// The Druid, a wizard of plants. He does no casting: the plants rise out of the ground for him while he goes about.
//   grabbing vines    the soil cracks under the thickest crowd and vines burst up and wrap round them: held fast, they
//                     can neither move nor attack, but everyone else can still shoot them
//   venus flytraps    something burrows up under an enemy: a flytrap comes part way out of the ground, gapes, snaps
//                     shut on them and sinks away again
//   leaf wall         when he is hit or someone gets close, a hedge springs up in front of him that stops shots and
//                     pricks whoever pushes against it
// The very big are too strong to be held: the vines only lash at them.
import { TAU, K, FEET } from './config.js?v=308';
import { WALL, WATER } from './terrain.js?v=308';
import { interrupt, tooHeavy } from './bubble.js?v=308';
import { popLamp } from './genie.js?v=308';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// springs up past full size and settles back
const spring = (q) => (q >= 1 ? 1 : 1 - Math.cos(q * Math.PI * 2.4) * (1 - q) ** 1.6);

export function resetDruidFx(world) {
  world.drRoots = []; // places where the soil is cracking and vines are about to come up
  world.drVines = []; // the vines round each one they hold
  world.drTraps = []; // flytraps
  world.drWalls = [];
  world.drBits = []; // leaves and crumbs of earth in the air
}

const LEAVES = ['#7cc23e', '#559a2c', '#9ed452', '#3f7d24'];
const EARTH = ['#8a5f3a', '#6e4a2c', '#a9794c'];
const CHOMP = ['#d43b52', '#78bf3c', '#a6d95a'];

function scatter(world, x, y, n, speed, colours, kind = 'leaf') {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU);
    const sp = speed * rand(0.35, 1.15);
    world.drBits.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - speed * 0.6, turn: rand(0, TAU), spin: rand(-9, 9), size: rand(1.6, 3), colour: colours[i % colours.length], kind, floor: y + rand(4, 11), age: 0, life: rand(0.45, 0.95) });
  }
}

// can the vines or a flytrap get hold of them at all (a lamp only takes the knock, and one up in a tower is behind walls)
const reachable = (o) => !o.dead && !o.buried && !(o.perch && o.perch.state !== 'walk');

// plants only come up through ground: never out of water or a wall
const soil = (world, x, y) => !(world.terrain.at(x, y + FEET) & (WALL | WATER));

// the middle of the thickest crowd of this side's enemies within `far` of him (the nearer of two alike)
function crowd(world, u, reach, far) {
  let spot = null;
  let best = 0;
  for (const o of world.units) {
    if (o.side === u.side || !reachable(o) || o.vined || !soil(world, o.x, o.y) || Math.hypot(o.x - u.x, o.y - u.y) > far) continue;
    let n = 0;
    let x = 0;
    let y = 0;
    world.eachEnemyNear(u.side, o.x, o.y, reach, (p) => {
      if (!reachable(p) || p.vined || !soil(world, p.x, p.y) || Math.hypot(p.x - o.x, p.y - o.y) > reach) return;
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

// ---------------------------------------------------------------- calling up the plants
// the soil starts to crack where the vines are going to come up
function stirVines(world, u, spot) {
  const m = u.def.vines;
  world.drRoots.push({ x1: spot.x, y1: spot.y, age: 0, time: m.warn, seed: rand(0, TAU), side: u.side, owner: u, spec: m, crumb: 0 });
  if (world.sfx) world.sfx('slam', spot.x);
}

function erupt(world, r) {
  const m = r.spec;
  const x = r.x1;
  const y = r.y1;
  scatter(world, x, y + FEET, 14, 75, EARTH, 'earth');
  scatter(world, x, y, 10, 60, LEAVES);
  const found = [];
  world.eachEnemyNear(r.side, x, y, m.radius + 20, (o) => {
    if (reachable(o) && soil(world, o.x, o.y) && Math.hypot(o.x - x, o.y - y) <= m.radius + o.def.radius) found.push(o);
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

// flytraps go after enemies in reach of him, each a different one, and not one that already has a trap coming for it
function setTraps(world, u) {
  const m = u.def.trap;
  const taken = new Set(world.drTraps.filter((p) => !p.snapped).map((p) => p.prey));
  const near = [];
  for (const o of world.units) {
    if (o.side === u.side || !reachable(o) || o.swept || taken.has(o)) continue;
    const dist = Math.hypot(o.x - u.x, o.y - u.y);
    if (dist <= m.range) near.push({ o, dist });
  }
  near.sort((a, b) => a.dist - b.dist);
  let set = 0;
  for (const { o } of near) {
    if (set >= m.count) break;
    // (it comes up just to one side of them, on his side, facing them)
    const face = o.x >= u.x ? 1 : -1;
    if (!soil(world, o.x - face * m.beside, o.y + 0.6)) continue;
    world.drTraps.push({ trap: true, x: o.x - face * m.beside, y: o.y + 0.6, face, prey: o, age: -set * 0.22, snapped: false, risen: false, seed: rand(0, TAU), crumb: 0, spec: m, side: u.side, owner: u });
    set++;
  }
  return set;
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
  u.vineCd = (u.vineCd === undefined ? d.vines.first : u.vineCd) - dt;
  u.trapCd = (u.trapCd === undefined ? d.trap.first : u.trapCd) - dt;
  u.wallCd = (u.wallCd || 0) - dt;
  const hurtNow = u.druidHp !== undefined && u.hp < u.druidHp;
  u.druidHp = u.hp;
  if (u.wallCd <= 0 && t && (hurtNow || nearestFoe(world, u) < d.wall.near)) {
    raiseWall(world, u, t);
    u.wallCd = d.wall.cooldown;
  }
  if (t) {
    const dx = t.x - u.x;
    const dy = t.y - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
    if (dist > d.holdDist) {
      u.x += (dx / dist) * speed * dt;
      u.y += (dy / dist) * speed * dt;
      u.moving = true;
    } else if (dist < d.holdDist * 0.55) {
      u.x -= (dx / dist) * speed * 0.8 * dt;
      u.y -= (dy / dist) * speed * 0.8 * dt;
      u.moving = true;
    }
    // the plants see to themselves: no stopping and no casting
    if (u.vineCd <= 0) {
      const spot = crowd(world, u, d.vines.radius, d.vines.range);
      if (spot) {
        stirVines(world, u, spot);
        u.vineCd = rand(d.vines.cooldown[0], d.vines.cooldown[1]);
      } else u.vineCd = 0.3;
    }
    if (u.trapCd <= 0) u.trapCd = setTraps(world, u) ? rand(d.trap.cooldown[0], d.trap.cooldown[1]) : 0.3;
  } else world.marchStep(u, dt, speed * 0.85);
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

// the soil cracking before vines come through it
function stirring(world, r, dt) {
  r.age += dt;
  r.crumb -= dt;
  if (r.crumb <= 0) {
    r.crumb = 0.07;
    scatter(world, r.x1 + rand(-11, 11), r.y1 + FEET + rand(-3, 3), 2, 30, EARTH, 'earth');
  }
  if (r.age < r.time) return true;
  erupt(world, r);
  return false;
}

// One flytrap, from the first stir of the soil to the last of it going under. `age` runs: burrowing (till `rumble`),
// coming up and gaping, the snap (at `snap`), chewing, and going down again (done at `gone`)
function hunting(world, p, dt) {
  p.age += dt;
  if (p.age < 0) return true;
  const m = p.spec;
  const o = p.prey;
  p.crumb -= dt;
  if (p.age < m.rumble) {
    // while it is still under the ground it keeps after them
    if (o && reachable(o) && !o.swept) {
      const tx = o.x - p.face * m.beside;
      const ty = o.y + 0.6;
      const dist = Math.hypot(tx - p.x, ty - p.y);
      const step = Math.min(dist, m.burrow * dt);
      const nx = p.x + ((tx - p.x) / (dist || 1)) * step;
      const ny = p.y + ((ty - p.y) / (dist || 1)) * step;
      if (dist > 0.5 && soil(world, nx, ny)) {
        p.x = nx;
        p.y = ny;
      }
    }
    if (p.crumb <= 0) {
      p.crumb = 0.07;
      scatter(world, p.x + rand(-6, 6), p.y + FEET, 2, 28, EARTH, 'earth');
    }
    return true;
  }
  if (!p.risen) {
    p.risen = true;
    scatter(world, p.x, p.y + FEET, 12, 70, EARTH, 'earth');
    if (world.sfx) world.sfx('whoosh', p.x);
  }
  if (!p.snapped && p.age >= m.snap) {
    p.snapped = true;
    // the jaws close on whoever is in them: the one it came for, or else whoever is nearest
    let got = o && reachable(o) && Math.hypot(o.x - p.x, o.y - p.y) <= m.reach + o.def.radius ? o : null;
    if (!got) {
      let best = Infinity;
      world.eachEnemyNear(p.side, p.x, p.y, m.reach + 18, (q) => {
        const dist = Math.hypot(q.x - p.x, q.y - p.y);
        if (reachable(q) && dist <= m.reach + q.def.radius && dist < best) {
          best = dist;
          got = q;
        }
      });
    }
    if (got) {
      p.bit = true;
      scatter(world, got.x, got.y - 3, 9, 60, CHOMP);
      world.hurt(got, m.bite * rand(0.9, 1.1), got.x, got.y, undefined, p.owner);
    }
    if (world.sfx) world.sfx(got ? 'smash' : 'hit', p.x);
  }
  if (p.age < m.gone) return true;
  scatter(world, p.x, p.y + FEET, 6, 35, EARTH, 'earth');
  return false;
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
  if (world.drRoots.length) world.drRoots = world.drRoots.filter((r) => stirring(world, r, dt));
  if (world.drVines.length) world.drVines = world.drVines.filter((v) => gripping(world, v, dt));
  if (world.drTraps.length) world.drTraps = world.drTraps.filter((p) => hunting(world, p, dt));
  if (world.drWalls.length) world.drWalls = world.drWalls.filter((w) => standing(world, w, dt));
  for (const b of world.drBits) {
    b.age += dt;
    if (b.y < b.floor || b.vy < 0) {
      // leaves flutter down; earth falls like a stone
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
  // the two uprights shoot out of the ground first, and the bands wind round just behind them
  const rise = Math.min(1, Math.max(0, (v.age - (front ? 0.14 : 0)) / 0.3));
  const up = v.going === null ? rise * (2 - rise) : Math.max(0, 1 - v.going / 0.3);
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

// ---------------------------------------------------------------- the venus flytrap
const smooth = (q) => {
  const c = q < 0 ? 0 : q > 1 ? 1 : q;
  return c * c * (3 - 2 * c);
};
const LOBE = 13; // how long each half of the trap is

// Each half is seen from the side: a plump green clam shell lying along +x from the hinge, `side` being which way its
// back bulges. Its free edge runs straight from hinge to tip and carries a row of long fine teeth; inside that edge is
// as much of its red mouth as can be seen, more the wider it gapes
function lobeShape(ctx, side) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(0.4, side * 7.6, 10.4, side * 9.4, LOBE, side * 0.3);
  ctx.quadraticCurveTo(LOBE * 0.52, -side * 0.5, 0, 0);
  ctx.closePath();
}

function lobe(ctx, side, gape) {
  lobeShape(ctx, side);
  ctx.fillStyle = side > 0 ? '#74ad32' : '#8cc63f';
  ctx.fill();
  // a shine along its back
  ctx.strokeStyle = 'rgba(214, 240, 142, 0.85)';
  ctx.lineWidth = 1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(3, side * 4.9);
  ctx.quadraticCurveTo(7.4, side * 7.1, 10.6, side * 4.6);
  ctx.stroke();
  // the red inside
  const deep = 5.4 * gape;
  if (deep > 0.6) {
    ctx.beginPath();
    ctx.moveTo(0.9, side * 0.2);
    ctx.bezierCurveTo(2, side * deep, 9.8, side * deep * 1.12, LOBE - 0.9, side * 0.4);
    ctx.quadraticCurveTo(LOBE * 0.52, -side * 0.1, 0.9, side * 0.2);
    ctx.closePath();
    ctx.fillStyle = '#c4294a';
    ctx.fill();
    ctx.strokeStyle = '#7c1230';
    ctx.lineWidth = 0.55;
    ctx.stroke();
    // the little trigger hairs
    if (deep > 2.8) {
      ctx.strokeStyle = '#5c0d1e';
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      for (const [x, y] of [[4, 0.55], [6.8, 0.66], [9.4, 0.5]]) {
        ctx.moveTo(x, side * deep * y);
        ctx.lineTo(x + 0.5, side * (deep * y - 1.6));
      }
      ctx.stroke();
    }
  }
  lobeShape(ctx, side);
  ctx.strokeStyle = INK;
  ctx.lineWidth = EDGE;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// the teeth along one half's edge, reaching across toward the other half; the two rows are set between one another,
// so that they lace together when it shuts
function teeth(ctx, side) {
  ctx.lineJoin = 'round';
  for (let i = 0; i < 6; i++) {
    const t = 0.2 + i * 0.135 + (side > 0 ? 0.065 : 0);
    const x = LOBE * t;
    const y = side * (0.5 - Math.sin(Math.PI * t) * 0.35);
    const long = 4.3 - Math.abs(i - 2.5) * 0.36;
    const tx = x + long * 0.5;
    const ty = y - side * long * 0.86;
    ctx.beginPath();
    ctx.moveTo(x - 0.75, y);
    ctx.quadraticCurveTo(x + 0.1, y - side * long * 0.5, tx, ty);
    ctx.quadraticCurveTo(x + 1.2, y - side * long * 0.42, x + 0.75, y);
    ctx.closePath();
    ctx.strokeStyle = INK;
    ctx.lineWidth = FINE * 0.9;
    ctx.stroke();
    ctx.fillStyle = '#f1f7b8';
    ctx.fill();
  }
}

// the trap itself, pointing along +x from the hinge: `open` radians each half stands apart
function trapHead(ctx, open) {
  const gape = Math.min(1, 0.04 + open / 0.78);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * open);
    lobe(ctx, side, gape);
    ctx.restore();
  }
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * open);
    teeth(ctx, side);
    ctx.restore();
  }
  // the knuckle where they hinge
  ctx.beginPath();
  ctx.arc(0.3, 0, 2, 0, TAU);
  ctx.fillStyle = '#5f9e2e';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = FINE;
  ctx.stroke();
}

export function drawTrapUnit(ctx, dpr, p) {
  if (p.age < 0) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const m = p.spec;
  const x = p.x;
  const ground = p.y + FEET + 1;
  const face = p.face;
  const burrowing = p.age < m.rumble;
  // how far out of the ground it is: up quickly, held there, and down again at the end. It never comes right out
  const up = burrowing ? 0 : Math.min(spring(Math.min(1, (p.age - m.rumble) / 0.24)), 1 - smooth((p.age - (m.gone - 0.4)) / 0.34));
  // the broken ground: it heaves while the thing is under it, and settles when it has gone
  const heave = burrowing ? smooth(p.age / 0.16) : Math.min(1, (m.gone - p.age) / 0.14);
  if (heave <= 0.02) return;
  const jolt = burrowing ? Math.sin(p.age * 48 + p.seed) * 0.9 : 0;
  ctx.fillStyle = '#4a2e18';
  ctx.beginPath();
  ctx.ellipse(x + jolt, ground, 8.6 * heave, 3 * heave, 0, 0, TAU);
  ctx.fill();
  if (up > 0.02) {
    // the gape as it rises, the snap, and a couple of chews
    const wide = 0.92 * smooth((p.age - m.rumble) / (m.snap - m.rumble - 0.12));
    const shut = smooth((p.age - (m.snap - 0.09)) / 0.09);
    const chew = p.snapped ? Math.max(0, Math.sin((p.age - m.snap) * 19)) * 0.13 * Math.max(0, 1 - (p.age - m.snap) / 0.45) : 0;
    const open = wide * (1 - shut) + 0.03 + chew;
    // it leans at them, and throws itself forward as it snaps
    const lunge = Math.sin(Math.PI * smooth((p.age - (m.snap - 0.14)) / 0.32));
    const lean = -Math.PI / 2 + face * (0.34 + 0.62 * lunge) + Math.sin(p.age * 11 + p.seed) * 0.04;
    const high = 7.5 * up + lunge * 1.6;
    const hx = x + face * (0.8 + lunge * 3.4) * up;
    const hy = ground - high;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 40, ground - 60, 80, 60); // (whatever is below the ground is not to be seen)
    ctx.clip();
    // a couple of the flat leaves it grows from, coming up with it
    for (const [angle, long] of [[-2.62, 11], [-0.52, 11.5]]) {
      drawLeaf(ctx, x, ground + 2.5 - up * 2, angle, long * Math.min(1, up), 3.5 * Math.min(1, up), '#5f9e2e', EDGE);
    }
    // its stalk: short, broad and flat
    tendril(ctx, [x - face * 2.2, ground + 6, x - face * 4, ground - high * 0.35, hx - face * 2.4, hy + high * 0.45, hx, hy + 0.6], 5.4 * Math.min(1, up), 1, '#5f9e2e', 0.7);
    ctx.translate(hx, hy);
    ctx.rotate(lean);
    const size = Math.min(1.06, 0.45 + 0.55 * up) * m.size;
    ctx.scale(size, size * face);
    trapHead(ctx, open);
    ctx.restore();
  }
  // broken earth heaped round the near side of the hole, over the foot of the stalk: a ragged row of clods
  ctx.strokeStyle = INK;
  ctx.lineWidth = FINE;
  ctx.lineJoin = 'round';
  for (const [dx, dy, wide, high, turn] of [[-9, 0.4, 2.6, 1.8, 0.5], [8.8, 0.2, 2.8, 1.9, -0.3], [-5.4, 2, 3.4, 2.3, -0.4], [5.2, 2.1, 3.2, 2.2, 0.7], [-0.4, 2.9, 4, 2.4, 0.15]]) {
    ctx.beginPath();
    for (let n = 0; n < 6; n++) {
      const a = turn + (n / 6) * TAU;
      const far = n % 2 ? 0.82 : 1.12;
      const px = x + jolt + (dx + Math.cos(a) * wide * far) * heave;
      const py = ground + (dy + Math.sin(a) * high * far) * heave;
      if (n) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = dy > 1 ? '#96683f' : '#7d542f';
    ctx.fill();
    ctx.stroke();
  }
  if (burrowing) {
    // the soil humped up, with cracks running through it
    mound(ctx, x + jolt, ground + 1.5, 9 * heave, 0.75 + 0.25 * smooth(p.age / m.rumble));
    ctx.strokeStyle = '#3a2412';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(x + jolt, ground - 1.2);
      ctx.lineTo(x + jolt + side * 4 * heave, ground + 0.2);
      ctx.lineTo(x + jolt + side * 6.4 * heave, ground - 1.4);
      ctx.lineTo(x + jolt + side * 10 * heave, ground + 0.8);
    }
    ctx.stroke();
  }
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

// under the units: the ground cracking open where vines are about to come through
export function drawDruidGround(ctx, world) {
  if (!world.drRoots || !world.drRoots.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const r of world.drRoots) {
    const q = Math.min(1, r.age / r.time);
    const x = r.x1;
    const y = r.y1 + FEET;
    // cracks running out from the middle
    for (const [colour, wide] of [['rgba(86, 56, 30, 0.6)', 0.9]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = wide;
      ctx.beginPath();
      for (let n = 0; n < 7; n++) {
        const a = r.seed + (n / 7) * TAU;
        const far = r.spec.radius * (0.34 + (n % 3) * 0.1) * Math.min(1, q * 1.5);
        ctx.moveTo(x, y);
        for (let i = 1; i <= 3; i++) {
          const bend = a + (i % 2 ? 0.28 : -0.22);
          ctx.lineTo(x + Math.cos(bend) * far * (i / 3), y + Math.sin(bend) * far * (i / 3) * 0.5);
        }
      }
      ctx.stroke();
    }
    mound(ctx, x, y, 11, q);
    // and little shoots already poking through
    for (let n = 0; n < 5; n++) {
      const a = r.seed + n * 2.4;
      const far = r.spec.radius * 0.62;
      drawLeaf(ctx, x + Math.cos(a) * far, y + Math.sin(a) * far * 0.5, -Math.PI / 2 + Math.cos(a) * 0.6, 5.5 * Math.max(0, q - 0.35), 2 * Math.max(0, q - 0.35), LEAVES[n % 2 ? 0 : 2]);
    }
  }
  ctx.restore();
}

// over the units: leaves and crumbs of earth
export function drawDruidAir(ctx, world) {
  if (!world.drBits || !world.drBits.length) return;
  ctx.save();
  for (const b of world.drBits) {
    ctx.globalAlpha = Math.min(1, (b.life - b.age) * 4);
    if (b.kind === 'earth') {
      ctx.fillStyle = b.colour;
      ctx.fillRect(b.x - b.size * 0.4, b.y - b.size * 0.4, b.size * 0.8, b.size * 0.8);
    } else drawLeaf(ctx, b.x, b.y, b.turn, b.size * 2, b.size * 0.68, b.colour, FINE * 0.65);
  }
  ctx.restore();
}
