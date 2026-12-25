import { TAU, K, UNIT, FEET, ZAP_TIME, PIVOT, IDLE_AIM, LUCK_WAVE } from './config.js?v=777';
import { stickPose, bodyPose, droppedPuck, puckShape } from './goalie.js?v=777';
import { drawLayer, OUT, drawArcLine } from './sprites.js?v=777';
import { drawDrop, trooperEyes, BOT_JETS, drawJugArm, drawJugLeg, JUG_HEAD, ZORD_JAW, ZORD_WIDE, ZORD_HORNS, GATLING_WIDE, drawGatlingBarrels, drawGatlingDrum, drawGatlingBelt } from './art_units.js?v=777';
import { drawCreature, paintCreatureIcon, CREATURE_IDS } from './creatures.js?v=777';
import { drawLimpyShadow, drawLimpyHang, drawLimpyArms } from './art_limpy.js?v=777';
import { EGG_DROPS, WIZ_STAFF, WITCH_WAND, MAGIC_WAND, GENIE_SPOUT } from './art_eggs.js?v=777';
import { drawDruidGround, drawDruidAir } from './druid.js?v=777';
import { drawGravityGround, drawGravityAir, drawOrb, drawStone, ORB_REST, ORB_UP } from './gravity.js?v=777';
import { drawBardAir, drawNote, NOTE_COLOURS, LUTE_AT } from './bard.js?v=777';
import { drawVampireAir, drawVampireGround, drawFlock, drawBat } from './vampire.js?v=777';
import { kingPose, drawKingAura } from './king.js?v=777';
import { saltPose, drawSaltAir } from './saltbeard.js?v=777';
import { drawFunnel, drawSandRing, drawGenieGround, drawGenieAir } from './genie.js?v=777';
import { drawArmPools } from './gizard_moves.js?v=777';
import { drawOrbBall, drawRestingLamp } from './gizard.js?v=777';
import { CAP_AT } from './art_snooze.js?v=777';
import { pillowInHand, pillowLean } from './snooze.js?v=777';
import { drawMagicianAir, POP_TWIRL, FLOURISH, SPLIT } from './magician.js?v=777';
import { drawVoltAir, drawVoltCoils, drawVoltRodLive } from './volt.js?v=777';
import { drawSoap, drawPinSoap, drawBubbleGround, drawBubbleAir, BLOWN, DROPS, LANDS } from './bubble.js?v=777';
import { drawZordGround, drawZordAir } from './zordfx.js?v=777';
import { drawGatlingGround, drawGatlingAir } from './gatlingfx.js?v=777';
import { drawMalfAir, limpPose } from './malf.js?v=777';
import { drawShieldAir } from './shield.js?v=777';
import { drawDrillGround, drawDrillAir, earth, holeRim, holeDark } from './drill.js?v=777';
import { drawGibbondore, drawGibbonStill } from './gibbon.js?v=777';
import { drawGibbonGround, drawGibbonAir } from './gibbonfx.js?v=777';
import { drawGandalligator, drawGatorStill, drawGatorGround, drawGatorAir } from './gator.js?v=777';
import { drawChimera, drawChimeraStill, drawChimeraGround, drawChimeraAir } from './chimera.js?v=777';
import { rigStep, drawBotFeet, applyBotBody, applyBotCap, stepDust } from './botrig.js?v=777';
import { ZORD_LIFT, drawZordLeg, zordTail, drawZordTail, drawSwoosh } from './zordlimbs.js?v=777';
import { hash, frac } from './toon.js?v=777';

// Drawing for everything beyond the soldier and sniper: the egg-bodied
// units (flamethrower, roman, grenadier, archer, knight, ninja), the
// cavalry, and the effects they make (flames, bombs, blasts, arrows).

const GZ = [0, 1, 2, 0, 2]; // idle gaze 0..4 -> right / centre / left
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// Puts the unit on the ground, facing the right way, and tips it over about
// its feet by u.tilt (used while a unit falls).
export function placeUnit(ctx, dpr, u, wobble = 0) {
  ctx.setTransform(u.facing * dpr, 0, 0, dpr, (u.x + wobble) * dpr, u.y * dpr);
  if (u.roll) ctx.rotate(u.roll * u.facing); // (tumbling in a magnet's grip)
  if (u.squash) ctx.scale(u.squash, u.squash * (0.86 + 0.14 * u.squash)); // (being crumpled in one)
  if (u.tilt) {
    ctx.translate(0, FEET);
    ctx.rotate(u.tilt);
    ctx.translate(0, -FEET);
  }
}

function drawHurtMarks(ctx, sprites, u) {
  if (u.def.noMarks || u.hp >= u.def.hp * 0.65) return;
  drawLayer(ctx, sprites.hurt[u.hp < u.def.hp * 0.3 ? 1 : 0]);
}

// A burning unit goes flat orange all over with a soft glow around it, as in the video.
export function burnOverlay(ctx, u, rx, ry, cx = 0, cy = 0) {
  // drained pale by a vampire
  if (u.pale > 0) {
    ctx.fillStyle = `rgba(222, 226, 248, ${0.6 * Math.min(1, u.pale)})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    ctx.fill();
  }
  // in the admin's Rage
  if (u.rage) {
    ctx.fillStyle = 'rgba(240, 40, 20, 0.3)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    ctx.fill();
  }
  // out in the admin's acid rain
  if (u.acid) {
    ctx.fillStyle = 'rgba(178, 232, 32, 0.34)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    ctx.fill();
  }
  // coming apart to the admin's snap: going to ash
  if (u.crumble > 0) {
    ctx.fillStyle = `rgba(104, 102, 104, ${0.75 * Math.min(1, u.crumble * 2.2)})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    ctx.fill();
  }
  // a zombie (the admin's outbreak): a touch green
  if (u.zombie) {
    ctx.fillStyle = 'rgba(96, 196, 64, 0.34)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    ctx.fill();
  }
  // frozen by the admin: gone a little pale blue
  if (u.chill) {
    ctx.fillStyle = 'rgba(132, 196, 255, 0.4)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    ctx.fill();
  }
  if (u.slow > 0) {
    ctx.fillStyle = `rgba(140, 210, 255, ${0.5 * Math.min(1, u.slow / 0.5)})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    ctx.fill();
  }
  if (u.poison > 0) {
    ctx.fillStyle = `rgba(120, 215, 70, ${0.42 * Math.min(1, u.poison / 0.6)})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    ctx.fill();
  }
  // caught in his teal beam it glows with it
  if (u.spirit > 0) {
    ctx.fillStyle = `rgba(40, 218, 196, ${(0.5 + 0.14 * Math.sin(u.breath * 22)) * Math.min(1, u.spirit / 0.25)})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    ctx.fill();
    return; // and that fire stays its own colour
  }
  if (u.burn <= 0) return;
  const t = Math.min(1, u.burn / 1.2);
  ctx.save();
  const gr = ctx.createRadialGradient(cx, cy, rx * 0.6, cx, cy, rx * 1.9);
  gr.addColorStop(0, `rgba(255, 150, 50, ${0.32 * t})`);
  gr.addColorStop(1, 'rgba(255, 150, 50, 0)');
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.arc(cx, cy, rx * 1.9, 0, TAU);
  ctx.fill();
  ctx.fillStyle = `rgba(247, 152, 58, ${(0.62 + 0.1 * Math.sin(u.breath * 16)) * t})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function burnGlow(ctx, u, rx, ry, cx = 0, cy = 0) {
  burnOverlay(ctx, u, rx, ry, cx, cy);
}

// Feet, body and face shared by every egg-shaped unit. Leaves the context
// in the body's (bobbing) space so the caller can add weapons.
function eggBase(ctx, dpr, sprites, A, u, before, body) {
  const ph = (u.anim * Math.PI) / 2;
  const wobble = u.hit > 0 ? (Math.random() - 0.5) * 2 : 0;
  placeUnit(ctx, dpr, u, wobble);
  if (u.rise !== undefined && u.rise < 1) {
    ctx.translate(0, FEET);
    ctx.scale(1, 0.15 + 0.85 * u.rise);
    ctx.translate(0, -FEET);
  }
  if (u.atk > 0 && u.def.kind === 'beast') ctx.translate(Math.sin((1 - u.atk) * Math.PI) * 4 * K, 0);
  if (u.def.size) {
    // (a bigger one: grown about his feet)
    ctx.translate(0, FEET);
    ctx.scale(u.def.size, u.def.size);
    ctx.translate(0, -FEET);
  }
  drawLayer(ctx, A.feet[u.moving ? (u.anim | 0) & 3 : 0]);
  const pose = u.pose;
  if (u.moving) {
    // an upright waddle, as in the video: the body bobs a little and squashes
    // down onto its feet as the legs spread
    const wk = Math.abs(Math.sin(ph));
    ctx.translate(0, FEET);
    ctx.scale(1 + 0.045 * (1 - wk), 1 - 0.06 * (1 - wk));
    ctx.translate(0, -FEET - wk * 1.5);
  } else if (pose < 1) {
    ctx.translate(0, Math.sin(u.breath * 2.2) * 0.55 * (1 - pose));
  }
  if (u.stretch) {
    ctx.translate(0, FEET);
    ctx.scale(1 - (u.stretch - 1) * 0.42, u.stretch);
    ctx.translate(0, -FEET);
  }
  if (body) body(); // (a lean or squash of the body alone: the feet stay put)
  if (before) {
    ctx.save();
    before();
    ctx.restore();
  }
  if (pose < 0.5) drawLayer(ctx, A.torsoSide[GZ[u.gaze]]);
  else drawLayer(ctx, (u.species === 'roman' && u.target) || (u.species === 'archer' && u.drawT > u.def.drawTime - 0.55) ? A.torsoAngry : A.torso);
  drawHurtMarks(ctx, sprites, u);
  burnGlow(ctx, u, 20 * K, 23 * K);
  drawHitFlash(ctx, u, 20.5 * K, 23 * K);
}

// A fallen unit stares up with dizzy spiral eyes.
export function drawDizzyEyes(ctx, u) {
  ctx.lineCap = 'round';
  for (const ex of [1.5, 11.5]) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#17141a';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.arc(ex * K, -4.5 * K, 4.3 * K, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let i = 0; i <= 22; i++) {
      const a = i * 0.7;
      const r = 0.3 + i * 0.16;
      const px = ex * K + Math.cos(a) * r * K;
      const py = -4.5 * K + Math.sin(a) * r * K;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
}

// A hit turns the whole body white with dizzy spiral eyes and three stars circling over its head,
// then pale blue for a moment, as in the original.
export function drawHitFlash(ctx, u, rx, ry) {
  if (!(u.hit > 0)) return;
  const first = u.hit > 0.13;
  ctx.fillStyle = first ? 'rgba(255, 255, 255, 0.96)' : 'rgba(198, 217, 252, 0.88)';
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#2a2d3a';
  ctx.lineCap = 'round';
  if (first) {
    ctx.lineWidth = 0.55;
    for (const ex of [1.5, 11.5]) {
      ctx.beginPath();
      for (let i = 0; i <= 26; i++) {
        const a = i * 0.62;
        const r = 0.25 + i * 0.16;
        const px = ex * K + Math.cos(a) * r * K * 1.15;
        const py = -4.5 * K + Math.sin(a) * r * K * 1.15;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 0.45;
    for (const [sx, sy] of [[-7, -31], [3, -35], [13, -30]]) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = (i % 2 === 0 ? 3.2 : 1.3) * K;
        const a = (i / 10) * TAU - Math.PI / 2;
        if (i === 0) ctx.moveTo(sx * K + Math.cos(a) * r, sy * K + Math.sin(a) * r);
        else ctx.lineTo(sx * K + Math.cos(a) * r, sy * K + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // eyes screwed shut
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (const ex of [1.5, 11.5]) {
      ctx.moveTo((ex - 3.2) * K, -4.5 * K);
      ctx.lineTo((ex + 3.2) * K, -4.5 * K);
    }
    ctx.stroke();
  }
}

// Robo Trooper. Everything lively about him is drawn here, frame by frame: dropping in and booting up, thruster jets
// as he walks, a scanning beam while idle, a laser sight and a charging cell as he aims, a heavy kick with a ground
// shockwave when he fires, a smoking barrel, electric crackle when hit and dead lenses once he falls.
const BOT_SCALE = 1; // the same size as the army

// a number from 0 to 1 that stays the same for the same n, so a crackle can hold its shape for a moment instead of being
// thrown afresh every frame (which looks like static)
const held = (n) => {
  const v = Math.sin(n * 12.9898) * 43758.5453;
  return v - Math.floor(v);
};
// the lights coming on as a robot starts up: smoothly, from `at` seconds old
const bootUp = (age, at = 0.45) => Math.max(0, Math.min(1, (age - at) / 0.4));

function botGlow(ctx, x, y, r, rgb, a) {
  const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb}, ${a})`);
  gr.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

// ---------------------------------------------------------------- the Gatling Trooper
// How he stands is worked out once a frame and eased, so nothing about him snaps:
//   brace  0..1  feet planted wide, crouched and leaning back, while the cannon winds up and runs
//   lift   0..1  the cannon tipped up to cool after a volley (or to try its spin while he waits)
//   spinA, spinRate  the barrels, with the ammo drum and the belt geared to them
function gatlingMood(u, dead, aiming, R) {
  const clock = u.breath;
  const firing = !dead && u.burstLeft > 0;
  const winding = !dead && aiming && !firing && u.target && (u.cdT || 0) < 0.65;
  const wind = winding ? 1 - Math.max(0, u.cdT || 0) / 0.65 : 0;
  const dt = Math.min(0.05, Math.max(0, clock - (u.moodAt === undefined ? clock : u.moodAt)));
  u.moodAt = clock;
  // a volley ending starts him venting
  if (u.wasFiring && !firing && !dead) {
    u.ventAt = clock;
    if (u.rig) {
      // the recoil he was leaning into lets go all at once
      u.rig.s.lean.v += 1.8;
      u.rig.s.cap.v -= 55;
    }
  }
  u.wasFiring = firing;
  const vent = !dead && !firing && u.ventAt !== undefined && clock - u.ventAt < 0.85 ? (clock - u.ventAt) / 0.85 : 1;
  const test = R.fidget === 'tinker' ? Math.sin(R.q * Math.PI) : 0;
  const ease = (from, to, rate) => from + (to - from) * Math.min(1, dt * rate);
  const want = firing ? 36 : winding ? 6 + 30 * wind : test * 17;
  u.spinRate = ease(u.spinRate || 0, want, want > (u.spinRate || 0) ? 9 : 2.2);
  u.spinA = ((u.spinA || 0) + u.spinRate * dt) % TAU;
  u.drumA = ((u.drumA || 0) + u.spinRate * dt * 0.22) % TAU;
  u.feed = ((u.feed || 0) + u.spinRate * dt * 0.045) % 1;
  u.brace = ease(u.brace || 0, firing ? 1 : wind * 0.8, 11);
  u.lift = ease(u.lift || 0, vent < 1 ? Math.sin(Math.min(1, vent * 1.15) * Math.PI) : test * 0.55, 13);
  return { firing, winding, wind, vent, test, brace: u.brace, lift: u.lift };
}

// his drum, and the belt of rounds running from it into the cannon
function drawGatlingFeed(ctx, u) {
  ctx.save();
  ctx.scale(K, K);
  drawGatlingBelt(ctx, u.feed || 0);
  ctx.restore();
}

// the blur of barrels going round too fast to see
function gatlingBlur(ctx, amount) {
  ctx.fillStyle = `rgba(205, 213, 230, ${0.36 * amount})`;
  ctx.beginPath();
  ctx.roundRect(18 * K, -8 * K, 27 * K, 16 * K, 5 * K);
  ctx.fill();
}

// one clean tongue of flame at the muzzle, a different length every frame, with a white heart
function gatlingMuzzle(ctx, hot) {
  const x = 46;
  const len = (22 + Math.random() * 10) * hot;
  botGlow(ctx, (x + 6) * K, 0, 19 * K, '255, 180, 50', 0.65 * hot);
  for (const [col, k] of [['#ff9420', 1], ['#ffd23c', 0.7], ['#fffbe0', 0.4]]) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x * K, -4 * k * K);
    ctx.lineTo((x + len * 0.34 * k) * K, -10 * k * K);
    ctx.lineTo((x + len * 0.46 * k) * K, -3.4 * k * K);
    ctx.lineTo((x + len * k) * K, 0);
    ctx.lineTo((x + len * 0.46 * k) * K, 3.4 * k * K);
    ctx.lineTo((x + len * 0.34 * k) * K, 10 * k * K);
    ctx.lineTo(x * K, 4 * k * K);
    ctx.closePath();
    ctx.fill();
  }
}

// a few puffs of steam off the barrels while they cool; `vent` runs 0..1
function gatlingSteam(ctx, vent) {
  const fade = Math.min(1, (1 - vent) * 2);
  for (let i = 0; i < 4; i++) {
    const q = (vent * 2.6 + i / 4) % 1;
    ctx.fillStyle = `rgba(148, 164, 192, ${0.85 * fade * (1 - q * q)})`;
    ctx.beginPath();
    ctx.arc((43 + Math.sin(q * 7 + i * 2) * 3) * K, (-5 - 24 * q) * K, (2.4 + 4.4 * q) * K, 0, TAU);
    ctx.fill();
  }
}

// The cannon in his hands.
function drawCannon(ctx, A, u, s, mood, R) {
  const { dead, pose, t } = s;
  const { firing, wind, vent } = mood;
  const heat = dead ? 0 : u.heat || 0;
  ctx.save();
  ctx.translate((6 + R.gunX) * K, lerp(14, 13, pose) * K);
  const held = lerp(0.24 + Math.cos(R.phase) * 0.13 * R.move + Math.sin(t * 2.4) * 0.03, u.aim, pose);
  ctx.rotate(dead ? 0.8 : held - mood.lift * 0.72 + R.gunA);
  // it hammers in his grip while it runs, and trembles as it winds up
  if (firing) ctx.translate((Math.random() - 0.75) * 3 * K, (Math.random() - 0.5) * 2 * K);
  else if (wind > 0) ctx.translate(0, Math.sin(t * 70) * wind * 0.6 * K);
  ctx.save();
  ctx.scale(K, K);
  drawGatlingBarrels(ctx, u.spinA || 0, heat);
  ctx.restore();
  const blur = dead ? 0 : Math.max(0, Math.min(1, ((u.spinRate || 0) - 12) / 20));
  if (blur > 0) gatlingBlur(ctx, blur);
  drawLayer(ctx, A.gun);
  drawLayer(ctx, A.hand);
  if (heat > 0.35) botGlow(ctx, 42 * K, 0, (10 + 3 * heat) * K, '255, 112, 35', (heat - 0.35) * 0.9);
  // winding up, a teal charge gathers at the muzzle
  if (wind > 0.04) {
    botGlow(ctx, 47 * K, 0, (6 + 10 * wind) * K, '70, 255, 205', 0.85 * wind);
    ctx.fillStyle = `rgba(235, 255, 250, ${wind})`;
    ctx.beginPath();
    ctx.arc(47 * K, 0, 2.6 * wind * K, 0, TAU);
    ctx.fill();
  }
  if (firing) gatlingMuzzle(ctx, u.flash > 0.02 ? 1 : 0.62);
  if (vent < 1) gatlingSteam(ctx, vent);
  ctx.restore();
}

// a springy antenna whose tip lags behind whatever the body is doing
function botAntennae(ctx, sway, blinkOn) {
  ctx.lineCap = 'round';
  for (const [x0, y0, x1, y1, k, beacon] of [[1, -26.4, -8, -45, 1, true]]) {
    const tx = x1 + sway * k;
    const ty = y1 + Math.abs(sway) * 0.35;
    for (const [col, w] of [[OUT, 2.7], ['#7a8494', 1.2]]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w * K;
      ctx.beginPath();
      ctx.moveTo(x0 * K, y0 * K);
      ctx.quadraticCurveTo(((x0 + x1) / 2) * K, ((y0 + y1) / 2) * K, tx * K, ty * K);
      ctx.stroke();
    }
    if (beacon && blinkOn) botGlow(ctx, tx * K, ty * K, 7 * K, '255, 90, 70', 0.7);
    ctx.fillStyle = beacon ? (blinkOn ? '#ff6a52' : '#8d3b34') : '#9fb0c2';
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 0.8 * K;
    ctx.beginPath();
    ctx.arc(tx * K, ty * K, 1.9 * K, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
}

function drawTrooper(ctx, dpr, sprites, u) {
  const heavy = u.species === 'gatlingtrooper';
  const A = sprites[u.species];
  const d = u.def;
  const size = d.scale || BOT_SCALE;
  const dead = !!u.tilt;
  const clock = performance.now() / 1000;
  const t = clock + (u.id || 0) * 0.737;
  if (u.born === undefined) u.born = clock;
  const age = dead ? 9 : clock - u.born;
  const pose = u.pose;
  const moving = u.moving && !dead;
  const aiming = pose > 0.6 && !dead;
  // just before he shoots he sinks into it
  const ready = !heavy && aiming && u.target && !(u.burstLeft > 0) && u.cdT > 0 && u.cdT < 0.32 ? 1 - u.cdT / 0.32 : 0;
  const braced = heavy ? u.brace || 0 : 0;
  const R = rigStep(u, {
    age, dead, moving,
    bang: u.flash,
    kick: heavy ? 0.14 : 1,
    cadence: heavy ? 1.8 : 2.25,
    calm: !u.target && !moving,
    busy: u.burstLeft > 0,
    fidgets: heavy ? ['look', 'tinker', 'tinker', 'stretch'] : ['look', 'look', 'tinker', 'stretch'],
    aim: { lean: -0.11 * braced - 0.07 * ready, squash: 0.08 * braced + 0.11 * ready },
  });
  const mood = heavy ? gatlingMood(u, dead, aiming, R) : null;

  placeUnit(ctx, dpr, u, u.hit > 0.14 ? Math.sin(u.hit * 70) * 0.7 : 0);

  // ---- on the ground: the shockwave of each shot
  const kick = u.recoil || 0;
  if (!heavy && kick > 0.05 && !dead) {
    ctx.strokeStyle = `rgba(120, 190, 235, ${0.5 * kick})`;
    ctx.lineWidth = 0.6 + 1.6 * kick;
    ctx.beginPath();
    ctx.ellipse(-2, FEET + 1, 10 + 17 * (1 - kick), 3.4 + 5.4 * (1 - kick), 0, 0, TAU);
    ctx.stroke();
  }
  if (heavy && mood.firing) botGlow(ctx, 20, FEET, 24, '255, 170, 50', 0.22);

  const magnet = u.species === 'magnettrooper';
  const hover = magnet && !dead ? u.hover || 0 : 0;
  if (hover > 0.04) {
    // his shadow stays on the ground as he rides the air
    ctx.fillStyle = `rgba(40, 42, 54, ${Math.max(0.1, 0.27 - 0.1 * hover)})`;
    ctx.beginPath();
    ctx.ellipse(0, FEET + 2, 10 - 2.4 * hover, 3.2 - 0.8 * hover, 0, 0, TAU);
    ctx.fill();
    ctx.translate(0, -hover * (11 + Math.sin(t * 3.2) * 1.3));
  }

  ctx.translate(0, FEET);
  ctx.scale(size, size);
  ctx.translate(0, -FEET);

  drawBotFeet(ctx, A, R, { spread: 4.5 * braced, clock: t, air: Math.min(1, hover * 1.6), shadow: hover <= 0.04 && !u.bubble });
  if (!dead && hover < 0.15) stepDust(ctx, R, heavy ? 1.15 : 1);

  applyBotBody(ctx, R);
  if (magnet) {
    // his cape, streaming wider the higher he rides
    const wild = !dead && u.act && u.act.kind === 'storm';
    drawWizardCape(ctx, dead ? 0 : Math.min(1, 0.12 + hover * 0.55 + (moving ? 0.25 : 0)), dead ? 0 : Math.sin(clock * (wild ? 17 : hover > 0.2 || moving ? 7 : 2.6)), MAGNET_CAPE);
  }

  // ---- idle puffs of steam from the pods (his thruster fire is the same fire as everything else's)
  if (!dead && !aiming && !moving) {
    const q = (t % 2.8) / 0.7;
    if (q < 1) {
      ctx.fillStyle = `rgba(205, 210, 222, ${0.6 * (1 - q)})`;
      for (const [jx, jy] of BOT_JETS) {
        ctx.beginPath();
        ctx.arc((jx - 3 - 9 * q) * K, (jy - 3 - 10 * q) * K, (1.8 + 3.6 * q) * K, 0, TAU);
        ctx.fill();
      }
    }
  }
  ctx.save();
  ctx.translate(0, R.pack * K);
  drawLayer(ctx, A.pack);
  if (u.species === 'volttrooper' && !dead) drawVoltCoils(ctx, u, t);
  if (heavy) {
    ctx.save();
    ctx.scale(K, K);
    drawGatlingDrum(ctx, -(u.drumA || 0));
    ctx.restore();
  }
  ctx.restore();

  drawLayer(ctx, A.torsoBare);
  if (heavy && !(u.disarmed > 0)) drawGatlingFeed(ctx, u);

  // ---- eyes: boot up with a flicker, then look about, blink, narrow and spin up to aim
  let power = bootUp(age);
  if (!dead && u.hp < d.hp * 0.25) power *= 1 - 0.6 * Math.max(0, Math.sin(t * 3.1)) ** 6; // a failing lamp
  // now and then a double blink
  const blinkT = t % 3.3;
  const again = (t % 9.9) - 0.26;
  let lid = !aiming && blinkT < 0.16 ? Math.sin((blinkT / 0.16) * Math.PI) : 0;
  if (!aiming && again > 0 && again < 0.16) lid = Math.sin((again / 0.16) * Math.PI);
  if (heavy && mood.vent < 1) lid = Math.max(lid, Math.sin(mood.vent * Math.PI) * 0.62);
  if (R.fidget === 'stretch') lid = Math.max(lid, Math.sin(R.q * Math.PI));
  let look = [Math.sin(t * 0.9) * 0.9 + 0.2, Math.sin(t * 1.7) * 0.5];
  if (aiming) look = [1, Math.sin(u.aim) * 1.2];
  else if (R.fidget === 'look') look = [Math.sin(R.q * TAU) * 1.5, -0.2];
  else if (R.fidget === 'tinker') look = [0.9, 0.9];
  else if (moving) look = [0.9, 0.25 + Math.sin(R.phase * 2) * 0.25];
  const calmEye = (heavy && mood.vent < 1) || R.happy;
  ctx.save();
  ctx.scale(K, K);
  if (heavy) ctx.translate(10.6 * (GATLING_WIDE - 1), 0);
  trooperEyes(ctx, { lx: look[0], ly: look[1], lid: R.happy ? 0 : lid, angry: aiming && !calmEye, happy: R.happy, spin: aiming ? t * 5 : Math.sin(t * 0.6) * 0.4, power, dead });
  ctx.restore();
  const eyeX = heavy ? 11.4 : 10.6;
  if (!dead && power > 0.5) botGlow(ctx, eyeX * K, -4.6 * K, (11 + (aiming ? 3 * Math.sin(t * 14) : Math.sin(t * 3))) * K, '70, 255, 205', aiming ? 0.34 : 0.18);

  // ---- helmet and antenna, bouncing on their own spring
  ctx.save();
  applyBotCap(ctx, R);
  botAntennae(ctx, dead ? 7 : R.ant + (heavy && mood.firing ? Math.sin(t * 60) * 2.4 : 0), !dead && t % 1.1 < 0.22);
  drawLayer(ctx, A.cap);
  ctx.restore();

  // a green scanning beam sweeps about while there's nobody to shoot
  if (!dead && !moving && !isGripped(u) && pose < 0.35 && age > 0.9 && R.fidget !== 'tinker' && !R.happy) {
    const sa = (R.fidget === 'look' ? Math.sin(R.q * TAU) * 0.5 : Math.sin(t * 1.25) * 0.5) + 0.05;
    ctx.save();
    ctx.translate((eyeX + 4.4) * K, -4.6 * K);
    ctx.rotate(sa);
    const sg = ctx.createLinearGradient(0, 0, 58 * K, 0);
    sg.addColorStop(0, 'rgba(70, 245, 200, 0.42)');
    sg.addColorStop(1, 'rgba(70, 245, 200, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(58 * K, -12 * K);
    ctx.lineTo(58 * K, 12 * K);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  burnGlow(ctx, u, 20.7 * K, 23 * K);
  if (!dead) drawHitFlash(ctx, u, 20.9 * K, 23.2 * K);

  // ---- the magnet, the rod, the blaster, or the cannon (or empty hands, if a magnet has had it off him)
  if (u.species === 'magnettrooper') drawMagnetHand(ctx, A, u, { dead, pose, t }, R);
  else if (u.disarmed > 0) {
    // nothing to hold
  } else if (heavy) drawCannon(ctx, A, u, { dead, pose, t }, mood, R);
  else if (u.species === 'volttrooper') drawVoltRodLive(ctx, A, u, { dead, pose, t }, R);
  else {
    // waiting about, he brings the blaster up to look it over, and gives it a pat of a shake
    const check = R.fidget === 'tinker' ? Math.sin(Math.min(1, R.q * 1.15) * Math.PI) ** 0.6 : 0;
    ctx.save();
    ctx.translate((8 + R.gunX - 3 * check) * K, (lerp(12, 11, pose) - 5 * check + (R.happy ? R.hop * 0.35 : 0)) * K);
    const held = lerp(0.3 + Math.cos(R.phase) * 0.17 * R.move + Math.sin(t * 2.5) * 0.035, u.aim, pose);
    ctx.rotate(dead ? 0.9 : held + R.gunA - check * 0.95 + (check > 0.7 ? Math.sin(t * 34) * 0.07 : 0) - R.happy * 0.55);
    const heat = u.heat || 0;
    // laser sight while lining up the shot
    if (aiming && kick < 0.1) {
      const reach = 92 * K;
      const lg = ctx.createLinearGradient(39 * K, 0, 39 * K + reach, 0);
      lg.addColorStop(0, 'rgba(255, 60, 50, 0.7)');
      lg.addColorStop(1, 'rgba(255, 60, 50, 0)');
      ctx.strokeStyle = lg;
      ctx.lineWidth = 0.9 * K * 1.4;
      ctx.beginPath();
      ctx.moveTo(39 * K, -1 * K);
      ctx.lineTo(39 * K + reach, -1 * K);
      ctx.stroke();
      botGlow(ctx, 40 * K, -1 * K, (4 + Math.sin(t * 18)) * K, '255, 70, 60', 0.85);
    }
    drawLayer(ctx, A.gun);
    // the power cell fills as the next volley charges
    const charge = aiming ? 1 - Math.max(0, Math.min(1, (u.cdT || 0) / 1.5)) : 0.35 + 0.15 * Math.sin(t * 2.6);
    ctx.fillStyle = charge > 0.92 ? '#e9ffff' : '#4fe4f5';
    ctx.fillRect(2.4 * K, -1.7 * K, 8.8 * K * Math.max(0.08, charge), 2.2 * K);
    if (aiming && charge > 0.6) botGlow(ctx, 7 * K, -0.6 * K, 12 * K, '80, 225, 255', (charge - 0.6) * 1.2);
    // a smoking barrel after he has been firing (the muzzle ring is the same as any gun's)
    if (heat > 0.3 && kick < 0.1) {
      for (let i = 0; i < 4; i++) {
        const q = (t * 1.5 + i / 4) % 1;
        ctx.fillStyle = `rgba(170, 172, 184, ${0.55 * heat * (1 - q)})`;
        ctx.beginPath();
        ctx.arc((38 + Math.sin(q * 7 + i) * 3) * K, (-3 - 20 * q) * K, (1.6 + 3 * q) * K, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // ---- electricity crawls over him when he's hit, and a badly damaged one keeps sparking
  const zap = !dead && (u.hit > 0.02 || (u.hp < d.hp * 0.45 && Math.sin(t * 7.3) > 0.9));
  if (zap) {
    ctx.lineJoin = 'miter';
    for (let b = 0; b < 3; b++) {
      const seed = Math.floor(t * 11) * 13 + b * 101 + (u.id || 0) * 7;
      let x = (held(seed) - 0.5) * 34;
      let y = (held(seed + 1) - 0.6) * 36;
      const path = [[x, y]];
      for (let i = 0; i < 4; i++) {
        x += (held(seed + 2 + i * 2) - 0.5) * 16;
        y += (held(seed + 3 + i * 2) - 0.5) * 16;
        path.push([x, y]);
      }
      for (const [col, w] of [['rgba(80, 200, 255, 0.75)', 2.8], ['#ffffff', 1]]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = w * K;
        ctx.beginPath();
        path.forEach(([px, py], i) => (i ? ctx.lineTo(px * K, py * K) : ctx.moveTo(px * K, py * K)));
        ctx.stroke();
      }
    }
  }
}

// ---------------------------------------------------------------- the Magnet Trooper's magnet
// Held low as he walks; thrust out at them while it pulls, raised high over a crushing pile or a storm, brought down
// hard with the pile, and pointed at whoever he has hoisted into the air.
function drawMagnetHand(ctx, A, u, { dead, pose, t }, R) {
  const m = u.def.magnet;
  const act = dead ? null : u.act;
  const kind = act && act.kind;
  let want = lerp(0.3 + Math.cos(R.phase) * 0.14 * R.move + Math.sin(t * 2.5) * 0.04, u.aim * 0.6, pose);
  let reach = 0;
  let raise = 0;
  if (kind === 'crush') {
    // held high over his head while the pile is in the air, and brought down with it
    const down = act.phase === 'drop' || act.phase === 'rest';
    want = down ? 0.7 : act.phase === 'hang' ? -1.5 : -1.1;
    reach = 2;
    raise = down ? 0 : 5;
  } else if (kind === 'squad') {
    // held out level at them, and jerked as the volleys go
    want = act.phase === 'fire' ? 0.05 - Math.max(0, 0.25 - act.t) : -0.12;
    reach = 4;
    raise = 2;
  } else if (kind === 'fist') {
    // drawn back with the fist, and thrown forward with it
    const hit = act.phase === 'punch' || act.phase === 'follow';
    want = act.phase === 'form' ? -1.1 : hit ? 0.1 : -0.55;
    reach = hit ? 6 : act.phase === 'wind' ? -5 : 1;
    raise = act.phase === 'form' ? 5 : 2;
  } else if (kind === 'rain') {
    // straight up to send them, and swept down to bring them back on their heads
    const down = act.phase === 'fall' || act.phase === 'stuck';
    want = down ? 0.85 : -1.57;
    raise = down ? 0 : 8;
  } else if (kind === 'storm') {
    want = -1.55 + Math.sin(t * 9) * 0.22;
    raise = 7;
  } else if (kind === 'slam') {
    // up with them, and down hard
    const falling = act.t > m.slam.lift + m.slam.carry;
    want = falling ? 0.75 : -0.35 - ((act.victim.lift || 0) / m.slam.height) * 0.65;
    reach = 3;
    raise = falling ? 0 : 4;
  } else if (!dead && u.pull > 0) {
    want = u.aim - 0.1;
    reach = 3;
  }
  // eased, so it never snaps from one to another
  u.magA = u.magA === undefined || dead ? want : u.magA + (want - u.magA) * 0.22;
  const swing = (u.recoil || 0) * 0.9;
  ctx.save();
  ctx.translate((9 + R.gunX + reach) * K, (lerp(12, 11, pose) - raise) * K);
  ctx.rotate(dead ? 0.9 : u.magA + swing + R.gunA * 0.5);
  drawLayer(ctx, A.magnet);
  // its tips light up while it is working
  if (!dead && (u.pull > 0 || act)) botGlow(ctx, 27 * K, 0, (10 + 2 * Math.sin(t * 11)) * K, '90, 165, 255', 0.55);
  ctx.restore();
}

// is he hanging in a Magnet Trooper's grip?
const isGripped = (u) => !!u.bubble && (u.bubble.kind === 'ctrl' || u.bubble.kind === 'slam' || u.bubble.kind === 'bind');

// ---------------------------------------------------------------- Shield Trooper
// in art px; its back edge is about 41 ahead of his middle. wide / tall: how much bigger than that shape it is drawn
const SHIELD_AT = { top: -52, bottom: 32, mid: -10, wide: 1.18, tall: 1.24 };

function shieldShape(g) {
  const { top, bottom, mid } = SHIELD_AT;
  g.beginPath();
  g.moveTo(40, top + 4);
  g.quadraticCurveTo(48, top - 3, 54, top + 7);
  g.quadraticCurveTo(65, mid, 54, bottom - 7);
  g.quadraticCurveTo(48, bottom + 3, 40, bottom - 4);
  g.quadraticCurveTo(49, mid, 40, top + 4);
  g.closePath();
}

// the cracks that spread over it as it takes hits: some at two thirds gone, more at one third
const SHIELD_CRACKS = [
  [[[56, -34], [49, -27], [52, -19], [45, -13]], [[49, -27], [43, -30]], [[57, 6], [50, 11], [52, 18]]],
  [[[51, -48], [48, -38], [53, -30]], [[60, -12], [52, -8], [55, 0], [47, 6]], [[52, -8], [46, -4]], [[53, 24], [47, 17], [49, 11]]],
];

// strength: how much of it is left, 0..1. flash: just struck, 0..1, `struck` up or down it (-1..1). grow: 0..1 as it
// comes up again
function drawEnergyShield(ctx, { strength, flash, struck, grow, clock }) {
  const { top, bottom, mid } = SHIELD_AT;
  ctx.save();
  ctx.scale(K, K);
  ctx.translate(40, mid);
  ctx.scale(SHIELD_AT.wide, SHIELD_AT.tall * grow);
  ctx.translate(-40, -mid);
  // (nearly gone, it flickers)
  const dim = strength < 0.22 && Math.sin(clock * 31) > 0.35 ? 0.45 : 1;
  ctx.globalAlpha *= dim;
  const gr = ctx.createLinearGradient(40, 0, 62, 0);
  gr.addColorStop(0, 'rgba(120, 250, 230, 0.14)');
  gr.addColorStop(1, 'rgba(22, 206, 188, 0.44)');
  ctx.fillStyle = gr;
  shieldShape(ctx);
  ctx.fill();
  ctx.save();
  shieldShape(ctx);
  ctx.clip();
  // a honeycomb of light drifting up it
  ctx.strokeStyle = 'rgba(10, 164, 152, 0.4)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  const rise = (clock * 11) % 11;
  for (let row = -1; row < 10; row++) {
    for (let col = 0; col < 3; col++) {
      const hx = 42 + col * 9.6 + (row % 2) * 4.8;
      const hy = top + row * 11 - rise + 6;
      for (let i = 0; i <= 6; i++) {
        const an = (i / 6) * TAU + TAU / 12;
        const px = hx + Math.cos(an) * 5.6;
        const py = hy + Math.sin(an) * 5.6;
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
    }
  }
  ctx.stroke();
  if (flash > 0) {
    ctx.fillStyle = `rgba(232, 255, 250, ${0.6 * flash})`;
    ctx.fillRect(34, top - 6, 36, bottom - top + 12);
    ctx.strokeStyle = `rgba(255, 255, 255, ${flash})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(52, mid + struck * 34, 4 + 8 * (1 - flash), 7 + 15 * (1 - flash), 0, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
  ctx.lineJoin = 'round';
  shieldShape(ctx);
  ctx.strokeStyle = 'rgba(6, 140, 134, 0.95)';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  // the bright line down its face
  ctx.strokeStyle = 'rgba(230, 255, 250, 0.95)';
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(50, top + 7);
  ctx.quadraticCurveTo(61.5, mid, 50, bottom - 8);
  ctx.stroke();
  const stage = strength < 0.34 ? 2 : strength < 0.67 ? 1 : 0;
  for (let n = 0; n < stage; n++) {
    for (const [colour, wide] of [['rgba(4, 82, 84, 0.95)', 1.9], ['rgba(255, 255, 255, 0.9)', 0.7]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = wide;
      ctx.beginPath();
      for (const run of SHIELD_CRACKS[n]) run.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawShieldBot(ctx, dpr, sprites, u) {
  const A = sprites.shieldtrooper;
  const d = u.def;
  const dead = !!u.tilt;
  const clock = performance.now() / 1000;
  const t = clock + (u.id || 0) * 0.737;
  if (u.born === undefined) u.born = clock;
  const age = dead ? 9 : clock - u.born;
  const moving = u.moving && !dead;
  const rushing = !dead && u.rushT > 0;
  const max = d.guard.hp;
  const left = u.shieldHp === undefined ? max : u.shieldHp;
  const gripped = isGripped(u);
  const up = !dead && left > 0;
  const R = rigStep(u, {
    age, dead, moving, bang: u.shieldFlash > 0.12 ? 1 : 0, kick: 0.3, cadence: 2.2,
    calm: !u.target && !moving, busy: rushing,
    fidgets: ['look', 'look', 'stretch'],
    aim: { lean: rushing ? 0.26 : 0, squash: rushing ? 0.08 : 0 },
  });

  placeUnit(ctx, dpr, u, u.hit > 0.14 ? Math.sin(u.hit * 70) * 0.7 : 0);
  const size = d.scale || BOT_SCALE;
  ctx.translate(0, FEET);
  ctx.scale(size, size);
  ctx.translate(0, -FEET);

  // streaking along behind him as he charges
  if (rushing) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(40, 200, 184, 0.6)';
    ctx.lineWidth = 2.4 * K;
    ctx.beginPath();
    for (const [y, len] of [[-14, 30], [0, 42], [15, 26]]) {
      ctx.moveTo((-26 - len * (0.7 + 0.3 * Math.sin(t * 40 + y))) * K, y * K);
      ctx.lineTo(-26 * K, y * K);
    }
    ctx.stroke();
  }
  drawBotFeet(ctx, A, R, { clock: t, spread: rushing ? 3 : 0, shadow: !u.bubble });
  if (!dead) stepDust(ctx, R, 1.1);
  applyBotBody(ctx, R);

  ctx.save();
  ctx.translate(0, R.pack * K);
  drawLayer(ctx, A.pack);
  ctx.restore();
  drawLayer(ctx, A.torso);

  const power = bootUp(age);
  const blinkT = t % 3.3;
  const aiming = !dead && !!u.target;
  const lid = !aiming && blinkT < 0.16 ? Math.sin((blinkT / 0.16) * Math.PI) : 0;
  let look = [Math.sin(t * 0.9) * 0.9 + 0.2, Math.sin(t * 1.7) * 0.5];
  if (aiming) look = [1, 0.1];
  else if (R.fidget === 'look') look = [Math.sin(R.q * TAU) * 1.5, -0.2];
  ctx.save();
  ctx.scale(K, K);
  trooperEyes(ctx, { lx: look[0], ly: look[1], lid: R.happy ? 0 : lid, angry: aiming && !R.happy, happy: R.happy, spin: Math.sin(t * 0.6) * 0.4, power, dead });
  ctx.restore();
  if (!dead && power > 0.5) botGlow(ctx, 10.6 * K, -4.6 * K, (11 + Math.sin(t * 3)) * K, '70, 255, 205', 0.2);

  ctx.save();
  applyBotCap(ctx, R);
  botAntennae(ctx, dead ? 7 : R.ant, !dead && t % 1.1 < 0.22);
  drawLayer(ctx, A.cap);
  ctx.restore();

  burnGlow(ctx, u, 20.7 * K, 23 * K);
  if (!dead) drawHitFlash(ctx, u, 20.9 * K, 23.2 * K);

  // ---- the arm that holds it out (lowered while it is down), jolting back as it is struck
  const jolt = u.shieldFlash > 0 ? u.shieldFlash / 0.18 : 0;
  ctx.save();
  ctx.translate((19 - 2.6 * jolt + (rushing ? 3 : 0)) * K, (up || dead ? 11 : 15) * K);
  ctx.rotate(dead ? 0.9 : up ? 0 : 0.42);
  drawLayer(ctx, A.arm);
  ctx.restore();

  if (gripped) {
    // (a magnet has him: nothing of his is working)
  } else if (up) {
    const grow = u.upAge !== undefined && u.upAge < 0.25 ? Math.max(0.05, u.upAge / 0.25) : age < 0.9 ? Math.max(0, Math.min(1, (age - 0.5) / 0.35)) : 1;
    if (grow > 0) {
      ctx.save();
      ctx.translate(((rushing ? 3 : 0) - 2 * jolt) * K, 0);
      drawEnergyShield(ctx, { strength: left / max, flash: jolt, struck: u.struckAt || 0, grow, clock: t });
      ctx.restore();
    }
  } else if (!dead && u.brokenT > 0) {
    // powering up again: the block on his arm glows brighter and brighter, and sputters just before
    const q = 1 - u.brokenT / d.guard.recharge;
    botGlow(ctx, 39 * K, 18 * K, (4 + 12 * q + 2 * Math.sin(t * 17)) * K, '60, 240, 215', 0.35 + 0.55 * q);
    if (u.brokenT < 0.9 && Math.sin(t * 38) > 0.2) {
      ctx.save();
      ctx.globalAlpha *= 0.4;
      drawEnergyShield(ctx, { strength: 1, flash: 0, struck: 0, grow: 1, clock: t });
      ctx.restore();
    }
  }
  if (!dead && u.hit > 0.02) drawZaps(ctx, 2);
}

// ---------------------------------------------------------------- Drill Trooper
// his drill, held where the others hold their blasters (art px). turn: how far its screw has wound round
function drawDrillArm(g, turn) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeStyle = OUT;
  g.lineWidth = 1.6;
  const solid = (fill, draw) => {
    g.beginPath();
    draw();
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    g.stroke();
  };
  // the motor, and the collar the bit turns in
  solid('#4f5a80', () => g.roundRect(-3, -6, 17, 12, 4));
  g.fillStyle = '#737fa6';
  g.fillRect(0, -4, 10, 2.4);
  solid('#353e60', () => g.roundRect(12.5, -8.4, 6, 16.8, 2));
  // the bit: a steel cone with its screw thread winding along it
  const cone = () => {
    g.moveTo(18.5, -8);
    g.lineTo(42, -0.8);
    g.quadraticCurveTo(43.4, 0, 42, 0.8);
    g.lineTo(18.5, 8);
  };
  solid('#cdd8e0', cone);
  g.save();
  g.beginPath();
  cone();
  g.closePath();
  g.clip();
  g.strokeStyle = '#7d98a6';
  g.lineWidth = 2.6;
  g.beginPath();
  for (let x = 12 + (((turn % 7) + 7) % 7); x < 46; x += 7) {
    g.moveTo(x - 3, -10);
    g.lineTo(x + 3, 10);
  }
  g.stroke();
  g.restore();
  g.beginPath();
  cone();
  g.closePath();
  g.stroke();
  // his round hand on it
  g.beginPath();
  g.arc(0.5, 3.8, 4.6, 0, TAU);
  g.fillStyle = '#b9add2';
  g.fill();
  g.stroke();
}

// the lamp on the front of his helmet, in art px
function drawDrillLamp(g) {
  g.strokeStyle = OUT;
  for (const [r, fill, lw] of [[5, '#4f5a80', 1.5], [3.2, '#ffd83a', 1]]) {
    g.beginPath();
    g.arc(7.5, -24.5, r, 0, TAU);
    g.fillStyle = fill;
    g.fill();
    g.lineWidth = lw;
    g.stroke();
  }
  g.fillStyle = '#fff8d0';
  g.beginPath();
  g.arc(6.5, -25.6, 1.2, 0, TAU);
  g.fill();
}

function drawDriller(ctx, dpr, sprites, u) {
  const A = sprites.drilltrooper;
  const d = u.def;
  const dead = !!u.tilt;
  const clock = performance.now() / 1000;
  const t = clock + (u.id || 0) * 0.737;
  if (u.born === undefined) u.born = clock;
  const age = dead ? 9 : clock - u.born;

  // underground he isn't drawn at all: the mound over him and the ridge running up to it are one piece (drill.js)
  if (u.buried && !u.bubble && !dead) return; // (in a bubble he is in plain sight)

  const state = dead ? null : u.digState;
  const q = state ? Math.min(1, u.digT / (state === 'dig' ? d.dig.time : d.dig.popTime)) : 0;
  // how far down in the ground he is (world px), and how high he hops as he bursts out
  const sink = state === 'dig' ? 34 * q * q : state === 'pop' ? 34 * Math.max(0, 1 - q / 0.5) ** 2 : 0;
  const hop = state === 'pop' && q > 0.4 ? -9 * Math.sin(((q - 0.4) / 0.6) * Math.PI) : 0;
  const moving = u.moving && !dead;
  const drilling = !dead && !!u.drilling;
  const R = rigStep(u, { age, dead, moving, bang: 0, kick: 1, cadence: 2.25, calm: !u.target && !moving, busy: !!state || drilling, fidgets: ['look', 'look', 'tinker', 'stretch'] });
  // the screw winds on, much faster when it is working
  const step = Math.min(0.1, Math.max(0, u.breath - (u.spunAt === undefined ? u.breath : u.spunAt)));
  u.spunAt = u.breath;
  u.spin = (u.spin || 0) + step * (state || drilling ? 24 : 3);

  placeUnit(ctx, dpr, u, u.hit > 0.14 ? Math.sin(u.hit * 70) * 0.7 : 0);
  ctx.save();
  if (state) {
    // (the hole grows under him as the bit goes in)
    earth(ctx, holeRim(0, FEET, state === 'dig' ? Math.min(1, 0.3 + q * 1.6) : 1).back);
    holeDark(ctx, 0, FEET, state === 'dig' ? Math.min(1, 0.3 + q * 1.6) : 1);
    // whatever of him is below the ground is out of sight
    ctx.beginPath();
    ctx.rect(-60, FEET - 100, 120, 101.6);
    ctx.clip();
    ctx.translate(state === 'dig' ? Math.sin(t * 55) * 0.5 : 0, sink + hop);
  }
  const size = d.scale || BOT_SCALE;
  ctx.translate(0, FEET);
  ctx.scale(size, size);
  ctx.translate(0, -FEET);
  drawBotFeet(ctx, A, R, { clock: t, shadow: !state });
  if (!dead && !state) stepDust(ctx, R, 1);
  applyBotBody(ctx, R);
  ctx.save();
  ctx.translate(0, R.pack * K);
  drawLayer(ctx, A.pack);
  ctx.restore();
  drawLayer(ctx, A.torsoBare);

  let power = bootUp(age);
  if (!dead && u.hp < d.hp * 0.25) power *= 1 - 0.6 * Math.max(0, Math.sin(t * 3.1)) ** 6;
  const blinkT = t % 3.5;
  let lid = !drilling && !state && blinkT < 0.16 ? Math.sin((blinkT / 0.16) * Math.PI) : 0;
  if (R.fidget === 'stretch') lid = Math.max(lid, Math.sin(R.q * Math.PI));
  let look = [Math.sin(t * 0.9) * 0.9 + 0.2, Math.sin(t * 1.7) * 0.5];
  if (state === 'dig') look = [0.8, 1.2];
  else if (drilling) look = [1, Math.sin(u.aim) * 1.2];
  else if (R.fidget === 'look') look = [Math.sin(R.q * TAU) * 1.5, -0.2];
  else if (moving) look = [0.9, 0.3];
  ctx.save();
  ctx.scale(K, K);
  trooperEyes(ctx, { lx: look[0], ly: look[1], lid, angry: drilling, spin: drilling ? t * 4 : Math.sin(t * 0.6) * 0.4, power, dead });
  ctx.restore();
  if (!dead) botGlow(ctx, 10.6 * K, -4.6 * K, 11 * K, '70, 255, 205', 0.18 * power);

  ctx.save();
  applyBotCap(ctx, R);
  drawLayer(ctx, A.cap);
  ctx.save();
  ctx.scale(K, K);
  drawDrillLamp(ctx);
  ctx.restore();
  if (!dead) botGlow(ctx, 7.5 * K, -24.5 * K, 11 * K, '255, 220, 70', 0.34 * power);
  ctx.restore();

  burnGlow(ctx, u, 20.7 * K, 23 * K);
  if (!dead) drawHitFlash(ctx, u, 20.9 * K, 23.2 * K);

  // ---- the drill: pointed down to dig, held up as he bursts out, driven forward into whoever is close
  const rest = 0.3 + Math.cos(R.phase) * 0.17 * R.move + Math.sin(t * 2.5) * 0.035;
  let angle = rest;
  if (dead) angle = 0.9;
  else if (state === 'dig') angle = lerp(rest, 1.45, Math.min(1, q * 3));
  else if (state === 'pop') angle = lerp(-1.3, rest, Math.max(0, (q - 0.55) / 0.45));
  else if (drilling) angle = u.aim;
  const thrust = drilling ? (0.5 + 0.5 * Math.sin(t * 26)) * 4.5 : 0;
  ctx.save();
  ctx.translate((8 + thrust) * K, 12 * K);
  ctx.rotate(angle);
  ctx.scale(K, K);
  drawDrillArm(ctx, u.spin);
  if (drilling) {
    // chips flying off the point
    const seed = Math.floor(t * 14) * 11 + (u.id || 0);
    ctx.strokeStyle = '#ffd23c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const an = (held(seed + i) - 0.5) * 2.6;
      const from = 44 + held(seed + i + 4) * 4;
      ctx.moveTo(from, 0);
      ctx.lineTo(from + Math.cos(an) * 9, Math.sin(an) * 11);
    }
    ctx.stroke();
  }
  // steaming while it cools, after a trip underground
  if (!dead && !state && u.digCd > 2.5) {
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.9 + i / 3) % 1;
      ctx.fillStyle = `rgba(172, 184, 204, ${0.7 * (1 - p) * Math.min(1, (u.digCd - 2.5) / 1.2) * Math.min(1, p * 5)})`;
      ctx.beginPath();
      ctx.arc(30 + Math.sin(p * 7 + i) * 3, -8 - 22 * p, 2.6 + 4 * p, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.restore();
  // the lumps round the front of the hole, in front of him
  if (state) earth(ctx, holeRim(0, FEET, state === 'dig' ? Math.min(1, 0.3 + q * 1.6) : 1).front);
  if (!dead && u.hp < d.hp * 0.4 && Math.sin(t * 7.3) > 0.9) drawZaps(ctx, 2);
}

// ---------------------------------------------------------------- Malfunction Trooper
function drawMalf(ctx, dpr, sprites, u) {
  const A = sprites.malftrooper;
  const d = u.def;
  const dead = !!u.tilt;
  const clock = performance.now() / 1000;
  const t = clock + (u.id || 0) * 0.737;
  if (u.born === undefined) u.born = clock;
  const age = dead ? 9 : clock - u.born;
  // how near he is to going off, 0..1
  const wind = !dead && u.fuseT !== undefined ? Math.min(1, u.fuseT / d.bomb.wind) : 0;
  const moving = u.moving && !dead;
  // (the rig is told he is standing, so its own even stride never gets going: the limp is worked out below)
  const R = rigStep(u, { age, dead, moving: false, bang: 0, kick: 1, calm: !u.target && !moving, busy: wind > 0, fidgets: ['look'] });
  const L = limpPose(dead ? 0 : u.limp || 0, dead ? 0 : u.limpK || 0);

  placeUnit(ctx, dpr, u, wind > 0 ? Math.sin(u.fuseT * 62) * 1.2 * wind : u.hit > 0.14 ? Math.sin(u.hit * 70) * 0.7 : 0);
  const size = d.scale || BOT_SCALE;
  ctx.translate(0, FEET);
  ctx.scale(size, size);
  ctx.translate(0, -FEET);

  // how far each foot is from where it rests, in art px, along the way he is heading. (Straight up or down the field he
  // still steps a bit to the side, or you couldn't see that he was stepping at all; and a foot can only go so far up or
  // down before it comes off him)
  const long = (u.stride || d.stride) / (K * size);
  const wx = u.walkX === undefined ? 1 : u.walkX;
  const along = Math.max(0.65, Math.abs(wx));
  const tall = (u.walkY || 0) * 0.35;
  const goodX = 9.5 + L.goodAt * long * along;
  const goodY = 25.7 + L.goodAt * long * tall - L.goodLift + R.hop * 0.8;
  const badX = -5.5 + L.badAt * long * along;
  const badY = 25.8 + L.badAt * long * tall - L.badLift;

  // ---- his shadow, the foot that drags and the good one
  ctx.save();
  ctx.translate(1 * K, 28 * K);
  drawLayer(ctx, A.shade);
  ctx.restore();
  const foot = (layer, x, y, turn) => {
    ctx.save();
    ctx.translate(x * K, y * K);
    ctx.rotate(turn);
    drawLayer(ctx, layer);
    ctx.restore();
  };
  foot(A.badFoot, badX, badY, 0.16 + L.badTurn);
  // (while the good one is stepping it comes round in front of him: behind, his dropping body would hide the whole step)
  const stepping = L.goodLift > 1.2;
  if (!stepping) foot(A.foot, goodX, goodY, L.goodTurn);
  // grit kicked up where it scrapes along, and the puff as the good one stamps down
  if (L.scrape > 0.15) {
    ctx.fillStyle = `rgba(172, 168, 176, ${0.65 * L.scrape})`;
    for (let i = 0; i < 4; i++) {
      const q = (t * 3.2 + i / 4) % 1;
      ctx.beginPath();
      ctx.arc((badX - 4 - q * 11) * K, (badY + 2.4 - q * (3 + i)) * K, (1.3 + q * 2.4) * K, 0, TAU);
      ctx.fill();
    }
  }
  if (L.stamp > 0) {
    ctx.fillStyle = `rgba(176, 172, 180, ${0.6 * L.stamp})`;
    for (const side of [-1, 0.5, 1]) {
      ctx.beginPath();
      ctx.arc((goodX + side * (5 + 9 * (1 - L.stamp))) * K, (goodY + 2.4 - 3 * (1 - L.stamp)) * K, (1.4 + 2 * (1 - L.stamp)) * K, 0, TAU);
      ctx.fill();
    }
  }

  // ---- the body, lurching over it all; swelling as he is about to go
  ctx.save();
  applyBotBody(ctx, { ...R, lean: R.lean + L.lean - (dead ? 0 : 0.05), roll: 0, bob: R.bob + L.bob }, 0.15 * wind * wind);
  ctx.save();
  ctx.translate(0, R.pack * K);
  drawLayer(ctx, A.pack);
  ctx.restore();
  drawLayer(ctx, A.torso);
  // ---- one eye, cracked, flickering, drooping
  const power = bootUp(age);
  const blinkT = t % 4.1;
  const lid = wind > 0 ? 0 : Math.min(0.96, Math.max((blinkT < 0.2 ? Math.sin((blinkT / 0.2) * Math.PI) * 0.7 : 0), L.wince * 0.92, L.heave * 0.46));
  const look = moving || u.target ? [1, 0.25] : [Math.sin(t * 0.7), 0.5];
  ctx.save();
  ctx.scale(K, K);
  trooperEyes(ctx, { lx: look[0], ly: look[1], lid, angry: false, spin: 0, power, dead });
  ctx.restore();
  if (!dead && wind > 0) botGlow(ctx, 10.6 * K, -4.6 * K, 11 * K, '70, 255, 205', 0.6 * power);

  // ---- the helmet sits crooked, and rattles
  ctx.save();
  applyBotCap(ctx, R);
  ctx.translate(0, -17 * K);
  ctx.rotate(L.lean * 0.5 - L.wince * 0.07 + (wind > 0 ? Math.sin(u.fuseT * 34) * 0.07 * wind : 0));
  ctx.translate(0, 17 * K);
  drawLayer(ctx, A.cap);
  ctx.restore();

  // ---- and in the last moment he flashes red all over
  if (wind > 0) {
    ctx.fillStyle = `rgba(190, 255, 238, ${(0.2 + 0.42 * wind) * (0.5 + 0.5 * Math.sin(u.fuseT * (16 + 14 * wind)))})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 20.7 * K, 23 * K, 0, 0, TAU);
    ctx.fill();
  }

  burnGlow(ctx, u, 20.7 * K, 23 * K);
  if (!dead) drawHitFlash(ctx, u, 20.9 * K, 23.2 * K);
  ctx.restore();
  if (stepping) foot(A.foot, goodX, goodY, L.goodTurn);
}

// Robot Juggernaut: Robo Trooper's armour on a gorilla's frame. He walks on his knuckles, pumps a fist now and then
// while he waits, throws punches, and every third blow rears up and brings both iron fists down together.
// A pose is where his wrists and feet are, in art units, and how far he is reared up (negative) or hunched over.
const JUG_SLOPE = 0.17; // his front end rides high, the back sloping down to the rump
const JUG_REST = { near: [6, 7], far: [26, 6], nearFoot: [-28, 21], farFoot: [-20, 20], tilt: 0, lift: 0, chin: 0, shove: 0 };

const jugMix = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];

// the two attacks, `s` seconds in: drawn back, driven home, held a moment, and back to rest
function jugAttackPose(d, kind, s) {
  const R = JUG_REST;
  const slam = kind === 'slam';
  const back = slam
    ? { near: [-3, -56], far: [17, -56], tilt: -0.28, lift: 4, chin: 2, shove: -2 }
    : { near: [-17, -9], far: [28, 6], tilt: -0.12, lift: 1, chin: 0, shove: -4 };
  const hit = slam
    ? { near: [34, 8], far: [47, 5], tilt: 0.17, lift: -1, chin: -1, shove: 8 }
    : { near: [44, 0], far: [17, 6], tilt: 0.13, lift: 0, chin: 0, shove: 13 };
  const blend = (p, q, k) => ({
    ...R,
    near: jugMix(p.near, q.near, k),
    far: jugMix(p.far, q.far, k),
    tilt: p.tilt + (q.tilt - p.tilt) * k,
    lift: p.lift + (q.lift - p.lift) * k,
    chin: p.chin + (q.chin - p.chin) * k,
    shove: p.shove + (q.shove - p.shove) * k,
  });
  const strike = 0.11;
  if (s < d.windup - strike) return blend(R, back, 1 - (1 - s / (d.windup - strike)) ** 2);
  if (s < d.windup) return blend(back, hit, ((s - (d.windup - strike)) / strike) ** 2);
  const after = (s - d.windup) / d.recover;
  return after < 0.45 ? blend(hit, hit, 0) : blend(hit, R, Math.min(1, (after - 0.45) / 0.55));
}

// knuckle-walking: each fist plants in turn with the opposite foot; charging, both fists swing through together
function jugWalkPose(ph, boosting) {
  const R = JUG_REST;
  const sn = Math.sin(ph);
  const cs = Math.cos(ph);
  const lift = (v) => Math.max(0, v);
  if (boosting) {
    return {
      ...R,
      near: [R.near[0] + sn * 15, R.near[1] - lift(cs) * 13],
      far: [R.far[0] + Math.sin(ph - 0.5) * 14, R.far[1] - lift(Math.cos(ph - 0.5)) * 12],
      nearFoot: [R.nearFoot[0] - sn * 9, R.nearFoot[1] - lift(-cs) * 8],
      farFoot: [R.farFoot[0] - Math.sin(ph - 0.5) * 9, R.farFoot[1] - lift(-Math.cos(ph - 0.5)) * 7],
      tilt: 0.11 + cs * 0.07,
      lift: Math.abs(sn) * 4,
    };
  }
  return {
    ...R,
    near: [R.near[0] + sn * 10, R.near[1] - lift(cs) * 9],
    far: [R.far[0] - sn * 10, R.far[1] - lift(-cs) * 9],
    nearFoot: [R.nearFoot[0] - sn * 6, R.nearFoot[1] - lift(-cs) * 5],
    farFoot: [R.farFoot[0] + sn * 6, R.farFoot[1] - lift(cs) * 5],
    tilt: 0.02 + sn * 0.04,
    lift: Math.abs(cs) * 2,
  };
}

// everything above the ground shadow, from the far leg to the near arm. `eyes` paints his eye (and its glow).
function drawJugRig(ctx, A, pose, eyes) {
  const p = { ...pose, tilt: pose.tilt - JUG_SLOPE };
  // the body rocks about his hips; fists and feet stay where the pose puts them
  const hx = -24;
  const hy = 4;
  const ca = Math.cos(p.tilt);
  const sa = Math.sin(p.tilt);
  const onBody = (x, y) => [hx + (x - hx) * ca - (y - hy) * sa + p.shove * 0.45, hy + (x - hx) * sa + (y - hy) * ca - p.lift];
  // a layer that belongs to the body, leaning with it
  const onTorso = (layer, ox = 0, oy = 0) => {
    ctx.save();
    ctx.translate((hx + p.shove * 0.45) * K, (hy - p.lift) * K);
    ctx.rotate(p.tilt);
    ctx.translate((ox - hx) * K, (oy - hy) * K);
    drawLayer(ctx, layer);
    ctx.restore();
  };
  const leg = (hip, foot, far) => {
    ctx.save();
    ctx.scale(K, K);
    drawJugLeg(ctx, ...onBody(...hip), foot[0], foot[1], far);
    ctx.restore();
  };
  // an arm, the iron fist on its end (knuckles leading, so they are down when he stands on them), then its armour
  const arm = (at, wrist, far) => {
    const [sx, sy] = onBody(...at);
    ctx.save();
    ctx.scale(K, K);
    const way = drawJugArm(ctx, sx, sy, wrist[0], wrist[1], far);
    ctx.restore();
    const k = far ? 0.96 : 1.04;
    drawJugFistAt(ctx, A, { a: way.fore, x: wrist[0] + Math.cos(way.fore) * 6.5, y: wrist[1] + Math.sin(way.fore) * 6.5 }, k);
    ctx.save();
    ctx.translate(sx * K, sy * K);
    ctx.rotate(p.tilt * 0.5 + (way.upper - 1.9) * 0.25);
    ctx.translate(0, -3.4 * K);
    ctx.scale(far ? 0.74 : 0.86, far ? 0.74 : 0.86);
    drawLayer(ctx, A.shoulder);
    ctx.restore();
  };

  leg([-17, 1], p.farFoot, true);
  arm([12, -17], p.far, true);
  onTorso(A.pack, -13, -15);
  onTorso(A.torso);
  leg([-25, 1], p.nearFoot, false);
  // the head rides on the front of the body, and stays nearly level
  const neck = onBody(9, -18);
  ctx.save();
  ctx.translate((neck[0] + 3) * K, (neck[1] + 2 - p.chin) * K);
  ctx.rotate(p.tilt * 0.35);
  ctx.translate(-9 * K, 18 * K);
  drawLayer(ctx, A.head);
  eyes(ctx);
  drawLayer(ctx, A.brow);
  ctx.restore();
  arm([3, -17], p.near, false);
}

function drawJugFistAt(ctx, A, p, k) {
  ctx.save();
  ctx.translate(p.x * K, p.y * K);
  ctx.rotate(p.a);
  ctx.scale(k, k);
  drawLayer(ctx, A.fist);
  ctx.restore();
}

// his eye is Robo Trooper's, in the same place on his head
function jugEye(g, o) {
  g.save();
  g.translate(JUG_HEAD.x * K, JUG_HEAD.y * K);
  g.scale(JUG_HEAD.k, JUG_HEAD.k);
  g.save();
  g.scale(K, K);
  trooperEyes(g, o);
  g.restore();
  g.restore();
}

function drawZaps(ctx, n) {
  ctx.lineJoin = 'miter';
  const now = Math.floor((performance.now() / 1000) * 11);
  for (let b = 0; b < n; b++) {
    const seed = now * 13 + b * 101;
    let x = (held(seed) - 0.5) * 34;
    let y = (held(seed + 1) - 0.6) * 36;
    const path = [[x, y]];
    for (let i = 0; i < 4; i++) {
      x += (held(seed + 2 + i * 2) - 0.5) * 16;
      y += (held(seed + 3 + i * 2) - 0.5) * 16;
      path.push([x, y]);
    }
    for (const [col, w] of [['rgba(80, 200, 255, 0.75)', 2.8], ['#ffffff', 1]]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w * K;
      ctx.beginPath();
      path.forEach(([px, py], i) => (i ? ctx.lineTo(px * K, py * K) : ctx.moveTo(px * K, py * K)));
      ctx.stroke();
    }
  }
}

function drawJuggernaut(ctx, dpr, sprites, u) {
  const A = sprites.juggernaut;
  const d = u.def;
  const dead = !!u.tilt;
  const clock = performance.now() / 1000;
  const t = clock + (u.id || 0) * 0.737;
  if (u.born === undefined) u.born = clock;
  const age = dead ? 9 : clock - u.born;
  const moving = u.moving && !dead;
  const boosting = moving && u.chargeT > 0;
  const ph = (u.anim * Math.PI) / 2;
  const s = dead || !u.atkKind ? 0 : u.swing || 0; // (a new unit's swing starts non-zero, before he has thrown anything)
  const punching = s > 0;
  const slam = u.atkKind === 'slam';

  placeUnit(ctx, dpr, u, u.hit > 0.16 ? Math.sin(u.hit * 70) * 0.6 : 0);

  const ring = (x, y, rx, col, width) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, rx * 0.34, 0, 0, TAU);
    ctx.stroke();
  };
  // where the blow lands: a shock ring, and under a two-fisted slam the ground cracks too
  if (punching && s >= d.windup) {
    const x = (u.strikeX === undefined ? u.facing * d.slamAt : u.strikeX) * u.facing;
    const y = (u.strikeY || 0) + FEET;
    const radius = slam ? d.slam.radius : d.slamRadius;
    const q = (s - d.windup) / 0.28;
    if (q < 1) {
      ring(x, y, radius * (0.3 + 0.85 * q), `rgba(150, 148, 160, ${0.78 * (1 - q)})`, (slam ? 4 : 2.8) * (1 - q) + 0.4);
      if (slam) ring(x, y, radius * (0.15 + 0.6 * q), `rgba(112, 232, 214, ${0.7 * (1 - q)})`, 1.8 * (1 - q) + 0.3);
    }
    if (slam) {
      const fade = Math.max(0, 1 - (s - d.windup) / d.recover);
      ctx.strokeStyle = `rgba(48, 46, 56, ${0.75 * fade})`;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'miter';
      for (let i = 0; i < 7; i++) {
        const an = (i / 7) * TAU + 0.35;
        const len = radius * (0.85 + 0.35 * ((i * 5) % 3) * 0.5);
        const kink = i % 2 ? 0.28 : -0.28;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(an) * 2.5, y + Math.sin(an) * 1);
        ctx.lineTo(x + Math.cos(an + kink) * len * 0.55, y + Math.sin(an + kink) * len * 0.22);
        ctx.lineTo(x + Math.cos(an) * len, y + Math.sin(an) * len * 0.38);
        ctx.stroke();
      }
    }
  }

  ctx.translate(0, FEET);
  ctx.scale(d.scale * d.bulk, d.scale);
  ctx.translate(0, -FEET);

  // one wide shadow under fists and feet
  ctx.save();
  if (dead) ctx.globalAlpha = 0;
  if (dead) ctx.globalAlpha = 0;
  ctx.scale(K, K);
  ctx.translate(0, 28);
  ctx.scale(1, 0.24);
  const sh = ctx.createRadialGradient(0, 0, 8, 0, 0, 48);
  sh.addColorStop(0, 'rgba(0, 0, 0, 0.46)');
  sh.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.arc(0, 0, 48, 0, TAU);
  ctx.fill();
  ctx.restore();

  let pose;
  if (punching) pose = jugAttackPose(d, u.atkKind, s);
  else if (moving) pose = jugWalkPose(ph, boosting);
  else {
    const breathe = dead ? 0 : Math.sin(t * 2);
    // now and then, while he waits, he pumps his fist
    const pump = !dead && age > 0.9 && t % 5 < 0.9 ? Math.sin(((t % 5) / 0.9) * Math.PI * 3) ** 2 : 0;
    pose = { ...JUG_REST, near: [JUG_REST.near[0] + 9 * pump, JUG_REST.near[1] - 17 * pump], lift: breathe * 0.9 };
  }
  // landing, he sinks onto his knuckles
  if (squash) pose = { ...pose, lift: pose.lift - 3 * squash };

  // smoke from the stacks
  if (!dead && age > 0.9) {
    for (const [sx, sy] of [[-11, -50], [-23, -44]]) {
      for (let i = 0; i < 2; i++) {
        const q = (t * (moving || punching ? 1.3 : 0.55) + i / 2 + sx * 0.03) % 1;
        botGlow(ctx, (sx - (moving ? 16 : 6) * q) * K, (sy - pose.lift - (moving ? 12 : 15) * q) * K, (3.4 + 5.5 * q) * K, '140, 138, 156', 0.55 * (1 - q));
      }
    }
  }

  const power = bootUp(age);
  const attacking = punching || (u.pose > 0.6 && !!u.target);
  const blink = !attacking && t % 3.3 < 0.16 ? Math.sin(((t % 3.3) / 0.16) * Math.PI) : 0;
  drawJugRig(ctx, A, pose, (g) => {
    jugEye(g, { lx: attacking ? 1 : Math.sin(t * 0.9) * 0.9, ly: attacking ? 0.2 : Math.sin(t * 1.7) * 0.5, lid: blink, angry: attacking, power, dead });
    const ex = JUG_HEAD.x + 10.6 * JUG_HEAD.k;
    const ey = JUG_HEAD.y - 4.6 * JUG_HEAD.k;
    if (!dead && power > 0.5) botGlow(g, ex * K, ey * K, (attacking ? 12 : 9) * K, '70, 255, 205', attacking ? 0.4 : 0.18);
  });

  // arcs sweep behind his fists as a blow comes down
  if (punching && s > d.windup - 0.09 && s < d.windup + 0.12) {
    const fade = s < d.windup ? 1 : 1 - (s - d.windup) / 0.12;
    ctx.lineCap = 'round';
    if (slam) {
      for (const [x, w] of [[pose.near[0], 1], [pose.far[0], 0.7]]) {
        ctx.strokeStyle = `rgba(112, 232, 214, ${0.75 * fade * w})`;
        ctx.lineWidth = 3.4 * K;
        ctx.beginPath();
        ctx.moveTo((x - 24) * K, -36 * K);
        ctx.quadraticCurveTo((x + 12) * K, -34 * K, (x + 11) * K, 6 * K);
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = `rgba(120, 126, 144, ${0.75 * fade})`;
      ctx.lineWidth = 1.7 * K;
      ctx.beginPath();
      for (const [dy, len] of [[-9, 26], [0, 36], [9, 23]]) {
        ctx.moveTo((pose.near[0] - 12) * K, (pose.near[1] + dy) * K);
        ctx.lineTo((pose.near[0] - 12 - len) * K, (pose.near[1] + dy) * K);
      }
      ctx.stroke();
    }
  }

  burnGlow(ctx, u, 28 * K, 25 * K);
  if (!dead) drawHitFlash(ctx, u, 28 * K, 25 * K);

  if (!dead && (u.hit > 0.14 || (u.hp < d.hp * 0.4 && Math.sin(t * 7.3) > 0.9))) drawZaps(ctx, 2);
}

// MechaZaur: Robo Trooper built bulkier, with a dragon's head. He waddles like a trooper; before he breathes, his horns
// light up with lightning between them, then his jaw drops and he pours out fire. Now and then he lifts off on jets.
// Everything is drawn in a trooper's coordinates. m: { jaw (radians open), headTilt, sway (antenna), hand (how far his
// hands are raised), lit (0..1, the grooves in his horns) }; `eyes` paints his eye
function drawZordRig(ctx, A, m, eyes) {
  const art = (fn) => {
    ctx.save();
    ctx.scale(K, K);
    fn();
    ctx.restore();
  };
  const at = (layer, x, y) => {
    ctx.save();
    ctx.translate(x * K, y * K);
    drawLayer(ctx, layer);
    ctx.restore();
  };
  // helmet, horns and antenna ride together
  const capped = (fn) => {
    ctx.save();
    applyBotCap(ctx, { cap: m.cap || 0, capRot: m.capRot || 0 });
    fn();
    ctx.restore();
  };
  // his pack, a size up like the rest of him
  ctx.save();
  ctx.translate(-4 * K, (m.pack || 0) * K);
  ctx.scale(1.1, 1.1);
  drawLayer(ctx, A.pack);
  ctx.restore();
  // before a salvo the noses of his missiles rise out of the top of the pack
  if (m.rack > 0.01) {
    art(() => {
      ctx.lineJoin = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.translate(-34 + i * 6.4, -20 - i * 2.6);
        ctx.rotate(-0.5);
        ctx.translate(0, -9 * m.rack);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = OUT;
        ctx.fillStyle = '#d3d8e3';
        ctx.beginPath();
        ctx.rect(-2.8, 0, 5.6, 9);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e0523c';
        ctx.beginPath();
        ctx.moveTo(-2.8, 0);
        ctx.quadraticCurveTo(0, -9, 2.8, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    });
  }
  // head and body tip together, as a trooper's do
  ctx.save();
  ctx.translate(0, 18 * K);
  ctx.rotate(m.headTilt);
  ctx.translate(0, -18 * K);
  at(A.farHand, 30 + (m.reach || 0), 19 - (m.handFar === undefined ? m.hand * 0.6 : m.handFar));
  capped(() => drawLayer(ctx, A.farHorn));
  drawLayer(ctx, A.bodyBare);
  ctx.save();
  ctx.translate(ZORD_JAW[0] * K, ZORD_JAW[1] * K);
  ctx.rotate(m.jaw);
  ctx.translate(-ZORD_JAW[0] * K, -ZORD_JAW[1] * K);
  drawLayer(ctx, A.jaw);
  ctx.restore();
  eyes(ctx, 'eye');
  capped(() => {
    botAntennae(ctx, m.sway, m.beacon);
    drawLayer(ctx, A.cap);
    drawLayer(ctx, A.nearHorn);
    if (!(m.lit > 0)) return;
    art(() => {
      ctx.lineCap = 'round';
      for (const [x, y, len, rise] of ZORD_HORNS) {
        for (const [col, wide] of [[`rgba(31, 188, 156, ${m.lit})`, 2.6], [`rgba(225, 255, 247, ${m.lit})`, 1]]) {
          ctx.strokeStyle = col;
          ctx.lineWidth = wide;
          ctx.beginPath();
          ctx.moveTo(x - 3, y - 0.6);
          ctx.quadraticCurveTo(x - len * 0.55, y - rise * 0.3, x - len * 0.86, y - rise * 0.78);
          ctx.stroke();
        }
      }
    });
  });
  eyes(ctx, 'fx');
  at(A.nearHand, 1 + (m.reach || 0), 21 - m.hand);
  ctx.restore();
}

const ZORD_STILL = { jaw: 0.16, headTilt: 0, sway: 0, beacon: false, hand: 0, lit: 0, rack: 0, cap: 0, capRot: 0 };
const ZORD_MOUTH = { x: 39, y: 14 };

// a thin four-pointed glint
function zordGlint(g, x, y, long, short, turn, fill) {
  g.fillStyle = fill;
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const an = turn + (i / 8) * TAU;
    const r = (i % 2 ? short : i % 4 ? long * 0.62 : long) * K;
    if (i) g.lineTo(x * K + Math.cos(an) * r, y * K + Math.sin(an) * r);
    else g.moveTo(x * K + Math.cos(an) * r, y * K + Math.sin(an) * r);
  }
  g.closePath();
  g.fill();
}

// energy spirals into his open mouth and swells into a crackling ball of it
function zordGather(g, charge, t) {
  const { x, y } = ZORD_MOUTH;
  g.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const q = (t * 2.3 + i / 16) % 1;
    const a = i * 2.4 + q * 2.6;
    const far = (1 - q) * 34 + 3;
    const tail = far + 3 + 5 * (1 - q);
    g.strokeStyle = `rgba(${i % 4 ? '30, 220, 175' : '150, 255, 230'}, ${Math.min(1, q * 3) * Math.min(1, charge * 2)})`;
    g.lineWidth = (0.9 + 1.5 * q) * K;
    g.beginPath();
    g.moveTo((x + Math.cos(a - 0.14) * tail) * K, (y + Math.sin(a - 0.14) * tail * 0.85) * K);
    g.lineTo((x + Math.cos(a) * far) * K, (y + Math.sin(a) * far * 0.85) * K);
    g.stroke();
  }
  const r = 2 + 6.4 * charge + Math.sin(t * 44) * 0.6;
  botGlow(g, x * K, y * K, r * 3.2 * K, '70, 255, 205', 0.75 * Math.min(1, charge * 1.6));
  g.strokeStyle = `rgba(215, 255, 245, ${Math.min(1, charge * 1.5)})`;
  g.lineWidth = 0.9 * K;
  for (let i = 0; i < 4; i++) {
    const a = Math.random() * TAU;
    g.beginPath();
    g.moveTo(x * K, y * K);
    g.lineTo((x + Math.cos(a + 0.4) * r * 1.4) * K, (y + Math.sin(a + 0.4) * r * 1.4) * K);
    g.lineTo((x + Math.cos(a) * r * 2.3) * K, (y + Math.sin(a) * r * 2.3) * K);
    g.stroke();
  }
  for (const [col, k] of [['#35e8bd', 1], ['#d9fff4', 0.68], ['#ffffff', 0.38]]) {
    g.fillStyle = col;
    g.beginPath();
    g.arc(x * K, y * K, r * k * K, 0, TAU);
    g.fill();
  }
  zordGlint(g, x, y, r * 2.6 * charge, r * 0.24, t * 3, `rgba(255, 255, 255, ${0.85 * charge})`);
}

// the glare at his mouth while the fire pours out
function zordFlare(g, t) {
  const { x, y } = ZORD_MOUTH;
  const beat = Math.sin(t * 38);
  botGlow(g, x * K, y * K, (23 + 3 * beat) * K, '255, 168, 55', 0.8);
  botGlow(g, x * K, y * K, (13 + 2 * beat) * K, '90, 255, 215', 0.85);
  zordGlint(g, x, y, 17 + 4 * beat, 2.4, t * 5, 'rgba(120, 255, 220, 0.8)');
  zordGlint(g, x, y, 11 - 2 * beat, 2, -t * 7, '#ffffff');
}

// as he powers up, teal fire vents out of the back of his pack
function zordVents(ctx, power, t) {
  BOT_JETS.forEach(([jx, jy], i) => {
    const x = jx * 1.1 - 4;
    const y = jy * 1.1;
    const len = (13 + 5 * Math.sin(t * 47 + i * 2)) * power;
    botGlow(ctx, (x - len * 0.4) * K, y * K, (6 + len * 0.55) * K, '70, 255, 205', 0.6 * power);
    for (const [col, wide, reach] of [['rgba(30, 215, 170, 0.9)', 3.8, 1], ['#e6fff8', 1.9, 0.62]]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x * K, (y - wide) * K);
      ctx.quadraticCurveTo((x - len * reach * 0.6) * K, (y - wide * 0.8) * K, (x - len * reach) * K, (y + (i ? 3 : -3) * reach) * K);
      ctx.quadraticCurveTo((x - len * reach * 0.6) * K, (y + wide * 0.8) * K, x * K, (y + wide) * K);
      ctx.fill();
    }
  });
}

// his eye, the very one Robo Trooper has, set over on his broader egg
const ZORD_EYE = { x: 12.4, y: -4.6 };
function zordLook(g, o) {
  g.save();
  g.translate((ZORD_EYE.x - 10.6) * K, 0);
  g.scale(K, K);
  trooperEyes(g, o);
  g.restore();
}

function drawMechaZord(ctx, dpr, sprites, u) {
  const A = sprites.mechazord;
  const d = u.def;
  const dead = !!u.tilt;
  const clock = performance.now() / 1000;
  const t = clock + (u.id || 0) * 0.737;
  if (u.born === undefined) u.born = clock;
  const age = dead ? 9 : clock - u.born;
  const alt = dead ? 0 : u.alt || 0;
  const moving = u.moving && !dead;
  const firing = !!u.firing && !dead;
  // the moment before he breathes, his horns light up
  const inRange = u.target && Math.hypot(u.target.x - u.x, u.target.y - u.y) <= d.range;
  const charge = !dead && !firing && inRange && !(u.burstLeft > 0) && u.burstT !== undefined && u.burstT < 0.8 ? Math.max(0, Math.min(1, 1 - u.burstT / 0.8)) : 0;
  // (he no longer roars on arriving or while standing about: after a battle it looked like crowing)
  const roar = 0;
  const swipe = !dead && u.swipeT !== undefined && u.swipeT !== null ? Math.min(1, u.swipeT / d.swipe.time) : null;
  // the great beam: gathering it, then firing it, his head following where it points
  const beam = !dead && u.beam ? u.beam : null;
  const gather = beam && beam.t < d.beam.charge ? beam.t / d.beam.charge : 0;
  const blast = !!beam && beam.t >= d.beam.charge;
  const beamAim = beam ? Math.max(-0.38, Math.min(0.38, Math.atan2(Math.sin(beam.angle), Math.cos(beam.angle) * u.facing) * 0.65)) : 0;
  const R = rigStep(u, {
    age, dead, moving, alt,
    bang: u.launch || 0, // each missile leaving kicks him
    kick: 0.6,
    cadence: 1.55,
    calm: !u.target && !moving && alt < 0.1 && age > 2.2 && swipe === null && !beam,
    busy: firing || u.salvo > 0 || swipe !== null || !!beam,
    fidgets: ['look', 'chomp', 'yawn', 'sniff', 'stretch'],
    // he gathers himself back to charge, then throws his weight into the breath
    aim: beam ? { lean: blast ? 0.12 : -0.2 * gather, squash: blast ? 0.03 : 0.1 * gather, head: beamAim - (blast ? 0 : 0.24 * (1 - gather * 0.6)), jaw: blast ? 0.76 : 0.1 + 0.58 * gather } : {
      lean: firing ? 0.11 : -0.19 * charge - 0.08 * roar + (alt > 0.12 ? 0.08 : 0),
      squash: firing ? 0.02 : 0.1 * charge,
      head: firing ? Math.max(-0.2, Math.min(0.3, u.aim * 0.55)) : roar > 0 ? -0.3 * roar : -0.18 * charge,
      jaw: roar > 0 ? 0.64 * roar : firing ? 0.56 : dead ? 0.3 : 0.05 + charge * 0.36,
    },
  });
  // letting fly rocks his whole body; shutting off, his jaws snap to
  if (u.rig && firing !== !!u.wasBreathing) {
    const s = u.rig.s;
    if (firing) {
      s.lean.v += 3.4;
      s.squash.v += 2.8;
      s.cap.v -= 110;
      s.ant.v -= 150;
      s.jaw.v += 8;
    } else {
      s.jaw.v -= 9;
      s.squash.v += 1.4;
      s.lean.v -= 1.2;
    }
  }
  u.wasBreathing = firing;
  // the beam bursting out kicks him back on his heels
  if (u.rig && blast && !u.wasBlasting) {
    const s = u.rig.s;
    s.lean.v -= 3.6;
    s.squash.v += 3.4;
    s.cap.v -= 130;
    s.ant.v -= 170;
    s.jaw.v += 9;
  }
  u.wasBlasting = blast;
  if (u.rig && swipe !== null && !u.wasSwiping) {
    u.rig.s.squash.v += 3.2;
    u.rig.s.lean.v -= 2.4;
    u.rig.s.cap.v -= 40;
  }
  if (u.rig && swipe !== null && swipe >= 0.26 && u.wasSwiping < 0.26) {
    u.rig.s.lean.v += 4.2;
    u.rig.s.cap.v -= 95;
    u.rig.s.ant.v -= 140;
  }
  u.wasSwiping = swipe === null ? 0 : swipe || 0.001;

  placeUnit(ctx, dpr, u, u.hit > 0.16 ? Math.sin(u.hit * 70) * 0.6 : 0);
  const ring = (x, y, rx, col, width) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, rx * 0.34, 0, 0, TAU);
    ctx.stroke();
  };
  // each heavy step puffs out a little ring of dust
  if (moving && alt < 0.1 && R.since.step < 0.26) {
    const q = R.since.step / 0.26;
    ring((R.foot ? 8 : -5) * K * d.scale, FEET + 1, 7 + 21 * q, `rgba(150, 148, 160, ${0.6 * (1 - q)})`, 1.2);
  }

  // his shadow stays on the ground, shrinking as he climbs
  ctx.save();
  if (dead) ctx.globalAlpha = 0;
  ctx.translate(0, FEET + 1);
  ctx.scale(1, 0.3);
  const wideBy = d.scale * K * 34 * (1 - alt * 0.25);
  const sh = ctx.createRadialGradient(0, 0, wideBy * 0.2, 0, 0, wideBy);
  sh.addColorStop(0, `rgba(0, 0, 0, ${0.4 - alt * 0.2})`);
  sh.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.arc(0, 0, wideBy, 0, TAU);
  ctx.fill();
  ctx.restore();

  if (!dead && (charge > 0 || firing)) {
    const base = d.scale * K * 30;
    botGlow(ctx, firing ? 14 : 0, FEET, base * (firing ? 1.9 : 1.5), firing ? '255, 160, 50' : '70, 255, 205', firing ? 0.3 : 0.28 * charge);
    for (let i = 0; i < 3; i++) {
      const q = (t * (firing ? 1.7 : 2.1) + i / 3) % 1;
      // drawing in toward him while he charges, thrown outward once he lets fly
      ring(0, FEET + 1, base * (firing ? 0.7 + 1.2 * q : 1.9 - 1.2 * q), `rgba(40, 225, 180, ${0.7 * (firing ? 1 - q : q * charge)})`, 1.3);
    }
  }
  if (alt > 0.01) ctx.translate(0, -alt * (d.hoverH + Math.sin(t * 3.2) * 1.4));
  ctx.translate(0, FEET);
  ctx.scale(d.scale, d.scale);
  ctx.translate(0, -FEET);
  // roaring he shudders
  if (roar > 0) ctx.translate(Math.sin(t * 62) * 0.5 * roar, 0);

  // his long legs stand on the ground; the hips ride with his body
  const legs = {
    phase: R.phase,
    move: dead ? 0 : R.move,
    ride: R.hop + R.bob * 0.8 + (R.sx - 1) * 34,
    hop: R.hop,
    spread: swipe !== null ? 6 : beam ? 5 : firing ? 3.5 : 3 * charge,
    air: alt > 0.12 ? alt : 0,
    clock: t,
  };
  const ground = ctx.getTransform();
  const tail = zordTail(dead ? 0 : t * (R.move > 0.3 ? 6.5 : 2.2), dead ? 0 : 0.9 + R.move * 0.5, alt, swipe);
  const tailLit = swipe !== null || beam ? 1 : firing ? 0.8 : charge;
  drawZordLeg(ctx, 1, legs);

  // drawing breath he swells up; firing, he trembles with it
  applyBotBody(ctx, R, 0.065 * charge);
  ctx.translate(0, -ZORD_LIFT * K);
  if (firing || blast) ctx.translate(Math.sin(t * 83) * (blast ? 0.75 : 0.35), 0);
  drawSwoosh(ctx, swipe, false);
  if (!tail.front) drawZordTail(ctx, tail, tailLit);

  const power = bootUp(age, 0.5);
  const angry = firing || charge > 0 || roar > 0.3 || !!beam;
  const blink = !angry && t % 3.7 < 0.16 ? Math.sin(((t % 3.7) / 0.16) * Math.PI) : 0;
  // his little hands paddle as he walks, come up to roar, and clap along when he is pleased
  const paddle = Math.sin(R.phase) * 4 * R.move;
  const lifted = roar * 7.5 + charge * 3.5 + (R.happy ? -R.hop * 0.9 : 0) - R.gunA * 6 + Math.sin(t * 2.5) * 0.7;
  const m = {
    jaw: R.jaw + (roar > 0 ? Math.sin(t * 40) * 0.04 * roar : firing ? Math.sin(t * 38) * 0.05 : 0),
    // head thrown back to roar or drawn back to charge, then dipped toward whoever he is burning
    headTilt: R.head + (firing ? Math.sin(t * 34) * 0.012 : 0),
    sway: dead ? 7 : R.ant,
    beacon: !dead && t % 1.1 < 0.22,
    cap: R.cap,
    capRot: R.capRot,
    pack: R.pack - (u.salvo > 0 ? 2 : 0),
    reach: R.happy ? 2 : R.gunX * 0.3,
    hand: dead ? 0 : lifted + paddle,
    handFar: dead ? 0 : lifted * 0.7 - paddle,
    lit: dead ? 0 : firing || blast ? 0.8 + 0.2 * Math.sin(t * 16) : Math.max(charge, roar, gather),
    rack: dead ? 0 : u.salvo > 0 ? 1 : u.missileT !== undefined && u.missileT < 0.7 && u.target ? 1 - Math.max(0, u.missileT) / 0.7 : 0,
  };
  if (!dead && (firing || charge > 0.15 || beam)) zordVents(ctx, firing || blast ? 1 : Math.max(charge, gather), t);
  let lid = blink;
  if (R.fidget === 'yawn') lid = Math.max(lid, Math.min(1, Math.sin(R.q * Math.PI) * 1.3));
  const gaze = angry ? [1, 0.2] : R.fidget === 'look' ? [Math.sin(R.q * TAU) * 1.5, -0.2] : R.fidget === 'sniff' ? [0.9, 1] : [Math.sin(t * 0.8) * 0.8 + 0.2, Math.sin(t * 1.5) * 0.5];
  drawZordRig(ctx, A, m, (g, layer) => {
    if (layer === 'eye') {
      zordLook(g, { lx: gaze[0], ly: gaze[1], lid: R.happy ? 0 : lid, angry: angry && !R.happy, happy: R.happy, power, dead });
      return;
    }
    if (!dead && power > 0.5) botGlow(g, ZORD_EYE.x * K, ZORD_EYE.y * K, (angry ? 15 : 11) * K, '70, 255, 205', angry ? 0.42 : 0.2);
    // his eye blazes, with a glare right across it
    if (!dead && (firing || charge > 0.3 || beam)) {
      const k = firing || beam ? 1 : charge;
      zordGlint(g, ZORD_EYE.x, ZORD_EYE.y, (19 + 2 * Math.sin(t * 29)) * k, 0.9, 0, `rgba(185, 255, 235, ${0.9 * k})`);
    }
    if (firing) zordFlare(g, t);
    else if (charge > 0.04) zordGather(g, charge, t);
    // lightning jumps between the tips of his horns and his antenna as the fire builds
    if (charge > 0.2 && Math.random() < 0.7) {
      const tips = ZORD_HORNS.map(([x, y, len, rise]) => [x - len, y - rise]).reverse();
      tips.push([-8 + m.sway, -45]);
      g.save();
      g.scale(K, K);
      g.lineCap = 'round';
      for (const [col, wide] of [['rgba(60, 235, 200, 0.85)', 2.2], ['#f2fffc', 0.8]]) {
        g.strokeStyle = col;
        g.lineWidth = wide;
        g.beginPath();
        tips.forEach(([x, y], i) => {
          if (!i) return g.moveTo(x, y);
          const [px, py] = tips[i - 1];
          const seed = Math.floor(t * 12) * 31 + i * 7;
          g.lineTo((px + x) / 2 + (held(seed) - 0.5) * 9, (py + y) / 2 + (held(seed + 3) - 0.5) * 9);
          g.lineTo(x, y);
        });
        g.stroke();
      }
      g.restore();
    }
  });

  const raised = ctx.getTransform();
  ctx.setTransform(ground);
  drawZordLeg(ctx, 0, legs);
  ctx.setTransform(raised);
  // coming past the near side, the tail goes in front of everything
  if (tail.front) drawZordTail(ctx, tail, tailLit);
  drawSwoosh(ctx, swipe, true);

  burnGlow(ctx, u, 24 * K, 23 * K);
  // he is shot at too much to flash solid white like the others (his face would hardly ever show): a soft glow instead
  if (!dead && u.hit > 0) botGlow(ctx, 0, 0, 30 * K, '235, 244, 255', Math.min(0.6, u.hit * 3));
  // sparks crawl over him when he is badly hurt
  if (!dead && u.hp < d.hp * 0.4 && Math.sin(t * 7.3) > 0.9) drawZaps(ctx, 3);
}

// the next rocket flipping up out of his pack, over his helmet and into the launcher. q runs 0..1
function jetReload(ctx, q, angle) {
  const gx = 8;
  const gy = 10;
  const ex = gx + Math.cos(angle) * 36 - Math.sin(angle) * -1;
  const ey = gy + Math.sin(angle) * 36 + Math.cos(angle) * -1;
  const at = (k) => [lerp(lerp(-24, 4, k), lerp(4, ex, k), k), lerp(lerp(-12, -62, k), lerp(-62, ey, k), k)];
  const e = q * q * (3 - 2 * q);
  const [x, y] = at(e);
  ctx.save();
  ctx.scale(K, K);
  // it turns end over end on the way and comes in nose first
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2 + (Math.PI * 2.5 + angle) * e);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = OUT;
  for (const [col, pts] of [
    ['#1fbc9c', [[-6, 0], [-11, -6.5], [-9, 0], [-11, 6.5]]],
    ['#d3d8e3', [[-9, -3.4], [4, -3.4], [4, 3.4], [-9, 3.4]]],
    ['#e0523c', [[4, -3.4], [12, 0], [4, 3.4]]],
  ]) {
    ctx.fillStyle = col;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

// Jet Trooper: walks and lobs rockets, and every so often lifts off on his jetpack and fights from the air. The fire
// under him is made by the world, from the same flames as the flamethrower's.
function drawJetTrooper(ctx, dpr, sprites, u) {
  const A = sprites.jettrooper;
  const d = u.def;
  const dead = !!u.tilt;
  const clock = performance.now() / 1000;
  const t = clock + (u.id || 0) * 0.737;
  if (u.born === undefined) u.born = clock;
  const age = dead ? 9 : clock - u.born;
  const alt = dead ? 0 : u.alt || 0;
  const air = alt > 0.12;
  const moving = u.moving && !dead && !air;
  const pose = u.pose;
  const aiming = pose > 0.6 && !!u.target && !dead;
  const reload = u.reload || 0;
  const ready = aiming && !air && reload > 0 && reload < 0.3 ? 1 - reload / 0.3 : 0;
  const drift = u.rig ? u.rig.vx * u.facing : 0;
  const R = rigStep(u, {
    age, dead, moving, alt,
    bang: u.flash,
    kick: 2,
    cadence: 2.25,
    calm: !u.target && !moving && !air,
    fidgets: ['look', 'look', 'tinker', 'stretch'],
    // in the air he banks the way he is flying
    aim: { lean: air ? Math.max(-0.2, Math.min(0.3, drift * 0.004)) + 0.05 : -0.07 * ready, squash: 0.12 * ready },
  });
  // the rocket clacks home
  if (u.rig && u.wasReload > 0.45 && reload <= 0.45) {
    u.rig.s.gunX.v -= 75;
    u.rig.s.gunA.v += 3.5;
    u.rig.s.cap.v -= 25;
  }
  u.wasReload = reload;

  placeUnit(ctx, dpr, u, u.hit > 0.14 ? Math.sin(u.hit * 70) * 0.7 : 0);
  // his shadow stays on the ground, shrinking as he climbs
  if (air) {
    ctx.fillStyle = `rgba(40, 42, 54, ${0.28 - 0.12 * alt})`;
    ctx.beginPath();
    ctx.ellipse(0, FEET + 2, 10 - 3 * alt, 3.2 - alt, 0, 0, TAU);
    ctx.fill();
  }
  ctx.translate(0, -alt * (d.fly.height + Math.sin(t * 3.4) * 2));
  ctx.translate(0, FEET);
  ctx.scale(d.scale, d.scale);
  ctx.translate(0, -FEET);

  drawBotFeet(ctx, A, R, { air: alt, clock: t, shadow: !air && !u.bubble });
  if (!dead && !air) stepDust(ctx, R, 1);
  applyBotBody(ctx, R);

  ctx.save();
  ctx.translate(0, R.pack * K);
  drawLayer(ctx, A.pack);
  ctx.restore();
  drawLayer(ctx, A.torsoBare);

  const power = bootUp(age);
  let lid = !aiming && t % 3.3 < 0.16 ? Math.sin(((t % 3.3) / 0.16) * Math.PI) : 0;
  if (R.fidget === 'stretch') lid = Math.max(lid, Math.sin(R.q * Math.PI));
  let look = [Math.sin(t * 0.9) * 0.9, Math.sin(t * 1.7) * 0.5];
  if (aiming) look = [1, Math.sin(u.aim)];
  else if (R.fidget === 'look') look = [Math.sin(R.q * TAU) * 1.5, -0.3];
  else if (R.fidget === 'tinker') look = [0.9, 0.9];
  else if (moving || air) look = [0.9, air ? 0.8 : 0.25];
  // he watches the new rocket go over
  if (!dead && reload > 0.45 && reload < 1.05) look = [Math.sin(((1.05 - reload) / 0.6) * Math.PI - 1.4) * 1.4, -1.1];
  ctx.save();
  ctx.scale(K, K);
  trooperEyes(ctx, { lx: look[0], ly: look[1], lid: R.happy ? 0 : lid, angry: aiming && !R.happy && !(reload > 0.45 && reload < 1.05), happy: R.happy, power, dead });
  ctx.restore();
  if (!dead && power > 0.5) botGlow(ctx, 10.6 * K, -4.6 * K, 11 * K, '70, 255, 205', aiming ? 0.32 : 0.18);

  ctx.save();
  applyBotCap(ctx, R);
  drawLayer(ctx, A.cap);
  ctx.restore();

  burnGlow(ctx, u, 20.7 * K, 23 * K);
  if (!dead) drawHitFlash(ctx, u, 20.9 * K, 23.2 * K);

  const check = R.fidget === 'tinker' ? Math.sin(Math.min(1, R.q * 1.15) * Math.PI) ** 0.6 : 0;
  const held = lerp(0.28 + Math.cos(R.phase) * 0.15 * R.move + Math.sin(t * 2.5) * 0.035, u.aim, pose);
  const angle = dead ? 0.9 : held + R.gunA - check * 0.8 + (check > 0.7 ? Math.sin(t * 30) * 0.06 : 0) - R.happy * 0.55;
  if (!(u.disarmed > 0)) {
    ctx.save();
    ctx.translate((8 + R.gunX - 3 * check) * K, (lerp(12, 10, pose) - 4 * check + (R.happy ? R.hop * 0.35 : 0)) * K);
    ctx.rotate(angle);
    drawLayer(ctx, reload < 0.45 && !dead ? A.gunLoaded : A.gun);
    ctx.restore();
    if (!dead && reload > 0.45 && reload < 1.05) jetReload(ctx, (1.05 - reload) / 0.6, angle);
  }
  if (!dead && u.hit > 0.14) {
    ctx.setTransform(u.facing * dpr, 0, 0, dpr, u.x * dpr, (u.y - alt * d.fly.height) * dpr);
    drawZaps(ctx, 2);
  }
}

function drawFlamethrower(ctx, dpr, sprites, u) {
  const A = sprites[u.species];
  const dd = u.def;
  eggBase(ctx, dpr, sprites, A, u);
  if (u.disarmed > 0) return;
  const pose = u.pose;
  ctx.translate(lerp(8 * K, dd.pivot.x, pose), lerp(11 * K, dd.pivot.y, pose));
  ctx.rotate(lerp(0.06, u.aim, pose));
  drawLayer(ctx, u.firing ? A.gunFire : A.gun);
}

function drawRoman(ctx, dpr, sprites, u) {
  const A = sprites[u.species];
  const pose = u.pose;
  eggBase(ctx, dpr, sprites, A, u);
  if (u.disarmed > 0) return;
  const body = ctx.getTransform();
  // Standing around the sword is held upright in front; fighting, it levels out and jabs.
  const p = 1 - u.atk;
  const thrust = u.atk > 0 ? Math.sin(p * Math.PI) * 16 * K : 0;
  ctx.translate(lerp(5.4 * K, -4 * K, pose), lerp(23.3 * K, 4 * K, pose));
  ctx.rotate(lerp(-1.32, u.aim - 0.04, pose));
  ctx.translate(pose * thrust, 0);
  drawLayer(ctx, A.spear);
}

function drawGrenadier(ctx, dpr, sprites, u) {
  const A = sprites[u.species];
  const d = u.def;
  eggBase(ctx, dpr, sprites, A, u);
  if (u.disarmed > 0) return;
  let p = 0;
  if (u.throwT > 0) p = 1 - u.throwT / d.throwTime;
  if (p > 0.65) return; // the bomb has left the hand
  // the arm lifts the bomb up and back for the throw
  const lift = Math.sin(Math.min(1, p / 0.65) * Math.PI * 0.5);
  ctx.translate(lerp(17 * K, 8 * K, lift), lerp(12 * K, -17 * K, lift));
  ctx.rotate(lift * -0.6);
  const lit = u.pose > 0.5 && u.cdT < 0.9 && u.cdT > 0;
  drawLayer(ctx, lit ? A.bombLit : A.bomb);
}

function drawArcher(ctx, dpr, sprites, u) {
  const A = sprites.archer;
  const d = u.def;
  eggBase(ctx, dpr, sprites, A, u);
  if (u.disarmed > 0) return;
  const pose = u.pose;
  // carried low with the arrow pointing down and forward, raised level to shoot
  ctx.translate(lerp(24 * K, d.pivot.x, pose), lerp(10 * K, d.pivot.y, pose));
  ctx.rotate(lerp(0, u.aim, pose));
  const draw = u.drawT > 0 ? Math.min(1, u.drawT / d.drawTime) : 0;
  // the bow jolts forward as the arrow leaves
  ctx.translate(u.recoil * 2.2 * K, 0);
  drawLayer(ctx, draw > 0 ? A.bowDrawn : A.bow);
  if (u.reloadT <= 0) {
    ctx.save();
    ctx.translate(-10 * K * draw - 1 * K, 0);
    ctx.scale(1.0, 1.0);
    drawLayer(ctx, A.arrow);
    ctx.restore();
  }
}

// Knight, with his lance held out in front.
function drawKnight(ctx, dpr, sprites, u) {
  const A = sprites.knight;
  eggBase(ctx, dpr, sprites, A, u);
  if (u.disarmed > 0) return;
  const pose = u.pose;
  const p = 1 - u.atk;
  const thrust = u.atk > 0 ? Math.sin(p * Math.PI) * 18 * K : 0;
  ctx.translate(lerp(16 * K, 8 * K, pose), lerp(14 * K, 12 * K, pose));
  ctx.rotate(lerp(-1.05, u.aim - 0.12, pose));
  ctx.translate(thrust, 0);
  drawLayer(ctx, A.lance);
}

function drawNinja(ctx, dpr, sprites, u) {
  const A = sprites.ninja;
  eggBase(ctx, dpr, sprites, A, u);
  if (u.disarmed > 0) return;
  const pose = u.pose;
  const px = lerp(9 * K, 14 * K, pose);
  const py = lerp(12 * K, 10 * K, pose);
  const rest = lerp(-2.5, -0.8, Math.min(1, pose * 2)); // idle: blade held up and back
  let ang = rest;
  const slashing = u.atk > 0;
  const p = 1 - u.atk;
  if (slashing) {
    const a0 = u.swing > 0 ? -1.6 : 0.9;
    const a1 = u.swing > 0 ? 0.9 : -1.6;
    ang = lerp(a0, a1, Math.min(1, p * 1.25));
  }
  ctx.translate(px, py);
  ctx.rotate(slashing ? ang : rest);
  drawLayer(ctx, A.katana);
}

// Pheonix: the egg in his feathered hood, and his two hands floating at his sides. To bring the boars up they both go high
// and come down on the ground together, which is when the boars burst up out of it.
function drawPheonix(ctx, dpr, sprites, u) {
  const A = sprites.pheonix;
  const step = u.moving ? Math.sin((u.anim * Math.PI) / 2) : 0;
  const sway = Math.sin(u.breath * 2.2) * 0.6;
  const cp = u.castT > 0 ? 1 - u.castT / u.def.castTime : 0;
  let hy = 9.5 + sway + Math.abs(step) * 0.8;
  let hx = 0;
  if (u.castT > 0) {
    if (cp < 0.35) hy = lerp(9.5, -17, cp / 0.35);
    else if (cp < 0.5) hy = lerp(-17, 21, (cp - 0.35) / 0.15);
    else hy = lerp(21, 9.5, (cp - 0.5) / 0.5);
    hx = cp < 0.35 ? lerp(0, 3, cp / 0.35) : 3;
  }
  const hand = (x, y) => {
    ctx.save();
    ctx.translate(x * K, y * K);
    drawLayer(ctx, A.hand);
    ctx.restore();
  };
  eggBase(ctx, dpr, sprites, A, u, () => hand(-19 - step * 1.8 - hx, hy));
  hand(19 + step * 1.8 + hx, hy);
}

const FOOT_X = 8.8; // (where Fortune's front foot stands, in art units)
// A soft, blurred four-leaf clover of one colour, painted once and stamped. (The blur is the shadow of a shape drawn well out
// of the way, which every browser can do.)
const clovers = new Map();
function blurClover(color) {
  let c = clovers.get(color);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d');
  g.shadowColor = color;
  g.shadowOffsetX = 500;
  g.shadowBlur = 14; // (as hazy as the wave's puffs, with the four leaves still to be made out)
  g.fillStyle = '#000';
  g.translate(48 - 500, 48);
  g.scale(0.76, 0.76); // (room round it for the haze)
  g.rotate(Math.PI / 4);
  for (let k = 0; k < 4; k++) {
    g.rotate(Math.PI / 2);
    g.beginPath();
    g.moveTo(0, 0);
    // (a heart, its point at the middle, with only a shallow nick in the end, and daylight between it and the next)
    g.bezierCurveTo(-7, -9, -24, -26, -17, -37);
    g.bezierCurveTo(-12, -44, -3, -43, 0, -35);
    g.bezierCurveTo(3, -43, 12, -44, 17, -37);
    g.bezierCurveTo(24, -26, 7, -9, 0, 0);
    g.fill();
    g.fill(); // (twice over, so that the middle stays solid)
  }
  // and its stalk, curling out between two of the leaves
  g.rotate(Math.PI / 4);
  g.strokeStyle = '#000';
  g.lineWidth = 5;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(-2, 24, 13, 40);
  g.stroke();
  clovers.set(color, c);
  return c;
}
function stampClover(ctx, color, x, y, r, alpha, turn) {
  if (alpha <= 0.01 || r <= 0.5) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.drawImage(blurClover(color), -r * 1.32, -r * 1.32, r * 2.64, r * 2.64);
  ctx.restore();
}

// His wave of luck: the tidal wave of ADMIN ABUSE (abuse.js), bent into a circle and turned green. A body of water trails inside
// the ring, a wall of blurred four-leaf clovers rolls over at its front (dark at the back, pale at the lip) and little ones leap
// ahead of it. It thins a little as it spends itself
export function drawLuckWave(ctx, dpr, w) {
  const S = w.S || LUCK_WAVE;
  const big = S.big || 1; // (the slam's is the same wave, twice the build)
  const age = w.r / S.speed;
  const r = Math.min(w.r, S.range);
  const fade = (w.r > S.range ? Math.max(0, 1 - (w.r - S.range) / S.fade) : 1) * (0.65 + 0.35 * Math.max(0, 1 - w.n / 10));
  if (fade <= 0.01) return;
  const grown = Math.min(1, 0.4 + r / (80 * big));
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, w.x * dpr, (w.y + FEET) * dpr);
  // the body of water behind the front, and light lying on it
  ctx.save();
  ctx.scale(1, S.flat);
  const back = Math.max(0, r - 80 * big);
  const g = ctx.createRadialGradient(0, 0, back, 0, 0, Math.max(back + 1, r));
  g.addColorStop(0, 'rgba(110, 224, 120, 0)');
  g.addColorStop(0.65, `rgba(56, 182, 84, ${0.42 * fade})`);
  g.addColorStop(1, `rgba(24, 140, 62, ${0.7 * fade})`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1, r), 0, TAU);
  if (back > 0) ctx.arc(0, 0, back, 0, TAU, true);
  ctx.fill();
  ctx.strokeStyle = '#dcffd6';
  ctx.lineWidth = 2 * big;
  ctx.lineCap = 'round';
  for (let i = 0; i < 22 * big; i++) {
    const rr = r - (16 + hash(i) * 46) * big;
    if (rr < 6) continue;
    const a = (i / (22 * big)) * TAU + hash(i + 1) * 0.4;
    ctx.globalAlpha = fade * 0.6 * (1 - (r - rr) / (80 * big));
    ctx.beginPath();
    ctx.arc(0, 0, rr, a, a + ((14 + 14 * hash(i + 2)) * big) / rr);
    ctx.stroke();
  }
  ctx.restore();
  // the wall of it, rolling over at the front: the far side first, so that the near side lies over it
  // (each row spaced out, and unlike the one under it in tone, so that the clovers can be told apart)
  for (const [behind, color, size, n, seed] of [[22, '#1d7a3c', 15, 34, 20], [10, '#48c862', 14, 30, 40], [1, '#b6f7ab', 11, 30, 60], [17, '#d8ffd0', 10, 14, 80], [6, '#11602c', 11, 16, 33]]) {
    for (let i = 0; i < n * big; i++) {
      const a = (i / (n * big)) * TAU + seed;
      const roll = Math.sin(age * 9 + i * 1.1 + seed);
      const rr = Math.max(0, r - (behind - roll * 4) * grown * big);
      const y = Math.sin(a) * rr * S.flat - (4 + roll * 3) * grown * big;
      stampClover(ctx, color, Math.cos(a) * rr, y, (size + 3 * hash(i + seed)) * grown * big, fade, i * 1.7 + age * 3);
    }
  }
  // spray leaping ahead of it
  for (let i = 0; i < 30 * big; i++) {
    const p = frac(hash(i + 90) + age * (1.6 + hash(i + 91)));
    const a = (i / (30 * big)) * TAU + hash(i + 92) * 0.5;
    const rr = r + (3 + p * 24) * grown * big;
    stampClover(ctx, '#7fe38a', Math.cos(a) * rr, Math.sin(a) * rr * S.flat - Math.sin(Math.PI * p) * 17 * big, (6 + 3 * hash(i + 93)) * grown * big, (1 - p) * fade, i + p * 5);
  }
  ctx.restore();
}

// Fortune: the egg, and two white-gloved hands that float at his sides, not joined to him. They sway as he goes. To hit he
// winds a fist back and it takes a golden glow, whips it out straight leaving ghost fists behind it, and the blow lands as
// it is fully out in a burst of gold with a ring and a spray of coins; then it comes home. It is always the front hand.
function drawFortune(ctx, dpr, sprites, u) {
  const A = sprites.fortune;
  const step = u.moving ? Math.sin((u.anim * Math.PI) / 2) : 0;
  const sway = Math.sin(u.breath * 2.2) * 0.6;
  const ease = (t) => t * t * (3 - 2 * t);
  const p = u.atk > 0 ? 1 - u.atk : 0;
  // how far out the fist is at a point in the blow: 0 at rest, below 0 drawn back, 1 fully out
  const outAt = (q) => (q < 0.3 ? -0.3 * ease(Math.max(0, q) / 0.3) : q < 0.5 ? -0.3 + 1.3 * ease((q - 0.3) / 0.2) : 1 - ease(Math.min(1, (q - 0.5) / 0.5)));
  const out = u.atk > 0 ? outAt(p) : 0;
  const reachOf = (o) => (o >= 0 ? o * 31 : o * 24);
  const reach = reachOf(out);
  const handAt = (x, y, alpha = 1) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x * K, y * K);
    drawLayer(ctx, A.hand);
    ctx.restore();
  };
  const hand = (x, y) => handAt(x, y);
  const rest = 9.5 + sway;
  const nearY = rest + Math.abs(step) * 0.8;
  const punching = (back) => u.atk > 0 && !back; // (always the front hand: the far one is behind his body)
  const nearX = 20 + step * 1.8;
  const backX = -18.5 - step * 1.8;
  const baseX = punching(true) ? backX : nearX; // (where the punching hand rests)
  const fistY = rest - Math.max(0, out) * 1.5;
  // the stomp: the front foot comes up high, hangs, and is driven down; his hands go up with it and he squashes as it lands
  const S = u.def.stomp;
  const q = u.stompT;
  let lift = 0, land = 0;
  if (q != null) {
    const hang = S.windup - 0.09;
    lift = q < hang ? ease(Math.min(1, q / (hang * 0.75))) : q < S.windup ? 1 - ((q - hang) / 0.09) ** 2 : 0;
    land = q >= S.windup ? Math.max(0, 1 - (q - S.windup) / (S.time - S.windup)) : 0;
  }
  // the slam: how high he is (in art units), how far his eyes have opened, and the squash as he lands
  const B = u.def.slam;
  const sq = u.slamT;
  let high = 0, eyes = 0, thud = 0;
  if (sq != null) {
    const top = B.rise + B.float, hit = top + B.fall;
    if (sq < B.rise) high = B.height * (1 - (1 - sq / B.rise) ** 2);
    else if (sq < top) high = B.height + Math.sin((sq - B.rise) * 5.5) * 2.2;
    else if (sq < hit) high = B.height * (1 - ((sq - top) / B.fall) ** 2);
    else thud = Math.max(0, 1 - (sq - hit) / (B.time - hit));
    eyes = sq < hit + 0.15 ? ease(Math.min(1, sq / B.rise)) : ease(Math.max(0, 1 - (sq - hit - 0.15) / 0.28));
  }
  const handsUp = -lift * 17 + land * 5 - (high / B.height) * 13 + thud * thud * 7;
  eggBase(
    ctx, dpr, sprites, q != null || sq != null ? { ...A, feet: [A.noFeet, A.noFeet, A.noFeet, A.noFeet] } : A, u,
    () => hand(punching(true) ? backX + reach : backX, (punching(true) ? fistY : nearY) + handsUp),
    () => {
      if (sq != null) {
        // his shadow stays on the ground, smaller the higher he is; all of him goes up off it, feet and all
        const near = 1 - 0.4 * (high / B.height);
        ctx.save();
        ctx.translate(1 * K, 28 * K);
        ctx.scale(1, 0.27);
        const shade = ctx.createRadialGradient(0, 0, 2, 0, 0, 31 * K * near);
        shade.addColorStop(0, `rgba(0, 0, 0, ${0.5 * near})`);
        shade.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = shade;
        ctx.beginPath();
        ctx.arc(0, 0, 31 * K * near, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.translate(0, -high * K);
        drawLayer(ctx, A.footBare);
        ctx.translate(0, FEET);
        ctx.scale(1 + thud * thud * 0.24, 1 - thud * thud * 0.3);
        ctx.translate(0, -FEET);
      }
      if (q != null) {
        drawLayer(ctx, A.footBack);
        if (lift < 0.2) drawLayer(ctx, A.footFront); // (raised, it is drawn over him, below)
        ctx.translate(0, FEET);
        ctx.rotate(-lift * 0.14);
        ctx.scale(1 + land * 0.12, 1 - land * 0.16);
        ctx.translate(0, -FEET - lift * 3 * K);
      }
      ctx.translate(out * 4.5 * K, 0);
    },
  );
  if (eyes > 0.02) {
    // his eyes open out into two full rounds, alight with lime
    const r = (4.2 + 1.2 * eyes) * K;
    ctx.save();
    ctx.globalAlpha = Math.min(1, eyes * 1.6);
    for (const ex of [-1.8, 11.4]) {
      const x = ex * K, y = -4.2 * K;
      const halo = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 2.7);
      halo.addColorStop(0, `rgba(176, 255, 40, ${0.75 * eyes})`);
      halo.addColorStop(1, 'rgba(176, 255, 40, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, y, r * 2.7, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const ex of [-1.8, 11.4]) {
      const x = ex * K, y = -4.2 * K;
      const core = ctx.createRadialGradient(x, y, 0, x, y, r);
      core.addColorStop(0, '#f6ffd8');
      core.addColorStop(0.5, '#c6ff38');
      core.addColorStop(1, '#8fe600');
      ctx.fillStyle = core;
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 1.3 * K;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
  if (q != null && lift >= 0.2) {
    // the stamping foot, kicked up in front of him where it can be seen
    ctx.save();
    placeUnit(ctx, dpr, u);
    ctx.translate(lift * 11 * K, -lift * 10 * K);
    ctx.translate(FOOT_X * K, 24.8 * K);
    ctx.rotate(-lift * 0.5);
    ctx.translate(-FOOT_X * K, -24.8 * K);
    drawLayer(ctx, A.footFront);
    ctx.restore();
  }
  if (u.disarmed > 0) return;
  const near = punching(false);
  if (u.atk > 0) {
    // a gold glow gathers round the fist as it is drawn back and thrown
    if (p < 0.62) {
      const gl = p < 0.5 ? Math.min(1, p / 0.3) : 1 - (p - 0.5) / 0.12;
      const gx = (baseX + reach) * K, gy = fistY * K, gr = (7 + gl * 3) * K;
      const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      grad.addColorStop(0, `rgba(255, 224, 96, ${0.75 * gl})`);
      grad.addColorStop(1, 'rgba(255, 200, 40, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    }
    // ghost fists trailing behind it while it whips out
    if (p >= 0.32 && p < 0.58) {
      for (let i = 3; i >= 1; i--) handAt(baseX + reachOf(outAt(p - i * 0.025)), fistY, 0.3 - i * 0.07);
    }
  }
  hand(near ? nearX + reach : nearX, (near ? fistY : nearY) + handsUp);
  if (u.atk > 0 && p >= 0.47 && p < 0.86) {
    // the blow lands: a gold burst, a ring that spreads, a flick of coins
    const s = (p - 0.47) / 0.39;
    const cx = (baseX + 31 + 8) * K;
    const cy = (rest - 1) * K;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = Math.max(0, 1 - s * 1.1);
    const r = (6 + s * 9) * K;
    ctx.beginPath();
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const rr = i % 2 ? r * 0.4 : r;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = '#fff3b0';
    ctx.fill();
    ctx.strokeStyle = '#f0b429';
    ctx.lineWidth = 1 * K;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, (4 + s * 17) * K, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd24a';
    ctx.lineWidth = Math.max(0.2, 1.8 - s * 1.5) * K;
    ctx.stroke();
    // five gold coins fly out and fall
    for (let i = 0; i < 5; i++) {
      const a = -1.1 + i * 0.55;
      const d = (4 + s * 16) * (0.8 + (i % 2) * 0.3);
      const px = Math.cos(a) * d * K;
      const py = (Math.sin(a) * d + s * s * 7) * K;
      ctx.beginPath();
      ctx.arc(px, py, 1.5 * K, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd24a';
      ctx.fill();
      ctx.strokeStyle = '#a8760c';
      ctx.lineWidth = 0.5 * K;
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawCavalry(ctx, dpr, sprites, u) {
  const A = sprites.cavalry;
  const wobble = u.hit > 0 ? (Math.random() - 0.5) * 2 : 0;
  placeUnit(ctx, dpr, u, wobble);
  drawLayer(ctx, A.shadow);
  const gait = u.moving ? ((u.anim * 0.8) | 0) & 3 : 4;
  if (u.moving) {
    ctx.translate(0, -Math.abs(Math.sin(u.anim * 0.8 * Math.PI * 0.5)) * 2.6);
    ctx.rotate(Math.sin(u.anim * 0.8 * Math.PI * 0.5) * 0.03);
  } else {
    ctx.translate(0, Math.sin(u.breath * 1.8) * 0.5);
  }
  drawLayer(ctx, A.horse[gait]);
  burnGlow(ctx, u, 30 * K, 14 * K);
  ctx.save();
  ctx.translate(-8 * K, -18 * K);
  ctx.scale(1.12, 1.12);
  drawLayer(ctx, A.rider);
  ctx.restore();
  // lance held out front; levels out when charging and jabs on a strike
  const p = 1 - u.atk;
  const thrust = u.atk > 0 ? Math.sin(p * Math.PI) * 20 * K : 0;
  ctx.translate(-3 * K, -14 * K);
  ctx.rotate(lerp(-0.64, -0.22, Math.max(u.charge, u.atk)));
  ctx.scale(0.7, 0.7);
  ctx.translate(thrust / 0.7, 0);
  drawLayer(ctx, A.lance);
}

// Mr Moneyman: the egg, his top hat (which he can raise) and his staff
function drawMoneyman(ctx, dpr, sprites, u) {
  const A = sprites.moneyman;
  eggBase(ctx, dpr, sprites, A, u);
  const tip = u.tip || 0;
  ctx.save();
  ctx.translate(1 * K, (-18 - tip * 13) * K);
  ctx.rotate(-0.05 - tip * 0.3);
  drawLayer(ctx, A.hat);
  ctx.restore();
  if (u.tilt || u.disarmed > 0) return;
  // his staff: tapping along as he walks, up high for a trick, driven down for the slam
  const raise = u.raise || 0;
  const step = u.moving ? Math.sin((u.anim * Math.PI) / 2) : 0;
  ctx.translate((26 - 5 * Math.max(0, raise)) * K, (9 - Math.abs(step) * 2.2 - 15 * raise) * K);
  ctx.rotate(0.1 - 0.22 * raise + step * 0.08);
  drawLayer(ctx, A.staff);
}

// The cowboy: the sniper's look with a flintlock held low at his side, raised to
// aim and kicking back when it goes off.
function drawCowboy(ctx, dpr, sprites, u) {
  const A = sprites.cowboy;
  const d = u.def;
  eggBase(ctx, dpr, sprites, A, u);
  if (u.disarmed > 0) return;
  const pose = u.pose;
  ctx.translate(lerp(14 * K, d.pivot.x, pose) - u.recoil * 2.2 * K, lerp(17 * K, d.pivot.y, pose));
  ctx.rotate(lerp(0.9, u.aim - u.recoil * 0.18, pose));
  ctx.scale(0.78, 0.78);
  drawLayer(ctx, A.pistol);
}

function drawZombie(ctx, dpr, sprites, u) {
  eggBase(ctx, dpr, sprites, sprites.zombie, u);
}

function drawSkeleton(ctx, dpr, sprites, u) {
  const A = sprites.skeleton;
  const d = u.def;
  eggBase(ctx, dpr, sprites, A, u);
  const pose = u.pose;
  const p = 1 - u.atk;
  ctx.translate(lerp(14 * K, 14 * K, pose), lerp(11 * K, 9 * K, pose));
  // chopping down from overhead
  const chop = u.atk > 0 ? -1.5 + p * 2.3 : lerp(-0.9, -0.35, pose);
  ctx.rotate(chop);
  drawLayer(ctx, A.sword);
}

// Captain Saltbeard: his cutlass at his side (it chops down when he swings), and his anchor slung over his shoulder. For the
// anchor he whirls it overhead, and lets go; for the broadside he points the cutlass at them; to call his crew he waves it
// over his head
function drawSaltbeard(ctx, dpr, sprites, u) {
  const A = sprites.saltbeard;
  const dead = !!u.tilt;
  const clock = performance.now() / 1000 + (u.id || 0) * 0.31;
  eggBase(ctx, dpr, sprites, A, u);
  if (dead) return;
  const cast = saltPose(u);
  const pose = u.pose;
  const flying = cast && cast.type === 'anchor' && cast.fired;
  // the anchor
  ctx.save();
  if (cast && cast.type === 'anchor' && !cast.fired) {
    ctx.translate((9 + 3 * cast.w) * K, (-12 - 4 * cast.w) * K);
    ctx.rotate(clock * 15);
    ctx.scale(1.05, 1.05);
  } else {
    ctx.translate(-17 * K, 9 * K);
    ctx.rotate(0.55);
    ctx.scale(0.8, 0.8);
  }
  if (!flying) drawLayer(ctx, A.anchor);
  ctx.restore();
  // the cutlass
  ctx.save();
  let ang;
  let x = lerp(13 * K, 15 * K, pose);
  let y = lerp(11 * K, 8 * K, pose);
  if (cast && cast.type === 'cannon') {
    ang = 1.0 + 0.08 * Math.sin(clock * 20);
    x = 15 * K;
    y = 5 * K;
  } else if (cast && cast.type === 'crew') {
    ang = -0.15 + 0.28 * Math.sin(clock * 13);
    x = 14 * K;
    y = 0;
  } else if (u.atk > 0) {
    const p = 1 - u.atk;
    const e = p * p * (3 - 2 * p);
    ang = -1.1 + 3.2 * e;
  } else ang = lerp(0.3, 0.5, pose);
  ctx.translate(x, y);
  ctx.rotate(ang);
  drawLayer(ctx, A.cutlass);
  ctx.restore();
}

// A deckhand: a small cutlass, chopped down as he swings
function drawDeckhand(ctx, dpr, sprites, u) {
  const A = sprites.deckhand;
  eggBase(ctx, dpr, sprites, A, u);
  const pose = u.pose;
  ctx.translate(14 * K, lerp(11 * K, 9 * K, pose));
  const p = 1 - u.atk;
  ctx.rotate(u.atk > 0 ? -1.1 + 3.0 * p * p * (3 - 2 * p) : lerp(0.3, 0.5, pose));
  drawLayer(ctx, A.sword);
}

function drawStaffUnit(ctx, dpr, sprites, u, id) {
  const A = sprites[id];
  eggBase(ctx, dpr, sprites, A, u);
  const cd = u.def.castTime;
  const cp = u.castT > 0 ? 1 - u.castT / cd : 0;
  ctx.translate(lerp(23 * K, 25 * K, u.pose), 0);
  ctx.rotate(u.castT > 0 ? Math.sin(cp * Math.PI) * 0.62 : 0);
  drawLayer(ctx, u.castT > 0 ? A.staffGlow : A.staff);
}

// His cape: midnight blue like his hat, lined in purple, with a gold hem and two little stars. `sweep` carries its tail
// out behind him and `wave` ripples the hem. Drawn behind his body, in art units.
const WIZARD_CAPE = { cloth: '#2c3573', lining: '#6c3f8f', hem: '#f1bd36', spot: '#f4c23c', stars: true };
const WITCH_CAPE = { cloth: '#2b2438', lining: '#8a44b4', hem: '#a456cc', spot: null, stars: false };
const MAGNET_CAPE = { cloth: '#7d2342', lining: '#4b2f6e', hem: '#e0453c', spot: null, stars: false };

function drawWizardCape(g, sweep, wave, cape = WIZARD_CAPE) {
  g.save();
  g.scale(K, K);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const tx = -33 - sweep * 9;
  const ty = 23 - sweep * 8 + wave * 2.4;
  const hem = () => {
    g.moveTo(tx, ty);
    g.quadraticCurveTo(tx + 6, ty - 1.5 + wave * 1.6, -22 - sweep * 4, 24.5 - sweep * 2 - wave * 1.2);
    g.quadraticCurveTo(-15, 21 + wave * 1.4, -6, 23.5);
  };
  g.beginPath();
  hem();
  g.quadraticCurveTo(8, 10, 8, -6);
  g.lineTo(-13, -9);
  g.bezierCurveTo(-24 - sweep * 3, -2, -25 - sweep * 6 + wave * 2, 13, tx, ty);
  g.closePath();
  g.fillStyle = cape.cloth;
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.stroke();
  // a fold showing the lining at its tail
  g.beginPath();
  g.moveTo(tx, ty);
  g.quadraticCurveTo(-27 - sweep * 6, 13 - sweep * 4 + wave * 1.5, -20, 7);
  g.quadraticCurveTo(-23 - sweep * 3, 18, -22 - sweep * 4, 24.5 - sweep * 2 - wave * 1.2);
  g.quadraticCurveTo(tx + 6, ty - 1.5 + wave * 1.6, tx, ty);
  g.fillStyle = cape.lining;
  g.fill();
  // the hem
  for (const [col, wide] of [[OUT, 4.4], [cape.hem, 2.4]]) {
    g.strokeStyle = col;
    g.lineWidth = wide;
    g.beginPath();
    hem();
    g.stroke();
  }
  if (!cape.spot) {
    g.restore();
    return;
  }
  g.fillStyle = cape.spot;
  for (const [x, y, r] of [[-23.5 - sweep * 2, 3 + wave, 2.7], [-17 - sweep * 2, 17.5 - sweep * 2, 1.9]]) {
    g.beginPath();
    if (!cape.stars) {
      g.arc(x, y, r * 0.78, 0, TAU);
      g.fill();
      continue;
    }
    for (let i = 0; i < 8; i++) {
      const an = (i / 8) * TAU - Math.PI / 2;
      const rr = i % 2 ? r * 0.36 : r;
      if (i) g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr);
      else g.moveTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr);
    }
    g.closePath();
    g.fill();
  }
  g.restore();
}

// a ring of runes that turns on the ground under him while he casts, in the spell's colour
function drawRuneRing(ctx, rgb, power, turn) {
  const a = Math.min(1, power * 2.2);
  const r = (24 + 8 * Math.min(1, power * 1.5)) * K;
  ctx.save();
  ctx.translate(0, FEET + 1);
  ctx.scale(1, 0.36);
  botGlow(ctx, 0, 0, r * 1.25, rgb, 0.3 * a);
  ctx.strokeStyle = `rgba(${rgb}, ${0.95 * a})`;
  ctx.lineWidth = 1.2;
  for (const k of [1, 0.72]) {
    ctx.beginPath();
    ctx.arc(0, 0, r * k, 0, TAU);
    ctx.stroke();
  }
  ctx.lineWidth = 0.8;
  // two triangles make the star inside it
  for (const off of [0, Math.PI / 3]) {
    ctx.beginPath();
    for (let i = 0; i <= 3; i++) {
      const an = turn + off + (i / 3) * TAU;
      if (i) ctx.lineTo(Math.cos(an) * r * 0.72, Math.sin(an) * r * 0.72);
      else ctx.moveTo(Math.cos(an) * r * 0.72, Math.sin(an) * r * 0.72);
    }
    ctx.stroke();
  }
  // the runes between the two circles
  for (let i = 0; i < 10; i++) {
    const an = -turn * 0.8 + (i / 10) * TAU;
    ctx.save();
    ctx.rotate(an);
    ctx.translate(r * 0.86, 0);
    ctx.beginPath();
    if (i % 2) {
      ctx.moveTo(-1.4, -1.2);
      ctx.lineTo(1.4, 0);
      ctx.lineTo(-1.4, 1.2);
    } else {
      ctx.moveTo(-1.5, 0);
      ctx.lineTo(1.5, 0);
      ctx.moveTo(0, -1.3);
      ctx.lineTo(0, 1.3);
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

// three sparks circling the orb of his staff; `front` picks the half of their ring that passes in front of it
function drawOrbMotes(ctx, y, rgb, clock, power, front) {
  for (let i = 0; i < 3; i++) {
    const an = clock * (2.4 + power * 5) + (i / 3) * TAU;
    if ((Math.sin(an) > 0) !== front) continue;
    const x = Math.cos(an) * (12 + 3 * power) * K;
    const my = y + (Math.sin(an) * 4.6 + Math.cos(an) * 3) * K;
    const r = (front ? 2.1 : 1.6) * K;
    botGlow(ctx, x, my, r * 3.2, rgb, 0.75);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = `rgb(${rgb})`;
    ctx.lineWidth = 0.9 * K;
    ctx.beginPath();
    ctx.arc(x, my, r, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
}

// The wizard: as he casts, runes turn under his feet, his staff tips forward and a six-pointed light swells round the
// orb, pink for the bursting bolt, pale blue for lightning; as the spell leaves, the staff swings back and the light
// flashes. His cape ripples behind him and three sparks circle the orb.
function drawWizard(ctx, dpr, sprites, u) {
  const A = sprites.mage;
  const dead = !!u.tilt;
  const casting = u.castT > 0 && u.castFire;
  const p = casting ? 1 - u.castT / u.def.castTime : 0;
  const flash = (u.castFlash || 0) / 0.24;
  const clock = performance.now() / 1000 + (u.id || 0);
  const pink = casting && u.spell === 'burst';
  const rgb = pink ? '255, 100, 232' : '140, 235, 255';
  const power = casting ? p : flash;
  const inTower = u.perch && u.perch.state !== 'walk';
  if (!dead && !inTower && power > 0.02) {
    placeUnit(ctx, dpr, u);
    drawRuneRing(ctx, rgb, power, clock * 1.8);
  }
  const moving = u.moving && !dead;
  eggBase(ctx, dpr, sprites, A, u, () => {
    const sweep = moving ? 0.75 + Math.sin(u.anim * Math.PI) * 0.12 : dead ? 0 : Math.max(0.12 + Math.sin(clock * 1.9) * 0.12, power);
    drawWizardCape(ctx, sweep, dead ? 0 : Math.sin(clock * (moving || power > 0.02 ? 11 : 2.7)));
  });
  const tilt = 0.12 + (casting ? 0.31 * (1 - (1 - p) ** 2) : flash > 0.6 ? 0.16 * ((flash - 0.6) / 0.4) : 0);
  ctx.translate(14 * K, 29 * K);
  ctx.rotate(tilt);
  const oy = -WIZ_STAFF * K;
  if (!dead) drawOrbMotes(ctx, oy, rgb, clock, power, false);
  if (power > 0.02) {
    botGlow(ctx, 0, oy, (11 + 9 * power) * K, rgb, 0.75);
    const r = (8 + 8 * power) * K;
    ctx.fillStyle = `rgba(${rgb}, ${0.55 * Math.min(1, power * 1.6)})`;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const an = (i / 12) * TAU + clock * 1.5;
      const rr = i % 2 ? r * 0.62 : r * 1.2;
      if (i) ctx.lineTo(Math.cos(an) * rr, oy + Math.sin(an) * rr);
      else ctx.moveTo(Math.cos(an) * rr, oy + Math.sin(an) * rr);
    }
    ctx.closePath();
    ctx.fill();
  } else botGlow(ctx, 0, oy, 10 * K, rgb, 0.4 + 0.1 * Math.sin(clock * 2.5));
  drawLayer(ctx, pink ? A.staffPink : A.staff);
  if (!dead) drawOrbMotes(ctx, oy, rgb, clock, power, true);
}

// Putting up her shield: she puts the ring to her lips and blows, watches the bubble swell up over her head, raises the
// wand to it and whips it down, and it drops over her; then she stands inside holding the wand aloft
function drawShielding(ctx, dpr, sprites, u) {
  const A = sprites.bubblewitch;
  const h = u.soapShield;
  const t = h.age;
  const ease = (v) => v * v * (3 - 2 * v);
  const mix = (a, b, q) => ({ x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q, tilt: a.tilt + (b.tilt - a.tilt) * q });
  // where the foot of the wand is (art px) and how it leans
  const idle = { x: 15, y: 29, tilt: 0.13 };
  const blow = { x: 45, y: 30, tilt: -0.95 };
  const raised = { x: 19, y: 4, tilt: -0.12 };
  const flicked = { x: 20, y: 33, tilt: 1.15 };
  const held = { x: 15, y: 21, tilt: 0.12 + Math.sin(t * 3.2) * 0.08 };
  let pose;
  if (t < BLOWN) pose = mix(idle, blow, ease(clamp01(t / 0.13)));
  else if (t < DROPS) pose = mix(blow, raised, ease((t - BLOWN) / (DROPS - BLOWN)));
  else if (t < LANDS) pose = mix(raised, flicked, ((t - DROPS) / (LANDS - DROPS)) ** 2);
  else pose = mix(flicked, held, ease(clamp01((t - LANDS) / 0.3)));
  const ground = u.y;
  // up on her toes as she raises it, and a little duck as the bubble lands on her
  if (t > BLOWN && t < LANDS) u.y = ground - 3.2 * Math.sin((Math.PI * (t - BLOWN)) / (LANDS - BLOWN));
  else if (t >= LANDS && t < LANDS + 0.2) u.y = ground + 1.8 * Math.sin((Math.PI * (t - LANDS)) / 0.2);
  const look = t < BLOWN ? { ...A, torso: A.torsoBlow, torsoSide: [A.torsoBlow, A.torsoBlow, A.torsoBlow] } : A;
  eggBase(ctx, dpr, sprites, look, u, () => {
    const sweep = t < BLOWN ? 0.15 : t < LANDS + 0.2 ? 1 : 0.35 + Math.sin(t * 3.2) * 0.14;
    drawWizardCape(ctx, sweep, Math.sin(t * (t < LANDS + 0.2 ? 15 : 3)), WITCH_CAPE);
  });
  ctx.translate(pose.x * K, pose.y * K);
  ctx.rotate(pose.tilt);
  drawLayer(ctx, A.wand);
  u.y = ground;
}

// Flicking her pinball: how the wand lies part of the way through (`q`, 0 to 1). It is held by its middle here (x, y in art
// px, `tilt` from upright): a whole twirl overhead while the bubble forms, drawn back, then snapped forward
function pinPose(q) {
  const ease = (t) => t * t * (3 - 2 * t);
  if (q < 0.6) {
    const s = ease(q / 0.6);
    const up = ease(clamp01(q / 0.22));
    return { x: 18 + 2 * up, y: 6 - 15 * up, tilt: 0.13 - s * TAU };
  }
  if (q < 0.82) {
    const s = ease((q - 0.6) / 0.22);
    return { x: 20 - 9 * s, y: -9 - 5 * s, tilt: 0.13 - 1.15 * s };
  }
  const s = ((q - 0.82) / 0.18) ** 2;
  return { x: 11 + 13 * s, y: -14 + 12 * s, tilt: -1.02 + 2.52 * s };
}

// The Bubble Witch: as she blows, her wand tips forward, she purses her lips and a bubble swells out of its ring (a far
// bigger one for her big bubble); the wand flicks as it leaves. Waiting, little bubbles drift up off it.
function drawBubbleWitch(ctx, dpr, sprites, u) {
  if (u.soapShield && !u.tilt) return drawShielding(ctx, dpr, sprites, u);
  const A = sprites.bubblewitch;
  const dead = !!u.tilt;
  const casting = !dead && u.castT > 0 && !!u.castFire;
  const big = u.spell === 'big';
  const pin = u.spell === 'pin';
  const p = casting ? 1 - u.castT / (big ? u.def.big.castTime : pin ? u.def.pin.castTime : u.def.castTime) : 0;
  const flash = (u.castFlash || 0) / 0.24;
  // (after the flick: from 1 down to 0 as she follows through)
  const after = pin && !casting && !dead ? clamp01((u.castFlash || 0) / 0.36) : 0;
  const flicking = pin && (casting || after > 0);
  const clock = performance.now() / 1000 + (u.id || 0) * 0.61;
  const moving = u.moving && !dead;
  const look = casting ? { ...A, torso: A.torsoBlow, torsoSide: [A.torsoBlow, A.torsoBlow, A.torsoBlow] } : A;
  // up on her toes as she winds it up, and a little hop as it goes
  const ground = u.y;
  if (pin && casting) u.y = ground - (p < 0.6 ? 3.5 * clamp01(p / 0.3) : p < 0.82 ? 3.5 + 2 * clamp01((p - 0.6) / 0.22) : 5.5 * (1 - clamp01((p - 0.82) / 0.18)));
  else if (after > 0) u.y = ground - Math.sin(after * Math.PI) * 4;
  eggBase(ctx, dpr, sprites, look, u, () => {
    const sweep = flicking ? 0.2 + 0.9 * (casting ? p : after) : moving ? 0.75 + Math.sin(u.anim * Math.PI) * 0.12 : dead ? 0 : 0.12 + Math.sin(clock * 1.9) * 0.12;
    drawWizardCape(ctx, sweep, dead ? 0 : Math.sin(clock * (flicking ? 15 : moving ? 11 : 2.7)), WITCH_CAPE);
  });
  u.y = ground;
  const top = -WITCH_WAND * K;
  if (flicking) {
    const half = WITCH_WAND / 2;
    let pose;
    if (casting) pose = pinPose(p);
    else {
      const s = after * after * (3 - 2 * after);
      pose = { x: 18 + 6 * s, y: 6 - 8 * s, tilt: 0.13 + 1.37 * s };
    }
    // a ribbon of soapy light follows the ring round
    if (casting) {
      const ring = (q) => {
        const w = pinPose(q);
        return [(w.x + Math.sin(w.tilt) * half) * K, (w.y - Math.cos(w.tilt) * half) * K];
      };
      ctx.lineCap = 'round';
      for (const [colour, wide] of [['#5b86d8', 3.4], ['#a9d6ff', 2.2], ['#ffffff', 0.8]]) {
        ctx.strokeStyle = colour;
        for (let i = 0; i < 14; i++) {
          ctx.lineWidth = wide * ((i + 1) / 14);
          ctx.beginPath();
          ctx.moveTo(...ring(Math.max(0, p - (14 - i) * 0.014)));
          ctx.lineTo(...ring(Math.max(0, p - (13 - i) * 0.014)));
          ctx.stroke();
        }
      }
    }
    ctx.translate(pose.x * K, pose.y * K);
    ctx.rotate(pose.tilt);
    ctx.translate(0, half * K);
    drawLayer(ctx, A.wand);
    if (casting) {
      // little bubbles whirl in out of the air to the one swelling on the ring
      const gather = clamp01((1 - p) / 0.3);
      for (let i = 0; i < 7; i++) {
        const q = (p * 1.7 + i / 7) % 1;
        const a = (i / 7) * TAU + p * 7;
        const far = 4 + 13 * (1 - q);
        drawSoap(ctx, Math.cos(a) * far, top + Math.sin(a) * far, 0.9 + 1.2 * q, 0, Math.min(1, q * 4, (1 - q) * 4) * gather, 0.4);
      }
      const r = 2 + 6 * p;
      drawPinSoap(ctx, r * 0.45, top, r, Math.sin(clock * 21) * 0.06 * (1 - p * 0.6));
    }
    return;
  }
  const k = casting ? Math.min(1, p * 2.4) : Math.min(1, flash * 1.4);
  const tilt = 0.13 + 0.42 * k * (2 - k) + (casting ? 0 : Math.sin(flash * Math.PI) * 0.22);
  ctx.translate(15 * K, 29 * K);
  ctx.rotate(tilt);
  drawLayer(ctx, A.wand);
  if (dead) return;
  if (casting) {
    const r = (big ? 2 + 13 * p : 1.4 + 4.6 * p);
    drawSoap(ctx, r * 0.45, top, r, Math.sin(clock * 21) * 0.06 * (1 - p * 0.6), 1, 0.55);
  } else if (flash <= 0) {
    // three little ones that rise off the ring one after another, swelling, and fade away
    for (let i = 0; i < 3; i++) {
      const q = (clock * 0.42 + i / 3) % 1;
      const x = (Math.sin(q * 5 + i * 2.1) * 3.2 + q * 3) * 1;
      drawSoap(ctx, x, top - 1 - q * 9, 0.8 + (i % 2 ? 1 : 1.5) * q, 0, Math.min(1, q * 6) * (1 - q * q), 0.35);
    }
  }
}

const MAGICIAN_CAPE = { cloth: '#14293f', lining: '#e23d1c', hem: '#ff8a1c', spot: null, stars: false };

// What the player sees of him while nobody else can: a faint likeness of him as he is this very moment, and a dotted
// line crawling round the whole of it, cape, feather, wand and all. He is drawn into a little picture of his own first,
// and the line is traced round whatever is solid in it (his soft shadow is not). Tracing is the slow part, so each one's
// picture is made afresh only so often and carried along with him in between.
const GHOST = { half: 28, up: 34, down: 18, scale: 3, every: 60 };
const ghostPads = new WeakMap();

function magicianPad(u) {
  const had = ghostPads.get(u);
  if (had) return had;
  const canvas = document.createElement('canvas');
  canvas.width = GHOST.half * 2 * GHOST.scale;
  canvas.height = (GHOST.up + GHOST.down) * GHOST.scale;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  const pad = { canvas, g, ox: 0, oy: 0, loops: null, at: 0, facing: 0, dx: 0, dy: 0 };
  // (all that draws him places itself on the field with setTransform, so the picture's corner is taken off there)
  const place = g.setTransform.bind(g);
  pad.place = place;
  g.setTransform = (a, b, c, d, e, f) => place(a, b, c, d, e - pad.ox, f - pad.oy);
  ghostPads.set(u, pad);
  return pad;
}

// the edges of the solid part of a picture, as loops of points (marching squares)
function traceEdges(data, w, h) {
  const solid = (x, y) => (x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 150 ? 1 : 0);
  const span = 2 * w + 8; // (points are kept in half pixels, one number apiece)
  const key = (x2, y2) => (y2 + 2) * span + x2 + 2;
  const links = new Map();
  const join = (a, b) => {
    (links.get(a) || links.set(a, []).get(a)).push(b);
    (links.get(b) || links.set(b, []).get(b)).push(a);
  };
  for (let y = -1; y < h; y++) {
    for (let x = -1; x < w; x++) {
      const c = solid(x, y) | (solid(x + 1, y) << 1) | (solid(x + 1, y + 1) << 2) | (solid(x, y + 1) << 3);
      if (c === 0 || c === 15) continue;
      const top = key(2 * x + 1, 2 * y);
      const right = key(2 * x + 2, 2 * y + 1);
      const bottom = key(2 * x + 1, 2 * y + 2);
      const left = key(2 * x, 2 * y + 1);
      if (c === 1 || c === 14) join(left, top);
      else if (c === 2 || c === 13) join(top, right);
      else if (c === 4 || c === 11) join(right, bottom);
      else if (c === 8 || c === 7) join(bottom, left);
      else if (c === 3 || c === 12) join(left, right);
      else if (c === 6 || c === 9) join(top, bottom);
      else if (c === 5) {
        join(left, top);
        join(right, bottom);
      } else {
        join(top, right);
        join(bottom, left);
      }
    }
  }
  const loops = [];
  const done = new Set();
  for (const start of links.keys()) {
    if (done.has(start)) continue;
    const loop = [];
    for (let at = start; at !== undefined; at = links.get(at).find((n) => !done.has(n))) {
      done.add(at);
      loop.push([((at % span) - 2) / 2 + 0.5, (Math.floor(at / span) - 2) / 2 + 0.5]);
    }
    // (every few points will do, and runs smoother; little chinks in him are left be)
    if (loop.length > 40) loops.push(loop.filter((p, i) => i % 4 === 0));
  }
  return loops;
}

function drawUnseenMagician(ctx, dpr, sprites, u) {
  const pad = magicianPad(u);
  const s = GHOST.scale;
  const { canvas, g } = pad;
  const now = performance.now();
  if (!pad.loops || now - pad.at >= GHOST.every || pad.facing !== u.facing) {
    pad.place(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    pad.ox = Math.round((u.x - GHOST.half) * s);
    pad.oy = Math.round((u.y - GHOST.up) * s);
    drawMagicianSeen(g, s, sprites, u);
    pad.loops = traceEdges(g.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
    pad.dx = pad.ox / s - u.x; // (where the picture's corner lies from him)
    pad.dy = pad.oy / s - u.y;
    pad.at = now;
    pad.facing = u.facing;
  }
  const left = u.x + pad.dx;
  const top = u.y + pad.dy;
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // the likeness, very faint
  ctx.globalAlpha *= 0.26;
  ctx.drawImage(canvas, left, top, canvas.width / s, canvas.height / s);
  ctx.globalAlpha /= 0.26;
  // and the dots round it
  ctx.strokeStyle = 'rgba(28, 26, 34, 0.85)';
  ctx.lineWidth = 1.8 * K;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash([2.4, 2]);
  ctx.lineDashOffset = -((performance.now() / 1000) * 8) % 4.4;
  ctx.beginPath();
  for (const loop of pad.loops) {
    loop.forEach(([x, y], i) => (i ? ctx.lineTo(left + x / s, top + y / s) : ctx.moveTo(left + x / s, top + y / s)));
    ctx.closePath();
  }
  ctx.stroke();
  ctx.restore();
}

// A double going: it spins like a tossed coin, thinner and thinner, up and into nothing; then a hand of playing cards bursts
// out of the spot and flutters to the ground
function drawCard(ctx, x, y, turn, flip, i) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(flip, 1);
  ctx.beginPath();
  ctx.rect(-3.5, -5, 7, 10);
  ctx.fillStyle = flip > 0 ? '#ffffff' : '#7b4bc4';
  ctx.fill();
  ctx.strokeStyle = '#2a1840';
  ctx.lineWidth = 1.5 * K;
  ctx.stroke();
  if (flip > 0) {
    ctx.beginPath();
    ctx.moveTo(0, -2.8);
    ctx.lineTo(2.1, 0);
    ctx.lineTo(0, 2.8);
    ctx.lineTo(-2.1, 0);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? '#1f1c24' : '#d8323c';
    ctx.fill();
  }
  ctx.restore();
}

function drawMagicianPops(ctx, dpr, sprites, world) {
  if (!world.mgPops || !world.mgPops.length) return;
  for (const p of world.mgPops) {
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (p.age < POP_TWIRL) {
      const q = p.age / POP_TWIRL;
      if (!p.still) {
        // his picture, taken once, as he was
        const k = p.who;
        p.still = { ...k, x: p.x, y: p.y, dead: false, buried: false, unseen: 0, moving: false, castT: 0, castFlash: 0, hit: 0, flash: 0, tilt: 0, flourish: 0 };
        const pad = magicianPad(p.still);
        pad.ox = Math.round((p.x - GHOST.half) * GHOST.scale);
        pad.oy = Math.round((p.y - GHOST.up) * GHOST.scale);
        drawMagicianSeen(pad.g, GHOST.scale, sprites, p.still);
      }
      const pad = magicianPad(p.still);
      const s = GHOST.scale;
      ctx.save();
      ctx.translate(p.x, p.y - 6 - 16 * q * q);
      ctx.scale(Math.cos(q * q * Math.PI * 5) * (1 - q * q), (1 + 0.35 * q) * (1 - q * q * q));
      ctx.drawImage(pad.canvas, pad.ox / s - p.x, pad.oy / s - (p.y - 6), pad.canvas.width / s, pad.canvas.height / s);
      ctx.restore();
    } else {
      const t = p.age - POP_TWIRL;
      const q = t / (p.life - POP_TWIRL);
      const out = 1 - (1 - q) * (1 - q);
      ctx.globalAlpha = q > 0.65 ? (1 - q) / 0.35 : 1;
      for (let i = 0; i < 6; i++) {
        const a = p.turn + (i / 6) * TAU;
        const x = p.x + Math.cos(a) * 24 * out;
        const y = p.y - 9 + Math.sin(a) * 11 * out - Math.sin(q * Math.PI) * 9 + 17 * q * q;
        drawCard(ctx, x, y, a + t * (i % 2 ? 7 : -7), Math.cos(t * 13 + i * 1.3), i);
      }
    }
    ctx.restore();
  }
}

// How he vanishes: like a man slipping through time who has got the hang of it. A breath in, then he is pulled out into
// one long sleek shape, which comes apart into two of him that spring back like jelly. A single gold thread joins them
// for a moment. Nothing else

// his picture as he stood, taken once
function warpPad(sprites, u) {
  if (!u.warp) {
    u.warp = { ...u, warp: null, split: 0, pose: 1, moving: false, castT: 0, castFire: false, castFlash: 0, flourish: 0, hit: 0, flash: 0, tilt: 0, buried: false, unseen: 0 };
    const pad = magicianPad(u.warp);
    pad.ox = Math.round((u.x - GHOST.half) * GHOST.scale);
    pad.oy = Math.round((u.y - GHOST.up) * GHOST.scale);
    drawMagicianSeen(pad.g, GHOST.scale, sprites, u.warp);
  }
  return magicianPad(u.warp);
}

// `pull` 0 is him whole and 1 drawn right out; below 0 he is squeezed narrow and tall. His middle goes furthest, so that
// he comes to a point at each side
function drawPulled(ctx, pad, x, y, pull, alpha) {
  if (alpha <= 0.01) return;
  const src = pad.canvas;
  const s = GHOST.scale;
  const mid = -4; // his middle, from where he stands
  const tall = 1 - 0.55 * pull;
  const before = ctx.globalAlpha;
  ctx.globalAlpha = before * alpha;
  for (let sy = 0; sy < src.height; sy += 2) {
    const from = sy / s - GHOST.up - mid; // how far this strip is from his middle
    const wide = Math.max(0.55, 1 + pull * (0.35 + 2.8 * Math.exp(-((from / 7) ** 2))));
    const w = (src.width / s) * wide;
    ctx.drawImage(src, 0, sy, src.width, 2, x - w / 2, y + mid + from * tall, w, (2 / s) * tall + 0.15);
  }
  ctx.globalAlpha = before;
}

// the gold thread: sharp at both ends
function drawThread(ctx, x1, x2, y, thick) {
  if (thick <= 0.05) return;
  const mid = (x1 + x2) / 2;
  for (const [colour, k] of [['#ffb52e', 1], ['#fff6cf', 0.45]]) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.quadraticCurveTo(mid, y - thick * k * 2, x2, y);
    ctx.quadraticCurveTo(mid, y + thick * k * 2, x1, y);
    ctx.fill();
  }
}

const smooth = (t) => t * t * (3 - 2 * t);

function drawPulledApart(ctx, dpr, sprites, u) {
  const pad = warpPad(sprites, u);
  const p = clamp01(1 - u.castT / u.def.hide.wave);
  // a breath in, then out he goes, quicker and quicker
  const out = clamp01((p - 0.35) / 0.65);
  const pull = p < 0.35 ? -0.22 * Math.sin((p / 0.35) * Math.PI) : out * out;
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawPulled(ctx, pad, u.x, u.y, pull, 1);
  const reach = 12 + 46 * out * out;
  drawThread(ctx, u.x - reach, u.x + reach, u.y - 4, 1.5 * out);
  ctx.restore();
}

// drawn by the double he leaves: it swings out one way and settles back on the spot, while the real one peels off the
// other and fades from sight
function drawSplitting(ctx, dpr, sprites, u) {
  const pad = warpPad(sprites, u);
  const t = clamp01(1 - u.split / SPLIT);
  const side = u.splitTo || 1;
  const stay = -side * 16 * Math.sin(Math.PI * t);
  const go = side * 36 * (1 - (1 - t) ** 3);
  const pull = Math.exp(-4.5 * t) * Math.cos(11 * t); // (springing back, and a wobble past)
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const part = smooth(clamp01(t / 0.45));
  drawThread(ctx, u.x + stay - 58 * (1 - part), u.x + go + 58 * (1 - part), u.y - 4, 1.5 * (1 - part));
  drawPulled(ctx, pad, u.x + go, u.y, pull, 1 - t);
  drawPulled(ctx, pad, u.x + stay, u.y, pull, 1);
  ctx.restore();
}

// The Magician and his doubles. For the trick he whirls his cape out and raises the wand; to strike he draws the wand
// back over his head and brings it down in front of him
function drawMagician(ctx, dpr, sprites, u) {
  if (u.split > 0 && !u.tilt) drawSplitting(ctx, dpr, sprites, u);
  else if (u.castFire && u.spell === 'vanish' && u.castT > 0 && !u.tilt) drawPulledApart(ctx, dpr, sprites, u);
  else if (u.unseen > 0 && !u.tilt) drawUnseenMagician(ctx, dpr, sprites, u);
  else drawMagicianSeen(ctx, dpr, sprites, u);
}

function drawMagicianSeen(ctx, dpr, sprites, u) {
  const A = sprites.magician;
  const dead = !!u.tilt;
  const casting = !dead && u.castT > 0 && !!u.castFire;
  const trick = casting && u.spell === 'trick';
  const swing = casting && u.spell === 'wand';
  const len = trick ? u.def.trick.castTime : u.def.castTime || 0.35;
  const p = casting ? clamp01(1 - u.castT / len) : 0;
  const flash = dead ? 0 : (u.castFlash || 0) / 0.24;
  const clock = performance.now() / 1000 + (u.sway === undefined ? (u.id || 0) * 0.53 : u.sway);
  const moving = u.moving && !dead;
  const flourish = dead || swing ? 0 : (u.flourish || 0) / FLOURISH;
  const lifting = trick ? clamp01(p / 0.35) : clamp01(flourish * 1.8);
  const raise = lifting * lifting * (3 - 2 * lifting); // (how far up the wand is, for a casting)
  // (he springs up as the wand goes back and is down again as it lands)
  const ground = u.y;
  if (swing) u.y = ground - Math.sin(p * Math.PI) * 7;
  else if (raise > 0) u.y = ground - raise * 3; // (up on his toes)
  eggBase(ctx, dpr, sprites, A, u, () => {
    const sweep = trick ? 0.3 + 0.9 * p : moving ? 0.75 + Math.sin(u.anim * Math.PI) * 0.12 : dead ? 0 : 0.12 + Math.sin(clock * 1.9) * 0.12;
    drawWizardCape(ctx, sweep, dead ? 0 : Math.sin(clock * (trick ? 15 : moving ? 11 : 2.7)), MAGICIAN_CAPE);
  });
  const back = swing ? p * p * (3 - 2 * p) : 0;
  let x = 19 - 1 * back + (swing ? 0 : flash * 6);
  let y = 10 - 8 * back + (swing ? 0 : flash * 3);
  let lean = swing ? 0.35 - 0.75 * back : 0.35 + flash * 1.35;
  // to cast, up goes the wand over his head, where he draws a little ring with it and a star kindles on its tip
  const ring = trick ? clamp01((p - 0.35) / 0.65) * TAU : 0;
  if (raise > 0) {
    x += (20 - x) * raise + Math.sin(ring) * 5;
    y += (-13 - y) * raise + (1 - Math.cos(ring)) * 3;
    lean += (0.05 - lean) * raise + Math.sin(ring) * 0.45;
  }
  ctx.translate(x * K, y * K);
  ctx.rotate(lean);
  drawLayer(ctx, A.wand);
  const glint = swing ? 0 : trick ? clamp01((p - 0.25) / 0.75) : flourish;
  if (glint > 0.05) {
    const r = 4.6 * glint;
    const turn = trick ? p * 3 : 3 + (1 - flourish) * 2.5;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = turn + (i / 8) * TAU;
      const at = i % 2 ? r * 0.3 : r;
      if (i) ctx.lineTo(Math.cos(a) * at, -31 * K + Math.sin(a) * at);
      else ctx.moveTo(Math.cos(a) * at, -31 * K + Math.sin(a) * at);
    }
    ctx.closePath();
    ctx.fillStyle = '#ffe45c';
    ctx.fill();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#a86b00';
    ctx.lineWidth = 1.5 * K;
    ctx.stroke();
  }
  u.y = ground;
}

// ---------------------------------------------------------------- the Genie
const LAMP_FOOT = [-1, 28]; // where the foot of his lamp stands, in art px

// his lamp by itself, standing where he will come out of it. Every few seconds it gives a little rattle and a wisp of
// smoke curls from the spout: someone is in there
export function drawLamp(ctx, A, clock, shake) {
  const beat = (clock % 3.4) / 3.4;
  const rattle = beat < 0.16 ? Math.sin((beat / 0.16) * Math.PI * 4) * Math.sin((beat / 0.16) * Math.PI) : 0;
  ctx.fillStyle = 'rgba(40, 42, 54, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, FEET + 1, 18 * K, 4.4 * K, 0, 0, TAU);
  ctx.fill();
  ctx.save();
  ctx.translate(LAMP_FOOT[0] * K, LAMP_FOOT[1] * K);
  ctx.rotate(rattle * 0.14 + shake);
  ctx.scale(1.15, 1.15);
  drawLayer(ctx, A.lamp);
  ctx.restore();
  const wisp = (clock % 1.7) / 1.7;
  for (let i = 0; i < 3; i++) {
    const q = wisp - i * 0.14;
    if (q <= 0 || q >= 0.8) continue;
    ctx.fillStyle = `rgba(244, 170, 208, ${0.7 * Math.sin((q / 0.8) * Math.PI)})`;
    ctx.beginPath();
    ctx.arc((LAMP_FOOT[0] + GENIE_SPOUT[0] * 1.15 + 3 + Math.sin(q * 7) * 3.5) * K, (LAMP_FOOT[1] + GENIE_SPOUT[1] * 1.15 - q * 22) * K, (1.4 + q * 3.2) * K, 0, TAU);
    ctx.fill();
  }
}

function genieHand(ctx, A, x, y, turn) {
  ctx.save();
  ctx.translate(x * K, y * K);
  ctx.rotate(turn);
  drawLayer(ctx, A.hand);
  ctx.restore();
}

// He stands and walks like the rest of the eggs; his hands only show when he is working. For the tornado he brings them
// round in circles in front of him while a little twister grows between them, then thrusts them out; for quicksand he
// raises them and brings them down; while the sand ring is up it whirls about him
function drawGenie(ctx, dpr, sprites, u) {
  const A = sprites.genie;
  const dead = !!u.tilt;
  const clock = performance.now() / 1000 + (u.id || 0) * 0.47;
  if (u.lamped && !dead) {
    placeUnit(ctx, dpr, u);
    drawLamp(ctx, A, clock, 0);
    return;
  }
  const casting = !dead && u.castT > 0 && !!u.castFire;
  const sand = u.spell === 'sand';
  const len = casting ? (sand ? u.def.quicksand.castTime : u.def.castTime) : 1;
  const p = casting ? clamp01(1 - u.castT / len) : 0;
  const flash = dead ? 0 : (u.castFlash || 0) / 0.3;
  // on his way out of the lamp: up, growing from a wisp to himself, and turning over once; then a squash as he lands
  const out = !dead && u.popT != null ? clamp01(u.popT / u.def.lamp.leap) : null;
  const landed = !dead && u.landT > 0 ? u.landT / 0.22 : 0;
  const was = { y: u.y, squash: u.squash, roll: u.roll };
  if (out !== null) {
    u.y -= Math.sin(out * Math.PI) * 30 + (1 - out) * 4;
    u.squash = 0.25 + 0.75 * Math.min(1, out * 1.7);
    u.roll = (1 - out) ** 2 * -2.4 * u.facing;
  }
  const ring = !dead && u.sandT > 0 ? Math.min(1, u.sandT / 0.3, (u.def.sandring.time - u.sandT) / 0.22) : 0;
  const A2 = casting && !sand ? { ...A, torso: A.cast, torsoSide: [A.cast, A.cast, A.cast] } : A;
  const air = out !== null;
  eggBase(ctx, dpr, sprites, air ? { ...A2, feet: A.feet.map(() => A.feet[0]) } : A2, u, () => {
    if (landed > 0) {
      ctx.translate(0, FEET);
      ctx.scale(1 + 0.22 * landed, 1 - 0.24 * landed);
      ctx.translate(0, -FEET);
    }
    if (ring > 0) drawSandRing(ctx, ring, clock, false);
  });
  u.y = was.y;
  u.squash = was.squash;
  u.roll = was.roll;
  if (dead) return;
  if (ring > 0) drawSandRing(ctx, ring, clock, true);
  const eased = Math.min(1, p / 0.18);
  if (casting && !sand) {
    // round and round each other in front of him, faster and faster
    const spin = p * p * 17 + p * 5;
    const grown = Math.max(0, Math.min(1, (p - 0.12) / 0.8));
    genieHand(ctx, A, 34 - Math.cos(spin) * 12 * eased, 2 - Math.sin(spin) * 10 * eased, Math.PI - spin * 0.15 + 0.3);
    if (grown > 0.05) {
      botGlow(ctx, 36 * K, 1 * K, (11 + 14 * grown) * K, '240, 194, 134', 0.5);
      drawFunnel(ctx, 36 * K, 12 * K, grown, clock * 1.5, 11);
    }
    genieHand(ctx, A, 34 + Math.cos(spin) * 12 * eased, 2 + Math.sin(spin) * 10 * eased, spin * 0.15 - 0.3);
  } else if (casting) {
    // up they go, trembling with gold, and sweep down
    const lift = p < 0.7 ? Math.min(1, p / 0.35) : 1 - (p - 0.7) / 0.3 * 2;
    const y = 8 - lift * 26;
    for (const side of [-1, 1]) {
      botGlow(ctx, side * 27 * K, y * K, (9 + 8 * p) * K, '236, 180, 118', 0.7);
      genieHand(ctx, A, side * 27, y, side > 0 ? -1 : Math.PI + 1);
    }
  } else if (flash > 0.01) {
    if (sand) {
      for (const side of [-1, 1]) genieHand(ctx, A, side * 29, 8 + flash * 10, side > 0 ? 0.7 : Math.PI - 0.7);
    } else {
      genieHand(ctx, A, 37, 13, 0.3);
      genieHand(ctx, A, 43, 0, -0.1);
    }
  }
}

// ---------------------------------------------------------------- the Gobling Gizard
// He stands like the other eggs with his staff always in hand: a little tornado spinning in its cup and an orb riding on
// top of it. Casting, he lifts it high and the tornado spins up. Coming out of the lamp's tornado he hangs in the air,
// turning gently, and sinks to the ground
function gizardStaff(ctx, A, x, y, tilt, spin) {
  ctx.save();
  ctx.translate(x * K, y * K);
  ctx.rotate(tilt);
  drawLayer(ctx, A.staff);
  ctx.save();
  ctx.translate(0, -25 * K);
  ctx.scale(2.1, 1); // (a squat one, so that it reads at this size)
  drawFunnel(ctx, 0, 0, 1, spin, 24 * K);
  ctx.restore();
  drawOrbBall(ctx, Math.sin(spin * 2.9) * 1.2 * K, -57 * K, 9.6 * K, spin * 2);
  ctx.restore();
}

function drawGizard(ctx, dpr, sprites, u) {
  const A = sprites.gizard;
  const dead = !!u.tilt;
  const clock = performance.now() / 1000 + (u.id || 0) * 0.53;
  if (u.lamped && !dead) {
    // (still inside: only the lamp shows, and once that is going off gizard.js draws it)
    if (!u.gzPop) drawRestingLamp(ctx, dpr, u, clock);
    return;
  }
  const casting = !dead && u.castT > 0 && !!u.castFire;
  const p = casting ? clamp01(1 - u.castT / u.def.castTime) : 0;
  const coming = !dead && u.popT != null ? u.popT : null;
  const was = { x: u.x, y: u.y, roll: u.roll };
  let see = 1;
  if (coming !== null) {
    const q = clamp01((coming - 1.2) / 0.55); // (on top until it bursts)
    const down = q * q * (3 - 2 * q);
    const [ox, oy] = u.gzOut || [0, 40];
    u.x += ox * (1 - down);
    u.y -= oy * (1 - down) + Math.sin(coming * 6) * 2 * (1 - down);
    u.roll = Math.sin(coming * 5) * 0.14 * (1 - down);
    see = clamp01(coming / 0.45);
  }
  // his staff goes up as he calls on the sand, and comes down its own way for each: driven into the ground for the
  // quicksand, thrown forward for the hand, held high for the tornado
  const flash = dead || casting ? 0 : (u.castFlash || 0) / 0.3;
  const lift = casting ? Math.min(1, p / 0.3) : flash;
  const A2 = casting ? { ...A, torso: A.cast, torsoSide: [A.cast, A.cast, A.cast] } : A;
  ctx.save();
  ctx.globalAlpha *= see;
  eggBase(ctx, dpr, sprites, coming !== null ? { ...A2, feet: A.feet.map(() => A.feet[0]) } : A2, u);
  if (!dead) {
    let x = 27;
    let y = 2 + Math.sin(clock * 2.1) * 0.8;
    let tilt = 0.08;
    if (flash > 0 && (u.gzLast === 'sand' || u.gzLast === 'smack')) {
      y += flash * 9;
      tilt = 0;
    } else if (flash > 0 && u.gzLast !== 'storm') {
      x += flash * 8;
      y -= flash * 2;
      tilt += flash * 0.8;
    } else {
      const upright = u.gzMove === 'sand' || u.gzMove === 'smack';
      x += lift * (upright ? 1 : 3);
      y -= lift * (upright ? 17 : 13);
      tilt += lift * (upright ? -0.08 : 0.3);
    }
    gizardStaff(ctx, A, x, y, tilt, clock * (casting ? 5 + p * 6 : 1.8));
    genieHand(ctx, A, x - 1, y + 2, 0.25);
    if (casting) botGlow(ctx, (x + Math.sin(tilt) * 40) * K, (y - Math.cos(tilt) * 40) * K, (10 + 12 * p) * K, '236, 184, 116', 0.65);
  }
  ctx.restore();
  u.x = was.x;
  u.y = was.y;
  u.roll = was.roll;
}

// ---------------------------------------------------------------- the Vampire
const VAMP_CAPE = { cloth: '#201929', lining: '#c1203c', hem: '#e83a56', spot: null, stars: false };
const KING_CAPE = { cloth: '#3a1f6e', lining: '#f2c14e', hem: '#ffd966', spot: null, stars: false };

// As a flock of bats there is only the flock to see, and he fades back in out of it as it draws together, his cape
// flaring. With his fangs in someone he is up on his toes leaning over them, eyes alight (the wings and the wrap round
// the pair are drawn on their own, one behind them and one in front). After, he shuts his eyes, well pleased
function drawVampire(ctx, dpr, sprites, u) {
  const A = sprites[u.species];
  const king = u.species === 'kingdracula';
  const dead = !!u.tilt;
  const clock = performance.now() / 1000 + (u.id || 0) * 0.29;
  const moving = u.moving && !dead;
  const f = dead ? null : u.flight;
  let here = 1;
  if (f) {
    drawFlock(ctx, dpr, u);
    here = clamp01((f.t - f.burst - f.fly) / f.form);
    // (and he is not gone at once either: he thins away as the bats break out of him)
    const going = clamp01(1 - f.t / (f.burst * 0.7));
    here = Math.max(here, going);
    if (here <= 0.02) return;
  }
  const bite = dead ? null : u.sip;
  // sending his bats off, he rears back and then snaps forward to fling them (no wings, no burning eyes: that is the bite)
  const calling = !dead && !f && !bite && u.calling > 0 ? 1 - u.calling / u.def.carry.call : 0;
  const mood = bite ? A.bite : !dead && !f && u.satisfied > 0 && !calling ? A.sip : null;
  const look = mood ? { ...A, torso: mood, torsoSide: [mood, mood, mood] } : A;
  const flare = !dead && u.reform > 0 ? u.reform / 0.24 : 0;
  const y = u.y;
  const roll = u.roll;
  // (a king gathering one of his tricks hangs in the air, wings wide and the scepter up)
  const kp = king && !dead && !f && !bite ? kingPose(u, clock) : null;
  if (bite) u.y = y - bite.lift;
  if (kp && kp.lift) u.y = y - kp.lift;
  if (calling) {
    u.roll = u.facing * (calling < 0.65 ? -0.26 * Math.sin((calling / 0.65) * Math.PI * 0.5) : -0.26 + 0.55 * ((calling - 0.65) / 0.35));
    u.y = y - Math.sin(Math.min(1, calling / 0.8) * Math.PI) * 4;
  }
  ctx.save();
  ctx.globalAlpha *= here;
  eggBase(ctx, dpr, sprites, look, u, bite ? null : () => {
    const sweep = f ? 1.2 : moving ? 0.75 + Math.sin(u.anim * Math.PI) * 0.12 : dead ? 0 : Math.max(0.14 + Math.sin(clock * 1.9) * 0.12, flare * 1.2);
    // (a king's wings stand out behind his cape)
    if (king) {
      const kq = kp || { spread: 1, glow: 0, red: 0 };
      if (!dead) drawKingAura(ctx, u, kq, clock);
      ctx.save();
      ctx.scale(kq.spread, 1 + (kq.spread - 1) * 0.5 + 0.03 * Math.sin(clock * 5.2));
      drawLayer(ctx, A.wings);
      ctx.restore();
    }
    drawWizardCape(ctx, sweep, dead ? 0 : Math.sin(clock * (flare > 0 ? 9 : moving ? 11 : 2.7)), king ? KING_CAPE : VAMP_CAPE);
  });
  if (king && !dead) {
    // his scepter taps along with his steps
    const step = moving ? Math.sin(u.anim * Math.PI) : 0;
    const kq = kp || { raise: 0, lean: 0, glow: 0, spin: 0 };
    ctx.save();
    // (raised, it comes up off the ground and in towards him, so that it is held over his head)
    ctx.translate((23 - 13 * kq.raise) * K, (27 - Math.abs(step) * 2.2 - 24 * kq.raise) * K);
    ctx.rotate(0.1 + step * 0.06 + kq.lean + kq.spin * Math.sin(clock * 16) * 0.22);
    drawLayer(ctx, A.scepter);
    if (kq.glow > 0.02) botGlow(ctx, 0, -38 * K, (10 + 14 * kq.glow) * K, '255, 50, 80', 0.75 * kq.glow);
    ctx.restore();
  }
  if (bite) {
    // the light in his eyes
    const glow = Math.min(1, bite.t / 0.15) * (0.75 + 0.25 * Math.sin(bite.t * 9));
    for (const x of [-2.8, 12]) botGlow(ctx, x * K, -3.6 * K, 8.5 * K, '255, 40, 70', 0.55 * glow);
  }
  ctx.restore();
  u.y = y;
  u.roll = roll;
}

// ---------------------------------------------------------------- the Bard
const BARD_CAPE = { cloth: '#8a2540', lining: '#f2a62e', hem: '#ffcf4a', spot: null, stars: false };

// For a chord he draws his hand back across the strings and flicks the lute up as the sound leaves it. For his tune he
// shuts his eyes, sings, and swings the lute about to the beat. At rest a note or two drifts up off the strings
function drawBard(ctx, dpr, sprites, u) {
  const A = sprites.bard;
  const dead = !!u.tilt;
  const casting = !dead && u.castT > 0 && !!u.castFire;
  const tune = u.spell === 'tune';
  const flash = dead ? 0 : (u.castFlash || 0) / 0.24;
  const p = casting ? clamp01(1 - u.castT / (tune ? u.def.tune.castTime : u.def.castTime)) : 0;
  const clock = performance.now() / 1000 + (u.id || 0) * 0.41;
  const moving = u.moving && !dead;
  const singing = tune && (casting || flash > 0);
  const look = singing ? { ...A, torso: A.sing, torsoSide: [A.sing, A.sing, A.sing] } : A;
  const sway = singing && casting ? Math.sin(p * Math.PI * 4) : 0;
  eggBase(ctx, dpr, sprites, look, u, () => {
    const sweep = singing ? 0.45 + 0.3 * Math.abs(sway) : moving ? 0.75 + Math.sin(u.anim * Math.PI) * 0.12 : dead ? 0 : 0.12 + Math.sin(clock * 1.9) * 0.12;
    drawWizardCape(ctx, sweep, dead ? 0 : Math.sin(clock * (casting ? 15 : moving ? 11 : 2.7)), BARD_CAPE);
  });
  const step = moving ? Math.sin(u.anim * Math.PI) : 0;
  let turn = -0.6 + step * 0.06;
  if (casting && !tune) turn += Math.sin(p * Math.PI * 0.5) * 0.24 + Math.sin(p * Math.PI * 5) * 0.05 * p;
  else if (singing) turn += sway * 0.3 - 0.12;
  else if (flash > 0) turn -= flash * 0.34;
  ctx.save();
  ctx.translate(LUTE_AT[0] * K, (LUTE_AT[1] - Math.abs(step) * 1.4 - Math.abs(sway) * 3) * K);
  ctx.rotate(turn);
  drawLayer(ctx, A.lute);
  ctx.restore();
  if (dead) return;
  // (notes are kept the right way round, whichever way he faces)
  for (let i = 0; i < 2; i++) {
    const q = (clock * (singing ? 1.5 : 0.5) + i * 0.5) % 1;
    const alpha = Math.min(1, Math.sin(q * Math.PI) * 1.5) * (singing ? 1 : 0.85);
    if (alpha <= 0.05) continue;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate((29 + q * 11 + Math.sin(q * 8 + i) * 2) * K, (2 - q * 30) * K);
    ctx.scale(u.facing, 1);
    drawNote(ctx, 0, 0, singing ? 0.62 : 0.5, i, NOTE_COLOURS[(i + Math.floor(clock * 0.5 + i * 0.5) * 2) % 4], Math.sin(q * 7) * 0.3);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- the Gravity Wizard
const GRAVITY_CAPE = { cloth: '#262040', lining: '#e8752c', hem: '#ff9a2e', spot: null, stars: false };

// three stones circling him, nothing holding them up; `front` picks the half of their round that passes before him
function drawCirclingStones(ctx, clock, front) {
  for (let i = 0; i < 3; i++) {
    const a = clock * 1.5 + (i / 3) * TAU;
    if ((Math.sin(a) > 0) !== front) continue;
    drawStone(ctx, Math.cos(a) * 30 * K, (7 + Math.sin(a) * 8.4 + Math.sin(clock * 2.6 + i * 2) * 2.2) * K, (3.2 - i * 0.4) * K, a * 0.8 + i, i);
  }
}

// He throws with a lift of the hand he hasn't got: the orb at his side swings up before him, swelling, and away it goes.
// Another gathers at his side once that one has done its work
function drawGravity(ctx, dpr, sprites, u) {
  const A = sprites.gravity;
  const dead = !!u.tilt;
  const casting = !dead && u.castT > 0 && !!u.castFire;
  const p = casting ? clamp01(1 - u.castT / u.def.castTime) : 0;
  const clock = performance.now() / 1000 + (u.id || 0) * 0.37;
  const moving = u.moving && !dead;
  const look = casting ? { ...A, torso: A.cast, torsoSide: [A.cast, A.cast, A.cast] } : A;
  eggBase(ctx, dpr, sprites, look, u, () => {
    const sweep = casting ? 0.3 + 0.7 * p : moving ? 0.75 + Math.sin(u.anim * Math.PI) * 0.12 : dead ? 0 : 0.12 + Math.sin(clock * 1.9) * 0.12;
    drawWizardCape(ctx, sweep, dead ? 0 : Math.sin(clock * (casting ? 15 : moving ? 11 : 2.7)), GRAVITY_CAPE);
    if (!dead) drawCirclingStones(ctx, clock, false);
  });
  if (dead) return;
  drawCirclingStones(ctx, clock, true);
  if (u.wellOut && !u.wellOut.gone) return;
  const back = u.orbBack === undefined ? 1 : u.orbBack;
  const q = casting ? 1 - (1 - Math.min(1, p * 1.5)) ** 2 : 0;
  const x = lerp(ORB_REST[0], ORB_UP[0], q);
  const y = lerp(ORB_REST[1] + Math.sin(clock * 2.3) * 2.4, ORB_UP[1], q);
  drawOrb(ctx, x * K, y * K, lerp(6.6, 8.6, q) * K * back, clock * (1 + q * 2));
}

// ---------------------------------------------------------------- the Druid
// He has nothing to cast: he strolls about with his root staff while the plants see to the rest, his cape stirring
// behind him
const DRUID_CAPE = { cloth: '#143a29', lining: '#ee7a22', hem: '#ffcb3a', spot: null, stars: false };

function drawDruid(ctx, dpr, sprites, u) {
  const A = sprites.druid;
  const dead = !!u.tilt;
  const moving = u.moving && !dead;
  const clock = performance.now() / 1000 + (u.id || 0) * 0.43;
  eggBase(ctx, dpr, sprites, A, u, () => {
    const sweep = moving ? 0.75 + Math.sin(u.anim * Math.PI) * 0.12 : dead ? 0 : 0.12 + Math.sin(clock * 1.9) * 0.12;
    drawWizardCape(ctx, sweep, dead ? 0 : Math.sin(clock * (moving ? 11 : 2.7)), DRUID_CAPE);
  });
  // the staff taps along with his steps
  const step = moving ? Math.sin(u.anim * Math.PI) : 0;
  ctx.translate(21 * K, (29 - Math.abs(step) * 2.4) * K);
  ctx.rotate(0.15 + step * 0.07);
  drawLayer(ctx, A.staff);
}

// his spells: pink bolts with a soft tail, the round pink burst where one lands, and the lightning
const WIZARD_ARC = [['150, 190, 255', 0.22, 6.5], ['160, 200, 255', 0.55, 3], ['255, 255, 255', 1, 1.1]];

function drawSpells(ctx, world) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const o of world.orbs) {
    const len = Math.hypot(o.vx, o.vy) || 1;
    const ux = o.vx / len;
    const uy = o.vy / len;
    const tail = Math.min(11, o.gone);
    const gr = ctx.createLinearGradient(o.x - ux * tail, o.y - uy * tail, o.x, o.y);
    gr.addColorStop(0, 'rgba(240, 110, 245, 0)');
    gr.addColorStop(1, 'rgba(240, 110, 245, 0.9)');
    ctx.strokeStyle = gr;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(o.x - ux * tail, o.y - uy * tail);
    ctx.lineTo(o.x - ux * 2, o.y - uy * 2);
    ctx.stroke();
    botGlow(ctx, o.x, o.y, 7.5, '245, 120, 250', 0.5);
    ctx.fillStyle = '#ffe2ff';
    ctx.strokeStyle = '#e866f2';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(o.x, o.y, 2.6, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  for (const e of world.bursts) {
    const q = e.age / e.life;
    const r = e.r * (0.4 + 0.9 * (1 - (1 - q) ** 2));
    const fade = 1 - q;
    const gr = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, r);
    gr.addColorStop(0, `rgba(255, 255, 255, ${0.95 * fade})`);
    gr.addColorStop(0.45, `rgba(245, 130, 250, ${0.65 * fade * fade})`);
    gr.addColorStop(1, `rgba(240, 150, 250, ${0.18 * fade})`);
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(e.x, e.y, r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = `rgba(214, 120, 235, ${0.7 * fade})`;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
  for (const a of world.arcs) {
    const fade = Math.min(1, (a.life - a.age) / 0.2);
    drawArcLine(ctx, a.pts, a.age, Math.floor(a.pts[0][0] * 7) + 5, fade, WIZARD_ARC);
  }
  ctx.restore();
}

// ---------------------------------------------------------------- Sir Snoozalot
// Sir Snoozalot's yawn, t seconds into its dur: how wide the mouth is, how tall he has stretched (1 is as he stands), how
// far he tips back, and how high the bedpost has gone up; then the sag, and the two smacks of the lips
function snoozeYawn(t, dur) {
  const q = clamp01(t / dur);
  const ease = (k) => k * k * (3 - 2 * k);
  if (q < 0.4) {
    const k = ease(q / 0.4);
    return { mouth: k, tall: 1 + 0.2 * k, lean: -0.16 * k, lift: k, smack: null };
  }
  if (q < 0.68) {
    const k = (q - 0.4) / 0.28; // held, swaying a little as he stretches
    return { mouth: 1, tall: 1.2 + 0.035 * Math.sin(Math.PI * k), lean: -0.16 + 0.09 * Math.sin(TAU * k), lift: 1, smack: null };
  }
  if (q < 0.84) {
    const k = ease((q - 0.68) / 0.16); // and down he sags
    return { mouth: 1 - k, tall: 1.2 - 0.32 * k, lean: -0.16 * (1 - k), lift: 1 - k, smack: null };
  }
  const k = (q - 0.84) / 0.16;
  return { mouth: 0, tall: 0.88 + 0.12 * ease(k), lean: 0, lift: 0, smack: k < 0.25 || (k > 0.5 && k < 0.75) ? 1 : 0 };
}

// An egg like the rest, asleep on his feet: swaying as he shuffles, the tail of his nightcap swinging, his bedpost held
// before him. To strike he hauls it up behind his head and brings it down. Whirling, it goes round and round him; yawning,
// he stretches up with his mouth wide; and the pillow comes up over his head before he lets fly
function drawSnoozalot(ctx, dpr, sprites, u) {
  const A = sprites.snoozalot;
  const dead = !!u.tilt;
  const t = performance.now() / 1000 + (u.id || 0) * 0.61;
  const d = u.def;
  const swing = !dead && u.swing > 0 ? u.swing : 0;
  const whirl = !dead && u.whirl > 0 ? u.whirl / d.whirl.dur : 0;
  const yawn = !dead && u.yawn > 0 ? snoozeYawn(u.yawn, d.yawn.dur) : null;
  const toss = !dead && u.toss > 0 ? u.toss : 0;
  const spin = whirl * TAU * 3;
  const hand = toss ? pillowInHand(toss, d.toss.at) : null;
  const holding = toss > 0 && toss < d.toss.at;
  const tucked = holding && toss < d.toss.at * 0.16; // (still coming out from behind him)
  const roll = u.roll;
  if (toss) u.roll = (roll || 0) + pillowLean(toss, d.toss.at, d.toss.dur) * u.facing;
  else if (whirl) u.roll = (roll || 0) + Math.sin(spin) * 0.14;
  else if (yawn) u.roll = (roll || 0) + yawn.lean * u.facing;
  else if (!dead && !swing && !u.awake) u.roll = (roll || 0) + Math.sin(t * 2.1) * (u.moving ? 0.09 : 0.05);
  let A2 = u.awake || dead ? { ...A, torso: A.awake, torsoSide: [A.awake, A.awake, A.awake] } : A;
  if (yawn) {
    const face = yawn.smack !== null ? A.smacks[yawn.smack] : yawn.mouth > 0.08 ? A.yawns[Math.min(5, Math.floor(yawn.mouth * 6))] : null;
    if (face) A2 = { ...A, torso: face, torsoSide: [face, face, face] };
  }
  // where the bedpost is: held upright before him; hauled up behind his head, brought down hard and back again
  const w = d.windup;
  const lift = yawn ? yawn.lift : 0;
  let px = 21 + 7 * lift;
  let py = 12 - 24 * lift; // (out to his side and up, clear of his face)
  let turn = 0.26 + 0.34 * lift;
  let long = 1;
  let behind = false;
  if (swing) {
    if (swing < w * 0.75) turn = 0.26 - 1.3 * (swing / (w * 0.75));
    else if (swing < w) turn = -1.04 + 2.84 * ((swing - w * 0.75) / (w * 0.25)) ** 2;
    else turn = 1.8 - 1.54 * clamp01((swing - w - d.recover * 0.45) / (d.recover * 0.55));
    if (swing < w * 0.8) {
      behind = true;
      px = 8;
      py = 2;
    }
  } else if (toss) {
    // out of the way behind him while he throws
    behind = true;
    px = -13;
    py = 13;
    turn = -0.75;
  } else if (whirl) {
    // out at arm's length, going round him: foreshortened as it comes toward us or goes away
    const dx = Math.cos(spin);
    const dy = Math.sin(spin) * 0.45;
    px = dx * 19;
    py = 9 + dy * 14;
    turn = Math.atan2(dx, -dy);
    long = 0.55 + 0.45 * Math.hypot(dx, dy);
    behind = Math.sin(spin) < 0;
  }
  const post = () => {
    ctx.translate(px * K, py * K);
    ctx.rotate(turn);
    ctx.scale(1, long);
    drawLayer(ctx, A.post);
  };
  const pillow = () => {
    ctx.translate(hand.x * K, hand.y * K);
    ctx.rotate(hand.turn);
    drawLayer(ctx, A.pillow);
  };
  const under = () => {
    if (tucked) {
      ctx.save();
      pillow();
      ctx.restore();
    }
    if (behind) post();
  };
  const stretch = u.stretch;
  if (yawn) u.stretch = yawn.tall;
  eggBase(ctx, dpr, sprites, A2, u, behind || tucked ? under : undefined);
  u.stretch = stretch;
  u.roll = roll;
  ctx.save();
  ctx.translate(CAP_AT[0] * K, (CAP_AT[1] - lift * 3) * K);
  ctx.rotate(dead ? 0 : Math.sin(t * 2.1 + 0.9) * 0.07 - lift * 0.24);
  drawLayer(ctx, A.cap);
  ctx.restore();
  if (!behind) {
    ctx.save();
    post();
    ctx.restore();
  }
  if (holding && !tucked) {
    ctx.save();
    pillow();
    ctx.restore();
  }
}


// the blue flame on Pantheon's helm: each tongue sways in its own time, the whole of it streaming back as he walks
function pantheonFlame(ctx, A, t, lean) {
  for (let i = 0; i < A.flames.length; i++) {
    ctx.save();
    ctx.translate(0, -18 * K);
    ctx.transform(1, 0, lean + Math.sin(t * 3.1 + i * 1.9) * (0.07 + i * 0.03), 1, 0, 0);
    ctx.scale(1, 1 + Math.sin(t * 4.3 + i * 2.6) * 0.06);
    ctx.translate(0, 18 * K);
    drawLayer(ctx, A.flames[i]);
    ctx.restore();
  }
}
// his greatsword, held upright at his side
function pantheonSword(ctx, A, tilt) {
  ctx.save();
  ctx.translate(26 * K, 8 * K);
  ctx.rotate(tilt);
  drawLayer(ctx, A.sword);
  ctx.restore();
}

// Pantheon: an egg like the rest, a knight in black steel. (He has no attacks yet.)
function drawPantheon(ctx, dpr, sprites, u) {
  const A = sprites.pantheon;
  const t = performance.now() / 1000 + (u.id || 0) * 0.61;
  eggBase(ctx, dpr, sprites, A, u, () => {
    ctx.save();
    ctx.scale(1 + Math.sin(t * (u.moving ? 7 : 1.6)) * (u.moving ? 0.035 : 0.012), 1);
    drawLayer(ctx, A.cape);
    ctx.restore();
    pantheonFlame(ctx, A, t, u.moving ? 0.28 : 0.04);
  });
  pantheonSword(ctx, A, u.moving ? 0.16 + Math.sin(t * 7) * 0.03 : 0.07);
}

// the Goalie: the Soldier in grey with a goalie's helmet, as big as King Dracula, his hockey stick held upright before him
// the way Sir Snoozalot holds his bedpost. goalie.js says how the stick and his body go as he fights
function goalieStick(ctx, A, at) {
  ctx.save();
  if (at.spin !== undefined) {
    // swept round him, level with the ice
    const dx = Math.cos(at.spin);
    const dy = Math.sin(at.spin) * 0.45;
    ctx.translate(dx * 20 * K, (8 + dy * 20) * K);
    ctx.rotate(Math.atan2(dy, dx) - Math.PI / 2);
    ctx.scale(1, Math.hypot(dx, dy));
    ctx.translate(0, 30 * K);
  } else {
    ctx.translate(at.px * K, at.py * K);
    ctx.rotate(at.turn);
    ctx.translate(0, at.hold * K);
  }
  drawLayer(ctx, A.stick);
  ctx.restore();
}
// his own ground, unleaned
function goalieFrame(ctx, dpr, u) {
  placeUnit(ctx, dpr, u);
  ctx.translate(0, FEET);
  ctx.scale(u.def.size, u.def.size);
  ctx.translate(0, -FEET);
}
// the ring of blue the blade leaves as he spins (the far half goes behind him)
function spinTrail(ctx, spin, front) {
  ctx.lineCap = 'butt';
  for (const [rgb, wide, alpha] of [['105, 200, 255', 15, 0.6], ['255, 255, 255', 5, 0.95]]) {
    for (let i = 0; i < 16; i++) {
      const a = spin + i * 0.2;
      if ((Math.sin(a + 0.1) >= 0) !== front) continue;
      const k = 1 - i / 16;
      ctx.strokeStyle = `rgba(${rgb}, ${alpha * k})`;
      ctx.lineWidth = wide * k * K;
      ctx.beginPath();
      ctx.ellipse(0, 17 * K, 66 * K, 30 * K, 0, a, a + 0.21);
      ctx.stroke();
    }
  }
}
// what lies on the ice about him: the ring his tapping makes, and the puck he has dropped, gathering cold before he hits it
function goalieIce(ctx, u, at) {
  if (at.tap !== undefined && at.tap !== null && at.tap < 0.22) {
    const k = at.tap / 0.22;
    ctx.strokeStyle = `rgba(90, 190, 250, ${1 - k})`;
    ctx.lineWidth = 2.4 * K;
    ctx.beginPath();
    ctx.ellipse(36 * K, 31 * K, (5 + 15 * k) * K, (2 + 6 * k) * K, 0, 0, TAU);
    ctx.stroke();
  }
  const puck = droppedPuck(u);
  if (!puck) return;
  ctx.save();
  ctx.translate(puck.x * K, puck.y * K);
  ctx.scale(K, K);
  const charge = clamp01((u.gSlap - 0.32) / (u.def.slap.at - 0.32));
  if (charge > 0) {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 30);
    glow.addColorStop(0, `rgba(90, 200, 255, ${0.85 * charge})`);
    glow.addColorStop(1, 'rgba(90, 200, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = `rgba(60, 170, 240, ${charge})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    const r = 11 + 34 * (1 - ((charge * 2) % 1));
    ctx.ellipse(0, 0, r, r * 0.6, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.save();
  ctx.rotate(puck.spin);
  puckShape(ctx, 9, 1.2);
  ctx.restore();
  if (charge > 0) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#3fa9ea';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const a = charge * 11 + (i / 3) * TAU;
      const x = Math.cos(a) * (24 - 9 * charge);
      const y = Math.sin(a) * (14 - 5 * charge);
      const s = 2 + 3.4 * charge;
      ctx.beginPath();
      ctx.moveTo(x, y - s);
      ctx.quadraticCurveTo(x, y, x + s, y);
      ctx.quadraticCurveTo(x, y, x, y + s);
      ctx.quadraticCurveTo(x, y, x - s, y);
      ctx.quadraticCurveTo(x, y, x, y - s);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}
// lines rushing along behind the blade as he pokes
function pokeStreaks(ctx, at) {
  const x = at.px + 11 * Math.cos(at.turn) - (17 + at.hold) * Math.sin(at.turn);
  const y = at.py + 11 * Math.sin(at.turn) + (17 + at.hold) * Math.cos(at.turn);
  ctx.lineCap = 'round';
  for (const [colour, wide] of [['rgba(90, 190, 250, 0.75)', 4.4], ['#ffffff', 1.7]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = wide * K;
    for (const [dy, from, to] of [[-12, 14, 40], [0, 20, 56], [12, 14, 40]]) {
      ctx.beginPath();
      ctx.moveTo((x - from) * K, (y + dy) * K);
      ctx.lineTo((x - to) * K, (y + dy) * K);
      ctx.stroke();
    }
  }
}
function drawGoalie(ctx, dpr, sprites, u) {
  const A = sprites.goalie;
  const at = stickPose(u);
  const b = bodyPose(u);
  goalieFrame(ctx, dpr, u);
  if (at.spin !== undefined) spinTrail(ctx, at.spin, false);
  goalieIce(ctx, u, at);
  const ground = u.y;
  u.y -= b.hop * K * u.def.size; // (only while he is drawn)
  const body = () => {
    ctx.translate(0, FEET);
    ctx.rotate(b.lean);
    ctx.scale(b.sx, b.sy);
    ctx.translate(0, -FEET);
    ctx.scale(b.turn, 1);
  };
  const unturned = () => {
    ctx.scale(1 / b.turn, 1); // (the stick goes its own way round)
    goalieStick(ctx, A, at);
  };
  eggBase(ctx, dpr, sprites, A, u, at.behind ? unturned : undefined, body);
  if (!at.behind) unturned();
  if (at.streak) pokeStreaks(ctx, at);
  u.y = ground;
  if (at.spin !== undefined) {
    goalieFrame(ctx, dpr, u);
    spinTrail(ctx, at.spin, true);
  }
}

// Limpy: a black egg that hovers. He stands on the ground until he sets off, then rises on a spring (a little overshoot, then he
// settles), floats with a slow double bob, leans into his going and trails his feet, hands and scythes behind him; when he stops he
// comes down again. His shadow stays on the ground. (art_limpy.js)
function drawLimpy(ctx, dpr, sprites, u) {
  const now = performance.now();
  const dt = Math.min(0.05, (now - (u.limpyT || now)) / 1000);
  u.limpyT = now;
  const goal = u.moving ? 1 : 0;
  let up = u.limpyUp || 0;
  let v = u.limpyV || 0;
  v += ((goal - up) * 70 - v * 10.5) * dt;
  up += v * dt;
  if (up < 0) {
    up = 0;
    v = 0;
  }
  if (!goal && up < 0.003 && Math.abs(v) < 0.02) {
    up = 0;
    v = 0;
  }
  u.limpyUp = up;
  u.limpyV = v;
  const mv = (u.limpyMv || 0) + (goal - (u.limpyMv || 0)) * Math.min(1, dt * 4);
  u.limpyMv = mv;
  const t = now / 1000 + (u.id || 0) * 0.73;
  // (the scythes: still while he stands, swung in circles once he is up, a blur when he goes; they come back to rest when he lands)
  const sp = Math.min(1, up);
  let spin = u.limpySpin || 0;
  if (up < 0.05 && !goal) spin += (Math.round(spin / TAU) * TAU - spin) * Math.min(1, dt * 8);
  else spin += sp * sp * (1.4 + 7.5 * mv) * dt;
  u.limpySpin = spin;
  const fast = sp * mv;
  const lift = up * (4.2 + (Math.sin(t * 2.1) * 0.8 + Math.sin(t * 0.85 + 1) * 0.5) * Math.min(1, up));
  const stretch = Math.max(-0.08, Math.min(0.08, v * 0.02));
  placeUnit(ctx, dpr, u);
  ctx.translate(0, FEET); // (his shadow, on the ground, as big as he is)
  ctx.scale(u.def.size, u.def.size);
  ctx.translate(0, -FEET);
  drawLimpyShadow(ctx, up);
  const moving = u.moving;
  const struck = u.hit;
  u.moving = false; // (so the waddle is left out)
  u.hit = 0; // (a bullet does not rattle or flash him)
  eggBase(
    ctx, dpr, sprites, sprites.limpy, u,
    () => drawLimpyHang(ctx, t, up, mv),
    () => {
      ctx.translate(0, -lift);
      ctx.rotate(mv * 0.06);
      ctx.scale(1 - stretch * 0.6, 1 + stretch);
    },
  );
  drawLimpyArms(ctx, t, up, mv, spin, fast, !!u.sc);
  u.moving = moving;
  u.hit = struck;
}

const DRAWERS = {
  limpy: drawLimpy,
  goalie: drawGoalie,
  pantheon: drawPantheon,
  zombie: drawZombie,
  skeleton: drawSkeleton,
  saltbeard: drawSaltbeard,
  deckhand: drawDeckhand,
  mage: drawWizard,
  bubblewitch: drawBubbleWitch,
  magician: drawMagician,
  magicdouble: drawMagician,
  genie: drawGenie,
  gizard: drawGizard,
  snoozalot: drawSnoozalot,
  druid: drawDruid,
  gravity: drawGravity,
  bard: drawBard,
  vampire: drawVampire,
  kingdracula: drawVampire,
  necromancer: (ctx, dpr, sprites, u) => drawStaffUnit(ctx, dpr, sprites, u, 'necromancer'),
  ...Object.fromEntries(CREATURE_IDS.map((id) => [id, (ctx, dpr, sprites, u) => drawCreature(ctx, dpr, sprites, u, burnOverlay)])),
  flamethrower: drawFlamethrower,
  trooper: drawTrooper,
  magnettrooper: drawTrooper,
  volttrooper: drawTrooper,
  gatlingtrooper: drawTrooper,
  malftrooper: drawMalf,
  shieldtrooper: drawShieldBot,
  drilltrooper: drawDriller,
  gibbondore: (ctx, dpr, sprites, u) => drawGibbondore(ctx, dpr, sprites, u, burnOverlay),
  gandalligator: (ctx, dpr, sprites, u) => drawGandalligator(ctx, dpr, sprites, u, burnOverlay),
  chimera: (ctx, dpr, sprites, u) => drawChimera(ctx, dpr, sprites, u, burnOverlay),
  jettrooper: drawJetTrooper,
  juggernaut: drawJuggernaut,
  mechazord: drawMechaZord,
  roman: drawRoman,
  grenadier: drawGrenadier,
  archer: drawArcher,
  knight: drawKnight,
  ninja: drawNinja,
  fortune: drawFortune,
  pheonix: drawPheonix,
  cavalry: drawCavalry,
  cowboy: drawCowboy,
  moneyman: drawMoneyman,
};

export function drawUnit(ctx, dpr, sprites, u) {
  DRAWERS[u.species](ctx, dpr, sprites, u);
}

// A robot shorting out in water: arcs jumping over him, more skittering across the water, rings spreading from his
// feet and a few sparks flying; when he has dropped, a last crackle and a wisp of smoke. World coordinates.
export function drawShortCircuit(ctx, dpr, c) {
  const u = c.u;
  const age = c.age;
  const live = age < ZAP_TIME ? 1 : Math.max(0, 1 - (age - ZAP_TIME) / 0.55);
  const s = u.def.scale || 1;
  const wide = u.species === 'juggernaut';
  const big = u.def.creature ? u.def.radius * 1.6 : 0;
  const zord = u.species === 'mechazord';
  const rx = zord ? 28 * K * s : big || (wide ? 36 : 23) * K * s;
  const ry = zord ? 27 * K * s : big ? big * 0.8 : (wide ? 29 : 25) * K * s;
  const cx = u.x - (wide ? u.facing * 2 * K * s : 0);
  const cy = u.y + FEET + ((zord ? -ZORD_LIFT : wide ? -8 : 0) * K - FEET) * s;
  const feet = u.y + FEET;
  // the shapes hold for a twentieth of a second, then jump
  let seed = (Math.floor(age * 22) + 1) * 97 + (u.id || 0) * 31;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  rnd();
  rnd();
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'miter';
  const bolt = (x0, y0, x1, y1, jag, alpha, wide) => {
    const pts = [[x0, y0]];
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    for (let i = 1; i < 5; i++) {
      const k = i / 5;
      const off = (rnd() - 0.5) * jag;
      pts.push([x0 + (x1 - x0) * k - ((y1 - y0) / len) * off, y0 + (y1 - y0) * k + ((x1 - x0) / len) * off]);
    }
    pts.push([x1, y1]);
    for (const [col, w] of [[`rgba(70, 190, 255, ${0.85 * alpha})`, 1.7], [`rgba(255, 255, 255, ${alpha})`, 0.6]]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w * wide;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
  };

  // rings spreading over the water
  const spread = Math.max(0, 1 - age / (ZAP_TIME + 0.9));
  for (let i = 0; i < 2; i++) {
    const q = (age * 1.9 + i * 0.5) % 1;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.9 * (1 - q) * spread})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(cx, feet, rx * (0.7 + q * 0.9), rx * (0.7 + q * 0.9) * 0.34, 0, 0, TAU);
    ctx.stroke();
  }

  if (live > 0) {
    // a flickering blue-white light over him
    const flick = rnd() > 0.45 ? 1 : 0.35;
    const gr = ctx.createRadialGradient(cx, cy, 1, cx, cy, rx * 1.5);
    gr.addColorStop(0, `rgba(215, 248, 255, ${0.62 * flick * live})`);
    gr.addColorStop(0.5, `rgba(90, 200, 255, ${0.28 * flick * live})`);
    gr.addColorStop(1, 'rgba(90, 200, 255, 0)');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(cx, cy, rx * 1.5, 0, TAU);
    ctx.fill();
    // arcs jumping about his body
    const n = age < ZAP_TIME ? 5 : 2;
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU;
      const b = a + 1 + rnd() * 2;
      const ra = 0.45 + rnd() * 0.75;
      const rb = 0.45 + rnd() * 0.75;
      bolt(cx + Math.cos(a) * rx * ra, cy + Math.sin(a) * ry * ra, cx + Math.cos(b) * rx * rb, cy + Math.sin(b) * ry * rb, rx * 0.62, live, 1);
    }
    // and running out across the water
    for (let i = 0; i < 3; i++) {
      const a = rnd() * TAU;
      const far = 1.15 + rnd() * 0.65;
      bolt(cx + Math.cos(a) * rx * 0.4, feet + Math.sin(a) * rx * 0.14, cx + Math.cos(a) * rx * far, feet + Math.sin(a) * rx * far * 0.34, rx * 0.34, 0.9 * live, 0.75);
    }
  }

  // sparks and drops of water thrown off
  for (let i = 0; i < 9; i++) {
    const q = (age * 2.6 + i / 9) % 1;
    if (age > ZAP_TIME) break;
    const a = (i / 9) * TAU + i * i;
    const x = cx + Math.cos(a) * rx * (0.55 + q * 1.1);
    const y = cy + Math.sin(a) * ry * (0.4 + q * 0.7) - Math.sin(q * Math.PI) * ry * 0.55;
    ctx.fillStyle = i % 3 === 0 ? `rgba(150, 220, 232, ${1 - q})` : i % 3 === 1 ? `rgba(255, 236, 120, ${1 - q})` : `rgba(120, 215, 255, ${1 - q})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.5 * (1 - q) + 0.4, 0, TAU);
    ctx.fill();
  }

  // once he's down, thin smoke rises off him
  if (age > ZAP_TIME) {
    const t = age - ZAP_TIME;
    for (let i = 0; i < 4; i++) {
      const q = (t * 0.9 + i * 0.23) % 1;
      ctx.fillStyle = `rgba(120, 122, 138, ${0.45 * (1 - q) * Math.max(0, 1 - t / 1.4)})`;
      ctx.beginPath();
      ctx.arc(cx + Math.sin(q * 6 + i * 2) * 3 - u.facing * i * 2, cy - q * 17, 1.6 + q * 3.4, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ------------------------------------------------------------- effects
// A soft orange blob, drawn once and stamped for every part of a blast.
function makeBlob() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255, 190, 70, 1)');
  gr.addColorStop(0.55, 'rgba(250, 150, 45, 0.95)');
  gr.addColorStop(0.85, 'rgba(235, 105, 25, 0.55)');
  gr.addColorStop(1, 'rgba(235, 105, 25, 0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  return c;
}
let blob = null;
const blobs = (() => {
  const mk = (rgb) => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, `rgba(${rgb}, 1)`);
    gr.addColorStop(0.55, `rgba(${rgb}, 0.8)`);
    gr.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return c;
  };
  return {
    yellow: mk('255, 226, 110'),
    orange: mk('247, 150, 62'),
    brown: mk('176, 104, 46'),
    plasma: mk('36, 224, 206'),
    core: mk('246, 255, 244'),
    // the deep red in the Chimera's fire
    red: mk('226, 78, 34'),
    // and the teal of his great beam
    tpale: mk('176, 255, 236'),
    tbright: mk('24, 208, 180'),
    tdark: mk('10, 132, 136'),
  };
})();

const discCache = new Map();
function softDisc(color, hard = 0.5) {
  const key = color + hard;
  let c = discCache.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  gr.addColorStop(0, color);
  gr.addColorStop(hard, color);
  gr.addColorStop(1, color + '00');
  g.fillStyle = gr;
  g.fillRect(0, 0, 96, 96);
  discCache.set(key, c);
  return c;
}

const FIRE_RAMP = ['#ffd25a', '#ffc247', '#ffa83c', '#ff8f33', '#f98530', '#ee7b2c', '#dd7a30', '#cc7640'];

// one cloud of lobes, drawn solid into a scratch canvas first so overlapping lobes don't stack their alpha
let scratch = null;
function drawCloud(ctx, e, lumps, spr, r, spread, scale, alpha, rise) {
  if (!scratch) {
    scratch = document.createElement('canvas');
    scratch.width = scratch.height = 220;
  }
  const g = scratch.getContext('2d');
  const f = 110 / (r * 1.9);
  g.clearRect(0, 0, 220, 220);
  for (const l of lumps) {
    const rad = Math.max(1, r * 1.2 * l.s * scale) * f;
    g.drawImage(spr, 110 + l.x * r * spread * f - rad, 110 + l.y * r * spread * f - rad, rad * 2, rad * 2);
  }
  ctx.globalAlpha = alpha;
  ctx.drawImage(scratch, e.x - 110 / f, e.y - 110 / f - rise, 220 / f, 220 / f);
}
function fireColor(age) {
  return FIRE_RAMP[Math.min(FIRE_RAMP.length - 1, Math.floor((age / 0.46) * FIRE_RAMP.length))];
}

// A blast is a ring of overlapping blobs, the same ones for fire and smoke.
function lumpsOf(e) {
  if (e.lumps) return e.lumps;
  // a round, scalloped disc: a fat middle and a ring of lobes around it
  const out = [{ x: 0, y: 0, s: 0.8 }];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = e.seed * 9 + (i / n) * TAU;
    out.push({ x: Math.cos(a) * 0.56, y: Math.sin(a) * 0.5, s: 0.4 + ((i * 53 + Math.floor(e.seed * 77)) % 6) / 100 });
  }
  e.lumps = out;
  return out;
}

const BEAM_BURN = 300; // how far a puff of his beam goes as it changes from white heat to full green fire
// (a puff of the beam swells steadily the further it gets, `k` of the way to its full size)
const flamePuff = (f) => (f.beam ? f.size + (f.full - f.size) * f.k : f.size + f.grow * (f.age / f.life)) * (f.small ? 1 : 1.12);

// a puff of the beam goes through the same changes as one of his breath, teal for orange
function drawBeamPuff(ctx, f) {
  const t = Math.min(1, f.far / BEAM_BURN);
  const r = flamePuff(f);
  // (it thins away over the last of its reach, as his breath does)
  const fade = Math.min(1, Math.max(0, (1 - f.age / f.life) / 0.28));
  const alpha = (t < 0.1 ? 0.75 + t * 2 : 0.92) * fade;
  if (alpha <= 0) return;
  ctx.globalAlpha = alpha;
  if (t < 0.17) {
    // (bold teal round a white heart, which gives the same bubbling rings his breath starts with)
    ctx.drawImage(blobs.tbright, f.x - r * 1.25, f.y - r * 1.25, r * 2.5, r * 2.5);
    ctx.drawImage(blobs.core, f.x - r * 0.58, f.y - r * 0.58, r * 1.16, r * 1.16);
    return;
  }
  const spr = t < 0.3 ? blobs.tpale : f.dark && t > 0.62 ? blobs.tdark : blobs.tbright;
  ctx.drawImage(spr, f.x - r, f.y - r, r * 2, r * 2);
  if (t < 0.42) {
    ctx.globalAlpha = alpha * (1 - (t - 0.17) / 0.25);
    ctx.drawImage(blobs.core, f.x - r * 0.8, f.y - r * 0.8, r * 1.6, r * 1.6);
  }
}

function drawFlame(ctx, f) {
  if (f.beam) {
    drawBeamPuff(ctx, f);
    return;
  }
  const t = f.age / f.life;
  const r = flamePuff(f);
  // (the Chimera's goes on through a deep red before it chars)
  const spr = t < 0.3 ? blobs.yellow : f.dark && t > (f.blaze ? 0.72 : 0.62) ? blobs.brown : f.blaze && t > 0.5 && (f.dark || t > 0.64) ? blobs.red : blobs.orange;
  ctx.globalAlpha = Math.max(0, (t < 0.1 ? 0.75 + t * 2 : 0.92) * (1 - t * t * t));
  if (f.blaze && t < 0.26) {
    // white-hot where it leaves the goat's mouth
    ctx.drawImage(blobs.yellow, f.x - r * 1.18, f.y - r * 1.18, r * 2.36, r * 2.36);
    ctx.drawImage(blobs.core, f.x - r * 0.66, f.y - r * 0.66, r * 1.32, r * 1.32);
    return;
  }
  if (f.blaze && t < 0.55) {
    // with a bright yellow lick down the middle of the orange
    ctx.drawImage(spr, f.x - r, f.y - r, r * 2, r * 2);
    ctx.globalAlpha *= (0.55 - t) / 0.29;
    ctx.drawImage(blobs.yellow, f.x - r * 0.66, f.y - r * 0.66, r * 1.32, r * 1.32);
    return;
  }
  // teal laid over yellow turns green, so his goes by way of white heat: teal, then white, and only then fire
  if (f.hot && t < 0.17) {
    ctx.drawImage(blobs.plasma, f.x - r * 1.12, f.y - r * 1.12, r * 2.24, r * 2.24);
    ctx.drawImage(blobs.core, f.x - r * 0.72, f.y - r * 0.72, r * 1.44, r * 1.44);
  } else {
    ctx.drawImage(spr, f.x - r, f.y - r, r * 2, r * 2);
    if (f.hot && t < 0.34) {
      ctx.globalAlpha *= 1 - (t - 0.17) / 0.17;
      ctx.drawImage(blobs.core, f.x - r * 0.8, f.y - r * 0.8, r * 1.6, r * 1.6);
    }
  }
}

// A lot of fire is a lot of big see-through puffs on top of one another, which is slow to fill in. They are so soft
// that at half the sharpness they look the same, so past a certain number that is how they are drawn.
const FINE_FLAMES = 36;
let coarse = null;
function drawFlamesCoarse(ctx, flames, under) {
  const { width, height } = ctx.canvas;
  const w = Math.ceil(width / 2);
  const h = Math.ceil(height / 2);
  if (!coarse) coarse = document.createElement('canvas');
  if (coarse.width !== w || coarse.height !== h) {
    coarse.width = w;
    coarse.height = h;
  }
  const m = ctx.getTransform();
  const g = coarse.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, w, h);
  g.setTransform(m.a / 2, m.b / 2, m.c / 2, m.d / 2, m.e / 2, m.f / 2);
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const f of flames) {
    if (!!f.under !== under) continue;
    drawFlame(g, f);
    const r = flamePuff(f) * 1.2;
    x0 = Math.min(x0, f.x - r);
    y0 = Math.min(y0, f.y - r);
    x1 = Math.max(x1, f.x + r);
    y1 = Math.max(y1, f.y + r);
  }
  // only the part with fire in it is laid back over the field
  const px = Math.max(0, Math.floor((x0 * m.a + m.e) / 2));
  const py = Math.max(0, Math.floor((y0 * m.d + m.f) / 2));
  const pw = Math.min(w, Math.ceil((x1 * m.a + m.e) / 2)) - px;
  const ph = Math.min(h, Math.ceil((y1 * m.d + m.f) / 2)) - py;
  if (pw <= 0 || ph <= 0) return;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.drawImage(coarse, px, py, pw, ph, px * 2, py * 2, pw * 2, ph * 2);
  ctx.restore();
}

export function drawFlames(ctx, world, under) {
  if (!blob) blob = makeBlob();
  if (under) {
    drawZordGround(ctx, world);
    drawGatlingGround(ctx, world);
    drawGibbonGround(ctx, world);
    drawGatorGround(ctx, world);
    drawChimeraGround(ctx, world);
    drawDrillGround(ctx, world);
    drawBubbleGround(ctx, world);
    drawGenieGround(ctx, world);
    drawArmPools(ctx, world);
    drawDruidGround(ctx, world);
    drawGravityGround(ctx, world);
    drawVampireGround(ctx, world);
  }
  let many = 0;
  for (const f of world.flames) if (!!f.under === under) many++;
  if (many > FINE_FLAMES) drawFlamesCoarse(ctx, world.flames, under);
  else for (const f of world.flames) if (!!f.under === under) drawFlame(ctx, f);
  ctx.globalAlpha = 1;
  if (!under) {
    drawSpells(ctx, world);
    drawZordAir(ctx, world);
    drawGatlingAir(ctx, world);
    drawGibbonAir(ctx, world);
    drawGatorAir(ctx, world);
    drawChimeraAir(ctx, world);
    drawMalfAir(ctx, world);
    drawShieldAir(ctx, world);
    drawDrillAir(ctx, world);
    drawVoltAir(ctx, world);
    drawBubbleAir(ctx, world);
    drawMagicianAir(ctx, world);
    drawGenieAir(ctx, world);
    drawDruidAir(ctx, world);
    drawGravityAir(ctx, world);
    drawBardAir(ctx, world);
    drawVampireAir(ctx, world);
    drawSaltAir(ctx, world);
  }
}

// the Jet Trooper's rockets: a stubby grey rocket with a red nose (its fire trail is ordinary flame)
function drawRockets(ctx, world) {
  for (const k of world.rockets) {
    ctx.save();
    ctx.translate(k.x, k.y);
    ctx.rotate(Math.atan2(k.ty - k.sy, k.tx - k.sx));
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = '#15131b';
    ctx.fillStyle = '#6d7389';
    ctx.beginPath();
    ctx.roundRect(-5, -2.2, 8.4, 4.4, 1.4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e0523c';
    ctx.beginPath();
    ctx.moveTo(3.4, -2.2);
    ctx.quadraticCurveTo(9, 0, 3.4, 2.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4f6a62';
    ctx.beginPath();
    ctx.moveTo(-5, -2);
    ctx.lineTo(-7.6, -4.2);
    ctx.lineTo(-2.6, -2.2);
    ctx.moveTo(-5, 2);
    ctx.lineTo(-7.6, 4.2);
    ctx.lineTo(-2.6, 2.2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export function drawFx(ctx, dpr, sprites, world) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!blob) blob = makeBlob();

  // flamethrower fire (and the flames on burning units): soft blobs that begin as
  // small pale-yellow dots, swell into orange smudges, and end up charred brown
  drawFlames(ctx, world, false);
  drawRockets(ctx, world);
  drawMagicianPops(ctx, dpr, sprites, world);

  // bombs in the air: a round black bomb with a glint and a yellow fuse spark, looking bigger at the top of its arc,
  // with a small grey shadow sliding along the ground below
  for (const b of world.bombs) {
    const p = b.age / b.dur;
    const gx = lerp(b.x0, b.x1, p);
    const gy = lerp(b.y0, b.y1, p);
    ctx.fillStyle = 'rgba(80, 82, 94, 0.34)';
    ctx.beginPath();
    ctx.ellipse(gx, gy + FEET * 0.8, 2.2, 1.3, 0, 0, TAU);
    ctx.fill();
    const lift = 4 * p * (1 - p);
    const r = 2.3 + 1.4 * lift;
    ctx.save();
    ctx.translate(gx, gy - b.h * lift);
    ctx.rotate(b.age * b.spin);
    ctx.fillStyle = '#26252d';
    ctx.strokeStyle = '#0f0e14';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.arc(-r * 0.35, -r * 0.35, r * 0.24, 0, TAU);
    ctx.fill();
    ctx.fillStyle = (b.age * 18) % 2 < 1 ? '#ffd23f' : '#ffab2e';
    ctx.beginPath();
    ctx.arc(r * 0.85, -r * 0.85, r * 0.34, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // explosions, as in the original: a yellow flash with a pale halo, a flat lumpy orange disc that
  // darkens, then a beige smoke cloud that hangs about and fades slowly
  for (const e of world.blasts) {
    const age = e.age;
    const r = e.r * 1.28;
    const lumps = lumpsOf(e);
    if (age < 0.5) {
      const grow = 1 - (1 - Math.min(1, age / 0.36)) ** 2;
      const fire = age < 0.4 ? 1 : 1 - (age - 0.4) / 0.1;
      if (age < 0.09) {
        ctx.globalAlpha = 0.5;
        ctx.drawImage(softDisc('#fff3b0'), e.x - r * 0.75, e.y - r * 0.75, r * 1.5, r * 1.5);
      }
      drawCloud(ctx, e, lumps, softDisc(fireColor(age), 0.72), r, grow, 0.34 + 0.66 * grow, Math.max(0, fire) * (age < 0.1 ? 1 : 0.92), 0);
      if (age > 0.08 && age < 0.45) {
        const q = (age - 0.08) / 0.37;
        ctx.globalAlpha = 0.28 * (1 - q);
        ctx.strokeStyle = '#fff6cf';
        ctx.lineWidth = r * 0.1;
        ctx.beginPath();
        ctx.arc(e.x, e.y, r * (0.9 + 0.7 * q), 0, TAU);
        ctx.stroke();
      }
    }
    if (age > 0.36) {
      const k = (age - 0.36) / (e.life - 0.36);
      const a = Math.min(1, (age - 0.36) / 0.12) * 0.42 * (1 - k) ** 1.3;
      drawCloud(ctx, e, lumps, softDisc('#e2d9d5', 0.66), r, 1.05, 0.95 + 0.25 * k, a, (age - 0.36) * 5);
    }
  }
  ctx.globalAlpha = 1;

  // arrows in flight
  const arrow = sprites.archer.arrow;
  for (const a of world.arrows) {
    const p = Math.min(1, a.age / a.dur);
    const gx = lerp(a.x0, a.x1, p);
    const gy = lerp(a.y0, a.y1, p);
    if (a.kind === 'star') {
      if (a.age < 0) continue;
      // a four-pointed silver throwing star, spinning, with a shadow on the ground
      ctx.fillStyle = 'rgba(80, 82, 94, 0.3)';
      ctx.beginPath();
      ctx.ellipse(gx, gy + FEET * 0.8, 2.6, 1, 0, 0, TAU);
      ctx.fill();
      ctx.save();
      ctx.translate(gx, gy - 4 * a.h * p * (1 - p));
      ctx.rotate(a.age * 22);
      ctx.fillStyle = '#858a99';
      ctx.strokeStyle = '#3c3f4c';
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? 2.5 : 0.6;
        const ang = (i / 8) * TAU;
        if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
        else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7c8190';
      ctx.beginPath();
      ctx.arc(0, 0, 0.7, 0, TAU);
      ctx.fill();
      ctx.restore();
      continue;
    }
    // as measured in the original: the shadow is a soft grey dash sliding along the ground under the arrow, and the
    // arrow itself (red tail, brown shaft, grey point) tips over as it follows its high slow arc
    const ground = Math.atan2(a.y1 - a.y0, a.x1 - a.x0);
    ctx.strokeStyle = 'rgba(90, 92, 102, 0.34)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(gx - Math.cos(ground) * 4.2, gy + FEET * 0.8 - Math.sin(ground) * 4.2);
    ctx.lineTo(gx + Math.cos(ground) * 4.2, gy + FEET * 0.8 + Math.sin(ground) * 4.2);
    ctx.stroke();
    const slope = a.y1 - a.y0 - 4 * a.h * (1 - 2 * p);
    ctx.save();
    ctx.translate(gx, gy - 4 * a.h * p * (1 - p));
    ctx.rotate(Math.atan2(slope, a.x1 - a.x0));
    ctx.strokeStyle = '#7b5a3c';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-4.8, 0);
    ctx.lineTo(3.4, 0);
    ctx.stroke();
    ctx.fillStyle = '#e0403a';
    ctx.beginPath();
    ctx.moveTo(-6.8, 0);
    ctx.lineTo(-5, -1.8);
    ctx.lineTo(-3.2, 0);
    ctx.lineTo(-5, 1.8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a5d68';
    ctx.beginPath();
    ctx.moveTo(5.6, 0);
    ctx.lineTo(2.4, -1.6);
    ctx.lineTo(3.2, 0);
    ctx.lineTo(2.4, 1.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // headgear blown into the air
  for (const d of world.debris) {
    const sh = Math.max(0.35, 1 - d.z / 220);
    ctx.fillStyle = `rgba(0, 0, 0, ${0.2 * sh})`;
    ctx.beginPath();
    ctx.ellipse(d.x, d.y + FEET * 0.7, 9 * UNIT * sh, 3 * UNIT * sh, 0, 0, TAU);
    ctx.fill();
    ctx.save();
    ctx.translate(d.x, d.y + FEET * 0.7 - d.z);
    ctx.rotate(d.rot);
    ctx.scale(UNIT, UNIT);
    drawDrop(ctx, d.species);
    ctx.restore();
  }
}

// ------------------------------------------------------------- ground marks
// Headgear and stuck arrows left on the ground. They are small pre-drawn
// sprites that fade out and disappear after MARK_LIFE seconds.
export const MARK_LIFE = 9;
const MARK_FADE = 3;
const markSprites = new Map();

function markSprite(key, w, h, draw) {
  let m = markSprites.get(key);
  if (m) return m;
  const sc = 3;
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * sc);
  c.height = Math.ceil(h * sc);
  const g = c.getContext('2d');
  g.scale(sc, sc);
  g.translate(w / 2, h / 2);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  draw(g);
  m = { c, w, h };
  markSprites.set(key, m);
  return m;
}

// What a unit leaves on the ground when it dies.
export function dropMark(species, x, y) {
  return {
    spr: markSprite('drop-' + species, 44, 30, (g) => (EGG_DROPS[species] || ((h) => drawDrop(h, species)))(g)),
    x: x + (Math.random() - 0.5) * 22 * UNIT,
    y: y + (Math.random() - 0.5) * 8 * UNIT,
    rot: (Math.random() - 0.5) * 1.7,
    k: UNIT,
    age: 0,
  };
}

// An arrow that missed (or hit) stays stuck in the ground for a while.
export function arrowMark(a) {
  const spr = markSprite('arrow', 16, 8, (g) => {
    g.translate(4.5, 0);
    g.strokeStyle = '#6b5a44';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(-6, 0);
    g.lineTo(0, 0);
    g.stroke();
    g.fillStyle = '#d83a35';
    g.strokeStyle = '#8f1f1f';
    g.lineWidth = 0.6;
    g.beginPath();
    g.moveTo(-9, -2.2);
    g.lineTo(-4.5, -0.2);
    g.lineTo(-4.5, 0.2);
    g.lineTo(-9, 2.2);
    g.closePath();
    g.fill();
    g.stroke();
  });
  const rot = Math.atan2(a.y1 - a.y0 + 4 * a.h, a.x1 - a.x0);
  // the video's stuck arrows are tiny red-tipped sticks that are gone in about five seconds
  const k = K * 1.05;
  return {
    spr,
    x: a.x1 - Math.cos(rot) * 4.5 * k,
    y: a.y1 - Math.sin(rot) * 4.5 * k,
    rot,
    k,
    age: 0,
    life: 5,
    fade: 1.1,
  };
}

export function stepMarks(marks, dt) {
  let gone = false;
  for (const m of marks) {
    m.age += dt;
    if (m.age >= (m.life || MARK_LIFE)) gone = true;
  }
  return gone ? marks.filter((m) => m.age < (m.life || MARK_LIFE)) : marks;
}

export function drawMarks(ctx, dpr, marks) {
  for (const m of marks) {
    const a = 0.92 * Math.min(1, ((m.life || MARK_LIFE) - m.age) / (m.fade || MARK_FADE));
    if (a <= 0) continue;
    ctx.globalAlpha = a;
    ctx.setTransform(dpr * Math.cos(m.rot) * m.k, dpr * Math.sin(m.rot) * m.k, -dpr * Math.sin(m.rot) * m.k, dpr * Math.cos(m.rot) * m.k, m.x * dpr, m.y * dpr);
    ctx.drawImage(m.spr.c, -m.spr.w / 2, -m.spr.h / 2, m.spr.w, m.spr.h);
  }
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------- palette icons
// [canvas width in art px, body x, body y, drawing]
// The robots all share one frame, so their bodies come out the same size in the same spot. (It is the widest and
// tallest of them that it has to hold: the Gatling's barrels, the Jet's fin, the Malfunction's aerial.)
const BOT_ICON = [96, 42.5, 44.5];
// (the MechaZaur's horns and tail need a little more room: a bit smaller, standing on the same ground)
const ZORD_ICON = [108, 52.5, 54];
// The magic eggs are the same build as the robots, so they are framed the same and come out the same size. (Just a hair
// lower, to find room for their tall hats.)
const MAGIC_ICON = [96, 42.5, 45];
const ICONS = {
  jettrooper: [...BOT_ICON, (g, S) => {
    g.save();
    g.scale(K, K);
    trooperEyes(g, { lx: 0.7, ly: 0.2 });
    g.restore();
    g.translate(8 * K, 12 * K);
    g.rotate(0.2);
    drawLayer(g, S.gunLoaded);
  }],
  juggernaut: [104, 52, 68, null],
  malftrooper: [...BOT_ICON, null],
  shieldtrooper: [...BOT_ICON, null],
  drilltrooper: [...BOT_ICON, null],
  volttrooper: [...BOT_ICON, (g, S) => {
    g.save();
    g.scale(K, K);
    trooperEyes(g, { lx: 0.7, ly: 0.2 });
    g.restore();
    g.translate(8 * K, 12 * K);
    g.rotate(0.2);
    drawLayer(g, S.gun);
  }],
  magnettrooper: [...BOT_ICON, (g, S) => {
    g.save();
    g.scale(K, K);
    trooperEyes(g, { lx: 0.7, ly: 0.2 });
    g.restore();
    g.translate(9 * K, 12 * K);
    g.rotate(-0.12);
    drawLayer(g, S.magnet);
  }],
  gatlingtrooper: [...BOT_ICON, (g, S) => {
    g.save();
    g.scale(K, K);
    drawGatlingBelt(g, 0);
    g.translate(10.6 * (GATLING_WIDE - 1), 0);
    trooperEyes(g, { lx: 0.7, ly: 0.2 });
    g.restore();
    g.translate(6 * K, 13 * K);
    g.rotate(0.16);
    g.save();
    g.scale(K, K);
    drawGatlingBarrels(g, 0.5, 0);
    g.restore();
    drawLayer(g, S.gun);
    drawLayer(g, S.hand);
  }],
  gibbondore: [116, 50.5, 61.9, null],
  gandalligator: [102, 47, 50, null],
  chimera: [176, 88, 124, null],
  mechazord: [...ZORD_ICON, null],
  trooper: [...BOT_ICON, (g, S) => {
    g.save();
    g.scale(K, K);
    trooperEyes(g, { lx: 0.7, ly: 0.2 });
    g.restore();
    g.translate(8 * K, 12 * K);
    g.rotate(0.2);
    drawLayer(g, S.gun);
  }],
  flamethrower: [84, 34, 39, (g, S) => {
    g.translate(8 * K, 11 * K);
    g.rotate(0.03);
    drawLayer(g, S.gun);
  }],
  roman: [84, 32, 39, (g, S) => {
    g.translate(5.4 * K, 23.3 * K);
    g.rotate(-1.32);
    drawLayer(g, S.spear);
  }],
  grenadier: [84, 32.3, 39, (g, S) => {
    g.translate(17 * K, 12 * K);
    drawLayer(g, S.bombLit);
  }],
  archer: [84, 30, 39, (g, S) => {
    g.translate(24 * K, 6 * K);
    drawLayer(g, S.bow);
    g.translate(-1 * K, 0);
    g.scale(0.85, 0.85);
    drawLayer(g, S.arrow);
  }],
  cavalry: [84, 41, 39, null],
  cowboy: [84, 33, 39, (g, S) => {
    g.translate(11 * K, 16.5 * K);
    g.rotate(-0.05);
    g.scale(0.78, 0.78);
    drawLayer(g, S.pistol);
  }],
  ninja: [84, 32, 39, (g, S) => {
    g.translate(14 * K, 10 * K);
    g.rotate(-0.8);
    drawLayer(g, S.katana);
  }],
  // (a wider, taller picture than the rest, as King Dracula's is: his girth and his hat)
  moneyman: [103, 50, 53, (g, S) => {
    g.save();
    g.translate(1 * K, -18 * K);
    g.rotate(-0.05);
    drawLayer(g, S.hat);
    g.restore();
    g.translate(26 * K, 9 * K);
    g.rotate(0.1);
    drawLayer(g, S.staff);
  }],
  zombie: [84, 33, 39, () => {}],
  saltbeard: [...MAGIC_ICON, (g, S) => {
    g.translate(21 * K, 9 * K);
    g.rotate(0.5);
    drawLayer(g, S.cutlass);
  }],
  skeleton: [84, 33, 39, (g, S) => {
    g.translate(14 * K, 11 * K);
    g.rotate(-0.8);
    drawLayer(g, S.sword);
  }],
  mage: [...MAGIC_ICON, (g, S) => {
    g.translate(14 * K, 29 * K);
    g.rotate(0.12);
    drawLayer(g, S.staff);
  }],
  bubblewitch: [96, 42.5, 45.7, (g, S) => { // (the very tip of her hat needs a fraction more)
    g.translate(15 * K, 29 * K);
    g.rotate(0.16);
    drawLayer(g, S.wand);
    // two bubbles it has just blown
    drawSoap(g, 9.4 * K, -(WITCH_WAND + 9) * K, 7 * K, 0, 1, 2 * K);
    drawSoap(g, 17 * K, -(WITCH_WAND - 11) * K, 4.2 * K, 0, 1, 1.7 * K);
  }],
  magician: [...MAGIC_ICON, (g, S) => {
    g.translate(19 * K, 10 * K);
    g.rotate(0.35);
    drawLayer(g, S.wand);
  }],
  genie: [96, 43.8, 45, () => {}],
  pantheon: [100, 47, 53, () => {}],
  limpy: [89, 44.5, 38.5, () => {}],
  pheonix: [118, 56, 44, () => {}], // (his body alone, as Fortune's and Limpy's pictures are)
  fortune: [96, 46, 50, () => {}], // (his body alone, as Limpy's picture is, without his hands)
  goalie: [95, 41, 43, (g, S) => goalieStick(g, S, stickPose({}))], // (framed so that his feet and the blade are all in)
  // (framed closer than King Dracula, who has wings and a crown to fill it, so that the two come out the same size)
  snoozalot: [87, 34, 41, (g, S) => {
    g.save();
    g.translate(CAP_AT[0] * K, CAP_AT[1] * K);
    drawLayer(g, S.cap);
    g.restore();
    g.translate(21 * K, 12 * K);
    g.rotate(0.3);
    drawLayer(g, S.post);
  }],
  // (framed just as King Dracula is, so that the two come out the same size; the staff drawn a little smaller to fit)
  gizard: [104, 46, 52, (g, S) => {
    g.translate(27 * K, 9 * K);
    g.scale(0.86, 0.86);
    gizardStaff(g, S, 0, 0, 0.08, 0.6);
  }],
  gravity: [...MAGIC_ICON, (g) => {
    drawStone(g, -25 * K, 15 * K, 3.2 * K, 0.5, 0);
    drawStone(g, 15 * K, 24 * K, 2.8 * K, 2.1, 1);
    drawOrb(g, 33.5 * K, 1 * K, 7.2 * K, 0.4);
  }],
  bard: [...MAGIC_ICON, (g, S) => {
    g.save();
    g.translate(LUTE_AT[0] * K, LUTE_AT[1] * K);
    g.rotate(-0.6);
    drawLayer(g, S.lute);
    g.restore();
    drawNote(g, 36 * K, -16 * K, 0.66, 1, NOTE_COLOURS[0], 0.15);
    drawNote(g, 29 * K, -31 * K, 0.52, 0, NOTE_COLOURS[1], -0.2);
  }],
  vampire: [...MAGIC_ICON, (g) => {
    drawBat(g, 33 * K, -17 * K, 0.34, 1.2);
    drawBat(g, 24 * K, -32 * K, 0.25, 2.6);
  }],
  // (a wider, taller picture than the rest: his wings and crown)
  kingdracula: [104, 46, 52, (g, S) => {
    g.translate(24 * K, 26 * K);
    g.rotate(0.1);
    drawLayer(g, S.scepter);
  }],
  druid: [...MAGIC_ICON, (g, S) => {
    g.translate(21 * K, 29 * K);
    g.rotate(0.15);
    drawLayer(g, S.staff);
  }],
  necromancer: [128, 54, 68, (g, S) => {
    g.translate(25 * K, 0);
    drawLayer(g, S.staff);
  }],
  knight: [84, 34, 39, (g, S) => {
    g.translate(8 * K, 12 * K);
    g.rotate(-0.95);
    drawLayer(g, S.lance);
  }],
};

// The Bestiary's secret, before he is found: King Dracula's own picture as one flat black shape.
export function paintKingShadow(canvas, sprites, species = 'kingdracula') {
  paintUnitIcon(canvas, sprites, species);
  const g = canvas.getContext('2d');
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#0d0c12';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.globalCompositeOperation = 'source-over';
}

export function hasIcon(species) {
  return species in ICONS || CREATURE_IDS.includes(species);
}

export function paintUnitIcon(canvas, sprites, species) {
  if (CREATURE_IDS.includes(species)) {
    paintCreatureIcon(canvas, sprites, species);
    return;
  }
  const [w, ox, oy, extra] = ICONS[species];
  const S = sprites[species];
  const g = canvas.getContext('2d');
  const m = canvas.width / (w * K);
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.save();
  g.translate((ox * canvas.width) / w, (oy * canvas.width) / w);
  g.scale(m, m);
  if (species === 'magnettrooper') drawWizardCape(g, 0.25, 0, MAGNET_CAPE);
  if (species === 'trooper' || species === 'volttrooper' || species === 'magnettrooper' || species === 'jettrooper' || species === 'gatlingtrooper' || species === 'drilltrooper') drawLayer(g, S.pack);
  if (species === 'shieldtrooper') {
    drawLayer(g, S.pack);
    drawLayer(g, S.feet[0]);
  }
  // (the two with their own sort of legs get the same shadow under them as the rest stand on)
  if (species === 'malftrooper' || species === 'mechazord') {
    g.save();
    g.translate(1 * K, 28 * K);
    drawLayer(g, S.shade);
    g.restore();
  }
  if (species === 'malftrooper') {
    drawLayer(g, S.pack);
    for (const [layer, x, y, turn] of [[S.badFoot, -7, 25.8, 0.2], [S.foot, 9.5, 25.7, 0]]) {
      g.save();
      g.translate(x * K, y * K);
      g.rotate(turn);
      drawLayer(g, layer);
      g.restore();
    }
  }
  if (species === 'gatlingtrooper') {
    g.save();
    g.scale(K, K);
    drawGatlingDrum(g, 0);
    g.restore();
  }
  if (species === 'mechazord') {
    drawZordLeg(g, 1, {});
    g.save();
    g.translate(0, -ZORD_LIFT * K);
    drawZordTail(g, zordTail(0, 0, 0, null));
    drawZordRig(g, S, ZORD_STILL, (c, layer) => {
      if (layer === 'eye') zordLook(c, { lx: 0.7, ly: 0.2 });
    });
    g.restore();
    drawZordLeg(g, 0, {});
  } else if (species === 'gibbondore') {
    drawGibbonStill(g, S);
  } else if (species === 'gandalligator') {
    drawGatorStill(g);
  } else if (species === 'chimera') {
    drawChimeraStill(g);
  } else if (species === 'drilltrooper') {
    drawLayer(g, S.feet[0]); // his legs, and the shadow that comes with them
    drawLayer(g, S.torso);
    g.save();
    g.scale(K, K);
    trooperEyes(g, { lx: 0.7, ly: 0.2 });
    drawDrillLamp(g);
    g.translate(9, 12);
    g.rotate(0.2);
    drawDrillArm(g, 0);
    g.restore();
  } else if (species === 'shieldtrooper') {
    drawLayer(g, S.torso);
    g.save();
    g.scale(K, K);
    trooperEyes(g, { lx: 0.7, ly: 0.2 });
    g.restore();
    drawLayer(g, S.cap);
    g.save();
    g.translate(19 * K, 11 * K);
    drawLayer(g, S.arm);
    g.restore();
  } else if (species === 'malftrooper') {
    drawLayer(g, S.torso);
    g.save();
    g.scale(K, K);
    trooperEyes(g, { lx: 0.7, ly: 0.2 });
    g.restore();
    drawLayer(g, S.cap);
  } else if (species === 'juggernaut') {
    drawJugRig(g, S, JUG_REST, () => jugEye(g, { lx: 0.7, ly: 0.2 }));
  } else if (species === 'cavalry') {
    drawLayer(g, S.shadow);
    drawLayer(g, S.horse[4]);
    g.save();
    g.translate(-8 * K, -18 * K);
    g.scale(1.12, 1.12);
    drawLayer(g, S.rider);
    g.restore();
    g.translate(-3 * K, -14 * K);
    g.rotate(-0.64);
    g.scale(0.7, 0.7);
    drawLayer(g, S.lance);
  } else if (species === 'limpy') {
    // (as he is in the game, side on: his shadow, his feet and his body. No hands or scythes: they would make him tiny here)
    drawLimpyShadow(g, 0);
    drawLimpyHang(g, 0, 0, 0);
    drawLayer(g, S.torsoSide[0]);
  } else {
    drawLayer(g, S.feet[0]);
    if (species === 'mage') drawWizardCape(g, 0.2, 0);
    if (species === 'bubblewitch') drawWizardCape(g, 0.2, 0, WITCH_CAPE);
  if (species === 'magician') drawWizardCape(g, 0.2, 0, MAGICIAN_CAPE);
    if (species === 'druid') drawWizardCape(g, 0.2, 0, DRUID_CAPE);
    if (species === 'gravity') drawWizardCape(g, 0.2, 0, GRAVITY_CAPE);
    if (species === 'bard') drawWizardCape(g, 0.2, 0, BARD_CAPE);
    if (species === 'vampire') drawWizardCape(g, 0.35, 0, VAMP_CAPE);
    if (species === 'kingdracula') {
      drawLayer(g, S.wings);
      drawWizardCape(g, 0.35, 0, KING_CAPE);
    }
    if (species === 'pantheon') {
      drawLayer(g, S.cape);
      pantheonFlame(g, S, 0.4, 0.04);
    }
    drawLayer(g, S.torso);
    if (species === 'pantheon') pantheonSword(g, S, 0.07);
    extra(g, S);
  }
  g.restore();
}
