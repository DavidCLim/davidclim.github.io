// Achievements: a list of names and nothing else. How each one is got is left to be found out. What has been got is kept in
// this browser. Anything in the game can call `award(id)`; the first time counts, and whoever is listening is told its name.
const KEY = 'sketch-clash-awards';

export const AWARDS = [
  ['welcome', 'Hello There'],
  ['bookworm', 'Bookworm'],
  ['together', 'Better Together'],
  ['rivals', 'Friendly Rivalry'],
  ['champion', 'Champion'],
  ['king', 'Long Live the King'],
  ['temperature', 'Varying Temperature'],
  ['cooloff', 'Cooling Off'],
  ['circuit', 'Short Circuit'],
  ['forestfire', 'Forest Fire'],
  ['kaboom', 'Kaboom'],
  ['skyhigh', 'Sky High'],
  ['bubble', 'Bubble Trouble'],
  ['rabbit', 'Nothing Up My Sleeve'],
  ['wish', 'Make a Wish'],
  ['gobig', 'Go Big'],
  ['fullhouse', 'Full House'],
  ['tour', 'World Tour'],
  ['eraser', 'Second Thoughts'],
  ['code', 'Code Breaker'],
  ['complete', 'Completionist'],
];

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
