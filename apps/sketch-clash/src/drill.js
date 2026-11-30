// The Drill Trooper: he picks someone worth getting behind (snipers, archers, whoever hides at the back, a Shield
// Trooper), drills down into the ground, tunnels there where nothing can touch him, and bursts up behind them, throwing
// whoever is close onto their backs. Then he drills whoever is in front of him while the drill cools off, before he can
// dig again. He can't tunnel under water.
import { TAU, FEET } from './config.js?v=281';
import { WATER, WALL } from './terrain.js?v=281';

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
  u.tunnel = { owner: u, pts: [{ x, y, age: 0, seed: Math.random() }], px: x, py: y, run: 0, dx: u.facing, dy: 0 };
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
    t.pts.push({ x: t.px - t.dy * side, y: t.py + t.dx * side * 0.6, age: 0, seed: Math.random() });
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
// Everything he raises is painted together a coat at a time, so that it all comes out as one piece of earth with one line
// round it. humps: rounded lumps [x, y (on the ground), half width, height]. runs: stretches of ridge, each a list of the
// same along its way, painted as one smooth shape (far quicker than a lump at every step) with its two ends rounded off
const tall = (r, h) => r * 0.52 + h * 0.46;
const COATS = [
  ['rgba(70, 46, 28, 0.2)', (x, y, r) => [x + 1, y + 1.6, r * 1.28, r * 0.68]],
  ['#3d2a1b', (x, y, r, h) => [x, y - h * 0.46, r + 1, tall(r, h) + 1]],
  ['#7f5737', (x, y, r, h) => [x, y - h * 0.46, r, Math.max(2.2, tall(r, h))]],
  ['#9f754b', (x, y, r, h) => [x - r * 0.06, y - h * 0.72, r * 0.76, Math.max(1.8, tall(r, h) * 0.6)]],
  // (the shine is left off wherever it has slumped low)
  ['#bf9366', (x, y, r, h) => (h < 2.8 ? [x, y, 0, 0] : [x - r * 0.18, y - h * 1.02, r * 0.36, Math.max(1.3, tall(r, h) * 0.26)])],
];

// the outline of a stretch whose cross section at each step is the oval (rx, ry): as wide either side as that oval reaches
// square to the way the stretch is going
function sweep(path, ovals) {
  const n = ovals.length;
  const left = [];
  const right = [];
  for (let i = 0; i < n; i++) {
    const [x, y, rx, ry] = ovals[i];
    const a = ovals[Math.max(0, i - 1)];
    const b = ovals[Math.min(n - 1, i + 1)];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / d;
    const ny = (b[0] - a[0]) / d;
    const reach = Math.hypot(rx * nx, ry * ny);
    left.push([x + nx * reach, y + ny * reach]);
    right.push([x - nx * reach, y - ny * reach]);
  }
  // (round the same way as the ovals are, or where they overlap they would cancel out)
  path.moveTo(right[0][0], right[0][1]);
  for (let i = 1; i < n; i++) path.lineTo(right[i][0], right[i][1]);
  for (let i = n - 1; i >= 0; i--) path.lineTo(left[i][0], left[i][1]);
  path.closePath();
}

export function earth(ctx, humps, runs = [], coats = COATS) {
  if (!humps.length && !runs.length) return;
  for (const [colour, shape] of coats) {
    ctx.fillStyle = colour;
    const lumps = new Path2D();
    const lump = ([x, y, rx, ry]) => {
      if (rx <= 0 || ry <= 0) return;
      lumps.moveTo(x + rx, y);
      lumps.ellipse(x, y, rx, ry, 0, 0, TAU);
    };
    for (const run of runs) {
      const ovals = run.map((step) => shape(...step));
      lump(ovals[0]);
      lump(ovals[ovals.length - 1]);
      const solid = ovals.filter((o) => o[2] > 0);
      if (solid.length > 1) sweep(lumps, solid);
    }
    for (const hump of humps) lump(shape(...hump));
    ctx.fill(lumps);
  }
}

// The trail he leaves, set down into the ground with the earth closed over it, a coat at a time over stretches of
// [x, y, half width]: the packed top sits lower than the edges, so a little shadow shows under the far one
const SUNK = 0.74; // how much narrower it looks running across the screen than up it
const GROOVE = [
  ['#c99d6d', (x, y, w) => [x, y - 1, w + 0.7, w * SUNK + 0.7]], // the light catching the far lip
  ['#3a2718', (x, y, w) => [x, y, w + 0.65, w * SUNK + 0.65]],
  ['#5c3c26', (x, y, w) => [x, y, w, w * SUNK]], // its shadow
  ['#87603e', (x, y, w) => [x, y + w * 0.19, w * 0.86, w * SUNK * 0.74]], // the earth closed over him
  ['#987049', (x, y, w) => (w < 1.1 ? [x, y, 0, 0] : [x, y + w * 0.27, w * 0.5, w * SUNK * 0.42])],
];

// the lumps ringing a hole at (x, y): those behind it, and those in front
export function holeRim(x, y, k = 1) {
  const back = [];
  const front = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + 0.12;
    const lump = [x + Math.cos(a) * 11.4 * (0.4 + 0.6 * k), y + Math.sin(a) * 4.6 * (0.4 + 0.6 * k), (2.9 + ((i * 7) % 3) * 0.55) * k, (3 + ((i * 5) % 4) * 0.5) * k];
    (Math.sin(a) < 0.05 ? back : front).push(lump);
  }
  return { back, front };
}

export function holeDark(ctx, x, y, k = 1) {
  ctx.fillStyle = '#241710';
  ctx.beginPath();
  ctx.ellipse(x, y - 0.4, 9.6 * k, 3.5 * k, 0, 0, TAU);
  ctx.fill();
}

const GONE = 2.6; // how long a stretch of ridge lasts, the crack it settles into and all
// how much of its height a stretch still has at this age: full while fresh, then it slumps
const standing = (age) => {
  const q = Math.max(0, Math.min(1, (age - 0.55) / 1.25));
  return 1 - q * q * (3 - 2 * q);
};

// the mound right over him: it heaves as he claws forward, its nose pushing on ahead of it
function moundHumps(t, run, groove, humps, roof, clear) {
  const u = t.owner;
  const x = u.x;
  const y = u.y + FEET;
  const beat = u.breath * 15;
  const heave = Math.sin(beat);
  const dx = t.dx;
  const dy = t.dy;
  // the groove runs in under it, the banks swelling up to meet it
  const last = t.pts[t.pts.length - 1] || { x, y };
  const n = Math.max(2, Math.ceil(Math.hypot(x - last.x, y - last.y) / 2.4));
  const way = t.pts.slice(-4).filter(clear).map((p) => [p.x, p.y]);
  for (let i = 1; i <= n; i++) {
    const q = i / n;
    const at = [last.x + (x - last.x) * q, last.y + (y - last.y) * q];
    way.push(at);
    run.push([at[0], at[1], 5.1 + 2.6 * q, 1.4 + 2.2 * q]);
    groove.push([at[0], at[1], 3]);
  }
  // and the roof of the last stretch of it is still heaved up, rising out of the groove into the mound
  roof.push(way.map(([px, py], i) => {
    const q = i / Math.max(1, way.length - 1);
    return [px, py, 2.4 + 5.8 * q ** 1.3, 0.8 + 5.8 * q ** 1.4];
  }));
  humps.push([x - dx * 5 - dy * 3.6, y - dy * 3 + dx * 2.2, 6.2, 4.6 - heave * 0.6]);
  humps.push([x - dx * 5 + dy * 3.6, y - dy * 3 - dx * 2.2, 6.2, 4.6 + heave * 0.6]);
  humps.push([x, y, 10.4 + heave * 0.5, 8.4 + heave * 1.1]);
  humps.push([x + dx * (7.4 + Math.sin(beat * 0.5) * 1.3), y + dy * (4.6 + Math.sin(beat * 0.5)), 5.8, 4.4 - heave * 0.9]);
}

// cracks splitting the top of the mound, opening and closing as it heaves
function moundCracks(ctx, t) {
  const u = t.owner;
  const x = u.x;
  const top = u.y + FEET - 8.6 - Math.sin(u.breath * 15) * 1.1;
  const open = 0.75 + 0.25 * Math.sin(u.breath * 15);
  ctx.strokeStyle = '#3d2a1b';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const [ax, ay, bx, by, cx, cy] of [[0, -1.2, -3, 0.8, -6.4, 0.2], [0, -1.2, 2.6, 1.4, 3.4, 4.2], [0, -1.2, 3.2, -2.2, 6.6, -1.4]]) {
    ctx.moveTo(x + ax, top + ay);
    ctx.lineTo(x + bx * open, top + by * open);
    ctx.lineTo(x + cx * open, top + cy * open);
  }
  ctx.stroke();
}

// under the units: the holes he makes, and the trail running from where he went down right up to the mound over him
export function drawDrillGround(ctx, world) {
  if (!world.tunnels.length && !world.drillHoles.length) return;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // what is left where it has slumped: one crack along the way he went
  for (const t of world.tunnels) {
    for (let i = 1; i < t.pts.length; i++) {
      const p = t.pts[i];
      const alpha = Math.min(1, Math.max(0, p.age - 0.9) * 2) * Math.min(1, Math.max(0, GONE - p.age) * 1.6);
      if (alpha <= 0.02) continue;
      ctx.strokeStyle = `rgba(86, 60, 40, ${0.75 * alpha})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(t.pts[i - 1].x, t.pts[i - 1].y + (t.pts[i - 1].seed - 0.5) * 2.4);
      ctx.lineTo(p.x, p.y + (p.seed - 0.5) * 2.4);
      ctx.stroke();
    }
  }

  const holes = world.drillHoles;
  for (const h of holes) {
    // bursting out splits the ground all round, and a ring of dirt runs outward
    if (h.burst) {
      const fade = Math.min(1, (h.life - h.age) / 1.4);
      ctx.strokeStyle = `rgba(66, 44, 28, ${0.8 * fade})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const a = h.seed + (i / 7) * TAU;
        const len = (21 + ((i * 11) % 5) * 2.4) * Math.min(1, h.age * 9);
        ctx.moveTo(h.x + Math.cos(a) * 12, h.y + Math.sin(a) * 4.8);
        ctx.lineTo(h.x + Math.cos(a + 0.17) * len * 0.78, h.y + Math.sin(a + 0.17) * len * 0.3);
        ctx.lineTo(h.x + Math.cos(a - 0.05) * len, h.y + Math.sin(a - 0.05) * len * 0.42);
      }
      ctx.stroke();
      const q = h.age / 0.45;
      if (q < 1) {
        ctx.strokeStyle = `rgba(150, 112, 76, ${0.85 * (1 - q)})`;
        ctx.lineWidth = 4 * (1 - q) + 0.6;
        ctx.beginPath();
        ctx.ellipse(h.x, h.y, 12 + 30 * (1 - (1 - q) ** 2), (12 + 30 * (1 - (1 - q) ** 2)) * 0.4, 0, 0, TAU);
        ctx.stroke();
      }
    }
  }

  const clearOfHoles = (p) => holes.every((h) => (p.x - h.x) ** 2 + ((p.y - h.y) * 2) ** 2 > 74);
  const banks = []; // the dirt heaped low along both sides
  const grooves = [];
  const clods = [];
  const grit = new Path2D();
  const mounds = [];
  const roofs = [];
  for (const t of world.tunnels) {
    let bank = [];
    let groove = [];
    const done = () => {
      if (bank.length) {
        banks.push(bank);
        grooves.push(groove);
        bank = [];
        groove = [];
      }
    };
    for (let i = 0; i < t.pts.length; i++) {
      const p = t.pts[i];
      const k = standing(p.age);
      if (k <= 0.04 || !clearOfHoles(p)) {
        done();
        continue;
      }
      // (as it settles the groove fills in and the banks sink)
      bank.push([p.x, p.y, (5.1 + (p.seed - 0.5) * 1.1) * (0.35 + 0.65 * k), 1.4 * k]);
      groove.push([p.x, p.y, (3 + (p.seed - 0.5) * 0.7) * k]);
      if (i % 2 === 0 && k > 0.35) {
        const gx = p.x + (((p.seed * 9.7) % 1) - 0.5) * 3.4;
        const gy = p.y + 0.7 + (((p.seed * 3.1) % 1) - 0.5) * 2.2;
        const gr = (0.55 + ((p.seed * 6.3) % 1) * 0.65) * k;
        grit.moveTo(gx + gr, gy);
        grit.ellipse(gx, gy, gr, gr * 0.75, 0, 0, TAU);
      }
      // crumbs of dirt rounding out the banks, first one side then the other
      const a = t.pts[Math.max(0, i - 1)];
      const b = t.pts[Math.min(t.pts.length - 1, i + 1)];
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const out = (i % 2 ? 1 : -1) * (4.1 + p.seed * 0.9) * (0.35 + 0.65 * k);
      const size = (p.seed * 5.3) % 1;
      if (size > 0.22) clods.push([p.x - ((b.y - a.y) / d) * out, p.y + ((b.x - a.x) / d) * out * SUNK, (0.9 + size * 1.6) * (0.4 + 0.6 * k), (0.6 + size * 2.2) * k]);
    }
    if (t.owner) moundHumps(t, bank, groove, mounds, roofs, clearOfHoles);
    done();
  }
  earth(ctx, clods, banks);
  earth(ctx, [], grooves, GROOVE);
  ctx.fillStyle = '#5c3c26';
  ctx.fill(grit);

  // ---- the holes, over the ends of the grooves
  for (const h of holes) {
    const k = Math.min(1, (h.life - h.age) / 1.1);
    const rim = holeRim(h.x, h.y, k);
    earth(ctx, rim.back);
    holeDark(ctx, h.x, h.y, k);
    earth(ctx, rim.front);
  }
  // and the mound over each of them (nearer ones last, so the coats sit right where two meet)
  mounds.sort((a, b) => a[1] - b[1]);
  earth(ctx, mounds, roofs);

  // ---- loose stones beside it
  ctx.lineWidth = 0.6;
  ctx.strokeStyle = '#3d2a1b';
  const stones = new Path2D();
  for (const t of world.tunnels) {
    for (let i = 2; i < t.pts.length; i += 3) {
      const p = t.pts[i];
      const k = standing(p.age);
      if (k < 0.1) continue;
      const x = p.x + (p.seed - 0.5) * 6;
      const y = p.y + (i % 2 ? 1 : -1) * (5.8 + p.seed * 2.2);
      stones.moveTo(x + (0.7 + p.seed * 0.7) * k, y);
      stones.ellipse(x, y, (0.7 + p.seed * 0.7) * k, (0.55 + p.seed * 0.5) * k, 0, 0, TAU);
    }
  }
  ctx.fillStyle = '#8d6641';
  ctx.fill(stones);
  ctx.stroke(stones);
  for (const t of world.tunnels) if (t.owner) moundCracks(ctx, t);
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
