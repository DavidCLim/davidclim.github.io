// The Gobling Gizard's other sand powers (his tornado and its orbs are in gizard.js):
//   quicksand: a vast pool of it, the Genie's kind many times over, under the thickest of them
//   the hand:  a great hand of sand comes up out of the ground, takes hold of someone, lifts them high and throws them
//              down. Whoever is too heavy to lift gets it brought down on top of them instead
//   the swat:  the same hand, huge, rears up and comes down flat on a whole group
//   the throw: it takes someone and hurls them into the thickest of the others
// All of it is made as the Genie's sand is: soft, with no hard edges, and a few grains about it
import { TAU, FEET } from './config.js?v=528';
import { dust, spray, crowd, castPit, cloud, SAND, TONES } from './genie.js?v=528';
import { interrupt, tooHeavy } from './bubble.js?v=528';
import { shape } from './gizard.js?v=528';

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
    if (o.side === u.side || !reachable(o) || (light && tooHeavy(o)) || Math.hypot(o.x - u.x, o.y - u.y) > reach) continue;
    const worth = o.hp + (world.gzHands.some((h) => h.o === o) ? -1e6 : 0);
    if (!best || worth > most) {
      most = worth;
      best = o;
    }
  }
  return best || (reachable(t) && !(light && tooHeavy(t)) ? t : null);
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
    const at = crowd(world, u.side, u, m.radius, u.def.range) || { x: t.x, y: t.y };
    const dir = at.x >= u.x ? 1 : -1;
    world.gzHands.push({ kind: 'smack', o: null, x: at.x, y: at.y, age: 0, dir, size: SIZE, held: false, side: u.side, owner: u, spec: m });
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
    h.x = o.x;
    h.y = o.y;
  }
  if (was < RISE && age >= RISE && !h.heavy && reachable(o) && Math.hypot(o.x - h.x, o.y - h.y) < 24) {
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
  if (was < SMASH && h.age >= SMASH) {
    crush(world, h, h.x, h.y, null, false);
    impact(world, h.x, h.y);
  }
  return h.age < CRUMBLE;
}

// the thickest of the others, far enough off to be worth throwing someone at
function mark(world, h) {
  const r = h.spec.radius;
  let best = null;
  let most = 0;
  for (const p of world.units) {
    if (p.side === h.side || p === h.o || p.dead || p.buried || p.swept) continue;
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
  if (age >= SHUT && age < SLAM) h.lift = m.height * smooth(clamp((age - SHUT) / (WIND - SHUT))) + 10 * smooth(clamp((age - WIND) / (SLAM - WIND)));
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
  if (h.heavy) {
    if (age < SLAM && !o.dead) {
      h.x = o.x;
      h.y = o.y;
    }
  } else if (age >= SHUT && age < WIND) h.lift = m.height * smooth(clamp((age - SHUT) / (WIND - SHUT)));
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
  if (was < DOWN && age >= DOWN) slam(world, h);
  return age < GONE;
}

export function stepMoves(world, dt) {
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

// The hand is drawn afresh each frame, so that its fingers really close: a soft edge of darker sand round each part
// (no ink), lit from the upper left, on a plain straight arm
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

// one finger, smooth: a soft edge of deeper sand round it, tapering a little to the tip, and one run of light along it
function finger(g, pts, wide) {
  const n = pts.length - 1;
  const thick = (i) => wide * (1 - (i / n) * 0.2);
  const bone = (i, w, rgb, from = 0) => {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    g.strokeStyle = tone(rgb);
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(lerp(ax, bx, from), lerp(ay, by, from));
    g.lineTo(bx, by);
    g.stroke();
  };
  // (the edge starts partway along the first bone, so that the finger grows out of the palm)
  for (let i = 0; i < n; i++) bone(i, thick(i) + 0.9, SAND.shade, i ? 0 : 0.55);
  for (let i = 0; i < n; i++) bone(i, thick(i) - 0.1, SAND.body);
  g.strokeStyle = tone(SAND.light, 0.9);
  g.lineWidth = wide * 0.34;
  g.beginPath();
  g.moveTo(lerp(pts[0][0], pts[1][0], 0.4) - 0.5, lerp(pts[0][1], pts[1][1], 0.4) - 0.6);
  for (let i = 1; i <= n; i++) g.lineTo(pts[i][0] - 0.5, pts[i][1] - 0.6);
  g.stroke();
}

// the palm and heel: narrow at the wrist, the fat of the thumb swelling out one side, broad across the knuckles
function palmPath(g) {
  g.beginPath();
  g.moveTo(-4.8, 14);
  g.bezierCurveTo(-5.4, 11, -10.8, 9.8, -9.6, 4.4);
  g.quadraticCurveTo(-8.8, -0.6, -7.6, -4);
  g.quadraticCurveTo(0, -8.4, 8, -3.2);
  g.quadraticCurveTo(9.8, 3.6, 6.8, 8.8);
  g.quadraticCurveTo(5, 11.4, 4.8, 14);
  g.closePath();
}
function palm(g, face) {
  palmPath(g);
  // (the edge fades away towards the wrist, so that nothing is drawn between the hand and the arm)
  const fading = (rgb, a) => {
    const gr = g.createLinearGradient(0, 4, 0, 11);
    gr.addColorStop(0, tone(rgb, a));
    gr.addColorStop(1, tone(rgb, 0));
    return gr;
  };
  g.strokeStyle = fading(SAND.body, 0.28);
  g.lineWidth = 3.6;
  g.stroke();
  g.strokeStyle = fading(SAND.shade, 1);
  g.lineWidth = 1.2;
  g.stroke();
  // shaded from side to side in the arm's own colours
  const gr = g.createLinearGradient(-6 * face, 0, 6 * face, 0);
  gr.addColorStop(0, tone(SAND.light));
  gr.addColorStop(0.5, tone(SAND.body));
  gr.addColorStop(1, tone(SAND.shade));
  g.fillStyle = gr;
  g.fill();
}

// the hand about its palm. front: the part that comes round in front of whoever is in it
function paintHand(g, curl, front, face) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  // (they close one after another, the thumb last)
  const shut = (i) => (curl < 0 ? curl : clamp(curl * 1.3 - (i < 4 ? (3 - i) * 0.08 : 0.3)));
  const all = [...FINGERS.map((d, i) => ({ d, c: shut(i), fan: (i - 1.4) * 0.45 })).reverse(), { d: THUMB, c: shut(4), fan: -1 }];
  const here = all.filter((f) => (f.c > 0.42) === front).map((f) => ({ ...f, pts: joints(f.d, f.c, f.fan) }));
  // a soft edge of loose sand about it all
  for (const f of here) {
    g.strokeStyle = tone(SAND.body, 0.28);
    g.lineWidth = f.d.wide * 1.7;
    g.beginPath();
    f.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  }
  if (!front) palm(g, face);
  for (const f of here) finger(g, f.pts, f.d.wide);
}

// the arm it is on: straight up out of the ground, thick at the foot and narrowing to the wrist
function arm(g, x0, y0, x1, y1, size) {
  const d = Math.hypot(x1 - x0, y1 - y0);
  if (d < 2) return;
  const nx = -(y1 - y0) / d;
  const ny = (x1 - x0) / d;
  const shape = (foot, top) => {
    g.beginPath();
    g.moveTo(x0 + nx * foot, y0 + ny * foot);
    g.quadraticCurveTo((x0 + x1) / 2 + nx * top, (y0 + y1) / 2 + ny * top, x1 + nx * top, y1 + ny * top);
    g.lineTo(x1 - nx * top, y1 - ny * top);
    g.quadraticCurveTo((x0 + x1) / 2 - nx * top, (y0 + y1) / 2 - ny * top, x0 - nx * foot, y0 - ny * foot);
    g.closePath();
  };
  shape(11 * size, 6.6 * size);
  g.fillStyle = tone(SAND.body, 0.28);
  g.fill();
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const gr = g.createLinearGradient(mx - nx * 6 * size, my - ny * 6 * size, mx + nx * 6 * size, my + ny * 6 * size);
  gr.addColorStop(0, tone(SAND.light));
  gr.addColorStop(0.5, tone(SAND.body));
  gr.addColorStop(1, tone(SAND.shade));
  shape(8.2 * size, 4.6 * size);
  g.fillStyle = gr;
  g.fill();
}

// stamp the hand with its palm at (x, y)
function hand(g, x, y, size, turn, face, curl, front) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(size * face, size);
  paintHand(g, curl, front, face);
  g.restore();
}

// how shut it is: stretched wide as it comes up, snapping closed, and flung open as it lets go
function curlAt(age) {
  if (age < RISE) return -0.12;
  if (age < SNAP) return -0.12 - 0.18 * smooth((age - RISE) / (SNAP - RISE));
  if (age < SHUT) return lerp(-0.3, 1.08, ((age - SNAP) / (SHUT - SNAP)) ** 2);
  if (age < DOWN) return 1 + 0.08 * (1 - clamp((age - SHUT) / 0.12));
  return 1 - 1.15 * smooth(clamp((age - DOWN) / 0.12));
}

const backOut = (q) => 1 + 2.4 * (q - 1) ** 3 + 1.4 * (q - 1) ** 2; // (past the mark and back)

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
    const rest = h.y + 7.5 * h.size - h.lift;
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
  const footX = h.heavy ? h.x - face * 34 : fling || h.held || age < DOWN ? h.fromX ?? h.x : h.x;
  g.globalAlpha = fade;
  if (!front || h.heavy) {
    arm(g, footX, floor + 2, x - Math.sin(turn) * 9 * big, y + Math.cos(turn) * 9 * big, size);
    cloud(g, footX, floor + 2, 19, 7, SAND.body, 0.95);
  }
  // streaks of sand behind it as it comes down
  if (front && !fling && age > SLAM && age < DOWN + 0.05) {
    for (const [off, long] of [[-13, 26], [0, 36], [13, 24]]) {
      const gr = g.createLinearGradient(0, y - long - 8, 0, y - 6);
      gr.addColorStop(0, tone(SAND.light, 0));
      gr.addColorStop(1, tone(SAND.body, 0.8));
      g.strokeStyle = gr;
      g.lineWidth = 3;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x + off * size - face * 5, y - long - 8);
      g.lineTo(x + off * size, y - 8);
      g.stroke();
    }
  }
  if (h.heavy) {
    hand(g, x, y, big, turn, face, curl, false);
    hand(g, x, y, big, turn, face, curl, true);
  } else hand(g, x, y, big, turn, face, curl, front);
  g.globalAlpha = 1;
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
  const footX = h.x - face * 50;
  if (gone < 1) {
    cloud(g, footX, floor, 30, 10, SAND.deep, 0.42 * clamp(age / 0.08) * (1 - gone));
    // its shadow, gathering where it is going to land
    cloud(g, h.x, floor, 22 + 22 * clamp(age / REAR), 8 + 7 * clamp(age / REAR), SAND.shade, 0.4 * clamp(age / REAR) * (1 - down));
  }
  if (up > 0 && gone < 1) {
    const rear = smooth(clamp((age - RISE) / (REAR - RISE)));
    // where the wrist is: up out of the ground, on up and back, then over and down
    const high = lerp(lerp(-14, 44, backOut(up)) + 22 * rear, 6, down) - gone * 8;
    const wx = h.x - face * (27 + 8 * rear * (1 - down));
    const wy = floor - high;
    const angle = lerp(0.1 - 0.55 * rear, 1.57, down);
    const size = h.size * (0.55 + 0.45 * up) * (1 - gone * 0.25);
    g.globalAlpha = 1 - gone * gone;
    const flat = lerp(1, 0.55, down);
    arm(g, footX, floor + 2, wx + face * Math.sin(angle) * 4 * size, wy - Math.cos(angle) * 4 * size * flat, size);
    cloud(g, footX, floor + 2, 26, 9, SAND.body, 0.95);
    // streaks behind it as it comes over
    if (age > REAR && age < SMASH + 0.05) {
      g.lineCap = 'round';
      for (const [r, wide] of [[30, 3.5], [44, 4.5], [56, 3]]) {
        g.strokeStyle = tone(SAND.body, 0.6);
        g.lineWidth = wide;
        g.beginPath();
        const a0 = -Math.PI / 2 + face * (angle - 0.75);
        const a1 = -Math.PI / 2 + face * (angle - 0.2);
        g.arc(wx, wy, r, Math.min(a0, a1), Math.max(a0, a1));
        g.stroke();
      }
    }
    const curl = -0.12 - 0.18 * rear * (1 - down);
    g.save();
    g.translate(wx, wy);
    g.scale(1, flat); // (lying flat on the ground)
    g.rotate(face * angle);
    g.scale(size * face, size);
    g.translate(0, -13);
    paintHand(g, curl, false, face);
    g.restore();
    g.globalAlpha = 1;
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
