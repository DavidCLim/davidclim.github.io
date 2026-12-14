// The key to the safe (safe.js). While the safe is standing there, the first Wizard to get up a wizard tower finds it: it
// pops out of the roof like a coin, he comes down, carries it over and unlocks the door, and out comes a lamp (gizard.js).
import { TAU, K, FEET } from './config.js?v=604';
import { releaseLamp, shape, glint, GOLD } from './gizard.js?v=604';

const POP = 1.15; // seconds: the key jumping out of the tower
const UNLOCK = 1.2; // and going into the lock and turning
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v) => v * v * (3 - 2 * v);
const lerp = (a, b, q) => a + (b - a) * q;
// where the lock's dial is, from the safe's foot
const DIAL = [-5, -15];

// is the pointer on the shut safe?
export function safeUnder(world, x, y) {
  const s = world.safe;
  return !!s && !s.open && Math.abs(x - s.x) <= 17 && y >= s.by - 34 && y <= s.by + 3;
}

// the safe is going (or gone): whoever was fetching its key stops
export function dropKey(world) {
  const k = world.safe && world.safe.key;
  if (!k) return;
  k.who.errand = false;
  world.safe.key = null;
}

function sparkle(world, x, y, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    world.sparks.push({ x: x + Math.cos(a) * 3, y: y + Math.sin(a) * 3, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 0.4, max: 0.4 });
  }
}

// who has found it: a Wizard standing at the top of a tower
export function stepKey(world) {
  const s = world.safe;
  if (!s || s.open) return;
  if (s.key) {
    const u = s.key.who;
    if (u.dead || !world.units.includes(u)) s.key = null; // (it goes back to the towers for the next one)
    return;
  }
  const u = world.units.find((w) => w.species === 'mage' && !w.dead && w.perch && w.perch.state === 'up');
  if (!u) return;
  const p = u.perch.p;
  const m = u.def.perch;
  s.key = { who: u, tower: p, phase: 'pop', t: 0, x: p.x, top: p.y - m.height, door: p.y - 6, via: false };
  u.errand = true;
  u.castT = 0;
  u.castFire = false;
  if (world.sfx) {
    world.sfx('clink', p.x);
    world.sfx('magic', p.x);
  }
}

function next(k, phase) {
  k.phase = phase;
  k.t = 0;
}

// the Wizard's own step while he is about it (in place of his spell casting)
export function stepErrand(world, u, dt) {
  const s = world.safe;
  const k = s && s.key;
  if (!k || k.who !== u) {
    u.errand = false;
    return;
  }
  const m = u.def.perch;
  k.t += dt;
  u.castT = 0;
  u.castFire = false;
  u.kx = u.ky = 0;
  u.pose = 1;
  if (u.perch && (u.perch.p.dead || !world.props.includes(u.perch.p))) {
    // the tower is knocked down under him: straight on to the safe
    u.perch = null;
    if (k.phase !== 'walk' && k.phase !== 'unlock') startWalk(world, u, k);
  }
  if (k.phase === 'pop') {
    if (k.t - dt < POP * 0.5 && k.t >= POP * 0.5) sparkle(world, k.x, k.top - 50, 10, 46);
    if (k.t >= POP) next(k, 'down');
  } else if (k.phase === 'down') {
    // back down through the roof: coming up, run backwards (the tower draws him from these)
    u.perch.state = 'rise';
    u.perch.t = Math.max(0, m.rise - k.t);
    if (k.t >= m.rise) next(k, 'out');
  } else if (k.phase === 'out') {
    u.perch.state = 'enter';
    u.perch.t = Math.max(0, m.enter - k.t);
    if (k.t >= m.enter) {
      u.perch.p.guest = null;
      u.perch = null;
      startWalk(world, u, k);
    }
  } else if (k.phase === 'walk') {
    // round the side of it if he comes from behind, then to the front of the door
    const tx = k.via ? s.x + k.side * 29 : s.x - 19;
    const ty = (k.via ? s.by + 6 : s.by + 8) - FEET;
    const dx = tx - u.x;
    const dy = ty - u.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 2.5) {
      if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
      const step = Math.min(dist, u.def.speed * u.speedMul * 1.15 * dt);
      u.x += (dx / dist) * step;
      u.y += (dy / dist) * step;
      u.moving = true;
      u.anim += dt * 7.3;
    } else if (k.via) k.via = false;
    else {
      u.facing = 1;
      k.from = [u.x, u.y - 20];
      next(k, 'unlock');
    }
  } else if (k.phase === 'unlock') {
    u.facing = 1;
    if (k.t - dt < UNLOCK * 0.6 && k.t >= UNLOCK * 0.6 && world.sfx) world.sfx('clink', s.x);
    if (k.t >= UNLOCK) {
      u.errand = false;
      s.key = null;
      s.open = true;
      s.openT = 0;
      releaseLamp(world, s, u, k.tower);
      s.wob = 0.2;
      sparkle(world, s.x + DIAL[0], s.by + DIAL[1], 14, 60);
      if (world.sfx) {
        world.sfx('knock', s.x);
        world.sfx('magic', s.x);
      }
    }
  }
}

function startWalk(world, u, k) {
  next(k, 'walk');
  k.via = u.y + FEET < world.safe.by;
  k.side = u.x < world.safe.x ? -1 : 1;
}

// ---------------------------------------------------------------- drawing
// the key, upright, centred on (0, 0): a ring to hold it by and two teeth
function drawKeyShape(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  shape(g, GOLD, 1.8, () => g.rect(2, 9, 8, 4.4));
  shape(g, GOLD, 1.8, () => g.rect(2, 15.6, 6, 4.4));
  shape(g, GOLD, 1.8, () => g.roundRect(-3, -5, 6, 27, 2.6));
  shape(g, GOLD, 1.8, () => g.arc(0, -13, 10, 0, TAU));
  shape(g, '#fff3bf', 1.5, () => g.arc(0, -13, 4, 0, TAU));
  g.strokeStyle = 'rgba(255, 250, 220, 0.95)';
  g.lineWidth = 1.7;
  g.beginPath();
  g.arc(0, -13, 7, Math.PI * 0.95, Math.PI * 1.45);
  g.stroke();
}

function keyAt(ctx, dpr, x, y, turn, tilt) {
  ctx.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr);
  ctx.rotate(tilt);
  ctx.scale(K * turn, K);
  drawKeyShape(ctx);
}

function drawKey(ctx, dpr, world, s) {
  const k = s.key;
  const u = k.who;
  const rest = k.top - 30; // (just over his hat)
  if (k.phase === 'pop') {
    // up like a coin out of a block, spinning, and down again to over his head
    const q = clamp(k.t / POP);
    const y = q < 0.5 ? lerp(k.top - 8, k.top - 52, 1 - (1 - q * 2) ** 2) : lerp(k.top - 52, rest, ((q - 0.5) * 2) ** 2);
    const turn = Math.cos(TAU * 3 * (1 - (1 - q) ** 2));
    keyAt(ctx, dpr, k.x, y, turn, 0);
    if (q > 0.4 && q < 0.85) {
      const a = Math.sin(((q - 0.4) / 0.45) * Math.PI);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const [dx, dy, r] of [[-11, -55, 4], [12, -49, 3.2], [-8, -41, 2.6], [9, -61, 2.4]]) glint(ctx, k.x + dx, k.top + dy, r * a, '#ffe46b');
    }
  } else if (k.phase === 'down' || k.phase === 'out') {
    const all = u.def.perch.rise + u.def.perch.enter;
    const q = clamp(((k.phase === 'out' ? u.def.perch.rise : 0) + k.t) / all);
    keyAt(ctx, dpr, k.x, lerp(rest, k.door - 26, smooth(q)), 1, 0);
  } else if (k.phase === 'walk') {
    keyAt(ctx, dpr, u.x, u.y - 20 + Math.sin(k.t * 7) * 1.2, 1, 0);
  } else if (k.phase === 'unlock') {
    // over to the dial, points itself at the lock, and turns
    const q = clamp(k.t / UNLOCK);
    const fly = smooth(clamp(q / 0.45));
    const x = lerp(k.from[0], s.x + DIAL[0] - 4.6, fly);
    const y = lerp(k.from[1], s.by + DIAL[1], fly) - Math.sin(fly * Math.PI) * 5;
    const twist = clamp((q - 0.55) / 0.35);
    const flat = lerp(1, -1, smooth(twist));
    ctx.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr);
    ctx.scale(1, flat === 0 ? 0.01 : flat); // (turned about its own shaft)
    ctx.rotate((-Math.PI / 2) * fly);
    ctx.scale(K, K);
    drawKeyShape(ctx);
  }
}

// drawn over the units: the key on its way
export function drawKeyFlight(ctx, dpr, world) {
  const s = world.safe;
  if (!s) return;
  ctx.save();
  if (s.key) drawKey(ctx, dpr, world, s);
  ctx.restore();
}
