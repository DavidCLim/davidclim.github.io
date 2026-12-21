// The Goalie's secret: paint enough of the field with ice and a puck slides out on to it. Pressing the puck brings him out.
import { TAU } from './config.js?v=706';
import { ICE, TerrainMap } from './terrain.js?v=706';
import { OUT } from './sprites.js?v=706';
import { star } from './toon.js?v=706';

export const RINK_NEEDED = 0.3; // how much of the field has to be ice for the puck to come
const RINK_KEPT = 0.2; // (it stays until less than this is left)
const SLIDE = 1.8; // seconds it takes to slide in
const CURVE = 16; // how far it swings from side to side on the way

export const makePuck = () => ({ on: false, checkT: 0, t: 0, x: 0, y: 0, rest: 0, from: 0, to: 0, seen: '', share: 0 });

// how much of the field is under ice painted by hand (the ice that comes with a map does not count; every other cell each
// way is plenty)
function iceShare(world) {
  const map = new TerrainMap();
  map.strokes = world.terrain.strokes.filter((s) => s.kind === 'ice' && !s.scenery);
  map.resize(world.w, world.h);
  let ice = 0;
  let all = 0;
  for (let y = map.cell; y < world.h; y += map.cell * 2) {
    for (let x = map.cell; x < world.w; x += map.cell * 2) {
      all++;
      if (map.at(x, y) & ICE) ice++;
    }
  }
  return all ? ice / all : 0;
}
// the patch of ice nearest the middle of the field, with ice all round it
function restingSpot(world) {
  const map = world.terrain;
  let best = null;
  let near = Infinity;
  for (let y = 40; y < world.h - 40; y += 10) {
    for (let x = 40; x < world.w - 40; x += 10) {
      const d = Math.hypot(x - world.w / 2, y - world.h / 2);
      if (d >= near || !(map.at(x, y) & ICE)) continue;
      if (![[-10, 0], [10, 0], [0, -8], [0, 8]].every(([dx, dy]) => map.at(x + dx, y + dy) & ICE)) continue;
      best = [x, y];
      near = d;
    }
  }
  return best;
}

// where it is when `p` of the way through its slide: fast, then gliding to a stop, in a curve that straightens out
function along(puck, p) {
  const e = 1 - (1 - p) ** 3;
  return [puck.from + (puck.to - puck.from) * e, puck.rest + Math.sin(e * TAU * 1.5) * CURVE * (1 - e)];
}

export function stepPuck(world, puck, dt, wanted) {
  if (!wanted) {
    puck.on = false;
    return;
  }
  puck.checkT -= dt;
  if (puck.checkT <= 0) {
    puck.checkT = 0.4;
    const seen = `${world.terrain.version} ${world.terrain.strokes.length} ${world.w} ${world.h}`;
    if (seen !== puck.seen) {
      puck.seen = seen;
      puck.share = iceShare(world);
    }
    const share = puck.share;
    if (puck.on) {
      if (share < RINK_KEPT || !(world.terrain.at(puck.to, puck.rest) & ICE)) puck.on = false;
    } else if (share >= RINK_NEEDED) {
      const spot = restingSpot(world);
      if (spot) Object.assign(puck, { on: true, t: 0, from: -14, to: spot[0], x: -14, y: spot[1], rest: spot[1] });
    }
  }
  if (!puck.on) return;
  puck.t += dt;
  [puck.x, puck.y] = along(puck, Math.min(1, puck.t / SLIDE));
}

export const puckUnder = (puck, x, y) => puck.on && Math.hypot(x - puck.x, (y - puck.y) * 1.3) < 20;

export function drawPuck(ctx, dpr, puck) {
  const t = puck.t;
  const p = Math.min(1, t / SLIDE);
  const still = Math.max(0, t - SLIDE);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // the two grooves it cuts in the ice on the way, fading once it has stopped
  const fade = 1 - Math.min(1, still / 1.4);
  if (fade > 0) {
    const back = Math.max(0, p - 0.45);
    ctx.lineCap = 'butt'; // (joined end to end: round ends would bead where they overlap)
    for (const side of [-3.4, 3.4]) {
      let was = along(puck, back);
      for (let i = 1; i <= 16; i++) {
        const is = along(puck, back + ((p - back) * i) / 16);
        const a = (i / 16) * fade;
        for (const [colour, wide] of [[`rgba(90,185,255,${0.55 * a})`, 2.6], [`rgba(255,255,255,${a})`, 1]]) {
          ctx.strokeStyle = colour;
          ctx.lineWidth = wide;
          ctx.beginPath();
          ctx.moveTo(was[0], was[1] + side);
          ctx.lineTo(is[0], is[1] + side);
          ctx.stroke();
        }
        was = is;
      }
    }
    ctx.lineCap = 'round';
  }

  ctx.translate(puck.x, puck.y);
  // a cold blue glow on the ice under it, breathing slowly
  const beat = 0.5 + 0.5 * Math.sin(t * 2.4);
  const glow = ctx.createRadialGradient(0, 1, 2, 0, 1, 24 + beat * 4);
  glow.addColorStop(0, 'rgba(70,190,255,0.75)');
  glow.addColorStop(1, 'rgba(70,190,255,0)');
  ctx.save();
  ctx.scale(1, 0.62);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 1.6, 24 + beat * 4, 0, TAU);
  ctx.fill();
  ctx.restore();

  // once it has stopped, a snowflake of frost turns round it (press me)
  const grown = Math.min(1, still / 0.5);
  if (grown > 0) {
    ctx.strokeStyle = `rgba(40,140,235,${0.8 * grown})`;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = still * 0.5 + (i / 6) * TAU;
      const spot = (r, off) => [Math.cos(a + off) * r * grown, 1 + Math.sin(a + off) * r * 0.6 * grown];
      ctx.moveTo(...spot(11, 0));
      ctx.lineTo(...spot(19, 0));
      for (const side of [-1, 1]) {
        ctx.moveTo(...spot(15, 0));
        ctx.lineTo(...spot(18.4, 0.17 * side));
      }
    }
    ctx.stroke();
  }

  // chips of ice thrown forward as it brakes
  const spray = (t - SLIDE * 0.6) / 0.8;
  if (spray > 0 && spray < 1) {
    ctx.fillStyle = `rgba(150,215,255,${1 - spray})`;
    for (let i = 0; i < 9; i++) {
      const a = -0.95 + i * 0.24;
      const far = 8 + (14 + (i % 3) * 6) * spray;
      star(ctx, Math.cos(a) * far, Math.sin(a) * far * 0.7 - Math.sin(spray * Math.PI) * (3 + (i % 2) * 4), 4, 3 * (1 - spray) + 0.6, 1, i);
      ctx.fill();
    }
  }

  // the puck: a fat black disc with a bright blue band round it and a flake on top that turns as it goes
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 1.5;
  ctx.fillStyle = '#1d1e28';
  ctx.beginPath();
  ctx.ellipse(0, 2.2, 8.6, 4.8, 0, 0, Math.PI);
  ctx.ellipse(0, -2, 8.6, 4.8, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#4fd0ff';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(0, 0.2, 8.1, 4.6, 0, 0.12, Math.PI - 0.12);
  ctx.stroke();
  ctx.fillStyle = '#343746';
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(0, -2, 8.6, 4.8, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  const turn = (puck.x - puck.from) * 0.07 + still * 0.8;
  ctx.strokeStyle = '#a9ecff';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = turn + (i / 3) * Math.PI;
    ctx.moveTo(-Math.cos(a) * 4.8, -2 - Math.sin(a) * 2.6);
    ctx.lineTo(Math.cos(a) * 4.8, -2 + Math.sin(a) * 2.6);
  }
  ctx.stroke();

  // and, stopped, three little glints circling above it
  if (grown > 0) {
    for (let i = 0; i < 3; i++) {
      const a = still * 1.3 + (i / 3) * TAU;
      const size = (3.2 + Math.sin(still * 2.6 + i * 2.1)) * grown;
      star(ctx, Math.cos(a) * 14, -7 + Math.sin(a) * 6, 4, size, size * 0.3);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#2f9df0';
      ctx.lineWidth = 0.9;
      ctx.fill();
      ctx.stroke();
    }
  }
}
