// The Gobling Gizard's other sand powers (his tornado and its orbs are in gizard.js):
//   quicksand: a vast pool of it, the Genie's kind many times over, under the thickest of them
//   the hand:  a great hand of sand comes up out of the ground, takes hold of someone, lifts them high and throws them
//              down. Whoever is too heavy to lift gets it brought down on top of them instead
// All of it is made as the Genie's sand is: soft, with no hard edges, and a few grains about it
import { TAU, FEET } from './config.js?v=518';
import { dust, spray, crowd, castPit, cloud, SAND, TONES } from './genie.js?v=518';
import { interrupt, tooHeavy } from './bubble.js?v=518';
import { shape } from './gizard.js?v=518';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v) => v * v * (3 - 2 * v);
const lerp = (a, b, q) => a + (b - a) * q;
const frac = (v) => v - Math.floor(v);
const hash = (n) => frac(Math.sin(n * 12.9898 + 4.137) * 43758.5453);

// the hand, in seconds: up out of the ground, shut on them, up with them, down, and gone
const RISE = 0.32;
const SHUT = 0.5;
const LIFTED = 1.15;
const DOWN = 1.34;
const GONE = 1.95;

export function resetGizardFx(world) {
  world.gzHands = [];
  world.gzBits = []; // (pieces of the swept-up tower)
  world.gzPops = []; // (lamps put down on the field and now going off)
}

// which he will do next: quicksand whenever it is ready, and otherwise his tornado and the hand by turns
export function pickMove(world, u, dist) {
  if (u.pitCd <= 0 && dist <= u.def.pool.range && !world.gnPits.some((p) => p.owner === u)) return 'sand';
  const storm = !world.gnTwisters.some((w) => w.owner === u && w.orbs);
  return storm && u.gzLast !== 'storm' && dist >= 55 ? 'storm' : 'hand';
}

// can the hand get hold of them at all (one in quicksand can be plucked out of it)
const reachable = (o) => !o.dead && !o.buried && !o.lamped && !o.swept && o.popT == null && !o.soapShield && !o.bubble && !o.vined && !o.sipped && !o.latched && !(o.perch && o.perch.state !== 'walk');

// who it takes: the biggest of those in reach
function victim(world, u, t, reach) {
  let best = null;
  let most = 0;
  for (const o of world.units) {
    if (o.side === u.side || !reachable(o) || Math.hypot(o.x - u.x, o.y - u.y) > reach) continue;
    const worth = o.hp + (world.gzHands.some((h) => h.o === o) ? -1e6 : 0);
    if (!best || worth > most) {
      most = worth;
      best = o;
    }
  }
  return best || (reachable(t) ? t : null);
}

export function releaseMove(world, u, move, t) {
  if (move === 'sand') {
    const m = u.def.pool;
    castPit(world, u, crowd(world, u.side, u, m.radius, m.range) || { x: t.x, y: t.y }, m);
    u.pitCd = rand(m.cooldown[0], m.cooldown[1]);
    return;
  }
  const m = u.def.moves.hand;
  const o = victim(world, u, t, u.def.range);
  if (!o) return;
  const dir = o.x >= u.x ? 1 : -1;
  world.gzHands.push({
    o,
    x: o.x,
    y: o.y,
    lift: 0,
    age: 0,
    dir, // (which way it throws them: away from him)
    heavy: tooHeavy(o),
    size: Math.max(1, Math.min(1.7, (o.def.radius || 6) / 7)),
    held: false,
    side: u.side,
    owner: u,
    spec: m,
  });
  dust(world, o.x, o.y, 10, 18);
  if (world.sfx) world.sfx('whoosh', o.x);
}

// let go of them, however that comes about
function letGo(h) {
  if (!h.held) return;
  h.held = false;
  const o = h.o;
  if (o.swept !== h) return;
  o.swept = null;
  o.lift = 0;
  o.roll = 0;
}

function slam(world, h) {
  const m = h.spec;
  const o = h.o;
  const thrown = h.held && o.swept === h;
  letGo(h);
  if (thrown || (h.heavy && !o.dead && Math.hypot(o.x - h.x, o.y - h.y) < 30)) {
    o.dazed = Math.max(o.dazed || 0, m.dizzy);
    world.hurt(o, (h.heavy ? m.heavy : m.damage) * rand(0.9, 1.1), o.x, o.y, 'magic', h.owner);
  }
  // whoever is right where it comes down is knocked aside
  world.eachEnemyNear(h.side, h.x, h.y, m.splash + 12, (p) => {
    if (p === o || p.dead || p.buried || p.swept || p.def.noKnock) return;
    const dx = p.x - h.x;
    const dy = p.y - h.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > m.splash) return;
    p.kx += (dx / d) * m.knock;
    p.ky += (dy / d) * m.knock * 0.7;
  });
  dust(world, h.x, h.y, 22, 30);
  spray(world, h.x, h.y + FEET - 4, 18, 150, 0.2);
  if (world.sfx) {
    world.sfx('smash', h.x);
    world.sfx('slam', h.x);
  }
}

function stepHand(world, h, dt) {
  const m = h.spec;
  const o = h.o;
  const was = h.age;
  h.age += dt;
  const age = h.age;
  // until it has them it goes where they go
  if (age < RISE && reachable(o)) {
    h.x = o.x;
    h.y = o.y;
  }
  if (was < RISE && age >= RISE && !h.heavy && reachable(o) && Math.hypot(o.x - h.x, o.y - h.y) < 24) {
    interrupt(o);
    o.mired = null;
    o.sunk = 0;
    o.swept = h;
    h.held = true;
    h.x = h.fromX = o.x;
    h.y = o.y;
    h.toX = Math.max(10, Math.min(world.w - 10, o.x + h.dir * m.toss));
    spray(world, o.x, o.y + FEET - 3, 8, 70);
  }
  // (dead, or something else has taken them)
  if (h.held && (o.dead || o.buried || o.swept !== h)) letGo(h);
  if (h.heavy) {
    if (age < LIFTED && !o.dead) {
      h.x = o.x;
      h.y = o.y;
    }
  } else if (age >= SHUT && age < LIFTED) {
    h.lift = m.height * smooth(clamp((age - SHUT) / 0.45));
  } else if (age >= LIFTED && age < DOWN) {
    const q = (age - LIFTED) / (DOWN - LIFTED);
    h.lift = m.height * (1 - q * q);
    if (h.held) h.x = lerp(h.fromX, h.toX, q);
  } else if (age >= DOWN) h.lift = 0;
  if (h.held) {
    const q = clamp((age - LIFTED) / (DOWN - LIFTED));
    o.x = h.x;
    o.y = h.y;
    o.lift = h.lift;
    o.roll = (age < LIFTED ? Math.sin(age * 9) * 0.12 * clamp((age - SHUT) / 0.3) : h.dir * q * 1.5);
    o.kx = o.ky = 0;
    o.moving = false;
    o.dazed = Math.max(o.dazed || 0, 0.1); // (whatever they meant to do must wait)
  }
  if (was < DOWN && age >= DOWN) slam(world, h);
  return age < GONE;
}

export function stepMoves(world, dt) {
  if (world.gzHands.length) world.gzHands = world.gzHands.filter((h) => stepHand(world, h, dt));

  for (const b of world.gzBits) {
    b.age += dt;
    if (b.h <= 0 && b.vh <= 0) continue; // (lying where it fell)
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vh -= 320 * dt;
    b.h = Math.max(0, b.h + b.vh * dt);
    b.rot += b.spin * dt;
  }
  world.gzBits = world.gzBits.filter((b) => b.age < b.life);
}

// ---------------------------------------------------------------- drawing
// they take their turn among the units, by where they stand: the palm and arm behind whoever it holds, the fingers over
export function pushMoves(world, list) {
  for (const h of world.gzHands) {
    list.push({ gz: 'hand', it: h, sk: h.y - 0.6 });
    list.push({ gz: 'grip', it: h, sk: h.y + 0.8 });
  }
  for (const b of world.gzBits) list.push({ gz: 'bit', it: b, sk: b.y - FEET });
}

// The hand is painted once and stamped: soft-edged, lit from the upper left, with grain in it. S: art pixels to a world one
const S = 6;
const W = 56;
const H = 64;
const MID = [28, 34]; // the middle of the palm
let art = null;

// a soft-edged shape: only the blurred shadow of the strokes lands on the canvas
function soft(g, strokes) {
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.shadowColor = `rgb(${SAND.body})`;
  g.shadowBlur = 1.5 * S;
  g.shadowOffsetX = 4000;
  g.strokeStyle = '#000';
  g.translate(-4000 + MID[0] * S, MID[1] * S);
  g.scale(S, S);
  for (let n = 0; n < 2; n++) {
    for (const [wide, ...p] of strokes) {
      g.lineWidth = wide;
      g.beginPath();
      g.moveTo(p[0], p[1]);
      if (p.length > 4) g.quadraticCurveTo(p[2], p[3], p[4], p[5]);
      else g.lineTo(p[2], p[3]);
      g.stroke();
    }
  }
  g.restore();
}

function paintHand(strokes, creases) {
  const c = document.createElement('canvas');
  c.width = W * S;
  c.height = H * S;
  const g = c.getContext('2d');
  soft(g, strokes);
  // colour it, keeping to what is there
  g.globalCompositeOperation = 'source-atop';
  const gr = g.createLinearGradient(6 * S, 6 * S, 48 * S, 56 * S);
  gr.addColorStop(0, `rgb(${SAND.pale})`);
  gr.addColorStop(0.35, `rgb(${SAND.light})`);
  gr.addColorStop(0.65, `rgb(${SAND.body})`);
  gr.addColorStop(1, `rgb(${SAND.shade})`);
  g.fillStyle = gr;
  g.fillRect(0, 0, c.width, c.height);
  g.translate(MID[0] * S, MID[1] * S);
  g.scale(S, S);
  g.lineCap = 'round';
  for (const [a, wide, ...p] of creases) {
    g.strokeStyle = `rgba(${SAND.deep}, ${a})`;
    g.lineWidth = wide;
    g.beginPath();
    g.moveTo(p[0], p[1]);
    g.quadraticCurveTo(p[2], p[3], p[4], p[5]);
    g.stroke();
  }
  for (let n = 0; n < 210; n++) {
    g.fillStyle = TONES[Math.floor(hash(n + 3) * TONES.length)];
    const r = 0.3 + hash(n + 9) * 0.45;
    g.fillRect(-26 + hash(n + 1) * 52, -30 + hash(n + 2) * 52, r, r);
  }
  return c;
}

function handArt() {
  if (art) return art;
  // open: the wrist, the palm, four fingers up and the thumb out to the side
  const fingers = [-8.2, -2.8, 2.8, 8.2].map((x, i) => [5, x, -2, x * 1.12, -13, x * 1.3, -20 - (i === 1 || i === 2 ? 3 : 0)]);
  const open = paintHand(
    [[15, 0, 8, 0, 18], [19, -1.5, 1, 1.5, 1], ...fingers, [6.4, -7, 5, -16, 3, -18, -8]],
    [[0.55, 1.1, -5.6, -3, -6.2, -10, -7, -18], [0.55, 1.1, 0, -4, 0, -12, 0, -21], [0.55, 1.1, 5.6, -3, 6.2, -10, 7, -18], [0.5, 1.3, -8, -2, -3, 3, -5, 10], [0.35, 1.1, -7, -1, 2, -4, 9, -2]],
  );
  // shut: the fingers come round across the front and the thumb over to meet them
  const grip = paintHand(
    [
      [4.2, 13, 3, 3, 0.6, -8, 3],
      [4.4, 13.5, 7.6, 3, 5.8, -9.5, 8],
      [4.2, 12.5, 12, 3, 11.4, -7, 12],
      [5, -13, 9, -11, 1, -3, 5],
    ],
    [[0.55, 1, 12, 5.4, 3, 3.4, -8, 5.6], [0.55, 1, 12, 9.8, 3, 8.8, -8, 10]],
  );
  art = { open, grip };
  return art;
}

// stamp one of them about (x, y)
function stamp(g, img, x, y, size, turn, flipX, flipY = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(size * flipX, size * flipY);
  g.drawImage(img, -MID[0], -MID[1], W, H);
  g.restore();
}

// the arm of sand it is on, up out of the ground: a soft ribbon, wide at the foot, snaking
function arm(g, x0, y0, x1, y1, bow, size, t) {
  const mx = (x0 + x1) / 2 + bow;
  const my = (y0 + y1) / 2;
  const at = (q) => [(1 - q) ** 2 * x0 + 2 * (1 - q) * q * mx + q * q * x1, (1 - q) ** 2 * y0 + 2 * (1 - q) * q * my + q * q * y1];
  for (const [rgb, swell, a] of [[SAND.body, 1.6, 0.3], [SAND.body, 1, 0.95], [SAND.light, 0.45, 0.9]]) {
    const left = [];
    const right = [];
    for (let i = 0; i <= 14; i++) {
      const q = i / 14;
      const [px, py] = at(q);
      const [ax, ay] = at(Math.min(1, q + 0.05));
      const [bx, by] = at(Math.max(0, q - 0.05));
      const d = Math.hypot(ax - bx, ay - by) || 1;
      const nx = -(ay - by) / d;
      const ny = (ax - bx) / d;
      const off = Math.sin(t * 9 - q * 8) * 1.6 * Math.sin(q * Math.PI);
      const half = lerp(9, 4.6, Math.sin(q * Math.PI * 0.75)) * size * swell;
      left.push([px + nx * (off + half), py + ny * (off + half)]);
      right.push([px + nx * (off - half), py + ny * (off - half)]);
    }
    g.beginPath();
    [...left, ...right.reverse()].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fillStyle = `rgba(${rgb}, ${a})`;
    g.fill();
  }
  // grains running up it
  for (let n = 0; n < 14; n++) {
    const [px, py] = at(frac(hash(n + 40) + t * (0.5 + hash(n + 41) * 0.5)));
    g.fillStyle = TONES[Math.floor(hash(n + 42) * TONES.length)];
    g.fillRect(px + (hash(n + 43) - 0.5) * 16 * size, py, 1.3, 1.3);
  }
}

function drawHand(g, h, front) {
  const age = h.age;
  const gone = clamp((age - DOWN - 0.15) / (GONE - DOWN - 0.15));
  const up = smooth(clamp(age / RISE));
  if (up <= 0.02 || gone >= 1) return;
  const size = h.size * (0.5 + 0.5 * up) * (1 - gone * 0.35);
  const pictures = handArt();
  const floor = h.y + FEET;
  const fade = 1 - gone * gone;
  const face = h.dir;
  if (h.heavy) {
    if (front) return slamRing(g, h);
    // over them, and down flat on top
    const down = clamp((age - LIFTED) / (DOWN - LIFTED)) ** 2;
    const high = lerp(h.spec.height * 1.25, 4, down) * up;
    const x = h.x - face * 6 * (1 - down);
    const y = h.y - high - 8 * h.size + gone * 8;
    g.globalAlpha = fade;
    cloud(g, h.x, floor, 26 * size, 9 * size, SAND.deep, 0.35);
    arm(g, h.x - face * 34, floor + 3, x, y - 14 * size, -face * 16, size, age);
    stamp(g, pictures.open, x, y, size * 1.15, 0, face, -1);
    cloud(g, h.x - face * 34, floor + 2, 18, 7, SAND.body, 0.9);
    g.globalAlpha = 1;
    return;
  }
  // under them: coming up, then carrying, then swinging down
  const shut = smooth(clamp((age - RISE) / (SHUT - RISE))) * (1 - smooth(clamp((age - DOWN + 0.07) / 0.18)));
  const x = h.x;
  const y = h.y + 4 - h.lift + (1 - up) * 14 + gone * 10;
  const turn = age > LIFTED ? face * clamp((age - LIFTED) / (DOWN - LIFTED)) * 1.2 * (1 - gone) : Math.sin(age * 9) * 0.06;
  g.globalAlpha = fade;
  if (!front) {
    cloud(g, x, floor, 24 * size, 8.5 * size, SAND.deep, 0.35);
    arm(g, x - face * 8, floor + 3, x, y + 13 * size, -face * 10 * (1 - gone), size, age);
    stamp(g, pictures.open, x, y - 1, size, turn, face);
    cloud(g, x - face * 8, floor + 2, 18, 7, SAND.body, 0.9);
  } else {
    if (shut > 0.02) {
      g.globalAlpha = fade * clamp(shut * 1.6);
      stamp(g, pictures.grip, x + face * (1 - shut) * 9, y, size, turn, face);
    }
    g.globalAlpha = 1;
    slamRing(g, h);
  }
  g.globalAlpha = 1;
}

// the shock of it across the ground
function slamRing(g, h) {
  const q = (h.age - DOWN) / 0.42;
  if (q <= 0 || q >= 1) return;
  const r = 16 + 40 * (1 - (1 - q) ** 2);
  for (const [rgb, wide, a] of [[SAND.shade, 11, 0.4], [SAND.light, 5, 0.8], [SAND.pale, 2, 1]]) {
    g.strokeStyle = `rgba(${rgb}, ${a * (1 - q)})`;
    g.lineWidth = wide * (1 - q * 0.5);
    g.beginPath();
    g.ellipse(h.x, h.y + FEET, r, r * 0.36, 0, 0, TAU);
    g.stroke();
  }
}

export function drawMove(ctx, dpr, d) {
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineJoin = 'round';
  if (d.gz === 'hand') drawHand(ctx, d.it, false);
  else if (d.gz === 'grip') drawHand(ctx, d.it, true);
  else {
    const b = d.it;
    ctx.globalAlpha = clamp((b.life - b.age) / 0.25);
    ctx.translate(b.x, b.y - b.h);
    ctx.rotate(b.rot);
    shape(ctx, b.color, 0.56, () => ctx.roundRect(-b.size / 2, -b.size / 2, b.size, b.size * 0.8, 1));
  }
  ctx.restore();
}
