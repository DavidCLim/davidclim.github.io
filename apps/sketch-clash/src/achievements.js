// Achievements: a list of names and nothing else. How each one is got is left to be found out. What has been got is kept in
// this browser. Anything in the game can call `award(id)`; the first time counts, and whoever is listening is told its name.
import { TABS } from './config.js?v=477';

const KEY = 'sketch-clash-awards';

// each is [id, name, how hard (1 to 4), how it was got: only shown once it has been]
export const AWARD_LEVELS = ['Easy', 'Medium', 'Hard', 'Extreme'];

// the window shows them under these headings
export const AWARD_GROUPS = [
  ['First Times', [
    ['welcome', 'A New Challenger', 1, 'You opened Sketch Clash for the first time.'],
    ['bookworm', 'Knowledge Is Power', 1, 'You opened the Bestiary.'],
    ['together', 'Partners in Crime', 2, 'You played a group sandbox with someone else.'],
    ['rivals', 'This Town Ain’t Big Enough', 2, 'You fought a team battle in a group.'],
    ['champion', 'Spoils of War', 1, 'You won a team battle.'],
    ['code', 'Open Sesame', 2, 'You entered a code that works.'],
  ]],
  ['Chaos', [
    ['temperature', 'Varying Temperature', 2, 'A flamethrower burned someone who was standing on ice.'],
    ['cooloff', 'Stop, Drop and Splash', 1, 'Someone on fire got into water and was put out.'],
    ['skyhigh', 'Who Needs a Bridge?', 1, 'A Jet Trooper took off to get across water.'],
    ['meltdown', 'Warranty Void If Wet', 2, '10 robots short-circuited within 5 seconds.'],
    ['scorched', 'Where There’s Smoke, There’s Fire', 2, '12 trees caught fire within 10 seconds.'],
    ['domino', 'Blast from the Past', 3, '5 barrels blew up within 10 seconds.'],
  ]],
  ['Battle', [
    ['onearmy', 'One-Man Army', 3, 'A single Army unit took down 10.'],
    ['giant', 'The Bigger They Are, the Harder They Fall', 3, 'You beat a side that had a MechaZaur, using only Army units.'],
    ['odds', 'Against All Odds', 3, 'You won while outnumbered 3 to 1, using only Army units.'],
    ['laststand', 'The Last Stand', 3, 'You started with 10 or more and won with only one left.'],
    ['seven', 'The Magnificent Seven', 4, 'Exactly 7 Samurai beat 21 or more.'],
  ]],
  ['Legendary', [
    ['king', 'Long Live the King', 4, 'You unlocked King Dracula.'],
    ['coven', 'The Grand Coven', 3, 'With one of every magic unit on your side, you beat 20 or more.'],
    ['tour', 'Around the World and Back Again', 1, 'You visited the Forest, the Swamp and the Tundra.'],
    ['complete', 'Living Legend', 4, 'You got every other achievement.'],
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

// so many of something, no more than `within` seconds from the first to the last, by the field's clock
const runs = {};
export function streak(id, now, n, within) {
  if (got.has(id)) return;
  const run = (runs[id] || []).filter((t) => t <= now && now - t <= within);
  run.push(now);
  runs[id] = run;
  if (run.length >= n) award(id);
}

const [ARMY, , MAGIC] = TABS.map((t) => t.items);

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
  const armyOnly = Object.keys(us).every((id) => ARMY.includes(id));
  const started = sum(us);
  const faced = sum(them);
  award('champion');
  if (them.mechazord && armyOnly) award('giant');
  if (started >= 3 && faced >= started * 3 && armyOnly) award('odds');
  if (started >= 10 && sum(stats.final[winner]) === 1) award('laststand');
  if (us.ninja === 7 && started === 7 && faced >= 21) award('seven');
  if (MAGIC.every((id) => us[id]) && faced >= 20) award('coven');
}
