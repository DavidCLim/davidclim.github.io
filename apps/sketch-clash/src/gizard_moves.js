// The Gobling Gizard's other sand powers (his tornado and its orbs are in gizard.js):
//   quicksand: a vast pool of it, the Genie's kind many times over, under the thickest of them
//   the hand:  a great hand of sand comes up out of the ground, takes hold of someone, lifts them high and throws them
//              down. Whoever is too heavy to lift gets it brought down on top of them instead
//   the swat:  the same hand, huge, rears up and comes down flat on a whole group
//   the throw: it takes someone and hurls them into the thickest of the others
// All of it is made as the Genie's sand is: soft, with no hard edges, and a few grains about it
import { TAU, FEET } from './config.js?v=673';
import { WALL, WATER } from './terrain.js?v=673';
import { airLift } from './lift.js?v=673';
import { dust, spray, crowd, castPit, cloud, paintPit, SAND, TONES } from './genie.js?v=673';
import { interrupt, tooHeavy } from './bubble.js?v=673';
import { shape } from './gizard.js?v=673';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v) => v * v * (3 - 2 * v);
const lerp = (a, b, q) => a + (b - a) * q;
const frac = (v) => v - Math.floor(v);
const hash = (n) => frac(Math.sin(n * 12.9898 + 4.137) * 43758.5453);

// the hand, in seconds: up out of the ground, spread wide, snapped shut, up with them, reared back, down, and gone
const RISE = 0.34;
const SNAP = 0.44;
const SHUT = 0.56;
const WIND = 1.0;
const SLAM = 1.17;
const DOWN = 1.34;
const GONE = 2;
// the swat: up, reared back, smashed down flat, left lying, gone
const REAR = 0.8;
const SMASH = 0.96;
const LIE = 1.3;
const CRUMBLE = 1.75;
const SIZE = 1.6; // (the hand is this size whatever it is doing: grabbing, swatting or throwing)
// the throw: as the grab until it has reared back, then away they go, this long in the air
const FLY = 0.55;
const TOSSED = 1.9; // (when the hand that threw them has gone)

export function resetGizardFx(world) {
  world.gzHands = [];
  world.gzBits = []; // (pieces of the swept-up tower)
  world.gzPops = []; // (lamps put down on the field and now going off)
}

// which he will do next: quicksand whenever it is ready, and otherwise his tornado, the swat, the grab and the throw
// by turns
const TURNS = ['storm', 'smack', 'hand', 'fling'];
export function pickMove(world, u, dist) {
  if (u.pitCd <= 0 && dist <= u.def.pool.range && !world.gnPits.some((p) => p.owner === u)) return 'sand';
  const storm = dist >= 55 && !world.gnTwisters.some((w) => w.owner === u && w.orbs);
  let i = u.gzTurn || 0;
  if (TURNS[i % TURNS.length] === 'storm' && !storm) i++;
  u.gzTurn = (i + 1) % TURNS.length;
  return TURNS[i % TURNS.length];
}

// can the hand get hold of them at all (one in quicksand can be plucked out of it)
const reachable = (o) => !o.dead && !o.buried && !o.lamped && !o.swept && o.popT == null && !o.soapShield && !o.bubble && !o.vined && !o.sipped && !o.latched && !(o.perch && o.perch.state !== 'walk');

// who it takes: the biggest of those in reach
function victim(world, u, t, reach, light) {
  let best = null;
  let most = 0;
  for (const o of world.units) {
    if (o.side === u.side || o.cloaked || !reachable(o) || (light && tooHeavy(o)) || Math.hypot(o.x - u.x, o.y - u.y) > reach) continue;
    const worth = o.hp + (world.gzHands.some((h) => h.o === o) ? -1e6 : 0);
    if (!best || worth > most) {
      most = worth;
      best = o;
    }
  }
  return best || (reachable(t) && !(light && tooHeavy(t)) ? t : null);
}

// ---------------------------------------------------------------- those in the air
// The hands reach up for one on a jetpack and take him out of the sky; the swat and the fist knock him down into the floor
const ground = (o) => { // (no more flying for a while)
  o.flyT = 0;
  o.air = false;
  if (o.def.fly) o.flyCd = o.def.fly.rest + 1;
  if (o.def.airborne) o.airT = 5;
};
// who is up there where the blow is coming down
function caughtUnder(world, h, r) {
  return world.units.filter((o) => o.side !== h.side && !o.dead && !o.buried && !o.swept && airLift(o) > 0 && Math.hypot(o.x - h.x, o.y - h.y) <= r + o.def.radius * 0.5).map((o) => ({ o, from: o.alt }));
}
// carried down under it (q: how far down it has come)
function press(list, q) {
  for (const { o, from } of list) {
    if (o.dead) continue;
    ground(o);
    o.alt = from * (1 - q);
    o.kx = o.ky = 0;
  }
}
// and into the floor: flat on their backs seeing stars (the great ones are only brought to ground)
function floorThem(world, list) {
  for (const { o } of list) {
    o.alt = 0;
    if (o.dead) continue;
    dust(world, o.x, o.y, 14, 18);
    spray(world, o.x, o.y + FEET - 3, 12, 120);
    if (!o.def.noKnock && world.trip(o, 0, 0)) {
      o.slipAge = 0.55; // (no somersault: they are down already)
      o.slip = 1.75;
    }
  }
}

export function releaseMove(world, u, move, t) {
  if (move === 'sand') {
    const m = u.def.pool;
    castPit(world, u, crowd(world, u.side, u, m.radius, m.range) || { x: t.x, y: t.y }, m);
    u.pitCd = rand(m.cooldown[0], m.cooldown[1]);
    return;
  }
  const o = move === 'smack' ? null : victim(world, u, t, u.def.range, move === 'fling');
  // (with nobody light enough to throw, he swats instead)
  if (move === 'smack' || (move === 'fling' && !o)) {
    const m = u.def.moves.smack;
    const after = airLift(t) > 0 ? t : null; // (one in the air is swatted for himself)
    const at = after ? { x: t.x, y: t.y } : crowd(world, u.side, u, m.radius, u.def.range) || { x: t.x, y: t.y };
    const dir = at.x >= u.x ? 1 : -1;
    world.gzHands.push({ kind: 'smack', o: null, after, x: at.x, y: at.y, age: 0, dir, size: SIZE, held: false, side: u.side, owner: u, spec: m });
    u.gzLast = 'smack';
    dust(world, at.x - dir * 52, at.y, 10, 18);
    if (world.sfx) world.sfx('whoosh', at.x);
    return;
  }
  if (!o) return;
  const m = move === 'fling' ? { ...u.def.moves.fling, height: u.def.moves.hand.height } : u.def.moves.hand;
  const dir = o.x >= u.x ? 1 : -1;
  world.gzHands.push({
    kind: move,
    o,
    x: o.x,
    y: o.y,
    lift: 0,
    age: 0,
    dir, // (which way it throws them: away from him)
    heavy: move !== 'fling' && tooHeavy(o),
    size: SIZE,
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

// the hand coming up under them: until it has them it goes where they go, then it shuts on them
function grab(world, h, was) {
  const o = h.o;
  const age = h.age;
  if (age < RISE && reachable(o)) {
    h.air = airLift(o); // (the arm stretches up as high as he is)
    if (!h.heavy) h.lift = h.air;
    h.x = o.x;
    h.y = o.y;
  }
  if (was < RISE && age >= RISE && !h.heavy && reachable(o) && Math.hypot(o.x - h.x, o.y - h.y) < 24) {
    if (h.air > 0) ground(o);
    interrupt(o);
    o.mired = null;
    o.sunk = 0;
    o.swept = h;
    h.held = true;
    h.x = h.fromX = o.x;
    h.y = o.y;
    h.toX = Math.max(10, Math.min(world.w - 10, o.x + h.dir * (h.spec.toss || 0)));
    spray(world, o.x, o.y + FEET - 3, 8, 70);
  }
}

// everyone near (x, y) is hurt and knocked away from it. spare: the one who is dealt with on their own
function crush(world, h, x, y, spare, knockOnly) {
  const m = h.spec;
  world.eachEnemyNear(h.side, x, y, m.radius + 16, (p) => {
    if (p === spare || p.dead || p.buried || p.swept || p.popT != null) return;
    const dx = p.x - x;
    const dy = p.y - y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > m.radius + (p.def.radius || 0) * 0.5) return;
    if (!p.def.noKnock) {
      p.kx += (dx / d) * m.knock;
      p.ky += (dy / d) * m.knock * 0.7;
    }
    if (knockOnly) return;
    p.dazed = Math.max(p.dazed || 0, m.dizzy);
    world.hurt(p, (tooHeavy(p) && m.heavy ? m.heavy : m.damage) * rand(0.9, 1.1), p.x, p.y, 'magic', h.owner);
  });
}
function impact(world, x, y) {
  dust(world, x, y, 26, 36);
  spray(world, x, y + FEET - 4, 24, 170, 0.2);
  if (world.sfx) {
    world.sfx('smash', x);
    world.sfx('slam', x);
  }
}

function stepSmack(world, h, dt) {
  const was = h.age;
  h.age += dt;
  if (was < 0.08 && h.age >= 0.08) spray(world, h.x - h.dir * 52, h.y + FEET - 3, 14, 120);
  if (h.after && h.age < REAR && !h.after.dead && !h.after.buried) {
    h.x = h.after.x;
    h.y = h.after.y;
  }
  if (h.age >= REAR && !h.under) h.under = caughtUnder(world, h, h.spec.radius);
  if (h.age >= REAR && h.age < SMASH) press(h.under, clamp((h.age - REAR) / (SMASH - REAR)) ** 2.2);
  if (was < SMASH && h.age >= SMASH) {
    crush(world, h, h.x, h.y, null, false);
    impact(world, h.x, h.y);
    floorThem(world, h.under || []);
  }
  return h.age < CRUMBLE;
}

// the thickest of the others, far enough off to be worth throwing someone at
function mark(world, h) {
  const r = h.spec.radius;
  let best = null;
  let most = 0;
  for (const p of world.units) {
    if (p.side === h.side || p.cloaked || p === h.o || p.dead || p.buried || p.swept) continue;
    const far = Math.hypot(p.x - h.x, p.y - h.y);
    if (far < 34 || far > 210) continue;
    let n = 1;
    world.eachEnemyNear(h.side, p.x, p.y, r, (q) => {
      if (q !== h.o && !q.dead && !q.buried && Math.hypot(q.x - p.x, q.y - p.y) <= r) n++;
    });
    if (n > most) {
      most = n;
      best = p;
    }
  }
  return best ? { x: best.x, y: best.y } : { x: Math.max(10, Math.min(world.w - 10, h.x + h.dir * 100)), y: h.y };
}

function stepFling(world, h, dt) {
  const m = h.spec;
  const o = h.o;
  const was = h.age;
  h.age += dt;
  const age = h.age;
  if (was < 0.08 && age >= 0.08) spray(world, h.x, h.y + FEET - 3, 12, 110);
  if (!h.away) grab(world, h, was);
  if (h.held && (o.dead || o.buried || o.swept !== h)) letGo(h);
  if (age >= SHUT && age < SLAM) h.lift = (h.air || 0) + (m.height - (h.air || 0)) * smooth(clamp((age - SHUT) / (WIND - SHUT))) + 10 * smooth(clamp((age - WIND) / (SLAM - WIND)));
  if (was < SLAM && age >= SLAM && h.held) {
    // away they go
    const at = mark(world, h);
    h.away = { x: h.x + h.dir * 12, y: h.y, lift: h.lift, tx: at.x, ty: at.y };
    spray(world, h.x, h.y - h.lift, 12, 110, 0.5);
    if (world.sfx) world.sfx('whoosh', h.x);
  }
  if (h.held) {
    const a = h.away;
    const q = a ? clamp((age - SLAM) / FLY) : 0;
    o.x = a ? lerp(a.x, a.tx, q) : h.x - h.dir * 7 * clamp((age - WIND) / (SLAM - WIND));
    o.y = a ? lerp(a.y, a.ty, q) : h.y;
    o.lift = a ? a.lift * (1 - q) + Math.sin(q * Math.PI) * 34 : h.lift;
    o.roll = a ? h.dir * (q * TAU * 2 - 0.3) : Math.sin(age * 9) * 0.12 * clamp((age - SHUT) / 0.3) * clamp((WIND - age) / 0.1);
    o.kx = o.ky = 0;
    o.moving = false;
    o.dazed = Math.max(o.dazed || 0, 0.1);
    if (a && q >= 1) {
      // and into them
      letGo(h);
      h.hit = { x: o.x, y: o.y, at: age };
      o.dazed = Math.max(o.dazed || 0, m.dizzy);
      world.hurt(o, m.land * rand(0.9, 1.1), o.x, o.y, 'magic', h.owner);
      crush(world, h, h.hit.x, h.hit.y, o, false);
      impact(world, h.hit.x, h.hit.y);
    }
  }
  if (was < SHUT && age >= SHUT) {
    spray(world, h.x, h.y + 2 - h.lift, 10, 75);
    if (world.sfx) world.sfx('slam', h.x);
  }
  return age < TOSSED || (h.held && !!h.away) || (!!h.hit && age - h.hit.at < 0.45);
}

function stepHand(world, h, dt) {
  const m = h.spec;
  const o = h.o;
  const was = h.age;
  h.age += dt;
  const age = h.age;
  if (was < 0.08 && age >= 0.08) spray(world, h.x, h.y + FEET - 3, 12, 110);
  grab(world, h, was);
  // (dead, or something else has taken them)
  if (h.held && (o.dead || o.buried || o.swept !== h)) letGo(h);
  // (one too big to take, up in the air: the fist brings him down with it)
  if (h.heavy && age >= SLAM && !h.under) h.under = airLift(o) > 0 ? [{ o, from: o.alt }] : [];
  if (h.under && age < DOWN) press(h.under, clamp((age - SLAM) / (DOWN - SLAM)) ** 2);
  if (h.heavy) {
    if (age < SLAM && !o.dead) {
      h.x = o.x;
      h.y = o.y;
    }
  } else if (age >= SHUT && age < WIND) h.lift = lerp(h.air || 0, m.height, smooth(clamp((age - SHUT) / (WIND - SHUT))));
  else if (age >= WIND && age < SLAM) h.lift = m.height + 10 * smooth((age - WIND) / (SLAM - WIND));
  else if (age >= SLAM && age < DOWN) {
    const q = (age - SLAM) / (DOWN - SLAM);
    h.lift = (m.height + 10) * (1 - q * q);
    if (h.held) h.x = lerp(h.fromX, h.toX, q);
  } else if (age >= DOWN) h.lift = 0;
  if (h.held) {
    const q = clamp((age - SLAM) / (DOWN - SLAM));
    o.x = h.x;
    o.y = h.y;
    o.lift = h.lift;
    o.roll = age < WIND ? Math.sin(age * 9) * 0.12 * clamp((age - SHUT) / 0.3) : age < SLAM ? -h.dir * 0.32 * smooth((age - WIND) / (SLAM - WIND)) : h.dir * lerp(-0.32, 1.5, q);
    o.kx = o.ky = 0;
    o.moving = false;
    o.dazed = Math.max(o.dazed || 0, 0.1); // (whatever they meant to do must wait)
  }
  if (was < SHUT && age >= SHUT) {
    spray(world, h.x, h.y + 2 - h.lift, 10, 75);
    if (world.sfx) world.sfx('slam', h.x);
  }
  if (was < DOWN && age >= DOWN) {
    slam(world, h);
    floorThem(world, h.under || []);
  }
  return age < GONE;
}

export function stepMoves(world, dt) {
  stepMelts(world, dt);
  if (world.gzHands.length) world.gzHands = world.gzHands.filter((h) => (h.kind === 'smack' ? stepSmack : h.kind === 'fling' ? stepFling : stepHand)(world, h, dt));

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
    if (h.kind === 'smack') {
      list.push({ gz: 'smack', it: h, sk: h.y + 1.5 });
      continue;
    }
    list.push({ gz: 'hand', it: h, sk: h.y - 0.6 });
    list.push({ gz: 'grip', it: h, sk: h.y + 0.8 });
  }
  for (const b of world.gzBits) list.push({ gz: 'bit', it: b, sk: b.y - FEET });
}

// The hand is drawn afresh each frame, so that its fingers really close
const tone = (rgb, a = 1) => `rgba(${rgb}, ${a})`;

// a real hand's bones: where each finger starts and which way each joint of it points and how long it is, held open and
// shut. Open it shows its palm, fingers up; shut, they come round from the side and across the front of whoever is in it
const FINGERS = [ // first finger to little finger
  { wide: 4.4, open: [-5.6, -3.6, -1.8, 6, -1.75, 4.6, -1.7, 3.8], shut: [6.6, -1, 0.05, 3.2, 3.08, 6.6, 3.17, 6] },
  { wide: 4.6, open: [-1.6, -4.8, -1.62, 6.6, -1.58, 5.2, -1.55, 4], shut: [7.6, 2.9, 0.05, 3.4, 3.1, 7, 3.18, 6.4] },
  { wide: 4.4, open: [2.5, -4.4, -1.42, 6.2, -1.37, 4.8, -1.33, 3.8], shut: [7.4, 6.8, 0.08, 3.2, 3.12, 6.6, 3.2, 6] },
  { wide: 3.8, open: [6.2, -2.8, -1.17, 4.8, -1.1, 3.6, -1.05, 3.2], shut: [6.2, 10.4, 0.1, 2.8, 3.12, 5.4, 3.24, 4.8] },
];
const THUMB = { wide: 5.4, open: [-6.4, 6.4, -2.66, 5.6, -2.2, 4.8], shut: [-6.8, 7.8, -1.92, 8, -0.5, 6] };

// its joints, shut this far (below 0: stretched wide, the fingers fanned further apart)
function joints(d, c, fan) {
  const shut = clamp(c);
  const wide = Math.max(0, -c);
  let x = lerp(d.open[0], d.shut[0], shut);
  let y = lerp(d.open[1], d.shut[1], shut);
  const pts = [[x, y]];
  for (let i = 2; i < d.open.length; i += 2) {
    const a = lerp(d.open[i], d.shut[i], shut) + fan * wide;
    const len = lerp(d.open[i + 1], d.shut[i + 1], shut) * (1 + wide * 0.3);
    x += Math.cos(a) * len;
    y += Math.sin(a) * len;
    pts.push([x, y]);
  }
  return pts;
}

// The hand and its arm are one piece of sand: every part is laid down as a plain silhouette and then the whole is
// coloured at once, so there is no edge or line anywhere inside it. These only lay the shapes down (more: how much
// fatter than it is, for the soft fringe round the outside)

// one finger, tapering a little to the tip
function finger(g, pts, wide, more) {
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    g.lineWidth = wide * (1 - (i / n) * 0.2) + more;
    g.beginPath();
    g.moveTo(...pts[i]);
    g.lineTo(...pts[i + 1]);
    g.stroke();
  }
}

// the palm and heel: narrow at the wrist, the fat of the thumb swelling out one side, broad across the knuckles
function palm(g, more) {
  g.beginPath();
  g.moveTo(-4.8, 14);
  g.bezierCurveTo(-5.4, 11, -10.8, 9.8, -9.6, 4.4);
  g.quadraticCurveTo(-8.8, -0.6, -7.6, -4);
  g.quadraticCurveTo(0, -8.4, 8, -3.2);
  g.quadraticCurveTo(9.8, 3.6, 6.8, 8.8);
  g.quadraticCurveTo(5, 11.4, 4.8, 14);
  g.closePath();
  g.fill();
  if (more) {
    g.lineWidth = more;
    g.stroke();
  }
}

// the hand about its palm. part: 'back' is what goes behind whoever is in it, 'front' the fingers that come round in
// front of them, 'all' both
function paintHand(g, curl, part, more) {
  // (they close one after another, the thumb last)
  const shut = (i) => (curl < 0 ? curl : clamp(curl * 1.3 - (i < 4 ? (3 - i) * 0.08 : 0.3)));
  const all = [...FINGERS.map((d, i) => ({ d, c: shut(i), fan: (i - 1.4) * 0.45 })), { d: THUMB, c: shut(4), fan: -1 }];
  if (part !== 'front') palm(g, more);
  for (const f of all) {
    if (part === 'all' || (f.c > 0.42) === (part === 'front')) finger(g, joints(f.d, f.c, f.fan), f.d.wide, more);
  }
}

// the arm it is on: up out of the ground, thick at the foot and narrowing to the wrist. However far over it leans, it
// still comes up out of the sand and arches across, never lies flat along it with a cut end
function arm(g, x0, y0, x1, y1, size, more) {
  const d = Math.hypot(x1 - x0, y1 - y0);
  if (d < 2) return;
  const foot = 8.2 * size + more * size;
  const top = 4.6 * size + (more * size) / 2;
  const over = 1 - clamp((y0 - y1) / d); // (0 straight up, 1 lying over)
  const cx = lerp((x0 + x1) / 2, x0, over * 0.6);
  const cy = (y0 + y1) / 2 - over * Math.min(22 * size, Math.abs(x1 - x0) * 0.5);
  const left = [];
  const right = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const s = 1 - t;
    const x = s * s * x0 + 2 * s * t * cx + t * t * x1;
    const y = s * s * y0 + 2 * s * t * cy + t * t * y1;
    const dx = s * (cx - x0) + t * (x1 - cx);
    const dy = s * (cy - y0) + t * (y1 - cy);
    const long = Math.hypot(dx, dy) || 1;
    const wide = s * s * foot + (1 - s * s) * top;
    left.push([x - (dy / long) * wide, y + (dx / long) * wide]);
    right.push([x + (dy / long) * wide, y - (dx / long) * wide]);
  }
  g.beginPath();
  g.moveTo(...left[0]);
  for (const p of left) g.lineTo(...p);
  for (let i = right.length - 1; i >= 0; i--) g.lineTo(...right[i]);
  g.closePath();
  g.fill();
  // and the pool drawn up into it: a broad foot flaring out of the sand, all of a piece with the arm
  const tall = 11 * size;
  const tx = x0 + (cx - x0) * clamp(tall / Math.max(1, y0 - cy));
  const ty = y0 - tall * clamp((y0 - cy) / tall);
  const skirt = 11 * size + more;
  g.beginPath();
  g.moveTo(x0 - skirt, y0 + 1);
  g.quadraticCurveTo(x0 - 7 * size, y0 - 1, tx - foot * 0.72, ty);
  g.lineTo(tx + foot * 0.72, ty);
  g.quadraticCurveTo(x0 + 7 * size, y0 - 1, x0 + skirt, y0 + 1);
  g.quadraticCurveTo(x0, y0 + 5.5 * size + more, x0 - skirt, y0 + 1);
  g.closePath();
  g.fill();
}

// All five round the one it holds: the four fingers come across their front from one side, one under the next and bowed
// to go round a round body, and the thumb comes up from the other side over their ends. Gives back one shape to lay down
// for each, so that each can be rounded off on its own. (shut: how far round they have got, 0 to 1)
const WRAP = [ // [how far down, how thick, where the tip ends]
  [-0.2, 3, -10.4], [3.4, 3.15, -11], [7, 3, -10], [10.4, 2.6, -8.4],
];
function grip(o, turn, face, shut, swell) {
  const s = Math.max(0.9, Math.min(1.5, (o.def.radius || 5.5) / 5.5)) * swell;
  const lay = (paint) => (c) => {
    c.save();
    c.translate(o.x, o.y - (o.lift || 0));
    c.rotate(turn);
    c.scale(s * face, s);
    paint(c);
    c.restore();
  };
  const all = [];
  WRAP.forEach(([y, wide, tip], i) => {
    const t = clamp(shut * 1.35 - i * 0.1); // (one after another)
    if (t <= 0) return;
    const pts = [];
    for (let n = 0; n <= 8; n++) {
      const q = (n / 8) * t;
      const p = 1 - q;
      pts.push([p * p * 11 + 2 * p * q * 0.5 + q * q * tip, p * p * (y - 1) + 2 * p * q * (y + 2.8) + q * q * (y - 1)]);
    }
    all.push(lay((c) => {
      finger(c, pts, wide, 0);
      c.beginPath(); // (the knuckle)
      c.arc(11, y - 1, wide * 0.66, 0, TAU);
      c.fill();
    }));
  });
  const up = clamp(shut * 1.35 - 0.35);
  if (up > 0) all.push(lay((c) => finger(c, [[-2, 17], [lerp(-2, -9.5, up), lerp(17, 13, up)], [lerp(-3, -10.6, up), lerp(17, 7.4, up)], [lerp(-3, -6, up), lerp(17, 3.8, up)]], 4.4, 0)));
  return all;
}

// the hollow and the pads of an open hand, so that its palm is not flat (laid in its own frame)
function contours(c, x, y, size, turn, face, open) {
  if (open <= 0) return;
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(size * face, size);
  cloud(c, 0.6, 2.4, 5.4, 5.2, SAND.deep, 0.6 * open); // (the hollow)
  cloud(c, -5.4, 6, 3.8, 4.6, SAND.pale, 0.8 * open); // (the ball of the thumb)
  cloud(c, 4.6, 8, 3, 4, SAND.light, 0.8 * open);
  cloud(c, 0, -3.4, 8, 2.6, SAND.pale, 0.65 * open); // (under the knuckles)
  for (const d of FINGERS) {
    const pts = joints(d, 0, 0);
    for (let i = 1; i < pts.length; i++) cloud(c, (pts[i - 1][0] + pts[i][0]) / 2 - 0.5, (pts[i - 1][1] + pts[i][1]) / 2, 1.9, 2.4, SAND.pale, 0.7 * open);
  }
  c.restore();
}

// the pool feeding it: grains sliding in across it from all round to the foot of the arm
function feed(g, x, floor, r, age, alpha) {
  if (alpha <= 0.01) return;
  for (let n = 0; n < 24; n++) {
    const q = frac(hash(n + 700) + age * (0.75 + hash(n + 701) * 0.5));
    const ang = hash(n + 702) * TAU + q * 1.6;
    const far = lerp(r, 6, q * q);
    const side = 1 + hash(n + 703) * 1.5;
    g.globalAlpha = alpha * Math.min(1, q * 4) * Math.min(1, (1 - q) * 6);
    g.fillStyle = TONES[n % TONES.length];
    g.fillRect(x + Math.cos(ang) * far - side / 2, floor + Math.sin(ang) * far * 0.36 - q ** 3 * 6 - side / 2, side, side);
  }
  g.globalAlpha = 1;
}
// and on up inside it to the hand: swells of paler and darker sand climbing the arm one after another
const rising = (x0, y0, x1, y1, size, age) => (c) => {
  for (let n = 0; n < 10; n++) {
    const q = frac(n / 10 + age * 0.8);
    cloud(c, lerp(x0, x1, q) + Math.sin(n * 2.4) * 4.5 * size, lerp(y0, y1, q), (5.5 - 2 * q) * size, 4.6 * size, n % 2 ? SAND.deep : SAND.pale, (n % 2 ? 0.2 : 0.5) * Math.sin(q * Math.PI));
  }
};

// lay the hand down with its palm at (x, y)
function hand(g, x, y, size, turn, face, curl, part, more) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(size * face, size);
  paintHand(g, curl, part, more);
  g.restore();
}

// the quicksand's make-up, as two tiles to fill shapes with: soft blotches of darker and paler sand thick with grains
// (for the body of it), and grains alone (for its ragged edge). Painted once; TILE pixels square, two to a field unit
const TILE = 96;
let tiles = null;
function sandTiles() {
  if (tiles) return tiles;
  tiles = [false, true].map((edge) => {
    const c = document.createElement('canvas');
    c.width = c.height = TILE;
    const g = c.getContext('2d');
    // (everything is painted again a tile's width off each side, so that it repeats without a join)
    const around = (x, y, paint) => {
      for (const dx of [-TILE, 0, TILE]) for (const dy of [-TILE, 0, TILE]) paint(x + dx, y + dy);
    };
    if (!edge) {
      for (let n = 0; n < 26; n++) {
        const r = 7 + hash(n + 400) * 11;
        around(hash(n + 401) * TILE, hash(n + 402) * TILE, (x, y) => cloud(g, x, y, r, r * 0.7, n % 2 ? SAND.pale : SAND.deep, n % 2 ? 0.6 : 0.3));
      }
    }
    g.globalAlpha = edge ? 1 : 0.55; // (the grain within is only faint)
    for (let n = 0; n < (edge ? 230 : 70); n++) {
      const side = 1.2 + hash(n + 500) ** 2 * 1.8;
      g.fillStyle = TONES[Math.floor(hash(n + 501) * TONES.length)];
      around(hash(n + 502) * TILE, hash(n + 503) * TILE, (x, y) => g.fillRect(x, y, side, side));
    }
    return c;
  });
  return tiles;
}
// one of those tiles as a fill, lying at (x, y)
const grit = (edge, x, y) => (c) => {
  const p = c.createPattern(sandTiles()[edge ? 1 : 0], 'repeat');
  p.setTransform(new DOMMatrix([0.5, 0, 0, 0.5, x, y]));
  return p;
};

// grains forever spilling off it and falling to the ground
function spill(g, x, y, floor, wide, age, alpha) {
  for (let n = 0; n < 10; n++) {
    const q = frac(hash(n + 600) + age * (0.7 + hash(n + 601) * 0.8));
    const r = 0.45 + hash(n + 602) * 0.75;
    g.globalAlpha = alpha * Math.min(1, q * 5) * (1 - q * q);
    g.fillStyle = TONES[n % TONES.length];
    g.fillRect(x + (hash(n + 603) - 0.5) * wide - r + Math.sin(q * 5 + n) * 1.5, lerp(y, floor, q * q) - r, r * 2, r * 2);
  }
  g.globalAlpha = 1;
}

// Lay shapes down on a spare canvas, colour everything that is there in one go, and put the result on the field (which
// also lets the whole of it fade as one). rect: the stretch of field it can cover. paint: lays the shapes down.
// colour: a fill for them. round: how far in from its edges to round it off (lit along one side, shaded along the other,
// both fading away inwards, so that it stands up solid with no line anywhere). flow: what else to lay on it
let spare = null;
let soft = null; // (a blurred copy of the shapes, made by shrinking them)
let rim = null;
let BLUR = 3;
function room(c, wide, high) {
  const canvas = c || document.createElement('canvas');
  if (canvas.width < wide || canvas.height < high) {
    canvas.width = Math.max(canvas.width, wide);
    canvas.height = Math.max(canvas.height, high);
  }
  return canvas;
}
function blurred(wide, high) {
  const w = Math.ceil(wide / BLUR);
  const h = Math.ceil(high / BLUR);
  soft = room(soft, w + 2, h + 2);
  const s = soft.getContext('2d');
  s.globalCompositeOperation = 'source-over';
  s.clearRect(0, 0, w + 2, h + 2);
  s.drawImage(spare, 0, 0, wide, high, 0, 0, wide / BLUR, high / BLUR);
  return s;
}
// what is left of the shapes when a blurred copy of them, moved a little over, is taken away: a soft rim down one side
function relief(c, wide, high, off) {
  BLUR = Math.max(2, Math.round(off * 1.3));
  blurred(wide, high);
  rim = room(rim, wide, high);
  const r = rim.getContext('2d');
  for (const [rgb, way, a] of [[SAND.pale, 1, 0.75], [SAND.deep, -1, 0.55]]) {
    r.globalCompositeOperation = 'source-over';
    r.clearRect(0, 0, wide, high);
    r.fillStyle = tone(rgb);
    r.fillRect(0, 0, wide, high);
    r.globalCompositeOperation = 'destination-out';
    for (let n = 0; n < 2; n++) r.drawImage(soft, 0, 0, wide / BLUR, high / BLUR, way * off, way * off, wide, high);
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    c.globalAlpha = a;
    c.drawImage(rim, 0, 0, wide, high, 0, 0, wide, high);
    c.restore();
  }
}
function oneSand(g, rect, alpha, paint, colour, over, round, flow) {
  if (alpha <= 0) return;
  const m = g.getTransform();
  // (sand is soft: it need not be painted as finely as the screen, which saves a lot of work)
  const fine = Math.min(1, 2 / m.a);
  const a = m.a * fine;
  const d = m.d * fine;
  const ox = Math.floor(rect.x * a + m.e * fine);
  const oy = Math.floor(rect.y * d + m.f * fine);
  const wide = Math.ceil(rect.w * a);
  const high = Math.ceil(rect.h * d);
  if (!spare) spare = document.createElement('canvas');
  if (spare.width < wide || spare.height < high) {
    spare.width = Math.max(spare.width, wide);
    spare.height = Math.max(spare.height, high);
  }
  const c = spare.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, wide + 2, high + 2);
  c.setTransform(a, 0, 0, d, m.e * fine - ox, m.f * fine - oy);
  c.fillStyle = c.strokeStyle = '#000';
  c.lineCap = 'round';
  c.lineJoin = 'round';
  paint(c);
  c.globalCompositeOperation = 'source-in'; // (only where the shapes are, and only as much as the fill there)
  c.fillStyle = colour(c);
  c.fillRect(rect.x, rect.y, rect.w, rect.h);
  if (over) {
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = over(c);
    c.fillRect(rect.x, rect.y, rect.w, rect.h);
  }
  if (flow) {
    c.globalCompositeOperation = 'source-atop';
    flow(c);
  }
  if (round) relief(c, wide, high, Math.max(1, Math.round(round * a)));
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = alpha;
  g.drawImage(spare, 0, 0, wide, high, ox / fine, oy / fine, wide / fine, high / fine);
  g.restore();
}
const about = (x, y, reach, footX, floor) => {
  const left = Math.min(x - reach, footX - reach * 0.6);
  const top = Math.min(y - reach, floor - 20);
  return { x: left, y: top, w: Math.max(x + reach, footX + reach * 0.6) - left, h: Math.max(y + reach, floor + 16) - top };
};
// lit from one side, about x
const lit = (x, size) => (c) => {
  const gr = c.createLinearGradient(x - 15 * size, 0, x + 15 * size, 0);
  gr.addColorStop(0, tone(SAND.light));
  gr.addColorStop(0.55, tone(SAND.body));
  gr.addColorStop(1, tone(SAND.shade));
  return gr;
};
const fringe = () => tone(SAND.body);

// how shut it is: stretched wide as it comes up, snapping closed, and flung open as it lets go
function curlAt(age) {
  if (age < RISE) return -0.12;
  if (age < SNAP) return -0.12 - 0.18 * smooth((age - RISE) / (SNAP - RISE));
  if (age < SHUT) return lerp(-0.3, 1.08, ((age - SNAP) / (SHUT - SNAP)) ** 2);
  if (age < DOWN) return 1 + 0.08 * (1 - clamp((age - SHUT) / 0.12));
  return 1 - 1.15 * smooth(clamp((age - DOWN) / 0.12));
}

const backOut = (q) => 1 + 2.4 * (q - 1) ** 3 + 1.4 * (q - 1) ** 2; // (past the mark and back)

// where the arm comes up out of the ground
function footOf(h) {
  if (h.kind === 'smack') return h.x - h.dir * 50;
  if (h.heavy) return h.x - h.dir * 34;
  return h.kind === 'fling' || h.held || h.age < DOWN ? h.fromX ?? h.x : h.x;
}

// under the units: a small pool of the quicksand round the foot of each arm, gone when the arm is
export function drawArmPools(g, world) {
  drawMeltPools(g, world);
  if (!world.gzHands) return;
  for (const h of world.gzHands) {
    const [from, till] = h.kind === 'smack' ? [LIE, CRUMBLE] : h.kind === 'fling' ? [SLAM + 0.22, SLAM + 0.67] : [DOWN + 0.16, GONE];
    // (it fades exactly as the hand does, so that the two go together)
    const gone = clamp((h.age - from) / (till - from));
    const grown = smooth(clamp(h.age / 0.2));
    const there = grown * (1 - gone * gone);
    if (there > 0.02) paintPit(g, footOf(h), h.y + FEET + 1, 17 * h.size * (0.55 + 0.45 * grown), 0, h.age, there, 0.8);
  }
}

function drawHand(g, h, front) {
  const age = h.age;
  const fling = h.kind === 'fling';
  const gone = fling ? clamp((age - SLAM - 0.22) / 0.45) : clamp((age - DOWN - 0.16) / (GONE - DOWN - 0.16));
  if (gone >= 1) {
    if (front) slamRing(g, h); // (where the one it threw comes down)
    return;
  }
  const up = clamp((age - 0.05) / (RISE - 0.05));
  const floor = h.y + FEET;
  const fade = 1 - gone * gone;
  const face = h.dir;
  if (!front) {
    // the ground swirls before it breaks through
    const stir = clamp(age / 0.08) * (1 - gone);
    cloud(g, h.x, floor, 24 * h.size * clamp(0.4 + age / RISE), 8.5 * h.size, SAND.deep, 0.42 * stir);
    for (let n = 0; n < 9; n++) {
      const a = age * 9 + (n / 9) * TAU;
      g.fillStyle = TONES[n % TONES.length];
      g.globalAlpha = stir * (1 - up);
      g.fillRect(h.x + Math.cos(a) * 14, floor + Math.sin(a) * 4.5, 2, 2);
    }
    g.globalAlpha = 1;
  }
  if (up <= 0) {
    if (front) slamRing(g, h);
    return;
  }
  const size = h.size * (0.55 + 0.45 * up) * (1 - gone * 0.3);
  // the squeeze as it snaps shut
  const pinch = age > SHUT ? Math.max(0, 1 - (age - SHUT) / 0.16) : 0;
  let x = h.x;
  let y;
  let turn = 0;
  let curl = curlAt(age);
  if (h.heavy) {
    // too big to pick up: it rears up over them as a fist and comes down
    if (!front) return;
    const down = clamp((age - SLAM) / (DOWN - SLAM)) ** 2;
    const high = lerp((h.spec.height + 12 * smooth(clamp((age - WIND) / (SLAM - WIND)))) * smooth(clamp((age - 0.05) / 0.6)), 2, down);
    x = h.x - face * 8 * (1 - down);
    y = h.y - high - 6 * h.size + gone * 10;
    turn = face * lerp(-0.3, 0.45, down);
    curl = smooth(clamp((age - 0.3) / 0.3)); // (and a fist it stays)
  } else {
    const rest = h.y + 3.6 * h.size - h.lift; // (high enough to have them in the palm, not on top of it)
    y = age < RISE ? lerp(floor + 12, rest, backOut(up)) : rest + gone * 14;
    if (fling && age >= SLAM) {
      // it whips forward and opens to let them fly
      const whip = smooth(clamp((age - SLAM) / 0.14));
      x += face * 14 * whip;
      turn = face * lerp(-0.32, 0.95, whip);
      curl = 1 - 1.2 * smooth(clamp((age - SLAM) / 0.1));
    } else if (age > WIND && age < SLAM) turn = -face * 0.32 * smooth((age - WIND) / (SLAM - WIND));
    else if (age >= SLAM) turn = face * lerp(-0.32, 0.95, smooth(clamp((age - SLAM) / (DOWN - SLAM)))) * (1 - gone);
  }
  const big = size * (1 + 0.14 * pinch);
  const footX = footOf(h);
  // where the arm runs up into the palm
  const wx = x - Math.sin(turn) * 9 * big;
  const wy = y + Math.cos(turn) * 9 * big;
  const whole = (c, part, more, withArm) => {
    if (withArm) arm(c, footX, floor + 2, wx, wy, size, more);
    hand(c, x, y, big, turn, face * slim, curl, part, more);
  };
  const slim = h.held ? 1 - 0.42 * clamp((curl - 0.3) / 0.7) : 1; // (the palm draws in behind them, so the fingers stand out)
  const box = about(x, y, 34 * big, footX, floor);
  const colour = lit(x, big);
  const sandy = grit(false, x, y - age * 22); // (its grain streaming up through it)
  const up2 = rising(footX, floor + 2, wx, wy, size, age);
  const flow = (part) => (c) => {
    up2(c);
    if (part !== 'front') contours(c, x, y, big, turn, face * slim, 1 - clamp(curl * 2));
  };
  // behind all of it: its shadow, the pool sliding in to it, a soft haze, and a ragged edge of loose grains
  const behind = () => {
    feed(g, footX, floor + 2, 27 * size, age, fade);
    for (const [more, a] of [[8, 0.07], [4.5, 0.12]]) oneSand(g, box, fade * a, (c) => whole(c, 'all', more, true), fringe);
    oneSand(g, box, fade, (c) => whole(c, 'all', 2, true), grit(true, x, y - age * 12));
  };
  if (h.heavy) {
    behind();
    oneSand(g, box, fade, (c) => whole(c, 'all', 0, true), colour, sandy, 2.6, flow('all'));
  } else if (!front) {
    behind();
    oneSand(g, box, fade, (c) => whole(c, 'back', 0, true), colour, sandy, 2.6, flow('back'));
  } else if (h.held) {
    const o = h.o;
    const about2 = { x: o.x - 30, y: o.y - (o.lift || 0) - 30, w: 60, h: 66 };
    for (const one of grip(o, turn, face, clamp((curl - 0.3) / 0.7), 1 + 0.1 * pinch)) oneSand(g, about2, fade, one, lit(o.x, 1.1), sandy, 1.15);
  } else oneSand(g, box, fade, (c) => whole(c, 'front', 0, false), colour, sandy, 1.8);
  if (front) spill(g, x, y + 4 * big, floor + 2, 22 * big, age, fade);
  if (!front || h.heavy) {
    cloud(g, footX, floor + 3, 33, 10, SAND.body, 0.95 * fade);
    cloud(g, footX, floor + 2, 14, 5, SAND.light, 0.6 * fade);
  }
  if (front) slamRing(g, h);
}

// the swat: the same hand, far bigger. It rears up beside them on its arm, fingers spread, and comes over flat on top
// of them, lying there a moment before it crumbles
function drawSmack(g, h) {
  const age = h.age;
  const gone = clamp((age - LIE) / (CRUMBLE - LIE));
  const face = h.dir;
  const floor = h.y + FEET;
  const up = clamp((age - 0.05) / (RISE - 0.05));
  const down = clamp((age - REAR) / (SMASH - REAR)) ** 2.2;
  const footX = footOf(h);
  if (gone < 1) {
    cloud(g, footX, floor, 30, 10, SAND.deep, 0.42 * clamp(age / 0.08) * (1 - gone));
    // its shadow, gathering where it is going to land
    cloud(g, h.x, floor, 22 + 22 * clamp(age / REAR), 8 + 7 * clamp(age / REAR), SAND.deep, 0.5 * clamp(age / REAR) * (1 - down));
  }
  if (up > 0 && gone < 1) {
    const rear = smooth(clamp((age - RISE) / (REAR - RISE)));
    // where the wrist is: up out of the ground, on up and back, then over and down
    const high = lerp(lerp(-14, 44, backOut(up)) + 22 * rear, 6, down) - gone * 8;
    const wx = h.x - face * (27 + 8 * rear * (1 - down));
    const wy = floor - high;
    const angle = lerp(0.1 - 0.55 * rear, 1.57, down);
    // (it looms as it swings over, coming out of the picture at whoever is watching)
    const loom = 1 + 0.24 * Math.sin(Math.PI * clamp((age - REAR) / (SMASH - REAR)));
    const size = h.size * (0.55 + 0.45 * up) * (1 - gone * 0.25) * loom;
    const curl =-0.12 - 0.18 * rear * (1 - down);
    const flat = lerp(1, 0.55, down); // (lying flat on the ground)
    const whole = (c, more) => {
      arm(c, footX, floor + 2, wx + face * Math.sin(angle) * 4 * size, wy - Math.cos(angle) * 4 * size * flat, size, more);
      c.save();
      c.translate(wx, wy);
      c.scale(1, flat);
      c.rotate(face * angle);
      c.scale(size * face, size);
      c.translate(0, -13);
      paintHand(c, curl, 'all', more);
      c.restore();
    };
    const box = about(wx, wy, 48 * size, footX, floor);
    const fade = 1 - gone * gone;
    const mid = wx + face * 20 * down;
    feed(g, footX, floor + 2, 29 * size, age, fade);
    for (const[more, a] of [[8, 0.07], [4.5, 0.12]]) oneSand(g, box, fade * a, (c) => whole(c, more), fringe);
    oneSand(g, box, fade, (c) => whole(c, 2), grit(true, wx, wy - age * 12));
    // the palm's hollow and pads, then the whole of it rounded off
    const up2 = rising(footX, floor + 2, wx, wy, size, age);
    oneSand(g, box, fade, (c) => whole(c, 0), lit(mid, size), grit(false, wx, wy - age * 22), 3, (c) => {
      up2(c);
      c.save();
      c.translate(wx, wy);
      c.scale(1, flat);
      c.rotate(face * angle);
      contours(c, 0, -13 * size, size, 0, face, 1);
      c.restore();
    });
    spill(g, mid, wy, floor + 2, 30 * size, age, fade * (1 - down));
    cloud(g, footX, floor + 3, 36, 11, SAND.body, 0.95 * fade);
    cloud(g, footX, floor + 2, 18, 6, SAND.light, 0.6 * fade);
  }
  slamRing(g, h);
}

// the shock of it across the ground
function slamRing(g, h) {
  const fling = h.kind === 'fling';
  if (fling && !h.hit) return;
  const smack = h.kind === 'smack';
  const at = fling ? h.hit : h;
  const q = (h.age - (fling ? h.hit.at : smack ? SMASH : DOWN)) / 0.42;
  if (q <= 0 || q >= 1) return;
  const r = 16 + (smack || fling ? h.spec.radius + 8 : 40) * (1 - (1 - q) ** 2);
  for (const [rgb, wide, a] of [[SAND.shade, 11, 0.4], [SAND.light, 5, 0.8], [SAND.pale, 2, 1]]) {
    g.strokeStyle = `rgba(${rgb}, ${a * (1 - q)})`;
    g.lineWidth = wide * (1 - q * 0.5);
    g.beginPath();
    g.ellipse(at.x, at.y + FEET, r, r * 0.36, 0, 0, TAU);
    g.stroke();
  }
}

export function drawMove(ctx, dpr, d) {
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineJoin = 'round';
  if (d.gz === 'hand') drawHand(ctx, d.it, false);
  else if (d.gz === 'grip') drawHand(ctx, d.it, true);
  else if (d.gz === 'smack') drawSmack(ctx, d.it);
  else {
    const b = d.it;
    ctx.globalAlpha = clamp((b.life - b.age) / 0.25);
    ctx.translate(b.x, b.y - b.h);
    ctx.rotate(b.rot);
    shape(ctx, b.color, 0.56, () => ctx.roundRect(-b.size / 2, -b.size / 2, b.size, b.size * 0.8, 1));
  }
  ctx.restore();
}

// ---------------------------------------------------------------- the sand melt
// His way of getting about: he slumps into a pool of quicksand and is gone, and forms up again out of another. Hurt, or
// with someone right on top of him, he runs for it; otherwise, every so often, he either moves somewhere new or goes in,
// coming up beside the thickest of them to strike. While he is sand nothing can see him, aim at him or hurt him
const wet = (world, x, y) => !!(world.terrain.at(x, y + FEET) & (WALL | WATER));
const meltable = (o, u) => o.side !== u.side && !o.cloaked && !o.dead && !o.buried && !o.lamped && !o.swept && o.popT == null && !(o.perch && o.perch.state !== 'walk');
const nearest = (list, x, y) => list.reduce((best, o) => (!best || Math.hypot(o.x - x, o.y - y) < Math.hypot(best.x - x, best.y - y) ? o : best), null);

// the ground next to someone, on the side he comes from if it will have him
function beside(world, u, t) {
  const r = 30 + t.def.radius;
  const from = Math.atan2(u.y - t.y, u.x - t.x);
  for (let i = 0; i < 12; i++) {
    const a = from + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (TAU / 12);
    const x = t.x + Math.cos(a) * r;
    const y = t.y + Math.sin(a) * r * 0.7;
    if (x > 16 && x < world.w - 16 && y > 28 && y < world.h - 20 && !wet(world, x, y)) return { x, y };
  }
  return { x: u.x, y: u.y };
}

// where to come up. 'charge': beside the thickest of them. 'run': as far from all of them as he can get while still in
// reach. 'roam': somewhere new, at a fair distance from them
function meltTo(world, u, way) {
  const foes = world.units.filter((o) => meltable(o, u));
  if (!foes.length) return null;
  if (way === 'charge') {
    let pick = null;
    let most = 0;
    for (const o of foes) {
      const n = foes.filter((p) => Math.hypot(p.x - o.x, p.y - o.y) < 55).length;
      if (n > most) {
        most = n;
        pick = o;
      }
    }
    return beside(world, u, pick);
  }
  const reach = u.def.range;
  let best = null;
  let top = -Infinity;
  for (const r of [110, 175, 250]) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + r;
      const x = Math.max(24, Math.min(world.w - 24, u.x + Math.cos(a) * r));
      const y = Math.max(36, Math.min(world.h - 28, u.y + Math.sin(a) * r * 0.75));
      if (wet(world, x, y)) continue;
      const near = nearest(foes, x, y);
      const gap = Math.hypot(near.x - x, near.y - y);
      const gone = Math.hypot(x - u.x, y - u.y);
      const worth = (way === 'run' ? Math.min(gap, reach * 0.75) - Math.max(0, gap - reach * 0.9) * 2 + gone * 0.1 : -Math.abs(gap - 150) + Math.min(gone, 150) * 0.6) + Math.random() * 25;
      if (worth > top) {
        top = worth;
        best = { x, y };
      }
    }
  }
  return best;
}

// is it time: if so he starts to go, and whatever he was about is dropped
export function maybeMelt(world, u, dt) {
  const m = u.def.melt;
  if (u.meltCd === undefined) {
    u.meltCd = m.first;
    u.roamCd = rand(m.roam[0], m.roam[1]);
    u.meltHp = u.hp;
    u.sore = 0;
  }
  u.meltCd -= dt;
  u.roamCd -= dt;
  u.sore = u.sore * Math.max(0, 1 - dt * 0.6) + Math.max(0, u.meltHp - u.hp); // (what he has lost of late)
  u.meltHp = u.hp;
  let crowded = false;
  world.eachEnemyNear(u.side, u.x, u.y, m.near, (o) => {
    if (meltable(o, u) && Math.hypot(o.x - u.x, o.y - u.y) < m.near) crowded = true;
  });
  let way = null;
  if (u.meltCd <= 0 && (crowded || u.sore >= m.sore)) way = 'run';
  else if (u.roamCd <= 0 && !u.castFire && u.castT <= 0) way = u.hp > u.def.hp * m.bold && Math.random() < 0.55 ? 'charge' : 'roam';
  if (!way || !world.units.some((o) => meltable(o, u))) return false;
  u.melt = { age: 0, fromX: u.x, fromY: u.y, way, moved: false };
  u.buried = true;
  u.castFire = false;
  u.castT = u.castFlash = 0;
  u.burn = u.poison = u.slow = 0;
  u.hit = u.flash = 0;
  u.kx = u.ky = 0;
  u.moving = false;
  u.target = null;
  for (const o of world.units) if (o.target === u) o.target = null;
  dust(world, u.x, u.y, 10, 18);
  if (world.sfx) world.sfx('whoosh', u.x);
  return true;
}

function stepMelts(world, dt) {
  for (const u of world.units) {
    if (!u.melt) continue;
    const m = u.def.melt;
    u.melt.age += dt;
    u.kx = u.ky = 0;
    if (!u.melt.moved && u.melt.age >= m.sink) {
      const at = meltTo(world, u, u.melt.way);
      if (at) {
        u.x = at.x;
        u.y = at.y;
        const near = nearest(world.units.filter((o) => meltable(o, u)), at.x, at.y);
        if (near) u.facing = near.x >= u.x ? 1 : -1;
      }
      u.melt.moved = true;
    }
    if (u.melt.age >= m.sink + m.gap + m.rise) {
      u.cdT = u.melt.way === 'charge' ? 0.05 : 0.2; // (having gone in, he strikes at once)
      u.melt = null;
      u.buried = false;
      u.retargetT = 0;
      u.meltCd = rand(m.cooldown[0], m.cooldown[1]);
      u.roamCd = rand(m.roam[0], m.roam[1]);
      u.meltHp = u.hp;
      u.sore = 0;
      dust(world, u.x, u.y, 12, 20);
      if (world.sfx) world.sfx('slam', u.x);
    }
  }
}

// the pool he goes down into, and the one he comes up out of
function drawMeltPools(g, world) {
  for (const u of world.units) {
    if (!u.melt) continue;
    const m = u.def.melt;
    const { age, fromX, fromY, moved } = u.melt;
    const pool = (x, y, grown) => {
      if (grown > 0.02) paintPit(g, x, y + FEET + 1, 30 * (0.55 + 0.45 * grown), 0, age, grown, 1);
    };
    pool(fromX, fromY, smooth(clamp(age / 0.2)) * (1 - clamp((age - m.sink) / m.gap)));
    const end = m.sink + m.gap + m.rise;
    if (moved) pool(u.x, u.y, smooth(clamp((age - m.sink) / 0.25)) * (1 - clamp((age - m.sink - m.gap - m.rise * 0.4) / (end - m.sink - m.gap - m.rise * 0.4))));
  }
}

// him, part of the way to sand (or back): painted on a canvas of his own, turned to sand there, then slumped down
let meltPad = null;
export function drawMelt(g, dpr, sprites, u, drawUnit) {
  const m = u.def.melt;
  const age = u.melt.age;
  if (age >= m.sink && age < m.sink + m.gap) return; // (all sand: there is only the pool)
  const q = age < m.sink ? smooth(clamp(age / m.sink)) : 1 - smooth(clamp((age - m.sink - m.gap) / m.rise));
  const floor = u.y + FEET;
  const W = 150;
  const H = 130;
  const fx = 75;
  const fy = 105;
  if (!meltPad) meltPad = document.createElement('canvas');
  if (meltPad.width !== Math.ceil(W * dpr) || meltPad.height !== Math.ceil(H * dpr)) {
    meltPad.width = Math.ceil(W * dpr);
    meltPad.height = Math.ceil(H * dpr);
  }
  const c = meltPad.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, meltPad.width, meltPad.height);
  c.save();
  drawUnit(c, dpr, sprites, { ...u, x: fx, y: fy - FEET, buried: false, melt: null, moving: false, tilt: 0, roll: 0 });
  c.restore();
  const sandy = clamp(q * 2.2);
  if (sandy > 0) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    c.globalAlpha = sandy;
    c.fillStyle = tone(SAND.body);
    c.fillRect(0, 0, W, H);
    c.fillStyle = grit(false, 0, 0)(c);
    c.fillRect(0, 0, W, H);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  }
  g.save();
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.translate(u.x, floor);
  g.scale(1 + 0.55 * q, 1 - 0.93 * q);
  g.globalAlpha = 1 - clamp((q - 0.85) / 0.15);
  g.drawImage(meltPad, -fx, -fy, W, H);
  g.restore();
  // the heap of him, and grains running off
  g.save();
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const gone = 1 - clamp((q - 0.9) / 0.1);
  cloud(g, u.x, floor + 1, 9 + 11 * q, 3 + 3 * q, SAND.body, 0.95 * q * gone);
  cloud(g, u.x, floor - 1, 6 + 8 * q, 2 + 2.5 * q, SAND.light, 0.9 * q * gone);
  spill(g, u.x, floor - 24 * (1 - q), floor, 22, age, Math.sin(q * Math.PI));
  g.restore();
}
