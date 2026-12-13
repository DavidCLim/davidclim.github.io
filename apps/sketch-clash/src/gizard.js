// The Gobling Gizard, half genie and half wizard, and the lamp he comes out of. The lamp is what is inside the safe
// (safe.js, keysafe.js). It hangs there until somebody hits it; then it spits out a tornado of sand, and out of that comes
// the Gizard. The safe goes a while after the lamp is out of it, and the lamp goes once he is out.
// He fights with a sand tornado like the Genie's, bigger, with orbs going round it that dart out and strike.
import { TAU, K, FEET } from './config.js?v=517';
import { OUT } from './sprites.js?v=517';
import { drawFunnel, castTornado, dust, spray, HIGH } from './genie.js?v=517';
import { pickMove, releaseMove, stepMoves } from './gizard_moves.js?v=517';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v) => v * v * (3 - 2 * v);
const lerp = (a, b, q) => a + (b - a) * q;

export const GOLD = '#ffcf3a';
export const GOLD_DARK = '#c8901c';

export function shape(g, fill, lw, trace) {
  g.beginPath();
  trace();
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = lw;
  g.stroke();
}

// a four-pointed glint
export function glint(g, x, y, r, fill) {
  g.beginPath();
  g.moveTo(x, y - r);
  g.quadraticCurveTo(x, y, x + r, y);
  g.quadraticCurveTo(x, y, x, y + r);
  g.quadraticCurveTo(x, y, x - r, y);
  g.quadraticCurveTo(x, y, x, y - r);
  g.fillStyle = fill;
  g.fill();
}

// one of his orbs: a ball of gold light
// one of his orbs: a ball of whirling sand, soft and grainy, with a ribbon of it winding round. spin turns it
export function drawOrbBall(g, x, y, r, spin = 0) {
  const halo = g.createRadialGradient(x, y, r * 0.5, x, y, r * 1.9);
  halo.addColorStop(0, 'rgba(222, 166, 104, 0.6)');
  halo.addColorStop(1, 'rgba(222, 166, 104, 0)');
  g.fillStyle = halo;
  g.fillRect(x - r * 1.9, y - r * 1.9, r * 3.8, r * 3.8);
  const grain = (a, d, s, col) => {
    g.fillStyle = col;
    g.fillRect(x + Math.cos(a) * d - s / 2, y + Math.sin(a) * d - s / 2, s, s);
  };
  // the ball: no hard line round it, only the sand thinning out
  const fill = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r * 1.08);
  fill.addColorStop(0, '#fbe6bd');
  fill.addColorStop(0.5, '#e3b175');
  fill.addColorStop(0.86, '#bd8350');
  fill.addColorStop(1, 'rgba(176, 120, 72, 0.55)');
  g.fillStyle = fill;
  g.beginPath();
  g.arc(x, y, r * 1.08, 0, TAU);
  g.fill();
  // grains: speckled over it, and loose round the edge
  for (let i = 0; i < 12; i++) grain(spin * 0.5 + i * 2.4, r * (0.2 + ((i * 0.37) % 0.75)), r * 0.17, i % 3 ? '#96592c' : '#fff0cf');
  for (let i = 0; i < 16; i++) grain(spin + i * (TAU / 16), r * (1.05 + ((i * 0.29) % 0.28)), r * (0.14 + ((i * 0.41) % 0.14)), i % 2 ? '#b07848' : '#e8bd84');
  // and trailing off behind
  for (let i = 0; i < 5; i++) grain(spin - 0.7 - i * 0.5, r * (1.45 + 0.16 * i), r * (0.3 - i * 0.04), i % 2 ? '#b07848' : '#e8bd84');
  // and the whirl of it: three curls of sand winding in to the middle
  g.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a = spin + i * (TAU / 3);
    for (const [col, wide] of [['#9c6234', 0.3], ['#fff0cf', 0.13]]) {
      g.strokeStyle = col;
      g.lineWidth = r * wide;
      g.beginPath();
      for (let j = 0; j <= 7; j++) {
        const q = j / 7;
        const t = a + q * 2.5;
        g[j ? 'lineTo' : 'moveTo'](x + Math.cos(t) * r * (0.95 - q * 0.75), y + Math.sin(t) * r * (0.95 - q * 0.75));
      }
      g.stroke();
    }
  }
}

// ---------------------------------------------------------------- the lamp
// a violet and gold one, a good size bigger than the Genie's. Origin: the middle of its foot; the spout is in front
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

const OUT_OF_SAFE = 2; // seconds from the door opening until it can be hit

// the door is open: here comes the lamp
// (wiz and tower: who fetched the key, and out of where)
export function releaseLamp(world, s, wiz, tower) {
  world.gzLamp = { x: s.x, by: s.by, t: 0, e: null, gone: false, born: false, dir: s.x > world.w - 90 ? -1 : 1, team: null, puff: 0, target: null, wiz, tower, swept: [] };
}

// where its foot is: up out of the door, hanging over the safe, and down near the ground once the safe has gone
function lampAt(L) {
  const up = smooth(clamp((L.t - 0.6) / 1.3));
  const down = smooth(clamp((L.t - 5) / 1.6));
  const bob = Math.sin(L.t * 1.8) * 1.6 * up * (L.e === null ? 1 : 0);
  return {
    x: lerp(L.x - 3, L.x - 1, up),
    y: lerp(lerp(L.by - 7, L.by - 40, up), L.by - 8, down) + bob,
    size: lerp(0.5, 1, up),
    up,
  };
}
// where the tornado stands and he comes down
const spot = (world, L) => ({ x: Math.max(14, Math.min(world.w - 14, L.x + L.dir * 46)), y: L.by });

const fair = (world) => world.gzLamp && world.gzLamp.e === null && world.gzLamp.t >= OUT_OF_SAFE;

// something for units with nobody else about to have a go at
export function lampTarget(world) {
  if (!fair(world)) return null;
  const L = world.gzLamp;
  if (!L.target) L.target = { isSafe: true, isLamp: true, dead: false, side: -1, x: L.x, y: L.by - FEET - 4, alt: 0, def: { radius: 24, sep: 16 } };
  return L.target;
}

export function strikeLamp(world) {
  if (!fair(world)) return;
  const L = world.gzLamp;
  L.e = 0;
  if (L.target) L.target.dead = true;
  // in a team battle he joins whoever is nearest to it
  let best = null;
  let bd = Infinity;
  for (const u of world.units) {
    const d = Math.hypot(u.x - L.x, u.y + FEET - L.by);
    if (!u.dead && d < bd) {
      bd = d;
      best = u;
    }
  }
  L.team = world.mode === 'team' ? (best && best.team) || (L.x < world.w / 2 ? 'red' : 'blue') : null;
  if (world.sfx) world.sfx('magic', L.x);
}

// is (x, y) on the lamp, or in the air under it?
export function lampAtPoint(world, x, y) {
  if (!fair(world)) return false;
  const L = world.gzLamp;
  const at = lampAt(L);
  return Math.abs(x - at.x) <= 13 && y >= at.y - 18 && y <= L.by + 2;
}
export function lampBlast(world, x, y, r) {
  if (!fair(world)) return;
  const L = world.gzLamp;
  if (Math.hypot(x - L.x, y - (lampAt(L).y - 8)) <= r + 14) strikeLamp(world);
}
export function lampFlame(world, m, ang, range, cone) {
  if (!fair(world)) return;
  const L = world.gzLamp;
  const dx = L.x - m.x;
  const dy = lampAt(L).y - 8 - m.y;
  const dist = Math.hypot(dx, dy);
  if (dist > range + 12) return;
  const off = Math.atan2(Math.sin(Math.atan2(dy, dx) - ang), Math.cos(Math.atan2(dy, dx) - ang));
  if (dist <= 16 || Math.abs(off) <= cone + 14 / dist) strikeLamp(world);
}

function puffs(world, x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    world.puffs.push({ x: x + Math.cos(a) * 5, y: y + Math.sin(a) * 4, vx: Math.cos(a) * 30, vy: Math.sin(a) * 18 - 10, age: 0, life: rand(0.5, 0.8), size: rand(4, 7), white: true });
  }
}

// ---------------------------------------------------------------- what the tornado sweeps up
// The wizard tower the key came out of, and the Wizard who fetched it: torn up, whirled round in the lamp's tornado, and
// flung out as it bursts. The tower smashes where it lands and that is the end of the Wizard
const TOSS = 2.45; // when it bursts
const LAND = 3.15;

function sweepUp(world, L) {
  const w = L.wiz && !L.wiz.dead && world.units.includes(L.wiz) ? L.wiz : null;
  const towers = new Set([L.tower, w && w.perch && w.perch.p].filter((p) => p && !p.dead && world.props.includes(p)));
  let i = 0;
  for (const p of towers) {
    const guest = p.guest;
    if (guest && guest.perch && guest.perch.p === p) guest.perch = null;
    p.guest = null;
    world.props = world.props.filter((q) => q !== p);
    L.swept.push({ kind: 'tower', p, from: [p.x, p.y], at: L.e + i * 0.1, phase: i * 2.1, side: L.dir });
    dust(world, p.x, p.y - FEET, 16, 24);
    i++;
  }
  if (w) {
    if (w.perch && w.perch.p.guest === w) w.perch.p.guest = null;
    w.perch = null;
    w.errand = false;
    w.castT = 0;
    w.castFire = false;
    w.buried = true; // (nothing can get at him up there)
    w.lofted = true; // (and he does nothing of his own: see stepUnit)
    L.swept.push({ kind: 'wiz', u: w, from: [w.x, w.y + FEET], at: L.e + 0.14, phase: 3.3, side: -L.dir });
    dust(world, w.x, w.y, 8, 14);
  }
}

// where a swept thing is: (x, y) on the ground under it, h above that, how it is turned and how big it looks
function flight(world, L, it) {
  const s = spot(world, L);
  const tower = it.kind === 'tower';
  const q0 = L.e - it.at;
  const [fx, fy] = it.from;
  if (q0 < 0.25) return { x: fx + Math.sin(L.e * 36) * 1.3, y: fy, h: Math.max(0, q0) * 14, roll: Math.sin(L.e * 27) * 0.08, size: 1 };
  const round = (e) => {
    const a = e * 6.2 + it.phase;
    return {
      x: s.x + Math.cos(a) * (tower ? 34 : 24),
      y: s.y + Math.sin(a) * 8,
      h: (tower ? 34 : 66) + Math.sin(e * 2.3 + it.phase) * 14,
      roll: Math.sin(a) * (tower ? 0.7 : 0.4) + (e - it.at) * (tower ? 2.4 : 6),
      size: 0.9 + 0.14 * Math.sin(a), // (nearer as it comes round the front)
    };
  };
  if (L.e < TOSS) {
    const to = round(L.e);
    const q = smooth(clamp((q0 - 0.25) / 0.6));
    return { x: lerp(fx, to.x, q), y: lerp(fy, to.y, q), h: lerp(3.5, to.h, q) + Math.sin(q * Math.PI) * 16, roll: to.roll * q, size: lerp(1, to.size, q) };
  }
  const was = round(TOSS);
  const q = clamp((L.e - TOSS) / (LAND - TOSS));
  const lx = Math.max(16, Math.min(world.w - 16, s.x + it.side * (tower ? 112 : 92)));
  const ly = Math.max(30, Math.min(world.h - 12, s.y + (tower ? 22 : -14)));
  // (turned on round to come down on its side)
  const end = Math.PI * 2 * Math.ceil(was.roll / (Math.PI * 2)) + it.side * 1.5;
  return { x: lerp(was.x, lx, q), y: lerp(was.y, ly, q), h: lerp(was.h, 0, q) + Math.sin(q * Math.PI) * 44, roll: lerp(was.roll, end, q), size: lerp(was.size, 1, q) };
}

function comeDown(world, L, it) {
  const f = flight(world, L, it);
  if (it.kind === 'tower') {
    // it goes to pieces
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * TAU;
      const sp = rand(30, 110);
      world.gzBits.push({ x: f.x + rand(-8, 8), y: f.y + rand(-6, 6), h: rand(2, 24), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.4, vh: rand(40, 110), age: 0, life: rand(0.8, 1.3), size: rand(2.4, 5), color: i % 3 ? '#b9ae9c' : '#5b3f8f', rot: rand(0, TAU), spin: rand(-9, 9) });
    }
    dust(world, f.x, f.y - FEET, 22, 34);
    if (world.sfx) world.sfx('smash', f.x);
  } else {
    const u = it.u;
    u.x = f.x;
    u.y = f.y - FEET;
    u.buried = false;
    u.lofted = false;
    dust(world, f.x, f.y - FEET, 8, 14);
    if (world.units.includes(u) && !u.dead) world.hurt(u, 1e6, u.x, u.y, 'magic', null);
  }
}

// for drawing: each of them as it is just now
export function sweptNow(world) {
  const L = world.gzLamp;
  if (!L || L.e === null) return [];
  return L.swept.filter((it) => !it.down).map((it) => ({ ...it, ...flight(world, L, it) }));
}

// the lamp shakes, spits the tornado out, he forms in it, it blows apart and the lamp is gone
function erupt(world, L, dt) {
  const was = L.e;
  L.e += dt;
  const at = (t) => was < t && L.e >= t;
  const s = spot(world, L);
  const lamp = lampAt(L);
  L.puff -= dt;
  if (L.puff <= 0) {
    L.puff = 0.07;
    if (L.e < 0.7) spray(world, lamp.x + L.dir * 12, lamp.y - 11, 2, 55, 0.4);
    else if (L.e < 2.4) {
      dust(world, s.x, s.y - FEET, 2, 34);
      spray(world, s.x + rand(-26, 26), s.y - rand(4, 60), 2, 90, 0.25);
    }
  }
  if (at(0.7)) {
    dust(world, s.x, s.y - FEET, 18, 30);
    if (world.sfx) {
      world.sfx('whoosh', s.x);
      world.sfx('slam', s.x);
    }
  }
  if (at(0.9)) sweepUp(world, L);
  for (const it of L.swept) {
    if (!it.down && L.e >= LAND) {
      comeDown(world, L, it);
      it.down = true;
    }
  }
  if (at(1.1) && !L.born) {
    L.born = true;
    // (one put down inside his lamp is on the field already; the safe's comes new)
    const u = L.unit || world.addUnit('gizard', L.team, s.x, s.y - FEET);
    u.lamped = false;
    u.x = s.x;
    u.y = s.y - FEET;
    u.kx = u.ky = 0;
    u.popT = 0;
    u.facing = -L.dir;
    if (world.onGizard) world.onGizard(); // (he is yours now: see the Secrets tab)
  }
  if (at(2.45)) {
    // it blows apart, throwing back whoever stands close
    for (const o of world.units) {
      if (o.dead || o.buried || o.species === 'gizard' || o.def.noKnock) continue;
      const dx = o.x - s.x;
      const dy = o.y - (s.y - FEET);
      const d = Math.hypot(dx, dy) || 1;
      if (d > 74) continue;
      o.kx += (dx / d) * 260;
      o.ky += (dy / d) * 180;
    }
    dust(world, s.x, s.y - FEET, 26, 48);
    spray(world, s.x, s.y - 18, 22, 160, 0.3);
    spray(world, s.x, s.y - 60, 12, 130, 0.3);
    if (world.sfx) world.sfx('smash', s.x);
  }
  if (at(2.9) && !L.gone) {
    L.gone = true;
    puffs(world, lamp.x, lamp.y - 9, 10);
    spray(world, lamp.x, lamp.y - 9, 16, 80, 0.8);
    if (world.sfx) world.sfx('pop', lamp.x);
  }
  if (L.e > 3.4) {
    if (L.unit) L.done = true;
    else world.gzLamp = null;
  }
}

// ---------------------------------------------------------------- put down on the field
// He waits inside his lamp until somebody hits it (popLamp in genie.js sends the hit here), and then it goes off as the
// safe's does
export function strikePlaced(world, u) {
  if (u.gzPop) return;
  let dir = u.facing || 1;
  if (u.x + dir * 46 < 30 || u.x + dir * 46 > world.w - 30) dir = -dir;
  u.gzPop = { x: u.x, by: u.y + FEET, t: 10, e: 0, gone: false, born: false, dir, team: u.team, puff: 0, wiz: null, tower: null, swept: [], unit: u };
  u.burn = u.poison = 0;
  world.gzPops.push(u.gzPop);
  if (world.sfx) world.sfx('magic', u.x);
}

// ---------------------------------------------------------------- him
// coming out of the tornado: nothing can touch him till he is down (world.hurt leaves alone whoever has a popT)
const EMERGE = 1.75;

export function stepGizard(world, u, dt) {
  if (u.lamped) {
    u.kx = u.ky = 0;
    return;
  }
  const d = u.def;
  if (u.popT != null) {
    u.popT += dt;
    u.kx = u.ky = 0;
    if (u.popT >= EMERGE) {
      u.popT = null;
      u.cdT = 0.5;
      dust(world, u.x, u.y, 14, 20);
      if (world.sfx) world.sfx('slam', u.x);
    }
    return;
  }
  const t = world.acquire(u, dt);
  const speed = d.speed * u.speedMul;
  u.cdT -= dt;
  u.castT = Math.max(0, u.castT - dt);
  u.castFlash = Math.max(0, (u.castFlash || 0) - dt);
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
    if (!u.castFire && u.castT <= 0 && u.cdT <= 0 && dist <= d.range) {
      u.gzMove = pickMove(world, u, dist);
      u.castT = d.castTime;
      u.castFire = true;
    }
  }
  if (u.castFire && u.castT <= 0) {
    u.castFire = false;
    u.castFlash = 0.3;
    if (t) {
      const move = u.gzMove;
      u.gzLast = move;
      if (move === 'storm') {
        const w = castTornado(world, u, t, d.storm);
        w.orbs = [];
        for (let i = 0; i < d.storm.orbs; i++) w.orbs.push({ i, t: 0.4 + (i / d.storm.orbs) * d.storm.beat, out: null });
      } else releaseMove(world, u, move, t);
      u.cdT = rand(d.cooldownMin, d.cooldownMax);
    }
  }
  if (!t && !u.castFire) world.marchStep(u, dt, speed * 0.85);
  if (u.moving) u.anim += dt * 7.3;
  u.pose = u.target || u.moving ? Math.min(1, u.pose + dt * 6) : Math.max(0, u.pose - dt * 5);
}

// ---------------------------------------------------------------- the orbs round his tornado
// where an orb is as it goes round
function orbAt(w, o) {
  const a = w.age * 3.4 + (o.i / w.spec.orbs) * TAU;
  const h = 0.16 + 0.6 * ((o.i * 0.41) % 1);
  const grown = clamp(w.age / 0.45);
  const r = (26 + 24 * h) * grown;
  return { x: w.x + Math.cos(a) * r, y: w.y + FEET - h * HIGH * w.spec.tall * 0.82 * grown + Math.sin(a) * r * 0.24, front: Math.sin(a) >= 0 };
}
// and where it is while it is off striking someone: out (q 0..1) and home again (1..2)
function dartAt(w, o) {
  const home = orbAt(w, o);
  const { u, q, x, y } = o.out;
  const tx = x === undefined ? u.x : x;
  const ty = y === undefined ? u.y - 3 : y;
  const k = q < 1 ? q * q : (2 - q) * (2 - q);
  return { x: lerp(home.x, tx, k), y: lerp(home.y, ty, k), front: true, from: home };
}

function stepOrbs(world, w, dt) {
  const m = w.spec;
  for (const o of w.orbs) {
    if (o.out) {
      o.out.q += dt / 0.17;
      if (o.out.x === undefined && o.out.q >= 1) {
        const v = o.out.u;
        o.out.x = v.x;
        o.out.y = v.y - 3;
        if (!v.dead && !v.buried) {
          const d = Math.hypot(v.x - w.x, v.y - w.y) || 1;
          if (!v.def.noKnock) {
            v.kx += ((v.x - w.x) / d) * m.shove;
            v.ky += ((v.y - w.y) / d) * m.shove * 0.7;
          }
          spray(world, v.x, v.y - 3, 6, 75, 0.5);
          world.hurt(v, m.strike * rand(0.9, 1.1), v.x, v.y, 'magic', w.owner);
        }
      }
      if (o.out.q >= 2) o.out = null;
      continue;
    }
    o.t -= dt;
    if (o.t > 0 || w.age < 0.35) continue;
    let best = null;
    let bd = m.reach;
    world.eachEnemyNear(w.side, w.x, w.y, m.reach + 20, (v) => {
      if (v.dead || v.buried || v.popT != null || v.lamped) return;
      // (spread them about: one already being struck counts as further off)
      const d = Math.hypot(v.x - w.x, v.y - w.y) + (w.orbs.some((p) => p.out && p.out.u === v) ? 26 : 0);
      if (d < bd) {
        bd = d;
        best = v;
      }
    });
    if (best) {
      o.out = { u: best, q: 0, x: undefined, y: undefined };
      o.t = m.beat;
    } else o.t = 0.15;
  }
}

export function stepGizardFx(world, dt) {
  const L = world.gzLamp;
  if (L) {
    L.t += dt;
    if (L.e !== null) erupt(world, L, dt);
  }
  for (const P of world.gzPops) {
    if (!P.born && !world.units.includes(P.unit)) {
      // (rubbed out before he got out: nothing more comes of it)
      P.unit.gzPop = null;
      P.done = true;
    } else erupt(world, P, dt);
  }
  if (world.gzPops.length) world.gzPops = world.gzPops.filter((P) => !P.done);
  for (const w of world.gnTwisters) if (w.orbs) stepOrbs(world, w, dt);
  stepMoves(world, dt);
}

// the orbs of one tornado: those behind it, then (front) those before it
export function drawStormOrbs(ctx, dpr, w, front) {
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = Math.min(1, clamp((w.spec.life - w.age) / 0.3));
  for (const o of w.orbs) {
    const p = o.out ? dartAt(w, o) : orbAt(w, o);
    if (p.front !== front) continue;
    if (o.out) {
      // a tail of light behind it
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(222, 168, 104, 0.75)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(lerp(p.x, p.from.x, 0.4), lerp(p.y, p.from.y, 0.4));
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    drawOrbBall(ctx, p.x, p.y, 4.8, w.age * 7 + o.i * 2);
  }
  ctx.restore();
}

// ---------------------------------------------------------------- the eruption, drawn
// the great tornado, behind him
export function drawEruptionBack(ctx, dpr, world, L) {
  if (!L || L.e === null || L.e < 0.7) return;
  const s = spot(world, L);
  const grown = smooth(clamp((L.e - 0.7) / 0.65));
  const gone = smooth(clamp((L.e - 2.3) / 0.7));
  if (gone >= 1) return;
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 1 - gone;
  ctx.translate(s.x, s.y + 1);
  ctx.scale(1 + gone * 0.7, 1 - gone * 0.3);
  drawFunnel(ctx, 0, 0, grown, L.e * 1.5, HIGH * 1.55, 1);
  ctx.restore();
}

// the lamp with its glow, the glints circling it and (while nothing is happening) smoke curling from the spout.
// (x, y): its foot. show: how much it is there. fired: going off. up: risen. tilt: shaking and tipped
function paintLamp(ctx, dpr, x, y, size, dir, t, show, fired, up, tilt, quiet) {
  ctx.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr);
  ctx.globalAlpha = show;
  ctx.scale(K * size * dir, K * size);
  const r = 56 + Math.sin(t * 2.1) * 4 + fired * 24;
  const glow = ctx.createRadialGradient(2, -26, 6, 2, -26, r);
  glow.addColorStop(0, `rgba(255, 214, 90, ${0.75 + 0.2 * fired})`);
  glow.addColorStop(0.55, 'rgba(176, 130, 255, 0.34)');
  glow.addColorStop(1, 'rgba(150, 100, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(2 - r, -26 - r, r * 2, r * 2);
  // glints circling it, passing behind and then in front
  const circle = (front) => {
    for (let i = 0; i < 4; i++) {
      const a = t * 0.9 + (i / 4) * TAU;
      if (Math.sin(a) >= 0 !== front) continue;
      glint(ctx, 3 + Math.cos(a) * 50, -23 + Math.sin(a) * 17, (front ? 6.4 : 4.4) * up, i % 2 ? '#c9a2ff' : '#ffe46b');
    }
  };
  circle(false);
  ctx.save();
  ctx.rotate(tilt);
  drawLampShape(ctx);
  ctx.restore();
  circle(true);
  if (!quiet) return;
  // a violet smoke curling up from the spout
  for (let i = 0; i < 7; i++) {
    const q = (t * 0.4 + i / 7) % 1;
    ctx.globalAlpha = show * up * 0.7 * Math.sin(q * Math.PI);
    ctx.fillStyle = '#b996ff';
    ctx.beginPath();
    ctx.arc(37 + Math.sin(q * 6.5) * 7, -36 - q * 34, 1.6 + q * 4.6, 0, TAU);
    ctx.fill();
  }
}

// one put down on the field, waiting: just off the ground, bobbing
export function drawRestingLamp(ctx, dpr, u, clock) {
  ctx.save();
  paintLamp(ctx, dpr, u.x - 1, u.y + FEET - 8 + Math.sin(clock * 1.8) * 1.6, 1, 1, clock, 1, 0, 1, 0, true);
  ctx.restore();
}

// the lamp, the sand pouring from its spout, orbs round the tornado, and the ring it leaves as it bursts
export function drawLampAndEruption(ctx, dpr, world, drawSwept, L) {
  if (!L) return;
  const e = L.e;
  const at = lampAt(L);
  const s = spot(world, L);
  const shake = e === null ? 0 : Math.sin(e * 38) * 0.15 * clamp(e / 0.5) * (1 - clamp((e - 1.9) / 0.4));
  const tip = e === null ? 0 : -0.5 * smooth(clamp((e - 0.45) / 0.3)) * (1 - smooth(clamp((e - 2.1) / 0.4)));
  const size = at.size * (e === null ? 1 : 1 - smooth(clamp((e - 2.55) / 0.35)));
  ctx.save();

  if (e !== null && e > 0.6 && e < 2.3) {
    // the spout's tip, tipped and all
    const c = Math.cos(tip + shake);
    const n = Math.sin(tip + shake);
    const x0 = at.x + L.dir * (39 * c + 31 * n) * K * size;
    const y0 = at.y + (39 * n - 31 * c) * K * size;
    const x1 = s.x;
    const y1 = s.y - 2;
    const mx = (x0 + x1) / 2;
    const my = Math.min(y0, y1) - 26;
    const reach = smooth(clamp((e - 0.6) / 0.25));
    const fade = 1 - clamp((e - 1.9) / 0.4);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // one ribbon, thin at the spout and wide where it meets the ground, its two edges snaking together
    const px = (t) => (1 - t) ** 2 * x0 + 2 * (1 - t) * t * mx + t * t * x1;
    const py = (t) => (1 - t) ** 2 * y0 + 2 * (1 - t) * t * my + t * t * y1;
    for (const [rgb, wide, a] of [['190, 126, 78', 1, 0.75], ['240, 194, 134', 0.55, 0.95]]) {
      const sides = [[], []];
      for (let i = 0; i <= 20; i++) {
        const q = (i / 20) * reach;
        const dx = 2 * (1 - q) * (mx - x0) + 2 * q * (x1 - mx);
        const dy = 2 * (1 - q) * (my - y0) + 2 * q * (y1 - my);
        const d = Math.hypot(dx, dy) || 1;
        const off = Math.sin(e * 14 - q * 13) * 2.4 * q;
        const half = ((2.4 + q * 12) * wide) / 2;
        for (const [k, side] of [[0, 1], [1, -1]]) sides[k].push([px(q) - (dy / d) * (off + half * side), py(q) + (dx / d) * (off + half * side)]);
      }
      ctx.beginPath();
      [...sides[0], ...sides[1].reverse()].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = `rgba(${rgb}, ${a * fade})`;
      ctx.fill();
    }
  }

  // whatever it has swept up, inside it
  if (e !== null && drawSwept && L === world.gzLamp) for (const it of sweptNow(world)) drawSwept(it);

  if (e !== null && e > 0.9) {
    const grown = smooth(clamp((e - 0.9) / 0.6));
    const out = clamp((e - 2.35) / 0.6);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // streaks of sand going round in front of him, so that he is inside it
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const h = (i / 5 + e * 0.35) % 1;
      const rx = (10 + 30 * h) * (1 + out);
      const from = (e * 7 + i * 1.7) % TAU;
      ctx.strokeStyle = `rgba(253, 226, 182, ${0.85 * grown * (1 - out) * Math.sin(h * Math.PI)})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(s.x, s.y - 4 - h * 76, rx, rx * 0.22, 0, from, from + 2.2);
      ctx.stroke();
    }
    // orbs winding up round it, flung wide as it bursts
    if (out < 1) {
      ctx.globalAlpha = grown * (1 - out);
      for (let i = 0; i < 8; i++) {
        const h = (i / 8 + e * 0.3) % 1;
        const a = e * 5.5 + (i / 8) * TAU;
        const r = 14 + 34 * h + out * 80;
        drawOrbBall(ctx, s.x + Math.cos(a) * r, s.y - 8 - h * 108 * grown + Math.sin(a) * r * 0.24, 4.4, e * 8 + i * 2);
      }
      ctx.globalAlpha = 1;
    }
    // the ring across the ground
    const ring = clamp((e - 2.45) / 0.6);
    if (ring > 0 && ring < 1) {
      const r = 14 + 78 * (1 - (1 - ring) ** 2);
      for (const [rgb, wide] of [['190, 126, 78', 7], ['253, 226, 182', 3]]) {
        ctx.strokeStyle = `rgba(${rgb}, ${1 - ring})`;
        ctx.lineWidth = wide * (1 - ring * 0.6);
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, r, r * 0.36, 0, 0, TAU);
        ctx.stroke();
      }
    }
  }

  if (!L.gone && L.t >= 0.3 && size > 0.02) {
    const fired = e === null ? 0 : clamp(e / 0.7);
    paintLamp(ctx, dpr, at.x, at.y, size, L.dir, L.t, clamp((L.t - 0.3) / 0.3), fired, at.up, tip + shake, e === null);
  }
  ctx.restore();
}
