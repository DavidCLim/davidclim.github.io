// The admin panel (the code "Admin_C0DE"): whatever is typed into it appears. The name of something in the game (with how
// many, and in a team battle which side, if wanted) puts it on the field; anything else is announced across the middle of
// it. The announcement is drawn on the field itself, so in a group everyone sees the host's.
import { SECRETS, SPECIES, TABS, FEET, PANTHEON_UNIT_ON } from './config.js?v=724';
import { meteorAt, launchNuke, clearStrikes, stepStrikes, drawStrikes, drawStrikesGround } from './strikes.js?v=724';
import { fxAt, spinUp, stepTwisters, drawTwister, boltAt, stepBolts, drawStorm, stepFx, drawFx, drawFxGround, drawAuras, drawBossRings } from './events.js?v=724';
import { startFlip, stepFlip, endFlip, drawFlip, startSnap, stepSnap, endSnap, drawSnap, drawSnapGround } from './warp.js?v=724';
import { stepTricks, drawTricks, drawTricksGround } from './tricks.js?v=724';
import { earthquake, acidRain, teleport, boulders, rage, giantTnt, stepHavoc, endHavoc, drawHavoc, drawHavocGround } from './havoc.js?v=724';
import { stepAbuse, drawAbuse, drawAbuseGround, calmAbuse, blackHole, eruption, outbreak, tsunami, antiGravity, fireworks, startShow } from './abuse.js?v=724';

const NAMED_SECRETS = ['kingdracula', 'gizard', 'snoozalot', ...(PANTHEON_UNIT_ON ? ['pantheon'] : [])];
const OTHER_NAMES = {
  wizard: 'mage', zaur: 'mechazord', mecha: 'mechazord', dracula: 'kingdracula', gizard: 'gizard', snoozalot: 'snoozalot',
  gibbondore: 'gibbondore', flamer: 'flamethrower', pond: 'water', 'wizard tower': 'tower',
};
const MOST = 100;

let names = null;
function nameOf(text) {
  if (!names) {
    names = new Map(Object.entries(OTHER_NAMES));
    for (const id of [...TABS.filter((t) => t.id !== 'secrets').flatMap((t) => t.items), ...NAMED_SECRETS]) {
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

// `who`: whose words they are, which the tag on the card says: 'admin' (red), 'world' (the game owner, red), 'pantheon' (blue) 'limpy' (black) 'phoenix' (lavender) or 'fortune' (green)
const TAGS = { admin: ['ADMIN', '#e2453c'], world: ['WORLD ADMIN', '#e2453c'], pantheon: ['PANTHEON', '#2f7de0'], limpy: ['LIMPY', '#111111'], phoenix: ['PHOENIX', '#a68be6'], fortune: ['FORTUNE', '#2f9e4f'] };
export function announce(text, who = 'admin', seconds = SECONDS) {
  const [tag, colour] = TAGS[who] || TAGS.admin;
  notice = { text: text.toUpperCase(), at: performance.now(), seconds, tag, colour };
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

// ---------- the huge banner that says the admin is loose ----------
// One red ribbon that unrolls from the middle, the words in plain white, a little gold crown on top and a single shine
// across it; then it rolls up again.
const BIG = 4.2; // seconds it is up
const INK = '#26232c';
let huge = null;
export function bigBanner(text = 'ADMIN ABUSE!') {
  huge = { text, at: performance.now() };
}
export function dropBanner() {
  huge = null;
}
// a filled shape with the game's dark outline
function inked(ctx, fill, line = 3) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = line;
  ctx.strokeStyle = INK;
  ctx.stroke();
}
const out = (q) => 1 - (1 - Math.min(1, Math.max(0, q))) ** 3;
function drawBanner(ctx, w, h) {
  const age = (performance.now() - huge.at) / 1000;
  if (age > BIG) {
    huge = null;
    return;
  }
  const font = (px) => `${px}px 'Lilita One', 'Arial Black', Impact, sans-serif`;
  const narrow = w <= 680;
  const lines = w <= 560 ? huge.text.split(' ') : [huge.text];
  ctx.font = font(100);
  const longest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const size = Math.min(76, h * 0.09, ((w - (narrow ? 110 : 200)) * 100) / longest);
  ctx.font = font(size);
  const bw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + size * 1.1;
  const bh = lines.length * size * 1.05 + size * 0.45;
  const cx = w / 2;
  const cy = Math.max(narrow ? 196 : 132, h * 0.18) + bh / 2;
  const gone = Math.min(1, Math.max(0, (age - (BIG - 0.35)) / 0.35));
  const open = out(age / 0.38) * (1 - gone ** 2); // how far it has unrolled
  const shown = Math.min(1, age / 0.2) * (1 - gone);

  ctx.fillStyle = `rgba(24, 20, 40, ${0.16 * shown})`;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = Math.min(1, age / 0.12) * (1 - gone ** 4);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.save();
  ctx.translate(cx, cy);
  const half = (bw / 2) * (0.06 + 0.94 * open);
  const tail = Math.min(size * 0.85, (w - bw) / 2 - 6);
  // the folded ends behind, each cut to a fork
  if (tail > 10) for (const side of [-1, 1]) {
    const x = side * (half - size * 0.45);
    const end = side * (half + tail);
    const top = -bh / 2 + bh * 0.2;
    const low = bh / 2 + bh * 0.2;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(end, top);
    ctx.lineTo(end - side * tail * 0.4, (top + low) / 2);
    ctx.lineTo(end, low);
    ctx.lineTo(x, low);
    ctx.closePath();
    inked(ctx, '#b7332c');
  }
  // the ribbon, with its hard shadow and two gold lines
  ctx.beginPath();
  ctx.roundRect(-half, -bh / 2 + 7, half * 2, bh, 10);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-half, -bh / 2, half * 2, bh, 10);
  inked(ctx, '#e2453c', 3.5);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#ffc62e';
  for (const y of [-bh / 2 + size * 0.11, bh / 2 - size * 0.18]) ctx.fillRect(-half, y, half * 2, Math.max(2.5, size * 0.07));
  // the words, rising into place as it opens
  ctx.font = font(size);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const rise = 1 - out((age - 0.16) / 0.34);
  lines.forEach((line, row) => {
    const y = (row - (lines.length - 1) / 2) * size * 1.05 + size * 0.03 + rise * bh;
    ctx.fillStyle = INK;
    ctx.fillText(line, 0, y + size * 0.08);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(line, 0, y);
  });
  // one shine passing over
  const q = (age - 0.75) / 0.55;
  if (q > 0 && q < 1) {
    const x = -half - bh + q * (half * 2 + bh * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    for (const [dx, wide] of [[0, size * 0.55], [size * 0.75, size * 0.18]]) {
      ctx.beginPath();
      ctx.moveTo(x + dx, -bh / 2);
      ctx.lineTo(x + dx + wide, -bh / 2);
      ctx.lineTo(x + dx + wide - bh * 0.5, bh / 2);
      ctx.lineTo(x + dx - bh * 0.5, bh / 2);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
  // the crown, dropping on top
  const late = 1 - out((age - 0.38) / 0.3);
  if (age > 0.38 && !gone) {
    const c = Math.max(18, size * 0.42);
    const base = -bh / 2 + 4 - late * c * 2.6;
    ctx.beginPath();
    ctx.moveTo(-c, base);
    ctx.lineTo(-c * 1.25, base - c * 1.2);
    ctx.lineTo(-c * 0.5, base - c * 0.6);
    ctx.lineTo(0, base - c * 1.5);
    ctx.lineTo(c * 0.5, base - c * 0.6);
    ctx.lineTo(c * 1.25, base - c * 1.2);
    ctx.lineTo(c, base);
    ctx.closePath();
    inked(ctx, '#ffc62e', 3);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

// ratio: device pixels to a screen pixel; w, h: the field in screen pixels
// `turn`: degrees the field is turned by (the words are turned back, to stay upright)
export function drawAnnouncement(ctx, ratio, w, h, turn = 0) {
  const upright = () => {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (!turn) return;
    ctx.translate(w / 2, h / 2);
    ctx.rotate((-turn * Math.PI) / 180);
    ctx.translate(-w / 2, -h / 2);
  };
  if (huge) {
    ctx.save();
    upright();
    drawBanner(ctx, w, h);
    ctx.restore();
  }
  if (!notice) return;
  const age = (performance.now() - notice.at) / 1000;
  if (age > notice.seconds) {
    notice = null;
    return;
  }
  const size = Math.max(20, Math.min(38, w / 26));
  ctx.save();
  upright();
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
  ctx.font = `16px 'Lilita One', 'Arial Black', Impact, sans-serif`;
  const tw = Math.max(88, ctx.measureText(notice.tag).width + 32);
  card(-tw / 2, -bh / 2 - 13, tw, 26, 13, notice.colour);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(notice.tag, 0, -bh / 2 + 1);
  ctx.restore();
}
// ---------- powers, strikes and commands ----------
export const POWERS = ['god', 'freeze', 'fast', 'strong', 'giant', 'tiny', 'boom', 'drain', 'ghost'];
export const GIANT = 1.7;
export const TINY = 0.55;

// world.admin: which powers are on, for everyone and for each team, how fast time goes, and the meteors on their way
export { clearStrikes };
export function adminOf(world) {
  return world.admin || (world.admin = { all: {}, red: {}, blue: {}, time: 1, meteors: [], craters: [], impacts: [], nuke: null, bolts: [], storm: 0, stormT: 0, thrown: [], bossOn: false, twisters: [], fx: [], gloom: 0, heat: 0, clock: 0 });
}
export const has = (A, u, power) => !!(A.all[power] || (u.team && A[u.team][power]));
export const BOSS = 2;
// (`shrink`: drawn smaller while the black hole has them)
export const sizeOf = (A, u) => (u.boss ? BOSS : has(A, u, 'giant') ? GIANT : has(A, u, 'tiny') ? TINY : 1) * (u.shrink || 1);
export const anyPower = (A) => !!A && [A.all, A.red, A.blue].some((t) => POWERS.some((p) => t[p]));

export function setPower(world, target, power, on) {
  const A = adminOf(world);
  if (on) openLamps(world);
  // (for everyone means for each team too, or switching it off for all would leave a team with it)
  for (const t of target === 'all' ? ['all', 'red', 'blue'] : [target]) {
    A[t][power] = on && (target !== 'all' || t === 'all');
    if (on && power === 'giant') A[t].tiny = false;
    if (on && power === 'tiny') A[t].giant = false;
  }
  if (on && (power === 'giant' || power === 'tiny')) for (const u of living(world, target).slice(0, 60)) arrive(world, u.x, u.y);
}

const living = (world, target) => world.units.filter((u) => !u.dead && (target === 'all' || u.team === target));

export function healAll(world, target) {
  const those = living(world, target);
  for (const u of those) {
    u.hp = u.def.hp;
    u.burn = u.poison = 0;
    fxAt(adminOf(world), 'heal', u.x, u.y + FEET);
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

// the nuke takes no notice of teams or powers: everyone on the field goes (see strikes.js). False if one is on its way
export const nuke = (world) => launchNuke(world, adminOf(world));

export function meteors(world) {
  const A = adminOf(world);
  for (let i = 0; i < 16; i++) {
    A.meteors.push(meteorAt(world.w * (0.08 + Math.random() * 0.84), world.h * (0.22 + Math.random() * 0.6), i * 0.22 + Math.random() * 0.18));
  }
  // and last of all, a huge one in the middle
  A.meteors.push(meteorAt(world.w * 0.5, world.h * 0.62, 3.9, true));
}

export function stepAdmin(world, dt) {
  const A = world.admin;
  if (!A) return;
  A.clock += dt;
  stepStrikes(world, A, dt, () => killAll(world, 'all', 'burn'));
  if (A.storm > 0 && (A.stormT -= dt) <= 0) {
    A.storm--;
    A.stormT = 0.2 + Math.random() * 0.24;
    // mostly at somebody, now and then at bare ground
    const up = world.units.filter((u) => !u.dead && !u.buried);
    const o = up.length && Math.random() < 0.75 ? up[(Math.random() * up.length) | 0] : null;
    smite(world, o ? o.x : world.w * (0.08 + Math.random() * 0.84), o ? o.y : world.h * (0.3 + Math.random() * 0.5));
  }
  // the sky closes in for a storm, and clears after it
  A.gloom = Math.max(0, Math.min(1, A.gloom + (A.storm > 0 ? dt * 1.6 : -dt * 0.9)));
  stepTwisters(world, A, dt);
  stepBolts(A, dt);
  stepFx(A, dt);
  stepThrown(world, A, dt);
  if (A.bossOn) stepBoss(world, A);
  stepAbuse(world, A, dt, (what) => unleash(world, what));
  if (world.snapping) stepSnap(world, dt);
  if (world.upside) stepFlip(world, dt);
  stepHavoc(world, dt, (u) => has(A, u, 'god'));
  stepTricks(world, dt);
  if (A.storm > 0 || A.gloom > 0.3) douse(world, A, dt);
}

// a bolt out of the sky onto (x, y)
export function smite(world, x, y) {
  const A = adminOf(world);
  A.bolts.push(boltAt(world, x, y, A.gloom > 0.3 || A.storm > 0));
  if (A.bolts.length > 24) A.bolts.shift();
  fxAt(A, 'scorch', x, y + FEET);
  for (const o of [...world.units]) {
    if (o.dead) continue;
    const d = Math.hypot(o.x - x, o.y - y);
    if (d > 26 + o.def.radius) continue;
    world.hurt(o, d < 12 + o.def.radius ? 700 : 260, o.x, o.y, 'zap');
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
  A.storm = 24;
  A.stormT = 0.55; // (the clouds gather first)
}

export function dropMeteor(world, x, y) {
  adminOf(world).meteors.push(meteorAt(x, y));
}

// the admin's doings shake a secret out of his lamp (the Gizard is put down in one), so that he takes what everyone does
const openLamps = (world) => {
  for (const u of world.units) if (SECRETS.has(u.species)) u.lamped = false;
};

// a great twister of wind (events.js), belonging to nobody, so it takes up everyone it comes across
export const tornado = (world) => {
  openLamps(world);
  return spinUp(world, adminOf(world));
};

// the wilder things (abuse.js), by name; false if that one is still going on
export function unleash(world, what) {
  const A = adminOf(world);
  if (what !== 'fireworks' && what !== 'revive') openLamps(world);
  if (what === 'flip') return startFlip(world);
  if (what === 'snap') return startSnap(world, (u) => has(A, u, 'god'));
  if (what === 'quake') return earthquake(world);
  if (what === 'acid') return acidRain(world);
  if (what === 'teleport') return teleport(world);
  if (what === 'boulders') return boulders(world);
  if (what === 'rage') return rage(world);
  if (what === 'tnt') return giantTnt(world);
  if (what === 'blackhole') return blackHole(world, A);
  if (what === 'lava') return eruption(world, A);
  if (what === 'zombie') return outbreak(world, A);
  if (what === 'tsunami') return tsunami(world, A);
  if (what === 'float') return antiGravity(world, A);
  if (what === 'fireworks') return fireworks(world, A);
  if (what === 'show') return startShow(A);
  if (what === 'revive') return !!revive(world);
  if (what === 'storm') storm(world);
  else if (what === 'tornado') tornado(world);
  else if (what === 'meteors') meteors(world);
  else if (what === 'nuke') return nuke(world);
  return true;
}

// the rain of a storm puts out whatever is alight: fighters, trees, and the glow in the craters
function douse(world, A, dt) {
  const steam = (x, y) => {
    for (let i = 0; i < 5; i++) world.puffs.push({ x: x + (Math.random() - 0.5) * 16, y: y - Math.random() * 10, vx: (Math.random() - 0.5) * 16, vy: -14 - Math.random() * 16, age: 0, life: 0.6 + Math.random() * 0.4, size: 3 + Math.random() * 3, white: true });
  };
  for (const u of world.units) {
    if (!(u.burn > 0)) continue;
    u.burn = 0;
    steam(u.x, u.y + FEET);
  }
  for (const p of world.props) {
    if (p.fire === undefined) continue;
    p.fire = undefined;
    steam(p.x, p.y - 8);
  }
  for (const c of A.craters) c.age += dt * 5;
}

// whatever is still going on is called off, and whoever the wind has is let go
export function calm(world) {
  const A = adminOf(world);
  for (const w of A.twisters) {
    for (const { o } of w.held) {
      o.held = false;
      o.swept = null;
      o.lift = 0;
      o.roll = 0;
    }
  }
  A.twisters = [];
  // (and whoever is flying through the air is set down where they are)
  for (const t of A.thrown) setDownUnit(t.u);
  A.thrown = [];
  A.fx = [];
  A.bolts = [];
  A.storm = 0;
  clearStrikes(A);
  calmAbuse(world, A);
  endSnap(world);
  endFlip(world);
  endHavoc(world);
  world.tricks = null;
  A.stopped = false;
}

// someone arriving out of nowhere
export const arrive = (world, x, y) => fxAt(adminOf(world), 'poof', x, y + FEET);

// ---------- the hand: pick someone up, and set them down or throw them ----------
const HELD = 16; // how high the hand holds them
export function unitAt(world, x, y) {
  const A = adminOf(world);
  let best = null;
  let near = Infinity;
  for (const u of world.units) {
    if (u.dead || u.buried || u.wielder) continue;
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
  fxAt(A, 'boss', boss.x, boss.y + FEET);
  if (world.onQuake) world.onQuake();
  if (world.sfx) world.sfx('summon', boss.x);
}

function stepBoss(world, A) {
  const boss = world.units.find((u) => u.boss && !u.dead);
  if (!boss) {
    endBoss(world);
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
    fxAt(adminOf(world), 'revive', u.x, u.y + FEET, { age: -back * 0.05 });
  }
  if (back && world.sfx) world.sfx('pop', world.w / 2);
  return back;
}

// what lies flat, under everyone
export function drawAdminGround(ctx, dpr, world) {
  const A = world.admin;
  if (!A) return;
  drawStrikesGround(ctx, dpr, world);
  drawFxGround(ctx, world, A);
  drawAbuseGround(ctx, world, A);
  drawHavocGround(ctx, world);
  drawSnapGround(ctx, world);
  drawTricksGround(ctx, world);
  drawBossRings(ctx, world, A.clock);
}

// and over everyone: the powers, the flourishes, the wind, the storm, the lightning, then the meteors and the nuke
export function drawAdmin(ctx, dpr, world) {
  const A = world.admin;
  if (!A) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  drawAuras(ctx, world, A.clock, (u, power) => has(A, u, power), (u) => sizeOf(A, u));
  drawFx(ctx, world, A);
  for (const w of A.twisters) drawTwister(ctx, world, w);
  drawAbuse(ctx, world, A);
  drawStorm(ctx, world, A.gloom, A.clock, A.bolts);
  ctx.lineJoin = 'round';
  drawStrikes(ctx, dpr, world);
  drawHavoc(ctx, world);
  drawTricks(ctx, world);
  if (world.snapping) drawSnap(ctx, world);
  if (world.upside) drawFlip(ctx, world);
}


// ":kill all", "god red", "unfreeze", "slow motion"... -> { cmd, target, on }, or null if it isn't a command
const COMMANDS = {
  god: 'god', godmode: 'god', freeze: 'freeze', speed: 'fast', superspeed: 'fast', strong: 'strong', strength: 'strong',
  giant: 'giant', big: 'giant', tiny: 'tiny', small: 'tiny', heal: 'heal', kill: 'kill', nuke: 'nuke', meteor: 'meteors',
  meteors: 'meteors', meteorshower: 'meteors', tornado: 'tornado', storm: 'storm', lightning: 'storm',
  blackhole: 'blackhole', lava: 'lava', eruption: 'lava', volcano: 'lava', outbreak: 'zombie', plague: 'zombie', zombie: 'zombie', zombies: 'zombie', tsunami: 'tsunami', wave: 'tsunami', float: 'float', gravity: 'float',
  fireworks: 'fireworks', abuse: 'abuse', chaos: 'show', snap: 'snap', flip: 'flip', worldflip: 'flip', upsidedown: 'flip', quake: 'quake', earthquake: 'quake', acid: 'acid', acidrain: 'acid', teleport: 'teleport', boulders: 'boulders', boulder: 'boulders', rage: 'rage', timestop: 'stop', explosive: 'boom', explode: 'boom', lifesteal: 'drain', invisible: 'ghost', rockslide: 'boulders',
  lightningstorm: 'storm', revive: 'revive', random: 'random', randomarmy: 'random', slow: 'slow', slowmo: 'slow', slowmotion: 'slow',
  fastforward: 'ff', normal: 'normal', reset: 'reset',
};
export function readCommand(text) {
  const words = text.toLowerCase().replace(/^[;:/!]+/, '').replace(/[!.?,]+/g, ' ').trim()
    .replace(/\bblack hole\b/, 'blackhole').replace(/\banti[- ]?gravity\b/, 'float').replace(/\badmin abuse\b/, 'abuse')
    .replace(/\bearth quake\b/, 'quake').replace(/\bacid rain\b/, 'acid').replace(/\bteleport chaos\b/, 'teleport').replace(/\brolling boulders?\b/, 'boulders')
    .replace(/\btime stop\b|\bstop time\b/, 'timestop').replace(/\blife steal\b/, 'lifesteal')
    .replace(/\bworld flip\b/, 'flip').replace(/\bupside down\b/, 'upsidedown')
    .replace(/\btidal wave\b/, 'tsunami').replace(/\blava eruption\b/, 'lava').replace(/\bzombie (outbreak|apocalypse)\b/, 'zombie')
    .replace(/\b(god|slow|fast|random|super|meteor|lightning) (mode|motion|forward|army|speed|shower|storm)\b/, '$1$2').split(/\s+/);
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
