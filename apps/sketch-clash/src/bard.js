// The Bard, a musician whose lute is magic. He has two things to play:
//   the chord     a strum that sends sound rolling out at the enemy in a widening wave: it hurts everyone it passes and
//                 knocks them back (a shield, a wall of leaves or a real wall stops it)
//   the tune      a catchy one: notes fly out to a crowd of them, and whoever a note reaches can't help but dance. While
//                 they are dancing they can't attack (though anyone can still shoot them)
// The very big pay the tune no mind.
import { TAU, K, FEET } from './config.js?v=734';
import { WALL, WATER } from './terrain.js?v=734';
import { interrupt, tooHeavy } from './bubble.js?v=734';
import { popLamp } from './genie.js?v=734';
import { shieldCross, shieldHit } from './shield.js?v=734';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, q) => a + (b - a) * q;

const INK = '#1c1a22';
const FINE = 1.5 * K;
export const NOTE_COLOURS = ['#ff5f9e', '#2fc6c9', '#ffb323', '#9a6bf0'];
const BEAT = 2.6; // dance steps a second

// where his lute's sound hole is, in art px from his middle (facing right)
export const LUTE_AT = [15, 12];

export function resetBardFx(world) {
  world.bdWaves = []; // sound rolling out
  world.bdSongs = []; // notes on their way to someone
  world.bdDances = []; // and those who are dancing to them
  world.bdNotes = []; // loose notes drifting off
}

const blocked = (world, x, y) => !!(world.terrain.at(x, y + FEET) & (WALL | WATER));

// can the tune get into them just now (one up in a tower can't hear it through the stone)
const hears = (o) => !o.dead && !o.buried && !o.leap && !o.swept && !o.mired && !o.vined && !o.dancing && !(o.slip > 0) && o.popT == null && !(o.rise !== undefined && o.rise < 1) && !(o.perch && o.perch.state !== 'walk');

// one who has just danced won't be caught again by the same Bard for a bit, nor by any other for longer
const tired = (world, o, u) => (o.bdDryBy === u ? o.bdDry : o.bdDryAll) > world.clock;

// the thickest crowd of dancers-to-be within `far` of him (the nearer of two alike)
function crowd(world, u, reach, far) {
  let spot = null;
  let best = -Infinity;
  for (const o of world.units) {
    if (o.side === u.side || o.cloaked || !hears(o) || tooHeavy(o) || tired(world, o, u) || Math.hypot(o.x - u.x, o.y - u.y) > far) continue;
    let n = 0;
    let x = 0;
    let y = 0;
    world.eachEnemyNear(u.side, o.x, o.y, reach, (p) => {
      if (!hears(p) || tooHeavy(p) || tired(world, p, u) || Math.hypot(p.x - o.x, p.y - o.y) > reach) return;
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
  return spot;
}

function loose(world, x, y, n, speed) {
  for (let i = 0; i < n; i++) {
    world.bdNotes.push({ x: x + rand(-4, 4), y: y + rand(-3, 3), vx: rand(-speed, speed), vy: -rand(speed * 0.4, speed), size: rand(0.75, 1.1), kind: i % 2, colour: NOTE_COLOURS[Math.floor(Math.random() * NOTE_COLOURS.length)], sway: rand(0, TAU), age: 0, life: rand(0.55, 0.95) });
  }
}

// ---------------------------------------------------------------- playing
function strum(world, u, t) {
  const m = u.def.wave;
  const x = u.x + u.facing * LUTE_AT[0] * K;
  const ang = Math.atan2(t.y - u.y, t.x - x);
  world.bdWaves.push({ x, y: u.y, ang, dist: 4, hit: new Set(), spec: m, side: u.side, owner: u, age: 0, fade: 0 });
  loose(world, x, u.y + LUTE_AT[1] * K - 3, 2, 26);
  if (world.sfx) world.sfx('magic', u.x);
}

// notes go off to as many of the crowd as the tune can reach
function playTune(world, u, spot) {
  const m = u.def.tune;
  const near = [];
  world.eachEnemyNear(u.side, spot.x, spot.y, m.radius + 20, (o) => {
    if (o.lamped || (hears(o) && !tooHeavy(o) && !tired(world, o, u))) {
      const far = Math.hypot(o.x - spot.x, o.y - spot.y);
      if (far <= m.radius + o.def.radius) near.push({ o, far });
    }
  });
  near.sort((a, b) => a.far - b.far);
  const fromX = u.x + u.facing * LUTE_AT[0] * K;
  const fromY = u.y + LUTE_AT[1] * K;
  near.slice(0, m.most).forEach(({ o }, i) => {
    world.bdSongs.push({ o, fromX, fromY, x: fromX, y: fromY, age: -i * 0.06, bow: rand(20, 34), colour: NOTE_COLOURS[i % NOTE_COLOURS.length], spec: m, side: u.side, owner: u });
  });
  loose(world, fromX, fromY - 4, 6, 40);
  if (world.sfx) {
    world.sfx('magic', u.x);
    world.sfx('pop', u.x);
  }
}

export function stepBard(world, u, dt) {
  const d = u.def;
  const t = world.acquire(u, dt);
  const speed = d.speed * u.speedMul;
  u.cdT -= dt;
  u.tuneCd = (u.tuneCd === undefined ? d.tune.first : u.tuneCd) - dt;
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
    if (!u.castFire && u.castT <= 0) {
      // the tune whenever it is ready and there is anyone to dance to it; otherwise a chord
      const spot = u.tuneCd <= 0 ? crowd(world, u, d.tune.radius * 0.75, d.tune.range) : null;
      if (spot) {
        u.spell = 'tune';
        u.spot = spot;
        u.castT = d.tune.castTime;
        u.castFire = true;
        u.tuneCd = rand(d.tune.cooldown[0], d.tune.cooldown[1]);
      } else {
        if (u.tuneCd <= 0) u.tuneCd = 0.3;
        if (u.cdT <= 0 && dist <= d.range) {
          u.spell = 'chord';
          u.castT = d.castTime;
          u.castFire = true;
        }
      }
    }
  }
  if (u.castFire && u.castT <= 0) {
    u.castFire = false;
    u.castFlash = 0.24;
    if (u.spell === 'tune') {
      playTune(world, u, crowd(world, u, d.tune.radius * 0.75, d.tune.range + 30) || u.spot);
      u.cdT = 0.45;
    } else if (t) {
      strum(world, u, t);
      u.cdT = rand(d.cooldownMin, d.cooldownMax);
    }
  }
  if (!t && !u.castFire) world.marchStep(u, dt, speed * 0.85);
  if (u.moving) u.anim += dt * 7.3;
  u.pose = u.target || u.moving || u.castFire ? Math.min(1, u.pose + dt * 6) : Math.max(0, u.pose - dt * 5);
}

// ---------------------------------------------------------------- the wave
// how far the wave reaches to either side once it has gone `dist`
const halfWide = (m, dist) => lerp(m.wide[0], m.wide[1], clamp(dist / m.reach, 0, 1));

// false once it has died away
function rolling(world, w, dt) {
  const m = w.spec;
  w.age += dt;
  if (w.fade > 0) {
    w.fade += dt;
    return w.fade < 0.16;
  }
  const was = w.dist;
  w.dist += m.speed * dt;
  const c = Math.cos(w.ang);
  const s = Math.sin(w.ang);
  const hx = w.x + c * w.dist;
  const hy = w.y + s * w.dist;
  const guard = world.shields.length ? shieldCross(world, w.side, w.x + c * was, w.y + s * was, hx, hy) : null;
  if (guard) {
    shieldHit(world, guard.s, m.damage, guard.x, guard.y);
    w.fade = 0.001;
    return true;
  }
  if (world.terrain.at(hx, hy + FEET) & WALL) {
    w.fade = 0.001;
    return true;
  }
  const half = halfWide(m, w.dist);
  world.eachEnemyNear(w.side, hx, hy, half + 24, (o) => {
    if (o.buried || w.hit.has(o)) return;
    const ox = o.x - w.x;
    const oy = o.y - w.y;
    const along = ox * c + oy * s;
    const across = Math.abs(oy * c - ox * s);
    if (along < was - 9 || along > w.dist + 5 || across > half + o.def.radius) return;
    w.hit.add(o);
    // (so soon after another bard's chord it counts for less: a crowd of them can't batter anyone back for ever)
    const less = o.bdHit > world.clock && o.bdHitBy !== w.owner ? m.stack : 1;
    o.bdHit = world.clock + m.apart;
    o.bdHitBy = w.owner;
    if (!o.def.noKnock && !o.swept && !o.vined && !o.mired && !o.lamped) {
      o.kx += c * m.knock * less;
      o.ky += s * m.knock * less * 0.8;
    }
    loose(world, o.x, o.y - 7, 2, 34);
    world.hurt(o, m.damage * less * rand(0.9, 1.1), o.x, o.y, 'magic', w.owner);
  });
  if (w.dist >= m.reach) w.fade = 0.001;
  return true;
}

// ---------------------------------------------------------------- the dancing
function startDance(world, song) {
  const o = song.o;
  const m = song.spec;
  if (o.lamped) {
    popLamp(world, o);
    return;
  }
  if (!hears(o) || tooHeavy(o)) return;
  interrupt(o);
  const d = { o, age: 0, ax: o.x, ay: o.y, px: o.x, py: o.y, facing: o.facing || 1, seed: world.bdDances.length % 2, colour: song.colour, spec: m, owner: song.owner };
  o.dancing = d;
  o.dazed = Math.max(o.dazed || 0, 0.1);
  world.bdDances.push(d);
  loose(world, o.x, o.y - 10, 2, 22);
}

// false once the note has got there
function carrying(world, song, dt) {
  song.age += dt;
  if (song.age < 0) return true;
  const o = song.o;
  if (o.dead || o.buried) return false;
  const q = Math.min(1, song.age / song.spec.flight);
  song.x = lerp(song.fromX, o.x, q);
  song.y = lerp(song.fromY, o.y - 4, q) - Math.sin(q * Math.PI) * song.bow;
  if (q < 1) return true;
  startDance(world, song);
  return false;
}

function stopDance(world, d) {
  const o = d.o;
  if (o.dancing !== d) return;
  o.dancing = null;
  o.lift = o.swept ? o.lift : 0;
  if (!o.swept) o.roll = 0;
  // (the dazing goes with the dancing: no stars flashing up for an instant as it stops)
  if (o.dazed <= 0.1) o.dazed = 0;
  o.facing = d.facing;
  o.bdDry = world.clock + d.spec.again;
  o.bdDryBy = d.owner;
  o.bdDryAll = world.clock + d.spec.others;
}

// false once they have stopped
function dancing(world, d, dt) {
  const o = d.o;
  d.age += dt;
  // (gone, or something has taken hold of them)
  if (o.dead || o.buried || o.swept || o.mired || o.vined || o.slip > 0 || o.dancing !== d) {
    stopDance(world, d);
    return false;
  }
  if (d.age >= d.spec.dance) {
    o.x = d.ax;
    o.y = d.ay;
    stopDance(world, d);
    return false;
  }
  // whatever has shoved them since the last step moves the whole dance along with them
  d.ax += o.x - d.px;
  d.ay += o.y - d.py;
  const beat = d.age * BEAT + d.seed;
  const ease = Math.min(1, d.age / 0.2, (d.spec.dance - d.age) / 0.2);
  const x = d.ax + Math.sin(beat * Math.PI) * 3.4 * ease;
  o.x = blocked(world, x, d.ay) ? d.ax : x;
  o.y = d.ay;
  d.px = o.x;
  d.py = o.y;
  // a hop on every step, a lean into it, and every other pair of steps they turn about
  o.lift = Math.abs(Math.sin(beat * Math.PI)) * 4.6 * ease;
  o.roll = Math.sin(beat * Math.PI) * 0.24 * ease;
  o.facing = Math.floor(beat / 2) % 2 ? -d.facing : d.facing;
  o.moving = false;
  o.dazed = Math.max(o.dazed || 0, 0.1);
  return true;
}

export function stepBardFx(world, dt) {
  if (world.bdWaves.length) world.bdWaves = world.bdWaves.filter((w) => rolling(world, w, dt));
  if (world.bdSongs.length) world.bdSongs = world.bdSongs.filter((s) => carrying(world, s, dt));
  if (world.bdDances.length) world.bdDances = world.bdDances.filter((d) => dancing(world, d, dt));
  if (!world.bdNotes.length) return;
  for (const n of world.bdNotes) {
    n.age += dt;
    n.x += (n.vx + Math.sin(n.age * 7 + n.sway) * 9) * dt;
    n.y += n.vy * dt;
    n.vx *= 1 - Math.min(1, dt * 2.4);
    n.vy *= 1 - Math.min(1, dt * 1.4);
  }
  world.bdNotes = world.bdNotes.filter((n) => n.age < n.life);
}

// ---------------------------------------------------------------- drawing
// a note of music: one head with a stem and a flag, or (kind 1) a pair joined by a beam. Origin: about its middle
export function drawNote(ctx, x, y, size, kind, colour, tilt = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(size, size);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const heads = kind ? [[-2.4, 3], [2.8, 2.2]] : [[-0.9, 3]];
  const path = () => {
    ctx.beginPath();
    for (const [hx, hy] of heads) {
      ctx.moveTo(hx + 1.5, hy);
      ctx.lineTo(hx + 1.5, hy - 6.6);
    }
    if (kind) {
      ctx.moveTo(heads[0][0] + 1.5, heads[0][1] - 6.6);
      ctx.lineTo(heads[1][0] + 1.5, heads[1][1] - 6.6);
    } else {
      ctx.moveTo(heads[0][0] + 1.5, heads[0][1] - 6.6);
      ctx.quadraticCurveTo(4.6, -2.6, 3, 0);
    }
  };
  // stems and beam: dark underneath, colour over
  for (const [stroke, wide] of [[INK, 1.2 + (FINE * 1.7) / size], [colour, 1.2]]) {
    path();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = wide;
    ctx.stroke();
  }
  for (const [hx, hy] of heads) {
    ctx.beginPath();
    ctx.ellipse(hx, hy, 2.2, 1.65, -0.4, 0, TAU);
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = FINE / size;
    ctx.stroke();
  }
  ctx.restore();
}

// one wave: three bows of sound one behind another, bellied the way they travel, with notes riding on the front one
function drawWave(ctx, w) {
  const m = w.spec;
  const c = Math.cos(w.ang);
  const s = Math.sin(w.ang);
  const fade = w.fade > 0 ? 1 - w.fade / 0.16 : Math.min(1, (m.reach - w.dist) / 40 + 0.35);
  ctx.lineCap = 'round';
  for (let i = 2; i >= 0; i--) {
    const dist = w.dist - i * 8.5;
    if (dist < 5) continue;
    const half = halfWide(m, dist) * (1 - i * 0.1);
    const px = w.x + c * dist;
    const py = w.y - 2 + s * dist;
    // its two ends trail behind, its middle leads
    const end = (side) => [px - s * half * side - c * half * 0.42, py + c * half * side - s * half * 0.42];
    const [ax, ay] = end(1);
    const [bx, by] = end(-1);
    const wide = 2.9 - i * 0.6;
    ctx.globalAlpha = clamp(fade, 0, 1) * (1 - i * 0.24);
    for (const [colour, thick] of [[INK, wide + FINE * 1.8], [['#ffc531', '#ff6aa8', '#37cfd2'][i], wide]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = thick;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo(px + c * half * 0.5, py + s * half * 0.5, bx, by);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = clamp(fade, 0, 1);
  for (let n = 0; n < 3; n++) {
    const side = (n - 1) * 0.62;
    const half = halfWide(m, w.dist);
    const off = half * 0.28 * (1 - side * side * 1.6) + 5;
    const bob = Math.sin(w.age * 15 + n * 2.2) * 2.2;
    drawNote(ctx, w.x + c * (w.dist + off) - s * half * side, w.y - 4 + s * (w.dist + off) + c * half * side + bob, 0.82, n % 2, NOTE_COLOURS[(n + 1) % 4], Math.sin(w.age * 9 + n) * 0.24);
  }
  ctx.globalAlpha = 1;
}

export function drawBardAir(ctx, world) {
  if (!world.bdWaves || (!world.bdWaves.length && !world.bdSongs.length && !world.bdDances.length && !world.bdNotes.length)) return;
  ctx.save();
  ctx.lineJoin = 'round';
  for (const w of world.bdWaves) drawWave(ctx, w);
  // a note on its way, trailing two little ones behind it
  for (const song of world.bdSongs) {
    if (song.age < 0) continue;
    const q = Math.min(1, song.age / song.spec.flight);
    for (let i = 2; i >= 0; i--) {
      const back = Math.max(0, q - i * 0.11);
      const x = lerp(song.fromX, song.o.x, back);
      const y = lerp(song.fromY, song.o.y - 4, back) - Math.sin(back * Math.PI) * song.bow;
      ctx.globalAlpha = 1 - i * 0.3;
      drawNote(ctx, x, y, 1.25 - i * 0.3, i ? 0 : 1, song.colour, Math.sin(song.age * 14 + i) * 0.3);
    }
    ctx.globalAlpha = 1;
  }
  // a note bobbing round over the head of everyone who is dancing
  for (const d of world.bdDances) {
    const o = d.o;
    const size = Math.max(1, Math.min(1.8, (o.def.radius || 6) / 6));
    const a = d.age * 4.2 + d.seed * 2.4;
    ctx.globalAlpha = Math.max(0, Math.min(1, d.age / 0.15, (d.spec.dance - d.age) / 0.2));
    drawNote(ctx, d.ax + Math.cos(a) * 7 * size, o.y - 12.5 * size - (o.lift || 0) * 0.5 + Math.sin(a) * 2.2, 0.68 * Math.min(1.3, size), d.seed, d.colour, Math.sin(a) * 0.3);
    ctx.globalAlpha = 1;
  }
  for (const n of world.bdNotes) {
    ctx.globalAlpha = Math.min(1, (n.life - n.age) * 3.4, n.age * 12);
    drawNote(ctx, n.x, n.y, n.size, n.kind, n.colour, Math.sin(n.age * 6 + n.sway) * 0.3);
  }
  ctx.restore();
}
