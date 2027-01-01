// Screens, turns, clocks, premoves, saving, online games and game review.

import {
  Game, START, WHITE, BLACK, CASTLE, EP, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, JESTER,
  KNIGHT_STEPS, KING_STEPS, DIAGONALS, STRAIGHTS, moveFrom, moveTo, movePromo, moveFlags, uci, sqFrom, withDuck, HILL, snailStep,
} from './rules.js?v=133';
import { BOTS, BOTS_ON, GROUPS, LEVELS, goodLevel } from './bots.js?v=133';
import { createAnalysis } from './analysis.js?v=133';
import { createLessons, LESSONS } from './lessons.js?v=133';
import { createPuzzles } from './puzzles.js?v=133';
import { createStory, chapterOf, manner, opponent, progress, ruling, washed } from './story.js?v=133';
import { STORIES } from './story-data.js?v=133';
import { createAccounts } from './account.js?v=133';
import { serverBackend } from './cloud.js?v=133';
import { createFriends } from './friends.js?v=133';
import { SERVER } from './account-config.js?v=133';
import { BoardView } from './board.js?v=133';
import { pieceSVG, duckSVG, hillSVG, snailSVG, potatoSVG, raccoonSVG, pieceName, setPieces } from './pieces.js?v=133';
import { VARIANTS } from './variants.js?v=133';
import { BOARDS, boardProgress, boardInUse } from './boards.js?v=133';
import { AVATARS, FLAGS } from './avatars.js?v=133';
import { createStats } from './stats.js?v=133';
import { explain } from './explain.js?v=133';
import { play, setMuted } from './sound.js?v=133';
import { openLink, newCode, newToken } from './online.js?v=133';
import { findMatch } from './match.js?v=133';
import { rate, tidyRating, goodElo, START_ELO } from './rating.js?v=133';
import { ICONS } from './icons.js?v=133';
import { openingName, bookLength } from './openings.js?v=133';
import { KINDS, winChance, judge } from './review.js?v=133';

const $ = (selector) => document.querySelector(selector);
const WORTH = [0, 1, 3, 3, 5, 9, 0, 3];
const TOGGLES = [
  ['Board', [['coords', 'Coordinates'], ['dots', 'Show legal moves'], ['lastMove', 'Highlight last move'], ['animate', 'Animations']]],
  ['Moves', [['premove', 'Premoves'], ['autoQueen', 'Always promote to queen'], ['confirmMove', 'Confirm each move'], ['confirmResign', 'Confirm resign and draw']]],
  ['Online', [['rated', 'Rated games (count my Elo)']]],
  ['Sound', [['sound', 'Sounds']]],
];
// [minutes, seconds added per move]
const TIMES = {
  none: null, '1|0': [1, 0], '1|1': [1, 1], '2|1': [2, 1], '3|0': [3, 0], '3|2': [3, 2], '5|0': [5, 0],
  '10|0': [10, 0], '15|10': [15, 10], '30|0': [30, 0],
};
const TIME_GROUPS = [['Bullet', ['1|0', '1|1', '2|1']], ['Blitz', ['3|0', '3|2', '5|0']], ['Rapid', ['10|0', '15|10', '30|0']]];
const timeLabel = (tc) => (!TIMES[tc] ? 'No timer' : TIMES[tc][1] ? tc.replace('|', ' | ') : `${TIMES[tc][0]} min`);
const QUICK = ['Good luck!', 'Nice move!', 'Oops', 'Well played!', 'Good game!', 'Rematch?'];
const AWAY_LIMIT = 60000; // how long a friend may be gone before the win can be claimed

const load = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const store = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private browsing or a full disk: the game still works, it just is not remembered.
  }
};

const saved = load('pawns-settings', {});
const settings = {
  board: 'default', sound: !saved.muted, coords: true, dots: true, lastMove: true, animate: true, premove: true,
  autoQueen: false, confirmMove: false, confirmResign: true, bot: 'milo', level: 800, help: 'friendly', side: 'w', tc: 'none', rated: true, quick: '10|0', ...saved,
};
if (!BOTS[settings.bot]) settings.bot = 'milo';
if (!goodLevel(settings.level)) settings.level = 800;
delete settings.theme; // the old colour themes, replaced by the Boards tab
if (!TIMES[settings.quick]) settings.quick = '10|0';
// Your nickname and your finished games, kept on this device only. Pass & Play games are not counted.
const cleanName = (value) => [...String(typeof value === 'string' ? value : '')
  .replace(/[\p{C}"\\\[\]]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 16).join('').trim();
const escapeHtml = (text) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const savedProfile = load('pawns-profile', {});
const tallyOf = (t) => Object.fromEntries(['w', 'l', 'd'].map((k) => [k, Number.isInteger(t?.[k]) && t[k] > 0 ? t[k] : 0]));
// Scores against each bot, and wins in a row.
const versusOf = (v) => Object.fromEntries(Object.keys(BOTS).filter((id) => v?.[id]).map((id) => [id, tallyOf(v[id])]));
const streakOf = (s) => Object.fromEntries(['now', 'best'].map((k) => [k, Number.isInteger(s?.[k]) && s[k] > 0 ? s[k] : 0]));
const profile = {
  name: cleanName(savedProfile?.name), bot: tallyOf(savedProfile?.bot), online: tallyOf(savedProfile?.online),
  versus: versusOf(savedProfile?.versus), streak: streakOf(savedProfile?.streak), rating: tidyRating(savedProfile?.rating),
};
const myName = () => profile.name || 'You';
const randomGame = () => !!match?.online?.random; // against somebody found by Play Online
const friendName = () => match?.online?.friendName || (randomGame() ? 'Opponent' : 'Friend');
const rival = () => (randomGame() ? 'Your opponent' : 'Your friend');

let match = null; // the game being played; this is what gets saved
let game = null;
let log = []; // one entry per move: notation, squares and what was taken
let boards = []; // the board after 0, 1, 2... moves
let ices = []; // and the squares that were still frozen then, in a story game with ice
let ducks = []; // and where the duck stood then, in Duck Chess
let mimics = []; // and what the jester about to move was copying then, in Jester Chess
let spuds = []; // and where the potato was and how long it had, in Hot Potato
let boomSeen = ''; // the position last drawn, so that a potato only bursts when the game has just moved on
let coons = []; // and where the raccoon was sitting, in Raccoon Chess
let coonSeen = ''; // the position last drawn, so that things only pop up when the game has just moved on
let snailsAt = []; // and where the snails were, with their countdowns, in Immortal Snail Chess
let snailSeen = ''; // the position last drawn, so that a snail only crawls when the game has just moved on
let quack = 0; // your Duck Chess move, shown but not played until you say where the duck goes
let quackSlide = false;
let screen = 'home';
let browsing = null; // the move being looked back at, or null for the live position
let premoves = [];
let pending = 0; // a move waiting for "Confirm move"
let hint = null; // { square, move, shown }
let evaluation = null; // for the evaluation bar
let slideNext = null;

const view = new BoardView($('#board'), { onMove: playerMove, onIllegal: illegal, onRightClick: cancelPremoves });

/* ---------- the match ---------- */

const playerColor = () => (match.side === 'b' ? BLACK : WHITE);
const online = () => match?.mode === 'online';
const active = () => !!match && !match.over;
const botsTurn = () => active() && match.mode === 'bot' && game.turn !== playerColor();
// Whether a person at this screen may move now.
const myTurn = () => active() && (match.mode === 'pass' || (game.turn === playerColor() && (!online() || net === 'connected')));
const mayPremove = () => active() && settings.premove && !match.variant && match.mode !== 'pass' && game.turn !== playerColor() && (!online() || net === 'connected');
const helps = () => match.mode === 'pass' || (match.mode === 'bot' && match.help !== 'challenge');

function record(m) {
  const piece = game.board[moveFrom(m)];
  const san = game.san(m);
  const lastDuck = game.duck;
  // In Fuse Chess: whether two pieces are being joined, and the other half of whatever is taken.
  const fuse = game.merges(m);
  const half = fuse ? 0 : game.extra[moveTo(m)];
  if (!game.make(m)) throw new Error('illegal move');
  const { captured, crawled, blast, kin, back } = game.history[game.history.length - 1];
  // In Raccoon Chess: what was taken started life as (a promoted piece goes back a pawn), and what was given back.
  const gone = kin && captured ? kin[3] | (captured & 8) : captured;
  log.push({ fuse, also: half && captured ? half | (captured & 8) : 0, gone, back: back && { sq: back.sq, piece: game.board[back.sq] }, san, piece, from: moveFrom(m), to: moveTo(m), flags: moveFlags(m), captured, duck: game.duck, lastDuck, crawled, eaten: crawled?.eaten || 0, blast });
  boards.push(game.pieces());
  ices.push(game.frozenSquares());
  ducks.push(game.duck);
  mimics.push(game.mimic);
  spuds.push(spudState());
  coons.push(game.raccoon);
  snailsAt.push(snailState());
}

const spudState = () => (game.potato >= 0 ? { sq: game.potato, left: game.fuse } : null);

const snailState = () => game.snails && [WHITE, BLACK].map((color) => ({ color, sq: game.snails[color], count: game.crawlsIn(color), after: game.kings[color] }));

function rebuild() {
  game = new Game(match.start, match.ice, match.variant || '');
  log = [];
  quack = 0;
  boards = [game.pieces()];
  ices = [game.frozenSquares()];
  ducks = [game.duck];
  mimics = [game.mimic];
  spuds = [spudState()];
  coons = [game.raccoon];
  snailsAt = [snailState()];
  for (const text of match.moves) record(game.findUci(text));
  if (match.story) match.bot = storyOpponent();
}

// In a story game, who is across the board can change as it goes on.
const storyOpponent = () => opponent(match.story.id, match.story.bot, log, playerColor());

function forget() {
  premoves = [];
  pending = 0;
  quack = 0;
  hint = null;
  browsing = null;
  evaluation = null;
  sure = null;
  warned = [false, false];
}

// A game against a stranger cannot just be walked away from: it has to be finished or resigned.
function stillPlaying() {
  if (!(online() && randomGame() && active())) return false;
  showScreen('game');
  notice('Finish or resign this game first.');
  return true;
}

function newMatch({ mode, bot, side, tc, help, level, random, story: tale, variant, gauntlet }) {
  if (stillPlaying()) return;
  stopBot();
  disconnect(true);
  resetBrain();
  forget();
  const chosen = mode === 'pass' ? 'w' : side === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : side;
  match = {
    id: Date.now(), mode, bot: BOTS[bot] ? bot : settings.bot, side: chosen, asked: side, tc: TIMES[tc] ? tc : 'none', help,
    moves: [], over: null, offer: null, flipped: chosen === 'b', said: '', chat: [],
    clock: TIMES[tc] ? { left: [TIMES[tc][0] * 60000, TIMES[tc][0] * 60000], spent: 0 } : null,
  };
  if (variant) match.variant = variant;
  if (gauntlet !== undefined) match.gauntlet = gauntlet;
  // A chapter of the story: a bot game with its own opponent, and sometimes its own starting position.
  if (tale) Object.assign(match, { story: { id: tale.id, bot: tale.bot }, start: tale.fen, ice: chapterOf(tale.id).ice });
  if (mode === 'online') match.online = { role: 'host', code: random?.code || newCode(), token: newToken(), friend: null, game: 1 };
  if (random) Object.assign(match.online, { random: true, rated: random.rated, friendName: cleanName(random.them.name), friendElo: random.them.elo });
  if (mode === 'bot') match.said = BOTS[match.bot].lines.start;
  if (match.bot === 'engine') match.level = goodLevel(level) ? level : settings.level;
  if (mode === 'bot' && BOTS[match.bot].reveal) match.revealAt = performance.now();
  rebuild();
  turnStarted = performance.now();
  paused = false;
  play('chime');
  showScreen('game');
  if (match.revealAt) runReveal();
}

function playMove(m, animate, fromFriend = false) {
  const mover = game.turn;
  if (match.clock) {
    if (match.moves.length) match.clock.left[mover] = Math.max(0, match.clock.left[mover] - elapsed()) + TIMES[match.tc][1] * 1000;
    match.clock.spent = 0;
    turnStarted = performance.now();
  }
  if (online() && !fromFriend) {
    link?.send({ t: 'move', game: match.online.game, n: match.moves.length, move: uci(m), left: match.clock?.left });
  }
  record(m);
  match.moves.push(uci(m));
  if (match.offer !== null && mover !== match.offer) match.offer = null; // moving on turns a draw offer down
  hint = null;
  browsing = null;
  pending = 0;
  evaluation = match.help === 'assisted' ? evaluation : null;

  const entry = log[log.length - 1];
  const status = game.status() || (match.story ? ruling(match.story.id, game.board, mover, playerColor()) : null);
  if (status) finish(status);
  if (match.mode === 'bot') chatter(mover, entry, status);
  // Carrying on without answering drops whatever you were being asked.
  if (match.story && mover === playerColor()) story.hush();
  if (match.story && !status) {
    const next = storyOpponent();
    if (next !== match.bot) {
      const { who, switches } = chapterOf(match.story.id);
      match.said = switches.line;
      // Somebody else may be the one to say what changed it.
      const [speaker, words] = switches.cut || [who, switches.line];
      story.cutIn(speaker, words, switches.shout);
    } else story.react(match.story.id, { entry, mover, player: playerColor(), check: game.inCheck(), plies: log.length }, match.heard ??= []);
    match.bot = next;
    // Partway through, with your move to make, they have something to ask you.
    const { ask, wave, who } = chapterOf(match.story.id);
    // The wave machine: every so many moves, both clocks lose a bit.
    if (wave && match.clock && Math.floor(log.length / wave.every) > (match.waves || 0)) {
      match.waves = Math.floor(log.length / wave.every);
      match.clock.left = washed(match.clock.left, wave.ms);
      story.cutIn(who, wave.words, 'Wave!');
    }
    if (ask && !match.questioned && screen === 'game' && mover !== playerColor() && log.length >= ask.at) {
      match.questioned = true;
      story.ask(ask, answerStory);
    }
  }

  if (entry.blast) play('boom');
  else if (status) play('chime');
  else if (game.inCheck()) play('check');
  else if (movePromo(m) || entry.back || entry.fuse) play('promote');
  else if (entry.flags & CASTLE) play('chime');
  else play(entry.captured || entry.eaten ? 'capture' : 'move');

  if (animate) slideNext = slidesFor(entry);
  if (screen === 'game') {
    render();
    if (status) setTimeout(showResult, 600);
    else {
      consider();
      askBot();
      if (premoves.length && myTurn()) setTimeout(runPremove, 90);
    }
  }
}

// What you say can change who you are playing against, and how long you have.
function answerStory(answer) {
  if (!match?.story || match.over) return;
  if (answer.bot) {
    match.story.bot = answer.bot;
    match.bot = storyOpponent();
  }
  if (answer.time && match.clock) match.clock.left[playerColor()] += answer.time;
  match.said = answer.reply;
  if (screen === 'game') render();
}

function slidesFor(entry) {
  const slides = [[entry.from, entry.to]];
  if (entry.flags & CASTLE) slides.push(entry.to > entry.from ? [entry.from + 3, entry.from + 1] : [entry.from - 4, entry.from - 1]);
  if (entry.lastDuck >= 0) slides.push([entry.lastDuck, entry.duck]);
  return slides;
}

// The bot of this game. The engine's rating is whatever was picked when the game began.
function botOf() {
  const bot = BOTS[match.bot];
  if (match.bot === 'engine') return { ...bot, elo: match.level };
  return bot.reveal ? { ...bot, ...bot.reveal } : bot;
}

/* The fish that turns out to be Stockfish. For the first moments of a game against him his name bar plays it
   out: "Fish" moves over, "Stock" drops in from above, and his rating counts up all the while. */
const REVEAL = 2800; // ms, the whole thing
const LANDED = 1775; // when "Stock" touches down (see sky-drop in styles.css)
const revealAge = () => (match?.revealAt ? performance.now() - match.revealAt : Infinity);

function revealElo(age) {
  const t = Math.max(0, Math.min(1, (age - 500) / (REVEAL - 500)));
  const eased = t * t * (3 - 2 * t);
  const bot = BOTS[match.bot];
  return Math.round(bot.elo + (bot.reveal.elo - bot.elo) * eased);
}

// His tile changes along with his name.
const faceOf = () => AVATARS[BOTS[match.bot].reveal ? 'stockfish' : BOTS[match.bot].face || match.bot];
// The tile's frame, told how far along the reveal is while it is still going on.
const frameAttributes = (age) => (age === undefined ? 'class="avatar"' : `class="avatar reveal" style="--age: ${Math.round(age)}ms"`);

function runReveal() {
  const id = match.id;
  const timer = setInterval(() => {
    if (match?.id !== id) return clearInterval(timer);
    const age = revealAge();
    if (age >= REVEAL) {
      clearInterval(timer);
      if (screen === 'game') render();
      return;
    }
    for (const word of document.querySelectorAll('.avatar.reveal .t-fish')) word.textContent = age < LANDED ? 'Fish' : 'fish';
    for (const bar of document.querySelectorAll('.name.reveal')) {
      bar.querySelector('.elo').textContent = `(${revealElo(age)})`;
      bar.querySelector('.fish').textContent = age < LANDED ? 'Fish' : 'fish';
    }
  }, 30);
}

// What a bot says on losing. One that calls en passant illegal will not accept a game where you used it.
function defeat(bot) {
  const passed = log.some((entry, i) => i % 2 === playerColor() && entry.flags & EP);
  return (passed && bot.lines.disputed) || bot.lines.lose;
}

// What a bot says about the move just played.
function chatter(mover, entry, status) {
  const bot = botOf();
  const botColor = playerColor() ^ 1;
  let line = '';
  const before = log[log.length - 2];
  if (status) {
    if (status.winner !== null) line = status.winner === botColor ? bot.lines.win : defeat(bot);
  } else if (mover === botColor) {
    // Taking straight back keeps what was just said about the piece the bot lost.
    if (game.inCheck()) line = bot.lines.check;
    else if (entry.captured && !(before && before.captured && before.to === entry.to)) line = bot.lines.capture;
  } else if (entry.captured) {
    line = (entry.flags & EP && bot.lines.passant) || bot.lines.lost;
    // Somebody who gets more flustered with every piece has a line for each.
    const lost = log.filter((each, i) => i % 2 === playerColor() && each.captured).length;
    if (bot.flustered) line = bot.flustered[Math.min(lost, bot.flustered.length) - 1];
  }
  if (entry.captured) line = line.replace('{piece}', bot.names[(entry.captured & 7) - 1] ?? 'jester');
  line = line.replace('{king}', bot.names[KING - 1]);
  if (line) match.said = line;
}

function finish(result) {
  match.over = result;
  match.offer = null;
  premoves = [];
  pending = 0;
  hint = null;
  awaySince = 0;
  countResult();
  if (match.mode === 'bot') {
    const bot = BOTS[match.bot];
    if (result.winner === playerColor()) {
      match.said = defeat(bot);
    } else if (result.winner !== null) match.said = bot.lines.win;
  }
  if (match.story) story.hush();
  if (match.story && result.type !== 'aborted') {
    match.fresh = story.finished(match.story.id, { board: game.board, log, player: playerColor(), over: result, undid: !!match.undid, left: match.clock?.left[playerColor()] });
    applyBoard(); // finishing the story unlocks a board
  }
}

function countResult() {
  // A story game counts for the story only, not for your record.
  // Variants are not chess: they are left out of your record.
  if (!match.over || match.over.type === 'aborted' || match.mode === 'pass' || match.story || match.variant) return;
  if (match.gauntlet !== undefined) countGauntlet();
  const { winner } = match.over;
  if (online() && randomGame()) {
    // The same game can be heard about twice; it only counts once.
    if (match.online.counted === match.online.game) return;
    match.online.counted = match.online.game;
  }
  const key = winner === null ? 'd' : winner === playerColor() ? 'w' : 'l';
  profile[match.mode][key]++;
  if (online() && randomGame() && match.online.rated) {
    const before = profile.rating.now;
    profile.rating = rate(profile.rating, match.online.friendElo || START_ELO, { w: 1, d: 0.5, l: 0 }[key]);
    match.online.change = profile.rating.now - before;
  }
  if (match.mode === 'bot') (profile.versus[match.bot] ??= tallyOf())[key]++;
  profile.streak.now = key === 'w' ? profile.streak.now + 1 : 0;
  profile.streak.best = Math.max(profile.streak.best, profile.streak.now);
  store('pawns-profile', profile);
  accounts?.changed();
}

function renderRecord() {
  $('#record').innerHTML = [['Bots', profile.bot], ['Online', profile.online]].filter(([label]) => BOTS_ON || label !== 'Bots')
    .map(([label, t]) => `<tr><th scope="row">${label}</th><td>${t.w}</td><td>${t.l}</td><td>${t.d}</td></tr>`).join('');
}

// Ends the game for a reason other than a move on the board.
function endNow(result) {
  stopBot();
  finish(result);
  play('chime');
  if (screen === 'game') {
    browsing = null;
    render();
    showResult();
  }
}

function playerMove(from, to, dragged) {
  if (screen === 'game' && quack) return from === game.duck ? placeDuck(to, dragged) : render();
  if (screen === 'analysis') return lab.move(from, to, dragged);
  if (screen === 'lesson') return school.move(from, to, dragged);
  if (screen === 'puzzles') return puzzles.move(from, to, dragged);
  if (screen === 'quest') return story.move(from, to, dragged);
  if (mayPremove()) return addPremove(from, to);
  const options = game.legal().filter((m) => moveFrom(m) === from && moveTo(m) === to);
  if (!options.length) return render();
  if (movePromo(options[0])) {
    if (!settings.autoQueen) return askPromotion(options, to, (chosen) => commit(chosen, false));
    return commit(options.find((m) => movePromo(m) === QUEEN), !dragged);
  }
  // Tapping one of your own pieces might only mean picking that one up instead, so a tap asks first. A drag does not.
  if (!dragged && game.merges(options[0])) return askFuse(options[0], to);
  commit(options[0], !dragged);
}

function commit(m, animate) {
  if (match.variant === 'duck') {
    // Taking the king ends the game there and then; otherwise the duck has to be placed before the move counts.
    if ((game.board[moveTo(m)] & 7) === KING) return playMove(m, animate);
    quack = m;
    quackSlide = animate;
    return render();
  }
  if (settings.confirmMove && match.mode !== 'pass') {
    pending = m;
    render();
  } else playMove(m, animate);
}

function illegal(hadSelection, sq) {
  if (screen === 'analysis') return lab.press(sq);
  if (screen === 'lesson') return school.press(sq);
  if (screen === 'puzzles') return puzzles.press(sq);
  if (screen === 'quest') return story.press();
  if (screen !== 'game' || browsing !== null) return;
  if (quack) return placeDuck(sq);
  // Trying to move a piece that cannot help, or to a square that leaves the king in check, flashes the king.
  const tried = hadSelection || (game.board[sq] && game.board[sq] >> 3 === game.turn);
  // Say why, when it is the other side's jester that stops a move.
  if (match.variant === 'jester' && tried && myTurn()) {
    const own = game.board[sq] && game.board[sq] >> 3 === game.turn;
    const from = own ? sq : view.selected;
    if (from >= 0 && game.barred(from, own ? -1 : sq)) {
      const king = game.kings[game.turn];
      play('illegal');
      notice('Their jester would copy that and reach your king.');
      setTimeout(() => view.flash(king), 0);
      return;
    }
  }
  // And when it is the raccoon that will not budge.
  if (match.variant === 'raccoon' && sq === game.raccoon && hadSelection && myTurn() && !game.prize()) {
    notice('You have not lost a piece, so the raccoon stays put.');
    return;
  }
  if (premoves.length && !hadSelection) {
    cancelPremoves();
  } else if (tried && myTurn() && game.inCheck()) {
    const king = game.kings[game.turn];
    play('illegal');
    setTimeout(() => view.flash(king), 0);
  }
}

function placeDuck(sq, dragged) {
  if (!myTurn() || !game.duckSquares(quack).includes(sq)) return;
  const m = withDuck(quack, sq);
  quack = 0;
  if (!dragged && game.duck >= 0) slideNext = [[game.duck, sq]];
  playMove(m, false);
}

/* ---------- premoves ---------- */

// The board as it will look if every premove happens.
function premoveBoard() {
  const board = game.board.slice();
  const color = playerColor();
  for (const { from, to, promo } of premoves) {
    const piece = board[from];
    if (!piece || piece >> 3 !== color) break;
    board[from] = 0;
    board[to] = promo ? promo | (color << 3) : piece;
    if ((piece & 7) === KING && Math.abs(to - from) === 2) {
      const [a, b] = to > from ? [from + 3, from + 1] : [from - 4, from - 1];
      board[b] = board[a];
      board[a] = 0;
    }
  }
  return board;
}

// Anywhere a piece might be able to go once the opponent has moved.
function premoveTargets(board) {
  const color = playerColor();
  const targets = new Map();
  for (let sq = 0; sq < 120; sq++) {
    if (sq & 0x88) { sq += 7; continue; }
    const piece = board[sq];
    if (!piece || piece >> 3 !== color || game.frozen[sq]) continue;
    const type = piece & 7;
    const list = new Map();
    const add = (to) => { if (!(to & 0x88) && to >= 0) list.set(to, !!board[to]); };
    if (type === PAWN) {
      const forward = color === WHITE ? 16 : -16;
      add(sq + forward);
      add(sq + forward - 1);
      add(sq + forward + 1);
      if (sq >> 4 === (color === WHITE ? 1 : 6)) add(sq + forward * 2);
    } else if (type === KNIGHT || type === KING) {
      for (const d of type === KNIGHT ? KNIGHT_STEPS : KING_STEPS) add(sq + d);
      if (type === KING && sq === (color === WHITE ? 4 : 116)) { add(sq + 2); add(sq - 2); }
    } else {
      const steps = type === BISHOP ? DIAGONALS : type === ROOK ? STRAIGHTS : KING_STEPS;
      for (const d of steps) for (let to = sq + d; !(to & 0x88); to += d) add(to);
    }
    if (list.size) targets.set(sq, list);
  }
  return targets;
}

function addPremove(from, to) {
  const board = premoveBoard();
  const lastRank = playerColor() === WHITE ? 7 : 0;
  premoves.push({ from, to, promo: (board[from] & 7) === PAWN && to >> 4 === lastRank ? QUEEN : 0 });
  play('premove');
  render();
}

function cancelPremoves() {
  if (!premoves.length) return false;
  premoves = [];
  render();
  return true;
}

function runPremove() {
  if (!premoves.length || !myTurn() || screen !== 'game') return;
  const next = premoves.shift();
  const m = game.legal().find((o) => moveFrom(o) === next.from && moveTo(o) === next.to && movePromo(o) === next.promo);
  if (m) playMove(m, true);
  else {
    premoves = [];
    render();
  }
}

/* ---------- clocks ---------- */

let turnStarted = 0;
let paused = false;
let warned = [false, false];
let awaySince = 0;

const elapsed = () => (paused ? match.clock.spent || 0 : performance.now() - turnStarted);
const ticking = () => active() && match.clock && match.moves.length > 0;

function timeLeft(color) {
  const left = match.clock.left[color];
  return ticking() && game.turn === color ? Math.max(0, left - elapsed()) : left;
}

function clockText(ms) {
  const tenths = Math.ceil(ms / 100);
  if (tenths < 200) return `0:${String(Math.floor(tenths / 10)).padStart(2, '0')}.${tenths % 10}`;
  const s = Math.ceil(ms / 1000);
  const rest = `${String(Math.floor(s / 60) % 60).padStart(s >= 3600 ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`;
  return s >= 3600 ? `${Math.floor(s / 3600)}:${rest}` : rest;
}

function updateClocks() {
  if (!match?.clock) return;
  const low = Math.max(10000, Math.min(20000, TIMES[match.tc][0] * 6000));
  for (const el of document.querySelectorAll('.clock[data-color]')) {
    const color = Number(el.dataset.color);
    const ms = timeLeft(color);
    el.textContent = clockText(ms);
    el.classList.toggle('turn', active() && game.turn === color);
    el.classList.toggle('low', ms < low);
  }
}

function tick() {
  if (!match || !active()) return;
  if (match.clock && ticking()) {
    const color = game.turn;
    const ms = timeLeft(color);
    const mine = match.mode === 'pass' || color === playerColor();
    if (mine && !warned[color] && ms < 10000 && TIMES[match.tc][0] * 60000 > 15000) {
      warned[color] = true;
      play('lowtime');
    }
    // Online, the host's clock is the one that counts.
    if (ms <= 0 && (!online() || match.online.role === 'host')) {
      const result = match.variant || game.canMate(color ^ 1) ? { type: 'timeout', winner: color ^ 1 } : { type: 'timeoutDraw', winner: null };
      match.clock.left[color] = 0;
      if (online()) link?.send({ t: 'over', game: match.online.game, over: result, left: match.clock.left });
      endNow(result);
    }
  }
  if (screen === 'game') {
    updateClocks();
    $('#btn-claim').hidden = !(online() && awaySince && performance.now() - awaySince > AWAY_LIMIT && match.moves.length > 1 && active());
  }
}
setInterval(tick, 100);

// In a story game, somebody notices when you have been thinking for a while.
const SLOW = 40000; // ms
setInterval(() => {
  if (!match?.story || screen !== 'game' || !myTurn() || browsing !== null || document.hidden || document.querySelector('dialog[open]')) return;
  if (match.waitedAt !== match.moves.length) Object.assign(match, { waitedAt: match.moves.length, waitedFrom: performance.now() });
  else if (performance.now() - match.waitedFrom > SLOW) story.remark(match.story.id, 'slow', match.heard ??= []);
}, 1000);

/* ---------- the bot ---------- */

let worker = null;
let request = 0;
let thinking = false;

function askBot() {
  if (!botsTurn() || thinking || screen !== 'game') return;
  thinking = true;
  const id = ++request;
  const started = performance.now();
  if (!worker) worker = new Worker(new URL('./worker.js?v=133', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    if (data.id !== id) return;
    const rush = match.clock ? Math.max(0, timeLeft(game.turn) / 60) : Infinity;
    setTimeout(() => {
      if (id !== request) return;
      thinking = false;
      playMove(game.findUci(data.move), true);
    }, Math.max(0, Math.min(BOTS[match.bot].pause, rush) - (performance.now() - started), REVEAL - revealAge()));
  };
  const budget = match.clock ? Math.max(80, timeLeft(game.turn) / 30 + TIMES[match.tc][1] * 700) : 0;
  worker.postMessage({ type: 'move', id, moves: match.moves, fen: match.start, ice: match.ice, variant: match.variant, bot: match.bot, level: match.level, budget });
}

function stopBot() {
  request++;
  if (thinking && worker) {
    worker.terminate();
    worker = null;
  }
  thinking = false;
}

/* ---------- the second engine: hints, evaluation, draw offers and review ---------- */

let brain = null;
let brainId = 0;
const answers = new Map();

function consult(message, reply) {
  if (!brain) {
    brain = new Worker(new URL('./worker.js?v=133', import.meta.url), { type: 'module' });
    brain.onmessage = ({ data }) => {
      answers.get(data.id)?.(data);
      if (data.ply === undefined) answers.delete(data.id);
    };
  }
  const id = ++brainId;
  answers.set(id, reply);
  brain.postMessage({ ...message, id });
}

let reviewers = [];
function resetBrain() {
  for (const each of reviewers) each.terminate();
  reviewers = [];
  brain?.terminate();
  brain = null;
  answers.clear();
}

// Keep the evaluation bar up to date in Assisted games.
function consider() {
  if (!active() || match.mode !== 'bot' || match.help !== 'assisted') return;
  const n = match.moves.length;
  consult({ type: 'analyse', moves: match.moves, fen: match.start, ice: match.ice, time: 500 }, ({ score }) => {
    if (!match || match.moves.length !== n || screen !== 'game') return;
    evaluation = score;
    renderEval(evaluation);
  });
}

function askHint(button) {
  if (!myTurn()) return;
  browsing = null;
  if (hint) {
    hint.shown = true;
    return render();
  }
  // In the story, hints are Priya's, and there are only so many.
  if (match.story && !story.hints(match.story.id)) return;
  button.disabled = true;
  const n = match.moves.length;
  consult({ type: 'analyse', moves: match.moves, fen: match.start, ice: match.ice, time: 900 }, ({ best }) => {
    if (match.moves.length !== n || !best || screen !== 'game') return;
    if (match.story && !story.spendHint(match.story.id)) return;
    hint = { from: sqFrom(best), to: sqFrom(best.slice(2)), shown: false };
    render();
  });
}

function renderEval(score, flipped = match?.flipped) {
  const bar = $('#evalbar');
  const show = score !== null && ((screen === 'game' && match.help === 'assisted' && match.mode === 'bot') || screen === 'review' || screen === 'analysis');
  bar.hidden = !show;
  $('.stage').classList.toggle('with-eval', show);
  if (!show) return;
  const mate = Math.abs(score) > 90000;
  const share = mate ? (score > 0 ? 1 : 0) : winChance(score);
  bar.classList.toggle('flipped', !!flipped);
  bar.classList.toggle('losing', score < 0);
  $('#eval-white').style.height = `${share * 100}%`;
  $('#eval-score').textContent = mate ? 'M' : Math.abs(score / 100).toFixed(1);
}

/* ---------- online ---------- */

let link = null; // the line to the other player
let net = 'off'; // what that line is doing
let joining = null; // the room being joined, until the host has sent the game
let rematch = { mine: false, theirs: false };

function disconnect(goodbye = false) {
  link?.close(goodbye);
  link = null;
  joining = null;
  net = 'off';
  awaySince = 0;
  rematch = { mine: false, theirs: false };
}

function setNet(value) {
  if (value === net) return;
  net = value;
  if (net === 'connected' || net === 'offline' || !active()) awaySince = 0;
  else if (!awaySince && ['lost', 'left', 'notfound'].includes(net)) awaySince = performance.now();
  if (net !== 'connected') premoves = [];
  if (online() && screen === 'game') render();
  if (dialogs.over.open) updateResult();
}

// Open the line for the online game in `match`, if it is not already open.
function connect() {
  if (link || !online()) return;
  const room = match.online;
  link = openLink({
    role: room.role,
    code: room.code,
    token: room.token,
    friend: room.friend,
    onStatus: setNet,
    onGuest: (token) => {
      match.online.friend = token;
      sendState();
    },
    onMessage: receive,
  });
}

/* ---------- finding somebody to play ---------- */

const CONNECT_WAIT = 20000; // how long a found opponent has to actually arrive
let search = null; // { finder, since, note }

function stopSearch() {
  if (!search) return;
  search.finder?.cancel();
  clearInterval(search.ticker);
  clearTimeout(search.giveUp);
  search = null;
  if (joining?.random) disconnect();
  renderSearch();
}

function startSearch() {
  if (search || stillPlaying()) return;
  const tc = settings.quick;
  search = { since: performance.now(), note: '' };
  search.ticker = setInterval(renderSearch, 500);
  search.finder = findMatch({
    tc,
    me: () => ({ name: profile.name, elo: profile.rating.now, rated: settings.rated }),
    onFound: (found) => (found.role === 'host' ? hostRandom(found, tc) : joinRandom(found)),
    onProblem: () => {
      stopSearch();
      $('#match-note').textContent = 'Could not reach the online service. Check your internet and try again.';
    },
  });
  renderSearch();
}

// We were waiting and somebody came: set the board up and let them connect.
function hostRandom(found, tc) {
  stopSearch();
  newMatch({ mode: 'online', side: found.side, tc, help: 'challenge', random: found });
  const { id } = match;
  setTimeout(() => {
    if (match?.id !== id || match.online.friend || match.over) return;
    // They never arrived: forget the game and look again.
    disconnect();
    match = null;
    showScreen('online');
    startSearch();
  }, CONNECT_WAIT);
}

// We found somebody waiting: connect to the game they are setting up.
function joinRandom(found) {
  stopBot();
  disconnect(true);
  const room = {
    role: 'guest', code: found.code, token: newToken(), friend: null, game: 0,
    random: true, rated: found.rated, friendName: cleanName(found.them.name), friendElo: found.them.elo,
  };
  joining = room;
  search.note = 'Found an opponent. Connecting…';
  search.finder = null;
  search.giveUp = setTimeout(() => {
    if (joining !== room) return;
    stopSearch();
    startSearch();
  }, CONNECT_WAIT);
  link = openLink({
    role: 'guest',
    code: room.code,
    token: room.token,
    onStatus: (status) => { if (!joining) setNet(status); },
    onMessage: (message) => {
      if (!joining) return receive(message);
      if (message.t !== 'state') return undefined;
      const waiting = search;
      adopt(message, joining);
      if (!joining && waiting) {
        clearInterval(waiting.ticker);
        clearTimeout(waiting.giveUp);
      }
      return undefined;
    },
  });
  renderSearch();
}

function renderSearch() {
  const button = $('#btn-search');
  button.textContent = search ? 'Cancel' : 'Play';
  button.classList.toggle('primary', !search);
  $('#quick-times').disabled = !!search;
  $('#quick-elo').textContent = profile.rating.now;
  if (!search) {
    $('#match-note').textContent = '';
    return;
  }
  const seconds = Math.floor((performance.now() - search.since) / 1000);
  $('#match-note').textContent = search.note
    || `Searching for an opponent… ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}${seconds >= 20 ? ' Nobody else is looking for this timer yet.' : ''}`;
}

const liveClock = () => (match.clock ? [timeLeft(WHITE), timeLeft(BLACK)] : null);

const sendState = () => link?.send({
  t: 'state', variant: match.variant, game: match.online.game, moves: match.moves, over: match.over, hostSide: match.side,
  rematch: rematch.mine, tc: match.tc, left: liveClock(), offer: match.offer, name: profile.name, elo: profile.rating.now,
});

const goodClock = (left) => Array.isArray(left) && left.length === 2 && left.every((n) => Number.isFinite(n) && n >= 0);

const JOIN_PROBLEMS = {
  notfound: 'No game with that code. Check it, and make sure your friend still has the game open.',
  full: 'That game already has two players.',
  blocked: 'Could not connect. Some school or work networks block direct play.',
  offline: 'Could not reach the online service. Check your internet and try again.',
};

function join(code) {
  if (stillPlaying()) return;
  stopBot();
  disconnect(true);
  const room = { role: 'guest', code, token: newToken(), friend: null, game: 0 };
  // Coming back to a game we were already in keeps our seat.
  if (match?.online?.code === code && match.online.role === 'guest') room.token = match.online.token;
  joining = room;
  $('#join-note').textContent = 'Connecting…';
  link = openLink({
    role: 'guest',
    code,
    token: room.token,
    onStatus: (status) => {
      if (!joining) return setNet(status);
      if (!JOIN_PROBLEMS[status]) return;
      disconnect();
      $('#join-note').textContent = JOIN_PROBLEMS[status];
    },
    onMessage: (message) => {
      if (!joining) return receive(message);
      if (message.t === 'state') adopt(message, joining);
    },
  });
}

// The guest takes the host's word for where the game stands.
function adopt(message, room) {
  if (!Array.isArray(message.moves) || message.moves.length > 2000) return;
  const same = !joining && match?.online?.code === room.code && match.online.game === message.game;
  const wasOver = same && !!match.over;
  const side = message.hostSide === 'w' ? 'b' : 'w';
  const tc = TIMES[message.tc] ? message.tc : 'none';
  const before = match;
  match = {
    id: same ? before.id : Date.now(), mode: 'online', bot: before?.bot || settings.bot, side, asked: 'r', tc, help: 'challenge',
    variant: Object.hasOwn(VARIANTS, message.variant) ? message.variant : undefined,
    moves: message.moves.map(String), over: message.over || null, offer: message.offer ?? null,
    flipped: same ? before.flipped : side === 'b', said: '', chat: same ? before.chat : [],
    clock: TIMES[tc] && goodClock(message.left) ? { left: message.left.slice(), spent: 0 } : null,
    online: {
      ...room, game: message.game, friendName: cleanName(message.name),
      // Their rating as it was when this game began.
      friendElo: !same && goodElo(message.elo) ? message.elo : room.friendElo,
      change: same ? room.change : undefined,
    },
  };
  try {
    rebuild();
  } catch {
    match = before;
    if (match) rebuild();
    return;
  }
  const first = !!joining;
  joining = null;
  turnStarted = performance.now();
  paused = false;
  if (!same) {
    forget();
    resetBrain();
    rematch.mine = false;
    if (dialogs.over.open) dialogs.over.close();
    play('chime');
  }
  rematch.theirs = !!message.rematch;
  net = 'connected';
  awaySince = 0;
  if (first) link?.send({ t: 'name', name: profile.name });
  if (first && search) search = null;
  // A game we watched end, even while the line was down, goes on the record.
  if (same && !wasOver) countResult();
  // A new game (joining, or a rematch) brings both players to the board.
  if (first || !same) showScreen('game');
  else if (screen === 'game') render();
  if (match.over && !wasOver) showResult();
}

function receive(message) {
  if (!online()) return;
  // With a stranger, only the ready-made lines can be said.
  if (message.t === 'chat' && randomGame() && !QUICK.includes(message.text)) return;
  const host = match.online.role === 'host';
  const current = message.game === match.online.game;
  const them = playerColor() ^ 1;
  if (message.t === 'state' && !host) {
    adopt(message, match.online);
  } else if (message.t === 'name') {
    match.online.friendName = cleanName(message.name);
    if (screen === 'game') render();
  } else if (message.t === 'move') {
    const fits = current && !match.over && message.n === match.moves.length && game.turn === them;
    const m = fits && game.findUci(message.move);
    if (!m) {
      if (host) sendState();
      else link?.send({ t: 'sync' });
      return;
    }
    playMove(m, true, true);
    if (!match.clock) return;
    if (host) link?.send({ t: 'clock', game: match.online.game, n: match.moves.length, left: match.clock.left });
    else if (goodClock(message.left)) match.clock.left = message.left.slice();
  } else if (message.t === 'clock' && !host && current && message.n === match.moves.length) {
    if (match.clock && goodClock(message.left)) match.clock.left = message.left.slice();
  } else if (message.t === 'over' && !host && current && !match.over) {
    if (match.clock && goodClock(message.left)) match.clock.left = message.left.slice();
    if (message.over) endNow(message.over);
  } else if (message.t === 'resign' && current && !match.over) {
    endNow({ type: 'resign', winner: playerColor() });
  } else if (message.t === 'abort' && current && !match.over && match.moves.length < 2) {
    endNow({ type: 'aborted', winner: null });
  } else if (message.t === 'draw' && current && !match.over) {
    match.offer = them;
    play('premove');
    if (screen === 'game') render();
  } else if (message.t === 'drawyes' && current && !match.over && match.offer === playerColor()) {
    endNow({ type: 'agreement', winner: null });
  } else if (message.t === 'drawno' && current && !match.over) {
    match.offer = null;
    if (screen === 'game') render();
    notice(`${rival()} declined the draw.`);
  } else if (message.t === 'gift' && current && !match.over && match.clock) {
    match.clock.left[playerColor()] += 15000;
    if (host) link?.send({ t: 'clock', game: match.online.game, n: match.moves.length, left: match.clock.left });
    notice(`${rival()} gave you 15 seconds.`);
  } else if (message.t === 'chat' && typeof message.text === 'string') {
    addChat(friendName(), message.text.slice(0, 200));
    if (QUICK.includes(message.text)) react(them, message.text);
    play('premove');
  } else if (message.t === 'rematch' && current && match.over) {
    if (goodElo(message.elo)) match.online.nextElo = message.elo;
    rematch.theirs = true;
    maybeRematch();
  } else if (message.t === 'sync' && host) {
    sendState();
  } else if (message.t === 'bye') {
    if (randomGame()) {
      // Walking out of a game against a stranger loses it.
      if (active()) endNow(match.moves.length < 2 ? { type: 'aborted', winner: null } : { type: 'abandon', winner: playerColor() });
      link?.close();
      link = null;
      rematch.theirs = false;
    } else if (host) {
      // The host keeps the seat open for someone else; a guest has nothing left to connect to.
      match.online.friend = null;
      match.online.friendName = '';
      rematch.theirs = false;
    } else {
      link?.close();
      link = null;
    }
    setNet('left');
  }
}

// Once both have asked for another game, the host deals it, with colours swapped.
function maybeRematch() {
  if (!(rematch.mine && rematch.theirs && match.online.role === 'host')) {
    render();
    return updateResult();
  }
  match.side = match.side === 'w' ? 'b' : 'w';
  match.moves = [];
  match.over = null;
  match.offer = null;
  match.id = Date.now();
  match.flipped = match.side === 'b';
  match.online.game++;
  match.online.change = undefined;
  if (match.online.nextElo) match.online.friendElo = match.online.nextElo;
  if (match.clock) match.clock = { left: [TIMES[match.tc][0] * 60000, TIMES[match.tc][0] * 60000], spent: 0 };
  rematch = { mine: false, theirs: false };
  forget();
  resetBrain();
  rebuild();
  if (dialogs.over.open) dialogs.over.close();
  play('chime');
  sendState();
  showScreen('game');
}

const spaced = (code) => `${code.slice(0, 3)} ${code.slice(3)}`;

function renderNet() {
  const box = $('#net');
  box.hidden = !online() || net === 'connected' || net === 'off' || (!!match.over && net !== 'left');
  if (box.hidden) return;
  const host = match.online.role === 'host';
  $('#net-title').textContent = {
    connecting: 'Connecting…',
    waiting: randomGame() ? 'Connecting to your opponent…' : 'Waiting for your friend to join',
    lost: host ? `${rival()} lost connection. Waiting for them…` : 'Connection lost. Trying again…',
    notfound: `${rival()} is not online. Trying again…`,
    blocked: 'Could not connect. Some school or work networks block direct play.',
    offline: 'Cannot reach the online service. Trying again…',
    full: 'That game already has two players.',
    left: `${rival()} left the game.`,
  }[net];
  $('#net-invite').hidden = !host || randomGame() || !!match.over || match.moves.length > 0;
  $('#net-code').textContent = spaced(match.online.code);
}

// One of the ready-made lines pops up beside whoever said it, over the edge of the board.
const reacting = {};
function react(color, text) {
  if (screen !== 'game') return;
  const at = color === (match.flipped ? BLACK : WHITE) ? 'bottom' : 'top';
  const bubble = $(`#react-${at}`);
  const strip = $(`#player-${at}`);
  bubble.hidden = true; // so that saying it again pops again
  bubble.textContent = text;
  bubble.style.left = `${strip.offsetLeft + 50}px`;
  bubble.style.top = `${at === 'top' ? strip.offsetTop + 36 : strip.offsetTop - 26}px`;
  void bubble.offsetWidth;
  bubble.hidden = false;
  clearTimeout(reacting[at]);
  reacting[at] = setTimeout(() => { bubble.hidden = true; }, 3000);
}
const hushReactions = () => { for (const bubble of document.querySelectorAll('.react')) bubble.hidden = true; };

function addChat(who, text) {
  match.chat = [...(match.chat || []), { who, text }].slice(-40);
  renderChat();
}

function renderChat() {
  const box = $('#chat');
  box.hidden = screen !== 'game' || !online();
  if (box.hidden) return;
  $('#chat-form').hidden = randomGame(); // ready-made lines only with a stranger
  const list = $('#chat-log');
  list.textContent = '';
  for (const { who, text } of match.chat || []) {
    const row = document.createElement('li');
    const name = document.createElement('b');
    name.textContent = who;
    row.append(name, text);
    list.append(row);
  }
  list.scrollTop = list.scrollHeight;
}

function say(text) {
  if (!online() || net !== 'connected' || !text.trim()) return;
  link.send({ t: 'chat', text: text.trim().slice(0, 200) });
  addChat('You', text.trim().slice(0, 200));
  if (QUICK.includes(text)) react(playerColor(), text);
}

let noticeTimer = 0;
function notice(text) {
  const el = $('#notice');
  el.textContent = text;
  el.hidden = !text;
  clearTimeout(noticeTimer);
  if (text) noticeTimer = setTimeout(() => { el.hidden = true; }, 3500);
}

/* ---------- drawing the screen ---------- */

function legalTargets() {
  const targets = new Map();
  for (const m of game.legal()) {
    const from = moveFrom(m);
    if (!targets.has(from)) targets.set(from, new Map());
    targets.get(from).set(moveTo(m), game.merges(m) ? 'fuse' : !!game.board[moveTo(m)] || (moveFlags(m) & EP) !== 0 || moveTo(m) === game.raccoon);
  }
  return targets;
}

const shownPly = () => (screen === 'review' ? review.ply : browsing ?? log.length);

// Pass & Play: the board turns round to whoever is to move. It waits for the piece to land first,
// and the flip button still works until the next move.
function facePlayer() {
  if (match.mode !== 'pass' || match.over || match.faced === match.moves.length) return;
  const at = match, n = match.moves.length;
  const wait = n > (match.faced || 0) ? 450 : 0;
  match.faced = n;
  setTimeout(() => {
    if (match !== at || match.moves.length !== n || match.over) return;
    match.flipped = game.turn === BLACK;
    render();
  }, wait);
}

function render() {
  if (screen === 'review') return renderReview();
  if (screen !== 'game') return;
  closePromotion();
  facePlayer();
  const ply = shownPly();
  const live = ply === log.length;
  const last = log[ply - 1];
  const marks = {};
  const arrows = [];
  let board = live ? game.pieces() : boards[ply];
  let targets = new Map();
  let dots = settings.dots;

  if (live && quack) {
    game.make(withDuck(quack, -1));
    board = game.board.slice();
    game.undo();
    if (quackSlide) slideNext = slidesFor({ from: moveFrom(quack), to: moveTo(quack), flags: moveFlags(quack), lastDuck: -1 });
    quackSlide = false;
    // The duck is picked up like a piece; a click on any empty square does the same (see illegal).
    if (game.duck >= 0) {
      targets = new Map([[game.duck, new Map(game.duckSquares(quack).map((sq) => [sq, false]))]]);
      marks[game.duck] = 'duckwait';
      dots = false;
    }
  } else if (live && pending && match.variant === 'fuse') {
    game.make(pending);
    board = game.pieces();
    game.undo();
  } else if (live && pending) {
    board = game.board.slice();
    board[moveTo(pending)] = board[moveFrom(pending)];
    board[moveFrom(pending)] = 0;
  } else if (live && myTurn()) {
    targets = legalTargets();
  } else if (live && mayPremove()) {
    board = premoveBoard();
    targets = premoveTargets(board);
    dots = false;
    for (const p of premoves) marks[p.from] = marks[p.to] = 'premoved';
  }
  if (live && active() && hint) {
    marks[hint.from] = 'hint';
    if (hint.shown) arrows.push({ from: hint.from, to: hint.to, color: '#ffd23f' });
  }
  if (live && active() && match.mode === 'bot' && match.help === 'assisted') {
    for (const threat of game.threats(playerColor())) arrows.push({ ...threat, color: '#e0457a' });
  }

  // The hill is tinted.
  if (match.variant === 'hill') for (const sq of HILL) marks[sq] = marks[sq] ? `${marks[sq]} hill` : 'hill';
  // The potato rides on its holder. When it has nearly run out, the squares it would take are tinted.
  let potato = null;
  let boom = null;
  if (match.variant === 'potato') {
    potato = spuds[ply];
    if (potato && quack === 0 && pending && moveFrom(pending) === potato.sq) potato = { ...potato, sq: moveTo(pending) };
    if (potato && potato.left <= 2) {
      for (const d of [0, ...KING_STEPS]) {
        const sq = potato.sq + d;
        if (!(sq & 0x88)) marks[sq] = marks[sq] ? `${marks[sq]} blast` : 'blast';
      }
    }
    if (last?.blast && boomSeen === `${match.id}:${ply - 1}`) boom = last.blast;
    boomSeen = `${match.id}:${ply}`;
  }

  // The raccoon, and whatever it has just given back.
  let raccoon;
  let back = -1;
  if (match.variant === 'raccoon') {
    let sq = coons[ply];
    if (live && pending && moveTo(pending) === sq) sq = -1;
    const moved = coonSeen === `${match.id}:${ply - 1}`;
    coonSeen = `${match.id}:${ply}`;
    raccoon = { sq, fresh: moved && coons[ply - 1] !== sq };
    if (moved && last?.back) back = last.back.sq;
  }

  // A snail about to crawl shows where to, and a king it is about to reach is marked like a check.
  let snails;
  if (match.variant === 'snail') {
    const crawled = snailSeen === `${match.id}:${ply - 1}` && last?.crawled;
    snailSeen = `${match.id}:${ply}`;
    snails = snailsAt[ply].map((snail) => ({ ...snail, from: crawled && crawled.color === snail.color ? crawled.from : undefined }));
    if (live && active() && !quack && game.crawlsIn() === 1) {
      const from = game.snails[game.turn];
      arrows.push({ from, to: snailStep(from, game.kings[game.turn]), color: '#7ccf5b' });
      if (game.snailClose()) marks[game.kings[game.turn]] = 'check';
    }
  }

  view.show({
    snails,
    frozen: live ? game.frozenSquares() : ices[ply],
    potato,
    boom,
    raccoon,
    back,
    duck: live ? game.duck : ducks[ply],
    mimic: match.variant === 'jester' && !(live && match.over) ? { color: ply % 2, type: live ? game.mimic : mimics[ply] } : null,
    board, targets, marks, arrows, dots, flipped: match.flipped, key: `${match.id}:${ply}:${log.length}`,
    last: quack ? [moveFrom(quack), moveTo(quack)] : pending ? [moveFrom(pending), moveTo(pending)] : last ? [last.from, last.to] : [],
    slide: slideNext || [],
  });
  slideNext = null;

  renderPlayers();
  renderMoves($('#moves'), ply);
  renderButtons();
  renderNet();
  renderChat();
  renderEval(match.mode === 'bot' && match.help === 'assisted' ? evaluation ?? 0 : null);

  const bot = revealAge() < REVEAL ? BOTS[match.bot] : match.mode === 'bot' && botOf();
  // The opponent's name is on their strip too, so these two titles leave it out.
  const short = match.gauntlet !== undefined ? `Gauntlet ${match.gauntlet + 1} of ${GAUNTLET.length}` : match.variant && match.mode === 'bot' ? `${VARIANTS[match.variant].title} · ${bot.name}` : '';
  $('#game-title').textContent = short || `${match.variant ? `${VARIANTS[match.variant].tag} · ` : ''}${match.mode === 'bot' ? `vs ${bot.name}` : randomGame() ? (match.online.rated ? 'Rated' : 'Casual') : online() ? `Online ${spaced(match.online.code)}` : 'Pass & Play'}${match.clock ? ` · ${timeLabel(match.tc)}` : ''}`;
  const chat = $('#bot-chat');
  chat.hidden = match.mode !== 'bot';
  if (!chat.hidden) {
    chat.innerHTML = `<div ${frameAttributes(revealAge() < REVEAL ? revealAge() : undefined)}>${faceOf()}</div><div class="bubble"></div>`;
    for (const word of chat.querySelectorAll('.reveal .t-fish')) word.textContent = revealAge() < LANDED ? 'Fish' : 'fish';
    chat.lastChild.textContent = match.said;
  }
  $('#opening').textContent = match.start || match.variant ? '' : openingName(log.slice(0, ply).map((e) => e.san));
  $('#offer').hidden = !(active() && online() && match.offer === (playerColor() ^ 1));
  $('#confirm').hidden = !pending;
  $('#duckbar').hidden = !quack;
  const outcome = $('#outcome');
  outcome.hidden = !match.over;
  if (match.over) {
    $('#outcome-title').textContent = resultTitle();
    $('#outcome-sub').textContent = REASONS[match.over.type];
  }
  updateClocks();
}

function material(board, color) {
  let total = 0;
  for (let sq = 0; sq < 120; sq++) {
    const piece = board[sq];
    if (!(sq & 0x88) && piece && ((piece >> 3) & 1) === color) total += WORTH[piece & 7] + (piece >> 4 ? WORTH[piece >> 4] : 0);
  }
  return total;
}

function who(color) {
  if (match.mode === 'bot') {
    const bot = botOf();
    if (color === playerColor()) return { name: myName(), avatar: AVATARS.you };
    const reveal = screen === 'game' && revealAge() < REVEAL ? revealAge() : undefined;
    return { name: bot.name, elo: bot.elo, flag: bot.flag, avatar: faceOf(), reveal };
  }
  if (match.mode === 'pass') return { name: color === WHITE ? 'White' : 'Black', avatar: color === WHITE ? AVATARS.you : AVATARS.black };
  const mine = color === playerColor();
  const elo = randomGame() ? (mine ? profile.rating.now : match.online.friendElo) : 0;
  return mine ? { name: myName(), elo, avatar: AVATARS.you } : { name: friendName(), elo, avatar: AVATARS.friend };
}

function playerBar({ name, elo, flag, avatar, reveal }, extra = '', clock = '') {
  // Mid-reveal the bar is drawn again after every move, so the animation is told how far along it already is.
  const label = reveal === undefined ? `${escapeHtml(name)}${elo ? ` <span class="elo">(${elo})</span>` : ''}`
    : `<span class="stock-slot"><span class="stock">Stock</span></span><span class="fish">${reveal < LANDED ? 'Fish' : 'fish'}</span> <span class="elo">(${revealElo(reveal)})</span>`;
  return `${avatar ? `<div ${frameAttributes(reveal)}>${reveal < LANDED ? avatar.replace('>fish<', '>Fish<') : avatar}</div>` : ''}
    <div class="who">
      <div class="name${reveal === undefined ? '' : ' reveal'}"${reveal === undefined ? '' : ` style="--age: ${Math.round(reveal)}ms"`}>${label}${flag ? ` ${FLAGS[flag]}` : ''}</div>
      <div class="captured">${extra}</div>
    </div>${clock}`;
}

function renderPlayers() {
  const bottom = match.flipped ? BLACK : WHITE;
  const ply = shownPly();
  for (const [id, color] of [['#player-top', bottom ^ 1], ['#player-bottom', bottom]]) {
    // What this side is up: pieces it took, and pieces of the other side that a snail destroyed.
    const gone = [];
    for (const e of log.slice(0, ply)) {
      for (const [shown, was] of [[e.captured, e.gone ?? e.captured], [e.also], [e.eaten], ...(e.blast || []).map(([, piece]) => [piece])]) if (shown) gone.push({ shown, was: was ?? shown });
      const given = e.back ? gone.findLastIndex((each) => each.was === e.back.piece) : -1;
      if (given >= 0) gone.splice(given, 1);
    }
    const taken = gone.map((each) => each.shown).filter((piece) => piece >> 3 !== color);
    taken.sort((a, b) => WORTH[a & 7] - WORTH[b & 7] || (a & 7) - (b & 7));
    const icons = taken.map((p, i) => `<span class="taken${i && (taken[i - 1] & 7) === (p & 7) ? ' same' : ''}" title="${pieceName(p)}">${pieceSVG(p)}</span>`).join('');
    const lead = material(boards[ply], color) - material(boards[ply], color ^ 1);
    const clock = match.clock ? `<div class="clock ${color === WHITE ? 'white' : 'black'}" data-color="${color}"></div>` : '';
    $(id).innerHTML = playerBar(who(color), `${icons}${lead > 0 ? `<span class="lead">+${lead}</span>` : ''}`, clock);
    // "fish" slides over by exactly the width of "Stock".
    const stock = $(id).querySelector('.stock');
    if (stock) stock.parentElement.style.width = `${stock.offsetWidth}px`;
  }
}

const REASONS = {
  checkmate: 'by checkmate', stalemate: 'by stalemate', resign: 'by resignation', threefold: 'by repetition',
  fifty: 'by the 50-move rule', insufficient: 'by insufficient material', timeout: 'on time',
  timeoutDraw: 'time ran out, but there was nothing to mate with', agreement: 'by agreement', queen: 'he lost his queen', shortcut: 'with the H key',
  aborted: 'No result', abandon: 'the other player left', duckking: 'by taking the king', duckstuck: 'no move left, which wins in Duck Chess',
  hill: 'by reaching the hill', snail: 'the snail got the king',
  boom: 'the potato got the king', boomboth: 'both kings went up with the potato',
};

function resultTitle() {
  const { type, winner } = match.over;
  if (type === 'aborted') return 'Game Aborted';
  if (winner === null) return 'Draw';
  if (match.mode === 'pass') return `${winner === WHITE ? 'White' : 'Black'} Wins`;
  return winner === playerColor() ? 'You Won!' : 'You Lost';
}

const scoreText = () => (!match.over || match.over.type === 'aborted' ? '*' : match.over.winner === WHITE ? '1-0' : match.over.winner === BLACK ? '0-1' : '1/2-1/2');

function renderMoves(list, ply, verdicts) {
  const cell = (j) => {
    if (!log[j]) return '<span></span>';
    const v = verdicts?.[j];
    const badge = v && !['good', 'excellent', 'book'].includes(v.kind) ? `<span class="verdict" style="background:${KINDS[v.kind].color}">${KINDS[v.kind].sign}</span>` : '';
    return `<span><button type="button" data-ply="${j + 1}" class="${j + 1 === ply ? 'current' : ''}">${log[j].san}${badge}</button></span>`;
  };
  let html = '';
  for (let i = 0; i < log.length; i += 2) html += `<li><span class="num">${i / 2 + 1}.</span>${cell(i)}${cell(i + 1)}</li>`;
  if (match.over && match.over.type !== 'aborted') html += `<li class="result">${scoreText().replaceAll('1/2', '½')}</li>`;
  list.innerHTML = html || '<li class="empty">No moves yet</li>';
  const current = list.querySelector('.current');
  if (!current) list.scrollTop = ply ? list.scrollHeight : 0;
  else if (current.offsetTop - list.offsetTop < list.scrollTop || current.offsetTop - list.offsetTop > list.scrollTop + list.clientHeight - 30) {
    list.scrollTop = current.offsetTop - list.offsetTop - list.clientHeight / 2;
  }
}

/* ---------- the buttons under the moves ---------- */

let sure = null; // a button that has been pressed once and wants pressing again

const action = (act, icon, label, { disabled = false, wanted = false } = {}) => `
  <button type="button" data-act="${act}" class="${sure === act ? 'sure' : wanted ? 'wanted' : ''}"${disabled ? ' disabled' : ''}>
    <span class="ico">${ICONS[icon]}</span><span class="label">${sure === act ? 'Sure?' : label}</span>
  </button>`;

// How many moves a takeback removes: in a bot game, your move and the reply to it.
function undoCount() {
  if (match.over || online()) return 0;
  const moves = match.moves.length;
  if (match.mode !== 'bot') return Math.min(1, moves);
  const mine = playerColor(); // White's moves sit at even positions, Black's at odd ones.
  for (let i = moves - 1; i >= 0; i--) if (i % 2 === mine) return moves - i;
  return 0;
}

function renderButtons() {
  let html = '';
  if (match.over && match.story) {
    html = action('storyAgain', 'again', match.over.winner === playerColor() ? 'Play again' : 'Try again') + action('storyBack', 'story', 'Story');
  } else if (match.over) {
    html = action('rematch', 'again', againLabel(), { disabled: online() && (net !== 'connected' || rematch.mine), wanted: rematch.theirs })
      + action('newGame', 'plus', 'New game')
    if (!match.variant) {
      html += action('review', 'review', 'Review', { disabled: log.length < 2 })
        + action('analyse', 'analysis', 'Analyse', { disabled: !log.length })
        + action('pgn', 'copy', 'Copy PGN', { disabled: !log.length });
    }
  } else {
    const away = online() && net !== 'connected';
    const early = match.moves.length < 2;
    html = early ? action('abort', 'abort', 'Abort', { disabled: away && !randomGame() }) : action('resign', 'resign', 'Resign', { disabled: away });
    if (!match.story && !(match.mode === 'bot' && match.variant)) html += action('draw', 'draw', online() && match.offer === playerColor() ? 'Offered' : 'Draw', { disabled: early || away || (online() && match.offer !== null) || match.moves.length < (match.asked_at || 0) });
    if (helps()) html += action('takeback', 'undo', 'Takeback', { disabled: !undoCount() });
    const left = match.story ? story.hints(match.story.id) : null;
    if (match.mode === 'bot' && match.help !== 'challenge' && !match.variant) html += action('hint', 'hint', match.story ? `Hint (${left})` : 'Hint', { disabled: !myTurn() || !!hint?.shown || (!hint && left === 0) });
    if (online() && match.clock) html += action('gift', 'time', '+15 sec', { disabled: away });
  }
  $('#actions').innerHTML = html;
}

/* ---------- stepping through the game ---------- */

function goTo(ply) {
  if (screen === 'analysis') return lab.goTo(ply);
  const reviewing = screen === 'review';
  if (screen !== 'game' && !reviewing) return;
  const now = shownPly();
  const next = Math.max(0, Math.min(log.length, ply));
  if (next === now) return;
  if (next === now + 1) slideNext = slidesFor(log[next - 1]);
  else if (next === now - 1) slideNext = slidesFor(log[now - 1]).map(([a, b]) => [b, a]);
  if (reviewing) review.ply = next;
  else {
    browsing = next === log.length ? null : next;
    pending = 0;
  }
  if (next === now + 1) play(log[next - 1].captured || log[next - 1].eaten ? 'capture' : 'move');
  render();
}

/* ---------- promotion ---------- */

function closePromotion() {
  view.board.querySelector('.promo')?.remove();
}

function askPromotion(options, to, pick, on = game, cancelled = render) {
  closePromotion();
  const [col, row] = view.place(to);
  const color = on.turn;
  const overlay = document.createElement('div');
  overlay.className = 'promo';
  const picker = document.createElement('div');
  picker.className = 'promo-picker';
  picker.style.left = `${col * 12.5}%`;
  picker.style[row === 0 ? 'top' : 'bottom'] = '0';
  const order = [QUEEN, KNIGHT, ROOK, BISHOP];
  if (row !== 0) order.reverse();
  for (const type of order) {
    const button = document.createElement('button');
    button.type = 'button';
    button.title = pieceName(type | (color << 3)).split(' ')[1];
    button.setAttribute('aria-label', button.title);
    button.innerHTML = pieceSVG(type | (color << 3));
    button.addEventListener('click', () => {
      closePromotion();
      pick(options.find((m) => movePromo(m) === type));
    });
    picker.append(button);
  }
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'cancel';
  cancel.textContent = '×';
  cancel.setAttribute('aria-label', 'Cancel');
  cancel.addEventListener('click', () => cancelled());
  if (row === 0) picker.append(cancel);
  else picker.prepend(cancel);
  overlay.append(picker);
  overlay.addEventListener('pointerdown', (event) => {
    event.stopPropagation();
    if (event.target === overlay) cancelled();
  });
  view.board.append(overlay);

  // Show the pawn waiting on the last rank while the player chooses.
  const from = moveFrom(options[0]);
  const pawn = view.sprites.get(from);
  if (pawn && (on.board[from] & 7) === PAWN) {
    view.sprites.get(to)?.classList.add('hidden');
    view.moveSprite(pawn, to);
  }
}

// Before two pieces are joined: what they will make, with a way out that picks up the other piece instead.
function askFuse(m, to) {
  closePromotion();
  const [col, row] = view.place(to);
  game.make(m);
  const made = game.pieces()[to];
  game.undo();
  const overlay = document.createElement('div');
  overlay.className = 'promo';
  const picker = document.createElement('div');
  picker.className = 'promo-picker fuse-picker';
  picker.style.left = `${col * 12.5}%`;
  if (row < 6) picker.style.top = `${row * 12.5}%`;
  else picker.style.bottom = `${(7 - row) * 12.5}%`;
  const join = document.createElement('button');
  join.type = 'button';
  join.title = `Fuse into ${pieceName(made).replace(/^\w+ /, '')}`;
  join.setAttribute('aria-label', join.title);
  join.innerHTML = `${pieceSVG(made)}<b>Fuse</b>`;
  join.addEventListener('click', () => {
    closePromotion();
    commit(m, false);
  });
  const leave = () => {
    closePromotion();
    view.selected = view.targets.has(to) ? to : -1;
    view.mark();
  };
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'cancel';
  cancel.textContent = '×';
  cancel.setAttribute('aria-label', 'Cancel');
  cancel.addEventListener('click', leave);
  picker.append(join, cancel);
  overlay.append(picker);
  overlay.addEventListener('pointerdown', (event) => {
    event.stopPropagation();
    if (event.target === overlay) leave();
  });
  view.board.append(overlay);
}

/* ---------- popups ---------- */

const dialogs = { over: $('#dlg-over'), settings: $('#dlg-settings'), help: $('#dlg-help'), load: $('#dlg-load'), account: $('#dlg-account') };

function open(name) {
  for (const dialog of Object.values(dialogs)) if (dialog.open) dialog.close();
  dialogs[name].showModal();
}

for (const dialog of Object.values(dialogs)) {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || event.target.closest('[data-close]')) dialog.close();
  });
}

function showResult() {
  if (!match?.over || screen !== 'game') return;
  // A story game ends with talk instead.
  if (match.story) {
    const about = manner(match.story.id, { board: game.board, log, player: playerColor(), over: match.over });
    if (match.over.type !== 'aborted') story.after(match.story.id, match.over.winner === playerColor(), match.fresh, about);
    return;
  }
  $('#over-title').textContent = resultTitle();
  $('#over-text').textContent = REASONS[match.over.type];
  const rating = $('#over-elo');
  rating.hidden = !(online() && randomGame()) || match.over.type === 'aborted';
  const { change = 0 } = match.online || {};
  rating.textContent = match.online?.rated ? `Rating ${profile.rating.now} (${change >= 0 ? '+' : ''}${change})` : 'Casual game: ratings did not change';
  // both players, White on the left, with a ring round the winner
  const faces = [WHITE, BLACK].map((color) => {
    const { name, avatar } = who(color);
    return `<figure${match.over.winner === color ? ' class="winner"' : ''}><div class="avatar">${avatar}</div><figcaption>${escapeHtml(name)}</figcaption></figure>`;
  });
  $('#over-players').innerHTML = faces.join('<span>vs</span>');
  $('#over-review').hidden = !!match.variant || log.length < 2 || match.over.type === 'aborted';
  updateResult();
  if (!dialogs.over.open) open('over');
}

function updateResult() {
  if (!match?.over) return;
  const button = $('#btn-rematch');
  const waiting = online() && rematch.mine;
  const away = online() && net !== 'connected';
  button.disabled = waiting || away;
  button.textContent = away ? (net === 'left' ? (randomGame() ? 'Opponent left' : 'Friend left') : 'Not connected')
    : waiting ? 'Waiting…' : online() && rematch.theirs ? 'Accept rematch' : againLabel();
}

function applySettings() {
  applyBoard();
  document.body.classList.toggle('no-coords', !settings.coords);
  document.body.classList.toggle('no-last', !settings.lastMove);
  document.body.classList.toggle('no-animate', !settings.animate);
  setMuted(!settings.sound);
  for (const box of document.querySelectorAll('[data-setting]')) box.checked = !!settings[box.dataset.setting];
  delete settings.muted;
  store('pawns-settings', settings);
}

$('#toggles').innerHTML = TOGGLES.map(([title, list]) => `<section><h3>${title}</h3><div class="toggles">${list
  .map(([key, label]) => `<label class="toggle"><input type="checkbox" data-setting="${key}">${label}</label>`).join('')}</div></section>`).join('');
for (const box of [$('#toggles'), $('#quick-rated')]) box.addEventListener('change', (event) => {
  const key = event.target.dataset.setting;
  settings[key] = event.target.checked;
  if (key === 'premove') premoves = [];
  applySettings();
  render();
  if (key === 'sound') play('move');
});

/* ---------- the setup screens ---------- */

const still = new Game(); // the board behind the menus

function showStill() {
  view.show({ board: still.board, key: screen, flipped: false, dots: false });
  renderEval(null);
  const bot = screen !== 'bots' ? null : settings.bot === 'engine' ? { ...BOTS.engine, elo: settings.level } : BOTS[settings.bot];
  $('#player-top').innerHTML = playerBar(bot ? { name: bot.name, elo: bot.elo, flag: bot.flag, avatar: AVATARS[settings.bot] } : { name: 'Opponent', avatar: AVATARS.friend });
  $('#player-bottom').innerHTML = playerBar({ name: myName(), elo: profile.rating.now, avatar: AVATARS.you });
}

/* ---------- the gauntlet ---------- */

const GAUNTLET = ['poppy', 'rivet', 'theo', 'mikael', 'ollie', 'lucia', 'ank', 'ines', 'rex', 'astrid'];

// How far the current run has got, and the furthest any run has.
function gauntletRun() {
  const saved = load('pawns-gauntlet', null);
  const within = (n) => (Number.isInteger(n) && n >= 0 && n <= GAUNTLET.length ? n : 0);
  return { at: within(saved?.at), best: within(saved?.best) };
}

function countGauntlet() {
  const run = gauntletRun();
  const { winner } = match.over;
  if (winner === null) return; // a draw: the same bot again
  run.at = winner === playerColor() ? match.gauntlet + 1 : 0;
  run.best = Math.max(run.best, run.at);
  store('pawns-gauntlet', run);
}

function startGauntlet() {
  const run = gauntletRun();
  if (run.at >= GAUNTLET.length) {
    run.at = 0;
    store('pawns-gauntlet', run);
  }
  newMatch({ mode: 'bot', bot: GAUNTLET[run.at], side: run.at % 2 ? 'b' : 'w', tc: 'none', help: 'challenge', gauntlet: run.at });
}

// What the button for another game says.
function againLabel() {
  if (match?.gauntlet === undefined || match.over?.type === 'aborted') return 'Rematch';
  const { winner } = match.over || {};
  if (winner === null) return 'Play again';
  if (winner !== playerColor()) return 'Start again';
  return match.gauntlet + 1 >= GAUNTLET.length ? 'Run complete' : 'Next bot';
}

function renderGauntlet() {
  const { at, best } = gauntletRun();
  $('#gauntlet-list').innerHTML = GAUNTLET.map((id, i) => {
    const bot = BOTS[id];
    const state = i < at ? 'Beaten ✓' : i === at ? 'Next' : '';
    return `<li class="${i === at ? 'next' : i > at ? 'later' : ''}"><div class="avatar" aria-hidden="true">${AVATARS[id]}</div><b>${bot.name} <small>${bot.elo}</small></b><small>${state}</small></li>`;
  }).join('');
  const button = $('#gauntlet-play');
  button.textContent = at >= GAUNTLET.length ? 'Run it again' : at ? `Play ${BOTS[GAUNTLET[at]].name}` : 'Start';
  button.title = `Best run: ${best} of ${GAUNTLET.length}`;
}

/* ---------- boards ---------- */

let looking = ''; // the board on show on the Boards page, when it is not the one in use

// What boards are unlocked by.
let accountName = ''; // of the logged-in account, '' for a guest
// The ids of what has been finished, lessons and story alike. Read from the device until the lessons are set up.
let finishedIds = () => load('pawns-lessons', []);
const boardRecord = () => ({ versus: profile.versus, account: accountName, stories: STORIES.filter((each) => progress(finishedIds(), each).finished).map((each) => each.id) });

// Puts the squares and pieces of the board in use in place.
function applyBoard() {
  const id = boardInUse(settings.board, boardRecord());
  if (document.body.dataset.board === id) return;
  document.body.dataset.board = id;
  setPieces(id);
  // The setup palette is drawn once, so it is redrawn here; everything else is drawn as it is shown.
  for (const button of document.querySelectorAll('#lab-palette [data-piece]:not(.eraser)')) button.innerHTML = pieceSVG(Number(button.dataset.piece));
}

const boardSquare = (piece, dark, set) => `<i class="${dark ? 'dark' : 'light'}">${piece ? pieceSVG(piece, set) : ''}</i>`;

// A board with every piece on its starting square, drawn in that board's own colours and set.
function previewBoard(board) {
  let squares = '';
  for (let rank = 7; rank >= 0; rank--) {
    for (let file = 0; file < 8; file++) squares += boardSquare(still.board[rank * 16 + file], !((rank + file) % 2), board.id);
  }
  return `<div class="preview-board" data-board="${board.id}" role="img" aria-label="${board.name} with all its pieces">${squares}</div>`;
}

// The list of boards on one side, and the one picked from it shown large with what it takes to unlock it.
function renderBoards() {
  const record = boardRecord();
  const inUse = boardInUse(settings.board, record);
  const all = BOARDS.map((board) => ({ board, ...boardProgress(board, record) }));
  const shown = all.find((entry) => entry.board.id === (looking || inUse));
  const { board, open, given, total, beaten, list } = shown;
  const equipped = board.id === inUse;
  const bar = (entry) => `<span class="meter"><span style="width:${Math.round((entry.beaten / entry.total) * 100)}%"></span></span>`;

  $('#board-count').textContent = `${all.filter((entry) => entry.open).length} of ${all.length} unlocked`;
  $('#board-list').innerHTML = all.map((entry) => {
    const { id, name } = entry.board;
    const status = id === inUse ? '✓ In use' : entry.open ? 'Unlocked' : `🔒 ${entry.beaten} of ${entry.total}`;
    return `<li><button type="button" class="board-tile${id === board.id ? ' picked' : ''}" data-look="${id}" aria-pressed="${id === board.id}">
      <span class="board-chip" data-board="${id}">${boardSquare(KNIGHT, false, id)}${boardSquare(PAWN | 8, true, id)}${boardSquare(QUEEN, true, id)}${boardSquare(KING | 8, false, id)}</span>
      <span class="board-label"><b>${name}</b><small>${status}</small>${entry.open ? '' : bar(entry)}</span>
    </button></li>`;
  }).join('');

  const unlock = given ? '<h4>A gift for your account</h4>' : board.goal
    ? `<h4>${board.goal}<b>${beaten} of ${total}</b></h4>${bar(shown)}
      <ul class="board-goals">${list.map((line) => `<li class="${line.done ? 'done' : ''}"><i>${line.done ? '✓' : ''}</i><span>${line.name}</span><em>${line.note}</em></li>`).join('')}</ul>`
    : '<h4>Yours from the start</h4>';
  const pieces = [PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING].map((type, i) => {
    const dark = i % 2 === 0;
    const name = pieceName(type).split(' ')[1];
    return `<li>${boardSquare(dark ? type : type | 8, dark, board.id)}<span>${name[0].toUpperCase()}${name.slice(1)}</span></li>`;
  }).join('');
  $('#board-detail').dataset.board = board.id;
  $('#board-detail').innerHTML = `<div class="board-view">${previewBoard(board)}</div>
    <div class="board-info">
      <header><h3>${board.name}</h3><p>${board.about}</p></header>
      <button type="button" class="big${open && !equipped ? ' primary' : ''}" data-equip="${board.id}"${open && !equipped ? '' : ' disabled'}>${equipped ? '✓ Equipped' : open ? 'Equip' : '🔒 Locked'}</button>
      <section>${unlock}</section>
      <section><h4>Its pieces and marks</h4><ul class="board-pieces board-marks" data-board="${board.id}">${pieces}
        <li><i class="sq light dot"></i><span>Move</span></li>
        <li><i class="sq light ring">${pieceSVG(PAWN | 8, board.id)}</i><span>Take</span></li>
      </ul></section>
    </div>`;
}

$('#board-list').addEventListener('click', (event) => {
  const tile = event.target.closest('[data-look]');
  if (!tile) return;
  looking = tile.dataset.look;
  renderBoards();
  $(`#board-list [data-look="${looking}"]`).focus();
});

$('#board-detail').addEventListener('click', (event) => {
  const button = event.target.closest('[data-equip]');
  if (!button) return;
  settings.board = button.dataset.equip;
  applySettings();
  renderBoards();
  showStill();
});

function renderBots() {
  $('#bot-groups').innerHTML = GROUPS.map(([group, title]) => {
    const list = Object.entries(BOTS).filter(([, b]) => b.group === group).sort((a, b) => a[1].elo - b[1].elo);
    return `<section class="bot-group">
      <header><h3>${title}</h3><span>${list.length} ${list.length === 1 ? 'bot' : 'bots'}</span></header>
      <div class="bot-grid">${list.map(([id, bot]) => `
        <button type="button" class="bot-tile${id === settings.bot ? ' picked' : ''}" data-bot="${id}" aria-pressed="${id === settings.bot}" title="${id === 'engine' ? bot.name : `${bot.name} ${bot.elo}`}">
          <span class="avatar">${AVATARS[id]}</span>
        </button>`).join('')}
      </div>
    </section>`;
  }).join('');
  const bot = BOTS[settings.bot];
  $('#bot-stage').innerHTML = `<div class="speech"><div class="avatar">${AVATARS[settings.bot]}</div>
    <div class="hero-text"><div class="bubble">${bot.lines.start}</div>
    <p class="bot-name"><b>${bot.name}</b> ${settings.bot === 'engine'
      ? `<input type="range" id="level" min="${LEVELS.min}" max="${LEVELS.max}" step="${LEVELS.step}" value="${settings.level}" aria-label="Engine strength"> <span class="elo" id="level-value">${settings.level}</span>`
      : `<span class="elo">${bot.elo}</span>`} ${FLAGS[bot.flag]}</p>
    <p class="bot-blurb">${bot.blurb}</p></div></div>`;
}

$('#view-bots').addEventListener('click', (event) => {
  const tile = event.target.closest('[data-bot]');
  if (!tile) return;
  settings.bot = tile.dataset.bot;
  store('pawns-settings', settings);
  renderBots();
  showStill();
  $(`[data-bot="${settings.bot}"]`).focus();
});

// The engine's strength. Only the number and the name bar change while dragging, so the slider stays put.
$('#view-bots').addEventListener('input', (event) => {
  if (event.target.id !== 'level') return;
  settings.level = Number(event.target.value);
  $('#level-value').textContent = settings.level;
  store('pawns-settings', settings);
  showStill();
});

for (const select of document.querySelectorAll('select.times')) {
  select.innerHTML = `<option value="none">No timer</option>${TIME_GROUPS.map(([label, list]) => `<optgroup label="${label}">${list.map((tc) => `<option value="${tc}">${timeLabel(tc)}</option>`).join('')}</optgroup>`).join('')}`;
}

const botForm = $('#bot-form');
botForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const { help, side, tc } = botForm.elements;
  Object.assign(settings, { help: help.value, side: side.value, tc: tc.value });
  store('pawns-settings', settings);
  newMatch({ mode: 'bot', bot: settings.bot, side: side.value, tc: tc.value, help: help.value });
});
$('#online-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const { side, tc } = event.target.elements;
  newMatch({ mode: 'online', side: side.value, tc: tc.value, help: 'challenge' });
});
let variantPick = 'duck'; // the variant on show
let variantBot = settings.bot; // and the bot picked to play it
const VARIANT_ART = { duck: duckSVG, hill: hillSVG, snail: () => snailSVG(WHITE), fuse: () => pieceSVG(BISHOP | (KNIGHT << 4)), jester: () => pieceSVG(JESTER), potato: potatoSVG, raccoon: raccoonSVG };

function showVariant() {
  const art = (id, size = '') => `<span class="variant-art${size}">${VARIANT_ART[id]()}</span>`;
  $('#variant-list').innerHTML = Object.entries(VARIANTS).map(([id, each]) => `<li><button type="button" class="board-tile${id === variantPick ? ' picked' : ''}" data-variant="${id}" aria-pressed="${id === variantPick}">${art(id)}<span class="board-label"><b>${each.name}</b><small>${each.card}</small></span></button></li>`).join('');
  const { name, about, rules } = VARIANTS[variantPick];
  $('#variant-head').innerHTML = `${art(variantPick, ' big')}<div><h3>${name}</h3><p>${about}</p></div>`;
  $('#variant-rules').innerHTML = rules.map(([heading, kind, lines]) => `<section><h4>${heading}</h4><${kind}>${lines.map((line) => `<li>${line}</li>`).join('')}</${kind}></section>`).join('');
}
function showVariantBots() {
  if (!BOTS[variantBot]) variantBot = 'poppy';
  $('#variant-bots').innerHTML = GROUPS.map(([group, title]) => {
    const list = Object.entries(BOTS).filter(([, b]) => b.group === group).sort((a, b) => a[1].elo - b[1].elo);
    return `<section><h5>${title}</h5><div class="bot-grid">${list.map(([id, bot]) => `<button type="button" class="bot-tile${id === variantBot ? ' picked' : ''}" data-bot="${id}" aria-pressed="${id === variantBot}" title="${id === 'engine' ? bot.name : `${bot.name} ${bot.elo}`}"><span class="avatar">${AVATARS[id]}</span></button>`).join('')}</div></section>`;
  }).join('');
  showChosenBot();
}
function showChosenBot() {
  const bot = BOTS[variantBot];
  $('#variant-chosen').innerHTML = `<b>${bot.name}</b>${variantBot === 'engine'
    ? `<input type="range" id="variant-level" min="${LEVELS.min}" max="${LEVELS.max}" step="${LEVELS.step}" value="${settings.level}" aria-label="Engine strength"><span class="elo" id="variant-level-value">${settings.level}</span>`
    : `<span class="elo">${bot.elo}</span>`} ${FLAGS[bot.flag]}`;
}
function showVariantChoices() {
  const form = $('#variant-form');
  const against = form.elements.against.value;
  for (const el of form.querySelectorAll('[data-for]')) el.hidden = !el.dataset.for.split(' ').includes(against);
}
$('#variant-list').addEventListener('click', (event) => {
  const tile = event.target.closest('[data-variant]');
  if (!tile) return;
  variantPick = tile.dataset.variant;
  showVariant();
});
$('#variant-bots').addEventListener('click', (event) => {
  const tile = event.target.closest('[data-bot]');
  if (!tile) return;
  variantBot = tile.dataset.bot;
  for (const each of $('#variant-bots').querySelectorAll('[data-bot]')) {
    each.classList.toggle('picked', each === tile);
    each.setAttribute('aria-pressed', String(each === tile));
  }
  showChosenBot();
});
$('#variant-chosen').addEventListener('input', (event) => {
  if (event.target.id !== 'variant-level') return;
  settings.level = Number(event.target.value);
  $('#variant-level-value').textContent = settings.level;
  store('pawns-settings', settings);
});
$('#variant-form').addEventListener('change', showVariantChoices);
$('#variant-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const { against, side, tc } = event.target.elements;
  newMatch({
    mode: against.value, variant: variantPick, bot: variantBot, level: settings.level, tc: tc.value,
    side: against.value === 'pass' ? 'w' : side.value, help: against.value === 'online' ? 'challenge' : 'friendly',
  });
});
$('#friend-form').addEventListener('submit', (event) => {
  event.preventDefault();
  newMatch({ mode: 'pass', side: 'w', tc: event.target.elements.tc.value, help: 'friendly' });
});

function joinTyped() {
  const code = $('#join-code').value.replace(/\D/g, '');
  if (code.length === 6) join(code);
  else $('#join-note').textContent = 'The code is 6 digits.';
}
$('#btn-search').addEventListener('click', () => (search ? stopSearch() : startSearch()));
$('#quick-times').insertAdjacentHTML('beforeend', TIME_GROUPS.map(([group, list]) => `<div class="time-row"><span>${group}</span>${list
  .map((tc) => `<label><input type="radio" name="quick" value="${tc}"${tc === settings.quick ? ' checked' : ''}><span>${timeLabel(tc)}</span></label>`).join('')}</div>`).join(''));
$('#quick-times').addEventListener('change', (event) => {
  settings.quick = event.target.value;
  applySettings();
});
$('#btn-join').addEventListener('click', joinTyped);
$('#join-code').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') joinTyped();
});

// Your name can be typed on the home screen or on the Stats page.
const nameBoxes = [$('#nickname'), $('#stats-name')];
const showName = () => { for (const box of nameBoxes) box.value = profile.name; };
showName();
for (const box of nameBoxes) {
  box.addEventListener('input', () => {
    profile.name = cleanName(box.value);
    for (const other of nameBoxes) if (other !== box) other.value = profile.name;
    store('pawns-profile', profile);
    accounts?.changed();
    link?.send({ t: 'name', name: profile.name });
    showStill();
  });
  box.addEventListener('change', () => {
    box.value = profile.name;
    accounts?.checkName(profile.name);
  });
  box.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') event.target.blur();
  });
}

$('#quick').innerHTML = QUICK.map((text) => `<button type="button">${text}</button>`).join('');
$('#quick').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (button) say(button.textContent);
});
$('#chat-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const input = event.target.querySelector('input');
  say(input.value);
  input.value = '';
});

/* ---------- game review ---------- */

const review = { id: 0, ply: 0, evals: [], result: null };

function startReview() {
  if (!match || log.length < 2) return;
  if (dialogs.over.open) dialogs.over.close();
  if (review.id !== match.id || !review.result) {
    resetBrain();
    Object.assign(review, { id: match.id, evals: [], result: null });
    const id = match.id;
    // The positions are shared between a few workers, so each can be looked at properly.
    const step = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
    const time = Math.round(Math.max(200, Math.min(500, (step * 30000) / (log.length + 1))));
    reviewers = Array.from({ length: step }, (_, offset) => {
      const each = new Worker(new URL('./worker.js?v=133', import.meta.url), { type: 'module' });
      each.onmessage = ({ data }) => {
        if (review.id !== id) return;
        review.evals[data.ply] = { score: data.score, best: data.best, line: data.line };
        if (Object.keys(review.evals).length === log.length + 1) {
          review.result = judge(review.evals, match.moves, bookLength(log.map((e) => e.san)));
          review.ply = 0;
          for (const done of reviewers) done.terminate();
          reviewers = [];
        }
        if (screen === 'review') renderReview();
      };
      each.postMessage({ type: 'review', id, moves: match.moves, time, step, offset });
      return each;
    });
  }
  review.ply = review.result ? 0 : log.length;
  showScreen('review');
}

// The best move from the position before move `ply`, written as notation.
function bestText(ply, best) {
  const before = new Game();
  for (const text of match.moves.slice(0, ply - 1)) before.make(before.findUci(text));
  const m = best && before.findUci(best);
  return m ? before.san(m) : '';
}

function renderReview() {
  if (screen !== 'review') return;
  const done = review.result;
  const ply = review.ply;
  const last = log[ply - 1];
  const verdict = done && ply ? done.verdicts[ply - 1] : null;
  const arrows = [];
  if (verdict && verdict.best && verdict.best !== match.moves[ply - 1] && verdict.kind !== 'book') {
    arrows.push({ from: sqFrom(verdict.best), to: sqFrom(verdict.best.slice(2)), color: '#ffd23f' });
  }
  view.show({
    board: boards[ply], flipped: match.flipped, key: `review:${match.id}:${ply}`, dots: false, arrows,
    last: last ? [last.from, last.to] : [], slide: slideNext || [],
    badge: verdict ? { sq: last.to, sign: KINDS[verdict.kind].sign, color: KINDS[verdict.kind].color } : null,
  });
  slideNext = null;
  renderPlayers();
  for (const el of document.querySelectorAll('.clock[data-color]')) el.remove();
  renderEval(done ? review.evals[ply].score : null);
  renderMoves($('#review-moves'), ply, done?.verdicts);

  $('#progress').hidden = !!done;
  $('#progress span').style.width = `${(Object.keys(review.evals).length / (log.length + 1)) * 100}%`;
  const summary = $('#summary');
  summary.hidden = !done;
  const graph = $('#graph');
  const comment = $('#comment');
  comment.hidden = !done;
  if (!done) {
    graph.innerHTML = '';
    return;
  }

  const count = (color, kind) => done.verdicts.filter((v, i) => i % 2 === color && v.kind === kind).length;
  summary.innerHTML = `<div class="accuracy">
      <div class="box white">${done.accuracy[0].toFixed(1)}</div><small>Accuracy</small><div class="box black">${done.accuracy[1].toFixed(1)}</div>
      <span>${who(WHITE).name}</span><small></small><span>${who(BLACK).name}</span>
    </div>
    <table class="counts">${Object.entries(KINDS).map(([kind, k]) => `<tr><td style="color:${k.color}">${count(0, kind)}</td><td>${k.label}</td><td style="color:${k.color}">${count(1, kind)}</td></tr>`).join('')}</table>`;

  const step = 300 / log.length;
  const height = (i) => (1 - winChance(Math.max(-2000, Math.min(2000, review.evals[i].score)))) * 70;
  const points = review.evals.map((_, i) => `${i * step},${height(i).toFixed(1)}`).join(' ');
  graph.innerHTML = `<polygon points="0,70 ${points} 300,70" fill="#f4f1e8"/>
    <line x1="0" x2="300" y1="35" y2="35" stroke="#7b81a0" stroke-width="1" vector-effect="non-scaling-stroke"/>
    <line x1="${ply * step}" x2="${ply * step}" y1="0" y2="70" stroke="#4f8ff7" stroke-width="2" vector-effect="non-scaling-stroke"/>`;

  let text = 'Step through the moves to see how each one did.';
  if (verdict) {
    const kind = KINDS[verdict.kind];
    text = verdict.kind === 'book' ? `${last.san} is a book move.` : verdict.kind === 'best' ? `${last.san} is the best move.`
      : `${last.san} is ${/^[aeiou]/i.test(kind.label) ? 'an' : 'a'} ${kind.label.toLowerCase()}${verdict.kind === 'good' || verdict.kind === 'excellent' ? ' move' : ''}.`;
    // Why: what the move lost, allowed, won or missed.
    const why = explain({ moves: match.moves, ply, before: review.evals[ply - 1], after: review.evals[ply], kind: verdict.kind });
    if (why.text) text += ` ${why.text}`;
    const better = !why.saidBest && verdict.kind !== 'book' && verdict.kind !== 'best' && bestText(ply, verdict.best);
    if (better) text += ` Best was ${better}.`;
  }
  comment.innerHTML = '<div class="avatar"></div><div class="bubble"></div>';
  comment.firstChild.innerHTML = AVATARS.you;
  comment.lastChild.textContent = text;
}

$('#graph').addEventListener('click', (event) => {
  const box = event.currentTarget.getBoundingClientRect();
  goTo(Math.round(((event.clientX - box.left) / box.width) * log.length));
});

function pgn() {
  const date = new Date(match.id).toISOString().slice(0, 10).replaceAll('-', '.');
  const tags = [['Event', 'Pawnwick game'], ['Date', date], ['White', who(WHITE).name], ['Black', who(BLACK).name], ['Result', scoreText()]];
  if (match.clock) tags.push(['TimeControl', `${TIMES[match.tc][0] * 60}+${TIMES[match.tc][1]}`]);
  const moves = log.map((e, i) => (i % 2 ? e.san : `${i / 2 + 1}. ${e.san}`)).join(' ');
  return `${tags.map(([k, v]) => `[${k} "${v}"]`).join('\n')}\n\n${moves} ${scoreText()}\n`;
}

async function copy(text, button, done) {
  const label = button.querySelector('.label');
  const before = label.textContent;
  try {
    await navigator.clipboard.writeText(text);
    label.textContent = done;
    setTimeout(() => { label.textContent = before; }, 2000);
    return true;
  } catch {
    return false;
  }
}

/* ---------- home preview: two bots playing quietly ---------- */

let demo = null;

function startPreview() {
  if (demo || document.hidden || screen !== 'home') return;
  const state = { game: new Game(), moves: [], worker: new Worker(new URL('./worker.js?v=133', import.meta.url), { type: 'module' }) };
  demo = state;
  const draw = (slide = [], last = []) => view.show({ board: state.game.board, last, slide, key: 'demo', dots: false });
  const ask = () => state.worker.postMessage({ type: 'move', id: 0, moves: state.moves, bot: state.moves.length % 2 ? 'sam' : 'maya' });
  state.worker.onmessage = ({ data }) => {
    const m = data.move && state.game.findUci(data.move);
    if (m) {
      state.game.make(m);
      state.moves.push(data.move);
      draw([[moveFrom(m), moveTo(m)]], [moveFrom(m), moveTo(m)]);
    }
    const done = !m || state.game.status() || state.moves.length >= 100;
    state.timer = setTimeout(() => {
      if (done) {
        state.game = new Game();
        state.moves = [];
        draw();
      }
      ask();
    }, done ? 4000 : 1300);
  };
  draw();
  state.timer = setTimeout(ask, 800);
}

function stopPreview() {
  if (!demo) return;
  clearTimeout(demo.timer);
  demo.worker.terminate();
  demo = null;
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopPreview();
  else startPreview();
});
// Refreshing or closing the page ends the game here, so tell an online friend straight away.
window.addEventListener('pagehide', () => {
  stopSearch();
  // Closing the page in the middle of a game against a stranger loses it.
  if (online() && randomGame() && active() && !joining) {
    const early = match.moves.length < 2;
    link?.send({ t: early ? 'abort' : 'resign', game: match.online.game });
    finish(early ? { type: 'aborted', winner: null } : { type: 'resign', winner: playerColor() ^ 1 });
  }
  if (online()) disconnect(true);
});
// A page brought back whole by the Back button starts fresh as well.
window.addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload();
});

/* ---------- screens and buttons ---------- */

function showScreen(name) {
  if (name === 'bots' && !BOTS_ON) name = 'home';
  if (name === 'lesson' && !school.current) name = 'learn';
  if ((name === 'game' || name === 'review') && !match) name = 'home';
  // No engine help while a game against a friend is still going.
  const blocked = name === 'analysis' && !!match && online() && active();
  if (blocked) name = 'game';
  const before = screen;
  screen = name;
  applyBoard();
  hushReactions();
  for (const dialog of Object.values(dialogs)) if (dialog.open) dialog.close();
  story?.close();
  for (const el of document.querySelectorAll('.view')) el.hidden = el.id !== `view-${name}`;
  // Everything to do with playing sits under Play; the other places have a menu button of their own.
  const tab = name === 'learn' || name === 'lesson' ? 'learn' : name === 'game' && match?.variant ? 'variants' : name === 'quest' || (name === 'game' && match?.story) ? 'story' : ['analysis', 'story', 'stats', 'boards', 'variants', 'login'].includes(name) ? name : 'home';
  for (const el of document.querySelectorAll('.rail [data-go]:not(.brand)')) el.classList.toggle('active', el.dataset.go === tab);
  closePromotion();
  notice('');
  sure = null;
  quack = 0;
  if (name !== 'home') stopPreview();
  if (name !== 'analysis') lab.close();
  // Puzzles are laid out like a lesson: the board, and what to do beside it.
  $('.stage').classList.toggle('in-lesson', name === 'lesson' || name === 'puzzles' || name === 'quest');
  $('.stage').classList.toggle('in-stats', name === 'stats');
  $('.stage').classList.toggle('in-boards', name === 'boards');
  $('.stage').classList.toggle('in-variants', name === 'variants');
  $('.stage').classList.toggle('in-story', name === 'story');
  if (name !== 'online' && name !== 'game') stopSearch();
  if (before === 'challenge' && name !== 'challenge' && joining && !joining.random) disconnect();

  if (name === 'game') {
    if (paused && match.clock) turnStarted = performance.now() - (match.clock.spent || 0);
    paused = false;
    connect();
    render();
    consider();
    askBot();
    if (premoves.length && myTurn()) runPremove();
    if (blocked) notice('Analysis is off during an online game. Abort or finish it first.');
    return;
  }
  // Away from the board, a game against a bot or on this screen waits for you.
  if (match && !online() && match.clock && !paused) {
    match.clock.spent = elapsed();
    paused = true;
  }
  stopBot();
  premoves = [];
  pending = 0;
  browsing = null;
  if (name === 'review') return renderReview();
  if (name === 'analysis') return lab.open();
  if (name === 'lesson') return school.open();
  if (name === 'puzzles') return puzzles.open();
  if (name === 'quest') return story.showQuest();
  if (name === 'learn') school.list();
  if (name === 'stats') stats.render();
  if (name === 'story') story.render();
  if (name === 'boards') renderBoards();
  else looking = '';
  if (name === 'login') accounts?.show();
  if (name === 'gauntlet') renderGauntlet();
  if (name === 'variants') {
    showVariant();
    showVariantBots();
    showVariantChoices();
  }
  if (name === 'stats') friends?.show();
  if (name === 'home') $('#gauntlet-note').textContent = gauntletRun().at ? `${gauntletRun().at} of ${GAUNTLET.length} beaten` : 'Ten bots in a row';

  if (name === 'bots') {
    renderBots();
    botForm.elements.help.value = settings.help;
    botForm.elements.side.value = settings.side;
    botForm.elements.tc.value = settings.tc;
  }
  if (name === 'online') renderSearch();
  if (name === 'challenge') $('#join-note').textContent = '';
  const resumable = !!match && (!match.over || online());
  $('#resume').hidden = !resumable;
  if (resumable) $('#resume-note').textContent = match.mode === 'bot' ? `vs ${botOf().name}` : randomGame() ? `vs ${friendName()}` : online() ? `Online ${spaced(match.online.code)}` : 'Pass & Play';
  renderRecord();
  $('#learn-note').textContent = school.summary();
  $('#puzzle-note').textContent = puzzles.summary();
  showStill();
  if (name === 'home') startPreview();
}

const actions = {
  settings: () => open('settings'),
  help: () => open('help'),
  resume: () => showScreen('game'),
  flip: () => {
    if (screen === 'analysis') return lab.flip();
    if (!match || (screen !== 'game' && screen !== 'review')) return;
    match.flipped = !match.flipped;
    render();
  },
  focus: () => document.body.classList.toggle('focus'),
  takeback: () => {
    const count = undoCount();
    if (!count) return;
    stopBot();
    match.undid = true;
    if (match.story) story.remark(match.story.id, 'undo', match.heard ??= []);
    match.moves.length -= count;
    rebuild();
    premoves = [];
    pending = 0;
    hint = null;
    browsing = null;
    turnStarted = performance.now();
    if (match.clock) match.clock.spent = 0;
    render();
    play('move');
    consider();
    askBot();
  },
  hint: askHint,
  abort: () => {
    if (match.over || match.moves.length > 1) return;
    if (online()) link?.send({ t: 'abort', game: match.online.game });
    endNow({ type: 'aborted', winner: null });
  },
  resign: () => {
    if (match.over) return;
    if (!twice('resign')) return;
    const loser = match.mode === 'pass' ? game.turn : playerColor();
    if (online()) link?.send({ t: 'resign', game: match.online.game });
    endNow({ type: 'resign', winner: loser ^ 1 });
  },
  draw: () => {
    if (match.over || !twice('draw')) return;
    if (match.mode === 'pass') return endNow({ type: 'agreement', winner: null });
    if (online()) {
      match.offer = playerColor();
      link?.send({ t: 'draw', game: match.online.game });
      render();
      return notice('Draw offer sent.');
    }
    // A bot takes a draw when it is worse off, or when a long game has come to nothing.
    const n = match.moves.length;
    match.asked_at = n + 10;
    render();
    consult({ type: 'analyse', moves: match.moves, fen: match.start, ice: match.ice, time: 500 }, ({ score }) => {
      if (match.over || match.moves.length !== n) return;
      const lead = playerColor() === WHITE ? -score : score; // the bot's own point of view
      if (lead < -150 || (n >= 60 && lead < 30)) endNow({ type: 'agreement', winner: null });
      else notice(`${botOf().name} declined the draw.`);
    });
  },
  acceptDraw: () => {
    if (match.over || match.offer === null) return;
    link?.send({ t: 'drawyes', game: match.online.game });
    endNow({ type: 'agreement', winner: null });
  },
  declineDraw: () => {
    link?.send({ t: 'drawno', game: match.online.game });
    match.offer = null;
    render();
  },
  gift: () => {
    if (!match.clock || match.over) return;
    match.clock.left[playerColor() ^ 1] += 15000;
    link?.send({ t: 'gift', game: match.online.game });
    if (match.online.role === 'host') link?.send({ t: 'clock', game: match.online.game, n: match.moves.length, left: match.clock.left });
    updateClocks();
  },
  claim: () => {
    if (!active() || !awaySince || performance.now() - awaySince < AWAY_LIMIT) return;
    if (match.online.role === 'guest') {
      link?.close();
      link = null;
    }
    endNow({ type: 'abandon', winner: playerColor() });
    sendState();
  },
  confirmMove: () => {
    if (pending && myTurn()) playMove(pending, false);
  },
  cancelDuck: () => {
    quack = 0;
    render();
  },
  gauntletPlay: () => startGauntlet(),
  cancelMove: () => {
    pending = 0;
    render();
  },
  rematch: () => {
    if (!match?.over) return;
    if (online()) {
      if (net !== 'connected' || rematch.mine) return;
      rematch.mine = true;
      link?.send({ t: 'rematch', game: match.online.game, elo: profile.rating.now });
      return maybeRematch();
    }
    const side = match.mode === 'pass' ? 'w' : match.side === 'w' ? 'b' : 'w';
    if (match.gauntlet !== undefined) return gauntletRun().at >= GAUNTLET.length ? showScreen('gauntlet') : startGauntlet();
    newMatch({ mode: match.mode, bot: match.bot, side, tc: match.tc, help: match.help, level: match.level, variant: match.variant });
  },
  newGame: () => {
    if (match.variant) variantPick = match.variant;
    showScreen(match.gauntlet !== undefined ? 'gauntlet' : match.variant ? 'variants' : { bot: 'bots', online: randomGame() ? 'online' : 'challenge', pass: 'friend' }[match.mode]);
  },
  review: startReview,
  analyse: () => {
    if (!match || !log.length || (online() && active())) return;
    const names = { w: who(WHITE).name, b: who(BLACK).name };
    lab.load({ start: START, moves: match.moves.slice(), names, flipped: match.flipped });
    showScreen('analysis');
  },
  lessonNext: () => school.next(),
  lessonRestart: () => school.restart(),
  showFriends: () => {
    stats.open('friends');
    showScreen('stats');
  },
  puzzleMode: (button) => puzzles.mode(button.dataset.puzzles),
  puzzleHint: () => puzzles.hint(),
  puzzleAnswer: () => puzzles.answer(),
  puzzleRetry: () => puzzles.retry(),
  puzzleNext: () => puzzles.next(),
  rushTime: (button) => puzzles.rushTime(+button.dataset.rush),
  rushStart: () => puzzles.rushStart(),
  rushStop: () => puzzles.rushStop(),
  rushMenu: () => puzzles.rushMenu(),
  questHint: () => story.questHint(),
  questNext: () => story.questNext(),
  storyAgain: () => story.begin(match.story.id),
  storyBack: () => showScreen('story'),
  labSetup: () => lab.setUp(),
  labDone: () => lab.finishSetUp(),
  labCancel: () => lab.cancelSetUp(),
  labEmpty: () => lab.emptyBoard(),
  labStart: () => lab.startingBoard(),
  labReset: () => lab.reset(),
  labBack: () => lab.backToGame(),
  labLoad: () => {
    $('#load-text').value = '';
    $('#load-error').textContent = '';
    open('load');
  },
  labRead: () => {
    const problem = lab.paste($('#load-text').value);
    if (problem) $('#load-error').textContent = problem;
    else dialogs.load.close();
  },
  labPgn: async (button) => {
    if (!(await copy(lab.pgn(), button, 'Copied'))) window.prompt('Copy the game:', lab.pgn());
  },
  labFen: async (button) => {
    if (!(await copy(lab.fen(), button, 'Copied'))) window.prompt('Copy the position:', lab.fen());
  },
  closeReview: () => showScreen('game'),
  pgn: async (button) => {
    if (!(await copy(pgn(), button, 'Copied'))) window.prompt('Copy the game:', pgn());
  },
  copy: async (button) => {
    const url = `${location.origin}${location.pathname}?join=${match.online.code}`;
    // If copying is not allowed, show the link so it can be copied by hand.
    if (!(await copy(url, button, 'Copied'))) $('#net-title').textContent = url;
  },
};

// Resign and Draw want a second press, so a stray click does not throw a game away.
function twice(name) {
  if (!settings.confirmResign || sure === name) {
    sure = null;
    return true;
  }
  sure = name;
  renderButtons();
  setTimeout(() => {
    if (sure !== name) return;
    sure = null;
    if (screen === 'game') renderButtons();
  }, 3000);
  return false;
}

const stepFrom = () => (screen === 'analysis' ? lab.ply() : shownPly());
const STEPS = { first: () => 0, prev: () => stepFrom() - 1, next: () => stepFrom() + 1, last: () => (screen === 'analysis' ? lab.length() : log.length) };

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  const { act, go, step, ply, lesson } = button.dataset;
  if (act) actions[act](button);
  else if (lesson) {
    school.start(lesson);
    showScreen('lesson');
  }
  else if (go) showScreen(go);
  else if (step) goTo(STEPS[step]());
  else if (ply) goTo(Number(ply));
});

/* TEMPORARY: the H key wins the game you are in (and solves a story puzzle, through `cheat` in story.js). Set
   H_KEY to false to switch it off. It never works in online games. */
const H_KEY = true;
function winNow() {
  if (screen === 'quest') return story.cheat();
  if (screen !== 'game' || !active() || online()) return;
  premoves = [];
  pending = 0;
  hint = null;
  endNow({ type: 'shortcut', winner: match.mode === 'pass' ? game.turn : playerColor() });
}
document.addEventListener('keydown', (event) => {
  if (!H_KEY || event.key?.toLowerCase() !== 'h' || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.target.closest?.('input, select, textarea') || document.querySelector('dialog[open]')) return;
  winNow();
});

const KEYS = { ArrowLeft: 'prev', ArrowRight: 'next', ArrowUp: 'first', ArrowDown: 'last' };
document.addEventListener('keydown', (event) => {
  if (screen !== 'game' && screen !== 'review' && screen !== 'analysis') return;
  if (event.target.closest('input, select, textarea') || event.ctrlKey || event.metaKey || event.altKey) return;
  if (document.querySelector('dialog[open]')) return;
  if (KEYS[event.key]) {
    event.preventDefault();
    goTo(STEPS[KEYS[event.key]]());
  } else if (event.key === 'f' || event.key === 'F') actions.flip();
});

const lab = createAnalysis({
  view, settings, playerBar, renderEval, askPromotion, closePromotion, slidesFor, play, avatars: AVATARS,
});

const stats = createStats({
  profile, load, store, lessonsDone: () => school.done, friends: !!SERVER,
  // A new picture shows everywhere your figure does.
  changed: () => {
    $('#profile-face').innerHTML = AVATARS.you;
    if (screen !== 'game' && screen !== 'review' && screen !== 'analysis' && screen !== 'lesson' && screen !== 'puzzles') showStill();
  },
});
$('#profile-face').innerHTML = AVATARS.you;
for (const el of document.querySelectorAll('[data-go="bots"]')) el.hidden = !BOTS_ON;
for (const el of document.querySelectorAll('[data-go="login"]')) el.hidden = !SERVER;
for (const el of document.querySelectorAll('[data-pawn]')) el.innerHTML = pieceSVG(PAWN, 'default');
for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = ICONS[el.dataset.icon];
applySettings();

// A refresh starts fresh: no game is kept, only your settings, record and lessons. (Older versions stored the game.)
try {
  localStorage.removeItem('pawns-save');
  localStorage.removeItem('pawns-screen');
} catch {
  // Private browsing: nothing was stored.
}
// Finishing a lesson is something an account remembers too.
const storeProgress = (key, value) => {
  store(key, value);
  if (key === 'pawns-lessons') accounts?.changed();
};
const school = createLessons({ view, store: storeProgress, load, play, renderEval, closePromotion, askPromotion, showScreen, showing: () => screen === 'lesson' });

const puzzles = createPuzzles({ view, store, load, play, renderEval, closePromotion, askPromotion, showing: () => screen === 'puzzles' });
$('#puzzle-note').textContent = puzzles.summary();

finishedIds = () => school.done;
const story = createStory({
  view, play, renderEval, closePromotion, askPromotion, showScreen,
  showing: () => screen === 'quest',
  done: () => school.done,
  add: (ids) => {
    if (!ids.length) return;
    school.done = [...school.done, ...ids];
    storeProgress('pawns-lessons', school.done);
  },
  replace: (ids) => {
    school.done = ids;
    storeProgress('pawns-lessons', school.done);
  },
  startGame: (id, choice) => newMatch({ mode: 'bot', bot: choice.bot, side: choice.side, tc: chapterOf(id).tc || 'none', help: 'friendly', story: { id, bot: choice.bot, fen: choice.fen } }),
  current: () => (match?.story && !match.over ? match.story.id : null),
  seeBoard: (id) => {
    looking = id;
    showScreen('boards');
  },
});

// What an account keeps, read from and written back to this device.
const readProgress = () => structuredClone({ ...profile, lessons: school.done });
function writeProgress(data) {
  const name = cleanName(data.name);
  const renamed = name !== profile.name;
  Object.assign(profile, { name, bot: tallyOf(data.bot), online: tallyOf(data.online), versus: versusOf(data.versus), streak: streakOf(data.streak), rating: tidyRating(data.rating) });
  store('pawns-profile', profile);
  school.done = data.lessons;
  store('pawns-lessons', school.done);
  if (renamed) {
    showName();
    link?.send({ t: 'name', name: profile.name });
    showStill();
  }
  renderRecord();
  $('#learn-note').textContent = school.summary();
  if (screen === 'learn') school.list();
  if (screen === 'story') story.render();
  if (screen === 'stats') stats.render();
  // A record from your account can unlock a board, or a different one can lock it again.
  applyBoard();
  if (screen === 'boards') {
    renderBoards();
    showStill();
  }
}
const server = SERVER ? serverBackend(SERVER) : null;
const friends = server ? createFriends(server, {
  escape: escapeHtml, timeLabel, notice, lessons: LESSONS.length,
  // The same challenge as Create Challenge, with the time and colour picked there.
  challenge: () => {
    if (stillPlaying()) return null;
    const { side, tc } = $('#online-form').elements;
    newMatch({ mode: 'online', side: side.value, tc: tc.value, help: 'challenge' });
    return { code: match.online.code, tc: match.tc };
  },
  busy: () => online() && active() && net === 'connected',
  join: (code) => {
    showScreen('challenge');
    $('#join-code').value = code;
    join(code);
  },
  count: (waiting) => {
    for (const el of document.querySelectorAll('[data-friend-badge]')) {
      el.textContent = waiting || '';
      el.hidden = !waiting;
    }
  },
}) : null;
const accounts = server ? createAccounts(server, {
  read: readProgress, write: writeProgress, load, store, escape: escapeHtml,
  who: (name) => {
    accountName = name;
    friends.who(name);
    applyBoard();
    if (screen === 'boards') {
      renderBoards();
      showStill();
    }
  },
  open: () => open('account'), close: () => dialogs.account.close(), forgot: () => stats.reset(),
}) : null;
showScreen('home');

// An invite link opens the join box with the code filled in.
const invite = new URLSearchParams(location.search).get('join');
if (/^\d{6}$/.test(invite || '')) {
  history.replaceState(null, '', location.pathname);
  showScreen('challenge');
  $('#join-code').value = invite;
}
