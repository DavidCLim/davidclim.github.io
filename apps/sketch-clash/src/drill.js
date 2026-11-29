// The Drill Trooper: he picks someone worth getting behind (snipers, archers, whoever hides at the back, a Shield
// Trooper), drills down into the ground, tunnels there where nothing can touch him, and bursts up behind them, throwing
// whoever is close onto their backs. Then he drills whoever is in front of him while the drill cools off, before he can
// dig again. He can't tunnel under water.
import { TAU, FEET } from './config.js?v=275';
import { WATER, WALL } from './terrain.js?v=275';

const rand = (a, b) => a + Math.random() * (b - a);

export function resetDrillFx(world) {
  world.soil = []; // clods thrown up
  world.furrows = []; // the ridge of earth he leaves as he tunnels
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
  world.drillHoles.push({ x: u.x, y: gy, age: 0, life: 3.2 });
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
      u.trailX = u.x;
      u.trailY = u.y;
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
    if (Math.hypot(u.x - u.trailX, u.y - u.trailY) >= 5) {
      u.trailX = u.x;
      u.trailY = u.y;
      world.furrows.push({ x: u.x, y: u.y + FEET, age: 0, life: 1.5, size: rand(3.4, 5), turn: rand(-0.4, 0.4) });
      if (Math.random() < 0.5) throwSoil(world, u.x, u.y + FEET, 1, 30, 70);
    }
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
  for (const list of [world.soil, world.furrows, world.drillHoles]) for (const e of list) e.age += dt;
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
  for (const key of ['soil', 'furrows', 'drillHoles']) if (!world[key].every(live)) world[key] = world[key].filter(live);
}

// a low heap of turned earth
export function heap(ctx, x, y, w, h, alpha = 1) {
  ctx.fillStyle = `rgba(128, 94, 62, ${alpha})`;
  ctx.strokeStyle = `rgba(58, 40, 26, ${alpha})`;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x - w, y);
  ctx.quadraticCurveTo(x - w * 0.7, y - h * 0.9, x - w * 0.25, y - h * 0.8);
  ctx.quadraticCurveTo(x, y - h * 1.35, x + w * 0.35, y - h * 0.75);
  ctx.quadraticCurveTo(x + w * 0.8, y - h * 0.7, x + w, y);
  ctx.quadraticCurveTo(x, y + h * 0.55, x - w, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

// under the units: the holes he makes and the ridge he leaves
export function drawDrillGround(ctx, world) {
  if (!world.furrows.length && !world.drillHoles.length) return;
  ctx.save();
  ctx.lineJoin = 'round';
  for (const h of world.drillHoles) {
    const fade = Math.min(1, (h.life - h.age) / 1.2);
    ctx.fillStyle = `rgba(120, 88, 58, ${0.85 * fade})`;
    ctx.beginPath();
    ctx.ellipse(h.x, h.y, 11, 4.2, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = `rgba(38, 26, 18, ${0.9 * fade})`;
    ctx.beginPath();
    ctx.ellipse(h.x, h.y - 0.3, 7.4, 2.6, 0, 0, TAU);
    ctx.fill();
  }
  for (const f of world.furrows) {
    const fade = Math.min(1, (f.life - f.age) / 0.8);
    heap(ctx, f.x, f.y, f.size, f.size * 0.55, 0.9 * fade);
  }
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
