// Achievements: a list of names and nothing else. How each one is got is left to be found out. What has been got is kept in
// this browser. Anything in the game can call `award(id)`; the first time counts, and whoever is listening is told its name.
import { TABS } from './config.js?v=468';

const KEY = 'sketch-clash-awards';

export const AWARDS = [
  ['welcome', 'A New Challenger'],
  ['bookworm', 'Keeper of Lore'],
  ['together', 'Partners in Crime'],
  ['rivals', 'Sworn Rivals'],
  ['champion', 'Spoils of War'],
  ['king', 'Long Live the King'],
  ['temperature', 'Varying Temperature'],
  ['cooloff', 'Saved by the Splash'],
  ['circuit', 'Blue Screen of Death'],
  ['forestfire', 'Let It Burn'],
  ['kaboom', 'Demolition Expert'],
  ['skyhigh', 'Walking on Air'],
  ['bubble', 'Soap Prison'],
  ['rabbit', 'Nothing Up My Sleeve'],
  ['wish', 'Your Wish, My Command'],
  ['gobig', 'Unleash the Beast'],
  ['fullhouse', 'World War'],
  ['tour', 'Globetrotter'],
  ['eraser', 'Hand of God'],
  ['code', 'Code Breaker'],
  // the hard ones
  ['giant', 'Giant Slayer'],
  ['regicide', 'The King Is Dead'],
  ['odds', 'Against All Odds'],
  ['laststand', 'The Last Stand'],
  ['untouchable', 'Untouchable'],
  ['seven', 'The Magnificent Seven'],
  ['highnoon', 'High Noon'],
  ['sticks', 'Sticks and Stones'],
  ['coven', 'The Grand Coven'],
  ['onearmy', 'One-Man Army'],
  ['domino', 'Fireworks Show'],
  ['scorched', 'Scorched Earth'],
  ['meltdown', 'Total Meltdown'],
  ['bragging', 'Bragging Rights'],
  ['gang', 'The Gang’s All Here'],
  ['complete', 'Living Legend'],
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

// so many of something, no more than `within` seconds from the first to the last, by the field's clock
const runs = {};
export function streak(id, now, n, within) {
  if (got.has(id)) return;
  const run = (runs[id] || []).filter((t) => t <= now && now - t <= within);
  run.push(now);
  runs[id] = run;
  if (run.length >= n) award(id);
}

const [ARMY, ROBOTS, MAGIC] = TABS.map((t) => t.items);

// a unit has taken another down: one of the Army who has done it ten times over
export function tallyKill(src, victim) {
  if (!src || src === victim || !ARMY.includes(src.species)) return;
  src.kills = (src.kills || 0) + 1;
  if (src.kills >= 10) award('onearmy');
}

// the feats of a team battle that has just been won: what each side started with, and what the winners have left
export function battleAwards(stats, winner) {
  if (!winner || !stats || !stats.final) return;
  const us = stats.initial[winner];
  const them = stats.initial[winner === 'red' ? 'blue' : 'red'];
  const sum = (side) => Object.values(side).reduce((a, n) => a + n, 0);
  const only = (side, ids) => Object.keys(side).every((id) => ids.includes(id));
  const started = sum(us);
  const faced = sum(them);
  const left = sum(stats.final[winner]);
  award('champion');
  if (them.mechazord && only(us, ARMY)) award('giant');
  if (them.kingdracula) award('regicide');
  if (started >= 3 && faced >= started * 3 && only(us, ARMY)) award('odds');
  if (started >= 10 && left === 1) award('laststand');
  if (started >= 5 && faced >= started && left === started && only(us, ARMY)) award('untouchable');
  if (us.ninja === 7 && started === 7 && faced >= 21) award('seven');
  if (us.cowboy === 1 && started === 1 && them.cowboy === 1 && faced === 1) award('highnoon');
  if (only(us, ['archer', 'ninja']) && ROBOTS.reduce((a, id) => a + (them[id] || 0), 0) >= 5) award('sticks');
  if (MAGIC.every((id) => us[id]) && faced >= 20) award('coven');
}
