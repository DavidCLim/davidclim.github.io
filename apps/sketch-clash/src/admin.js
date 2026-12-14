// The admin panel (the code "Admin_C0DE"): whatever is typed into it appears. The name of something in the game (with how
// many, and in a team battle which side, if wanted) puts it on the field; anything else is announced across the middle of
// it. The announcement is drawn on the field itself, so in a group everyone sees the host's.
import { SPECIES, TABS } from './config.js?v=556';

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

export function announce(text) {
  notice = { text: text.toUpperCase(), at: performance.now() };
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
  if (age > SECONDS) {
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
  ctx.globalAlpha = Math.max(0, Math.min(1, (SECONDS - age) / 0.4));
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
  return world.admin || (world.admin = { all: {}, red: {}, blue: {}, time: 1, meteors: [], flashAt: -1e9 });
}
export const has = (A, u, power) => !!(A.all[power] || (u.team && A[u.team][power]));
export const sizeOf = (A, u) => (has(A, u, 'giant') ? GIANT : has(A, u, 'tiny') ? TINY : 1);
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
  if (!A || !A.meteors.length) return;
  for (const m of A.meteors) {
    m.t += dt;
    // (no side of their own, so they fall on everyone alike)
    if (m.t >= FALL) world.explode({ x1: m.x, y1: m.y, radius: 38, damage: 170, side: 'admin', owner: null });
  }
  A.meteors = A.meteors.filter((m) => m.t < FALL);
}

// the meteors on their way down, and the white of a nuke
export function drawAdmin(ctx, dpr, world) {
  const A = world.admin;
  if (!A) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
  const white = 1 - (performance.now() - A.flashAt) / 1100;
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
  meteors: 'meteors', random: 'random', randomarmy: 'random', slow: 'slow', slowmo: 'slow', slowmotion: 'slow',
  fastforward: 'ff', normal: 'normal', reset: 'reset',
};
export function readCommand(text) {
  const words = text.toLowerCase().replace(/^[;:/!]+/, '').replace(/[!.?,]+/g, ' ').trim()
    .replace(/\b(god|slow|fast|random|super) (mode|motion|forward|army|speed)\b/, '$1$2').split(/\s+/);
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
