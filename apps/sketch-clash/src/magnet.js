// The Magnet Trooper, master of metal. He only ever uses what is really there: every weapon he wields was wrenched out
// of somebody's hands, and its owner goes without until they get that very one back.
//  - He tears weapons away after a short tug-of-war.
//  - Their guns hang in the air about him, turn round and shoot (at their own owners first). Swords fly off by
//    themselves, slash and come back.
//  - Bullets, arrows, stars, bombs and rockets stop dead in mid-air, hang there, then turn and fly back.
//  - Under fire, the weapons weave themselves into a wall. The more there are, the more of each blow it takes.
//  - He crushes them all into a ball, as big as the pile he has, throws it, then pulls the pieces back to him.
//  - With enough of them he rises up and whirls them round himself in a storm.
//  - Metal enemies he picks up bodily and slams down on their friends.
//  - With nothing else to hand, he throws his own magnet, which comes back to him.
// Fire, magic and poison go straight past the metal.
import { TAU, FEET, K } from './config.js?v=288';
import { drawLayer } from './sprites.js?v=288';
import { drawGatlingBarrels } from './art_units.js?v=288';
import { interrupt } from './bubble.js?v=288';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (q) => q * q * (3 - 2 * q);
const turnTo = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * Math.min(1, k);

// what can be taken: how much metal is in it, what he does with it, and how far its muzzle is from its middle
const ARMS = {
  soldier: { mass: 3, use: 'gun', long: 8, cool: 1.15, range: 220, damage: 21 },
  sniper: { mass: 3.5, use: 'gun', long: 10, cool: 2.9, range: 240, damage: 62 },
  cowboy: { mass: 2, use: 'gun', long: 5.5, cool: 1.8, range: 190, damage: 36 },
  trooper: { mass: 3, use: 'gun', long: 8, cool: 0.8, range: 210, damage: 13 },
  gatlingtrooper: { mass: 5, use: 'gun', long: 11, cool: 1.9, range: 220, damage: 6, burst: 7 },
  jettrooper: { mass: 3.5, use: 'gun', long: 9, cool: 3, range: 230, damage: 54 },
  flamethrower: { mass: 3.5, use: 'gun', long: 11, cool: 2.4, range: 88, damage: 30 },
  archer: { mass: 2.5, use: 'gun', long: 5, cool: 1.5, range: 220, damage: 29 },
  grenadier: { mass: 2.5, use: 'gun', long: 3, cool: 1.1, range: 200, damage: 52 },
  ninja: { mass: 2.5, use: 'blade', long: 9 },
  roman: { mass: 2.5, use: 'blade', long: 10 },
  knight: { mass: 3, use: 'blade', long: 12 },
};
// what he can catch in the air, and how much of his catching each one uses up
const COST = { bullet: 1, slug: 3, arrow: 1, star: 0.5, bomb: 2, rocket: 3 };
const AMMO_MASS = { bullet: 0.35, slug: 0.8, arrow: 0.7, star: 0.35, bomb: 2.5, rocket: 3 };
const SOAKS_NOT = { burn: 1, poison: 1, zap: 1, drown: 1, magic: 1, fuse: 1 };

export function resetMagnetFx(world) {
  world.magnets = []; // those who can catch things this frame
  world.lumps = []; // balls of weapons in the air
  world.lying = []; // taken weapons lying on the ground
  world.returns = []; // caught shots on their way back
  world.grips = []; // metal enemies held aloft
  world.junk = []; // spent shot dropping to the ground
  world.snaps = []; // little ticks where something was caught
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
    arsenal: [], ammo: [], act: null, hover: 0, orbitA: Math.random() * TAU,
    takeCd: m.take.first, ballCd: 2.2, stormCd: m.storm.first, slamCd: m.slam.first, tossCd: 0.6,
    sinceTake: 0, guardT: 0, guardDir: u.facing || 1, pull: 0, catchTok: m.catch.burst,
  });
}

const lift = (u) => (u.hover || 0) * 11;
const tip = (u) => ({ x: u.x + u.facing * 11.5, y: u.y + 2.5 - lift(u) });
const held = (u) => u.arsenal.filter((p) => p.state === 'held');
const weight = (list) => list.reduce((n, p) => n + p.mass, 0);

// ---------------------------------------------------------------- taking weapons
const free = (o) => !o.dead && !o.buried && !o.leap && !(o.slip > 0) && !(o.rise !== undefined && o.rise < 1) && !(o.perch && o.perch.state !== 'walk');
const takeable = (o) => ARMS[o.species] !== undefined && free(o) && !o.taken && !(o.disarmProof > 0);

function handOf(o) {
  const p = o.def.pivot;
  return { x: o.x + o.facing * (p ? p.x + 3 : 6), y: o.y + (p ? p.y : 3) - (o.alt || 0) * (o.def.fly ? o.def.fly.height : 0) };
}

function disarm(world, u, o) {
  const m = u.def.magnet;
  const at = handOf(o);
  const piece = { kind: o.species, mass: ARMS[o.species].mass, owner: o, holder: u, state: 'tug', t: 0, x: at.x, y: at.y, fx: at.x, fy: at.y, rot: o.facing > 0 ? 0 : Math.PI, from: 0, aim: 0, fireT: rand(0.35, 0.8), outCd: rand(0.4, 1), kick: 0, shots: 0, front: true, wob: rand(0, TAU) };
  piece.from = piece.rot;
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
  if (!p || p.gone || (p.holder && p.holder.dead && !p.lying && p.state !== 'flung')) {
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
  const L = { piece, magnet, x, y, z, vx, vy, vz, rot: piece.rot, spin: rand(-13, 13), age: 0 };
  piece.lying = L;
  world.lying.push(L);
}

// ---------------------------------------------------------------- catching shots out of the air
function catcher(world, side, x, y, cost) {
  for (const u of world.magnets) {
    if (u.side === side || u.dead || !u.arsenal || u.catchTok < cost || u.ammo.length >= u.def.magnet.catch.most) continue;
    const r = u.def.magnet.catch.reach;
    if ((u.x - x) ** 2 + (u.y - 3 - lift(u) * 0.5 - y) ** 2 <= r * r) return u;
  }
  return null;
}

function hang(world, u, kind, x, y, from, shot) {
  u.catchTok -= COST[kind];
  const way = Math.atan2(y - from.y, x - from.x);
  u.ammo.push({ kind, mass: AMMO_MASS[kind], x, y, rot: way, way, drift: 26, age: 0, damage: shot.damage, radius: shot.radius, owner: shot.owner });
  u.guardT = 0.8;
  if (Math.abs(from.x - u.x) > 2) u.guardDir = from.x > u.x ? 1 : -1;
  world.snaps.push({ x, y, age: 0, life: 0.16, r: 4.5 });
  if (world.sfx) world.sfx('clink', x);
}

// a shot of another side at (x, y), come from `from`: does a magnet stop it there? shot: { damage, radius, owner }
export function magnetCatch(world, side, kind, x, y, from, shot) {
  if (!world.magnets.length) return false;
  const u = catcher(world, side, x, y, COST[kind]);
  if (!u) return false;
  hang(world, u, kind, x, y, from, shot);
  return true;
}

// a sniper's round passing close by is stopped on its line: returns who, and how far along
export function magnetRay(world, side, ox, oy, ang, range) {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  let found = null;
  for (const u of world.magnets) {
    if (u.side === side || !u.arsenal || u.catchTok < COST.slug) continue;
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

export function magnetTakeRound(world, drawn, ox, oy, ang, shot) {
  hang(world, drawn.u, 'slug', ox + Math.cos(ang) * drawn.at, oy + Math.sin(ang) * drawn.at, { x: ox, y: oy }, shot);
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
    if (r.wait <= 0 && world.sfx && Math.random() < 0.5) world.sfx('shot', r.x);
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

// ---------------------------------------------------------------- their own guns, turned on them
function pickMark(world, u, p, range) {
  const o = p.owner;
  // its owner first
  if (o && !o.dead && !o.buried && o.side !== u.side && (o.x - u.x) ** 2 + (o.y - u.y) ** 2 <= range * range) return o;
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
  const bullet = (spread) => {
    const w = way + rand(-spread, spread);
    world.bullets.push({ x: m.x, y: m.y, vx: Math.cos(w) * 330, vy: Math.sin(w) * 330, side: u.side, owner: u, damage: a.damage, dist: 0, dead: false, tracer: false });
  };
  p.kick = 1;
  if (p.kind === 'sniper') {
    const shot = world.hitscan(u.side, m.x, m.y, way + rand(-0.02, 0.02), a.range * 1.3, a.damage, 2, u);
    world.streaks.push({ x0: m.x, y0: m.y, ang: way, dist: 0, total: shot.len, hits: shot.hits, owner: u, trail: 0, age: 0 });
    if (shot.drawn) magnetTakeRound(world, shot.drawn, m.x, m.y, way, { damage: a.damage, owner: u });
    world.muzzleFx(m, way);
    if (world.sfx) world.sfx('snipe', m.x);
  } else if (p.kind === 'archer') {
    const far = Math.hypot(mark.x - m.x, mark.y - m.y);
    world.arrows.push({ x0: m.x, y0: m.y, x1: mark.x + rand(-5, 5), y1: mark.y + rand(-5, 5), age: 0, dur: 0.06 + far / 330, h: far * 0.1, side: u.side, owner: u, damage: a.damage });
    if (world.sfx) world.sfx('bow', m.x);
  } else if (p.kind === 'jettrooper') {
    world.returns.push({ kind: 'rocket', x: m.x, y: m.y, rot: way, to: { x: mark.x, y: mark.y }, target: null, speed: 270, wait: 0, age: 0, damage: a.damage, radius: 22, side: u.side, owner: u });
    world.muzzleFx(m, way);
    if (world.sfx) world.sfx('snipe', m.x);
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
    bullet(0.05);
    world.muzzleFx(m, way);
    if (world.sfx) world.sfx('shot', m.x);
  }
}

function runGun(world, u, p, dt) {
  const a = ARMS[p.kind];
  p.fireT -= dt;
  const mark = pickMark(world, u, p, a.range);
  p.mark = mark;
  if (mark) p.aim = turnTo(p.aim, Math.atan2(mark.y - p.y, mark.x - p.x), dt * 12);
  else p.aim = turnTo(p.aim, u.facing > 0 ? 0 : Math.PI, dt * 5);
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
      const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - way), Math.cos(Math.atan2(dy, dx) - way)));
      if (off > 0.38 + (o.def.radius / dist) * 0.9) return;
      o.burn = 1.4;
      o.burnSrc = u;
      world.hurt(o, a.damage * dt, o.x, o.y, 'burn', u);
    });
  }
  if (p.fireT <= 0 && mark && !(p.shots > 0) && Math.abs(Math.atan2(Math.sin(Math.atan2(mark.y - p.y, mark.x - p.x) - way), Math.cos(Math.atan2(mark.y - p.y, mark.x - p.x) - way))) < 0.25) {
    shoot(world, u, p, mark);
    p.fireT = a.cool * rand(0.9, 1.15);
  }
}

// ---------------------------------------------------------------- swords that fly by themselves
function runBlade(world, u, p, dt) {
  const b = u.def.magnet.blades;
  if (p.state === 'held') {
    p.outCd -= dt;
    if (p.outCd > 0 || u.act) return;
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
  const home = slot(u, u.arsenal.indexOf(p), p);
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
  p.rot += dt * 24;
  p.front = true;
  p.trail = p.trail || [];
  p.trail.push({ x: p.x, y: p.y, rot: p.rot });
  if (p.trail.length > 4) p.trail.shift();
  world.eachEnemyNear(u.side, p.x, p.y, 16, (o) => {
    if (o.buried || p.cut.has(o) || (o.x - p.x) ** 2 + (o.y - 2 - p.y) ** 2 > (o.def.radius + 8) ** 2) return;
    p.cut.add(o);
    world.hurt(o, b.damage * rand(0.9, 1.1), o.x, o.y, undefined, u);
    if (world.sfx) world.sfx('bite', o.x);
  });
  if (!p.back && (dist <= step || p.t > 0.8)) p.back = true;
  if (p.back && (dist < 7 || p.t > 1.8)) {
    p.state = 'held';
    p.trail = null;
    p.outCd = rand(...b.cooldown);
  }
}

// ---------------------------------------------------------------- the wall of weapons
// how much of a blow gets through. The wall is only what he holds: one gun is not much of one
export function magnetSoak(world, u, dmg, x, kind, src) {
  if (!u.arsenal || SOAKS_NOT[kind]) return dmg;
  const wall = held(u);
  if (!wall.length) return dmg;
  const g = u.def.magnet.guard;
  u.guardT = 0.8;
  const from = src ? src.x : x;
  if (Math.abs(from - u.x) > 2) u.guardDir = from > u.x ? 1 : -1;
  const share = Math.min(g.most, (weight(wall) / 3) * g.per);
  // the weapons jump where they are struck, and a heavy blow knocks one clean out of the wall
  for (const p of wall) p.jolt = 1;
  for (let i = 0; i < 3; i++) world.sparks.push({ x: u.x + u.guardDir * 19, y: u.y - 4 + rand(-9, 9), vx: u.guardDir * rand(30, 110), vy: rand(-70, 40), life: 0.28, max: 0.4 });
  if (dmg >= g.knock && wall.length > 1) {
    const p = wall[Math.floor(Math.random() * wall.length)];
    u.arsenal.splice(u.arsenal.indexOf(p), 1);
    drop(world, p, u, p.x, u.y + FEET + rand(-4, 5), Math.max(3, u.y + FEET - p.y), u.guardDir * rand(30, 80), rand(-18, 18), rand(60, 130));
  }
  return dmg * (1 - share);
}

// when he falls, everything he held falls with him, for its owners to run and fetch
export function scatterScrap(world, u) {
  if (!u.arsenal) return;
  for (const p of u.arsenal) drop(world, p, null, p.x, u.y + FEET + rand(-12, 12), Math.max(2, u.y + FEET - p.y), rand(-70, 70), rand(-26, 26), rand(30, 110));
  for (const a of u.ammo) world.junk.push({ kind: a.kind, x: a.x, y: u.y + FEET + rand(-8, 8), z: Math.max(2, u.y + FEET - a.y), vx: rand(-30, 30), vy: rand(-10, 10), vz: rand(0, 40), rot: a.rot, spin: rand(-9, 9), age: 0, life: rand(0.9, 1.4) });
  u.arsenal = [];
  u.ammo = [];
  u.act = null;
  u.hover = 0;
}

// ---------------------------------------------------------------- the ball
const clumpRadius = (n) => 2 + 2.8 * Math.sqrt(n);
// how the pieces pack together, out from the middle, lying every which way
const packed = (i, spin) => {
  const a = i * 2.39996 + spin;
  const r = i ? 2.75 * Math.sqrt(i) : 0;
  return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.9, rot: i * 1.9 + spin * 1.4 };
};
const ballCentre = (u, back, n) => ({ x: u.x + u.facing * (5 - back * 9), y: u.y - 24 - clumpRadius(n) - back * 3 - lift(u) });

// the enemy within reach with the most others packed round them
function pickKnot(world, u, reach, skip) {
  const near = [];
  world.eachEnemyNear(u.side, u.x, u.y, reach, (o) => {
    if (o !== skip && !o.buried && (o.x - u.x) ** 2 + (o.y - u.y) ** 2 <= reach * reach) near.push(o);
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

// what would go into it
const ballLoad = (u) => [...u.arsenal.filter((p) => p.state === 'held'), ...u.ammo];

function throwBall(world, u) {
  const m = u.def.magnet.ball;
  const act = u.act;
  const load = ballLoad(u);
  if (!load.length) return;
  const at = pickKnot(world, u, m.range * 1.12);
  const tx = at ? at.x : act.x;
  const ty = at ? at.y : act.y;
  const c = ballCentre(u, 0, load.length);
  const dist = Math.hypot(tx - u.x, ty - u.y);
  const parts = load.map((p, i) => {
    const to = packed(i, act.spin);
    return { piece: ARMS[p.kind] ? p : null, kind: p.kind, ox: to.x, oy: to.y, rot: to.rot };
  });
  const bombs = load.filter((p) => p.kind === 'bomb' || p.kind === 'rocket').length;
  world.lumps.push({ parts, mass: weight(load), bombs, x0: c.x, y0: u.y, z0: u.y - c.y, x1: tx, y1: ty, x: c.x, y: u.y, z: u.y - c.y, age: 0, dur: 0.24 + dist / m.speed, peak: 8 + dist * 0.1, turn: 0, side: u.side, owner: u });
  for (const p of u.arsenal) if (p.state === 'held') p.state = 'flung';
  u.arsenal = u.arsenal.filter((p) => p.state !== 'flung');
  u.ammo = [];
  u.recoil = 1;
  u.ballCd = rand(...m.cooldown);
  if (world.sfx) world.sfx('whoosh', u.x);
}

function crater(world, x, y, r, n) {
  world.crunches.push({ x, y: y + FEET, age: 0, life: 0.42, r });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    world.puffs.push({ x: x + Math.cos(a) * r * 0.3, y: y + FEET + Math.sin(a) * r * 0.13, vx: Math.cos(a) * r * 1.5, vy: Math.sin(a) * r * 0.6 - 3, age: 0, life: rand(0.5, 0.75), size: rand(2.2, 3.6), dust: true });
  }
}

// damage and a shove to every enemy within `reach` of (x, y)
function smashAt(world, side, x, y, reach, damage, knock, src, skip) {
  world.eachEnemyNear(side, x, y, reach + 16, (o) => {
    const dx = o.x - x;
    const dy = o.y - y;
    const dist = Math.hypot(dx, dy) || 1;
    const far = reach + o.def.radius;
    if (o === skip || o.buried || dist > far) return;
    const share = 1 - 0.4 * (dist / far);
    if (!o.def.noKnock) {
      o.kx += (dx / dist) * knock * share;
      o.ky += (dy / dist) * knock * share;
    }
    world.hurt(o, damage * share * rand(0.92, 1.08), o.x, o.y, 'blast', src);
  });
  world.hitProps(x, y, reach, damage);
}

function land(world, k) {
  const m = k.owner.def.magnet.ball;
  const damage = Math.min(m.cap, m.base + m.per * k.mass);
  const reach = clamp(m.radius[0] + k.mass * 1.1, m.radius[0], m.radius[1]);
  const x = k.x1;
  const y = k.y1;
  smashAt(world, k.side, x, y, reach, damage, m.knock * Math.min(1, 0.35 + k.mass / 20), k.owner);
  // a bomb or a rocket crushed in with the rest goes off with it
  if (k.bombs) world.blasts.push({ x, y, age: 0, life: 4.4, r: reach * 0.7, seed: Math.random() });
  // and it all bursts apart
  const magnet = k.owner.dead ? null : k.owner;
  for (const part of k.parts) {
    const a = Math.atan2(part.oy, part.ox) + rand(-0.6, 0.6);
    const sp = rand(40, 90) + reach;
    const fly = { x: x + part.ox, y: y + FEET + part.oy * 0.3, z: 3, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.4, vz: rand(70, 170) };
    if (part.piece) {
      part.piece.rot = part.rot;
      drop(world, part.piece, magnet, fly.x, fly.y, fly.z, fly.vx, fly.vy, fly.vz);
    } else world.junk.push({ kind: part.kind, ...fly, rot: part.rot, spin: rand(-14, 14), age: 0, life: rand(0.8, 1.4) });
  }
  crater(world, x, y, reach, 12);
  if (world.sfx) world.sfx('smash', x);
}

// ---------------------------------------------------------------- picking up the metal ones
const liftable = (o) => !!o.def.robot && !o.def.magnet && !o.def.noKnock && o.def.hp < 900 && free(o) && !(o.slamProof > 0);

function release(g) {
  const o = g.victim;
  if (o.bubble !== g) return;
  o.bubble = null;
  o.buried = false;
  o.lift = 0;
}

function grab(world, u, o) {
  const act = { kind: 'slam', t: 0, victim: o, magnet: u, x0: o.x, y0: o.y, x: o.x, y: o.y };
  interrupt(o);
  // (held up like this he is out of everyone's reach, and drawn up in the air, the same as one in a bubble)
  o.buried = true;
  o.bubble = act;
  o.lift = 0;
  o.kx = o.ky = o.hit = o.flash = 0;
  for (const other of world.units) {
    if (other.target === o) other.target = null;
    if (other.marchTarget === o) other.marchTarget = null;
  }
  u.act = act;
  world.grips.push(act);
  if (world.sfx) world.sfx('magnet', o.x);
}

function runSlam(world, u, dt) {
  const s = u.def.magnet.slam;
  const act = u.act;
  const o = act.victim;
  act.t += dt;
  if (o.dead || o.bubble !== act) {
    u.act = null;
    return;
  }
  if (Math.abs(o.x - u.x) > 3) u.facing = o.x > u.x ? 1 : -1;
  if (act.t < s.lift) {
    o.lift = s.height * smooth(act.t / s.lift);
    o.x = act.x0 + Math.sin(act.t * 22) * 1.2 * (1 - act.t / s.lift);
  } else if (act.t < s.lift + s.carry) {
    if (!act.aimed) {
      act.aimed = true;
      const at = pickKnot(world, u, s.reach + 20, o);
      if (at) {
        act.x = at.x;
        act.y = at.y;
      }
      act.x0 = o.x;
      act.y0 = o.y;
    }
    const q = smooth((act.t - s.lift) / s.carry);
    o.x = act.x0 + (act.x - act.x0) * q;
    o.y = act.y0 + (act.y - act.y0) * q;
    o.lift = s.height + Math.sin(q * Math.PI) * 12;
  } else if (act.t < s.lift + s.carry + s.drop) {
    const q = (act.t - s.lift - s.carry) / s.drop;
    o.lift = s.height * (1 - q * q);
  } else {
    release(act);
    u.act = null;
    u.recoil = 1;
    o.slamProof = 6;
    o.cdT = Math.max(o.cdT || 0, 0.8);
    smashAt(world, u.side, o.x, o.y, s.radius, s.others, 300, u, o);
    crater(world, o.x, o.y, s.radius, 12);
    world.hurt(o, s.self, o.x, o.y, 'blast', u);
    if (world.sfx) world.sfx('slam', o.x);
  }
}

// ---------------------------------------------------------------- the storm
const stormRadius = (u) => {
  const s = u.def.magnet.storm;
  const t = u.act.t;
  return 22 + (s.radius - 22) * smooth(clamp(Math.min(t / 0.55, (s.time - t) / 0.3 + 0.35), 0, 1));
};

function runStorm(world, u, dt) {
  const s = u.def.magnet.storm;
  const act = u.act;
  act.t += dt;
  act.tick -= dt;
  const r = stormRadius(u);
  const n = held(u).length;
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
    u.stormCd = rand(...s.cooldown);
    for (const p of u.arsenal) p.fireT = Math.max(p.fireT, 0.4);
  }
}

// ---------------------------------------------------------------- his own magnet, thrown
function runToss(world, u, dt) {
  const k = u.def.magnet.toss;
  const act = u.act;
  act.t += dt;
  const half = k.time / 2;
  const from = { x: u.x + u.facing * 9, y: u.y + 1 - lift(u) };
  if (act.t >= half && !act.back) {
    act.back = true;
    act.hits.clear();
  }
  const q = act.t < half ? act.t / half : Math.max(0, 1 - (act.t - half) / half);
  const out = Math.sin((q * Math.PI) / 2);
  const dx = act.tx - from.x;
  const dy = act.ty - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const swing = Math.sin(q * Math.PI) * 16 * (act.back ? -1 : 1);
  act.x = from.x + dx * out - (dy / len) * swing;
  act.y = from.y + dy * out + (dx / len) * swing;
  act.rot = act.t * 27;
  world.eachEnemyNear(u.side, act.x, act.y, 18, (o) => {
    if (o.buried || act.hits.has(o) || (o.x - act.x) ** 2 + (o.y - 2 - act.y) ** 2 > (o.def.radius + 8) ** 2) return;
    act.hits.add(o);
    if (!o.def.noKnock) {
      o.kx += (dx / len) * (act.back ? -150 : 150);
      o.ky += (dy / len) * (act.back ? -150 : 150);
    }
    world.hurt(o, k.damage * rand(0.9, 1.1), o.x, o.y, undefined, u);
    if (world.sfx) world.sfx('smash', o.x);
  });
  if (act.t >= k.time) {
    u.act = null;
    u.tossCd = k.cooldown;
    u.recoil = 0.5;
  }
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
  u.sinceTake += dt;
  u.ballCd -= dt;
  u.stormCd -= dt;
  u.slamCd -= dt;
  u.tossCd -= dt;
  const t = world.acquire(u, dt);

  // hanging shots go back once they have hung a moment, or when there are plenty of them
  if (u.ammo.length && !(u.act && u.act.kind === 'ball') && (u.ammo[0].age > m.catch.hold || u.ammo.length >= 9)) sendBack(world, u);
  if (!(u.act && (u.act.kind === 'ball' || u.act.kind === 'storm'))) {
    for (const p of u.arsenal) {
      if (p.gone || p.state === 'tug' || p.state === 'fly') continue;
      if (ARMS[p.kind].use === 'gun') runGun(world, u, p, dt);
      else runBlade(world, u, p, dt);
    }
  }
  u.arsenal = u.arsenal.filter((p) => !p.gone);

  // how high he floats: it takes the more of his power the more he is moving
  const kind = u.act && u.act.kind;
  const rise = kind === 'storm' ? 1.25 : kind === 'ball' || kind === 'slam' ? 0.85 : t && u.arsenal.length >= 2 ? 0.5 : 0;
  u.hover += (rise - u.hover) * Math.min(1, dt * 5);

  if (u.act) {
    u.pose = 1;
    if (kind === 'ball') {
      const act = u.act;
      act.t += dt;
      act.spin += dt * (3 + act.t * 5);
      u.pull = 0.1;
      if (t && Math.abs(t.x - u.x) > 3) u.facing = t.x > u.x ? 1 : -1;
      if (!act.clanked && act.t > m.ball.gather * 0.8) {
        // they crash together
        act.clanked = true;
        const c = ballCentre(u, 0, ballLoad(u).length);
        for (let i = 0; i < 14; i++) world.sparks.push({ x: c.x + rand(-7, 7), y: c.y + rand(-7, 7), vx: rand(-110, 110), vy: rand(-110, 80), life: 0.3, max: 0.4 });
        if (world.sfx) world.sfx('smash', c.x);
      }
      if (act.t >= m.ball.gather + m.ball.heave) {
        throwBall(world, u);
        u.act = null;
      }
    } else if (kind === 'slam') runSlam(world, u, dt);
    else if (kind === 'storm') {
      runStorm(world, u, dt);
      // he can drift about in it
      if (t && Math.hypot(t.x - u.x, t.y - u.y) > 24) {
        const dist = Math.hypot(t.x - u.x, t.y - u.y);
        u.x += ((t.x - u.x) / dist) * speed * 1.15 * dt;
        u.y += ((t.y - u.y) / dist) * speed * 1.15 * dt;
      }
    } else runToss(world, u, dt);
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

  // wrench the weapons out of the nearest hands
  let inReach = 0;
  u.takeCd -= dt;
  if (u.takeCd <= 0) {
    const found = [];
    world.eachEnemyNear(u.side, u.x, u.y, m.take.reach, (o) => {
      const far = (o.x - u.x) ** 2 + (o.y - u.y) ** 2;
      if (far <= m.take.reach ** 2 && takeable(o)) found.push([far, o]);
    });
    inReach = found.length;
    const room = m.max - u.arsenal.length;
    if (found.length && room > 0) {
      found.sort((a, b) => a[0] - b[0]);
      for (const [, o] of found.slice(0, Math.min(room, m.take.most))) disarm(world, u, o);
      // (having only got the one, he is soon ready to reach again)
      u.takeCd = rand(...m.take.every) * (0.4 + (0.6 * Math.min(m.take.most, found.length, room)) / m.take.most);
      u.sinceTake = 0;
      u.pull = m.take.tug + m.take.fly;
      if (world.sfx) world.sfx('magnet', u.x);
    } else u.takeCd = 0.35;
  }
  if (u.pull > 0) return;

  // then whichever great stroke is ready
  const mine = held(u);
  const s = m.storm;
  if (u.stormCd <= 0 && mine.length >= s.need) {
    let close = 0;
    const near = s.radius + s.near;
    world.eachEnemyNear(u.side, u.x, u.y, near, (o) => {
      if (!o.buried && (o.x - u.x) ** 2 + (o.y - u.y) ** 2 <= near ** 2) close += o.def.hp >= 400 ? 2 : 1;
    });
    if (close >= s.foes) {
      u.act = { kind: 'storm', t: 0, tick: 0.35, dust: 0 };
      if (world.sfx) world.sfx('magnet', u.x);
      return;
    }
  }
  if (u.slamCd <= 0) {
    let best = null;
    let near = m.slam.reach ** 2;
    world.eachEnemyNear(u.side, u.x, u.y, m.slam.reach, (o) => {
      const far = (o.x - u.x) ** 2 + (o.y - u.y) ** 2;
      if (far < near && liftable(o)) {
        near = far;
        best = o;
      }
    });
    if (best) {
      u.slamCd = rand(...m.slam.cooldown);
      grab(world, u, best);
      return;
    }
  }
  const load = ballLoad(u);
  if (u.ballCd <= 0 && dist <= m.ball.range && mine.length && (mine.length >= m.ball.want || (u.sinceTake > m.ball.patience && !inReach))) {
    u.act = { kind: 'ball', t: 0, spin: 0, x: t.x, y: t.y, n: load.length };
    if (world.sfx) world.sfx('magnet', u.x);
    return;
  }
  // nothing at all to work with: his own magnet will have to do
  if (u.tossCd <= 0 && !u.arsenal.length && !u.ammo.length && dist <= m.toss.range) {
    u.act = { kind: 'toss', t: 0, tx: t.x + (dx / dist) * 14, ty: t.y + (dy / dist) * 14, x: u.x, y: u.y, rot: 0, back: false, hits: new Set() };
    if (world.sfx) world.sfx('whoosh', u.x);
  }
}

// ---------------------------------------------------------------- where each weapon hangs
// the ring the weapon in place `at` whirls round on in a storm, and how far round it has got
const stormOrbit = (u, at) => ({ x: u.x, y: u.y - 5 - (at % 4) * 5.5 - lift(u) * 0.4, r: stormRadius(u) * (0.52 + 0.48 * ((at % 3) / 2)), a: u.orbitA * 4 + at * 2.39996 });

// the streaks the whirling weapons leave: the far halves behind him, the near halves in front
function stormTrails(ctx, u, near) {
  const n = u.arsenal.filter((p) => p.state === 'held').length;
  for (let i = 0; i < n; i++) {
    const o = stormOrbit(u, i);
    for (let k = 0; k < 4; k++) {
      const to = o.a - k * 0.3;
      const from = to - 0.3;
      if (Math.sin((from + to) / 2) > 0 !== near) continue;
      ctx.beginPath();
      ctx.ellipse(o.x, o.y, o.r, o.r * 0.42, 0, from, to);
      ctx.strokeStyle = `rgba(92, 96, 122, ${0.5 - k * 0.11})`;
      ctx.lineWidth = 2.6 - k * 0.5;
      ctx.stroke();
    }
  }
}

function slot(u, i, p) {
  const high = lift(u);
  const act = u.act;
  const list = u.arsenal.filter((q) => q.state === 'held' || q === p);
  const n = Math.max(1, list.length);
  const at = Math.max(0, list.indexOf(p));
  const blade = ARMS[p.kind].use === 'blade';
  if (act && act.kind === 'ball') {
    const m = u.def.magnet.ball;
    const heave = clamp((act.t - m.gather) / m.heave, 0, 1);
    const c = ballCentre(u, Math.sin(heave * Math.PI * 0.5), n + u.ammo.length);
    const to = packed(at, act.spin);
    return { x: c.x + to.x, y: c.y + to.y, rot: to.rot, front: true, quick: 6 + act.t * 20, turn: 14 };
  }
  if (act && act.kind === 'storm') {
    const o = stormOrbit(u, at);
    return { x: o.x + Math.cos(o.a) * o.r, y: o.y + Math.sin(o.a) * o.r * 0.42, rot: o.a + Math.PI / 2, front: Math.sin(o.a) > -0.15, quick: 22, turn: 26 };
  }
  if (u.guardT > 0) {
    // woven into a wall, crossing one another, on the side the blows come from
    const cols = n > 6 ? 3 : n > 2 ? 2 : 1;
    const rows = Math.ceil(n / cols);
    const row = Math.floor(at / cols);
    const col = at % cols;
    const q = rows > 1 ? row / (rows - 1) - 0.5 : 0;
    const tall = Math.min(27, (rows - 1) * 6.4);
    const cross = (row + col) % 2 ? 0.62 : -0.62;
    return { x: u.x + u.guardDir * (16.5 + col * 2.9 - q * q * 13), y: u.y - 4 - high * 0.5 + q * tall + col * 1.6, rot: Math.PI / 2 + (n > 1 ? cross : 0.2), front: true, quick: 20, turn: 18, wall: true };
  }
  // fanned out above and behind him, riding the air
  const two = n > 6;
  const outer = two && at % 2 === 1;
  const count = two ? Math.ceil(n / 2) : n;
  const k = two ? Math.floor(at / 2) : at;
  const a = -Math.PI + (Math.PI * (k + 0.5)) / count + Math.sin(u.orbitA * 0.7 + at) * 0.08;
  const R = outer ? 36 : 24;
  const bob = Math.sin(u.orbitA * 1.7 + p.wob) * 1.6;
  return { x: u.x + Math.cos(a) * R * 1.12, y: u.y - 9 - high + Math.sin(a) * R * 0.82 + bob, rot: blade ? a + Math.sin(u.orbitA + at) * 0.2 : p.aim, front: false, quick: 10, turn: 9 };
}

function stepPieces(world, u, dt) {
  const m = u.def.magnet;
  for (let i = 0; i < u.arsenal.length; i++) {
    const p = u.arsenal[i];
    p.kick = Math.max(0, p.kick - dt * 7);
    p.jolt = Math.max(0, (p.jolt || 0) - dt * 6);
    if (p.state === 'tug') {
      // a tug-of-war: it strains toward him, still in their grip, and they are dragged a little after it
      p.t += dt;
      const o = p.owner;
      const q = Math.min(1, p.t / m.take.tug);
      const hand = o && !o.dead ? handOf(o) : { x: p.fx, y: p.fy };
      const at = tip(u);
      const dx = at.x - hand.x;
      const dy = at.y - hand.y;
      const len = Math.hypot(dx, dy) || 1;
      const strain = q * q * 9;
      const shake = Math.sin(p.t * 58) * 1.4 * q;
      p.x = hand.x + (dx / len) * strain - (dy / len) * shake;
      p.y = hand.y + (dy / len) * strain + (dx / len) * shake;
      p.rot = turnTo(p.rot, Math.atan2(dy, dx) + Math.PI, dt * 6) + Math.sin(p.t * 47) * 0.03;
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
        for (let k = 0; k < 5; k++) world.sparks.push({ x: p.x, y: p.y, vx: rand(-80, 80), vy: rand(-90, 40), life: 0.24, max: 0.4 });
        if (world.sfx) world.sfx('clink', p.x);
      }
      continue;
    }
    if (p.state === 'out') continue;
    const to = slot(u, i, p);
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
    // a gun about to go off swings out of the pattern to point where it is shooting
    // (in the wall it keeps its place in the weave, turning out only for the moment it fires)
    const aiming = ARMS[p.kind].use === 'gun' && p.mark && !u.act && (to.wall ? p.kick > 0.55 || p.spray > 0 : p.fireT < 0.3 || p.kick > 0 || p.shots > 0 || p.spray > 0);
    p.rot = turnTo(p.rot, aiming ? p.aim : to.rot, dt * (aiming ? 22 : to.turn));
    if (to.wall && !aiming) p.front = true;
    if (aiming) p.front = true;
  }
}

export function stepMagnetFx(world, dt) {
  for (const u of world.units) {
    if (u.slamProof > 0) u.slamProof -= dt;
    if (!u.arsenal) continue;
    u.orbitA += dt * 1.7;
    stepPieces(world, u, dt);
    // a stopped shot skids to a halt in the air
    for (const a of u.ammo) {
      a.age += dt;
      a.x += Math.cos(a.way) * a.drift * dt;
      a.y += Math.sin(a.way) * a.drift * dt;
      a.drift *= Math.max(0, 1 - dt * 14);
    }
  }
  // let go of anyone whose holder has fallen, been caught up or been stopped
  for (const g of world.grips) {
    if (g.magnet.dead || g.magnet.buried || g.magnet.act !== g) {
      release(g);
      if (g.magnet.act === g) g.magnet.act = null;
      g.done = true;
    }
  }
  if (world.grips.some((g) => g.done)) world.grips = world.grips.filter((g) => !g.done);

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

  for (const r of world.returns) stepReturn(world, r, dt);
  if (world.returns.some((r) => r.done)) world.returns = world.returns.filter((r) => !r.done);

  for (const L of world.lying) {
    if (L.done) continue; // (picked up this very moment)
    L.age += dt;
    tumble(L, dt);
    const p = L.piece;
    const u = L.magnet;
    const o = p.owner;
    if (u && !u.dead && !u.buried && u.arsenal && L.age > u.def.magnet.ball.recall && u.arsenal.length < u.def.magnet.max && (u.x - L.x) ** 2 + (u.y - L.y) ** 2 < 330 ** 2) {
      // called back to him
      L.done = true;
      p.lying = null;
      Object.assign(p, { state: 'fly', t: 0, dur: 0.34, fx: L.x, fy: L.y - L.z, x: L.x, y: L.y - L.z, rot: L.rot, spin: rand(18, 26), holder: u, fireT: rand(0.4, 0.9), outCd: rand(0.5, 1.2), shots: 0, spray: 0, trail: null });
      u.arsenal.push(p);
    } else if (L.age > 7) {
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

const LAYER = { soldier: ['soldier', 'rifle'], sniper: ['sniper', 'rifle'], flamethrower: ['flamethrower', 'gun'], trooper: ['trooper', 'gun'], jettrooper: ['jettrooper', 'gun'], archer: ['archer', 'bow'], arrow: ['archer', 'arrow'], ninja: ['ninja', 'katana'], cowboy: ['cowboy', 'pistol'], grenadier: ['grenadier', 'bomb'], bomb: ['grenadier', 'bomb'], roman: ['roman', 'spear'], knight: ['knight', 'lance'] };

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
  piece(ctx, sprites, p.kind, p.x - Math.cos(p.rot) * kick + jolt, p.y - Math.sin(p.rot) * kick, p.rot, size, p.state !== 'out' && p.state !== 'fly');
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
  for (const k of world.lumps) {
    const r = clumpRadius(k.parts.length);
    ctx.beginPath();
    ctx.ellipse(k.x, k.y + FEET, r * 1.1, r * 0.38, 0, 0, TAU);
    ctx.fillStyle = 'rgba(30, 32, 46, 0.22)';
    ctx.fill();
  }
  for (const j of world.junk) {
    ctx.globalAlpha = Math.min(1, (j.life - j.age) / 0.45);
    piece(ctx, sprites, j.kind, j.x, j.y - j.z, j.rot, 0.75, false);
  }
  ctx.globalAlpha = 1;
  for (const L of world.lying) {
    ctx.globalAlpha = Math.min(1, (7 - L.age) / 0.8);
    piece(ctx, sprites, L.piece.kind, L.x, L.y - L.z, L.rot, 0.85, false);
  }
  ctx.globalAlpha = 1;
  for (const u of world.units) {
    if (u.bubble && u.bubble.kind === 'slam') {
      // the shadow of one he has picked up
      ctx.beginPath();
      ctx.ellipse(u.x, u.y + FEET, 8, 2.8, 0, 0, TAU);
      ctx.fillStyle = 'rgba(30, 32, 46, 0.2)';
      ctx.fill();
    }
    if (!u.arsenal || u.buried || u.dead) continue;
    if (u.act && u.act.kind === 'storm') {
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
    }
    if (u.act && u.act.kind === 'storm') stormTrails(ctx, u, false);
    for (const p of u.arsenal) if (!p.front) wielded(ctx, sprites, p, 0.82);
  }
  ctx.restore();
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
    for (const p of u.arsenal) if (p.state === 'tug' || p.state === 'fly') lines(ctx, at, p.x, p.y, clock, p.state === 'tug' ? 1 : 1 - p.t / p.dur);
    if (u.act && u.act.kind === 'slam') lines(ctx, at, u.act.victim.x, u.act.victim.y - (u.act.victim.lift || 0), clock, 1);
    if (u.act && u.act.kind === 'storm') stormTrails(ctx, u, true);
    for (const p of u.arsenal) if (p.front) wielded(ctx, sprites, p, p.wall ? 0.92 : 0.82);
    if (u.act && u.act.kind === 'toss') {
      ctx.save();
      ctx.translate(u.act.x, u.act.y);
      ctx.rotate(u.act.rot);
      centred(ctx, sprites.magnettrooper.magnet);
      ctx.restore();
    }
    // shots stopped dead in the air (or, crushed in with the ball, drawn in among the rest)
    if (u.act && u.act.kind === 'ball') {
      const n = u.arsenal.length + u.ammo.length;
      const m = u.def.magnet.ball;
      const c = ballCentre(u, Math.sin(clamp((u.act.t - m.gather) / m.heave, 0, 1) * Math.PI * 0.5), n);
      const q = smooth(clamp(u.act.t / m.gather, 0, 1));
      u.ammo.forEach((a, i) => {
        const to = packed(u.arsenal.length + i, u.act.spin);
        piece(ctx, sprites, a.kind, a.x + (c.x + to.x - a.x) * q, a.y + (c.y + to.y - a.y) * q, a.rot + q * to.rot, 0.85, false);
      });
    } else for (const a of u.ammo) piece(ctx, sprites, a.kind, a.x, a.y, a.rot, 0.95, false);
  }
  for (const r of world.returns) {
    if (r.wait <= 0) {
      ctx.beginPath();
      ctx.moveTo(r.x - Math.cos(r.rot) * 11, r.y - Math.sin(r.rot) * 11);
      ctx.lineTo(r.x - Math.cos(r.rot) * 3, r.y - Math.sin(r.rot) * 3);
      ctx.strokeStyle = 'rgba(90, 94, 112, 0.45)';
      ctx.lineWidth = 1.1;
      if (r.kind !== 'bomb' && r.kind !== 'star') ctx.stroke();
    }
    piece(ctx, sprites, r.kind, r.x, r.y, r.rot, 0.95, false);
  }
  for (const k of world.lumps) {
    ctx.save();
    ctx.translate(k.x, k.y - k.z);
    ctx.rotate(k.turn);
    for (const part of k.parts) piece(ctx, sprites, part.kind, part.ox, part.oy, part.rot, 0.9, false);
    ctx.restore();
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
