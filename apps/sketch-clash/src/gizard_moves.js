// The Gobling Gizard's other sand powers (his tornado and its orbs are in gizard.js):
//   spikes: he drives his staff down and a row of sandstone spikes bursts up out of the ground, one after another
//   wave:   a curling wave of sand rolls out from him, carrying off whoever it catches
//   fist:   a great fist of sand rises out of the ground and slams down on the thickest of them
import { TAU, K, FEET } from './config.js?v=517';
import { OUT } from './sprites.js?v=517';
import { dust, spray } from './genie.js?v=517';
import { shape } from './gizard.js?v=517';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v) => v * v * (3 - 2 * v);
const lerp = (a, b, q) => a + (b - a) * q;
const LINE = 1.8 * K;
const SAND = { dark: '#8f5a30', deep: '#b98150', body: '#dda868', light: '#f4d399' };
const RISE = 0.45; // the fist: up,
const FALL = 0.62; // down on them,
const REST = 1.05; // lying there,
const CRUMBLE = 1.5; // and gone

export function resetGizardFx(world) {
  world.gzSpikes = [];
  world.gzWaves = [];
  world.gzFists = [];
  world.gzBits = []; // (pieces of the swept-up tower)
  world.gzPops = []; // (lamps put down on the field and now going off)
}

const ORDER = ['storm', 'fist', 'spikes', 'wave'];

// which he will do next: round them in turn, passing over one that would not reach (and his tornado while one is still out)
export function pickMove(world, u, dist) {
  const m = u.def.moves;
  const can = {
    storm: !world.gnTwisters.some((w) => w.owner === u && w.orbs),
    fist: true,
    spikes: dist <= m.spikes.reach,
    wave: dist <= m.wave.reach,
  };
  // (crowded: the wave, to get them off him)
  if (dist < 55 && u.gzLast !== 'wave') return 'wave';
  const from = u.gzNext || 0;
  for (let i = 0; i < ORDER.length; i++) {
    const move = ORDER[(from + i) % ORDER.length];
    if (can[move]) {
      u.gzNext = (from + i + 1) % ORDER.length;
      return move;
    }
  }
  return 'fist';
}

// where the fist should fall: on whoever has the most about them, of those in reach
function thickest(world, u, t, reach) {
  const near = [];
  for (const o of world.units) {
    if (o.side === u.side || o.dead || o.buried || o.popT != null) continue;
    if (Math.hypot(o.x - u.x, o.y - u.y) <= reach) near.push(o);
  }
  let best = t;
  let most = 0;
  for (let i = 0; i < near.length; i += Math.max(1, Math.floor(near.length / 30))) {
    const a = near[i];
    let n = 0;
    for (const o of near) if (Math.hypot(o.x - a.x, o.y - a.y) <= 34) n++;
    if (n > most) {
      most = n;
      best = a;
    }
  }
  return best;
}

export function releaseMove(world, u, move, t) {
  const m = u.def.moves;
  const x = u.x + u.facing * 14;
  const y = u.y + FEET;
  const dx = t.x - u.x;
  const dy = t.y - u.y;
  const d = Math.hypot(dx, dy) || 1;
  const nx = dx / d;
  const ny = dy / d;
  if (move === 'spikes') {
    const n = Math.min(12, Math.ceil((d + 40) / 17));
    const hit = new Set();
    for (let i = 0; i < n; i++) {
      const along = 20 + i * 17;
      const off = (i % 2 ? 5 : -5) * (i ? 1 : 0);
      world.gzSpikes.push({ x: x + nx * along - ny * off, y: y + ny * along + nx * off, age: -i * 0.045, size: 0.8 + Math.min(0.55, i * 0.06), hit, side: u.side, owner: u, spec: m.spikes });
    }
    dust(world, x, y - FEET, 10, 16);
    if (world.sfx) world.sfx('slam', x);
  } else if (move === 'wave') {
    world.gzWaves.push({ x: x + nx * 6, y: y + ny * 6, nx, ny, age: 0, hit: new Set(), side: u.side, owner: u, spec: m.wave });
    dust(world, x, y - FEET, 12, 26);
    if (world.sfx) world.sfx('whoosh', x);
  } else {
    const spot = thickest(world, u, t, u.def.range);
    const face = spot.x >= u.x ? 1 : -1;
    world.gzFists.push({ x: spot.x, y: spot.y + FEET, bx: spot.x - face * 34, by: spot.y + FEET + 3, face, age: 0, side: u.side, owner: u, spec: m.fist });
    dust(world, spot.x - face * 34, spot.y, 12, 16);
    if (world.sfx) world.sfx('whoosh', spot.x);
  }
}

export function stepMoves(world, dt) {
  for (const s of world.gzSpikes) {
    const was = s.age;
    s.age += dt;
    if (was < 0 && s.age >= 0) {
      dust(world, s.x, s.y - FEET, 4, 9);
      spray(world, s.x, s.y - 6, 4, 70, 0.3);
      const m = s.spec;
      world.eachEnemyNear(s.side, s.x, s.y - FEET, m.radius + 8, (o) => {
        if (o.dead || o.buried || s.hit.has(o) || Math.hypot(o.x - s.x, o.y + FEET - s.y) > m.radius) return;
        s.hit.add(o);
        if (!o.def.noKnock) o.ky -= m.toss;
        world.hurt(o, m.damage * rand(0.9, 1.1), o.x, o.y, 'magic', s.owner);
      });
    }
  }
  world.gzSpikes = world.gzSpikes.filter((s) => s.age < 1);

  for (const w of world.gzWaves) {
    const m = w.spec;
    w.age += dt;
    w.x += w.nx * m.speed * dt;
    w.y += w.ny * m.speed * dt;
    world.eachEnemyNear(w.side, w.x, w.y - FEET, m.half + 24, (o) => {
      if (o.dead || o.buried) return;
      const ox = o.x - w.x;
      const oy = o.y + FEET - w.y;
      const along = ox * w.nx + oy * w.ny;
      const across = -ox * w.ny + oy * w.nx;
      if (along < -12 || along > 16 || Math.abs(across) > m.half + o.def.radius) return;
      if (!o.def.noKnock) {
        // carried along in it
        o.kx = w.nx * m.speed * 1.25;
        o.ky = w.ny * m.speed * 1.25;
      }
      if (w.hit.has(o)) return;
      w.hit.add(o);
      world.hurt(o, m.damage * rand(0.9, 1.1), o.x, o.y, 'magic', w.owner);
    });
    w.puff = (w.puff || 0) - dt;
    if (w.puff <= 0) {
      w.puff = 0.06;
      dust(world, w.x - w.nx * 12, w.y - FEET - w.ny * 12, 2, m.half);
    }
  }
  world.gzWaves = world.gzWaves.filter((w) => w.age < w.spec.life);

  for (const f of world.gzFists) {
    const was = f.age;
    f.age += dt;
    if (was < FALL && f.age >= FALL) {
      const m = f.spec;
      world.eachEnemyNear(f.side, f.x, f.y - FEET, m.radius + 12, (o) => {
        if (o.dead || o.buried) return;
        const ox = o.x - f.x;
        const oy = o.y + FEET - f.y;
        const d = Math.hypot(ox, oy) || 1;
        if (d > m.radius + o.def.radius) return;
        if (!o.def.noKnock) {
          o.kx += (ox / d) * m.knock;
          o.ky += (oy / d) * m.knock * 0.7;
        }
        world.hurt(o, m.damage * (1 - 0.35 * clamp(d / m.radius)), o.x, o.y, 'magic', f.owner);
      });
      dust(world, f.x, f.y - FEET, 24, m.radius);
      spray(world, f.x, f.y - 6, 20, 170, 0.3);
      if (world.sfx) {
        world.sfx('smash', f.x);
        world.sfx('slam', f.x);
      }
    }
  }
  world.gzFists = world.gzFists.filter((f) => f.age < CRUMBLE);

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
// they take their turn among the units, by where they stand
export function pushMoves(world, list) {
  for (const s of world.gzSpikes) if (s.age >= 0) list.push({ gz: 'spike', it: s, sk: s.y - FEET });
  for (const w of world.gzWaves) {
    for (let i = -2; i <= 2; i++) {
      const across = (i / 2) * w.spec.half;
      const back = (i * i) * 3; // (the ends trail a little)
      const y = w.y + w.nx * across - w.ny * back;
      list.push({ gz: 'hump', it: w, x: w.x - w.ny * across - w.nx * back, y, i, sk: y - FEET });
    }
  }
  for (const f of world.gzFists) list.push({ gz: 'fist', it: f, sk: f.y - FEET + 6 });
  for (const b of world.gzBits) list.push({ gz: 'bit', it: b, sk: b.y - FEET });
}

// one spike of sandstone: a tall one with two short beside it
function drawSpike(g, s) {
  const up = smooth(clamp(s.age / 0.09)) * (1 - smooth(clamp((s.age - 0.68) / 0.32)));
  if (up <= 0.02) return;
  const k = s.size;
  g.translate(s.x, s.y);
  g.fillStyle = 'rgba(150, 100, 60, 0.45)';
  g.beginPath();
  g.ellipse(0, 0, 11 * k, 3.6 * k, 0, 0, TAU);
  g.fill();
  for (const [x, wide, high, lean] of [[-6.5, 4, 11, -4], [6.5, 4.4, 14, 4.5], [0, 6, 27, 1]]) {
    const h = high * k * up;
    shape(g, SAND.body, LINE, () => {
      g.moveTo((x - wide) * k, 0);
      g.lineTo((x + lean) * k, -h);
      g.lineTo((x + wide) * k, 0);
      g.quadraticCurveTo(x * k, 2.4 * k, (x - wide) * k, 0);
      g.closePath();
    });
    g.fillStyle = SAND.light;
    g.beginPath();
    g.moveTo((x - wide * 0.6) * k, -0.6);
    g.lineTo((x + lean) * k, -h + 1);
    g.lineTo((x - wide * 0.05) * k, -0.4);
    g.closePath();
    g.fill();
  }
}

// one hump of the wave, curling over the way it is going
function drawHump(g, d) {
  const w = d.it;
  const life = w.spec.life;
  const up = smooth(clamp(w.age / 0.18)) * (1 - smooth(clamp((w.age - (life - 0.3)) / 0.3)));
  if (up <= 0.02) return;
  const k = (1.05 - Math.abs(d.i) * 0.13) * (0.93 + 0.07 * Math.sin(w.age * 11 + d.i * 1.7));
  g.translate(d.x, d.y);
  g.scale((w.nx < 0 ? -1 : 1) * k, up * k);
  shape(g, SAND.body, LINE, () => {
    g.moveTo(-19, 1);
    g.bezierCurveTo(-10, -4, -10, -23, 3, -23);
    g.bezierCurveTo(13, -23, 18, -15, 15, -9);
    g.bezierCurveTo(13.6, -14, 7.6, -15, 6, -11);
    g.bezierCurveTo(4.6, -6.6, 9, -2, 14, 1);
    g.quadraticCurveTo(-2, 4.6, -19, 1);
    g.closePath();
  });
  g.lineCap = 'round';
  g.strokeStyle = SAND.light;
  g.lineWidth = 2.6;
  g.beginPath();
  g.moveTo(-9, -8);
  g.bezierCurveTo(-7, -18, 0, -21, 8, -19);
  g.stroke();
  g.strokeStyle = SAND.deep;
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(-12, -1);
  g.bezierCurveTo(-4, -4, -4, -13, 3, -16);
  g.stroke();
  // sand flung off the lip
  for (let i = 0; i < 4; i++) {
    const q = (w.age * 3 + i * 0.27 + d.i * 0.13) % 1;
    g.fillStyle = i % 2 ? SAND.deep : SAND.light;
    g.fillRect(12 + q * 13, -18 - Math.sin(q * Math.PI) * 9 + q * 10, 2.4 * (1 - q) + 0.8, 2.4 * (1 - q) + 0.8);
  }
}

// the great fist and the arm of sand that holds it
function drawFist(g, f) {
  const age = f.age;
  const top = [f.x, f.y - 72];
  const down = [f.x, f.y - 13];
  let px;
  let py;
  let turn; // (0: knuckles down)
  if (age < RISE) {
    const q = smooth(age / RISE);
    px = lerp(f.bx, top[0], q);
    py = lerp(f.by, top[1], q) - Math.sin(q * Math.PI) * 8;
    turn = -f.face * (1 - q) * 1.1;
  } else if (age < FALL) {
    const q = ((age - RISE) / (FALL - RISE)) ** 2;
    px = lerp(top[0], down[0], q);
    py = lerp(top[1], down[1], q);
    turn = 0;
  } else {
    const q = smooth(clamp((age - REST) / (CRUMBLE - REST)));
    px = down[0];
    py = lerp(down[1], f.y - 2, q) + (age < FALL + 0.12 ? (age - FALL) * 12 : 0);
    turn = 0;
  }
  const gone = clamp((age - REST) / (CRUMBLE - REST));
  const size = smooth(clamp(age / 0.3)) * (1 - gone * 0.55);
  // its shadow, growing under it
  g.fillStyle = `rgba(90, 55, 30, ${0.24 * clamp(age / RISE) * (1 - gone)})`;
  g.beginPath();
  g.ellipse(f.x, f.y, 24 * clamp(0.3 + age / FALL), 9 * clamp(0.3 + age / FALL), 0, 0, TAU);
  g.fill();
  if (age >= FALL && age < FALL + 0.4) {
    // the shock of it across the ground
    const q = (age - FALL) / 0.4;
    for (const [col, wide] of [[SAND.deep, 6], [SAND.light, 2.6]]) {
      g.strokeStyle = col;
      g.globalAlpha = 1 - q;
      g.lineWidth = wide * (1 - q * 0.6);
      g.beginPath();
      g.ellipse(f.x, f.y, 18 + q * 42, (18 + q * 42) * 0.36, 0, 0, TAU);
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  g.globalAlpha = 1 - gone * gone;
  // the arm, up out of the ground
  g.lineCap = 'round';
  const cx = lerp(f.bx, px, 0.12);
  const cy = Math.min(py, f.by) - 30 * (1 - gone);
  for (const [col, wide] of [[OUT, 13.4], [SAND.body, 12.2], [SAND.light, 4]]) {
    g.strokeStyle = col;
    g.lineWidth = wide * size;
    g.beginPath();
    g.moveTo(f.bx, f.by - 2);
    g.quadraticCurveTo(cx, cy, px, py - 8 * size);
    g.stroke();
  }
  shape(g, SAND.deep, LINE, () => g.ellipse(f.bx, f.by, 12, 4.2, 0, 0, TAU));
  // the fist
  g.translate(px, py);
  g.rotate(turn);
  g.scale(f.face * size, size);
  shape(g, SAND.body, LINE, () => g.roundRect(-9, -20, 18, 9, 3)); // the wrist
  shape(g, SAND.body, LINE, () => g.roundRect(-15, -14, 30, 20, 7));
  for (let i = 0; i < 4; i++) shape(g, SAND.body, LINE, () => g.roundRect(-15 + i * 7.5, -1, 7.5, 13, 3.6));
  shape(g, SAND.body, LINE, () => {
    g.moveTo(11, -9);
    g.quadraticCurveTo(21, -7, 19, 2);
    g.quadraticCurveTo(17, 9, 10, 6);
    g.quadraticCurveTo(14, 0, 6, -3);
    g.closePath();
  });
  g.strokeStyle = SAND.light;
  g.lineWidth = 2.4;
  g.beginPath();
  g.moveTo(-10.4, -10);
  g.lineTo(4, -10.4);
  g.stroke();
  g.fillStyle = SAND.dark;
  for (const [x, y] of [[-8, -4], [3, -6], [9, -1], [-3, 2], [-11, 7], [4, 8]]) g.fillRect(x, y, 1.8, 1.8);
}

export function drawMove(ctx, dpr, d) {
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineJoin = 'round';
  if (d.gz === 'spike') drawSpike(ctx, d.it);
  else if (d.gz === 'hump') drawHump(ctx, d);
  else if (d.gz === 'fist') drawFist(ctx, d.it);
  else {
    const b = d.it;
    ctx.globalAlpha = clamp((b.life - b.age) / 0.25);
    ctx.translate(b.x, b.y - b.h);
    ctx.rotate(b.rot);
    shape(ctx, b.color, LINE, () => ctx.roundRect(-b.size / 2, -b.size / 2, b.size, b.size * 0.8, 1));
  }
  ctx.restore();
}
