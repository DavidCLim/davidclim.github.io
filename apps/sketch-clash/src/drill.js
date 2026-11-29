// The Drill Trooper: he picks someone worth getting behind (snipers, archers, whoever hides at the back, a Shield
// Trooper), drills down into the ground, tunnels there where nothing can touch him, and bursts up behind them, throwing
// whoever is close onto their backs. Then he drills whoever is in front of him while the drill cools off, before he can
// dig again. He can't tunnel under water.
import { TAU, FEET } from './config.js?v=278';
import { WATER, WALL } from './terrain.js?v=278';

const rand = (a, b) => a + Math.random() * (b - a);

export function resetDrillFx(world) {
  world.soil = []; // clods thrown up
  world.tunnels = []; // the ridges of earth they raise as they tunnel, each one running up to whoever is making it
  world.drillHoles = []; // where he went down and came up
}

// clods of earth flying up from a point on the ground (y: the ground there)
function throwSoil(world, x, y, n, speed, lift) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU;
    const sp = speed * rand(0.3, 1);
    world.soil.push({ x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 1.6, z: 1, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.4, vz: lift * rand(0.4, 1), age: 0, life: rand(0.5, 0.95), size: rand(1.2, 2.8), turn: rand(0, TAU), spin: rand(-10, 10) });
  }
}

// the ridge starts where he went down (x, y: on the ground)
function openTunnel(world, u, x, y) {
  u.tunnel = { owner: u, pts: [{ x, y, n: 0, age: 0, seed: Math.random() }], px: x, py: y, run: 0, steps: 0, dx: u.facing, dy: 0 };
  world.tunnels.push(u.tunnel);
}

// the ridge follows him, a point every couple of paces, snaking a little from side to side as a mole's does
function digOn(world, u) {
  const t = u.tunnel;
  if (!t) return;
  const x = u.x;
  const y = u.y + FEET;
  let gap = Math.hypot(x - t.px, y - t.py);
  while (gap >= 3.6) {
    t.dx = (x - t.px) / gap;
    t.dy = (y - t.py) / gap;
    t.px += t.dx * 3.6;
    t.py += t.dy * 3.6;
    t.run += 3.6;
    const side = Math.sin(t.run * 0.17) * 1.7;
    t.pts.push({ x: t.px - t.dy * side, y: t.py + t.dx * side * 0.6, n: ++t.steps, age: 0, seed: Math.random() });
    if (Math.random() < 0.14) throwSoil(world, x + t.dx * 7, y + t.dy * 4, 1, 34, 80);
    gap = Math.hypot(x - t.px, y - t.py);
  }
}

function dustRing(world, x, y, n, wide) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    world.puffs.push({ x: x + Math.cos(a) * wide * 0.35, y: y + Math.sin(a) * wide * 0.14, vx: Math.cos(a) * wide * 1.6, vy: Math.sin(a) * wide * 0.6 - 4, age: 0, life: rand(0.35, 0.65), size: rand(1.8, 3.2), dust: true });
  }
}

const reachable = (o) => !o.dead && !o.buried && !o.def.flying && !(o.alt > 0.3) && !(o.perch && o.perch.state !== 'walk');

// who to tunnel to: near is good, but those who shoot from a distance and those behind a shield are far better
function pickPrey(world, u) {
  let best = null;
  let bestScore = Infinity;
  for (const o of world.units) {
    if (o.side === u.side || !reachable(o)) continue;
    const dist = Math.hypot(o.x - u.x, o.y - u.y);
    if (dist < u.def.dig.minDist || dist > u.def.sight) continue;
    let score = dist;
    if (o.def.kind === 'sniper' || o.def.kind === 'archer') score -= 440; // well worth the longer way round
    else if ((o.def.range || 0) >= 230) score -= 90;
    if (o.def.guard) score -= 110;
    if (score < bestScore) {
      best = o;
      bestScore = score;
    }
  }
  return best;
}

const onField = (world, x, y) => [Math.max(14, Math.min(world.w - 14, x)), Math.max(24, Math.min(world.h - 24, y))];

// where he means to come up: just behind them (the side their back is to). Never in water or inside a wall
function behind(world, u, o) {
  const gap = o.def.radius + u.def.dig.behind;
  for (const [dx, dy] of [[-(o.facing || 1) * gap, 2], [0, -gap], [0, gap], [(o.facing || 1) * gap, 2]]) {
    const [x, y] = onField(world, o.x + dx, o.y + dy);
    if (!(world.terrain.at(x, y + FEET) & (WATER | WALL))) return [x, y];
  }
  return null;
}

// is there only dry ground (walls don't matter, he goes under them) from here to there
function dryWay(world, x0, y0, x1, y1) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 5));
  for (let i = 0; i <= n; i++) {
    if (world.terrain.at(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n + FEET) & WATER) return false;
  }
  return true;
}

// down he goes: nothing can see him, hit him or follow him
function bury(world, u) {
  u.buried = true;
  u.burn = u.poison = u.dazed = u.slow = u.kx = u.ky = 0;
  for (const o of world.units) if (o.target === u) o.target = null;
}

function surface(world, u) {
  const a = u.def.dig;
  u.buried = false;
  u.digState = 'pop';
  u.digT = 0;
  const gy = u.y + FEET;
  // the ridge stops where he came out, and settles from there
  digOn(world, u);
  if (u.tunnel) {
    u.tunnel.owner = null;
    u.tunnel = null;
  }
  world.drillHoles.push({ x: u.x, y: gy, age: 0, life: 3.2, burst: true, seed: Math.random() * TAU });
  throwSoil(world, u.x, gy, 22, 75, 150);
  dustRing(world, u.x, gy, 14, 22);
  // everyone around is thrown: the light ones onto their backs
  world.eachEnemyNear(u.side, u.x, u.y, a.popRadius + 24, (o) => {
    const dx = o.x - u.x;
    const dy = o.y - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > a.popRadius + o.def.radius || o.def.flying || o.alt > 0.3) return;
    world.hurt(o, a.popDamage * rand(0.9, 1.1), o.x, o.y, undefined, u);
    if (o.dead || o.def.noKnock) return;
    if (o.def.hp <= 300 && world.trip) world.trip(o, (dx / dist) * 120, (dy / dist) * 120);
    else {
      o.kx += (dx / dist) * a.popKnock * 0.35;
      o.ky += (dy / dist) * a.popKnock * 0.35;
    }
  });
  if (u.prey && !u.prey.dead) {
    u.target = u.prey;
    if (Math.abs(u.prey.x - u.x) > 2) u.facing = u.prey.x > u.x ? 1 : -1;
  }
  u.retargetT = 0.4;
  if (world.sfx) {
    world.sfx('slam', u.x);
    world.sfx('smash', u.x);
  }
}

export function stepDrill(world, u, dt) {
  const d = u.def;
  const a = d.dig;
  const speed = d.speed * u.speedMul;
  u.pose = 1;
  u.digCd = Math.max(0, (u.digCd === undefined ? a.first : u.digCd) - dt);
  u.drilling = false;
  const gy = u.y + FEET;

  if (u.digState === 'dig') {
    u.digT += dt;
    u.soilT = (u.soilT || 0) - dt;
    if (u.soilT <= 0) {
      u.soilT = 0.07;
      throwSoil(world, u.x + u.facing * 5, gy, 3, 55, 110);
    }
    if (u.digT >= a.time) {
      u.digState = 'under';
      u.digT = 0;
      world.drillHoles.push({ x: u.x, y: gy, age: 0, life: 3.2, burst: false, seed: Math.random() * TAU });
      openTunnel(world, u, u.x, gy);
      bury(world, u);
    }
    return;
  }

  if (u.digState === 'under') {
    u.digT += dt;
    // he follows them about, and finds someone else if they are gone
    if (!u.prey || !reachable(u.prey)) u.prey = pickPrey(world, u);
    const spot = u.prey ? behind(world, u, u.prey) : null;
    if (!spot) {
      surface(world, u);
      return;
    }
    const dx = spot[0] - u.x;
    const dy = spot[1] - u.y;
    const dist = Math.hypot(dx, dy);
    const go = a.speed * dt;
    if (dist <= go || u.digT >= a.longest) {
      if (dist <= go) {
        u.x = spot[0];
        u.y = spot[1];
      }
      surface(world, u);
      return;
    }
    const nx = u.x + (dx / dist) * go;
    const ny = u.y + (dy / dist) * go;
    // water in the way: up he has to come, on this side of it
    if (world.terrain.at(nx, ny + FEET) & WATER) {
      surface(world, u);
      return;
    }
    u.x = nx;
    u.y = ny;
    if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
    digOn(world, u);
    return;
  }

  if (u.digState === 'pop') {
    u.digT += dt;
    if (u.digT >= a.popTime) {
      u.digState = null;
      // now the drill has to cool before he can dig again
      u.digCd = rand(a.cooldown[0], a.cooldown[1]);
    }
    return;
  }

  const t = world.acquire(u, dt);
  if (u.digCd <= 0) {
    const prey = pickPrey(world, u);
    const spot = prey ? behind(world, u, prey) : null;
    if (spot && dryWay(world, u.x, u.y, spot[0], spot[1]) && !(world.terrain.at(u.x, gy) & WATER)) {
      u.prey = prey;
      u.digState = 'dig';
      u.digT = 0;
      if (Math.abs(prey.x - u.x) > 2) u.facing = prey.x > u.x ? 1 : -1;
      if (world.sfx) world.sfx('slam', u.x);
      return;
    }
  }
  if (!t) {
    world.marchStep(u, dt, speed * 0.85);
    return;
  }
  const dx = t.x - u.x;
  const dy = t.y - u.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
  if (dist > d.radius + t.def.radius + d.jab.reach) {
    u.x += (dx / dist) * speed * dt;
    u.y += (dy / dist) * speed * dt;
    u.moving = true;
    return;
  }
  // close enough: the drill goes in
  u.drilling = true;
  u.aim = Math.max(-0.5, Math.min(0.7, Math.atan2(dy, Math.abs(dx))));
  u.jabT = (u.jabT || 0) - dt;
  if (u.jabT <= 0) {
    u.jabT = d.jab.every;
    const hx = t.x - (dx / dist) * t.def.radius * 0.7;
    const hy = t.y - (dy / dist) * t.def.radius * 0.7;
    world.hurt(t, d.jab.damage * rand(0.9, 1.1), hx, hy, undefined, u);
    if (!t.dead && !t.def.noKnock) {
      t.kx += (dx / dist) * 22;
      t.ky += (dy / dist) * 22;
    }
    if (world.sfx) world.sfx('hit', hx);
  }
}

export function stepDrillFx(world, dt) {
  for (const list of [world.soil, world.drillHoles]) for (const e of list) e.age += dt;
  for (const t of world.tunnels) {
    // (one who was rubbed out, or killed, leaves his ridge to settle)
    if (t.owner && (t.owner.dead || !t.owner.buried || t.owner.tunnel !== t)) t.owner = null;
    for (const p of t.pts) p.age += dt;
    while (t.pts.length && t.pts[0].age > GONE) t.pts.shift();
  }
  if (world.tunnels.some((t) => !t.owner && !t.pts.length)) world.tunnels = world.tunnels.filter((t) => t.owner || t.pts.length);
  for (const e of world.soil) {
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.z += e.vz * dt;
    e.vz -= 340 * dt;
    if (e.z < 0) {
      e.z = 0;
      e.vz *= -0.3;
      e.vx *= 0.5;
      e.vy *= 0.5;
      e.spin *= 0.4;
    }
    e.turn += e.spin * dt;
  }
  const live = (o) => o.age < o.life;
  for (const key of ['soil', 'drillHoles']) if (!world[key].every(live)) world[key] = world[key].filter(live);
}

// ---------------------------------------------------------------- the earth he turns up
// The ground splits open: along his way it breaks into jagged slabs, heaved up either side of a dark crack, each one
// rising toward the next break. The same broken slabs ring the holes and dome up over him, and the crack runs straight
// into them. A slab is { top: its upper face, tone: 0 lit, 1 side on, 2 shaded, wall: its broken edge (the thickness
// showing along the crack), lip: the line the light catches }
const TOPS = ['#cda274', '#ab7d52', '#8d633f'];
const EDGE = '#33221a';
const WALL_FACE = '#553723';
const LIP = '#ecd0a2';
const toneOf = (nx, ny) => {
  const lit = nx * -0.55 + ny * -0.83; // (the light is up and to the left)
  return lit > 0.35 ? 0 : lit < -0.35 ? 2 : 1;
};

// adds an outline to a path, always the same way round, so that ones that overlap never cancel each other out
function poly(path, pts) {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const order = area < 0 ? pts.slice().reverse() : pts;
  path.moveTo(order[0][0], order[0][1]);
  for (let i = 1; i < order.length; i++) path.lineTo(order[i][0], order[i][1]);
  path.closePath();
}

const outlined = (ctx, colour, path) => {
  ctx.fillStyle = colour;
  ctx.fill(path);
  ctx.stroke(path);
};

function inked(ctx) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 0.85;
}

// slabs one at a time, in the order given (for the few round a hole or over him, where which is in front matters)
export function earth(ctx, slabs) {
  if (!slabs.length) return;
  ctx.save();
  for (const slab of slabs) {
    inked(ctx);
    if (slab.wall) {
      const wall = new Path2D();
      poly(wall, slab.wall);
      outlined(ctx, WALL_FACE, wall);
    }
    const top = new Path2D();
    poly(top, slab.top);
    outlined(ctx, TOPS[slab.tone], top);
    if (slab.lip) {
      ctx.strokeStyle = LIP;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(slab.lip[0][0], slab.lip[0][1]);
      for (let i = 1; i < slab.lip.length; i++) ctx.lineTo(slab.lip[i][0], slab.lip[i][1]);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// the many slabs of the trails, a colour at a time (far quicker)
function pave(ctx, slabs) {
  if (!slabs.length) return;
  const walls = new Path2D();
  const tops = [new Path2D(), new Path2D(), new Path2D()];
  const lips = new Path2D();
  for (const slab of slabs) {
    poly(walls, slab.wall);
    if (slab.end) poly(walls, slab.end);
    poly(tops[slab.tone], slab.top);
    if (slab.lip) {
      lips.moveTo(slab.lip[0][0], slab.lip[0][1]);
      for (let i = 1; i < slab.lip.length; i++) lips.lineTo(slab.lip[i][0], slab.lip[i][1]);
    }
  }
  inked(ctx);
  outlined(ctx, WALL_FACE, walls);
  for (let i = 0; i < 3; i++) outlined(ctx, TOPS[i], tops[i]);
  ctx.strokeStyle = LIP;
  ctx.lineWidth = 0.7;
  ctx.stroke(lips);
}

// a ring of slabs broken round (x, y): outer edge on the ground (rx, ry), inner edge raised. `face(i)` gives each its height
function ring(x, y, count, from, { rx, ry, inX, inY, seam, reach, face }) {
  const slabs = [];
  for (let i = 0; i < count; i++) {
    const a0 = from + (i / count) * TAU;
    const a1 = from + ((i + 1) / count) * TAU;
    const mid = (a0 + a1) / 2;
    const jag = 1 + (((i * 7) % 3) - 0.6) * 0.1;
    const h = face(i, mid);
    const out = (a, r) => [x + Math.cos(a) * rx * r * reach(a), y + Math.sin(a) * ry * r * reach(a)];
    const lift = (a) => [x + Math.cos(a) * inX, y + Math.sin(a) * inY - h];
    const t0 = lift(a0 + seam);
    const t1 = lift(a1 - seam);
    slabs.push({
      mid,
      under: [out(a0, 1), out(mid, jag * 1.06), out(a1, 1), lift(a1), lift(a0)],
      top: [out(a0 + seam * 0.5, 1), out(mid + 0.08, jag * 1.1), out(a1 - seam * 0.5, 0.97), t1, t0],
      tone: toneOf(Math.cos(mid), Math.sin(mid)),
      wall: [t0, t1, [t1[0], t1[1] + Math.min(3, h)], [t0[0], t0[1] + Math.min(3, h)]],
      lip: [t0, t1],
    });
  }
  // (far ones first)
  return slabs.sort((p, q) => Math.sin(p.mid) - Math.sin(q.mid));
}

// the broken ring round a hole at (x, y): the slabs behind it, and those in front
export function holeRim(x, y, k = 1) {
  const wide = 0.4 + 0.6 * k;
  const slabs = ring(x, y, 8, 0.2, {
    rx: 15 * wide, ry: 7.2 * wide, inX: 9.6 * wide, inY: 3.8 * wide, seam: 0.06, reach: () => 1,
    face: (i, mid) => (Math.sin(mid) > 0 ? 2.4 : 4.4) * k * (0.8 + ((i * 5) % 4) * 0.16),
  });
  return { back: slabs.filter((q) => Math.sin(q.mid) < 0.05), front: slabs.filter((q) => Math.sin(q.mid) >= 0.05) };
}

export function holeDark(ctx, x, y, k = 1) {
  ctx.fillStyle = '#211510';
  ctx.beginPath();
  ctx.ellipse(x, y - 0.6, 10.2 * k, 4 * k, 0, 0, TAU);
  ctx.fill();
}

const GONE = 2.6; // how long a stretch of ridge lasts, the crack it settles into and all
// how much of its height a stretch still has at this age: full while fresh, then it settles shut
const standing = (age) => {
  const q = Math.max(0, Math.min(1, (age - 0.55) / 1.25));
  return 1 - q * q * (3 - 2 * q);
};

// where each side of the trail breaks: in lengths of two to five steps, each side in its own places. Gives the slab that
// step n is in as { from, to, size } (the same however much of the trail has gone)
function breakAfter(n, side) {
  const lengths = side > 0 ? [4, 2, 5, 3] : [3, 5, 2, 4];
  const into = (n + (side > 0 ? 0 : 6)) % 14;
  let from = 0;
  let i = 0;
  while (into >= from + lengths[i]) from += lengths[i++];
  const start = n - (into - from);
  return { from: start, to: start + lengths[i], size: 0.78 + ((Math.imul(start + 40, side > 0 ? 2654435761 : 40503) >>> 7) % 100) / 190 };
}

// the slabs along one stretch of his way (steps: [{ x, y, k, n, seed }]), into the far side's list and the near side's;
// the ground showing in the crack between them, and the stretch's shadow
function slabRun(run, back, front, bed, shade) {
  const m = run.length;
  if (m < 2) return;
  const normals = run.map((p, i) => {
    const a = run[Math.max(0, i - 1)];
    const b = run[Math.min(m - 1, i + 1)];
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return [-(b.y - a.y) / d, (b.x - a.x) / d];
  });
  const across = (i, d) => [run[i].x + normals[i][0] * d, run[i].y + normals[i][1] * d * 0.74];
  const strip = (path, wide, ox, oy) => {
    const one = run.map((p, i) => across(i, wide(p)));
    const two = run.map((p, i) => across(i, -wide(p)));
    poly(path, one.concat(two.reverse()).map(([x, y]) => [x + ox, y + oy]));
  };
  strip(shade, (p) => 2 + 8.4 * p.k, 1.2, 1.8);
  // the crack zig-zags: both its edges are knocked the same way, one step one way and the next the other
  const zig = run.map((p) => ((p.n % 2 ? 1 : -1) * (0.5 + p.seed * 1.5)) * p.k);
  const gape = (p) => 0.5 + 2.1 * p.k;
  {
    const one = run.map((p, i) => across(i, zig[i] + gape(p)));
    const two = run.map((p, i) => across(i, zig[i] - gape(p)));
    poly(bed, one.concat(two.reverse()));
  }
  for (const side of [1, -1]) {
    let i = 0;
    while (i < m - 1) {
      const cut = breakAfter(run[i].n, side);
      let j = i + 1;
      while (j < m - 1 && run[j].n < cut.to) j++;
      let nx = 0;
      let ny = 0;
      for (let q = i; q <= j; q++) {
        nx += normals[q][0] * side;
        ny += normals[q][1] * side;
      }
      const len = Math.hypot(nx, ny) || 1;
      const far = ny < -0.05 || (ny <= 0.05 && side < 0);
      const inner = [];
      const raised = [];
      const outer = [];
      for (let q = i; q <= j; q++) {
        const step = run[q];
        // (it rises toward the break ahead, then drops to where the next one starts)
        const f = Math.max(0, Math.min(1, (step.n - cut.from) / (cut.to - cut.from)));
        const own = (step.seed * (side > 0 ? 1 : 7.31)) % 1;
        const lift = (far ? 5.4 : 2.8) * step.k * (0.35 + 0.9 * f) * cut.size;
        const wide = (1.6 + 7 * step.k) * (0.74 + 0.4 * f) * (0.84 + cut.size * 0.16) + (own - 0.5) * 2 * step.k;
        const at = across(q, zig[q] + side * gape(step) * 0.86);
        inner.push(at);
        raised.push([at[0], at[1] - lift]);
        outer.push(across(q, side * wide));
      }
      const last = raised.length - 1;
      (far ? back : front).push({
        wall: raised.concat(inner.slice().reverse()),
        end: [raised[last], inner[last], outer[last]],
        top: raised.concat(outer.slice().reverse()),
        tone: toneOf(nx / len, ny / len),
        lip: run[i].k > 0.45 ? raised : null,
      });
      i = j;
    }
  }
}

// the dome of broken ground right over him: its slabs shove up and apart as he claws forward, pushing on ahead of him
function mound(ctx, t) {
  const u = t.owner;
  const x = u.x;
  const y = u.y + FEET;
  const beat = u.breath * 15;
  const way = Math.atan2(t.dy, t.dx);
  const gap = 7 + Math.sin(beat) * 0.9;
  // (one of the splits between its slabs faces back along the way he came, so the crack runs straight into it)
  const slabs = ring(x, y, 6, way + Math.PI, {
    rx: 13.4, ry: 7.6, inX: gap, inY: gap * 0.6, seam: 0.1,
    reach: (a) => 1 + 0.24 * Math.max(0, Math.cos(a - way)) ** 2,
    face: (i) => [7.4, 4.6, 6.8, 5.2, 7.8, 4.4][i] + Math.sin(beat + i * 2.1) * 1.4,
  });
  const gloom = new Path2D();
  for (const slab of slabs) poly(gloom, slab.under.map(([px, py], i) => (i > 2 ? [px, py + 1.4] : [px, py])));
  ctx.fillStyle = 'rgba(70, 46, 28, 0.2)';
  ctx.beginPath();
  ctx.ellipse(x + 1.4, y + 1.8, 15.5, 8.2, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#211510';
  ctx.fill(gloom);
  ctx.beginPath();
  ctx.ellipse(x, y - 5.4, gap + 0.8, (gap + 0.8) * 0.6, 0, 0, TAU);
  ctx.fill();
  earth(ctx, slabs);
  // the clod on top, jolting as he shoves at it from underneath
  const cx = x + Math.cos(way) * 0.8;
  const cy = y - 7.4 - Math.max(0, Math.sin(beat)) * 2.4;
  const tip = Math.sin(beat * 0.5) * 0.22;
  const top = [[-7, 0.1], [-4, -3.5], [0.4, -2.9], [3.6, -4], [6.8, -0.6], [2.2, 2.4], [-3.6, 2.5]].map(([px, py]) => [cx + px * Math.cos(tip) - py * Math.sin(tip), cy + px * Math.sin(tip) + py * Math.cos(tip)]);
  const under = [top[0], top[6], top[5], top[4]];
  earth(ctx, [{ top, tone: 0, wall: under.concat(under.map(([px, py]) => [px, py + 2.6]).reverse()), lip: [top[0], top[1], top[2], top[3]] }]);
}

// under the units: the holes he makes, and the split ground running from where he went down right into the mound over him
export function drawDrillGround(ctx, world) {
  if (!world.tunnels.length && !world.drillHoles.length) return;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // what is left where it has settled: one crack along the way he went
  for (const t of world.tunnels) {
    for (let i = 1; i < t.pts.length; i++) {
      const p = t.pts[i];
      const alpha = Math.min(1, Math.max(0, p.age - 0.9) * 2) * Math.min(1, Math.max(0, GONE - p.age) * 1.6);
      if (alpha <= 0.02) continue;
      ctx.strokeStyle = `rgba(86, 60, 40, ${0.75 * alpha})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(t.pts[i - 1].x, t.pts[i - 1].y + (t.pts[i - 1].seed - 0.5) * 3.6);
      ctx.lineTo(p.x, p.y + (p.seed - 0.5) * 3.6);
      ctx.stroke();
    }
  }

  const holes = world.drillHoles;
  for (const h of holes) {
    // bursting out splits the ground all round, and a ring of dirt runs outward
    if (!h.burst) continue;
    const fade = Math.min(1, (h.life - h.age) / 1.4);
    ctx.strokeStyle = `rgba(66, 44, 28, ${0.8 * fade})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = h.seed + (i / 7) * TAU;
      const len = (23 + ((i * 11) % 5) * 2.4) * Math.min(1, h.age * 9);
      ctx.moveTo(h.x + Math.cos(a) * 13, h.y + Math.sin(a) * 5.4);
      ctx.lineTo(h.x + Math.cos(a + 0.17) * len * 0.78, h.y + Math.sin(a + 0.17) * len * 0.3);
      ctx.lineTo(h.x + Math.cos(a - 0.05) * len, h.y + Math.sin(a - 0.05) * len * 0.42);
    }
    ctx.stroke();
    const q = h.age / 0.45;
    if (q < 1) {
      const r = 13 + 30 * (1 - (1 - q) ** 2);
      ctx.strokeStyle = `rgba(150, 112, 76, ${0.85 * (1 - q)})`;
      ctx.lineWidth = 4 * (1 - q) + 0.6;
      ctx.beginPath();
      ctx.ellipse(h.x, h.y, r, r * 0.4, 0, 0, TAU);
      ctx.stroke();
    }
  }

  // ---- the trails
  const clearOfHoles = (p) => holes.every((h) => (p.x - h.x) ** 2 + ((p.y - h.y) * 2) ** 2 > 90);
  const back = [];
  const front = [];
  const bed = new Path2D();
  const shade = new Path2D();
  const forks = new Path2D();
  const chips = new Path2D();
  for (const t of world.tunnels) {
    let run = [];
    const done = () => {
      slabRun(run, back, front, bed, shade);
      run = [];
    };
    for (const p of t.pts) {
      const k = standing(p.age);
      if (k > 0.04 && clearOfHoles(p)) run.push({ x: p.x, y: p.y, k, n: p.n, seed: p.seed });
      else done();
      if (k < 0.2 || !clearOfHoles(p)) continue;
      const side = p.n % 2 ? 1 : -1;
      if (breakAfter(p.n, side).from === p.n && p.seed > 0.58) {
        // a split running out from a break
        const y = p.y + side * 5.6 * k;
        const lean = (p.seed - 0.5) * 7;
        forks.moveTo(p.x, y);
        forks.lineTo(p.x + lean, y + side * 3.2 * k);
        forks.lineTo(p.x + lean * 0.4 + 1.8, y + side * 6 * k);
      } else if (p.n % 8 === 1) {
        // and sharp bits of it thrown clear
        const x = p.x + (p.seed - 0.5) * 7;
        const y = p.y - side * (8.5 + p.seed * 3);
        const r = (1.3 + p.seed * 1.2) * k;
        poly(chips, [[x - r, y + r * 0.5], [x - r * 0.1, y - r * 0.9], [x + r * 1.1, y + r * 0.2]]);
      }
    }
    // the last stretch runs on into the mound over him
    if (t.owner && run.length) {
      const last = run[run.length - 1];
      const x = t.owner.x;
      const y = t.owner.y + FEET;
      const n = Math.max(1, Math.ceil(Math.hypot(x - last.x, y - last.y) / 3.6));
      for (let i = 1; i <= n; i++) run.push({ x: last.x + ((x - last.x) * i) / n, y: last.y + ((y - last.y) * i) / n, k: 1, n: last.n + i, seed: last.seed });
    }
    done();
  }
  ctx.fillStyle = 'rgba(70, 46, 28, 0.18)';
  ctx.fill(shade);
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 0.9;
  ctx.stroke(forks);
  ctx.fillStyle = '#211510';
  ctx.fill(bed);
  pave(ctx, back);
  pave(ctx, front);
  inked(ctx);
  ctx.lineWidth = 0.65;
  outlined(ctx, TOPS[1], chips);

  // ---- the holes, over the ends of the trails
  for (const h of holes) {
    const k = Math.min(1, (h.life - h.age) / 1.1);
    const rim = holeRim(h.x, h.y, k);
    earth(ctx, rim.back);
    holeDark(ctx, h.x, h.y, k);
    earth(ctx, rim.front);
  }
  // and the mounds, nearer ones last
  for (const t of world.tunnels.filter((q) => q.owner).sort((a, b) => a.owner.y - b.owner.y)) mound(ctx, t);
  ctx.restore();
}

// over the units: the clods in the air
export function drawDrillAir(ctx, world) {
  if (!world.soil.length) return;
  ctx.save();
  ctx.strokeStyle = '#3a281a';
  ctx.lineWidth = 0.6;
  for (const e of world.soil) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - e.age / e.life) * 3);
    ctx.translate(e.x, e.y - e.z);
    ctx.rotate(e.turn);
    ctx.fillStyle = e.size > 2 ? '#80603f' : '#a07d58';
    ctx.beginPath();
    ctx.moveTo(-e.size, -e.size * 0.3);
    ctx.lineTo(-e.size * 0.1, -e.size);
    ctx.lineTo(e.size, 0);
    ctx.lineTo(e.size * 0.2, e.size * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
