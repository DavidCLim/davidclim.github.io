// Achievements: a list of names and nothing else. How each one is got is left to be found out. What has been got is kept in
// this browser. Anything in the game can call `award(id)`; the first time counts, and whoever is listening is told its name.
import { TABS } from './config.js?v=474';

const KEY = 'sketch-clash-awards';

// the window shows them under these headings
export const AWARD_GROUPS = [
  ['First Times', [
    ['welcome', 'A New Challenger Approaches'],
    ['bookworm', 'Knowledge Is Power'],
    ['together', 'Partners in Crime'],
    ['rivals', 'This Town Ain’t Big Enough'],
    ['champion', 'To the Victor Go the Spoils'],
    ['code', 'Open Sesame'],
  ]],
  ['Chaos', [
    ['temperature', 'Out of the Freezer, Into the Fire'],
    ['cooloff', 'Stop, Drop and Splash'],
    ['skyhigh', 'Who Needs a Bridge?'],
    ['meltdown', 'Warranty Void If Wet'],
    ['scorched', 'Where There’s Smoke, There’s Fire'],
    ['domino', 'Blast from the Past'],
  ]],
  ['Battle', [
    ['onearmy', 'If You Want It Done Right'],
    ['giant', 'The Bigger They Are, the Harder They Fall'],
    ['odds', 'Against All Odds'],
    ['laststand', 'Last One Standing'],
    ['seven', 'Lucky Number Seven'],
  ]],
  ['Legendary', [
    ['king', 'Long Live the King'],
    ['coven', 'Double, Double, Toil and Trouble'],
    ['tour', 'Around the World and Back Again'],
    ['complete', 'Been There, Done That'],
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
