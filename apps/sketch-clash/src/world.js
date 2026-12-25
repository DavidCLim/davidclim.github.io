import { LUCK_WAVE, LIMPY_THROW, limpyThrowAt, SPECIES, SECRETS, MAGICS, GAZE_WEIGHTS, TAU, FEET, ZAP_TIME } from './config.js?v=780';
import { airLift } from './lift.js?v=780';
import { TerrainMap, WALL, WATER } from './terrain.js?v=780';
import { resetZordFx, zordIgnite, zordBreath, zordDeath, stepZordSalvo, stepZordBeam, stepZordSwipe, stepZordFx, moveBeamPuff } from './zordfx.js?v=780';
import { resetGibbonFx, stepGibbon, stepGibbonFx } from './gibbonfx.js?v=780';
import { resetGatorFx, stepGator, stepGatorFx } from './gator.js?v=780';
import { stepChimera, chimeraIgnite, chimeraBreath, resetChimeraFx, stepChimeraFx } from './chimera.js?v=780';
import { resetGatlingFx, gatlingVolley, gatlingShot, gatlingImpact, gatlingCookOff, stepGatlingFx } from './gatlingfx.js?v=780';
import { installBeasts } from './beasts.js?v=780';
import { resetBubbleFx, stepBubbleWitch, stepBubbleFx, soapSoak } from './bubble.js?v=780';
import { resetMalfFx, stepMalf, stepMalfFx, queueBoom } from './malf.js?v=780';
import { resetShieldFx, stepShield, stepShieldFx, findShields, shieldCross, shieldHit } from './shield.js?v=780';
import { resetDrillFx, stepDrill, stepDrillFx } from './drill.js?v=780';
import { resetMagicianFx, stepMagician, stepDouble, stepMagicianFx, popDouble } from './magician.js?v=780';
import { resetMoneyFx, stepMoneyman, stepMoneyFx } from './money.js?v=780';
import { resetSaltFx, stepSaltbeard, stepSaltFx } from './saltbeard.js?v=780';
import { resetGenieFx, stepGenie, stepGenieFx, popLamp, sandSoak } from './genie.js?v=780';
import { forgetTricks } from './warp.js?v=780';
import { has as adminHas, stepAdmin, sizeOf } from './admin.js?v=780';
import { queueBlowUp, drain } from './tricks.js?v=780';
import { stepGizard, stepGizardFx, strikeLamp, lampAtPoint } from './gizard.js?v=780';
import { resetGizardFx } from './gizard_moves.js?v=780';
import { stepSnooze, stepDoze, stepPillows } from './snooze.js?v=780';
import { stepGoalie, stepSlapPucks } from './goalie.js?v=780';
import { resetDruidFx, stepDruid, stepDruidFx, findWalls } from './druid.js?v=780';
import { resetGravityFx, stepGravity, stepGravityFx } from './gravity.js?v=780';
import { resetBardFx, stepBard, stepBardFx } from './bard.js?v=780';
import { resetVampireFx, stepVampire, stepVampireFx } from './vampire.js?v=780';
import { resetVoltFx, stepVolt, stepVoltFx } from './volt.js?v=780';
import { stepZombie } from './abuse.js?v=780';
import { igniteTree, stepTreeFire, fleeFire } from './fire.js?v=780';
import { initSafe, resetSafe, stepSafe, safeTarget, safeHit, safeFlame, safeBlast } from './safe.js?v=780';
import { resetMagnetFx, findMagnets, stepMagnet, stepMagnetFx, stepUnarmed, magnetCatch, blockCross, blockHit, magnetSoak, scatterScrap } from './magnet.js?v=780';

export const CELL = 32;
const SEP_CELL = 20;
const GHOST_LIFE = 1.5;

function pickGaze() {
  let r = Math.random();
  for (let i = 0; i < GAZE_WEIGHTS.length; i++) {
    r -= GAZE_WEIGHTS[i];
    if (r <= 0) return i;
  }
  return 0;
}

// The sniper's own idle routine: what he does while nobody is around.
// [kind, weight, min seconds, max seconds]
const SNIPER_IDLES = [
  ['rest', 0.25, 1.4, 3],
  ['scan', 0.3, 2.6, 3.8],
  ['tip', 0.15, 1.2, 1.6],
  ['scope', 0.2, 2.2, 3],
  ['blink', 0.1, 0.5, 0.7],
];

function pickSniperIdle(prev) {
  let total = 0;
  for (const k of SNIPER_IDLES) if (k[0] !== prev || k[0] !== 'rest') total += k[1];
  let r = Math.random() * total;
  for (const [kind, w, lo, hi] of SNIPER_IDLES) {
    if (kind === prev && kind === 'rest') continue;
    r -= w;
    if (r <= 0) return { kind, dur: lo + Math.random() * (hi - lo) };
  }
  return { kind: 'rest', dur: 2 };
}

// Fortune (def.charmed): every attack from the common units just misses him; only the secret units connect
function touchesFortune(src) {
  return !!src && (SECRETS.has(src.species) || MAGICS.has(src.species)); // (the secret units and the magics)
}
function missesFor(o, src) {
  return !!o.def.charmed && !touchesFortune(src);
}
// A blast aimed at Fortune goes past him: where would it go off instead? (null if he isn't in it)
function blastPast(world, x0, y0, x1, y1, radius, owner) {
  if (![x0, y0, x1, y1].every(Number.isFinite)) return null;
  const hit = world.units.some((c) => !c.dead && missesFor(c, owner) && (c.x - x1) ** 2 + (c.y - y1) ** 2 <= (radius + c.def.radius) ** 2);
  if (!hit) return null;
  const dl = Math.hypot(x1 - x0, y1 - y0) || 1;
  const away = Math.min(220, Math.max(radius + 30, dl));
  return { x: clamp(x1 + ((x1 - x0) / dl) * away, 0, world.w), y: clamp(y1 + ((y1 - y0) / dl) * away, 0, world.h) };
}
function segDist2(ax, ay, bx, by, px, py) {
  const abx = bx - ax;
  const aby = by - ay;
  const len2 = abx * abx + aby * aby;
  let t = len2 ? ((px - ax) * abx + (py - ay) * aby) / len2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const dx = ax + abx * t - px;
  const dy = ay + aby * t - py;
  return dx * dx + dy * dy;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// Every unit belongs to a "side" and only ever fights other sides. In
// free-for-all a side is a species, so a lone species has nobody to fight
// and just stands there; with two species they fight each other. In team
// battle a side is a team (red / blue) and units stay idle until the
// battle is started.
//
// Unit positions are the body centre; sprites are drawn with their feet
// FEET pixels below it. `aim` is the rifle angle in the unit's own
// (facing-mirrored) space.
const SNIPER_BULLET_SPEED = 1500; // world units per second

export class World {
  constructor() {
    this.lammy = false; // Lammy Mode on: the old, softer crowd physics
    this.units = [];
    this.bullets = [];
    this.sparks = [];
    this.ghosts = [];
    this.streaks = []; // sniper shot trails
    this.puffs = []; // gun smoke
    this.casings = []; // ejected shells
    this.rockets = []; // the Jet Trooper's
    this.flames = []; // flamethrower stream
    resetZordFx(this);
    resetGatlingFx(this);
    resetGibbonFx(this);
    resetGatorFx(this);
    resetChimeraFx(this);
    resetMalfFx(this);
    resetShieldFx(this);
    resetDrillFx(this);
    resetMagnetFx(this);
    resetVoltFx(this);
    this.bombs = []; // grenades in the air
    this.arrows = []; // arrows in the air
    this.blasts = []; // explosions
    this.debris = []; // headgear thrown by blasts
    this.groups = []; // Roman blocks marching in formation
    this.corpses = []; // units knocked over, seeing stars, before the ghost takes over
    this.terrain = new TerrainMap(); // painted wall / water / ice
    this.props = []; // mines, barrels, trees
    this.orbs = []; // the wizard's bolts
    this.bursts = []; // where they burst
    this.arcs = []; // and his chain lightning
    resetMagicianFx(this);
    resetMoneyFx(this);
    resetSaltFx(this);
    resetGenieFx(this);
    resetGizardFx(this);
    resetDruidFx(this);
    resetGravityFx(this);
    resetBardFx(this);
    resetVampireFx(this);
    resetBubbleFx(this); // the Bubble Witch's bubbles
    this.rises = []; // the fallen getting back up as zombies
    this.sfx = null; // sound hook: (name, x)
    this.onArrowLand = null;
    this.time = 0; // seconds since the battle started
    this.clock = 0; // always-running clock
    this.volley = {}; // side -> when its archers last started a volley
    this.stats = null; // team battle record, see beginBattle()
    this.onDebrisLand = null;
    this.speciesCounts = {};
    this.sideSpecies = {}; // side -> how many of each unit it has
    this.mode = 'free'; // 'free' | 'team'
    this.started = false;
    this.grids = new Map(); // side -> targeting grid
    this.enemyGrids = new Map(); // side -> grids of every other occupied side
    this.counts = {};
    this.centroids = new Map();
    this.centroidT = 0;
    this.anyDead = false;
    this.nextId = 1;
    this.onDeath = null;
    initSafe(this);
    this.resize(800, 600);
  }

  makeCells() {
    return Array.from({ length: this.cols * this.rows }, () => []);
  }

  resize(w, h) {
    this.w = w;
    this.h = h;
    this.cols = Math.ceil(w / CELL) + 1;
    this.rows = Math.ceil(h / CELL) + 1;
    for (const side of this.grids.keys()) this.grids.set(side, this.makeCells());
    this.sepCols = Math.ceil(w / SEP_CELL) + 1;
    this.sepRows = Math.ceil(h / SEP_CELL) + 1;
    this.sepHead = new Int32Array(this.sepCols * this.sepRows);
    this.sepNext = new Int32Array(0);
    this.terrain.resize(w, h);
  }

  // Arranges freshly painted units into a rectangular block: they glide into
  // a tidy grid (cells sx by sy, rows running along `ang`) and later march
  // together until the enemy gets close, then break off to fight.
  formRectangle(list, ang, sx, sy) {
    const units = list.filter((u) => !u.dead && !u.form);
    const n = units.length;
    if (n < 2) return;
    let cx = 0;
    let cy = 0;
    for (const u of units) {
      cx += u.x;
      cy += u.y;
    }
    cx /= n;
    cy /= n;
    let sxx = 0;
    let syy = 0;
    let sxy = 0;
    for (const u of units) {
      sxx += (u.x - cx) ** 2;
      syy += (u.y - cy) ** 2;
      sxy += (u.x - cx) * (u.y - cy);
    }
    const mid = (sxx + syy) / 2;
    const dev = Math.sqrt(((sxx - syy) / 2) ** 2 + sxy * sxy);
    const elong = Math.sqrt((mid + dev) / Math.max(mid - dev, 1e-6));
    ang = elong > 1.7 ? 0.5 * Math.atan2(2 * sxy, sxx - syy) : 0;
    const ux = Math.cos(ang);
    const uy = Math.sin(ang);
    let minA = Infinity;
    let maxA = -Infinity;
    let minB = Infinity;
    let maxB = -Infinity;
    for (const u of units) {
      const a = (u.x - cx) * ux + (u.y - cy) * uy;
      const b = -(u.x - cx) * uy + (u.y - cy) * ux;
      minA = Math.min(minA, a);
      maxA = Math.max(maxA, a);
      minB = Math.min(minB, b);
      maxB = Math.max(maxB, b);
    }
    const aspect = clamp((maxA - minA + sx) / (maxB - minB + sy), 0.5, 8);
    const cols = Math.max(1, Math.round(Math.sqrt(n * aspect * (sy / sx))));
    const rows = Math.ceil(n / cols);
    // slots in reading order, the last row possibly short
    const slots = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols && slots.length < n; c++) {
        slots.push({ lx: (c - (cols - 1) / 2) * sx, ly: (r - (rows - 1) / 2) * sy });
      }
    }
    // Fill the ranks so nobody has far to walk: order the Romans across the block,
    // cut that into rows of `cols`, and order each row along the block.
    const proj = (u) => ({
      a: (u.x - cx) * ux + (u.y - cy) * uy,
      b: -(u.x - cx) * uy + (u.y - cy) * ux,
    });
    const keyed = units.map((u) => ({ u, ...proj(u) }));
    keyed.sort((p, q) => p.b - q.b);
    const ordered = [];
    for (let r = 0; r < rows; r++) {
      const row = keyed.slice(r * cols, (r + 1) * cols);
      row.sort((p, q) => p.a - q.a);
      for (const k of row) ordered.push(k.u);
    }
    units.length = 0;
    units.push(...ordered);
    slots.sort((p, q) => (p.ly !== q.ly ? p.ly - q.ly : p.lx - q.lx));
    // the block must sit inside the field (and on its own team's half)
    const half = this.w / 2;
    let ax = cx;
    let ay = cy;
    const reach = Math.hypot((cols * sx) / 2, (rows * sy) / 2);
    ax = clamp(ax, 14 + reach * 0.7, this.w - 14 - reach * 0.7);
    ay = clamp(ay, 24 + reach * 0.7, this.h - 24 - reach * 0.7);
    const team = units[0].team;
    if (team === 'red') ax = Math.min(ax, half - 10 - reach * 0.7);
    if (team === 'blue') ax = Math.max(ax, half + 10 + reach * 0.7);
    const g = { ax, ay, ux, uy, ang, members: units, engaged: false, anchor: { x: ax, y: ay, side: units[0].side, marchTarget: null } };
    units.forEach((u, i) => {
      // a quick snap into place (about half a second), eased out
      u.form = { g, lx: slots[i].lx, ly: slots[i].ly, snap: { t: 0, x: u.x, y: u.y } };
    });
    this.groups.push(g);
  }

  formSlot(u) {
    const { g, lx, ly } = u.form;
    return { x: g.ax + lx * g.ux - ly * g.uy, y: g.ay + lx * g.uy + ly * g.ux };
  }

  // Glide toward the slot. True while the unit is still holding formation.
  formStep(u, dt) {
    const f = u.form;
    if (!f) return false;
    if (f.g.engaged) {
      u.form = null;
      return false;
    }
    const s = this.formSlot(u);
    if (f.snap) {
      // walking into the ranks at a steady walk (the video takes about two seconds
      // to turn a painted blob into a grid), easing off as each Roman arrives
      const dx = s.x - u.x;
      const dy = s.y - u.y;
      const d = Math.hypot(dx, dy);
      if (d <= 0.8) {
        f.snap = null;
        return true;
      }
      const sp = Math.min(40, 6 + d * 1.9);
      const m = Math.min(d, sp * dt);
      u.x += (dx / d) * m;
      u.y += (dy / d) * m;
      if (Math.abs(dx) > 0.3) u.facing = dx > 0 ? 1 : -1;
      u.moving = d > 1.4;
      return true;
    }
    const dx = s.x - u.x;
    const dy = s.y - u.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.6) {
      // the ranks follow their places with a little lag, so a turning block flexes
      const m = Math.min(d, u.def.speed * 1.5 * dt);
      u.x += (dx / d) * m;
      u.y += (dy / d) * m;
      u.moving = true;
    }
    return true;
  }

  // Each block marches on the nearest enemy and dissolves when one gets close.
  // A Roman block keeps its rectangle: it turns (slowly) so one side squares up
  // to the enemy, marches on it as a single body, and its soldiers jab from
  // their places. Only a soldier with an enemy right up against him leaves the
  // ranks to fight.
  stepGroups(dt) {
    let any = false;
    for (const g of this.groups) {
      g.members = g.members.filter((m) => !m.dead && m.form && m.form.g === g);
      if (!g.members.length) {
        g.dead = true;
        any = true;
        continue;
      }
      if (!this.live) continue;
      for (const m of g.members) {
        const t = m.target;
        // an enemy within ~45 units and a Roman stops holding his place (the
        // video's blocks start to come apart about a body-length before contact)
        if (t && !t.dead && Math.hypot(t.x - m.x, t.y - m.y) < 45) {
          m.form = null;
          if (g.dissolveT === undefined) g.dissolveT = 0.9;
        }
      }
      if (g.dissolveT !== undefined) {
        g.dissolveT -= dt;
        if (g.dissolveT <= 0) for (const m of g.members) m.form = null;
      }
      g.members = g.members.filter((m) => m.form);
      if (!g.members.length) {
        g.dead = true;
        any = true;
        continue;
      }
      g.anchor.x = g.ax;
      g.anchor.y = g.ay;
      const mp = this.marchPoint(g.anchor);
      if (mp) {
        const dx = mp.x - g.ax;
        const dy = mp.y - g.ay;
        const d = Math.hypot(dx, dy) || 1;
        // turn the nearest of the block's four sides toward the enemy
        const phi = Math.atan2(dy, dx);
        let best = Infinity;
        for (let k = 0; k < 4; k++) {
          let diff = phi - (g.ang + (k * Math.PI) / 2);
          while (diff > Math.PI) diff -= TAU;
          while (diff < -Math.PI) diff += TAU;
          if (Math.abs(diff) < Math.abs(best)) best = diff;
        }
        g.ang += clamp(best, -0.35 * dt, 0.35 * dt);
        g.ux = Math.cos(g.ang);
        g.uy = Math.sin(g.ang);
        // a slow, steady march (about 25 units a second) that quickens to a run
        // of ~44 once the enemy is within ~100 units
        const near = this.nearestEnemy(g.anchor);
        const nd = near ? Math.hypot(near.x - g.ax, near.y - g.ay) : Infinity;
        const sp = 25 + 19 * clamp((170 - nd) / 70, 0, 1);
        g.ax += (dx / d) * sp * dt;
        g.ay += (dy / d) * sp * dt;
        for (const m of g.members) if (Math.abs(dx) > 4) m.facing = dx > 0 ? 1 : -1;
      }
    }
    if (any) this.groups = this.groups.filter((g) => !g.dead);
  }

  // Team battle: remember who is on the field, then time the fight.
  beginBattle() {
    const initial = { red: {}, blue: {} };
    for (const u of this.units) {
      if (u.dead || !u.team || u.def.double) continue;
      initial[u.team][u.species] = (initial[u.team][u.species] || 0) + 1;
    }
    this.time = 0;
    this.stats = {
      initial,
      deaths: [],
      samples: [[0, this.countTeam('red'), this.countTeam('blue')]],
      sampleT: 0.25,
      duration: 0,
      final: null,
    };
  }

  countTeam(team) {
    let n = 0;
    for (const u of this.units) if (!u.dead && u.team === team && !u.def.double) n++;
    return n;
  }

  endBattle() {
    const st = this.stats;
    if (!st || st.final) return;
    st.duration = this.time;
    st.samples.push([this.time, this.countTeam('red'), this.countTeam('blue')]);
    const final = { red: {}, blue: {} };
    for (const u of this.units) {
      if (u.dead || !u.team || u.def.double) continue;
      final[u.team][u.species] = (final[u.team][u.species] || 0) + 1;
    }
    st.final = final;
  }

  get live() {
    return this.mode === 'free' || this.started;
  }

  // `team` is only meaningful in team battle (null in free-for-all).
  // some are one of a kind: no second one while the first is still standing
  atLimit(species) {
    return !!SPECIES[species].def.unique && this.units.some((u) => u.species === species && !u.dead);
  }

  addUnit(species, team, x, y) {
    const def = SPECIES[species].def;
    const side = this.mode === 'team' ? team : def.faction || species;
    if (!this.grids.has(side)) this.grids.set(side, this.makeCells());
    const u = {
      id: this.nextId++,
      species,
      def,
      team: this.mode === 'team' ? team : null,
      side,
      x,
      y,
      hp: def.hp,
      facing: team === 'red' ? 1 : team === 'blue' ? -1 : Math.random() < 0.5 ? 1 : -1,
      speedMul: 0.9 + Math.random() * 0.2,
      target: null,
      marchTarget: null,
      retargetT: Math.random() * 0.3,
      burstLeft: 0,
      burstT: 0,
      cdT: Math.random() * 1.2,
      aim: 0,
      pose: 0, // 0 = standing around, 1 = ready to fight
      gaze: pickGaze(),
      gazeT: Math.random() * 2,
      breath: Math.random() * 10,
      prone: 0, // sniper: 0 standing .. 1 lying down
      aimT: 0, // sniper: time spent lined up on the current shot
      laser: false, // sniper: red laser on the target
      recoil: 0,
      idleKind: 'rest', // sniper idle routine
      idleT: Math.random() * 1.5,
      idleDur: 1.5,
      flash: 0,
      hit: 0,
      anim: Math.random() * 4,
      moving: false,
      dead: false,
      form: null, // formation slot, see formRectangle()
      firing: false, // flamethrower: spraying
      burn: 0, // seconds left on fire
      burnTick: 0,
      kx: 0, // knockback velocity
      ky: 0,
      atk: 0, // melee swing / lance thrust, 1 -> 0
      atkHit: false,
      swing: 1,
      strafeDir: 1,
      drawT: 0, // archer: time spent drawing the bow
      reloadT: 0, // archer: the bow is empty until the next arrow is nocked
      aimHold: 0, // archer: how long the bow stays raised after a shot
      starT: Math.random() * 1.2, // ninja: time to the next throwing star
      throwT: 0, // grenadier: throwing animation
      charge: 0, // cavalry: how fast it is galloping
      retreatT: 0,
      dirx: 1,
      diry: 0,
      inWater: true,
      dashCd: 0, // ninja: time until the next dash
      dashing: false,
      dustAcc: 0,
      castT: 0, // mage / necromancer casting
      stun: 0,
      slip: 0, // swept off its feet, as on the original's banana peel
      poison: 0,
      slow: 0, // frozen by a frost bolt
      iv: null, // sliding velocity on ice
      owner: null, // a skeleton's necromancer
      small: false,
    };
    if (def.lamp) u.lamped = true; // (a Genie is put down inside his lamp)
    this.units.push(u);
    return u;
  }

  // everything in the air or lying about, and every effect still going
  clearFlight() {
    this.bullets = [];
    this.sparks = [];
    this.ghosts = [];
    this.streaks = [];
    this.puffs = [];
    this.casings = [];
    this.flames = [];
    this.rockets = [];
    this.bombs = [];
    this.arrows = [];
    this.blasts = [];
    this.debris = [];
    this.corpses = [];
    this.orbs = [];
    this.bursts = [];
    this.arcs = [];
    this.rises = [];
    this.havoc = null;
    resetZordFx(this);
    resetGatlingFx(this);
    resetGibbonFx(this);
    resetGatorFx(this);
    resetChimeraFx(this);
    resetMalfFx(this);
    resetShieldFx(this);
    resetDrillFx(this);
    resetMagnetFx(this);
    resetVoltFx(this);
    resetMagicianFx(this);
    resetMoneyFx(this);
    resetSaltFx(this);
    resetGenieFx(this);
    resetGizardFx(this);
    resetDruidFx(this);
    resetGravityFx(this);
    resetBardFx(this);
    resetVampireFx(this);
    resetBubbleFx(this);
  }

  clear() {
    if (this.admin) this.admin.meteors = [];
    this.adminUsed = false;
    this.fallen = [];
    if (this.admin) Object.assign(this.admin, { thrown: [], bolts: [], storm: 0, bossOn: false, craters: [], impacts: [], nuke: null, twisters: [], fx: [], gloom: 0, heat: 0, abuse: null });
    resetSafe(this);
    this.pillows = [];
    this.slapPucks = [];
    this.luckWaves = [];
    this.iceBits = [];
    this.stats = null;
    this.time = 0;
    this.units = [];
    this.props = [];
    this.clearFlight();
    forgetTricks(this);
    this.terrain.clear();
    this.groups = [];
    this.started = false;
    this.counts = {};
    this.speciesCounts = {};
    this.sideSpecies = {};
    this.centroids.clear();
  }

  cellCol(x) {
    const c = (x / CELL) | 0;
    return c < 0 ? 0 : c >= this.cols ? this.cols - 1 : c;
  }

  cellRow(y) {
    const r = (y / CELL) | 0;
    return r < 0 ? 0 : r >= this.rows ? this.rows - 1 : r;
  }

  rebuild() {
    for (const cells of this.grids.values()) {
      for (let i = 0; i < cells.length; i++) cells[i].length = 0;
    }
    this.counts = {};
    this.speciesCounts = {};
    this.sideSpecies = {};
    const held = new Set(); // the sides with anyone on them
    for (const u of this.units) {
      if (u.dead) continue;
      const home = u.clan ?? u.side; // (in the admin's Rage everyone has a side of their own: havoc.js)
      held.add(u.side);
      if (!u.def.double) {
        this.speciesCounts[u.species] = (this.speciesCounts[u.species] || 0) + 1;
        const mine = this.sideSpecies[home] || (this.sideSpecies[home] = {});
        mine[u.species] = (mine[u.species] || 0) + 1;
      }
      // (one tunnelling underground is in nobody's sight or reach)
      if (!u.buried) this.grids.get(u.side)[this.cellRow(u.y) * this.cols + this.cellCol(u.x)].push(u);
      this.counts[home] = (this.counts[home] || 0) + 1;
    }
    for (const p of this.props) {
      if (p.dead || p.scenery || (p.type !== 'barrel' && p.type !== 'tree' && p.type !== 'tower')) continue;
      this.speciesCounts[p.type] = (this.speciesCounts[p.type] || 0) + 1;
      if (this.mode !== 'team') continue;
      // (each team's counter lists its own: whoever put it down in a group, else whose half it stands on)
      const side = p.by || (p.x < this.w / 2 ? 'red' : 'blue');
      const mine = this.sideSpecies[side] || (this.sideSpecies[side] = {});
      mine[p.type] = (mine[p.type] || 0) + 1;
    }
    this.enemyGrids.clear();
    for (const side of this.grids.keys()) {
      const others = [];
      for (const [s, cells] of this.grids) if (s !== side && held.has(s)) others.push(cells);
      this.enemyGrids.set(side, others);
    }
  }

  computeCentroids() {
    const sum = new Map();
    for (const u of this.units) {
      if (u.dead || u.buried || u.cloaked) continue;
      let s = sum.get(u.side);
      if (!s) sum.set(u.side, (s = { x: 0, y: 0, n: 0 }));
      s.x += u.x;
      s.y += u.y;
      s.n++;
    }
    this.centroids.clear();
    for (const [side, s] of sum) this.centroids.set(side, { x: s.x / s.n, y: s.y / s.n });
  }

  findTarget(u) {
    const enemy = this.enemyGrids.get(u.side);
    if (!enemy || !enemy.length) return safeTarget(this, u);
    const sight = u.def.sight;
    const ccx = this.cellCol(u.x);
    const ccy = this.cellRow(u.y);
    const maxRing = Math.ceil(sight / CELL);
    let best = null;
    let bestD2 = sight * sight;
    for (let r = 0; r <= maxRing; r++) {
      const x0 = ccx - r;
      const x1 = ccx + r;
      const y0 = ccy - r;
      const y1 = ccy + r;
      for (let cy = y0; cy <= y1; cy++) {
        if (cy < 0 || cy >= this.rows) continue;
        const edgeRow = cy === y0 || cy === y1;
        const step = edgeRow ? 1 : (x1 - x0) || 1;
        for (let cx = x0; cx <= x1; cx += step) {
          if (cx < 0 || cx >= this.cols) continue;
          for (let g = 0; g < enemy.length; g++) {
            const cell = enemy[g][cy * this.cols + cx];
            for (let i = 0; i < cell.length; i++) {
              const o = cell[i];
              if (o.dead || o.buried || o.cloaked) continue;
              const dx = o.x - u.x;
              const dy = o.y - u.y;
              const d2 = dx * dx + dy * dy;
              if (d2 < bestD2) {
                bestD2 = d2;
                best = o;
              }
            }
          }
        }
      }
      if (best && bestD2 <= r * CELL * r * CELL) break;
    }
    return best || safeTarget(this, u);
  }

  nearestEnemy(u) {
    let best = null;
    let bestD2 = Infinity;
    for (const o of this.units) {
      if (o.side === u.side || o.dead || o.buried || o.cloaked) continue;
      const dx = o.x - u.x;
      const dy = o.y - u.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = o;
      }
    }
    return best;
  }

  // Nothing in sight: head for the middle of the nearest other side, then
  // for a specific straggler once close to it.
  marchPoint(u) {
    let best = null;
    let bestD2 = Infinity;
    for (const [side, c] of this.centroids) {
      if (side === u.side) continue;
      const dx = c.x - u.x;
      const dy = c.y - u.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = c;
      }
    }
    if (!best) return null;
    if (bestD2 > 70 * 70) return best;
    if (!u.marchTarget || u.marchTarget.dead) u.marchTarget = this.nearestEnemy(u);
    return u.marchTarget;
  }

  // Where the rifle swings from, in the world.
  rifleOrigin(u) {
    const d = u.def;
    if (d.prone && u.prone >= 0.5) return { x: u.x, y: u.y + d.prone.cy };
    return { x: u.x + u.facing * d.pivot.x, y: u.y + d.pivot.y };
  }

  // one puff of the game's fire, drifting at (vx, vy)
  jetFlame(x, y, vx, vy, k = 1, under = true) {
    this.flames.push({ x: x + (Math.random() - 0.5) * 1.6, y: y + (Math.random() - 0.5) * 1.2, vx: vx + (Math.random() - 0.5) * 14, vy: vy + (Math.random() - 0.5) * 12, age: 0, life: 0.28 + Math.random() * 0.1, size: 2.1 * k, grow: 4.6 * k, dark: Math.random() < 0.65, under });
  }

  // flames out of the back pods while walking (Robo Trooper) or boosting (the Juggernaut)
  thrust(u, dt) {
    const d = u.def;
    const on = d.thrusters === 'walk' ? u.moving : u.moving && u.chargeT > 0;
    if (!on) return;
    u.jetT = (u.jetT || 0) - dt;
    if (u.jetT > 0) return;
    u.jetT = 0.07;
    const k = d.thrusters === 'walk' ? d.scale || 1 : d.scale;
    const wide = d.bulk || 1;
    for (const [jx, jy] of d.jets || [[-33, -15], [-32, 11]]) {
      this.jetFlame(u.x + u.facing * jx * 0.31 * k * wide, u.y + FEET + (jy * 0.31 - FEET) * k, -u.facing * 48, 6, d.thrusters === 'walk' ? 0.62 : 0.95);
    }
  }

  // The Jet Trooper: keeps his distance and fires one rocket at a time. Every few seconds he lifts off on his
  // jetpack, flying faster and over any ground, still shooting, then drops back down.
  stepJet(u, dt) {
    const d = u.def;
    const f = d.fly;
    const t = this.acquire(u, dt);
    u.reload = Math.max(0, (u.reload === undefined ? 0.6 : u.reload) - dt);
    // water is no place for a robot: when it lies ahead of him he takes off and flies over it, and he doesn't come down while he is over it
    const wetAt = (x, y) => !!(this.terrain.at(x, y + FEET) & WATER);
    const goal = t && Math.hypot(t.x - u.x, t.y - u.y) <= d.holdDist ? null : t || this.marchPoint(u);
    let wet = wetAt(u.x, u.y);
    if (goal && !wet) {
      const gx = goal.x - u.x;
      const gy = goal.y - u.y;
      const gl = Math.hypot(gx, gy) || 1;
      for (const s of [14, 30, 48]) if (wetAt(u.x + (gx / gl) * s, u.y + (gy / gl) * s)) wet = true;
    }
    if (wet && !(u.flyT > 0)) {
      u.flyT = f.time;
      u.strafe = Math.random() < 0.5 ? -1 : 1;
      this.jetDust(u);
      if (this.sfx) this.sfx('flame', u.x);
    }
    if (wet && u.flyT > 0 && u.flyT < 0.7) u.flyT = 0.7;
    if (u.flyCd === undefined) u.flyCd = 2 + Math.random() * 2.5;
    if (u.flyT > 0) {
      u.flyT -= dt;
      if (u.flyT <= 0) u.flyCd = f.rest + Math.random() * 2;
    } else if (u.flyCd > 0) u.flyCd -= dt;
    else if (t) {
      u.flyT = f.time;
      u.strafe = Math.random() < 0.5 ? -1 : 1;
      this.jetDust(u);
      for (let i = 0; i < 10; i++) this.jetFlame(u.x - u.facing * 8, u.y + 2, (Math.random() - 0.5) * 70, 18 + Math.random() * 30, 1.2);
      if (this.sfx) this.sfx('flame', u.x);
    }
    const flying = u.flyT > 0;
    const before = u.alt || 0;
    u.alt = before + ((flying ? 1 : 0) - before) * Math.min(1, dt * 3.4);
    if (!flying && before > 0.12 && u.alt <= 0.12) this.jetDust(u);
    if (u.alt > 0.08) {
      // fire pouring down out of both tanks
      u.jetT = (u.jetT || 0) - dt;
      if (u.jetT <= 0) {
        u.jetT = 0.045;
        const lift = u.alt * f.height;
        for (const jx of [-24.5, -16.5]) {
          this.jetFlame(u.x + u.facing * jx * 0.31 * d.scale, u.y + FEET + (20 * 0.31 - FEET) * d.scale - lift, -u.facing * 10, 80, 0.95);
        }
        if (this.sfx && Math.random() < 0.25) this.sfx('flame', u.x);
      }
    }
    if (t) {
      const dx = t.x - u.x;
      const dy = t.y - u.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
      this.aimAt(u, t, dt);
      const speed = d.speed * u.speedMul * (flying ? f.boost : 1);
      let mx = 0;
      let my = 0;
      if (dist > d.range * 0.85) {
        mx = dx / dist;
        my = dy / dist;
      } else if (dist < d.holdDist * 0.55) {
        mx = -dx / dist;
        my = -dy / dist;
      } else if (flying) {
        // circles his target while he's up there
        mx = (-dy / dist) * u.strafe * 0.75;
        my = (dx / dist) * u.strafe * 0.75;
      } else if (dist > d.holdDist) {
        mx = (dx / dist) * 0.6;
        my = (dy / dist) * 0.6;
      }
      if (mx || my) {
        u.x += mx * speed * dt;
        u.y += my * speed * dt;
        u.moving = true;
      }
      if (u.reload <= 0 && dist <= d.range && (u.pose > 0.7 || u.alt > 0.5)) this.fireRocket(u, t);
    } else this.marchStep(u, dt, d.speed * u.speedMul * 0.85);
    this.readyUp(u, dt);
  }

  jetDust(u) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      this.puffs.push({ x: u.x + Math.cos(a) * 6, y: u.y + FEET + Math.sin(a) * 2.5, vx: Math.cos(a) * 30, vy: Math.sin(a) * 9 - 2, age: 0, life: 0.55 + Math.random() * 0.25, size: 1.8 + Math.random(), dust: true });
    }
  }

  fireRocket(u, t) {
    const d = u.def;
    const m = this.muzzleOf(u);
    const miss = Math.hypot(t.x - m.x, t.y - m.y) * d.spread;
    const tx = t.x + (Math.random() - 0.5) * miss * 2;
    const ty = t.y - 2 + (Math.random() - 0.5) * miss * 2;
    const dur = Math.max(0.12, Math.hypot(tx - m.x, ty - m.y) / d.rocketSpeed);
    this.rockets.push({ x: m.x, y: m.y, sx: m.x, sy: m.y, tx, ty, age: 0, dur, trail: 0, side: u.side, owner: u });
    u.reload = d.cooldownMin + Math.random() * (d.cooldownMax - d.cooldownMin);
    u.recoil = 1;
    u.flash = 0.07;
    this.muzzleFx(m, Math.atan2(ty - m.y, tx - m.x));
    if (this.sfx) this.sfx('snipe', m.x);
  }

  stepRockets(dt) {
    if (!this.rockets.length) return;
    for (const k of this.rockets) {
      k.age += dt;
      const p = Math.min(1, k.age / k.dur);
      const wasX = k.x;
      const wasY = k.y;
      k.x = k.sx + (k.tx - k.sx) * p;
      k.y = k.sy + (k.ty - k.sy) * p;
      const wall = this.magnets.length ? blockCross(this, k.side, wasX, wasY, k.x, k.y) : null;
      if (wall) {
        // it goes off against the block, which takes the whole of it
        blockHit(this, wall, k.owner.def.damage, wasX, wasY);
        this.blasts.push({ x: wall.x, y: wall.y, age: 0, life: 4.4, r: k.owner.def.blast, seed: Math.random() });
        if (this.sfx) this.sfx('boom', wall.x);
        k.dead = true;
        continue;
      }
      if (this.magnets.length && magnetCatch(this, k.side, 'rocket', k.x, k.y, { x: k.sx, y: k.sy }, { damage: k.owner.def.damage, radius: k.owner.def.blast, owner: k.owner })) {
        k.dead = true;
        continue;
      }
      const guard = this.shields.length ? shieldCross(this, k.side, wasX, wasY, k.x, k.y) : null;
      if (guard) {
        k.x = guard.x + guard.s.facing;
        k.y = guard.y;
        shieldHit(this, guard.s, k.owner.def.damage, guard.x, guard.y);
        k.dead = true;
        this.rocketBurst(k);
        continue;
      }
      const a = Math.atan2(k.ty - k.sy, k.tx - k.sx);
      k.trail -= dt;
      if (k.trail <= 0) {
        k.trail = 0.028;
        this.jetFlame(k.x - Math.cos(a) * 7, k.y - Math.sin(a) * 7, -Math.cos(a) * 26, -Math.sin(a) * 26, 0.6);
      }
      let hit = p >= 1;
      if (!hit && p > 0.35) {
        this.eachEnemyNear(k.side, k.x, k.y, 14, (o) => {
          if ((o.x - k.x) ** 2 + (o.y - 2 - k.y) ** 2 <= (o.def.radius + 3) ** 2) hit = true;
        });
        if (!hit && this.shotBlocked(k.x, k.y + 6, 12)) hit = true;
      }
      if (hit) {
        k.dead = true;
        this.rocketBurst(k);
      }
    }
    if (this.rockets.some((k) => k.dead)) this.rockets = this.rockets.filter((k) => !k.dead);
  }

  // the original game's explosion, the same as a grenade's
  rocketBurst(k) {
    const d = k.owner.def;
    const past = blastPast(this, k.sx, k.sy, k.x, k.y, d.blast, k.owner);
    if (past) {
      k.x = past.x;
      k.y = past.y;
    }
    this.blasts.push({ x: k.x, y: k.y, age: 0, life: 4.4, r: d.blast, seed: Math.random() });
    this.eachBlastTarget(past, k.side, k.owner, k.x, k.y, d.blast + 20, (o) => {
      if (missesFor(o, k.owner)) return;
      const dx = o.x - k.x;
      const dy = o.y - k.y;
      const dist = Math.hypot(dx, dy) || 1;
      const reach = d.blast + o.def.radius;
      if (dist > reach) return;
      const share = 1 - 0.5 * (dist / reach);
      if (!o.def.noKnock) {
        o.kx += (dx / dist) * 260 * share;
        o.ky += (dy / dist) * 260 * share;
      }
      this.hurt(o, d.damage * share, o.x, o.y, 'blast', k.owner);
    });
    this.hitProps(k.x, k.y, d.blast, d.damage);
    safeBlast(this, k.x, k.y, d.blast);
    if (this.sfx) this.sfx('boom', k.x);
  }

  muzzleOf(u) {
    const d = u.def;
    const cos = Math.cos(u.aim);
    const sin = Math.sin(u.aim);
    if (d.prone && u.prone >= 0.5) {
      const { cy, mx, my } = d.prone;
      return { x: u.x + u.facing * (mx * cos - my * sin), y: u.y + cy + mx * sin + my * cos };
    }
    return {
      x: u.x + u.facing * (d.pivot.x + cos * d.muzzleLen),
      y: u.y + d.pivot.y + sin * d.muzzleLen - (d.fly ? (u.alt || 0) * d.fly.height : d.airborne ? (u.alt || 0) * d.hoverH : 0),
    };
  }

  // Damage with a spark burst; kills leave a ghost (and the caller's
  // onDeath drops the helmet / hat). `kind` is 'bullet' | 'arrow' | 'snipe'
  // | 'burn' | 'blast' (or nothing for melee); armour only stops the first two.
  hurt(u, dmg, x, y, kind, src) {
    if (u.dead || u.buried || u.wielder || u.wardUntil > this.clock) return; // (wardUntil: a Magician waving himself away)
    if (u.def.charmed && !this.smiting && !touchesFortune(src)) return; // (Fortune: the common units just miss)
    if (u.soapShield) {
      soapSoak(this, u, dmg, kind, src); // (the Bubble Witch in her shield)
      return;
    }
    if (u.isLamp) {
      strikeLamp(this);
      return;
    }
    if (u.isSafe) {
      safeHit(this, x, y - 6);
      return;
    }
    // a Genie's lamp takes the first blow for him, and out he comes; on his way out nothing touches him
    if (u.lamped) {
      popLamp(this, u);
      return;
    }
    if (u.popT != null) return;
    // the admin panel's powers (admin.js): not a scratch on a god; giants are hard to bring down and the tiny easy
    if (this.admin && !this.smiting) {
      const A = this.admin;
      if (adminHas(A, u, 'god')) return;
      if (u.boss) dmg /= 4;
      if (src && src.boss) dmg *= 2;
      if (adminHas(A, u, 'giant')) dmg /= 3;
      else if (adminHas(A, u, 'tiny')) dmg *= 2;
      if (src && adminHas(A, src, 'strong')) dmg *= 6;
      if (src && src.rage) dmg *= 1.7;
    }
    if (u.sandT > 0) {
      dmg = sandSoak(this, u, dmg, x, y, kind);
      if (dmg <= 0) return;
    }
    if (u.def.armor && (kind === 'bullet' || kind === 'arrow')) dmg *= u.def.armor;
    if (kind === 'burn' && u.def.kind === 'flame') dmg *= 0.3; // flamethrowers are used to the heat
    // with his fangs in someone, a vampire's wings are about him: only the one he is biting gets at him in full
    if (u.sip && u.def.bite && src !== u.sip.o) dmg *= u.sip.shield;
    // inside a tower, its stone takes most of the knocks
    if (u.perch && u.perch.state !== 'walk' && kind !== 'burn' && kind !== 'poison') dmg *= u.def.perch.cover;
    if (u.zombie) dmg *= 0.4; // (the admin's zombies are hard to put down)
    if (u.def.magnet) dmg = magnetSoak(this, u, dmg, x, kind, src);
    u.hp -= dmg;
    if (u.def.charmed && !this.smiting && u.hp < 1 && !(src && src.species === 'limpy')) u.hp = 1; // (the secret units and the magics can hurt Fortune but not finish him: only Limpy can)
    // Lifesteal: what they took off somebody, they get back some of
    if (src && src !== u && !src.dead && this.admin && adminHas(this.admin, src, 'drain')) drain(this, src, dmg + Math.min(0, u.hp), u);
    // a bullet or a blast flashes the body white; burning and poison just tint it
    if (kind !== 'burn' && kind !== 'poison' && kind !== 'drown') u.hit = 0.2;
    if (kind !== 'burn' && kind !== 'poison' && kind !== 'drown') {
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 40 + Math.random() * 70;
        this.sparks.push({ x, y: y - airLift(u), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.25 + Math.random() * 0.15, max: 0.4 });
      }
    }
    if (u.hp <= 0) {
      if (u.def.double) {
        popDouble(this, u);
        return;
      }
      u.dead = true;
      this.anyDead = true;
      if (this.admin && adminHas(this.admin, u, 'boom')) queueBlowUp(this, u);
      // (for the admin panel's Revive)
      if (!u.def.becomes && u.species !== 'deckhand' && u.species !== 'magicdouble') {
        const fallen = this.fallen || (this.fallen = []);
        fallen.push({ id: u.id, species: u.species, team: u.team, x: u.x, y: u.y });
        if (fallen.length > 300) fallen.shift();
      }
      if (u.def.magnet) scatterScrap(this, u);
      if (this.stats && u.team && !u.def.becomes) {
        this.stats.deaths.push({
          t: this.time,
          team: u.team,
          species: u.species,
          killer: src ? src.species : null,
          killerTeam: src ? src.team : null,
        });
      }
      // (a short-circuit holds him upright a moment first, so his ghost waits for him to drop)
      const zapped = kind === 'zap';
      // killed at the top of a tower, his ghost rises from up there and nothing falls to the ground
      const aloft = u.perch && (u.perch.state === 'up' || u.perch.state === 'rise');
      this.ghosts.push({ x: u.x, y: aloft ? u.perch.p.y - u.def.perch.height : u.y, age: zapped ? -ZAP_TIME : 0, seed: Math.random(), species: u.species, facing: u.facing || 1 });
      // (one carrying a bomb is blown to bits, so there is nothing left to topple over)
      if (!aloft && !(u.def.bomb && !zapped)) this.corpses.push({ u: { ...u, slip: 0, dead: false, moving: false, hit: 0, flash: 0, burn: 0, charred: kind === 'burn' }, age: 0, zap: zapped });
      if (u.def.smoke) {
        for (let i = 0; i < 2; i++) {
          this.puffs.push({
            x: u.x + (Math.random() - 0.5) * 8,
            y: u.y + (Math.random() - 0.5) * 6,
            vx: (Math.random() - 0.5) * 24,
            vy: -8 - Math.random() * 14,
            age: 0,
            life: 1.1 + Math.random() * 0.6,
            size: 10 + Math.random() * 8,
            white: true,
          });
        }
      }
      if (u.def.becomes) {
        // the horse is gone; its rider gets up on foot
        const k = this.addUnit(u.def.becomes, u.team, u.x, u.y);
        k.facing = u.facing;
        k.mpOwner = u.mpOwner;
        k.pose = 1;
        k.cdT = 0.5;
      } else if ((kind === 'blast' || kind === 'snipe') && !u.def.noDrop && !u.def.creature) this.launchDrop(u);
      else if (this.onDeath) this.onDeath(u);
      if (u.def.explodes && !zapped) this.blowApart(u); // water doesn't blow him apart: he just drops
      if (u.def.bomb && !zapped) queueBoom(this, u);
      this.afterDeath(u, kind, src);
    }
  }

  fire(u, t) {
    const d = u.def;
    const m = this.muzzleOf(u);
    const a = Math.atan2(t.y - m.y, t.x - m.x) + (Math.random() - 0.5) * 2 * d.spread;
    this.bullets.push({
      x: m.x,
      y: m.y,
      vx: Math.cos(a) * d.bulletSpeed,
      vy: Math.sin(a) * d.bulletSpeed,
      side: u.side,
      owner: u,
      damage: d.damage,
      dist: 0,
      dead: false,
      tracer: !!d.rapid,
    });
    u.flash = 0.07;
    if (d.coin) {
      // Mr Moneyman flicks gold: no powder, no smoke, just a ring of metal
      this.bullets[this.bullets.length - 1].coin = true;
      u.recoil = 1;
      if (this.sfx) this.sfx('clink', m.x);
      return;
    }
    if (this.sfx) this.sfx('shot', m.x);
    if (!d.rapid) this.muzzleFx(m, a);
    else {
      if (u.burstLeft === d.burst) gatlingVolley(this, u, m, a);
      gatlingShot(this, u, m, a);
    }
    if (d.smoke || (d.kick && !d.rapid)) u.recoil = 1;
    if (d.kick) u.heat = Math.min(1, (u.heat || 0) + 0.36);
    if (d.casing) {
      this.casings.push({ x: u.x + u.facing * 5, y: u.y - 1, vx: -u.facing * (22 + Math.random() * 30), vy: -62 - Math.random() * 30, rot: Math.random() * 3, spin: (Math.random() - 0.5) * 26, age: 0, life: 0.75 });
    }
  }

  // As measured in the original: a hollow yellow ring on the muzzle that shrinks away in five frames, and a small
  // pale star of smoke that stays hanging just in front of it.
  muzzleFx(m, a) {
    this.puffs.push({ ring: true, x: m.x, y: m.y, vx: 0, vy: 0, age: 0, life: 0.095, size: 2.3 });
    this.puffs.push({ star: true, x: m.x + Math.cos(a) * 9, y: m.y + Math.sin(a) * 9, vx: Math.cos(a) * 1.5, vy: -1.5, age: 0, life: 0.75, size: 2.1, rot: Math.random() * TAU });
  }

  // A sniper round is a ray: it hits everything along the line, up to
  // `pierce` enemies, and leaves a long streak, smoke and a shell casing.
  fireSniper(u, t, hip) {
    const d = u.def;
    const m = this.muzzleOf(u);
    const ang = Math.atan2(t.y - m.y, t.x - m.x) + (Math.random() - 0.5) * 2 * (hip ? 0.05 : d.spread);
    const shot = this.hitscan(u.side, m.x, m.y, ang, d.range * 1.3, hip ? d.hipDamage : d.damage, hip ? 1 : d.pierce, u);
    // a real, fast bullet: it flies down the line leaving a smoke trail, and the hits land as it passes them
    if (this.sfx) this.sfx('snipe', m.x);
    this.streaks.push({ x0: m.x, y0: m.y, ang, dist: 0, total: shot.len, hits: shot.hits, owner: u, trail: 0, age: 0 });
    // the same yellow ring as any gun, and a bigger puff that hangs at the muzzle
    this.muzzleFx(m, ang);
    this.puffs.push({ star: true, x: m.x + Math.cos(ang) * 6, y: m.y + Math.sin(ang) * 6 - 1, vx: Math.cos(ang) * 3, vy: -2.5, age: 0, life: 1.3, size: 3.4, rot: Math.random() * TAU });
    const o = this.rifleOrigin(u);
    this.casings.push({
      x: o.x,
      y: o.y - 3,
      vx: -u.facing * (20 + Math.random() * 30),
      vy: -40 - Math.random() * 30,
      rot: Math.random() * 3,
      spin: (Math.random() - 0.5) * 20,
      age: 0,
      life: 1.1,
    });
    u.flash = 0.12;
    u.recoil = 1;
  }

  hitscan(side, ox, oy, ang, range, damage, pierce, owner) {
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    let end = { x: ox + c * range, y: oy + s * range };
    // a wall, tree or barrel stops the round
    for (let dist = 10; dist <= range; dist += 10) {
      const x = ox + c * dist;
      const y = oy + s * dist;
      if (this.shotBlocked(x, y, damage)) {
        end = { x, y };
        range = dist;
        break;
      }
    }
    // a shield in the way stops it there
    const guard = this.shields.length ? shieldCross(this, side, ox, oy, ox + c * range, oy + s * range) : null;
    if (guard) {
      range = Math.hypot(guard.x - ox, guard.y - oy);
      end = { x: guard.x, y: guard.y };
    }
    // or a magnet's block of weapons, standing nearer
    const wall = this.magnets.length ? blockCross(this, side, ox, oy, ox + c * range, oy + s * range) : null;
    if (wall) {
      range = Math.hypot(wall.x - ox, wall.y - oy);
      end = { x: wall.x, y: wall.y };
    }
    const enemy = this.enemyGrids.get(side);
    if (!enemy || !enemy.length) {
      if (wall) blockHit(this, wall, damage, ox, oy);
      return { len: Math.hypot(end.x - ox, end.y - oy), hits: [] };
    }
    const hits = [];
    const seen = new Set();
    let passed = null; // how far along it was when it went by Fortune
    let px = ox;
    let py = oy;
    for (let dist = 14; dist <= range; dist += 14) {
      const x = ox + c * dist;
      const y = oy + s * dist;
      if (x < 0 || x > this.w || y < 0 || y > this.h) {
        end = { x: clamp(x, 0, this.w), y: clamp(y, 0, this.h) };
        break;
      }
      const cx = this.cellCol(x);
      const cy = this.cellRow(y);
      for (let gy = cy - 1; gy <= cy + 1; gy++) {
        if (gy < 0 || gy >= this.rows) continue;
        for (let gx = cx - 1; gx <= cx + 1; gx++) {
          if (gx < 0 || gx >= this.cols) continue;
          for (let g = 0; g < enemy.length; g++) {
            const cell = enemy[g][gy * this.cols + gx];
            for (let i = 0; i < cell.length; i++) {
              const u = cell[i];
              if (u.dead || seen.has(u)) continue;
              const r = u.def.radius + 1;
              if (missesFor(u, owner)) {
                if (passed === null && segDist2(px, py, x, y, u.x, u.y) <= r * r) passed = dist;
                continue;
              }
              if (segDist2(px, py, x, y, u.x, u.y) <= r * r) {
                seen.add(u);
                hits.push({ u, dist, x: u.x, y: u.y });
              }
            }
          }
        }
      }
      px = x;
      py = y;
      if (hits.length >= pierce) break;
    }
    if (passed !== null) {
      // the round went by Fortune and carries on to anyone behind him, whoever they are
      for (const u of this.units) {
        if (u.dead || u === owner || seen.has(u) || u.def.charmed) continue;
        const ux = u.x - ox;
        const uy = u.y - oy;
        const t = ux * c + uy * s;
        if (t < passed || t > range || Math.abs(uy * c - ux * s) > u.def.radius + 1) continue;
        seen.add(u);
        hits.push({ u, dist: t, x: u.x, y: u.y });
      }
    }
    hits.sort((a, b) => a.dist - b.dist);
    const n = Math.min(pierce, hits.length);
    const out = [];
    for (let i = 0; i < n; i++) out.push({ u: hits[i].u, dist: hits[i].dist, dmg: i === 0 ? damage : damage * 0.6 });
    if (hits.length >= pierce) end = { x: ox + c * hits[pierce - 1].dist, y: oy + s * hits[pierce - 1].dist };
    else if (wall) blockHit(this, wall, damage, ox, oy);
    else if (guard) shieldHit(this, guard.s, damage, guard.x, guard.y);
    return { len: Math.hypot(end.x - ox, end.y - oy), hits: out };
  }

  stepUnitCore(u, dt) {
    u.flash = Math.max(0, u.flash - dt);
    u.hit = Math.max(0, u.hit - dt);
    u.recoil = Math.max(0, u.recoil - dt * 5);
    if (u.heat > 0) u.heat = Math.max(0, u.heat - dt * 0.45);
    u.moving = false;
    if (u.def.unstoppable) u.kx = u.ky = u.dazed = u.slow = u.disarmed = u.shake = u.stun = 0; // (Sir Snoozalot sleeps through it all)
    u.breath += dt;
    if (u.kx || u.ky) {
      u.x += u.kx * dt;
      u.y += u.ky * dt;
      const decay = Math.max(0, 1 - dt * 5);
      u.kx *= decay;
      u.ky *= decay;
      if (Math.abs(u.kx) + Math.abs(u.ky) < 4) u.kx = u.ky = 0;
    }
    if (u.burn > 0) {
      u.burn -= dt;
      u.burnTick -= dt;
      if (u.burnTick <= 0) {
        u.burnTick = 0.25;
        this.hurt(u, u.def.burnDps ? u.def.burnDps * 0.25 : 2.2, u.x, u.y, 'burn', u.burnSrc);
        if (u.dead) return;
      }
    }
    if (u.poison > 0) {
      u.poison -= dt;
      u.poisonTick = (u.poisonTick || 0) - dt;
      if (u.poisonTick <= 0) {
        u.poisonTick = 0.25;
        this.hurt(u, (u.poisonDps || 4) * 0.25, u.x, u.y, 'poison', u.poisonSrc);
        if (u.dead) return;
      }
    }
    if (u.slow > 0) u.slow -= dt;
    if (u.disarmProof > 0) u.disarmProof -= dt;
    if (u.spirit > 0) u.spirit -= dt;
    if (u.form && this.formStep(u, dt)) {
      if (this.live) {
        const t = this.acquire(u, dt);
        this.meleeTick(u, dt);
        let near = false;
        if (t) {
          const d = u.def;
          const dist = Math.hypot(t.x - u.x, t.y - u.y);
          near = dist < 70;
          this.aimAt(u, t, dt);
          if (dist <= d.reach + t.def.radius * 0.5 && u.cdT <= 0 && u.atk <= 0) {
            u.atk = 1;
            u.atkHit = true;
            u.cdT = d.cooldownMin + Math.random() * (d.cooldownMax - d.cooldownMin);
          }
        }
        // spears stay slanted over the shoulder until a fight is close
        u.pose = near ? Math.min(1, u.pose + dt * 6) : Math.max(0, u.pose - dt * 5);
        if (u.moving) u.anim += dt * 7.3;
      } else this.idleStep(u, dt);
      return;
    }
    if (!this.live) {
      this.idleStep(u, dt);
      return;
    }
    // left seeing stars (by the Chimera's roar): whatever they were doing is on hold
    if (u.dazed > 0) {
      u.dazed -= dt;
      u.firing = false;
      u.laser = false;
      return;
    }
    // one of the admin's zombies has only its bite (abuse.js)
    if (u.zombie) {
      stepZombie(this, u, dt);
      return;
    }
    // their weapon has been pulled out of their hands
    if (u.disarmed > 0) {
      stepUnarmed(this, u, dt);
      return;
    }
    // having his hand shaken (safe.js)
    if (u.shake > 0) {
      u.shake -= dt;
      u.firing = false;
      u.laser = false;
      u.pose = Math.max(0, u.pose - dt * 5);
      return;
    }
    if (u.nap > 0 || u.getUp > 0) {
      u.pose = 0; // (dozing: snooze.js)
      return;
    }
    if (u.doze > 0) {
      stepDoze(this, u, dt); // (yawned to sleep by Sir Snoozalot)
      return;
    }
    if (fleeFire(this, u, dt)) return;
    switch (u.def.kind) {
      case 'sniper': this.stepSniper(u, dt); break;
      case 'flame': this.stepFlame(u, dt); break;
      case 'melee': this.stepMelee(u, dt); break;
      case 'jugger': this.stepJugger(u, dt); break;
      case 'jet': this.stepJet(u, dt); break;
      case 'malf': stepMalf(this, u, dt); break;
      case 'shield': stepShield(this, u, dt); break;
      case 'drill': stepDrill(this, u, dt); break;
      case 'magnet': stepMagnet(this, u, dt); break;
      case 'volt': stepVolt(this, u, dt); break;
      case 'grenade': this.stepGrenade(u, dt); break;
      case 'archer': this.stepArcher(u, dt); break;
      case 'cavalry': this.stepCavalry(u, dt); break;
      case 'beast': this.stepBeast(u, dt); break;
      case 'mage': this.stepMage(u, dt); break;
      case 'bubble': stepBubbleWitch(this, u, dt); break;
      case 'magician': stepMagician(this, u, dt); break;
      case 'rifle':
        if (u.def.rain) stepMoneyman(this, u, dt);
        else this.stepSoldier(u, dt);
        break;
      case 'saltbeard': stepSaltbeard(this, u, dt); break;
      case 'double': stepDouble(this, u, dt); break;
      case 'genie': stepGenie(this, u, dt); break;
      case 'gizard': stepGizard(this, u, dt); break;
      case 'snooze': stepSnooze(this, u, dt); break;
      case 'pantheon': this.stepPantheon(u, dt); break;
      case 'limpy': this.stepLimpy(u, dt); break;
      case 'goalie': stepGoalie(this, u, dt); break;
      case 'druid': stepDruid(this, u, dt); break;
      case 'gravity': stepGravity(this, u, dt); break;
      case 'bard': stepBard(this, u, dt); break;
      case 'vampire': stepVampire(this, u, dt); break;
      case 'gibbon': stepGibbon(this, u, dt); break;
      case 'gator': stepGator(this, u, dt); break;
      case 'chimera': stepChimera(this, u, dt); break;
      case 'necro': this.stepNecro(u, dt); break;
      default: this.stepSoldier(u, dt);
    }
    if (u.def.thrusters) this.thrust(u, dt);
  }

  // Limpy walks up to the nearest foe like that, and every foe within his (unseen) reach drops dead, with no blow and no effect
  stepLimpy(u, dt) {
    // (when the one he was after falls he looks for the next at once, so he never stands waiting)
    if (u.target && (u.target.dead || u.target.buried)) u.target = this.findTarget(u);
    this.stepPantheon(u, dt);
    if (u.dead) return;
    this.stepScytheThrow(u, dt);
    this.limpyReap(u, u.x, u.y, u.def.deathRange);
  }

  // His scythes, thrown: every so often, with someone near, they leave his hands and reap in a widening spiral round him
  stepScytheThrow(u, dt) {
    const T = LIMPY_THROW;
    if (!u.sc) {
      u.scWait = (u.scWait === undefined ? 1.2 : u.scWait) - dt;
      const t = u.target;
      if (u.scWait <= 0 && t && Math.hypot(t.x - u.x, t.y - u.y) <= T.within) u.sc = { t: 0 };
      return;
    }
    // (in small steps, so that a fast blade passes nobody by)
    const n = Math.max(1, Math.ceil(dt / 0.012));
    for (let k = 1; k <= n; k++) {
      const at = u.sc.t + (dt * k) / n;
      for (let i = 0; i < 2; i++) {
        const [ox, oy] = limpyThrowAt(at, i);
        this.limpyReap(u, u.x + ox, u.y + oy, T.hit);
      }
    }
    u.sc.t += dt;
    if (u.sc.t >= T.out + T.back) {
      u.sc = null;
      u.scWait = T.every;
    }
  }

  // every foe within `R` of the spot drops dead
  limpyReap(u, x, y, R) {
    const enemy = this.enemyGrids.get(u.side);
    if (!enemy) return;
    const ring = Math.ceil(R / CELL);
    const ccx = this.cellCol(x);
    const ccy = this.cellRow(y);
    for (let cy = Math.max(0, ccy - ring); cy <= Math.min(this.rows - 1, ccy + ring); cy++) {
      for (let cx = Math.max(0, ccx - ring); cx <= Math.min(this.cols - 1, ccx + ring); cx++) {
        for (let g = 0; g < enemy.length; g++) {
          for (const o of enemy[g][cy * this.cols + cx]) {
            if (o.dead || o.buried || o.isLamp || o.isSafe) continue;
            if (Math.hypot(o.x - x, o.y - y) <= R) this.hurt(o, 1e7, o.x, o.y, 'poison', u);
          }
        }
      }
    }
  }

  // Pantheon has no attacks yet: he walks up to the nearest foe and stands over it
  stepPantheon(u, dt) {
    u.retargetT -= dt;
    if (u.retargetT <= 0) {
      u.retargetT = 0.3 + Math.random() * 0.2;
      u.target = this.findTarget(u);
    }
    if (u.target && u.target.dead) u.target = null;
    u.pose = Math.max(0, u.pose - dt * 5);
    const t = u.target;
    if (!t) return;
    const dx = t.x - u.x;
    const dy = t.y - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
    if (dist <= u.def.holdDist) return;
    u.x += (dx / dist) * u.def.speed * u.speedMul * dt;
    u.y += (dy / dist) * u.def.speed * u.speedMul * dt;
    u.moving = true;
    u.anim += dt * 5.6;
  }

  stepSoldier(u, dt) {
    const d = u.def;
    u.retargetT -= dt;
    if (u.retargetT <= 0) {
      u.retargetT = 0.25 + Math.random() * 0.2;
      u.target = this.findTarget(u);
    }
    if (u.target && u.target.dead) u.target = null;
    const t = u.target;
    const speed = d.speed * u.speedMul;

    if (t) {
      const dx = t.x - u.x;
      const dy = t.y - u.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
      const aimTo = Math.atan2(t.y - (u.y + d.pivot.y), (t.x - (u.x + u.facing * d.pivot.x)) * u.facing);
      u.aim += (clamp(aimTo, -1.25, 1.25) - u.aim) * Math.min(1, dt * 14);
      if (dist > d.holdDist) {
        const s = speed * (u.burstLeft > 0 ? 0.55 : 1);
        u.x += (dx / dist) * s * dt;
        u.y += (dy / dist) * s * dt;
        u.moving = true;
      } else if (d.kite && dist < d.kite) {
        // like the original's soldiers, back away from anything that closes in while still shooting
        u.x -= (dx / dist) * speed * 0.85 * dt;
        u.y -= (dy / dist) * speed * 0.85 * dt;
        u.moving = true;
      }
      if (u.burstLeft > 0) {
        u.burstT -= dt;
        if (u.burstT <= 0) {
          this.fire(u, t);
          u.burstLeft--;
          u.burstT = d.burstGap;
          if (u.burstLeft === 0) {
            u.cdT = d.cooldownMin + Math.random() * (d.cooldownMax - d.cooldownMin);
          }
        }
      } else {
        u.cdT -= dt;
        if (u.cdT <= 0 && dist <= d.range) {
          u.burstLeft = d.burst;
          u.burstT = 0.08;
        }
      }
    } else {
      u.burstLeft = 0;
      u.aim -= u.aim * Math.min(1, dt * 6);
      this.marchStep(u, dt, speed * 0.85);
    }
    if (u.moving) u.anim += dt * 7.3;
    if (u.target || u.moving) u.pose = Math.min(1, u.pose + dt * 6);
    else this.idleStep(u, dt);
  }

  marchStep(u, dt, speed) {
    const m = this.marchPoint(u);
    if (!m) return;
    const dx = m.x - u.x;
    const dy = m.y - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
    u.x += (dx / dist) * speed * dt;
    u.y += (dy / dist) * speed * dt;
    u.moving = true;
  }

  stepSniper(u, dt) {
    const d = u.def;
    u.retargetT -= dt;
    if (u.retargetT <= 0) {
      u.retargetT = 0.25 + Math.random() * 0.2;
      u.target = this.findTarget(u);
    }
    if (u.target && u.target.dead) u.target = null;
    const t = u.target;
    const speed = d.speed * u.speedMul;
    let wantProne = false; // (an aimed long shot: he steadies himself on his feet, he never goes down)
    let hip = false;

    if (t) {
      const dx = t.x - u.x;
      const dy = t.y - u.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
      const o = this.rifleOrigin(u);
      const aimTo = Math.atan2(t.y - o.y, (t.x - o.x) * u.facing);
      u.aim += (clamp(aimTo, -1.25, 1.25) - u.aim) * Math.min(1, dt * 14);
      if (dist <= d.range) {
        if (dist < d.closeDist) hip = true;
        else wantProne = true;
      } else if ((u.steady || 0) <= 0.02) {
        u.x += (dx / dist) * speed * dt;
        u.y += (dy / dist) * speed * dt;
        u.moving = true;
      }
    } else {
      u.aim -= u.aim * Math.min(1, dt * 6);
      if ((u.steady || 0) <= 0.02) this.marchStep(u, dt, speed * 0.85);
    }

    if (wantProne) u.steady = Math.min(1, (u.steady || 0) + dt / d.dropTime);
    else u.steady = Math.max(0, (u.steady || 0) - dt / d.riseTime);

    // Lying down: wait out the cooldown, light the target up with the
    // laser, then take the shot.
    if (wantProne && u.steady >= 1) {
      if (u.cdT > 0) {
        u.cdT -= dt;
        u.laser = false;
        u.aimT = 0;
      } else {
        u.laser = true;
        u.aimT += dt;
        if (u.aimT >= d.aimTime) {
          this.fireSniper(u, t, false);
          u.aimT = 0;
          u.cdT = d.cooldownMin + Math.random() * (d.cooldownMax - d.cooldownMin);
          u.laser = false;
        }
      }
    } else {
      u.laser = false;
      u.aimT = 0;
      if (hip && (u.steady || 0) <= 0.02) {
        u.cdT -= dt;
        if (u.cdT <= 0) {
          this.fireSniper(u, t, true);
          u.cdT = d.hipCooldown * (0.8 + Math.random() * 0.4);
        }
      }
    }

    if (u.moving) u.anim += dt * 7.3;
    if (t || u.moving || (u.steady || 0) > 0) u.pose = Math.min(1, u.pose + dt * 6);
    else this.idleStep(u, dt);
  }

  // The first (non-dead) enemy cells within r of a point, handed to fn.
  // who a blast reaches: the enemies near it, or, when it has gone past Fortune, anyone (but its own owner)
  eachBlastTarget(anyone, side, owner, x, y, r, fn) {
    if (!anyone) return this.eachEnemyNear(side, x, y, r, fn);
    for (const u of this.units) {
      if (u.dead || u === owner || u.cloaked || Math.abs(u.x - x) > r || Math.abs(u.y - y) > r) continue;
      fn(u);
    }
  }

  eachEnemyNear(side, x, y, r, fn) {
    const enemy = this.enemyGrids.get(side);
    if (!enemy || !enemy.length) return;
    const c0 = this.cellCol(x - r);
    const c1 = this.cellCol(x + r);
    const r0 = this.cellRow(y - r);
    const r1 = this.cellRow(y + r);
    for (let gy = r0; gy <= r1; gy++) {
      for (let gx = c0; gx <= c1; gx++) {
        for (let g = 0; g < enemy.length; g++) {
          const cell = enemy[g][gy * this.cols + gx];
          for (let i = 0; i < cell.length; i++) {
            if (!cell[i].dead && !cell[i].cloaked) fn(cell[i]);
          }
        }
      }
    }
  }

  acquire(u, dt) {
    u.retargetT -= dt;
    if (u.retargetT <= 0) {
      u.retargetT = 0.25 + Math.random() * 0.2;
      u.target = this.findTarget(u);
    }
    if (u.target && u.target.dead) u.target = null;
    return u.target;
  }

  // Aims the held weapon at the target (angle in the unit's mirrored space).
  aimAt(u, t, dt) {
    const d = u.def;
    const high = d.airborne ? (u.alt || 0) * d.hoverH : 0; // a breather who has taken off aims from up there
    const aimTo = Math.atan2(t.y - (u.y + d.pivot.y - high), (t.x - (u.x + u.facing * d.pivot.x)) * u.facing);
    u.aim += (clamp(aimTo, -1.25, 1.25) - u.aim) * Math.min(1, dt * 14);
  }

  readyUp(u, dt) {
    if (u.target || u.moving) u.pose = Math.min(1, u.pose + dt * 6);
    else this.idleStep(u, dt);
    if (u.moving) u.anim += dt * 7.3;
  }

  // MechaZaur alternates between walking and flying, like the dragon: he lifts off for a few seconds, then lands.
  airMode(u, dt) {
    const d = u.def;
    if (u.airT === undefined) {
      u.airT = 2 + Math.random() * 3;
      u.air = false;
      u.alt = 0;
    }
    u.airT -= dt;
    if (u.airT <= 0 && u.target) {
      u.air = !u.air;
      u.airT = u.air ? 3.5 + Math.random() * 2.5 : 4 + Math.random() * 3.5;
    }
    u.alt += ((u.air ? 1 : 0) - u.alt) * Math.min(1, dt * 2.2);
    if (d.robot && u.alt > 0.1) {
      u.jetT = (u.jetT || 0) - dt;
      if (u.jetT <= 0) {
        u.jetT = 0.05;
        for (const [jx, jy] of [[-37, -12], [-36, 12], [-9, 27], [11, 26]]) {
          this.jetFlame(u.x + u.facing * jx * 0.31 * d.scale, u.y + FEET + (jy * 0.31 - FEET) * d.scale - u.alt * d.hoverH, -u.facing * 8, 70, 0.8 * d.scale);
        }
        if (this.sfx && Math.random() < 0.2) this.sfx('flame', u.x);
      }
    }
  }

  stepFlame(u, dt) {
    const d = u.def;
    const t = this.acquire(u, dt);
    if (d.airborne) this.airMode(u, dt);
    if (d.missiles) stepZordSalvo(this, u, dt);
    const speed = d.speed * u.speedMul * (u.air ? 1.7 : 1);
    u.firing = false;
    // while his great beam or his tail is at work he stands where he is and holds his fire
    if ((d.beam && stepZordBeam(this, u, dt)) || (d.swipe && stepZordSwipe(this, u, dt))) {
      u.burstLeft = 0;
      u.burstT = Math.max(u.burstT || 0, 0.45);
      if (u.airT !== undefined) u.airT = Math.max(u.airT, 0.2);
      u.aim -= u.aim * Math.min(1, dt * 6);
      this.readyUp(u, dt);
      return;
    }
    if (t) {
      const dx = t.x - u.x;
      const dy = t.y - u.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
      this.aimAt(u, t, dt);
      if (dist > d.holdDist) {
        const s = speed * (u.burstLeft > 0 ? 0.6 : 1);
        u.x += (dx / dist) * s * dt;
        u.y += (dy / dist) * s * dt;
        u.moving = true;
      }
      u.burstT -= dt;
      if (u.burstLeft > 0) {
        if (dist <= d.range * 1.1) {
          u.firing = true;
          this.spray(u, dt);
        }
        if (u.burstT <= 0) {
          u.burstLeft = 0;
          u.burstT = d.offTime * (0.7 + Math.random() * 0.6);
        }
      } else if (u.burstT <= 0 && dist <= d.range) {
        u.burstLeft = 1;
        u.burstT = d.onTime * (0.8 + Math.random() * 0.4);
        if (d.mega) zordIgnite(this, u, this.muzzleOf(u), u.facing > 0 ? u.aim : Math.PI - u.aim);
        if (d.bigFire) chimeraIgnite(this, u, this.muzzleOf(u), u.facing > 0 ? u.aim : Math.PI - u.aim);
      }
    } else {
      u.burstLeft = 0;
      u.aim -= u.aim * Math.min(1, dt * 6);
      this.marchStep(u, dt, speed * 0.85);
    }
    this.readyUp(u, dt);
  }

  // A stream of fire: visual particles plus a cone that burns everything in it.
  spray(u, dt) {
    const d = u.def;
    const m = this.muzzleOf(u);
    const ang = u.facing > 0 ? u.aim : Math.PI - u.aim;
    // as in the original: separate soft puffs, about seventeen a second, each swelling from a small pale-yellow dot
    // into a big orange smudge that ends up brown
    u.flameAcc = (u.flameAcc || 0) + dt;
    // a big breather throws bigger puffs, faster and further, so the fire visibly reaches as far as it burns
    const p = d.plume || { every: 0.058, speed: 1, life: 1, size: 1 };
    while (u.flameAcc >= p.every) {
      u.flameAcc -= p.every;
      const a = ang + (Math.random() - 0.5) * 0.22;
      const sp = (165 + Math.random() * 30) * p.speed;
      this.flames.push({
        side: u.side,
        x: m.x,
        y: m.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        age: 0,
        life: (0.42 + Math.random() * 0.08) * p.life,
        size: 2.4 * p.size,
        grow: (5.4 + Math.random() * 2) * p.size,
        dark: Math.random() < 0.65,
        hot: !!d.mega,
        blaze: !!d.bigFire,
      });
    }
    if (d.mega) zordBreath(this, u, m, ang, dt, u.target);
    if (d.bigFire) chimeraBreath(this, u, m, ang, dt, u.target);
    if (this.sfx) this.sfx('flame', m.x);
    const cone = d.cone;
    safeFlame(this, m, ang, d.range, cone, dt);
    let pastAt = null; // how far off Fortune is, if he is in the fire
    const burnt = new Set();
    const inCone = (o, reach) => {
      const dx = o.x - m.x;
      const dy = o.y - m.y;
      const dist = Math.hypot(dx, dy);
      if (dist > reach + o.def.radius) return -1;
      let da = Math.atan2(dy, dx) - ang;
      while (da > Math.PI) da -= TAU;
      while (da < -Math.PI) da += TAU;
      return Math.abs(da) > cone + (o.def.radius / Math.max(dist, 1)) * 0.9 ? -1 : dist;
    };
    this.eachEnemyNear(u.side, m.x, m.y, d.range, (o) => {
      const dx = o.x - m.x;
      const dy = o.y - m.y;
      const dist = Math.hypot(dx, dy);
      if (dist > d.range + o.def.radius) return;
      let da = Math.atan2(dy, dx) - ang;
      while (da > Math.PI) da -= TAU;
      while (da < -Math.PI) da += TAU;
      // a tall breather's mouth is high and well out in front, so someone pressed up against him is outside the cone:
      // the fire pouring down catches them all the same
      const under = d.footFire && (o.x - u.x) * u.facing > -d.radius * 0.7 && Math.hypot(o.x - u.x, o.y - u.y) <= d.radius + o.def.radius + d.footFire;
      if (!under && Math.abs(da) > cone + (o.def.radius / Math.max(dist, 1)) * 0.9) return;
      if (missesFor(o, u)) {
        const fd = inCone(o, d.range);
        if (fd >= 0 && (pastAt === null || fd < pastAt)) pastAt = fd;
        return;
      }
      burnt.add(o);
      o.burn = d.burnTime;
      o.burnSrc = u;
      this.hurt(o, d.dps * (u.air && d.airborne ? 1.5 : 1) * dt, o.x, o.y, 'burn', u);
    });
    if (pastAt !== null) {
      // the fire goes on past Fortune, and burns whoever is behind him in it, whoever they are
      const reach = d.range * 1.7;
      for (const o of this.units) {
        if (o.dead || o === u || o.cloaked || o.def.charmed || burnt.has(o)) continue;
        const od = inCone(o, reach);
        if (od < pastAt) continue;
        o.burn = d.burnTime;
        o.burnSrc = u;
        this.hurt(o, d.dps * (u.air && d.airborne ? 1.5 : 1) * dt, o.x, o.y, 'burn', u);
      }
    }
    for (const p of this.props) {
      if (p.dead || (p.type !== 'barrel' && p.type !== 'tree')) continue;
      const dx = p.x - m.x;
      const dy = p.y - (p.type === 'tree' ? 24 : 8) - m.y;
      const dist = Math.hypot(dx, dy);
      if (dist > d.range) continue;
      let da = Math.atan2(dy, dx) - ang;
      while (da > Math.PI) da -= TAU;
      while (da < -Math.PI) da += TAU;
      if (Math.abs(da) <= cone + 0.2) {
        if (p.type === 'tree') igniteTree(this, p, u);
        else this.damageProp(p, d.dps * dt);
      }
    }
  }

  // Swing timer, cooldown and the moment the blow lands (halfway through).
  meleeTick(u, dt) {
    const d = u.def;
    u.atk = Math.max(0, u.atk - dt / d.atkTime);
    u.cdT -= dt;
    if (u.atkHit && u.atk <= 0.5) {
      u.atkHit = false;
      const v = u.target;
      if (v && !v.dead && !missesFor(v, u) && Math.hypot(v.x - u.x, v.y - u.y) <= d.reach * 1.5 + v.def.radius) {
        this.hurt(v, d.damage * (0.85 + Math.random() * 0.3), v.x, v.y, undefined, u);
        if (this.sfx) this.sfx('hit', v.x);
        if (d.weapon === 'katana') {
          for (let i = 0; i < (Math.random() < 0.3 ? 1 : 0); i++) {
            this.puffs.push({
              x: v.x + (Math.random() - 0.5) * 14,
              y: v.y + (Math.random() - 0.5) * 8,
              vx: (Math.random() - 0.5) * 30,
              vy: -10 - Math.random() * 20,
              age: 0,
              size: 9 + Math.random() * 9,
              life: 1 + Math.random() * 0.6,
              white: true,
            });
          }
        }
      }
    }
  }

  // The Robot Juggernaut: walk up (thrusters to catch runners) and punch whoever is in reach.
  stepJugger(u, dt) {
    const d = u.def;
    const t = this.acquire(u, dt);
    u.swingCd = Math.max(0, (u.swingCd || 0) - dt);
    u.chargeT = Math.max(0, (u.chargeT || 0) - dt);
    u.chargeCd = Math.max(0, (u.chargeCd || 0) - dt);
    if (u.swing > 0) {
      const before = u.swing;
      u.swing += dt;
      u.pose = 1;
      // he lunges into the punch, so whoever is backing away can't just step out of it
      const mark = u.target;
      if (u.swing < d.windup && mark && !mark.dead) {
        const dx = mark.x - u.x;
        const dy = mark.y - u.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist > d.slamAt * 0.75) {
          u.x += (dx / dist) * d.lunge * dt;
          u.y += (dy / dist) * d.lunge * dt;
          u.moving = true;
        }
      }
      if (before < d.windup && u.swing >= d.windup) this.jugHit(u);
      if (u.swing >= d.windup + d.recover) u.swing = 0;
      return;
    }
    if (t) {
      const dx = t.x - u.x;
      const dy = t.y - u.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
      if (dist - t.def.radius <= d.reach) {
        if (u.swingCd <= 0) {
          u.blows = (u.blows || 0) + 1;
          this.jugStart(u, u.blows % d.slam.every === 0 ? 'slam' : 'punch', d);
        }
      } else {
        const c = d.charge;
        if (dist - t.def.radius > c.from && u.chargeCd <= 0) {
          u.chargeT = c.time;
          u.chargeCd = c.time + c.rest;
        }
        const speed = d.speed * u.speedMul * (u.chargeT > 0 ? c.boost : 1);
        u.x += (dx / dist) * speed * dt;
        u.y += (dy / dist) * speed * dt;
        u.moving = true;
      }
    } else this.marchStep(u, dt, d.speed * u.speedMul * 0.85);
    this.readyUp(u, dt);
  }

  jugStart(u, kind, a) {
    u.atkKind = kind;
    u.swing = 0.0001;
    u.chargeT = 0;
    u.swingCd = a.windup + a.recover + u.def.rest;
  }

  // hurt and throw everyone within `radius` of (x, y), and say how many were there
  jugBlow(u, x, y, radius, damage, push) {
    let count = 0;
    this.eachEnemyNear(u.side, x, y, radius + 24, (o) => {
      if (missesFor(o, u)) return;
      const dx = o.x - x;
      const dy = o.y - y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > radius + o.def.radius) return;
      count++;
      if (!o.def.noKnock && push) {
        o.kx += (dx / dist) * push;
        o.ky += (dy / dist) * push * 0.7;
      }
      if (damage) this.hurt(o, damage, o.x, o.y, 'blast', u);
    });
    return count;
  }

  // the punch lands, toward whoever he's after
  jugHit(u) {
    const d = u.def;
    let x = u.x;
    let y = u.y;
    {
      const t = u.target;
      let dx = u.facing;
      let dy = 0;
      let go = d.slamAt;
      if (t && !t.dead) {
        const dist = Math.hypot(t.x - u.x, t.y - u.y) || 1;
        dx = (t.x - u.x) / dist;
        dy = (t.y - u.y) / dist;
        go = Math.min(d.slamAt, dist);
      }
      x += dx * go;
      y += dy * go;
      u.strikeX = x - u.x;
      u.strikeY = y - u.y;
      const slam = u.atkKind === 'slam';
      const radius = slam ? d.slam.radius : d.slamRadius;
      this.jugBlow(u, x, y, radius, d.damage, d.knock);
      this.hitProps(x, y, radius, d.damage);
      const n = slam ? 14 : 8;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        const fling = slam ? 48 : 32;
        this.puffs.push({ x: x + Math.cos(a) * 6, y: y + FEET + Math.sin(a) * 2.5, vx: Math.cos(a) * fling, vy: Math.sin(a) * fling * 0.31 - 3, age: 0, life: 0.5 + Math.random() * 0.25, size: (slam ? 2.4 : 1.8) + Math.random(), dust: true });
      }
    }
    if (this.sfx) this.sfx(u.atkKind === 'slam' ? 'slam' : 'shot', x);
  }

  // Fortune's stomp. True while he is at it: he stands where he is, and the wave leaves his foot as it comes down
  stepStomp(u, dt) {
    const S = u.def.stomp;
    if (u.stompT == null) {
      u.stompWait = (u.stompWait === undefined ? 1.2 : u.stompWait) - dt;
      const t = u.target;
      if (u.stompWait > 0 || u.atk > 0 || !t || t.dead || Math.hypot(t.x - u.x, t.y - u.y) > S.within) return false;
      u.stompT = 0;
      u.stompDone = false;
    }
    u.stompT += dt;
    if (!u.stompDone && u.stompT >= S.windup) {
      u.stompDone = true;
      (this.luckWaves || (this.luckWaves = [])).push({ x: u.x, y: u.y, r: 6, src: u, side: u.side, hit: new Set(), n: 0 });
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        this.puffs.push({ x: u.x + Math.cos(a) * 9, y: u.y + FEET + Math.sin(a) * 4, vx: Math.cos(a) * 36, vy: Math.sin(a) * 14 - 3, age: 0, life: 0.5, size: 2.2, dust: true });
      }
      if (this.sfx) this.sfx('hit', u.x);
    }
    if (u.stompT >= S.time) {
      u.stompT = null;
      u.stompWait = S.every;
    }
    return true;
  }

  // Fortune's slam. True while he is at it: he hangs in the air over the spot, and the huge wave leaves it as he lands
  stepSlam(u, dt) {
    const S = u.def.slam;
    if (u.slamT == null) {
      u.slamWait = (u.slamWait === undefined ? S.first : u.slamWait) - dt;
      const t = u.target;
      if (u.slamWait > 0 || u.atk > 0 || u.stompT != null || !t || t.dead || Math.hypot(t.x - u.x, t.y - u.y) > S.within) return false;
      u.slamT = 0;
      u.slamDone = false;
      if (this.sfx) this.sfx('magic', u.x);
    }
    u.slamT += dt;
    if (!u.slamDone && u.slamT >= S.rise + S.float + S.fall) {
      u.slamDone = true;
      (this.luckWaves || (this.luckWaves = [])).push({ S, x: u.x, y: u.y, r: 10, src: u, side: u.side, hit: new Set(), n: 0 });
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * TAU;
        this.puffs.push({ x: u.x + Math.cos(a) * 14, y: u.y + FEET + Math.sin(a) * 6, vx: Math.cos(a) * 80, vy: Math.sin(a) * 30 - 4, age: 0, life: 0.75, size: 3.6, dust: true });
      }
      if (this.sfx) this.sfx('boom', u.x);
    }
    if (u.slamT >= S.time) {
      u.slamT = null;
      u.slamWait = S.every;
    }
    return true;
  }

  // the waves of luck on the field: each goes through every foe it passes over once, nearest first, and is spent after ten
  stepLuckWaves(dt) {
    if (!this.luckWaves || !this.luckWaves.length) return;
    for (const w of this.luckWaves) {
      const S = w.S || LUCK_WAVE; // (the stomp's, or the slam's)
      w.r += S.speed * dt;
      const reach = Math.min(w.r, S.range);
      const enemy = this.enemyGrids.get(w.side);
      if (!enemy || S.damage - S.less * w.n <= 0) continue;
      const met = [];
      for (const grid of enemy) {
        for (const cell of grid) {
          for (const o of cell) {
            if (o.dead || o.buried || o.isLamp || o.isSafe || w.hit.has(o)) continue;
            const dist = Math.hypot(o.x - w.x, (o.y - w.y) / S.flat);
            if (dist <= reach) met.push([dist, o]);
          }
        }
      }
      met.sort((a, b) => a[0] - b[0]);
      for (const [, o] of met) {
        const dmg = S.damage - S.less * w.n;
        if (dmg <= 0) break;
        w.hit.add(o);
        w.n++;
        this.hurt(o, dmg, o.x, o.y, undefined, w.src);
      }
    }
    this.luckWaves = this.luckWaves.filter((w) => w.r < (w.S || LUCK_WAVE).range + (w.S || LUCK_WAVE).fade);
  }

  stepMelee(u, dt) {
    const d = u.def;
    const t = this.acquire(u, dt);
    if ((d.slam && this.stepSlam(u, dt)) || (d.stomp && this.stepStomp(u, dt))) {
      if (t && Math.abs(t.x - u.x) > 3) u.facing = t.x > u.x ? 1 : -1;
      u.pose = Math.min(1, u.pose + dt * 6);
      return;
    }
    const speed = d.speed * u.speedMul;
    this.meleeTick(u, dt);
    if (t) {
      const dx = t.x - u.x;
      const dy = t.y - u.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
      this.aimAt(u, t, dt);
      const reach = d.reach + t.def.radius * 0.5;
      if (d.star) {
        u.starT -= dt;
        if (u.starT <= 0 && dist > reach * 1.6 && dist <= d.star.range) {
          this.throwStar(u, t);
          u.starT = d.star.cooldownMin + Math.random() * (d.star.cooldownMax - d.star.cooldownMin);
        }
      }
      let sp = speed;
      if (d.dash) {
        u.dashCd -= dt;
        if (!u.dashing && u.dashCd <= 0 && dist > d.dash.min && dist < d.dash.max) {
          u.dashing = true;
          if (d.star && u.starT <= d.star.cooldownMax * 0.6) {
            this.throwStar(u, t);
            u.starT = d.star.cooldownMin + Math.random() * (d.star.cooldownMax - d.star.cooldownMin);
          }
        }
        if (u.dashing) {
          if (dist <= reach * 1.1) {
            u.dashing = false;
            u.dashCd = d.dash.cd;
            u.cdT = Math.min(u.cdT, 0.04);
          } else sp = d.dash.speed;
        }
      }
      if (dist > reach * 0.85) {
        u.x += (dx / dist) * sp * dt;
        u.y += (dy / dist) * sp * dt;
        u.moving = true;
        if (u.dashing) {
          // a trail of little dust puffs left along the dash
          u.dustAcc += sp * dt;
          while (u.dustAcc >= 17) {
            u.dustAcc -= 17;
            this.puffs.push({
              x: u.x - (dx / dist) * u.dustAcc + (Math.random() - 0.5) * 2,
              y: u.y + 5 + (Math.random() - 0.5) * 2,
              vx: (Math.random() - 0.5) * 6,
              vy: -1 - Math.random() * 3,
              age: 0,
              life: 0.8 + Math.random() * 0.6,
              size: 1.2 + Math.random() * 0.8,
              dust: true,
            });
          }
        }
      } else if (d.strafe) {
        u.x += (-dy / dist) * u.strafeDir * d.strafe * dt;
        u.y += (dx / dist) * u.strafeDir * d.strafe * dt;
        u.moving = true;
      }
      if (dist <= reach && u.cdT <= 0 && u.atk <= 0) {
        u.atk = 1;
        u.atkHit = true;
        u.swing = u.swing > 0 ? -1 : 1;
        u.strafeDir = Math.random() < 0.5 ? 1 : -1;
        u.cdT = d.cooldownMin + Math.random() * (d.cooldownMax - d.cooldownMin);
      }
    } else {
      u.dashing = false;
      u.aim -= u.aim * Math.min(1, dt * 6);
      this.marchStep(u, dt, speed * 0.85);
    }
    this.readyUp(u, dt);
  }

  stepCavalry(u, dt) {
    const d = u.def;
    const t = this.acquire(u, dt);
    const speed = d.speed * u.speedMul;
    u.atk = Math.max(0, u.atk - dt / 0.4);
    u.cdT -= dt;
    if (u.retreatT > 0) {
      // carry on past the target, then wheel round for another pass
      u.retreatT -= dt;
      u.x += u.dirx * speed * 0.9 * dt;
      u.y += u.diry * speed * 0.9 * dt;
      if (Math.abs(u.dirx) > 0.05) u.facing = u.dirx > 0 ? 1 : -1;
      u.moving = true;
    } else if (t) {
      const dx = t.x - u.x;
      const dy = t.y - u.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
      u.charge = Math.min(1, u.charge + dt * 1.6);
      const s = speed * (0.5 + 0.5 * u.charge);
      u.x += (dx / dist) * s * dt;
      u.y += (dy / dist) * s * dt;
      u.moving = true;
      if (dist <= d.reach + t.def.radius && u.cdT <= 0) {
        if (!missesFor(t, u)) {
          t.kx += (dx / dist) * 120;
          t.ky += (dy / dist) * 120;
          this.hurt(t, d.damage * (0.85 + Math.random() * 0.3), t.x, t.y, undefined, u);
        }
        u.atk = 1;
        u.cdT = d.cooldown;
        u.retreatT = d.retreat * (0.8 + Math.random() * 0.5);
        const turn = (Math.random() - 0.5) * 0.9;
        const c = Math.cos(turn);
        const s2 = Math.sin(turn);
        u.dirx = (dx / dist) * c - (dy / dist) * s2;
        u.diry = (dx / dist) * s2 + (dy / dist) * c;
        u.charge = 0.35;
      }
    } else {
      u.charge = 0;
      this.marchStep(u, dt, speed * 0.55);
    }
    if (u.moving) u.anim += dt * (6 + 8 * u.charge);
    u.pose = u.moving || t ? Math.min(1, u.pose + dt * 6) : Math.max(0, u.pose - dt * 5);
  }

  stepGrenade(u, dt) {
    const d = u.def;
    const t = this.acquire(u, dt);
    const speed = d.speed * u.speedMul;
    u.throwT = Math.max(0, u.throwT - dt);
    if (t) {
      const dx = t.x - u.x;
      const dy = t.y - u.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
      if (dist > d.holdDist) {
        u.x += (dx / dist) * speed * dt;
        u.y += (dy / dist) * speed * dt;
        u.moving = true;
      } else if (dist < d.minRange) {
        u.x -= (dx / dist) * speed * 0.7 * dt;
        u.y -= (dy / dist) * speed * 0.7 * dt;
        u.moving = true;
      }
      u.cdT -= dt;
      if (u.cdT <= 0 && dist <= d.range && dist >= d.minRange * 0.8) {
        const o = this.rifleOrigin(u);
        const sp = dist * 0.07;
        const tx = t.x + (Math.random() - 0.5) * sp * 2;
        const ty = t.y + (Math.random() - 0.5) * sp * 2;
        const flight = Math.hypot(tx - o.x, ty - o.y);
        this.bombs.push({
          x0: o.x,
          y0: o.y,
          x1: tx,
          y1: ty,
          age: 0,
          dur: 0.35 + flight / 330, // under a second in the air, as measured in the original
          h: 8 + flight * 0.17,
          side: u.side,
          owner: u,
          damage: d.damage,
          radius: d.blastRadius,
          spin: (Math.random() < 0.5 ? -1 : 1) * (7 + Math.random() * 4),
        });
        u.throwT = d.throwTime;
        u.cdT = d.cooldownMin + Math.random() * (d.cooldownMax - d.cooldownMin);
      }
    } else {
      this.marchStep(u, dt, speed * 0.85);
    }
    this.readyUp(u, dt);
  }

  stepArcher(u, dt) {
    const d = u.def;
    const t = this.acquire(u, dt);
    const speed = d.speed * u.speedMul;
    if (t) {
      const dx = t.x - u.x;
      const dy = t.y - u.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
      this.aimAt(u, t, dt);
      if (u.drawT === 0 && dist > d.holdDist) {
        u.x += (dx / dist) * speed * dt;
        u.y += (dy / dist) * speed * dt;
        u.moving = true;
      } else if (u.drawT === 0 && dist < d.minRange) {
        u.x -= (dx / dist) * speed * 0.7 * dt;
        u.y -= (dy / dist) * speed * 0.7 * dt;
        u.moving = true;
      }
      u.reloadT = Math.max(0, u.reloadT - dt);
      u.aimHold = Math.max(0, u.aimHold - dt);
      if (u.drawT > 0) {
        u.aimHold = 0.9;
        u.drawT += dt;
        if (u.drawT >= d.drawTime) {
          this.loose(u, t);
          u.reloadT = 0.16;
          u.drawT = 0;
          u.cdT = d.cooldownMin + Math.random() * (d.cooldownMax - d.cooldownMin);
        }
      } else {
        u.cdT -= dt;
        // archers loose together: once one starts to draw, the others nearly ready join in
        const wave = this.volley[u.side] !== undefined && this.clock - this.volley[u.side] < 0.35 && u.cdT < 1.1;
        if ((u.cdT <= 0 || wave) && dist <= d.range && dist >= d.minRange * 0.6) {
          u.drawT = 0.0001;
          if (!wave) this.volley[u.side] = this.clock;
        }
      }
    } else {
      u.drawT = 0;
      u.aimHold = 0;
      u.aim -= u.aim * Math.min(1, dt * 6);
      this.marchStep(u, dt, speed * 0.85);
    }
    // the bow is carried low while walking and only comes up for the shot
    if (u.moving) u.anim += dt * 7.3;
    if (u.aimHold > 0) u.pose = Math.min(1, u.pose + dt * 8);
    else u.pose = Math.max(0, u.pose - dt * 5);
  }

  // An arrow flies along a straight ground path with a high arc, then lands
  // where the target was (and may hit whoever is standing there).
  loose(u, t) {
    const d = u.def;
    const m = this.muzzleOf(u);
    const dist = Math.hypot(t.x - m.x, t.y - m.y);
    const sp = 6 + dist * 0.03;
    this.arrows.push({
      x0: m.x,
      y0: m.y,
      x1: t.x + (Math.random() - 0.5) * sp * 2,
      y1: t.y + (Math.random() - 0.5) * sp * 2,
      age: 0,
      dur: 0.06 + dist / d.arrowSpeed,
      h: dist * 0.32, // the arc peaks about a third as high as the shot is long
      side: u.side,
      owner: u,
      damage: d.damage,
    });
    u.recoil = 1;
    if (this.sfx) this.sfx('bow', m.x);
  }

  // A ninja's throwing star: a short, low arc to where the target stands.
  throwStar(u, t) {
    const d = u.def;
    const o = this.rifleOrigin(u);
    const dist = Math.hypot(t.x - o.x, t.y - o.y);
    const sp = 4 + dist * 0.04;
    const tx = t.x + (Math.random() - 0.5) * sp * 2;
    const ty = t.y + (Math.random() - 0.5) * sp * 2;
    for (let i = 0; i < 3; i++) {
      this.arrows.push({
        kind: 'star',
        owner: u,
        x0: o.x,
        y0: o.y,
        x1: tx + (Math.random() - 0.5) * 3,
        y1: ty + (Math.random() - 0.5) * 3,
        age: -i * 0.09,
        dur: 0.2 + dist / d.star.speed,
        h: 6 + dist * 0.08,
        side: u.side,
        damage: d.star.damage,
      });
    }
    u.atk = 1;
    u.swing = u.swing > 0 ? -1 : 1;
    if (this.sfx) this.sfx('whoosh', u.x);
  }

  stepArrows(dt) {
    let gone = false;
    for (const a of this.arrows) {
      a.age += dt;
      if (this.magnets.length && a.age > 0) {
        const at = (k) => [a.x0 + (a.x1 - a.x0) * k, a.y0 + (a.y1 - a.y0) * k];
        const wall = blockCross(this, a.side, ...at(Math.max(0, (a.age - dt) / a.dur)), ...at(Math.min(1, a.age / a.dur)));
        if (wall) {
          blockHit(this, wall, a.damage, a.x0, a.y0);
          a.dead = true;
          gone = true;
          continue;
        }
      }
      if (this.magnets.length && a.age > 0 && a.age < a.dur) {
        const q = a.age / a.dur;
        const gx = a.x0 + (a.x1 - a.x0) * q;
        const gy = a.y0 + (a.y1 - a.y0) * q;
        if (magnetCatch(this, a.side, a.kind === 'star' ? 'star' : 'arrow', gx, gy, { x: a.x0, y: a.y0 }, { damage: a.damage, owner: a.owner })) {
          a.dead = true;
          gone = true;
          continue;
        }
      }
      if (this.shields.length && a.age > 0) {
        // has the ground under it just gone through a shield? (they are lobbed high, but it covers those behind)
        const p0 = Math.max(0, (a.age - dt) / a.dur);
        const p1 = Math.min(1, a.age / a.dur);
        const at = (p) => [a.x0 + (a.x1 - a.x0) * p, a.y0 + (a.y1 - a.y0) * p];
        const guard = shieldCross(this, a.side, ...at(p0), ...at(p1));
        if (guard) {
          const p = p0 + (p1 - p0) * guard.q;
          shieldHit(this, guard.s, a.damage, guard.x, guard.y - Math.min(14, 4 * a.h * p * (1 - p)));
          a.dead = true;
          gone = true;
          continue;
        }
      }
      if (a.age < a.dur) continue;
      a.dead = true;
      gone = true;
      let hit = null;
      let bestD2 = Infinity;
      let dodged = null;
      const search = () => this.eachEnemyNear(a.side, a.x1, a.y1, 24, (o) => {
        const dx = o.x - a.x1;
        const dy = o.y - a.y1;
        const d2 = dx * dx + dy * dy;
        const r = o.def.radius + 3;
        if (d2 <= r * r && missesFor(o, a.owner)) {
          dodged = o;
          return;
        }
        if (d2 <= r * r && d2 < bestD2) {
          bestD2 = d2;
          hit = o;
        }
      });
      search();
      if (!hit && dodged) {
        // it goes past Fortune and comes down a little way behind him, where it may well hit somebody else
        const dx = a.x1 - a.x0;
        const dy = a.y1 - a.y0;
        const dl = Math.hypot(dx, dy) || 1;
        const away = Math.min(220, Math.max(44, dl));
        a.x1 = clamp(a.x1 + (dx / dl) * away, 0, this.w);
        a.y1 = clamp(a.y1 + (dy / dl) * away, 0, this.h);
        search();
        if (!hit) {
          let bd = Infinity;
          for (const o of this.units) {
            if (o.dead || o === a.owner || o.def.charmed) continue;
            const d2 = (o.x - a.x1) ** 2 + (o.y - a.y1) ** 2;
            const r = o.def.radius + 3;
            if (d2 <= r * r && d2 < bd) {
              bd = d2;
              hit = o;
            }
          }
        }
      }
      if (!hit && lampAtPoint(this, a.x1, a.y1)) strikeLamp(this);
      if (hit) this.hurt(hit, a.damage, a.x1, a.y1, a.kind === 'star' ? undefined : 'arrow', a.owner);
      else this.hitProps(a.x1, a.y1, 4, a.damage);
      if (a.kind !== 'star' && this.onArrowLand) this.onArrowLand(a);
    }
    if (gone) this.arrows = this.arrows.filter((a) => !a.dead);
  }

  stepBombs(dt) {
    let gone = false;
    for (const b of this.bombs) {
      b.age += dt;
      if (this.magnets.length && b.age > 0.1) {
        const at = (k) => [b.x0 + (b.x1 - b.x0) * k, b.y0 + (b.y1 - b.y0) * k];
        const wall = blockCross(this, b.side, ...at(Math.max(0, (b.age - dt) / b.dur)), ...at(Math.min(1, b.age / b.dur)));
        if (wall) {
          blockHit(this, wall, b.damage, b.x0, b.y0);
          this.blasts.push({ x: wall.x, y: wall.y, age: 0, life: 4.4, r: b.radius * 0.7, seed: Math.random() });
          if (this.sfx) this.sfx('boom', wall.x);
          b.dead = true;
          gone = true;
          continue;
        }
        const q = Math.min(1, b.age / b.dur);
        if (magnetCatch(this, b.side, 'bomb', b.x0 + (b.x1 - b.x0) * q, b.y0 + (b.y1 - b.y0) * q, { x: b.x0, y: b.y0 }, { damage: b.damage, radius: b.radius, owner: b.owner })) {
          b.dead = true;
          gone = true;
          continue;
        }
      }
      if (b.age < b.dur) continue;
      b.dead = true;
      gone = true;
      this.explode(b);
    }
    if (gone) this.bombs = this.bombs.filter((b) => !b.dead);
  }

  // A grenade blast: damage with falloff, knockback, a fireball and smoke.
  explode(b) {
    const past = blastPast(this, b.x0, b.y0, b.x1, b.y1, b.radius, b.owner);
    if (past) {
      b.x1 = past.x;
      b.y1 = past.y;
    }
    const x = b.x1;
    const y = b.y1;
    if (this.sfx && !b.quiet) this.sfx('boom', x);
    if (!b.quiet) this.blasts.push({ x, y, age: 0, life: 4.4, r: b.radius, seed: Math.random() });
    safeBlast(this, x, y, b.radius);
    const reach = b.radius;
    this.eachBlastTarget(past, b.side, b.owner, x, y, reach + 14, (o) => {
      if (missesFor(o, b.owner)) return;
      const dx = o.x - x;
      const dy = o.y - y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > reach + o.def.radius) return;
      const f = Math.max(0.25, 1 - dist / (reach + o.def.radius));
      o.kx += (dx / dist) * 300 * f;
      o.ky += (dy / dist) * 300 * f;
      this.hurt(o, b.damage * f, o.x, o.y, 'blast', b.owner);
    });
    this.hitProps(x, y, reach, b.damage);
  }

  // A killed unit's headgear is thrown high into the air.
  // A robot goes to pieces: a flash, a shower of sparks and his pods, lens, plating and helmet flying off.
  blowApart(u) {
    this.blasts.push({ x: u.x, y: u.y - 2, age: 0, life: 4.4, r: u.def.boom || 15, seed: Math.random() });
    safeBlast(this, u.x, u.y - 2, u.def.boom || 15);
    if (u.def.mega) zordDeath(this, u);
    if (u.def.rapid) gatlingCookOff(this, u);
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * TAU;
      const sp = 50 + Math.random() * 130;
      this.sparks.push({ x: u.x, y: u.y - 3, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, life: 0.3 + Math.random() * 0.35, max: 0.65 });
    }
    for (const part of u.def.parts || ['botpod', 'botpod', 'botlens', 'botplate', 'botplate', 'trooper']) {
      this.debris.push({ x: u.x, y: u.y, z: 12, vx: (Math.random() - 0.5) * 150, vy: (Math.random() - 0.5) * 80, vz: 170 + Math.random() * 180, rot: Math.random() * 6, spin: (Math.random() < 0.5 ? -1 : 1) * (7 + Math.random() * 10), age: 0, species: part });
    }
    for (let i = 0; i < 4; i++) {
      this.puffs.push({ x: u.x + (Math.random() - 0.5) * 14, y: u.y - 2 + (Math.random() - 0.5) * 10, vx: (Math.random() - 0.5) * 20, vy: -14 - Math.random() * 14, age: 0, life: 1 + Math.random() * 0.6, size: 4 + Math.random() * 4 });
    }
    if (this.sfx) this.sfx('boom', u.x);
  }

  launchDrop(u) {
    this.debris.push({
      x: u.x,
      y: u.y,
      z: 10,
      vx: u.kx * 0.5 + (Math.random() - 0.5) * 60,
      vy: u.ky * 0.5 + (Math.random() - 0.5) * 40,
      vz: 250 + Math.random() * 130,
      rot: Math.random() * 6,
      spin: (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 8),
      age: 0,
      species: u.species,
    });
  }

  stepDebris(dt) {
    let gone = false;
    for (const d of this.debris) {
      d.age += dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vz -= 640 * dt;
      d.z += d.vz * dt;
      d.rot += d.spin * dt;
      if (d.z <= 0) {
        d.dead = true;
        gone = true;
        if (this.onDebrisLand) this.onDebrisLand(d);
      }
    }
    if (gone) this.debris = this.debris.filter((d) => !d.dead);
  }

  // Standing around. A soldier lowers readiness and lets the eyes wander;
  // the sniper runs his own routine (see SNIPER_IDLES).
  idleStep(u, dt) {
    u.pose = Math.max(0, u.pose - dt * 5);
    if (u.species === 'sniper') {
      u.prone = Math.max(0, u.prone - dt / u.def.riseTime);
      u.laser = false;
      u.aimT = 0;
      u.idleT += dt;
      if (u.idleT >= u.idleDur) {
        const next = pickSniperIdle(u.idleKind);
        u.idleKind = next.kind;
        u.idleDur = next.dur;
        u.idleT = 0;
      }
      return;
    }
    u.gazeT -= dt;
    if (u.gazeT <= 0) {
      u.gaze = pickGaze();
      u.gazeT = 0.8 + Math.random() * 1.8;
    }
  }

  // Soft collisions use their own finer, flat grid (cells just wider than
  // the push distance): dense crowds put hundreds of soldiers in one big
  // targeting cell, but only a handful within reach of each other.
  separate() {
    const units = this.units;
    const cols = this.sepCols;
    const rows = this.sepRows;
    if (this.sepHead.length !== cols * rows) this.sepHead = new Int32Array(cols * rows);
    if (this.sepNext.length < units.length) this.sepNext = new Int32Array(units.length * 2);
    const head = this.sepHead;
    const next = this.sepNext;
    // the original's crowds shove each other well apart; Lammy Mode keeps the old, tighter and softer pile
    const sepScale = this.lammy ? 0.765 : 1.3;
    const pushK = this.lammy ? 0.3 : 0.55;
    head.fill(-1);
    // (robots are not shoved into water by the crowd round them: where they stood before is remembered)
    for (const u of units) if (u.def.robot) { u.sepX = u.x; u.sepY = u.y; }
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (u.dead || u.buried || u.latched) continue;
      let c = (u.x / SEP_CELL) | 0;
      let r = (u.y / SEP_CELL) | 0;
      c = c < 0 ? 0 : c >= cols ? cols - 1 : c;
      r = r < 0 ? 0 : r >= rows ? rows - 1 : r;
      next[i] = head[r * cols + c];
      head[r * cols + c] = i;
    }
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (u.dead || u.buried || u.latched) continue;
      let cx = (u.x / SEP_CELL) | 0;
      let cy = (u.y / SEP_CELL) | 0;
      cx = cx < 0 ? 0 : cx >= cols ? cols - 1 : cx;
      cy = cy < 0 ? 0 : cy >= rows ? rows - 1 : cy;
      for (let gy = cy - 1; gy <= cy + 1; gy++) {
        if (gy < 0 || gy >= rows) continue;
        for (let gx = cx - 1; gx <= cx + 1; gx++) {
          if (gx < 0 || gx >= cols) continue;
          for (let j = head[gy * cols + gx]; j !== -1; j = next[j]) {
            if (j <= i) continue;
            const o = units[j];
            const room = this.admin && u.side === o.side ? ((u.big || 1) + (o.big || 1)) / 2 : 1;
            const sep = ((u.def.sep + o.def.sep) / 2) * sepScale * room;
            let dx = o.x - u.x;
            let dy = o.y - u.y;
            let d2 = dx * dx + dy * dy;
            if (d2 >= sep * sep) continue;
            if (d2 < 0.0001) {
              dx = Math.random() - 0.5;
              dy = Math.random() - 0.5;
              d2 = dx * dx + dy * dy;
            }
            const d = Math.sqrt(d2);
            const push = (sep - d) * pushK;
            const nx = dx / d;
            const ny = dy / d;
            u.x -= nx * push;
            u.y -= ny * push;
            o.x += nx * push;
            o.y += ny * push;
          }
        }
      }
    }
    const T = this.terrain;
    for (const u of units) {
      if (!u.def.robot || u.dead || u.buried || u.alt > 0.15 || u.sepX === undefined) continue;
      if (T.at(u.x, u.y + FEET) & WATER && !(T.at(u.sepX, u.sepY + FEET) & WATER)) {
        u.x = u.sepX;
        u.y = u.sepY;
      }
    }
    const maxX = this.w - 14;
    const maxY = this.h - 24;
    for (const u of units) {
      if (u.x < 14) u.x = 14;
      else if (u.x > maxX) u.x = maxX;
      if (u.y < 24) u.y = 24;
      else if (u.y > maxY) u.y = maxY;
    }
  }

  stepBullets(dt) {
    let anyGone = false;
    const charmed = this.units.some((u) => u.def.charmed) ? this.units.filter((u) => u.def.charmed && !u.dead) : null;
    for (const b of this.bullets) {
      const px = b.x;
      const py = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.dist += Math.hypot(b.vx, b.vy) * dt;
      if (b.dist > 380 || b.x < 0 || b.x > this.w || b.y < 0 || b.y > this.h) {
        b.dead = true;
        anyGone = true;
        continue;
      }
      // into a magnet's block of weapons?
      const wall = this.magnets.length ? blockCross(this, b.side, px, py, b.x, b.y) : null;
      if (wall) {
        if (b.tracer) gatlingImpact(this, wall.x, wall.y, Math.atan2(b.vy, b.vx));
        blockHit(this, wall, b.damage, px, py);
        b.dead = true;
        anyGone = true;
        continue;
      }
      // stopped by a shield?
      const guard = this.shields.length ? shieldCross(this, b.side, px, py, b.x, b.y) : null;
      if (guard) {
        if (b.tracer) gatlingImpact(this, guard.x, guard.y, Math.atan2(b.vy, b.vx));
        shieldHit(this, guard.s, b.damage, guard.x, guard.y);
        b.dead = true;
        anyGone = true;
        continue;
      }
      if (this.shotBlocked(b.x, b.y, b.damage)) {
        if (b.tracer) gatlingImpact(this, b.x, b.y, Math.atan2(b.vy, b.vx));
        b.dead = true;
        anyGone = true;
        continue;
      }
      // a shot heading for Fortune just whistles past him: it bends a hair, and goes by on the side it came from
      const secretShot = touchesFortune(b.owner);
      if (charmed && !b.missed && !secretShot) {
        for (const c of charmed) {
          if (c.side === b.side) continue;
          const dx = c.x - b.x;
          const dy = c.y - b.y;
          const sp = Math.hypot(b.vx, b.vy) || 1;
          if (dx * dx + dy * dy > 72 * 72 || (b.vx * dx + b.vy * dy) / sp <= 0) continue;
          const nx = -b.vy / sp;
          const ny = b.vx / sp;
          const s = dx * nx + dy * ny;
          if (Math.abs(s) > c.def.radius + 9) continue;
          const away = (c.def.radius + 7) * (s >= 0 ? -1 : 1);
          const tx = c.x + nx * away - b.x;
          const ty = c.y + ny * away - b.y;
          const tl = Math.hypot(tx, ty) || 1;
          b.line = { x0: b.x, y0: b.y, dx: b.vx / sp, dy: b.vy / sp, cx: c.x, cy: c.y }; // (the way it was going: it comes back to it once past him)
          b.vx = (tx / tl) * sp;
          b.vy = (ty / tl) * sp;
          b.missed = true;
          break;
        }
      }
      if (b.missed) {
        // once past him it curves back onto the line it was on, so it goes on to whoever stands behind him
        const L = b.line;
        if (L && (L.cx - b.x) * L.dx + (L.cy - b.y) * L.dy < 0) {
          const sp = Math.hypot(b.vx, b.vy) || 1;
          const err = (b.x - L.x0) * -L.dy + (b.y - L.y0) * L.dx;
          const ax = L.dx * 40 + L.dy * err;
          const ay = L.dy * 40 - L.dx * err;
          const al = Math.hypot(ax, ay) || 1;
          b.vx = (ax / al) * sp;
          b.vy = (ay / al) * sp;
        }
        // it has gone by Fortune: from here it hits whoever it meets, friend or foe
        let who = null;
        for (const u of this.units) {
          if (u.dead || u === b.owner || u.def.charmed) continue;
          const r = u.def.radius + 1;
          if (Math.abs(u.x - b.x) > 40 + r || Math.abs(u.y - b.y) > 40 + r) continue;
          if (segDist2(px, py, b.x, b.y, u.x, u.y) <= r * r) {
            who = u;
            break;
          }
        }
        if (who) {
          b.dead = true;
          anyGone = true;
          if (b.tracer) gatlingImpact(this, b.x, b.y - airLift(who), Math.atan2(b.vy, b.vx));
          this.hurt(who, b.damage, b.x, b.y, 'bullet', b.owner);
        }
        continue;
      }
      const enemy = this.enemyGrids.get(b.side);
      if (!enemy || !enemy.length) continue;
      const cx = this.cellCol(b.x);
      const cy = this.cellRow(b.y);
      let hit = null;
      for (let gy = cy - 1; gy <= cy + 1 && !hit; gy++) {
        if (gy < 0 || gy >= this.rows) continue;
        for (let gx = cx - 1; gx <= cx + 1 && !hit; gx++) {
          if (gx < 0 || gx >= this.cols) continue;
          for (let g = 0; g < enemy.length && !hit; g++) {
            const cell = enemy[g][gy * this.cols + gx];
            for (let i = 0; i < cell.length; i++) {
              const u = cell[i];
              if (u.dead || (u.def.charmed && !secretShot)) continue;
              const r = u.def.radius + 1;
              if (segDist2(px, py, b.x, b.y, u.x, u.y) <= r * r) {
                hit = u;
                break;
              }
            }
          }
        }
      }
      if (hit) {
        b.dead = true;
        anyGone = true;
        if (b.tracer) gatlingImpact(this, b.x, b.y - airLift(hit), Math.atan2(b.vy, b.vx));
        this.hurt(hit, b.damage, b.x, b.y, 'bullet', b.owner);
      }
    }
    if (anyGone) this.bullets = this.bullets.filter((b) => !b.dead);
  }

  stepEffects(dt) {
    for (const s of this.sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
    }
    if (this.sparks.some((s) => s.life <= 0)) this.sparks = this.sparks.filter((s) => s.life > 0);

    for (const g of this.ghosts) g.age += dt;
    if (this.ghosts.some((g) => g.age > GHOST_LIFE)) this.ghosts = this.ghosts.filter((g) => g.age <= GHOST_LIFE);

    for (const s of this.streaks) {
      s.age += dt;
      const from = s.dist;
      s.dist = Math.min(s.total, s.dist + SNIPER_BULLET_SPEED * dt);
      const c = Math.cos(s.ang);
      const sn = Math.sin(s.ang);
      for (const h of s.hits) {
        if (!h.done && h.dist <= s.dist) {
          h.done = true;
          if (!h.u.dead) this.hurt(h.u, h.dmg, h.u.x, h.u.y, 'snipe', s.owner);
        }
      }
      if (s.dist >= s.total) {
        // the round has landed; its smoke line hangs in the air a moment longer
        s.fade = (s.fade || 0) + dt;
        if (s.fade > 1.4) s.gone = true;
      }
    }
    if (this.streaks.some((s) => s.gone)) this.streaks = this.streaks.filter((s) => !s.gone);

    for (const p of this.puffs) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.97;
      p.vy *= 0.97;
    }
    if (this.puffs.some((p) => p.age > p.life)) this.puffs = this.puffs.filter((p) => p.age <= p.life);

    this.stepRockets(dt);

    for (const c of this.casings) {
      c.age += dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 260 * dt;
      c.rot += c.spin * dt;
    }
    if (this.casings.some((c) => c.age > c.life)) this.casings = this.casings.filter((c) => c.age <= c.life);

    stepZordFx(this, dt);
    stepGatlingFx(this, dt);
    stepGibbonFx(this, dt);
    stepGatorFx(this, dt);
    stepChimeraFx(this, dt);
    stepMalfFx(this, dt);
    stepShieldFx(this, dt);
    stepDrillFx(this, dt);
    stepMagnetFx(this, dt);
    stepVoltFx(this, dt);
    stepMagicianFx(this, dt);
    stepMoneyFx(this, dt);
    stepSaltFx(this, dt);
    stepGenieFx(this, dt);
    stepGizardFx(this, dt);
    stepDruidFx(this, dt);
    stepGravityFx(this, dt);
    stepBardFx(this, dt);
    this.stepLuckWaves(dt);
    stepVampireFx(this, dt);

    for (const f of this.flames) {
      f.age += dt;
      if (f.beam) {
        moveBeamPuff(f);
        continue;
      }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vx *= 0.975;
      f.vy *= 0.975;
    }
    if (this.flames.some((f) => f.age > f.life)) this.flames = this.flames.filter((f) => f.age <= f.life);

    for (const c of this.corpses) c.age += dt;
    const gone = (c) => c.age > (c.zap ? 1.5 + ZAP_TIME : 1.5);
    if (this.corpses.some(gone)) this.corpses = this.corpses.filter((c) => !gone(c));

    for (const b of this.blasts) b.age += dt;
    if (this.blasts.some((b) => b.age > b.life)) this.blasts = this.blasts.filter((b) => b.age <= b.life);
  }

  // The eraser: removes units under the brush with no ghost or helmet.
  // (`only`: in a Red vs Blue group, a player may only take away the units of their own side)
  // one side takes everything of its own off the field (in a group: each player clears only their own)
  clearSide(side) {
    for (const u of this.units) if (u.team === side) u.dead = true;
    this.units = this.units.filter((u) => !u.dead);
    this.props = this.props.filter((p) => p.by !== side);
    const t = this.terrain;
    const kept = t.strokes.filter((s) => s.by !== side);
    if (kept.length !== t.strokes.length) {
      t.strokes = kept;
      t.restamp();
      t.version++;
    }
    this.rebuild();
  }

  eraseAt(x, y, r, only) {
    const r2 = r * r;
    let any = false;
    this.props = this.props.filter((p) => Math.hypot(p.x - x, p.y - 6 - y) > r + 4);
    this.terrain.erase(x, y + FEET, r);
    for (const u of this.units) {
      if (only && u.team !== only) continue;
      const dx = u.x - x;
      const dy = u.y - y;
      if (dx * dx + dy * dy <= r2) {
        u.dead = true;
        any = true;
      }
    }
    if (!any) return;
    this.units = this.units.filter((u) => !u.dead);
    this.rebuild();
  }

  // the admin's Time stop: only those with God mode move; all else hangs where it is, shots too, until time goes on
  updateStopped(dt) {
    const A = this.admin;
    for (const u of this.units) {
      if (u.dead) continue;
      u.big = sizeOf(A, u);
      if (adminHas(A, u, 'god') && !adminHas(A, u, 'freeze')) this.stepUnit(u, dt);
      else {
        u.moving = false;
        u.hit = Math.max(0, u.hit - dt);
        u.flash = Math.max(0, (u.flash || 0) - dt);
      }
    }
    stepAdmin(this, dt);
    if (this.anyDead) {
      this.units = this.units.filter((u) => !u.dead);
      this.anyDead = false;
    }
  }

  update(dt) {
    this.rebuild();
    if (this.admin?.stopped) {
      this.updateStopped(dt);
      return;
    }
    this.centroidT -= dt;
    if (this.centroidT <= 0) {
      this.centroidT = 0.5;
      this.computeCentroids();
    }
    this.stepGroups(dt);
    findShields(this);
    findWalls(this);
    findMagnets(this);
    for (const u of this.units) {
      if (u.dead) continue;
      const A = this.admin;
      if (!A) {
        this.stepUnit(u, dt);
        continue;
      }
      u.big = sizeOf(A, u);
      u.chill = adminHas(A, u, 'freeze'); // (drawn a little bluer: draw_units.js)
      u.cloaked = adminHas(A, u, 'ghost'); // (Invisible: seen through, and nobody can pick them out)
      if (u.target?.cloaked) u.target = null;
      if (u.marchTarget?.cloaked) u.marchTarget = null;
      if (adminHas(A, u, 'freeze')) u.moving = false;
      else this.stepUnit(u, adminHas(A, u, 'fast') ? dt * 2.5 : u.rage ? dt * 1.6 : dt);
    }
    this.stepFuses(dt);
    this.clock += dt;
    this.separate();
    if (this.stats && !this.stats.final) {
      this.time += dt;
      this.stats.sampleT -= dt;
      if (this.stats.sampleT <= 0) {
        this.stats.sampleT += 0.25;
        this.stats.samples.push([this.time, this.countTeam('red'), this.countTeam('blue')]);
      }
    }
    this.stepBullets(dt);
    this.stepArrows(dt);
    this.stepBombs(dt);
    this.stepOrbs(dt);
    this.stepSpells(dt);
    stepBubbleFx(this, dt);
    this.stepRises(dt);
    stepTreeFire(this, dt);
    this.stepProps(dt);
    stepSafe(this, dt);
    stepPillows(this, dt);
    stepSlapPucks(this, dt);
    this.stepDebris(dt);
    this.stepEffects(dt);
    stepAdmin(this, dt);
    if (this.anyDead) {
      this.units = this.units.filter((u) => !u.dead);
      this.anyDead = false;
    }
  }
}

installBeasts(World);
