// The admin panel (the code "Admin_C0DE"): whatever is typed into it appears. The name of something in the game (with how
// many, and in a team battle which side, if wanted) puts it on the field; anything else is announced across the middle of
// it. The announcement is drawn on the field itself, so in a group everyone sees the host's.
import { SPECIES, TABS, FEET } from './config.js?v=560';
import { castTornado } from './genie.js?v=560';

const SECRETS = ['kingdracula', 'gizard', 'snoozalot'];
const OTHER_NAMES = {
  wizard: 'mage', zaur: 'mechazord', mecha: 'mechazord', dracula: 'kingdracula', gizard: 'gizard', snoozalot: 'snoozalot',
  gibbondore: 'gibbondore', flamer: 'flamethrower', pond: 'water', 'wizard tower': 'tower',
};
const MOST = 100;

let names = null;
function nameOf(text) {
  if (!names) {
    names = new Map(Object.entries(OTHER_NAMES));
    for (const id of [...TABS.filter((t) => t.id !== 'secrets').flatMap((t) => t.items), ...SECRETS]) {
      names.set(id, id);
      if (SPECIES[id]) names.set(SPECIES[id].label.toLowerCase(), id);
    }
  }
  for (const t of [text, text.replace(/s$/, ''), text.replace(/es$/, '')]) if (names.has(t)) return names.get(t);
  return null;
}

// "20 soldiers", "mechazaur x3", "spawn 5 red wizards": { thing, count, side }, or null if it isn't a thing's name
export function readOrder(text) {
  let words = text.toLowerCase().replace(/[!.?,]+/g, ' ').trim().split(/\s+/);
  if (words[0] === 'spawn' || words[0] === 'summon') words = words.slice(1);
  let count = 1;
  let side = null;
  words = words.filter((w) => {
    const n = /^x?(\d+)x?$/.exec(w);
    if (n) count = Number(n[1]);
    else if (w === 'red' || w === 'blue') side = w;
    else return w !== 'a' && w !== 'an';
    return false;
  });
  const thing = nameOf(words.join(' '));
  return thing && count > 0 ? { thing, count: Math.min(MOST, count), side } : null;
}

// ---------- the announcement ----------
const SECONDS = 6;
let notice = null;

export function announce(text, seconds = SECONDS) {
  notice = { text: text.toUpperCase(), at: performance.now(), seconds };
}

function wrapped(ctx, text, width) {
  const lines = [''];
  for (let word of text.split(/\s+/)) {
    const line = lines[lines.length - 1];
    if (line && ctx.measureText(`${line} ${word}`).width <= width) {
      lines[lines.length - 1] = `${line} ${word}`;
      continue;
    }
    if (line) lines.push('');
    // (a word too long for the card is broken where it has to be)
    while (ctx.measureText(word).width > width && word.length > 1) {
      let n = word.length - 1;
      while (n > 1 && ctx.measureText(word.slice(0, n)).width > width) n--;
      lines[lines.length - 1] = word.slice(0, n);
      lines.push('');
      word = word.slice(n);
    }
    lines[lines.length - 1] = word;
  }
  return lines;
}

// ratio: device pixels to a screen pixel; w, h: the field in screen pixels
export function drawAnnouncement(ctx, ratio, w, h) {
  if (!notice) return;
  const age = (performance.now() - notice.at) / 1000;
  if (age > notice.seconds) {
    notice = null;
    return;
  }
  const size = Math.max(20, Math.min(38, w / 26));
  ctx.save();
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.font = `${size}px 'Lilita One', 'Arial Black', Impact, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = wrapped(ctx, notice.text, Math.min(w - 72, 620));
  const bw = Math.max(size * 6, ...lines.map((l) => ctx.measureText(l).width)) + 44;
  const bh = lines.length * size * 1.15 + 34;
  const top = Math.max(118, h * 0.2);
  // it pops in a touch past its size and settles, and fades at the end
  const q = Math.min(1, age / 0.3) - 1;
  const pop = 1 + 2.7 * q * q * q + 1.7 * q * q;
  ctx.globalAlpha = Math.max(0, Math.min(1, (notice.seconds - age) / 0.4));
  ctx.translate(w / 2, top + bh / 2);
  ctx.scale(0.6 + 0.4 * pop, 0.6 + 0.4 * pop);
  const card = (x, y, cw, ch, r, fill) => {
    ctx.beginPath();
    ctx.roundRect(x, y, cw, ch, r);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  card(-bw / 2, -bh / 2 + 5, bw, bh, 20, '#26232c');
  card(-bw / 2, -bh / 2, bw, bh, 20, '#ffffff');
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#26232c';
  ctx.stroke();
  ctx.fillStyle = '#26232c';
  lines.forEach((l, i) => ctx.fillText(l, 0, -bh / 2 + 22 + size * (0.55 + i * 1.15)));
  // the tag sitting on its top edge
  card(-44, -bh / 2 - 13, 88, 26, 13, '#e2453c');
  ctx.stroke();
  ctx.font = `16px 'Lilita One', 'Arial Black', Impact, sans-serif`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('ADMIN', 0, -bh / 2 + 1);
  ctx.restore();
}
// ---------- powers, strikes and commands ----------
export const POWERS = ['god', 'freeze', 'fast', 'strong', 'giant', 'tiny'];
export const GIANT = 1.7;
export const TINY = 0.55;

// world.admin: which powers are on, for everyone and for each team, how fast time goes, and the meteors on their way
export function adminOf(world) {
  return world.admin || (world.admin = { all: {}, red: {}, blue: {}, time: 1, meteors: [], flashAt: -1e9, bolts: [], storm: 0, stormT: 0, thrown: [], bossOn: false });
}
export const has = (A, u, power) => !!(A.all[power] || (u.team && A[u.team][power]));
export const BOSS = 2;
export const sizeOf = (A, u) => (u.boss ? BOSS : has(A, u, 'giant') ? GIANT : has(A, u, 'tiny') ? TINY : 1);
export const anyPower = (A) => !!A && [A.all, A.red, A.blue].some((t) => POWERS.some((p) => t[p]));

export function setPower(world, target, power, on) {
  const A = adminOf(world);
  // (for everyone means for each team too, or switching it off for all would leave a team with it)
  for (const t of target === 'all' ? ['all', 'red', 'blue'] : [target]) {
    A[t][power] = on && (target !== 'all' || t === 'all');
    if (on && power === 'giant') A[t].tiny = false;
    if (on && power === 'tiny') A[t].giant = false;
  }
}

const living = (world, target) => world.units.filter((u) => !u.dead && (target === 'all' || u.team === target));

export function healAll(world, target) {
  const those = living(world, target);
  for (const u of those) {
    u.hp = u.def.hp;
    u.burn = u.poison = 0;
  }
  return those.length;
}

// struck down whatever shields them; `kind` 'blast' sends their hats flying
export function killAll(world, target, kind) {
  const those = living(world, target);
  world.smiting = true;
  for (const u of those) {
    if (u.dead) continue;
    u.wardUntil = 0;
    u.soapShield = null;
    u.sandT = 0;
    if (!u.lamped && u.popT == null && !u.buried) world.hurt(u, 1e9, u.x, u.y, kind);
    if (!u.dead) {
      u.dead = true; // (one still in his lamp, or under the ground, is simply gone)
      world.anyDead = true;
    }
  }
  world.smiting = false;
  return those.length;
}

export function nuke(world, target) {
  const A = adminOf(world);
  A.flashAt = performance.now();
  for (let i = 0; i < 14; i++) {
    const x = world.w * (0.08 + ((i * 0.618) % 1) * 0.84);
    const y = world.h * (0.15 + ((i * 0.381) % 1) * 0.7);
    world.blasts.push({ x, y, age: 0, life: 4.4, r: 40, seed: Math.random() });
  }
  world.hitProps(world.w / 2, world.h / 2, Math.max(world.w, world.h), 400);
  if (world.sfx) world.sfx('boom', world.w / 2);
  return killAll(world, target, 'blast');
}

const FALL = 0.7; // seconds a meteor takes to come down
export function meteors(world) {
  const A = adminOf(world);
  for (let i = 0; i < 18; i++) {
    A.meteors.push({ x: world.w * (0.08 + Math.random() * 0.84), y: world.h * (0.2 + Math.random() * 0.62), t: -i * 0.24 - Math.random() * 0.2 });
  }
}

export function stepAdmin(world, dt) {
  const A = world.admin;
  if (!A) return;
  for (const m of A.meteors) {
    m.t += dt;
    // (no side of their own, so they fall on everyone alike)
    if (m.t >= FALL) world.explode({ x1: m.x, y1: m.y, radius: 38, damage: 170, side: 'admin', owner: null });
  }
  if (A.meteors.length) A.meteors = A.meteors.filter((m) => m.t < FALL);
  if (A.storm > 0 && (A.stormT -= dt) <= 0) {
    A.storm--;
    A.stormT = 0.25 + Math.random() * 0.3;
    // mostly at somebody, now and then at bare ground
    const up = world.units.filter((u) => !u.dead && !u.buried);
    const o = up.length && Math.random() < 0.75 ? up[(Math.random() * up.length) | 0] : null;
    smite(world, o ? o.x : world.w * (0.08 + Math.random() * 0.84), o ? o.y : world.h * (0.2 + Math.random() * 0.62));
  }
  stepThrown(world, A, dt);
  if (A.bossOn) stepBoss(world, A);
}

// a bolt out of the sky onto (x, y)
export function smite(world, x, y) {
  const A = adminOf(world);
  // (its shape is settled once and held while it fades)
  const pts = [[x, y + FEET]];
  for (let h = y + FEET - 34; h > -30; h -= 34) pts.push([x + (Math.random() - 0.5) * 30 + (y - h) * 0.08, h]);
  A.bolts.push({ pts, x, y, at: performance.now() });
  if (A.bolts.length > 24) A.bolts.shift();
  for (const o of [...world.units]) {
    if (o.dead) continue;
    const d = Math.hypot(o.x - x, o.y - y);
    if (d > 26 + o.def.radius) continue;
    world.hurt(o, d < 12 + o.def.radius ? 260 : 90, o.x, o.y, 'zap');
  }
  world.hitProps(x, y, 22, 120);
  for (let i = 0; i < 10; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 110;
    world.sparks.push({ x, y: y + FEET - 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - 30, life: 0.25 + Math.random() * 0.2, max: 0.45 });
  }
  if (world.sfx) world.sfx('boom', x);
}

export function storm(world) {
  const A = adminOf(world);
  A.storm = 16;
  A.stormT = 0;
}

export function dropMeteor(world, x, y) {
  adminOf(world).meteors.push({ x, y, t: 0 });
}

// the Genie's kind of tornado, belonging to nobody, so it takes up everyone it comes across
export function tornado(world) {
  const left = Math.random() < 0.5;
  const x = left ? 20 : world.w - 20;
  const y = world.h * (0.35 + Math.random() * 0.3);
  const spec = { ...SPECIES.gizard.def.storm, life: 8 };
  const w = castTornado(world, { x, y, facing: left ? 1 : -1, side: 'admin' }, { x: world.w / 2, y: world.h / 2 }, spec);
  w.owner = null;
}

// ---------- the hand: pick someone up, and set them down or throw them ----------
const HELD = 16; // how high the hand holds them
export function unitAt(world, x, y) {
  const A = adminOf(world);
  let best = null;
  let near = Infinity;
  for (const u of world.units) {
    if (u.dead || u.buried) continue;
    const k = sizeOf(A, u);
    const d = Math.hypot(u.x - x, u.y + FEET * (1 - k) - y);
    if (d < Math.max(14, u.def.radius * 1.6) * k && d < near) {
      best = u;
      near = d;
    }
  }
  return best;
}

export function grab(world, x, y) {
  const u = unitAt(world, x, y);
  if (!u) return null;
  const A = adminOf(world);
  A.thrown = A.thrown.filter((t) => t.u !== u);
  if (world.forget) world.forget(u);
  u.held = true;
  u.swept = 'hand'; // (nothing else takes hold of one in the hand)
  u.mired = null;
  u.lift = HELD;
  u.kx = u.ky = 0;
  return { u, x, y, vx: 0, vy: 0, at: performance.now() };
}

export function drag(world, hand, x, y) {
  const now = performance.now();
  const dt = Math.max(8, now - hand.at) / 1000;
  hand.vx += ((x - hand.x) / dt - hand.vx) * 0.5;
  hand.vy += ((y - hand.y) / dt - hand.vy) * 0.5;
  hand.x = x;
  hand.y = y;
  hand.at = now;
  hand.u.x = Math.max(10, Math.min(world.w - 10, x));
  hand.u.y = Math.max(20, Math.min(world.h - 12, y + HELD));
}

function setDownUnit(u) {
  u.held = false;
  u.swept = null;
  u.lift = 0;
  u.roll = 0;
}

export function release(world, hand) {
  const { u } = hand;
  // (still for a moment before letting go: put down, not thrown)
  const still = performance.now() - hand.at > 90;
  const speed = still ? 0 : Math.hypot(hand.vx, hand.vy);
  if (speed < 90) {
    setDownUnit(u);
    return;
  }
  const k = Math.min(1, 620 / speed);
  adminOf(world).thrown.push({ u, vx: hand.vx * k, vy: hand.vy * k, z: HELD, vz: 60 + Math.min(150, speed * 0.3) });
}

function stepThrown(world, A, dt) {
  A.thrown = A.thrown.filter((t) => {
    const { u } = t;
    if (u.dead || !u.held) return false;
    u.x += t.vx * dt;
    u.y += t.vy * dt;
    // off the edges of the field they bounce
    if (u.x < 10 || u.x > world.w - 10) t.vx = -t.vx * 0.6;
    if (u.y < 20 || u.y > world.h - 12) t.vy = -t.vy * 0.6;
    u.x = Math.max(10, Math.min(world.w - 10, u.x));
    u.y = Math.max(20, Math.min(world.h - 12, u.y));
    t.vz -= 430 * dt;
    t.z += t.vz * dt;
    u.lift = Math.max(0, t.z);
    u.roll = (u.roll || 0) + (t.vx > 0 ? 9 : -9) * dt;
    if (t.z > 0) return true;
    // down they come: the harder they were thrown the worse for them, and for whoever they land on
    setDownUnit(u);
    const speed = Math.hypot(t.vx, t.vy);
    for (const o of [...world.units]) {
      if (o === u || o.dead || Math.hypot(o.x - u.x, o.y - u.y) > 16 + o.def.radius) continue;
      if (world.trip) world.trip(o, t.vx * 0.3, t.vy * 0.3);
      world.hurt(o, speed * 0.12, o.x, o.y, 'blast');
    }
    for (let i = 0; i < 6; i++) world.puffs.push({ x: u.x + (Math.random() - 0.5) * 18, y: u.y + FEET - Math.random() * 6, vx: (Math.random() - 0.5) * 36, vy: -4 - Math.random() * 12, age: 0, life: 0.5 + Math.random() * 0.3, size: 3 + Math.random() * 3, dust: true });
    if (world.trip) world.trip(u, t.vx * 0.3, t.vy * 0.3);
    world.hurt(u, speed * 0.2, u.x, u.y, 'blast');
    if (world.sfx) world.sfx('knock', u.x);
    return false;
  });
}

// ---------- the boss: one enormous fighter, and (when everyone is for themselves) all the rest against it ----------
function takeSide(world, u, side) {
  if (u.side === side) return;
  if (!world.grids.has(side)) world.grids.set(side, world.makeCells());
  if (u.side0 === undefined) u.side0 = u.side;
  u.side = side;
  u.target = null;
}

export function crownBoss(world, boss) {
  const A = adminOf(world);
  boss.boss = true;
  boss.lamped = false;
  A.bossOn = true;
}

function stepBoss(world, A) {
  const boss = world.units.find((u) => u.boss && !u.dead);
  if (!boss) {
    endBoss(world);
    announce('The boss is down', 3);
    return;
  }
  if (world.mode === 'team') return;
  for (const u of world.units) takeSide(world, u, u.boss ? 'boss' : 'heroes');
}

export function endBoss(world) {
  const A = adminOf(world);
  A.bossOn = false;
  for (const u of world.units) {
    u.boss = false;
    if (u.side0 === undefined) continue;
    u.side = u.side0;
    u.side0 = undefined;
    u.target = null;
  }
}

// ---------- the fallen, back on their feet ----------
export function revive(world) {
  const fallen = world.fallen || [];
  world.fallen = [];
  let back = 0;
  for (const f of fallen) {
    if (f.team && world.mode !== 'team') f.team = null;
    if (!f.team && world.mode === 'team') continue;
    const u = world.addUnit(f.species, f.team, f.x, f.y);
    u.conjured = true;
    u.lamped = false;
    back++;
    world.puffs.push({ x: u.x, y: u.y + FEET - 6, vx: 0, vy: -16, age: 0, life: 0.7, size: 8, white: true });
  }
  if (back && world.sfx) world.sfx('pop', world.w / 2);
  return back;
}

// the meteors on their way down, the lightning, and the white of a nuke
export function drawAdmin(ctx, dpr, world) {
  const A = world.admin;
  if (!A) return;
  const now = performance.now();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  A.bolts = A.bolts.filter((b) => now - b.at < 450);
  for (const b of A.bolts) {
    const fade = 1 - (now - b.at) / 450;
    ctx.fillStyle = `rgba(40, 32, 60, ${0.3 * fade})`;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + FEET, 17, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = Math.min(1, fade * 1.6);
    ctx.beginPath();
    b.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    for (const [colour, width] of [['#17141a', 7], ['#ffd83c', 5], ['#ffffff', 2]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width * (0.5 + 0.5 * fade);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  for (const m of A.meteors) {
    if (m.t < 0) continue;
    const left = 1 - m.t / FALL;
    const x = m.x + left * 110;
    const y = m.y - left * 240;
    // a shadow that gathers where it will land
    ctx.fillStyle = `rgba(30, 24, 40, ${0.28 * (1 - left)})`;
    ctx.beginPath();
    ctx.ellipse(m.x, m.y + 8, 16 - 8 * left, 7 - 3.5 * left, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 3; i > 0; i--) {
      ctx.fillStyle = ['#ffd23c', '#ff9a2e', '#f4562a'][i - 1];
      ctx.beginPath();
      ctx.arc(x + i * 5, y - i * 11, 9 - i * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4a3c';
    ctx.strokeStyle = '#17141a';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  const white = 1 - (now - A.flashAt) / 1100;
  if (white > 0) {
    // one white-out that fades, not a flicker
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.95, white)})`;
    ctx.fillRect(0, 0, world.w + 2, world.h + 2);
  }
}

// ":kill all", "god red", "unfreeze", "slow motion"... -> { cmd, target, on }, or null if it isn't a command
const COMMANDS = {
  god: 'god', godmode: 'god', freeze: 'freeze', speed: 'fast', superspeed: 'fast', strong: 'strong', strength: 'strong',
  giant: 'giant', big: 'giant', tiny: 'tiny', small: 'tiny', heal: 'heal', kill: 'kill', nuke: 'nuke', meteor: 'meteors',
  meteors: 'meteors', meteorshower: 'meteors', tornado: 'tornado', storm: 'storm', lightning: 'storm',
  lightningstorm: 'storm', boss: 'boss', bossfight: 'boss', revive: 'revive', random: 'random', randomarmy: 'random', slow: 'slow', slowmo: 'slow', slowmotion: 'slow',
  fastforward: 'ff', normal: 'normal', reset: 'reset',
};
export function readCommand(text) {
  const words = text.toLowerCase().replace(/^[;:/!]+/, '').replace(/[!.?,]+/g, ' ').trim()
    .replace(/\b(god|slow|fast|random|super|meteor|lightning|boss) (mode|motion|forward|army|speed|shower|storm|fight)\b/, '$1$2').split(/\s+/);
  let first = words.shift();
  let on = true;
  if (first === 'thaw') first = 'unfreeze';
  if (first.startsWith('un')) {
    first = first.slice(2);
    on = false;
  }
  const cmd = Object.hasOwn(COMMANDS, first) ? COMMANDS[first] : null;
  if (!cmd) return null;
  let target = 'all';
  for (const w of words) {
    if (w === 'red' || w === 'blue') target = w;
    else if (w === 'off') on = false;
    else if (w !== 'all' && w !== 'everyone' && w !== 'on') return null;
  }
  if (!on && !POWERS.includes(cmd)) return null;
  return { cmd, target, on };
}
