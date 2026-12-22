import { TAU, FEET, GAIT } from './config.js?v=771';
import { WATER, ICE, WALL } from './terrain.js?v=771';
import { igniteTree } from './fire.js?v=771';
import { detour } from './detour.js?v=771';
import { safeShot, safeBlast } from './safe.js?v=771';
import { stepErrand } from './keysafe.js?v=771';

// half the ground each object takes up: measured as the closest the original will set two of them
const FOOT = { tree: 11.5, barrel: 7.4, tower: 17, mine: 7.4, rock: 15 };

// Everything the Animals and Mythical tabs add to the world, plus the terrain physics:
// the beast brain, the mage's bolts, the necromancer's skeletons, zombie infection,
// and how water, ice, walls, mines, barrels, and trees affect everyone.
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

const BARREL_HP = 28;
const TREE_R = 5;
const TOWER_R = 10;
const ROCK_R = 11; // (a boulder from a map: solid to walkers and to shots)
const BARREL_R = 5;
const MINE_R = 8;

export function installBeasts(World) {
  const P = World.prototype;

  // ------------------------------------------------------------ the frame step
  P.stepUnit = function (u, dt) {
    if (u.lofted) return; // (up in the lamp's tornado: gizard.js has him)
    if (u.held) return; // (in the admin panel's hand: admin.js has him)
    if (u.bubble) {
      // floating in one of the Bubble Witch's bubbles (bubble.js moves it)
      u.breath += dt;
      return;
    }
    if (u.rise !== undefined && u.rise < 1) {
      // clawing up out of the ground
      u.rise = Math.min(1, u.rise + dt / (u.riseT || 0.75));
      u.breath += dt;
      return;
    }
    if (u.slip > 0) {
      this.stepSlip(u, dt);
      return;
    }
    const ox = u.x;
    const oy = u.y;
    this.stepUnitCore(u, dt);
    if (!u.dead) this.applyTerrain(u, ox, oy, dt);
  };

  // As on the original's banana peel: up and over in a somersault, flat on its back seeing stars, then up again.
  // It does no damage, and while it lasts there is nothing the unit can do.
  const FLIP = 0.55;
  const DOWN = 1.45;
  const RISE = 0.3;
  const FLAT = -1.45;

  P.trip = function (u, vx, vy) {
    if (u.def.unstoppable) return false;
    if (u.dead || u.buried || u.soapShield || u.slip > 0 || (u.rise !== undefined && u.rise < 1)) return false;
    u.slip = FLIP + DOWN + RISE;
    u.slipAge = 0;
    u.slipV = [vx, vy];
    u.tilt = -0.001;
    u.tripDX = u.tripDY = 0;
    this.forget(u);
    u.doze = 0;
    return true;
  };

  // whatever it was in the middle of is lost
  P.forget = function (u) {
    u.moving = u.atkHit = u.slamHit = u.castFire = u.charging = u.firing = u.laser = false;
    u.burstLeft = u.castT = u.atk = u.slamT = u.throwT = u.drawT = u.aimT = u.prone = u.flyT = u.alt = u.salvo = u.chargeT = 0;
    u.atkKind = u.beam = u.stormT = u.leap = u.swipeT = null;
    u.form = null;
  };

  P.stepSlip = function (u, dt) {
    u.hit = Math.max(0, u.hit - dt);
    u.flash = Math.max(0, u.flash - dt);
    u.breath += dt;
    u.slip -= dt;
    const before = u.slipAge;
    const age = (u.slipAge += dt);
    const slide = Math.max(0, 1 - age / FLIP);
    u.x += (u.slipV[0] * slide + (u.kx || 0)) * dt;
    u.y += (u.slipV[1] * slide + (u.ky || 0)) * dt;
    const decay = Math.max(0, 1 - dt * 5);
    u.kx = (u.kx || 0) * decay;
    u.ky = (u.ky || 0) * decay;
    let angle = FLAT;
    u.tripDX = u.tripDY = 0;
    if (age < FLIP) {
      const p = age / FLIP;
      angle = (FLAT - TAU) * (p * (1.35 - 0.35 * p));
      // it turns about its middle while it is in the air, and about its feet as it comes to lie
      const mid = p < 0.72 ? 1 : 1 - (p - 0.72) / 0.28;
      u.tripDX = -(u.facing || 1) * FEET * Math.sin(angle) * mid;
      u.tripDY = (Math.cos(angle) - 1) * FEET * mid - Math.sin(Math.PI * p) * 17;
    } else if (age >= FLIP + DOWN) {
      const q = Math.min(1, (age - FLIP - DOWN) / RISE);
      angle = FLAT * (1 - q * q);
    }
    if (before < FLIP && age >= FLIP) {
      // flat on its back with a puff of dust
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        this.puffs.push({ x: u.x + Math.cos(a) * 7, y: u.y + FEET + Math.sin(a) * 2.5, vx: Math.cos(a) * 26, vy: Math.sin(a) * 8 - 3, age: 0, life: 0.4, size: 1.6 + Math.random(), dust: true });
      }
      if (this.sfx) this.sfx('hit', u.x);
    }
    // (never exactly nothing: any tilt shows it with its lights out)
    u.tilt = angle || -0.001;
    u.moving = false;
    if (u.slip <= 0) {
      u.slip = 0;
      u.tilt = 0;
      u.tripDX = u.tripDY = 0;
      u.stun = 0.35;
    }
    this.confine(u);
  };

  P.confine = function (u) {
    u.x = clamp(u.x, 14, this.w - 14);
    u.y = clamp(u.y, 24, this.h - 24);
  };

  // Terrain acts on how far the unit moved this step.
  P.applyTerrain = function (u, ox, oy, dt) {
    if (u.perch && u.perch.state !== 'walk') return;
    if (u.buried) return; // under the ground, what is on it doesn't touch him (drill.js keeps him out of water)
    if (u.leap) return; // a leap carries him clean over walls and water
    const d = u.def;
    const T = this.terrain;
    let dx = u.x - ox;
    let dy = u.y - oy;
    const fly = !!d.flying || (u.alt > 0.5);
    const here = T.at(ox, oy + FEET);
    u.inWater = !!(here & WATER);
    if (!fly && u.inWater && u.burn > 0) u.burn = 0;
    if (u.slow > 0) {
      dx *= 0.45;
      dy *= 0.45;
    }
    if (!fly && u.inWater && (dx || dy)) {
      const f = d.swim !== undefined ? d.swim : d.waterOnly ? 1 : 0.5;
      dx *= f;
      dy *= f;
    }
    // ice: you keep sliding the way you were going and can hardly steer
    const onIce = !fly && !!(here & ICE);
    if (onIce || (u.iv && (u.iv[0] || u.iv[1]))) {
      if (!u.iv) u.iv = [0, 0];
      if (onIce) {
        const k = Math.min(1, dt * 1.6);
        u.iv[0] += (dx / dt - u.iv[0]) * k;
        u.iv[1] += (dy / dt - u.iv[1]) * k;
        dx = u.iv[0] * dt;
        dy = u.iv[1] * dt;
      } else {
        const k = Math.max(0, 1 - dt * 4);
        u.iv[0] *= k;
        u.iv[1] *= k;
        if (Math.abs(u.iv[0]) + Math.abs(u.iv[1]) < 3) u.iv[0] = u.iv[1] = 0;
        dx += u.iv[0] * dt;
        dy += u.iv[1] * dt;
      }
    }
    let nx = ox + dx;
    let ny = oy + dy;
    // robots keep out of the water (it shorts them out) unless they are already in it, so they walk round it like a wall
    const solid = d.robot && !u.inWater && !(u.wadeT > this.clock) ? WALL | WATER : WALL;
    if (!fly && d.robot && !u.inWater && !(u.wadeT > this.clock) && (dx || dy)) {
      // stopped by water: work out the way round, and follow it (all the way, or he would turn back as soon as the water was out of reach)
      if (!(u.routeT > this.clock)) {
        u.route = null;
        if (T.at(nx, ny + FEET) & WATER) {
          const goal = u.target && !u.target.dead ? u.target : this.marchPoint(u);
          u.route = goal ? detour(this, u, goal) : [];
          // no way round (a line of water across the whole field, say): then he has no choice, and goes straight through
          if (!u.route) u.wadeT = this.clock + 3;
          u.routeT = this.clock + 3;
        }
      }
      if (u.route && u.route.length) {
        while (u.route.length > 1 && Math.hypot(u.route[0].x - ox, u.route[0].y - oy) < 3.5) u.route.shift();
        const w = u.route[0];
        const wx = w.x - ox;
        const wy = w.y - oy;
        const wl = Math.hypot(wx, wy) || 1;
        if (wl < 1.5) u.route = null;
        else {
          const len = Math.hypot(dx, dy);
          dx = (wx / wl) * len;
          dy = (wy / wl) * len;
          nx = ox + dx;
          ny = oy + dy;
          if (Math.abs(dx) > 0.05) u.facing = dx > 0 ? 1 : -1;
        }
      }
    }
    if (!fly) {
      if (T.at(nx, ny + FEET) & solid) {
        const len = Math.hypot(dx, dy) || 1;
        if (!(T.at(nx, oy + FEET) & solid)) ny = oy;
        else if (!(T.at(ox, ny + FEET) & solid)) nx = ox;
        else {
          // head on: slide sideways along the wall instead
          const side = u.wallDir || (u.wallDir = Math.random() < 0.5 ? 1 : -1);
          let sx = ox + (-dy / len) * side * len;
          let sy = oy + (dx / len) * side * len;
          if (T.at(sx, sy + FEET) & solid) {
            u.wallDir = -side;
            sx = ox + (dy / len) * side * len;
            sy = oy + (-dx / len) * side * len;
          }
          if (T.at(sx, sy + FEET) & solid) {
            sx = ox;
            sy = oy;
          }
          nx = sx;
          ny = sy;
        }
        if (u.iv) u.iv[0] = u.iv[1] = 0;
      }
      if (T.at(nx, ny + FEET) & WALL) {
        // painted over, or knocked into a wall: get out
        const p = this.nearestFree(nx, ny + FEET);
        if (p) {
          nx = p[0];
          ny = p[1] - FEET;
        }
      }
    }
    u.x = nx;
    u.y = ny;
    // a robot with his feet in the water (walked, knocked or landed there) short-circuits and drops dead
    if (d.robot && this.live && !(u.alt > 0.15) && (T.at(u.x, u.y + FEET) & WATER)) {
      this.shortCircuit(u);
      return;
    }
    if (d.waterOnly && !(T.at(u.x, u.y + FEET) & WATER) && (T.at(ox, oy + FEET) & WATER)) {
      // never leaves the water under its own power
      u.x = ox;
      u.y = oy;
    }
    // solid trees and barrels, then peels and mines
    const props = this.props;
    if (props.length) {
      const fx = u.x;
      const fy = u.y + FEET;
      for (const p of props) {
        if (p.dead) continue;
        const ddx = fx - p.x;
        const ddy = fy - p.y;
        if (ddx > 34 || ddx < -34 || ddy > 34 || ddy < -34) continue;
        if (p.type === 'tree' || p.type === 'barrel' || p.type === 'tower' || p.type === 'rock') {
          if (fly || (u.perch && u.perch.p === p)) continue;
          const r = (p.type === 'tower' ? TOWER_R : p.type === 'tree' ? TREE_R : p.type === 'rock' ? ROCK_R : BARREL_R) + 3;
          const dd = Math.hypot(ddx, ddy) || 0.01;
          if (dd < r) {
            u.x += (ddx / dd) * (r - dd);
            u.y += (ddy / dd) * (r - dd);
          }
        } else if (p.type === 'mine') {
          // units see a mine coming and walk around it
          const md = Math.hypot(ddx, ddy);
          if (!fly && md < 24 && md > MINE_R) {
            const push = (1 - md / 24) * 1.1 * Math.hypot(dx, dy);
            u.x += (ddx / md) * push + (-ddy / md) * push * 0.6;
            u.y += (ddy / md) * push + (ddx / md) * push * 0.6;
          }
          if (fly || md > MINE_R) continue;
          p.dead = true;
          this.blastAt(p.x, p.y - 4, 26, 110, null);
        }
      }
    }
  };

  P.shortCircuit = function (u) {
    u.alt = 0;
    u.kx = u.ky = 0;
    u.burn = 0;
    this.hurt(u, u.hp + 1e6, u.x, u.y, 'zap', null);
    if (this.sfx) this.sfx('zap', u.x);
  };

  // The closest foot position that is not inside a wall.
  P.nearestFree = function (x, y) {
    const T = this.terrain;
    for (let r = 3; r <= 36; r += 3) {
      for (let a = 0; a < 12; a++) {
        const t = (a / 12) * TAU;
        const px = x + Math.cos(t) * r;
        const py = y + Math.sin(t) * r;
        if (px > 14 && px < this.w - 14 && py > 24 + FEET && py < this.h - 24 && !(T.at(px, py) & WALL)) return [px, py];
      }
    }
    return null;
  };

  // ------------------------------------------------------------ props
  // As in the original: trees, barrels (and our towers) never overlap one another, mines never overlap other mines
  // (but may lie among the rest), and nothing can be put down inside a wall. x, y: where its foot would be.
  P.propFits = function (type, x, y) {
    const wide = type === 'mine' ? 6 : FOOT[type] * 0.6;
    for (const dx of [-wide, 0, wide]) if (this.terrain.at(x + dx, y) & WALL) return false;
    for (const p of this.props) {
      if (p.dead) continue;
      let room = 0;
      if (type === 'mine') {
        if (p.type !== 'mine') continue;
        room = FOOT.mine * 2;
      } else {
        if (p.type === 'mine') continue;
        room = FOOT[type] + FOOT[p.type];
      }
      if ((p.x - x) ** 2 + (p.y - y) ** 2 < room * room) return false;
    }
    return true;
  };

  P.addProp = function (type, x, y) {
    const p = { type, x, y, hp: type === 'barrel' ? BARREL_HP : 1, dead: false, age: 0, seed: Math.random() };
    this.props.push(p);
    return p;
  };

  P.damageProp = function (p, dmg) {
    if (p.dead) return;
    if (p.type === 'tree') {
      igniteTree(this, p, null); // (only fire reaches here: the Zord's breath)
      return;
    }
    if (p.type !== 'barrel') return;
    p.hp -= dmg;
    p.hot = 0.2;
    if (p.hp <= 0) {
      p.dead = true;
      this.blastAt(p.x, p.y - 12, 30, 95, null);
    }
  };

  // Damage to whatever props are within r of a point; trees stop things, barrels blow up.
  P.hitProps = function (x, y, r, dmg) {
    for (const p of this.props) {
      if (p.dead) continue;
      if (p.type === 'barrel' || p.type === 'mine') {
        if (Math.hypot(p.x - x, p.y - 8 - y) <= r + BARREL_R) {
          if (p.type === 'barrel') this.damageProp(p, dmg);
          else {
            p.dead = true;
            this.blastAt(p.x, p.y - 4, 26, 110, null);
          }
        }
      }
    }
  };

  // Does something solid (a wall, a tree, a barrel) stand where a shot is flying? Barrels take the hit.
  P.shotBlocked = function (x, y, dmg) {
    if (this.terrain.at(x, y + 4) & WALL) return true;
    if (safeShot(this, x, y)) return true;
    for (const p of this.props) {
      if (p.dead || (p.type !== 'tree' && p.type !== 'barrel' && p.type !== 'tower' && p.type !== 'rock')) continue;
      if (p.type === 'tower') {
        const g = this.towerGuest(p);
        if (g && g.perch.state !== 'walk') continue;
      }
      const cy = p.type === 'tower' ? p.y - 14 : p.y - (p.type === 'tree' || p.type === 'rock' ? 6 : 7);
      const r = p.type === 'tower' ? 10 : p.type === 'rock' ? ROCK_R : p.type === 'tree' ? 4 : 5;
      if (Math.abs(x - p.x) > r + 6 || Math.abs(y - cy) > 24) continue;
      if (Math.hypot(x - p.x, (y - cy) * 0.55) <= r) {
        if (p.type === 'barrel') this.damageProp(p, dmg);
        return true;
      }
    }
    return false;
  };

  P.stepProps = function (dt) {
    let gone = false;
    for (const p of this.props) {
      p.age += dt;
      if (p.hot > 0) p.hot -= dt;
      if (p.dead) gone = true;
    }
    if (gone) this.props = this.props.filter((p) => !p.dead);
  };

  // An explosion that doesn't care whose side anyone is on.
  P.blastAt = function (x, y, radius, damage, owner) {
    this.blasts.push({ x, y, age: 0, life: 4.4, r: radius, seed: Math.random() });
    safeBlast(this, x, y, radius);
    if (this.sfx) this.sfx('boom', x);
    for (const o of this.units) {
      if (o.dead || o.buried) continue;
      const dx = o.x - x;
      const dy = o.y - y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > radius + o.def.radius) continue;
      const f = Math.max(0.25, 1 - dist / (radius + o.def.radius));
      if (!o.def.noKnock) {
        const m = o.def.hp > 300 ? 0.25 : 1;
        o.kx += (dx / dist) * 300 * f * m;
        o.ky += (dy / dist) * 300 * f * m;
      }
      this.hurt(o, damage * f, o.x, o.y, 'blast', owner);
    }
    for (const p of this.props) {
      if (p.dead) continue;
      if (p.type !== 'barrel' && p.type !== 'mine') continue;
      // in the original a blast next to a barrel does not set it off; only a close one does
      if (Math.hypot(p.x - x, p.y - 8 - y) <= radius * 0.45) {
        if (p.type === 'barrel') {
          p.hp = Math.min(p.hp, 4);
          p.fuse = 0.12 + Math.random() * 0.12;
        } else {
          p.fuse = 0.1 + Math.random() * 0.15;
        }
      }
    }
  };

  P.stepFuses = function (dt) {
    for (const p of this.props) {
      if (p.fuse === undefined || p.dead) continue;
      p.fuse -= dt;
      if (p.fuse <= 0) {
        p.dead = true;
        if (p.type === 'barrel') this.blastAt(p.x, p.y - 12, 30, 95, null);
        else this.blastAt(p.x, p.y - 4, 26, 110, null);
      }
    }
  };

  // ------------------------------------------------------------ the beast brain
  P.stepBeast = function (u, dt) {
    const d = u.def;
    const T = this.terrain;
    u.atk = Math.max(0, u.atk - dt / d.atkTime);
    u.cdT -= dt;
    if (u.stun > 0) {
      u.stun -= dt;
      return;
    }
    if (d.ram) return this.stepRam(u, dt);
    let t = this.acquire(u, dt);
    let speed = d.speed * u.speedMul * (u.small ? 1.25 : 1);
    if (d.waterOnly) {
      const wet = !!(T.at(u.x, u.y + FEET) & WATER);
      u.inWater = wet;
      if (!wet) {
        u.moving = false;
        this.hurt(u, 5 * dt, u.x, u.y, 'drown');
        return;
      }
      if (t && !T.near(t.x, t.y + FEET, 20, WATER)) t = null;
    }
    if (t) {
      const dx = t.x - u.x;
      const dy = t.y - u.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
      const reach = d.reach + t.def.radius * 0.5;
      u.charging = false;
      if (d.charge && dist > reach * 1.3 && dist < d.charge.range) {
        speed *= d.charge.mul;
        u.charging = true;
      }
      if (dist > reach * 0.85) {
        this.beastMove(u, (dx / dist) * speed * dt, (dy / dist) * speed * dt);
        u.moving = true;
      }
      if (dist <= reach && u.cdT <= 0 && u.atk <= 0) {
        u.atk = 1;
        u.atkHit = true;
        u.cdT = rand(d.cooldownMin, d.cooldownMax);
      }
    } else {
      u.charging = false;
      if (d.waterOnly) {
        u.wanderT = (u.wanderT || 0) - dt;
        if (u.wanderT <= 0) {
          u.wanderT = rand(0.8, 2);
          u.wander = Math.random() * TAU;
        }
        const wx = Math.cos(u.wander) * speed * 0.45 * dt;
        const wy = Math.sin(u.wander) * speed * 0.45 * dt;
        if (T.at(u.x + wx * 4, u.y + wy * 4 + FEET) & WATER) {
          this.beastMove(u, wx, wy);
          u.moving = true;
          if (Math.abs(wx) > 0.05) u.facing = wx > 0 ? 1 : -1;
        } else u.wander += 2 + Math.random();
      } else this.marchStep(u, dt, speed * 0.85);
    }
    // the blow lands halfway through the swing
    if (u.atkHit && u.atk <= 0.5) {
      u.atkHit = false;
      this.beastHit(u);
    }
    if (u.moving) u.anim += dt * (GAIT[u.species] || 8) * clamp(speed / d.speed, 0.7, 1.7);
    if (u.target || u.moving) u.pose = Math.min(1, u.pose + dt * 6);
    else this.idleStep(u, dt);
  };

  // The boar, as it is in the real game: it mills about slowly and takes no notice of anyone until a foe comes within about
  // 220 px; then it goes red and charges, in a straight line that it holds to, building up speed. It carries on past
  // whoever it meant to hit, stops, turns and does it again; once up against a foe it butts and gores it.
  P.stepRam = function (u, dt) {
    const d = u.def;
    const R = d.ram;
    const T = this.acquire(u, dt);
    const speedMul = u.speedMul * (u.small ? 1.25 : 1);
    let speed = 0;
    if (u.ramT === undefined) {
      u.ramT = 0;
      u.ramV = 0;
      u.recT = 0;
      u.wanderT = rand(0.3, 1.2);
      u.wanderGo = false;
    }
    u.seesRed = !!T || u.ramT > 0;
    u.charging = false;
    if (u.ramT > 0) {
      // the charge: straight on, faster and faster
      u.ramT -= dt;
      u.ramV = Math.min(R.top, u.ramV + R.accel * dt);
      speed = u.ramV * speedMul;
      u.x += u.ramDx * speed * dt;
      u.y += u.ramDy * speed * dt;
      u.moving = true;
      u.charging = true;
      if (u.ramT <= 0) {
        u.ramT = 0;
        u.ramV = 0;
        u.recT = R.recover;
      }
      if (T && u.cdT <= 0 && u.atk <= 0) {
        const reach = d.reach + T.def.radius * 0.5;
        if (Math.hypot(T.x - u.x, T.y - u.y) <= reach) {
          u.atk = 1;
          u.atkHit = true;
          u.cdT = rand(d.cooldownMin, d.cooldownMax);
        }
      }
    } else if (u.recT > 0) {
      // getting its feet under it, turning round
      u.recT -= dt;
      if (T) {
        const dx = T.x - u.x;
        if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
      }
    } else if (T) {
      const dx = T.x - u.x;
      const dy = T.y - u.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
      const reach = d.reach + T.def.radius * 0.5;
      if (dist <= reach * 1.4) {
        // up against it: butting and goring
        if (dist > reach * 0.85) {
          u.x += (dx / dist) * R.walk * 2 * speedMul * dt;
          u.y += (dy / dist) * R.walk * 2 * speedMul * dt;
          u.moving = true;
        }
        if (dist <= reach && u.cdT <= 0 && u.atk <= 0) {
          u.atk = 1;
          u.atkHit = true;
          u.cdT = rand(d.cooldownMin, d.cooldownMax);
        }
      } else {
        // off it goes
        u.ramDx = dx / dist;
        u.ramDy = dy / dist;
        u.ramV = 0;
        u.ramT = Math.min(R.maxT, (dist + R.past) / (R.top * 0.8) + 0.2);
      }
    } else {
      // nobody near: wandering about, a little at a time
      u.wanderT -= dt;
      if (u.wanderT <= 0) {
        u.wanderGo = !u.wanderGo;
        u.wanderT = u.wanderGo ? rand(0.8, 1.7) : rand(1.4, 3);
        if (u.wanderGo) u.wander = Math.random() * TAU;
      }
      if (u.wanderGo) {
        let wx = Math.cos(u.wander);
        const wy = Math.sin(u.wander);
        if ((u.x < 24 && wx < 0) || (u.x > this.w - 24 && wx > 0)) {
          u.wander = Math.PI - u.wander;
          wx = Math.cos(u.wander);
        }
        if ((u.y < 30 && wy < 0) || (u.y > this.h - 30 && wy > 0)) u.wander = -u.wander;
        speed = R.walk * speedMul;
        u.x += Math.cos(u.wander) * speed * dt;
        u.y += Math.sin(u.wander) * speed * dt;
        u.moving = true;
        if (Math.abs(Math.cos(u.wander)) > 0.15) u.facing = Math.cos(u.wander) > 0 ? 1 : -1;
      }
    }
    if (u.ramT > 0 && Math.abs(u.ramDx) > 0.1) u.facing = u.ramDx > 0 ? 1 : -1;
    if (u.atkHit && u.atk <= 0.5) {
      u.atkHit = false;
      this.beastHit(u);
    }
    if (u.moving) u.anim += dt * (GAIT[u.species] || 8) * clamp(speed / d.speed, 0.45, 1.9);
    if (u.target || u.moving) u.pose = Math.min(1, u.pose + dt * 6);
    else this.idleStep(u, dt);
  };

  P.beastMove = function (u, mx, my) {
    if (u.def.waterOnly) {
      const T = this.terrain;
      if (T.at(u.x + mx, u.y + my + FEET) & WATER) {
        u.x += mx;
        u.y += my;
      } else if (T.at(u.x + mx, u.y + FEET) & WATER) u.x += mx;
      else if (T.at(u.x, u.y + my + FEET) & WATER) u.y += my;
      return;
    }
    u.x += mx;
    u.y += my;
  };

  P.beastHit = function (u) {
    const d = u.def;
    const v = u.target;
    if (!v || v.dead) return;
    const dx = v.x - u.x;
    const dy = v.y - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > d.reach * 1.7 + v.def.radius) return;
    const mul = u.small ? 0.6 : 1;
    if (d.slam) {
      // the giant brings the club down: everyone around the point of impact is flattened and flung
      const cx = u.x + u.facing * d.reach * 0.9;
      const cy = u.y;
      this.puffs.push(
        ...Array.from({ length: 6 }, () => {
          const a = Math.random() * TAU;
          return {
            x: cx + Math.cos(a) * 10,
            y: cy + FEET - 2 + Math.sin(a) * 4,
            vx: Math.cos(a) * rand(20, 50),
            vy: -rand(4, 16),
            age: 0,
            life: 0.9 + Math.random() * 0.5,
            size: 6 + Math.random() * 5,
          };
        }),
      );
      if (this.sfx) this.sfx('slam', cx);
      this.eachEnemyNear(u.side, cx, cy, d.slam.radius + 12, (o) => {
        const ox = o.x - cx;
        const oy = o.y - cy;
        const od = Math.hypot(ox, oy) || 1;
        if (od > d.slam.radius + o.def.radius) return;
        const f = Math.max(0.35, 1 - od / (d.slam.radius + o.def.radius));
        if (!o.def.noKnock) {
          o.kx += (ox / od) * d.slam.knock * f;
          o.ky += (oy / od) * d.slam.knock * f;
        }
        this.hurt(o, d.damage * f * rand(0.9, 1.1), o.x, o.y, undefined, u);
      });
      this.hitProps(cx, cy, d.slam.radius * 0.6, d.damage);
      return;
    }
    this.hurt(v, d.damage * mul * rand(0.85, 1.15), v.x, v.y, undefined, u);
    if (this.sfx) this.sfx(d.slam || d.knock ? 'smash' : 'bite', v.x);
    if (!v.dead && !v.def.noKnock) {
      const k = (u.charging && d.charge ? d.charge.knock : 0) || d.knock || 0;
      if (k) {
        v.kx += (dx / dist) * k;
        v.ky += (dy / dist) * k;
      }
    }
    if (d.poison && !v.dead) {
      v.poison = d.poison.time;
      v.poisonDps = d.poison.dps;
      v.poisonSrc = u;
    }
  };

  // ------------------------------------------------------------ the wizard
  // ------------------------------------------------------------ wizard towers
  // whose tower it is, if anyone's (from the moment he sets off for it)
  P.towerGuest = function (p) {
    const g = p.guest;
    return g && !g.dead && g.perch && g.perch.p === p ? g : null;
  };

  const isUp = (u) => !!u.perch && u.perch.state === 'up';

  // Takes the nearest free tower, walks to its door, goes in and comes up through the roof. Returns true while he is
  // still on his way; once he is up (or has no tower) he gets on with casting.
  P.stepPerch = function (u, dt) {
    const d = u.def;
    const m = d.perch;
    if (u.perch && (u.perch.p.dead || !this.props.includes(u.perch.p))) u.perch = null; // the tower is gone
    if (!u.perch) {
      let best = null;
      let bd = m.reach;
      for (const p of this.props) {
        if (p.type !== 'tower' || p.dead || this.towerGuest(p)) continue;
        const dd = Math.hypot(p.x - u.x, p.y - (u.y + FEET));
        if (dd < bd) {
          bd = dd;
          best = p;
        }
      }
      if (!best) return false;
      u.perch = { p: best, state: 'walk', t: 0 };
      best.guest = u;
    }
    const q = u.perch;
    const doorX = q.p.x;
    const doorY = q.p.y + 4 - FEET;
    if (q.state === 'walk') {
      const dx = doorX - u.x;
      const dy = doorY - u.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 2.5) {
        if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
        const step = Math.min(dist, d.speed * u.speedMul * 1.15 * dt);
        u.x += (dx / dist) * step;
        u.y += (dy / dist) * step;
        u.moving = true;
        return true;
      }
      q.state = 'enter';
      q.t = 0;
    }
    // from the door on, he stays put at the foot of the tower: nothing shoves him about
    u.x = doorX;
    u.y = doorY;
    u.kx = u.ky = 0;
    if (q.state === 'up') return false;
    q.t += dt;
    if (q.state === 'enter' && q.t >= m.enter) {
      q.state = 'rise';
      q.t = 0;
    } else if (q.state === 'rise' && q.t >= m.rise) {
      q.state = 'up';
      // a little shower of sparks as he comes out at the top
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        this.sparks.push({ x: q.p.x + Math.cos(a) * 7, y: q.p.y - m.height + Math.sin(a) * 5, vx: Math.cos(a) * 38, vy: Math.sin(a) * 30 - 14, life: 0.45, max: 0.45, cyan: true });
      }
      if (this.sfx) this.sfx('magic', u.x);
    }
    return true;
  };

  P.stepMage = function (u, dt) {
    if (u.errand) {
      stepErrand(this, u, dt);
      return;
    }
    const d = u.def;
    let t = this.acquire(u, dt);
    const speed = d.speed * u.speedMul;
    u.cdT -= dt;
    u.castT = Math.max(0, u.castT - dt);
    u.castFlash = Math.max(0, (u.castFlash || 0) - dt);
    if (d.perch && this.stepPerch(u, dt)) {
      u.castFire = false;
      u.castT = 0;
      if (u.moving) u.anim += dt * 7.3;
      u.pose = 1;
      return;
    }
    const up = isUp(u);
    if (up && !t) t = this.nearestEnemy(u); // from the top he can see the whole field
    if (t) {
      const dx = t.x - u.x;
      const dy = t.y - u.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
      // he stands his ground while he casts
      if (u.castT <= 0 && !up) {
        if (dist > d.holdDist) {
          u.x += (dx / dist) * speed * dt;
          u.y += (dy / dist) * speed * dt;
          u.moving = true;
        } else if (dist < d.holdDist * 0.5) {
          u.x -= (dx / dist) * speed * 0.7 * dt;
          u.y -= (dy / dist) * speed * 0.7 * dt;
          u.moving = true;
        }
      }
      if (u.cdT <= 0 && dist <= (up ? d.perch.range : d.range) && u.castT <= 0) {
        u.castT = d.castTime;
        u.castFire = true;
        u.spell = Math.random() < 0.5 ? 'burst' : 'chain';
        u.cdT = d.castTime + rand(d.cooldownMin, d.cooldownMax);
      }
      if (u.castFire && u.castT <= 0) {
        u.castFire = false;
        u.castFlash = 0.24;
        if (u.spell === 'chain') this.castChain(u, t);
        else this.castOrb(u, t);
      }
    } else {
      u.castFire = false;
      if (!up) this.marchStep(u, dt, speed * 0.85);
    }
    if (u.moving) u.anim += dt * 7.3;
    u.pose = u.target || u.moving ? Math.min(1, u.pose + dt * 6) : Math.max(0, u.pose - dt * 5);
  };

  // where the orb on his staff is as he lets a spell go
  const staffTip = (u) => [u.x + u.facing * 37 * 0.31, (isUp(u) ? u.perch.p.y - u.def.perch.height : u.y) - 22 * 0.31];

  P.castOrb = function (u, t) {
    const d = u.def;
    const [sx, sy] = staffTip(u);
    const dist = Math.hypot(t.x - sx, t.y - 2 - sy);
    const ang = Math.atan2(t.y - 2 - sy, t.x - sx);
    this.orbs.push({
      x: sx,
      y: sy,
      vx: Math.cos(ang) * d.orbSpeed,
      vy: Math.sin(ang) * d.orbSpeed,
      side: u.side,
      owner: u,
      burst: d.burst,
      far: dist + 6, // it bursts here even if whoever it was meant for has stepped aside
      high: isUp(u), // thrown from a tower top, it sails over walls and trees
      gone: 0,
      age: 0,
      dead: false,
    });
    if (this.sfx) this.sfx('magic', u.x);
  };

  P.stepOrbs = function (dt) {
    let gone = false;
    for (const o of this.orbs) {
      o.age += dt;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.gone += Math.hypot(o.vx, o.vy) * dt;
      let hit = false;
      this.eachEnemyNear(o.side, o.x, o.y, 12, (u) => {
        const r = u.def.radius + 2.5;
        if ((u.x - o.x) ** 2 + (u.y - 2 - o.y) ** 2 <= r * r) hit = true;
      });
      if (hit || o.gone >= o.far || o.age > 2.5 || (!o.high && this.shotBlocked(o.x, o.y + 6, 12))) {
        o.dead = true;
        gone = true;
        this.magicBurst(o);
      }
    }
    if (gone) this.orbs = this.orbs.filter((o) => !o.dead);
  };

  P.magicBurst = function (o) {
    const m = o.burst;
    this.bursts.push({ x: o.x, y: o.y, r: m.radius, age: 0, life: 0.5 });
    this.eachEnemyNear(o.side, o.x, o.y, m.radius + 24, (u) => {
      const dx = u.x - o.x;
      const dy = u.y - 2 - o.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > m.radius + u.def.radius) return;
      if (!u.def.noKnock) {
        u.kx += (dx / dist) * m.knock;
        u.ky += (dy / dist) * m.knock * 0.7;
      }
      this.hurt(u, m.damage * (1 - 0.3 * Math.min(1, dist / m.radius)), u.x, u.y, 'magic', o.owner);
    });
    this.hitProps(o.x, o.y + 4, m.radius * 0.8, m.damage);
    if (this.sfx) this.sfx('whoosh', o.x);
  };

  P.castChain = function (u, t) {
    const m = u.def.chain;
    const pts = [staffTip(u)];
    const done = new Set();
    let cur = t;
    for (let i = 0; i < m.jumps && cur; i++) {
      done.add(cur);
      const x = cur.x;
      const y = cur.y - 2;
      pts.push([x, y]);
      // the next one is whoever stands nearest to this one
      let next = null;
      let best = m.hop;
      this.eachEnemyNear(u.side, x, y, m.hop, (o) => {
        if (done.has(o) || o.dead) return;
        const dd = Math.hypot(o.x - x, o.y - 2 - y);
        if (dd < best) {
          best = dd;
          next = o;
        }
      });
      cur.burn = Math.max(cur.burn || 0, m.burn);
      cur.burnSrc = u;
      this.hurt(cur, m.damage, x, y, 'magic', u);
      this.hitProps(x, y + 4, 8, m.damage);
      cur = next;
    }
    this.arcs.push({ pts, age: 0, life: 0.36 });
    if (this.sfx) this.sfx('zap', u.x);
  };

  P.stepSpells = function (dt) {
    for (const list of [this.bursts, this.arcs]) for (const e of list) e.age += dt;
    if (this.bursts.some((e) => e.age > e.life)) this.bursts = this.bursts.filter((e) => e.age <= e.life);
    if (this.arcs.some((e) => e.age > e.life)) this.arcs = this.arcs.filter((e) => e.age <= e.life);
  };

  // ------------------------------------------------------------ the necromancer
  P.stepNecro = function (u, dt) {
    const d = u.def;
    const t = this.acquire(u, dt);
    const speed = d.speed * u.speedMul;
    u.castT = Math.max(0, u.castT - dt);
    u.cdT -= dt;
    if (t) {
      const dx = t.x - u.x;
      const dy = t.y - u.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (Math.abs(dx) > 3) u.facing = dx > 0 ? 1 : -1;
      if (dist > d.holdDist) {
        u.x += (dx / dist) * speed * dt;
        u.y += (dy / dist) * speed * dt;
        u.moving = true;
      } else if (dist < d.holdDist * 0.6) {
        u.x -= (dx / dist) * speed * 0.8 * dt;
        u.y -= (dy / dist) * speed * 0.8 * dt;
        u.moving = true;
      }
    } else this.marchStep(u, dt, speed * 0.85);
    const have = this.units.reduce((n, k) => n + (k.owner === u && !k.dead ? 1 : 0), 0);
    if (u.cdT <= 0 && u.castT <= 0 && (t || have === 0) && have < d.maxMinions) {
      u.castT = d.castTime;
      u.castFire = true;
      u.cdT = rand(d.summonMin, d.summonMax);
    }
    if (u.castFire && u.castT <= d.castTime * 0.5) {
      u.castFire = false;
      this.summon(u);
    }
    if (u.moving) u.anim += dt * 7.3;
    u.pose = u.target || u.moving ? Math.min(1, u.pose + dt * 6) : Math.max(0, u.pose - dt * 5);
  };

  P.summon = function (u) {
    const d = u.def;
    const boars = d.summonSp === 'boar'; // (Pheonix: they come up out of the ground in front of him, in a burst of earth)
    for (let i = 0; i < (d.summonN || 2); i++) {
      const a = Math.random() * TAU;
      const x = boars ? clamp(u.x + u.facing * rand(24, 50), 16, this.w - 16) : clamp(u.x + Math.cos(a) * rand(14, 26), 16, this.w - 16);
      const y = boars ? clamp(u.y + rand(-22, 22), 26, this.h - 26) : clamp(u.y + Math.sin(a) * rand(10, 18), 26, this.h - 26);
      const k = this.addUnit(d.summonSp || 'skeleton', u.team, x, y);
      k.owner = u;
      k.mpOwner = u.mpOwner;
      if (k.side !== u.side) k.side = u.side; // (the boars fight for him, not as boars on their own)
      k.rise = 0;
      if (boars) k.riseT = 0.45; // (up and straight into the charge)
      k.facing = u.facing;
      for (let j = 0; j < (boars ? 9 : 3); j++) {
        this.puffs.push(boars ? {
          x: x + (Math.random() - 0.5) * 12,
          y: y + FEET - 1,
          vx: (Math.random() - 0.5) * 70,
          vy: -rand(30, 80),
          age: 0,
          life: 0.5 + Math.random() * 0.4,
          size: 2.4 + Math.random() * 3,
          dirt: Math.random() < 0.5 ? '#6b4528' : '#8a5e38',
        } : {
          x: x + (Math.random() - 0.5) * 8,
          y: y + FEET - 2,
          vx: (Math.random() - 0.5) * 24,
          vy: -rand(6, 16),
          age: 0,
          life: 0.8 + Math.random() * 0.5,
          size: 7 + Math.random() * 5,
          white: true,
        });
      }
    }
    if (this.sfx) this.sfx('summon', u.x);
  };

  // ------------------------------------------------------------ zombies
  P.stepRises = function (dt) {
    if (!this.rises.length) return;
    for (const r of this.rises) r.t -= dt;
    for (const r of this.rises) {
      if (r.t > 0) continue;
      const k = this.addUnit(r.sp, r.team, r.x, r.y);
      k.rise = 0;
      k.facing = r.facing;
      for (let j = 0; j < 4; j++) {
        this.puffs.push({
          x: r.x + (Math.random() - 0.5) * 8,
          y: r.y + FEET - 2,
          vx: (Math.random() - 0.5) * 26,
          vy: -rand(4, 14),
          age: 0,
          life: 0.8 + Math.random() * 0.5,
          size: 6 + Math.random() * 5,
        });
      }
    }
    this.rises = this.rises.filter((r) => r.t > 0);
  };

  // What happens when something dies: slimes split, zombies spread, a necromancer's skeletons crumble.
  P.afterDeath = function (u, kind, src) {
    const d = u.def;
    if (d.split && !u.small) {
      for (let i = 0; i < 2; i++) {
        const k = this.addUnit('slime', u.team, u.x + (i ? 7 : -7), u.y);
        k.small = true;
        k.scale = 0.6;
        k.hp = 38;
        k.facing = u.facing;
        k.kx = (i ? 1 : -1) * 90;
        k.ky = (Math.random() - 0.5) * 60;
      }
    }
    if (src && src.def.infects && !kind && !d.prop && u.species !== 'zombie' && u.species !== 'skeleton' && !d.creature) {
      this.rises.push({ x: u.x, y: u.y, team: src.team, sp: 'zombie', facing: u.facing, t: 1.5 });
    }
    if (u.species === 'necromancer') {
      for (const k of this.units) {
        if (k.owner === u && !k.dead) this.hurt(k, 9999, k.x, k.y, 'curse', null);
      }
    }
  };
}
