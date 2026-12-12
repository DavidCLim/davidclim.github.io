// Achievements: a list of names and nothing else. How each one is got is left to be found out. What has been got is kept in
// this browser. Anything in the game can call `award(id)`; the first time counts, and whoever is listening is told its name.
const KEY = 'sketch-clash-awards';

// the window shows them under these headings
export const AWARD_GROUPS = [
  ['First Times', [
    ['welcome', 'A New Challenger'],
    ['bookworm', 'Keeper of Lore'],
    ['together', 'Partners in Crime'],
    ['rivals', 'Sworn Rivals'],
    ['champion', 'Spoils of War'],
    ['gobig', 'Unleash the Beast'],
    ['eraser', 'Hand of God'],
    ['code', 'Code Breaker'],
  ]],
  ['Chaos', [
    ['temperature', 'Varying Temperature'],
    ['cooloff', 'Saved by the Splash'],
    ['circuit', 'Blue Screen of Death'],
    ['forestfire', 'Let It Burn'],
    ['kaboom', 'Demolition Expert'],
    ['skyhigh', 'Walking on Air'],
  ]],
  ['Magic', [
    ['bubble', 'Soap Prison'],
    ['rabbit', 'Nothing Up My Sleeve'],
    ['wish', 'Your Wish, My Command'],
  ]],
  ['Legendary', [
    ['king', 'Long Live the King'],
    ['fullhouse', 'World War'],
    ['tour', 'Globetrotter'],
    ['complete', 'Living Legend'],
  ]],
];
export const AWARDS = AWARD_GROUPS.flatMap(([, list]) => list);

const read = (key) => {
  try {
    const list = JSON.parse(localStorage.getItem(key));
    return new Set(Array.isArray(list) ? list : []);
  } catch {
    return new Set();
  }
};
const write = (key, set) => {
  try {
    localStorage.setItem(key, JSON.stringify([...set]));
  } catch {
    // (a browser that keeps nothing: they last until the page is closed)
  }
};

const got = read(KEY);
const visited = read(`${KEY}-maps`);
let listener = null;

export const hasAward = (id) => got.has(id);
export const onAward = (fn) => {
  listener = fn;
};

export function award(id) {
  if (got.has(id)) return;
  const entry = AWARDS.find((a) => a[0] === id);
  if (!entry) return;
  got.add(id);
  write(KEY, got);
  if (listener) listener(entry[1]);
  if (AWARDS.every((a) => a[0] === 'complete' || got.has(a[0]))) award('complete');
}

// a map has been laid: every one of those that have scenery, seen at some time, is a tour
export function visitMap(id, all) {
  if (got.has('tour')) return;
  visited.add(id);
  write(`${KEY}-maps`, visited);
  if (all.every((m) => visited.has(m))) award('tour');
}
