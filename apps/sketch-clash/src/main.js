import { BESTIARY } from './bestiary.js?v=775';
import { TEAMS, TAU, K, UNIT, PIVOT, IDLE_PIVOT, IDLE_AIM, FEET, SPECIES, SPECIES_ORDER, TABS, TERRAIN_LABELS, ZAP_TIME, kingUnlocked, saltUnlocked, unlockSecret, secretFound, secretLink, secretOfCode, SALT_ON, MONEY_ON, PANTHEON_ON, GOALIE_ON, PANTHEON_SUMMON, ADMIN_TAB, showAdminTab, LIMPY_CODE, showLimpy, FORTUNE_CODE, showFortune, PHEONIX_CODE, PHEONIX_ON, showPheonix, PANTHEON_UNIT_ON, SAFE_ON } from './config.js?v=775';
import { buildCreatureArt } from './creatures.js?v=775';
import { buildEggArt, drawMagicHatWorn, drawGenieKnotWorn, drawGizardTailsWorn, drawSnoozeCapWorn, drawDruidHatWorn, drawGravityHairWorn, drawBardCapWorn, drawVampHairWorn } from './art_eggs.js?v=775';
import { drawVineUnit, drawWhipUnit, drawShroomUnit, drawWallUnit, drawBrambleUnit } from './druid.js?v=775';
import { drawWellUnit } from './gravity.js?v=775';
import { drawBiteBack, drawBiteFront } from './vampire.js?v=775';
import { buildTerrainArt, renderGround, drawTowerMagic, hasTerrainIcon, paintTerrainIcon, WATER, ICE } from './terrain.js?v=775';
import { WaterLayer } from './water.js?v=775';
import { beginUnitPictures, drawPictured, PICTURED } from './unitcache.js?v=775';
import { mp, initMultiplayer, mpFrame, mpMute, mpSeen, mpPress, mpHeld, mpAskMap, mpClear, mpUndo, MP_COLOURS } from './multiplayer.js?v=775';
import { makeHistory, forgetHistory } from './history.js?v=775';
import { readPresets, writePresets, takePreset, layPreset, packPreset, unpackPreset, sameMap } from './presets.js?v=775';
import { Sfx } from './sfx.js?v=775';
import { World } from './world.js?v=775';
import { TREE_BURN } from './fire.js?v=775';
import { buildSprites, drawLayer, paintIcon, withArtScale } from './sprites.js?v=775';
import { buildUnitArt, drawDrop } from './art_units.js?v=775';
import { drawGibbonHatWorn } from './gibbon.js?v=775';
import { drawGatorHatWorn } from './gator.js?v=775';
import { drawMagnetGround, drawMagnetAir } from './magnet.js?v=775';
import { drawTwisterUnit, drawSandLip } from './genie.js?v=775';
import { drawStormOrbs, drawEruptionBack, drawLampAndEruption } from './gizard.js?v=775';
import { makePuck, stepPuck, puckUnder, drawPuck } from './icerink.js?v=775';
import { drawSlapPuck, drawIceBit, iceOnGround } from './goalie.js?v=775';
import { makeDream, stepDream, dreamStir, dreamRub, dreamEnd, dreamSkip, drawDreamMarks, drawSlumber, drawThrownPillow } from './snooze.js?v=775';
import { readOrder, readCommand, announce, drawAnnouncement, adminOf, anyPower, setPower, healAll, killAll, nuke, meteors, drawAdmin, sizeOf, smite, storm, dropMeteor, tornado, unitAt, grab, drag as carry, release, endBoss, revive, arrive, calm, drawAdminGround, unleash, bigBanner, dropBanner } from './admin.js?v=775';
import { ashClip } from './warp.js?v=775';
import { placePortal, convert } from './tricks.js?v=775';
import { claimOwner, recallOwner, isOwner, canSign, send, post, listen, forgetOwner } from './broadcast.js?v=775';
import { pushMoves, drawMove, drawMelt } from './gizard_moves.js?v=775';
import { liftShots } from './lift.js?v=775';
import { drawLamp, drawFlames, drawUnit, drawLuckWave, drawFx, placeUnit, burnOverlay, drawHitFlash, drawDizzyEyes, dropMark, arrowMark, stepMarks, drawMarks, hasIcon, paintUnitIcon, paintKingShadow, drawShortCircuit } from './draw_units.js?v=775';
import { drawLimpyThrown } from './art_limpy.js?v=775';
import { limpyThrowAt } from './config.js?v=775';
import { drawSafe, drawSafeLoot, drawHandshake, moneyUnit, summonSafe, safeAtStart } from './safe.js?v=775';
import { safeUnder } from './keysafe.js?v=775';

const $ = (id) => document.getElementById(id);
const wrap = $('stage-wrap');
const floorCanvas = $('floor');
const groundCanvas = $('ground');
const stageCanvas = $('stage');
const water = new WaterLayer($('water'));
let ctx = stageCanvas.getContext('2d'); // (briefly another canvas while a group member's unit is drawn with its outline)
const banner = $('banner');
const midline = $('midline');
const labelRed = $('label-red');
const labelBlue = $('label-blue');
const legend = $('legend');
const clearBtn = $('clear');
const undoBtn = $('undo');
const redoBtn = $('redo');
const eraserBtn = $('eraser');
const pauseBtn = $('pause');
const teamToggle = $('team-toggle');
const startBtn = $('start');
const brushInput = $('brush');
const brushDot = $('brush-dot');
const palette = $('palette');

const sprites = { ...buildSprites(), ...buildUnitArt(), ...buildCreatureArt(), ...buildEggArt() };
const terrainArt = buildTerrainArt();
const world = new World();
const history = makeHistory(world);
const sfx = new Sfx();
world.sfx = (name, x) => sfx.play(name, x, W);

// The battlefield is a fixed ~860 units wide whatever the screen: units, ranges
// and speeds always keep the same size relative to the screen, as in the original.
const UNIT_ZOOM = 1.613; // screen px per world unit: a unit is the same size on the field as its toolbar icon (42px canvas = 84 art units)
let W = 1; // field size in world units
let H = 1;
let Z = 1; // screen px per world unit
let ZY = 1; // (the same up and down, but for a joiner whose window is a different shape from the host's)
let cssW = 0;
let cssH = 0;
let ratio = 1; // device pixels per screen px
let dpr = 1; // device pixels per world unit
let brush = 9; // the cursor ring is about 29px across on screen, like the original, and one tap drops one unit
let paused = false;
let groundDirty = true;
let groundVer = -1;
const gctx = groundCanvas.getContext('2d');
const drawList = [];
let erasing = false;
let over = false;
let overWinner = null; // who won, kept for the group
const ptr = { x: 0, y: 0, inside: false, down: false };

// A fallen unit leaves its headgear on the ground (a cavalry just becomes
// a knight); blasts throw it into the air first, arrows stay stuck in. All of
// it fades away after a while.
let marks = [];
world.onDeath = (u) => {
  if (!u.def.creature && !u.def.noDrop) marks.push(dropMark(u.species, u.x, u.y + FEET - 4));
};
world.onDebrisLand = (d) => marks.push(dropMark(d.species, d.x, d.y + FEET - 4));
world.onArrowLand = (a) => marks.push(arrowMark(a));

function paintAny(canvas, id, art = sprites) {
  if (hasTerrainIcon(id)) paintTerrainIcon(canvas, id);
  else if (hasIcon(id)) paintUnitIcon(canvas, art, id);
  else paintIcon(canvas, art, id);
}

// The palette: four tabs (Army, Robots, Magic, Terrain), each with its own units.
// The icons are the same art as on the field.
let species = 'soldier';
let tabIndex = 0;
let unitButtons = [];
const unitTip = $('unit-tip');
const unitsEl = $('units');
const tabsEl = $('tabs');
const labelOf = (id) => TERRAIN_LABELS[id] || SPECIES[id].label;
function pickUnit(b) {
  species = b.dataset.species;
  for (const o of unitButtons) o.setAttribute('aria-pressed', String(o === b));
}
function buildUnits() {
  unitsEl.textContent = '';
  unitButtons = [];
  unitTip.hidden = true;
  if (!TABS[tabIndex].items.length) {
    const note = document.createElement('span');
    note.className = 'units-empty';
    note.textContent = 'Nothing here yet';
    unitsEl.append(note);
  }
  TABS[tabIndex].items.forEach((id, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'unit-btn';
    b.dataset.species = id;
    b.setAttribute('aria-pressed', String(id === species));
    b.setAttribute('aria-label', labelOf(id));
    const c = document.createElement('canvas');
    c.width = 132;
    c.height = 108;
    b.append(c);
    unitsEl.append(b);
    paintAny(c, id);
    b.addEventListener('click', () => pickUnit(b));
    // hovering shows the name and the number key that picks it
    b.addEventListener('pointerenter', () => {
      unitTip.innerHTML = `<b>${labelOf(id)}</b> <i>${i + 1}</i>`;
      unitTip.hidden = false;
      const pr = palette.getBoundingClientRect();
      const br = b.getBoundingClientRect();
      unitTip.style.left = `${br.left - pr.left + br.width / 2}px`;
      unitTip.style.bottom = `${pr.bottom - unitsEl.getBoundingClientRect().top + 3}px`;
    });
    b.addEventListener('pointerleave', () => {
      unitTip.hidden = true;
    });
    unitButtons.push(b);
  });
}
function pickTab(i) {
  tabIndex = i;
  species = TABS[i].items[0] || null; // an empty tab leaves nothing in hand to place
  [...tabsEl.children].forEach((t, j) => t.setAttribute('aria-selected', String(j === i)));
  buildUnits();
}
function buildTabs() {
  tabsEl.textContent = '';
  TABS.forEach((t, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.textContent = t.label;
    b.setAttribute('aria-selected', String(i === tabIndex));
    if (t.locked) {
      b.disabled = true;
      b.setAttribute('aria-disabled', 'true');
    } else b.addEventListener('click', () => pickTab(i));
    tabsEl.append(b);
  });
}
// Pantheon's tab in the toolbox (this browser keeps it once a code has brought it)
const ADMIN_TAB_KEY = 'sketch-clash-pantheon-tab';
const LIMPY_KEY = 'sketch-clash-limpy-char'; // (Limpy stands in that tab only once his own code has brought him)
const FORTUNE_KEY = 'sketch-clash-fortune-char'; // (and Fortune, the elf, by his own code)
const PHEONIX_KEY = 'sketch-clash-pheonix-char'; // (and Pheonix, who brings up boars, by his)
try {
  if (localStorage.getItem(PHEONIX_KEY) === '1') showPheonix();
  if (localStorage.getItem(FORTUNE_KEY) === '1') showFortune();
  if (localStorage.getItem(LIMPY_KEY) === '1') showLimpy();
  if (localStorage.getItem(ADMIN_TAB_KEY) === '1') showAdminTab();
} catch {
  /* nothing kept: the code brings it back */
}
function bringAdminTab(open) {
  const was = TABS[tabIndex]; // (the new tab may push this one along)
  showAdminTab();
  tabIndex = TABS.indexOf(was);
  buildTabs();
  if (open) pickTab(TABS.indexOf(ADMIN_TAB));
  beastPics = null;
  try {
    localStorage.setItem(ADMIN_TAB_KEY, '1');
  } catch {
    /* not kept, then */
  }
}
buildTabs();
pickTab(0);
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const n = Number(e.key);
  if (n >= 1 && n <= unitButtons.length) pickUnit(unitButtons[n - 1]);
});

// ---------- Layout ----------
// In a group there is one battlefield, as big as the biggest window in it. Every screen fills its own window and shows the
// units at the normal single-player size: a window smaller than the battlefield shows part of it, and can be dragged around.
let sizeKey = '';
let viewX = 0; // where the battlefield's left / top edge sits in the window, in screen pixels (0 or less when it is bigger)
let viewY = 0;
let view = { grouped: false, cw: 0, ch: 0, vw: 0, vh: 0 };

// puts the battlefield where the view says (and the marks that sit on it with it)
function applyView() {
  const { grouped, cw } = view;
  for (const c of [floorCanvas, $('water'), groundCanvas, stageCanvas]) {
    if (grouped) {
      c.style.left = `${viewX}px`;
      c.style.top = `${viewY}px`;
    } else {
      c.style.left = c.style.top = '';
    }
  }
  midline.style.left = grouped ? `${viewX + cw / 2}px` : '';
  $('label-red').style.left = grouped ? `${viewX + cw * 0.25}px` : '';
  $('label-blue').style.left = grouped ? `${viewX + cw * 0.75}px` : '';
}

// the window always shows the straight middle of the battlefield (a smaller window shows the middle part, with no panning)
function centreView() {
  const { cw, ch, vw, vh } = view;
  viewX = Math.round((vw - cw) / 2);
  viewY = Math.round((vh - ch) / 2);
}

function resize() {
  const r = wrap.getBoundingClientRect();
  const vw = Math.max(1, Math.floor(r.width));
  const vh = Math.max(1, Math.floor(r.height));
  const px = Math.min(window.devicePixelRatio || 1, 2);
  const grouped = !!(mp.role && mp.fieldW);
  const key = `${vw}x${vh}@${px}:${mp.role}:${mp.fieldW}x${mp.fieldH}`;
  if (key === sizeKey) return;
  sizeKey = key;
  cssW = vw;
  cssH = vh;
  ratio = px;
  Z = UNIT_ZOOM;
  ZY = Z;
  W = grouped ? mp.fieldW : vw / Z;
  H = grouped ? mp.fieldH : vh / Z;
  dpr = ratio * Z;
  const cw = grouped ? Math.max(1, Math.round(W * Z)) : vw;
  const ch = grouped ? Math.max(1, Math.round(H * Z)) : vh;
  for (const c of [floorCanvas, $('water'), groundCanvas, stageCanvas]) {
    c.width = Math.floor(cw * ratio);
    c.height = Math.floor(ch * ratio);
    const s = c.style;
    if (grouped) {
      s.inset = 'auto';
      s.width = `${cw}px`;
      s.height = `${ch}px`;
    } else {
      s.inset = s.width = s.height = s.left = s.top = '';
    }
  }
  view = { grouped, cw, ch, vw, vh };
  centreView();
  applyView();
  water.resize(W, H, dpr);
  world.resize(W, H);
  groundDirty = true;
  renderFloor();
  relayMap();
}
new ResizeObserver(resize).observe(wrap);
window.addEventListener('resize', resize);

// ---------- Painting ----------
function canPaint() {
  // (a team battle can be drawn on while it is going on; only the finished one is left alone until New battle)
  return erasing || !(world.mode === 'team' && over);
}

// Team battle: red owns the left half, blue the right.
function teamAt(x) {
  return world.mode === 'team' ? (x < W / 2 ? 'red' : 'blue') : null;
}

// Units go down on a lattice. A drag lays columns along the path of the stroke
// (so curves bend the formation, as in the original); a tap fills a patch.
// Romans stand in a square grid, everyone else in staggered rows.
// Cells are [along, across, staggered].
const LATTICE = {
  default: [15.5, 12.5, true],
  trooper: [22, 17, true],
  jettrooper: [22, 17, true],
  shieldtrooper: [26, 20, true],
  drilltrooper: [22, 17, true],
  magnettrooper: [22, 17, true],
  volttrooper: [22, 17, true],
  malftrooper: [20, 16, true],
  gatlingtrooper: [26, 20, true],
  juggernaut: [43, 31, true],
  roman: [17.4, 17.6, false],
  cavalry: [34, 22, true],
  boar: [22, 15, true],
  rat: [12, 9, true],
  ant: [11, 8, true],
  ape: [21, 18, true],
  alligator: [30, 16, true],
  piranha: [16, 12, true],
  snake: [20, 12, true],
  cheetah: [27, 15, true],
  slime: [20, 15, true],
  giant: [42, 36, true],
  dragon: [48, 30, true],
  mechazord: [36, 26, true],
  mage: [16, 13, true],
  bubblewitch: [16, 13, true],
  magician: [16, 13, true],
  druid: [18, 15, true],
  gravity: [18, 15, true],
  bard: [18, 15, true],
  vampire: [18, 15, true],
  kingdracula: [34, 28, true],
  moneyman: [34, 28, true],
  saltbeard: [34, 28, true],
  genie: [18, 15, true],
  gizard: [22, 18, true],
  snoozalot: [34, 28, true],
  pantheon: [52, 40, true],
  limpy: [34, 28, true],
  goalie: [34, 28, true],
  gibbondore: [34, 28, true],
  gandalligator: [48, 32, true],
  chimera: [132, 94, true],
};

// Terrain: walls, water and ice are painted as strokes; the rest are dropped along the drag.
const TERRAIN_SET = new Set(['wall', 'water', 'ice', 'mine', 'barrel', 'tree', 'tower']);
// room: about how wide one is. off: how far below the pointer its foot goes
const DISCRETE = { mine: { room: 15, off: 2 }, barrel: { room: 15, off: 7 }, tree: { room: 23, off: 15 }, tower: { room: 34, off: 16 } };
let tstroke = null;
const STROKE_BASE = { wall: 13.5, water: 24.5, ice: 24.5 };

function brushWidth() {
  return Math.max(1, brush / 9); // the default ring gives the normal width; a bigger ring paints a proportionally thicker stroke
}

function putProp(kind, x, y) {
  const { off } = DISCRETE[kind];
  if (x < 8 || x > W - 8 || y < 12 || y > H - 12) return false;
  if (!world.propFits(kind, x, y + off)) return false;
  const p = world.addProp(kind, x, y + off);
  if (p && mp.side) p.by = mp.side; // (in a group: so that this player's Clear can take it away again)
  history.prop(p);
  return true;
}

// somewhere at random under the brush
function underBrush(kind, x, y) {
  const a = Math.random() * TAU;
  const r = Math.sqrt(Math.random()) * Math.max(brush, 6);
  return putProp(kind, x + Math.cos(a) * r, y + Math.sin(a) * r);
}

// A tap with a small brush drops one right where it lands; with a big brush it fills the circle.
function propPatch(kind, x, y) {
  const { room } = DISCRETE[kind];
  if (brush <= 12) {
    putProp(kind, x, y);
    return;
  }
  const tries = Math.ceil((brush / room) ** 2 * 5);
  for (let n = 0; n < tries; n++) underBrush(kind, x, y);
}

function terrainDown(x, y) {
  const kind = species;
  x = Math.min(W - 8, Math.max(8, x));
  y = Math.min(H - 12, Math.max(12, y));
  if (DISCRETE[kind]) {
    propPatch(kind, x, y);
    tstroke = { kind, lx: x, ly: y };
  } else {
    tstroke = { kind, st: world.terrain.begin(kind, x, y, STROKE_BASE[kind] * brushWidth()), lx: x, ly: y };
    if (mp.side) tstroke.st.by = mp.side;
    history.stroke(tstroke.st);
  }
}

function terrainMove(x, y) {
  if (!tstroke) return;
  x = Math.min(W - 8, Math.max(8, x));
  y = Math.min(H - 12, Math.max(12, y));
  const t = tstroke;
  if (t.st) {
    const d = Math.hypot(x - t.lx, y - t.ly);
    const n = Math.max(1, Math.ceil(d / 3));
    for (let i = 1; i <= n; i++) world.terrain.extend(t.st, t.lx + ((x - t.lx) * i) / n, t.ly + ((y - t.ly) * i) / n);
    t.lx = x;
    t.ly = y;
    return;
  }
  // along a drag they are tried all the time and go down wherever there is room, as in the original
  const STEP = 4;
  let d = Math.hypot(x - t.lx, y - t.ly);
  while (d >= STEP) {
    t.lx += ((x - t.lx) / d) * STEP;
    t.ly += ((y - t.ly) / d) * STEP;
    for (let n = 1 + Math.floor(brush / 14); n > 0; n--) underBrush(t.kind, t.lx, t.ly);
    d = Math.hypot(x - t.lx, y - t.ly);
  }
}
let stroke = null;

function startStroke(x, y) {
  stroke = {
    ox: x,
    oy: y,
    sp: species,
    occ: new Set(),
    started: false,
    dragged: false,
    s: 0,
    nextI: 0,
    lx: x,
    ly: y,
    made: [],
    ang: 0,
    angSet: false,
  };
}

// a unit the player puts down: in a group it wears its owner's outline
function put(sp, team, x, y) {
  const u = world.addUnit(sp, team, x, y);
  if (mp.role === 'host') u.mpOwner = 'host';
  history.unit(u);
  return u;
}

function canPlace(px, py, team) {
  if (px < 14 || px > W - 14 || py < 24 || py > H - 24) return false;
  if (mp.side && world.mode === 'team' && team !== mp.side) return false; // (in a Red vs Blue group, only on your own side)
  const half = W / 2;
  if (team === 'red' && px > half - 10) return false;
  if (team === 'blue' && px < half + 10) return false;
  return true;
}

// A tap or a held press: a patch of the lattice around the pointer.
function dab(x, y) {
  if (erasing) {
    // (with a sleepwalker about, rubbing is not a step for Undo, and rubbing too close to him wakes him)
    if (dream.phase === 'walk' || dream.phase === 'woken') {
      world.eraseAt(x, y, Math.max(brush, 7), null);
      dreamRub(world, dream, x, y, Math.max(brush, 7), say);
    } else history.change(() => world.eraseAt(x, y, Math.max(brush, 7), world.mode === 'team' ? mp.side : null));
    return;
  }
  if (!stroke) startStroke(x, y);
  stroke.started = true;
  if (stroke.sp === 'roman') {
    if (brush < 12 && stroke.made.length && !stroke.dragged) return; // one click, one Roman
    // Romans go down thick and overlapping; they sort themselves into ranks when you let go
    const team = teamAt(x);
    const n = brush < 12 ? 1 : Math.max(2, Math.min(14, Math.round((brush * brush) / 150)));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const r = Math.sqrt(Math.random()) * brush;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (canPlace(px, py, team)) stroke.made.push(put('roman', team, px, py));
    }
    return;
  }
  // Units scatter loosely inside the ring, as in the original: no two closer than a unit's width,
  // so a tap with a big brush fills the whole circle and a drag leaves a band as wide as the ring.
  const { sp } = stroke;
  // a one-of-a-kind goes down singly, right where you tap, however big the ring; and not at all if he's already out
  if (SPECIES[sp].def.unique) {
    const team = teamAt(x);
    if (!world.atLimit(sp) && canPlace(x, y, team)) stroke.made.push(put(sp, team, x, y));
    return;
  }
  const D = (LATTICE[sp] || LATTICE.default)[1] * 0.72;
  const pts = stroke.pts || (stroke.pts = []);
  // a tap with the ring small (the default) drops exactly one unit where you tap, as in the original
  if (!stroke.dragged && brush <= 12) {
    const team = teamAt(x);
    if (!pts.length && canPlace(x, y, team)) {
      pts.push({ x, y });
      stroke.made.push(put(sp, team, x, y));
    }
    return;
  }
  const area = (brush * brush) / (D * D);
  const tries = Math.ceil(area * (stroke.dragged ? 0.8 : 4)) + 1;
  for (let n = 0; n < tries; n++) {
    const a = Math.random() * TAU;
    const r = brush < 2 ? 0 : Math.sqrt(Math.random()) * brush;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    const team = teamAt(px);
    if (!canPlace(px, py, team)) continue;
    let near = false;
    for (const q of pts) {
      if ((q.x - px) ** 2 + (q.y - py) ** 2 < D * D) {
        near = true;
        break;
      }
    }
    if (near) continue;
    pts.push({ x: px, y: py });
    stroke.made.push(put(sp, team, px, py));
  }
}

let distAcc = 0;
let timeAcc = 0;
let lastPaint = null;

// the admin's World flip: the canvases are turned on the screen (the buttons stay as they are)
let turned = 0;
function turnField(deg) {
  if (deg === turned) return;
  turned = deg;
  for (const c of wrap.querySelectorAll(':scope > canvas')) c.style.rotate = deg ? `${deg}deg` : '';
}

// (and drained of colour while the admin has stopped time)
let drained = false;
function greyField(on) {
  if (on === drained) return;
  drained = on;
  for (const c of wrap.querySelectorAll(':scope > canvas')) c.style.filter = on ? 'grayscale(1) contrast(1.05)' : '';
}

function setPointer(e) {
  const r = stageCanvas.getBoundingClientRect();
  let x = e.clientX - r.left;
  let y = e.clientY - r.top;
  if (turned) {
    // (the field is turned under the pointer: turn the pointer back)
    const a = (-turned * Math.PI) / 180;
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    x = dx * Math.cos(a) - dy * Math.sin(a) + stageCanvas.offsetWidth / 2;
    y = dx * Math.sin(a) + dy * Math.cos(a) + stageCanvas.offsetHeight / 2;
  }
  ptr.x = x / Z;
  ptr.y = y / Z;
}

// Drops a dab every `step` pixels of travel, carrying the leftover
// distance across pointer events so spacing stays even.
function paintSegment(x0, y0, x1, y1) {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  if (!dist) return;
  const step = Math.max(8, brush * 0.5);
  let pos = step - distAcc;
  while (pos <= dist) {
    const t = pos / dist;
    dab(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t);
    pos += step;
  }
  distAcc = dist - (pos - step);
}

stageCanvas.addEventListener('pointerdown', (e) => {
  setPointer(e);
  if (adminTool) {
    ptr.inside = true;
    try {
      stageCanvas.setPointerCapture(e.pointerId);
    } catch {
      // (dragging still works without it)
    }
    adminTouch();
    return;
  }
  // (pressing the puck on the ice brings the Goalie out, standing where it lay)
  if (!erasing && puckUnder(puck, ptr.x, ptr.y)) {
    puck.on = false;
    history.begin();
    world.addUnit('goalie', null, puck.x, puck.y - FEET);
    history.end();
    openSecret('goalie');
    return;
  }
  // (pressing the shut safe gets its hint, and puts nothing down)
  if (!erasing && safeUnder(world, ptr.x, ptr.y)) {
    $('safe-panel').hidden = false;
    return;
  }
  ptr.inside = true;
  ptr.down = true;
  mpPress(true);
  try {
    stageCanvas.setPointerCapture(e.pointerId);
  } catch {
    // capture is only a convenience; painting still works without it
  }
  distAcc = 0;
  timeAcc = 0;
  lastPaint = { x: ptr.x, y: ptr.y };
  stroke = null;
  tstroke = null;
  history.begin(); // (what this press does is one step to undo)
  if (erasing) {
    if (canPaint()) dab(ptr.x, ptr.y);
  } else if (!species) {
    return;
  } else if (TERRAIN_SET.has(species)) {
    if (canPaint()) terrainDown(ptr.x, ptr.y);
  } else if (canPaint()) {
    startStroke(ptr.x, ptr.y);
  }
});

stageCanvas.addEventListener('pointermove', (e) => {
  setPointer(e);
  ptr.inside = true;
  if (adminHand) {
    carry(world, adminHand, ptr.x, ptr.y);
    return;
  }
  if (ptr.down && tstroke && canPaint()) {
    terrainMove(ptr.x, ptr.y);
    return;
  }
  if (!ptr.down || !canPaint() || !lastPaint) return;
  if (erasing) {
    paintSegment(lastPaint.x, lastPaint.y, ptr.x, ptr.y);
    lastPaint = { x: ptr.x, y: ptr.y };
    return;
  }
  if (!stroke) return;
  if (stroke.sp === 'roman') {
    stroke.started = true;
    stroke.dragged = true;
    paintSegment(lastPaint.x, lastPaint.y, ptr.x, ptr.y);
    lastPaint = { x: ptr.x, y: ptr.y };
    return;
  }
  if (!stroke.started) {
    if (Math.hypot(ptr.x - stroke.ox, ptr.y - stroke.oy) < 5) return;
    dab(stroke.ox, stroke.oy);
    lastPaint = { x: stroke.ox, y: stroke.oy };
  }
  stroke.dragged = true;
  paintSegment(lastPaint.x, lastPaint.y, ptr.x, ptr.y);
  lastPaint = { x: ptr.x, y: ptr.y };
});

function endPaint(e) {
  if (adminHand) {
    release(world, adminHand);
    adminHand = null;
    return;
  }
  // a tap that never travelled still drops a patch
  if (ptr.down && stroke && !stroke.started && canPaint() && !erasing) dab(stroke.ox, stroke.oy);
  history.end();
  mpPress(false);
  ptr.down = false;
  stroke = null;
  if (tstroke && tstroke.st) groundDirty = true;
  tstroke = null;
  if (e.pointerType !== 'mouse') ptr.inside = false;
}
stageCanvas.addEventListener('pointerup', endPaint);
stageCanvas.addEventListener('pointercancel', endPaint);
stageCanvas.addEventListener('pointerleave', () => {
  if (!ptr.down) ptr.inside = false;
});

// The brush size meter: all the way down is a single unit per click.
function setBrush(v) {
  brush = Math.min(90, Math.max(0, Math.round(v * 10) / 10));
  brushInput.value = String(brush);
  brushDot.style.setProperty('--dot', `${4 + (brush / 90) * 16}px`);
}
brushInput.addEventListener('input', () => setBrush(Number(brushInput.value)));
// As in the original, the mouse wheel is the brush control: scroll up for a bigger brush, down for a smaller one.
// It works anywhere on the page, and smooth trackpad scrolling gives smooth sizes.
window.addEventListener(
  'wheel',
  (e) => {
    if (e.target.closest && e.target.closest('.settings-card, .admin')) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1;
    const d = Math.max(-150, Math.min(150, e.deltaY * unit));
    setBrush(brush - d * 0.1);
    ringShow = 1.2;
  },
  { passive: false },
);
document.addEventListener('keydown', (e) => {
  if (e.key === '[') setBrush(brush - 3);
  else if (e.key === ']') setBrush(brush + 3);
});
setBrush(brush);

// ---------- Draggable palette and admin panel ----------
// Press and hold anywhere on one and move it around the screen.
// A press that doesn't travel is still a normal click on a tab or unit.
const DRAG_THRESHOLD = 5;
// (`may(e)`: whether a press there can take hold of it)
function draggable(el, may = () => true) {
  let drag = null;
  let moved = false;
  const fixed = () => getComputedStyle(el).position === 'fixed';
  function move(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.sx;
    const dy = e.clientY - drag.sy;
    if (!moved) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      moved = true;
      el.classList.add('dragging');
    }
    const left = Math.max(0, Math.min(drag.room.width - drag.w, drag.left + dx));
    const top = Math.max(0, Math.min(drag.room.height - drag.h, drag.top + dy));
    el.style.transform = 'none';
    el.style.right = 'auto';
    el.style.bottom = 'auto';
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
    // (a taller page of the panel then scrolls rather than hanging off the bottom)
    if (fixed()) el.style.maxHeight = `${Math.max(drag.h, drag.room.height - top - 10)}px`;
  }
  function end(e) {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    el.classList.remove('dragging');
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', end);
    window.removeEventListener('pointercancel', end);
  }
  el.addEventListener('pointerdown', (e) => {
    moved = false;
    if ((e.pointerType === 'mouse' && e.button !== 0) || !may(e)) return;
    const own = el.getBoundingClientRect();
    const room = fixed() ? { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight } : wrap.getBoundingClientRect();
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, left: own.left - room.left, top: own.top - room.top, w: own.width, h: own.height, room };
    // Follow the pointer on the window, so a fast flick that leaves it between two events still drags it.
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  });
  // A drag that ends over a button must not also click it.
  el.addEventListener('click', (e) => {
    if (!moved) return;
    e.stopPropagation();
    e.preventDefault();
    moved = false;
  }, true);
}
draggable(palette);
// (not from the typing box; and on a touch screen, when the panel is too tall to fit and so scrolls, only by its title)
draggable($('admin-panel'), (e) => {
  const panel = e.currentTarget;
  return !e.target.closest('input') && (e.pointerType === 'mouse' || !!e.target.closest('.mp-head') || panel.scrollHeight <= panel.clientHeight + 1);
});

// ---------- Controls ----------
function reset() {
  dreamEnd(world, dream);
  world.clear();
  marks = [];
  over = false;
  result.hidden = true;
  modal.hidden = true;
  // (clearing in the middle of a team battle puts the field back to getting ready: START comes back)
  startBtn.hidden = world.mode !== 'team' || mp.role === 'joiner';
  layMap(); // (a map's trees and water come back with it)
}
// In a group's team battle, Clear takes away only your own side; the other side stays. A battle that was going (or done) goes
// back to getting ready
function clearSide(side) {
  world.clearSide(side);
  if (!world.started && !over) return;
  world.started = false;
  world.stats = null;
  over = false;
  result.hidden = true;
  modal.hidden = true;
  startBtn.hidden = false;
}
clearBtn.addEventListener('click', () => {
  if (mp.role && world.mode === 'team' && mp.side) {
    if (mp.role === 'joiner') mpClear();
    else history.change(() => clearSide(mp.side));
  } else if (mp.role !== 'joiner') history.change(reset);
});

// Undo and Redo. In a group each player has their own, and the host does it for a joiner
function stepBack(redo) {
  if (mp.role === 'joiner') {
    mpUndo(redo);
    return;
  }
  if (world.mode === 'team' && over) return;
  if (redo) history.redo();
  else history.undo();
  groundDirty = true;
}
undoBtn.addEventListener('click', () => stepBack(false));
redoBtn.addEventListener('click', () => stepBack(true));
document.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.target.tagName === 'INPUT') return;
  const k = e.key.toLowerCase();
  if (k !== 'z' && k !== 'y') return;
  e.preventDefault();
  stepBack(k === 'y' || e.shiftKey);
});

eraserBtn.addEventListener('click', () => {
  erasing = !erasing;
  eraserBtn.setAttribute('aria-pressed', String(erasing));
});

// ---------- Sir Snoozalot (snooze.js) ----------
const dream = makeDream();
const puck = makePuck(); // (icerink.js: the Goalie's)
let toastTimer = 0;
// a note at the top of the screen for a few seconds
function say(bold, rest, seconds = 6) {
  const toast = $('secret-toast');
  const b = document.createElement('b');
  b.textContent = bold;
  toast.replaceChildren(b, rest);
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, seconds * 1000);
}
// (any press, key or wheel starts the three minutes again)
for (const type of ['pointerdown', 'keydown', 'wheel']) window.addEventListener(type, () => dreamStir(dream), { capture: true, passive: true });

// ---------- Maps ----------
// A map is a preset: a ground colour under everything, and some terrain laid down on it. Plain is the empty white field.
// Forest: the floor all grass, trees round the border, and a wobbly river running from the top right corner to the bottom left.
// It is laid again whenever the field is cleared, so Clear and New battle give you the map's own starting field.
let mapId = 'plain';
let preset = null; // the saved map that is down, if one is (presets.js)
const fctx = floorCanvas.getContext('2d');
// the groups the maps are listed under, in order
const MAP_GROUPS = [
  { id: 'natural', label: 'Natural' },
];
const MAPS = [
  {
    id: 'plain',
    group: 'natural',
    label: 'Plain',
    sub: 'The empty white field.',
  },
  {
    id: 'forest',
    group: 'natural',
    label: 'Forest',
    sub: 'Grass, trees all round and a river across.',
  },
  {
    id: 'swamp',
    group: 'natural',
    label: 'Swamp',
    sub: 'Murky ground, green water, trees and mangroves.',
  },
  {
    id: 'tundra',
    group: 'natural',
    label: 'Tundra',
    sub: 'Snow, scattered pines, ice patches and ponds.',
  },
];

// the ground under each map: a flat colour with small tufts, and for the swamp patches of mud and a few reeds
const FLOORS = {
  forest: { base: '#8dcf5c', dark: '#5fa63c', light: '#b3e684' },
  swamp: { base: '#8a9a55', dark: '#566a30', light: '#aab878', mud: '#78874a', reed: true },
  tundra: { base: '#eaf1f7', dark: '#b4c9db', light: '#ffffff' },
};

// a hash of two numbers, 0..1: the same every time, so the grass never shifts between redraws
const grassHash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

// The grass floor: flat green with small tufts of three blades, a few darker and a few lighter
function renderFloor() {
  const fl = FLOORS[mapId];
  floorCanvas.hidden = !fl;
  water.setPalette(mapId === 'swamp' ? 'swamp' : 'clear'); // (the swamp's water is murky and green, whoever paints it)
  if (!fl) return;
  fctx.setTransform(1, 0, 0, 1, 0, 0);
  fctx.clearRect(0, 0, floorCanvas.width, floorCanvas.height);
  fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  fctx.fillStyle = fl.base;
  fctx.fillRect(0, 0, W, H);
  fctx.lineCap = 'round';
  fctx.lineJoin = 'round';
  const STEP = 23;
  for (let gy = -1; gy * STEP < H + STEP; gy++) {
    for (let gx = -1; gx * STEP < W + STEP; gx++) {
      const a = grassHash(gx, gy);
      const b = grassHash(gx + 17.3, gy - 4.1);
      const c = grassHash(gx - 9.7, gy + 21.9);
      const x = (gx + 0.15 + a * 0.7) * STEP;
      const y = (gy + 0.15 + b * 0.7) * STEP;
      const s = 0.8 + c * 0.5; // (a little bigger or smaller)
      const light = c > 0.8;
      if (fl.mud) {
        const m = grassHash(gx * 1.7 + 3, gy * 2.3 - 5);
        if (m > 0.86) {
          fctx.fillStyle = fl.mud;
          fctx.beginPath();
          fctx.ellipse(x + 3, y + 2, 9 + m * 13, 5 + m * 6, 0, 0, TAU);
          fctx.fill();
        }
      }
      if (fl.reed && b < 0.1) {
        // a reed with its brown head
        fctx.strokeStyle = '#5d6e34';
        fctx.lineWidth = 1.5;
        fctx.beginPath();
        fctx.moveTo(x, y);
        fctx.lineTo(x + 0.6, y - 12 * s);
        fctx.stroke();
        fctx.fillStyle = '#85582f';
        fctx.beginPath();
        fctx.ellipse(x + 0.6, y - 14.5 * s, 1.7, 3.4 * s, 0, 0, TAU);
        fctx.fill();
      }
      fctx.strokeStyle = light ? fl.light : fl.dark;
      fctx.lineWidth = light ? 1.3 : 1.5;
      fctx.beginPath();
      fctx.moveTo(x - 3.4 * s, y);
      fctx.quadraticCurveTo(x - 3 * s, y - 3 * s, x - 4.6 * s, y - 5.4 * s);
      fctx.moveTo(x, y);
      fctx.quadraticCurveTo(x + 0.2 * s, y - 4 * s, x - 0.6 * s, y - 7.6 * s);
      fctx.moveTo(x + 3.2 * s, y);
      fctx.quadraticCurveTo(x + 2.8 * s, y - 3 * s, x + 4.4 * s, y - 5.2 * s);
      fctx.stroke();
    }
  }
}


// the forest's trees are always laid out the same way: these are the crown centres on a 1710 x 820 field (the picture the layout was copied from),
// stretched to fit whatever size the field is, so the forest looks the same every time
const FOREST_TREES = [
  // top, left to right (a few stand over the title)
  [20, 205], [105, 200], [185, 255], [265, 285], [330, 215], [350, 265], [430, 295], [410, 195], [480, 225], [520, 290],
  [570, 235], [560, 300], [615, 260], [640, 215], [690, 210], [680, 255], [725, 235], [795, 255], [870, 270], [940, 260],
  [990, 225], [930, 215], [1025, 265], [1060, 295], [1010, 215], [1100, 250], [1140, 280], [1190, 250], [1215, 285],
  [1275, 260], [1315, 285], [1370, 245], [1425, 260], [1475, 215], [1440, 205], [60, 255], [225, 250], [300, 300], [455, 260], [600, 205], [760, 215], [835, 225], [900, 300], [1060, 215], [1250, 215], [1330, 225],
  // left side, top to bottom
  [20, 290], [90, 310], [40, 385], [110, 370], [25, 450], [100, 440], [60, 510], [125, 525], [30, 575], [70, 610],
  [105, 650], [30, 660], [80, 700], [45, 780], [70, 825],
  // right side, top to bottom
  [1610, 365], [1675, 350], [1620, 430], [1690, 440], [1575, 480], [1650, 495], [1700, 540], [1580, 565], [1640, 575],
  [1690, 600], [1600, 645], [1660, 655], [1700, 705], [1610, 720], [1650, 765], [1580, 745], [1695, 795], [1620, 815],
  [1660, 865], [1690, 920],
  // bottom, left to right (the unit palette covers the middle)
  [265, 920], [360, 905], [340, 870], [440, 855], [480, 810], [520, 895], [560, 930], [450, 925], [600, 830], [650, 850],
  [700, 925], [745, 845], [780, 940], [830, 860], [880, 830], [930, 820], [985, 835], [1050, 880], [1120, 825], [1150, 860],
  [1190, 910], [1250, 810], [1280, 880], [1330, 830], [1340, 905], [1395, 870], [1450, 890], [1440, 840], [1510, 860],
  [1560, 900], [1590, 830], [1620, 880], [1670, 910], [1690, 850],
];
const FOREST_REF = { w: 1710, top: 180, h: 820, trunk: 75 }; // (a crown sits about 75 px above its foot)

function layTrees() {
  const T = world.terrain;
  const placed = [];
  const near = (x, y, gap) => placed.some(([px, py]) => (px - x) ** 2 + (py - y) ** 2 < gap * gap);
  const plant = (x, y, i) => {
    const p = world.addProp('tree', x, y);
    p.scenery = true; // (part of the map: not counted in the legend)
    p.size = 0.92 + 0.2 * grassHash(i, 7);
    placed.push([x, y]);
  };
  // the hand-copied trees are drawn in towards the edge they are nearest, so the forest hugs the border
  const hug = (x, y) => {
    const d = [x, W - x, y - 24, H - 3 - y];
    const m = d.indexOf(Math.min(...d));
    const k = d[m] - Math.min(d[m], 70) * 0.35; // (every tree ends up within about 25 of its edge)
    if (m === 0) return [x - k, y];
    if (m === 1) return [x + k, y];
    if (m === 2) return [x, y - k];
    return [x, y + k];
  };
  const base = FOREST_TREES.map(([cx, cy]) => hug((cx / FOREST_REF.w) * W, Math.min(0.985, (cy + FOREST_REF.trunk - FOREST_REF.top) / FOREST_REF.h) * H));
  base.forEach(([x, y], i) => {
    if (i % 3 !== 1 && !near(x, y, 22)) plant(x, y, i); // (two of every three of the hand-copied trees)
  });
  // the trees touch all four sides of the screen: three staggered rows right along each edge (only the river breaks them)
  const S = 30;
  const edge = (n, at) => {
    for (let k = 0; k < n; k++) {
      for (const row of [0, 1, 2]) {
        const [x, y] = at(k + (row % 2) * 0.5, row * 19);
        if (x < 0 || x > W || y < 0 || y > H || near(x, y, 24)) continue; // (they stand over the river where it meets the edge)
        plant(x, y, 500 + k * 3 + row + Math.round(x + y));
      }
    }
  };
  const jit = (k, s) => (grassHash(Math.floor(k * 2), s) - 0.5) * 7;
  edge(Math.ceil(W / S), (k, d) => [k * S + jit(k, 1), 24 + d + jit(k, 2)]); // top (the crowns run off the top)
  edge(Math.ceil(W / S), (k, d) => [k * S + jit(k, 3), H - 3 - d + jit(k, 4) * 0.3]); // bottom
  edge(Math.ceil(H / S), (k, d) => [3 + d + jit(k, 5) * 0.4, k * S + 24 + jit(k, 6)]); // left
  edge(Math.ceil(H / S), (k, d) => [W - 3 - d + jit(k, 7) * 0.4, k * S + 24 + jit(k, 8)]); // right
  // the four corners are filled in too (a gap there leaves room to put units in the trees)
  let c = 0;
  for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    for (let r = 0; r < 4; r++) {
      for (let q = 0; q < 4; q++) {
        c++;
        const ox = q * 19 + (r % 2) * 9 + (grassHash(c, 11) - 0.5) * 6;
        const oy = r * 19 + (grassHash(c, 12) - 0.5) * 5;
        const x = fx ? W - 4 - ox : 4 + ox;
        const y = fy ? H - 3 - oy : 24 + oy;
        if (x < 0 || x > W || near(x, y, 19)) continue;
        plant(x, y, 900 + c);
      }
    }
  }
}

// the river: a wide band of water from the top right corner to the bottom left. Its course is copied from the same picture as the trees
// (centre line on the 1710 x 820 field), so it is the same every time
const FOREST_RIVER = [
  [1790, 40], [1700, 55], [1600, 105], [1500, 165], [1400, 205], [1300, 235], [1200, 265], [1100, 295], [1000, 335], [900, 385],
  [800, 405], [700, 455], [600, 495], [500, 535], [400, 565], [300, 605], [200, 665], [100, 720], [20, 780], [-60, 850],
];
function layRiver() {
  const P = FOREST_RIVER;
  const at = (i) => P[Math.max(0, Math.min(P.length - 1, i))];
  let st = null;
  for (let i = 0; i < P.length - 1; i++) {
    for (let s = 0; s < 12; s++) {
      const t = s / 12;
      // (Catmull-Rom: a smooth curve through the points)
      const q = (k) => {
        const a = at(i - 1)[k];
        const b = at(i)[k];
        const c = at(i + 1)[k];
        const d = at(i + 2)[k];
        return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
      };
      const x = (q(0) / FOREST_REF.w) * W;
      const y = (q(1) / FOREST_REF.h) * H;
      if (!st) {
        st = world.terrain.begin('water', x, y, 80);
        st.scenery = true; // (part of the map)
      } else world.terrain.extend(st, x, y);
    }
  }
}

// the swamp: a wide murky river winding across with a lake in the middle and two small ponds, a few mangroves wading along the banks,
// and trees scattered all over the map (no border). Fixed, as fractions of the field.
const SWAMP_WATER = [
  [140, [[-0.06, 0.3], [0.15, 0.34], [0.34, 0.5], [0.5, 0.56], [0.66, 0.62], [0.8, 0.6]]], // the river: it stops short of the right edge, so there is always a way round on dry land
  [230, [[0.4, 0.52], [0.5, 0.57], [0.6, 0.6]]], // the lake in the middle of it
  [110, [[0.8, 0.2], [0.87, 0.24], [0.92, 0.22]]],
  [110, [[0.08, 0.8], [0.15, 0.84], [0.24, 0.82]]],
];
// a smooth curve through fixed points (Catmull-Rom), as field coordinates
function swampCurve(pts, per) {
  const out = [];
  const at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    for (let s = 0; s < per; s++) {
      const t = s / per;
      const q = (k) => {
        const a = at(i - 1)[k];
        const b = at(i)[k];
        const c = at(i + 1)[k];
        const d = at(i + 2)[k];
        return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
      };
      out.push([q(0) * W, q(1) * H]);
    }
  }
  return out;
}
function layPonds() {
  for (const [w, pts] of SWAMP_WATER) {
    let st = null;
    for (const [x, y] of swampCurve(pts, 10)) {
      if (!st) {
        st = world.terrain.begin('water', x, y, w);
        st.scenery = true; // (part of the map)
      } else world.terrain.extend(st, x, y);
    }
  }
}
// lily pads: a few scattered on the water, singly and in twos
function layPads() {
  const T = world.terrain;
  const pad = (x, y) => {
    const s = T.begin('lily', x, y, 26);
    s.scenery = true; // (part of the map)
  };
  const deep = (x, y, r) => {
    if (!(T.at(x, y) & WATER)) return false;
    for (let a = 0; a < 8; a++) if (!(T.at(x + Math.cos((a / 8) * TAU) * r, y + Math.sin((a / 8) * TAU) * r) & WATER)) return false;
    return true;
  };
  // out on the open water
  for (let gy = 0; gy < 9; gy++) {
    for (let gx = 0; gx < 14; gx++) {
      if (grassHash(gx + 3.3, gy * 1.9 + 1) > 0.2) continue;
      const x = ((gx + 0.2 + 0.6 * grassHash(gx, gy + 5)) / 14) * W;
      const y = ((gy + 0.2 + 0.6 * grassHash(gx + 7, gy)) / 9) * H;
      if (!deep(x, y, 16)) continue;
      pad(x, y);
      if (grassHash(gx * 2, gy * 3) < 0.25) {
        const a = grassHash(gx, gy * 5) * TAU;
        const x2 = x + Math.cos(a) * 22;
        const y2 = y + Math.sin(a) * 22;
        if (deep(x2, y2, 10)) pad(x2, y2);
      }
    }
  }
}

function layMarsh() {
  const T = world.terrain;
  const placed = [];
  const near = (x, y, gap) => placed.some(([px, py]) => (px - x) ** 2 + (py - y) ** 2 < gap * gap);
  const plant = (x, y, i, kind, size) => {
    const p = world.addProp('tree', x, y);
    p.scenery = true;
    if (kind === 'bare') p.bare = true;
    if (kind === 'mangrove') p.mangrove = true;
    p.size = (size || 1) * (0.92 + 0.16 * grassHash(i, 7));
    placed.push([x, y]);
  };
  // a few mangroves wading along the banks of the river and the lake, on alternate sides
  let n = 0;
  for (const [w, pts] of SWAMP_WATER) {
    if (w < 130) continue;
    const line = swampCurve(pts, 10);
    for (let i = 8; i < line.length - 8; i += 16) {
      const [x0, y0] = line[i - 3];
      const [x1, y1] = line[i + 3];
      const len = Math.hypot(x1 - x0, y1 - y0) || 1;
      const side = n++ % 2 ? 1 : -1;
      const x = line[i][0] + (-(y1 - y0) / len) * side * w * 0.46;
      const y = line[i][1] + ((x1 - x0) / len) * side * w * 0.46;
      if (x < 70 || x > W - 70 || y < 90 || y > H - 70 || near(x, y, 240)) continue;
      plant(x, y, 900 + n, 'mangrove', 0.85);
    }
  }
  // the rest of the trees are scattered over the whole map, mostly leafy ones, a few dead; never in the water
  const COLS = 15;
  const ROWS = 11;
  for (let gy = 0; gy < ROWS; gy++) {
    for (let gx = 0; gx < COLS; gx++) {
      const h1 = grassHash(gx + 0.5, gy * 1.3);
      const h2 = grassHash(gx * 1.7, gy + 0.3);
      const h3 = grassHash(gx + 9.1, gy + 4.7);
      const h4 = grassHash(gx * 2.3 + 1, gy * 0.7 + 8);
      if (h3 > 0.62) continue;
      const x = ((gx + 0.15 + 0.7 * h1) / COLS) * W;
      const y = ((gy + 0.15 + 0.7 * h2) / ROWS) * H;
      if (y < 50 || y > H - 20 || T.near(x, y, 24, WATER) || near(x, y, 40)) continue;
      plant(x, y, gx * 31 + gy, h4 < 0.06 ? 'bare' : 'leafy');
    }
  }
}

// the tundra: bare snow with a few separate oval patches of ice and a few oval ponds of open water, and snowy pines scattered all over (none in a ring
// round the edge). Fixed, as fractions of the field.
// [centre x, centre y (as fractions of the field), half width, half height, tilt]
const TUNDRA_ICE = [[0.22, 0.41, 120, 98, -0.12], [0.76, 0.29, 110, 88, 0.1], [0.56, 0.82, 105, 80, -0.05]];
const TUNDRA_WATER = [[0.57, 0.52, 76, 62, 0.3], [0.2, 0.76, 66, 54, -0.25], [0.84, 0.64, 60, 50, 0.35], [0.38, 0.16, 56, 46, 0.1]];
function layTundra() {
  const T = world.terrain;
  for (const [kind, list] of [['ice', TUNDRA_ICE], ['water', TUNDRA_WATER]]) {
    for (const [fx, fy, rx, ry, rot] of list) T.oval(kind, fx * W, fy * H, rx, ry, rot).scenery = true; // (part of the map)
  }
  // the pines, all over the snow but not on the ice or in the water
  const placed = [];
  const near = (x, y, gap) => placed.some(([px, py]) => (px - x) ** 2 + (py - y) ** 2 < gap * gap);
  const COLS = 20;
  const ROWS = 14;
  for (let gy = 0; gy < ROWS; gy++) {
    for (let gx = 0; gx < COLS; gx++) {
      if (grassHash(gx + 9.1, gy + 4.7) > 0.88) continue;
      const x = ((gx + 0.15 + 0.7 * grassHash(gx + 0.5, gy * 1.3)) / COLS) * W;
      const y = ((gy + 0.15 + 0.7 * grassHash(gx * 1.7, gy + 0.3)) / ROWS) * H;
      if (y < 40 || y > H - 12 || T.near(x, y, 20, WATER | ICE) || near(x, y, 33)) continue;
      const p = world.addProp('tree', x, y);
      p.scenery = true;
      p.pine = true;
      p.size = 0.9 + 0.2 * grassHash(gx * 7 + gy, 7);
      placed.push([x, y]);
    }
  }
}

function layMap() {
  if (mp.role === 'joiner') return;
  if (preset) {
    layPreset(world, preset, W, H);
    return;
  }
  if (mapId === 'forest') {
    layRiver();
    layTrees();
  } else if (mapId === 'swamp') {
    layPonds();
    layPads();
    layMarsh();
  } else if (mapId === 'tundra') {
    layTundra();
  }
}

// the window changed size: the map's own trees and river are laid out again to fit (units and whatever you drew stay)
function relayMap() {
  if ((mapId === 'plain' && !preset) || mp.role === 'joiner') return;
  const T = world.terrain;
  world.props = world.props.filter((p) => !p.scenery);
  T.strokes = T.strokes.filter((s) => !s.scenery);
  T.restamp();
  T.version++;
  layMap();
}

const mapPanel = $('map-panel');
const mapChoices = $('map-choices');
const mapLead = $('map-lead');
// (the host puts a map down and clears the field; a joiner can only ask for one, and the host says yes or no)
function pickMap(id) {
  if (!MAPS.some((m) => m.id === id)) return;
  preset = null;
  mapId = id;
  renderFloor();
  forgetHistory();
  reset();
}
function buildMapChoices() {
  mapChoices.textContent = '';
  const asking = mp.role === 'joiner';
  mapLead.textContent = asking ? 'Ask the host to change the map. They will get to say yes or no.' : 'Pick a map. It lays out the ground and terrain for you, and clears the field.';
  for (const g of MAP_GROUPS) {
    const h = document.createElement('h3');
    h.className = 'bz-tab map-group';
    const maps = MAPS.filter((x) => x.group === g.id);
    const name = document.createElement('span');
    name.textContent = g.label;
    const count = document.createElement('em');
    count.textContent = `${maps.length} maps`;
    h.append(name, count);
    mapChoices.append(h);
    for (const m of maps) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mp-choice';
      b.setAttribute('aria-pressed', String(m.id === mapId && (asking || !preset)));
      const pic = document.createElement('span');
      pic.className = 'mp-choice-icon';
      const shot = document.createElement('img');
      shot.src = `maps/${m.id}.jpg?v=775`; // (the map itself, as it looks on a laptop, with nothing over it)
      shot.alt = '';
      pic.append(shot);
      const t = document.createElement('b');
      t.textContent = m.label;
      const s = document.createElement('small');
      s.textContent = m.sub;
      b.append(pic, t, s);
      b.addEventListener('click', () => {
        mapPanel.hidden = true;
        if (asking) {
          if (m.id !== mapId) mpAskMap(m.id);
        } else pickMap(m.id);
      });
      mapChoices.append(b);
    }
  }
  if (!asking) addPresets();
}

// ---------- Presets: maps you save yourself ----------
function pickPreset(p) {
  preset = p;
  mapId = MAPS.some((m) => m.id === p.map) ? p.map : 'plain';
  renderFloor();
  forgetHistory();
  reset();
}
// a small picture of the field with its terrain and no units, for a preset's card
function mapPicture() {
  const pic = document.createElement('canvas');
  pic.width = 320;
  pic.height = Math.max(1, Math.round((320 * H) / W));
  const g = pic.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, pic.width, pic.height);
  const lay = (c) => g.drawImage(c, 0, 0, pic.width, pic.height);
  if (!floorCanvas.hidden) lay(floorCanvas);
  lay($('water'));
  lay(groundCanvas);
  const spare = document.createElement('canvas');
  spare.width = stageCanvas.width;
  spare.height = stageCanvas.height;
  const was = ctx;
  ctx = spare.getContext('2d');
  for (const p of [...world.props].sort((a, b) => a.y - b.y)) {
    if (p.dead) continue;
    if (p.type !== 'mine') drawProp(p);
    else {
      const k = PROP_SCALE.mine;
      ctx.setTransform(dpr * k, 0, 0, dpr * k, p.x * dpr, p.y * dpr);
      drawLayer(ctx, terrainArt.mine);
    }
  }
  ctx = was;
  lay(spare);
  return pic.toDataURL('image/jpeg', 0.75);
}
function addPresets() {
  const list = readPresets();
  const h = document.createElement('h3');
  h.className = 'bz-tab map-group';
  const name = document.createElement('span');
  name.textContent = 'Presets';
  const count = document.createElement('em');
  count.textContent = `${list.length} saved`;
  h.append(name, count);
  const save = document.createElement('button');
  save.type = 'button';
  save.className = 'mp-btn preset-save';
  save.textContent = 'Save this map';
  save.addEventListener('click', () => {
    const all = readPresets();
    all.push(takePreset(world, all, mapId, W, H, mapPicture()));
    if (writePresets(all)) {
      buildMapChoices();
      mapChoices.querySelector(`.preset-name[data-id="${all[all.length - 1].id}"]`)?.focus();
    } else mapLead.textContent = "Couldn't save it: this browser has no room left. Delete a preset and try again.";
  });
  mapChoices.append(h, save);
  addPasteRow();
  for (const p of list) {
    const card = document.createElement('div');
    card.className = 'mp-choice preset';
    card.setAttribute('aria-pressed', String(!!preset && preset.id === p.id));
    // the picture loads it
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'preset-load';
    b.setAttribute('aria-label', `Load ${p.name}`);
    const pic = document.createElement('span');
    pic.className = 'mp-choice-icon';
    const shot = document.createElement('img');
    if (String(p.thumb).startsWith('data:image/')) shot.src = p.thumb;
    shot.alt = '';
    pic.append(shot);
    b.append(pic);
    b.addEventListener('click', () => {
      mapPanel.hidden = true;
      pickPreset(p);
    });
    // its name, typed over to change it
    const title = document.createElement('input');
    title.type = 'text';
    title.className = 'preset-name';
    title.value = p.name;
    title.maxLength = 24;
    title.spellcheck = false;
    title.autocomplete = 'off';
    title.dataset.id = p.id;
    title.setAttribute('aria-label', 'Preset name');
    title.addEventListener('focus', () => title.select());
    title.addEventListener('keydown', (e) => {
      e.stopPropagation(); // (typing a name is not the game's shortcuts)
      if (e.key === 'Enter') title.blur();
      else if (e.key === 'Escape') {
        title.blur();
        mapPanel.hidden = true;
      }
    });
    title.addEventListener('change', () => {
      const all = readPresets();
      const mine = all.find((x) => x.id === p.id);
      if (!mine) return;
      const typed = title.value.trim();
      if (typed) {
        mine.name = typed;
        if (!writePresets(all)) return;
        p.name = typed;
        b.setAttribute('aria-label', `Load ${typed}`);
      }
      title.value = p.name; // (left empty, it keeps the name it had)
    });
    // (deleting takes a second press, so that one slip doesn't lose a map)
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'preset-del';
    del.textContent = '×';
    del.setAttribute('aria-label', 'Delete preset');
    del.addEventListener('click', () => {
      if (del.textContent === '×') {
        del.textContent = 'Delete?';
        return;
      }
      writePresets(readPresets().filter((x) => x.id !== p.id));
      buildMapChoices();
    });
    card.append(b, title, shareButton(p), del);
    mapChoices.append(card);
  }
}
// ---------- taking a saved map to another browser or device ----------
// (there is no server: the link carries the whole map, and opening or pasting it saves and lays it there)
const linkFor = async (p) => `${location.origin}${location.pathname}#map=${await packPreset(p)}`;
// puts a map from a link among the presets and lays it down. False if it isn't a map link
async function addSharedMap(text) {
  const got = await unpackPreset(text);
  if (!got || mp.role === 'joiner') return false;
  const all = readPresets();
  let mine = all.find((x) => sameMap(x, got));
  if (!mine) {
    mine = { id: Date.now(), ...got, thumb: '' };
    if (/^Preset \d+$/.test(mine.name) && all.some((x) => x.name === mine.name)) {
      mine.name = `Preset ${1 + all.reduce((top, x) => Math.max(top, Number(/^Preset (\d+)$/.exec(x.name)?.[1]) || 0), 0)}`;
    }
    all.push(mine);
    writePresets(all); // (if there is no room it is still laid down, just not kept)
  }
  mapPanel.hidden = true;
  pickPreset(mine);
  // its picture, once it has been drawn
  if (!mine.thumb) {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (preset !== mine) return;
      const now = readPresets();
      const kept = now.find((x) => x.id === mine.id);
      mine.thumb = mapPicture();
      if (kept) {
        kept.thumb = mine.thumb;
        writePresets(now);
      }
    }));
  }
  return true;
}
function addPasteRow() {
  const row = document.createElement('form');
  row.className = 'preset-paste';
  const box = document.createElement('input');
  box.type = 'text';
  box.className = 'preset-link';
  box.placeholder = 'Paste a map link';
  box.autocomplete = 'off';
  box.spellcheck = false;
  box.setAttribute('aria-label', 'Map link');
  box.addEventListener('keydown', (e) => {
    e.stopPropagation(); // (pasting is not the game's shortcuts)
    if (e.key === 'Escape') mapPanel.hidden = true;
  });
  const go = document.createElement('button');
  go.type = 'submit';
  go.className = 'mp-btn';
  go.textContent = 'Add';
  const status = document.createElement('p');
  status.className = 'mp-status preset-status';
  status.setAttribute('role', 'status');
  row.append(box, go, status);
  row.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!box.value.trim()) return;
    if (!(await addSharedMap(box.value))) status.textContent = "That isn't a map link.";
  });
  mapChoices.append(row);
}
// the button on a saved map that copies its link
function shareButton(p) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'preset-share';
  b.textContent = 'Copy link';
  let link = '';
  linkFor(p).then((l) => (link = l)); // (made ahead, so that copying happens on the press itself)
  b.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(link || (await linkFor(p)));
      b.textContent = 'Copied!';
      setTimeout(() => (b.textContent = 'Copy link'), 1600);
    } catch {
      // no clipboard here: the link is shown to be copied by hand
      const box = mapChoices.querySelector('.preset-link');
      box.value = link;
      box.scrollIntoView({ block: 'nearest' });
      box.select();
      mapChoices.querySelector('.preset-status').textContent = 'Copy the link in the box.';
    }
  });
  return b;
}
// a map link opened in this browser
async function openMapLink() {
  if (!location.hash.startsWith('#map=')) return;
  const text = location.hash;
  window.history.replaceState(null, '', location.pathname + location.search); // (so that a refresh doesn't lay it again)
  if (await addSharedMap(text)) return;
  buildMapChoices();
  mapPanel.hidden = false;
  mapChoices.querySelector('.preset-status').textContent = "That map link didn't work. Check that all of it was copied.";
  mapChoices.querySelector('.preset-status').scrollIntoView({ block: 'nearest' });
}
window.addEventListener('hashchange', openMapLink);
$('map-btn').addEventListener('click', () => {
  mapPanel.hidden = !mapPanel.hidden;
  if (!mapPanel.hidden) {
    buildMapChoices();
    settingsPanel.hidden = true;
    codePanel.hidden = true;
  }
});
$('map-close').addEventListener('click', () => {
  mapPanel.hidden = true;
});
mapPanel.addEventListener('pointerdown', (e) => {
  if (e.target === mapPanel) mapPanel.hidden = true;
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') mapPanel.hidden = true;
});

// Settings: one switch, Lammy Mode. Off (the default) crowds shove apart hard like the original;
// on brings back the old, softer crowd physics.
const settingsPanel = $('settings-panel');
const lammyToggle = $('lammy-toggle');
function setLammy(on) {
  world.lammy = on;
  lammyToggle.checked = on;
  try {
    localStorage.setItem('sketch-clash-lammy', on ? '1' : '0');
  } catch {
    // storage may be blocked; the switch still works for this visit
  }
}
try {
  setLammy(localStorage.getItem('sketch-clash-lammy') === '1');
} catch {
  setLammy(false);
}
lammyToggle.addEventListener('change', () => setLammy(lammyToggle.checked));
// the gear opens and shuts Settings (so does the comma key)
$('settings').addEventListener('click', () => {
  settingsPanel.hidden = !settingsPanel.hidden;
  if (!settingsPanel.hidden) {
    codePanel.hidden = true;
    mapPanel.hidden = true;
  }
});

// the safe's hint
const safePanel = $('safe-panel');
$('safe-close').addEventListener('click', () => {
  safePanel.hidden = true;
});
safePanel.addEventListener('pointerdown', (e) => {
  if (e.target === safePanel) safePanel.hidden = true;
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') safePanel.hidden = true;
});
// ---------- the admin panel (the code "Admin_C0DE"; admin.js) ----------
const ADMIN_KEY = 'sketch-clash-admin';
// "Pantheon_ADMIN_C0DE" makes an admin who goes by the Pantheon: a blue tag on what is said, and no ADMIN ABUSE. It is kept
// by this browser until "Admin_C0DE" or the owner's code is given again.
const PERSONA_KEY = 'sketch-clash-persona';
// "Limpy_CAMER0N_Admin_Code" is the same, but the admin goes by Limpy: a black tag. (`persona` is who this browser is, if anyone.)
let persona = null;
try {
  persona = localStorage.getItem(PERSONA_KEY);
} catch {
  /* nothing kept */
}
let pantheon = persona === 'pantheon';
let limpy = persona === 'limpy';
let fortune = persona === 'fortune'; // ("Fortune_ADM1N_C0DE": an admin who goes by Fortune, a green tag, and no ADMIN ABUSE)
let phoenix = persona === 'phoenix'; // ("Phoenix_ADM1N_C0DE": an admin who goes by Phoenix, a lavender tag, and no ADMIN ABUSE)
function setPersona(who) {
  persona = who;
  pantheon = who === 'pantheon';
  limpy = who === 'limpy';
  phoenix = who === 'phoenix';
  fortune = who === 'fortune';
  try {
    if (who) localStorage.setItem(PERSONA_KEY, who);
    else localStorage.removeItem(PERSONA_KEY);
  } catch {
    /* not kept, then */
  }
}
// (`false` puts either of them down)
function setPantheon(on) {
  setPersona(on ? 'pantheon' : null);
}
const adminBtn = $('admin-btn');
const adminPanel = $('admin-panel');
const adminInput = $('admin-input');
const adminStatus = $('admin-status');
try {
  adminBtn.hidden = localStorage.getItem(ADMIN_KEY) !== '1';
} catch {
  /* nothing kept: the code brings it back */
}
function openAdmin() {
  adminBtn.hidden = false;
  if (onPhone() && adminTool) $('secret-toast').hidden = true;
  if (onPhone()) setTool(null);
  adminPanel.hidden = false;
  showAdmin();
  try {
    localStorage.setItem(ADMIN_KEY, '1');
  } catch {
    /* not kept, then */
  }
  adminInput.focus();
}
// puts the things ordered on the field, in a huddle somewhere in sight (on their side's half, in a team battle). How many
// it managed is the answer
function adminSpawn({ thing, count, side }) {
  const team = world.mode === 'team' ? side || (Math.random() < 0.5 ? 'red' : 'blue') : null;
  const x = W * (team === 'red' ? 0.18 + Math.random() * 0.18 : team === 'blue' ? 0.64 + Math.random() * 0.18 : 0.25 + Math.random() * 0.5);
  const y = H * (0.36 + Math.random() * 0.28);
  const fit = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  let made = 0;
  history.begin();
  if (DISCRETE[thing]) {
    const { room, off } = DISCRETE[thing];
    for (let i = 0; i < count * 30 && made < count; i++) {
      const a = Math.random() * TAU;
      const r = i ? Math.sqrt(Math.random()) * room * (1 + Math.sqrt(count)) : 0;
      if (putProp(thing, x + Math.cos(a) * r, y - off + Math.sin(a) * r)) made++;
    }
  } else if (TERRAIN_SET.has(thing)) {
    for (made = 0; made < Math.min(count, 12); made++) {
      const px = made ? W * (0.15 + Math.random() * 0.7) : x;
      const py = made ? H * (0.3 + Math.random() * 0.4) : y;
      let st;
      if (thing === 'wall') {
        st = world.terrain.begin(thing, px - 40, py, STROKE_BASE.wall);
        for (let d = -37; d <= 40; d += 3) world.terrain.extend(st, px + d, py);
      } else st = world.terrain.oval(thing, px, py, 38, 24);
      history.stroke(st);
    }
  } else {
    const apart = (LATTICE[thing] || LATTICE.default)[1] * 0.8;
    for (; made < count; made++) {
      const a = made * 2.4;
      const r = apart * Math.sqrt(made);
      put(thing, team, fit(x + Math.cos(a) * r, team === 'blue' ? W / 2 + 16 : 16, team === 'red' ? W / 2 - 16 : W - 16), fit(y + Math.sin(a) * r, 40, H - 40)).conjured = true;
    }
  }
  history.end();
  if (made) {
    if (DISCRETE[thing] || TERRAIN_SET.has(thing)) arrive(world, x, y);
    else for (const u of world.units.slice(-Math.min(made, 60))) arrive(world, u.x, u.y);
    for (let i = 0; i < 14; i++) {
      world.puffs.push({ x: x + (Math.random() - 0.5) * 34, y: y + FEET - Math.random() * 12, vx: (Math.random() - 0.5) * 40, vy: -4 - Math.random() * 18, age: 0, life: 0.5 + Math.random() * 0.4, size: 3 + Math.random() * 4, white: true });
    }
    if (world.sfx) world.sfx('pop', x);
  }
  return made;
}
// ---------- the admin's tools: while one is picked, pressing the field uses it instead of painting ----------
let adminTool = null;
let adminHand = null; // whoever is being carried about by Grab
const TOOL_HINTS = { smite: 'Tap to strike with lightning.', meteor: 'Tap to drop a meteor.', grab: 'Drag someone, and flick to throw.', clone: 'Tap someone to make three more.', portal: 'Tap two spots. Walk in one, out the other.', convert: 'Tap someone to switch their side.' };
const onPhone = () => window.matchMedia('(max-width: 700px)').matches;
function setTool(tool) {
  if (adminHand) release(world, adminHand);
  adminHand = null;
  adminTool = tool;
  stageCanvas.style.cursor = tool ? 'crosshair' : '';
  if (!adminPanel.hidden) showAdmin();
}
function adminTouch() {
  world.adminUsed = true;
  adminOf(world); // (portals only work once the admin's machinery is running)
  if (adminTool === 'smite' || adminTool === 'meteor' || adminTool === 'portal' || adminTool === 'convert') shout({ k: adminTool, x: ptr.x / W, y: ptr.y / H });
  if (adminTool === 'smite') smite(world, ptr.x, ptr.y);
  else if (adminTool === 'meteor') dropMeteor(world, ptr.x, ptr.y);
  else if (adminTool === 'grab') adminHand = grab(world, ptr.x, ptr.y);
  else if (adminTool === 'portal') placePortal(world, ptr.x, ptr.y);
  else if (adminTool === 'convert') {
    const u = unitAt(world, ptr.x, ptr.y);
    if (u && convert(world, u)) arrive(world, u.x, u.y);
  }
  else if (adminTool === 'clone' && !(world.mode === 'team' && over)) {
    const u = unitAt(world, ptr.x, ptr.y);
    if (!u) return;
    history.begin();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + Math.random();
      const r = u.def.radius + 10;
      put(u.species, u.team, Math.max(14, Math.min(W - 14, u.x + Math.cos(a) * r)), Math.max(24, Math.min(H - 24, u.y + Math.sin(a) * r))).conjured = true;
    }
    history.end();
    for (const o of world.units.slice(-3)) arrive(world, o.x, o.y);
    shout({ k: 'make', thing: u.species, count: 3, side: u.team });
    if (world.sfx) world.sfx('pop', u.x);
  }
}
// the ground shaking under a nuke
world.onQuake = (small) => {
  // (a small jolt never cuts a big shake short)
  if (small && wrap.classList.contains('quake') && performance.now() - quakeAt < 1500) return;
  const kind = small ? 'jolt' : 'quake';
  if (!small) quakeAt = performance.now();
  wrap.classList.remove('quake', 'jolt');
  void wrap.offsetWidth; // (so that a second one shakes too)
  wrap.classList.add(kind);
};
let quakeAt = -1e9;
// who the powers and strikes fall on: everyone, or (in a team battle) one team
let adminTarget = 'all';
let adminPage = 'powers';
// Admin chat everywhere, one switch for each admin. The owner's switches (`chatOn`, kept in this browser) are sent round every
// minute while any is on, and every game takes them as they were last told for two and a half minutes: so if the owner goes
// away, it lapses by itself.
const CHAT_KEEP = 'sketch-clash-adminchat';
const CHAT_LAPSE = 150000;
const CHAT_WHO = ['admin', 'pantheon', 'limpy', 'phoenix', 'fortune'];
const CHAT_NAMES = { admin: 'Admin', pantheon: 'Pantheon', limpy: 'Limpy', phoenix: 'Phoenix', fortune: 'Fortune' };
let chatOn = new Set(); // (the owner's switches that are on)
let chatAllowed = new Set(); // (whose words this game was last told to show)
let chatUntil = 0; // (until when it counts that as current)
let chatBeat = null;
let chatLast = 0;
const chatOpen = (who) => Date.now() < chatUntil && chatAllowed.has(who);
function chatTell() {
  send({ k: 'chatset', who: [...chatOn] }).then((ok) => {
    if (!ok) adminStatus.textContent = "That couldn't be sent to every game.";
  });
}
// (after any change to the switches)
function applyChat() {
  clearInterval(chatBeat);
  chatBeat = null;
  try {
    if (chatOn.size) localStorage.setItem(CHAT_KEEP, JSON.stringify([...chatOn]));
    else localStorage.removeItem(CHAT_KEEP);
  } catch {
    /* not kept, then */
  }
  chatAllowed = new Set(chatOn);
  chatUntil = chatOn.size ? Date.now() + CHAT_LAPSE : 0;
  if (!isOwner()) return;
  chatTell();
  if (chatOn.size) chatBeat = setInterval(chatTell, 60000);
}
function setChat(who, on) {
  if (on) chatOn.add(who);
  else chatOn.delete(who);
  applyChat();
}
// the switches this browser had
function restoreChat() {
  try {
    const kept = localStorage.getItem(CHAT_KEEP);
    if (!kept) return;
    // (the first version had a single switch for them all)
    const list = kept === '1' ? CHAT_WHO : JSON.parse(kept);
    chatOn = new Set(list.filter((w) => CHAT_WHO.includes(w)));
    if (chatOn.size) applyChat();
  } catch {
    /* nothing kept */
  }
}
const POWER_NAMES = { god: 'God mode', freeze: 'Freeze', fast: 'Super speed', strong: 'Super strength', giant: 'Giant', tiny: 'Tiny', boom: 'Explosive', drain: 'Lifesteal', ghost: 'Invisible' };
function showAdmin() {
  // (the title says whether this browser is still signed in as the owner)
  $('admin-title').textContent = pantheon ? 'Pantheon' : limpy ? 'Limpy' : phoenix ? 'Phoenix' : fortune ? 'Fortune' : worldWide ? 'World Admin' : isOwner() ? 'Owner Panel' : 'Admin Panel';
  const mega = adminPanel.querySelector('.adm-mega');
  mega.hidden = pantheon || limpy || phoenix || fortune; // (the Pantheon, Limpy, Phoenix and Fortune cannot start it)
  mega.setAttribute('aria-pressed', abusing);
  mega.textContent = abusing ? 'END ADMIN ABUSE' : 'ADMIN ABUSE';
  // (the Admins page is for the world admin alone: the owner, signed in)
  const world_ = isOwner() && !persona;
  $('admins-tab').hidden = !world_;
  if (adminPage === 'admins' && !world_) adminPage = 'powers';
  for (const c of adminPanel.querySelectorAll('[data-chat]')) c.checked = chatOn.has(c.dataset.chat);
  const team = world.mode === 'team';
  $('admin-targets').hidden = !team;
  if (!team) adminTarget = 'all';
  const A = adminOf(world);
  for (const b of adminPanel.querySelectorAll('[data-page]')) b.setAttribute('aria-pressed', b.dataset.page === adminPage);
  for (const d of adminPanel.querySelectorAll('[data-body]')) d.hidden = d.dataset.body !== adminPage;
  for (const b of adminPanel.querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', b.dataset.tool === adminTool);
  for (const b of adminPanel.querySelectorAll('[data-target]')) b.setAttribute('aria-pressed', b.dataset.target === adminTarget);
  for (const b of adminPanel.querySelectorAll('[data-power]')) b.setAttribute('aria-pressed', !!A[adminTarget][b.dataset.power]);
  const times = { slow: 0.35, normal: 1, ff: 2.5 };
  for (const b of adminPanel.querySelectorAll('[data-time]')) b.setAttribute('aria-pressed', b.dataset.time === 'stop' ? !!A.stopped : !A.stopped && A.time === times[b.dataset.time]);
}
// a few army units at a time, a little of everything (the secrets are not handed out by chance)
function randomArmy(side) {
  const pool = TABS.filter((t) => t.id !== 'secrets' && t.id !== 'terrain' && t.id !== 'admin').flatMap((t) => t.items);
  let made = 0;
  for (let i = 0; i < 5; i++) {
    const thing = pool[(Math.random() * pool.length) | 0];
    const big = SPECIES[thing].def.hp > 1000;
    made += adminSpawn({ thing, count: big ? 1 : 3 + ((Math.random() * 4) | 0), side: side || (world.mode === 'team' ? (i % 2 ? 'blue' : 'red') : null) });
  }
  return made;
}
// the wilder events, and what is said as each is set off
const WILD = {
  blackhole: 'A black hole has opened.',
  lava: 'The floor is lava!',
  zombie: 'The dead are walking.',
  tsunami: 'Wave incoming!',
  float: 'Gravity is switched off.',
  fireworks: 'Fireworks!',
  snap: 'Someone has the gauntlet...',
  flip: 'The world is upside down!',
  quake: 'Earthquake!',
  acid: 'Acid rain is falling.',
  teleport: 'Teleport chaos!',
  rage: 'Everyone is raging!',
  boulders: 'Rolling boulders!',
  tnt: 'Giant TNT! Run!',
};
// ADMIN ABUSE: the owner's switch for "everywhere". While it is on, whatever is done in the panel is done in every copy of
// the game; while it is off, only in this one. (Anyone without the owner's code only gets the banner, here.)
let worldWide = false;
let abusing = false; // (pressed, and not yet ended)
const abuseEnd = $('abuse-end');
function abuseBanner() {
  bigBanner();
  if (world.sfx) world.sfx('summon', W / 2);
  if (world.onQuake) world.onQuake();
}
function goAbuse() {
  if (pantheon) return "The Pantheon can't start ADMIN ABUSE.";
  if (limpy) return "Limpy can't start ADMIN ABUSE.";
  if (phoenix) return "Phoenix can't start ADMIN ABUSE.";
  if (fortune) return "Fortune can't start ADMIN ABUSE.";
  if (mp.role === 'joiner') return 'In a group, only the host can use this.';
  if (abusing) return endAbuse();
  abusing = true;
  worldWide = isOwner();
  adminBtn.classList.toggle('on', worldWide);
  abuseEnd.hidden = false;
  abuseBanner();
  if (!worldWide) return 'ADMIN ABUSE is on, in this game only. Reaching every server needs the owner code.';
  send({ k: 'abuse' }).then((ok) => {
    if (!ok) adminStatus.textContent = "The banner couldn't be sent to everyone else.";
  });
  return 'ADMIN ABUSE is on. What you do now happens in every game.';
}
function stopAbuse() {
  abusing = false;
  worldWide = false;
  adminBtn.classList.remove('on');
  abuseEnd.hidden = true;
}
// over: everything it set going is called off and every power switched off, wherever it had reached
function endAbuse() {
  shout({ k: 'cmd', cmd: 'reset', target: 'all', on: true });
  stopAbuse();
  dropBanner();
  adminDo('reset', 'all');
  return 'ADMIN ABUSE has ended.';
}
abuseEnd.addEventListener('click', () => {
  adminStatus.textContent = endAbuse();
  if (!adminPanel.hidden) showAdmin();
});

// does it, and says what was done
function adminDo(cmd, target = adminTarget, on = true) {
  if (mp.role === 'joiner') return 'In a group, only the host can use this.';
  world.adminUsed = true;
  const A = adminOf(world);
  const whom = target === 'all' || world.mode !== 'team' ? 'everyone' : `the ${target} team`;
  if (world.mode !== 'team') target = 'all';
  if (POWER_NAMES[cmd]) {
    setPower(world, target, cmd, on);
    return `${POWER_NAMES[cmd]} ${on ? 'on' : 'off'} for ${whom}.`;
  }
  if (cmd === 'heal') return `Healed ${healAll(world, target)}.`;
  if (cmd === 'kill') return `Struck down ${killAll(world, target)}.`;
  if (cmd === 'nuke') {
    if (!nuke(world)) return 'One is on its way already.';
    return 'Nuke launched. Nobody is getting out of this.';
  }
  if (cmd === 'tornado') {
    tornado(world);
    return 'A tornado is loose.';
  }
  if (cmd === 'storm') {
    storm(world);
    return 'Here comes the storm.';
  }
  if (cmd === 'revive') {
    if (world.mode === 'team' && over) return 'Start a new battle first.';
    const back = revive(world);
    if (!back) return 'Nobody has fallen yet.';
    return `Brought back ${back}.`;
  }
  if (cmd === 'meteors') {
    meteors(world);
    return 'Meteors incoming!';
  }
  if (cmd === 'snap') return unleash(world, cmd) ? WILD[cmd] : world.snapping ? 'That one is still going on.' : 'There is nobody it can take.';
  if (WILD[cmd]) return unleash(world, cmd) ? WILD[cmd] : 'That one is still going on.';
  if (cmd === 'show') {
    // (with hardly anyone on the field, a crowd is called in first)
    if (!(world.mode === 'team' && over)) for (let i = 0; i < 3 && world.units.filter((u) => !u.dead).length < 30; i++) randomArmy(null);
    return unleash(world, 'show') ? 'Chaos! Hold on to something.' : 'The show is already running.';
  }
  if (cmd === 'random') {
    if (world.mode === 'team' && over) return 'Start a new battle first.';
    return `Sent in ${randomArmy(target === 'all' ? null : target)}.`;
  }
  if (cmd === 'stop') {
    A.stopped = true;
    return 'Time has stopped. Only God mode can move.';
  }
  if (cmd === 'slow' || cmd === 'ff' || cmd === 'normal') {
    A.stopped = false;
    A.time = cmd === 'slow' ? 0.35 : cmd === 'ff' ? 2.5 : 1;
    return cmd === 'slow' ? 'Slow motion.' : cmd === 'ff' ? 'Fast forward.' : 'Normal time.';
  }
  if (cmd !== 'reset') return ''; // (an order this copy of the game does not know is left alone)
  // reset: every power off, time back to normal, no more meteors
  for (const power of Object.keys(POWER_NAMES)) setPower(world, 'all', power, false);
  A.time = 1;
  calm(world);
  endBoss(world);
  setTool(null);
  return 'All powers off.';
}
// (on a phone the panel would hide what has just happened)
const tuckAdmin = () => {
  if (onPhone()) adminPanel.hidden = true;
};
adminPanel.addEventListener('change', (e) => {
  const c = e.target.closest('[data-chat]');
  if (!c) return;
  if (!isOwner()) {
    c.checked = false;
    return;
  }
  setChat(c.dataset.chat, c.checked);
  adminStatus.textContent = c.checked ? `${CHAT_NAMES[c.dataset.chat]} now shows in every game.` : `${CHAT_NAMES[c.dataset.chat]} now stays in their own game.`;
});
adminPanel.addEventListener('click', (e) => {
  const b = e.target.closest('[data-target], [data-power], [data-time], [data-cmd], [data-page], [data-tool]');
  if (!b) return;
  if (b.dataset.page) adminPage = b.dataset.page;
  else if (b.dataset.tool) {
    if (mp.role === 'joiner') adminStatus.textContent = 'In a group, only the host can use this.';
    else {
      setTool(adminTool === b.dataset.tool ? null : b.dataset.tool);
      adminStatus.textContent = adminTool ? TOOL_HINTS[adminTool] : 'Tool put away.';
      // (on a phone the panel makes way for the field, and says how to get on)
      if (adminTool && onPhone()) {
        adminPanel.hidden = true;
        say('Admin:', ` ${TOOL_HINTS[adminTool]} Tap the crown to stop.`, 4);
      }
    }
  } else if (b.dataset.target) adminTarget = b.dataset.target;
  else if (b.dataset.cmd === 'abuse') {
    adminStatus.textContent = goAbuse();
    tuckAdmin();
  }
  else if (b.dataset.power) {
    const on = b.getAttribute('aria-pressed') !== 'true';
    adminStatus.textContent = adminDo(b.dataset.power, adminTarget, on);
    shout({ k: 'cmd', cmd: b.dataset.power, target: adminTarget, on });
  }
  else {
    adminStatus.textContent = adminDo(b.dataset.time || b.dataset.cmd);
    shout({ k: 'cmd', cmd: b.dataset.time || b.dataset.cmd, target: adminTarget, on: true });
    if (b.dataset.cmd && b.dataset.cmd !== 'reset') tuckAdmin();
  }
  showAdmin();
});

function adminSend() {
  const text = adminInput.value.trim();
  if (!text) return;
  if (mp.role === 'joiner') {
    adminStatus.textContent = 'In a group, only the host can use this.';
    return;
  }
  const said = /^[;:/]?(?:say|announce|m)\s+(.+)$/i.exec(text);
  const command = said ? null : readCommand(text);
  const order = said || command ? null : readOrder(text);
  if (command && command.cmd === 'abuse') {
    adminStatus.textContent = goAbuse();
    showAdmin();
  } else if (command) {
    adminStatus.textContent = adminDo(command.cmd, command.target, command.on);
    shout({ k: 'cmd', cmd: command.cmd, target: command.target || adminTarget, on: command.on !== false });
    showAdmin();
  } else if (!order) {
    const who = pantheon ? 'pantheon' : limpy ? 'limpy' : phoenix ? 'phoenix' : fortune ? 'fortune' : isOwner() ? 'world' : 'admin';
    announce(said ? said[1] : text, who);
    shout({ k: 'say', text: said ? said[1] : text });
    adminStatus.textContent = 'Announced.';
    // (any admin but the owner reaches every game, if the owner has switched that on, and not more than once in a few seconds.
    // An owner's browser that has taken a name, Limpy or the Pantheon, is one of those admins while it goes by it)
    if ((!isOwner() || persona) && chatOpen(who) && Date.now() - chatLast > 3000) {
      chatLast = Date.now();
      post({ text: said ? said[1] : text, who }).then((ok) => {
        adminStatus.textContent = ok ? 'Announced in every game.' : "Announced here, but it couldn't be sent to the others.";
      });
    }
  } else if (world.mode === 'team' && over) {
    adminStatus.textContent = 'Start a new battle first.';
    return;
  } else {
    world.adminUsed = true;
    const made = adminSpawn(order);
    shout({ k: 'make', thing: order.thing, count: order.count, side: order.side });
    const label = labelOf(order.thing);
    adminStatus.textContent = made ? `Made ${made} × ${label}.` : 'No room for that there. Try again.';
  }
  adminInput.value = '';
  tuckAdmin();
}
adminBtn.addEventListener('click', () => {
  if (adminPanel.hidden) openAdmin();
  else {
    adminPanel.hidden = true;
    setTool(null);
  }
});
$('admin-close').addEventListener('click', () => {
  adminPanel.hidden = true;
  setTool(null);
});
$('admin-go').addEventListener('click', adminSend);
// (typing here keeps the keys from picking units and tools in the game)
adminInput.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Enter') adminSend();
  else if (e.key === 'Escape') adminPanel.hidden = true;
});

// picking something to paint with puts the admin's tool away, as does Escape
for (const id of ['palette', 'eraser']) $(id).addEventListener('click', () => setTool(null), true);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') setTool(null);
});

// ---------- the owner's orders, which go round the world (broadcast.js) ----------
// sends on what was just done here; nothing happens unless this is the owner
const shout = (order) => {
  if (!isOwner() || !worldWide) return;
  send(order).then((ok) => {
    if (!ok) adminStatus.textContent = "Done here, but it couldn't be sent to everyone else.";
  });
};
// does an order of the owner's here
function obey(o) {
  if (mp.role === 'joiner') return; // (the host's copy does it, and this one shows the host's)
  if (o.k === 'cmd') adminDo(o.cmd, o.target, o.on);
  else if (o.k === 'say') announce(String(o.text).slice(0, 80), 'world');
  else if (o.k === 'chatset') {
    chatAllowed = new Set((Array.isArray(o.who) ? o.who : []).filter((w) => CHAT_WHO.includes(w)));
    chatUntil = chatAllowed.size ? Date.now() + CHAT_LAPSE : 0;
  }
  else if (o.k === 'abuse') abuseBanner();
  else if (o.k === 'make' && (SPECIES[o.thing] || DISCRETE[o.thing] || TERRAIN_SET.has(o.thing)) && !(world.mode === 'team' && over)) {
    world.adminUsed = true;
    adminSpawn({ thing: o.thing, count: Math.max(1, Math.min(100, o.count | 0)), side: o.side });
  } else if (o.k === 'smite' || o.k === 'meteor' || o.k === 'portal') {
    world.adminUsed = true;
    adminOf(world);
    (o.k === 'smite' ? smite : o.k === 'meteor' ? dropMeteor : placePortal)(world, o.x * W, o.y * H);
  } else if (o.k === 'convert') {
    world.adminUsed = true;
    const u = unitAt(world, o.x * W, o.y * H);
    if (u && convert(world, u)) arrive(world, u.x, u.y);
  }
  if (!adminPanel.hidden) showAdmin();
}
// another admin's words, shown here only while the owner's switch is on, one at a time, and only as plain text
let chatShown = 0;
listen(obey, (c) => {
  const who = CHAT_WHO.includes(c.who) ? c.who : 'admin';
  if (!chatOpen(who) || mp.role === 'joiner' || Date.now() - chatShown < 1500) return;
  const text = String(c.text || '').replace(/[^\x20-\x7e]/g, '').trim().slice(0, 80);
  if (!text) return;
  chatShown = Date.now();
  announce(text, who);
});
recallOwner().then((yes) => {
  if (!yes) return;
  adminBtn.hidden = false;
  restoreChat();
  if (!adminPanel.hidden) showAdmin();
});

// Enter code: a box for secret codes (so far one: the one that lets King Dracula in)
const codePanel = $('code-panel');
const codeInput = $('code-input');
const codeStatus = $('code-status');
function openCode() {
  settingsPanel.hidden = true;
  mapPanel.hidden = true;
  codePanel.hidden = false;
  codeStatus.textContent = '';
  codeStatus.style.color = '';
  codeInput.value = '';
  codeInput.focus();
}
// "ADM1N_Remove": this browser stops being an admin of any kind (the owner too), and the admin units leave it
const ADMIN_UNITS = ['pantheon', 'limpy', 'fortune', 'pheonix'];
function removeAdmin() {
  // whatever the admin had going is called off first, while the right to do so is still held
  if (abusing) endAbuse();
  else if (world.adminUsed && mp.role !== 'joiner') adminDo('reset', 'all');
  setTool(null);
  // (the owner's chat switches are just dropped: every other game lets them lapse by itself)
  clearInterval(chatBeat);
  chatBeat = null;
  chatOn = new Set();
  forgetOwner();
  setPersona(null);
  adminPanel.hidden = true;
  adminBtn.hidden = true;
  try {
    for (const key of [ADMIN_KEY, CHAT_KEEP, ADMIN_TAB_KEY, LIMPY_KEY, FORTUNE_KEY, PHEONIX_KEY]) localStorage.removeItem(key);
  } catch {
    /* nothing was kept */
  }
  // the Admin tab goes from the toolbox, with everyone who was brought into it
  const was = TABS[tabIndex];
  ADMIN_TAB.items = ADMIN_TAB.items.filter((id) => id === 'pantheon' && PANTHEON_UNIT_ON);
  if (TABS.includes(ADMIN_TAB)) TABS.splice(TABS.indexOf(ADMIN_TAB), 1);
  tabIndex = Math.max(0, TABS.indexOf(was));
  buildTabs();
  if (was === ADMIN_TAB) pickTab(0);
  beastPics = null;
  // and any of them standing on the field (in a group the field is everyone's, and is left alone)
  if (!mp.role) {
    for (const u of world.units) if (ADMIN_UNITS.includes(u.species)) u.dead = true;
    world.units = world.units.filter((u) => !ADMIN_UNITS.includes(u.species));
  }
}
function submitCode() {
  const code = codeInput.value.trim().toLowerCase().replace(/:$/, ''); // (a colon after it is forgiven)
  if (!code) return;
  if (code === 'adm1n_remove') {
    codePanel.hidden = true;
    removeAdmin();
    say('Admin removed', ' This device is no longer an admin', 7);
    return;
  }
  // "Admin_C0DE" hands out the admin panel
  // the owner's own code: an admin panel whose orders reach everyone who has the game open
  if (code.startsWith('owner-')) {
    claimOwner(code).then(async (yes) => {
      if (yes) {
        setPantheon(false);
        codePanel.hidden = true;
        openAdmin();
        adminStatus.textContent = 'Signed in as the owner. Press ADMIN ABUSE to reach every game.';
      } else {
        const able = await canSign();
        codeStatus.style.color = '';
        codeStatus.textContent = able ? "That isn't the owner code. Refresh the page and try again." : "This browser can't send to other games. Update it, or use Chrome.";
      }
    });
    return;
  }
  if (code === 'admin_c0de') {
    // (an owner stays signed in: nothing goes anywhere until ADMIN ABUSE is pressed)
    stopAbuse();
    setPantheon(false);
    codePanel.hidden = true;
    openAdmin();
    return;
  }
  // "Pantheon_Rises_K7": Pantheon's own tab comes into the toolbox, and stays there (he is for admins only)
  if (code === PANTHEON_SUMMON) {
    codePanel.hidden = true;
    if (!PANTHEON_UNIT_ON) {
      say('Pantheon is away', ' He is not in the game for now', 7);
      return;
    }
    bringAdminTab(true);
    say('Pantheon has come!', ' He is in the Admin tab', 9);
    return;
  }
  // "CAMERON_Character": Limpy, the black egg with white eyes, comes into the Admin tab, and stays there (he is for admins only)
  if (code === LIMPY_CODE) {
    codePanel.hidden = true;
    showLimpy();
    try {
      localStorage.setItem(LIMPY_KEY, '1');
    } catch {
      /* not kept, then */
    }
    bringAdminTab(true);
    say('Limpy has come!', ' He is in the Admin tab', 9);
    return;
  }
  // "CURTIS_Character": Fortune, a simple Irish elf, comes into the Admin tab and stays (he is for admins only)
  if (code === FORTUNE_CODE) {
    codePanel.hidden = true;
    showFortune();
    try {
      localStorage.setItem(FORTUNE_KEY, '1');
    } catch {
      /* not kept, then */
    }
    bringAdminTab(true);
    say('Fortune has come!', ' He is in the Admin tab', 9);
    return;
  }
  // "ELIZA_Character": Pheonix, who brings wild boars up out of the ground, comes into the Admin tab and stays (admins only)
  if (PHEONIX_ON && code === PHEONIX_CODE) {
    codePanel.hidden = true;
    showPheonix();
    try {
      localStorage.setItem(PHEONIX_KEY, '1');
    } catch {
      /* not kept, then */
    }
    bringAdminTab(true);
    say('Pheonix has come!', ' He is in the Admin tab', 9);
    return;
  }
  // the Pantheon: an admin who goes by that name, and cannot start ADMIN ABUSE
  if (code === 'pantheon_admin_c0de') {
    stopAbuse();
    setPantheon(true);
    codePanel.hidden = true;
    bringAdminTab(false);
    openAdmin();
    adminStatus.textContent = 'You are the Pantheon. What you say shows in blue.';
    return;
  }
  // Limpy: an admin who goes by that name, and cannot start ADMIN ABUSE
  if (code === 'limpy_camer0n_admin_code') {
    stopAbuse();
    setPersona('limpy');
    codePanel.hidden = true;
    openAdmin();
    adminStatus.textContent = 'You are Limpy. What you say shows in black.';
    return;
  }
  // Phoenix: an admin who goes by that name
  if (code === 'phoenix_adm1n_c0de') {
    stopAbuse();
    setPersona('phoenix');
    codePanel.hidden = true;
    openAdmin();
    adminStatus.textContent = 'You are Phoenix. What you say shows in lavender.';
    return;
  }
  // Fortune: an admin who goes by that name, and cannot start ADMIN ABUSE
  if (code === 'fortune_adm1n_c0de') {
    stopAbuse();
    setPersona('fortune');
    codePanel.hidden = true;
    openAdmin();
    adminStatus.textContent = 'You are Fortune. What you say shows in green.';
    return;
  }
  // "safe" brings the safe (safe.js)
  if (code === 'safe' && SAFE_ON) {
    if (summonSafe(world)) codePanel.hidden = true;
    else {
      codeStatus.style.color = '';
      codeStatus.textContent = mp.role ? "The safe can't come out in multiplayer." : "It can't come out just now.";
    }
    return;
  }
  // "snooze" skips Sir Snoozalot's three minutes (snooze.js)
  if (code === 'snooze') {
    const why = mp.role || world.mode !== 'free' ? 'mode' : dreamSkip(world, dream);
    if (why === 'ok') codePanel.hidden = true;
    else {
      codeStatus.style.color = '';
      codeStatus.textContent = { mode: 'That only works in the sandbox.', busy: "He's already up and about.", soldier: 'Put down just one Soldier first.' }[why];
    }
    return;
  }
  const which = secretOfCode(code);
  if (which) {
    const card = SECRET_CARDS.find((c) => c.id === which);
    if (card.found()) {
      codeStatus.style.color = '';
      codeStatus.textContent = `${card.name} is already yours.`;
      return;
    }
    openSecret(which);
    codePanel.hidden = true;
    return;
  }
  codeStatus.style.color = '';
  codeStatus.textContent = "That code doesn't work.";
}
$('code-btn').addEventListener('click', () => {
  if (codePanel.hidden) openCode();
  else codePanel.hidden = true;
});
$('code-go').addEventListener('click', submitCode);
// (the keys pick units and tools in the game, so typing here keeps them to itself)
codeInput.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Enter') submitCode();
  else if (e.key === 'Escape') codePanel.hidden = true;
});
$('code-close').addEventListener('click', () => {
  codePanel.hidden = true;
});
codePanel.addEventListener('pointerdown', (e) => {
  if (e.target === codePanel) codePanel.hidden = true;
});
// the speaker button mutes and unmutes, as in the original
const SOUND_ON = '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/>';
const SOUND_OFF = '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22 9-6 6M16 9l6 6"/>';
$('sound').addEventListener('click', () => {
  const m = !sfx.muted;
  sfx.setMuted(m);
  $('sound-icon').innerHTML = m ? SOUND_OFF : SOUND_ON;
  $('sound').setAttribute('aria-pressed', String(m));
  $('sound').setAttribute('aria-label', m ? 'Unmute' : 'Mute');
  $('sound').dataset.tip = m ? 'Unmute (M)' : 'Mute (M)';
  mpMute(m);
});
document.addEventListener('keydown', (e) => {
  if (e.key === ',') settingsPanel.hidden = !settingsPanel.hidden;
  // the same shortcuts as the original: E erase, C clear, Space pause, M sound
  const typing = e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'e') eraserBtn.click();
  else if (k === 'c') clearBtn.click();
  else if (k === 'm') $('sound').click();
  else if (e.key === ' ') {
    e.preventDefault();
    pauseBtn.click();
  }
});
$('settings-close').addEventListener('click', () => {
  settingsPanel.hidden = true;
});
settingsPanel.addEventListener('pointerdown', (e) => {
  if (e.target === settingsPanel) settingsPanel.hidden = true;
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    settingsPanel.hidden = true;
    codePanel.hidden = true;
  }
});

// ---------- Bestiary: every unit, a picture and its name, and a page for each ----------
const bestiaryPanel = $('bestiary-panel');
const bestiaryBody = $('bestiary-body');
const bestiaryDetail = $('bestiary-detail');
const bestiaryBack = $('bestiary-back');
const bestiaryTitle = $('bestiary-title');

// Its pictures are drawn from sprites built finer than the game's own, so they stay sharp at this size. They are painted
// once, the first time the window opens, and the fine sprites are let go straight after.
const BEAST_PIC = { w: 320, h: 262 };
let beastPics = null;
function paintBeastPics() {
  if (beastPics) return;
  beastPics = {};
  const fine = withArtScale(10, () => ({ ...buildSprites(), ...buildUnitArt(), ...buildCreatureArt(), ...buildEggArt() }));
  const king = document.createElement('canvas');
  king.width = BEAST_PIC.w;
  king.height = BEAST_PIC.h;
  paintKingShadow(king, fine);
  beastPics.king = king;
  const salt = document.createElement('canvas');
  salt.width = BEAST_PIC.w;
  salt.height = BEAST_PIC.h;
  paintKingShadow(salt, fine, 'saltbeard');
  beastPics.salt = salt;
  for (const t of TABS) {
    for (const id of t.id === 'terrain' ? [] : t.items) {
      const c = document.createElement('canvas');
      c.width = BEAST_PIC.w;
      c.height = BEAST_PIC.h;
      paintAny(c, id, fine);
      beastPics[id] = c;
    }
  }
}
// a copy of a unit's picture at the size of the canvas given (taken in two steps when much smaller, so it stays smooth)
function copyBeastPic(id, to) {
  const g = to.getContext('2d');
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.clearRect(0, 0, to.width, to.height);
  g.drawImage(beastPics[id], 0, 0, to.width, to.height);
}
const beastRange = (id) => {
  const def = SPECIES[id].def;
  return (BESTIARY[id] && BESTIARY[id].range) || (def.range > 0 ? Math.round(def.range) : 'Melee');
};
const KING_HINT = 'Something stirs when the creatures of the night outlast a giant of iron.';
const SALT_HINT = 'Something rises from the deep when a battle is won beside the water.';
// the secrets: who they are, and the name they go by in the Bestiary while still hidden
const SECRET_CARDS_ALL = [
  { id: 'kingdracula', hidden: 'king', name: 'King Dracula', hint: KING_HINT, found: () => kingUnlocked() },
  // (like the safe, he is not listed until found)
  { id: 'gizard', hidden: 'lamp', name: 'Gobling Gizard', unlisted: true, found: () => secretFound('gizard') },
  { id: 'snoozalot', hidden: 'snooze', name: 'Sir Snoozalot', unlisted: true, found: () => secretFound('snoozalot') },
  { id: 'saltbeard', hidden: 'salt', name: 'Captain Saltbeard', hint: SALT_HINT, found: () => saltUnlocked() },
  // (not listed until the puck has been pressed)
  { id: 'goalie', hidden: 'puck', name: 'Goalie', unlisted: true, found: () => secretFound('goalie') },
  // (not listed until his code has been given)
  { id: 'pantheon', hidden: 'pantheon-locked', name: 'Pantheon', unlisted: true, found: () => secretFound('pantheon') },
  // (Mr Moneyman is not listed at all until his safe has been opened: meeting it is the only clue)
  { id: 'moneyman', hidden: 'money', name: 'Mr Moneyman', unlisted: true, found: () => secretFound('moneyman') },
];
const SECRET_CARDS = SECRET_CARDS_ALL.filter((c) => (c.id !== 'saltbeard' || SALT_ON) && (c.id !== 'moneyman' || MONEY_ON) && (c.id !== 'pantheon' || PANTHEON_ON) && (c.id !== 'goalie' || GOALIE_ON));
const beastClass = (id) => TABS.find((t) => t.items.includes(id)).label;

// how the list can be put in order: by type (the groups the toolbar has), A to Z, or by a number (a second tap on the same one turns it round)
const SORTS = [
  { id: 'type', label: 'Type' },
  { id: 'az', label: 'A–Z', flat: true, title: 'A to Z', by: (id) => labelOf(id) },
  { id: 'health', label: 'Health', flat: true, title: 'Health', by: (id) => SPECIES[id].def.hp },
  { id: 'speed', label: 'Speed', flat: true, title: 'Speed', by: (id) => SPECIES[id].def.speed },
  { id: 'range', label: 'Range', flat: true, title: 'Range', by: (id) => (typeof beastRange(id) === 'number' ? beastRange(id) : 0) },
  { id: 'style', label: 'Melee / Ranged' },
];
let bestiarySort = 'type';
let bestiaryFlip = false; // (the other way round)
const bestiarySortBox = $('bestiary-sort');

function buildSortBar() {
  bestiarySortBox.textContent = '';
  const lead = document.createElement('span');
  lead.className = 'bz-sort-lead';
  lead.textContent = 'Sort by';
  bestiarySortBox.append(lead);
  for (const s of SORTS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'bz-sort-btn';
    b.setAttribute('aria-pressed', String(s.id === bestiarySort));
    b.textContent = s.label + (s.id === bestiarySort && s.flat ? (bestiaryFlip ? ' ▲' : ' ▼') : '');
    b.addEventListener('click', () => {
      if (s.id === bestiarySort && s.flat) bestiaryFlip = !bestiaryFlip;
      else {
        bestiarySort = s.id;
        bestiaryFlip = false;
      }
      buildBestiary();
    });
    bestiarySortBox.append(b);
  }
}

// what each card says under its name: the number the list is sorted by, otherwise its health
function cardNote(id) {
  const def = SPECIES[id].def;
  if (bestiarySort === 'speed') return `${Math.round(def.speed)} speed`;
  if (bestiarySort === 'range') {
    const r = beastRange(id);
    return r === 'Melee' ? 'Melee' : `${r} range`;
  }
  return `${Math.round(def.hp)} HP`;
}

function unitCard(id) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'bz-unit';
  card.addEventListener('click', () => showBeast(id));
  const c = document.createElement('canvas');
  c.width = 264;
  c.height = 216;
  copyBeastPic(id, c);
  const label = document.createElement('span');
  label.textContent = labelOf(id);
  const note = document.createElement('small');
  note.textContent = cardNote(id);
  card.append(c, label, note);
  return card;
}

function bestiarySection(title, countText, cards) {
  const head = document.createElement('h3');
  head.className = 'bz-tab';
  const name = document.createElement('span');
  name.textContent = title;
  const count = document.createElement('em');
  count.textContent = countText;
  head.append(name, count);
  const grid = document.createElement('div');
  grid.className = 'bz-grid';
  grid.append(...cards);
  bestiaryBody.append(head, grid);
}

// the sections to show for the sort chosen: [title, ids]
function beastSections() {
  const ids = [];
  for (const t of TABS) if (t.id !== 'terrain' && t.id !== 'secrets' && t.id !== 'admin') ids.push(...t.items);
  const byName = (a, b) => labelOf(a).localeCompare(labelOf(b));
  const s = SORTS.find((x) => x.id === bestiarySort);
  if (s.id === 'type') return TABS.filter((t) => t.id !== 'terrain' && t.id !== 'secrets' && t.id !== 'admin' && t.items.length).map((t) => [t.label, t.items]);
  if (s.id === 'style') {
    const melee = ids.filter((id) => beastRange(id) === 'Melee').sort(byName);
    const ranged = ids.filter((id) => beastRange(id) !== 'Melee').sort(byName);
    return [['Close combat', melee], ['Ranged', ranged]];
  }
  ids.sort((x, y) => (s.id === 'az' ? byName(x, y) : s.by(y) - s.by(x) || byName(x, y))); // (A first, or the most first)
  if (bestiaryFlip) ids.reverse();
  return [[s.title, ids]];
}

function buildBestiary() {
  paintBeastPics();
  bestiaryBody.textContent = '';
  buildSortBar();
  for (const [title, ids] of beastSections()) bestiarySection(title, `${ids.length} units`, ids.map(unitCard));
  // a section of its own: a black shape until each has been found
  const secretHead = document.createElement('h3');
  secretHead.className = 'bz-tab';
  const secretName = document.createElement('span');
  secretName.textContent = 'Secret';
  const secretCount = document.createElement('em');
  const listed = SECRET_CARDS.filter((c) => !c.unlisted || c.found());
  secretCount.textContent = `${listed.length} units`;
  secretHead.append(secretName, secretCount);
  const secretGrid = document.createElement('div');
  secretGrid.className = 'bz-grid';
  for (const sc of listed) {
    const found = sc.found();
    const secret = document.createElement('button');
    secret.type = 'button';
    secret.className = 'bz-unit bz-secret';
    secret.addEventListener('click', () => showBeast(found ? sc.id : sc.hidden));
    const cv = document.createElement('canvas');
    cv.width = 264;
    cv.height = 216;
    copyBeastPic(found ? sc.id : sc.hidden, cv);
    const sl = document.createElement('span');
    sl.textContent = sc.name;
    const sh = document.createElement('small');
    sh.textContent = found ? `${Math.round(SPECIES[sc.id].def.hp)} HP` : '??? HP';
    secret.append(cv, sl, sh);
    secretGrid.append(secret);
  }
  bestiaryBody.append(secretHead, secretGrid);
}

// one unit on its own: its picture and what sort it is, how it fights, and its numbers
function statRow(label, value, fill) {
  if (value === '???') fill = 0;
  const row = document.createElement('div');
  row.className = 'bz-stat';
  const l = document.createElement('b');
  l.textContent = label;
  const bar = document.createElement('span');
  bar.className = 'bz-bar';
  const f = document.createElement('i');
  f.style.width = fill > 0 ? `${Math.round(Math.max(0.06, Math.min(1, fill)) * 100)}%` : '0';
  bar.append(f);
  const v = document.createElement('em');
  v.textContent = value;
  row.append(l, bar, v);
  return row;
}
function subhead(text) {
  const h = document.createElement('h3');
  h.className = 'bz-sub';
  h.textContent = text;
  return h;
}
function chip(text) {
  const s = document.createElement('span');
  s.className = 'bz-chip';
  s.textContent = text;
  return s;
}
function showBeast(id) {
  // the secret one, before he is found: nothing is known about him, so every number is ??? and there is only a hint
  const hiddenCard = SECRET_CARDS.find((c) => c.hidden === id);
  const secret = !!hiddenCard;
  const def = secret ? { hp: '???', speed: '???' } : SPECIES[id].def;
  const info = secret ? { text: '', damage: '???' } : BESTIARY[id] || { text: '', damage: '' };
  const range = secret ? '???' : beastRange(id);
  bestiaryDetail.textContent = '';
  const pic = document.createElement('div');
  pic.className = 'bz-pic';
  const c = document.createElement('canvas');
  c.width = BEAST_PIC.w;
  c.height = BEAST_PIC.h;
  copyBeastPic(id, c);
  pic.append(c);
  const text = document.createElement('p');
  text.className = 'bz-text';
  text.textContent = info.text;
  const chips = document.createElement('div');
  chips.className = 'bz-chips';
  const about = document.createElement('div');
  about.className = 'bz-about';
  if (secret) {
    chips.append(chip('???'));
    const hint = document.createElement('p');
    hint.className = 'bz-text bz-hint';
    hint.textContent = hiddenCard.hint;
    about.append(chips, subhead('Hint'), hint);
  } else {
    chips.append(chip(beastClass(id)), chip(range === 'Melee' ? 'Close combat' : 'Ranged'));
    about.append(chips, subhead('How it fights'), text);
  }
  const top = document.createElement('div');
  top.className = 'bz-top';
  top.append(pic, about);
  const stats = document.createElement('div');
  stats.className = 'bz-stats';
  stats.append(
    statRow('Health', secret ? '???' : Math.round(def.hp), secret ? 0 : Math.sqrt(def.hp / 3900)),
    statRow('Speed', secret ? '???' : Math.round(def.speed), secret ? 0 : def.speed / 100),
    statRow('Range', range, typeof range === 'number' ? range / 520 : 0.06)
  );
  const dmg = document.createElement('div');
  dmg.className = 'bz-stat bz-damage';
  const dl = document.createElement('b');
  dl.textContent = 'Damage';
  const dv = document.createElement('em');
  dv.textContent = info.damage;
  dmg.append(dl, dv);
  stats.append(dmg);
  bestiaryDetail.append(top, subhead('Stats'), stats);
  if (id === 'kingdracula' || id === 'saltbeard') {
    // he is remembered by this browser only: a link to open on another one
    const share = document.createElement('div');
    share.className = 'bz-share';
    const note = document.createElement('p');
    note.className = 'bz-text';
    note.textContent = 'Found him in another browser or on another device? Open this link there and he is yours.';
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'mp-btn';
    copy.textContent = 'Copy link';
    copy.addEventListener('click', async () => {
      const link = secretLink(id);
      try {
        await navigator.clipboard.writeText(link);
        copy.textContent = 'Copied!';
      } catch {
        // (no clipboard here: the link is shown to be copied by hand)
        note.textContent = link;
        copy.textContent = 'Copy it from above';
      }
      setTimeout(() => {
        copy.textContent = 'Copy link';
      }, 2200);
    });
    share.append(subhead('Take him with you'), note, copy);
    bestiaryDetail.append(share);
  }
  bestiaryTitle.textContent = secret ? hiddenCard.name : labelOf(id);
  bestiaryBody.hidden = true;
  bestiarySortBox.hidden = true;
  bestiaryDetail.hidden = false;
  bestiaryBack.hidden = false;
  bestiaryPanel.querySelector('.mp-card').scrollTop = 0;
}
function showBeastList() {
  bestiaryTitle.textContent = 'Bestiary';
  bestiaryDetail.hidden = true;
  bestiaryBody.hidden = false;
  bestiarySortBox.hidden = false;
  bestiaryBack.hidden = true;
}
bestiaryBack.addEventListener('click', showBeastList);
$('bestiary').addEventListener('click', () => {
  if (bestiaryPanel.hidden) {
    settingsPanel.hidden = true;
    codePanel.hidden = true;
    showBeastList();
    buildBestiary();
  }
  bestiaryPanel.hidden = !bestiaryPanel.hidden;
});
$('bestiary-close').addEventListener('click', () => {
  bestiaryPanel.hidden = true;
});
bestiaryPanel.addEventListener('pointerdown', (e) => {
  if (e.target === bestiaryPanel) bestiaryPanel.hidden = true;
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') bestiaryPanel.hidden = true;
});
// browsers only start audio after a gesture
document.addEventListener('pointerdown', () => sfx.ensure(), { once: true });

const PAUSE_ICON = '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>';
const PLAY_ICON = '<path d="M8 5v14l11-7z"/>';
pauseBtn.addEventListener('click', () => {
  paused = !paused;
  $('pause-icon').innerHTML = paused ? PLAY_ICON : PAUSE_ICON;
  pauseBtn.setAttribute('aria-label', paused ? 'Resume' : 'Pause');
  pauseBtn.dataset.tip = paused ? 'Resume (Space)' : 'Pause (Space)';
  $('paused').hidden = !paused;
});

function setMode(mode) {
  if (mode === world.mode) return;
  forgetHistory();
  world.mode = mode;
  const team = mode === 'team';
  teamToggle.checked = team;
  midline.hidden = !team;
  document.body.classList.toggle('mp-team', team); // (a joiner gets a Clear button in a team battle)
  labelRed.hidden = !team;
  labelBlue.hidden = !team;
  startBtn.hidden = !team || mp.role === 'joiner';
  reset();
}
teamToggle.addEventListener('change', () => setMode(teamToggle.checked ? 'team' : 'free'));

startBtn.addEventListener('click', () => {
  if ((world.counts.red || 0) > 0 && (world.counts.blue || 0) > 0) {
    world.beginBattle();
    world.started = true;
    startBtn.hidden = true;
  }
});

const result = $('result');
const modal = $('modal');
$('new-battle').addEventListener('click', () => {
  forgetHistory();
  reset();
  startBtn.hidden = world.mode !== 'team';
  safeAtStart(world);
});
$('stats-btn').addEventListener('click', () => {
  buildStats();
  modal.hidden = false;
});
function closeStats() {
  modal.hidden = true;
}
$('modal-close').addEventListener('click', closeStats);
modal.addEventListener('pointerdown', (e) => {
  if (e.target === modal) closeStats();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeStats();
});

// The "units standing" step chart, red against blue.
function niceStep(max, target) {
  const raw = Math.max(1, max / target);
  const pow = 10 ** Math.floor(Math.log10(raw));
  for (const m of [1, 2, 5, 10]) if (m * pow >= raw) return m * pow;
  return 10 * pow;
}

function chartSvg(st) {
  const w = 770;
  const h = 300;
  const L = 52;
  const R = 56;
  const T = 24;
  const Bm = 46;
  const maxY = Math.max(1, ...st.samples.map((p) => Math.max(p[1], p[2])));
  const stepY = maxY <= 5 ? 1 : niceStep(maxY, 3);
  const topY = Math.ceil(maxY / stepY) * stepY;
  const dur = Math.max(1, st.duration);
  const stepX = dur <= 12 ? 2 : niceStep(dur, 5);
  const X = (t) => L + ((w - L - R) * t) / dur;
  const Y = (v) => T + (h - T - Bm) * (1 - v / topY);
  let out = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Units standing over time">`;
  for (let v = 0; v <= topY; v += stepY) {
    out += `<line x1="${L}" x2="${w - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v === 0 ? '#cfd2db' : '#eef0f5'}" stroke-width="1.5"/>`;
    out += `<text x="${L - 14}" y="${Y(v) + 5}" text-anchor="end" fill="#6d707c" font-size="15">${v}</text>`;
  }
  for (let t = 0; t <= dur + 0.001; t += stepX) {
    out += `<text x="${X(t)}" y="${h - 14}" text-anchor="middle" fill="#6d707c" font-size="15">${t}s</text>`;
  }
  for (const [idx, color] of [[1, '#ef4444'], [2, '#3b6cf0']]) {
    let d = '';
    let prev = null;
    for (const p of st.samples) {
      const x = X(Math.min(p[0], dur));
      if (prev === null) d += `M${x} ${Y(p[idx])}`;
      else if (p[idx] !== prev) d += ` H${x} V${Y(p[idx])}`;
      prev = p[idx];
    }
    d += ` H${X(dur)}`;
    out += `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linejoin="round"/>`;
    const end = st.samples[st.samples.length - 1][idx];
    out += `<circle cx="${X(dur)}" cy="${Y(end)}" r="4.5" fill="${color}"/>`;
    out += `<text x="${X(dur) + 14}" y="${Y(end) + 5}" fill="#23262f" font-size="16" font-weight="700">${end}</text>`;
  }
  return out + '</svg>';
}

function speciesRows(team, st) {
  return Object.keys(st.initial[team])
    .sort((a, b) => SPECIES_ORDER.indexOf(a) - SPECIES_ORDER.indexOf(b))
    .map((id) => {
      const icon = document.createElement('canvas');
      icon.width = 66;
      icon.height = 54;
      paintAny(icon, id);
      const row = document.createElement('div');
      row.className = 'tm-row';
      const name = document.createElement('span');
      name.className = 'tm-name';
      name.textContent = SPECIES[id].label;
      const nums = document.createElement('span');
      nums.className = 'tm-nums';
      nums.innerHTML = `<i>${st.initial[team][id]}</i><em>\u2192</em><b>${st.final[team][id] || 0}</b>`;
      row.append(icon, name, nums);
      return row;
    });
}

function buildStats() {
  const st = world.stats;
  const body = $('modal-body');
  body.textContent = '';
  if (!st || !st.final) return;
  const red = Object.values(st.final.red).reduce((a, b) => a + b, 0);
  const blue = Object.values(st.final.blue).reduce((a, b) => a + b, 0);
  const winner = red > 0 ? 'red' : blue > 0 ? 'blue' : null;
  const secs = Math.max(1, Math.round(st.duration));
  const start = (t) => Object.values(st.initial[t]).reduce((a, b) => a + b, 0);
  const left = winner ? (winner === 'red' ? red / start('red') : blue / start('blue')) : 0;
  const title = $('modal-title');
  title.className = `modal-title ${winner || ''}`;
  title.textContent = winner ? `${TEAMS[winner].label} team wins` : 'Draw';
  $('modal-sub').textContent = !winner
    ? `Everyone fell in ${secs} seconds`
    : `${left >= 0.5 ? 'Decisive' : left >= 0.2 ? 'Hard-fought' : 'Narrow'} victory in ${secs} seconds`;

  const chart = document.createElement('section');
  chart.className = 'tm-card';
  chart.innerHTML = `<header><h3>Units standing</h3><span class="tm-key"><i class="r"></i>Red team<i class="b"></i>Blue team</span></header>${chartSvg(st)}`;
  body.append(chart);

  const teams = document.createElement('div');
  teams.className = 'tm-teams';
  for (const t of ['red', 'blue']) {
    const card = document.createElement('section');
    card.className = `tm-card tm-team ${t}${winner === t ? ' win' : ''}`;
    const head = document.createElement('header');
    head.innerHTML = `<h3>${TEAMS[t].label} team</h3>${winner === t ? '<span class="tm-badge">WINNER</span>' : ''}`;
    card.append(head, ...speciesRows(t, st));
    teams.append(card);
  }
  body.append(teams);

  const first = st.deaths.find((d) => d.killer);
  if (first) {
    const card = document.createElement('section');
    card.className = 'tm-card tm-first';
    const icon = document.createElement('canvas');
    icon.width = 132;
    icon.height = 108;
    paintAny(icon, first.killer);
    const t = document.createElement('div');
    t.innerHTML = `<h3>First blood</h3><p>A ${first.killerTeam} ${SPECIES[first.killer].label.toLowerCase()} took down a ${first.team} ${SPECIES[first.species].label.toLowerCase()} ${Math.max(1, Math.round(first.t))}s in</p>`;
    card.append(icon, t);
    body.append(card);
  }
}

// A one-of-a-kind's palette picture fades while he is already on the field.
function syncLimits() {
  for (const b of unitButtons) {
    const def = SPECIES[b.dataset.species] && SPECIES[b.dataset.species].def;
    if (!def || !def.unique) continue;
    const used = world.atLimit(b.dataset.species);
    if (b.classList.contains('used') !== used) {
      b.classList.toggle('used', used);
      b.setAttribute('aria-label', used ? `${labelOf(b.dataset.species)} (only one at a time)` : labelOf(b.dataset.species));
    }
  }
}

// Bottom-left legend: how many of each unit are on the field. In a team battle each team has a counter of its own,
// and whatever is on neither side (the terrain) is counted in a plain one above them.
const LEGEND_MAX = 7;
const NEUTRAL = ['barrel', 'tree', 'tower'];

// one counter box (team: 'red', 'blue' or none), with its own rows
function legendBox(team) {
  const box = document.createElement('div');
  box.className = team ? `legend-box ${team}` : 'legend-box';
  box.hidden = true;
  let total = null;
  if (team) {
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', `${TEAMS[team].label} team`);
    const head = document.createElement('div');
    head.className = 'legend-head';
    const name = document.createElement('span');
    name.textContent = `${TEAMS[team].label} team`;
    total = document.createElement('b');
    head.append(name, total);
    box.append(head);
  }
  const more = document.createElement('div');
  more.className = 'legend-more';
  more.hidden = true;
  box.append(more);
  legend.append(box);
  const rows = new Map();
  let shownTotal = -1;

  // counts: unit -> how many, for just what this box is to list
  return (counts, visible) => {
    box.hidden = !visible;
    if (!visible) return;
    let sum = 0;
    for (const id of SPECIES_ORDER) {
      const n = counts[id] || 0;
      if (!n) continue;
      if (!NEUTRAL.includes(id) || !team) sum += n; // (a team's number is its units, not its trees)
      let row = rows.get(id);
      if (!row) {
        const icon = document.createElement('canvas');
        icon.width = 104;
        icon.height = 85;
        paintAny(icon, id);
        const count = document.createElement('b');
        const label = document.createElement('span');
        label.textContent = SPECIES[id].label;
        const el = document.createElement('div');
        el.className = 'legend-row';
        el.append(icon, count, label);
        row = { el, count, last: -1 };
        rows.set(id, row);
        for (const sid of SPECIES_ORDER) {
          const r = rows.get(sid);
          if (r) box.insertBefore(r.el, more);
        }
      }
      if (row.last !== n) {
        row.count.textContent = String(n);
        row.last = n;
      }
    }
    let shown = 0;
    for (const id of SPECIES_ORDER) {
      const row = rows.get(id);
      if (!row) continue;
      const here = counts[id] > 0;
      row.el.hidden = !here || shown >= LEGEND_MAX;
      if (here) shown++;
    }
    more.hidden = shown <= LEGEND_MAX;
    if (shown > LEGEND_MAX) more.textContent = `+${shown - LEGEND_MAX} more`;
    if (total && sum !== shownTotal) {
      total.textContent = String(sum);
      shownTotal = sum;
    }
  };
}

const syncPlain = legendBox(null);
const syncRed = legendBox('red');
const syncBlue = legendBox('blue');

function syncLegend() {
  const team = world.mode === 'team';
  const all = world.speciesCounts;
  const listed = team ? [] : SPECIES_ORDER; // (in a team battle the single pieces of terrain are in their team's box)
  const plain = {};
  for (const id of listed) if (all[id] > 0) plain[id] = all[id];
  const anything = SPECIES_ORDER.some((id) => all[id] > 0);
  // (both stay up while a team battle has anything in it, so a team that has been wiped out reads 0)
  // (in a group both are always up, so each player can see both sides)
  const has = (side) => Object.keys(world.sideSpecies[side] || {}).length > 0;
  const fighting = team && (!!mp.role || world.started || (world.counts.red || 0) + (world.counts.blue || 0) > 0 || has('red') || has('blue'));
  syncPlain(plain, Object.keys(plain).length > 0);
  syncRed(world.sideSpecies.red || {}, fighting);
  syncBlue(world.sideSpecies.blue || {}, fighting);
  legend.classList.toggle('teams', fighting);
  legend.hidden = !anything && !fighting;
}

// A thick dark outline plus a hard drop shadow, built from shadow copies
// of the glyphs so it works in every browser (em units: scales with size).
function outlineShadow(color, r, dx, dy, n = 20) {
  const parts = [];
  for (const [ox, oy] of [[0, 0], [dx, dy]]) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      parts.push(`${(ox + Math.cos(a) * r).toFixed(3)}em ${(oy + Math.sin(a) * r).toFixed(3)}em 0 ${color}`);
    }
  }
  return parts.join(',');
}
banner.style.textShadow = outlineShadow('#1f1c24', 0.075, 0.05, 0.09);

// The secret: a team battle won against a MechaZaur, from a coven of three or more Vampires with one still standing at the end
function checkKing(winner) {
  const st = world.stats;
  if (!winner || !st || !st.final || kingUnlocked() || world.adminUsed || anyPower(world.admin)) return;
  const loser = winner === 'red' ? 'blue' : 'red';
  if ((st.initial[winner].vampire || 0) >= 3 && (st.final[winner].vampire || 0) >= 1 && (st.initial[loser].mechazord || 0) >= 1) {
    openSecret('kingdracula');
  }
}
// The other secret: a team battle won with water painted on the field, three of the winners in or beside it, and a Grenadier
// still standing
function checkSalt(winner) {
  const st = world.stats;
  if (!SALT_ON || !winner || !st || !st.final || saltUnlocked() || world.adminUsed) return;
  if ((st.final[winner].grenadier || 0) < 1) return;
  if (!world.terrain.strokes.some((k) => k.kind === 'water')) return;
  let wet = 0;
  for (const u of world.units) {
    if (u.dead || u.team !== winner || u.species === 'deckhand') continue;
    if (world.terrain.near(u.x, u.y + FEET, 24, WATER)) wet++;
  }
  if (wet >= 3) openSecret('saltbeard');
}
// he is let in: the Secrets tab appears, and a note says so
function openSecret(id) {
  keepNewSecret(id);
  announceSecret(id);
}
function keepNewSecret(id) {
  const open = TABS[tabIndex]; // (the new tab may push this one along)
  unlockSecret(id);
  tabIndex = TABS.indexOf(open);
  buildTabs();
  if (open.id === 'secrets') buildUnits();
  beastPics = null; // (so the Bestiary draws him in colour next time)
}
function announceSecret(id) {
  say('Secret unlocked!', ` ${SECRET_CARDS.find((c) => c.id === id).name} is now in the Secrets tab`, 9);
}
// Mr Moneyman (safe.js): his when the door comes off; the note waits until he has said his hellos
// the Gobling Gizard (gizard.js): his once he has come out of the lamp
world.onGizard = () => {
  if (!secretFound('gizard')) openSecret('gizard');
};
world.onSafeOpen = () => keepNewSecret('moneyman');
world.onSafeDone = (fresh) => {
  if (fresh) announceSecret('moneyman');
};

function syncUi() {
  if (!adminPanel.hidden && $('admin-targets').hidden === (world.mode === 'team')) showAdmin();
  syncLegend();
  syncLimits();
  const busy = world.mode === 'team' && over;
  undoBtn.disabled = mp.role !== 'joiner' && (busy || !history.canUndo);
  redoBtn.disabled = mp.role !== 'joiner' && (busy || !history.canRedo);
  if (world.mode !== 'team') return;
  const red = world.counts.red || 0;
  const blue = world.counts.blue || 0;
  startBtn.disabled = !(red > 0 && blue > 0);
  if (mp.role === 'joiner') return; // (the host says when it is over)
  // (nobody has won while some are only zombies for the time being)
  if (world.started && !over && (red === 0 || blue === 0) && !world.admin?.abuse?.plague) {
    over = true;
    world.endBattle();
    const winner = red > 0 ? 'red' : blue > 0 ? 'blue' : null;
    overWinner = winner;
    checkKing(winner);
    checkSalt(winner);
    banner.className = `banner ${winner || ''}`;
    banner.textContent = winner ? `${TEAMS[winner].label} team wins!` : 'Draw!';
    result.hidden = false;
  }
}

// ---------- Render ----------
let ringR = brush; // the drawn ring eases toward the brush size
let ringShow = 0;
function drawBrushRing() {
  if (adminTool) return;
  ringR += (brush - ringR) * 0.4;
  if (ringShow > 0) ringShow -= 1 / 60;
  if (!ptr.inside) return;
  const team = teamAt(ptr.x);
  let rgb = '70, 110, 225';
  if (erasing) rgb = '120, 124, 140';
  else if (team === 'red') rgb = '229, 72, 77';
  ctx.fillStyle = `rgba(${rgb}, 0.1)`;
  ctx.strokeStyle = canPaint() ? `rgba(${rgb}, 0.6)` : 'rgba(35, 38, 47, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ptr.x, ptr.y, Math.max(ringR, 3), 0, TAU);
  ctx.fill();
  ctx.stroke();
}

const GHOST_LIFE = 1.5;

const smokeSprite = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(48, 48, 6, 48, 48, 48);
  gr.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  gr.addColorStop(0.6, 'rgba(250, 250, 252, 0.8)');
  gr.addColorStop(1, 'rgba(240, 242, 246, 0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 96, 96);
  return c;
})();

const bulletStreak = (() => {
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 4;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 48, 0);
  gr.addColorStop(0, 'rgba(94, 97, 107, 0)');
  gr.addColorStop(1, 'rgba(82, 85, 96, 1)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 48, 4);
  return c;
})();

function smooth(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Scratch marks appear as a unit gets hurt.
function drawHurt(u) {
  if (u.hp >= 65) return;
  drawLayer(ctx, sprites.hurt[u.hp < 30 ? 1 : 0]);
}

// Dozing off for Sir Snoozalot (snooze.js): the head droops twice, over they go, and there they lie with their eyes shut,
// their rifle beside them. u.nap is how long they have been at it; u.getUp goes from 1 to 0 as they scramble up again
function drawNapping(u) {
  const S = sprites.soldier;
  const t = u.nap || 0;
  const f = u.facing;
  const up = u.getUp || 0;
  const over = t > 0 ? Math.min(1, Math.max(0, (t - 0.9) / 0.4)) ** 2 : up * up * (3 - 2 * up);
  let tilt = -1.45 * over;
  if (t > 0 && t < 0.9) tilt = t < 0.45 ? 0.18 * Math.sin((t / 0.45) * Math.PI) : 0.3 * Math.sin(((t - 0.45) / 0.45) * Math.PI);
  else if (t > 1.3 && t < 1.55) tilt += 0.14 * Math.sin(((t - 1.3) / 0.25) * Math.PI); // (a little bounce)
  // (the shadow stays flat on the ground, sliding and spreading under them as they go over)
  ctx.setTransform(dpr, 0, 0, dpr, (u.x - f * 8 * over) * dpr, (u.y + FEET + 0.6) * dpr);
  ctx.fillStyle = `rgba(0, 0, 0, ${over > 0 ? 0.13 : 0})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, 8 + 4 * over, 2.3, 0, 0, TAU);
  ctx.fill();
  placeUnit(ctx, dpr, { x: u.x, y: u.y, facing: f, tilt });
  drawLayer(ctx, over > 0 ? S.bareFeet : S.feet[0]);
  if (t > 1.55) {
    const breath = Math.sin(u.breath * 2) * 0.035;
    ctx.scale(1 + breath, 1 + breath);
  }
  drawLayer(ctx, t > 0.3 ? S.torsoAsleep : S.torso);
  drawHurt(u);
  drawHitFlash(ctx, u, 20.6 * K, 22 * K);
  if (u.disarmed > 0) return;
  // the rifle slips out of their grip and lies on the ground
  placeUnit(ctx, dpr, { x: u.x, y: u.y, facing: f });
  ctx.translate(IDLE_PIVOT.x + (8 - IDLE_PIVOT.x) * over, IDLE_PIVOT.y + (FEET - 1 - IDLE_PIVOT.y) * over);
  ctx.rotate(IDLE_AIM + (0.05 - IDLE_AIM) * over);
  drawLayer(ctx, S.rifle);
}

function drawSoldier(u) {
  if (u.nap > 0 || u.getUp > 0) {
    drawNapping(u);
    return;
  }
  const S = sprites.soldier;
  const f = u.facing;
  const ph = (u.anim * Math.PI) / 2;
  const wobble = u.hit > 0 ? (Math.random() - 0.5) * 2 : 0;

  placeUnit(ctx, dpr, u, wobble);
  drawLayer(ctx, S.feet[u.moving ? (u.anim | 0) & 3 : 0]);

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
  drawLayer(ctx, pose < 0.5 ? S.torsoSide[u.gaze] : S.torso);
  drawHurt(u);
  burnOverlay(ctx, u, 20.6 * K, 22 * K);
  drawHitFlash(ctx, u, 20.6 * K, 22 * K);

  // Standing around the rifle is held upright at the side; it swings
  // down to aim as the soldier readies up.
  ctx.translate(
    IDLE_PIVOT.x + (PIVOT.x - IDLE_PIVOT.x) * pose,
    IDLE_PIVOT.y + (PIVOT.y - IDLE_PIVOT.y) * pose,
  );
  ctx.rotate(IDLE_AIM + (u.aim - IDLE_AIM) * pose + Math.sin(u.breath * 1.6) * 0.03 * (1 - pose));
  if (!(u.disarmed > 0)) drawLayer(ctx, S.rifle);
}

// The sniper's own idle routine (see SNIPER_IDLES in world.js): rifle
// planted like a walking stick, slow scans, a hat tip, blinks, and a peek
// through the scope.
function sniperIdle(u) {
  const p = Math.min(1, u.idleT / u.idleDur);
  const bell = Math.sin(Math.PI * p);
  const out = { look: 1, blink: (u.breath % 4.3) < 0.13, tip: 0, lift: 0 };
  switch (u.idleKind) {
    case 'scan': {
      const s = Math.sin(p * TAU);
      out.look = s < -0.35 ? 0 : s > 0.35 ? 2 : 1;
      break;
    }
    case 'tip':
      out.tip = bell * 0.4;
      break;
    case 'scope':
      out.lift = Math.min(1, bell * 1.7);
      break;
    case 'blink':
      out.blink = p > 0.15 && p < 0.5;
      break;
    default:
  }
  return out;
}

const CANE = { x: 0, y: 10 * K }; // standing around the rifle is carried level, pointing back
const PEEK = { x: 6 * K, y: 2 * K }; // rifle up at his eye
const LENS = { x: 25.6 * K, y: -7.9 * K }; // scope lens, in rifle space

function drawSniper(u) {
  const S = sprites.sniper;
  const d = u.def;
  const f = u.facing;
  const ph = (u.anim * Math.PI) / 2;
  const wobble = u.hit > 0 ? (Math.random() - 0.5) * 2 : 0;
  const pr = u.disarmed > 0 ? Math.min(u.prone, 0.49) : u.prone;
  // A hard swap at the halfway point: cross-fading the two poses lets the
  // white page show through as a flash.
  const standA = pr < 0.5 ? 1 : 0;
  const proneA = pr < 0.5 ? 0 : 1;

  if (standA > 0.01) {
    ctx.globalAlpha = standA;
    placeUnit(ctx, dpr, u, wobble);
    drawLayer(ctx, S.feet[u.moving ? (u.anim | 0) & 3 : 0]);

    const pose = u.pose;
    const idle = pose < 1 ? sniperIdle(u) : null;
    if (pr > 0) {
      // dropping to the ground: lean over and squash down onto the feet
      const drop = Math.min(1, pr / 0.5);
      ctx.translate(0, FEET);
      ctx.rotate(0.5 * drop);
      ctx.scale(1, 1 - 0.45 * drop);
      ctx.translate(0, -FEET);
    } else if (u.moving) {
      // an upright waddle, as in the video: the body bobs a little and squashes
      // down onto its feet as the legs spread
      const wk = Math.abs(Math.sin(ph));
      ctx.translate(0, FEET);
      ctx.scale(1 + 0.045 * (1 - wk), 1 - 0.06 * (1 - wk));
      ctx.translate(0, -FEET - wk * 1.5);
    } else if (pose < 1) {
      ctx.translate(0, Math.sin(u.breath * 1.7) * 0.5 * (1 - pose));
    }
    if (pose < 0.5) drawLayer(ctx, S.torsoSide[idle.blink ? 3 : idle.look]);
    else drawLayer(ctx, S.torso);
    drawHurt(u);
    burnOverlay(ctx, u, 20.8 * K, 24 * K);
    drawHitFlash(ctx, u, 20.8 * K, 24 * K);

    ctx.save();
    ctx.translate(0, -11.6 * K);
    if (idle) ctx.rotate(idle.tip * (1 - pose));
    drawLayer(ctx, S.hat);
    ctx.restore();

    const lift = idle ? idle.lift : 0;
    const ix = lerp(CANE.x, PEEK.x, lift);
    const iy = lerp(CANE.y, PEEK.y, lift);
    const ia = lerp(-0.62, -0.08, lift) + Math.sin(u.breath * 1.4) * 0.025;
    ctx.translate(lerp(ix, d.pivot.x, pose), lerp(iy, d.pivot.y, pose));
    if (pose < 0.5 && lift < 0.3) {
      // level and pointing backwards, scope on top
      ctx.scale(-1, 1);
      ctx.rotate(-0.05 + Math.sin(u.breath * 1.4) * 0.02);
    } else ctx.rotate(lerp(ia, u.aim, pose));
    if (!(u.disarmed > 0)) drawLayer(ctx, S.rifle);
    if (idle && lift > 0.85 && pose < 0.3 && !(u.disarmed > 0)) {
      // sun glint off the scope
      ctx.globalAlpha = standA * ((lift - 0.85) / 0.15);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(LENS.x, LENS.y - 4.5);
      ctx.lineTo(LENS.x + 1.2, LENS.y - 1.2);
      ctx.lineTo(LENS.x + 4.5, LENS.y);
      ctx.lineTo(LENS.x + 1.2, LENS.y + 1.2);
      ctx.lineTo(LENS.x, LENS.y + 4.5);
      ctx.lineTo(LENS.x - 1.2, LENS.y + 1.2);
      ctx.lineTo(LENS.x - 4.5, LENS.y);
      ctx.lineTo(LENS.x - 1.2, LENS.y - 1.2);
      ctx.closePath();
      ctx.fill();
    }
  }

  if (proneA > 0.01) {
    // lying on his belly, the whole body pointed at the target
    ctx.globalAlpha = proneA;
    placeUnit(ctx, dpr, u, wobble);
    ctx.translate(0, d.prone.cy);
    ctx.rotate(u.aim);
    const settle = 0.88 + 0.12 * smooth(0.5, 1, pr);
    ctx.scale(settle, settle);
    ctx.translate(-u.recoil * 2.2, 0);
    drawLayer(ctx, u.flash > 0 ? S.proneFire : S.prone);
  }
  ctx.globalAlpha = 1;
}

function drawBody(u) {
  // (a zombie's bite: it darts forward and back)
  const x = u.x;
  if (u.lunge > 0) u.x += u.facing * Math.sin((u.lunge / 0.25) * Math.PI) * 5;
  // (one going to dust is drawn only as far as it has not yet crumbled)
  const ashing = u.crumble > 0;
  if (ashing) {
    ctx.save();
    ashClip(ctx, dpr, u);
  }
  // (one made Invisible by the admin is only a faint shape)
  if (u.cloaked) {
    ctx.save();
    ctx.globalAlpha *= 0.28;
  }
  if (u.species === 'sniper') drawSniper(u);
  else if (u.species === 'soldier') drawSoldier(u);
  else drawPictured(ctx, dpr, u, (g) => drawUnit(g, dpr, sprites, u));
  if (u.cloaked) ctx.restore();
  if (ashing) ctx.restore();
  u.x = x;
}

// Up in one of the Bubble Witch's bubbles: drawn that much higher than the ground it is over.
function drawAfloat(u) {
  const { y } = u;
  u.y = y - (u.lift || 0);
  drawBody(u);
  u.y = y;
}

// Smothering in the Gizard's: the last of their air coming up through the sand in bubbles, more of them the longer
// they are under
function drawChoke(u) {
  const t = world.clock + (u.id || 0) * 0.37;
  const wide = 5 + (u.def.radius || 6) * 0.5;
  const top = u.y - 5;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineWidth = 0.7;
  const n = 2 + Math.floor(u.choke * 3);
  for (let i = 0; i < n; i++) {
    const q = (t * 0.9 + i / n) % 1;
    ctx.globalAlpha = Math.sin(q * Math.PI) * Math.min(1, u.choke * 3);
    ctx.fillStyle = 'rgba(214, 236, 255, 0.9)';
    ctx.strokeStyle = '#4f7fb8';
    ctx.beginPath();
    ctx.arc(u.x + Math.sin(i * 2.4 + q * 4) * wide, top - q * 13, 1.1 + q * 1.5, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// Sinking in the Genie's quicksand: drawn that much lower, with whatever is under the sand hidden, and sand banked
// softly round them where they go in
function drawSunk(u) {
  const deep = (u.sunk || 0) * Math.min(7.5, 2.6 + (u.def.radius || 6) * 0.45);
  const line = u.y + FEET - 0.5;
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.beginPath();
  ctx.rect(u.x - 90, line - 150, 180, 150);
  ctx.clip();
  const { y } = u;
  u.y = y + deep;
  drawBody(u);
  u.y = y;
  ctx.restore();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawSandLip(ctx, u.x, line, 5.6 + (u.def.radius || 6) * 0.55, u.sunk || 0, world.clock + (u.id || 0));
  if (u.choke > 0) drawChoke(u);
  if (u.dazed > 0) drawDazeStars(u);
}

// Left dazed by the Chimera's roar: little stars going round over its head.
function drawDazeStars(u) {
  const size = Math.max(1, Math.min(2.2, (u.def.radius || 6) / 5.5));
  const top = u.y - 9 - 5.5 * size;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#f7cd3a';
  ctx.strokeStyle = '#c9781c';
  ctx.lineWidth = 0.6;
  for (let i = 0; i < 3; i++) {
    const ang = u.dazed * -8 + (i / 3) * TAU;
    const sx = u.x + Math.cos(ang) * 11 * UNIT * size;
    const sy = top + Math.sin(ang) * 3.6 * UNIT * size;
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const r = (p % 2 === 0 ? 4.4 : 1.9) * UNIT;
      const q = (p / 10) * TAU - Math.PI / 2;
      ctx.lineTo(sx + Math.cos(q) * r, sy + Math.sin(q) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

// A unit swept off its feet: lifted through its somersault, then dizzy on its back with stars going round its head.
function drawTripped(u) {
  const { x, y } = u;
  u.x += u.tripDX || 0;
  u.y += u.tripDY || 0;
  drawBody(u);
  u.x = x;
  u.y = y;
  if (u.slipAge < 0.55 || u.slip < 0.3) return;
  if (!u.def.robot && u.species !== 'gibbondore' && u.species !== 'gandalligator' && u.species !== 'chimera') {
    placeUnit(ctx, dpr, u);
    drawDizzyEyes(ctx, u);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#f7cd3a';
  ctx.strokeStyle = '#e0902a';
  ctx.lineWidth = 0.6;
  for (let i = 0; i < 3; i++) {
    const ang = u.slipAge * 9 + (i / 3) * TAU;
    // they circle over its head, further out and higher the bigger it is
    const size = Math.max(1, Math.min(2.2, u.def.radius / 5.5));
    const sx = u.x - u.facing * 9 * UNIT * size + Math.cos(ang) * 12 * UNIT * size;
    const sy = u.y + FEET * 0.45 - 6 * size + Math.sin(ang) * 4 * UNIT * size;
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const r = (p % 2 === 0 ? 4.2 : 1.8) * UNIT;
      const q = (p / 10) * TAU - Math.PI / 2;
      if (p === 0) ctx.moveTo(sx + Math.cos(q) * r, sy + Math.sin(q) * r);
      else ctx.lineTo(sx + Math.cos(q) * r, sy + Math.sin(q) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

const GHOST_START = 0.33;

function drawSpirit(g, t, alpha) {
  const px = 1 / 1.613;
  const face = g.facing || 1;
  const rise = 86 * (0.55 * t + 0.45 * t * t);
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.translate(g.x, g.y);
  ctx.scale(px, px);
  ctx.translate(face * (15 - 6 * t), -6 - rise);
  const grow = 0.86 + 0.14 * Math.min(1, t / 0.2);
  ctx.scale(grow, grow);
  // a pale periwinkle sheet: rounded shoulders, nearly straight sides, three little waves along the hem
  ctx.beginPath();
  ctx.moveTo(-10.6, 9);
  ctx.lineTo(-9.6, -4);
  ctx.quadraticCurveTo(-9, -11.5, 0, -11.5);
  ctx.quadraticCurveTo(9, -11.5, 9.6, -4);
  ctx.lineTo(10.6, 9);
  ctx.quadraticCurveTo(8.2, 12.6, 5.2, 9.6);
  ctx.quadraticCurveTo(2.6, 7.4, 0, 9.8);
  ctx.quadraticCurveTo(-2.8, 12.8, -5.4, 9.8);
  ctx.quadraticCurveTo(-8, 7.4, -10.6, 9);
  ctx.closePath();
  ctx.fillStyle = '#ccd9f6';
  ctx.fill();
  ctx.strokeStyle = '#6a6f85';
  ctx.lineWidth = 1.1;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(-4.6 * face, -3.4, 1.9, 1.5, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#3d4256';
  for (const ex of [-2.4, 4.8]) {
    ctx.beginPath();
    ctx.ellipse(face * ex, -0.6, 1.5, 2.3, 0, 0, TAU);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(face * 1.6, 4.1, 1.2, 0, TAU);
  ctx.fill();
  // still wearing the hat, a touch askew
  ctx.globalAlpha = Math.max(0, alpha * 0.86);
  if (g.species === 'gibbondore') {
    // its brim sits round the top of the ghost's head, clear of the face
    ctx.translate(face * 0.4, -8.9);
    ctx.rotate(-0.09 * face);
    ctx.scale(face * 0.64, 0.64);
    drawGibbonHatWorn(ctx);
  } else if (g.species === 'gandalligator') {
    // his ghost wears the grey hat just the same
    ctx.translate(face * 0.4, -9.2);
    ctx.rotate(-0.09 * face);
    ctx.scale(face * 0.64, 0.64);
    drawGatorHatWorn(ctx);
  } else if (g.species === 'druid') {
    // his ghost keeps the old brown hat
    ctx.translate(face * 0.2, -10.4);
    ctx.rotate(-0.06 * face);
    ctx.scale(face * 0.5, 0.5);
    drawDruidHatWorn(ctx);
  } else if (g.species === 'vampire' || g.species === 'kingdracula') {
    // his ghost keeps the slick black hair
    ctx.translate(face * 0.2, -10.2);
    ctx.rotate(-0.04 * face);
    ctx.scale(face * 0.5, 0.5);
    drawVampHairWorn(ctx);
  } else if (g.species === 'bard') {
    // his ghost keeps the feathered cap
    ctx.translate(face * 0.2, -10.4);
    ctx.rotate(-0.06 * face);
    ctx.scale(face * 0.5, 0.5);
    drawBardCapWorn(ctx);
  } else if (g.species === 'gravity') {
    // his ghost keeps the floating hair
    ctx.translate(face * 0.2, -10.2);
    ctx.rotate(-0.06 * face);
    ctx.scale(face * 0.5, 0.5);
    drawGravityHairWorn(ctx);
  } else if (g.species === 'genie') {
    // his ghost keeps the topknot
    ctx.translate(face * 0.2, -10.4);
    ctx.rotate(-0.08 * face);
    ctx.scale(face * 0.5, 0.5);
    drawGenieKnotWorn(ctx);
  } else if (g.species === 'snoozalot') {
    ctx.translate(face * 0.2, -10);
    ctx.rotate(-0.08 * face);
    ctx.scale(face * 0.55, 0.55);
    drawSnoozeCapWorn(ctx);
  } else if (g.species === 'gizard') {
    ctx.translate(face * 0.2, -10);
    ctx.rotate(-0.08 * face);
    ctx.scale(face * 0.55, 0.55);
    drawGizardTailsWorn(ctx);
  } else if (g.species === 'magician') {
    // his tall hat sits on top of the ghost's head, brim clear of its face
    ctx.translate(face * 0.2, -10);
    ctx.rotate(-0.06 * face);
    ctx.scale(face * 0.55, 0.55);
    drawMagicHatWorn(ctx);
  } else if (g.species !== 'chimera') { // (it had no hat to take with it)
    ctx.translate(0, -8.6);
    ctx.rotate(-0.09 * face);
    ctx.scale(face * 0.82, 0.82);
    drawDrop(ctx, g.species);
  }
  ctx.restore();
}

// a wizard tower, or the Wizard out of one, whirling in the lamp's tornado (gizard.js says where)
function drawSwept(it) {
  const x = it.x;
  const y = it.y - it.h;
  if (it.kind === 'tower') {
    const k = PROP_SCALE.tower * (it.p.size || 1) * it.size;
    ctx.save();
    ctx.setTransform(dpr * k, 0, 0, dpr * k, x * dpr, (y - 24) * dpr);
    ctx.rotate(it.roll);
    ctx.translate(0, 24 / k); // (turning about its middle)
    drawLayer(ctx, terrainArt.tower);
    ctx.restore();
    return;
  }
  ctx.save();
  drawBody({ ...it.u, x, y: y - FEET, roll: it.roll, squash: it.size, tilt: 0, moving: false, perch: null, buried: false });
  ctx.restore();
}

const PROP_SCALE = { tree: 1.22, barrel: 0.94, mine: 1.0, tower: 1.1, rock: 1.75 };
// The wizard looking out of the top of his tower: the roof breaks open, he comes up from inside, and the roof's edge
// hides the rest of him. When he is hit the whole tower flashes, as the original's trees do.
function drawTowerGuest(p, k) {
  const g = world.towerGuest(p);
  if (!g || (g.perch.state !== 'rise' && g.perch.state !== 'up')) return;
  const m = g.def.perch;
  const place = () => ctx.setTransform(dpr * k, 0, 0, dpr * k, p.x * dpr, p.y * dpr);
  place();
  drawLayer(ctx, terrainArt.towerHole);
  const q = g.perch.state === 'up' ? 1 : g.perch.t / m.rise;
  if (q > 0.3) {
    const come = 1 - (1 - Math.min(1, (q - 0.3) / 0.7)) ** 2;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.beginPath();
    ctx.rect(p.x - 80, p.y - m.height - 60, 160, 60 + m.height - 101 * K * k); // down to the middle of the eave
    ctx.clip();
    drawBody({ ...g, x: p.x, y: p.y - m.height + (1 - come) * 17, moving: false, perch: null });
    ctx.restore();
  }
  place();
  drawLayer(ctx, terrainArt.towerEave);
  if (g.hit > 0) {
    ctx.globalAlpha = Math.min(0.6, g.hit * 3.4);
    drawLayer(ctx, terrainArt.towerFlash);
    ctx.globalAlpha = 1;
  }
}

// A tree on fire, as in the original: the whole crown turns orange and glows, then burns away from the outside in over a few seconds,
// leaving a black trunk with bare stubs and an orange glow that fades. `f` is how long it has burned.
const BURN_CROWN = 2.2; // the crown only glows until here, and has burned away by BURN_BARE
const BURN_BARE = 4.6;
function drawBurningTree(p, k, crown, t) {
  const f = p.fire;
  const eased = (x) => x * x * (3 - 2 * x);
  const gone = Math.max(0, Math.min(1, (f - BURN_CROWN) / (BURN_BARE - BURN_CROWN)));
  const warm = Math.min(1, f / 1.2);
  const flick = 0.5 + 0.5 * Math.sin(t * 11 + p.seed * 30) * Math.sin(t * 7.3 + p.seed * 11);
  // what is left of the trunk, getting blacker as the leaves burn off
  if (gone > 0) drawStanding(p, k, terrainArt.chartree);
  if (gone < 1) {
    const s = 1 - eased(gone) * 0.7; // the crown shrinks away towards the top as it burns
    ctx.save();
    ctx.beginPath();
    ctx.rect(-80 * K, -150 * K, 160 * K, 112 * K); // (the crown only: the trunk under it is not tinted or shrunk)
    if (gone === 0) ctx.rect(-80 * K, -38 * K, 160 * K, 54 * K);
    ctx.clip();
    if (gone > 0) {
      ctx.translate(-8 * K, -100 * K);
      ctx.scale(s, s);
      ctx.translate(8 * K, 100 * K);
    }
    ctx.globalAlpha = 1 - eased(gone) * 0.35;
    ctx.filter = `sepia(${0.4 + 0.6 * warm}) saturate(${1 + 2.4 * warm}) hue-rotate(${-14 * warm}deg) brightness(${1 + 0.18 * warm})`;
    drawStanding(p, k, terrainArt[crown]);
    ctx.restore();
  }
  // the glow: a bright core low in the crown at first, a wide orange halo round the trunk once it is bare
  const out = Math.min(1, (TREE_BURN - f) / (TREE_BURN - BURN_BARE));
  const power = Math.min(1, f / 0.8) * (f > BURN_BARE ? out : 1);
  const cy = -58 + 14 * eased(gone);
  const rad = 22 + 12 * eased(gone);
  ctx.save();
  ctx.scale(K, K);
  ctx.globalCompositeOperation = 'lighter';
  const halo = ctx.createRadialGradient(0, cy, 2, 0, cy, rad * 1.6);
  halo.addColorStop(0, `rgba(255, 150, 40, ${0.55 * power})`);
  halo.addColorStop(1, 'rgba(255, 90, 10, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, cy, rad * 1.6, 0, TAU);
  ctx.fill();
  const core = ctx.createRadialGradient(-2, cy + 2, 1, -2, cy + 2, rad * (0.8 + 0.15 * flick));
  core.addColorStop(0, `rgba(255, 238, 140, ${(0.95 - 0.5 * eased(gone)) * power})`);
  core.addColorStop(0.5, `rgba(255, 170, 50, ${0.6 * power})`);
  core.addColorStop(1, 'rgba(255, 110, 20, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(-2, cy + 2, rad, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawProp(p) {
  // (as in the original, a tree is as often as not the other way round, and they are not all quite one size: both go by
  // where it stands, so that it always looks the same)
  const leafy = p.type === 'tree' && !p.pine && !p.bare && !p.mangrove;
  const own = leafy ? Math.abs(Math.sin(p.x * 12.99 + p.y * 78.23) * 43758.5) % 1 : 0;
  const k = PROP_SCALE[p.type] * (p.size || (leafy ? 0.92 + 0.14 * ((own * 7) % 1) : 1)); // (a map's trees have their own sizes)
  ctx.setTransform((own > 0.5 ? -dpr : dpr) * k, 0, 0, dpr * k, p.x * dpr, p.y * dpr);
  if (p.type === 'tree' || p.type === 'tower' || p.type === 'rock') {
    const crown = p.pine ? 'pine' : p.bare ? 'deadtree' : p.mangrove ? 'mangrove' : p.type;
    if (p.fire !== undefined) drawBurningTree(p, k, crown, performance.now() / 1000);
    else drawStanding(p, k, terrainArt[p.char ? 'chartree' : crown]);
    if (p.type === 'tower') {
      drawTowerMagic(ctx, performance.now() / 1000 + p.x);
      drawTowerGuest(p, k);
    }
    return;
  }
  // a barrel about to go off rattles and glows
  const shake = p.fuse !== undefined ? (Math.random() - 0.5) * 1.6 : 0;
  if (shake) ctx.translate(shake, 0);
  drawStanding(p, k, p.hot > 0 || p.fuse !== undefined ? terrainArt.barrelHot : terrainArt.barrel);
}

// how deep each sits in water, and how wide it is at the waterline
const WADE = { barrel: [4.6, 6.4], tree: [3.8, 5.2], tower: [5.5, 18], rock: [3, 9] };
// As in the original, whatever stands in water has its foot under the surface: seen only faintly, below a pale ripple.
function drawStanding(p, k, layer) {
  if (p.wetAt !== world.terrain.version) {
    p.wetAt = world.terrain.version;
    p.wet = !!(world.terrain.at(p.x, p.y - 1) & WATER);
  }
  if (!p.wet) {
    drawLayer(ctx, layer);
    return;
  }
  const [deep, half] = WADE[p.type];
  const line = p.y - deep;
  const shake = ctx.getTransform();
  for (const [top, tall, alpha] of [[line - 150, 150, 1], [line, 30, 0.3]]) {
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.beginPath();
    ctx.rect(p.x - 60, top, 120, tall);
    ctx.clip();
    ctx.setTransform(shake);
    ctx.globalAlpha *= alpha;
    drawLayer(ctx, layer);
    ctx.restore();
  }
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 0.75;
  ctx.lineCap = 'round';
  const sway = Math.sin(performance.now() / 420 + p.x) * 0.5;
  ctx.beginPath();
  ctx.moveTo(p.x - half - 1 - sway, line);
  ctx.lineTo(p.x + half + 1 + sway, line);
  ctx.stroke();
  ctx.restore();
}

// the unit itself, as it is standing, sunk, tripped, afloat or slipping in at a door
// Made giant or tiny by the admin panel: all that places itself on the field while he is drawn is grown or shrunk about
// his feet
function drawSized(u, draw) {
  const k = world.admin ? sizeOf(world.admin, u) : 1;
  if (k === 1) {
    draw();
    return;
  }
  const px = u.x * dpr;
  const py = (u.y + FEET) * dpr;
  const place = ctx.setTransform;
  ctx.setTransform = (a, b, c, d, e, f) => {
    if (typeof a === 'object') place.call(ctx, a); // (a place saved with getTransform is the right size already)
    else place.call(ctx, k * a, k * b, k * c, k * d, px + k * (e - px), py + k * (f - py));
  };
  draw();
  delete ctx.setTransform;
}

function drawUnitBody(u) {
  const inside = u.perch && u.perch.state !== 'walk';
  if (u.bubble || u.swept || (u.dancing && !u.mired && !(u.slip > 0) && !inside)) drawAfloat(u);
  else if (u.mired && !inside && !(u.slip > 0)) drawSunk(u);
  else if (!inside && u.slip > 0) drawTripped(u);
  else if (!inside) {
    drawBody(u);
    if (u.dazed > 0 && !u.vined && !u.sipped) drawDazeStars(u);
  } else if (u.perch.state === 'enter') {
    // slipping in at the door
    const q = Math.min(1, u.perch.t / u.def.perch.enter);
    ctx.globalAlpha = 1 - q;
    drawBody({ ...u, y: u.y - 5 * q, perch: null });
    ctx.globalAlpha = 1;
  }
}

// A group member's unit with a thin coloured outline round its black one: yellow for the host, green for the joiners.
// It is drawn into a small canvas of its own first (everything that draws it places itself on the field with setTransform,
// so the canvas's corner is taken off there, as unitcache.js does); a flat copy of its shape in the colour is then
// stamped round it on every side, and the unit itself over that
const HALO_BOX = { half: 46, up: 96, down: 30 };
// How far each kind reaches round where he stands (world units), measured over a big fight and given a generous margin, so
// that the picture the outline is made from is no larger than it has to be (a smaller picture is a lot cheaper to draw).
// Anything not listed gets the roomy default.
const HALO_BOXES = {
  archer: { half: 40, up: 30, down: 26 },
  bubblewitch: { half: 42, up: 37, down: 26 },
  cowboy: { half: 29, up: 30, down: 29 },
  druid: { half: 35, up: 34, down: 26 },
  flamethrower: { half: 43, up: 32, down: 43 },
  genie: { half: 38, up: 75, down: 30 },
  grenadier: { half: 40, up: 53, down: 37 },
  mage: { half: 37, up: 32, down: 29 },
  magician: { half: 68, up: 45, down: 26 },
  magicdouble: { half: 68, up: 43, down: 26 },
  ninja: { half: 45, up: 34, down: 32 },
  sniper: { half: 35, up: 29, down: 37 },
  soldier: { half: 32, up: 30, down: 32 },
  vampire: { half: 38, up: 56, down: 37 },
  kingdracula: { half: 62, up: 90, down: 52 },
  moneyman: { half: 62, up: 90, down: 52 },
  snoozalot: { half: 62, up: 80, down: 52 },
  pantheon: { half: 100, up: 120, down: 70 },
  limpy: { half: 38, up: 54, down: 32 },
  fortune: { half: 46, up: 60, down: 32 },
  pheonix: { half: 58, up: 66, down: 42 },
  goalie: { half: 56, up: 66, down: 46 },
  saltbeard: { half: 52, up: 76, down: 50 },
  deckhand: { half: 36, up: 50, down: 34 },
};
const HALO_COLOUR = MP_COLOURS;
const haloPic = document.createElement('canvas');
const haloRim = document.createElement('canvas');
const haloG = haloPic.getContext('2d');
const haloRimG = haloRim.getContext('2d');
{
  // a filter that turns the see-through parts of a picture all-or-nothing (soft edges become hard)
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;pointer-events:none';
  svg.innerHTML =
    '<filter id="halo-hard" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncA type="linear" slope="30" intercept="-14"/></feComponentTransfer></filter>';
  document.body.append(svg);
}
let haloX = 0;
let haloY = 0;
{
  const place = haloG.setTransform.bind(haloG);
  haloG.setTransform = (a, b, c, d, e, f) => {
    if (typeof a === 'object') place(a);
    else place(a, b, c, d, e - haloX, f - haloY);
  };
}
function drawWithHalo(u, draw) {
  const box = PICTURED[u.species] || HALO_BOXES[u.species] || HALO_BOX;
  const w = Math.ceil(box.half * 2 * dpr);
  const h = Math.ceil((box.up + box.down) * dpr);
  if (haloPic.width < w || haloPic.height < h) {
    haloPic.width = haloRim.width = Math.max(w, haloPic.width);
    haloPic.height = haloRim.height = Math.max(h, haloPic.height);
  }
  haloX = 0;
  haloY = 0;
  haloG.setTransform(1, 0, 0, 1, 0, 0);
  haloG.clearRect(0, 0, w, h);
  haloX = Math.round((u.x - box.half) * dpr);
  haloY = Math.round((u.y - box.up) * dpr);
  const main = ctx;
  ctx = haloG;
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
  ctx.restore();
  ctx = main;
  // the flat copy of its shape
  haloRimG.globalCompositeOperation = 'source-over';
  haloRimG.clearRect(0, 0, w, h);
  // (anything see-through, such as the soft shadow under the feet, is dropped or made solid, so that the outline is crisp)
  haloRimG.filter = 'url(#halo-hard)';
  haloRimG.drawImage(haloPic, 0, 0, w, h, 0, 0, w, h);
  haloRimG.filter = 'none';
  haloRimG.globalCompositeOperation = 'source-in';
  haloRimG.fillStyle = HALO_COLOUR[u.mpOwner] || HALO_COLOUR.j2;
  haloRimG.fillRect(0, 0, w, h);
  haloRimG.globalCompositeOperation = 'source-over';
  main.setTransform(1, 0, 0, 1, 0, 0);
  // (whole-pixel steps, so that every copy keeps the sharp edge of the picture instead of blurring it)
  const r = Math.max(2, Math.round(2 * ratio));
  const d = Math.round(r * 0.72);
  for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r], [d, d], [-d, d], [d, -d], [-d, -d]]) main.drawImage(haloRim, 0, 0, w, h, haloX + dx, haloY + dy, w, h);
  main.drawImage(haloPic, 0, 0, w, h, haloX, haloY, w, h);
  main.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// What the host has to draw: null when one window shows the whole field (or there is no group), else the rectangles to draw in
// world units: how far out from a window a unit's spot can be and still reach into it (a unit stands on its spot, so it reaches
// mostly upward: a tall one, or one in the air)
const CULL_SIDE = 90;
const CULL_UP = 150;
const CULL_DOWN = 50;
function seenRects() {
  if (mp.role !== 'host' || !mp.fieldW) return null;
  const rects = mpSeen();
  if (!rects.length) return null;
  rects.push({ x0: -viewX / Z, y0: -viewY / Z, x1: (-viewX + view.vw) / Z, y1: (-viewY + view.vh) / Z });
  for (const r of rects) if (r.x0 <= 0 && r.y0 <= 0 && r.x1 >= W && r.y1 >= H) return null;
  return rects;
}
function isSeen(rects, x, y) {
  for (const r of rects) if (x > r.x0 - CULL_SIDE && x < r.x1 + CULL_SIDE && y > r.y0 - CULL_DOWN && y < r.y1 + CULL_UP) return true;
  return false;
}

function render() {
  if (mp.role === 'joiner') {
    // the field is the host's picture behind the canvas; this one only carries the brush ring
    ctx.setTransform(dpr, 0, 0, ratio * ZY, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawBrushRing();
    return;
  }
  const live = ptr.down && tstroke && tstroke.st ? tstroke.st : null;
  water.update(world.terrain, performance.now(), !!live);
  if (groundDirty || groundVer !== world.terrain.version) {
    gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderGround(gctx, W, H, world.terrain.strokes, live, water);
    groundDirty = false;
    groundVer = world.terrain.version;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  // ripples where units wade, mines and peels flat on the ground
  for (const u of world.units) {
    if (!u.inWater || u.def.flying || u.alt > 0.5 || u.dead || u.bubble) continue;
    const w = 5 + (u.def.radius || 6) * 0.5 + Math.sin(u.breath * 5) * 1.2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(u.x, u.y + FEET - 0.5, w, w * 0.34, 0, 0, TAU);
    ctx.stroke();
  }
  const blink = ((world.clock * 1.6) | 0) & 1;
  for (const p of world.props) {
    if (p.type !== 'mine') continue;
    const k = PROP_SCALE[p.type];
    ctx.setTransform(dpr * k, 0, 0, dpr * k, p.x * dpr, p.y * dpr);
    drawLayer(ctx, blink ? terrainArt.mineLit : terrainArt.mine);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  drawMarks(ctx, dpr, marks);
  drawAdminGround(ctx, dpr, world);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  for (const c of world.corpses) {
    // knocked over backwards, dizzy stars circling, then fading as the ghost rises
    const k = c.zap ? Math.max(0, c.age - ZAP_TIME) : c.age;
    const fall = 1 - (1 - Math.min(1, k / 0.2)) ** 2;
    const a = k < 0.75 ? 1 : Math.max(0, 1 - (k - 0.75) / 0.38);
    // shorting out, he stands there juddering (any tilt at all shows him with his lights out) before he goes over
    const judder = c.zap && c.age < ZAP_TIME;
    c.u.tilt = judder ? Math.sin(c.age * 83) * 0.065 || 0.001 : -1.45 * fall;
    c.u.breath = 0;
    ctx.globalAlpha = a;
    drawSized(c.u, () => drawBody(c.u));
    if (c.u.charred) {
      placeUnit(ctx, dpr, c.u);
      ctx.globalAlpha = a * 0.42;
      ctx.fillStyle = '#14122a';
      ctx.beginPath();
      ctx.ellipse(0, 0, 20.5 * 0.31, 22.8 * 0.31, 0, 0, TAU);
      ctx.fill();
    }
    if (c.u.species !== 'sniper' && c.u.species !== 'trooper' && c.u.species !== 'jettrooper' && c.u.species !== 'malftrooper' && c.u.species !== 'shieldtrooper' && c.u.species !== 'drilltrooper' && c.u.species !== 'magnettrooper' && c.u.species !== 'volttrooper' && c.u.species !== 'gatlingtrooper' && c.u.species !== 'juggernaut' && c.u.species !== 'mechazord' && c.u.species !== 'gibbondore' && c.u.species !== 'gandalligator' && c.u.species !== 'chimera') {
      placeUnit(ctx, dpr, c.u);
      ctx.globalAlpha = a;
      drawDizzyEyes(ctx, c.u);
    }
    ctx.globalAlpha = a;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#f7cd3a';
    ctx.strokeStyle = '#e0902a';
    ctx.lineWidth = 0.6;
    for (let i = 0; i < (judder ? 0 : 3); i++) {
      const ang = k * 9 + (i / 3) * TAU;
      const sx = c.u.x - c.u.facing * 9 * UNIT + Math.cos(ang) * 9 * UNIT;
      const sy = c.u.y + FEET * 0.45 + Math.sin(ang) * 3.5 * UNIT;
      ctx.beginPath();
      for (let p = 0; p < 10; p++) {
        const r = (p % 2 === 0 ? 2.8 : 1.2) * UNIT;
        const q = (p / 10) * TAU - Math.PI / 2;
        if (p === 0) ctx.moveTo(sx + Math.cos(q) * r, sy + Math.sin(q) * r);
        else ctx.lineTo(sx + Math.cos(q) * r, sy + Math.sin(q) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (c.zap) drawShortCircuit(ctx, dpr, c);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  drawFlames(ctx, world, true);
  drawMagnetGround(ctx, sprites, world);

  const units = world.units;
  beginUnitPictures(units);
  drawList.length = 0;
  for (const u of units) {
    // (one being carried off by bats is high enough to pass in front of those below)
    // (a vampire biting is drawn behind the one he bites, so they stand in front of him)
    if (u.lofted) continue; // (up in the lamp's tornado, drawn with it)
    u.sk = u.swept && u.swept.carry ? u.y + 60 : u.sip && u.sip.o ? u.sip.o.y - 0.3 : u.y;
    drawList.push(u);
  }
  // the Druid's plants take their turn in the drawing order: vines in two halves, so that whoever they hold is between
  for (const v of world.drVines) {
    drawList.push({ vinePart: true, v, front: false, sk: v.y - 0.05 }, { vinePart: true, v, front: true, sk: v.y + 0.05 });
  }
  for (const w of world.drWhips) {
    w.sk = w.depth;
    drawList.push(w);
  }
  for (const p of world.drShrooms) {
    p.sk = p.y + 0.2;
    drawList.push(p);
  }
  for (const w of world.drWalls) {
    w.sk = w.y + 1;
    drawList.push(w);
  }
  for (const b of world.drBrambles) {
    // (a pod in the air is drawn in front of whoever it passes over)
    b.sk = b.landed ? b.y + 0.15 : b.sy + (b.y - b.sy) * Math.min(1, b.age / b.spec.fly) + 40;
    drawList.push(b);
  }
  // (an orb has those on the near side of it drawn over it, and those beyond it under)
  for (const w of world.gvWells) {
    w.sk = w.y - 1;
    drawList.push(w);
  }
  // a vampire's bite is drawn in two halves too: wings behind the pair, the wrap of his cape in front
  for (const v of world.vmDrinkers) {
    if (!v.sip) continue;
    drawList.push({ biteBack: v, sk: v.sip.o.y - 0.6 }, { biteFront: v, sk: v.sip.o.y + 0.8 });
  }
  pushMoves(world, drawList);
  for (const l of world.gnLamps) {
    l.sk = l.y - 0.5;
    drawList.push(l);
  }
  for (const w of world.gnTwisters) {
    w.sk = w.y;
    drawList.push(w);
  }
  for (const L of [world.gzLamp, ...world.gzPops]) if (L && L.e !== null) drawList.push({ eruption: L, sk: L.by - FEET - 2 });
  // the safe stands among them, and so does Mr Moneyman once he is out of it (safe.js)
  if (world.safe || (world.money && world.money.shell < 6)) drawList.push({ safeItem: true, sk: (world.safe ? world.safe.by : world.money.sy) - FEET });
  const rich = moneyUnit(world);
  if (rich) drawList.push(rich);
  for (const p of world.props) {
    if (p.type !== 'barrel' && p.type !== 'tree' && p.type !== 'tower' && p.type !== 'rock') continue;
    p.sk = p.y - FEET;
    drawList.push(p);
  }
  if (dream.walker) drawList.push({ dreamer: dream.walker, sk: dream.walker.y });
  if (puck.on) drawList.push({ icePuck: puck, x: puck.x, y: puck.y, sk: puck.y });
  for (const q of world.pillows || []) drawList.push({ pillow: q, x: q.x, y: q.y, sk: q.y });
  for (const q of world.slapPucks || []) drawList.push({ slapPuck: q, x: q.x, y: q.y, sk: q.y });
  for (const b of world.iceBits || []) drawList.push({ iceBit: b, x: b.x, y: b.y, sk: iceOnGround(b) ? -1e5 : b.y - FEET });
  drawList.sort((a, b) => a.sk - b.sk);
  // (in a group, units and props that nobody's window shows are not drawn: the host's own window and each joiner's)
  const seen = seenRects();
  for (const u of drawList) {
    if (seen && (u.type || u.team || u.species) && !u.vinePart && !u.whip && !u.shroom && !u.wall && !u.well && !u.biteBack && !u.biteFront && !u.lampLeft && !u.twister && !isSeen(seen, u.x, u.y)) continue;
    if (u.type) {
      drawProp(u);
      continue;
    }
    if (u.iceBit) {
      drawIceBit(ctx, dpr, u.iceBit);
      continue;
    }
    if (u.slapPuck) {
      drawSlapPuck(ctx, dpr, u.slapPuck);
      continue;
    }
    if (u.icePuck) {
      drawPuck(ctx, dpr, u.icePuck);
      continue;
    }
    if (u.pillow) {
      drawThrownPillow(ctx, dpr, sprites, u.pillow);
      continue;
    }
    if (u.dreamer) {
      drawUnit(ctx, dpr, sprites, u.dreamer);
      continue;
    }
    if (u.safeItem) {
      drawSafe(ctx, dpr, world);
      continue;
    }
    if (u.mrMoney) {
      drawUnit(ctx, dpr, sprites, u);
      continue;
    }
    if (u.vinePart) {
      drawVineUnit(ctx, dpr, u);
      continue;
    }
    if (u.whip) {
      drawWhipUnit(ctx, dpr, u);
      continue;
    }
    if (u.shroom) {
      drawShroomUnit(ctx, dpr, u);
      continue;
    }
    if (u.bramble) {
      drawBrambleUnit(ctx, dpr, u);
      continue;
    }
    if (u.wall) {
      drawWallUnit(ctx, dpr, u);
      continue;
    }
    if (u.well) {
      drawWellUnit(ctx, dpr, u);
      continue;
    }
    if (u.biteBack) {
      drawBiteBack(ctx, dpr, u.biteBack);
      continue;
    }
    if (u.biteFront) {
      drawBiteFront(ctx, dpr, u.biteFront);
      continue;
    }
    if (u.melt) {
      drawMelt(ctx, dpr, sprites, u, drawUnit);
      continue;
    }
    if (u.gz) {
      drawMove(ctx, dpr, u);
      continue;
    }
    if (u.eruption) {
      drawEruptionBack(ctx, dpr, world, u.eruption);
      continue;
    }
    if (u.lampLeft) {
      // the lamp he has just left, rocking from his going
      ctx.setTransform(u.face * dpr, 0, 0, dpr, u.x * dpr, u.y * dpr);
      drawLamp(ctx, sprites.genie, 1, Math.sin(u.age * 26) * 0.32 * Math.max(0, 1 - u.age / u.life));
      continue;
    }
    if (u.twister) {
      if (u.orbs) drawStormOrbs(ctx, dpr, u, false);
      drawTwisterUnit(ctx, dpr, u, world.gnTwisters.length);
      if (u.orbs) drawStormOrbs(ctx, dpr, u, true);
      continue;
    }
    const sized = !!world.admin && sizeOf(world.admin, u) !== 1;
    drawSized(u, () => {
      if (u.team && !u.buried && !u.mired && !u.swept) {
        ctx.setTransform(dpr, 0, 0, dpr, u.x * dpr, (u.y + FEET + 1) * dpr);
        const rs = u.def.ring || 1;
        if (rs !== 1) ctx.scale(rs, rs * 0.85);
        drawLayer(ctx, sprites.ring[u.team]);
      }
      // (in a group, each player's units have a thin outline of their colour round the black one)
      if (u.mpOwner && mp.role && mpHeld(u.mpOwner) && !sized && !u.swept && !u.bubble && !u.perch && !u.flight && !u.buried) drawWithHalo(u, () => drawUnitBody(u));
      else drawUnitBody(u);
    });
  }
  for (const w of world.luckWaves || []) drawLuckWave(ctx, dpr, w); // (Fortune's: it washes over them, as the tidal wave does)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // Limpy's scythes, when he has thrown them: over everything on the field
  for (const u of world.units) {
    if (!u.sc || u.dead) continue;
    ctx.setTransform(dpr, 0, 0, dpr, u.x * dpr, u.y * dpr);
    drawLimpyThrown(ctx, u.sc.t, limpyThrowAt);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  drawHandshake(ctx, dpr, world);
  drawSafeLoot(ctx, dpr, world);
  drawDreamMarks(ctx, dpr, dream);
  drawSlumber(ctx, dpr, world);
  for (const L of [world.gzLamp, ...world.gzPops]) drawLampAndEruption(ctx, dpr, world, drawSwept, L);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineCap = 'round';

  // a thin grey streak, clear at the tail and dark at the head, that grows out of the muzzle
  ctx.lineWidth = 0.85;
  for (const b of world.bullets) {
    if (b.tracer || b.coin) continue;
    const sp = Math.hypot(b.vx, b.vy) || 1;
    const len = Math.min(9, 2 + (b.dist || 0));
    const c = b.vx / sp;
    const s = b.vy / sp;
    ctx.setTransform(dpr * c, dpr * s, -dpr * s, dpr * c, b.x * dpr, b.y * dpr);
    ctx.drawImage(bulletStreak, -len, -0.43, len + 0.4, 0.86);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Mr Moneyman's coins, turning over as they fly
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#ffcf3a';
  ctx.strokeStyle = '#1c1a22';
  ctx.lineWidth = 0.55;
  for (const b of world.bullets) {
    if (!b.coin) continue;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y, 0.6 + 2 * Math.abs(Math.cos(b.dist * 0.09)), 2.5, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  // sniper rounds: a long thin dark bullet over one thin pale smoke line along its whole path, which lingers
  for (const sk of world.streaks) {
    const c = Math.cos(sk.ang);
    const sn = Math.sin(sk.ang);
    const x = sk.x0 + c * sk.dist;
    const y = sk.y0 + sn * sk.dist;
    const a = sk.fade ? Math.max(0, 1 - sk.fade / 1.4) : 1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = `rgba(206, 208, 216, ${0.8 * a})`;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    const n = Math.max(2, Math.ceil(sk.dist / 6));
    for (let i = 0; i <= n; i++) {
      const d = (sk.dist * i) / n;
      const w = Math.sin(d * 0.11 + sk.x0) * 0.7;
      const px = sk.x0 + c * d - sn * w;
      const py = sk.y0 + sn * d + c * w;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    if (sk.dist < sk.total) {
      // a long streak, about 100 screen px in the original, fading out toward its tail
      const len = Math.min(60, sk.dist);
      const sg = ctx.createLinearGradient(x - c * len, y - sn * len, x, y);
      sg.addColorStop(0, 'rgba(38, 38, 47, 0)');
      sg.addColorStop(1, 'rgba(38, 38, 47, 1)');
      ctx.strokeStyle = sg;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(x - c * len, y - sn * len);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }

  for (const p of world.puffs) {
    const t = p.age / p.life;
    if (p.white) {
      // ninja smoke: a big soft white cloud
      const r = p.size * (1.2 + 1.2 * Math.min(1, t * 2));
      ctx.globalAlpha = 0.62 * (t < 0.5 ? 1 : 1 - (t - 0.5) / 0.5);
      ctx.drawImage(smokeSprite, p.x - r, p.y - r, r * 2, r * 2);
      ctx.globalAlpha = 1;
      continue;
    }
    if (p.dirt) {
      // a clod of earth thrown up
      const r = p.size * (1 - 0.35 * t);
      ctx.globalAlpha = 1 - t * t;
      ctx.fillStyle = p.dirt;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
      continue;
    }
    if (p.ring) {
      // muzzle flash: a hollow yellow ring with a pale middle, shrinking
      const r = p.size * (1 - 0.72 * t * t);
      ctx.fillStyle = 'rgba(255, 244, 196, 0.85)';
      ctx.strokeStyle = '#fcbc3c';
      ctx.lineWidth = Math.max(0.5, r * 0.55);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, TAU);
      ctx.fill();
      ctx.stroke();
      continue;
    }
    if (p.star) {
      // a little five-lobed puff
      const r = p.size * (0.85 + 0.25 * Math.min(1, t * 3));
      ctx.fillStyle = `rgba(196, 198, 206, ${0.7 * (1 - t * t)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 0.62, 0, TAU);
      for (let k = 0; k < 5; k++) {
        const an = p.rot + (k / 5) * TAU;
        const px = p.x + Math.cos(an) * r * 0.66;
        const py = p.y + Math.sin(an) * r * 0.66;
        ctx.moveTo(px + r * 0.4, py);
        ctx.arc(px, py, r * 0.4, 0, TAU);
      }
      ctx.fill();
      continue;
    }
    if (p.dust) {
      // the ninja's dust: little lumpy cream puffs
      const r = p.size * (1 + 0.5 * t);
      ctx.fillStyle = `rgba(232, 223, 202, ${0.8 * (1 - t)})`;
      ctx.beginPath();
      ctx.arc(p.x - r * 0.5, p.y, r * 0.8, 0, TAU);
      ctx.arc(p.x + r * 0.5, p.y - r * 0.2, r * 0.9, 0, TAU);
      ctx.arc(p.x, p.y - r * 0.6, r * 0.7, 0, TAU);
      ctx.fill();
      continue;
    }
    if (p.trail) {
      ctx.fillStyle = `rgba(190, 192, 200, ${0.55 * (1 - t) * (1 - t * 0.5)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 + 2.6 * t), 0, TAU);
      ctx.fill();
      continue;
    }
    if (p.flash) {
      // the muzzle flash: a small yellow disc with an orange rim
      ctx.fillStyle = '#ffe45c';
      ctx.strokeStyle = '#f29a2e';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 - 0.35 * t), 0, TAU);
      ctx.fill();
      ctx.stroke();
      continue;
    }
    if (p.size > 10) {
      ctx.fillStyle = `rgba(165, 167, 176, ${0.26 * (1 - t)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 + 1.8 * t), 0, TAU);
      ctx.fill();
      continue;
    }
    // gun smoke: a small ragged cloud of a few overlapping lumps that swells a little and thins out
    const r = p.size * (0.9 + 0.6 * Math.min(1, t * 2.5));
    const sd = ((p.life * 977) % 1) * TAU;
    ctx.fillStyle = `rgba(184, 186, 194, ${0.75 * (1 - t * t)})`;
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      const ang = sd + k * 1.7;
      const ox = Math.cos(ang) * r * 0.55;
      const oy = Math.sin(ang) * r * 0.55;
      ctx.moveTo(p.x + ox + r * 0.62, p.y + oy);
      ctx.arc(p.x + ox, p.y + oy, r * 0.62, 0, TAU);
    }
    ctx.fill();
  }

  for (const c of world.casings) {
    ctx.setTransform(dpr, 0, 0, dpr, c.x * dpr, c.y * dpr);
    ctx.rotate(c.rot);
    ctx.globalAlpha = 1 - c.age / c.life;
    ctx.fillStyle = '#6b5a2a';
    ctx.fillRect(-1.6, -0.7, 3.2, 1.4);
  }
  ctx.globalAlpha = 1;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  for (const s of world.sparks) {
    ctx.fillStyle = s.cyan ? '#7fdcf5' : '#23262f';
    ctx.globalAlpha = Math.max(0, s.life / s.max);
    ctx.beginPath();
    ctx.arc(s.x, s.y, 1.5, 0, TAU);
    ctx.fill();
  }

  drawFx(ctx, dpr, sprites, world);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawMagnetAir(ctx, sprites, world);

  // Ghosts, as measured frame by frame in the original: one rises out of the body a third of a second after the
  // fall, fades in, floats straight up faster and faster with the unit's hat on, and is gone 1.5s after the death.
  for (const g of world.ghosts) {
    const t = (g.age - GHOST_START) / (GHOST_LIFE - GHOST_START);
    if (t < 0 || t > 1) continue;
    const alpha = Math.min(1, t / 0.17) * (t < 0.57 ? 1 : 1 - (t - 0.57) / 0.43) * 0.96;
    drawSpirit(g, t, alpha);
  }
  ctx.globalAlpha = 1;

  drawAdmin(ctx, dpr, world);
  drawAnnouncement(ctx, ratio, W * Z, H * ZY, turned);
  drawBrushRing();
}

// ---------- Loop ----------
const STEP = 1 / 60;
let last = performance.now();
let acc = 0;
let safeRoll = true;
function frame(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.1) dt = 0.1;

  if (ptr.down && ptr.inside && canPaint() && (erasing || (stroke && (!stroke.dragged || stroke.sp === 'roman')))) {
    timeAcc += dt;
    while (timeAcc > 0.18) {
      timeAcc -= 0.18;
      dab(ptr.x, ptr.y);
    }
  }

  world.safeOff = !!mp.role; // (no safe in a group: only the host's browser could keep what is in it)
  // (a fresh page: once the field has its size, the safe may be there)
  if (safeRoll && sizeKey) {
    safeRoll = false;
    safeAtStart(world);
  }
  if (!paused && mp.role !== 'joiner') {
    const rate = world.admin ? world.admin.time : 1;
    acc += dt * rate;
    let steps = 0;
    const most = 4 * Math.ceil(Math.max(1, rate));
    while (acc >= STEP && steps < most) {
      world.update(STEP);
      marks = stepMarks(marks, STEP);
      acc -= STEP;
      steps++;
    }
    if (steps === most) acc = 0;
  }
  stepDream(world, dream, dt, world.mode === 'free' && !mp.role, say, () => openSecret('snoozalot'));
  stepPuck(world, puck, dt, GOALIE_ON && world.mode === 'free' && !mp.role && !secretFound('goalie'));

  syncUi();
  const settle = liftShots(world); // (lift.js: shots at those in the air are drawn up there)
  turnField(world.upside ? world.upside.angle : 0);
  greyField(!!world.admin?.stopped);
  render();
  if (settle) settle();
  mpFrame(now);
  requestAnimationFrame(frame);
}

// ---------- Multiplayer ----------
initMultiplayer({
  clearSide,
  world,
  sfx,
  wrap,
  canvases: { floor: floorCanvas, water: $('water'), ground: groundCanvas, stage: stageCanvas },
  field: () => ({ W, H }),
  mapId: () => mapId,
  maps: () => MAPS.map(({ id, label }) => ({ id, label })),
  setMap: pickMap,
  noteMap(id) {
    if (id !== mapId && MAPS.some((m) => m.id === id)) {
      mapId = id; // (a joiner only remembers which map the host has)
      preset = null;
      renderFloor();
    }
  },
  paused: () => paused,
  result: () => ({ over, winner: over ? overWinner : null }),
  // a fresh field in the given mode (also what a group starts from)
  newField(mode) {
    forgetHistory();
    if (mode !== world.mode) setMode(mode);
    else reset();
    startBtn.hidden = mode !== 'team' || mp.role === 'joiner';
  },
  setPaused(p) {
    $('paused').hidden = !p;
  },
  // what the host says about the battle: shown here, since a joiner's own field is not running
  setResult(isOver, winner) {
    if (isOver) {
      banner.className = `banner ${winner || ''}`;
      banner.textContent = winner ? `${TEAMS[winner].label} team wins!` : 'Draw!';
    }
    result.hidden = !isOver;
  },
  refit: () => resize(),
  zoom: UNIT_ZOOM,
  pressed: () => ptr.down,
});

resize();
requestAnimationFrame(frame);
openMapLink(); // (the page may have been opened from a map link)
