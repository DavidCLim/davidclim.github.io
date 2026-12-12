// A robot won't step into water if there is another way, and a straight line to where he is going often runs into it. So when he is stopped by water he looks
// for the way round: a breadth-first search over a coarse map of dry ground, to the reachable spot that is nearest to where he wants
// to be. `detour` gives the points to walk through, an empty list if he is there already, or null when no dry way leads there.
import { FEET } from './config.js?v=447';
import { WATER, WALL } from './terrain.js?v=447';

const CELL = 5; // (the same as the terrain's own, so a cell that looks dry to the search is dry underfoot)

// (re)built whenever the terrain changes: 1 where a foot can stand
function dryGrid(world) {
  const T = world.terrain;
  let g = world.dryMap;
  if (!g || g.ver !== T.version || g.w !== world.w || g.h !== world.h) {
    const cols = Math.ceil(world.w / CELL);
    const rows = Math.ceil(world.h / CELL);
    const data = new Uint8Array(cols * rows);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) data[j * cols + i] = T.at((i + 0.5) * CELL, (j + 0.5) * CELL) & (WATER | WALL) ? 0 : 1;
    }
    g = world.dryMap = { ver: T.version, w: world.w, h: world.h, cols, rows, data };
  }
  return g;
}

const NEIGH = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

// goal: {x, y} in unit coordinates.
export function detour(world, u, goal) {
  const g = dryGrid(world);
  const { cols, rows, data } = g;
  const col = (x) => Math.max(0, Math.min(cols - 1, Math.floor(x / CELL)));
  const row = (y) => Math.max(0, Math.min(rows - 1, Math.floor(y / CELL)));
  const sx = col(u.x);
  const sy = row(u.y + FEET);
  const gx = goal.x;
  const gy = goal.y + FEET;
  const prev = new Int32Array(cols * rows).fill(-2);
  const start = sy * cols + sx;
  prev[start] = -1;
  const queue = [start];
  let best = start;
  let bestD = Infinity;
  for (let qi = 0; qi < queue.length; qi++) {
    const c = queue[qi];
    const cx = c % cols;
    const cy = (c - cx) / cols;
    const d = (cx * CELL + CELL / 2 - gx) ** 2 + (cy * CELL + CELL / 2 - gy) ** 2;
    if (d < bestD) {
      bestD = d;
      best = c;
    }
    for (const [dx, dy] of NEIGH) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const n = ny * cols + nx;
      if (prev[n] !== -2 || !data[n]) continue;
      if (dx && dy && !(data[cy * cols + nx] && data[ny * cols + cx])) continue; // (no cutting a corner of the water)
      prev[n] = c;
      queue.push(n);
    }
  }
  // where he wants to be is dry ground that no dry way leads to: water cuts him off from it completely (if it is in the water, he just goes as near as he can)
  const goalCell = row(gy) * cols + col(gx);
  if (data[goalCell] && prev[goalCell] === -2) return null;
  if (best === start) return [];
  // walk back from the best cell to the start; the route is the cells on the way, as unit coordinates
  const path = [];
  for (let c = best; c !== -1; c = prev[c]) path.push(c);
  path.reverse();
  return path.slice(1).map((c) => {
    const cx = c % cols;
    return { x: cx * CELL + CELL / 2, y: ((c - cx) / cols) * CELL + CELL / 2 - FEET };
  });
}
