// The admin panel (the code "Admin_C0DE"): whatever is typed into it appears. The name of something in the game (with how
// many, and in a team battle which side, if wanted) puts it on the field; anything else is announced across the middle of
// it. The announcement is drawn on the field itself, so in a group everyone sees the host's.
import { SPECIES, TABS, FEET } from './config.js?v=610';
import { meteorAt, launchNuke, clearStrikes, stepStrikes, drawStrikes, drawStrikesGround } from './strikes.js?v=610';
import { fxAt, spinUp, stepTwisters, drawTwister, boltAt, stepBolts, drawStorm, stepFx, drawFx, drawFxGround, drawAuras, drawBossRings } from './events.js?v=610';
import { stepAbuse, drawAbuse, drawAbuseGround, calmAbuse, blackHole, eruption, outbreak, tsunami, antiGravity, fireworks, startShow } from './abuse.js?v=610';
import { glow, spark } from './smoke.js?v=610';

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

// ---------- the huge banner that says the admin is loose ----------
// A lit-up sign let down on two ropes: a gold frame full of bulbs round a white board with the logo's coloured letters,
// which drop into it one by one, a crown on top, red ribbon behind, and confetti when it lands. Then it is hauled away.
const BIG = 5.6; // seconds it is up
const LAND = 0.55; // when it hits the end of its ropes
const LETTERS = ['#4a86c8', '#e0573f', '#d79a1e', '#5f9f45'];
const PAPER = ['#4a86c8', '#e0573f', '#ffd23c', '#5f9f45', '#b45cf0', '#ff70d4'];
const INK = '#26232c';
let huge = null;
export function bigBanner(text = 'ADMIN ABUSE!') {
  huge = { text, at: performance.now() };
}
export function dropBanner() {
  huge = null;
}
const rnd = (i) => {
  const v = Math.sin(i * 91.17 + 4.3) * 43758.5453;
  return v - Math.floor(v);
};
// a filled shape with the game's dark outline
function inked(ctx, fill, line = 3) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = line;
  ctx.strokeStyle = INK;
  ctx.stroke();
}
function box(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const d = i % 2 ? r * 0.3 : r;
    ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
}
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
  const size = Math.min(84, h * 0.1, ((w - (narrow ? 92 : 170)) * 100) / longest);
  ctx.font = font(size);
  const bw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + size * 0.8;
  const bh = lines.length * size * 1.08 + size * 0.5;
  const rim = Math.max(14, size * 0.27); // the gold frame round the board
  const cx = w / 2;
  const cy = Math.max(narrow ? 196 : 130, h * 0.19) + bh / 2 + rim;
  // it drops, bounces twice at the end of its ropes, and is hauled back up at the end
  const above = cy + bh / 2 + rim + 80;
  const gone = Math.max(0, (age - (BIG - 0.5)) / 0.5);
  const since = age - LAND;
  const drop = age < LAND ? -above * (1 - (age / LAND) ** 2) : -Math.abs(Math.sin((since * Math.PI) / 0.3)) * 46 * Math.exp(-since * 4.2);
  const off = drop - above * gone ** 3;
  const squash = since > 0 ? 0.09 * Math.exp(-since * 9) * Math.cos(since * 24) : 0;
  const shown = Math.min(1, age / 0.25) * (1 - gone);

  // the field dimmed a touch, and slow gold rays behind it
  ctx.fillStyle = `rgba(30, 24, 48, ${0.22 * shown})`;
  ctx.fillRect(0, 0, w, h);
  if (since > 0) {
    const far = Math.max(bw, 360);
    const g = ctx.createRadialGradient(cx, cy, bh * 0.3, cx, cy, far);
    g.addColorStop(0, `rgba(255, 196, 40, ${0.45 * Math.min(1, since * 3) * (1 - gone)})`);
    g.addColorStop(1, 'rgba(255, 196, 40, 0)');
    ctx.fillStyle = g;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + age * 0.22;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, far, a - 0.09, a + 0.09);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // the ropes it hangs by
  for (const s of [-1, 1]) {
    const x = cx + s * bw * 0.34;
    ctx.beginPath();
    ctx.moveTo(x, -10);
    ctx.lineTo(x, cy - bh / 2 - rim + off + 4);
    ctx.lineWidth = 8;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#c99a5b';
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(cx, cy + off);
  // (it squashes as it lands, and springs back)
  ctx.translate(0, bh / 2);
  ctx.scale(1 + squash, 1 - squash);
  ctx.translate(0, -bh / 2);
  const fw = bw + rim * 2;
  const fh = bh + rim * 2;
  // red ribbon hanging out from behind each end
  const tail = Math.min(size * 0.95, (w - fw) / 2 - 4);
  if (tail > 14) for (const s of [-1, 1]) {
    const x = s * (fw / 2 - 12);
    const out = s * (fw / 2 + tail);
    const top = fh * 0.06;
    const low = fh * 0.46;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(out, top);
    ctx.lineTo(out - s * tail * 0.42, (top + low) / 2);
    ctx.lineTo(out, low);
    ctx.lineTo(x, low);
    ctx.closePath();
    inked(ctx, '#e2453c');
  }
  // hard shadow, gold frame, white board
  box(ctx, -fw / 2, -fh / 2 + 9, fw, fh, rim * 1.6);
  ctx.fillStyle = INK;
  ctx.fill();
  box(ctx, -fw / 2, -fh / 2, fw, fh, rim * 1.6);
  inked(ctx, '#ffc62e', 3.5);
  box(ctx, -bw / 2, -bh / 2, bw, bh, rim * 0.8);
  inked(ctx, '#ffffff', 3);
  // bulbs all round the frame, lighting in turn as the light runs round
  const gx = fw - rim;
  const gy = fh - rim;
  const round = 2 * (gx + gy);
  const count = Math.max(16, Math.round(round / (rim * 1.5)));
  for (let i = 0; i < count; i++) {
    let d = (i / count) * round;
    let x = -gx / 2;
    let y = -gy / 2;
    if (d < gx) x += d;
    else if ((d -= gx) < gy) {
      x += gx;
      y += d;
    } else if ((d -= gy) < gx) {
      x += gx - d;
      y += gy;
    } else y += gy - (d - gx);
    const lit = 0.5 + 0.5 * Math.sin(age * 7 - i * 0.9);
    if (lit > 0.35) glow(ctx, x, y, rim * 1.05, '255, 250, 200', (lit - 0.35) * 1.5);
    ctx.beginPath();
    ctx.arc(x, y, rim * 0.27, 0, Math.PI * 2);
    inked(ctx, `rgb(255, ${Math.round(214 + 41 * lit)}, ${Math.round(120 + 135 * lit)})`, 1.6);
  }
  // the words: each letter drops into the board in turn, and then they hop along in a wave
  ctx.font = font(size);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  let n = 0;
  let k = 0;
  lines.forEach((line, row) => {
    let x = -ctx.measureText(line).width / 2;
    const y = (row - (lines.length - 1) / 2) * size * 1.08 + size * 0.04;
    for (const c of line) {
      const wide = ctx.measureText(c).width;
      if (c !== ' ') {
        const q = Math.min(1, Math.max(0, (age - LAND - k * 0.06) / 0.28)) - 1;
        const pop = 1 + 3.2 * q * q * q + 2.2 * q * q; // 0 to 1, a little past on the way
        const hop = age > LAND + 1.2 ? Math.max(0, Math.sin((age - LAND - 1.2) * 5 - k * 0.55)) ** 3 * size * 0.14 : 0;
        const colour = LETTERS[n++ % LETTERS.length];
        if (q > -1) {
          ctx.save();
          ctx.translate(x + wide / 2, y - hop);
          ctx.scale(Math.max(0.01, pop), Math.max(0.01, pop));
          ctx.fillStyle = INK;
          ctx.fillText(c, -wide / 2, size * 0.075);
          ctx.fillStyle = colour;
          ctx.fillText(c, -wide / 2, 0);
          ctx.restore();
        }
        k++;
      }
      x += wide;
    }
  });
  // the admin's crown, coming down on top of it just after
  const c = Math.max(20, size * 0.46);
  const late = Math.max(0, 1 - (age - LAND - 0.15) / 0.3);
  if (age > LAND + 0.15) {
    const base = -fh / 2 + 5 - late * late * c * 3;
    ctx.beginPath();
    ctx.moveTo(-c, base);
    ctx.lineTo(-c * 1.28, base - c * 1.25);
    ctx.lineTo(-c * 0.5, base - c * 0.62);
    ctx.lineTo(0, base - c * 1.55);
    ctx.lineTo(c * 0.5, base - c * 0.62);
    ctx.lineTo(c * 1.28, base - c * 1.25);
    ctx.lineTo(c, base);
    ctx.closePath();
    inked(ctx, '#ffd23c', 3);
    for (const [x, y] of [[-c * 1.28, base - c * 1.25], [0, base - c * 1.55], [c * 1.28, base - c * 1.25]]) {
      ctx.beginPath();
      ctx.arc(x, y, c * 0.17, 0, Math.PI * 2);
      inked(ctx, '#ffffff', 2);
    }
    for (const [x, colour] of [[-c * 0.55, '#4a86c8'], [0, '#e2453c'], [c * 0.55, '#5f9f45']]) {
      ctx.beginPath();
      ctx.arc(x, base - c * 0.27, c * 0.16, 0, Math.PI * 2);
      inked(ctx, colour, 1.8);
    }
  }
  ctx.restore();

  // confetti, shot up and out from both bottom corners as it lands
  if (since > 0) {
    const fade = Math.min(1, Math.max(0, (BIG - age) / 0.6));
    ctx.globalAlpha = fade;
    for (let i = 0; i < (narrow ? 90 : 160); i++) {
      const s = i % 2 ? 1 : -1;
      const vx = s * (30 + 330 * rnd(i)) * Math.min(1.2, w / 800) - s * 40;
      const vy = -(180 + 520 * rnd(i + 200));
      const drag = (1 - Math.exp(-2.1 * since)) / 2.1;
      const x = cx + s * fw * 0.42 + vx * drag + Math.sin(since * 4 + i) * 7;
      const y = cy + bh / 2 + vy * drag + 95 * since * (1 - Math.exp(-since * 1.6)) + 40 * rnd(i + 400) * since;
      if (y > h + 10) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(since * (rnd(i + 500) * 8 - 4) + i);
      ctx.scale(Math.cos(since * (4 + 5 * rnd(i + 600)) + i), 1);
      ctx.fillStyle = PAPER[i % PAPER.length];
      ctx.fillRect(-4.5, -3, 9, 6);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    // glints winking round the sign
    for (let i = 0; i < 9; i++) {
      const r = Math.sin(since * 3.4 + i * 2.3) * size * 0.2 * (1 - gone);
      if (r <= 2) continue;
      const a = (i / 9) * Math.PI * 2 + 0.4;
      star(ctx, cx + Math.cos(a) * (fw / 2 + 18), cy + off + Math.sin(a) * (fh / 2 + 20), r);
      inked(ctx, '#fff6c2', 1.6);
    }
  }
}

// ratio: device pixels to a screen pixel; w, h: the field in screen pixels
export function drawAnnouncement(ctx, ratio, w, h) {
  if (huge) {
    ctx.save();
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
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
    if (!kind && adminOf(world).fx.length < 60) fxAt(adminOf(world), 'doom', u.x, u.y + FEET);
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
  A.storm = 24;
  A.stormT = 0.55; // (the clouds gather first)
}

export function dropMeteor(world, x, y) {
  adminOf(world).meteors.push(meteorAt(x, y));
}

// a great twister of wind (events.js), belonging to nobody, so it takes up everyone it comes across
export const tornado = (world) => spinUp(world, adminOf(world));

// the wilder things (abuse.js), by name; false if that one is still going on
export function unleash(world, what) {
  const A = adminOf(world);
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
}


// ":kill all", "god red", "unfreeze", "slow motion"... -> { cmd, target, on }, or null if it isn't a command
const COMMANDS = {
  god: 'god', godmode: 'god', freeze: 'freeze', speed: 'fast', superspeed: 'fast', strong: 'strong', strength: 'strong',
  giant: 'giant', big: 'giant', tiny: 'tiny', small: 'tiny', heal: 'heal', kill: 'kill', nuke: 'nuke', meteor: 'meteors',
  meteors: 'meteors', meteorshower: 'meteors', tornado: 'tornado', storm: 'storm', lightning: 'storm',
  blackhole: 'blackhole', lava: 'lava', eruption: 'lava', volcano: 'lava', outbreak: 'zombie', plague: 'zombie', zombie: 'zombie', zombies: 'zombie', tsunami: 'tsunami', wave: 'tsunami', float: 'float', gravity: 'float',
  fireworks: 'fireworks', abuse: 'abuse', chaos: 'show',
  lightningstorm: 'storm', revive: 'revive', random: 'random', randomarmy: 'random', slow: 'slow', slowmo: 'slow', slowmotion: 'slow',
  fastforward: 'ff', normal: 'normal', reset: 'reset',
};
export function readCommand(text) {
  const words = text.toLowerCase().replace(/^[;:/!]+/, '').replace(/[!.?,]+/g, ' ').trim()
    .replace(/\bblack hole\b/, 'blackhole').replace(/\banti[- ]?gravity\b/, 'float').replace(/\badmin abuse\b/, 'abuse')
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
