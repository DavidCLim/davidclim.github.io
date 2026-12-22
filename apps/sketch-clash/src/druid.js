// The Druid, a wizard of plants. He does no casting: the plants rise out of the ground for him while he goes about.
//   grabbing vines    the soil cracks under as many as five enemies at once, however spread out, and vines burst up and
//                     wrap round them: held fast, they can neither move nor attack, but everyone else can still shoot them
//   root whip         one thick tree root breaks out of the ground by the enemy, winds back, sweeps right round in a
//                     great arc that knocks everyone in its way flying, and sinks away again
//   spore mushrooms   fat toadstools pop up among them, swell, and breathe their spores out in swirls of gas that go on
//                     hurting whoever stays in them; then they sag and wriggle back down into the ground
//   bramble patch     he flings a seed pod, which bursts where it lands into a tangle of thorny brambles: whoever is in it is
//                     slowed to a crawl and pricked until the patch shrivels away
//   leaf wall         when he is hit or someone gets close, a hedge springs up in front of him that stops shots and
//                     pricks whoever pushes against it
// The very big are too strong to be held: the vines only lash at them.
import { TAU, K, FEET } from './config.js?v=774';
import { WALL, WATER } from './terrain.js?v=774';
import { interrupt, tooHeavy } from './bubble.js?v=774';
import { popLamp } from './genie.js?v=774';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// springs up past full size and settles back
const spring = (q) => (q >= 1 ? 1 : 1 - Math.cos(q * Math.PI * 2.4) * (1 - q) ** 1.6);

export function resetDruidFx(world) {
  world.drRoots = []; // places where the soil is cracking and vines are about to come up
  world.drVines = []; // the vines round each one they hold
  world.drWhips = []; // great roots sweeping round
  world.drShrooms = []; // mushrooms, and the gas they give off
  world.drWalls = [];
  world.drBrambles = []; // seed pods in the air, and the bramble patches they grow
  world.drBits = []; // leaves and crumbs of earth in the air
}

const LEAVES = ['#7cc23e', '#559a2c', '#9ed452', '#3f7d24'];
const EARTH = ['#8a5f3a', '#6e4a2c', '#a9794c'];
const SPLINTER = ['#a9733f', '#7a4f2a', '#e8d4a2'];
const SPORES = ['#c8ea5a', '#a26bd6', '#e4f79a'];

function scatter(world, x, y, n, speed, colours, kind = 'leaf') {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU);
    const sp = speed * rand(0.35, 1.15);
    world.drBits.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - speed * 0.6, turn: rand(0, TAU), spin: rand(-9, 9), size: rand(1.6, 3), colour: colours[i % colours.length], kind, floor: y + rand(4, 11), age: 0, life: rand(0.45, 0.95) });
  }
}

// can the plants get hold of them at all (a lamp only takes the knock, and one up in a tower is behind walls)
const reachable = (o) => !o.dead && !o.buried && !(o.perch && o.perch.state !== 'walk');

// plants only come up through ground: never out of water or a wall
const soil = (world, x, y) => !(world.terrain.at(x, y + FEET) & (WALL | WATER));

// the middle of the thickest crowd of this side's enemies within `far` of him (the nearer of two alike)
function crowd(world, u, reach, far) {
  let spot = null;
  let best = 0;
  for (const o of world.units) {
    if (o.side === u.side || o.cloaked || !reachable(o) || o.vined || !soil(world, o.x, o.y) || Math.hypot(o.x - u.x, o.y - u.y) > far) continue;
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
    if (o.side === u.side || o.cloaked || o.dead || o.buried) continue;
    best = Math.min(best, Math.hypot(o.x - u.x, o.y - u.y));
  }
  return best;
};

// ---------------------------------------------------------------- calling up the plants
// enemies of this side that can be got at, within `far` of him, nearest first
function inReach(world, u, far) {
  const near = [];
  for (const o of world.units) {
    if (o.side === u.side || o.cloaked || !reachable(o) || !soil(world, o.x, o.y)) continue;
    const dist = Math.hypot(o.x - u.x, o.y - u.y);
    if (dist <= far) near.push({ o, dist });
  }
  return near.sort((a, b) => a.dist - b.dist).map((n) => n.o);
}

// the soil starts to crack under as many as `most` of them, each on their own, wherever they are
function stirVines(world, u) {
  const m = u.def.vines;
  const taken = new Set(world.drRoots.map((r) => r.prey));
  const prey = inReach(world, u, m.range).filter((o) => !taken.has(o) && !o.soapShield && !o.vined && !o.swept && !o.mired && !(o.drDry > world.clock) && o.popT == null).slice(0, m.most);
  for (const o of prey) world.drRoots.push({ prey: o, many: prey.length, x1: o.x, y1: o.y, age: 0, time: m.warn, seed: rand(0, TAU), side: u.side, owner: u, spec: m, crumb: 0 });
  if (prey.length && world.sfx) world.sfx('slam', prey[0].x);
  return prey.length;
}

function erupt(world, r) {
  const m = r.spec;
  const x = r.x1;
  const y = r.y1;
  scatter(world, x, y + FEET, 7, 65, EARTH, 'earth');
  scatter(world, x, y, 5, 55, LEAVES);
  // the one they came for, or else whoever has stepped onto the spot
  const free = (o) => reachable(o) && !o.soapShield && soil(world, o.x, o.y) && !o.vined && !o.swept && !o.mired && o.popT == null && Math.hypot(o.x - x, o.y - y) <= m.reach + o.def.radius;
  let got = free(r.prey) ? r.prey : null;
  if (!got) {
    world.eachEnemyNear(r.side, x, y, m.reach + 18, (o) => {
      if (!got && free(o) && !(o.drDry > world.clock)) got = o;
    });
  }
  if (!got) return;
  if (got.lamped) popLamp(world, got);
  else if (tooHeavy(got)) world.hurt(got, m.lash * rand(0.9, 1.1), got.x, got.y, 'magic', r.owner);
  else {
    interrupt(got);
    // the fewer he went for, the harder each of them is squeezed
    const squeeze = m.damage + (m.alone * (m.most - r.many)) / (m.most - 1);
    const v = { vine: true, o: got, squeeze, x: got.x, y: got.y, age: 0, tick: m.every, seed: rand(0, TAU), spec: m, side: r.side, owner: r.owner, wide: 4.5 + got.def.radius * 0.75, going: null };
    got.vined = v;
    got.kx = got.ky = 0;
    world.drVines.push(v);
  }
  if (world.sfx) world.sfx('hit', x);
}

// How the root stands at any moment: which way it points across the ground (`turn`), how far out its tip is (`out`),
// how high the tip is held (`lift`), how much of it is out of the ground (`grown`), how it is bent behind itself (`lag`)
// and how far round it has swept so far (`swept`)
const FLAT_SWING = 0.7; // the circle it sweeps is seen squashed, from where we are
const WOUND = 0.42; // how far further back it draws before it lets fly

function whipPose(w) {
  const m = w.spec;
  const from = w.aim - w.way * (m.arc / 2); // where it comes up pointing
  const start = from - w.way * WOUND;
  let t = w.age - m.rumble;
  const pose = { turn: from, out: m.reach * 0.3, lift: 30, grown: 0, lag: 0, swept: 0, start, sweeping: false };
  if (t < 0) return pose;
  if (t < m.rise) {
    const q = t / m.rise;
    pose.grown = q * (2 - q);
    return pose;
  }
  pose.grown = 1;
  t -= m.rise;
  if (t < m.wind) {
    const q = smooth(t / m.wind);
    pose.turn = from - w.way * WOUND * q;
    pose.out = m.reach * (0.3 + 0.26 * q);
    pose.lift = 30 - 5 * q;
    pose.lag = -0.3 * q;
    return pose;
  }
  t -= m.wind;
  const all = m.arc + WOUND;
  if (t < m.sweep) {
    const q = t / m.sweep;
    pose.sweeping = true;
    pose.swept = all * smooth(q);
    pose.turn = start + w.way * pose.swept;
    pose.out = m.reach * (0.56 + 0.44 * smooth(q * 3));
    pose.lift = 25 - 20 * smooth(q * 3);
    pose.lag = -0.3 * (1 - smooth(q * 4)) + 0.95 * Math.sin(Math.PI * Math.min(1, q * 1.15));
    return pose;
  }
  t -= m.sweep;
  pose.swept = all;
  pose.out = m.reach;
  pose.lift = 5;
  // it carries on a little past, and springs back
  const settle = Math.min(1, t / m.rest);
  pose.turn = start + w.way * all + w.way * 0.2 * Math.sin(Math.PI * settle);
  pose.lag = -0.35 * Math.sin(Math.PI * settle);
  t -= m.rest;
  if (t > 0) {
    const q = smooth(t / m.sink);
    pose.grown = 1 - q;
    pose.out = m.reach * (1 - 0.55 * q);
    pose.lift = 5 + 6 * Math.sin(Math.PI * q);
  }
  return pose;
}

const whipLife = (m) => m.rumble + m.rise + m.wind + m.sweep + m.rest + m.sink;

// where to send one: the enemy with the most others about them
function aimRoot(world, u) {
  const m = u.def.whip;
  const near = inReach(world, u, m.range);
  let best = null;
  for (const t of near) {
    let n = 0;
    let x = 0;
    let y = 0;
    for (const o of near) {
      if (Math.hypot(o.x - t.x, o.y - t.y) > m.reach * 0.75) continue;
      n++;
      x += o.x;
      y += o.y;
    }
    const score = n - Math.hypot(t.x - u.x, t.y - u.y) / 260;
    if (!best || score > best.score) best = { x: x / n, y: y / n, score };
  }
  return best;
}

function sendRoot(world, u) {
  const m = u.def.whip;
  const spot = aimRoot(world, u);
  if (!spot) return false;
  // it comes up between him and them, so that what it hits is thrown away from him
  const away = Math.atan2(spot.y - u.y, spot.x - u.x);
  let base = null;
  for (const [off, far] of [[0, 0.5], [0.9, 0.5], [-0.9, 0.5], [0, 0.2], [0, 0]]) {
    const x = clamp(spot.x - Math.cos(away + off) * m.reach * far, 8, world.w - 8);
    const y = clamp(spot.y - Math.sin(away + off) * m.reach * far, 10, world.h - 10);
    if (soil(world, x, y)) {
      base = { x, y };
      break;
    }
  }
  if (!base) return false;
  const aim = Math.hypot(spot.x - base.x, spot.y - base.y) > 4 ? Math.atan2((spot.y - base.y) / FLAT_SWING, spot.x - base.x) : away;
  world.drWhips.push({ whip: true, x: base.x, y: base.y, depth: base.y, aim, way: Math.random() < 0.5 ? -1 : 1, age: 0, up: false, swung: false, crumb: 0, seed: rand(0, TAU), hit: new Set(), spec: m, side: u.side, owner: u });
  if (world.sfx) world.sfx('slam', base.x);
  return true;
}

// mushrooms come up among the thickest crowd, one beside each of a few of them
function growShrooms(world, u) {
  const m = u.def.shrooms;
  const spot = crowd(world, u, m.radius, m.range);
  if (!spot) return false;
  const near = inReach(world, u, m.range + 30).sort((a, b) => Math.hypot(a.x - spot.x, a.y - spot.y) - Math.hypot(b.x - spot.x, b.y - spot.y));
  const placed = [];
  const plant = (x, y) => {
    if (placed.length >= m.count || x < 10 || x > world.w - 10 || y < 14 || y > world.h - 12 || !soil(world, x, y)) return;
    if (placed.some((p) => Math.hypot(p.x - x, p.y - y) < m.apart)) return;
    // (with a lot of them about already, this one makes do with fewer, bigger billows of gas)
    const p = { shroom: true, x, y, age: -placed.length * 0.16, risen: false, burst: false, tick: 0, seed: rand(0, TAU), few: world.drShrooms.length >= 8, spec: m, side: u.side, owner: u };
    placed.push(p);
    world.drShrooms.push(p);
  };
  // (just to his side of each, and a touch in front)
  for (const o of near) {
    if (Math.hypot(o.x - spot.x, o.y - spot.y) > m.radius * 2.2) break;
    plant(o.x - (o.x >= u.x ? 10 : -10), o.y + 2);
  }
  // any left over go round the edges of the crowd
  const turn = rand(0, TAU);
  for (let i = 0; i < 5; i++) plant(spot.x + Math.cos(turn + i * 2.4) * (m.apart + 3), spot.y + Math.sin(turn + i * 2.4) * (m.apart + 3) * 0.7);
  return placed.length > 0;
}

// he flings a seed pod at the thickest crowd; where it lands the brambles spring up
function throwPod(world, u) {
  const m = u.def.brambles;
  const spot = crowd(world, u, m.radius, m.range);
  if (!spot) return false;
  const x = clamp(spot.x, 14, world.w - 14);
  const y = clamp(spot.y, 18, world.h - 14);
  // (not on top of a patch that is already growing)
  if (!soil(world, x, y) || world.drBrambles.some((b) => Math.hypot(b.x - x, b.y - y) < m.radius * 0.8 && b.age - m.fly < m.grow + m.life)) return false;
  // a ring of vines round the edge, each sweeping sideways along the ring over its neighbour (alternate ones the other way, so they
  // weave), and a few across the middle to knot it all together
  // (the outer ring, a second ring inside it, and the rest across the middle, so the whole patch is packed with vines)
  const stems = [];
  const outer = Math.round(m.stems * 0.42);
  const mid = Math.round(m.stems * 0.33);
  const turn = rand(0, TAU);
  for (let i = 0; i < m.stems; i++) {
    const layer = i < outer ? 0 : i < outer + mid ? 1 : 2;
    const n0 = layer === 0 ? outer : mid;
    const k = layer === 0 ? i : i - outer;
    const a = layer === 2 ? rand(0, TAU) : turn + layer * 0.5 + (k / n0) * TAU + rand(-0.12, 0.12);
    const r = layer === 0 ? 0.82 + rand(-0.06, 0.06) : layer === 1 ? 0.52 + rand(-0.06, 0.06) : rand(0.05, 0.3);
    const c = Math.cos(a);
    const n = Math.sin(a);
    const inner = layer === 2;
    stems.push({
      bx: c * r,
      by: n * r * 0.6,
      // which way along the ring it sweeps, and which way is towards the middle (as seen on screen)
      tx: inner ? rand(-1, 1) : -n,
      ty: inner ? rand(-0.5, 0.5) : c * 0.6,
      ix: inner ? rand(-1, 1) : -c,
      iy: inner ? 0 : -n * 0.6,
      high: inner ? rand(12, 16) : rand(8, 13),
      reach: rand(8, 12),
      thick: rand(3.2, 3.8),
      late: rand(0, 0.35),
      flip: inner ? (Math.random() < 0.5 ? -1 : 1) : k % 2 ? 1 : -1,
    });
  }
  stems.sort((p, q) => p.by - q.by);
  world.drBrambles.push({ bramble: true, sx: u.x + u.facing * 5, sy: u.y, x, y, age: 0, landed: false, withered: false, tick: 0, seed: rand(0, TAU), stems, spec: m, side: u.side, owner: u });
  if (world.sfx) world.sfx('whoosh', u.x);
  return true;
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
  u.whipCd = (u.whipCd === undefined ? d.whip.first : u.whipCd) - dt;
  u.shroomCd = (u.shroomCd === undefined ? d.shrooms.first : u.shroomCd) - dt;
  u.bramCd = (u.bramCd === undefined ? d.brambles.first : u.bramCd) - dt;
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
    // the plants see to themselves: no stopping and no casting. One kind at a time, a moment apart, so that each can be
    // seen for what it is
    u.plantGap = (u.plantGap || 0) - dt;
    if (u.plantGap <= 0) {
      const wait = (key, done, spec) => {
        u[key] = done ? rand(spec.cooldown[0], spec.cooldown[1]) : 0.3;
        if (done) u.plantGap = d.apart;
        return done;
      };
      if (!(u.whipCd <= 0 && wait('whipCd', sendRoot(world, u), d.whip))) {
        if (!(u.vineCd <= 0 && wait('vineCd', stirVines(world, u) > 0, d.vines))) {
          if (!(u.shroomCd <= 0 && wait('shroomCd', growShrooms(world, u), d.shrooms))) {
            if (u.bramCd <= 0) wait('bramCd', throwPod(world, u), d.brambles);
          }
        }
      }
    }
  } else world.marchStep(u, dt, speed * 0.85);
  if (u.moving) u.anim += dt * 7.3;
  u.pose = u.target || u.moving ? Math.min(1, u.pose + dt * 6) : Math.max(0, u.pose - dt * 5);
}

// ---------------------------------------------------------------- the plants at work
function loosen(world, v) {
  const o = v.o;
  if (o.vined === v) {
    o.vined = null;
    // (the holding goes with the vines: no stars flashing up for an instant as they let go)
    if (o.dazed <= 0.1) o.dazed = 0;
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
    world.hurt(o, v.squeeze * rand(0.9, 1.1), o.x, o.y, 'poison', v.owner);
    scatter(world, o.x, o.y - 2, 2, 35, LEAVES);
  }
  return true;
}

// the soil cracking before vines come through it
function stirring(world, r, dt) {
  r.age += dt;
  // (the cracks keep under their feet as they go)
  const o = r.prey;
  if (reachable(o)) {
    const dist = Math.hypot(o.x - r.x1, o.y - r.y1);
    const step = Math.min(dist, r.spec.follow * dt);
    if (dist > 0.5) {
      const nx = r.x1 + ((o.x - r.x1) / dist) * step;
      const ny = r.y1 + ((o.y - r.y1) / dist) * step;
      if (soil(world, nx, ny)) {
        r.x1 = nx;
        r.y1 = ny;
      }
    }
  }
  r.crumb -= dt;
  if (r.crumb <= 0) {
    r.crumb = 0.1;
    scatter(world, r.x1 + rand(-8, 8), r.y1 + FEET + rand(-2, 2), 1, 28, EARTH, 'earth');
  }
  if (r.age < r.time) return true;
  erupt(world, r);
  return false;
}

// The root: the ground heaves, it breaks out, draws back and sweeps round, catching each one it passes (once)
function lashing(world, w, dt) {
  w.age += dt;
  const m = w.spec;
  w.crumb -= dt;
  const pose = whipPose(w);
  // (when its end is toward the front it is drawn over those it passes in front of, and behind those beyond it)
  const reachY = Math.sin(pose.turn) * pose.out * FLAT_SWING;
  w.depth = w.y + (reachY > 0 ? reachY : reachY * 0.5) + 0.3;
  if (w.age < m.rumble) {
    if (w.crumb <= 0) {
      w.crumb = 0.07;
      scatter(world, w.x + rand(-8, 8), w.y + FEET + rand(-2, 2), 2, 30, EARTH, 'earth');
    }
    return true;
  }
  if (!w.up) {
    w.up = true;
    scatter(world, w.x, w.y + FEET, 14, 80, EARTH, 'earth');
    scatter(world, w.x, w.y - 4, 6, 55, LEAVES);
    if (world.sfx) world.sfx('smash', w.x);
  }
  if (pose.sweeping) {
    if (!w.swung) {
      w.swung = true;
      if (world.sfx) world.sfx('whoosh', w.x);
    }
    if (w.crumb <= 0) {
      w.crumb = 0.035;
      scatter(world, w.x + Math.cos(pose.turn) * pose.out * 0.9, w.y + FEET + Math.sin(pose.turn) * pose.out * 0.9 * FLAT_SWING, 2, 45, EARTH, 'earth');
    }
    world.eachEnemyNear(w.side, w.x, w.y, m.reach + 24, (o) => {
      if (!reachable(o) || w.hit.has(o)) return;
      const dx = o.x - w.x;
      const dy = (o.y - w.y) / FLAT_SWING;
      const far = Math.hypot(dx, dy);
      if (far > pose.out + o.def.radius) return;
      // how far round from where it began they are, going the way it swings
      const there = Math.atan2(dy, dx);
      let round = ((there - pose.start) * w.way) % TAU;
      if (round < 0) round += TAU;
      const wide = Math.atan2(o.def.radius + 4, Math.max(far, 6));
      if (round > pose.swept + wide && round < TAU - wide) return;
      w.hit.add(o);
      // (so soon after another druid's root it hits less hard: a crowd of druids can't pile it all onto one)
      const less = o.drStab > world.clock && o.drStabBy !== w.owner ? m.stack : 1;
      o.drStab = world.clock + m.again;
      o.drStabBy = w.owner;
      if (!o.def.noKnock && !o.vined) {
        // flung outward, and along the way the root is going
        const kx = Math.cos(there) - Math.sin(there) * w.way * 0.7;
        const ky = (Math.sin(there) + Math.cos(there) * w.way * 0.7) * FLAT_SWING;
        const len = Math.hypot(kx, ky) || 1;
        o.kx += (kx / len) * m.knock;
        o.ky += (ky / len) * m.knock;
      }
      scatter(world, o.x, o.y - 3, 5, 60, SPLINTER, 'earth');
      world.hurt(o, m.damage * less * rand(0.9, 1.1), o.x, o.y, undefined, w.owner);
      if (world.sfx) world.sfx('hit', o.x);
    });
  }
  if (w.age < whipLife(m)) return true;
  scatter(world, w.x, w.y + FEET, 8, 40, EARTH, 'earth');
  return false;
}

// One mushroom: up it pops, swells, and lets go (at `swell`), breathing gas out for `cloud` seconds. Then it takes
// `sink` seconds to go back down into the ground
function puffing(world, p, dt) {
  p.age += dt;
  if (p.age < 0) return true;
  const m = p.spec;
  if (!p.risen) {
    p.risen = true;
    scatter(world, p.x, p.y + FEET, 7, 55, EARTH, 'earth');
    if (world.sfx) world.sfx('whoosh', p.x);
  }
  if (!p.burst) {
    if (p.age < m.swell) return true;
    p.burst = true;
    p.tick = m.every;
    scatter(world, p.x, p.y + FEET - 11, 7, 75, SPORES, 'spore');
    world.eachEnemyNear(p.side, p.x, p.y, m.radius + 20, (o) => {
      if (!reachable(o) || Math.hypot(o.x - p.x, o.y - p.y) > m.radius + o.def.radius) return;
      // (and likewise for another druid's mushrooms going off about them just after)
      const less = o.drBurst > world.clock && o.drBurstBy !== p.owner ? m.stack : 1;
      o.drBurst = world.clock + m.again;
      o.drBurstBy = p.owner;
      world.hurt(o, m.burst * less * rand(0.9, 1.1), o.x, o.y, 'magic', p.owner);
    });
    if (world.sfx) world.sfx('smash', p.x);
    return true;
  }
  const since = p.age - m.swell;
  // (it throws up earth as it screws its way down, and lets out one last puff as the ground closes over it)
  if (since >= m.cloud + m.sink * 0.34 && since < m.cloud + m.sink * 0.82) {
    p.crumb = (p.crumb || 0) - dt;
    if (p.crumb <= 0) {
      p.crumb = 0.07;
      scatter(world, p.x + rand(-7, 7), p.y + FEET, 2, 38, EARTH, 'earth');
    }
  }
  if (since >= m.cloud + m.sink) {
    scatter(world, p.x, p.y + FEET - 2, 4, 35, EARTH, 'earth');
    scatter(world, p.x, p.y + FEET - 4, 5, 45, SPORES, 'spore');
    return false;
  }
  p.tick -= dt;
  if (p.tick <= 0 && since < m.cloud - 0.3) {
    p.tick = m.every;
    world.eachEnemyNear(p.side, p.x, p.y, m.radius + 20, (o) => {
      // (standing where two clouds lie over one another is no worse than standing in one)
      if (!reachable(o) || o.drSpore > world.clock || Math.hypot(o.x - p.x, o.y - p.y) > m.radius + o.def.radius) return;
      o.drSpore = world.clock + m.every * 0.9;
      world.hurt(o, m.spore * rand(0.9, 1.1), o.x, o.y, 'poison', p.owner);
    });
  }
  return true;
}

// the pod in the air, then the patch: false once it has shrivelled away
function tangling(world, b, dt) {
  b.age += dt;
  const m = b.spec;
  if (!b.landed) {
    if (b.age < m.fly) return true;
    b.landed = true;
    scatter(world, b.x, b.y + FEET, 9, 70, EARTH, 'earth');
    scatter(world, b.x, b.y - 2, 8, 65, LEAVES);
    if (world.sfx) world.sfx('slam', b.x);
  }
  const t = b.age - m.fly;
  if (t >= m.grow + m.life + m.wither) return false;
  if (t >= m.grow + m.life) {
    if (!b.withered) {
      b.withered = true;
      scatter(world, b.x, b.y - 3, 14, 40, LEAVES);
    }
    return true;
  }
  if (t < 0.12) return true;
  // whoever is in it is slowed: what they would have moved this frame, they move only `slow` of
  const inside = (o) => {
    const dx = (o.x - b.x) / (m.radius + o.def.radius * 0.5);
    const dy = (o.y - b.y) / ((m.radius + o.def.radius * 0.5) * 0.62);
    return dx * dx + dy * dy <= 1;
  };
  const near = (o) => reachable(o) && !o.def.flying && !(o.alt > 0.5) && !o.vined && !o.swept && inside(o);
  world.eachEnemyNear(b.side, b.x, b.y, m.radius + 24, (o) => {
    if (!near(o) || o.brClock === world.clock) return;
    if (o.brT !== undefined && world.clock - o.brT < dt * 2.5 + 0.001) {
      o.x = o.brX + (o.x - o.brX) * m.slow;
      o.y = o.brY + (o.y - o.brY) * m.slow;
    }
    o.brX = o.x;
    o.brY = o.y;
    o.brT = world.clock;
    o.brClock = world.clock;
  });
  b.tick -= dt;
  if (b.tick <= 0) {
    b.tick = m.every;
    world.eachEnemyNear(b.side, b.x, b.y, m.radius + 24, (o) => {
      // (standing in two patches is no worse than standing in one)
      if (!near(o) || o.drPrick > world.clock) return;
      o.drPrick = world.clock + m.every * 0.9;
      scatter(world, o.x, o.y - 2, 2, 35, LEAVES);
      world.hurt(o, m.prick * rand(0.9, 1.1), o.x, o.y, undefined, b.owner);
    });
  }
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
  if (world.drRoots.length) world.drRoots = world.drRoots.filter((r) => stirring(world, r, dt));
  if (world.drVines.length) world.drVines = world.drVines.filter((v) => gripping(world, v, dt));
  if (world.drWhips.length) world.drWhips = world.drWhips.filter((w) => lashing(world, w, dt));
  if (world.drShrooms.length) world.drShrooms = world.drShrooms.filter((p) => puffing(world, p, dt));
  if (world.drWalls.length) world.drWalls = world.drWalls.filter((w) => standing(world, w, dt));
  if (world.drBrambles.length) world.drBrambles = world.drBrambles.filter((b) => tangling(world, b, dt));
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
function tendril(ctx, c, thick, upTo, fill = STEM, thin = 0.22, lite = STEM_LITE, line = FINE * 1.7) {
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
  ctx.lineWidth = line;
  ctx.lineJoin = 'round';
  ctx.stroke(); // (stroked first and filled over, so that half the line shows, outside the shape)
  ctx.fill();
  ctx.strokeStyle = lite;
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

// ---------------------------------------------------------------- the root and the mushrooms
const smooth = (q) => {
  const c = q < 0 ? 0 : q > 1 ? 1 : q;
  return c * c * (3 - 2 * c);
};

// broken earth heaped round the near side of a hole: a ragged row of clods
function clods(ctx, x, ground, wide, grown) {
  if (grown <= 0.05) return;
  ctx.strokeStyle = INK;
  ctx.lineWidth = FINE;
  ctx.lineJoin = 'round';
  for (const [dx, dy, w, h, turn] of [[-8, 0.2, 2.6, 1.8, 0.5], [7.8, 0, 2.8, 1.9, -0.3], [-4.4, 1.6, 3.2, 2.2, -0.4], [4.2, 1.7, 3, 2.1, 0.7], [-0.4, 2.4, 3.7, 2.2, 0.15]]) {
    ctx.beginPath();
    for (let n = 0; n < 6; n++) {
      const a = turn + (n / 6) * TAU;
      const far = n % 2 ? 0.82 : 1.12;
      const px = x + (dx + Math.cos(a) * w * far) * grown * wide;
      const py = ground + (dy + Math.sin(a) * h * far) * grown * wide;
      if (n) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = dy > 1 ? '#96683f' : '#7d542f';
    ctx.fill();
    ctx.stroke();
  }
}

function hole(ctx, x, ground, wide, grown) {
  if (grown <= 0.05) return;
  ctx.fillStyle = '#4a2e18';
  ctx.beginPath();
  ctx.ellipse(x, ground, wide * grown, wide * grown * 0.34, 0, 0, TAU);
  ctx.fill();
}

const ROOT = { bark: '#946235', lite: '#c99c67', dark: '#66401f' };

export function drawWhipUnit(ctx, dpr, w) {
  const m = w.spec;
  if (w.age < m.rumble) return; // still only the ground cracking, which is drawn under everyone
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const pose = whipPose(w);
  const x = w.x;
  const ground = w.y + FEET + 1;
  // the broken ground it stands in, which closes as it goes
  const open = Math.min(1, (whipLife(m) - w.age) / 0.14);
  hole(ctx, x, ground, 11.5, open);
  if (pose.grown > 0.03) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // a point so far round the swing, so far out, so high off the ground
    const at = (turn, out, lift) => [x + Math.cos(turn) * out, ground + Math.sin(turn) * out * FLAT_SWING - lift];
    // the rush of it through the air behind it, while it sweeps
    if (pose.sweeping) {
      const tail = Math.min(2.1, pose.swept);
      const speed = Math.sin(Math.PI * Math.min(1, (pose.swept / (m.arc + WOUND)) * 1.05));
      for (const [far, wide, alpha] of [[1.01, 4.6, 0.75], [0.8, 3.2, 0.5]]) {
        for (let part = 0; part < 4; part++) {
          ctx.strokeStyle = `rgba(214, 178, 128, ${alpha * speed * ((part + 1) / 4)})`;
          ctx.lineWidth = wide * (0.4 + 0.6 * ((part + 1) / 4));
          ctx.beginPath();
          for (let i = 0; i <= 5; i++) {
            const back = tail * (1 - (part + i / 5) / 4);
            const [px, py] = at(pose.turn - w.way * (back + 0.12), pose.out * far, pose.lift + 1);
            if (i) ctx.lineTo(px, py);
            else ctx.moveTo(px, py);
          }
          ctx.stroke();
        }
      }
    }
    // the root: straight up out of the ground, then over and away to its end, which trails behind as it swings
    const rise = 0.35 + 0.65 * pose.grown;
    const [mx, my] = at(pose.turn - w.way * pose.lag, pose.out * 0.62, (pose.lift * 0.4 + 17) * rise);
    const [ex, ey] = at(pose.turn, pose.out * 0.95, pose.lift * rise);
    const curve = [x, ground + 3, x, ground - 24 * rise, mx, my, ex, ey];
    const pts = tendril(ctx, curve, 15 * (0.55 + 0.45 * pose.grown), pose.grown, ROOT.bark, 0.2, ROOT.lite, EDGE * 2);
    if (pts.length > 12) {
      // little side roots coming off it, a leaf or two, and the grain of its bark
      for (const [i, side, long] of [[6, 1, 9], [11, -1, 7.4]]) {
        const [px, py, nx, ny] = pts[i];
        const tx = px + nx * side * long;
        const ty = py + ny * side * long;
        tendril(ctx, [px, py, px + nx * side * long * 0.5, py + ny * side * long * 0.5, tx - ny * 2.4, ty + nx * 2.4, tx - ny * 4.6 * side, ty + nx * 4.6 * side], 3.6, 1, ROOT.bark, 0.25, ROOT.lite, EDGE * 1.7);
      }
      drawLeaf(ctx, pts[9][0], pts[9][1], Math.atan2(pts[9][3], pts[9][2]) - 0.5, 8, 3.2, LEAVES[0]);
      drawLeaf(ctx, pts[14][0], pts[14][1], Math.atan2(-pts[14][3], -pts[14][2]) + 0.5, 7, 2.8, LEAVES[2]);
      ctx.strokeStyle = ROOT.dark;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const [i, off] of [[2, -0.2], [5, 0.16], [8, -0.12], [12, 0.1]]) {
        const [ax, ay, nx, ny] = pts[i];
        const [bx, by, nx2, ny2] = pts[i + 2];
        const half = 7.2 * (1 - 0.8 * (i / 18));
        ctx.moveTo(ax + nx * half * off * 2, ay + ny * half * off * 2);
        ctx.lineTo(bx + nx2 * half * off, by + ny2 * half * off);
      }
      ctx.stroke();
      // the little curl at its very end
      if (pose.grown > 0.96) {
        const [tx, ty] = pts[pts.length - 1];
        const [px, py] = pts[pts.length - 4];
        const len = Math.hypot(tx - px, ty - py) || 1;
        const fx = (tx - px) / len;
        const fy = (ty - py) / len;
        const turn = -w.way;
        tendril(ctx, [tx - fx, ty - fy, tx + fx * 6, ty + fy * 6, tx + fx * 5 - fy * turn * 6, ty + fy * 5 + fx * turn * 6, tx - fy * turn * 4.4, ty + fx * turn * 4.4], 2.9, 1, ROOT.bark, 0.3, ROOT.lite, EDGE * 1.7);
      }
    }
    ctx.restore();
  }
  clods(ctx, x, ground, 1.35, open);
}

// a toadstool: cream stalk, gills, and a round violet cap with pale green spots. `plump` swells the cap, `flat` squashes
// it down (or, below nothing, draws it up tall); `squat` squashes the whole of it, stalk and all
function toadstool(ctx, x, foot, size, plump, flat, lean, squat = 0, fold = 0) {
  ctx.save();
  ctx.translate(x, foot);
  ctx.rotate(lean);
  ctx.scale(size * (1 + squat * 0.22), size * (1 - squat * 0.3));
  ctx.lineJoin = 'round';
  // the stalk, wider at its foot
  ctx.beginPath();
  ctx.moveTo(-3.6, 1.5);
  ctx.bezierCurveTo(-4.4, -2.4, -2, -4.6, -2.3, -9);
  ctx.lineTo(2.3, -9);
  ctx.bezierCurveTo(2, -4.6, 4.4, -2.4, 3.6, 1.5);
  ctx.closePath();
  ctx.fillStyle = '#f1e2c2';
  ctx.fill();
  ctx.fillStyle = 'rgba(176, 138, 92, 0.38)';
  ctx.beginPath();
  ctx.moveTo(0.8, -9);
  ctx.bezierCurveTo(0.6, -4.6, 2.6, -2.4, 1.8, 1.5);
  ctx.lineTo(3.6, 1.5);
  ctx.bezierCurveTo(4.4, -2.4, 2, -4.6, 2.3, -9);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-3.6, 1.5);
  ctx.bezierCurveTo(-4.4, -2.4, -2, -4.6, -2.3, -9);
  ctx.moveTo(2.3, -9);
  ctx.bezierCurveTo(2, -4.6, 4.4, -2.4, 3.6, 1.5);
  ctx.strokeStyle = INK;
  ctx.lineWidth = EDGE / size;
  ctx.stroke();
  // the cap
  ctx.translate(0, -8.6 + flat * 2.2);
  ctx.scale(plump * (1 + flat * 0.35) * (1 - fold * 0.46), plump * (1 - flat * 0.55) * (1 + fold * 0.16));
  const edge = EDGE / (size * plump);
  // its underside, with the gills
  ctx.beginPath();
  ctx.ellipse(0, 0, 8.6, 2.5, 0, 0, TAU);
  ctx.fillStyle = '#e9d6f2';
  ctx.fill();
  ctx.strokeStyle = '#9a72b8';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (let n = -3; n <= 3; n++) {
    ctx.moveTo(n * 0.8, 0.2);
    ctx.lineTo(n * 2.5, 2.3 - Math.abs(n) * 0.3);
  }
  ctx.stroke();
  const dome = () => {
    ctx.beginPath();
    ctx.moveTo(-9.4, 0.2);
    ctx.bezierCurveTo(-9.6, -6.4, -5, -10.2, 0, -10.2);
    ctx.bezierCurveTo(5, -10.2, 9.6, -6.4, 9.4, 0.2);
    ctx.quadraticCurveTo(0, 2.2, -9.4, 0.2);
    ctx.closePath();
  };
  dome();
  ctx.fillStyle = '#8a48c2';
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#a966de';
  ctx.beginPath();
  ctx.ellipse(-1.8, -6, 7, 4.6, -0.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#d6f26e';
  for (const [dx, dy, rx, ry] of [[-4.8, -4.2, 2, 1.6], [1.4, -7.4, 2.3, 1.7], [5.6, -2.8, 1.7, 1.5], [-0.6, -1.7, 1.2, 0.9], [-7.8, -0.9, 1.2, 1]]) {
    ctx.beginPath();
    ctx.ellipse(dx, dy, rx, ry, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  dome();
  ctx.strokeStyle = INK;
  ctx.lineWidth = edge;
  ctx.stroke();
  ctx.restore();
}

// gas goes out in waves, one every WAVE seconds, the first the biggest
const WAVE = 0.24;
const waves = (m) => Math.floor((m.cloud - 0.4) / WAVE) + 1;

// How the mushroom is holding itself `since` it let go: it crushes right down, springs up tall, pumps with every wave of
// gas like a pair of bellows, going slack as it empties. Then it droops, draws itself up as its cap folds shut like an
// umbrella, and wriggles and screws itself down into the ground
function shroomPose(p) {
  const m = p.spec;
  const since = p.age - m.swell;
  const pose = { flat: 0, squat: 0, slack: 0, fold: 0, lean: 0, down: 0, glow: 0, closing: 0, poof: 0 };
  if (since < 0) return pose;
  if (since < 0.1) pose.flat = 0.95 * smooth(since / 0.1);
  else if (since < 0.5) {
    const q = (since - 0.1) / 0.4;
    pose.flat = 0.95 * (1 - q) ** 2 * Math.cos(q * Math.PI * 1.5);
  }
  pose.squat = Math.max(-0.3, pose.flat * 0.7);
  const n = Math.floor(since / WAVE);
  if (n > 0 && n < waves(m)) {
    const bump = Math.sin(Math.PI * Math.min(1, (since / WAVE - n) / 0.65));
    pose.flat += bump * 0.34;
    pose.squat += bump * 0.2;
    pose.glow = bump;
  } else if (n === 0) pose.glow = 1 - since / WAVE;
  pose.slack = smooth(since / m.cloud);
  const q = clamp((since - m.cloud) / m.sink, 0, 1);
  if (q > 0) {
    const sag = smooth(q / 0.18);
    pose.fold = smooth((q - 0.17) / 0.19);
    pose.down = smooth((q - 0.34) / 0.48);
    pose.flat += sag * 0.4 * (1 - pose.fold);
    pose.squat += sag * 0.18 * (1 - pose.fold) - pose.fold * 0.2 * (1 - pose.down);
    pose.lean = Math.sin(pose.down * TAU * 1.75) * 0.28 * (1 - pose.down * 0.35);
    pose.closing = smooth((q - 0.83) / 0.1);
    pose.poof = clamp((q - 0.82) / 0.18, 0, 1);
  }
  return pose;
}

export function drawShroomUnit(ctx, dpr, p) {
  if (p.age < 0) return;
  const m = p.spec;
  const since = p.age - m.swell;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const x = p.x;
  const ground = p.y + FEET + 1;
  const pop = Math.min(1.12, spring(Math.min(1, p.age / 0.28)));
  // it swells, heaving a little more each time, until it can hold no more
  const full = smooth((p.age - 0.24) / (m.swell - 0.24));
  const heave = since < 0 ? Math.sin(p.age * 17) * 0.045 * full : 0;
  const pose = shroomPose(p);
  const open = Math.min(1, p.age / 0.06) * (1 - pose.closing);
  // the gas on the far side of it
  gas(ctx, p, false);
  hole(ctx, x, ground, 8.6, open);
  churn(ctx, x, ground, pose.down, false);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 30, ground - 60, 60, 60.6);
  ctx.clip();
  const size = m.size * (0.35 + 0.65 * pop);
  const drop = (1 - pop) * 9 + pose.down * 24;
  const plump = 1 + full * 0.26 - pose.slack * 0.2 + heave;
  // a little one beside it
  toadstool(ctx, x + 7.2, ground + drop * 0.7, size * 0.5, 1 + full * 0.12 - pose.slack * 0.1, pose.flat * 0.7, 0.28 - pose.lean * 0.8, pose.squat * 0.7, pose.fold);
  toadstool(ctx, x - 0.6, ground + drop, size, plump, pose.flat, -0.05 + pose.lean, pose.squat, pose.fold);
  // the light of the gas pouring out from under its cap
  if (pose.glow > 0.02) {
    const r = 11 * size;
    ctx.globalAlpha = 0.75 * pose.glow;
    ctx.drawImage(puff('pale'), x - 0.6 - r, ground - 9.5 * size - r * 0.36, r * 2, r * 0.72);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  clods(ctx, x, ground, 0.9 * (1 + 0.12 * Math.sin(Math.PI * pose.down)), open);
  churn(ctx, x, ground, pose.down, true);
  // the ground shuts over it, and the last of its breath pops out
  if (pose.poof > 0 && pose.poof < 1) {
    const q = pose.poof;
    const fade = 1 - q;
    for (const [dx, up, kind] of [[-5, 7, 'violet'], [0, 13, 'lime'], [5, 8, 'violet']]) stamp(ctx, kind, x + dx * (0.4 + q), ground - 2 - up * q, 3 + 5 * q, 0.8 * fade);
    ctx.globalAlpha = 1;
  }
}

// the seed pod in flight, or the patch of brambles with every stem at its own stage of springing up
export function drawBrambleUnit(ctx, dpr, b) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const m = b.spec;
  if (!b.landed) {
    const q = clamp(b.age / m.fly, 0, 1);
    const gx = b.sx + (b.x - b.sx) * q;
    const gy = b.sy + (b.y - b.sy) * q + FEET;
    const high = 8 * (1 - q) + 30 * 4 * q * (1 - q);
    // its shadow, then the pod, turning over as it goes
    ctx.fillStyle = 'rgba(30, 36, 60, 0.18)';
    ctx.beginPath();
    ctx.ellipse(gx, gy, 3.4, 1.2, 0, 0, TAU);
    ctx.fill();
    ctx.save();
    ctx.translate(gx, gy - high);
    ctx.rotate(q * 14 + b.seed);
    for (const a of [0, 1.05, 2.1, 3.15, 4.2, 5.25]) {
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 2.4, Math.sin(a) * 2.4);
      ctx.lineTo(Math.cos(a) * 4.3, Math.sin(a) * 4.3);
      ctx.lineTo(Math.cos(a + 0.34) * 2.4, Math.sin(a + 0.34) * 2.4);
      ctx.fillStyle = '#e8d9a8';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = FINE * 0.7;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.1, 2.5, 0, 0, TAU);
    ctx.fillStyle = '#7c5a3a';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = FINE;
    ctx.stroke();
    ctx.restore();
    return;
  }
  const t = b.age - m.fly;
  const wither = smooth((t - m.grow - m.life) / m.wither);
  const ground = b.y + FEET + 1;
  const R = m.radius;
  // the broken earth it burst out of, settling as the brambles come up
  mound(ctx, b.x, ground, 9, (1 - smooth(t / (m.grow * 1.6))) * (1 - wither));
  ctx.lineCap = 'round';
  for (const s of b.stems) {
    const up = smooth((t - s.late * m.grow) / (m.grow * 0.65)) * (1 - wither);
    if (up <= 0.03) continue;
    const x0 = b.x + s.bx * R;
    const y0 = ground + s.by * R;
    const d = s.flip;
    const L = s.reach;
    // drawn exactly like the vines that grab: it rushes up out of the ground in an S, swinging out and then back in over its
    // neighbour, and curls over at the tip
    const pts = tendril(
      ctx,
      [
        x0, y0,
        x0 + d * s.tx * L * 0.3 - s.ix * L * 0.9, y0 - s.high * 0.5 + d * s.ty * L * 0.3 - s.iy * L * 0.9,
        x0 + d * s.tx * L * 1.1 + s.ix * L * 1.0, y0 - s.high * 1.0 + d * s.ty * L * 1.1 + s.iy * L * 1.0,
        x0 + d * s.tx * L * 1.5 - s.ix * L * 0.5, y0 - s.high * 0.55 + d * s.ty * L * 1.5 - s.iy * L * 0.5,
      ],
      s.thick,
      up
    );
    if (pts.length > 12) {
      for (let i = 4, side = d; i < pts.length - 2; i += 4, side = -side) thorn(ctx, pts[i], side, 0.75);
      drawLeaf(ctx, pts[6][0], pts[6][1], d > 0 ? -0.35 : Math.PI + 0.35, 5.6 * up, 2.2 * up, LEAVES[0]);
      drawLeaf(ctx, pts[14][0], pts[14][1], d > 0 ? Math.PI + 0.6 : -0.6, 4 * up, 1.6 * up, LEAVES[2]);
    }
  }
}

// the loose earth wheeling round the hole as it screws itself down; `front` picks the half in front of it
function churn(ctx, x, ground, down, front) {
  if (down <= 0.02 || down >= 0.98) return;
  const strength = Math.sin(Math.PI * down);
  const wide = 13 - 4 * down;
  ctx.lineJoin = 'round';
  const thick = 2.2 * Math.min(1, strength * 1.5);
  for (let n = 0; n < 3; n++) {
    // each streak is one smooth shape, thin at its tail and thick at its head, cut off where it goes behind
    const from = down * TAU * 2.4 + (n / 3) * TAU;
    const edges = [[], []];
    const flush = () => {
      if (edges[0].length > 1) {
        ctx.beginPath();
        edges[0].concat(edges[1].reverse()).forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
        ctx.closePath();
        ctx.fillStyle = '#a9794c';
        ctx.strokeStyle = INK;
        ctx.lineWidth = FINE * 1.3;
        ctx.stroke();
        ctx.fill();
      }
      edges[0] = [];
      edges[1] = [];
    };
    for (let i = 0; i <= 14; i++) {
      const a = from + (i / 14) * 1.4;
      if (Math.sin(a) >= 0 !== front) {
        flush();
        continue;
      }
      const half = (thick / 2) * Math.sin(Math.PI * Math.min(1, (i / 14) * 0.86 + 0.02));
      edges[0].push([x + Math.cos(a) * (wide + half), ground + 0.6 + Math.sin(a) * (wide + half) * 0.4]);
      edges[1].push([x + Math.cos(a) * (wide - half), ground + 0.6 + Math.sin(a) * (wide - half) * 0.4]);
    }
    flush();
  }
}

// soft round puffs, each colour made once and stamped wherever it is wanted
const PUFFS = { lime: ['188, 226, 66', '168, 208, 70'], violet: ['172, 112, 218', '150, 96, 200'], pale: ['240, 255, 176', '214, 244, 120'] };
const puffPictures = {};
function puff(kind) {
  if (puffPictures[kind]) return puffPictures[kind];
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const [mid, rim] = PUFFS[kind];
  const f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  f.addColorStop(0, `rgba(${mid}, 0.95)`);
  f.addColorStop(0.62, `rgba(${rim}, 0.62)`);
  f.addColorStop(1, `rgba(${rim}, 0)`);
  g.fillStyle = f;
  g.fillRect(0, 0, 64, 64);
  puffPictures[kind] = c;
  return c;
}

const stamp = (ctx, kind, x, y, r, alpha) => {
  if (alpha <= 0.01) return;
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.drawImage(puff(kind), x - r, y - r * 0.74, r * 2, r * 1.48);
};

// The gas: each wave rolls out from under the cap in every direction at once, billowing as it goes and swirling round,
// with a pale curl of it trailing behind every other billow. `front` picks the half that is nearer than the mushroom
function gas(ctx, p, front) {
  const m = p.spec;
  const since = p.age - m.swell;
  if (since < 0) return;
  const x = p.x;
  const ground = p.y + FEET + 1;
  const last = waves(m);
  ctx.save();
  // (square-cut ends, so that where one see-through length of a wisp meets the next there is no dot)
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  for (let k = 0; k < last; k++) {
    const age = since - k * WAVE;
    const life = k ? 0.95 : 1.15;
    if (age <= 0 || age >= life) continue;
    const q = age / life;
    const many = p.few ? (k ? 5 : 7) : k ? 7 : 10;
    const fat = p.few ? 1.16 : 1;
    const reach = m.radius * (k ? 1 : 1.18);
    const born = Math.min(1, age / 0.07);
    // where one billow of this wave is when it has gone `t` of its way out
    const at = (n, t) => {
      const out = 1 - (1 - t) ** 3;
      const a = p.seed + (n / many) * TAU + k * 0.47 + out * 1.35;
      const far = 5 + (reach - 5) * out;
      return [x + Math.cos(a) * far, ground - 9.5 + 4.5 * out - t * t * 6 + Math.sin(a) * far * 0.5, Math.sin(a), out];
    };
    for (let n = 0; n < many; n++) {
      const [px, py, side, out] = at(n, q);
      if (side >= 0 !== front) continue;
      const r = ((k ? 3.4 : 4.6) + (k ? 6.8 : 9) * out) * fat;
      const alpha = born * (1 - q) ** 0.9;
      const kind = (n + k) % 3 === 0 ? 'violet' : 'lime';
      // (thinner on the near side, where it lies over whoever is standing in it)
      stamp(ctx, kind, px, py, r, (front ? 0.46 : 0.66) * alpha);
      stamp(ctx, 'pale', px - r * 0.18, py - r * 0.24, r * 0.5, (front ? 0.34 : 0.5) * alpha);
      if (n % 2) continue;
      // a wisp drawn out behind it, thickening toward its head, where it rolls over into a curl
      const line = [];
      for (let i = 0; i <= 6; i++) line.push(at(n, Math.max(0, q - 0.3 * (1 - i / 6))));
      let [hx, hy] = line[6];
      let heading = Math.atan2(hy - line[5][1], hx - line[5][0]);
      for (let i = 0, step = r * 0.24; i < 9; i++, step *= 0.86) {
        heading += 0.5;
        hx += Math.cos(heading) * step;
        hy += Math.sin(heading) * step;
        line.push([hx, hy]);
      }
      ctx.strokeStyle = kind === 'violet' ? 'rgb(128, 70, 180)' : 'rgb(108, 158, 34)';
      // (in three lengths, end to end: its faint tail, the full of it, and the curl)
      for (const [from, to, strength] of [[0, 3, 0.4], [3, 10, 1], [10, 15, 0.7]]) {
        ctx.globalAlpha = 0.62 * alpha * strength;
        ctx.lineWidth = 0.35 + 0.78 * strength;
        ctx.beginPath();
        ctx.moveTo(line[from][0], line[from][1]);
        for (let i = from + 1; i <= to; i++) ctx.lineTo(line[i][0], line[i][1]);
        ctx.stroke();
      }
    }
    // and a plume of it puffing up out of the top
    if (front) {
      const up = Math.min(1, age / 0.85);
      if (up < 1) {
        for (let n = 0; n < 3; n++) {
          const sway = Math.sin(up * 4 + k * 2 + n * 2.1);
          const px = x + (n - 1) * (2 + 7 * up) + sway * 2.4 * up;
          const py = ground - 20 - up * (k ? 17 : 24) + Math.abs(n - 1) * 4 * up;
          stamp(ctx, n === 1 ? 'lime' : 'violet', px, py, (k ? 2.6 : 3.6) + 5.6 * up, 0.5 * born * (1 - up));
        }
      }
    }
  }
  // spores wheeling round in it and drifting up
  if (front) {
    const out = 1 - (1 - Math.min(1, since / 0.5)) ** 3;
    const fade = clamp((m.cloud + 0.45 - since) / 0.6, 0, 1);
    for (let n = 0; n < 12; n++) {
      if (fade <= 0) break;
      const a = p.seed + n * 2.4 + since * (1.5 - (n % 4) * 0.2);
      const far = m.radius * (0.25 + ((n * 7) % 12) / 13) * out;
      const px = x + Math.cos(a) * far;
      const py = ground - 8 + Math.sin(a) * far * 0.5 - since * (2.5 + (n % 5)) - Math.sin(since * 3 + n) * 1.5;
      ctx.globalAlpha = fade;
      ctx.beginPath();
      ctx.arc(px, py, n % 3 ? 0.85 : 1.35, 0, TAU);
      ctx.fillStyle = SPORES[n % 3];
      ctx.fill();
      ctx.strokeStyle = 'rgba(62, 50, 78, 0.7)';
      ctx.lineWidth = FINE * 0.55;
      ctx.stroke();
    }
  }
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

// under the units: the ground cracking open where vines are about to come through
export function drawDruidGround(ctx, world) {
  if (!world.drRoots || (!world.drRoots.length && !world.drWhips.length)) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // (a bigger heave and longer cracks where the great root is coming)
  for (const w of world.drWhips) {
    if (w.age >= w.spec.rumble) continue;
    const q = w.age / w.spec.rumble;
    const x = w.x;
    const y = w.y + FEET + 1;
    ctx.strokeStyle = 'rgba(86, 56, 30, 0.55)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    for (let n = 0; n < 8; n++) {
      const a = w.seed + (n / 8) * TAU;
      const far = (11 + (n % 3) * 3) * Math.min(1, q * 1.4);
      ctx.moveTo(x, y);
      for (let i = 1; i <= 3; i++) {
        const bend = a + (i % 2 ? 0.26 : -0.2);
        ctx.lineTo(x + Math.cos(bend) * far * (i / 3), y + Math.sin(bend) * far * (i / 3) * 0.5);
      }
    }
    ctx.stroke();
    mound(ctx, x, y, 14, q);
  }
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
        const far = r.spec.reach * (0.74 + (n % 3) * 0.2) * Math.min(1, q * 1.5);
        ctx.moveTo(x, y);
        for (let i = 1; i <= 3; i++) {
          const bend = a + (i % 2 ? 0.28 : -0.22);
          ctx.lineTo(x + Math.cos(bend) * far * (i / 3), y + Math.sin(bend) * far * (i / 3) * 0.5);
        }
      }
      ctx.stroke();
    }
    mound(ctx, x, y, 8.6, q);
    // and little shoots already poking through
    for (let n = 0; n < 4; n++) {
      const a = r.seed + n * 2.4;
      const far = r.spec.reach * 0.72;
      drawLeaf(ctx, x + Math.cos(a) * far, y + Math.sin(a) * far * 0.5, -Math.PI / 2 + Math.cos(a) * 0.6, 5.5 * Math.max(0, q - 0.35), 2 * Math.max(0, q - 0.35), LEAVES[n % 2 ? 0 : 2]);
    }
  }
  ctx.restore();
}

// over the units: the near side of the spore gas, then leaves, spores and crumbs of earth
export function drawDruidAir(ctx, world) {
  if (!world.drBits || (!world.drBits.length && !world.drShrooms.length)) return;
  ctx.save();
  for (const p of world.drShrooms) gas(ctx, p, true);
  for (const b of world.drBits) {
    ctx.globalAlpha = Math.min(1, (b.life - b.age) * 4);
    if (b.kind === 'spore') {
      ctx.fillStyle = b.colour;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.size * 0.48, 0, TAU);
      ctx.fill();
    } else if (b.kind === 'earth') {
      ctx.fillStyle = b.colour;
      ctx.fillRect(b.x - b.size * 0.4, b.y - b.size * 0.4, b.size * 0.8, b.size * 0.8);
    } else drawLeaf(ctx, b.x, b.y, b.turn, b.size * 2, b.size * 0.68, b.colour, FINE * 0.65);
  }
  ctx.restore();
}
