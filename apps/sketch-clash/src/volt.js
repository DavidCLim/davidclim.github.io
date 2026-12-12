// The Volt Trooper. Alone, he throws lightning that leaps from one enemy on to the next. With friends, he strings a live
// line to a friendly robot (another Volt Trooper first of all) that shocks any enemy crossing it. In free-for-all only
// other Volt Troopers are on his side, so it is only them he links to there.
//
// His is machine lightning, angled like the tracks on a circuit board, to look unlike the Wizard's wavy arcs. None of it is thrown afresh every frame
// (that looks like static): a strike keeps the shape it was made with while it fades, and the pulses on a line only
// slide along it.
import { TAU, K } from './config.js?v=471';
import { drawLayer } from './sprites.js?v=471';
import { VOLT_COILS } from './art_units.js?v=471';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const BOLT_LIFE = 0.26; // seconds a strike takes to fade
const ROD_TIP = 33; // art px from his grip to the ball on the end of his rod

export function resetVoltFx(world) {
  world.volts = []; // strikes, and the little ones off the lines, fading
  world.voltHops = []; // jumps of a chain still to come
  world.voltLinks = []; // the live lines
  world.voltSparks = [];
}

// how high off his middle a unit is struck, or has a line fixed to him
function chest(u) {
  const d = u.def;
  const high = d.fly ? (u.alt || 0) * d.fly.height : d.airborne ? (u.alt || 0) * d.hoverH : 0;
  return u.y - 2 - high;
}

// where a line is fixed to one of its ends: a Volt Trooper's between the balls of his coils
function post(u) {
  if (u.def.kind !== 'volt') return { x: u.x, y: chest(u) - 4 };
  const [[ax, ay], [bx, by]] = VOLT_COILS;
  return { x: u.x + u.facing * ((ax + bx) / 2) * K, y: u.y + ((ay + by) / 2) * K };
}

// a path from one point to another that runs in flat steps joined by 45 degree jogs, like the tracks on a circuit board:
// made once and then kept
function jagged(x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const at = (s, off) => [x0 + ux * s - uy * off, y0 + uy * s + ux * off];
  const pts = [at(0, 0)];
  let s = 0;
  let off = 0;
  let side = Math.random() < 0.5 ? 1 : -1;
  for (;;) {
    const run = rand(5, 11);
    // somewhere new to jog across to, mostly the other side of the middle
    const to = side * (Math.random() < 0.25 ? 0 : rand(2.6, 5));
    if (Math.random() < 0.8) side = -side;
    const jog = Math.abs(to - off);
    // (leaving room at the end to come back to the middle)
    if (s + run + jog + Math.abs(to) + 3 > len) break;
    s += run;
    pts.push(at(s, off));
    s += jog;
    off = to;
    pts.push(at(s, off));
  }
  const back = Math.min(Math.abs(off), len - s);
  pts.push(at(len - back, off), at(len, 0));
  return pts;
}

function addBolt(world, x0, y0, x1, y1, w = 1, life = BOLT_LIFE) {
  world.volts.push({ pts: jagged(x0, y0, x1, y1), x: x1, y: y1, w, age: 0, life });
}

function burst(world, x, y, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU);
    const sp = speed * rand(0.4, 1.2);
    world.voltSparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 16, age: 0, life: rand(0.16, 0.36) });
  }
}

// ---------------------------------------------------------------- the chain
function rodTip(world, u) {
  return world.muzzleOf(u);
}

function strike(world, u, t, from, damage, jumps, struck) {
  const y = chest(t);
  addBolt(world, from.x, from.y, t.x, y, 0.55 + 0.45 * (jumps / u.def.zap.jumps));
  burst(world, t.x, y, 4, 70);
  struck.add(t);
  world.hurt(t, damage * rand(0.9, 1.1), t.x, y, undefined, u);
  if (jumps > 0) world.voltHops.push({ u, last: t, x: t.x, y, damage: damage * u.def.zap.keep, jumps: jumps - 1, struck, wait: u.def.zap.hop });
}

// on to the nearest one it hasn't been through yet
function hop(world, h) {
  const z = h.u.def.zap;
  let best = null;
  let bestD = Infinity;
  world.eachEnemyNear(h.u.side, h.x, h.y, z.leap + 30, (o) => {
    if (o.buried || h.struck.has(o)) return;
    const dist = Math.hypot(o.x - h.x, chest(o) - h.y);
    if (dist <= z.leap + o.def.radius && dist < bestD) {
      best = o;
      bestD = dist;
    }
  });
  if (best) strike(world, h.u, best, { x: h.x, y: h.y }, h.damage, h.jumps, h.struck);
}

export function stepVolt(world, u, dt) {
  const d = u.def;
  const z = d.zap;
  const speed = d.speed * u.speedMul;
  const t = world.acquire(u, dt);
  let vx = 0;
  let vy = 0;
  if (t) {
    const dx = t.x - u.x;
    const dy = t.y - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
    world.aimAt(u, t, dt);
    if (dist > d.holdDist) {
      vx = (dx / dist) * speed;
      vy = (dy / dist) * speed;
    } else if (dist < d.keepOff + t.def.radius) {
      vx = (-dx / dist) * speed * 0.8;
      vy = (-dy / dist) * speed * 0.8;
    }
    u.cdT -= dt;
    if (u.cdT <= 0 && dist <= d.range + t.def.radius && !t.buried) {
      strike(world, u, t, rodTip(world, u), z.damage, z.jumps, new Set());
      u.cdT = rand(z.cooldown[0], z.cooldown[1]);
      u.recoil = 1;
      u.flash = 0.1;
      if (world.sfx) world.sfx('volt', u.x);
    }
    // two Volt Troopers on a line spread out sideways to the fight, to stretch it across more ground, without
    // letting it break
    const p = u.mate;
    if (p && !p.dead && p.def.kind === 'volt') {
      const px = p.x - u.x;
      const py = p.y - u.y;
      const gap = Math.hypot(px, py) || 1;
      if (gap < d.link.apart) {
        const ax = -dy / dist;
        const ay = dx / dist;
        let sign = Math.sign(-(px * ax + py * ay));
        if (Math.abs(px * ax + py * ay) < 2) sign = u.id < p.id ? 1 : -1;
        vx += ax * sign * speed * 0.7;
        vy += ay * sign * speed * 0.7;
      } else if (gap > d.link.reach * 0.88) {
        vx += (px / gap) * speed * 0.7;
        vy += (py / gap) * speed * 0.7;
      }
    }
    const v = Math.hypot(vx, vy);
    if (v > 4) {
      const k = Math.min(1, speed / v);
      u.x += vx * k * dt;
      u.y += vy * k * dt;
      u.moving = true;
    }
    u.pose = Math.min(1, u.pose + dt * 6);
  } else {
    u.aim -= u.aim * Math.min(1, dt * 6);
    world.marchStep(u, dt, speed * 0.85);
    if (u.moving) u.pose = Math.min(1, u.pose + dt * 6);
    else world.idleStep(u, dt);
  }
  if (u.moving) u.anim += dt * 7.3;
}

// ---------------------------------------------------------------- the lines
// can a line be fixed to him just now?
const sound = (u) => !u.dead && !u.buried && !(u.slip > 0) && !(u.dazed > 0);

// Each Volt Trooper holds one line, to a friendly robot within reach: another Volt Trooper if there is one, and one who
// isn't already holding the line to him, so that three or more join up into a net rather than pairing off. He keeps it
// to the same one for as long as he can.
function relink(world) {
  const links = world.voltLinks;
  const volts = [];
  const robots = [];
  for (const u of world.units) {
    if (!u.def.robot || !sound(u)) {
      if (u.mate) u.mate = null;
      continue;
    }
    robots.push(u);
    if (u.def.kind === 'volt') volts.push(u);
  }
  for (const u of volts) {
    const reach = u.def.link.reach;
    const p = u.mate;
    if (p && (!sound(p) || p.side !== u.side || Math.hypot(p.x - u.x, p.y - u.y) > reach * 1.08 || (p.def.kind === 'volt' && p.mate === u && p.id < u.id))) u.mate = null;
    // (a spare line to some other robot is given up for a Volt Trooper who has come within reach)
    const spare = u.mate && u.mate.def.kind !== 'volt';
    if (u.mate && !spare) continue;
    let best = u.mate;
    let bestScore = best ? 1000 + Math.hypot(best.x - u.x, best.y - u.y) : Infinity;
    for (const o of robots) {
      if (o === u || o.side !== u.side || o.mate === u) continue;
      const dist = Math.hypot(o.x - u.x, o.y - u.y);
      if (dist > reach) continue;
      const score = (o.def.kind === 'volt' ? 0 : 1000) + (dist < 24 ? 500 : 0) + dist;
      if (score < bestScore - (o === best ? 0 : 1)) {
        best = o;
        bestScore = score;
      }
    }
    u.mate = best || null;
  }
  // the lines that are up, keeping the ones that already were
  const was = new Map(links.map((l) => [l.key, l]));
  world.voltLinks = [];
  for (const u of volts) {
    const p = u.mate;
    if (!p) continue;
    const key = u.id < p.id ? u.id + ':' + p.id : p.id + ':' + u.id;
    if (world.voltLinks.some((l) => l.key === key)) continue;
    const old = was.get(key);
    world.voltLinks.push(old || { key, a: u, b: p, age: 0, phase: rand(0, TAU), hot: 0 });
  }
}

// whoever of another side is crossing it is shocked
function shockAlong(world, l) {
  const { a, b } = l;
  const g = a.def.link;
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const len2 = abx * abx + aby * aby;
  if (len2 < 100) return; // (too close together for anyone to get between them)
  world.eachEnemyNear(a.side, (a.x + b.x) / 2, (a.y + b.y) / 2, Math.sqrt(len2) / 2 + 40, (o) => {
    if (o.buried || (o.voltAt !== undefined && world.clock - o.voltAt < g.every)) return;
    const q = clamp(((o.x - a.x) * abx + (o.y - a.y) * aby) / len2, 0, 1);
    if (q < 0.06 || q > 0.94) return;
    const x = a.x + abx * q;
    const y = a.y + aby * q;
    if (Math.hypot(o.x - x, o.y - y) > o.def.radius * 0.7 + g.wide) return;
    o.voltAt = world.clock;
    const A = post(a);
    const B = post(b);
    const lx = A.x + (B.x - A.x) * q;
    const ly = A.y + (B.y - A.y) * q;
    addBolt(world, lx, ly, o.x, chest(o), 0.6, 0.2);
    burst(world, o.x, chest(o), 5, 65);
    l.hot = 0.25;
    world.hurt(o, g.damage * rand(0.9, 1.1), o.x, chest(o), undefined, a);
    if (world.sfx) world.sfx('volt', o.x);
  });
}

export function stepVoltFx(world, dt) {
  if (world.voltHops.length) {
    const due = [];
    world.voltHops = world.voltHops.filter((h) => {
      h.wait -= dt;
      if (h.wait > 0) return true;
      due.push(h);
      return false;
    });
    for (const h of due) hop(world, h);
  }
  if (world.live) {
    relink(world);
    for (const l of world.voltLinks) {
      l.age += dt;
      if (l.hot > 0) l.hot -= dt;
      if (l.age > 0.25) shockAlong(world, l); // (once it has reached across)
    }
  } else if (world.voltLinks.length) world.voltLinks = [];
  for (const b of world.volts) b.age += dt;
  if (world.volts.some((b) => b.age >= b.life)) world.volts = world.volts.filter((b) => b.age < b.life);
  for (const s of world.voltSparks) {
    s.age += dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 200 * dt;
  }
  if (world.voltSparks.some((s) => s.age >= s.life)) world.voltSparks = world.voltSparks.filter((s) => s.age < s.life);
}

// ---------------------------------------------------------------- drawing
const alive = (l) => !l.a.dead && !l.b.dead && !l.a.buried && !l.b.buried;

const trace = (path, pts) => pts.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));

// a deep blue edge, the bright blue of it, and a pale middle: crisp and flat, with no soft haze about it
const STROKES = [['18, 58, 160', 0.92, 3.7], ['52, 142, 255', 1, 2.2], ['232, 248, 255', 1, 0.75]];

function strokeBolt(ctx, path, fade, w) {
  for (const [rgb, a, wide] of STROKES) {
    ctx.strokeStyle = `rgba(${rgb}, ${a * fade})`;
    ctx.lineWidth = wide * w;
    ctx.stroke(path);
  }
}

// A line's own shape: a taut wire, with square pulses of power sliding steadily along it from one end to the other
const PULSE = { every: 34, flat: 5, jog: 3.6 };

function linePath(l, clock) {
  const A = post(l.a);
  const B = post(l.b);
  const dx = B.x - A.x;
  const dy = B.y - A.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const grown = Math.min(1, l.age / 0.22);
  const path = new Path2D();
  const { every, flat, jog } = PULSE;
  const wide = flat + jog * 2;
  // the corners of its pulses, as [how far along, how far to the side]
  const corners = [[0, 0]];
  const slide = (clock * 46 + l.phase * 7) % every;
  for (let s = slide - every, i = 0; s < len; s += every, i++) {
    if (s < 3 || s + wide > len - 3) continue; // (one comes in and goes out only where there is room for all of it)
    corners.push([s, 0], [s + jog, jog], [s + jog + flat, jog], [s + wide, 0]);
  }
  corners.push([len, 0]);
  const put = (s, off, move) => {
    const x = A.x + ux * s - uy * off;
    const y = A.y + uy * s + ux * off;
    if (move) path.moveTo(x, y);
    else path.lineTo(x, y);
  };
  // it reaches out from both ends and meets in the middle
  if (grown < 1) {
    put(0, 0, true);
    put((len * grown) / 2, 0);
    put(len, 0, true);
    put(len - (len * grown) / 2, 0);
  } else corners.forEach(([s, off], i) => put(s, off, !i));
  return path;
}

// over the units
export function drawVoltAir(ctx, world) {
  if (!world.volts || (!world.volts.length && !world.voltLinks.length && !world.voltSparks.length)) return;
  ctx.save();
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';
  const clock = world.clock;
  // with a great many lines up, each is drawn finer and fainter, so that the field can still be seen through the net
  const crowd = clamp((world.voltLinks.length - 6) / 24, 0, 1);
  const wire = 0.72 - 0.28 * crowd; // how thick a line is drawn, and his strikes just the same
  for (const l of world.voltLinks) {
    if (!alive(l)) continue;
    const hot = l.hot > 0;
    strokeBolt(ctx, linePath(l, clock), hot ? 0.95 : 0.9 - 0.45 * crowd, hot ? 1.05 : wire);
  }
  for (const b of world.volts) {
    const fade = 1 - (b.age / b.life) ** 2;
    const q = b.age / b.life;
    const path = new Path2D();
    trace(path, b.pts);
    strokeBolt(ctx, path, fade, wire);
    // where it lands: a ring snapping outwards, with a square contact in the middle
    const r = (3 + 7 * Math.min(1, q * 1.6)) * b.w;
    const ring = new Path2D();
    ring.arc(b.x, b.y, r, 0, TAU);
    strokeBolt(ctx, ring, fade * (1 - q), 0.55);
    const node = new Path2D();
    const n = 2.6 * b.w * (1 - 0.5 * q);
    node.moveTo(b.x - n, b.y);
    node.lineTo(b.x, b.y - n);
    node.lineTo(b.x + n, b.y);
    node.lineTo(b.x, b.y + n);
    node.closePath();
    strokeBolt(ctx, node, fade, 0.7);
  }
  for (const s of world.voltSparks) {
    const fade = 1 - (s.age / s.life) ** 2;
    ctx.beginPath();
    ctx.moveTo(s.x - s.vx * 0.026, s.y - s.vy * 0.026);
    ctx.lineTo(s.x, s.y);
    ctx.strokeStyle = `rgba(20, 70, 180, ${fade})`;
    ctx.lineWidth = 1.7;
    ctx.stroke();
    ctx.strokeStyle = `rgba(140, 205, 255, ${fade})`;
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }
  ctx.restore();
}

function glow(ctx, x, y, r, a) {
  const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(150, 215, 255, ${a})`);
  gr.addColorStop(1, 'rgba(90, 170, 255, 0)');
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

// how nearly charged his next strike is, 0..1
function charge(u) {
  if (!u.target || u.pose < 0.6) return 0;
  const wind = u.def.zap.wind;
  return u.cdT < wind ? clamp(1 - u.cdT / wind, 0, 1) : 0;
}

// drawn with him, over his pack: the glow of his coils, and as a strike charges an arc from one ball to the other
export function drawVoltCoils(ctx, u, t) {
  const c = charge(u);
  const lit = Math.max(c, u.mate ? 0.35 : 0);
  for (const [x, y] of VOLT_COILS) glow(ctx, x * K, y * K, (9 + 6 * lit + Math.sin(t * 3.4) * 0.8) * K, 0.28 + 0.6 * lit);
  if (c <= 0.05) return;
  const [[ax, ay], [bx, by]] = VOLT_COILS;
  // (an angled bridge from one ball to the other, rising and falling a little)
  const lift = 7 + Math.sin(t * 9) * 1.6;
  const path = new Path2D();
  [[ax, ay], [ax + 1, ay - lift], [(ax + bx) / 2, (ay + by) / 2 - lift * 0.5], [bx - 1, by - lift], [bx, by]].forEach(([x, y], i) => (i ? path.lineTo(x * K, y * K) : path.moveTo(x * K, y * K)));
  ctx.save();
  ctx.lineJoin = 'miter';
  strokeBolt(ctx, path, c, 0.55);
  ctx.restore();
}

// his rod, held low until there is someone to point it at, and kicking as it lets go
export function drawVoltRodLive(ctx, A, u, { dead, pose, t }, R) {
  const kick = u.recoil || 0;
  const held = 0.3 + Math.cos(R.phase) * 0.17 * R.move + Math.sin(t * 2.5) * 0.035;
  ctx.save();
  ctx.translate((8 + R.gunX - 3 * kick) * K, 11 * K);
  ctx.rotate(dead ? 0.9 : held + (u.aim - held) * pose + R.gunA * 0.6 - kick * 0.16);
  drawLayer(ctx, A.gun);
  const c = dead ? 0 : Math.max(charge(u), kick);
  if (!dead) glow(ctx, ROD_TIP * K, -0.3 * K, (7 + 9 * c) * K, 0.3 + 0.6 * c);
  ctx.restore();
}
