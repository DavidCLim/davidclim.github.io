// How the Goalie fights. Shots that come at him he swats back with his stick. Up close he pokes with the blade, and every so
// often (or when two or more crowd him) brings the whole stick round in a great swing. At those out of reach he drops a puck,
// winds up and slaps it at them: it skips from one to the next.
import { TAU, K, FEET } from './config.js?v=714';
import { WALL } from './terrain.js?v=714';
import { OUT } from './sprites.js?v=714';
import { airLift } from './lift.js?v=714';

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
  if (before < j.dur * 0.42 && u.gJab >= j.dur * 0.42) {
    const [dx, dy] = aimAt(u);
    const x = u.x + dx * 14;
    const y = u.y + dy * 14;
    world.jugBlow(u, x, y, j.radius, j.damage, j.knock);
    world.hitProps(x, y, j.radius, j.damage);
    shards(world, x + dx * 6, y + FEET, 8, 6, 55, 1.9);
    ring(world, x + dx * 6, y + FEET, 8, 3, 13, 0.24);
    world.puffs.push({ star: true, x: x + dx * 6, y, vx: dx * 6, vy: dy * 6, age: 0, life: 0.3, size: 3, rot: rand(0, TAU) });
    if (world.sfx) world.sfx('hit', x);
  }
  if (u.gJab >= j.dur) u.gJab = 0;
}

// ---- the great swing: he drops low, then spins right round twice with the stick out, and lands hard
function stepSwing(world, u, dt) {
  const s = u.def.swing;
  const before = u.gSwing;
  u.gSwing += dt;
  const passed = (at) => before < at && u.gSwing >= at;
  if (passed(s.windup)) {
    ring(world, u.x, u.y + FEET, 0, 6, s.radius * 0.8, 0.3);
    if (world.sfx) world.sfx('whoosh', u.x);
  }
  if (passed(s.windup + s.spin * 0.45)) {
    world.jugBlow(u, u.x, u.y, s.radius, s.damage, s.knock);
    world.hitProps(u.x, u.y, s.radius, s.damage);
    shards(world, u.x, u.y + FEET, 4, 14, 120, 2.2);
  }
  if (passed(s.windup + s.spin)) {
    const y = u.y + FEET;
    bits(world).push({ kind: 'crack', x: u.x, y, r: s.radius * 1.05, age: 0, life: 1.1 });
    ring(world, u.x, y, 0, 8, s.radius * 1.35, 0.36);
    shards(world, u.x, y, 1, 10, 70, 2.6);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      world.puffs.push({ x: u.x + Math.cos(a) * 9, y: y + Math.sin(a) * 4, vx: Math.cos(a) * 60, vy: Math.sin(a) * 19 - 3, age: 0, life: rand(0.4, 0.65), size: rand(1.8, 3), dust: true });
    }
    if (world.sfx) world.sfx('slam', u.x);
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
    (world.slapPucks ||= []).push({ x, y, vx: dx * p.speed, vy: dy * p.speed, side: u.side, owner: u, met: new Set(), left: p.hits, age: 0, run: 0, trail: [] });
    ring(world, x, y + FEET, 3, 4, 24, 0.3);
    shards(world, x, y + FEET, 2, 12, 95, 2.1);
    world.puffs.push({ star: true, x, y: y + FEET - 4, vx: 0, vy: 0, age: 0, life: 0.3, size: 4.4, rot: rand(0, TAU) });
    if (world.sfx) world.sfx('slam', x);
  }
  if (u.gSlap >= p.dur) u.gSlap = 0;
}

// the pucks on their way
export function stepSlapPucks(world, dt) {
  stepBits(world, dt);
  if (!world.slapPucks || !world.slapPucks.length) return;
  for (const q of world.slapPucks) stepOne(world, q, dt);
  world.slapPucks = world.slapPucks.filter((q) => !q.dead);
}
function stepOne(world, q, dt) {
  const p = q.owner.def.slap;
  q.age += dt;
  q.run += dt;
  q.trail.push([q.x, q.y]);
  if (q.trail.length > 11) q.trail.shift();
  bits(world).push({ kind: 'skid', x0: q.x, y0: q.y + FEET, x: q.x + q.vx * dt, y: q.y + q.vy * dt + FEET, age: 0, life: 0.55 });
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
  shards(world, q.x, q.y + FEET, 4 + airLift(hit), 7, 75, 2);
  ring(world, q.x, q.y + FEET, airLift(hit), 3, 16, 0.28);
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
    // the last one it strikes: a great snowflake bursts out
    bits(world).push({ kind: 'flake', x: q.x, y: q.y, z: airLift(hit), r: 19, age: 0, life: 0.45 });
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
  u.gParry = PARRY;
  u.gParryCd = u.def.deflect.cooldown;
  u.facing = x >= u.x ? 1 : -1;
  bits(world).push({ kind: 'shield', x, y, a: Math.atan2(y - u.y, x - u.x), age: 0, life: 0.26 });
  shards(world, x, u.y + FEET, u.y + FEET - y, 4, 55, 1.5);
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

// ---------------------------------------------------------------- the ice that flies
const PARRY = 0.28;
const bits = (world) => (world.iceBits ||= []);
function shards(world, x, y, z, n, speed, size) {
  for (let i = 0; i < n; i++) {
    const a = ((i + Math.random() * 0.7) / n) * TAU;
    const v = speed * rand(0.55, 1.15);
    bits(world).push({ kind: 'shard', x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.45, vz: rand(35, 95), a: rand(0, TAU), turn: rand(-9, 9), size: size * rand(0.75, 1.25), age: 0, life: rand(0.45, 0.75) });
  }
}
function ring(world, x, y, z, from, to, life) {
  bits(world).push({ kind: 'ring', x, y, z, from, to, age: 0, life });
}
function stepBits(world, dt) {
  if (!world.iceBits || !world.iceBits.length) return;
  for (const b of world.iceBits) {
    b.age += dt;
    if (b.kind !== 'shard') continue;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    b.vz -= 300 * dt;
    b.a += b.turn * dt;
    if (b.z < 0) {
      b.z = 0;
      b.vz *= -0.35;
      b.vx *= 0.5;
      b.vy *= 0.5;
      b.turn *= 0.5;
    }
  }
  world.iceBits = world.iceBits.filter((b) => b.age < b.life);
}

// those that lie on the ice are drawn under everyone
export const iceOnGround = (b) => b.kind === 'crack' || b.kind === 'skid' || (b.kind === 'ring' && b.z < 1);

export function drawIceBit(ctx, dpr, b) {
  const k = clamp01(b.age / b.life);
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (b.kind === 'shard') {
    const s = b.size;
    ctx.globalAlpha = 1 - clamp01((k - 0.6) / 0.4);
    ctx.translate(b.x, b.y - b.z);
    ctx.rotate(b.a);
    ctx.fillStyle = '#e2f6ff';
    ctx.strokeStyle = '#2b6f9e';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(0, -s * 1.3);
    ctx.lineTo(s * 0.6, 0);
    ctx.lineTo(0, s * 0.8);
    ctx.lineTo(-s * 0.6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (b.kind === 'ring') {
    const r = b.from + (b.to - b.from) * (1 - (1 - k) ** 2);
    for (const [colour, wide] of [[`rgba(92, 190, 250, ${0.85 * (1 - k)})`, 3.6], [`rgba(255, 255, 255, ${1 - k})`, 1.3]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = wide * (1 - k * 0.6);
      ctx.beginPath();
      ctx.ellipse(b.x, b.y - b.z, r, r * 0.45, 0, 0, TAU);
      ctx.stroke();
    }
  } else if (b.kind === 'crack') {
    const grow = clamp01(b.age / 0.09);
    ctx.globalAlpha = 1 - clamp01((k - 0.55) / 0.45);
    ctx.translate(b.x, b.y);
    ctx.scale(1, 0.45);
    ctx.fillStyle = 'rgba(170, 222, 255, 0.3)';
    ctx.beginPath();
    ctx.arc(0, 0, b.r * 0.8 * grow, 0, TAU);
    ctx.fill();
    const arms = () => {
      ctx.beginPath();
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + (i % 2 ? 0.16 : -0.1);
        const long = b.r * grow * (i % 3 ? 1 : 0.72);
        const bend = a + (i % 2 ? 0.2 : -0.2);
        const mx = Math.cos(bend) * long * 0.55;
        const my = Math.sin(bend) * long * 0.55;
        ctx.moveTo(Math.cos(a) * 7, Math.sin(a) * 7);
        ctx.lineTo(mx, my);
        ctx.lineTo(Math.cos(a) * long, Math.sin(a) * long);
        ctx.moveTo(mx, my);
        ctx.lineTo(mx + Math.cos(bend + 0.75) * long * 0.26, my + Math.sin(bend + 0.75) * long * 0.26);
      }
    };
    for (const [colour, wide] of [['#63bdf0', 3], ['#ffffff', 1.2]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = wide;
      arms();
      ctx.stroke();
    }
  } else if (b.kind === 'skid') {
    ctx.strokeStyle = `rgba(130, 205, 250, ${0.6 * (1 - k)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b.x0, b.y0 - 2);
    ctx.lineTo(b.x, b.y - 2);
    ctx.stroke();
  } else if (b.kind === 'shield') {
    // a curved pane of ice, facing the shot
    const r = 11 * (1 + 0.35 * k);
    ctx.translate(b.x - Math.cos(b.a) * 8, b.y - Math.sin(b.a) * 8);
    ctx.rotate(b.a);
    ctx.globalAlpha = 1 - k * k;
    ctx.fillStyle = 'rgba(150, 215, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(0, 0, r, -1.15, 1.15);
    ctx.arc(-r * 0.45, 0, r * 1.12, 0.93, -0.93, true);
    ctx.closePath();
    ctx.fill();
    for (const [colour, wide] of [['#4fbcf5', 3.2], ['#ffffff', 1.3]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.arc(0, 0, r, -1.15, 1.15);
      ctx.stroke();
    }
  } else if (b.kind === 'flake') {
    const r = b.r * (0.35 + 0.65 * (1 - (1 - k) ** 3));
    ctx.globalAlpha = 1 - k * k;
    ctx.translate(b.x, b.y - b.z);
    ctx.rotate(k * 0.7);
    for (const [colour, wide] of [['#3fa9ea', 3.6], ['#ffffff', 1.5]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = wide;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        const cx = Math.cos(a);
        const cy = Math.sin(a);
        ctx.moveTo(0, 0);
        ctx.lineTo(cx * r, cy * r);
        for (const side of [-0.8, 0.8]) {
          ctx.moveTo(cx * r * 0.6, cy * r * 0.6);
          ctx.lineTo(cx * r * 0.6 + Math.cos(a + side) * r * 0.3, cy * r * 0.6 + Math.sin(a + side) * r * 0.3);
        }
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- how he moves
// (art units, facing right)
const REST = { px: 26, py: 11, turn: 0.14, hold: 0 };
const between = (a, b, k) => ({ px: mix(a.px, b.px, k), py: mix(a.py, b.py, k), turn: mix(a.turn, b.turn, k), hold: mix(a.hold, b.hold, k) });
const part = (q, a, b) => clamp01((q - a) / (b - a));
const ease = (k) => k * k * (3 - 2 * k);
const out = (k) => 1 - (1 - k) * (1 - k);
const into = (k) => k * k;

// where his stick is, how it is turned, and `hold`: how far up the shaft he has slid his grip, so that the blade swings on a
// long arm. `behind`: it goes behind him. `spin`: it is being swept round him, level with the ice, at this angle
export function stickPose(u) {
  if (u.tilt) return REST;
  if (u.gJab > 0) {
    const k = u.gJab / u.def.jab.dur;
    const back = { px: 16, py: 7, turn: -0.3, hold: 0 };
    const far = { px: 47, py: 13, turn: -1.28, hold: 0 };
    let at;
    if (k < 0.28) at = between(REST, back, out(k / 0.28));
    else if (k < 0.42) at = between(back, far, into(part(k, 0.28, 0.42)));
    else if (k < 0.66) at = { ...far };
    else at = between(far, REST, ease(part(k, 0.66, 1)));
    at.streak = k > 0.32 && k < 0.62;
    at.behind = at.turn < -0.7;
    return at;
  }
  if (u.gSwing > 0) {
    const s = u.def.swing;
    const q = u.gSwing;
    if (q < s.windup) {
      const at = between(REST, { px: 6, py: -8, turn: 2.4, hold: 30 }, out(q / s.windup));
      at.behind = at.turn > 1.2;
      return at;
    }
    if (q < s.windup + s.spin) {
      const spin = Math.PI - ease(part(q, s.windup, s.windup + s.spin)) * 2 * TAU;
      return { ...REST, spin, behind: Math.sin(spin) < -0.05 };
    }
    const at = between({ px: -20, py: 8, turn: 1.6, hold: 30 }, REST, ease(part(q, s.windup + s.spin + 0.1, s.dur)));
    at.behind = at.turn > 1.2;
    return at;
  }
  if (u.gSlap > 0) {
    const hit = u.def.slap.at;
    const q = u.gSlap;
    const back = { px: 4, py: -11, turn: 2.55, hold: 26 };
    const on = { px: 11, py: -15, turn: -0.2, hold: 26 }; // (the blade on the puck)
    const past = { px: 27, py: -20, turn: -1.75, hold: 26 };
    let at;
    if (q < 0.3) at = { ...REST };
    else if (q < hit - 0.1) at = between(REST, back, out(part(q, 0.3, hit - 0.2)));
    else if (q < hit) at = between(back, on, into(part(q, hit - 0.1, hit)));
    else if (q < hit + 0.1) at = between(on, past, out(part(q, hit, hit + 0.1)));
    else at = between(past, REST, ease(part(q, hit + 0.18, u.def.slap.dur)));
    at.behind = at.turn > 1.2 || at.turn < -0.7;
    return at;
  }
  if (u.gParry > 0) {
    // a full twirl of the stick about its middle
    const k = clamp01(1 - u.gParry / PARRY);
    const e = Math.sin(k * Math.PI);
    return { px: 26 + 5 * e, py: 11 - 15 * e, turn: 0.14 - TAU * ease(k), hold: 15 * e };
  }
  if (u.moving) return { ...REST, turn: 0.14 + 0.14 * Math.sin((u.anim * Math.PI) / 2) };
  // waiting: every so often he taps the blade twice on the ice
  if (u.pose < 0.5 && u.breath !== undefined) {
    const p = u.breath % 2.8;
    const lift = p < 0.56 ? Math.abs(Math.sin((p / 0.28) * Math.PI)) : 0;
    const since = p >= 0.28 && p < 0.84 ? p % 0.28 : null;
    return { ...REST, py: 11 - 10 * lift, turn: 0.14 - 0.1 * lift, tap: since };
  }
  return REST;
}

// how his body goes with it: leaning (about his feet), squashed or stretched, hopping, and turning about
export function bodyPose(u) {
  const b = { lean: 0, sx: 1, sy: 1, hop: 0, turn: 1 };
  if (u.tilt) return b;
  if (u.gJab > 0) {
    const k = u.gJab / u.def.jab.dur;
    if (k < 0.28) b.lean = -0.11 * out(k / 0.28);
    else if (k < 0.42) b.lean = mix(-0.11, 0.25, into(part(k, 0.28, 0.42)));
    else b.lean = mix(0.25, 0, ease(part(k, 0.66, 1)));
    b.sx = 1 + Math.max(0, b.lean) * 0.3;
  } else if (u.gSwing > 0) {
    const s = u.def.swing;
    const q = u.gSwing;
    if (q < s.windup) {
      const k = out(q / s.windup);
      b.lean = -0.18 * k;
      b.sy = 1 - 0.13 * k;
      b.sx = 1 + 0.11 * k;
    } else if (q < s.windup + s.spin) {
      const k = part(q, s.windup, s.windup + s.spin);
      const c = Math.cos(ease(k) * 2 * TAU);
      b.turn = (c < 0 ? -1 : 1) * (0.66 + 0.34 * Math.abs(c));
      b.hop = Math.sin(k * Math.PI) * 17;
      b.sy = 1 + 0.06 * Math.sin(k * Math.PI);
    } else {
      const squash = Math.sin(part(q, s.windup + s.spin, s.windup + s.spin + 0.22) * Math.PI);
      b.sy = 1 - 0.18 * squash;
      b.sx = 1 + 0.14 * squash;
    }
  } else if (u.gSlap > 0) {
    const hit = u.def.slap.at;
    const q = u.gSlap;
    if (q < 0.3) b.lean = 0.07 * ease(q / 0.3);
    else if (q < hit - 0.1) {
      const k = out(part(q, 0.3, hit - 0.2));
      b.lean = mix(0.07, -0.23, k);
      b.sy = 1 - 0.09 * k;
      b.sx = 1 + 0.08 * k;
    } else if (q < hit) {
      const k = into(part(q, hit - 0.1, hit));
      b.lean = mix(-0.23, 0.25, k);
      b.sy = mix(0.91, 1.03, k);
      b.sx = mix(1.08, 1, k);
    } else {
      b.lean = mix(0.25, 0, ease(part(q, hit + 0.16, u.def.slap.dur)));
      b.hop = Math.sin(part(q, hit, hit + 0.22) * Math.PI) * 8;
    }
  } else if (u.gParry > 0) {
    const e = Math.sin(clamp01(1 - u.gParry / PARRY) * Math.PI);
    b.lean = -0.11 * e;
    b.sy = 1 - 0.07 * e;
  } else if (u.moving) b.lean = 0.07;
  return b;
}

// the puck he has just dropped, before he hits it (art units): it spins down, bounces once and lies there
export function droppedPuck(u) {
  if (u.tilt || !(u.gSlap > 0) || u.gSlap >= u.def.slap.at) return null;
  const q = u.gSlap;
  const fall = clamp01(q / 0.2);
  const hop = q > 0.2 && q < 0.34 ? Math.sin(((q - 0.2) / 0.14) * Math.PI) * 6 : 0;
  return { x: mix(24, 30, fall), y: mix(-4, 25, fall * fall) - hop, spin: (1 - out(fall)) * TAU };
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

// a slapped puck in flight: a comet of ice, with two arcs of frost whirling round it
export function drawSlapPuck(ctx, dpr, q) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, (FEET - 3) * dpr);
  ctx.lineCap = 'round';
  const pts = [...q.trail, [q.x, q.y]];
  for (const [rgb, wide, alpha] of [['79, 186, 255', 12, 0.3], ['79, 196, 255', 7, 0.7], ['255, 255, 255', 2.6, 0.95]]) {
    for (let i = 1; i < pts.length; i++) {
      const k = i / (pts.length - 1);
      ctx.strokeStyle = `rgba(${rgb}, ${alpha * k})`;
      ctx.lineWidth = wide * k;
      ctx.beginPath();
      ctx.moveTo(pts[i - 1][0], pts[i - 1][1]);
      ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
    }
  }
  ctx.translate(q.x, q.y);
  puckShape(ctx, 5.4, 1);
  for (const [colour, wide] of [['#4fc4ff', 2.2], ['#ffffff', 0.9]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = wide;
    for (const half of [0, Math.PI]) {
      const a = q.run * 17 + half;
      ctx.beginPath();
      ctx.ellipse(0, 0, 9.5, 7, 0, a, a + 1.5);
      ctx.stroke();
    }
  }
}
