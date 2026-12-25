export const TAU = Math.PI * 2;

// Units are drawn from "art" coordinates (a ~92x82 reference sprite,
// origin at the body centre) and scaled to the board by K.
export const K = 0.31;
// Sizes below were tuned at K = 0.62; UNIT rescales them with the sprite.
export const UNIT = K / 0.62;
// Pixel distances below were tuned when units were bigger (K = 0.56).
const R = K / 0.56;
export const PIVOT = { x: 7 * K, y: 12 * K }; // where the soldier's rifle swings from, facing right
export const MUZZLE_LEN = 38 * K; // pivot to the end of the barrel
export const ZAP_TIME = 0.85; // how long a robot in water stands crackling before he drops
export const FEET = 25 * K; // ground contact, below the body centre

// Standing around, a soldier faces the viewer with the rifle held upright
// at their side and their eyes wandering; it swings down to aim at a target.
export const IDLE_PIVOT = { x: -19 * K, y: 14 * K };
export const IDLE_AIM = -1.9; // standing around the rifle is held upright against the back, barrel leaning away
// How often each gaze is picked while idle: right, up, up-left, up-right, left.
export const GAZE_WEIGHTS = [0.1, 0.4, 0.2, 0.2, 0.1];

// Team battle only: a team is shown by a coloured circle under the feet,
// never by recolouring the unit itself.
export const TEAMS = {
  red: { id: 'red', label: 'Red', ring: '#ef4444', ringDark: '#b42323' },
  blue: { id: 'blue', label: 'Blue', ring: '#2f6bf0', ringDark: '#1f46a8' },
};

// A mid-range skirmisher: walks toward the enemy while firing short rifle
// bursts, no setup delay. Distances are CSS pixels, times are seconds.
export const SOLDIER = {
  kind: 'rifle',
  hp: 100,
  radius: 11 * UNIT,
  sep: 17 * UNIT,
  speed: 71, // about 105 screen px a second, measured off the original
  sight: 360,
  range: 290,
  holdDist: 120,
  kite: 55,
  // one shot at a time, about every 1.7 seconds, as in the original
  burst: 1,
  burstGap: 0.1,
  cooldownMin: 1.4,
  cooldownMax: 2,
  damage: 34,
  bulletSpeed: 510, // 13.5 screen px a frame in the original
  bulletRange: 380,
  spread: 0.06,
  pivot: PIVOT,
  muzzleLen: MUZZLE_LEN,
};

// Walks until an enemy is inside its very long range, then drops prone,
// paints a red laser on the target and fires one near-instant shot that
// punches through a second enemy. If someone gets close it stands up and
// hip-fires instead.
export const SNIPER = {
  kind: 'sniper',
  hp: 100,
  radius: 11 * UNIT,
  sep: 13 * UNIT,
  speed: 36,
  sight: 560,
  range: 520,
  closeDist: 150,
  dropTime: 0.5,
  riseTime: 0.4,
  aimTime: 0.7,
  cooldownMin: 1.7,
  cooldownMax: 2.6,
  damage: 50, // four hits kill a Roman in the original
  pierce: 2,
  spread: 0.008,
  hipCooldown: 1.3,
  hipDamage: 34,
  pivot: { x: 7.8 * K, y: 14.3 * K },
  muzzleLen: 45 * K,
  // lying down: the whole body points at the target
  prone: { cy: 12 * K, mx: 52 * K, my: 6.4 * K },
};

// Robo Trooper: a stocky walking armour with a big rifle. Slower and far tougher than a soldier, firing in threes.
export const TROOPER = {
  ...SOLDIER,
  robot: true, // water short-circuits him
  hp: 170, // a soldier has 100
  radius: 11 * UNIT, // drawn at the same size as the army
  sep: 17 * UNIT,
  speed: 48,
  sight: 400,
  range: 300,
  holdDist: 150,
  burst: 3,
  burstGap: 0.12,
  cooldownMin: 1.2,
  cooldownMax: 1.8,
  damage: 16, // three a volley: a bit more than a soldier does over the same time
  spread: 0.07,
  pivot: { x: 8 * K, y: 11 * K }, // where he holds his blaster
  muzzleLen: 39 * K,
  kick: true, // he rocks back with every round
  casing: true, // and spits out shells
  explodes: true, // and goes to pieces when he dies
  boom: 15,
  thrusters: 'walk',
};

// Malfunction Trooper: a Robo Trooper half blown to bits, with no gun. All he does is limp into the biggest crowd of
// enemies he can find and blow up. Shot down on the way, he blows up where he drops (water just shorts him out).
export const MALF = {
  ...TROOPER,
  kind: 'malf',
  hp: 600, // a Robo Trooper has 170: he has to last long enough to get there
  armor: 0.65, // and shots mostly go into holes that are already there
  speed: 30,
  stride: 14.8, // how far one whole limping step takes him (his feet reach just far enough to match it, so they never slide)
  burst: 0,
  kick: false,
  casing: false,
  noDrop: true,
  thrusters: undefined, // his are broken
  boom: 20,
  // his bomb. radius: how far the blast reaches; damage: at the middle of it (less further out); wind: seconds he stands
  // shaking before it goes; crowd: how close together enemies count as one group; rush: this close to them he breaks into
  // a frantic hobble, `hurry` times as fast, since many back away from anyone coming at them
  bomb: { radius: 68, damage: 220, knock: 460, wind: 0.65, crowd: 46, rush: 125, hurry: 1.75 },
  parts: ['botplate', 'botplate', 'botplate', 'botpod', 'botlens', 'malftrooper'],
};

// Shield Trooper: he marches at the front behind a see-through energy shield that stops bullets, arrows (and throwing
// stars) and rockets, so that those behind him are covered. Up close he charges with it and shoves people back. Enough
// hits shatter it, and he backs off until it comes up again. Only the front is covered; blasts, fire, magic and blows
// get through.
export const SHIELD = {
  ...TROOPER,
  kind: 'shield',
  hp: 380,
  armor: 0.85,
  speed: 46,
  sight: 460,
  range: 0,
  burst: 0,
  kick: false,
  casing: false,
  noDrop: true,
  boom: 16,
  ring: 1.15,
  // the shield. hp: what it takes to shatter it; ahead: how far in front of him it stands; half: half of how far it
  // reaches up and down the field; recharge: seconds before it is back. The charge: rushFrom: how near someone must be;
  // rushTime / rushSpeed: how long and fast; every: seconds between; shove: how hard it throws; bash: damage.
  // keepOff: with no shield, how far he tries to stay from them
  guard: { hp: 440, ahead: 15, half: 19, recharge: 5.5, rushFrom: 62, rushTime: 0.34, rushSpeed: 200, every: 2.6, shove: 360, bash: 16, keepOff: 200 },
  parts: ['botplate', 'botplate', 'botpod', 'botpod', 'botlens', 'shieldtrooper'],
};

// Gatling Trooper: between the Jet Trooper and MechaZaur. A heavier Robo Trooper whose rotary cannon pours out a long
// stream of rounds, then winds down for a moment. He doesn't back away from anyone.
export const GATLING = {
  ...TROOPER,
  hp: 520,
  radius: 12 * UNIT,
  sep: 19 * UNIT,
  speed: 40,
  sight: 440,
  range: 300,
  holdDist: 160,
  kite: 0,
  burst: 22,
  burstGap: 0.065,
  cooldownMin: 1.2,
  cooldownMax: 1.7,
  damage: 9,
  spread: 0.1,
  armor: 0.85,
  scale: 1, // the same size as the army
  rapid: true, // a rotary cannon: tracers, and his own muzzle and shell effects (gatlingfx.js)
  casing: false,
  noDrop: true,
  ring: 1.1,
  pivot: { x: 6 * K, y: 13 * K }, // where he holds his cannon
  muzzleLen: 45 * K,
  boom: 19,
  parts: ['botplate', 'botplate', 'botpod', 'botpod', 'gatlingbarrel', 'trooper'],
};

// Robot Juggernaut: a broad armoured brute with great iron fists. He wades in and brings his fists down, flattening everyone
// near where they land. Bullets and arrows only do part of their damage, and nothing knocks him back.
export const JUGGERNAUT = {
  kind: 'jugger',
  robot: true,
  hp: 480,
  radius: 17 * UNIT,
  scale: 1.36, // well bigger than Robo Trooper, and built much broader
  jets: [[-46, -30], [-45, -4]], // his thruster pack, on the back of the hump
  bulk: 1,
  sep: 30 * UNIT,
  speed: 48,
  // riflemen back away from him, so now and then he fires his thrusters to catch up
  charge: { time: 0.85, boost: 2.7, rest: 1.2, from: 30 },
  sight: 560,
  reach: 24, // from his middle to the edge of whoever he's punching
  windup: 0.5,
  recover: 0.45,
  rest: 0.45,
  damage: 60, // two punches fell a soldier
  slamAt: 19, // how far in front of him the punch lands
  slamRadius: 14,
  slam: { every: 3, radius: 19 }, // every third blow is both fists at once, and lands wider
  lunge: 95, // how fast he throws himself into a punch
  knock: 70,
  armor: 0.75,
  noDrop: true,
  explodes: true, // goes to pieces like Robo Trooper
  boom: 15,
  thrusters: 'boost',
  parts: ['botplate', 'botplate', 'botpod', 'jugfist', 'juggernaut'],
  ring: 1.8,
  pivot: { x: 0, y: 0 },
  muzzleLen: 0,
};

// The Drill Trooper (drill.js): tunnels under the ground to come up behind the enemy
export const DRILL = {
  ...TROOPER,
  kind: 'drill',
  hp: 280,
  armor: 0.9,
  speed: 52,
  sight: 520,
  range: 0,
  burst: 0,
  kick: false,
  casing: false,
  noDrop: true,
  boom: 16,
  // first: seconds before his first dig; cooldown: while the drill cools afterwards; time: going down; speed: under the
  // ground; longest: he comes up after this long whatever happens; minDist: nearer than this he just walks; behind: how
  // far past them he comes up; popTime: bursting out; popRadius / popDamage / popKnock: what that does to those around
  dig: { first: 1.1, cooldown: [6.5, 8], time: 0.6, speed: 125, longest: 3.2, minDist: 55, behind: 13, popTime: 0.5, popRadius: 30, popDamage: 28, popKnock: 300 },
  // up close: one bite of the drill every `every` seconds. reach: how far past touching
  jab: { reach: 13, every: 0.24, damage: 12 },
  parts: ['botplate', 'botplate', 'botpod', 'botpod', 'botlens', 'drilltrooper'],
};

// Volt Trooper (volt.js): a Robo Trooper with a pair of coils on his back. His lightning leaps from one enemy to the next,
// and he strings a live line to a friendly robot that shocks any enemy crossing it. (In free-for-all only other Volt
// Troopers are on his side.)
export const VOLT = {
  ...TROOPER,
  kind: 'volt',
  hp: 300,
  speed: 48,
  sight: 400,
  range: 190,
  holdDist: 155,
  keepOff: 70, // anything nearer than this he backs away from
  burst: 0,
  kick: false,
  casing: false,
  noDrop: true,
  boom: 15,
  pivot: { x: 8 * K, y: 11 * K }, // where he holds his rod
  muzzleLen: 34 * K,
  // the chain. cooldown: seconds between strikes; wind: seconds the coils charge first; damage: to the first one it
  // hits, and each one after takes `keep` times as much; jumps: how many more it goes on to, each within `leap` of the
  // last; hop: seconds it takes over each jump
  zap: { cooldown: [1.2, 1.6], wind: 0.4, damage: 38, keep: 0.76, jumps: 3, leap: 55, hop: 0.07 },
  // the line. reach: how far apart the two ends may be; damage: to an enemy crossing it, no oftener than every `every`
  // seconds however many lines they are in; wide: how near it they must be (beyond their own size); apart: how far two
  // Volt Troopers try to spread out, to stretch it
  link: { reach: 175, damage: 13, every: 0.4, wide: 3, apart: 85 },
  parts: ['botplate', 'botplate', 'botpod', 'botpod', 'botlens', 'volttrooper'],
};

// Magnet Trooper: second only to MechaZaur among the robots, and master of metal. All he fights with is what he takes
// (see magnet.js): other people's weapons, and other robots. Fire, magic and poison get straight through.
export const MAGNET = {
  ...TROOPER,
  kind: 'magnet',
  hp: 1500,
  armor: 0.85,
  speed: 40,
  sight: 460,
  range: 240,
  burst: 0,
  kick: false,
  casing: false,
  noDrop: true,
  boom: 18,
  ring: 1.15,
  magnet: {
    hold: 140, // as near as he walks to them
    tooClose: 62, // and nearer than this he backs off
    // taking weapons. reach: how far; every: seconds between pulls; most: hands emptied by one pull; tug: seconds of
    // tug-of-war before it rips free; fly: seconds it takes to reach him
    take: { first: 0.3, every: [1.5, 2.1], reach: 220, most: 10, tug: 0.34, fly: 0.36 },
    max: 40, // the most weapons he can hold
    fire: 8, // how many guns he can work at full speed: with more, each waits longer for its turn
    recall: 0.35, // seconds a knocked-down weapon lies there before he calls it back
    // arrows, stars, bombs and rockets (never bullets). reach: how near him they must pass; rate: how much he can catch
    // a second (an arrow counts 1, a bomb 2); burst: how much at once; hold: seconds he holds them there before they
    // go back
    catch: { reach: 46, rate: 8, burst: 12, most: 18, hold: 2.2, power: 0.9 },
    blades: { range: 170, cooldown: [1.2, 1.9], damage: 28, speed: 360 },
    // the block that stops shots. from: the fewest weapons that make one; share / most: how much of what he holds goes
    // into it; reach: how far out from him it stands; slide: how far up or down it goes; speed: how fast it moves there;
    // wear: the punishment that knocks a weapon out of it
    block: { from: 4, share: 0.55, most: 18, reach: 31, slide: 26, speed: 200, wear: 340 },
    gap: 0.8, // the breath he takes between one great stroke and the next
    // (each great stroke: `first`, seconds before it can first be made; `cooldown`, between one and the next)
    // crushing. want: how much he likes to have for it (a robot counts 3), or less after `patience` seconds with no more
    // to take; base + per x metal: what each blow does (a gun is about 3, a robot `bot`); hang: seconds the pile is held
    // over them before each blow; strikes: how many blows each shape deals
    crush: { want: 6, patience: 3.5, first: 5.5, cooldown: [5, 7], range: 260, speed: 300, hang: 0.45, strikes: { ball: 5, block: 4, clap: 3 }, base: 24, per: 3.2, cap: 180, knock: 300, bot: 9 },
    // the robots in his power. reach / most / max: how far, how many at a go and at once; every `cooldown` seconds one
    // he has had at least `hold` seconds is flung and hauled back: hit and radius, what it does where it lands; self:
    // what it does to the one flung; pounded: what each blow of a pile does to one packed into it; crumple: after how
    // long one is crushed to a cube, how long that takes, and the most cubes he keeps
    control: { reach: 230, most: 3, max: 6, rise: 0.4, range: 270, hold: 3, cooldown: [2.8, 3.8], speed: 330, hit: 80, radius: 30, self: 36, pounded: 14, crumple: { after: 11, time: 1.2, most: 3 } },
    // Gunpoint. need: guns; foes: enemies in range; bunch: how far round the middle one the ring takes in; most: guns in
    // the ring; out / cock: seconds to get there and to cock; rounds of fire, `every` seconds apart
    squad: { need: 4, foes: 2, range: 260, bunch: 56, most: 22, out: 0.6, cock: 1.15, rounds: 4, every: 0.45, first: 1.3, cooldown: [10, 13] },
    // Iron Fist. need: weapons; punches in a row; reach: how wide the knuckles hit; base + per x metal: each punch
    fist: { need: 8, range: 250, form: 0.65, wind: 0.5, speed: 470, punches: 4, reach: 27, base: 45, per: 2.2, cap: 200, knock: 520, first: 2.4, cooldown: [10, 13] },
    // Steel Rain. each weapon does base + per x its metal where it comes down; stuck: seconds they stand in the ground
    rain: { need: 6, foes: 2, range: 280, most: 26, height: 135, rise: 0.55, poise: 0.8, reach: 13, base: 22, per: 9, stuck: 1.3, first: 3.4, cooldown: [10, 13] },
    // Iron Binds. each: weapons round each one; most: how many at once; hold: seconds in the air, squeezed every `every`
    bind: { range: 250, each: 4, most: 3, wrap: 0.4, hold: 4.6, every: 0.9, squeeze: 16, hurl: 0.34, self: 55, others: 55, radius: 32, first: 2.6, cooldown: [7, 9] },
    // the storm. need: metal (a robot counts 3); foes: enemies close by (`near` beyond its edge)
    storm: { need: 8, foes: 2, near: 54, first: 6, cooldown: [14, 18], time: 4.4, radius: 90, every: 0.32, base: 5, per: 0.8, cap: 24 },
    // hoisting the other metal enemies, and pounding them up and down `blows` times. self: what each blow does to them;
    // others: to those they land on
    slam: { reach: 180, first: 2, cooldown: [6, 8], lift: 0.5, carry: 0.6, poise: 0.28, drop: 0.16, blows: 3, height: 38, self: 62, others: 55, radius: 34 },
    // the weapons round him take the blows. per: share stopped by each one; most: the most they stop; knock: a blow
    // this big knocks one away
    guard: { per: 0.045, most: 0.72, knock: 160 },
  },
  parts: ['botplate', 'botplate', 'botpod', 'botpod', 'botlens', 'magnettrooper'],
};

// Jet Trooper: between the two. One rocket at a time with a long reload, and every so often he takes off on his
// jetpack and fights from the air for a few seconds.
export const JETTROOPER = {
  ...SOLDIER,
  robot: true,
  kind: 'jet',
  hp: 260,
  radius: 11 * UNIT,
  sep: 18 * UNIT,
  speed: 46,
  sight: 460,
  range: 300,
  holdDist: 175,
  cooldownMin: 3, // much slower to reload than Robo Trooper
  cooldownMax: 3.8,
  damage: 75,
  blast: 22,
  rocketSpeed: 250,
  spread: 0.05,
  armor: 0.9,
  scale: 1, // the same size as the army
  fly: { time: 3.2, rest: 5, height: 28, boost: 1.8 },
  pivot: { x: 8 * K, y: 10 * K }, // where he holds his launcher
  muzzleLen: 38.3 * K,
  kick: true,
  casing: false,
  noDrop: true,
  explodes: true,
  boom: 15,
  parts: ['botplate', 'botpod', 'botpod', 'jettrooper'],
};

const BODY = { radius: 11 * UNIT, sep: 17 * UNIT }; // crowds spread to about 14 screen px between bodies, as in the original

// The flamethrower: a firefighter-style trooper with a fuel tank on his back who hoses a jet of fire.
// Anyone it touches catches fire and keeps burning.
export const FLAMETHROWER = {
  kind: 'flame',
  hp: 120,
  ...BODY,
  speed: 64, // about 95 screen px a second in the original
  sight: 340,
  range: 100,
  holdDist: 90,
  dps: 30,
  cone: 0.32,
  burnTime: 3,
  burnDps: 9,
  onTime: 1.5,
  offTime: 1.1,
  pivot: { x: 8 * K, y: 11 * K },
  muzzleLen: 46 * K,
};

// Walks up to melee range, shield up (it blunts bullets and arrows), and
// jabs with a long spear.
export const ROMAN = {
  kind: 'melee',
  hp: 180, // about ten soldier bullets, counted in the original
  ...BODY,
  speed: 36, // about 58 screen px a second, measured off the original
  sight: 320,
  reach: 36 * R,
  damage: 30,
  atkTime: 0.45,
  cooldownMin: 0.7,
  cooldownMax: 1.1,
  armor: 0.5,
  formation: true, // painted Romans snap into a rectangular block and march as one
  weapon: 'spear',
  pivot: { x: 4 * K, y: 12 * K },
};

// Lobs bombs in a high arc; a blast knocks units back and sends the
// helmets of the fallen flying.
export const GRENADIER = {
  kind: 'grenade',
  hp: 95,
  ...BODY,
  speed: 57, // about 85 screen px a second in the original
  sight: 360,
  range: 270,
  minRange: 70 * R,
  holdDist: 150,
  damage: 52,
  blastRadius: 22,
  // the original grenadier is slow: a throw roughly every five and a half seconds
  cooldownMin: 4.6,
  cooldownMax: 5.8,
  throwTime: 0.4,
  pivot: { x: 17 * K, y: 14 * K },
};

// Stays well back and shoots arcing arrows that stick in the ground.
export const ARCHER = {
  kind: 'archer',
  hp: 75,
  ...BODY,
  speed: 68, // about 100 screen px a second in the original
  sight: 540,
  range: 270, // they walk up to about 375 screen px from the target before drawing, as in the original
  minRange: 70 * R,
  holdDist: 233,
  drawTime: 1.1,
  cooldownMin: 0.25,
  cooldownMax: 0.6,
  damage: 45, // eight arrows kill a Roman in the original
  arrowSpeed: 162, // about 260 screen px a second in the original
  pivot: { x: 13 * K, y: 3 * K },
  muzzleLen: 14 * K,
};

// Fast charge with a long lance; when the horse goes down the rider gets
// up as a knight.
export const CAVALRY = {
  kind: 'cavalry',
  hp: 170,
  radius: 15 * UNIT,
  sep: 21 * UNIT,
  speed: 100,
  sight: 500,
  reach: 50 * R,
  damage: 36,
  cooldown: 0.8,
  retreat: 0.6,
  becomes: 'knight',
  pivot: { x: 8 * K, y: -15 * K },
};

export const KNIGHT = {
  kind: 'melee',
  faction: 'cavalry',
  hp: 75,
  ...BODY,
  speed: 46,
  sight: 320,
  reach: 44 * R,
  damage: 20,
  atkTime: 0.4,
  cooldownMin: 0.7,
  cooldownMax: 1,
  weapon: 'lance',
  pivot: { x: 4 * K, y: 12 * K },
};

// Fortune: an admin-only unit (the code CURTIS_Character), a simple Irish elf with a knobbly stick
// His stomp: a ring of luck runs out from him along the ground. The first foe it goes through takes `damage`, and each one after
// takes `less` fewer than the one before. `flat` squashes the ring so that it lies on the ground
export const LUCK_WAVE = { damage: 100, less: 10, range: 170, speed: 220, fade: 45, flat: 0.7, windup: 0.36, time: 0.66, within: 120, every: 5 };
// His slam: up he floats, eyes alight, then drops, and a huge wave goes out, five hundred times as strong. `big` is how much larger it
// is drawn; `rise`, `float`, `fall` are the seconds going up, hanging there and coming down
export const LUCK_SLAM = { damage: 50000, less: 5000, range: 430, speed: 330, fade: 90, flat: 0.7, big: 2, rise: 0.55, float: 1.1, fall: 0.16, time: 2.32, height: 95, within: 200, every: 16, first: 5 };
export const FORTUNE = {
  stomp: LUCK_WAVE,
  slam: LUCK_SLAM,
  kind: 'melee',
  hp: 140,
  charmed: true, // every bullet and blow from the common units just misses him: only the secret units can touch him (world.js hurt)
  radius: 11 * UNIT, sep: 17 * UNIT, size: 1, ring: 1, // (the same size as everyone else)
  speed: 52,
  sight: 380,
  reach: 38 * R,
  damage: 150,
  atkTime: 0.35,
  cooldownMin: 0.5,
  cooldownMax: 0.8,
  weapon: 'fists',
  pivot: { x: 4 * K, y: 12 * K },
};

// A blur of quick katana cuts.
export const NINJA = {
  kind: 'melee',
  hp: 85,
  ...BODY,
  speed: 96,
  sight: 400,
  reach: 26 * R,
  damage: 12,
  atkTime: 0.2,
  cooldownMin: 0.2,
  cooldownMax: 0.32,
  strafe: 34,
  // throws stars, then blurs across the gap in a quick dash that leaves a trail of dust
  dash: { speed: 142, min: 80, max: 230, cd: 2.4 }, // the original's ninja dashes at about 225 screen px/s, from about 390 px away until about 120 px from the target
  weapon: 'katana',
  // throws spinning stars while closing in, then cuts up close
  star: { range: 170 * R, cooldownMin: 1.0, cooldownMax: 1.8, damage: 9, speed: 330 },
  smoke: true,
  pivot: { x: 4 * K, y: 12 * K },
};

// A cowboy: takes his time, then fires a single flintlock shot that hits hard
// and leaves a puff of black-powder smoke.
export const COWBOY = {
  kind: 'rifle',
  hp: 120,
  ...BODY,
  speed: 38,
  sight: 380,
  range: 300,
  holdDist: 150,
  burst: 1,
  burstGap: 0.1,
  cooldownMin: 1.1,
  cooldownMax: 1.9,
  damage: 58,
  bulletSpeed: 560,
  bulletRange: 400,
  spread: 0.05,
  smoke: true,
  pivot: { x: 11 * K, y: 16.5 * K },
  muzzleLen: 27 * K,
};


// ------------------------------------------------------------------ the Animals tab
// Beasts all share the `beast` brain (chase, bite, special tricks). `body` is the
// size of the unit's hit-flash / fire overlay in art units; `ring` scales the team ring.
const BEAST = { kind: 'beast', sight: 380, atkTime: 0.28 };

export const BOAR = {
  ...BEAST, hp: 290, radius: 7, sep: 8.5, speed: 58, reach: 11, damage: 20, cooldownMin: 0.9, cooldownMax: 1.3, sight: 138,
  // measured in the real game: it only notices foes within about 220 px (138 here), then builds up to about 250 px/s
  ram: { top: 155, accel: 160, walk: 12, past: 45, maxT: 2.2, recover: 0.45 },
  charge: { range: 150, mul: 2.1, knock: 190 }, creature: true, body: [28, 17, 5], ring: 1.35,
};
export const RAT = {
  ...BEAST, hp: 28, radius: 4, sep: 5, speed: 76, reach: 7, damage: 6, cooldownMin: 0.42, cooldownMax: 0.66, atkTime: 0.2,
  creature: true, body: [19, 11, 16], ring: 0.9,
};
export const ANT = {
  ...BEAST, hp: 20, radius: 3.4, sep: 4.4, speed: 94, reach: 6, damage: 5, cooldownMin: 0.34, cooldownMax: 0.5, atkTime: 0.16,
  creature: true, body: [26, 10, 13], ring: 0.85,
};
export const APE = {
  ...BEAST, hp: 280, radius: 8, sep: 10, speed: 38, reach: 15, damage: 40, cooldownMin: 1.3, cooldownMax: 1.8, atkTime: 0.7,
  knock: 160, creature: true, body: [24, 24, 0], ring: 1.2,
};
export const ALLIGATOR = {
  ...BEAST, hp: 200, radius: 8, sep: 11, speed: 32, swim: 2.6, reach: 17, damage: 46, cooldownMin: 1.4, cooldownMax: 2, atkTime: 0.4,
  creature: true, body: [34, 11, 16], ring: 1.6,
};
export const PIRANHA = {
  ...BEAST, hp: 45, radius: 5.5, sep: 7, speed: 104, reach: 8, damage: 11, cooldownMin: 0.36, cooldownMax: 0.5, atkTime: 0.18,
  waterOnly: true, creature: true, body: [24, 17, 9], ring: 1, flop: true,
};
export const SNAKE = {
  ...BEAST, hp: 48, radius: 5, sep: 6.5, speed: 54, reach: 10, damage: 5, cooldownMin: 0.8, cooldownMax: 1.1, atkTime: 0.22,
  poison: { dps: 4.5, time: 5 }, creature: true, body: [30, 8, 19], ring: 1.2,
};
export const CHEETAH = {
  ...BEAST, hp: 85, radius: 7, sep: 8.5, speed: 112, reach: 11, damage: 24, cooldownMin: 0.7, cooldownMax: 1, atkTime: 0.2,
  creature: true, body: [28, 12, 4], ring: 1.4,
};

// The Vampire (vampire.js): he bursts into bats to be gone from harm and to drop in behind an enemy, and up close draws
// the life out of them to heal himself.
export const VAMPIRE = {
  kind: 'vampire', hp: 140, ...BODY, speed: 42, sight: 400, holdDist: 52, egg: true,
  // the bats. first / cooldown: seconds before his first flight and between them; range: how far off the prey may be;
  // burst / form: seconds to break up and to come together; speed: of the flock; least / most: shortest and longest
  // flight; behind: how far beyond the prey he turns up; flee: below this much of his health a knock breaks off a drink
  bats: { first: 0.9, cooldown: [3.7, 4.4], range: 340, burst: 0.18, speed: 235, least: 0.5, most: 1.05, form: 0.2, behind: 26, flee: 0.5, swoop: { burst: 0.08, least: 0.16, most: 0.3, form: 0.12 } },
  // the carry. first / cooldown: seconds before his first and between them; call: how long he takes to send the bats;
  // range: how far off the one they seize may be; reach: how far they can carry them; out / grab / lift: seconds getting
  // there, taking hold and heaving up; speed / least / most: of the flight across, and its shortest and longest; fall /
  // back: seconds coming down, and for the bats to get home; high: how far up; bats: how many; damage: to the one
  // dropped; splash / crush / knock: how far round the landing others are caught, how hard, and how they are flung;
  // daze: how long they all see stars; stack: how much of that those flattened again soon after take; again: seconds
  // before any can be seized again
  carry: { first: 3, cooldown: [8.2, 9.4], call: 0.45, range: 225, reach: 150, out: 0.34, grab: 0.18, lift: 0.46, speed: 105, least: 0.5, most: 1.15, fall: 0.2, back: 0.55, high: 40, bats: 9, damage: 26, splash: 28, crush: 18, knock: 150, daze: 0.45, stack: 0.4, again: 6 },
  // swoop: the quick flit round to someone's back (burst, shortest and longest, form), when he is already near
  // the bite. near: how close before he goes in; gap / lift: where he is, back of and above them, while his fangs are
  // in; reach: how far off they can get before it breaks; chomp: what the bite itself takes; every / damage: how often
  // and how much he drinks after; time: how long; heal: how much of it all comes back to him; reel: how long they see
  // stars after; cooldown: between bites
  // shield / crowd: how much of others' harm gets through his wings while he bites: the first with `crowd[0]` others by
  // (or fewer), the second with `crowd[1]` or more; company: how near they count. With none that near,
  // the one he bites is alone: he drinks only `alone` of it, waits `wait` seconds longer for the next, and after
  // `struggle` seconds they shake off the swoon
  bite: { near: 74, gap: 9.6, lift: 5.2, reach: 30, chomp: 22, every: 0.25, damage: 17, time: 1.5, heal: 0.19, reel: 0.3, cooldown: [1.8, 2.2], shield: [1, 0.21], crowd: [2, 5], company: 150, alone: 0.5, wait: 2.1, struggle: 0.5 },
};

// King Dracula: a secret (see SECRETS_TAB). The Vampire's own tricks, all of them, from a body many times as big and as
// hard to put down: his bats are quicker and come oftener, the bats that carry someone off are a great swarm that drops
// them far harder, and what he drinks takes more of them and gives more back. A little stronger than MechaZaur.
export const KINGDRACULA = {
  ...VAMPIRE,
  hp: 4400, radius: 7.6, sep: 11, speed: 56, holdDist: 60, size: 1.45, ring: 1.45,
  bats: { ...VAMPIRE.bats, cooldown: [2.0, 2.5], speed: 270, range: 380 },
  carry: { ...VAMPIRE.carry, first: 2.4, cooldown: [5, 6], range: 260, reach: 200, bats: 16, damage: 130, splash: 48, crush: 90, knock: 240, daze: 0.6 },
  bite: { ...VAMPIRE.bite, near: 84, chomp: 80, damage: 100, heal: 0.24, cooldown: [1.5, 1.8] }, // (balanced against the other two secrets in simulation)
  // his own trick (king.js): rare, and big. first / cooldown: seconds before the first and between; wind / after: gathering it
  // and recovering. storm: a cyclone of bats (radius, time, tick: seconds between its bites, pull: how hard it drags them
  // in, heal)
  king: {
    storm: { first: 5, cooldown: [13, 16], range: 330, radius: 82, time: 4.2, wind: 0.8, after: 0.35, tick: 0.25, damage: 38, pull: 60, heal: 0.3 },
  },

};

// Captain Saltbeard: a secret (see SECRETS_TAB). A ghost pirate, a big egg like King Dracula, with a cutlass that sweeps
// everyone in front of him. His own tricks are in saltbeard.js: a broadside from a little cannon, an anchor on a chain that
// drags the strongest one in, and deckhands called up out of the water. In water he is quicker and heals. A little stronger
// than MechaZaur.
export const SALTBEARD = {
  kind: 'saltbeard', sight: 400, atkTime: 0.4, hp: 3900, radius: 7.6, sep: 11, speed: 50, size: 1.45, ring: 1.45, egg: true,
  reach: 26, damage: 92, knock: 70, slam: { radius: 34, knock: 110 }, cooldownMin: 0.95, cooldownMax: 1.15,
  faction: 'saltbeard', pivot: { x: 4 * K, y: 12 * K },
  // in water: everyone else wades at half speed (swim 0.5); he is not slowed, and goes a little quicker than on land. He also
  // heals (a share of his health each second)
  swim: 1.2,
  sea: { heal: 0.004 },
  // the broadside. first / cooldown: seconds before the first and between; wind / after: getting the cannon out and putting
  // it away; shells, gap: how many and how long between; range: how far off the crowd may be; scatter: how far each lands
  // from the middle of it; fly: seconds in the air; radius, damage, knock: the splash; pool: the puddle it leaves (0 for none)
  cannon: { first: 5, cooldown: [14, 17], wind: 0.9, after: 0.5, shells: 3, gap: 0.26, range: 340, scatter: 26, fly: 0.85, radius: 36, damage: 70, knock: 150, pool: 13 },
  // the anchor. range: how far he throws it; min: no nearer than this; heavy: nothing with more health than this is dragged;
  // pull: how fast, in px a second; stop: how near he brings them; damage; daze: seconds they see stars
  anchor: { first: 3, cooldown: [8.5, 10.5], wind: 0.4, after: 0.3, range: 240, min: 70, heavy: 2000, pull: 460, stop: 34, damage: 48, daze: 0.55, fly: 0.18 },
  // the deckhands. count: how many; most: how many he can have at once
  crew: { first: 4, cooldown: [19, 23], wind: 0.7, after: 0.3, count: 3, most: 6 },
};
// his deckhands: little sailors who come up out of the water
export const DECKHAND = {
  kind: 'beast', sight: 380, atkTime: 0.3, faction: 'saltbeard', hp: 70, ...BODY, speed: 56, reach: 14, damage: 13, cooldownMin: 0.7, cooldownMax: 1,
  egg: true, noDrop: true, pivot: { x: 4 * K, y: 12 * K },
};

// Mr Moneyman: a secret (see SECRETS_TAB), let out of a safe (safe.js). He flicks gold coins, three at a time.
export const MONEYMAN = {
  kind: 'rifle', hp: 4000, radius: 7.6, sep: 11, size: 1.45, ring: 1.45, speed: 26, sight: 400, range: 270, holdDist: 170, kite: 70,
  burst: 3, burstGap: 0.09, cooldownMin: 0.8, cooldownMax: 1.2, damage: 60, bulletSpeed: 430, spread: 0.07, coin: true,
  pivot: { x: 36 * K, y: -40 * K }, muzzleLen: 4 * K, // (the coins fly out of the cup on his staff)
  // the shower of gold. wind: seconds with the staff up first; time: how long it pours; tick: seconds between hurts
  rain: { first: 2, cooldown: [6, 7.5], range: 300, radius: 44, wind: 0.6, time: 1.6, tick: 0.2, damage: 26 },
  // the slam. near: how close an enemy must be; radius: how far it throws them
  slam: { cooldown: 4.5, near: 46, radius: 58, wind: 0.35, damage: 170, knock: 260 },
};

// The Bard (bard.js): a musician with a magic lute. His chords roll out as waves of sound that knock enemies back, and
// his tune sets a crowd of them dancing, so that they can't attack.
export const BARD = {
  kind: 'bard', hp: 150, ...BODY, speed: 35, sight: 400, range: 235, holdDist: 165, egg: true,
  cooldownMin: 1.55, cooldownMax: 1.95, castTime: 0.38,
  // the chord. speed / reach: how fast and how far the wave goes; wide: how far it spreads to either side, at the start
  // and at its furthest; damage; knock: how hard it shoves; apart / stack: within `apart` seconds of another Bard's
  // chord, one does only `stack` of that
  wave: { speed: 250, reach: 230, wide: [9, 33], damage: 36, knock: 150, apart: 0.7, stack: 0.55 },
  // the tune. first / cooldown: seconds before his first and between them; range: how far off the crowd may be;
  // radius: how far round the middle of it the notes reach; most: how many it gets; flight: how long a note takes;
  // dance: seconds they dance; again: seconds before the same Bard can set them off again, and others: any other Bard
  tune: { first: 0.5, cooldown: [7.6, 8.8], castTime: 0.6, range: 240, radius: 62, most: 6, flight: 0.45, dance: 2.6, again: 4, others: 8 },
};

// The Gravity Wizard (gravity.js): a dark orb of his draws whoever is near into a clump, lifts them and slams them down.
export const GRAVITY = {
  kind: 'gravity', hp: 150, ...BODY, speed: 33, sight: 400, range: 250, holdDist: 172, egg: true,
  cooldownMin: 2.9, cooldownMax: 3.4, castTime: 0.55,
  // the orb. first: seconds before his first; flight: how long it takes to get there; pull: how far off it takes hold;
  // most: how many it can hold; draw / lift / hang / fall: seconds spent drawing them in, rising, poised and coming
  // down; high: how far up it takes them; tug: how fast it draws them to their places; tick / every: what it does to
  // them while it holds them; damage: the slam; alone: how much more each gets when it holds only a few. Just one gets
  // only `one` of the slam, and waits `againOne` seconds, not `again`, before he can lift it again; apart / stack:
  // within `apart` seconds of another Gravity Wizard's slam, one does only `stack` of that; splash / splashDamage: who
  // else near by it catches, and how hard;
  // dazed / knock: how it leaves them; again: seconds before the same Gravity Wizard can lift them again, and others:
  // before any other one can; heavy: what it does each beat to one too big to shift
  well: { first: 0.4, flight: 0.34, pull: 60, most: 6, draw: 0.75, lift: 0.75, hang: 0.3, fall: 0.15, high: 30, tug: 6, tick: 4, every: 0.3, damage: 53, alone: 40, apart: 3, stack: 0.3, splash: 30, splashDamage: 14, dazed: 0.9, knock: 70, again: 2.4, againOne: 4.6, one: 0.92, others: 7, heavy: 9 },
};

// ------------------------------------------------------------------ the Mythical tab
export const ZOMBIE = {
  ...BEAST, hp: 105, ...BODY, speed: 27, reach: 11, damage: 13, cooldownMin: 0.8, cooldownMax: 1.1, atkTime: 0.3,
  infects: true, noDrop: true, egg: true,
};
export const SLIME = {
  ...BEAST, hp: 150, radius: 7.5, sep: 9, speed: 30, reach: 11, damage: 11, cooldownMin: 0.9, cooldownMax: 1.3,
  split: true, creature: true, body: [25, 17, 12], ring: 1.3,
};
export const MAGE = {
  kind: 'mage', hp: 140, ...BODY, speed: 33, sight: 400, range: 240, holdDist: 150,
  cooldownMin: 0.7, cooldownMax: 1.1, castTime: 0.55, egg: true,
  // two spells, as the original's mage casts them:
  // a pink bolt that bursts, hurting and throwing back everyone close to where it lands,
  // like the original's snipers and trees, he goes up a wizard tower and casts from the top, one wizard to a tower:
  // reach: how far he'll walk to one. height: how far above its foot he stands. range: how far he can cast from there.
  // enter / rise: seconds going in at the door and coming up through the roof
  // cover: how much of any hit gets through its stone walls and roof to him (fire gets him in full)
  perch: { reach: 300, height: 40.5, range: 440, enter: 0.4, rise: 0.55, cover: 0.5 },
  orbSpeed: 200, burst: { damage: 45, radius: 18, knock: 150 },
  // and lightning that leaps from enemy to enemy, leaving each one alight
  chain: { damage: 28, jumps: 5, hop: 62, burn: 2.2 },
};
// The Bubble Witch: the Wizard's build, green, in a tall black hat, with a bubble wand. She shuts them in a bubble,
// floats them up and lets them drop, which hits hard (bubble.js).
export const BUBBLEWITCH = {
  kind: 'bubble', hp: 140, ...BODY, speed: 31, sight: 400, range: 205, holdDist: 145,
  cooldownMin: 1.7, cooldownMax: 2.2, castTime: 0.65, egg: true,
  // speed: how fast her bubble drifts; hold: seconds they float before it pops; damage: from the fall;
  // rest: seconds after landing before any bubble can take them again; onHeavy: how much of that damage one too heavy
  // to lift takes when a bubble bursts against them
  bubble: { speed: 128, hold: 1.5, damage: 115, rest: 0.6, onHeavy: 0.5 },
  // now and then a huge one, sent where `least` or more stand within `radius` of each other; it takes up to `most`
  big: { first: 4.5, cooldown: [9, 11], castTime: 1.15, speed: 100, radius: 30, least: 3, most: 5, hold: 1.9, damage: 80 },
  // her pinball: a hard, shiny bubble that bounces from enemy to enemy, knocking each away and growing as it goes. On the
  // last bounce (or when there is nobody to go to, within `leap` of the last) it bursts over `blast`
  pin: { first: 0, cooldown: [3.4, 4.2], castTime: 0.75, speed: 135, r: 6.5, grow: 1.9, bounces: 5, leap: 150, damage: 40, knock: 250, blast: 44, burst: 65 },
  // her shield: with an enemy within `near` (or hit while under `hurtBelow` of her health) she blows a great bubble up
  // over her head and it drops over her. For `time` seconds, or until it has soaked up `soak`, nothing can hurt or grab
  // her, and she stands fast inside. When it bursts it shoves off everyone within `blast`
  shield: { first: 0, cooldown: [9, 11], time: 3.2, soak: 160, near: 58, hurtBelow: 0.5, r: 18, blast: 52, shove: 340 },
};
// The Magician (magician.js): a showman in teal with a feather in his hat. In a puff of smoke there are three of him,
// and they run in and beat the enemy with their wands (only his hurts). Hurt badly enough, he leaves a double standing
// in his place and slips away unseen.
// the wand. reach: how near he must get (on top of the other's own size); rush: how fast he runs in; windup: seconds to
// draw it back; every: seconds between swings; knock: how hard it shoves
const MAGIC_WAND = { reach: 13, rush: 108, windup: 0.26, every: 0.55, damage: 24, knock: 30 };
export const MAGICIAN = {
  kind: 'magician', hp: 420, ...BODY, speed: 40, sight: 400, range: 330,
  castTime: 0.26, egg: true,
  noMarks: true, // (no scratches show on him or his doubles: they would give him away)
  wand: MAGIC_WAND,
  // the doubles. first / cooldown: seconds before the first lot and between; spread: how far apart they appear
  trick: { first: 0, cooldown: [3.4, 4.4], castTime: 0.55, spread: 34, doubles: 3, most: 6, life: 10 },
  // the vanishing act. after: how much hurt sets it off; cooldown: seconds between; time: how long he stays unseen
  // (clear: with no enemy this near, the fight is won and he runs back to his clone)
  // (wave: the wand-waving before he is gone)
  hide: { after: 55, cooldown: [3.5, 4.5], wave: 0.6, time: 3.4, speed: 112, clear: 420 },
};
// one of his doubles: looks just like him and does all he does, but its wand does no harm
export const MAGICDOUBLE = {
  kind: 'double', hp: 130, ...BODY, speed: 40, sight: 400, castTime: 0.26, egg: true, noDrop: true,
  double: true, // not counted as a unit of anybody's army
  noMarks: true,
  faction: 'magician', // in free-for-all it is on the Magician's side
  wand: MAGIC_WAND,
};
// The Genie (genie.js): put down, he is only his lamp until something damages it. Then he is out, and fights with sand:
// tornadoes that fling people about, quicksand that holds them, and a ring of sand that guards him.
export const GENIE = {
  kind: 'genie', hp: 135, ...BODY, speed: 34, sight: 400, range: 228, holdDist: 150,
  cooldownMin: 3.2, cooldownMax: 4, castTime: 0.85, egg: true,
  // the lamp. leap: seconds from spout to ground; step: how far in front he lands; linger: seconds before the empty lamp
  // goes; alone: if only lamps are left against him, how long before he comes out anyway
  lamp: { leap: 0.62, step: 15, linger: 0.8, alone: 1.2 },
  // the tornado. speed / steer (radians a second): how it travels; life: seconds; horde: how close together enemies
  // count as one crowd; pull: how near its middle it catches them; most: how many at once; hold: seconds each goes
  // round; spin: how fast (radians a second); every / tick: seconds between its scourings of those inside, and their
  // damage; damage / fling / dizzy: when it throws them out; again: seconds before it can catch the same one; heavy:
  // each scouring of one too heavy to lift
  twister: { speed: 66, steer: 3.2, life: 3, horde: 46, pull: 25, most: 4, hold: 1.45, spin: 9, every: 0.45, tick: 12, damage: 46, fling: 300, dizzy: 0.55, again: 2.4, heavy: 8 },
  // quicksand. first / cooldown: seconds before his first and between them; range: how far off; least: enemies close
  // enough together to be worth it; radius: of the pit; life: seconds; drag: how fast it draws them in; every / damage
  quicksand: { first: 1.2, cooldown: [4.2, 5], castTime: 0.6, range: 215, least: 1, radius: 33, life: 3.2, drag: 7, every: 0.5, damage: 7, again: 1.6 },
  // the ring of sand. near: it goes up when an enemy is this close (or he is hit); time: how long it lasts; cooldown:
  // from one going up to the next; radius / every / knock / damage: its shoving; soften: how much of what isn't a shot
  // gets through
  sandring: { near: 78, time: 1.5, cooldown: 4.8, radius: 26, every: 0.4, knock: 230, damage: 5, soften: 0.5 },
};
// The Druid (druid.js): a wizard of plants, who never has to cast: they come up out of the ground for him. Vines that
// grab and hold several at once, a great root that sweeps round, spore mushrooms, a thorny bramble patch, and a wall of leaves.
export const DRUID = {
  kind: 'druid', hp: 140, ...BODY, speed: 33, sight: 400, range: 220, holdDist: 150, egg: true,
  apart: 0.6, // seconds between one kind of plant and the next
  // grabbing vines. first / cooldown: seconds before the first and between them; range: how far off; most: how many they
  // go for at once; warn: seconds the ground cracks before they come through; follow: how fast the cracks keep under
  // someone; reach: how near the spot they must still be; hold: seconds; every / damage: their squeezing; lash: to one
  // too strong to hold; again: seconds before vines can take the same one; alone: how much harder they squeeze when there
  // was only the one to go for (less so the more there were)
  vines: { first: 1.5, cooldown: [6, 7], range: 220, most: 5, warn: 0.4, follow: 75, reach: 13, hold: 1.8, every: 0.5, damage: 7, alone: 6, lash: 14, again: 4 },
  // the root whip. range; reach: how far out its end sweeps; arc: how much of a circle it swings through (radians);
  // rumble / rise / wind / sweep / rest / sink: seconds the ground cracks, it comes out, draws back, swings, settles and
  // goes under; damage; knock: how hard it throws whoever it catches; again / stack: what another druid's root so soon
  // after is worth
  whip: { first: 0.7, cooldown: [4.2, 5.2], range: 205, reach: 50, arc: 5.4, rumble: 0.34, rise: 0.2, wind: 0.22, sweep: 0.34, rest: 0.22, sink: 0.3, damage: 40, knock: 170, again: 1.2, stack: 0.1 },
  // spore mushrooms. range; count: how many at a time; apart: how far from one another; swell: seconds till they burst;
  // radius: how far the burst and its gas reach; burst: damage; cloud: seconds it goes on breathing gas out; sink: how
  // long it then takes to go back into the ground; every / spore: what it
  // does to whoever stays in it
  shrooms: { first: 3, cooldown: [7.6, 9], range: 215, count: 3, apart: 21, swell: 0.95, radius: 25, burst: 17, again: 0.8, stack: 0.32, cloud: 1.5, sink: 1.05, every: 0.45, spore: 4, size: 0.9 },
  // the leaf wall. near: it springs up when an enemy is this close (or he is hit); ahead: how far in front of him; half:
  // how far it reaches up and down the field; hp: what it takes to flatten it; thorns / every / prick / knock: what it
  // does to whoever pushes against it
  wall: { near: 90, cooldown: 10, ahead: 17, half: 22, hp: 100, life: 3.4, thorns: 9, every: 0.5, prick: 6, knock: 150 },
  // the bramble patch. range; radius: how far out it spreads (as wide as it is deep, seen on the ground); fly / grow / life /
  // wither: seconds the seed pod takes to land, the brambles to spring up, to stand, and to shrivel away; slow: how much of
  // their pace whoever is in it keeps; every / prick: how often and how hard it pricks them; stems: how many it grows
  brambles: { first: 2.6, cooldown: [9.5, 11.5], range: 215, radius: 29, fly: 0.5, grow: 0.4, life: 4.4, wither: 0.5, slow: 0.5, every: 0.5, prick: 4.5, stems: 36 },
};
// Gibbondore The Great: a gibbon wizard. He fights like the original's ape (straight in, and a ground slam that sends
// everyone flying), crosses the gap in one great leap, and throws stars from his staff on the way.
export const GIBBONDORE = {
  kind: 'gibbon',
  hp: 1050,
  armor: 0.68, // a ward about him turns aside some of every bullet and arrow
  radius: 9,
  sep: 13.5,
  speed: 61,
  sight: 440,
  reach: 20, // from his middle to the edge of whoever he slams
  slam: { radius: 33, damage: 58, knock: 240, time: 0.62, cooldown: [0.55, 0.85] },
  leap: { min: 42, max: 205, time: 0.56, height: 36, cooldown: 3.4 },
  spell: { range: 260, cast: 0.42, cooldown: [1.6, 2.2], bolts: 3, damage: 31, blast: 11, speed: 235 },
  // two blows of his staff, then lightning leaps off its orb to the nearest `targets` enemies within `range`. In all it
  // is worth about two volleys of his stars
  storm: { first: 3.5, cooldown: [9, 11], range: 230, targets: 4, damage: 46 },
  scale: 1.2,
  ring: 1.7,
  body: [34, 30, -14],
  pivot: { x: 0, y: 0 },
  muzzleLen: 0,
};

export const GIANT = {
  ...BEAST, hp: 560, radius: 15, sep: 17, speed: 24, reach: 26, damage: 68, cooldownMin: 1.9, cooldownMax: 2.5, atkTime: 0.95,
  slam: { radius: 40, knock: 260 }, creature: true, body: [28, 34, -12], ring: 2.1,
};
export const DRAGON = {
  kind: 'flame', hp: 400, radius: 14, sep: 16, speed: 44, sight: 340, range: 150, holdDist: 110,
  dps: 38, cone: 0.3, burnTime: 3, burnDps: 11, onTime: 1.8, offTime: 1, flying: true,
  pivot: { x: 38 * K, y: -17 * K }, muzzleLen: 24 * K, creature: true, body: [36, 20, 8], ring: 2, noKnock: true,
};
export const NECROMANCER = {
  kind: 'necro', hp: 95, ...BODY, speed: 29, sight: 420, range: 260, holdDist: 200,
  summonMin: 3.8, summonMax: 5, maxMinions: 6, castTime: 0.7, egg: true, noDrop: true,
};
export const SKELETON = {
  ...BEAST, faction: 'necromancer', hp: 42, ...BODY, speed: 52, reach: 14, damage: 11, cooldownMin: 0.65, cooldownMax: 0.95,
  weapon: 'sword', egg: true, noDrop: true, pivot: { x: 4 * K, y: 12 * K },
};

// Pheonix: an admin-only unit (the code ELIZA_Character). He stands back in his feathered hood and brings wild boars up out of the
// ground, two at a time (the Necromancer's way, with the Boar from the Animals tab: they charge in and gore). They are on his side.
export const PHEONIX = {
  kind: 'necro', hp: 110, radius: 11 * UNIT * 1.3, sep: 17 * UNIT * 1.3, size: 1.3, ring: 1.3, speed: 34, sight: 420, range: 260, holdDist: 170,
  summonMin: 5, summonMax: 6.5, maxMinions: 4, castTime: 0.8, summonSp: 'boar', summonN: 2, egg: true, noDrop: true,
};

// How fast each creature's legs cycle (frames per second of its 8-frame walk).
export const GAIT = { boar: 8, rat: 15, ant: 15, ape: 7, alligator: 7, piranha: 11, snake: 7, cheetah: 13, slime: 6, giant: 5, dragon: 7, mechazord: 7, zombie: 4.5, skeleton: 8 };

// ------------------------------------------------------------------ terrain items
// MechaZaur: Robo Trooper built bulkier, with a dragon's head, and the biggest of the robots. His attacks: fire
// breath, a salvo of homing missiles, a tail swipe that knocks people over and, rarely, a great beam; he walks, and now and then lifts off on jets and breathes from the air.
export const MECHAZORD = {
  ...DRAGON,
  robot: true,
  flying: false,
  airborne: true, // like the dragon, he sometimes takes off and breathes fire from the air, sometimes he stays on the ground
  hoverH: 24,
  scale: 1.25, // of the troopers' drawing, which is the army's size; and he is broader
  hp: 3300,
  mega: true, // his breath and his end come with their own effects (zordfx.js)
  radius: 9.4,
  sep: 15.6,
  speed: 38,
  sight: 560,
  dps: 82, // the dragon's is 38; half as much again from the air
  burnDps: 18,
  cone: 0.38,
  range: 240,
  holdDist: 135,
  onTime: 2.5,
  offTime: 0.85,
  explodes: true, // and goes to pieces when he dies, like the other robots
  boom: 30,
  // his rare one, a huge beam of teal fire from his jaws: made like his fire breath, only bigger. Every `every` seconds he
  // has only a `chance` of using it, and after he has, none for a long while. charge / fire: how long each part lasts;
  // width: half its width at his jaws, growing by `widen` as the fire swells; speed: how fast the fire rushes out; sweep:
  // how fast he can swing it once firing (radians a second). reach: how far it goes. range: how near someone must be for
  // him to start it
  beam: { every: 4, chance: 0.14, cooldown: [24, 34], range: 340, reach: 340, width: 5.5, widen: 10, speed: 1100, dps: 200, charge: 1.15, fire: 1.35, sweep: 0.4 },
  // his third attack: a sweep of the tail along the ground. It does no damage; whoever it catches is flipped off their
  // feet and lies stunned. first: seconds before he can; cooldown: between sweeps; reach: how far the tail gets;
  // time: how long the sweep takes
  swipe: { first: 1.2, cooldown: [3.6, 4.8], reach: 24, time: 0.85 },
  // his second attack: a salvo of homing missiles. first: seconds before the first one; every: between salvos;
  // range: further than his fire; flight: seconds each is in the air
  missiles: { first: 2.4, every: 5.5, count: 6, gap: 0.09, damage: 48, blast: 17, range: 390, flight: 0.9 },
  parts: ['botplate', 'botplate', 'botpod', 'botpod', 'zordhorn', 'zordhorn', 'zordhead'],
  ring: 1.47,
  body: [33, 33, -18],
  pivot: { x: 38.4 * K, y: 2.5 * K }, // his mouth, as high as his legs carry it
  muzzleLen: 7.1 * K,
  footFire: 16, // whoever is pressed this close against him, under his jaws, is caught by the fire too
  plume: { every: 0.021, speed: 2.35, life: 1.7, size: 2.15 },
};

// Gandalligator the Grey: a wizard built on the original's alligator. About as strong as Gibbondore, but slower, and he
// can't leap, so those who shoot and back away can hold him off. Up close he snaps and then brings his tail down,
// throwing back everyone round him; from further off he throws firework sparks from his staff; and now and then he plants
// it and a wall of white light throws back everyone in front of him ("you shall not pass").
export const GATOR = {
  kind: 'gator',
  hp: 1080, // about the same as Gibbondore's 1050
  armor: 0.68, // the same ward against bullets and arrows
  radius: 12,
  sep: 18.5,
  speed: 40, // Gibbondore's is 61
  sight: 440,
  reach: 22,
  bite: { damage: 36, cooldown: [0.55, 0.8] },
  lash: { damage: 32, radius: 34, knock: 240 },
  spell: { range: 265, cast: 0.44, cooldown: [1.7, 2.3], bolts: 3, damage: 31, blast: 11, speed: 230 },
  // trigger: how near someone must be for him to start it; reach: how far the wave runs
  wave: { first: 3.5, cooldown: [10, 12], trigger: 92, reach: 120, damage: 46, knock: 500 },
  scale: 1.45,
  ring: 2.1,
  body: [40, 14, 6],
  pivot: { x: 0, y: 0 },
  muzzleLen: 0,
};

// The Chimera: a huge lion with a goat's head on its back and a snake for a tail. Between its fire it pounces, roars
// (leaving those near seeing stars) and charges horns first; and all the while the snake bites and poisons whoever it can
// reach. It is far too big to be knocked about.
export const CHIMERA = {
  kind: 'chimera',
  hp: 4800,
  radius: 29,
  sep: 46,
  speed: 46,
  sight: 420,
  range: 175,
  holdDist: 128,
  dps: 56, // the dragon's is 38, MechaZaur's 82: fire is only one of the things it does
  cone: 0.34,
  burnTime: 3,
  burnDps: 14,
  onTime: 1.7,
  offTime: 1.4,
  scale: 3.15,
  bigFire: true, // sparks and burning ground with its breath (chimera.js)
  plume: { every: 0.019, speed: 2.15, life: 1.58, size: 2.35 },
  footFire: 27, // whoever is pressed right up against it is caught too
  // the goat's mouth (see GOAT in chimera.js: it turns about 17 across and 49 up as it crouches to breathe, and reaches 24)
  pivot: { x: 17 * K * 3.15, y: FEET + (-49 * K - FEET) * 3.15 },
  muzzleLen: 24 * K * 3.15,
  // each move: first: seconds before it can; cooldown: between times.
  // the lion's leap. min / max: how far off the mark may be; damage: to the one it lands on, splash: to others within radius
  pounce: { first: 1.4, cooldown: [6, 8], min: 92, max: 245, windup: 0.36, time: 0.56, recover: 0.3, height: 58, damage: 90, splash: 48, radius: 56, knock: 320 },
  // the goat's charge. light units are flipped onto their backs
  ram: { first: 3.4, cooldown: [8, 10], min: 54, max: 172, windup: 0.46, time: 0.48, recover: 0.28, speed: 235, damage: 56, knock: 400 },
  // the lion's roar. daze: seconds they stand seeing stars
  roar: { first: 4.5, cooldown: [11, 13], radius: 130, windup: 0.42, time: 1.2, daze: 1.5, damage: 18, knock: 170 },
  // the claw rake, for whoever comes close: one paw and then the other (hits: when each lands). near: how far past
  // touching it will start one; reach: how far round a spot just ahead of it the claws sweep
  rake: { first: 0.6, cooldown: [2.8, 3.6], near: 32, reach: 50, hits: [0.24, 0.5], time: 0.84, damage: 38, knock: 190 },
  // the snake's bite, which goes on whatever else it is doing. hit: when in the strike it lands; cloud: how long the
  // poison hangs where it struck
  venom: { cooldown: [2.5, 3.3], reach: 108, time: 0.72, hit: 0.34, damage: 26, poison: 5, poisonDps: 12, cloud: 2.2, cloudRadius: 30 },
  creature: true,
  noKnock: true,
  body: [52, 24, -8],
  ring: 5.1,
};

export const TERRAIN_IDS = ['wall', 'water', 'ice', 'mine', 'barrel', 'tree', 'tower'];

// `faction` decides who fights whom in free-for-all (defaults to the
// species itself); a knight is the same faction as the cavalry.
// The Gobling Gizard (gizard.js): half genie, half wizard, out of the lamp in the safe. He sends out a sand tornado like
// the Genie's but taller and stronger, with orbs going round it that dart out and strike whoever is near.
export const GIZARD = {
  kind: 'gizard', hp: 3450, armor: 0.75, // (the sand about him takes some of every bullet and arrow)
  lamp: true, // (put down, he is in his lamp until something hits it)
  ...BODY, radius: 14 * UNIT, sep: 22 * UNIT, speed: 20, sight: 520, range: 340, holdDist: 225,
  cooldownMin: 1.2, cooldownMax: 1.5, castTime: 0.45, egg: true, size: 1.35, ring: 1.35,
  // the sand melt: how soon he may first use it and how long between, what he must have lost of late or how close an
  // enemy must be to set it off, how far off he looks to come up, and the seconds going down, unseen and forming up
  melt: { first: 2, cooldown: [9, 11], roam: [7, 10], bold: 0.4, sore: 150, near: 42, sink: 0.55, gap: 0.4, rise: 0.6 },
  // his other powers (gizard_moves.js). The hand: how high it lifts someone and how far it throws them, what that does
  // (heavy: to one too big to lift, who gets it brought down on them), and who it knocks aside where it lands
  moves: {
    hand: { height: 58, toss: 30, damage: 180, heavy: 170, dizzy: 0.9, splash: 34, knock: 220 },
    // the swat: all within radius are hurt, thrown outward and left dazed
    smack: { radius: 44, damage: 110, heavy: 170, knock: 220, dizzy: 0.9 },
    // the throw: what it does to the one thrown (land), and to those they hit
    fling: { radius: 40, land: 160, damage: 90, knock: 300, dizzy: 1 },
  },
  // the quicksand (the words are the Genie's, see GENIE): a vast one, that smothers. smother: they go on sinking until
  // little more than their head shows (deep: how much further, over `over` seconds), and it hurts more the longer they
  // are under (ramp: that much more of `damage` for each second)
  pool: { range: 340, radius: 100, life: 6.5, drag: 9, every: 0.5, damage: 4, again: 1.2, cooldown: [9, 11], smother: { deep: 1.35, over: 4.5, ramp: 0.9 } },
  // the tornado (the words are the Genie's, see GENIE). tall: how much bigger it stands. orbs: how many go round it;
  // reach: how far one darts; strike / shove: what it does; beat: seconds before the same one can go again.
  // wide: how far out those it carries go round. suck / draw: from how far off it drags people in, and how fast
  storm: { speed: 85, steer: 3, life: 5.5, tall: 2.1, wide: 2.1, suck: 130, draw: 95, horde: 90, pull: 52, most: 14, hold: 2.4, spin: 9.5, every: 0.4, tick: 22, damage: 85, fling: 430, dizzy: 0.8, again: 2, heavy: 34, orbs: 9, reach: 200, strike: 24, beat: 1.1, shove: 150 },
};

// Sir Snoozalot (snooze.js): the sleepwalking knight of the nightcap. He fights in his sleep with a bedpost: slow to get
// there, and then everyone in front of him is flat. Nothing stuns, trips or shoves him.
export const SNOOZALOT = {
  kind: 'snooze', hp: 5200, armor: 0.58,
  unstoppable: true, noKnock: true,
  radius: 14 * UNIT, sep: 22 * UNIT, speed: 42, sight: 520, reach: 60, lurch: 100, size: 1.45, ring: 1.4,
  windup: 0.42, recover: 0.34, cooldownMin: 0.6, cooldownMax: 0.9,
  damage: 300, blow: 38, ahead: 20, knock: 240,
  // whirling it all round when hemmed in; the yawn that puts them to sleep; and the pillow for those out of reach
  whirl: { dur: 1.2, hits: [0.2, 0.55, 0.9], from: 68, drift: 70, radius: 50, damage: 130, need: 3, cooldown: 6 },
  yawn: { dur: 1.5, at: 0.65, radius: 80, need: 3, secs: 3, cooldown: 10 },
  toss: { dur: 0.85, at: 0.55, min: 75, max: 240, blast: 28, damage: 150, cooldown: 3.5 },
  pivot: { x: 4 * K, y: 12 * K },
};

// The Goalie (icerink.js finds him, goalie.js is how he fights): a secret found by icing the field and pressing the puck that
// slides out. An egg as big as King Dracula in a goalie's helmet. He swats shots back, pokes and swings his stick up close,
// and slaps pucks at those out of reach.
export const GOALIE = {
  kind: 'goalie', hp: 4500, armor: 0.68, radius: 7.6, sep: 11, speed: 71, sight: 600, holdDist: 40, size: 1.45, ring: 1.45, egg: true,
  reach: 22, damage: 70, cooldownMin: 0.5, cooldownMax: 0.5, faction: 'goalie', pivot: { x: 4 * K, y: 12 * K },
  // shots that reach him are sent back (one at a time, with a moment between)
  deflect: { radius: 15, cooldown: 0.35, back: 1.5 },
  // the quick poke, the great swing (whenever it is ready and someone is in reach, or `need` crowd him), and the slapshot:
  // `at` is when the stick meets the puck, `hits` how many it can strike, `hop` how far it will skip to the next
  jab: { cooldown: 0.5, dur: 0.32, damage: 70, radius: 10, knock: 60 },
  swing: { cooldown: 2.2, windup: 0.2, spin: 0.42, dur: 0.9, damage: 260, radius: 40, knock: 260, need: 2 },
  slap: { first: 1.2, cooldown: 2.8, min: 46, max: 300, at: 0.75, dur: 1.15, speed: 390, damage: 180, hits: 4, hop: 110, knock: 150 },
};
// Pantheon: a secret given only by his code (Enter Code). A towering armoured egg, half as big again as King Dracula.
// No attacks yet: he walks up to whoever is nearest and stands over them
export const PANTHEON = {
  kind: 'pantheon', hp: 8000, radius: 11.4, sep: 17, speed: 40, sight: 600, holdDist: 44, size: 2.2, ring: 2.2, egg: true,
  reach: 0, damage: 0, cooldownMin: 1, cooldownMax: 1, faction: 'pantheon', pivot: { x: 4 * K, y: 12 * K },
};

// Limpy: an admin-only unit, brought into the Admin tab by the code CAMERON_Character. A black egg with white eyes, the size of
// King Dracula. He has no attacks: he walks up to whoever is nearest and stands over them, and anyone who comes within
// `deathRange` of him (an unseen distance) just drops dead
// His scythe throw: both leave his hands, circle him in a widening spiral, then come straight back. `spin` is turns a second in
// radians; `reach` the widest they get; `hit` how near a blade has to pass to someone
export const LIMPY_THROW = { out: 2.4, back: 0.45, from: 14, reach: 150, spin: 6.6, hit: 13, within: 175, every: 5 };
// where scythe `i` (0 or 1, opposite each other) is, from him, `t` seconds after he lets go
export function limpyThrowAt(t, i) {
  const T = LIMPY_THROW;
  const s = Math.min(t, T.out);
  const a = i * Math.PI + s * T.spin;
  let r = T.from + (T.reach - T.from) * (s / T.out);
  if (t > T.out) r *= 1 - Math.pow(Math.min(1, (t - T.out) / T.back), 2);
  return [Math.cos(a) * r, Math.sin(a) * r * 0.8];
}
export const LIMPY = {
  deathRange: 42, kind: 'limpy', hp: 20000, radius: 11 * UNIT, sep: 17 * UNIT, speed: 135, unstoppable: true, noKnock: true, noMarks: true, sight: 2400, holdDist: 30, size: 1, ring: 1, egg: true, // (the same size as everyone else)
  reach: 0, damage: 0, cooldownMin: 1, cooldownMax: 1, faction: 'limpy', pivot: { x: 4 * K, y: 12 * K },
};

export const SPECIES = {
  soldier: { id: 'soldier', label: 'Soldier', def: SOLDIER },
  flamethrower: { id: 'flamethrower', label: 'Flamethrower', def: FLAMETHROWER },
  sniper: { id: 'sniper', label: 'Sniper', def: SNIPER },
  roman: { id: 'roman', label: 'Chef', def: ROMAN },
  grenadier: { id: 'grenadier', label: 'Grenadier', def: GRENADIER },
  archer: { id: 'archer', label: 'Archer', def: ARCHER },
  cowboy: { id: 'cowboy', label: 'Cowboy', def: COWBOY },
  ninja: { id: 'ninja', label: 'Samurai', def: NINJA },
  mechazord: { id: 'mechazord', label: 'MechaZaur', def: MECHAZORD },
  trooper: { id: 'trooper', label: 'Robo Trooper', def: TROOPER },
  shieldtrooper: { id: 'shieldtrooper', label: 'Shield Trooper', def: SHIELD },
  drilltrooper: { id: 'drilltrooper', label: 'Drill Trooper', def: DRILL },
  magnettrooper: { id: 'magnettrooper', label: 'Magnet Trooper', def: MAGNET },
  volttrooper: { id: 'volttrooper', label: 'Volt Trooper', def: VOLT },
  jettrooper: { id: 'jettrooper', label: 'Jet Trooper', def: JETTROOPER },
  malftrooper: { id: 'malftrooper', label: 'Malfunction Trooper', def: MALF },
  gatlingtrooper: { id: 'gatlingtrooper', label: 'Gatling Trooper', def: GATLING },
  juggernaut: { id: 'juggernaut', label: 'Robot Juggernaut', def: JUGGERNAUT },
  boar: { id: 'boar', label: 'Boar', def: BOAR },
  rat: { id: 'rat', label: 'Rat', def: RAT },
  ant: { id: 'ant', label: 'Ant', def: ANT },
  ape: { id: 'ape', label: 'Ape', def: APE },
  alligator: { id: 'alligator', label: 'Alligator', def: ALLIGATOR },
  piranha: { id: 'piranha', label: 'Piranha', def: PIRANHA },
  snake: { id: 'snake', label: 'Snake', def: SNAKE },
  cheetah: { id: 'cheetah', label: 'Cheetah', def: CHEETAH },
  zombie: { id: 'zombie', label: 'Zombie', def: ZOMBIE },
  slime: { id: 'slime', label: 'Slime', def: SLIME },
  mage: { id: 'mage', label: 'Wizard', def: MAGE },
  bubblewitch: { id: 'bubblewitch', label: 'Bubble Witch', def: BUBBLEWITCH },
  magician: { id: 'magician', label: 'Magician', def: MAGICIAN },
  genie: { id: 'genie', label: 'Genie', def: GENIE },
  gizard: { id: 'gizard', label: 'Gobling Gizard', def: GIZARD },
  snoozalot: { id: 'snoozalot', label: 'Sir Snoozalot', def: SNOOZALOT },
  druid: { id: 'druid', label: 'Druid', def: DRUID },
  gravity: { id: 'gravity', label: 'Gravity Wizard', def: GRAVITY },
  bard: { id: 'bard', label: 'Bard', def: BARD },
  vampire: { id: 'vampire', label: 'Vampire', def: VAMPIRE },
  kingdracula: { id: 'kingdracula', label: 'King Dracula', def: KINGDRACULA },
  saltbeard: { id: 'saltbeard', label: 'Captain Saltbeard', def: SALTBEARD },
  pantheon: { id: 'pantheon', label: 'Pantheon', def: PANTHEON },
  limpy: { id: 'limpy', label: 'Limpy', def: LIMPY },
  fortune: { id: 'fortune', label: 'Fortune', def: FORTUNE },
  pheonix: { id: 'pheonix', label: 'Pheonix', def: PHEONIX },
  goalie: { id: 'goalie', label: 'Goalie', def: GOALIE },
  moneyman: { id: 'moneyman', label: 'Mr Moneyman', def: MONEYMAN },
  deckhand: { id: 'deckhand', label: 'Deckhand', def: DECKHAND },
  magicdouble: { id: 'magicdouble', label: 'Magician', def: MAGICDOUBLE },
  gibbondore: { id: 'gibbondore', label: 'Gibbondore The Great', def: GIBBONDORE },
  gandalligator: { id: 'gandalligator', label: 'Gandalligator the Grey', def: GATOR },
  giant: { id: 'giant', label: 'Giant', def: GIANT },
  dragon: { id: 'dragon', label: 'Dragon', def: DRAGON },
  necromancer: { id: 'necromancer', label: 'Necromancer', def: NECROMANCER },
  skeleton: { id: 'skeleton', label: 'Skeleton', def: SKELETON },
  chimera: { id: 'chimera', label: 'Chimera', def: CHIMERA },
  // terrain items that appear in the legend
  barrel: { id: 'barrel', label: 'Barrel', def: { prop: true } },
  tree: { id: 'tree', label: 'Tree', def: { prop: true } },
  tower: { id: 'tower', label: 'Wizard Tower', def: { prop: true } },
};
// The order of the palette (the knight only ever comes from a cavalry).
export const TABS = [
  { id: 'army', label: 'Army', items: ['soldier', 'flamethrower', 'sniper', 'grenadier', 'archer', 'cowboy', 'ninja'] },
  { id: 'robots', label: 'Robots', items: ['trooper', 'shieldtrooper', 'volttrooper', 'jettrooper', 'malftrooper', 'gatlingtrooper', 'mechazord'] }, // the Juggernaut's, Drill Trooper's and Magnet Trooper's code is kept, but they aren't in the palette (add 'drilltrooper' or 'magnettrooper' here to bring one back)
  { id: 'magic', label: 'Magic', items: ['mage', 'gibbondore', 'bubblewitch', 'magician', 'genie', 'vampire', 'druid'] }, // The Gandalligator's, Gravity Wizard's and Bard's code is kept, but they aren't in the palette: add 'gandalligator', 'gravity' or 'bard' here to bring one back
  { id: 'terrain', label: 'Terrain', items: ['wall', 'water', 'ice', 'mine', 'barrel', 'tree', 'tower'] },
];
// The secrets: each is won, or given by a code or a link, and kept by this browser. While none has been found there is no tab
// for them; when one is, this one appears between Magic and Terrain, with whoever has been found in it.
// King Dracula: win a team battle against a MechaZaur with a Vampire still standing (having started with three).
// Gobling Gizard: let him out of the safe's lamp.
// Captain Saltbeard: win a team battle with water painted on the field, three of your units in or beside it and a Grenadier
// still standing.
export const SECRETS_TAB = { id: 'secrets', label: 'Secrets', items: [] };
// the Admin tab, where Pantheon stands: it comes into the toolbox with either of the Pantheon's codes, and stays (main.js)
// Pantheon himself is put away for now (his art, code and the admin that goes by his name are all kept): true brings him back
export const PANTHEON_UNIT_ON = false;
export const ADMIN_TAB = { id: 'admin', label: 'Admin', items: PANTHEON_UNIT_ON ? ['pantheon'] : [] };
// (Limpy is not in the tab until his code has put him there)
export const LIMPY_CODE = 'cameron_character';
export function showLimpy() {
  if (!ADMIN_TAB.items.includes('limpy')) ADMIN_TAB.items.push('limpy');
}
// (and Fortune likewise, with his)
export const FORTUNE_CODE = 'curtis_character';
export function showFortune() {
  if (!ADMIN_TAB.items.includes('fortune')) ADMIN_TAB.items.push('fortune');
}
// (and Pheonix, with his)
export const PHEONIX_CODE = 'eliza_character';
export const PHEONIX_ON = false; // (removed from the game at the user's request; the code is all kept)
export function showPheonix() {
  if (PHEONIX_ON && !ADMIN_TAB.items.includes('pheonix')) ADMIN_TAB.items.push('pheonix');
}
export function showAdminTab() {
  if (ADMIN_TAB.items.length && !TABS.includes(ADMIN_TAB)) TABS.splice(TABS.findIndex((t) => t.id === 'terrain'), 0, ADMIN_TAB);
}
// the magic units (the Magic tab, and the ones kept out of it): their spells always find Fortune, where the common units' shots miss him
export const MAGICS = new Set(['mage', 'gibbondore', 'bubblewitch', 'magician', 'magicdouble', 'genie', 'vampire', 'druid', 'gravity', 'bard', 'gandalligator']);
export const SECRETS = new Set(['kingdracula', 'gizard', 'snoozalot', 'saltbeard', 'moneyman', 'pantheon', 'goalie', 'limpy', 'fortune', 'pheonix']);
// Each is kept in the browser's storage, twice over (local storage and a cookie, so that clearing one does not lose it), and
// the browser is asked not to throw it away when it is short of room. There is no server to remember it for a different
// browser or device, so for those there is a link (a `?king=` or `?salt=` and a code) that unlocks it when it is opened there.
export const KING_CODE = 'night-ruler-7';
export const SALT_CODE = 'salty-sea-9';
export const PANTHEON_CODE = 'pantheon_worldadmin'; // (his old code for the Secrets tab, now off: he comes from the admin panel, or by PANTHEON_SUMMON)
export const PANTHEON_SUMMON = 'pantheon_rises_k7'; // (typed codes are compared in small letters)
const SECRET = {
  kingdracula: { key: 'sketch-clash-king', code: KING_CODE, param: 'king', found: false },
  gizard: { key: 'sketch-clash-gizard', code: null, param: null, found: false }, // (won by letting him out of the lamp)
  snoozalot: { key: 'sketch-clash-snooze', code: null, param: null, found: false }, // (won by getting him across the field asleep)
  goalie: { key: 'sketch-clash-goalie', code: null, param: null, found: false }, // (won by icing the field and pressing the puck)
  saltbeard: { key: 'sketch-clash-salt', code: SALT_CODE, param: 'salt', found: false },
  moneyman: { key: 'sketch-clash-moneyman', code: null, param: null, found: false }, // (won only by opening his safe)
  pantheon: { key: 'sketch-clash-pantheon', code: PANTHEON_CODE, param: null, found: false }, // (his code, and nothing else)
};
// Captain Saltbeard is switched off (his code, art and attacks are all kept, in saltbeard.js and art_salt.js): set this to
// true to bring him back as a secret.
export const SALT_ON = false;
// Mr Moneyman and his safe are switched off the same way (kept in money.js, safe.js and the art): true brings them back
export const MONEY_ON = false;
// the safe itself, which a Wizard unlocks with a key from a wizard tower (safe.js, keysafe.js)
export const SAFE_ON = true;
// Pantheon, the towering armoured egg (art_pantheon.js), is kept out of the Secrets tab the same way: he is for admins only
// (typed by name in the admin panel, or called by the code Pantheon_Rises_K7). true would make him a plain secret, opened by PANTHEON_CODE
export const PANTHEON_ON = false;
// The Goalie (goalie.js, art_goalie.js, icerink.js) was taken out at the user's word: false keeps him out of the Secrets tab, the
// Bestiary, the admin panel and groups, and stops the ice-rink puck from ever appearing. true brings him all back.
export const GOALIE_ON = false;
const SECRET_IDS = Object.keys(SECRET).filter((id) => (id !== 'saltbeard' || SALT_ON) && (id !== 'moneyman' || MONEY_ON) && (id !== 'pantheon' || PANTHEON_ON) && (id !== 'goalie' || GOALIE_ON));
function showSecrets() {
  SECRETS_TAB.items = SECRET_IDS.filter((id) => SECRET[id].found);
  if (SECRETS_TAB.items.length && !TABS.includes(SECRETS_TAB)) TABS.splice(TABS.findIndex((t) => t.id === 'terrain'), 0, SECRETS_TAB);
}
function keepSecret(id) {
  const key = SECRET[id].key;
  try {
    localStorage.setItem(key, '1');
  } catch {
    // storage may be blocked
  }
  try {
    document.cookie = `${key}=1; max-age=${60 * 60 * 24 * 365 * 5}; path=/; SameSite=Lax`;
  } catch {
    // (nor cookies)
  }
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  } catch {
    // (a request only)
  }
}
export function secretFound(id) {
  return SECRET[id].found;
}
export function unlockSecret(id) {
  SECRET[id].found = true;
  keepSecret(id);
  showSecrets();
}
export function secretLink(id) {
  return `${location.origin}${location.pathname}?${SECRET[id].param}=${SECRET[id].code}`;
}
export const kingUnlocked = () => secretFound('kingdracula');
export const unlockKing = () => unlockSecret('kingdracula');
export const kingLink = () => secretLink('kingdracula');
export const saltUnlocked = () => secretFound('saltbeard');
export const unlockSalt = () => unlockSecret('saltbeard');
export const saltLink = () => secretLink('saltbeard');
// (a code typed into the Enter Code window: which secret it opens, if any)
export function secretOfCode(code) {
  return SECRET_IDS.find((id) => SECRET[id].code === code) || null;
}
(function loadSecrets() {
  const q = (() => {
    try {
      return new URLSearchParams(location.search);
    } catch {
      return null;
    }
  })();
  let linked = false;
  for (const id of SECRET_IDS) {
    const m = SECRET[id];
    let found = false;
    try {
      found = localStorage.getItem(m.key) === '1';
    } catch {
      // (not there)
    }
    try {
      if (!found && document.cookie.split('; ').includes(`${m.key}=1`)) found = true;
    } catch {
      // (nor there)
    }
    // opened from a link made by someone who has it
    if (q && m.code && m.param && q.get(m.param) === m.code) {
      found = true;
      q.delete(m.param);
      linked = true;
    }
    if (found) {
      m.found = true;
      keepSecret(id); // (so that each of the two covers for the other)
    }
  }
  if (linked) {
    try {
      const rest = q.toString();
      history.replaceState(null, '', location.pathname + (rest ? `?${rest}` : '') + location.hash);
    } catch {
      // (no link)
    }
  }
  showSecrets();
})();
export const TERRAIN_LABELS = { wall: 'Wall', water: 'Water', ice: 'Ice', mine: 'Mines', barrel: 'Barrel', tree: 'Tree', tower: 'Wizard Tower' };
export const PALETTE_ORDER = TABS[0].items;
export const SPECIES_ORDER = [...TABS[0].items, ...TABS[1].items, ...TABS[2].items, 'gizard', 'kingdracula', 'snoozalot', 'saltbeard', 'moneyman', 'pantheon', 'limpy', 'fortune', 'pheonix', 'goalie', 'barrel', 'tree', 'tower'];
