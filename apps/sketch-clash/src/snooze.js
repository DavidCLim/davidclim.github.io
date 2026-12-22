// Sir Snoozalot: how he fights once he is yours (stepSnooze), and how he is found (the quest below).
//
// The quest, in the sandbox only. Stand one Soldier on the field and touch nothing for three minutes: the Soldier nods off,
// and Sir Snoozalot comes shuffling across the field in his sleep. Barrels, mines and ponds turn up in his way; rub each one
// out before he walks into it, without rubbing near him. If he gets to the other side still asleep, he is yours.
import { TAU, K, FEET, SPECIES, secretFound } from './config.js?v=774';
import { WATER, WALL } from './terrain.js?v=774';
import { drawSnores, drawZ } from './art_snooze.js?v=774';
import { drawLayer } from './sprites.js?v=774';
import { airLift } from './lift.js?v=774';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

// ---------------------------------------------------------------- fighting
// All of it in his sleep. He walks up, hauls the bedpost back and brings it round: all in front of him are flattened. Hemmed
// in, he tosses and turns, whirling it all about him. With a few close by he gives a great yawn, and over they go, asleep.
// And one who keeps out of reach gets a pillow. Nothing stuns him, trips him or shoves him (world.js sees to that, from
// def.unstoppable)
export function stepSnooze(world, u, dt) {
  const d = u.def;
  const t = world.acquire(u, dt);
  u.swingCd = Math.max(0, (u.swingCd || 0) - dt);
  u.yawnCd = Math.max(0, (u.yawnCd ?? 2.5) - dt);
  u.tossCd = Math.max(0, (u.tossCd ?? 1) - dt);
  u.whirlCd = Math.max(0, (u.whirlCd ?? 0) - dt);
  if (u.yawn > 0) return stepYawn(world, u, dt);
  if (u.whirl > 0) return stepWhirl(world, u, t, dt);
  if (u.toss > 0) return stepToss(world, u, t, dt);
  if (u.swing > 0) {
    const before = u.swing;
    u.swing += dt;
    u.pose = 1;
    // he lurches after them as the post goes up
    if (before < d.windup && t) {
      const dx = t.x - u.x;
      const dy = t.y - u.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > 22) {
        const step = Math.min(dist - 22, d.lurch * u.speedMul * dt);
        u.x += (dx / dist) * step;
        u.y += (dy / dist) * step;
      }
    }
    if (before < d.windup && u.swing >= d.windup) strike(world, u);
    if (u.swing >= d.windup + d.recover) u.swing = 0;
    return;
  }
  if (t) {
    const dx = t.x - u.x;
    const dy = t.y - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
    if (u.whirlCd <= 0 && crowd(world, u, d.whirl.from) >= d.whirl.need) {
      u.whirl = 0.0001;
      u.whirlCd = d.whirl.cooldown;
    } else if (u.yawnCd <= 0 && crowd(world, u, d.yawn.radius, sleepy) >= d.yawn.need) {
      u.yawn = 0.0001;
      u.yawnCd = d.yawn.cooldown;
    } else if (u.tossCd <= 0 && dist > d.toss.min && dist < d.toss.max) {
      u.toss = 0.0001;
      u.tossCd = d.toss.cooldown;
    } else if (dist - t.def.radius <= d.reach) {
      if (u.swingCd <= 0) {
        u.swing = 0.0001;
        u.swingCd = d.windup + d.recover + rand(d.cooldownMin, d.cooldownMax);
      }
    } else {
      const speed = d.speed * u.speedMul;
      u.x += (dx / dist) * speed * dt;
      u.y += (dy / dist) * speed * dt;
      u.moving = true;
    }
  } else world.marchStep(u, dt, d.speed * u.speedMul * 0.85);
  world.readyUp(u, dt);
}

// how many foes are within r of him (of those that `which` allows)
function crowd(world, u, r, which) {
  let n = 0;
  world.eachEnemyNear(u.side, u.x, u.y, r + 24, (o) => {
    if (!o.dead && !o.buried && Math.hypot(o.x - u.x, o.y - u.y) <= r + o.def.radius && (!which || which(o))) n++;
  });
  return n;
}

// the light ones within r of (x, y) go flat on their backs; all there are hurt and shoved
function bowl(world, u, x, y, r, damage, push) {
  const flat = [];
  world.eachEnemyNear(u.side, x, y, r + 24, (o) => {
    if (Math.hypot(o.x - x, o.y - y) <= r + o.def.radius && !o.def.noKnock && o.def.hp <= 300) flat.push(o);
  });
  world.jugBlow(u, x, y, r, damage, push);
  world.hitProps(x, y, r, damage);
  for (const o of flat) if (!o.dead) world.trip(o, (o.x - u.x) * 3, (o.y - u.y) * 3);
}

function dust(world, x, y, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    world.puffs.push({ x: x + Math.cos(a) * 8, y: y + FEET + Math.sin(a) * 3, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed * 0.3 - 3, age: 0, life: 0.5 + Math.random() * 0.25, size: 2 + Math.random() * 1.4, dust: true });
  }
}

function strike(world, u) {
  const d = u.def;
  const t = u.target;
  let dx = u.facing;
  let dy = 0;
  if (t && !t.dead) {
    const dist = Math.hypot(t.x - u.x, t.y - u.y) || 1;
    dx = (t.x - u.x) / dist;
    dy = (t.y - u.y) / dist;
  }
  const x = u.x + dx * d.ahead;
  const y = u.y + dy * d.ahead;
  bowl(world, u, x, y, d.blow, d.damage, d.knock);
  dust(world, x, y, 14, 52);
  if (world.sfx) world.sfx('slam', x);
}

// tossing and turning: three turns of the bedpost all round him, drifting after them as he goes
function stepWhirl(world, u, t, dt) {
  const w = u.def.whirl;
  const before = u.whirl;
  u.whirl += dt;
  u.pose = 1;
  if (t) {
    const dist = Math.hypot(t.x - u.x, t.y - u.y) || 1;
    if (dist > 20) {
      u.x += ((t.x - u.x) / dist) * w.drift * u.speedMul * dt;
      u.y += ((t.y - u.y) / dist) * w.drift * u.speedMul * dt;
    }
  }
  for (const at of w.hits) {
    if (before < at && u.whirl >= at) {
      bowl(world, u, u.x, u.y, w.radius, w.damage, 200);
      dust(world, u.x, u.y, 10, 70);
      if (world.sfx) world.sfx('slam', u.x);
    }
  }
  if (u.whirl >= w.dur) u.whirl = 0;
}

// ---- the yawn
const sleepy = (o) => !o.def.noKnock && !o.def.unstoppable && o.def.hp <= 600 && o.def.speed > 0 && !o.perch && !o.bubble && !o.soapShield && !(o.slip > 0) && !(o.doze > 0) && !(o.alt > 0.15);
function stepYawn(world, u, dt) {
  const y = u.def.yawn;
  const before = u.yawn;
  u.yawn += dt;
  u.pose = 1;
  if (before < y.at && u.yawn >= y.at) {
    world.eachEnemyNear(u.side, u.x, u.y, y.radius + 24, (o) => {
      if (o.dead || o.buried || !sleepy(o) || Math.hypot(o.x - u.x, o.y - u.y) > y.radius + o.def.radius) return;
      world.forget(o);
      o.doze = y.secs;
      o.dozeAge = 0;
      o.dozeHp = o.hp;
    });
  }
  if (u.yawn >= y.dur) u.yawn = 0;
}

// Someone he has yawned to sleep: over they go, and up again when it wears off, or the moment anything hurts them
const UP = 0.3;
export function stepDoze(world, u, dt) {
  u.dozeAge += dt;
  if (u.hp < u.dozeHp && u.doze > UP) u.doze = UP;
  u.doze = Math.max(0, u.doze - dt);
  const down = Math.min(1, u.dozeAge / 0.4);
  u.tilt = u.doze > 0 ? -1.45 * Math.min(down * down, u.doze / UP) || -0.001 : 0;
  u.moving = false;
  u.pose = 0;
}

// ---- the pillow
// He winds it up behind his head and hurls it, and from there on it is its own: gravity and the air on something big and
// soft, tumbling as it goes, thumping into whoever is in the way, squashing and bouncing where it comes down, and sliding
// to lie there while the feathers it shook out come fluttering down
const G = 330;
const DRAG = 0.9;
const HAND = [18, -28]; // where it leaves his hand (art px from his middle)

// where the pillow is in his hand t seconds into the throw, and how it is turned
export function pillowInHand(t, at) {
  const ease = (k) => k * k * (3 - 2 * k);
  const mix = (a, b, k) => a + (b - a) * k;
  const ready = at * 0.3;
  const back = at * 0.76;
  if (t < ready) {
    const k = ease(t / ready);
    return { x: mix(-14, -30, k), y: mix(12, -2, k), turn: mix(0, -0.5, k) };
  }
  if (t < back) {
    const k = ease((t - ready) / (back - ready));
    return { x: mix(-30, -20, k), y: mix(-2, -36, k), turn: mix(-0.5, -1.4, k) };
  }
  // and over the top, faster all the way
  const k = Math.min(1, (t - back) / (at - back)) ** 1.6;
  return { x: mix(-20, HAND[0], k), y: mix(-36, HAND[1], k) - Math.sin(Math.PI * k) * 12, turn: mix(-1.4, 0.5, k) };
}
// how far he leans (forward is positive): back to wind up, forward with the throw, and upright again
export function pillowLean(t, at, dur) {
  const back = at * 0.76;
  if (t < back) return -0.26 * Math.sin((Math.PI / 2) * (t / back));
  if (t < at) return -0.26 + 0.62 * ((t - back) / (at - back));
  return 0.36 * (1 - Math.min(1, (t - at) / (dur - at))) ** 2;
}

function stepToss(world, u, t, dt) {
  const p = u.def.toss;
  const before = u.toss;
  u.toss += dt;
  u.pose = 1;
  if (before < p.at * 0.7 && t && Math.abs(t.x - u.x) > 3) u.facing = t.x > u.x ? 1 : -1;
  if (before < p.at && u.toss >= p.at) launch(world, u, t);
  if (u.toss >= p.dur) u.toss = 0;
}

// thrown so as to come down on them
function launch(world, u, t) {
  const size = u.def.size;
  const at = t && !t.dead ? t : null;
  const x = u.x + u.facing * HAND[0] * K * size;
  const y = u.y;
  const z = size * (FEET - HAND[1] * K) - 4;
  const tx = at ? at.x : u.x + u.facing * u.def.toss.min;
  const ty = at ? at.y : u.y;
  const tz = at ? airLift(at) + 5 : 0;
  const T = clamp(Math.hypot(tx - x, ty - y) / 230, 0.38, 0.85);
  const e = (1 - Math.exp(-DRAG * T)) / DRAG;
  (world.pillows ||= []).push({
    from: u, x, y, z,
    vx: (tx - x) / e,
    vy: (ty - y) / e,
    vz: (tz - z + (G * T) / DRAG) / e - G / DRAG,
    angle: 0.5 * u.facing, spin: u.facing * rand(9, 13),
    squash: 0, sv: 0, struck: false, resting: false, still: 0, age: 0, feathers: [],
  });
  if (world.sfx) world.sfx('pop', u.x);
}

// the first thing it meets gets the blow, and out fly the feathers
function thump(world, q) {
  const p = q.from.def.toss;
  q.struck = true;
  q.sv += 6;
  bowl(world, q.from, q.x, q.y, p.blast, p.damage, 160);
  for (let i = 0; i < 18; i++) {
    const a = rand(0, TAU);
    const s = rand(20, 75);
    q.feathers.push({ x: q.x, y: q.y, z: q.z + 3, vx: Math.cos(a) * s + q.vx * 0.3, vy: Math.sin(a) * s * 0.5 + q.vy * 0.3, vz: rand(30, 120), a: rand(0, TAU), va: rand(-5, 5), ph: rand(0, TAU), age: 0 });
  }
  if (world.sfx) world.sfx('hit', q.x);
}

function stepPillow(world, q, dt) {
  q.age += dt;
  // (the stuffing: a squash that springs back and wobbles out)
  q.sv += (-430 * q.squash - 15 * q.sv) * dt;
  q.squash = clamp(q.squash + q.sv * dt, -0.35, 0.45);
  for (const f of q.feathers) {
    f.age += dt;
    if (f.z <= 0) continue;
    const drag = Math.exp(-3.2 * dt);
    f.vx *= drag;
    f.vy *= drag;
    f.vz = f.vz * drag - 110 * dt;
    // rocking from side to side on the way down
    f.x += (f.vx + Math.sin(f.age * 5 + f.ph) * 15) * dt;
    f.y += f.vy * dt;
    f.z = Math.max(0, f.z + f.vz * dt);
    f.a += f.va * dt;
  }
  if (q.resting) {
    q.still += dt;
    const grip = Math.exp(-7 * dt);
    q.vx *= grip;
    q.vy *= grip;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.angle += (Math.round(q.angle / Math.PI) * Math.PI - q.angle) * Math.min(1, dt * 11);
    return;
  }
  const drag = Math.exp(-DRAG * dt);
  q.vx *= drag;
  q.vy *= drag;
  q.vz = q.vz * drag - G * dt;
  q.x += q.vx * dt;
  q.y += q.vy * dt;
  q.z += q.vz * dt;
  q.angle += q.spin * dt;
  // off a wall
  if (q.z < 14 && world.terrain.at(q.x, q.y + FEET) & WALL) {
    q.x -= q.vx * dt;
    q.y -= q.vy * dt;
    if (!q.struck) thump(world, q);
    q.vx *= -0.3;
    q.vy *= -0.3;
    q.spin *= -0.5;
  }
  // into someone on the way
  if (!q.struck) {
    let hit = null;
    world.eachEnemyNear(q.from.side, q.x, q.y, 40, (o) => {
      if (!hit && !o.dead && !o.buried && Math.hypot(o.x - q.x, o.y - q.y) < o.def.radius + 7 && Math.abs(q.z - airLift(o) - 7) < 7 + o.def.radius) hit = o;
    });
    if (hit) {
      thump(world, q);
      // it stops against them and drops
      q.vx *= -0.18;
      q.vy *= -0.18;
      q.vz = 65;
      q.spin *= -0.55;
    }
  }
  if (q.z <= 0 && q.vz < 0) {
    const fall = -q.vz;
    q.z = 0;
    if (!q.struck) thump(world, q);
    q.sv += Math.min(8, fall * 0.032);
    q.vz = fall * 0.36;
    q.vx *= 0.55;
    q.vy *= 0.55;
    q.spin = q.spin * 0.4 + q.vx * 0.04;
    if (q.vz < 30) {
      q.vz = 0;
      q.resting = true;
    }
    if (fall > 70) dust(world, q.x, q.y, 6, 30);
  }
}

export function stepPillows(world, dt) {
  if (!world.pillows || !world.pillows.length) return;
  for (const q of world.pillows) stepPillow(world, q, dt);
  world.pillows = world.pillows.filter((q) => q.still < 1.7 && q.age < 9);
}

// a pillow on the loose, with its shadow and its feathers
export function drawThrownPillow(ctx, dpr, sprites, q) {
  const size = q.from.def.size;
  const fade = q.still > 1.2 ? Math.max(0, 1 - (q.still - 1.2) / 0.5) : 1;
  const h = 1 / (1 + q.z / 32);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = fade;
  ctx.fillStyle = `rgba(0, 0, 0, ${0.2 * h})`;
  ctx.beginPath();
  ctx.ellipse(q.x, q.y + FEET, 3 + 7 * h, 0.8 + 1.8 * h, 0, 0, TAU);
  ctx.fill();
  ctx.translate(q.x, q.y + FEET - 4 - q.z);
  ctx.scale(size * (1 + q.squash), size * (1 - q.squash));
  ctx.rotate(q.angle);
  drawLayer(ctx, sprites.snoozalot.pillow);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (const f of q.feathers) {
    ctx.save();
    ctx.translate(f.x, f.y + FEET - f.z);
    ctx.rotate(f.z > 0 ? f.a + Math.sin(f.age * 5 + f.ph) * 0.7 : f.a * 0.15);
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.2, 1.2, 0, 0, TAU);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#17141a';
    ctx.lineWidth = 0.5;
    ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// Over everything: the Z's of those asleep, and his yawn going out
export function drawSlumber(ctx, dpr, world) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (const u of world.units) {
    if (u.dead) continue;
    if (u.doze > 0 && u.dozeAge > 0.4) drawSnores(ctx, u.x - u.facing * 13, u.y + 2, u.dozeAge);
    if (u.yawn > 0 && u.def.yawn) {
      const q = (u.yawn - u.def.yawn.at) / (u.def.yawn.dur - u.def.yawn.at);
      if (q <= 0 || q >= 1) continue;
      const out = 1 - (1 - q) ** 2;
      const r = 4 + out * (u.def.yawn.radius - 4);
      const mx = u.x + u.facing * 5 * (1 - out);
      const my = u.y - 4 - 4 * (1 - out);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        drawZ(ctx, mx + Math.cos(a) * r, my + Math.sin(a) * r * 0.7, 2 + q * 5, 1 - q * q);
      }
    }
  }
}

// ---------------------------------------------------------------- finding him
const IDLE = 180; // seconds of not touching anything
const DOZE = 2.5; // the Soldier asleep before anyone comes
const CROSS = 34; // about how long he takes to walk the field
const BUMP = 12; // how close his feet must come to a thing to walk into it
const NEAR = 28; // rubbing this close to him wakes him

export function makeDream() {
  return { phase: 'wait', idle: 0, t: 0, clock: 0, walker: null, hazards: [], sleeper: null };
}

// somebody touched something: the three minutes start again
export function dreamStir(dream) {
  if (!dream.skipped && (dream.phase === 'wait' || dream.phase === 'doze')) {
    dream.phase = 'wait';
    dream.idle = 0;
  }
}

// the "snooze" code: no waiting, the Soldier nods off now. (Presses don't stir them from this one, so there is time to pick up
// the eraser.) 'ok', or why not: 'busy' he is already about, 'soldier' there is not just the one Soldier
export function dreamSkip(world, dream) {
  if (dream.phase === 'walk' || dream.phase === 'woken') return 'busy';
  const living = world.units.filter((u) => !u.dead);
  if (living.length !== 1 || living[0].species !== 'soldier') return 'soldier';
  dream.sleeper = living[0];
  dream.phase = 'doze';
  dream.t = 0;
  dream.skipped = true;
  return 'ok';
}

const hazardThere = (world, h) => {
  if (h.type === 'pond') return !!(world.terrain.at(h.x, h.y) & WATER);
  return world.props.some((p) => !p.dead && p.type === h.type && Math.hypot(p.x - h.x, p.y - h.y) < 6);
};

// takes back whatever is still lying in his way
function tidyUp(world, dream) {
  for (const h of dream.hazards) {
    if (h.type !== 'pond') world.props = world.props.filter((p) => !(p.type === h.type && Math.hypot(p.x - h.x, p.y - h.y) < 6));
    else {
      const T = world.terrain;
      const i = T.strokes.indexOf(h.stroke);
      if (i >= 0) {
        T.strokes.splice(i, 1);
        T.restamp();
        T.version++;
      }
    }
  }
  dream.hazards = [];
}

// the field is being cleared or changed under him: he is simply gone
export function dreamEnd(world, dream) {
  tidyUp(world, dream);
  dream.phase = 'wait';
  dream.idle = 0;
  dream.skipped = false;
  dream.walker = null;
  dream.sleeper = null;
}

function puff(world, x, y, n, white) {
  for (let i = 0; i < n; i++) {
    world.puffs.push({ x: x + rand(-9, 9), y: y - rand(0, 9), vx: rand(-18, 18), vy: rand(-16, -3), age: 0, life: rand(0.4, 0.8), size: rand(3, 6), [white ? 'white' : 'dust']: true });
  }
}

function walkerFor(world, sleeper) {
  const def = SPECIES.snoozalot.def;
  // from the side further from the Soldier, along whichever of two lanes keeps clear of them
  const dir = sleeper.x < world.w / 2 ? -1 : 1;
  const top = world.h * 0.4;
  const low = world.h * 0.64;
  const y = Math.abs(sleeper.y - top) > Math.abs(sleeper.y - low) ? top : low;
  return { id: -77, species: 'snoozalot', def, x: dir > 0 ? -26 : world.w + 26, y, facing: dir, dir, hp: def.hp, pose: 0, gaze: 1, hit: 0, burn: 0, atk: 0, anim: 0, breath: 0, moving: true, speed: clamp((world.w + 52) / CROSS, 13, 34) };
}

function place(world, dream) {
  const w = dream.walker;
  // less and less warning the further he gets
  const done = clamp((w.dir > 0 ? w.x : world.w - w.x) / world.w, 0, 1);
  const lead = NEAR + w.speed * (3.4 - 2 * done + (dream.laid ? 0 : 2));
  const x = w.x + w.dir * lead;
  const y = w.y + FEET;
  if (x < 24 || x > world.w - 24) return false;
  if (world.terrain.at(x, y) & (WATER | WALL)) return false;
  const pick = ['barrel', 'mine', 'pond'];
  let type = pick[(Math.random() * 3) | 0];
  if (type === dream.last) type = pick[(pick.indexOf(type) + 1) % 3];
  dream.last = type;
  if (type === 'pond') {
    const stroke = world.terrain.oval('water', x, y, 15, 10);
    dream.hazards.push({ type, x, y, stroke });
  } else {
    if (!world.addProp(type, x, y)) return false;
    dream.hazards.push({ type, x, y });
  }
  dream.laid = (dream.laid || 0) + 1;
  puff(world, x, y, 6, true);
  if (world.sfx) world.sfx('pop', x);
  return true;
}

function wake(world, dream, say) {
  const w = dream.walker;
  dream.phase = 'woken';
  dream.t = 0;
  w.awake = true;
  w.moving = false;
  tidyUp(world, dream);
  puff(world, w.x, w.y + FEET, 8);
  say('He woke up!', ' Sir Snoozalot has stomped back to bed');
}

// the eraser, r across from its middle, has touched down at (x, y)
export function dreamRub(world, dream, x, y, r, say) {
  const w = dream.walker;
  if (dream.phase !== 'walk' || !w) return;
  if (Math.hypot(x - w.x, y - w.y) < NEAR - 7 + r) wake(world, dream, say); // (the edge of a bigger brush counts too)
}

// every frame. `open`: whether the quest may run at all. say(bold, rest) puts up a note; win() hands him over
function stepQuest(world, dream, dt, open, say, win) {
  dream.clock += dt;
  if (!open) {
    if (dream.phase !== 'wait') dreamEnd(world, dream);
    dream.idle = 0;
    return;
  }
  if (dream.phase === 'wait' || dream.phase === 'doze') {
    let only = null;
    let many = 0;
    for (const u of world.units) {
      if (u.dead) continue;
      many++;
      only = u;
    }
    // (once he is yours, only the "snooze" code plays it all again: waiting no longer brings him)
    if (many !== 1 || only.species !== 'soldier' || (secretFound('snoozalot') && !dream.skipped)) {
      dream.phase = 'wait';
      dream.idle = 0;
      dream.skipped = false;
      return;
    }
    dream.sleeper = only;
    if (dream.phase === 'wait') {
      dream.idle += dt;
      if (dream.idle >= IDLE) {
        dream.phase = 'doze';
        dream.t = 0;
      }
    } else {
      dream.t += dt;
      if (dream.t >= DOZE) {
        dream.phase = 'walk';
        dream.t = 0;
        dream.next = 2.5;
        dream.laid = 0;
        dream.skipped = false;
        dream.walker = walkerFor(world, only);
        say('Shh!', ' Someone is sleepwalking. Don’t let him bump into anything');
      }
    }
    return;
  }
  const w = dream.walker;
  dream.t += dt;
  w.breath += dt;
  if (dream.phase === 'walk') {
    w.x += w.dir * w.speed * dt;
    w.anim += dt * 4.2;
    dream.next -= dt;
    if (dream.next <= 0) dream.next = place(world, dream) ? rand(3.2, 4.2) : 0.4;
    // (his feet are a little ahead of his middle)
    const bumped = dream.hazards.find((h) => Math.abs(h.x - (w.x + w.dir * 5)) < BUMP && hazardThere(world, h));
    if (bumped) {
      if (world.sfx) world.sfx(bumped.type === 'mine' ? 'boom' : bumped.type === 'barrel' ? 'knock' : 'pop', w.x);
      puff(world, bumped.x, bumped.y, 12, bumped.type === 'pond');
      wake(world, dream, say);
    } else if (w.dir > 0 ? w.x > world.w + 24 : w.x < -24) {
      dreamEnd(world, dream);
      win();
    }
  } else {
    // awake: a moment of outrage, then off he stamps the way he came
    if (dream.t > 1.4) {
      w.moving = true;
      w.facing = -w.dir;
      w.x -= w.dir * w.speed * 2.6 * dt;
      w.anim += dt * 11;
      if (w.x < -30 || w.x > world.w + 30) dreamEnd(world, dream);
    }
  }
}

// The Soldier's nap: down while the sleepwalker is about, up again after, or the moment anything hurts them
function stepNap(dream, dt) {
  const asleep = dream.phase === 'doze' || dream.phase === 'walk';
  let s = dream.napper;
  if (asleep && dream.sleeper !== s) {
    if (s) s.nap = s.getUp = 0;
    s = dream.napper = dream.sleeper;
    s.nap = 0.0001;
    s.napHp = s.hp;
    s.getUp = 0;
  }
  if (!s) return;
  if (s.nap > 0) {
    if (asleep && s.hp >= s.napHp) s.nap += dt;
    else {
      s.getUp = s.nap > 1.1 ? 1 : 0; // (if not yet over, there is nothing to get up from)
      s.nap = 0;
    }
  } else if (s.getUp > 0) s.getUp = Math.max(0, s.getUp - dt * 2.5);
  if (!asleep && !s.nap && !s.getUp) dream.napper = null;
}

export function stepDream(world, dream, dt, open, say, win) {
  stepQuest(world, dream, dt, open, say, win);
  stepNap(dream, dt);
}

// the Z's over the dozing Soldier and over him, and his start when he wakes
export function drawDreamMarks(ctx, dpr, dream) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const s = dream.sleeper;
  if (s && !s.dead && s.nap > 1.2) drawSnores(ctx, s.x - s.facing * 13, s.y + 2, dream.clock);
  const w = dream.walker;
  if (!w) return;
  if (dream.phase === 'walk') drawSnores(ctx, w.x + (w.facing > 0 ? 2 : -2), w.y - 12, dream.clock + 0.5);
  else if (dream.t < 1.4) {
    // "!"
    const y = w.y - 27 - Math.sin(Math.min(1, dream.t / 0.25) * Math.PI) * 5;
    ctx.fillStyle = '#e2453c';
    ctx.strokeStyle = '#17141a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(w.x - 1.6, y - 8, 3.2, 8, 1.4);
    ctx.moveTo(w.x + 1.9, y + 3);
    ctx.arc(w.x, y + 3, 1.9, 0, TAU);
    ctx.stroke();
    ctx.fill();
  }
}
