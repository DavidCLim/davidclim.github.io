// The admin panel (the code "Admin_C0DE"): whatever is typed into it appears. The name of something in the game (with how
// many, and in a team battle which side, if wanted) puts it on the field; anything else is announced across the middle of
// it. The announcement is drawn on the field itself, so in a group everyone sees the host's.
import { SPECIES, TABS } from './config.js?v=554';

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
