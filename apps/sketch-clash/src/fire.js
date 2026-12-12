// Fire on the field: trees catch fire from flame and burn to a charred trunk (water protects them), and a unit that is on fire runs for the
// nearest water, which puts it out.
import { award, streak } from './achievements.js?v=468';
import { FEET } from './config.js?v=468';

const WATER = 1;
export const TREE_BURN = 6.5; // seconds a tree burns; then it stays as a charred trunk
const SPREAD_EVERY = 0.6;
const SPREAD_REACH = 40; // a burning tree sets the trees (and anyone) this close to its foot alight
const SPRINT = 1.7;

// a tree standing in water, or on its bank in the water, can't burn
export function treeWet(world, p) {
  const T = world.terrain;
  return !!(T.at(p.x, p.y - 1) & WATER);
}

export function igniteTree(world, p, src) {
  if (p.dead || p.type !== 'tree' || p.char || p.fire !== undefined || treeWet(world, p)) return;
  award('forestfire');
  streak('scorched', world.clock, 12, 10);
  p.fire = 0;
  p.fireSrc = src || null;
  p.spreadT = 0.3;
}

export function stepTreeFire(world, dt) {
  for (const p of world.props) {
    if (p.dead || p.fire === undefined) continue;
    if (treeWet(world, p)) {
      p.fire = undefined; // water was drawn under it: out
      continue;
    }
    p.fire += dt;
    if (p.fire >= TREE_BURN) {
      p.fire = undefined; // burnt out: what is left stays
      p.char = true;
      continue;
    }
    p.spreadT -= dt;
    if (p.spreadT > 0) continue;
    p.spreadT = SPREAD_EVERY;
    const fx = p.x;
    const fy = p.y;
    for (const o of world.props) {
      if (o === p || o.dead || o.type !== 'tree' || o.char || o.fire !== undefined) continue;
      const dd = Math.hypot(o.x - fx, (o.y - fy) * 1.3);
      if (dd < SPREAD_REACH && Math.random() < 0.5) igniteTree(world, o, p.fireSrc);
    }
    for (const u of world.units) {
      if (u.dead || u.buried || u.def.flying || u.alt > 0.5 || u.inWater) continue;
      if (Math.hypot(u.x - fx, u.y + FEET - fy) < 26) {
        u.burn = Math.max(u.burn || 0, 2.5);
        u.burnSrc = p.fireSrc;
      }
    }
  }
}

// is there any water on the map (looked up again only when the terrain changes)
function hasWater(world) {
  const T = world.terrain;
  if (world.waterVer !== T.version) {
    world.waterVer = T.version;
    world.hasWater = false;
    for (let i = 0; i < T.mask.length; i++) {
      if (T.mask[i] & WATER) {
        world.hasWater = true;
        break;
      }
    }
  }
  return world.hasWater;
}

// the nearest water to a point, found by looking in wider and wider rings
function nearestWater(world, x, y) {
  const T = world.terrain;
  const far = Math.hypot(world.w, world.h);
  for (let r = 6; r < far; r += 8) {
    const n = Math.max(12, Math.ceil(r / 5));
    for (let a = 0; a < n; a++) {
      const t = (a / n) * Math.PI * 2;
      const px = x + Math.cos(t) * r;
      const py = y + Math.sin(t) * r;
      if (px < 14 || px > world.w - 14 || py < 24 || py > world.h - 24) continue;
      if (T.at(px, py) & WATER) return [px, py - FEET];
    }
  }
  return null;
}

// a unit on fire drops everything and sprints for the nearest water; the water puts it out. True if it did.
export function fleeFire(world, u, dt) {
  const d = u.def;
  if (!(u.burn > 0) || u.inWater) return false;
  if (d.flying || u.alt > 0.5 || u.buried || u.perch || u.leap || d.waterOnly || d.robot || d.mega || d.kind === 'chimera' || d.kind === 'gator') return false;
  if (!hasWater(world)) return false;
  u.fleeT = (u.fleeT || 0) - dt;
  if (u.fleeT <= 0 || !u.fleeTo) {
    u.fleeT = 0.4;
    u.fleeTo = nearestWater(world, u.x, u.y + FEET);
  }
  if (!u.fleeTo) return false;
  const dx = u.fleeTo[0] - u.x;
  const dy = u.fleeTo[1] - u.y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = d.speed * (u.speedMul || 1) * SPRINT;
  if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
  u.x += (dx / dist) * speed * dt;
  u.y += (dy / dist) * speed * dt;
  u.moving = true;
  u.anim += dt * 7.3 * SPRINT;
  u.firing = false;
  u.laser = false;
  u.burstLeft = 0;
  u.pose = Math.min(1, (u.pose || 0) + dt * 6);
  return true;
}
