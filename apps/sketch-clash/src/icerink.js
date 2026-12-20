// The Goalie's secret: paint enough of the field with ice and a puck slides out on to it. Pressing the puck brings him out.
import { TAU } from './config.js?v=689';
import { ICE, TerrainMap } from './terrain.js?v=689';
import { OUT } from './sprites.js?v=689';

export const RINK_NEEDED = 0.3; // how much of the field has to be ice for the puck to come
const RINK_KEPT = 0.2; // (it stays until less than this is left)
const SLIDE = 1.8; // seconds it takes to slide in

export const makePuck = () => ({ on: false, checkT: 0, t: 0, x: 0, y: 0, from: 0, to: 0, seen: '', share: 0 });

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
      if (share < RINK_KEPT || !(world.terrain.at(puck.to, puck.y) & ICE)) puck.on = false;
    } else if (share >= RINK_NEEDED) {
      const spot = restingSpot(world);
      if (spot) Object.assign(puck, { on: true, t: 0, from: -14, to: spot[0], x: -14, y: spot[1] });
    }
  }
  if (!puck.on) return;
  puck.t += dt;
  const p = Math.min(1, puck.t / SLIDE);
  puck.x = puck.from + (puck.to - puck.from) * (1 - (1 - p) ** 3); // (fast, then gliding to a stop)
}

export const puckUnder = (puck, x, y) => puck.on && Math.hypot(x - puck.x, (y - puck.y) * 1.3) < 20;

export function drawPuck(ctx, dpr, puck) {
  ctx.setTransform(dpr, 0, 0, dpr, puck.x * dpr, puck.y * dpr);
  // once it has stopped, a slow soft ring says it can be pressed
  if (puck.t > SLIDE) {
    const beat = 0.5 + 0.5 * Math.sin((puck.t - SLIDE) * 2.4);
    ctx.strokeStyle = `rgba(47,140,240,${0.25 + 0.3 * beat})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 1, 12 + beat * 2, 7.5 + beat * 1.3, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.lineJoin = 'round';
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 1.4;
  // its side, then its top
  ctx.fillStyle = '#23232c';
  ctx.beginPath();
  ctx.ellipse(0, 1.8, 7, 3.9, 0, 0, Math.PI);
  ctx.ellipse(0, -1.2, 7, 3.9, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#41414f';
  ctx.beginPath();
  ctx.ellipse(0, -1.2, 7, 3.9, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  // a glint that turns as it slides
  const turn = puck.x * 0.09;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(Math.cos(turn) * 3.8, -1.2 + Math.sin(turn) * 1.9, 1.5, 0.9, 0, 0, TAU);
  ctx.fill();
}
