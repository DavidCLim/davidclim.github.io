// The Magnet Trooper, master of metal. He only ever uses what is really there: every weapon he wields was wrenched out
// of somebody's hands, and its owner goes without while he has it.
//  - He tears weapons away by the armful, after a short tug-of-war.
//  - Their guns hang in the air about him, turn round and shoot (at their own owners first). Swords fly off by
//    themselves, slash and come back.
//  - He packs weapons into a great block that moves about to stop whatever comes at him, bullets included.
//  - He crushes people with them: a ball of weapons that pounds up and down, a block dropped flat on their heads, or
//    two blocks clapped together with them in between.
//  - Robo, Shield and Jet Troopers are his to do as he likes with: he floats them about him, packs them into his
//    crushing piles and throws them at people. Other metal enemies he hoists up and slams down.
//  - With enough metal he rises up and whirls it all round himself in a storm.
//  - Gunpoint: their guns fly out and ring a whole group of them, cock, and all go off together.
//  - Iron Fist: the weapons build themselves into a great fist that punches through their ranks.
//  - Steel Rain: up into the sky they all go, hang there point down, and come plunging back.
//  - Iron Binds: weapons wrap themselves round enemies and haul them into the air, squeezing, before dashing them down.
//  - A robot held long enough he crumples into a cube of metal, which he keeps and hurls about.
//  He keeps hold of things: what he throws he hauls back, and he only lets go when he has finished with them.
//  - Arrows, stars, bombs and rockets stop in mid-air and go back. (Bullets he cannot take hold of.)
// Fire, magic and poison go straight past the metal.
import { TAU, FEET, K } from './config.js?v=649';
import { drawLayer } from './sprites.js?v=649';
import { drawGatlingBarrels } from './art_units.js?v=649';
import { interrupt } from './bubble.js?v=649';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (q) => q * q * (3 - 2 * q);
const turnTo = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * Math.min(1, k);
const angleOff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

// what can be taken: how much metal is in it, what he does with it, and how far its muzzle is from its middle
const ARMS = {
  soldier: { mass: 3, use: 'gun', long: 8, cool: 1.15, range: 220, damage: 21 },
  sniper: { mass: 3.5, use: 'gun', long: 10, cool: 2.9, range: 240, damage: 62 },
  cowboy: { mass: 2, use: 'gun', long: 5.5, cool: 1.8, range: 190, damage: 36 },
  gatlingtrooper: { mass: 5, use: 'gun', long: 11, cool: 1.9, range: 220, damage: 6, burst: 7 },
  flamethrower: { mass: 3.5, use: 'gun', long: 11, cool: 2.4, range: 88, damage: 30 },
  archer: { mass: 2.5, use: 'gun', long: 5, cool: 1.5, range: 220, damage: 29 },
  grenadier: { mass: 2.5, use: 'gun', long: 3, cool: 1.1, range: 200, damage: 52 },
  ninja: { mass: 2.5, use: 'blade', long: 9 },
  roman: { mass: 2.5, use: 'blade', long: 10 },
  knight: { mass: 3, use: 'blade', long: 12 },
  // what is left of a robot he has crumpled: heavy, and thrown about like a cannonball
  cube: { mass: 12, use: 'blade', long: 6, damage: 85, knock: 300, cool: [2.4, 3.2] },
};
// the robots he takes over whole, gun and all
const PUPPETS = { trooper: true, shieldtrooper: true, jettrooper: true };
// what he can still catch in the air, and how much of his catching each one uses up
const COST = { arrow: 1, star: 0.5, bomb: 2, rocket: 3 };
const AMMO_MASS = { arrow: 0.7, star: 0.35, bomb: 2.5, rocket: 3 };
const SOAKS_NOT = { burn: 1, poison: 1, zap: 1, drown: 1, magic: 1, fuse: 1 };

export function resetMagnetFx(world) {
  world.magnets = []; // those who can stop things this frame
  world.lying = []; // taken weapons lying on the ground
  world.returns = []; // caught shots on their way back
  world.grips = []; // metal enemies in his power
  world.junk = []; // spent shot dropping to the ground
  world.snaps = []; // little ticks where something was caught or struck
  world.crunches = []; // where something heavy came down
}

export function findMagnets(world) {
  world.magnets.length = 0;
  for (const u of world.units) {
    if (u.def.magnet && !u.dead && !u.buried && !(u.slip > 0) && !(u.dazed > 0)) world.magnets.push(u);
  }
}

function setUp(u) {
  if (u.arsenal) return;
  const m = u.def.magnet;
  Object.assign(u, {
    arsenal: [], bots: [], binds: [], ammo: [], act: null, block: null, threat: null, hover: 0, orbitA: Math.random() * TAU,
    takeCd: m.take.first, throwCd: 1, gap: 0, used: {}, moveCount: 0,
    cd: Object.fromEntries(MOVE_ORDER.map((k) => [k, m[k].first])),
    crushes: 0, sinceTake: 0, guardT: 0, guardDir: u.facing || 1, pull: 0, catchTok: m.catch.burst,
  });
}

const lift = (u) => (u.hover || 0) * 11;
const tip = (u) => ({ x: u.x + u.facing * 11.5, y: u.y + 2.5 - lift(u) });
// the weapons he has in hand and free to use (not still on their way, off slashing, or packed into a crushing pile)
const held = (u) => u.arsenal.filter((p) => p.state === 'held' && !p.job);
const weight = (list) => list.reduce((n, p) => n + p.mass, 0);
// the troopers hanging about him, free to be used
const floating = (u) => u.bots.filter((g) => g.state === 'float');

// ---------------------------------------------------------------- taking weapons
const free = (o) => !o.dead && !o.buried && !o.soapShield && !o.leap && !(o.slip > 0) && !(o.rise !== undefined && o.rise < 1) && !(o.perch && o.perch.state !== 'walk');
const takeable = (o) => ARMS[o.species] !== undefined && free(o) && !o.taken && !(o.disarmProof > 0);

function handOf(o) {
  const p = o.def.pivot;
  return { x: o.x + o.facing * (p ? p.x + 3 : 6), y: o.y + (p ? p.y : 3) - (o.alt || 0) * (o.def.fly ? o.def.fly.height : 0) };
}

// `wait`: a moment's delay, so that an armful comes away in quick succession
function disarm(world, u, o, wait) {
  const at = handOf(o);
  const piece = { kind: o.species, mass: ARMS[o.species].mass, owner: o, holder: u, state: 'tug', t: -wait, x: at.x, y: at.y, fx: at.x, fy: at.y, rot: o.facing > 0 ? 0 : Math.PI, aim: 0, fireT: rand(0.35, 1), outCd: rand(0.4, 1.2), lookT: 0, kick: 0, shots: 0, front: true, wob: rand(0, TAU), job: null, guard: false };
  o.taken = piece;
  o.disarmed = 1;
  o.firing = o.laser = o.charging = o.dashing = o.atkHit = false;
  o.burstLeft = o.drawT = o.throwT = o.aimT = o.atk = o.aimHold = o.brace = o.charge = 0;
  o.recoil = 0;
  u.arsenal.push(piece);
}

function rearm(world, o) {
  o.disarmed = 0;
  o.taken = null;
  o.disarmProof = 3.5;
  o.cdT = Math.max(o.cdT || 0, 0.5);
  world.puffs.push({ ring: true, x: o.x + o.facing * 5, y: o.y + 3, vx: 0, vy: 0, age: 0, life: 0.12, size: 2.6 });
}

// A disarmed fighter. If their weapon is lying about for the grabbing they run for it; if not, they keep out of reach.
export function stepUnarmed(world, u, dt) {
  const p = u.taken;
  // (gone for good, as a grenade is once thrown, or its holder rubbed out: another comes to hand)
  if (!p || p.gone || (p.holder && p.holder.dead && !p.lying)) {
    rearm(world, u);
    return;
  }
  u.disarmed = 1;
  u.firing = u.laser = false;
  u.brace = 0;
  if (u.prone > 0) u.prone = Math.max(0, u.prone - dt * 3);
  if (u.alt > 0 && u.def.fly) {
    u.flyT = 0;
    u.alt = Math.max(0, u.alt - dt * 3);
  }
  const t = world.acquire(u, dt);
  const speed = u.def.speed * u.speedMul;
  const L = p.lying;
  if (L && L.age > 0.25) {
    const dx = L.x - u.x;
    const dy = L.y - FEET - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < 8 && L.z < 3) {
      L.done = true;
      p.gone = true;
      rearm(world, u);
      return;
    }
    if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
    u.x += (dx / dist) * speed * 1.25 * dt;
    u.y += (dy / dist) * speed * 1.25 * dt;
    u.moving = true;
    u.pose = Math.min(1, u.pose + dt * 6);
  } else if (t) {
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

// a weapon let go of: it tumbles to the ground. `magnet`: who may pull it back
function drop(world, piece, magnet, x, y, z, vx, vy, vz) {
  piece.state = 'lying';
  piece.job = null;
  piece.guard = false;
  const L = { piece, magnet, x, y, z, vx, vy, vz, rot: piece.rot, spin: rand(-13, 13), age: 0 };
  piece.lying = L;
  world.lying.push(L);
}

// ---------------------------------------------------------------- catching what isn't a bullet
function catcher(world, side, x, y, cost) {
  for (const u of world.magnets) {
    if (u.side === side || u.dead || !u.arsenal || u.catchTok < cost || u.ammo.length >= u.def.magnet.catch.most) continue;
    const r = u.def.magnet.catch.reach;
    if ((u.x - x) ** 2 + (u.y - 3 - lift(u) * 0.5 - y) ** 2 <= r * r) return u;
  }
  return null;
}

function underFire(u, x, y) {
  u.guardT = 0.8;
  u.threat = { x, y, age: 0 };
  if (Math.abs(x - u.x) > 2) u.guardDir = x > u.x ? 1 : -1;
}

// an arrow, star, bomb or rocket of another side at (x, y), come from `from`: does a magnet stop it there?
export function magnetCatch(world, side, kind, x, y, from, shot) {
  if (!world.magnets.length || COST[kind] === undefined) return false;
  const u = catcher(world, side, x, y, COST[kind]);
  if (!u) return false;
  u.catchTok -= COST[kind];
  const way = Math.atan2(y - from.y, x - from.x);
  u.ammo.push({ kind, mass: AMMO_MASS[kind], x, y, rot: way, way, drift: 26, age: 0, damage: shot.damage, radius: shot.radius, owner: shot.owner });
  underFire(u, from.x, from.y);
  world.snaps.push({ x, y, age: 0, life: 0.16, r: 4.5 });
  if (world.sfx) world.sfx('clink', x);
  return true;
}

// everything hanging there turns about and goes back where it came from
function sendBack(world, u) {
  const c = u.def.magnet.catch;
  u.ammo.forEach((a, i) => {
    const o = a.owner && !a.owner.dead ? a.owner : null;
    const to = o ? { x: o.x, y: o.y } : { x: a.x - Math.cos(a.way) * 130, y: a.y - Math.sin(a.way) * 130 };
    const speed = a.kind === 'bomb' ? 230 : a.kind === 'rocket' ? 300 : 390;
    world.returns.push({ kind: a.kind, x: a.x, y: a.y, rot: a.rot, to, target: o, speed, wait: 0.2 + i * 0.035, age: 0, damage: (a.damage || 12) * c.power, radius: a.radius, side: u.side, owner: u });
  });
  u.ammo.length = 0;
  if (world.sfx) world.sfx('magnet', u.x);
}

function stepReturn(world, r, dt) {
  if (r.target && !r.target.dead && !r.target.buried) {
    r.to.x = r.target.x;
    r.to.y = r.target.y - 2;
  }
  const dx = r.to.x - r.x;
  const dy = r.to.y - r.y;
  const dist = Math.hypot(dx, dy) || 1;
  const way = Math.atan2(dy, dx);
  if (r.wait > 0) {
    // swinging round to face the other way
    r.wait -= dt;
    r.rot = turnTo(r.rot, way, dt * 18);
    return;
  }
  r.age += dt;
  r.rot = r.kind === 'star' || r.kind === 'bomb' ? r.rot + dt * 17 : way;
  const step = r.speed * dt;
  r.x += (dx / dist) * Math.min(step, dist);
  r.y += (dy / dist) * Math.min(step, dist);
  let hit = null;
  if (r.age > 0.04) {
    world.eachEnemyNear(r.side, r.x, r.y, 14, (o) => {
      if (!hit && !o.buried && (o.x - r.x) ** 2 + (o.y - 2 - r.y) ** 2 <= (o.def.radius + 2) ** 2) hit = o;
    });
  }
  if (!hit && dist > step && r.age < 1.6) return;
  r.done = true;
  if (r.kind === 'bomb' || r.kind === 'rocket') {
    const reach = r.radius || 24;
    world.blasts.push({ x: r.x, y: r.y, age: 0, life: 4.4, r: reach, seed: Math.random() });
    world.eachEnemyNear(r.side, r.x, r.y, reach + 16, (o) => {
      const d = Math.hypot(o.x - r.x, o.y - r.y);
      if (d <= reach + o.def.radius) world.hurt(o, r.damage * (1 - 0.5 * (d / (reach + o.def.radius))), o.x, o.y, 'blast', r.owner);
    });
    world.hitProps(r.x, r.y, reach, r.damage);
    if (world.sfx) world.sfx('boom', r.x);
  } else if (hit) world.hurt(hit, r.damage, r.x, r.y, r.kind === 'arrow' ? 'arrow' : 'bullet', r.owner);
}

// ---------------------------------------------------------------- the block that stops things
// Does a shot of some other side, going from (x0, y0) to (x1, y1), run into one of his blocks? Returns the nearest.
export function blockCross(world, side, x0, y0, x1, y1) {
  let found = null;
  for (const u of world.magnets) {
    const B = u.block;
    if (u.side === side || u.dead || !B || B.n < u.def.magnet.block.from) continue;
    if (x0 === x1 || (x0 - B.x) * (x1 - B.x) > 0) continue;
    const q = (B.x - x0) / (x1 - x0);
    const y = y0 + (y1 - y0) * q;
    if (Math.abs(y - B.y) > B.hh) continue;
    if (!found || q < found.q) found = { u, x: B.x, y, q };
  }
  return found;
}

export function blockHit(world, at, damage, fromX, fromY) {
  const u = at.u;
  const g = u.def.magnet.block;
  underFire(u, fromX, fromY);
  const side = fromX > at.x ? 1 : -1;
  for (let i = 0; i < 3; i++) world.sparks.push({ x: at.x, y: at.y, vx: side * rand(30, 120), vy: rand(-80, 50), life: 0.26, max: 0.4 });
  const wall = u.arsenal.filter((p) => p.guard && p.state === 'held' && !p.job);
  for (const p of wall) if (Math.abs(p.y - at.y) < 9) p.jolt = 1;
  if (u.block) u.block.wear += damage;
  // pounded long enough, a weapon is knocked clean out of it
  if (u.block && u.block.wear >= g.wear && wall.length) {
    u.block.wear = 0;
    const p = wall[Math.floor(Math.random() * wall.length)];
    u.arsenal.splice(u.arsenal.indexOf(p), 1);
    drop(world, p, u, p.x, u.y + FEET + rand(-4, 5), Math.max(3, u.y + FEET - p.y), -side * rand(30, 80), rand(-18, 18), rand(60, 130));
  }
  if (world.sfx) world.sfx('clink', at.x);
}

// how much of a blow gets through to him: the more weapons he has round him, the less
export function magnetSoak(world, u, dmg, x, kind, src) {
  if (!u.arsenal || SOAKS_NOT[kind]) return dmg;
  const wall = held(u);
  if (!wall.length) return dmg;
  const g = u.def.magnet.guard;
  const from = src ? src : { x, y: u.y };
  underFire(u, from.x, from.y);
  const share = Math.min(g.most, wall.length * g.per);
  // the weapons jump where they are struck, and a heavy blow knocks one clean out
  for (const p of wall) if (p.guard) p.jolt = 1;
  for (let i = 0; i < 3; i++) world.sparks.push({ x: u.x + u.guardDir * 19, y: u.y - 4 + rand(-9, 9), vx: u.guardDir * rand(30, 110), vy: rand(-70, 40), life: 0.28, max: 0.4 });
  if (dmg >= g.knock && wall.length > 1) {
    const p = wall[Math.floor(Math.random() * wall.length)];
    u.arsenal.splice(u.arsenal.indexOf(p), 1);
    drop(world, p, u, p.x, u.y + FEET + rand(-4, 5), Math.max(3, u.y + FEET - p.y), u.guardDir * rand(30, 80), rand(-18, 18), rand(60, 130));
  }
  return dmg * (1 - share);
}

// when he falls, everything he held falls with him
export function scatterScrap(world, u) {
  if (!u.arsenal) return;
  for (const p of u.arsenal) drop(world, p, null, p.x, u.y + FEET + rand(-14, 14), clamp(u.y + FEET - p.y, 2, 60), rand(-80, 80), rand(-30, 30), rand(30, 110));
  for (const a of u.ammo) world.junk.push({ kind: a.kind, x: a.x, y: u.y + FEET + rand(-8, 8), z: Math.max(2, u.y + FEET - a.y), vx: rand(-30, 30), vy: rand(-10, 10), vz: rand(0, 40), rot: a.rot, spin: rand(-9, 9), age: 0, life: rand(0.9, 1.4) });
  u.arsenal = [];
  u.ammo = [];
  u.act = null;
  u.block = null;
  u.hover = 0;
  // (any robots in his grip are let go on the next step)
  u.bots = [];
  u.binds = [];
}

// ---------------------------------------------------------------- their own guns, turned on them
function pickMark(world, u, p, range) {
  const o = p.owner;
  // its owner first
  if (o && !o.dead && !o.buried && !o.cloaked && o.side !== u.side && (o.x - u.x) ** 2 + (o.y - u.y) ** 2 <= range * range) return o;
  let best = null;
  let score = Infinity;
  world.eachEnemyNear(u.side, p.x, p.y, range, (e) => {
    if (e.buried) return;
    const d = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
    if (d < score && d <= range * range) {
      score = d;
      best = e;
    }
  });
  return best;
}

function shoot(world, u, p, mark) {
  const a = ARMS[p.kind];
  const way = Math.atan2(mark.y - p.y, mark.x - p.x);
  const m = { x: p.x + Math.cos(way) * a.long, y: p.y + Math.sin(way) * a.long };
  p.kick = 1;
  if (p.kind === 'sniper') {
    const shot = world.hitscan(u.side, m.x, m.y, way + rand(-0.02, 0.02), a.range * 1.3, a.damage, 2, u);
    world.streaks.push({ x0: m.x, y0: m.y, ang: way, dist: 0, total: shot.len, hits: shot.hits, owner: u, trail: 0, age: 0 });
    world.muzzleFx(m, way);
    if (world.sfx) world.sfx('snipe', m.x);
  } else if (p.kind === 'archer') {
    const far = Math.hypot(mark.x - m.x, mark.y - m.y);
    world.arrows.push({ x0: m.x, y0: m.y, x1: mark.x + rand(-5, 5), y1: mark.y + rand(-5, 5), age: 0, dur: 0.06 + far / 330, h: far * 0.1, side: u.side, owner: u, damage: a.damage });
    if (world.sfx) world.sfx('bow', m.x);
  } else if (p.kind === 'grenadier') {
    // the very grenade he took: lobbed back, and that is the end of it
    const far = Math.hypot(mark.x - p.x, mark.y - p.y);
    world.bombs.push({ x0: p.x, y0: p.y, x1: mark.x + rand(-6, 6), y1: mark.y + rand(-6, 6), age: 0, dur: 0.3 + far / 360, h: 8 + far * 0.1, side: u.side, owner: u, damage: a.damage, radius: 26, spin: 10 });
    p.gone = true;
  } else if (p.kind === 'flamethrower') {
    p.spray = 0.75;
    if (world.sfx) world.sfx('flame', m.x);
  } else if (a.burst) {
    p.shots = a.burst;
    p.shotT = 0;
  } else {
    const w = way + rand(-0.05, 0.05);
    world.bullets.push({ x: m.x, y: m.y, vx: Math.cos(w) * 330, vy: Math.sin(w) * 330, side: u.side, owner: u, damage: a.damage, dist: 0, dead: false, tracer: false });
    world.muzzleFx(m, way);
    if (world.sfx) world.sfx('shot', m.x);
  }
}

// what is still coming out of a gun: the rest of a burst, or the rest of a gout of flame
function runTail(world, u, p, dt) {
  const a = ARMS[p.kind];
  const way = p.aim;
  const m = { x: p.x + Math.cos(way) * a.long, y: p.y + Math.sin(way) * a.long };
  if (p.shots > 0) {
    p.shotT -= dt;
    if (p.shotT <= 0) {
      p.shots--;
      p.shotT = 0.07;
      p.kick = 0.7;
      const w = way + rand(-0.09, 0.09);
      world.bullets.push({ x: m.x, y: m.y, vx: Math.cos(w) * 350, vy: Math.sin(w) * 350, side: u.side, owner: u, damage: a.damage, dist: 0, dead: false, tracer: true });
      if (world.sfx) world.sfx('shot', m.x);
    }
  }
  if (p.spray > 0) {
    p.spray -= dt;
    p.puffT = (p.puffT || 0) - dt;
    if (p.puffT <= 0) {
      p.puffT = 0.055;
      const w = way + rand(-0.12, 0.12);
      const sp = rand(165, 195);
      world.flames.push({ x: m.x, y: m.y, vx: Math.cos(w) * sp, vy: Math.sin(w) * sp, age: 0, life: rand(0.42, 0.5), size: 2.2, grow: rand(5, 6.6), dark: Math.random() < 0.65 });
    }
    world.eachEnemyNear(u.side, m.x, m.y, a.range, (o) => {
      const dx = o.x - m.x;
      const dy = o.y - m.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (o.buried || dist > a.range + o.def.radius) return;
      if (angleOff(Math.atan2(dy, dx), way) > 0.38 + (o.def.radius / dist) * 0.9) return;
      o.burn = 1.4;
      o.burnSrc = u;
      world.hurt(o, a.damage * dt, o.x, o.y, 'burn', u);
    });
  }
}

// `crowd`: with more guns than he can work at once, each has to wait longer for its turn
function runGun(world, u, p, dt, crowd) {
  const a = ARMS[p.kind];
  p.fireT -= dt;
  p.lookT -= dt;
  if (p.lookT <= 0 || (p.mark && (p.mark.dead || p.mark.buried))) {
    p.lookT = rand(0.16, 0.26);
    p.mark = pickMark(world, u, p, a.range);
  }
  const mark = p.mark;
  const want = mark ? Math.atan2(mark.y - p.y, mark.x - p.x) : u.facing > 0 ? 0 : Math.PI;
  p.aim = turnTo(p.aim, want, dt * (mark ? 12 : 5));
  const way = p.aim;
  runTail(world, u, p, dt);
  if (p.fireT <= 0 && mark && !mark.dead && !(p.shots > 0) && angleOff(want, way) < 0.25) {
    shoot(world, u, p, mark);
    p.fireT = a.cool * crowd * rand(0.85, 1.2);
  }
}

// ---------------------------------------------------------------- swords that fly by themselves
function runBlade(world, u, p, dt) {
  const b = u.def.magnet.blades;
  if (p.state === 'held') {
    p.outCd -= dt;
    p.lookT -= dt;
    if (p.outCd > 0 || p.guard || p.lookT > 0) return;
    p.lookT = rand(0.16, 0.26);
    const mark = pickMark(world, u, p, b.range);
    if (!mark) return;
    p.state = 'out';
    p.mark = mark;
    p.back = false;
    p.t = 0;
    p.cut = new Set();
    if (world.sfx) world.sfx('whoosh', p.x);
    return;
  }
  // out and slashing
  p.t += dt;
  const home = p.home || { x: u.x, y: u.y - 28 };
  const mark = !p.back && p.mark && !p.mark.dead && !p.mark.buried ? p.mark : null;
  if (!mark) p.back = true;
  const tx = p.back ? home.x : mark.x;
  const ty = p.back ? home.y : mark.y - 2;
  const dx = tx - p.x;
  const dy = ty - p.y;
  const dist = Math.hypot(dx, dy) || 1;
  const step = b.speed * dt;
  p.x += (dx / dist) * Math.min(step, dist);
  p.y += (dy / dist) * Math.min(step, dist);
  p.rot += dt * (ARMS[p.kind].knock ? 11 : 24);
  p.front = true;
  p.trail = p.trail || [];
  p.trail.push({ x: p.x, y: p.y, rot: p.rot });
  if (p.trail.length > 4) p.trail.shift();
  world.eachEnemyNear(u.side, p.x, p.y, 16, (o) => {
    if (o.buried || p.cut.has(o) || (o.x - p.x) ** 2 + (o.y - 2 - p.y) ** 2 > (o.def.radius + 8) ** 2) return;
    p.cut.add(o);
    const own = ARMS[p.kind];
    if (own.knock && !o.def.noKnock) {
      o.kx += (dx / dist) * own.knock;
      o.ky += (dy / dist) * own.knock;
    }
    world.hurt(o, (own.damage || b.damage) * rand(0.9, 1.1), o.x, o.y, own.knock ? 'blast' : undefined, u);
    if (world.sfx) world.sfx('bite', o.x);
  });
  if (!p.back && (dist <= step || p.t > 0.8)) p.back = true;
  if (p.back && (dist < 8 || p.t > 1.8)) {
    p.state = 'held';
    p.trail = null;
    p.outCd = rand(...(ARMS[p.kind].cool || b.cooldown));
  }
}

// ---------------------------------------------------------------- smashing
function crater(world, x, y, r, n) {
  world.crunches.push({ x, y: y + FEET, age: 0, life: 0.42, r });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    world.puffs.push({ x: x + Math.cos(a) * r * 0.3, y: y + FEET + Math.sin(a) * r * 0.13, vx: Math.cos(a) * r * 1.5, vy: Math.sin(a) * r * 0.6 - 3, age: 0, life: rand(0.5, 0.75), size: rand(2.2, 3.6), dust: true });
  }
}

// damage and a shove to every enemy within `reach` of (x, y)
function smashAt(world, side, x, y, reach, damage, knock, src) {
  world.eachEnemyNear(side, x, y, reach + 16, (o) => {
    const dx = o.x - x;
    const dy = o.y - y;
    const dist = Math.hypot(dx, dy) || 1;
    const far = reach + o.def.radius;
    if (o.buried || dist > far) return;
    const share = 1 - 0.35 * (dist / far);
    if (!o.def.noKnock) {
      o.kx += (dx / dist) * knock * share;
      o.ky += (dy / dist) * knock * share;
    }
    world.hurt(o, damage * share * rand(0.92, 1.08), o.x, o.y, 'blast', src);
  });
  world.hitProps(x, y, reach, damage);
}

// the enemy within reach with the most others packed round them
function pickKnot(world, u, reach, skip) {
  const near = [];
  world.eachEnemyNear(u.side, u.x, u.y, reach, (o) => {
    if (o !== skip && !o.buried && !o.dead && (o.x - u.x) ** 2 + (o.y - u.y) ** 2 <= reach * reach) near.push(o);
  });
  let best = null;
  let score = -Infinity;
  for (const o of near) {
    let n = 0;
    for (const p of near) if ((p.x - o.x) ** 2 + (p.y - o.y) ** 2 < 36 * 36) n += p.def.hp >= 400 ? 2 : 1;
    n -= Math.hypot(o.x - u.x, o.y - u.y) / 600;
    if (n > score) {
      score = n;
      best = o;
    }
  }
  return best;
}

// ---------------------------------------------------------------- the robots in his power
const puppet = (o) => !!PUPPETS[o.species] && free(o) && !(o.slamProof > 0);

function grip(world, u, o, kind, state) {
  const g = { kind, state, t: 0, victim: o, magnet: u, x0: o.x, y0: o.y, x: o.x, y: o.y, l0: 0 };
  interrupt(o);
  // (held up like this they are out of everyone's reach, and drawn up in the air, the same as one in a bubble)
  o.buried = true;
  o.bubble = g;
  o.lift = 0;
  o.roll = 0;
  o.kx = o.ky = o.hit = o.flash = 0;
  for (const other of world.units) {
    if (other.target === o) other.target = null;
    if (other.marchTarget === o) other.marchTarget = null;
  }
  world.grips.push(g);
  return g;
}

function release(g, again) {
  const o = g.victim;
  g.done = true;
  if (o.bubble !== g) return;
  o.bubble = null;
  o.buried = false;
  o.lift = 0;
  o.roll = 0;
  o.squash = 0;
  o.slamProof = again;
}

// a knock for one he is holding (nothing else can reach them): it may well be the end of them
function hurtHeld(world, g, damage, src) {
  const o = g.victim;
  if (o.bubble !== g) return;
  const high = o.lift;
  const turned = o.roll;
  o.buried = false;
  o.bubble = null;
  o.lift = 0;
  o.roll = 0; // (so that one this finishes off falls the right way up)
  world.hurt(o, damage * rand(0.9, 1.1), o.x, o.y, 'blast', src);
  if (o.dead) {
    g.done = true;
    return;
  }
  o.buried = true;
  o.bubble = g;
  o.lift = high;
  o.roll = turned;
}

function throwBot(world, u, g) {
  const c = u.def.magnet.control;
  const at = pickKnot(world, u, c.range, null);
  const to = at ? { x: at.x, y: at.y } : { x: u.x + u.facing * rand(55, 90), y: u.y + rand(-30, 30) };
  const o = g.victim;
  Object.assign(g, { state: 'thrown', t: 0, x0: o.x, y0: o.y, l0: o.lift, x: to.x, y: to.y, dur: Math.max(0.28, Math.hypot(to.x - o.x, to.y - o.y) / c.speed), spin: to.x >= o.x ? 1 : -1 });
  u.recoil = 1;
  if (world.sfx) world.sfx('whoosh', o.x);
}

// Where the i-th of them hangs: drifting round in two bunches behind him, which leaves the way in front clear for
// the block and the crushing
function floatSpot(u, i) {
  const back = -(u.block ? u.block.dir : u.guardDir);
  const upper = i % 2 === 0;
  const far = Math.floor(i / 2);
  const swim = u.orbitA * 0.9 + i * 2.1;
  return {
    x: u.x + back * (30 + far * 25) + Math.cos(swim) * 6,
    y: u.y + (upper ? -17 : 19) + (far === 1 ? (upper ? -8 : 8) : 0) + Math.sin(swim) * 4,
    lift: 26 + (far % 2) * 7 + Math.sin(u.orbitA * 2.2 + i * 1.7) * 3.5,
  };
}

function stepBots(world, u, dt) {
  const c = u.def.magnet.control;
  u.bots = u.bots.filter((g) => !g.done && !g.victim.dead && g.victim.bubble === g);
  const loose = u.bots.filter((g) => g.state === 'rise' || g.state === 'float');
  loose.forEach((g, i) => {
    const o = g.victim;
    const to = floatSpot(u, i);
    g.t += dt;
    if (g.state === 'rise') {
      const q = smooth(Math.min(1, g.t / c.rise));
      o.x = g.x0 + (to.x - g.x0) * q;
      o.y = g.y0 + (to.y - g.y0) * q;
      o.lift = to.lift * q;
      if (g.t >= c.rise) g.state = 'float';
    } else {
      const near = Math.min(1, dt * 6);
      o.x += (to.x - o.x) * near;
      o.y += (to.y - o.y) * near;
      o.lift += (to.lift - o.lift) * near;
      o.roll = turnTo(o.roll || 0, Math.sin(u.orbitA * 1.4 + i * 2) * 0.16, dt * 6);
    }
    if (Math.abs(u.x - o.x) > 4) o.facing = u.x > o.x ? 1 : -1;
  });
  const alone = !u.target;
  u.bots.forEach((g, i) => {
    const o = g.victim;
    g.age = (g.age || 0) + dt;
    // held long enough (or with nobody left to throw it at), it is crumpled into a cube, if he has room for another
    if (g.state === 'float' && !u.act) {
      const cubes = u.arsenal.filter((p) => p.kind === 'cube').length + u.bots.filter((q) => q.state === 'crumple').length;
      if ((g.age > c.crumple.after && cubes < c.crumple.most) || (alone && g.age > 1.5)) {
        Object.assign(g, { state: 'crumple', t: 0, x0: o.x, y0: o.y, l0: o.lift });
        if (world.sfx) world.sfx('magnet', o.x);
      }
    }
    if (g.state === 'thrown') {
      g.t += dt;
      const q = Math.min(1, g.t / g.dur);
      o.x = g.x0 + (g.x - g.x0) * q;
      o.y = g.y0 + (g.y - g.y0) * q;
      o.lift = g.l0 * (1 - q) + Math.sin(q * Math.PI) * 16;
      o.roll = g.spin * q * TAU * 1.5;
      if (q >= 1) {
        smashAt(world, u.side, o.x, o.y, c.radius, c.hit, 320, u);
        crater(world, o.x, o.y, c.radius, 10);
        if (world.sfx) world.sfx('slam', o.x);
        hurtHeld(world, g, c.self, u);
        // he doesn't let go: back it comes
        if (!g.done) Object.assign(g, { state: 'haul', t: 0, x0: o.x, y0: o.y });
      }
    } else if (g.state === 'haul') {
      g.t += dt;
      const q = smooth(Math.min(1, g.t / 0.5));
      const to = floatSpot(u, i);
      o.x = g.x0 + (to.x - g.x0) * q;
      o.y = g.y0 + (to.y - g.y0) * q;
      o.lift = to.lift * q + Math.sin(q * Math.PI) * 12;
      o.roll = g.spin * (1 - q) * TAU;
      if (q >= 1) {
        g.state = 'float';
        o.roll = 0;
      }
    } else if (g.state === 'crumple') {
      crumple(world, u, g, dt);
    } else if (g.state === 'storm' && u.act && u.act.kind === 'storm') {
      const r = stormRadius(u) * 1.02;
      const a = u.orbitA * 2.6 + (i / u.bots.length) * TAU;
      const near = Math.min(1, dt * 12);
      o.x += (u.x + Math.cos(a) * r - o.x) * near;
      o.y += (u.y + Math.sin(a) * r * 0.42 - o.y) * near;
      o.lift += (20 - o.lift) * near;
      o.roll = (o.roll || 0) + dt * 13;
    } else if (g.state === 'storm') g.state = 'float';
  });
  u.bots = u.bots.filter((g) => !g.done);
}

// Crumpling: the robot is drawn out in front of him and squeezed, smaller and smaller, until it gives
function crumple(world, u, g, dt) {
  const c = u.def.magnet.control.crumple;
  const o = g.victim;
  g.t += dt;
  const q = Math.min(1, g.t / c.time);
  const front = { x: u.x + u.facing * 26, y: u.y - 4, lift: 66 };
  const near = Math.min(1, dt * 7);
  o.x += (front.x - o.x) * near + Math.sin(g.t * 47) * q * 0.7;
  o.y += (front.y - o.y) * near;
  o.lift += (front.lift - o.lift) * near;
  o.roll = Math.sin(g.t * 19) * 0.5 * q;
  o.squash = 1 - 0.55 * q * q;
  if (Math.random() < dt * 30) world.sparks.push({ x: o.x + rand(-5, 5), y: o.y - o.lift + rand(-5, 5), vx: rand(-90, 90), vy: rand(-90, 60), life: 0.25, max: 0.4 });
  if (q < 1) return;
  const at = { x: o.x, y: o.y - o.lift };
  o.squash = 0;
  hurtHeld(world, g, 1e6, u);
  release(g, 0);
  if (u.arsenal.length < u.def.magnet.max && u.arsenal.filter((p) => p.kind === 'cube').length < c.most) {
    u.arsenal.push({ kind: 'cube', mass: ARMS.cube.mass, owner: null, holder: u, state: 'fly', t: 0, dur: 0.4, x: at.x, y: at.y, fx: at.x, fy: at.y, rot: 0, spin: 14, aim: 0, fireT: 1, outCd: rand(0.8, 1.4), lookT: 0, kick: 0, shots: 0, front: true, wob: rand(0, TAU), job: null, guard: false });
  }
  for (let i = 0; i < 16; i++) world.sparks.push({ x: at.x, y: at.y, vx: rand(-160, 160), vy: rand(-150, 100), life: 0.3, max: 0.4 });
  if (world.sfx) world.sfx('smash', at.x);
}

// ---------------------------------------------------------------- crushing
// how wide the clump of n pieces is
const clumpRadius = (n) => 3 + 2.6 * Math.sqrt(n);

// How a weapon lies when it has been crammed in with others: any old how, though more of them flat than not
function jumbledTurn() {
  const k = Math.random();
  const lie = k < 0.4 ? 0 : k < 0.64 ? Math.PI / 2 : k < 0.82 ? Math.PI / 4 : -Math.PI / 4;
  return lie + rand(-0.45, 0.45) + (Math.random() < 0.5 ? Math.PI : 0);
}
// each weapon's own way of sitting in a heap, settled once so that it holds still there
const messOf = (p) => p.mess || (p.mess = { x: rand(-1, 1), y: rand(-1, 1), turn: jumbledTurn() });

const shuffled = (n) => {
  const list = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
};

// Where each thing sits in the pile, from its middle: roughly a ball or a block, but jammed together every which way,
// with ragged edges. `bots` come first: in a ball they make its heart.
function pack(shape, items) {
  const n = items.length;
  const offs = [];
  // (hx, hy, hr: where it settles, which each blow knocks it a little way from)
  const put = (ox, oy, rot, side, lean = 0) => offs.push({ ox, oy, rot, side, lean, hx: ox, hy: oy, hr: rot });
  if (shape === 'ball') {
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + rand(-0.8, 0.8);
      const r = i ? 2.6 * Math.sqrt(i) * rand(0.55, 1.28) : rand(0, 2);
      put(Math.cos(a) * r + rand(-1.8, 1.8), Math.sin(a) * r * 0.9 + rand(-1.8, 1.8), jumbledTurn(), 0, rand(-1.1, 1.1));
    }
    const R = clumpRadius(n);
    return { offs, half: R, reach: clamp(R + 12, 18, 62) };
  }
  // a block: weapons heaped into a rough square lump, any robots jammed in along the bottom of it. Clapped together,
  // it comes in two lumps
  const halves = shape === 'clap' ? 2 : 1;
  const bots = items.filter((it) => it.grip).length;
  const rest = n - bots;
  const each = Math.max(1, Math.ceil(rest / halves));
  const cols = halves === 2 ? (each > 8 ? 3 : 2) : clamp(Math.round(Math.sqrt(each * 0.9)), 2, 5);
  const rows = Math.max(1, Math.ceil(each / cols));
  const wide = halves === 2 ? 5.8 : 7.5;
  const tall = 4.4;
  const base = bots ? 13 : 0; // how much room the robots take under the weapons
  const half = (rows * tall + base) / 2 + 5;
  // dealt out in no order, so that one kind of weapon doesn't end up all in one place
  const cells = shuffled(rest);
  for (let i = 0; i < n; i++) {
    if (i < bots) {
      put((i - (bots - 1) / 2) * 15 + rand(-4.5, 4.5), half - 8 + rand(-6, 2), 0, 0, rand(-0.95, 0.95));
      continue;
    }
    const cell = cells[i - bots];
    const side = halves === 2 ? (cell % 2 ? 1 : -1) : 0;
    const k = halves === 2 ? Math.floor(cell / 2) : cell;
    const c = k % cols;
    const r = Math.floor(k / cols);
    // (a top course that isn't full sits in the middle)
    const along = r === rows - 1 ? Math.max(1, Math.floor(rest / halves) - cols * (rows - 1)) : cols;
    put((c - (along - 1) / 2) * wide + rand(-0.55, 0.55) * wide, -half + 5 + (r + 0.5) * tall + rand(-0.8, 0.8) * tall, jumbledTurn(), side);
  }
  const hw = ((cols - 1) * wide) / 2 + 10;
  return { offs, half, reach: shape === 'clap' ? 38 : clamp(hw + 14, 24, 62), hw };
}

function startCrush(world, u, t) {
  const k = u.def.magnet.crush;
  const mine = held(u);
  // he keeps some back for his block and his guns, and makes the pile of the rest
  const keep = mine.length >= 12 ? Math.min(14, Math.round(mine.length * 0.4)) : 0;
  const use = mine.slice(keep);
  const ready = floating(u);
  if (!use.length && !ready.length) return false;
  const shape = use.length + Math.min(3, ready.length) >= 6 ? ['ball', 'block', 'clap'][u.crushes++ % 3] : 'ball';
  // robots go into a ball or a block; two clapping halves are made of weapons alone
  const bots = shape === 'clap' && use.length ? [] : ready.slice(0, shape === 'ball' ? 3 : 2);
  const items = [...bots.map((g) => ({ grip: g })), ...use.map((p) => ({ piece: p }))];
  for (const g of bots) g.state = 'crush';
  for (const p of use) {
    p.job = 'crush';
    p.guard = false;
    p.shots = 0;
    p.spray = 0;
  }
  const mass = weight(use) + bots.length * k.bot;
  u.act = { kind: 'crush', shape, items, ...pack(shape, items), mass, phase: 'gather', t: 0, hits: 0, most: u.def.magnet.crush.strikes[shape], cx: u.x + u.facing * 6, cy: u.y, cz: 36, gap: 46, tx: t.x, ty: t.y, spin: 0 };
  if (world.sfx) world.sfx('magnet', u.x);
  return true;
}

// where the i-th thing in the pile is
function pileSpot(act, i) {
  const o = act.offs[i];
  let ox = o.ox;
  let oy = o.oy;
  let rot = o.rot;
  if (act.shape === 'ball') {
    const c = Math.cos(act.spin);
    const s = Math.sin(act.spin);
    ox = o.ox * c - o.oy * s;
    oy = o.ox * s + o.oy * c;
    rot += act.spin;
  }
  return { x: act.cx + ox + o.side * act.gap, y: act.cy + FEET - act.half - act.cz + oy, rot, oy };
}

function endCrush(u) {
  const act = u.act;
  for (const it of act.items) {
    if (it.piece) {
      it.piece.job = null;
      it.piece.fireT = Math.max(it.piece.fireT, rand(0.2, 0.8));
    } else if (it.grip.state === 'crush') {
      it.grip.state = 'float';
      it.grip.victim.roll = 0;
    }
  }
  u.act = null;
  u.cd.crush = rand(...u.def.magnet.crush.cooldown);
  u.gap = u.def.magnet.gap;
}

function strikePile(world, u) {
  const k = u.def.magnet.crush;
  const act = u.act;
  const damage = Math.min(k.cap, k.base + k.per * act.mass);
  smashAt(world, u.side, act.cx, act.cy, act.reach, damage, k.knock * Math.min(1, 0.4 + act.mass / 30), u);
  crater(world, act.cx, act.cy, act.reach, 14);
  for (let i = 0; i < 12; i++) world.sparks.push({ x: act.cx + rand(-act.reach, act.reach) * 0.6, y: act.cy + rand(-8, 8), vx: rand(-130, 130), vy: rand(-130, 30), life: 0.28, max: 0.4 });
  act.items.forEach((it, i) => {
    if (it.piece) {
      it.piece.jolt = 1;
      const o = act.offs[i];
      o.ox = o.hx + rand(-2.6, 2.6);
      o.oy = o.hy + rand(-2.2, 2.2);
      o.rot = o.hr + rand(-0.42, 0.42);
    } else hurtHeld(world, it.grip, u.def.magnet.control.pounded, u);
  });
  act.hits++;
  if (world.sfx) world.sfx('slam', act.cx);
}

function runCrush(world, u, dt) {
  const k = u.def.magnet.crush;
  const act = u.act;
  act.t += dt;
  act.spin += dt * (act.phase === 'drop' ? 14 : 5);
  const to = (phase) => {
    act.phase = phase;
    act.t = 0;
    act.fx = act.cx;
    act.fy = act.cy;
    act.fz = act.cz;
  };
  const clap = act.shape === 'clap';
  const high = clap ? 5 : 52;
  const aim = () => {
    const at = pickKnot(world, u, k.range * 1.15, null);
    if (at) {
      act.tx = at.x;
      act.ty = at.y;
    }
    return !!at;
  };
  if (act.phase === 'gather') {
    // the pile comes together over his head
    act.cx = u.x + u.facing * 8;
    act.cy = u.y;
    act.cz += ((clap ? 20 : 34) - act.cz) * Math.min(1, dt * 8);
    if (act.t >= 0.42) {
      aim();
      to('go');
      act.dur = Math.max(0.24, Math.hypot(act.tx - act.cx, act.ty - act.cy) / k.speed);
    }
  } else if (act.phase === 'go') {
    const q = smooth(Math.min(1, act.t / act.dur));
    act.cx = act.fx + (act.tx - act.fx) * q;
    act.cy = act.fy + (act.ty - act.fy) * q;
    act.cz = act.fz + (high - act.fz) * q;
    act.gap += (62 - act.gap) * Math.min(1, dt * 9);
    if (act.t >= act.dur) to('hang');
  } else if (act.phase === 'hang') {
    // a breath, hanging over them
    if (clap) act.gap += (68 - act.gap) * Math.min(1, dt * 14);
    else act.cz = high + Math.sin(Math.min(1, act.t / k.hang) * Math.PI) * 6;
    if (act.t >= k.hang) to('drop');
  } else if (act.phase === 'drop') {
    const q = Math.min(1, act.t / 0.13);
    if (clap) act.gap = 68 * (1 - q * q) + act.hw * 0.55 * q * q;
    else act.cz = high * (1 - q * q);
    if (q >= 1) {
      strikePile(world, u);
      to('rest');
    }
  } else if (act.phase === 'rest') {
    if (act.t >= 0.2) to('lift');
  } else if (act.phase === 'lift') {
    const q = smooth(Math.min(1, act.t / 0.22));
    if (clap) act.gap += (62 - act.gap) * Math.min(1, dt * 14);
    else act.cz = act.fz + (high - act.fz) * q;
    if (act.t >= 0.22) {
      if (act.hits < act.most && aim()) {
        to('go');
        act.dur = Math.max(0.2, Math.hypot(act.tx - act.cx, act.ty - act.cy) / k.speed);
      } else to('home');
    }
  } else {
    const q = Math.min(1, act.t / 0.3);
    act.cx = act.fx + (u.x - act.fx) * smooth(q);
    act.cy = act.fy + (u.y - act.fy) * smooth(q);
    act.cz += (30 - act.cz) * Math.min(1, dt * 8);
    act.gap += (20 - act.gap) * Math.min(1, dt * 9);
    if (q >= 1) endCrush(u);
  }
  if (!u.act) return;
  // the robots packed into it go where it goes
  act.items.forEach((it, i) => {
    const g = it.grip;
    if (!g || g.done || g.victim.bubble !== g) return;
    const spot = pileSpot(act, i);
    const o = g.victim;
    const near = act.phase === 'gather' ? Math.min(1, dt * 12) : 1;
    o.x += (spot.x - o.x) * near;
    o.y += (act.cy - o.y) * near;
    o.lift += (act.half + act.cz - spot.oy - FEET - o.lift) * near;
    o.roll = act.shape === 'ball' ? act.spin + act.offs[i].lean : act.offs[i].lean * 0.75;
  });
}

// ---------------------------------------------------------------- picking up the other metal ones
const liftable = (o) => !!o.def.robot && !o.def.magnet && !PUPPETS[o.species] && !o.def.noKnock && o.def.hp < 900 && free(o) && !(o.slamProof > 0);

function runSlam(world, u, dt) {
  const s = u.def.magnet.slam;
  const act = u.act;
  const o = act.victim;
  act.t += dt;
  if (o.dead || o.bubble !== act) {
    endMove(u, 'slam');
    return;
  }
  if (Math.abs(o.x - u.x) > 3) u.facing = o.x > u.x ? 1 : -1;
  const to = (phase) => {
    act.phase = phase;
    act.t = 0;
    act.x0 = o.x;
    act.y0 = o.y;
    act.l0 = o.lift;
  };
  if (!act.phase) {
    to('lift');
    act.blows = 0;
  }
  if (act.phase === 'lift') {
    const q = smooth(Math.min(1, act.t / s.lift));
    o.lift = act.l0 + (s.height - act.l0) * q;
    o.x = act.x0 + Math.sin(act.t * 22) * 1.2 * (1 - q);
    if (act.t >= s.lift) {
      const at = pickKnot(world, u, s.reach + 20, o);
      to('carry');
      // (with nobody to bring them down on, down they come a pace off)
      act.x = at ? at.x : o.x + rand(-45, 45);
      act.y = at ? at.y : o.y + rand(-22, 22);
    }
  } else if (act.phase === 'carry') {
    // swung over to them in a wide arc, tumbling
    const q = smooth(Math.min(1, act.t / s.carry));
    const bow = Math.sin(q * Math.PI) * (act.blows % 2 ? -22 : 22);
    o.x = act.x0 + (act.x - act.x0) * q;
    o.y = act.y0 + (act.y - act.y0) * q + bow;
    o.lift = s.height + Math.sin(q * Math.PI) * 14;
    o.roll = Math.sin(q * Math.PI) * (act.blows % 2 ? -1.4 : 1.4);
    if (act.t >= s.carry) to('poise');
  } else if (act.phase === 'poise') {
    o.lift = s.height + Math.sin(Math.min(1, act.t / s.poise) * Math.PI) * 9;
    if (act.t >= s.poise) to('drop');
  } else {
    const q = Math.min(1, act.t / s.drop);
    o.lift = s.height * (1 - q * q);
    o.roll = 0;
    if (q >= 1) {
      smashAt(world, u.side, o.x, o.y, s.radius, s.others, 300, u);
      crater(world, o.x, o.y, s.radius, 12);
      u.recoil = 1;
      if (world.sfx) world.sfx('slam', o.x);
      act.blows++;
      hurtHeld(world, act, s.self, u);
      if (act.done || o.dead) endMove(u, 'slam');
      else if (act.blows >= s.blows) {
        release(act, 5);
        o.cdT = Math.max(o.cdT || 0, 0.8);
        endMove(u, 'slam');
      } else to('lift');
    }
  }
}

// ---------------------------------------------------------------- the storm
const stormRadius = (u) => {
  const s = u.def.magnet.storm;
  const t = u.act && u.act.kind === 'storm' ? u.act.t : 0;
  return 24 + (s.radius - 24) * smooth(clamp(Math.min(t / 0.55, (s.time - t) / 0.3 + 0.35), 0, 1));
};

function runStorm(world, u, dt) {
  const s = u.def.magnet.storm;
  const act = u.act;
  act.t += dt;
  act.tick -= dt;
  const r = stormRadius(u);
  const n = held(u).length + u.bots.length * 3;
  const over = act.t >= s.time;
  if (act.tick <= 0 || over) {
    act.tick = s.every;
    const damage = Math.min(s.cap, s.base + s.per * n);
    world.eachEnemyNear(u.side, u.x, u.y, r + 14, (o) => {
      const dx = o.x - u.x;
      const dy = (o.y - u.y) * 1.5;
      const dist = Math.hypot(dx, dy) || 1;
      if (o.buried || dist > r + o.def.radius) return;
      if (!o.def.noKnock) {
        // caught up and swung round with it; flung off at the end
        const out = over ? 340 : -26;
        o.kx += (dx / dist) * out - (dy / dist) * (over ? 60 : 70);
        o.ky += (dy / dist) * out + (dx / dist) * (over ? 60 : 70);
      }
      world.hurt(o, damage * (over ? 1.5 : 1) * rand(0.9, 1.1), o.x, o.y, over ? 'blast' : undefined, u);
    });
    if (world.sfx) world.sfx(over ? 'smash' : 'whoosh', u.x);
  }
  act.dust -= dt;
  if (act.dust <= 0) {
    act.dust = 0.05;
    const a = u.orbitA * 3.1 + rand(0, 1.5);
    world.puffs.push({ x: u.x + Math.cos(a) * r, y: u.y + FEET + Math.sin(a) * r * 0.42, vx: -Math.sin(a) * 60, vy: Math.cos(a) * 24 - 4, age: 0, life: 0.4, size: rand(1.8, 3), dust: true });
  }
  if (over) {
    u.act = null;
    u.cd.storm = rand(...s.cooldown);
    u.gap = u.def.magnet.gap;
    for (const p of u.arsenal) p.fireT = Math.max(p.fireT, 0.4);
    // the robots that went round with it are flung off into whoever is left
    for (const g of u.bots) {
      if (g.state !== 'storm') continue;
      g.state = 'float';
      g.victim.roll = 0;
      hurtHeld(world, g, u.def.magnet.control.pounded, u);
    }
  }
}

// ---------------------------------------------------------------- ending a move
// whatever weapons a move had borrowed are his to use again, and the next great stroke has to wait a moment
function endMove(u, kind) {
  for (const p of u.arsenal) {
    if (p.job !== 'move') continue;
    p.job = null;
    p.trail = null;
    p.fireT = Math.max(p.fireT, rand(0.25, 0.8));
  }
  u.act = null;
  u.cd[kind] = rand(...u.def.magnet[kind].cooldown);
  u.gap = u.def.magnet.gap;
}

// lend some of the weapons in hand to a move
function borrow(u, list) {
  for (const p of list) {
    p.job = 'move';
    p.guard = false;
    p.shots = 0;
    p.spray = 0;
  }
  return list;
}

// the heaviest first, keeping a few back for the block if he has plenty
const spare = (u, most) => {
  const mine = held(u);
  const keep = mine.length >= 16 ? 6 : 0;
  return [...mine].sort((a, b) => b.mass - a.mass).slice(0, Math.min(most, mine.length - keep));
};

function countNear(world, u, r) {
  let n = 0;
  world.eachEnemyNear(u.side, u.x, u.y, r, (o) => {
    if (!o.buried && (o.x - u.x) ** 2 + (o.y - u.y) ** 2 <= r * r) n += o.def.hp >= 400 ? 2 : 1;
  });
  return n;
}

// ---------------------------------------------------------------- Gunpoint
const squadGuns = (u) => held(u).filter((p) => ARMS[p.kind].use === 'gun' && p.kind !== 'grenadier');

function startSquad(world, u) {
  const g = u.def.magnet.squad;
  const at = pickKnot(world, u, g.range, null);
  if (!at) return false;
  // the ring goes round all those bunched together there
  const bunch = [];
  world.eachEnemyNear(u.side, at.x, at.y, g.bunch, (o) => {
    if (!o.buried && (o.x - at.x) ** 2 + (o.y - at.y) ** 2 <= g.bunch ** 2) bunch.push(o);
  });
  if (!bunch.length) bunch.push(at);
  const cx = bunch.reduce((n, o) => n + o.x, 0) / bunch.length;
  const cy = bunch.reduce((n, o) => n + o.y, 0) / bunch.length;
  const R = clamp(Math.max(...bunch.map((o) => Math.hypot(o.x - cx, o.y - cy))) + 34, 48, 92);
  const list = borrow(u, squadGuns(u).slice(0, g.most));
  u.act = { kind: 'squad', phase: 'out', t: 0, cx, cy, R, list, rounds: 0, cocked: 0 };
  if (world.sfx) world.sfx('magnet', u.x);
  return true;
}

function squadSpot(act, i) {
  const a = (i / act.list.length) * TAU + 0.35 + act.rounds * 0.05;
  const x = act.cx + Math.cos(a) * act.R;
  const y = act.cy - 6 + Math.sin(a) * act.R * 0.56;
  return { x, y, rot: Math.atan2(act.cy - 2 - y, act.cx - x), front: true };
}

function runSquad(world, u, dt) {
  const g = u.def.magnet.squad;
  const act = u.act;
  act.t += dt;
  act.list = act.list.filter((p) => !p.gone && u.arsenal.includes(p));
  if (!act.list.length) return endMove(u, 'squad');
  const inside = [];
  world.eachEnemyNear(u.side, act.cx, act.cy, act.R + 24, (o) => {
    if (!o.buried) inside.push(o);
  });
  act.list.forEach((p, i) => {
    const spot = squadSpot(act, i);
    // each picks out the nearest of those inside, and follows them
    let mark = null;
    let best = Infinity;
    for (const o of inside) {
      const d = (o.x - spot.x) ** 2 + (o.y - spot.y) ** 2;
      if (d < best) {
        best = d;
        mark = o;
      }
    }
    p.mark = mark;
    const want = mark ? Math.atan2(mark.y - p.y, mark.x - p.x) : spot.rot;
    p.aim = turnTo(p.aim, want, dt * 16);
    runTail(world, u, p, dt);
  });
  if (act.phase === 'out') {
    if (act.t >= g.out) {
      act.phase = 'cock';
      act.t = 0;
    }
  } else if (act.phase === 'cock') {
    // click, click, click, all the way round
    while (act.cocked < act.list.length && act.t > act.cocked * (g.cock * 0.6 / act.list.length)) {
      const p = act.list[act.cocked++];
      p.kick = 0.55;
      world.snaps.push({ x: p.x, y: p.y, age: 0, life: 0.18, r: 5 });
      if (world.sfx) world.sfx('clink', p.x);
    }
    if (act.t >= g.cock) {
      act.phase = 'fire';
      act.t = g.every;
    }
  } else if (act.phase === 'fire') {
    if (act.t >= g.every) {
      act.t = 0;
      if (act.rounds >= g.rounds || !inside.length) {
        act.phase = 'done';
      } else {
        act.rounds++;
        for (const p of act.list) if (p.mark && !p.mark.dead) shoot(world, u, p, p.mark);
        world.sfx && world.sfx('boom', act.cx);
      }
    }
  } else if (act.t >= 0.35) return endMove(u, 'squad');
}

// ---------------------------------------------------------------- Iron Fist
// where each weapon goes to make the fist, pointing right: [across, down, turned]. The fingers come first, so that
// even a small one reads as a fist
const FIST = [
  // four fingers curled, their front ends rounding off
  [15, -10.5, 0.05], [18, -3.5, 0], [18, 3.5, 0], [15, 10.5, -0.05],
  // the knuckles
  [27, -9.5, 1.15], [30, 0, 1.57], [27, 9.5, 1.99],
  // the thumb, wrapped across underneath
  [12, 16, -0.12], [22.5, 12.5, -0.82], [0, 15.5, 0.2],
  // the rest of the hand, packed solid
  [2, -10.5, 0], [3, -3.5, 0], [3, 3.5, 0], [2, 10.5, 0],
  [10, -7, 0], [10, 0, 0], [10, 7, 0], [-11, -7, 1.45], [-11, 6, 1.68], [-6, 0, 0],
  // the wrist, narrower
  [-22, -4.5, 0.08], [-22, 4.5, -0.08], [-35, -4.5, 0.02], [-35, 4.5, -0.02], [-47, 0, 0], [-3, -15, 0.12], [-22, 0, 0],
];
const FIST_SIZE = 1.12;

function startFist(world, u) {
  const at = pickKnot(world, u, u.def.magnet.fist.range, null);
  if (!at) return false;
  const list = borrow(u, spare(u, FIST.length));
  const dir = at.x >= u.x ? 1 : -1;
  u.act = { kind: 'fist', phase: 'form', t: 0, list, mass: weight(list), dir, cx: u.x + dir * 6, cy: u.y - 30, tx: at.x, ty: at.y, punches: 0, hit: new Set(), tilt: 0 };
  if (world.sfx) world.sfx('magnet', u.x);
  return true;
}

function fistSpot(act, i) {
  const [x, y, turn] = FIST[i % FIST.length];
  const c = Math.cos(act.tilt);
  const s = Math.sin(act.tilt);
  const lx = x * FIST_SIZE * act.dir;
  const ly = y * FIST_SIZE;
  const j = messOf(act.list[i]);
  const lie = turn + j.x * 0.42 + (j.y > 0.25 ? Math.PI : 0);
  const rot = act.dir > 0 ? lie : Math.PI - lie;
  const px = lx + j.x * 2.4;
  const py = ly + j.y * 2.2;
  return { x: act.cx + px * c - py * s, y: act.cy + px * s + py * c, rot: rot + act.tilt, front: true };
}

function runFist(world, u, dt) {
  const f = u.def.magnet.fist;
  const act = u.act;
  act.t += dt;
  const to = (phase) => {
    act.phase = phase;
    act.t = 0;
    act.fx = act.cx;
    act.fy = act.cy;
  };
  const take = () => {
    const at = pickKnot(world, u, f.range * 1.25, null);
    if (!at) return false;
    act.tx = at.x;
    act.ty = at.y;
    act.dir = at.x >= act.cx ? 1 : -1;
    return true;
  };
  const lean = () => clamp(Math.atan2(act.ty - act.cy, Math.abs(act.tx - act.cx) + 20), -0.55, 0.55) * act.dir;
  if (act.phase === 'form') {
    act.cx = u.x + act.dir * 4;
    act.cy = u.y - 46 - lift(u) * 0.4;
    if (act.t >= f.form) to('wind');
  } else if (act.phase === 'wind') {
    // drawn back, and held there a moment
    const q = smooth(Math.min(1, act.t / f.wind));
    const dx = act.tx - act.fx;
    const dy = act.ty - act.fy;
    const len = Math.hypot(dx, dy) || 1;
    act.cx = act.fx - (dx / len) * 30 * q;
    act.cy = act.fy - (dy / len) * 30 * q;
    act.tilt += (lean() - act.tilt) * Math.min(1, dt * 10);
    if (act.t >= f.wind) {
      const bx = act.tx - act.cx;
      const by = act.ty - 4 - act.cy;
      const far = Math.hypot(bx, by) || 1;
      to('punch');
      act.ex = act.tx + (bx / far) * 34;
      act.ey = act.ty - 4 + (by / far) * 34;
      act.dur = Math.max(0.16, Math.hypot(act.ex - act.cx, act.ey - act.cy) / f.speed);
      act.hit.clear();
      if (world.sfx) world.sfx('whoosh', act.cx);
    }
  } else if (act.phase === 'punch') {
    const q = Math.min(1, act.t / act.dur);
    act.cx = act.fx + (act.ex - act.fx) * q * q * (2 - q);
    act.cy = act.fy + (act.ey - act.fy) * q * q * (2 - q);
    const dx = act.ex - act.fx;
    const dy = act.ey - act.fy;
    const len = Math.hypot(dx, dy) || 1;
    const knuckles = { x: act.cx + (dx / len) * 22, y: act.cy + (dy / len) * 22 + 3 };
    const damage = Math.min(f.cap, f.base + f.per * act.mass);
    world.eachEnemyNear(u.side, knuckles.x, knuckles.y, f.reach + 14, (o) => {
      if (o.buried || act.hit.has(o) || Math.hypot(o.x - knuckles.x, o.y - knuckles.y) > f.reach + o.def.radius) return;
      act.hit.add(o);
      if (!o.def.noKnock) {
        o.kx += (dx / len) * f.knock;
        o.ky += (dy / len) * f.knock * 0.6;
      }
      world.hurt(o, damage * rand(0.9, 1.1), o.x, o.y, 'blast', u);
    });
    if (q >= 1) {
      act.punches++;
      crater(world, act.tx, act.ty, 34, 14);
      for (const p of act.list) p.jolt = 1;
      if (world.sfx) world.sfx('slam', act.cx);
      to('follow');
    }
  } else if (act.phase === 'follow') {
    if (act.t >= 0.24) {
      if (act.punches < f.punches && take()) to('wind');
      else to('home');
    }
  } else {
    const q = smooth(Math.min(1, act.t / 0.35));
    act.cx = act.fx + (u.x - act.fx) * q;
    act.cy = act.fy + (u.y - 30 - act.fy) * q;
    act.tilt *= 1 - Math.min(1, dt * 10);
    if (act.t >= 0.35) endMove(u, 'fist');
  }
}

// ---------------------------------------------------------------- Steel Rain
function startRain(world, u) {
  const r = u.def.magnet.rain;
  const below = [];
  world.eachEnemyNear(u.side, u.x, u.y, r.range, (o) => {
    if (!o.buried && (o.x - u.x) ** 2 + (o.y - u.y) ** 2 <= r.range ** 2) below.push(o);
  });
  if (!below.length) return false;
  below.sort(() => Math.random() - 0.5);
  const list = borrow(u, spare(u, r.most));
  const drops = list.map((p, i) => {
    const o = below[i % below.length];
    const jx = i < below.length ? rand(-3, 3) : rand(-17, 17);
    const jy = i < below.length ? rand(-2, 2) : rand(-9, 9);
    return { mark: o, jx, jy, x: o.x + jx, y: o.y + jy, sky: Math.max(16, o.y - r.height - (i % 4) * 9), at: i * Math.min(0.075, 1.1 / list.length), down: false, tilt: rand(-0.34, 0.34) };
  });
  const cx = below.reduce((n, o) => n + o.x, 0) / below.length;
  u.act = { kind: 'rain', phase: 'rise', t: 0, list, drops, cx, cy: u.y };
  if (world.sfx) world.sfx('magnet', u.x);
  return true;
}

function rainSpot(act, i) {
  const d = act.drops[i];
  if (act.phase === 'rise' || act.phase === 'poise') return { x: d.x + Math.sin(i * 7) * 6, y: d.sky + (act.phase === 'poise' ? Math.sin(act.t * 7 + i) * 1.4 : 0), rot: Math.PI / 2, front: true };
  const q = clamp((act.t - d.at) / 0.2, 0, 1);
  if (!d.down) return { x: d.x, y: d.sky + (d.y - 8 - d.sky) * q * q, rot: Math.PI / 2, front: true, snap: true };
  // stuck in the ground, point first
  return { x: d.x, y: d.y + FEET - 5, rot: Math.PI / 2 + d.tilt, front: false, snap: true };
}

function runRain(world, u, dt) {
  const r = u.def.magnet.rain;
  const act = u.act;
  act.t += dt;
  const follow = () => {
    for (const d of act.drops) {
      if (d.down || !d.mark || d.mark.dead || d.mark.buried) continue;
      d.x += (d.mark.x + d.jx - d.x) * Math.min(1, dt * 7);
      d.y += (d.mark.y + d.jy - d.y) * Math.min(1, dt * 7);
    }
  };
  if (act.phase === 'rise' || act.phase === 'poise') follow();
  if (act.phase === 'rise') {
    if (act.t >= r.rise) {
      act.phase = 'poise';
      act.t = 0;
    }
  } else if (act.phase === 'poise') {
    if (act.t >= r.poise) {
      act.phase = 'fall';
      act.t = 0;
      if (world.sfx) world.sfx('whoosh', act.cx);
    }
  } else if (act.phase === 'fall') {
    let all = true;
    act.drops.forEach((d, i) => {
      if (d.down) return;
      if (act.t < d.at + 0.2) {
        all = false;
        return;
      }
      d.down = true;
      const p = act.list[i];
      if (!p || p.gone) return;
      smashAt(world, u.side, d.x, d.y, r.reach, r.base + r.per * p.mass, 90, u);
      world.crunches.push({ x: d.x, y: d.y + FEET, age: 0, life: 0.34, r: 12 });
      for (let k = 0; k < 4; k++) world.puffs.push({ x: d.x + rand(-5, 5), y: d.y + FEET, vx: rand(-26, 26), vy: rand(-14, -3), age: 0, life: rand(0.35, 0.55), size: rand(1.6, 2.6), dust: true });
      for (let k = 0; k < 3; k++) world.sparks.push({ x: d.x, y: d.y + 4, vx: rand(-90, 90), vy: rand(-110, -20), life: 0.24, max: 0.4 });
      if (world.sfx) world.sfx('smash', d.x);
    });
    if (all) {
      act.phase = 'stuck';
      act.t = 0;
    }
  } else if (act.t >= r.stuck) {
    // and out of the ground they are wrenched, back to him
    for (const p of act.list) {
      if (p.gone || !u.arsenal.includes(p)) continue;
      Object.assign(p, { state: 'fly', t: 0, dur: rand(0.34, 0.5), fx: p.x, fy: p.y, spin: rand(16, 24), job: null, trail: null });
    }
    endMove(u, 'rain');
  }
}

// ---------------------------------------------------------------- Iron Binds
const bindable = (o) => free(o) && !o.def.noKnock && o.def.hp < 900 && !PUPPETS[o.species] && !o.def.magnet && !(o.slamProof > 0);

function boundCandidates(world, u) {
  const b = u.def.magnet.bind;
  const found = [];
  world.eachEnemyNear(u.side, u.x, u.y, b.range, (o) => {
    if ((o.x - u.x) ** 2 + (o.y - u.y) ** 2 <= b.range ** 2 && bindable(o)) found.push(o);
  });
  // the toughest first
  return found.sort((a, c) => c.hp - a.hp);
}

// (it goes on alongside whatever else he is doing: he can hold them and carry on fighting)
function startBinds(world, u) {
  const b = u.def.magnet.bind;
  const room = Math.min(b.most - u.binds.length, Math.floor(held(u).length / b.each));
  const chosen = boundCandidates(world, u).slice(0, Math.max(0, room));
  if (!chosen.length) return false;
  for (const o of chosen) {
    const pieces = held(u).slice(-b.each);
    for (const p of pieces) {
      p.job = 'bind';
      p.guard = false;
      p.shots = 0;
      p.spray = 0;
    }
    const g = grip(world, u, o, 'bind', 'bind');
    u.binds.push({ grip: g, pieces, t: 0, phase: 'wrap', squeezeIn: 0.9, tight: 0 });
  }
  u.cd.bind = rand(...b.cooldown);
  u.gap = u.def.magnet.gap;
  if (world.sfx) world.sfx('magnet', u.x);
  return true;
}

function endBind(world, u, bd, again) {
  for (const p of bd.pieces) {
    if (p.job !== 'bind') continue;
    p.job = null;
    p.fireT = Math.max(p.fireT, rand(0.2, 0.7));
  }
  release(bd.grip, again);
  u.binds = u.binds.filter((q) => q !== bd);
}

function stepBinds(world, u, dt) {
  const b = u.def.magnet.bind;
  for (const bd of [...u.binds]) {
    const g = bd.grip;
    const o = g.victim;
    bd.pieces = bd.pieces.filter((p) => !p.gone && u.arsenal.includes(p));
    if (o.dead || g.done || o.bubble !== g || !bd.pieces.length) {
      endBind(world, u, bd, 1);
      continue;
    }
    bd.t += dt;
    bd.tight = Math.max(0, bd.tight - dt * 4);
    if (bd.phase === 'wrap') {
      o.lift = 5 * Math.min(1, bd.t / b.wrap);
      o.roll = Math.sin(bd.t * 40) * 0.1;
      if (bd.t >= b.wrap) {
        bd.phase = 'hold';
        bd.t = 0;
        if (world.sfx) world.sfx('smash', o.x);
      }
    } else if (bd.phase === 'hold') {
      // hauled high and held there, squeezed again and again
      const want = 30 + Math.sin(u.orbitA * 2 + o.id) * 4;
      o.lift += (want - o.lift) * Math.min(1, dt * 3.4);
      o.roll = Math.sin(u.orbitA * 1.7 + o.id) * 0.2 + Math.sin(bd.t * 34) * 0.16 * bd.tight;
      bd.squeezeIn -= dt;
      if (bd.squeezeIn <= 0) {
        bd.squeezeIn = b.every;
        bd.tight = 1;
        for (const p of bd.pieces) p.jolt = 0.6;
        for (let i = 0; i < 6; i++) world.sparks.push({ x: o.x + rand(-6, 6), y: o.y - o.lift + rand(-6, 6), vx: rand(-90, 90), vy: rand(-80, 50), life: 0.24, max: 0.4 });
        if (world.sfx) world.sfx('clink', o.x);
        hurtHeld(world, g, b.squeeze, u);
      }
      if (bd.t >= b.hold) {
        const at = pickKnot(world, u, b.range, o);
        Object.assign(bd, { phase: 'hurl', t: 0, x0: o.x, y0: o.y, l0: o.lift, x: at ? at.x : o.x + rand(-30, 30), y: at ? at.y : o.y + rand(-16, 16) });
        if (world.sfx) world.sfx('whoosh', o.x);
      }
    } else {
      const q = Math.min(1, bd.t / b.hurl);
      o.x = bd.x0 + (bd.x - bd.x0) * q;
      o.y = bd.y0 + (bd.y - bd.y0) * q;
      o.lift = bd.l0 * (1 - q * q) + Math.sin(q * Math.PI) * 22;
      o.roll = q * TAU * (bd.x >= bd.x0 ? 1 : -1);
      if (q >= 1) {
        smashAt(world, u.side, o.x, o.y, b.radius, b.others, 300, u);
        crater(world, o.x, o.y, b.radius, 12);
        if (world.sfx) world.sfx('slam', o.x);
        hurtHeld(world, g, b.self, u);
        endBind(world, u, bd, 5);
        if (!o.dead) o.cdT = Math.max(o.cdT || 0, 0.8);
      }
    }
  }
}

// the weapons wound round one he has bound
function bindSpot(bd, i) {
  const o = bd.grip.victim;
  const a = (i / bd.pieces.length) * TAU + bd.grip.victim.id;
  const r = 10.5 - 3.5 * bd.tight;
  return { x: o.x + Math.cos(a) * r, y: o.y - (o.lift || 0) - 2 + Math.sin(a) * r * 0.9, rot: a + Math.PI / 2 + (i % 2 ? 0.28 : -0.28), front: true };
}

// ---------------------------------------------------------------- which great stroke next
const heapOf = (u) => held(u).length + floating(u).length * 3;

const MOVES = {
  crush: (world, u, t, ctx) => {
    const k = u.def.magnet.crush;
    const heap = heapOf(u);
    if (ctx.dist > k.range || !heap || !(heap >= k.want || (u.sinceTake > k.patience && ctx.inReach === 0))) return false;
    return startCrush(world, u, t);
  },
  fist: (world, u) => held(u).length >= u.def.magnet.fist.need && startFist(world, u),
  rain: (world, u) => held(u).length >= u.def.magnet.rain.need && countNear(world, u, u.def.magnet.rain.range) >= u.def.magnet.rain.foes && startRain(world, u),
  squad: (world, u) => squadGuns(u).length >= u.def.magnet.squad.need && countNear(world, u, u.def.magnet.squad.range) >= u.def.magnet.squad.foes && startSquad(world, u),
  bind: (world, u) => startBinds(world, u),
  storm: (world, u) => {
    const s = u.def.magnet.storm;
    if (heapOf(u) < s.need || countNear(world, u, s.radius + s.near) < s.foes) return false;
    u.act = { kind: 'storm', t: 0, tick: 0.35, dust: 0 };
    for (const g of floating(u)) g.state = 'storm';
    for (const p of u.arsenal) p.guard = false;
    if (world.sfx) world.sfx('magnet', u.x);
    return true;
  },
  slam: (world, u) => {
    const s = u.def.magnet.slam;
    let best = null;
    let near = s.reach ** 2;
    world.eachEnemyNear(u.side, u.x, u.y, s.reach, (o) => {
      const far = (o.x - u.x) ** 2 + (o.y - u.y) ** 2;
      if (far < near && liftable(o)) {
        near = far;
        best = o;
      }
    });
    if (!best) return false;
    u.act = grip(world, u, best, 'slam', 'slam');
    if (world.sfx) world.sfx('magnet', best.x);
    return true;
  },
};
const MOVE_ORDER = ['slam', 'squad', 'bind', 'fist', 'rain', 'crush', 'storm'];

// whichever ready one he has gone longest without, so that he shows them all off in turn
function nextMove(world, u, t, ctx) {
  if (u.gap > 0) return;
  const ready = MOVE_ORDER.filter((k) => u.cd[k] <= 0).sort((a, b) => (u.used[a] || 0) - (u.used[b] || 0));
  for (const k of ready) {
    if (MOVES[k](world, u, t, ctx)) {
      u.used[k] = ++u.moveCount;
      return;
    }
  }
}

// ---------------------------------------------------------------- the trooper himself
// wrench away every weapon he can reach, and take hold of the robots he likes
function reachOut(world, u) {
  const m = u.def.magnet;
  const arms = [];
  const bots = [];
  const far = Math.max(m.take.reach, m.control.reach);
  world.eachEnemyNear(u.side, u.x, u.y, far, (o) => {
    const d = (o.x - u.x) ** 2 + (o.y - u.y) ** 2;
    if (d <= m.take.reach ** 2 && takeable(o)) arms.push([d, o]);
    else if (d <= m.control.reach ** 2 && puppet(o)) bots.push([d, o]);
  });
  const near = (a, b) => a[0] - b[0];
  const taking = arms.sort(near).slice(0, Math.max(0, Math.min(m.take.most, m.max - u.arsenal.length)));
  const seizing = bots.sort(near).slice(0, Math.max(0, Math.min(m.control.most, m.control.max - u.bots.length)));
  taking.forEach(([, o], i) => disarm(world, u, o, i * 0.045));
  for (const [, o] of seizing) u.bots.push(grip(world, u, o, 'ctrl', 'rise'));
  const got = taking.length + seizing.length;
  if (got) {
    // (having only got the one, he is soon ready to reach again)
    u.takeCd = rand(...m.take.every) * (0.45 + 0.55 * Math.min(1, got / 4));
    u.sinceTake = 0;
    u.pull = m.take.tug + m.take.fly;
    if (world.sfx) world.sfx('magnet', u.x);
  } else u.takeCd = 0.3;
  return arms.length + bots.length;
}

export function stepMagnet(world, u, dt) {
  setUp(u);
  const d = u.def;
  const m = d.magnet;
  const speed = d.speed * u.speedMul;
  u.catchTok = Math.min(m.catch.burst, u.catchTok + m.catch.rate * dt);
  u.guardT = Math.max(0, u.guardT - dt);
  u.pull = Math.max(0, u.pull - dt);
  if (u.threat) u.threat.age += dt;
  u.sinceTake += dt;
  u.takeCd -= dt;
  for (const k of MOVE_ORDER) u.cd[k] -= dt;
  if (!u.act) u.gap -= dt;
  u.throwCd -= dt;
  const t = world.acquire(u, dt);
  const storming = !!u.act && u.act.kind === 'storm';

  // hanging shots go back once they have hung a moment, or when there are plenty of them
  if (u.ammo.length && (u.ammo[0].age > m.catch.hold || u.ammo.length >= 12)) sendBack(world, u);
  if (!storming) {
    let guns = 0;
    for (const p of u.arsenal) if (p.state === 'held' && !p.job && ARMS[p.kind].use === 'gun') guns++;
    const crowd = Math.max(1, guns / m.fire);
    for (const p of u.arsenal) {
      if (p.gone || p.job || p.state === 'tug' || p.state === 'fly') continue;
      if (ARMS[p.kind].use === 'gun') runGun(world, u, p, dt, crowd);
      else runBlade(world, u, p, dt);
    }
  }
  u.arsenal = u.arsenal.filter((p) => !p.gone);

  let inReach = 1;
  if (u.takeCd <= 0 && !storming) inReach = reachOut(world, u);

  // one of the robots goes flying (even with nobody else left, it is thrown to the ground)
  if (u.throwCd <= 0 && !u.act) {
    const ready = floating(u).filter((g) => g.age > m.control.hold || !t).sort((a, b) => (a.flungAt || 0) - (b.flungAt || 0));
    if (ready.length) {
      ready[0].flungAt = world.clock;
      throwBot(world, u, ready[0]);
      u.throwCd = rand(...m.control.cooldown);
    }
  }

  // how high he floats: it takes the more of his power the more he is moving
  const kind = u.act && u.act.kind;
  const rise = kind === 'storm' || kind === 'rain' ? 1.35 : kind ? 0.9 : t && u.arsenal.length + u.bots.length * 2 >= 2 ? 0.55 : 0;
  u.hover += (rise - u.hover) * Math.min(1, dt * 5);

  if (u.act) {
    u.pose = 1;
    const at = kind === 'slam' ? u.act.victim.x : kind === 'fist' ? u.act.tx : kind !== 'storm' ? u.act.cx : t ? t.x : u.x;
    if (Math.abs(at - u.x) > 3) u.facing = at > u.x ? 1 : -1;
    if (kind === 'crush') runCrush(world, u, dt);
    else if (kind === 'slam') runSlam(world, u, dt);
    else if (kind === 'squad') runSquad(world, u, dt);
    else if (kind === 'fist') runFist(world, u, dt);
    else if (kind === 'rain') runRain(world, u, dt);
    else {
      runStorm(world, u, dt);
      // he rides in at them with it
      if (t && Math.hypot(t.x - u.x, t.y - u.y) > 24) {
        const dist = Math.hypot(t.x - u.x, t.y - u.y);
        u.x += ((t.x - u.x) / dist) * speed * 1.15 * dt;
        u.y += ((t.y - u.y) / dist) * speed * 1.15 * dt;
      }
    }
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
  // let an armful arrive before doing anything grand with it
  if (u.pull > 0) return;

  nextMove(world, u, t, { dist, inReach });
}

// ---------------------------------------------------------------- where each weapon goes
// the ring the weapon in place `at` whirls round on in a storm, and how far round it has got
const stormOrbit = (u, at) => ({ x: u.x, y: u.y - 5 - (at % 5) * 5 - lift(u) * 0.4, r: stormRadius(u) * (0.45 + 0.55 * ((at % 4) / 3)), a: u.orbitA * 4 + at * 2.39996 });

// the streaks the whirling weapons leave: the far halves behind him, the near halves in front
function stormTrails(ctx, u, near) {
  const n = Math.min(18, held(u).length);
  for (let i = 0; i < n; i++) {
    const o = stormOrbit(u, i);
    for (let k = 0; k < 4; k++) {
      const to = o.a - k * 0.3;
      const from = to - 0.3;
      if (Math.sin((from + to) / 2) > 0 !== near) continue;
      ctx.beginPath();
      ctx.ellipse(o.x, o.y, o.r, o.r * 0.42, 0, from, to);
      ctx.strokeStyle = `rgba(92, 96, 122, ${0.46 - k * 0.1})`;
      ctx.lineWidth = 2.6 - k * 0.5;
      ctx.stroke();
    }
  }
}

// Which of the weapons in hand make up the block, and which hang about him; then where the block is.
function muster(u, dt) {
  const g = u.def.magnet.block;
  const mine = held(u);
  const storming = !!u.act && u.act.kind === 'storm';
  const fresh = u.threat && u.threat.age < 2.5;
  const wanted = !storming && mine.length >= g.from && (u.guardT > 0 || !!u.target || fresh);
  const count = wanted ? Math.min(g.most, Math.max(g.from, Math.ceil(mine.length * g.share))) : 0;
  const block = [];
  const rest = [];
  for (const p of mine) {
    p.guard = block.length < count;
    (p.guard ? block : rest).push(p);
  }
  if (!count) {
    u.block = null;
    return { block, rest, cols: 0, rows: 0 };
  }
  const cols = count > 9 ? 3 : 2;
  const rows = Math.ceil(count / cols);
  // it goes between him and the trouble
  const from = fresh ? u.threat : u.target || { x: u.x + u.guardDir * 100, y: u.y };
  const dir = Math.abs(from.x - u.x) > 2 ? Math.sign(from.x - u.x) : u.guardDir;
  const gx = u.x + dir * g.reach;
  const gy = u.y - 5 - lift(u) * 0.5 + clamp((from.y - u.y) * 0.45, -g.slide, g.slide);
  if (!u.block) u.block = { x: u.x + dir * 12, y: u.y - 6, hh: 12, n: 0, wear: 0, dir };
  const B = u.block;
  const dx = gx - B.x;
  const dy = gy - B.y;
  const dist = Math.hypot(dx, dy);
  const step = Math.min(dist, g.speed * dt);
  if (dist > 0.1) {
    B.x += (dx / dist) * step;
    B.y += (dy / dist) * step;
  }
  B.dir = dir;
  B.n = count;
  B.hh = rows * 2.2 + 8;
  return { block, rest, cols, rows };
}

function slot(u, p, place) {
  const high = lift(u);
  if (u.act && u.act.kind === 'storm') {
    const o = stormOrbit(u, place.at);
    return { x: o.x + Math.cos(o.a) * o.r, y: o.y + Math.sin(o.a) * o.r * 0.42, rot: o.a + Math.PI / 2, front: Math.sin(o.a) > -0.15, quick: 22, turn: 26 };
  }
  if (p.guard && u.block) {
    // a rough lump of them, jammed together
    const B = u.block;
    const col = place.at % place.cols;
    const row = Math.floor(place.at / place.cols);
    const j = messOf(p);
    return { x: B.x + (col - (place.cols - 1) / 2) * 5.4 * B.dir + j.x * 4, y: B.y + (row - (place.rows - 1) / 2) * 4.2 + j.y * 3, rot: j.turn, front: true, quick: 20, turn: 18, wall: true };
  }
  if (u.guardT > 0 && !u.block) {
    // too few for a block: what there is crosses in front of him
    const q = place.n > 1 ? place.at / (place.n - 1) - 0.5 : 0;
    const j = messOf(p);
    return { x: u.x + u.guardDir * (17 - q * q * 9) + j.x * 2.6, y: u.y - 4 - high * 0.5 + q * 17 + j.y * 2.6, rot: Math.PI / 2 + (place.n > 1 ? (place.at % 2 ? 0.62 : -0.62) : 0.2) + j.x * 0.45, front: true, quick: 20, turn: 18, wall: true };
  }
  // fanned out above and behind him, tier upon tier
  const per = 9;
  const tier = Math.floor(place.at / per);
  const count = Math.min(per, place.n - tier * per);
  const k = place.at % per;
  const a = -Math.PI + (Math.PI * (k + 0.5)) / count + Math.sin(u.orbitA * 0.7 + place.at) * 0.07;
  const R = 25 + tier * 12;
  const bob = Math.sin(u.orbitA * 1.7 + p.wob) * 1.6;
  return { x: u.x + Math.cos(a) * R * 1.15, y: u.y - 9 - high + Math.sin(a) * R * 0.85 + bob, rot: ARMS[p.kind].use === 'blade' ? a + Math.sin(u.orbitA + place.at) * 0.2 : p.aim, front: false, quick: 10, turn: 9 };
}

function stepPieces(world, u, dt) {
  const m = u.def.magnet;
  const crew = muster(u, dt);
  const places = new Map();
  const storming = !!u.act && u.act.kind === 'storm';
  if (storming) held(u).forEach((p, at) => places.set(p, { at, n: 0 }));
  else {
    crew.block.forEach((p, at) => places.set(p, { at, n: crew.block.length, cols: crew.cols, rows: crew.rows }));
    crew.rest.forEach((p, at) => places.set(p, { at, n: crew.rest.length }));
  }
  const pile = u.act && u.act.kind === 'crush' ? new Map(u.act.items.map((it, i) => [it.piece, i])) : null;
  for (const p of u.arsenal) {
    p.kick = Math.max(0, p.kick - dt * 7);
    p.jolt = Math.max(0, (p.jolt || 0) - dt * 6);
    if (p.state === 'tug') {
      // a tug-of-war: it strains toward him, still in their grip, and they are dragged a little after it
      p.t += dt;
      const o = p.owner;
      const q = clamp(p.t / m.take.tug, 0, 1);
      const hand = o && !o.dead ? handOf(o) : { x: p.fx, y: p.fy };
      const at = tip(u);
      const dx = at.x - hand.x;
      const dy = at.y - hand.y;
      const len = Math.hypot(dx, dy) || 1;
      const strain = q * q * 9;
      const shake = Math.sin(Math.max(0, p.t) * 58) * 1.4 * q;
      p.x = hand.x + (dx / len) * strain - (dy / len) * shake;
      p.y = hand.y + (dy / len) * strain + (dx / len) * shake;
      if (q > 0) p.rot = turnTo(p.rot, Math.atan2(dy, dx) + Math.PI, dt * 6);
      p.front = true;
      if (o && !o.dead && !o.buried && !o.def.noKnock) {
        o.x += (dx / len) * 20 * q * dt;
        o.y += (dy / len) * 20 * q * dt;
      }
      if (q >= 1) {
        // ripped free
        p.state = 'fly';
        p.t = 0;
        p.dur = m.take.fly;
        p.fx = p.x;
        p.fy = p.y;
        p.spin = (dx > 0 ? 1 : -1) * rand(20, 28);
        world.snaps.push({ x: p.x, y: p.y, age: 0, life: 0.2, r: 7 });
        for (let k = 0; k < 4; k++) world.sparks.push({ x: p.x, y: p.y, vx: rand(-80, 80), vy: rand(-90, 40), life: 0.24, max: 0.4 });
        if (world.sfx) world.sfx('clink', p.x);
      }
      continue;
    }
    if (p.job === 'crush' && pile && pile.has(p)) {
      const to = pileSpot(u.act, pile.get(p));
      const quick = u.act.phase === 'gather' ? Math.min(1, dt * (8 + u.act.t * 40)) : 1;
      p.x += (to.x - p.x) * quick;
      p.y += (to.y - p.y) * quick;
      p.rot = turnTo(p.rot, to.rot, u.act.phase === 'gather' ? dt * 14 : 1);
      p.front = true;
      p.wall = true;
      continue;
    }
    if (p.job === 'move' && u.act) {
      const i = u.act.list ? u.act.list.indexOf(p) : -1;
      if (i >= 0) {
        const kind = u.act.kind;
        const to = kind === 'squad' ? squadSpot(u.act, i) : kind === 'fist' ? fistSpot(u.act, i) : rainSpot(u.act, i);
        const quick = to.snap || (kind === 'fist' && u.act.phase !== 'form') ? 1 : Math.min(1, dt * (kind === 'fist' ? 14 : 10));
        if (kind === 'rain' && u.act.phase === 'fall' && !u.act.drops[i].down) {
          p.trail = p.trail || [];
          p.trail.push({ x: p.x, y: p.y, rot: p.rot });
          if (p.trail.length > 3) p.trail.shift();
        } else p.trail = null;
        p.x += (to.x - p.x) * quick;
        p.y += (to.y - p.y) * quick;
        // a gun in the ring points at whoever it has picked out
        const rot = kind === 'squad' && p.mark && u.act.phase !== 'out' ? p.aim : to.rot;
        p.rot = turnTo(p.rot, rot, quick >= 1 ? 1 : dt * 16);
        if (kind !== 'squad') p.aim = p.rot;
        p.front = to.front;
        p.wall = true;
        continue;
      }
    }
    if (p.job === 'bind') {
      const bd = u.binds.find((q) => q.pieces.includes(p));
      if (bd) {
        const to = bindSpot(bd, bd.pieces.indexOf(p));
        const quick = bd.phase === 'wrap' ? Math.min(1, dt * 11) : 1;
        p.x += (to.x - p.x) * quick;
        p.y += (to.y - p.y) * quick;
        p.rot = turnTo(p.rot, to.rot, quick >= 1 ? 1 : dt * 14);
        p.front = true;
        p.wall = true;
        continue;
      }
    }
    if (p.job) p.job = null;
    const place = places.get(p);
    if (p.state === 'out') {
      continue;
    }
    // (one still flying in is on its way to the back of the fan)
    const to = slot(u, p, place || { at: crew.rest.length, n: crew.rest.length + 1 });
    p.home = { x: to.x, y: to.y };
    p.front = to.front;
    p.wall = !!to.wall;
    if (p.state === 'fly') {
      p.t += dt;
      const q = Math.min(1, p.t / p.dur);
      const ease = smooth(q);
      p.x = p.fx + (to.x - p.fx) * ease;
      p.y = p.fy + (to.y - p.fy) * ease - Math.sin(q * Math.PI) * 13;
      p.rot += (p.spin || 20) * dt * (1 - q * 0.5);
      p.front = true;
      if (q >= 1) {
        p.state = 'held';
        p.aim = Math.atan2(Math.sin(p.rot), Math.cos(p.rot));
      }
      continue;
    }
    const near = Math.min(1, dt * to.quick);
    p.x += (to.x - p.x) * near;
    p.y += (to.y - p.y) * near;
    // a gun about to go off swings out to point where it is shooting
    // (in the block it keeps its place, turning out only for the moment it fires)
    const aiming = ARMS[p.kind].use === 'gun' && p.mark && !storming && (to.wall ? p.kick > 0.6 || p.spray > 0 : p.fireT < 0.3 || p.kick > 0 || p.shots > 0 || p.spray > 0);
    p.rot = turnTo(p.rot, aiming ? p.aim : to.rot, dt * (aiming ? 22 : to.turn));
    if (aiming) p.front = true;
  }
}

export function stepMagnetFx(world, dt) {
  for (const u of world.units) {
    if (u.slamProof > 0) u.slamProof -= dt;
    if (!u.arsenal || u.dead) continue;
    u.orbitA += dt * 1.7;
    // whatever took him out of the fight (a bubble, say), he can hold no pile and no robot while it has him
    if (u.buried) {
      if (u.act && u.act.kind === 'crush') endCrush(u);
      for (const p of u.arsenal) p.job = null;
      u.act = null;
      u.block = null;
      u.bots = [];
      u.binds = [];
    }
    stepBots(world, u, dt);
    stepBinds(world, u, dt);
    stepPieces(world, u, dt);
    // a stopped shot skids to a halt in the air
    for (const a of u.ammo) {
      a.age += dt;
      a.x += Math.cos(a.way) * a.drift * dt;
      a.y += Math.sin(a.way) * a.drift * dt;
      a.drift *= Math.max(0, 1 - dt * 14);
    }
  }
  // let go of anyone whose holder has fallen, been caught up or let them slip
  for (const g of world.grips) {
    if (g.done) continue;
    const u = g.magnet;
    const let_go = g.kind === 'slam' ? u.act !== g : g.kind === 'bind' ? !u.binds.some((q) => q.grip === g) : !u.bots.includes(g);
    if (u.dead || u.buried || let_go) {
      release(g, 1.2);
      if (u.act === g) u.act = null;
    } else if (g.victim.dead) g.done = true;
  }
  if (world.grips.some((g) => g.done)) world.grips = world.grips.filter((g) => !g.done);

  for (const r of world.returns) stepReturn(world, r, dt);
  if (world.returns.some((r) => r.done)) world.returns = world.returns.filter((r) => !r.done);

  for (const L of world.lying) {
    if (L.done) continue; // (picked up this very moment)
    L.age += dt;
    tumble(L, dt);
    const p = L.piece;
    const u = L.magnet;
    const o = p.owner;
    if (u && !u.dead && !u.buried && u.arsenal && L.age > u.def.magnet.recall && u.arsenal.length < u.def.magnet.max && (u.x - L.x) ** 2 + (u.y - L.y) ** 2 < 330 ** 2) {
      // called back to him
      L.done = true;
      p.lying = null;
      Object.assign(p, { state: 'fly', t: 0, dur: 0.34, fx: L.x, fy: L.y - L.z, x: L.x, y: L.y - L.z, rot: L.rot, spin: rand(18, 26), holder: u, fireT: rand(0.4, 0.9), outCd: rand(0.5, 1.2), shots: 0, spray: 0, trail: null, job: null, guard: false });
      u.arsenal.push(p);
    } else if (L.age > 10) {
      // nobody has come for it
      L.done = true;
      p.gone = true;
    } else if ((!o || o.dead) && (!u || u.dead) && L.age > 1.6) {
      L.done = true;
      p.gone = true;
    }
  }
  if (world.lying.some((L) => L.done)) world.lying = world.lying.filter((L) => !L.done);

  for (const j of world.junk) {
    j.age += dt;
    tumble(j, dt);
  }
  const live = (o) => o.age < o.life;
  for (const o of world.snaps) o.age += dt;
  for (const o of world.crunches) o.age += dt;
  if (!world.junk.every(live)) world.junk = world.junk.filter(live);
  if (!world.snaps.every(live)) world.snaps = world.snaps.filter(live);
  if (!world.crunches.every(live)) world.crunches = world.crunches.filter(live);
}

// falling, bouncing once and coming to rest
function tumble(j, dt) {
  if (j.z <= 0 && j.vz === 0) return;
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

const LAYER = { soldier: ['soldier', 'rifle'], sniper: ['sniper', 'rifle'], flamethrower: ['flamethrower', 'gun'], archer: ['archer', 'bow'], arrow: ['archer', 'arrow'], ninja: ['ninja', 'katana'], cowboy: ['cowboy', 'pistol'], grenadier: ['grenadier', 'bomb'], bomb: ['grenadier', 'bomb'], roman: ['roman', 'spear'], knight: ['knight', 'lance'] };

// one weapon or shot, centred on the origin
export function drawPiece(g, sprites, kind) {
  const w = LAYER[kind];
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
  if (kind === 'cube') {
    // a robot, crumpled: folded plates, a bent strut and its one eye poking out
    const face = (pts, fill) => {
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      solid(g, fill, 0.9);
    };
    face([[-7, -4], [-2, -7.5], [6, -5.5], [7.5, 2], [3, 7], [-5, 6], [-7.5, 1]], '#8c80ad');
    face([[-7, -4], [-2, -7.5], [1, -1.5], [-4, 1]], '#b9add2');
    face([[1, -1.5], [6, -5.5], [7.5, 2], [2.5, 3]], '#746796');
    face([[-4, 1], [1, -1.5], [2.5, 3], [3, 7], [-5, 6]], '#5f7a74');
    g.beginPath();
    g.arc(3.6, -0.4, 2.2, 0, TAU);
    solid(g, '#2fe0b4', 0.9);
    g.beginPath();
    g.moveTo(-3, -6.6);
    g.lineTo(-5.5, -10.5);
    g.lineTo(-2.5, -11);
    g.strokeStyle = OUT;
    g.lineWidth = 1;
    g.stroke();
    return;
  }
  g.beginPath();
  if (kind === 'star') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const r = i % 2 ? 1.1 : 3.4;
      if (i) g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else g.moveTo(r, 0);
    }
    g.closePath();
    solid(g, '#cfd6e2', 0.7);
  } else {
    // a rocket
    g.roundRect(-5, -2, 8, 4, 1);
    solid(g, '#9aa3b5');
    g.beginPath();
    g.moveTo(3, -2.2);
    g.quadraticCurveTo(7.4, 0, 3, 2.2);
    g.closePath();
    solid(g, '#e0453c');
  }
}

// (upright: a gun pointing left is turned over so that it isn't upside down)
function piece(ctx, sprites, kind, x, y, rot, size, upright = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(size, upright && Math.cos(rot) < 0 ? -size : size);
  drawPiece(ctx, sprites, kind);
  ctx.restore();
}

function wielded(ctx, sprites, p, size) {
  const kick = p.kick * 2.6;
  const jolt = (p.jolt || 0) * Math.sin(p.jolt * 17) * 1.8;
  if (p.trail) {
    for (let i = 0; i < p.trail.length - 1; i++) {
      const s = p.trail[i];
      ctx.globalAlpha = 0.14 + 0.1 * i;
      piece(ctx, sprites, p.kind, s.x, s.y, s.rot, size, false);
    }
    ctx.globalAlpha = 1;
  }
  piece(ctx, sprites, p.kind, p.x - Math.cos(p.rot) * kick + jolt, p.y - Math.sin(p.rot) * kick, p.rot, size, p.state !== 'out' && p.state !== 'fly' && p.job !== 'crush');
}

function shadow(ctx, x, y, rx, a) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, rx * 0.36, 0, 0, TAU);
  ctx.fillStyle = `rgba(30, 32, 46, ${a})`;
  ctx.fill();
}

// what is behind him or on the ground
export function drawMagnetGround(ctx, sprites, world) {
  ctx.save();
  ctx.lineCap = 'round';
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
  // the shadows of those he has in the air
  for (const g of world.grips) {
    const o = g.victim;
    if (o.bubble === g && g.state !== 'crush') shadow(ctx, o.x, o.y + FEET, 8, 0.2);
  }
  for (const j of world.junk) {
    ctx.globalAlpha = Math.min(1, (j.life - j.age) / 0.45);
    piece(ctx, sprites, j.kind, j.x, j.y - j.z, j.rot, 0.75, false);
  }
  ctx.globalAlpha = 1;
  for (const L of world.lying) {
    ctx.globalAlpha = Math.min(1, (10 - L.age) / 0.8);
    piece(ctx, sprites, L.piece.kind, L.x, L.y - L.z, L.rot, 0.85, false);
  }
  ctx.globalAlpha = 1;
  for (const u of world.units) {
    if (!u.arsenal || u.buried || u.dead) continue;
    const act = u.act;
    if (act && act.kind === 'crush') {
      // darker and sharper the nearer the pile is to coming down
      const near = 1 - clamp(act.cz / 60, 0, 1);
      const rx = (act.hw || act.half) * (0.75 + 0.35 * near);
      for (const side of act.shape === 'clap' ? [-1, 1] : [0]) shadow(ctx, act.cx + side * act.gap, act.cy + FEET, rx, 0.14 + 0.2 * near);
    }
    if (act && act.kind === 'fist') shadow(ctx, act.cx - act.dir * 6, act.cy + FEET + 26, 34, 0.2);
    if (act && act.kind === 'rain' && (act.phase === 'poise' || act.phase === 'fall')) {
      // where each is coming down, darker as it comes
      act.drops.forEach((d) => {
        if (d.down) return;
        const q = act.phase === 'fall' ? clamp((act.t - d.at) / 0.2, 0, 1) : 0;
        shadow(ctx, d.x, d.y + FEET, 4 + 4 * q, 0.14 + 0.2 * q);
      });
    }
    if (act && act.kind === 'storm') {
      // the dust it scours round him
      const r = stormRadius(u);
      for (let i = 0; i < 3; i++) {
        const a = u.orbitA * 3.4 + (i / 3) * TAU;
        ctx.beginPath();
        ctx.ellipse(u.x, u.y + FEET, r, r * 0.42, 0, a, a + 1.15);
        ctx.strokeStyle = 'rgba(112, 108, 124, 0.38)';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      stormTrails(ctx, u, false);
    }
    for (const p of u.arsenal) if (!p.front) wielded(ctx, sprites, p, p.job === 'move' ? 1.2 : 0.82);
  }
  ctx.restore();
}

// Steel Rain: a star winks at the point of each as they hang, and each draws a long streak behind it as it drops
function rainShine(ctx, u, act) {
  act.list.forEach((p, i) => {
    const d = act.drops[i];
    if (!d || p.gone) return;
    if (act.phase === 'poise') {
      // one wink apiece, one after another
      const q = clamp((act.t - (i % 9) * 0.055) / 0.3, 0, 1);
      const r = Math.sin(q * Math.PI) * 5;
      if (r <= 0.4) return;
      const x = p.x;
      const y = p.y + 10;
      ctx.beginPath();
      ctx.moveTo(x - r, y);
      ctx.quadraticCurveTo(x, y, x, y - r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.quadraticCurveTo(x, y, x, y + r);
      ctx.quadraticCurveTo(x, y, x - r, y);
      ctx.fillStyle = '#ffd84a';
      ctx.fill();
      ctx.strokeStyle = 'rgba(160, 112, 20, 0.9)';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    } else if (act.phase === 'fall' && !d.down && act.t > d.at) {
      ctx.beginPath();
      for (const [off, from, to] of [[-3.2, 12, 40], [0, 15, 54], [3.2, 12, 36]]) {
        ctx.moveTo(p.x + off, p.y - from);
        ctx.lineTo(p.x + off, p.y - to);
      }
      ctx.strokeStyle = 'rgba(78, 86, 116, 0.55)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
  });
}

// the pull between his magnet and what he is drawing: fine lines of force bowing out from its two tips
function lines(ctx, from, x, y, clock, strength) {
  const dx = x - from.x;
  const dy = y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  ctx.setLineDash([7, 5]);
  ctx.lineDashOffset = clock * 52;
  for (const side of [1, -1]) {
    const bow = side * Math.min(11, len * 0.17);
    ctx.beginPath();
    ctx.moveTo(from.x, from.y + side * 2.6);
    ctx.quadraticCurveTo(from.x + dx / 2 - (dy / len) * bow, from.y + dy / 2 + (dx / len) * bow, x, y);
    ctx.strokeStyle = `rgba(96, 118, 190, ${0.55 * strength})`;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

export function drawMagnetAir(ctx, sprites, world) {
  const clock = world.clock;
  ctx.save();
  ctx.lineCap = 'round';
  for (const u of world.units) {
    if (!u.arsenal || u.buried || u.dead || u.slip > 0) continue;
    const at = tip(u);
    const act = u.act;
    let pulls = 0;
    for (const p of u.arsenal) {
      // (with an armful on the way there is no need for a line to every one)
      if ((p.state === 'tug' && p.t > 0) || p.state === 'fly') {
        if (pulls++ < 12) lines(ctx, at, p.x, p.y, clock, p.state === 'tug' ? 1 : 1 - p.t / p.dur);
      }
    }
    for (const g of u.bots) {
      if (g.state === 'rise' || g.state === 'float') lines(ctx, at, g.victim.x, g.victim.y - (g.victim.lift || 0), clock, g.state === 'rise' ? 1 : 0.6);
    }
    if (act && act.kind === 'slam') lines(ctx, at, act.victim.x, act.victim.y - (act.victim.lift || 0), clock, 1);
    if (act && act.kind === 'crush') lines(ctx, at, act.cx, act.cy + FEET - act.half - act.cz, clock, 0.9);
    if (act && act.kind === 'storm') stormTrails(ctx, u, true);
    if (act && act.kind === 'fist' && act.phase === 'punch') {
      // the rush of it
      const way = Math.atan2(act.ey - act.fy, act.ex - act.fx);
      ctx.strokeStyle = 'rgba(86, 90, 110, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (const [off, back, len] of [[-20, 58, 26], [-8, 70, 34], [6, 64, 30], [18, 54, 22]]) {
        const sx = act.cx - Math.cos(way) * back - Math.sin(way) * off;
        const sy = act.cy - Math.sin(way) * back + Math.cos(way) * off;
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - Math.cos(way) * len, sy - Math.sin(way) * len);
      }
      ctx.stroke();
    }
    for (const bd of u.binds) {
      const o = bd.grip.victim;
      lines(ctx, at, o.x, o.y - (o.lift || 0), clock, 0.75);
    }
    if (act && act.kind === 'fist') lines(ctx, at, act.cx - act.dir * 40, act.cy, clock, 0.8);
    if (act && act.kind === 'rain') rainShine(ctx, u, act);
    for (const p of u.arsenal) if (p.front) wielded(ctx, sprites, p, p.job === 'move' && act && (act.kind === 'fist' || act.kind === 'rain') ? 1.2 : p.job === 'bind' ? 0.9 : p.job ? 1 : p.wall ? 0.98 : 0.82);
    for (const a of u.ammo) piece(ctx, sprites, a.kind, a.x, a.y, a.rot, 0.95, false);
  }
  for (const r of world.returns) {
    if (r.wait <= 0 && r.kind !== 'bomb' && r.kind !== 'star') {
      ctx.beginPath();
      ctx.moveTo(r.x - Math.cos(r.rot) * 11, r.y - Math.sin(r.rot) * 11);
      ctx.lineTo(r.x - Math.cos(r.rot) * 3, r.y - Math.sin(r.rot) * 3);
      ctx.strokeStyle = 'rgba(90, 94, 112, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    piece(ctx, sprites, r.kind, r.x, r.y, r.rot, 0.95, false);
  }
  for (const s of world.snaps) {
    const q = s.age / s.life;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.5;
      ctx.moveTo(s.x + Math.cos(a) * s.r * (0.4 + q * 0.7), s.y + Math.sin(a) * s.r * (0.4 + q * 0.7));
      ctx.lineTo(s.x + Math.cos(a) * s.r * (0.75 + q * 0.9), s.y + Math.sin(a) * s.r * (0.75 + q * 0.9));
    }
    ctx.strokeStyle = `rgba(52, 54, 70, ${0.85 * (1 - q)})`;
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }
  ctx.restore();
}
