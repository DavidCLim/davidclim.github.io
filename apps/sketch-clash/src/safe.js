// The safe: how Mr Moneyman is found. Once in a while a big iron safe is standing on the field, knocking from the inside.
// Nothing dents it. Fire makes it glow red; water painted under it while it glows makes it hiss and crack; an explosion
// then blows the door off and out he climbs. Left alone it goes away again and comes back another time, and clearing the
// field takes it too. Nothing says any of this: it is found out by watching what the safe does.
import { TAU, K, FEET, secretFound, unlockSecret, SPECIES, MONEY_ON, SAFE_ON } from './config.js?v=626';
import { WATER, WALL } from './terrain.js?v=626';
import { drawLayer } from './sprites.js?v=626';
import { stepKey, dropKey, drawKeyFlight } from './keysafe.js?v=626';
import { lampTarget, lampAtPoint, lampBlast, lampFlame, strikeLamp } from './gizard.js?v=626';

// seconds: before the first one, how long one stands there, and between one and the next
const FIRST = [450, 900];
const STAY = 90;
const CRACKED_STAY = 90;
const OPENED_STAY = 6; // once its lamp is out, how much longer an opened safe stands
const GAP = [1080, 1980];
// fire: seconds of flame to glow fully, seconds to cool again, and how hot water has to find it to crack it
const HEAT_UP = 1.6;
const COOL = 25;
const HOT = 0.55;
// the units that will have a go at it when there is nobody else about (the plain sorts of attack), and how near they must be
const CURIOUS = new Set(['rifle', 'sniper', 'flame', 'melee', 'grenade', 'archer']);
const NOTICE = 190;
const LAMP_NOTICE = 420; // (the lamp catches the eye from further off)
const WALK = 42;
const rand = (a, b) => a + Math.random() * (b - a);

export function initSafe(world) {
  world.gzLamp = null; // the lamp out of it (gizard.js)
  world.safe = null;
  world.safeWait = rand(...FIRST);
  world.safeOff = false; // (no safe in a multiplayer group)
  world.money = null; // Mr Moneyman, between the door coming off and his leaving
  world.coins = [];
  world.safeDoor = null;
}

// it goes, to come back another time
function vanish(world, puff) {
  const s = world.safe;
  if (!s) return;
  dropKey(world);
  s.dead = true;
  world.safe = null;
  world.safeWait = rand(...GAP);
  if (!puff) return;
  for (let i = 0; i < 9; i++) {
    world.puffs.push({ x: s.x + rand(-14, 14), y: s.by - rand(0, 26), vx: rand(-14, 14), vy: rand(-22, -6), age: 0, life: rand(0.6, 1.1), size: rand(5, 10), white: true });
  }
}

// Clear All takes the safe (and whatever came out of it)
export function resetSafe(world) {
  world.gzLamp = null;
  vanish(world, false);
  if (world.money) finish(world);
  world.coins = [];
  world.safeDoor = null;
}

function finish(world) {
  const m = world.money;
  world.money = null;
  if (m.friend) m.friend.shake = 0;
  if (world.onSafeDone) world.onSafeDone(m.fresh);
}

const wet = (world, s) => [-9, 0, 9].some((dx) => world.terrain.at(s.x + dx, s.by - 2) & WATER);

function appear(world, quiet) {
  const T = world.terrain;
  for (let tries = 0; tries < 30; tries++) {
    const x = rand(world.w * 0.16, world.w * 0.84);
    const by = rand(Math.max(90, world.h * 0.28), world.h * 0.68);
    const taken = [-16, 0, 16].some((dx) => [-24, -8, 4].some((dy) => T.at(x + dx, by + dy) & (WATER | WALL)));
    if (taken || world.props.some((p) => !p.dead && Math.hypot(p.x - x, p.y - by) < 46)) continue;
    // (it stands in for a unit as something to attack: x, y and def.radius are what an attack looks at)
    world.safe = { isSafe: true, dead: false, side: -1, x, by, y: by - FEET - 4, alt: 0, def: { radius: 30, sep: 20 }, age: 0, t: 0, heat: 0, cracked: false, wob: 0, knockT: 0, knock: rand(1, 2.5), clink: 0, hiss: 0, open: false, openT: 0, key: null };
    for (let i = 0; i < (quiet ? 0 : 7); i++) {
      world.puffs.push({ x: x + rand(-14, 14), y: by - rand(0, 10), vx: rand(-18, 18), vy: rand(-8, -2), age: 0, life: rand(0.5, 0.9), size: rand(3, 6), dust: true });
    }
    if (world.sfx && !quiet) world.sfx('slam', x);
    return;
  }
  world.safeWait = 20; // (no room for it just now)
}

// the "safe" code: it stands there now, whether or not he has been found. False if it can't just now.
export function summonSafe(world, quiet) {
  if (!SAFE_ON || world.safeOff || world.money) return false;
  if (world.safe && world.safe.open) vanish(world, false); // (an opened one makes way for a fresh one)
  if (world.gzLamp && world.gzLamp.e !== null) return false;
  world.gzLamp = null;
  if (!world.safe) appear(world, quiet);
  return !!world.safe;
}

// at the start of a field (a fresh page, New battle) it is every now and then already standing there, with no entrance.
// Once the Gizard is yours it never turns up on its own again (the code still brings it)
const AT_START = 1 / 36;
export function safeAtStart(world) {
  if (!secretFound('gizard') && Math.random() < AT_START) summonSafe(world, true);
}

// who has a go at it, with nobody else in sight
export function safeTarget(world, u) {
  const lamp = lampTarget(world);
  if (lamp && CURIOUS.has(u.def.kind) && !u.def.mega && !u.def.bigFire && Math.hypot(lamp.x - u.x, lamp.y - u.y) < LAMP_NOTICE) return lamp;
  const s = world.safe;
  if (!s || s.open || !CURIOUS.has(u.def.kind) || u.def.mega || u.def.bigFire) return null;
  return Math.hypot(s.x - u.x, s.y - u.y) < NOTICE ? s : null;
}

// a blow of any sort: it rings, and that is all
export function safeHit(world, x, y) {
  const s = world.safe;
  if (!s) return;
  s.wob = Math.max(s.wob, 0.16);
  if (s.clink > 0) return;
  s.clink = 0.09;
  for (let i = 0; i < 4; i++) {
    const a = Math.random() * TAU;
    const sp = rand(40, 100);
    world.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.18, 0.32), max: 0.35 });
  }
  if (world.sfx) world.sfx('clink', x);
}

// a shot flying at (x, y): stopped by it?
export function safeShot(world, x, y) {
  if (lampAtPoint(world, x, y)) {
    strikeLamp(world);
    return true;
  }
  const s = world.safe;
  if (!s || Math.abs(x - s.x) > 14 || y < s.by - 32 || y > s.by + 1) return false;
  safeHit(world, x, y);
  return true;
}

// a flamethrower's jet from m at angle ang: does it lick the safe?
export function safeFlame(world, m, ang, range, cone, dt) {
  lampFlame(world, m, ang, range, cone);
  const s = world.safe;
  if (!s || !MONEY_ON) return; // (only the key opens it)
  const dx = s.x - m.x;
  const dy = s.by - 15 - m.y;
  const dist = Math.hypot(dx, dy);
  if (dist > range + 14) return;
  const da = Math.atan2(Math.sin(Math.atan2(dy, dx) - ang), Math.cos(Math.atan2(dy, dx) - ang));
  if (dist > 16 && Math.abs(da) > cone + 14 / dist) return;
  if (wet(world, s)) return; // (water keeps it cool)
  s.heat = Math.min(1, s.heat + dt / HEAT_UP + dt / COOL);
}

// an explosion
export function safeBlast(world, x, y, r) {
  lampBlast(world, x, y, r);
  const s = world.safe;
  if (!s || Math.hypot(x - s.x, y - (s.by - 14)) > r + 16) return;
  if (!s.cracked) {
    s.wob = 0.45;
    return;
  }
  open(world);
}

function open(world) {
  const s = world.safe;
  s.dead = true;
  world.safe = null;
  const fresh = !secretFound('moneyman');
  unlockSecret('moneyman');
  if (world.onSafeOpen) world.onSafeOpen();
  if (world.sfx) world.sfx('smash', s.x);
  world.safeDoor = { x: s.x, y: s.by + 8, z: 22, vx: rand(50, 90) * (Math.random() < 0.5 ? -1 : 1), vz: 210, rot: 0, spin: rand(7, 10), age: 0 };
  for (let i = 0; i < 46; i++) {
    const a = Math.random() * TAU;
    const sp = rand(15, 115);
    world.coins.push({ x: s.x + rand(-6, 6), y: s.by + rand(-4, 4), z: rand(10, 22), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, vz: rand(90, 260), spin: Math.random() * 6, age: 0 });
  }
  world.money = { fresh, phase: 'climb', t: 0, sx: s.x, sy: s.by, shell: 0, x: s.x, y: s.by - FEET, facing: 1, anim: 0, moving: false, friend: null };
}

// someone to shake hands with: the nearest on his feet
function nearest(world, x, y) {
  let best = null;
  let bd = 320;
  for (const u of world.units) {
    if (u.dead || u.buried || u.alt > 0.3 || u.def.flying || u.def.creature || u.def.kind === 'beast' || u.inWater || u.slip > 0 || u.perch || u.bubble) continue;
    const d = Math.hypot(u.x - x, u.y - y);
    if (d < bd) {
      bd = d;
      best = u;
    }
  }
  return best;
}

function next(m, phase) {
  m.phase = phase;
  m.t = 0;
  m.moving = false;
}

// he climbs out, dusts himself off, goes and shakes someone's hand, raises his hat and is gone
function stepMoney(world, dt) {
  const m = world.money;
  m.t += dt;
  m.shell += dt;
  m.moving = false;
  const front = m.sy + 9 - FEET;
  if (m.phase === 'climb') {
    const q = Math.min(1, m.t / 0.9);
    m.y = m.sy - FEET - 8 + (front - (m.sy - FEET - 8)) * q;
    if (m.t >= 1.1) next(m, 'dust');
  } else if (m.phase === 'dust') {
    if (Math.floor(m.t / 0.28) !== Math.floor((m.t - dt) / 0.28) && m.t < 1.2) {
      const side = Math.floor(m.t / 0.28) % 2 ? 1 : -1;
      world.puffs.push({ x: m.x + side * 6, y: m.y + 3, vx: side * 14, vy: -5, age: 0, life: 0.55, size: 2.4, dust: true });
    }
    if (m.t >= 1.4) {
      m.friend = nearest(world, m.x, m.y);
      next(m, m.friend ? 'walk' : 'tip');
    }
  } else if (m.phase === 'walk') {
    const f = m.friend;
    if (!f || f.dead) {
      next(m, 'tip');
      return;
    }
    const side = m.x < f.x ? -1 : 1;
    const dx = f.x + side * 21 - m.x;
    const dy = f.y - m.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 2 || m.t > 6) {
      if (dist < 30) {
        next(m, 'shake');
        m.facing = f.x > m.x ? 1 : -1;
      } else next(m, 'tip');
      return;
    }
    const step = Math.min(dist, WALK * dt);
    m.x += (dx / dist) * step;
    m.y += (dy / dist) * step;
    if (Math.abs(dx) > 1) m.facing = dx > 0 ? 1 : -1;
    m.moving = true;
    m.anim += dt * 7.3;
    if (dist < 40) f.shake = 0.2; // (he holds still to be greeted)
  } else if (m.phase === 'shake') {
    const f = m.friend;
    if (!f || f.dead) {
      next(m, 'tip');
      return;
    }
    f.shake = 0.2;
    f.facing = m.x > f.x ? 1 : -1;
    if (m.t >= 1.6) next(m, 'tip');
  } else if (m.phase === 'tip') {
    if (m.t >= 1.1) {
      for (let i = 0; i < 16; i++) {
        const a = Math.random() * TAU;
        const sp = rand(10, 60);
        world.coins.push({ x: m.x, y: m.y + FEET, z: rand(6, 18), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, vz: rand(90, 190), spin: Math.random() * 6, age: 2 });
      }
      for (let i = 0; i < 6; i++) {
        world.puffs.push({ x: m.x + rand(-6, 6), y: m.y + rand(-6, 6), vx: rand(-12, 12), vy: rand(-18, -4), age: 0, life: rand(0.5, 0.9), size: rand(4, 8), white: true });
      }
      if (world.sfx) world.sfx('pop', m.x);
      finish(world);
    }
  }
}

export function stepSafe(world, dt) {
  // the coins and the door, wherever they are
  for (const c of world.coins) {
    c.age += dt;
    if (c.z <= 0) continue;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vz -= 520 * dt;
    c.z = Math.max(0, c.z + c.vz * dt);
    c.spin += dt * 11;
  }
  if (world.coins.some((c) => c.age > 7)) world.coins = world.coins.filter((c) => c.age <= 7);
  const d = world.safeDoor;
  if (d) {
    d.age += dt;
    if (d.z > 0) {
      d.x += d.vx * dt;
      d.vz -= 520 * dt;
      d.z = Math.max(0, d.z + d.vz * dt);
      d.rot += d.spin * dt;
      if (d.z === 0) d.rot = Math.PI / 2;
    }
    if (d.age > 7) world.safeDoor = null;
  }
  if (world.money) stepMoney(world, dt);

  const s = world.safe;
  if (!s) {
    if (!SAFE_ON || world.safeOff || world.money || world.gzLamp || secretFound('gizard') || (MONEY_ON && secretFound('moneyman'))) return;
    world.safeWait -= dt;
    if (world.safeWait <= 0) appear(world);
    return;
  }
  if (world.safeOff) {
    world.gzLamp = null;
    vanish(world, false);
    return;
  }
  s.age += dt;
  s.t += dt;
  s.wob = Math.max(0, s.wob - dt);
  s.clink = Math.max(0, s.clink - dt);
  s.knockT = Math.max(0, s.knockT - dt);
  // somebody in there
  if (s.open) s.openT += dt;
  else s.knock -= dt;
  if (s.knock <= 0) {
    s.knock = rand(3.5, 7);
    s.knockT = 0.6;
    s.wob = Math.max(s.wob, 0.35);
    if (world.sfx) world.sfx('knock', s.x);
  }
  if (wet(world, s)) {
    if (s.heat > 0.05) {
      s.hiss -= dt;
      if (s.hiss <= 0) {
        s.hiss = 0.09;
        world.puffs.push({ x: s.x + rand(-15, 15), y: s.by - rand(0, 14), vx: rand(-8, 8), vy: rand(-30, -14), age: 0, life: rand(0.5, 0.9), size: rand(3, 7), white: true });
      }
    }
    if (s.heat >= HOT && !s.cracked) {
      s.cracked = true;
      s.age = STAY - CRACKED_STAY;
      s.wob = 0.45;
      if (world.sfx) {
        world.sfx('smash', s.x);
        world.sfx('flame', s.x);
      }
    }
    s.heat = Math.max(0, s.heat - dt * 0.45);
  } else s.heat = Math.max(0, s.heat - dt / COOL);
  // nobody walks through it
  for (const u of world.units) {
    if (u.dead || u.buried || u.def.flying || u.alt > 0.5) continue;
    const dx = (u.x - s.x) / 18;
    const dy = (u.y + FEET - (s.by - 5)) / 11;
    const q = Math.hypot(dx, dy);
    if (q >= 1) continue;
    const nx = q > 0.001 ? dx / q : 1;
    const ny = q > 0.001 ? dy / q : 0;
    u.x = s.x + nx * 18;
    u.y = s.by - 5 + ny * 11 - FEET;
  }
  stepKey(world);
  // (left shut it goes away again; once opened, or with its key on the way, it stays)
  if (s.age > STAY && s.heat < 0.1 && !s.key && !s.open) vanish(world, true);
  if (s.open && s.openT > OPENED_STAY) vanish(world, true);
}

// ---------------------------------------------------------------- drawing
const INK = '#1c1a22';

function box(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}
function part(g, x, y, w, h, r, fill, lw = 1.8) {
  box(g, x, y, w, h, r);
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = lw;
  g.stroke();
}

// the door on its own, centred on (0, 0): shut on the safe, or flying off it (thick: seen on its own, it has a side)
function drawDoor(g, thick) {
  if (thick) part(g, -23, -35, 56, 60, 5, '#5b6172');
  part(g, -28, -30, 56, 60, 5, '#a3abbd');
  // one dial and one handle
  g.beginPath();
  g.arc(-7, 0, 11, 0, TAU);
  g.fillStyle = '#eceef4';
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 1.8;
  g.stroke();
  g.beginPath();
  g.moveTo(-7, 0);
  g.lineTo(-7, -7);
  g.lineWidth = 2.4;
  g.stroke();
  g.beginPath();
  g.arc(-7, 0, 2.6, 0, TAU);
  g.fillStyle = INK;
  g.fill();
  part(g, 12, -12, 8, 24, 4, '#e8b844', 1.8);
}

function face(g, points, fill) {
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 1.8;
  g.stroke();
}
// the outline of the whole box, seen a little from above and from one side
const OUTLINE = [[-46, -10], [-46, -86], [-28, -102], [46, -102], [46, -26], [28, -10]];

// the safe in art units, standing on (0, 0): a front, a top and a side
function drawBox(g, heat, cracked, isOpen, swing) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.fillStyle = 'rgba(0, 0, 0, 0.24)';
  g.beginPath();
  g.ellipse(4, -6, 54, 12, 0, 0, TAU);
  g.fill();
  for (const [x, y] of [[-42, -12], [12, -12], [34, -25]]) part(g, x, y, 11, 11, 2.5, '#3a3e4a');
  face(g, [[-46, -86], [-28, -102], [46, -102], [28, -86]], '#bac1d0');
  face(g, [[28, -86], [46, -102], [46, -26], [28, -10]], '#5b6172');
  face(g, [[-46, -86], [28, -86], [28, -10], [-46, -10]], '#8d95a8');
  g.save();
  g.translate(-9, -48);
  if (swing !== undefined) {
    part(g, -28, -30, 56, 60, 5, '#2a2333');
    const glow = g.createRadialGradient(0, 6, 2, 0, 6, 36);
    glow.addColorStop(0, 'rgba(255, 224, 130, 0.95)');
    glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
    g.fillStyle = glow;
    g.fillRect(-26, -28, 52, 56);
    part(g, -28, 19, 56, 6, 1, '#5b6172', 1.5); // the shelf
    for (const y of [-22, 10]) part(g, -32, y, 7, 13, 2, '#3a3e4a', 1.5);
    const e = swing * swing * (3 - 2 * swing);
    const wide = 1 - 1.42 * e; // (past edge-on we see the back of it)
    if (wide >= 0.02) {
      g.save();
      g.translate(-28, 0);
      g.scale(wide, 1);
      g.translate(28, 0);
      drawDoor(g);
      g.restore();
    } else if (wide < -0.02) part(g, -28 + wide * 56, -30, -wide * 56, 60, 4, '#7a8194');
    g.restore();
  } else {
    if (isOpen) {
      part(g, -28, -30, 56, 60, 5, '#1b1821');
      for (const [x, y] of [[-16, 23], [-3, 24], [10, 23], [-9, 18], [4, 18], [18, 24]]) {
        g.beginPath();
        g.ellipse(x, y, 7.5, 3.8, 0, 0, TAU);
        g.fillStyle = '#ffcf3a';
        g.fill();
        g.strokeStyle = INK;
        g.lineWidth = 1.5;
        g.stroke();
      }
    } else drawDoor(g);
    for (const y of [-22, 10]) part(g, -32, y, 7, 13, 2, '#3a3e4a', 1.5);
    g.restore();
  }
  // glowing
  if (heat > 0.01) {
    g.save();
    g.globalAlpha *= heat * 0.62;
    g.beginPath();
    OUTLINE.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fillStyle = '#ff4a14';
    g.fill();
    g.restore();
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha *= heat * 0.5;
    const glow = g.createRadialGradient(0, -56, 8, 0, -56, 76);
    glow.addColorStop(0, 'rgba(255, 150, 40, 0.6)');
    glow.addColorStop(1, 'rgba(255, 60, 10, 0)');
    g.fillStyle = glow;
    g.fillRect(-80, -134, 160, 156);
    g.restore();
  }
  if (cracked && !isOpen) {
    g.strokeStyle = INK;
    g.lineWidth = 2.6;
    g.beginPath();
    for (const line of [[[-46, -70], [-34, -64], [-36, -53], [-24, -48]], [[28, -38], [17, -41], [13, -29], [2, -24], [0, -13]], [[6, -86], [2, -75], [11, -68], [7, -60]], [[41, -97], [35, -78], [42, -68], [38, -56]]]) {
      line.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    }
    g.stroke();
    g.strokeStyle = 'rgba(255, 190, 90, 0.9)';
    g.lineWidth = 0.9;
    g.stroke();
  }
}

export function drawSafe(ctx, dpr, world) {
  const s = world.safe;
  const m = world.money;
  const src = s || (m && m.shell < 6 ? m : null);
  if (!src) return;
  const x = s ? s.x : m.sx;
  const by = s ? s.by : m.sy;
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, x * dpr, by * dpr);
  // (the empty shell fades once he has gone on his way)
  if (!s) ctx.globalAlpha = Math.min(1, (6 - m.shell) / 1.2);
  else if (s.open) ctx.globalAlpha = Math.min(1, Math.max(0, OPENED_STAY - s.openT));
  if (s && s.wob > 0) ctx.rotate(Math.sin(s.t * 32) * 0.2 * s.wob);
  ctx.scale(K, K);
  drawBox(ctx, s ? s.heat : 0, s ? s.cracked : false, !s, s && s.open ? Math.min(1, s.openT / 0.55) : undefined);
  // the knocking, heard from outside
  if (s && s.knockT > 0) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.globalAlpha = Math.min(1, s.knockT / 0.25);
    for (const side of [-1, 1]) {
      for (const [y, len] of [[-92, 15], [-70, 11]]) {
        ctx.beginPath();
        ctx.moveTo(side * 54, y);
        ctx.lineTo(side * (54 + len), y - (y < -80 ? 8 : 1));
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

// the coins and the door
export function drawSafeLoot(ctx, dpr, world) {
  drawKeyFlight(ctx, dpr, world);
  ctx.save();
  const d = world.safeDoor;
  if (d) {
    ctx.setTransform(dpr, 0, 0, dpr, d.x * dpr, (d.y - d.z) * dpr);
    ctx.globalAlpha = Math.min(1, (7 - d.age) / 1.5);
    ctx.rotate(d.rot);
    ctx.scale(K, K);
    if (d.z === 0) ctx.scale(1, 0.55);
    drawDoor(ctx, true);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.5;
  for (const c of world.coins) {
    ctx.globalAlpha = Math.min(1, (7 - c.age) / 1.2);
    const w = c.z > 0 ? 0.5 + 2 * Math.abs(Math.cos(c.spin)) : 2.5;
    ctx.fillStyle = '#ffcf3a';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y - c.z, w, c.z > 0 ? 2.5 : 1.5, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

// him, while he is on his way out: drawn as the unit he is, with the handshake and the raised hat
export function moneyUnit(world) {
  const m = world.money;
  if (!m) return null;
  return {
    mrMoney: true, species: 'moneyman', def: { ...SPECIES.moneyman.def, size: SPECIES.moneyman.def.size * (m.phase === 'climb' ? 0.55 + 0.45 * Math.min(1, m.t / 0.9) : 1) }, x: m.x, y: m.y, sk: m.y, facing: m.facing, anim: m.anim, moving: m.moving,
    pose: 0, gaze: 1, breath: m.shell, hp: SPECIES.moneyman.def.hp, hit: 0, flash: 0, burn: 0, atk: 0, recoil: 0,
    tip: m.phase === 'tip' ? Math.sin(Math.min(1, m.t / 1.1) * Math.PI) : 0,
  };
}

export function drawHandshake(ctx, dpr, world) {
  const m = world.money;
  if (!m || m.phase !== 'shake' || !m.friend) return;
  const f = m.friend;
  const mx = (m.x + f.x) / 2;
  const my = (m.y + f.y) / 2 + 3 + Math.sin(m.t * 16) * 1.3;
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineCap = 'round';
  for (const [who, colour] of [[m, '#232c4a'], [f, '#4a4654']]) {
    const sx = who.x + (mx > who.x ? 4 : -4);
    for (const [w, c] of [[2.9, INK], [1.9, colour]]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(sx, who.y + 3);
      ctx.lineTo(mx, my);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  ctx.ellipse(mx, my, 2.3, 1.8, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
