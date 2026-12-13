// The key to the safe (safe.js). While the safe is standing there, the first Wizard to get up a wizard tower finds it: it
// pops out of the roof like a coin, he comes down, carries it over and unlocks the door, and out comes a lamp. The lamp does
// nothing yet.
import { TAU, K, FEET } from './config.js?v=513';
import { OUT } from './sprites.js?v=513';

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
  s.key = { who: u, phase: 'pop', t: 0, x: p.x, top: p.y - m.height, door: p.y - 6, via: false };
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
const GOLD = '#ffcf3a';
const GOLD_DARK = '#c8901c';

function shape(g, fill, lw, trace) {
  g.beginPath();
  trace();
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = lw;
  g.stroke();
}

// a four-pointed glint
function glint(g, x, y, r, fill) {
  g.beginPath();
  g.moveTo(x, y - r);
  g.quadraticCurveTo(x, y, x + r, y);
  g.quadraticCurveTo(x, y, x, y + r);
  g.quadraticCurveTo(x, y, x - r, y);
  g.quadraticCurveTo(x, y, x, y - r);
  g.fillStyle = fill;
  g.fill();
}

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

// the lamp: a violet and gold one, a good size bigger than the Genie's. Origin: the middle of its foot; the spout is in front
function drawLampShape(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  // the curled handle behind
  for (const [col, wide] of [[OUT, 6.6], [GOLD, 3.4]]) {
    g.strokeStyle = col;
    g.lineWidth = wide;
    g.beginPath();
    g.moveTo(-17, -23);
    g.bezierCurveTo(-32, -34, -40, -10, -19, -12);
    g.stroke();
    g.beginPath();
    g.moveTo(-27, -26.5);
    g.bezierCurveTo(-34, -34, -24, -39, -22, -32);
    g.stroke();
  }
  // a stepped foot
  shape(g, GOLD_DARK, 1.8, () => {
    g.moveTo(-13, 0);
    g.lineTo(-9, -4.6);
    g.lineTo(9, -4.6);
    g.lineTo(13, 0);
    g.closePath();
  });
  shape(g, GOLD, 1.8, () => {
    g.moveTo(-6, -4.6);
    g.lineTo(-3.6, -9);
    g.lineTo(3.6, -9);
    g.lineTo(6, -4.6);
    g.closePath();
  });
  // the bowl, drawn up into the spout
  shape(g, '#6d3fc4', 1.8, () => {
    g.moveTo(-20, -18);
    g.bezierCurveTo(-20, -30, -8, -31, 1, -30.6);
    g.quadraticCurveTo(14, -30, 20, -23);
    g.quadraticCurveTo(28, -22, 29, -34);
    g.lineTo(38, -32);
    g.quadraticCurveTo(35, -11, 16, -11);
    g.quadraticCurveTo(9, -7.6, 0, -8);
    g.bezierCurveTo(-13, -8, -20, -12, -20, -18);
    g.closePath();
  });
  // a gold band round it
  for (const [col, wide] of [[OUT, 6.6], [GOLD, 3.6]]) {
    g.strokeStyle = col;
    g.lineWidth = wide;
    g.beginPath();
    g.moveTo(-18.4, -17);
    g.quadraticCurveTo(0, -12.6, 18.4, -18.6);
    g.stroke();
  }
  // a big stone in the middle of it and a small one either side
  shape(g, '#6ff0ff', 1.5, () => {
    g.moveTo(0, -23);
    g.lineTo(6.4, -15.6);
    g.lineTo(0, -9.4);
    g.lineTo(-6.4, -15.6);
    g.closePath();
  });
  for (const [x, y] of [[-12, -16], [12, -17]]) shape(g, '#ff5c8a', 1.5, () => g.arc(x, y, 2.4, 0, TAU));
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.ellipse(-1.8, -17.6, 1.5, 2.6, 0.7, 0, TAU);
  g.fill();
  // the collar on the spout
  shape(g, GOLD, 1.5, () => {
    g.moveTo(27.4, -34.6);
    g.lineTo(39.6, -32);
    g.lineTo(38.4, -28);
    g.lineTo(27.8, -30.4);
    g.closePath();
  });
  // the neck, the domed lid and its star
  shape(g, GOLD, 1.5, () => g.roundRect(-10, -33.6, 20, 4.2, 2));
  shape(g, '#9a6cf0', 1.8, () => {
    g.moveTo(-8.4, -33.6);
    g.bezierCurveTo(-13, -41, -3, -42, 0, -48);
    g.bezierCurveTo(3, -42, 13, -41, 8.4, -33.6);
    g.closePath();
  });
  shape(g, GOLD, 1.5, () => g.arc(0, -49, 2.6, 0, TAU));
  glint(g, 0, -57, 6.4, '#fff3a8');
  // shine
  g.strokeStyle = 'rgba(214, 190, 255, 0.95)';
  g.lineWidth = 1.9;
  g.beginPath();
  g.moveTo(-15, -22);
  g.quadraticCurveTo(-11, -27, -3, -27.4);
  g.stroke();
  g.beginPath();
  g.moveTo(-5.4, -36);
  g.quadraticCurveTo(-5.6, -39, -2.4, -41.4);
  g.stroke();
}

// out of the safe: first seen inside the doorway, then it rises up over it and hangs there, shining
function drawMagicLamp(ctx, dpr, s) {
  const t = s.openT;
  if (t < 0.3) return;
  const out = smooth(clamp((t - 0.6) / 1.3));
  const x = lerp(s.x - 3, s.x - 1, out);
  const y = lerp(s.by - 7, s.by - 40, out) + Math.sin(t * 1.8) * 1.6 * out;
  const size = lerp(0.5, 1, out);
  const show = clamp((t - 0.3) / 0.3);
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr);
  ctx.globalAlpha = show;
  ctx.scale(K * size, K * size);
  // its glow
  const r = 56 + Math.sin(t * 2.1) * 4;
  const glow = ctx.createRadialGradient(2, -26, 6, 2, -26, r);
  glow.addColorStop(0, 'rgba(255, 214, 90, 0.75)');
  glow.addColorStop(0.55, 'rgba(176, 130, 255, 0.34)');
  glow.addColorStop(1, 'rgba(150, 100, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(2 - r, -26 - r, r * 2, r * 2);
  // glints circling it, passing behind and then in front
  const circle = (front) => {
    for (let i = 0; i < 4; i++) {
      const a = t * 0.9 + (i / 4) * TAU;
      if (Math.sin(a) >= 0 !== front) continue;
      glint(ctx, 3 + Math.cos(a) * 50, -23 + Math.sin(a) * 17, (front ? 6.4 : 4.4) * out, i % 2 ? '#c9a2ff' : '#ffe46b');
    }
  };
  circle(false);
  drawLampShape(ctx);
  circle(true);
  // a violet smoke curling up from the spout
  for (let i = 0; i < 7; i++) {
    const q = (t * 0.4 + i / 7) % 1;
    ctx.globalAlpha = show * out * 0.7 * Math.sin(q * Math.PI);
    ctx.fillStyle = '#b996ff';
    ctx.beginPath();
    ctx.arc(37 + Math.sin(q * 6.5) * 7, -36 - q * 34, 1.6 + q * 4.6, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// drawn over the units: the key on its way, or the lamp once the door is open
export function drawKeyAndLamp(ctx, dpr, world) {
  const s = world.safe;
  if (!s) return;
  ctx.save();
  if (s.open) drawMagicLamp(ctx, dpr, s);
  else if (s.key) drawKey(ctx, dpr, world, s);
  ctx.restore();
}
