// The Magician. He takes off his hat and pulls rabbits out of it, one after another, and they stampede for the biggest
// crowd of enemies and bowl them about. Now and then he does his vanishing act: all at once there are three of him, and
// any one of them may be the real one. The doubles can do no harm, but enemies can't tell them apart and waste their
// attacks on them; each bursts into confetti when it is knocked down or its time is up, which stings those standing
// close. He keeps swapping places with them, and nothing at all shows when he does.
import { award } from './achievements.js?v=469';
import { TAU, K, FEET } from './config.js?v=469';
import { WALL, WATER } from './terrain.js?v=469';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const OUTLINE = '#1c1a22';
const CONFETTI = ['#e8384f', '#ffc531', '#3fa7f5', '#5cc95c', '#c25ad8', '#ff8a3a'];
// coat, and the shade of its far ear and foot
const COATS = [['#ffffff', '#dcd8e4'], ['#ffffff', '#dcd8e4'], ['#f6e6cc', '#d9c4a2'], ['#cfc9c8', '#ada6a8'], ['#b98d6a', '#96704f']];

export function resetMagicianFx(world) {
  world.mgRabbits = [];
  world.mgSparks = []; // little gold stars
  world.mgConfetti = [];
  world.mgHordes = new Map(); // side -> where the biggest crowd of its enemies is
}

function smoke(world, x, y, n = 9, size = 1) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rand(-0.3, 0.3);
    const far = rand(3, 8) * size;
    world.puffs.push({ x: x + Math.cos(a) * far, y: y + Math.sin(a) * far * 0.9, vx: Math.cos(a) * rand(16, 30) * size, vy: Math.sin(a) * rand(10, 18) * size - 12, age: 0, life: rand(0.45, 0.75), size: rand(4.5, 7.5) * size, white: true });
  }
}

function stars(world, x, y, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU);
    const sp = speed * rand(0.4, 1.2);
    world.mgSparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - speed * 0.5, r: rand(1.4, 2.8), turn: rand(0, TAU), age: 0, life: rand(0.25, 0.5) });
  }
}

function shower(world, x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU);
    const sp = rand(25, 95);
    world.mgConfetti.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7 - rand(30, 80), rot: rand(0, TAU), spin: rand(-11, 11), colour: CONFETTI[i % CONFETTI.length], floor: y + FEET + rand(-4, 6), age: 0, life: rand(0.6, 1.1) });
  }
}

// ---------------------------------------------------------------- the hat trick
// where the mouth of the hat is while he holds it upside down: out on the side he faces
export const HAT_AT = { x: 13.5, y: -1 };

// one more out of the hat: up in a little arc and down to the ground in front of him
function pullRabbit(world, u) {
  const m = u.def.rabbits;
  const x = u.x + u.facing * HAT_AT.x;
  const z = FEET - HAT_AT.y; // how high off the ground it starts
  const to = { x: clamp(x + u.facing * rand(7, 24), 10, world.w - 10), y: clamp(u.y + rand(-13, 14), 18, world.h - 18) };
  award('rabbit');
  world.mgRabbits.push({
    rabbit: true, x, y: u.y, z, from: { x, y: u.y, z }, to, mode: 'leap', t: 0, age: 0,
    ang: u.facing > 0 ? 0 : Math.PI, face: u.facing, hop: 0, bumps: 0, hit: new Map(),
    lane: { x: rand(-20, 20), y: rand(-15, 15) }, // its own spot in the crowd it makes for
    pace: rand(0.88, 1.12), size: rand(0.7, 0.88), coat: Math.floor(Math.random() * COATS.length),
    side: u.side, owner: u, spec: m,
  });
  stars(world, x, u.y + HAT_AT.y, 5, 45);
  if (world.sfx) world.sfx('pop', x);
}

// the middle of the biggest crowd of this side's enemies (the nearer of two the same size). Worked out afresh a few
// times a second, however many rabbits ask
function horde(world, side, near) {
  const known = world.mgHordes.get(side);
  if (known && world.clock - known.at < 0.35) return known.spot;
  const reach = near.spec.horde;
  let spot = null;
  let best = 0;
  for (const o of world.units) {
    if (o.side === side || o.dead || o.buried) continue;
    let n = 0;
    let x = 0;
    let y = 0;
    world.eachEnemyNear(side, o.x, o.y, reach, (p) => {
      if (p.buried || Math.hypot(p.x - o.x, p.y - o.y) > reach) return;
      n++;
      x += p.x;
      y += p.y;
    });
    const score = n - Math.hypot(o.x - near.x, o.y - near.y) / 3000;
    if (n && score > best) {
      best = score;
      spot = { x: x / n, y: y / n };
    }
  }
  world.mgHordes.set(side, { at: world.clock, spot });
  return spot;
}

// off it goes in a puff
function gone(world, r) {
  smoke(world, r.x, r.y + FEET - 4, 6, 0.6);
  stars(world, r.x, r.y + FEET - 5, 4, 40);
}

const blocked = (world, x, y) => !!(world.terrain.at(x, y + FEET) & (WALL | WATER));

// false once it has gone
function hopAlong(world, r, dt) {
  const m = r.spec;
  r.age += dt;
  r.t += dt;
  if (r.mode === 'leap') {
    // out of the hat
    const q = Math.min(1, r.t / m.leap);
    r.x = r.from.x + (r.to.x - r.from.x) * q;
    r.y = r.from.y + (r.to.y - r.from.y) * q;
    r.z = r.from.z * (1 - q) + 56 * q * (1 - q);
    r.hop = q;
    if (q >= 1) {
      r.mode = 'run';
      r.t = 0;
      r.z = 0;
      r.hop = 0;
    }
    return true;
  }
  const spot = horde(world, r.side, r);
  if (spot) {
    const tx = spot.x + r.lane.x;
    const ty = spot.y + r.lane.y;
    // once it is in among them it picks another spot, so as to keep tearing about
    if (Math.hypot(tx - r.x, ty - r.y) < 9) r.lane = { x: rand(-24, 24), y: rand(-18, 18) };
    let turn = Math.atan2(ty - r.y, tx - r.x) - r.ang;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    r.ang += clamp(turn, -m.steer * dt, m.steer * dt);
  }
  const speed = m.speed * r.pace * Math.min(1, 0.4 + r.t * 3);
  // round a wall or the water's edge, if there is a way
  let way = null;
  for (const bend of [0, 0.8, -0.8, 1.6, -1.6]) {
    const x = r.x + Math.cos(r.ang + bend) * 9;
    const y = r.y + Math.sin(r.ang + bend) * 9;
    if (!blocked(world, x, y)) {
      way = r.ang + bend;
      break;
    }
  }
  if (way === null) {
    gone(world, r);
    return false;
  }
  r.ang = way;
  r.x = clamp(r.x + Math.cos(r.ang) * speed * dt, 6, world.w - 6);
  r.y = clamp(r.y + Math.sin(r.ang) * speed * dt, 12, world.h - 12);
  if (Math.abs(Math.cos(r.ang)) > 0.25) r.face = Math.cos(r.ang) > 0 ? 1 : -1;
  // bounding along
  const was = r.hop;
  r.hop = (r.hop + dt * m.hops * r.pace) % 1;
  r.z = Math.sin(r.hop * Math.PI) * 6.5;
  if (r.hop < was) world.puffs.push({ x: r.x - r.face * 4, y: r.y + FEET, vx: -r.face * rand(8, 20), vy: -rand(2, 7), age: 0, life: 0.28, size: rand(1.1, 1.9), dust: true });
  // into them
  let spent = false;
  world.eachEnemyNear(r.side, r.x, r.y, m.wide + 16, (o) => {
    if (spent || o.buried || r.age - (r.hit.get(o) ?? -9) < 0.6) return;
    if (Math.hypot(o.x - r.x, o.y - r.y) > o.def.radius + m.wide) return;
    r.hit.set(o, r.age);
    if (!o.def.noKnock) {
      o.kx += Math.cos(r.ang) * m.knock;
      o.ky += Math.sin(r.ang) * m.knock * 0.7;
    }
    stars(world, o.x, o.y - 5, 3, 38);
    world.hurt(o, m.damage * rand(0.9, 1.1), o.x, o.y, undefined, r.owner);
    r.hop = 0.25; // it springs off them
    if (++r.bumps >= m.bumps) spent = true;
  });
  if (spent || r.age >= m.life) {
    gone(world, r);
    return false;
  }
  return true;
}

// they keep from running right on top of one another
function jostle(list) {
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (a.mode !== 'run') continue;
    for (let j = i + 1; j < list.length; j++) {
      const b = list[j];
      if (b.mode !== 'run') continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 >= 110 || d2 < 0.001) continue;
      const d = Math.sqrt(d2);
      const push = (10.5 - d) * 0.18;
      a.x -= (dx / d) * push;
      a.y -= (dy / d) * push;
      b.x += (dx / d) * push;
      b.y += (dy / d) * push;
    }
  }
}

// ---------------------------------------------------------------- the vanishing act
// somewhere clear to turn up: away from whoever is nearest, or off to one side if that way is shut
function landing(world, u, from) {
  const hop = u.def.trick.hop;
  const away = from ? Math.atan2(u.y - from.y, u.x - from.x) : u.facing > 0 ? Math.PI : 0;
  for (const turn of [rand(-0.5, 0.5), 1.2, -1.2, 2, -2]) {
    for (const far of [hop, hop * 0.6]) {
      const x = clamp(u.x + Math.cos(away + turn) * far, 16, world.w - 16);
      const y = clamp(u.y + Math.sin(away + turn) * far, 26, world.h - 26);
      if (Math.hypot(x - u.x, y - u.y) > far * 0.5 && !blocked(world, x, y)) return { x, y };
    }
  }
  return null;
}

// Three where there was one, with nothing to show how: no smoke, no sparkle, no sound. They stand evenly round a point a
// step back from the trouble, so that no one of them stands out, and which of them is the real one is anybody's guess
function vanish(world, u, from) {
  const m = u.def.trick;
  // his last lot of doubles go as the new ones come
  for (const o of world.units) if (o.def.double && o.owner === u && !o.dead) popDouble(world, o);
  const back = landing(world, u, from) || { x: u.x, y: u.y };
  const mid = { x: u.x + (back.x - u.x) * m.retreat, y: u.y + (back.y - u.y) * m.retreat };
  if (blocked(world, mid.x, mid.y)) Object.assign(mid, back);
  const first = rand(0, TAU);
  const spots = [];
  for (let i = 0; i <= m.doubles; i++) {
    const turn = first + (i / (m.doubles + 1)) * TAU;
    const x = clamp(mid.x + Math.cos(turn) * m.spread, 16, world.w - 16);
    const y = clamp(mid.y + Math.sin(turn) * m.spread * 0.75, 26, world.h - 26);
    spots.push(blocked(world, x, y) ? { x: mid.x, y: mid.y } : { x, y });
  }
  for (let i = spots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [spots[i], spots[j]] = [spots[j], spots[i]];
  }
  u.x = spots[0].x;
  u.y = spots[0].y;
  u.kx = u.ky = 0;
  u.form = null;
  // (nothing about him is left to pick him out by: no flash from a knock, no glow left over from the act)
  u.hit = u.flash = u.castFlash = 0;
  if (u.sway === undefined) u.sway = (u.id || 0) * 0.53;
  for (let i = 0; i < m.doubles; i++) {
    const k = world.addUnit('magicdouble', u.team, spots[i + 1].x, spots[i + 1].y);
    k.owner = u;
    k.mpOwner = u.mpOwner; // (in a group, his doubles wear his player's outline)
    // each stands and moves just as he does
    for (const key of ['facing', 'anim', 'breath', 'gaze', 'gazeT', 'sway']) k[key] = u[key];
    k.pose = u.pose = 1;
    k.left = m.life * rand(0.9, 1.1);
    k.cdT = rand(0.2, 0.9);
    k.speedMul = u.speedMul * (i % 2 ? 1.12 : 0.9); // (so they drift apart as they go)
    k.keepBack = i % 2 ? u.def.holdDist * 0.92 : 0; // one walks right at them; the other stands back as he would
  }
  u.swapCd = 0.3;
}

export function popDouble(world, k) {
  if (k.popped) return;
  k.popped = true;
  k.dead = true;
  world.anyDead = true;
  smoke(world, k.x, k.y);
  shower(world, k.x, k.y - 4, 22);
  const p = k.def.pop;
  world.eachEnemyNear(k.side, k.x, k.y, p.radius + 16, (o) => {
    if (o.buried || Math.hypot(o.x - k.x, o.y - k.y) > p.radius + o.def.radius) return;
    world.hurt(o, p.damage * rand(0.9, 1.1), o.x, o.y, 'magic', k.owner);
  });
  if (world.sfx) world.sfx('pop', k.x);
}

// ---------------------------------------------------------------- swapping places
// how far the nearest enemy is from a spot, for one of this side
function safety(world, side, x, y) {
  let near = Infinity;
  for (const o of world.units) {
    if (o.side === side || o.dead || o.buried) continue;
    const d = (o.x - x) ** 2 + (o.y - y) ** 2;
    if (d < near) near = d;
  }
  return Math.sqrt(near);
}

// everything that can be seen of one of them, and everything that is happening to the spot it is on
const SEEN = ['x', 'y', 'facing', 'anim', 'moving', 'pose', 'breath', 'gaze', 'gazeT', 'sway', 'hit', 'flash', 'kx', 'ky', 'burn', 'burnTick', 'burnSrc', 'poison', 'poisonTick', 'poisonDps', 'poisonSrc', 'slow', 'spirit', 'target', 'retargetT'];

// not in anybody's grip, and in the middle of nothing: only then can two be exchanged without it showing
const atEase = (o) => !o.dead && !o.buried && !o.swept && !o.mired && !o.vined && !(o.dazed > 0) && !(o.slip > 0) && !o.roll && !o.squash && !o.tilt && !(o.perch && o.perch.state !== 'walk') && !o.castFire && !(o.castT > 0) && !(o.castFlash > 0);

// He and one of his doubles change places, and there is nothing whatever to see: all that shows stays just where it
// was, and only which of the two is the real one has moved. Whoever had their eye on one spot still has it there
function swap(world, u, k) {
  if (u.sway === undefined) u.sway = (u.id || 0) * 0.53;
  for (const key of SEEN) {
    const was = u[key];
    u[key] = k[key];
    k[key] = was;
  }
  u.form = k.form = null;
  for (const o of world.units) {
    if (o.side === u.side) continue;
    if (o.target === u) o.target = k;
    else if (o.target === k) o.target = u;
  }
}

// Under attack (just hurt, or someone on top of him) he swaps to whichever double is furthest from trouble, if that is
// any better. Otherwise now and then he swaps just to keep them guessing, so long as it doesn't put him in danger
function shellGame(world, u, dt) {
  const m = u.def.swap;
  if (u.swapHp !== undefined && u.hp < u.swapHp) u.stung = 0.5;
  u.swapHp = u.hp;
  u.stung = Math.max(0, (u.stung || 0) - dt);
  u.swapCd = (u.swapCd === undefined ? 0 : u.swapCd) - dt;
  u.shuffle = (u.shuffle === undefined ? rand(m.idle[0], m.idle[1]) * 0.5 : u.shuffle) - dt;
  if (u.swapCd > 0 || !atEase(u)) return;
  const near = [];
  for (const o of world.units) {
    if (o.def.double && o.owner === u && atEase(o) && Math.hypot(o.x - u.x, o.y - u.y) <= m.range) near.push(o);
  }
  if (!near.length) return;
  const mine = safety(world, u.side, u.x, u.y);
  let pick = null;
  if (u.stung > 0 || mine < m.close) {
    let best = mine + m.better;
    for (const o of near) {
      const s = safety(world, u.side, o.x, o.y);
      if (s > best) {
        best = s;
        pick = o;
      }
    }
  }
  if (!pick && u.shuffle <= 0) {
    const fine = near.filter((o) => safety(world, u.side, o.x, o.y) >= Math.min(mine, m.close + 25));
    if (fine.length) pick = fine[Math.floor(Math.random() * fine.length)];
  }
  if (!pick) {
    u.swapCd = 0.25;
    return;
  }
  swap(world, u, pick);
  u.stung = 0;
  u.swapCd = rand(m.cooldown[0], m.cooldown[1]);
  u.shuffle = rand(m.idle[0], m.idle[1]);
}

// ---------------------------------------------------------------- the man himself
export function stepMagician(world, u, dt) {
  const d = u.def;
  shellGame(world, u, dt);
  const t = world.acquire(u, dt);
  const speed = d.speed * u.speedMul;
  u.cdT -= dt;
  u.trickCd = (u.trickCd === undefined ? d.trick.first : u.trickCd) - dt;
  u.castT = Math.max(0, u.castT - dt);
  u.castFlash = Math.max(0, (u.castFlash || 0) - dt);
  // part way through the hat trick, out they come as each one's moment arrives
  if (u.castFire && u.spell === 'rabbits') {
    const elapsed = d.castTime - u.castT;
    while (u.pulled < d.rabbits.out.length && elapsed >= d.rabbits.out[u.pulled]) {
      pullRabbit(world, u);
      u.pulled++;
    }
  }
  if (t) {
    const dx = t.x - u.x;
    const dy = t.y - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (Math.abs(dx) > 3 && !(u.castFire && u.spell === 'rabbits')) u.facing = dx > 0 ? 1 : -1;
    if (u.castT <= 0) {
      if (dist > d.holdDist) {
        u.x += (dx / dist) * speed * dt;
        u.y += (dy / dist) * speed * dt;
        u.moving = true;
      } else if (dist < d.holdDist * 0.5) {
        u.x -= (dx / dist) * speed * 0.75 * dt;
        u.y -= (dy / dist) * speed * 0.75 * dt;
        u.moving = true;
      }
    }
    // the act: as soon as it is ready and there is a fight on, or at once if anyone gets close
    if (!u.castFire && u.castT <= 0 && u.trickCd <= 0 && (dist <= d.range || dist < d.trick.close + t.def.radius)) {
      u.spell = 'trick';
      u.castT = d.trick.castTime;
      u.castFire = true;
      u.trickCd = rand(d.trick.cooldown[0], d.trick.cooldown[1]);
    } else if (!u.castFire && u.castT <= 0 && u.cdT <= 0 && dist <= d.range) {
      u.spell = 'rabbits';
      u.pulled = 0;
      u.castT = d.castTime;
      u.castFire = true;
    }
  }
  if (u.castFire && u.castT <= 0) {
    u.castFire = false;
    u.castFlash = 0.24;
    if (u.spell === 'trick') {
      vanish(world, u, t);
      u.castFlash = 0;
      u.cdT = 0.45;
    } else u.cdT = rand(d.cooldownMin, d.cooldownMax);
  }
  if (!t && !u.castFire) world.marchStep(u, dt, speed * 0.85);
  if (u.moving) u.anim += dt * 7.3;
  u.pose = u.target || u.moving || u.castFire ? Math.min(1, u.pose + dt * 6) : Math.max(0, u.pose - dt * 5);
}

// A double: it walks at them as bold as you like and goes through the motions with its hat, with nothing in it
export function stepDouble(world, u, dt) {
  const d = u.def;
  u.left -= dt;
  if (u.left <= 0) {
    popDouble(world, u);
    return;
  }
  const t = world.acquire(u, dt);
  const speed = d.speed * u.speedMul;
  u.cdT -= dt;
  u.castT = Math.max(0, u.castT - dt);
  if (u.castT <= 0) u.castFire = false;
  if (t) {
    const dx = t.x - u.x;
    const dy = t.y - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
    if (u.castT <= 0 && dist > (u.keepBack || d.holdDist)) {
      u.x += (dx / dist) * speed * dt;
      u.y += (dy / dist) * speed * dt;
      u.moving = true;
    } else if (u.castT <= 0 && u.keepBack && dist < u.keepBack * 0.5) {
      u.x -= (dx / dist) * speed * 0.75 * dt;
      u.y -= (dy / dist) * speed * 0.75 * dt;
      u.moving = true;
    }
    if (u.cdT <= 0) {
      u.spell = 'rabbits';
      u.castT = d.castTime;
      u.castFire = true;
      u.cdT = d.castTime + rand(1.4, 2.4);
    }
  } else world.marchStep(u, dt, speed * 0.85);
  if (u.moving) u.anim += dt * 7.3;
  u.pose = 1;
}

export function stepMagicianFx(world, dt) {
  if (world.mgRabbits.length) {
    world.mgRabbits = world.mgRabbits.filter((r) => hopAlong(world, r, dt));
    jostle(world.mgRabbits);
  }
  for (const s of world.mgSparks) {
    s.age += dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 110 * dt;
    s.turn += dt * 6;
  }
  if (world.mgSparks.some((s) => s.age >= s.life)) world.mgSparks = world.mgSparks.filter((s) => s.age < s.life);
  if (!world.mgConfetti.length) return;
  for (const c of world.mgConfetti) {
    c.age += dt;
    if (c.y < c.floor) {
      // it flutters down
      c.vy = Math.min(c.vy + 260 * dt, 55);
      c.vx *= 0.96;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.spin * dt;
    }
  }
  world.mgConfetti = world.mgConfetti.filter((c) => c.age < c.life);
}

// ---------------------------------------------------------------- drawing
function oval(ctx, x, y, rx, ry, turn, fill, line = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, turn, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
  if (!line) return;
  ctx.lineWidth = line;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
}

// A rabbit facing right, its feet at the origin. `hop` 0..1 through one bound: gathered at either end, stretched out
// with its ears streaming back in the middle
export function drawRabbit(ctx, x, y, face, hop, coat, size = 1) {
  const [fur, shade] = COATS[coat];
  const air = Math.sin(hop * Math.PI);
  const pitch = -Math.cos(hop * Math.PI) * 0.34 * Math.min(1, air * 2.4); // nose up going up, down coming down
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(face * size, size);
  ctx.translate(0, -3.6);
  ctx.rotate(pitch);
  ctx.translate(0, 3.6);
  const ear = -0.28 - air * 0.85; // how far back its ears lie
  // outlined just as thick as everyone else: a body's edge is 1.8 art px and the smaller parts' 1.5, whatever size this
  // one is drawn at
  const edge = (1.8 * K) / size;
  const fine = (1.5 * K) / size;
  const drawEar = (ox, oy, turn, fill, pink) => {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(turn);
    oval(ctx, 0, -3.3, 1.35, 3.5, 0, fill, fine);
    if (pink) oval(ctx, 0, -3.2, 0.6, 2.4, 0, '#f6a9bd', 0);
    ctx.restore();
  };
  drawEar(2.4, -8.2, ear - 0.34, shade, false);
  // its hind foot: flat under it on the ground, kicked out behind in the air
  oval(ctx, -2.2 - air * 3.4, -0.8 - air * 0.7, 3, 1.15, air * 0.55, shade, fine);
  oval(ctx, -5.2 - air * 0.5, -4.9, 1.8, 1.8, 0, '#ffffff', fine); // tail
  oval(ctx, -0.6, -3.8, 4.8 * (1 + air * 0.17), 3.3 * (1 - air * 0.12), -0.12, fur, edge);
  // the round of its haunch
  ctx.beginPath();
  ctx.arc(-2.2, -3.2, 2.5, -1.9, 0.9);
  ctx.lineWidth = (1.1 * K) / size;
  ctx.strokeStyle = 'rgba(28, 26, 34, 0.55)';
  ctx.stroke();
  oval(ctx, 3.6 + air * 0.7, -6.5, 3, 2.85, 0, fur, edge);
  drawEar(3.6 + air * 0.7, -8.5, ear + 0.16, fur, true);
  oval(ctx, 3 + air * 2.4, -0.9 - air * 1.1, 1.5, 1.1, -air * 0.5, fur, fine); // front paw
  oval(ctx, 4.8 + air * 0.7, -7, 0.8, 0.95, 0, OUTLINE, 0);
  oval(ctx, 5.1 + air * 0.7, -7.35, 0.28, 0.28, 0, '#ffffff', 0);
  oval(ctx, 6.4 + air * 0.7, -5.8, 0.65, 0.55, 0, '#f08aa4', 0);
  ctx.restore();
}

// one on the field: its shadow, then the rabbit, as high off the ground as it is
export function drawRabbitUnit(ctx, dpr, r) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const up = Math.min(1, r.z / 16);
  ctx.fillStyle = `rgba(30, 36, 60, ${0.2 - 0.1 * up})`;
  ctx.beginPath();
  ctx.ellipse(r.x, r.y + FEET + 0.5, 5.4 * r.size * (1 - 0.35 * up), 1.8 * r.size * (1 - 0.35 * up), 0, 0, TAU);
  ctx.fill();
  drawRabbit(ctx, r.x, r.y + FEET - r.z, r.face, r.hop, r.coat, r.size);
}

export function drawMagicianAir(ctx, world) {
  if (!world.mgSparks || (!world.mgSparks.length && !world.mgConfetti.length)) return;
  ctx.save();
  ctx.lineJoin = 'round';
  for (const s of world.mgSparks) {
    ctx.globalAlpha = 1 - (s.age / s.life) ** 2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = s.turn + (i / 8) * TAU;
      const r = s.r * (i % 2 ? 0.38 : 1.2);
      if (i) ctx.lineTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r);
      else ctx.moveTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = '#ffd447';
    ctx.fill();
    ctx.strokeStyle = '#a86b00';
    ctx.lineWidth = 0.45;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const c of world.mgConfetti) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (c.life - c.age) * 4);
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.colour;
    ctx.fillRect(-1.7, -1, 3.4, 2);
    ctx.restore();
  }
  ctx.restore();
}
