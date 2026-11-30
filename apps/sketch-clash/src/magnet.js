// The Magnet Trooper: he wrenches weapons out of people's hands and snatches bullets, arrows, bombs and rockets out of
// the air. All that metal circles over him, swings round into a wall when he is under fire (taking most of each blow),
// and is crushed together into a ball that he hurls into the thickest of the enemy. With nobody's weapons to take, he
// draws scrap up out of the ground instead. Fire, magic and poison go straight through.
import { TAU, FEET, K } from './config.js?v=287';
import { drawLayer } from './sprites.js?v=287';
import { drawGatlingBarrels } from './art_units.js?v=287';

const rand = (a, b) => a + Math.random() * (b - a);

// the weapons he can take, and how much metal there is in each
const ARMS = { soldier: 3, flamethrower: 3, sniper: 3, grenadier: 3, archer: 2.5, cowboy: 2, ninja: 2.5, roman: 3, knight: 3, trooper: 3, jettrooper: 3.5, gatlingtrooper: 5 };
// and what he catches in the air: [metal in it, how much of his catching it uses up]
const CAUGHT = { bullet: [0.4, 1], slug: [1, 3], arrow: [1, 1], star: [0.5, 0.6], bomb: [3, 2], rocket: [3.5, 3] };
const SCRAP_MASS = 1.5;
const MOST_PIECES = 20;
const SOAKS_NOT = { burn: 1, poison: 1, zap: 1, drown: 1, magic: 1, fuse: 1 };

export function resetMagnetFx(world) {
  world.magnets = []; // those who can catch things this frame
  world.lumps = []; // balls of metal in the air
  world.junk = []; // loose pieces falling and lying about
  world.snaps = []; // little rings where something was caught
  world.crunches = []; // where a ball came down
}

export function findMagnets(world) {
  world.magnets.length = 0;
  for (const u of world.units) {
    if (u.def.magnet && !u.dead && !u.buried && !(u.slip > 0) && !(u.dazed > 0)) world.magnets.push(u);
  }
}

function setUp(u) {
  if (u.scrap) return;
  u.scrap = [];
  u.takeCd = u.def.magnet.take.first;
  u.ballCd = 1.2;
  u.scrapT = 0.2;
  u.orbitA = Math.random() * TAU;
  u.guardT = 0;
  u.guardDir = u.facing || 1;
  u.pull = 0;
  u.soaked = 0;
  u.catchTok = u.def.magnet.catch.burst;
}

export const scrapMass = (u) => (u.scrap ? u.scrap.reduce((n, p) => n + p.mass, 0) : 0);

// where the tips of his magnet are
const tip = (u) => ({ x: u.x + u.facing * 11.5, y: u.y + 2.5 });

// one more piece for the pile, flying in from (x, y)
function gain(u, kind, mass, x, y, dur) {
  const most = u.def.magnet.ball.most;
  if (scrapMass(u) >= most) return;
  if (u.scrap.length >= MOST_PIECES) {
    // no room for another: its metal goes in with the others
    u.scrap[Math.floor(Math.random() * u.scrap.length)].mass += mass;
    return;
  }
  u.scrap.push({ kind, mass, x, y, fx: x, fy: y, t: 0, dur, rot: Math.random() * TAU, spin: rand(-9, 9), turn: rand(-0.5, 0.5) });
}

// ---------------------------------------------------------------- taking weapons
const takeable = (o) => ARMS[o.species] !== undefined && !o.dead && !o.buried && !(o.disarmed > 0) && !(o.disarmProof > 0) && !(o.rise !== undefined && o.rise < 1) && !(o.perch && o.perch.state !== 'walk') && !o.leap;

function disarm(world, u, o) {
  const m = u.def.magnet;
  o.disarmed = m.disarm * rand(0.92, 1.08);
  // whatever they were in the middle of doing with it stops
  o.firing = o.laser = o.charging = o.dashing = o.atkHit = false;
  o.burstLeft = o.drawT = o.throwT = o.aimT = o.atk = o.aimHold = o.brace = o.charge = 0;
  o.recoil = 0;
  const p = o.def.pivot;
  const x = o.x + o.facing * (p ? p.x : 4);
  const y = o.y + (p ? p.y : 3) - (o.alt || 0) * (o.def.fly ? o.def.fly.height : 0);
  gain(u, o.species, ARMS[o.species], x, y, m.take.time);
  world.snaps.push({ x, y, age: 0, life: 0.28, r: 8 });
}

// A disarmed fighter: nothing to fight with, so they keep out of reach until another comes to hand.
export function stepUnarmed(world, u, dt) {
  u.disarmed -= dt;
  if (u.disarmed <= 0) {
    u.disarmed = 0;
    u.disarmProof = 5;
    u.cdT = Math.max(u.cdT || 0, 0.5);
    world.puffs.push({ ring: true, x: u.x + u.facing * 5, y: u.y + 3, vx: 0, vy: 0, age: 0, life: 0.12, size: 2.6 });
    return;
  }
  u.firing = u.laser = false;
  u.brace = 0;
  if (u.prone > 0) u.prone = Math.max(0, u.prone - dt * 3);
  if (u.alt > 0 && u.def.fly) {
    u.flyT = 0;
    u.alt = Math.max(0, u.alt - dt * 3);
  }
  const t = world.acquire(u, dt);
  const speed = u.def.speed * u.speedMul;
  if (t) {
    const dx = t.x - u.x;
    const dy = t.y - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
    if (dist < 95) {
      u.x -= (dx / dist) * speed * 0.55 * dt;
      u.y -= (dy / dist) * speed * 0.55 * dt;
      u.moving = true;
    }
    u.pose = Math.min(1, u.pose + dt * 6);
  } else world.marchStep(u, dt, speed * 0.6);
  if (u.moving) u.anim += dt * 7.3;
}

// ---------------------------------------------------------------- catching things out of the air
// the nearest of the other side's magnets that can still catch this, if (x, y) is within its reach
function catcher(world, side, x, y, cost) {
  for (const u of world.magnets) {
    if (u.side === side || u.dead || !u.scrap || u.catchTok < cost) continue;
    const r = u.def.magnet.catch.reach;
    if ((u.x - x) ** 2 + (u.y - 3 - y) ** 2 <= r * r) return u;
  }
  return null;
}

// `from`: where it came from, so the wall of metal swings round to that side
export function magnetCatch(world, side, kind, x, y, from) {
  if (!world.magnets.length) return false;
  const [mass, cost] = CAUGHT[kind];
  const u = catcher(world, side, x, y, cost);
  if (!u) return false;
  u.catchTok -= cost;
  gain(u, kind, mass, x, y, 0.22);
  u.guardT = 0.7;
  if (from !== undefined && Math.abs(from - u.x) > 2) u.guardDir = from > u.x ? 1 : -1;
  world.snaps.push({ x, y, age: 0, life: 0.22, r: 7 });
  if (world.sfx) world.sfx('clink', x);
  return true;
}

// a sniper's round passing close by is pulled out of its line: returns who caught it and how far along it was
export function magnetRay(world, side, ox, oy, ang, range) {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  let found = null;
  for (const u of world.magnets) {
    if (u.side === side || !u.scrap || u.catchTok < CAUGHT.slug[1]) continue;
    const along = (u.x - ox) * c + (u.y - 3 - oy) * s;
    if (along <= 0 || along > range) continue;
    const off = Math.abs((u.x - ox) * -s + (u.y - 3 - oy) * c);
    const reach = u.def.magnet.catch.reach * 0.6;
    if (off > reach) continue;
    const at = Math.max(0, along - Math.sqrt(reach * reach - off * off));
    if (!found || at < found.at) found = { u, at };
  }
  return found;
}

// ---------------------------------------------------------------- the wall of metal
function knockOff(world, u) {
  const p = u.scrap.pop();
  if (!p) return;
  world.junk.push({ kind: p.kind, x: p.x, y: u.y + FEET + rand(-4, 5), z: Math.max(2, u.y + FEET - p.y), vx: u.guardDir * rand(15, 70), vy: rand(-14, 14), vz: rand(40, 110), rot: p.rot, spin: rand(-12, 12), age: 0, life: rand(1, 1.5) });
}

// how much of a blow gets through to him
export function magnetSoak(world, u, dmg, x, kind, src) {
  if (!u.scrap || !u.scrap.length || SOAKS_NOT[kind]) return dmg;
  const g = u.def.magnet.guard;
  const taken = dmg * g.soak;
  u.guardT = 0.7;
  const from = src ? src.x : x;
  if (Math.abs(from - u.x) > 2) u.guardDir = from > u.x ? 1 : -1;
  u.soaked += taken;
  while (u.soaked >= g.perPiece && u.scrap.length) {
    u.soaked -= g.perPiece;
    knockOff(world, u);
  }
  return dmg - taken;
}

// when he falls, everything he was holding up falls with him
export function scatterScrap(world, u) {
  if (!u.scrap) return;
  while (u.scrap.length) knockOff(world, u);
  u.ball = null;
}

// ---------------------------------------------------------------- the ball
// the enemy within reach with the most others packed round them
function pickKnot(world, u, reach) {
  const near = [];
  world.eachEnemyNear(u.side, u.x, u.y, reach, (o) => {
    if ((o.x - u.x) ** 2 + (o.y - u.y) ** 2 <= reach * reach) near.push(o);
  });
  let best = null;
  let score = -1;
  for (const o of near) {
    let n = 0;
    for (const p of near) if ((p.x - o.x) ** 2 + (p.y - o.y) ** 2 < 34 * 34) n += p.def.hp >= 400 ? 2 : 1;
    n -= Math.hypot(o.x - u.x, o.y - u.y) / 600;
    if (n > score) {
      score = n;
      best = o;
    }
  }
  return best;
}

// how wide the clump of n pieces is
const clumpRadius = (n) => 2.6 + 1.75 * Math.sqrt(n);

const ballCentre = (u, back) => ({ x: u.x + u.facing * (5 - back * 9), y: u.y - 29 - back * 3 });
// how the pieces pack together, out from the middle
const packed = (i, spin) => {
  const a = i * 2.39996 + spin;
  const r = 1.75 * Math.sqrt(i);
  return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.9, rot: a + 1.55 };
};

function throwBall(world, u) {
  const m = u.def.magnet.ball;
  const aimAt = pickKnot(world, u, m.range * 1.12);
  const tx = aimAt ? aimAt.x : u.ball.x;
  const ty = aimAt ? aimAt.y : u.ball.y;
  const mass = scrapMass(u);
  const c = ballCentre(u, 0);
  const dist = Math.hypot(tx - u.x, ty - u.y);
  let bombs = 0;
  const parts = u.scrap.map((p, i) => {
    if (p.kind === 'bomb' || p.kind === 'grenadier' || p.kind === 'rocket') bombs++;
    const at = packed(i, u.ball.spin);
    return { kind: p.kind, ox: at.x, oy: at.y, rot: at.rot };
  });
  world.lumps.push({ parts, mass, bombs, x0: c.x, y0: u.y, z0: u.y - c.y, x1: tx, y1: ty, x: c.x, y: u.y, z: u.y - c.y, age: 0, dur: 0.24 + dist / m.speed, peak: 8 + dist * 0.1, turn: 0, side: u.side, owner: u });
  u.scrap = [];
  u.soaked = 0;
  u.ball = null;
  u.recoil = 1;
  u.ballCd = rand(...m.cooldown);
  if (world.sfx) world.sfx('whoosh', u.x);
}

function land(world, k) {
  const m = k.owner.def.magnet.ball;
  const mass = Math.min(m.most, k.mass);
  const damage = m.base + m.per * mass;
  const reach = Math.min(m.radius[1], m.radius[0] + mass * 0.75);
  const x = k.x1;
  const y = k.y1;
  world.eachEnemyNear(k.side, x, y, reach + 16, (o) => {
    const dx = o.x - x;
    const dy = o.y - y;
    const dist = Math.hypot(dx, dy) || 1;
    const far = reach + o.def.radius;
    if (dist > far) return;
    const share = 1 - 0.4 * (dist / far);
    if (!o.def.noKnock) {
      o.kx += (dx / dist) * m.knock * share;
      o.ky += (dy / dist) * m.knock * share;
    }
    world.hurt(o, damage * share * rand(0.92, 1.08), o.x, o.y, 'blast', k.owner);
  });
  world.hitProps(x, y, reach, damage);
  // a bomb or a rocket crushed in with the rest goes off with it
  if (k.bombs) world.blasts.push({ x, y, age: 0, life: 4.4, r: reach * 0.7, seed: Math.random() });
  // and it all flies apart
  for (const p of k.parts) {
    const a = Math.atan2(p.oy, p.ox) + rand(-0.5, 0.5);
    const sp = rand(30, 120);
    world.junk.push({ kind: p.kind, x: x + p.ox, y: y + FEET + p.oy * 0.3, z: 3, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.45, vz: rand(60, 170), rot: p.rot, spin: rand(-14, 14), age: 0, life: rand(0.9, 1.6) });
  }
  world.crunches.push({ x, y: y + FEET, age: 0, life: 0.42, r: reach });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    world.puffs.push({ x: x + Math.cos(a) * 9, y: y + FEET + Math.sin(a) * 4, vx: Math.cos(a) * 52, vy: Math.sin(a) * 20 - 3, age: 0, life: 0.5 + Math.random() * 0.25, size: 2.2 + Math.random() * 1.4, dust: true });
  }
  if (world.sfx) world.sfx('smash', x);
}

// ---------------------------------------------------------------- the trooper himself
export function stepMagnet(world, u, dt) {
  setUp(u);
  const d = u.def;
  const m = d.magnet;
  const speed = d.speed * u.speedMul;
  u.catchTok = Math.min(m.catch.burst, u.catchTok + m.catch.rate * dt);
  u.guardT = Math.max(0, u.guardT - dt);
  u.pull = Math.max(0, u.pull - dt);
  const t = world.acquire(u, dt);

  if (u.ball) {
    // crushing it all together, then heaving it back to throw
    u.ball.t += dt;
    u.ball.spin += dt * 5;
    u.pose = 1;
    u.pull = 0.12;
    if (t && Math.abs(t.x - u.x) > 3) u.facing = t.x > u.x ? 1 : -1;
    if (u.ball.t >= m.ball.gather + m.ball.lift) throwBall(world, u);
    return;
  }

  if (!t) {
    world.marchStep(u, dt, speed * 0.85);
    if (u.moving) u.anim += dt * 7.3;
    if (u.moving) u.pose = Math.min(1, u.pose + dt * 6);
    else world.idleStep(u, dt);
    return;
  }
  const dx = t.x - u.x;
  const dy = t.y - u.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
  world.aimAt(u, t, dt);
  if (dist > m.hold) {
    u.x += (dx / dist) * speed * dt;
    u.y += (dy / dist) * speed * dt;
    u.moving = true;
  } else if (dist < m.tooClose) {
    u.x -= (dx / dist) * speed * 0.7 * dt;
    u.y -= (dy / dist) * speed * 0.7 * dt;
    u.moving = true;
  }
  if (u.moving) u.anim += dt * 7.3;
  u.pose = Math.min(1, u.pose + dt * 6);

  // yank the weapons out of the nearest hands
  u.takeCd -= dt;
  if (u.takeCd <= 0) {
    const found = [];
    world.eachEnemyNear(u.side, u.x, u.y, m.take.reach, (o) => {
      const far = (o.x - u.x) ** 2 + (o.y - u.y) ** 2;
      if (far <= m.take.reach ** 2 && takeable(o)) found.push([far, o]);
    });
    if (found.length) {
      found.sort((a, b) => a[0] - b[0]);
      for (const [, o] of found.slice(0, m.take.most)) disarm(world, u, o);
      u.takeCd = rand(...m.take.every);
      u.pull = m.take.time + 0.22;
      if (world.sfx) world.sfx('magnet', u.x);
    } else u.takeCd = 0.35;
  }
  // short of metal: pull some up out of the ground
  if (scrapMass(u) < m.ball.need && dist <= m.ball.range * 1.2 && u.ballCd < 1) {
    u.scrapT -= dt;
    if (u.scrapT <= 0) {
      u.scrapT = m.scrapEvery;
      const x = u.x + rand(-26, 26);
      const y = u.y + FEET + rand(-6, 7);
      gain(u, 'scrap' + Math.floor(Math.random() * 3), SCRAP_MASS, x, y, 0.4);
      world.puffs.push({ x, y, vx: rand(-8, 8), vy: -6, age: 0, life: 0.4, size: 1.8, dust: true });
    }
  }
  // enough to make a ball of
  u.ballCd -= dt;
  if (u.ballCd <= 0 && u.pull <= 0 && dist <= m.ball.range && scrapMass(u) >= m.ball.need) {
    u.ball = { t: 0, spin: 0, x: t.x, y: t.y };
    if (world.sfx) world.sfx('magnet', u.x);
  }
}

// where each piece wants to be: circling over him, stood up as a wall, or packed into the ball
function slot(u, i, n) {
  if (u.ball) {
    const m = u.def.magnet.ball;
    const heave = Math.max(0, Math.min(1, (u.ball.t - m.gather) / m.lift));
    const c = ballCentre(u, Math.sin(heave * Math.PI * 0.5));
    const at = packed(i, u.ball.spin);
    return { x: c.x + at.x, y: c.y + at.y, rot: at.rot, front: true, quick: 11 };
  }
  if (u.guardT > 0) {
    const rows = Math.max(1, Math.ceil(n / 2));
    const row = Math.floor(i / 2);
    const col = i % 2;
    const q = rows > 1 ? row / (rows - 1) - 0.5 : 0;
    const tall = Math.min(30, rows * 4.4);
    return { x: u.x + u.guardDir * (18 + col * 3.6 - q * q * 18), y: u.y - 4 + q * tall + col * 2.2, rot: u.guardDir * (Math.PI / 2 + q * 0.75) + (col ? 0.35 : -0.2), front: true, quick: 18 };
  }
  const outer = n > 9 && i % 2 === 1;
  const count = n > 9 ? Math.ceil(n / 2) : n;
  const k = n > 9 ? Math.floor(i / 2) : i;
  const a = u.orbitA * (outer ? -0.75 : 1) + (k / count) * TAU + (outer ? 0.5 : 0);
  return { x: u.x + Math.cos(a) * (outer ? 25 : 18), y: u.y - (outer ? 25 : 18) + Math.sin(a) * (outer ? 7.5 : 5.5), rot: a * 0.6, front: Math.sin(a) > 0, quick: 9 };
}

export function stepMagnetFx(world, dt) {
  for (const u of world.units) {
    if (!u.scrap) continue;
    u.orbitA += dt * 1.7;
    const n = u.scrap.length;
    for (let i = 0; i < n; i++) {
      const p = u.scrap[i];
      const to = slot(u, i, n);
      p.front = to.front;
      if (p.t < p.dur) {
        // on its way to him, in a hop
        p.t += dt;
        const q = Math.min(1, p.t / p.dur);
        const ease = q * q * (3 - 2 * q);
        p.x = p.fx + (to.x - p.fx) * ease;
        p.y = p.fy + (to.y - p.fy) * ease - Math.sin(q * Math.PI) * 9;
        p.rot += p.spin * dt;
      } else {
        const near = Math.min(1, dt * to.quick);
        p.x += (to.x - p.x) * near;
        p.y += (to.y - p.y) * near;
        const turn = Math.atan2(Math.sin(to.rot + p.turn - p.rot), Math.cos(to.rot + p.turn - p.rot));
        p.rot += turn * Math.min(1, dt * 8);
      }
    }
  }
  for (const k of world.lumps) {
    k.age += dt;
    const q = Math.min(1, k.age / k.dur);
    k.x = k.x0 + (k.x1 - k.x0) * q;
    k.y = k.y0 + (k.y1 - k.y0) * q;
    k.z = k.z0 * (1 - q) + 4 * k.peak * q * (1 - q) - FEET * q;
    k.turn += dt * 9 * (k.x1 >= k.x0 ? 1 : -1);
    if (q >= 1) {
      k.done = true;
      land(world, k);
    }
  }
  if (world.lumps.some((k) => k.done)) world.lumps = world.lumps.filter((k) => !k.done);
  for (const j of world.junk) {
    j.age += dt;
    if (j.z <= 0 && j.vz === 0) continue;
    j.x += j.vx * dt;
    j.y += j.vy * dt;
    j.vz -= 420 * dt;
    j.z += j.vz * dt;
    j.rot += j.spin * dt;
    if (j.z <= 0) {
      j.z = 0;
      j.vz = j.vz < -70 ? -j.vz * 0.3 : 0;
      j.vx *= 0.45;
      j.vy *= 0.45;
      j.spin *= 0.4;
    }
  }
  const live = (o) => o.age < o.life;
  for (const o of world.snaps) o.age += dt;
  for (const o of world.crunches) o.age += dt;
  if (!world.junk.every(live)) world.junk = world.junk.filter(live);
  if (!world.snaps.every(live)) world.snaps = world.snaps.filter(live);
  if (!world.crunches.every(live)) world.crunches = world.crunches.filter(live);
}

// ---------------------------------------------------------------- drawing
const OUT = '#1c1a22';

function solid(g, fill, line = 0.8) {
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = line;
  g.stroke();
}

// a layer drawn about its middle
function centred(g, layer) {
  g.translate(-(layer.x + layer.w / 2), -(layer.y + layer.h / 2));
  drawLayer(g, layer);
}

const WEAPON = { soldier: ['soldier', 'rifle'], sniper: ['sniper', 'rifle'], flamethrower: ['flamethrower', 'gun'], trooper: ['trooper', 'gun'], jettrooper: ['jettrooper', 'gun'], archer: ['archer', 'bow'], arrow: ['archer', 'arrow'], ninja: ['ninja', 'katana'], cowboy: ['cowboy', 'pistol'], grenadier: ['grenadier', 'bomb'], bomb: ['grenadier', 'bomb'], roman: ['roman', 'spear'], knight: ['knight', 'lance'] };

// one piece of metal, centred on the origin
export function drawPiece(g, sprites, kind) {
  const w = WEAPON[kind];
  if (w) {
    if (kind === 'cowboy') g.scale(0.78, 0.78);
    centred(g, sprites[w[0]][w[1]]);
    return;
  }
  if (kind === 'gatlingtrooper') {
    g.save();
    g.translate(-9, 0);
    g.scale(K, K);
    drawGatlingBarrels(g, 0.5, 0);
    g.restore();
    return;
  }
  g.lineJoin = 'round';
  g.beginPath();
  if (kind === 'bullet' || kind === 'slug') {
    const s = kind === 'slug' ? 1.4 : 1;
    g.roundRect(-2.2 * s, -1.1 * s, 4.4 * s, 2.2 * s, [0.4, 1.1, 1.1, 0.4]);
    solid(g, '#f0c34a', 0.7);
  } else if (kind === 'star') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const r = i % 2 ? 1.1 : 3.4;
      if (i) g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else g.moveTo(r, 0);
    }
    g.closePath();
    solid(g, '#cfd6e2', 0.7);
  } else if (kind === 'rocket') {
    g.roundRect(-5, -2, 8, 4, 1);
    solid(g, '#9aa3b5');
    g.beginPath();
    g.moveTo(3, -2.2);
    g.quadraticCurveTo(7.4, 0, 3, 2.2);
    g.closePath();
    solid(g, '#e0453c');
  } else if (kind === 'scrap0') {
    // a cog
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const r = i % 2 ? 2.7 : 4.1;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      g.lineTo(Math.cos(a + TAU / 12) * r, Math.sin(a + TAU / 12) * r);
    }
    g.closePath();
    solid(g, '#9ba3b8');
    g.beginPath();
    g.arc(0, 0, 1.4, 0, TAU);
    solid(g, '#555c72', 0.7);
  } else if (kind === 'scrap1') {
    // a bolt
    g.roundRect(-1.2, -1.3, 7, 2.6, 0.8);
    solid(g, '#b9c0d0');
    g.beginPath();
    g.roundRect(-4.4, -2.7, 3.4, 5.4, 1);
    solid(g, '#8c93a8');
  } else {
    // a bent plate
    g.moveTo(-4.5, -2.6);
    g.lineTo(3.2, -3.8);
    g.lineTo(5, 1.2);
    g.lineTo(-1.8, 3.4);
    g.closePath();
    solid(g, '#a79bc4');
    g.beginPath();
    g.arc(0.2, -0.3, 0.9, 0, TAU);
    solid(g, '#5d537c', 0.5);
  }
}

function piece(ctx, sprites, kind, x, y, rot, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(size, size);
  drawPiece(ctx, sprites, kind);
  ctx.restore();
}

// what is behind him: the far side of the circle, and rings where things came down
export function drawMagnetGround(ctx, sprites, world) {
  ctx.save();
  for (const c of world.crunches) {
    const q = c.age / c.life;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, c.r * (0.35 + 0.75 * q), c.r * 0.42 * (0.35 + 0.75 * q), 0, 0, TAU);
    ctx.fillStyle = `rgba(90, 96, 118, ${0.2 * (1 - q)})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(70, 76, 100, ${0.75 * (1 - q)})`;
    ctx.lineWidth = 2.4 - 1.6 * q;
    ctx.stroke();
  }
  for (const k of world.lumps) {
    ctx.beginPath();
    ctx.ellipse(k.x, k.y + FEET, 11, 3.6, 0, 0, TAU);
    ctx.fillStyle = 'rgba(30, 32, 46, 0.22)';
    ctx.fill();
  }
  for (const j of world.junk) {
    ctx.globalAlpha = Math.min(1, (j.life - j.age) / 0.45);
    piece(ctx, sprites, j.kind, j.x, j.y - j.z, j.rot, 0.72);
  }
  ctx.globalAlpha = 1;
  for (const u of world.units) {
    if (!u.scrap || u.buried || u.dead) continue;
    for (const p of u.scrap) if (!p.front) piece(ctx, sprites, p.kind, p.x, p.y, p.rot, 0.68);
  }
  ctx.restore();
}

// the pull between his magnet and whatever is coming to it: two bowed lines, red and blue, their dashes running in
function tether(ctx, from, p, clock, fade) {
  const dx = p.x - from.x;
  const dy = p.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const bow = Math.min(9, len * 0.16);
  ctx.setLineDash([5, 4]);
  ctx.lineDashOffset = clock * 46;
  for (const [side, rgb] of [[1, '232, 76, 66'], [-1, '70, 140, 240']]) {
    ctx.beginPath();
    ctx.moveTo(from.x, from.y + side * 2.2);
    ctx.quadraticCurveTo(from.x + dx / 2 - (dy / len) * bow * side, from.y + dy / 2 + (dx / len) * bow * side, p.x, p.y);
    ctx.strokeStyle = `rgba(${rgb}, ${0.8 * fade})`;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

export function drawMagnetAir(ctx, sprites, world) {
  const clock = world.clock;
  ctx.save();
  ctx.lineCap = 'round';
  for (const u of world.units) {
    if (!u.scrap || u.buried || u.dead || u.slip > 0) continue;
    const at = tip(u);
    if (u.pull > 0) {
      for (const p of u.scrap) if (p.t < p.dur) tether(ctx, at, p, clock, 1 - 0.5 * (p.t / p.dur));
      // rings drawn in toward the magnet
      for (let i = 0; i < 3; i++) {
        const q = (clock * 2.2 + i / 3) % 1;
        ctx.beginPath();
        ctx.arc(at.x, at.y, 4 + 13 * (1 - q), u.facing > 0 ? -0.9 : Math.PI - 0.9, u.facing > 0 ? 0.9 : Math.PI + 0.9);
        ctx.strokeStyle = `rgba(70, 140, 240, ${0.75 * q * Math.min(1, u.pull * 6)})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
    // the field behind the wall
    if (u.guardT > 0 && !u.ball && u.scrap.length > 1) {
      const a = Math.min(1, u.guardT / 0.25);
      const half = 9 + Math.min(11, u.scrap.length * 1.2);
      ctx.beginPath();
      ctx.moveTo(u.x + u.guardDir * 14, u.y - 4 - half);
      ctx.quadraticCurveTo(u.x + u.guardDir * 35, u.y - 4, u.x + u.guardDir * 14, u.y - 4 + half);
      ctx.quadraticCurveTo(u.x + u.guardDir * 18, u.y - 4, u.x + u.guardDir * 14, u.y - 4 - half);
      ctx.closePath();
      ctx.fillStyle = `rgba(90, 160, 250, ${0.26 * a})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(50, 115, 225, ${0.8 * a})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    // the ball being crushed together
    if (u.ball && u.scrap.length) {
      const m = u.def.magnet.ball;
      const q = Math.min(1, u.ball.t / m.gather);
      const heave = Math.max(0, Math.min(1, (u.ball.t - m.gather) / m.lift));
      const c = ballCentre(u, Math.sin(heave * Math.PI * 0.5));
      const r = clumpRadius(u.scrap.length);
      ctx.beginPath();
      ctx.arc(c.x, c.y, r * (1.5 - 0.5 * q), 0, TAU);
      ctx.fillStyle = `rgba(58, 63, 86, ${0.92 * q})`;
      ctx.fill();
      for (let i = 0; i < 2; i++) {
        const w = (clock * 2.6 + i / 2) % 1;
        ctx.beginPath();
        ctx.arc(c.x, c.y, r + 4 + 9 * (1 - w), 0, TAU);
        ctx.strokeStyle = `rgba(${i ? '232, 76, 66' : '70, 140, 240'}, ${0.6 * w})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
    }
    for (const p of u.scrap) if (p.front) piece(ctx, sprites, p.kind, p.x, p.y, p.rot, !u.ball && u.guardT > 0 ? 0.85 : 0.72);
  }
  for (const k of world.lumps) {
    ctx.save();
    ctx.translate(k.x, k.y - k.z);
    ctx.rotate(k.turn);
    ctx.beginPath();
    ctx.arc(0, 0, clumpRadius(k.parts.length), 0, TAU);
    solid(ctx, '#3a3f56', 1.4);
    for (const p of k.parts) piece(ctx, sprites, p.kind, p.ox, p.oy, p.rot, 0.7);
    ctx.restore();
  }
  for (const s of world.snaps) {
    const q = s.age / s.life;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r * (1 - 0.7 * q), 0, TAU);
    ctx.strokeStyle = `rgba(70, 140, 240, ${0.9 * (1 - q)})`;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.restore();
}
