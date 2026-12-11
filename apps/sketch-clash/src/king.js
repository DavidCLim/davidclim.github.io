// King Dracula's own tricks, on top of everything the Vampire does (vampire.js):
//   blood thorns   he points his scepter and a line of crimson crystal spikes erupts out of the ground, one after
//                  another, running away from him through everyone in the way
//   crimson nova   when they crowd him (or he is hurt) he rises off the ground, a red sigil spinning under him, then
//                  bursts: a ring of blood-red force sweeps out, flinging everyone back, with bats spiralling out of it
//   bat storm      he sends a great whirl of bats down on the thickest knot of them: a dark cyclone that drags them
//                  into it and tears at them for a few seconds, and he drinks some of what it takes
import { TAU, K, FEET } from './config.js?v=388';
import { tooHeavy } from './bubble.js?v=388';
import { drawBat } from './vampire.js?v=388';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (q) => {
  const c = q < 0 ? 0 : q > 1 ? 1 : q;
  return c * c * (3 - 2 * c);
};
const INK = '#1c1a22';
const FINE = 1.5 * K;
const prey = (o) => !o.dead && !o.buried && o.popT == null && !(o.perch && o.perch.state !== 'walk');

export function resetKingFx(world) {
  world.kdFx = []; // thorns, novas and storms in progress
  world.kdCasts = []; // kings in the middle of casting (for what is drawn under and over them)
}

// ---------------------------------------------------------------- choosing and casting
function startCast(world, u, type, spec, extra) {
  const s = u.kd;
  s[type] = rand(spec.cooldown[0], spec.cooldown[1]);
  s.cast = { type, t: 0, wind: spec.wind, after: spec.after, fired: false, spec, ...extra };
  if (extra.face) u.facing = extra.face;
  if (!world.kdCasts.includes(u)) world.kdCasts.push(u);
  if (world.sfx) world.sfx('magic', u.x);
}

// false when he is free to walk and bite as the Vampire does
export function stepKing(world, u, dt, t) {
  const k = u.def.king;
  const s = u.kd || (u.kd = { thorns: k.thorns.first, nova: k.nova.first, storm: k.storm.first, cast: null });
  s.thorns -= dt;
  s.nova -= dt;
  s.storm -= dt;
  const c = s.cast;
  if (c) {
    c.t += dt;
    u.pose = 1;
    u.moving = false;
    if (!c.fired && c.t >= c.wind) {
      c.fired = true;
      fire(world, u, c);
    }
    if (c.t >= c.wind + c.after) s.cast = null;
    else return true;
  }
  if (!t || u.sip || u.dead) return false;
  const dist = Math.hypot(t.x - u.x, t.y - u.y);
  const face = t.x > u.x ? 1 : -1;
  // the nova: with a crowd on him, or badly hurt and anyone at all
  if (s.nova <= 0) {
    let near = 0;
    world.eachEnemyNear(u.side, u.x, u.y, k.nova.radius * 0.8, (p) => {
      if (prey(p) && Math.hypot(p.x - u.x, p.y - u.y) < k.nova.radius * 0.8) near++;
    });
    if (near >= k.nova.crowd || (near >= 1 && u.hp < u.def.hp * 0.6)) {
      startCast(world, u, 'nova', k.nova, { x: u.x, y: u.y, face });
      return true;
    }
    s.nova = 0.35;
  }
  // the storm: on the thickest knot of them in reach (or on one big one)
  if (s.storm <= 0) {
    let best = null;
    let score = 0;
    world.eachEnemyNear(u.side, u.x, u.y, k.storm.range, (p) => {
      if (!prey(p) || Math.hypot(p.x - u.x, p.y - u.y) > k.storm.range) return;
      let n = 0;
      world.eachEnemyNear(u.side, p.x, p.y, k.storm.radius, (q) => {
        if (prey(q) && Math.hypot(q.x - p.x, q.y - p.y) < k.storm.radius) n++;
      });
      if (p.def.hp > 1000) n += 2;
      if (n > score) {
        score = n;
        best = p;
      }
    });
    if (best && score >= 2) {
      startCast(world, u, 'storm', k.storm, { x: best.x, y: best.y, aim: best, face: best.x > u.x ? 1 : -1 });
      return true;
    }
    s.storm = 0.5;
  }
  // the thorns: at someone a way off, or close
  if (s.thorns <= 0) {
    if (dist >= k.thorns.minRange && dist <= k.thorns.range) {
      startCast(world, u, 'thorns', k.thorns, { aim: t, face });
      return true;
    }
    s.thorns = 0.35;
  }
  return false;
}

function fire(world, u, c) {
  const sp = c.spec;
  if (c.type === 'thorns') {
    const o = c.aim && prey(c.aim) ? c.aim : null;
    const ang = o ? Math.atan2(o.y - u.y, o.x - u.x) : u.facing > 0 ? 0 : Math.PI;
    c.ang = ang;
    const spikes = [];
    for (let i = 0; i < sp.count; i++) {
      const d = 20 + i * sp.gap;
      spikes.push({ x: u.x + Math.cos(ang) * d, y: u.y + Math.sin(ang) * d, at: i * sp.stagger, up: false, h: rand(0.85, 1.15), lean: rand(-0.12, 0.12) });
    }
    world.kdFx.push({ type: 'thorns', owner: u, side: u.side, spikes, spec: sp, age: 0, life: sp.count * sp.stagger + 0.7, hit: new Set(), ang });
  } else if (c.type === 'nova') {
    world.kdFx.push({ type: 'nova', owner: u, side: u.side, x: u.x, y: u.y, spec: sp, age: 0, life: sp.speed + 0.35, hit: new Set(), seed: rand(0, TAU) });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + rand(-0.15, 0.15);
      const v = rand(70, 120);
      world.vmBits.push({ bat: true, x: u.x, y: u.y - 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.55 - 10, seed: rand(0, TAU), size: rand(0.6, 0.9), age: 0, life: rand(0.6, 0.9) });
    }
    if (world.sfx) {
      world.sfx('slam', u.x);
      world.sfx('whoosh', u.x);
    }
  } else if (c.type === 'storm') {
    const o = c.aim && prey(c.aim) ? c.aim : null;
    world.kdFx.push({ type: 'storm', owner: u, side: u.side, x: o ? o.x : c.x, y: o ? o.y : c.y, spec: sp, age: 0, life: sp.time, tick: 0.12, seed: rand(0, TAU), dir: Math.random() < 0.5 ? 1 : -1 });
    if (world.sfx) world.sfx('whoosh', u.x);
  }
}

// ---------------------------------------------------------------- what the casts do, each step
function heal(u, amount) {
  if (u.dead || amount <= 0) return;
  u.hp = Math.min(u.def.hp, u.hp + amount);
  u.vmHp = u.hp;
}

function mistAt(world, x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU);
    world.vmBits.push({ mist: true, x: x + Math.cos(a) * rand(0, 5), y, vx: Math.cos(a) * rand(10, 26), vy: -rand(6, 16), size: rand(3, 5.5), age: 0, life: rand(0.25, 0.45) });
  }
}

export function stepKingFx(world, dt) {
  if (world.kdCasts.length) world.kdCasts = world.kdCasts.filter((u) => !u.dead && u.kd && u.kd.cast);
  if (!world.kdFx.length) return;
  world.kdFx = world.kdFx.filter((f) => {
    f.age += dt;
    const sp = f.spec;
    const u = f.owner;
    if (f.type === 'thorns') {
      for (const s of f.spikes) {
        if (s.up || f.age < s.at) continue;
        s.up = true;
        mistAt(world, s.x, s.y + FEET, 2);
        if (world.sfx && s === f.spikes[0]) world.sfx('hit', s.x);
        world.eachEnemyNear(f.side, s.x, s.y, sp.radius + 14, (p) => {
          if (f.hit.has(p) || !prey(p) || Math.hypot(p.x - s.x, p.y - s.y) > sp.radius + (p.def.radius || 6)) return;
          f.hit.add(p);
          world.hurt(p, sp.damage * rand(0.92, 1.08), p.x, p.y, undefined, u);
          heal(u, sp.damage * sp.heal);
          if (!p.def.noKnock && !p.swept && !p.latched && !tooHeavy(p)) {
            p.kx += Math.cos(f.ang) * sp.knock * 0.5;
            p.ky += Math.sin(f.ang) * sp.knock * 0.4;
            p.dazed = Math.max(p.dazed || 0, sp.daze);
          }
        });
      }
    } else if (f.type === 'nova') {
      const r = sp.radius * smooth(f.age / sp.speed);
      world.eachEnemyNear(f.side, f.x, f.y, r + 14, (p) => {
        if (f.hit.has(p) || !prey(p)) return;
        const dx = p.x - f.x;
        const dy = p.y - f.y;
        const far = Math.hypot(dx, dy);
        if (far > r + (p.def.radius || 6)) return;
        f.hit.add(p);
        world.hurt(p, sp.damage * rand(0.92, 1.08), p.x, p.y, undefined, u);
        heal(u, sp.damage * 0.12);
        if (!p.def.noKnock && !p.swept && !p.latched && !tooHeavy(p)) {
          const a = far > 1 ? Math.atan2(dy, dx) : rand(0, TAU);
          p.kx += Math.cos(a) * sp.knock;
          p.ky += Math.sin(a) * sp.knock * 0.7;
          p.dazed = Math.max(p.dazed || 0, sp.daze);
        }
      });
    } else if (f.type === 'storm') {
      if (u.dead) f.life = Math.min(f.life, f.age + 0.35);
      f.tick -= dt;
      const grown = smooth(f.age / 0.4);
      if (f.tick <= 0 && f.age < f.life - 0.25) {
        f.tick += sp.tick;
        let hurt = 0;
        const r = sp.radius * grown;
        world.eachEnemyNear(f.side, f.x, f.y, r + 14, (p) => {
          const dx = f.x - p.x;
          const dy = f.y - p.y;
          const far = Math.hypot(dx, dy);
          if (!prey(p) || far > r + (p.def.radius || 6)) return;
          const d = sp.damage * rand(0.9, 1.1);
          // (a quiet kind of hurt: no white flash, or they would blink the whole time)
          world.hurt(p, d, p.x, p.y, 'poison', u);
          hurt += d;
          if (!p.def.noKnock && !p.swept && !p.latched && !tooHeavy(p) && far > 6) {
            p.kx += (dx / far) * sp.pull;
            p.ky += (dy / far) * sp.pull * 0.7;
          }
        });
        if (hurt > 0) {
          heal(u, hurt * sp.heal);
          world.vmBits.push({ plus: true, x: u.x + rand(-7, 5), y: u.y - rand(10, 15), vx: rand(-5, 5), vy: -rand(14, 22), size: rand(1.8, 2.6), age: 0, life: rand(0.55, 0.8) });
        }
      }
    }
    return f.age < f.life;
  });
}

// ---------------------------------------------------------------- how he holds himself (read by his drawing)
// lift: off the ground. spread: his wings. raise: the scepter, 0 = at his side. lean: it tipping forward. glow: 0..1, red
export function kingPose(u, clock) {
  const c = u.kd && u.kd.cast;
  const calm = 1 + 0.05 * Math.sin(clock * 3.1);
  if (!c) return { lift: 0, spread: calm, raise: 0, lean: 0, glow: 0, red: 0, spin: 0 };
  const w = clamp(c.t / c.wind, 0, 1);
  const after = c.fired ? smooth((c.t - c.wind) / c.after) : 0;
  if (c.type === 'nova') {
    const up = c.fired ? 1 - after : smooth(w);
    return { lift: 9 * up + Math.sin(clock * 22) * 0.5 * up * (c.fired ? 0 : 1), spread: 1 + 0.55 * up, raise: up, lean: 0, glow: up, red: up, spin: 0 };
  }
  if (c.type === 'thorns') {
    // draws back, then stabs forward and lets the point drag
    const back = c.fired ? 0 : smooth(w);
    const thrust = c.fired ? 1 - after : 0;
    return { lift: 0, spread: 1 + 0.3 * (back + thrust), raise: 0.5 * back + 0.3 * thrust, lean: -0.55 * back + 1.15 * thrust, glow: back * 0.7 + thrust, red: 0.6 * (back + thrust), spin: 0 };
  }
  // the storm: scepter high over his head, spinning, and a little off the ground
  const up = c.fired ? 1 - after : smooth(w);
  return { lift: 4 * up, spread: 1 + 0.4 * up, raise: up, lean: 0, glow: up * 0.8, red: 0.35 * up, spin: up };
}

// ---------------------------------------------------------------- drawing
function crimson(ctx, x, y, r, a) {
  if (a <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255, 60, 90, ${a})`);
  g.addColorStop(0.5, `rgba(190, 20, 56, ${a * 0.55})`);
  g.addColorStop(1, 'rgba(120, 10, 50, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

// a spinning sigil flat on the ground: two rings with ticks round them and a star between
function sigil(ctx, x, y, r, spin, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.4);
  ctx.rotate(spin);
  ctx.globalAlpha = a;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#d4153f';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.moveTo(r * 0.82, 0);
  ctx.arc(0, 0, r * 0.82, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const p = (i * 2 * TAU) / 5 - Math.PI / 2;
    const px = Math.cos(p) * r * 0.78;
    const py = Math.sin(p) * r * 0.78;
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 12; i++) {
    const p = (i / 12) * TAU;
    ctx.beginPath();
    ctx.moveTo(Math.cos(p) * r * 0.9, Math.sin(p) * r * 0.9);
    ctx.lineTo(Math.cos(p) * r * 1.06, Math.sin(p) * r * 1.06);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(120, 10, 50, 0.22)';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.82, 0, TAU);
  ctx.fill();
  ctx.restore();
}

// under everyone
export function drawKingGround(ctx, world) {
  if (!world.kdFx) return;
  for (const u of world.kdCasts) {
    const c = u.kd.cast;
    if (!c || u.dead) continue;
    const w = clamp(c.t / c.wind, 0, 1);
    const gx = u.x;
    const gy = u.y + FEET + 1;
    if (c.type === 'nova' && !c.fired) {
      sigil(ctx, gx, gy, 14 + 40 * smooth(w), c.t * 5, 0.25 + 0.55 * w);
      // how far it will reach
      ctx.globalAlpha = 0.14 + 0.2 * w;
      ctx.strokeStyle = '#ff2f52';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.ellipse(gx, gy, c.spec.radius, c.spec.radius * 0.62, 0, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    } else if (c.type === 'storm' && !c.fired) {
      const o = c.aim && prey(c.aim) ? c.aim : c;
      sigil(ctx, o.x, o.y + FEET + 1, c.spec.radius * (1.25 - 0.25 * smooth(w)), -c.t * 4, 0.2 + 0.5 * w);
    } else if (c.type === 'thorns' && !c.fired) {
      // a crimson shimmer on the way ahead of him
      const face = u.facing;
      ctx.globalAlpha = 0.2 * w;
      ctx.fillStyle = '#ff2f52';
      ctx.beginPath();
      ctx.ellipse(gx + face * 24 * w, gy, 24 * w, 4, 0, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  for (const f of world.kdFx) {
    if (f.type === 'thorns') {
      // cracks glowing along the ground where they came up
      const fade = clamp((f.life - f.age) / 0.5, 0, 1);
      ctx.lineCap = 'round';
      for (const s of f.spikes) {
        if (!s.up) continue;
        ctx.globalAlpha = 0.55 * fade;
        ctx.strokeStyle = '#ff2f52';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(s.x - 9, s.y + FEET + 1);
        ctx.lineTo(s.x - 3, s.y + FEET + 2.4);
        ctx.lineTo(s.x + 4, s.y + FEET + 0.6);
        ctx.lineTo(s.x + 10, s.y + FEET + 1.8);
        ctx.stroke();
        ctx.globalAlpha = 0.18 * fade;
        ctx.fillStyle = '#58102a';
        ctx.beginPath();
        ctx.ellipse(s.x, s.y + FEET + 1.4, 11, 3.2, 0, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (f.type === 'nova') {
      const q = f.age / f.spec.speed;
      const r = f.spec.radius * smooth(q);
      const fade = 1 - clamp((f.age - f.spec.speed) / 0.35, 0, 1);
      ctx.globalAlpha = 0.14 * fade;
      ctx.fillStyle = '#58102a';
      ctx.beginPath();
      ctx.ellipse(f.x, f.y + FEET + 1, r, r * 0.62, 0, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
      sigil(ctx, f.x, f.y + FEET + 1, 54, f.seed + f.age * 3, 0.7 * fade);
    } else if (f.type === 'storm') {
      const grown = smooth(f.age / 0.4) * clamp((f.life - f.age) / 0.4, 0, 1);
      const r = f.spec.radius * grown;
      ctx.fillStyle = `rgba(34, 22, 56, ${0.34 * grown})`;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y + FEET + 1, r * 1.05, r * 0.6, 0, 0, TAU);
      ctx.fill();
      // swirls running round the ground
      ctx.strokeStyle = `rgba(150, 40, 90, ${0.5 * grown})`;
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const a0 = f.seed + f.age * 4.4 * f.dir + (i * TAU) / 3;
        ctx.beginPath();
        ctx.ellipse(f.x, f.y + FEET + 1, r * (0.55 + i * 0.18), r * (0.55 + i * 0.18) * 0.58, 0, a0, a0 + 1.5);
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;
}

function thorn(ctx, x, y, h, lean, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = a;
  ctx.rotate(lean);
  ctx.lineJoin = 'round';
  // the little ones either side of the great one
  for (const [dx, hh, w] of [[-7.5, 0.45, 3.4], [7, 0.55, 3.8]]) {
    ctx.beginPath();
    ctx.moveTo(dx - w, 0);
    ctx.lineTo(dx - 0.4, -h * hh);
    ctx.lineTo(dx + w, 0);
    ctx.closePath();
    ctx.fillStyle = '#8a1230';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = FINE;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-5.4, 0);
  ctx.lineTo(-2.2, -h * 0.55);
  ctx.lineTo(0.3, -h);
  ctx.lineTo(2.8, -h * 0.5);
  ctx.lineTo(5.6, 0);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, 0, -h);
  g.addColorStop(0, '#6e0f2a');
  g.addColorStop(0.6, '#d4153f');
  g.addColorStop(1, '#ff7a90');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = FINE * 1.1;
  ctx.stroke();
  // a pale facet down one side
  ctx.beginPath();
  ctx.moveTo(-1.6, -h * 0.12);
  ctx.lineTo(0.1, -h * 0.82);
  ctx.lineTo(-0.2, -h * 0.12);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 220, 228, 0.7)';
  ctx.fill();
  ctx.restore();
}

// over the units
export function drawKingAir(ctx, world) {
  if (!world.kdFx) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // the glow of whatever he is gathering
  for (const u of world.kdCasts) {
    const c = u.kd.cast;
    if (!c || u.dead) continue;
    const w = c.fired ? 1 - clamp((c.t - c.wind) / c.after, 0, 1) : clamp(c.t / c.wind, 0, 1);
    if (c.type === 'nova') {
      crimson(ctx, u.x, u.y - 6 - 6 * w, 20 + 22 * w, 0.55 * w);
      // motes drawn in towards him
      if (!c.fired) {
        for (let i = 0; i < 12; i++) {
          const p = (c.t * 1.3 + i / 12) % 1;
          const a = i * 2.4 + p * 3;
          const rr = (46 - 40 * p) * (0.5 + w * 0.5);
          ctx.globalAlpha = Math.sin(p * Math.PI) * w;
          ctx.fillStyle = '#ff3a5c';
          ctx.beginPath();
          ctx.arc(u.x + Math.cos(a) * rr, u.y - 6 + Math.sin(a) * rr * 0.6 - p * 6, 1.5 - p * 0.6, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    } else if (c.type === 'storm' && !c.fired) {
      // bats gathering over his head
      for (let i = 0; i < 6; i++) {
        const a = c.t * 7 + (i * TAU) / 6;
        ctx.globalAlpha = w;
        drawBat(ctx, u.x + Math.cos(a) * 15, u.y - 30 + Math.sin(a) * 4 - Math.sin(c.t * 9 + i) * 2, 0.5 + 0.08 * (i % 3), c.t * 28 + i * 2);
      }
      ctx.globalAlpha = 1;
    }
  }
  for (const f of world.kdFx) {
    if (f.type === 'thorns') {
      for (const s of f.spikes) {
        if (!s.up) continue;
        const t = f.age - s.at;
        const rise = smooth(t / 0.1);
        const sink = clamp((t - 0.38) / 0.3, 0, 1);
        const h = 25 * s.h * rise * (1 - smooth(sink));
        if (h < 0.5) continue;
        thorn(ctx, s.x, s.y + FEET + 1, h, s.lean, 1 - sink * 0.6);
      }
    } else if (f.type === 'nova') {
      const q = f.age / f.spec.speed;
      const r = f.spec.radius * smooth(q);
      const fade = 1 - clamp((f.age - f.spec.speed) / 0.35, 0, 1);
      const cy = f.y + FEET + 1;
      // the wave: a crimson band with a white edge, a little taller than the ground it sweeps
      ctx.save();
      ctx.translate(f.x, cy);
      ctx.scale(1, 0.62);
      ctx.globalAlpha = 0.4 * fade;
      const g = ctx.createRadialGradient(0, 0, Math.max(0, r * 0.7), 0, 0, r + 1);
      g.addColorStop(0, 'rgba(190, 20, 56, 0)');
      g.addColorStop(1, 'rgba(255, 60, 90, 0.85)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();
      ctx.restore();
      ctx.globalAlpha = fade;
      ctx.strokeStyle = '#ff2f52';
      ctx.lineWidth = 4.5 * (1 - 0.6 * q);
      ctx.beginPath();
      ctx.ellipse(f.x, cy, r, r * 0.62, 0, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(f.x, cy, r * 0.985, r * 0.62 * 0.985, 0, 0, TAU);
      ctx.stroke();
      // a column of light where he stood
      if (f.age < 0.5) {
        const lq = f.age / 0.5;
        ctx.globalAlpha = (1 - lq) * 0.8;
        const w = 20 * (1 - lq * 0.6);
        const h = 70 * smooth(Math.min(1, lq * 3));
        const col = ctx.createLinearGradient(0, cy - h, 0, cy);
        col.addColorStop(0, 'rgba(255, 60, 90, 0)');
        col.addColorStop(1, 'rgba(255, 90, 120, 0.9)');
        ctx.fillStyle = col;
        ctx.fillRect(f.x - w / 2, cy - h, w, h);
      }
      ctx.globalAlpha = 1;
    } else if (f.type === 'storm') {
      const grown = smooth(f.age / 0.4) * clamp((f.life - f.age) / 0.4, 0, 1);
      const R = f.spec.radius * grown;
      const cy = f.y + FEET + 1;
      // the funnel: stacked rings, wide at the top
      for (let i = 0; i < 6; i++) {
        const h = i * 9;
        const rr = R * (0.3 + i * 0.13) * (1 + 0.06 * Math.sin(f.age * 6 + i));
        // (broken rings, turning as they go up)
        const a0 = f.seed + f.age * (3 + i * 0.5) * f.dir;
        ctx.strokeStyle = `rgba(52, 28, 92, ${0.5 * grown})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(f.x, cy - h, rr, rr * 0.4, 0, a0, a0 + 4.2);
        ctx.stroke();
      }
      // the bats, wheeling round it, the nearer ones in front
      const flock = [];
      for (let i = 0; i < 34; i++) {
        const lane = ((i * 37) % 100) / 100;
        const a = f.seed + i * 0.74 + f.age * (3.6 + (i % 5) * 0.5) * f.dir;
        const h = (i % 7) * 6 + lane * 12 + Math.sin(f.age * 5 + i) * 3;
        const rr = R * (0.3 + 0.7 * lane) * (0.55 + 0.045 * h);
        flock.push([f.x + Math.cos(a) * rr, cy - h + Math.sin(a) * rr * 0.45, 0.5 + 0.18 * (i % 3), f.age * 30 + i * 1.7]);
      }
      flock.sort((a, b) => a[1] - b[1]);
      ctx.globalAlpha = Math.min(1, grown * 1.4);
      for (const [x, y, size, beat] of flock) drawBat(ctx, x, y, size, beat);
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

// a soft aura round him, drawn in his own space (before everything else of his): faint violet always, red as he gathers
export function drawKingAura(ctx, u, pose, clock) {
  const r = (34 + 7 * Math.sin(clock * 2.3)) * K * (1 + pose.glow * 1.1);
  const g = ctx.createRadialGradient(0, -2 * K, 2 * K, 0, -2 * K, r);
  const red = pose.red;
  g.addColorStop(0, `rgba(${Math.round(150 + 105 * red)}, ${Math.round(80 - 30 * red)}, ${Math.round(220 - 130 * red)}, ${0.34 + 0.3 * red})`);
  g.addColorStop(1, `rgba(${Math.round(110 + 80 * red)}, 30, ${Math.round(170 - 100 * red)}, 0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, -2 * K, r, 0, TAU);
  ctx.fill();
}
