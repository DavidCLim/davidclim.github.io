// The Gravity Wizard. He keeps a little dark orb at his side, and throws it in among the enemy:
//   it draws     whoever is near is dragged in to one tight clump round it
//   it lifts     up it rises, and they go with it, turning slowly round, able to do nothing (though anyone else can
//                still shoot them: all bunched up as they are, that is a gift to whoever else is fighting)
//   it slams     down it comes, and them with it, hard; whoever stands close by is caught by the blow too
// The very big are too heavy to be shifted: the orb only crushes at them.
import { TAU, K, FEET } from './config.js?v=763';
import { WALL, WATER } from './terrain.js?v=763';
import { interrupt, tooHeavy } from './bubble.js?v=763';
import { popLamp } from './genie.js?v=763';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (q) => {
  const c = q < 0 ? 0 : q > 1 ? 1 : q;
  return c * c * (3 - 2 * c);
};
const lerp = (a, b, q) => a + (b - a) * q;

const INK = '#1c1a22';
const FINE = 1.5 * K;
const LOW = 15; // how high the orb hangs over the ground while it draws them in
const OVER = 12; // and how much further than them it climbs, so that it rides above their heads

export function resetGravityFx(world) {
  world.gvWells = []; // orbs at work
  world.gvStones = []; // stones thrown up where one has struck
  world.gvCracks = []; // and the broken ground it leaves
}

const blocked = (world, x, y) => !!(world.terrain.at(x, y + FEET) & (WALL | WATER));

// can the orb take hold of them at all just now (one up in a tower is behind its walls)
const loose = (o) => !o.dead && !o.buried && !o.soapShield && !o.leap && !o.swept && !o.mired && !o.vined && !(o.slip > 0) && o.popT == null && !(o.rise !== undefined && o.rise < 1) && !(o.perch && o.perch.state !== 'walk');

// one just slammed is left alone a moment by the Gravity Wizard who did it, and a good while longer by every other one,
// so that a crowd of them can't keep anybody off the ground for ever
const resting = (world, o, u) => (o.gvDryBy === u ? o.gvDry : o.gvDryAll) > world.clock;

// the middle of the thickest crowd of this side's enemies within `far` of him (the nearer of two alike)
function crowd(world, u, reach, far) {
  let spot = null;
  let best = -Infinity;
  for (const o of world.units) {
    if (o.side === u.side || o.cloaked || !loose(o) || resting(world, o, u) || Math.hypot(o.x - u.x, o.y - u.y) > far) continue;
    let n = 0;
    let x = 0;
    let y = 0;
    world.eachEnemyNear(u.side, o.x, o.y, reach, (p) => {
      if (!loose(p) || resting(world, p, u) || Math.hypot(p.x - o.x, p.y - o.y) > reach) return;
      n++;
      x += p.x;
      y += p.y;
    });
    const score = n - Math.hypot(o.x - u.x, o.y - u.y) / 260;
    if (n && score > best) {
      best = score;
      spot = { x: x / n, y: y / n, n };
    }
  }
  // (never over water or in a wall: it stays with the one it was reckoned from)
  if (spot && blocked(world, spot.x, spot.y)) spot = null;
  return spot;
}

// where the orb sits while he holds it ready, in art px from his middle (facing right)
export const ORB_REST = [33, 2];
export const ORB_UP = [31, -24];

function castWell(world, u, spot) {
  const m = u.def.well;
  const w = {
    well: true, x: clamp(spot.x, 14, world.w - 14), y: clamp(spot.y, 24, world.h - 14),
    fromX: u.x + u.facing * ORB_UP[0] * K, fromY: u.y + ORB_UP[1] * K,
    age: 0, tick: 0, held: [], slammed: false, pulling: false, gone: false, base: rand(0, TAU), spec: m, side: u.side, owner: u,
  };
  world.gvWells.push(w);
  u.wellOut = w;
  if (world.sfx) world.sfx('magic', u.x);
}

export function stepGravity(world, u, dt) {
  const d = u.def;
  const t = world.acquire(u, dt);
  const speed = d.speed * u.speedMul;
  u.cdT = (u.cdTSet ? u.cdT : d.well.first) - dt;
  u.cdTSet = true;
  u.castT = Math.max(0, u.castT - dt);
  u.castFlash = Math.max(0, (u.castFlash || 0) - dt);
  if (u.wellOut && u.wellOut.gone) {
    u.wellOut = null;
    u.orbBack = 0; // a new one gathers at his side
  }
  if (u.orbBack !== undefined && u.orbBack < 1) u.orbBack = Math.min(1, u.orbBack + dt * 2.2);
  if (t) {
    const dx = t.x - u.x;
    const dy = t.y - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
    if (u.castT <= 0) {
      if (dist > d.holdDist) {
        u.x += (dx / dist) * speed * dt;
        u.y += (dy / dist) * speed * dt;
        u.moving = true;
      } else if (dist < d.holdDist * 0.55) {
        u.x -= (dx / dist) * speed * 0.8 * dt;
        u.y -= (dy / dist) * speed * 0.8 * dt;
        u.moving = true;
      }
    }
    // one orb at a time: it must be back at his side before he can send it again
    if (!u.castFire && u.castT <= 0 && u.cdT <= 0 && !u.wellOut) {
      const spot = crowd(world, u, d.well.pull * 0.75, d.range);
      if (spot) {
        u.spot = spot;
        u.castT = d.castTime;
        u.castFire = true;
      } else u.cdT = 0.25;
    }
  }
  if (u.castFire && u.castT <= 0) {
    u.castFire = false;
    u.castFlash = 0.3;
    // (where they are now, if they have moved on)
    castWell(world, u, crowd(world, u, d.well.pull * 0.75, d.range + 30) || u.spot);
    u.cdT = rand(d.cooldownMin, d.cooldownMax);
  }
  if (!t && !u.castFire) world.marchStep(u, dt, speed * 0.85);
  if (u.moving) u.anim += dt * 7.3;
  u.pose = u.target || u.moving || u.castFire ? Math.min(1, u.pose + dt * 6) : Math.max(0, u.pose - dt * 5);
}

// ---------------------------------------------------------------- the orb at work
// when each stage ends, in seconds from the throw
function stages(m) {
  const flight = m.flight;
  const draw = flight + m.draw;
  const lift = draw + m.lift;
  const hang = lift + m.hang;
  const fall = hang + m.fall;
  return { flight, draw, lift, hang, fall, end: fall + 0.34 };
}

// where the orb is and how big: x, y on the ground, h its height over it
function orbAt(w) {
  const m = w.spec;
  const s = stages(m);
  const a = w.age;
  if (a < s.flight) {
    const q = smooth(a / s.flight);
    const x = lerp(w.fromX, w.x, q);
    const y = lerp(w.fromY, w.y + FEET - LOW, q) - Math.sin(q * Math.PI) * 18;
    return { x, y, r: lerp(2.4, 5, q), alpha: 1, squash: 0 };
  }
  const ground = w.y + FEET;
  const top = LOW + m.high + OVER;
  if (a < s.draw) {
    const q = (a - s.flight) / m.draw;
    return { x: w.x, y: ground - LOW, r: lerp(5, 8.6, smooth(q * 2.4)), alpha: 1, squash: 0 };
  }
  if (a < s.lift) {
    const q = smooth((a - s.draw) / m.lift);
    return { x: w.x, y: ground - LOW - (m.high + OVER) * q, r: lerp(8.6, 9.6, q), alpha: 1, squash: 0 };
  }
  if (a < s.hang) {
    // it draws itself in tight, the moment before
    const q = smooth((a - s.lift) / m.hang);
    return { x: w.x, y: ground - top - 4 * q, r: lerp(9.6, 6.4, q), alpha: 1, squash: 0 };
  }
  if (a < s.fall) {
    const q = ((a - s.hang) / m.fall) ** 2;
    return { x: w.x, y: ground - lerp(top + 4, 5, q), r: lerp(6.4, 10.6, q), alpha: 1, squash: 0 };
  }
  // flat on the ground, and gone
  const q = clamp((a - s.fall) / (s.end - s.fall), 0, 1);
  return { x: w.x, y: ground - 5 + 4 * smooth(q * 3), r: 10.6 * (1 - smooth((q - 0.25) / 0.75)), alpha: 1 - smooth((q - 0.5) / 0.5), squash: smooth(q * 3) };
}

function setDown(o) {
  o.swept = null;
  o.lift = 0;
  o.roll = 0;
}

function take(world, w, o) {
  interrupt(o);
  o.swept = w;
  o.mired = null;
  const slot = w.held.length;
  // each has a place of its own in the clump, so that they pack in close without standing right on one another
  w.held.push({ o, slot, t: 0, a: w.base + slot * 2.4, r: slot ? 9 + 8 * Math.sqrt(slot / w.spec.most) : 3.5, lift: 0, top: 0 });
}

function gather(world, w) {
  const m = w.spec;
  world.eachEnemyNear(w.side, w.x, w.y, m.pull + 20, (o) => {
    if (o.swept === w || Math.hypot(o.x - w.x, o.y - w.y) > m.pull + o.def.radius) return;
    if (o.lamped) {
      popLamp(world, o);
      return;
    }
    if (!loose(o) || tooHeavy(o) || w.held.length >= m.most || resting(world, o, w.owner)) return;
    take(world, w, o);
  });
}

// the very big only get crushed at while it works
function crush(world, w) {
  const m = w.spec;
  world.eachEnemyNear(w.side, w.x, w.y, m.pull + 30, (o) => {
    if (!tooHeavy(o) || o.dead || o.buried || o.gvCrush > world.clock || Math.hypot(o.x - w.x, o.y - w.y) > m.pull * 0.7 + o.def.radius) return;
    o.gvCrush = world.clock + m.every * 0.9;
    world.hurt(o, m.heavy * rand(0.9, 1.1), o.x, o.y, 'magic', w.owner);
  });
}

function slam(world, w) {
  const m = w.spec;
  const caught = new Set();
  // a few caught together each get more of its weight than a crowd does. One by itself gets less, and is given longer to
  // get its feet back, or he could keep a lone enemy off the ground for the whole of a fight
  const single = w.held.length === 1;
  const few = single ? 0 : clamp((m.most - w.held.length) / (m.most - 1), 0, 1);
  for (const h of w.held) {
    const o = h.o;
    if (o.dead || o.swept !== w) continue;
    caught.add(o);
    setDown(o);
    o.gvDry = world.clock + (single ? m.againOne : m.again); // (a moment before an orb can take hold of them again)
    o.gvDryBy = w.owner;
    o.gvDryAll = world.clock + m.others;
    o.dazed = Math.max(o.dazed || 0, m.dazed);
    if (!o.def.noKnock) {
      o.kx = Math.cos(h.a) * m.knock;
      o.ky = Math.sin(h.a) * m.knock * 0.5;
    }
    // (so soon after another of his kind has slammed them it counts for less: a crowd of them can't pile it all on)
    const less = o.gvHit > world.clock && o.gvHitBy !== w.owner ? m.stack : 1;
    o.gvHit = world.clock + m.apart;
    o.gvHitBy = w.owner;
    world.hurt(o, (single ? m.damage * m.one : m.damage + m.alone * few) * less * rand(0.9, 1.1), o.x, o.y, 'magic', w.owner);
  }
  w.held = [];
  // and whoever was standing close by
  world.eachEnemyNear(w.side, w.x, w.y, m.splash + 20, (o) => {
    if (caught.has(o) || o.buried || o.dead || Math.hypot(o.x - w.x, o.y - w.y) > m.splash + o.def.radius) return;
    const a = Math.atan2(o.y - w.y, o.x - w.x);
    if (!o.def.noKnock && !o.swept && !o.vined) {
      o.kx += Math.cos(a) * m.knock * 1.6;
      o.ky += Math.sin(a) * m.knock;
    }
    world.hurt(o, m.splashDamage * rand(0.9, 1.1), o.x, o.y, 'magic', w.owner);
  });
  const ground = w.y + FEET;
  world.gvCracks.push({ x: w.x, y: ground, age: 0, life: 1.5, seed: rand(0, TAU) });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + rand(-0.25, 0.25);
    const sp = rand(35, 90);
    world.gvStones.push({ x: w.x + Math.cos(a) * 6, y: ground + Math.sin(a) * 3, floor: ground + Math.sin(a) * rand(8, 18), vx: Math.cos(a) * sp, vy: -rand(55, 120), size: rand(1.3, 2.8), turn: rand(0, TAU), spin: rand(-9, 9), age: 0, life: rand(0.5, 0.9) });
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + rand(-0.2, 0.2);
    world.puffs.push({ x: w.x + Math.cos(a) * 9, y: ground + Math.sin(a) * 4, vx: Math.cos(a) * rand(30, 62), vy: Math.sin(a) * rand(12, 24) - rand(2, 10), age: 0, life: rand(0.35, 0.6), size: rand(2.4, 4.4), dust: true });
  }
  if (world.sfx) world.sfx('slam', w.x);
}

// false once it is spent
function working(world, w, dt) {
  const m = w.spec;
  const s = stages(m);
  const was = w.age;
  w.age += dt;
  if (w.age >= s.flight && !w.pulling) {
    w.pulling = true;
    if (world.sfx) world.sfx('whoosh', w.x);
  }
  // it takes hold of whoever is in reach while it draws, and as it starts to rise
  if (w.age >= s.flight && w.age < s.draw + 0.2) gather(world, w);
  if (w.age >= s.flight && w.age < s.hang) {
    crush(world, w);
    w.tick -= dt;
  }
  const hurtNow = w.tick <= 0;
  if (hurtNow) w.tick = m.every;
  w.held = w.held.filter((h) => {
    const o = h.o;
    // (gone, or something else has hold of them now)
    if (o.dead || o.swept !== w) return false;
    if (o.buried) {
      setDown(o);
      return false;
    }
    h.t += dt;
    const rising = smooth((w.age - s.draw) / m.lift);
    // round they turn, slowly, once they are off the ground
    h.a += dt * 1.9 * rising;
    const tx = clamp(w.x + Math.cos(h.a) * h.r, 6, world.w - 6);
    const ty = clamp(w.y + Math.sin(h.a) * h.r * 0.55, 10, world.h - 10);
    const k = Math.min(1, dt * m.tug);
    const nx = o.x + (tx - o.x) * k;
    const ny = o.y + (ty - o.y) * k;
    // (the drawing in never puts anyone into water or a wall)
    if (!blocked(world, nx, ny)) {
      o.x = nx;
      o.y = ny;
    }
    const high = m.high - 7 + (h.slot % 3) * 5;
    if (w.age < s.hang) {
      // first skidding in, just off the ground and leaning toward it; then up with it
      const skid = 2.6 * smooth(h.t / 0.25);
      h.lift = skid * (1 - rising) + (high + Math.sin(w.age * 4.4 + h.slot * 2) * 1.3) * rising;
      h.top = h.lift;
      o.roll = (1 - rising) * clamp((w.x - o.x) / 30, -0.35, 0.35) + Math.sin(h.a + h.slot) * 0.42 * rising;
    } else {
      const q = clamp((w.age - s.hang) / m.fall, 0, 1);
      h.lift = h.top * (1 - q * q);
      o.roll *= 1 - Math.min(1, dt * 14);
    }
    o.lift = h.lift;
    o.kx = o.ky = 0;
    o.moving = false;
    o.dazed = Math.max(o.dazed || 0, 0.1); // (whatever they meant to do must wait)
    if (hurtNow && w.age < s.hang) {
      // (a quiet kind of hurt: no white flash, or they would blink all the way up)
      world.hurt(o, m.tick * rand(0.9, 1.1), o.x, o.y, 'poison', w.owner);
      if (o.dead) return false;
    }
    return true;
  });
  if (was < s.fall && w.age >= s.fall) {
    w.slammed = true;
    slam(world, w);
  }
  if (w.age < s.end) return true;
  w.gone = true;
  return false;
}

export function stepGravityFx(world, dt) {
  if (world.gvWells.length) world.gvWells = world.gvWells.filter((w) => working(world, w, dt));
  for (const c of world.gvCracks) c.age += dt;
  if (world.gvCracks.some((c) => c.age >= c.life)) world.gvCracks = world.gvCracks.filter((c) => c.age < c.life);
  if (!world.gvStones.length) return;
  for (const b of world.gvStones) {
    b.age += dt;
    if (b.y < b.floor || b.vy < 0) {
      b.vy += 380 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.turn += b.spin * dt;
    }
  }
  world.gvStones = world.gvStones.filter((b) => b.age < b.life);
}

// ---------------------------------------------------------------- drawing
// a rough little stone
export function drawStone(ctx, x, y, size, turn, shade = 0) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = turn + (i / 6) * TAU;
    const far = size * (i % 2 ? 0.74 : 1.12);
    if (i) ctx.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far * 0.86);
    else ctx.moveTo(x + Math.cos(a) * far, y + Math.sin(a) * far * 0.86);
  }
  ctx.closePath();
  ctx.fillStyle = shade % 2 ? '#8d8398' : '#a99d92';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.min(FINE, size * 0.42);
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// The dark orb: black at its heart, violet at its rim, with a flat amber ring wheeling round it. `squash` flattens it
export function drawOrb(ctx, x, y, r, spin, alpha = 1, squash = 0) {
  if (r < 0.4 || alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  const base = ctx.globalAlpha;
  ctx.translate(x, y);
  ctx.scale(1 + squash * 0.55, 1 - squash * 0.62);
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  const halo = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 2.3);
  halo.addColorStop(0, 'rgba(126, 74, 226, 0.5)');
  halo.addColorStop(1, 'rgba(126, 74, 226, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.3, 0, TAU);
  ctx.fill();
  const thick = Math.max(0.75, r * 0.2);
  // one half of the ring: the far half goes behind the orb and the near half in front of it
  const ring = (from, to) => {
    for (const [colour, wide] of [[INK, thick + FINE * 1.5], ['#ff9a2e', thick], ['#ffd58a', thick * 0.34]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.85, r * 0.56, -0.26, from, to);
      ctx.stroke();
    }
    // bright knots going round in it
    for (let i = 0; i < 3; i++) {
      const a = (((spin * 2.2 + (i / 3) * TAU) % TAU) + TAU) % TAU;
      if (a < from || a > to) continue;
      const c = Math.cos(-0.26);
      const s = Math.sin(-0.26);
      const px = Math.cos(a) * r * 1.85;
      const py = Math.sin(a) * r * 0.56;
      ctx.fillStyle = '#fff3d0';
      ctx.beginPath();
      ctx.arc(px * c - py * s, px * s + py * c, thick * 0.55, 0, TAU);
      ctx.fill();
    }
  };
  ring(Math.PI, TAU);
  const core = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  core.addColorStop(0, '#05030b');
  core.addColorStop(0.55, '#180b33');
  core.addColorStop(0.84, '#4a2492');
  core.addColorStop(1, '#a77bff');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.min(FINE * 1.1, r * 0.3);
  ctx.stroke();
  // the swirl in its depths
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(197, 166, 255, 0.85)';
  ctx.lineWidth = Math.max(0.3, r * 0.11);
  for (let i = 0; i < 2; i++) {
    const a = -spin * 3 + i * Math.PI;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.14, Math.sin(a) * r * 0.14, r * 0.52, a - 1.1, a + 0.9);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = base * 0.9;
  ctx.beginPath();
  ctx.arc(-r * 0.42, -r * 0.46, r * 0.14, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = base;
  ctx.lineCap = 'butt';
  ring(0, Math.PI);
  ctx.restore();
}

// one orb at work, among the units in drawing order
export function drawWellUnit(ctx, dpr, w) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const at = orbAt(w);
  drawOrb(ctx, at.x, at.y, at.r, w.age + w.base, at.alpha, at.squash);
}

// under everyone: the shadows of the orb and of those it holds aloft, and the ground it has broken
export function drawGravityGround(ctx, world) {
  if (!world.gvWells || (!world.gvWells.length && !world.gvCracks.length)) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const c of world.gvCracks) {
    const fade = Math.min(1, (c.life - c.age) / 0.55);
    const reach = smooth(c.age / 0.09);
    for (let n = 0; n < 9; n++) {
      const a = c.seed + (n / 9) * TAU + Math.sin(n * 7.3) * 0.2;
      const far = (15 + (n % 3) * 7) * reach;
      let px = c.x + Math.cos(a) * 3;
      let py = c.y + Math.sin(a) * 1.5;
      // each crack jags outward, thinning as it goes
      for (let i = 1; i <= 3; i++) {
        const bend = a + (i % 2 ? 0.3 : -0.26) * (n % 2 ? 1 : -1);
        const x = c.x + Math.cos(bend) * far * (i / 3);
        const y = c.y + Math.sin(bend) * far * (i / 3) * 0.48;
        ctx.strokeStyle = `rgba(66, 48, 62, ${0.72 * fade})`;
        ctx.lineWidth = 2 - i * 0.5;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(x, y);
        ctx.stroke();
        px = x;
        py = y;
      }
    }
  }
  const shade = (x, y, wide, alpha) => {
    ctx.fillStyle = `rgba(34, 26, 52, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, y, wide, wide * 0.3, 0, 0, TAU);
    ctx.fill();
  };
  for (const w of world.gvWells) {
    if (w.age >= w.spec.flight && !w.slammed) shade(w.x, w.y + FEET + 1, 9, 0.2);
    for (const h of w.held) {
      const up = clamp(h.lift / w.spec.high, 0, 1);
      if (up > 0.08) shade(h.o.x, h.o.y + FEET + 1, (h.o.def.radius || 6) * (1.15 - 0.4 * up), 0.24 - 0.1 * up);
    }
  }
  ctx.restore();
}

// over the units: what is being sucked into each orb, and the stones thrown up when one strikes
export function drawGravityAir(ctx, world) {
  if (!world.gvWells || (!world.gvWells.length && !world.gvStones.length)) return;
  ctx.save();
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  for (const w of world.gvWells) {
    const m = w.spec;
    const s = stages(m);
    if (w.age < s.flight || w.age >= s.hang) continue;
    const orb = orbAt(w);
    const ground = w.y + FEET + 1;
    const strength = Math.min(smooth((w.age - s.flight) / 0.2), smooth((s.hang - w.age) / 0.2));
    // a point on its way in: `p` of the way from the edge of its reach, spiralling round and up into it
    const path = (n, p, reach) => {
      const far = reach * (1 - p) ** 1.15 + orb.r * 0.6 * p;
      const a = w.base + n * 2.4 + p * 2.7;
      return [orb.x + Math.cos(a) * far, lerp(ground + Math.sin(a) * far * 0.42, orb.y, p * p)];
    };
    for (let n = 0; n < 9; n++) {
      const p = (w.age * 1.35 + n / 9) % 1;
      const alpha = Math.sin(Math.PI * p) * strength;
      // in three lengths, each thicker than the one behind it
      let [px, py] = path(n, Math.max(0, p - 0.18), m.pull * 0.96);
      for (let i = 1; i <= 3; i++) {
        ctx.strokeStyle = `rgba(150, 108, 240, ${0.85 * alpha * (0.4 + 0.2 * i)})`;
        ctx.lineWidth = 0.35 + 0.5 * i;
        ctx.beginPath();
        ctx.moveTo(px, py);
        for (let j = 1; j <= 2; j++) {
          const [x, y] = path(n, Math.max(0, p - 0.18 * (1 - (i - 1 + j / 2) / 3)), m.pull * 0.96);
          ctx.lineTo(x, y);
          px = x;
          py = y;
        }
        ctx.stroke();
      }
    }
    // stones torn up from the ground and drawn in after them
    for (let n = 0; n < 7; n++) {
      const p = (w.age * 0.85 + n * 0.143 + 0.07) % 1;
      const [x, y] = path(n + 0.5, p, m.pull * 0.74);
      ctx.globalAlpha = Math.min(1, Math.sin(Math.PI * p) * 2.4) * strength;
      drawStone(ctx, x, y, (1.5 + (n % 3) * 0.55) * (1 - p * 0.5), p * 7 + n, n);
      ctx.globalAlpha = 1;
    }
  }
  for (const b of world.gvStones) {
    ctx.globalAlpha = Math.min(1, (b.life - b.age) * 4);
    drawStone(ctx, b.x, b.y, b.size, b.turn, Math.round(b.size * 3));
  }
  ctx.restore();
}
