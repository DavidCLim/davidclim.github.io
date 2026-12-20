// How the Goalie fights. Shots that come at him he swats back with his stick. Up close he pokes with the blade, and every so
// often (or when two or more crowd him) brings the whole stick round in a great swing. At those out of reach he drops a puck,
// winds up and slaps it at them: it skips from one to the next.
import { TAU, K, FEET } from './config.js?v=701';
import { WALL } from './terrain.js?v=701';
import { OUT } from './sprites.js?v=701';
import { airLift } from './lift.js?v=701';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const mix = (a, b, k) => a + (b - a) * k;

export function stepGoalie(world, u, dt) {
  const d = u.def;
  const t = world.acquire(u, dt);
  u.gJabCd = Math.max(0, (u.gJabCd || 0) - dt);
  u.gSwingCd = Math.max(0, (u.gSwingCd || 0) - dt);
  u.gSlapCd = Math.max(0, (u.gSlapCd ?? d.slap.first) - dt);
  u.gParryCd = Math.max(0, (u.gParryCd || 0) - dt);
  u.gParry = Math.max(0, (u.gParry || 0) - dt);
  deflect(world, u, dt);
  if (u.gJab > 0) stepJab(world, u, dt);
  else if (u.gSwing > 0) stepSwing(world, u, dt);
  else if (u.gSlap > 0) stepSlap(world, u, t, dt);
  else if (t) {
    const dx = t.x - u.x;
    const dy = t.y - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
    const near = dist - t.def.radius <= d.reach;
    if (u.gSwingCd <= 0 && (near || crowd(world, u, d.swing.radius) >= d.swing.need)) {
      u.gSwing = 0.0001;
      u.gSwingCd = d.swing.cooldown;
      if (world.sfx) world.sfx('whoosh', u.x);
    } else if (near) {
      if (u.gJabCd <= 0) {
        u.gJab = 0.0001;
        u.gJabCd = d.jab.cooldown;
      }
    } else if (u.gSlapCd <= 0 && dist > d.slap.min && dist < d.slap.max) {
      u.gSlap = 0.0001;
      u.gSlapCd = d.slap.cooldown;
    } else {
      const speed = d.speed * u.speedMul;
      u.x += (dx / dist) * speed * dt;
      u.y += (dy / dist) * speed * dt;
      u.moving = true;
    }
  } else world.marchStep(u, dt, d.speed * u.speedMul * 0.85);
  if (u.gJab > 0 || u.gSwing > 0 || u.gSlap > 0) u.pose = 1;
  world.readyUp(u, dt);
}

function crowd(world, u, r) {
  let n = 0;
  world.eachEnemyNear(u.side, u.x, u.y, r + 24, (o) => {
    if (!o.dead && !o.buried && Math.hypot(o.x - u.x, o.y - u.y) <= r + o.def.radius) n++;
  });
  return n;
}

// which way his target lies (or straight ahead)
function aimAt(u) {
  const t = u.target;
  if (!t || t.dead) return [u.facing, 0];
  const dist = Math.hypot(t.x - u.x, t.y - u.y) || 1;
  return [(t.x - u.x) / dist, (t.y - u.y) / dist];
}

// ---- the poke
function stepJab(world, u, dt) {
  const j = u.def.jab;
  const before = u.gJab;
  u.gJab += dt;
  if (before < j.dur * 0.5 && u.gJab >= j.dur * 0.5) {
    const [dx, dy] = aimAt(u);
    const x = u.x + dx * 14;
    const y = u.y + dy * 14;
    world.jugBlow(u, x, y, j.radius, j.damage, j.knock);
    world.hitProps(x, y, j.radius, j.damage);
    world.puffs.push({ star: true, x, y, vx: dx * 6, vy: dy * 6, age: 0, life: 0.3, size: 2.6, rot: rand(0, TAU) });
    if (world.sfx) world.sfx('hit', x);
  }
  if (u.gJab >= j.dur) u.gJab = 0;
}

// ---- the big swing
function stepSwing(world, u, dt) {
  const s = u.def.swing;
  const before = u.gSwing;
  u.gSwing += dt;
  if (before < s.windup + 0.08 && u.gSwing >= s.windup + 0.08) {
    const [dx, dy] = aimAt(u);
    const x = u.x + dx * s.ahead;
    const y = u.y + dy * s.ahead;
    world.jugBlow(u, x, y, s.radius, s.damage, s.knock);
    world.hitProps(x, y, s.radius, s.damage);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      world.puffs.push({ x: x + Math.cos(a) * 8, y: y + FEET + Math.sin(a) * 3, vx: Math.cos(a) * 55, vy: Math.sin(a) * 17 - 3, age: 0, life: rand(0.4, 0.65), size: rand(1.8, 3), dust: true });
    }
    if (world.sfx) world.sfx('slam', x);
  }
  if (u.gSwing >= s.dur) u.gSwing = 0;
}

// ---- the slapshot
function stepSlap(world, u, t, dt) {
  const p = u.def.slap;
  const before = u.gSlap;
  u.gSlap += dt;
  if (t && u.gSlap < p.at && Math.abs(t.x - u.x) > 3) u.facing = t.x > u.x ? 1 : -1;
  if (before < p.at && u.gSlap >= p.at) {
    const x = u.x + u.facing * 13;
    const y = u.y;
    let dx = u.facing;
    let dy = 0;
    if (t && !t.dead) {
      const dist = Math.hypot(t.x - x, t.y - y) || 1;
      dx = (t.x - x) / dist;
      dy = (t.y - y) / dist;
    }
    (world.slapPucks ||= []).push({ x, y, vx: dx * p.speed, vy: dy * p.speed, side: u.side, owner: u, met: new Set(), left: p.hits, age: 0, trail: [] });
    world.puffs.push({ ring: true, x, y: y + FEET - 2, vx: 0, vy: 0, age: 0, life: 0.16, size: 4 });
    if (world.sfx) world.sfx('slam', x);
  }
  if (u.gSlap >= p.dur) u.gSlap = 0;
}

// the pucks on their way
export function stepSlapPucks(world, dt) {
  if (!world.slapPucks || !world.slapPucks.length) return;
  for (const q of world.slapPucks) stepOne(world, q, dt);
  world.slapPucks = world.slapPucks.filter((q) => !q.dead);
}
function stepOne(world, q, dt) {
  const p = q.owner.def.slap;
  q.age += dt;
  q.trail.push([q.x, q.y]);
  if (q.trail.length > 7) q.trail.shift();
  q.x += q.vx * dt;
  q.y += q.vy * dt;
  if (q.age > 1.6 || q.x < -10 || q.x > world.w + 10 || q.y < -10 || q.y > world.h + 10) {
    q.dead = true;
    return;
  }
  // off a wall
  if (world.terrain.at(q.x, q.y + FEET) & WALL) {
    q.x -= q.vx * dt;
    q.y -= q.vy * dt;
    q.vx = -q.vx;
    q.vy = -q.vy;
    q.left--;
    if (q.left <= 0) q.dead = true;
    return;
  }
  if (world.shotBlocked(q.x, q.y, p.damage)) {
    q.dead = true;
    return;
  }
  let hit = null;
  world.eachEnemyNear(q.side, q.x, q.y, 34, (o) => {
    if (!hit && !o.dead && !o.buried && !q.met.has(o.id) && Math.hypot(o.x - q.x, o.y - q.y) < o.def.radius + 6) hit = o;
  });
  if (!hit) return;
  q.met.add(hit.id);
  if (!hit.def.noKnock) {
    const speed = Math.hypot(q.vx, q.vy) || 1;
    hit.kx += (q.vx / speed) * p.knock;
    hit.ky += (q.vy / speed) * p.knock * 0.7;
  }
  world.hurt(hit, p.damage, q.x, q.y, 'blast', q.owner);
  world.puffs.push({ star: true, x: q.x, y: q.y - airLift(hit), vx: 0, vy: -3, age: 0, life: 0.35, size: 3.2, rot: rand(0, TAU) });
  if (world.sfx) world.sfx('hit', q.x);
  // on to the next nearest, if there is one near enough
  q.left--;
  let next = null;
  let best = p.hop;
  if (q.left > 0) {
    world.eachEnemyNear(q.side, q.x, q.y, p.hop + 24, (o) => {
      const dist = Math.hypot(o.x - q.x, o.y - q.y);
      if (!o.dead && !o.buried && !q.met.has(o.id) && dist < best) {
        best = dist;
        next = o;
      }
    });
  }
  if (!next) {
    q.dead = true;
    return;
  }
  const speed = Math.hypot(q.vx, q.vy);
  q.vx = ((next.x - q.x) / (best || 1)) * speed;
  q.vy = ((next.y - q.y) / (best || 1)) * speed;
  q.age = 0.6; // (time enough to get there)
}

// ---- swatting shots back
const nearLine = (px, py, x0, y0, x1, y1) => {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = dx * dx + dy * dy;
  const k = len ? clamp01(((px - x0) * dx + (py - y0) * dy) / len) : 0;
  return Math.hypot(px - x0 - dx * k, py - y0 - dy * k);
};
function parried(world, u, x, y) {
  u.gParry = 0.22;
  u.gParryCd = u.def.deflect.cooldown;
  u.facing = x >= u.x ? 1 : -1;
  world.puffs.push({ ring: true, x, y, vx: 0, vy: 0, age: 0, life: 0.14, size: 3.4 });
  world.puffs.push({ star: true, x, y, vx: 0, vy: -2, age: 0, life: 0.28, size: 2.4, rot: rand(0, TAU) });
  if (world.sfx) world.sfx('hit', x);
}
// one shot at a time, with a moment between: a bullet, arrow or star coming at him goes back to whoever sent it
function deflect(world, u, dt) {
  const d = u.def.deflect;
  if (u.gParryCd > 0) return;
  for (const b of world.bullets) {
    if (b.dead || b.side === u.side || nearLine(u.x, u.y, b.x, b.y, b.x + b.vx * dt * 2, b.y + b.vy * dt * 2) > d.radius) continue;
    const speed = Math.hypot(b.vx, b.vy);
    const o = b.owner && !b.owner.dead ? b.owner : null;
    const a = o ? Math.atan2(o.y - b.y, o.x - b.x) : Math.atan2(-b.vy, -b.vx);
    parried(world, u, b.x, b.y);
    Object.assign(b, { vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, side: u.side, owner: u, damage: b.damage * d.back, dist: 0 });
    return;
  }
  for (const r of world.arrows) {
    if (r.dead || r.side === u.side || r.age / r.dur < 0.72 || Math.hypot(r.x1 - u.x, r.y1 - u.y) > d.radius) continue;
    const k = Math.min(1, r.age / r.dur);
    const x = r.x0 + (r.x1 - r.x0) * k;
    const y = r.y0 + (r.y1 - r.y0) * k;
    const o = r.owner && !r.owner.dead ? r.owner : null;
    const tx = o ? o.x : r.x0;
    const ty = o ? o.y : r.y0;
    const dist = Math.hypot(tx - x, ty - y);
    parried(world, u, x, y);
    Object.assign(r, { x0: x, y0: y, x1: tx, y1: ty, age: 0, dur: 0.08 + dist / 480, h: dist * 0.2, side: u.side, owner: u, damage: r.damage * d.back });
    return;
  }
}

// ---------------------------------------------------------------- how it looks
const REST = { px: 26, py: 11, turn: 0.26, hold: 0 };
const between = (a, b, k) => ({ px: mix(a.px, b.px, k), py: mix(a.py, b.py, k), turn: mix(a.turn, b.turn, k), hold: mix(a.hold, b.hold, k) });

// where his stick is (art units, facing right), how it is turned, and `hold`: how far up the shaft he has slid his grip, so
// that the blade swings on a long arm. `behind`: it goes behind him
export function stickPose(u) {
  if (u.tilt) return REST;
  if (u.gJab > 0) {
    const e = Math.sin(clamp01(u.gJab / u.def.jab.dur) * Math.PI);
    return { px: 26 + 24 * e, py: 11 + e, turn: 0.26 - 1.1 * e, hold: 0, behind: e > 0.2 };
  }
  if (u.gSwing > 0) {
    const s = u.def.swing;
    const q = u.gSwing;
    const back = { px: 6, py: -8, turn: 2.4, hold: 30 };
    const through = { px: 30, py: -8, turn: -1.4, hold: 30 };
    let at;
    if (q < s.windup) at = between(REST, back, q / s.windup);
    else if (q < s.windup + 0.11) {
      const k = ((q - s.windup) / 0.11) ** 2;
      at = between(back, through, k);
      at.py -= 10 * Math.sin(k * Math.PI); // (so the blade sweeps along the ice)
      at.arc = true;
    } else {
      at = between(through, REST, clamp01((q - s.windup - 0.18) / (s.dur - s.windup - 0.18)));
      at.arc = q < s.windup + 0.2;
    }
    at.behind = at.turn > 1.2 || at.turn < -0.7; // (drawn back, or followed through: behind him)
    return at;
  }
  if (u.gSlap > 0) {
    const hit = u.def.slap.at;
    const q = u.gSlap;
    const back = { px: 8, py: -6, turn: 2.2, hold: 26 };
    const on = { px: 17, py: -17, turn: -0.3, hold: 26 }; // (the blade on the puck)
    const past = { px: 26, py: -12, turn: -1.1, hold: 26 };
    let at;
    if (q < 0.3) at = { ...REST };
    else if (q < hit - 0.1) at = between(REST, back, clamp01((q - 0.3) / (hit - 0.45)));
    else if (q < hit) at = between(back, on, ((q - hit + 0.1) / 0.1) ** 2);
    else if (q < hit + 0.12) at = between(on, past, (q - hit) / 0.12);
    else at = between(past, REST, clamp01((q - hit - 0.12) / (u.def.slap.dur - hit - 0.12)));
    at.behind = at.turn > 1.2 || at.turn < -0.7; // (drawn back, or followed through: behind him)
    return at;
  }
  if (u.gParry > 0) {
    const e = Math.sin(clamp01(u.gParry / 0.22) * Math.PI);
    return { px: 26 - 3 * e, py: 11 - 10 * e, turn: 0.26 - 1.1 * e, hold: 0 };
  }
  return REST;
}

// the puck he has just dropped, before he hits it (art units): it falls, bounces once and lies there
export function droppedPuck(u) {
  if (u.tilt || !(u.gSlap > 0) || u.gSlap >= u.def.slap.at) return null;
  const q = u.gSlap;
  const fall = clamp01(q / 0.2);
  const hop = q > 0.2 && q < 0.34 ? Math.sin(((q - 0.2) / 0.14) * Math.PI) * 5 : 0;
  return { x: mix(24, 30, fall), y: mix(2, 25, fall * fall) - hop };
}

// a puck, its middle at the origin, `r` half across
export function puckShape(ctx, r, line) {
  ctx.lineJoin = 'round';
  ctx.strokeStyle = OUT;
  ctx.lineWidth = line;
  ctx.fillStyle = '#1d1e28';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.28, r, r * 0.58, 0, 0, Math.PI);
  ctx.ellipse(0, -r * 0.22, r, r * 0.58, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3f4352';
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.22, r, r * 0.58, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#4fd0ff';
  ctx.lineWidth = line * 0.9;
  ctx.beginPath();
  ctx.ellipse(0, r * 0.06, r * 0.93, r * 0.56, 0, 0.2, Math.PI - 0.2);
  ctx.stroke();
}

// a slapped puck in flight: low over the ground, with a blue streak thinning out behind it
export function drawSlapPuck(ctx, dpr, q) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, (FEET - 3) * dpr);
  ctx.lineCap = 'round';
  const pts = [...q.trail, [q.x, q.y]];
  for (let i = 1; i < pts.length; i++) {
    const k = i / (pts.length - 1);
    ctx.strokeStyle = `rgba(79, 196, 255, ${0.6 * k})`;
    ctx.lineWidth = 5.5 * k;
    ctx.beginPath();
    ctx.moveTo(pts[i - 1][0], pts[i - 1][1]);
    ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
  }
  ctx.translate(q.x, q.y);
  puckShape(ctx, 4.4, 1);
}
