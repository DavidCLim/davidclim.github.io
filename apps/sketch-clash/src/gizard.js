// The Gobling Gizard, half genie and half wizard, and the lamp he comes out of. The lamp is what is inside the safe
// (safe.js, keysafe.js). It hangs there until somebody hits it; then it spits out a tornado of sand, and out of that comes
// the Gizard. The safe goes a while after the lamp is out of it, and the lamp goes once he is out.
// He fights with a sand tornado like the Genie's, bigger, with orbs going round it that dart out and strike.
import { TAU, K, FEET } from './config.js?v=645';
import { OUT } from './sprites.js?v=645';
import { drawGenieLamp, GENIE_SPOUT } from './art_eggs.js?v=645';
import { drawFunnel, castTornado, dust, spray, HIGH, SAND } from './genie.js?v=645';
import { pickMove, releaseMove, stepMoves, maybeMelt } from './gizard_moves.js?v=645';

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

// one of his orbs: a simple soft ball of sand with one pale curl going round it. spin turns it
export function drawOrbBall(g, x, y, r, spin = 0) {
  const ball = (cx, cy, rad, stops) => {
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
    for (const [at, rgb, a] of stops) gr.addColorStop(at, `rgba(${rgb}, ${a})`);
    g.fillStyle = gr;
    g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  };
  ball(x, y, r * 1.8, [[0, SAND.body, 0.45], [1, SAND.body, 0]]);
  ball(x, y, r * 1.2, [[0, SAND.body, 1], [0.66, SAND.body, 1], [0.85, SAND.shade, 0.8], [1, SAND.shade, 0]]);
  ball(x - r * 0.3, y - r * 0.32, r * 0.85, [[0, SAND.pale, 1], [1, SAND.light, 0]]);
  g.lineCap = 'round';
  g.strokeStyle = `rgba(${SAND.pale}, 0.85)`;
  g.lineWidth = r * 0.22;
  g.beginPath();
  g.ellipse(x, y, r * 0.66, r * 0.46, -0.4, spin, spin + 2.4);
  g.stroke();
}

// ---------------------------------------------------------------- the lamp
// the Genie's lamp, half as big again as his and dressed up for a greater one: a violet band round the belly, set with
// gems, a tornado engraved above it, a jewel for a knob, a collar on the spout and a curl on the handle (LAMP: its size
// in the art this is drawn in). Origin: the middle of its foot; the spout is in front
const LAMP = 1.7;
const spout = () => [GENIE_SPOUT[0] * LAMP, GENIE_SPOUT[1] * LAMP]; // (asked when needed: art_eggs.js may still be loading)
const gem = (g, x, y, r, fill) => {
  shape(g, fill, 0.8, () => {
    g.moveTo(x, y - r * 1.25);
    g.lineTo(x + r, y);
    g.lineTo(x, y + r * 1.25);
    g.lineTo(x - r, y);
    g.closePath();
  });
  g.fillStyle = 'rgba(255, 255, 255, 0.9)';
  g.beginPath();
  g.arc(x - r * 0.28, y - r * 0.4, r * 0.24, 0, TAU);
  g.fill();
};
function drawLampShape(g) {
  g.save();
  g.scale(LAMP, LAMP);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  // the curl rising off the handle (behind it)
  for (const [col, wide] of [[OUT, 3.6], [GOLD, 2]]) {
    g.strokeStyle = col;
    g.lineWidth = wide;
    g.beginPath();
    g.moveTo(-15.6, -9.6);
    g.bezierCurveTo(-20.5, -13, -19.5, -18, -15.6, -17);
    g.bezierCurveTo(-13.4, -16.2, -14.6, -13.2, -16.6, -14.4);
    g.stroke();
  }
  drawGenieLamp(g, 0.7);
  // the band
  shape(g, '#5b34a8', 0.9, () => {
    g.moveTo(-11.2, -7);
    g.quadraticCurveTo(-1, -4.4, 12.6, -8.2);
    g.lineTo(11.4, -4.9);
    g.quadraticCurveTo(0, -2.3, -9.8, -4.7);
    g.closePath();
  });
  for (const [x, y] of [[-7.4, -5.3], [8.2, -5.7]]) gem(g, x, y, 1, '#4fd8ff');
  gem(g, 0.4, -5, 2.5, '#ff5fae');
  // a little tornado engraved on the bowl
  g.strokeStyle = '#b8740c';
  g.lineWidth = 0.9;
  g.beginPath();
  for (const [x, y, w] of [[5.6, -10.6, 5.4], [6.2, -9.2, 3.6], [6.6, -8, 1.8]]) {
    g.moveTo(x - w / 2, y);
    g.quadraticCurveTo(x, y + 0.8, x + w / 2, y - 0.2);
  }
  g.stroke();
  // the jewel on the lid
  gem(g, 0, -18.2, 2.3, '#ff5fae');
  // the collar on the spout
  for (const [col, wide] of [[OUT, 3.8], ['#ffe27a', 2.2]]) {
    g.strokeStyle = col;
    g.lineWidth = wide;
    g.beginPath();
    g.moveTo(17.9, -14.6);
    g.lineTo(22.5, -12.7);
    g.stroke();
  }
  g.restore();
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
  const bob = Math.sin(L.t * 1.8) * 1.6 * up * (1 - down) * (L.e === null ? 1 : 0);
  return {
    x: lerp(L.x - 3, L.x - 1, up),
    y: lerp(lerp(L.by - 7, L.by - 40, up), L.by - 1, down) + bob, // (and down onto the ground, as the Genie's stands)
    size: lerp(0.5, 1, up),
    up,
  };
}
// where the tornado stands and he comes down
const spot = (world, L) => ({ x: Math.max(14, Math.min(world.w - 14, L.x + L.dir * 46)), y: L.by });
// how the lamp is held as it goes off, and where the mouth of its spout has got to
function pose(L) {
  const e = L.e;
  const at = lampAt(L);
  const shake = e === null ? 0 : Math.sin(e * 38) * 0.15 * clamp(e / 0.5) * (1 - clamp((e - 1.9) / 0.4));
  const tip = e === null ? 0 : -0.5 * smooth(clamp((e - 0.45) / 0.3)) * (1 - smooth(clamp((e - 2.1) / 0.4)));
  const size = at.size * (e === null ? 1 : 1 - smooth(clamp((e - 2.55) / 0.35)));
  const c = Math.cos(tip + shake);
  const n = Math.sin(tip + shake);
  const [sx, sy] = spout();
  return { at, shake, tip, size, x: at.x + L.dir * (sx * c - sy * n) * K * size, y: at.y + (sx * n + sy * c) * K * size };
}
// the great tornado on its way out of the spout: a thin jet of it first, then swelling, its top curving over to above
// where he will come down. It never leaves the lamp. at(q): the middle of it at height q
const tall = () => HIGH * 1.55; // (asked when needed, like spout)
function twister(world, L) {
  const m = pose(L);
  const grown = smooth(clamp((L.e - 0.55) / 0.95));
  const wide = lerp(0.45, 1, smooth(clamp((L.e - 0.9) / 0.7)));
  const over = spot(world, L).x - m.x;
  const bend = (q) => over * (1 - (1 - Math.min(1, q)) ** 2) * grown;
  return { x: m.x, y: m.y, grown, wide, bend, at: (q) => ({ x: m.x + bend(q), y: m.y - q * tall() * grown }) };
}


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
  return Math.abs(x - at.x) <= 13 && y >= at.y - 14 && y <= L.by + 2;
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
    const tw = twister(world, L);
    if (L.e < 1.1) spray(world, tw.x, tw.y, 3, 70, 0.9);
    else if (L.e < 2.4) {
      const p = tw.at(rand(0.2, 1));
      spray(world, p.x + rand(-16, 16), p.y, 2, 90, 0.25);
    }
  }
  if (at(0.6)) {
    const tw = twister(world, L);
    spray(world, tw.x, tw.y, 16, 110, 1);
    if (world.sfx) {
      world.sfx('whoosh', tw.x);
      world.sfx('slam', tw.x);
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
    // (he shows first on top of the tornado, and comes down from it to where he stands as it bursts)
    L.kid = u;
    u.facing = -L.dir;
    if (world.onGizard && !u.conjured) world.onGizard(); // (he is yours now: see the Secrets tab; not one the admin panel made)
  }
  // riding its head, wherever that has got to (but never off the top of the field)
  if (L.kid && L.e < 2.3) {
    const tw = twister(world, L);
    const top = tw.at(1);
    const t = L.e * 1.5;
    const sway = (Math.sin(t * 2.9 + 5.4) * 5.2 + Math.sin(t * 1.6 + 10) * 1.8) * 1.55 * tw.grown;
    L.kid.gzOut = [top.x + sway - s.x, Math.min(s.y - top.y, s.y - 34)];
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
    spray(world, s.x, s.y - 18, 22, 160, 0.3);
    spray(world, s.x, s.y - 60, 12, 130, 0.3);
    if (world.sfx) world.sfx('smash', s.x);
  }
  if (at(2.9) && !L.gone) {
    L.gone = true;
    puffs(world, lamp.x, lamp.y - 6, 10);
    spray(world, lamp.x, lamp.y - 6, 16, 80, 0.8);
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
  let dir = 1; // (the way it lies: it only turns about at the edge of the field)
  if (u.x + 46 > world.w - 30) dir = -1;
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
  if (u.melt || maybeMelt(world, u, dt)) return; // (gizard_moves.js)
  const t = world.acquire(u, dt);
  const speed = d.speed * u.speedMul;
  u.cdT -= dt;
  u.pitCd = (u.pitCd || 0) - dt;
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
  const r = (26 + 24 * h) * grown * (w.spec.wide || 1) * 0.85;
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
  if (!L || L.e === null || L.e < 0.55) return;
  const tw = twister(world, L);
  const gone = smooth(clamp((L.e - 2.3) / 0.7));
  if (gone >= 1) return;
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 1 - gone;
  ctx.translate(tw.x, tw.y);
  ctx.scale(1 + gone * 0.7, 1 - gone * 0.3);
  drawFunnel(ctx, 0, 0, tw.grown, L.e * 1.5, tall(), 1, tw);
  ctx.restore();
}

// the lamp with its glow, the glints circling it and (while nothing is happening) smoke curling from the spout.
// (x, y): its foot. show: how much it is there. fired: going off. up: risen. tilt: shaking and tipped
function paintLamp(ctx, dpr, x, y, size, dir, t, show, fired, up, tilt, quiet, plain = false) { // (plain: no glow or glints)
  ctx.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr);
  ctx.globalAlpha = show;
  ctx.scale(K * size * dir, K * size);
  const r = 40 + Math.sin(t * 2.1) * 3 + fired * 30;
  const glow = ctx.createRadialGradient(2, -16, 4, 2, -16, r);
  glow.addColorStop(0, `rgba(255, 214, 90, ${0.5 + 0.4 * fired})`);
  glow.addColorStop(0.55, `rgba(255, 196, 80, ${0.18 + 0.2 * fired})`);
  glow.addColorStop(1, 'rgba(255, 190, 70, 0)');
  ctx.fillStyle = glow;
  if (!plain) ctx.fillRect(2 - r, -16 - r, r * 2, r * 2);
  // glints circling it, passing behind and then in front
  const circle = (front) => {
    if (plain) return;
    for (let i = 0; i < 4; i++) {
      const a = t * 0.9 + (i / 4) * TAU;
      if (Math.sin(a) >= 0 !== front) continue;
      glint(ctx, 2 + Math.cos(a) * 46, -16 + Math.sin(a) * 14, (front ? 5.4 : 3.8) * up, i % 2 ? '#fff3c0' : '#ffd23f');
    }
  };
  circle(false);
  ctx.save();
  ctx.rotate(tilt);
  drawLampShape(ctx);
  ctx.restore();
  circle(true);
  if (!quiet) return;
  // a wisp of pink smoke curling up from the spout, as from the Genie's
  for (let i = 0; i < 7; i++) {
    const q = (t * 0.4 + i / 7) % 1;
    ctx.globalAlpha = show * up * 0.7 * Math.sin(q * Math.PI);
    ctx.fillStyle = '#f4aad0';
    ctx.beginPath();
    ctx.arc(spout()[0] + 4 + Math.sin(q * 6.5) * 6, spout()[1] - 4 - q * 30, 1.4 + q * 3.6, 0, TAU);
    ctx.fill();
  }
}

// one put down on the field, waiting: standing on the ground, and like the Genie's giving a little rattle every few seconds
export function drawRestingLamp(ctx, dpr, u, clock) {
  const beat = (clock % 3.4) / 3.4;
  const rattle = beat < 0.16 ? Math.sin((beat / 0.16) * Math.PI * 4) * Math.sin((beat / 0.16) * Math.PI) : 0;
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = 'rgba(40, 42, 54, 0.22)';
  ctx.beginPath();
  ctx.ellipse(u.x, u.y + FEET + 1, 28 * K, 6 * K, 0, 0, TAU);
  ctx.fill();
  paintLamp(ctx, dpr, u.x - 1, u.y + FEET, 1, 1, clock, 1, 0, 1, rattle * 0.14, true, true);
  const twinkle = (clock % 2.4) / 0.5;
  if (twinkle < 1) {
    ctx.setTransform(dpr, 0, 0, dpr, (u.x - 1) * dpr, (u.y + FEET) * dpr);
    ctx.scale(K, K);
    glint(ctx, 0.7 * LAMP, -5.6 * LAMP, 7 * Math.sin(twinkle * Math.PI), '#fff6d8');
  }
  ctx.restore();
}

// the lamp, the sand pouring from its spout, orbs round the tornado, and the ring it leaves as it bursts
export function drawLampAndEruption(ctx, dpr, world, drawSwept, L) {
  if (!L) return;
  const e = L.e;
  const { at, shake, tip, size } = pose(L);
  const s = spot(world, L);
  ctx.save();

  // whatever it has swept up, inside it
  if (e !== null && drawSwept && L === world.gzLamp) for (const it of sweptNow(world)) drawSwept(it);

  if (e !== null && e > 0.9) {
    const grown = smooth(clamp((e - 0.9) / 0.6));
    const out = clamp((e - 2.35) / 0.6);
    const tw = twister(world, L);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // streaks of sand going round in front of him, so that he is inside it
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const h = (i / 5 + e * 0.35) % 1;
      const rx = (4 + 34 * h) * (1 + out) * tw.wide;
      const mid = tw.at(h * 0.62);
      const from = (e * 7 + i * 1.7) % TAU;
      ctx.strokeStyle = `rgba(253, 226, 182, ${0.85 * grown * (1 - out) * Math.sin(h * Math.PI)})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(mid.x, mid.y, rx, rx * 0.22, 0, from, from + 2.2);
      ctx.stroke();
    }
    // orbs winding up round it, flung wide as it bursts
    if (out < 1) {
      ctx.globalAlpha = grown * (1 - out);
      for (let i = 0; i < 8; i++) {
        const h = (i / 8 + e * 0.3) % 1;
        const a = e * 5.5 + (i / 8) * TAU;
        const r = (5 + 44 * h) * tw.wide + out * 80;
        const mid = tw.at(h * 0.86);
        drawOrbBall(ctx, mid.x + Math.cos(a) * r, mid.y + Math.sin(a) * r * 0.24, 4.4, e * 8 + i * 2);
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
