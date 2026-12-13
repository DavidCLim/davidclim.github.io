// Mr Moneyman's staff. Besides flicking coins from the golden cup on top of it (an ordinary burst, in world.js), he
// raises it to pour a shower of gold down on a crowd, and slams it into the ground to throw back whoever crowds him.
// The falling and flying coins are the same ones that burst out of his safe (safe.js).
import { TAU, FEET } from './config.js?v=536';

const rand = (a, b) => a + Math.random() * (b - a);

export function resetMoneyFx(world) {
  world.mnRains = [];
}

const near = (world, u, x, y, r, fn) => world.eachEnemyNear(u.side, x, y, r + 16, (o) => {
  if (!o.buried && !o.dead && Math.hypot(o.x - x, o.y - y) <= r + o.def.radius) fn(o);
});

// gold thrown out all round from where the staff comes down
function slam(world, u) {
  const m = u.def.slam;
  near(world, u, u.x, u.y, m.radius, (o) => {
    const dx = o.x - u.x;
    const dy = o.y - u.y;
    const d = Math.hypot(dx, dy) || 1;
    if (!o.def.noKnock) {
      o.kx += (dx / d) * m.knock;
      o.ky += (dy / d) * m.knock * 0.7;
    }
    world.hurt(o, m.damage * rand(0.9, 1.1), o.x, o.y, undefined, u);
  });
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU + rand(-0.1, 0.1);
    const sp = rand(80, 150);
    world.coins.push({ x: u.x, y: u.y + FEET, z: rand(3, 10), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, vz: rand(70, 150), spin: Math.random() * 6, age: 5.8 });
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    world.puffs.push({ x: u.x + Math.cos(a) * 12, y: u.y + FEET + Math.sin(a) * 7, vx: Math.cos(a) * 55, vy: Math.sin(a) * 30 - 6, age: 0, life: rand(0.35, 0.55), size: rand(3, 5), dust: true });
  }
  if (world.sfx) world.sfx('smash', u.x);
}

// the middle of whoever is bunched round the one he is after
function crowd(world, u, t) {
  let x = 0;
  let y = 0;
  let n = 0;
  near(world, u, t.x, t.y, u.def.rain.radius, (o) => {
    x += o.x;
    y += o.y;
    n++;
  });
  return n ? { x: x / n, y: y / n } : { x: t.x, y: t.y };
}

export function stepMoneyman(world, u, dt) {
  const d = u.def;
  u.rainCd = (u.rainCd === undefined ? d.rain.first : u.rainCd) - dt;
  u.slamCd = (u.slamCd || 0) - dt;
  const act = u.act;
  if (act) {
    const m = d[act.kind];
    act.t += dt;
    if (!act.done) {
      // up goes the staff
      u.raise = Math.min(1, act.t / m.wind);
      if (act.t >= m.wind) {
        act.done = true;
        if (act.kind === 'slam') slam(world, u);
        else world.mnRains.push({ x: act.x, y: act.y, t: 0, tick: 0, drop: 0, owner: u, spec: m });
      }
    } else if (act.kind === 'slam') u.raise = -0.6 * Math.max(0, 1 - (act.t - m.wind) / 0.3); // (and down hard)
    else u.raise = Math.max(0, 1 - Math.max(0, act.t - m.wind - 0.25) / 0.25);
    u.pose = 1;
    u.burstLeft = 0;
    if (act.t >= m.wind + 0.5) {
      u.act = null;
      u.raise = 0;
    }
    return;
  }
  let crowded = false;
  if (u.slamCd <= 0) near(world, u, u.x, u.y, d.slam.near, () => (crowded = true));
  if (crowded) {
    u.act = { kind: 'slam', t: 0, done: false };
    u.slamCd = d.slam.cooldown;
    return;
  }
  const t = u.target;
  if (t && !t.dead && !t.buried && u.rainCd <= 0 && Math.hypot(t.x - u.x, t.y - u.y) <= d.rain.range) {
    if (Math.abs(t.x - u.x) > 3) u.facing = t.x > u.x ? 1 : -1;
    u.act = { kind: 'rain', t: 0, done: false, ...crowd(world, u, t) };
    u.rainCd = rand(d.rain.cooldown[0], d.rain.cooldown[1]);
    return;
  }
  world.stepSoldier(u, dt); // walking, backing off and flicking coins
}

export function stepMoneyFx(world, dt) {
  if (!world.mnRains.length) return;
  for (const r of world.mnRains) {
    const m = r.spec;
    r.t += dt;
    // the gold comes pouring down
    r.drop -= dt;
    while (r.drop <= 0 && r.t < m.time) {
      r.drop += 0.03;
      const a = rand(0, TAU);
      const far = Math.sqrt(Math.random()) * m.radius;
      world.coins.push({ x: r.x + Math.cos(a) * far, y: r.y + FEET + Math.sin(a) * far * 0.7, z: rand(95, 135), vx: 0, vy: 0, vz: rand(-90, -40), spin: Math.random() * 6, age: 5.7 });
    }
    // (none of it hurts until the first of it lands)
    if (r.t < 0.35) continue;
    r.tick -= dt;
    if (r.tick > 0) continue;
    r.tick += m.tick;
    near(world, r.owner, r.x, r.y, m.radius, (o) => world.hurt(o, m.damage * rand(0.9, 1.1), o.x, o.y, undefined, r.owner));
    if (world.sfx) world.sfx('clink', r.x);
  }
  world.mnRains = world.mnRains.filter((r) => r.t < r.spec.time + 0.35);
}
