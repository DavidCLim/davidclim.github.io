// The computer's Duck Chess. It looks at its own piece move together with a handful of useful places for the duck,
// then at what you could do about it. Deeper than that it leaves the duck where it is.

import { PAWN, KING, BISHOP, ROOK, QUEEN, CAPTURE, moveFrom, moveTo, withDuck, sqFrom } from './rules.js?v=97';
import { evaluate } from './ai.js?v=97';

const WORTH = [0, 1, 3, 3, 5, 9, 100];
const WIN = 100000;

/* reply: how far it looks at your answer. noise: how far off its judging can be, in hundredths of a pawn.
   ducks: how many places it tries the duck. careless: how often it just plays something. */
export const DUCK_LEVELS = {
  easy: { reply: 0, noise: 160, ducks: 2, careless: 0.2, time: 600 },
  medium: { reply: 1, noise: 40, ducks: 5, careless: 0, time: 1200 },
  hard: { reply: 2, noise: 4, ducks: 8, careless: 0, time: 3500 },
};

const takesKing = (game, m) => (game.board[moveTo(m)] & 7) === KING;
const byPrize = (game) => (a, b) => (WORTH[game.board[moveTo(b)] & 7] - WORTH[game.board[moveTo(a)] & 7]) || (WORTH[game.board[moveFrom(a)] & 7] - WORTH[game.board[moveFrom(b)] & 7]);

// Takes only, until things settle down.
function settle(game, alpha, beta, ply) {
  const takes = game.pseudo(true);
  if (takes.some((m) => takesKing(game, m))) return WIN - ply;
  const stand = evaluate(game);
  if (stand >= beta || ply > 8) return stand;
  alpha = Math.max(alpha, stand);
  let best = stand;
  for (const m of takes.filter((o) => moveFlags(o) & CAPTURE).sort(byPrize(game))) {
    game.make(m);
    const score = -settle(game, -beta, -alpha, ply + 1);
    game.undo();
    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }
  return best;
}

const moveFlags = (m) => (m >>> 17) & 15;

function look(game, depth, alpha, beta, ply) {
  if (depth <= 0) return settle(game, alpha, beta, ply);
  const moves = game.pseudo();
  if (!moves.length) return WIN - ply; // nothing to do wins, in Duck Chess
  if (moves.some((m) => takesKing(game, m))) return WIN - ply;
  let best = -WIN;
  for (const m of moves.sort(byPrize(game))) {
    game.make(m);
    const score = -look(game, depth - 1, -beta, -alpha, ply + 1);
    game.undo();
    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }
  return best;
}

// The squares between two others on a straight or slanting line, or none if they are not on one.
function between(from, to) {
  const files = (to & 7) - (from & 7), ranks = (to >> 4) - (from >> 4);
  if (files && ranks && Math.abs(files) !== Math.abs(ranks)) return [];
  const step = Math.sign(ranks) * 16 + Math.sign(files);
  const out = [];
  for (let sq = from + step; sq !== to; sq += step) out.push(sq);
  return out;
}

/* Places worth trying the duck, after the piece has moved (the position has the other side to move): in the way of
   what they could take, and otherwise in front of their pawns and pieces that want to come out. */
function duckIdeas(game, was, count) {
  const open = (sq) => !(sq & 0x88) && !game.board[sq] && sq !== was;
  const scores = new Map();
  const want = (sq, much) => { if (open(sq)) scores.set(sq, Math.max(much, scores.get(sq) || 0)); };
  const duck = game.duck;
  game.duck = -1; // as if it had been picked up
  const moves = game.pseudo();
  game.duck = duck;
  for (const m of moves) {
    const from = moveFrom(m), to = moveTo(m);
    const prize = WORTH[game.board[to] & 7];
    const type = game.board[from] & 7;
    const slides = type === BISHOP || type === ROOK || type === QUEEN || (type === PAWN && Math.abs(to - from) === 32);
    if (prize) {
      if (slides) for (const sq of between(from, to)) want(sq, prize * 10);
    } else {
      // Their centre pawns, and the way out for their pieces.
      const central = (to & 7) >= 2 && (to & 7) <= 5 && (to >> 4) >= 2 && (to >> 4) <= 5;
      if (central) want(to, type === PAWN ? 3 : 2);
    }
  }
  for (const name of ['d3', 'e3', 'd4', 'e4', 'd5', 'e5', 'd6', 'e6']) want(sqFrom(name), 1);
  const best = [...scores].sort((a, b) => b[1] - a[1]).slice(0, count).map(([sq]) => sq);
  if (best.length) return best;
  for (let sq = 0; sq < 120; sq++) if (open(sq)) return [sq];
  return [];
}

// The move to play, duck and all, or undefined if there is none.
export function duckMove(game, level = 'medium', budget = 0) {
  const how = DUCK_LEVELS[level] || DUCK_LEVELS.medium;
  const moves = game.legal().sort(byPrize(game));
  if (!moves.length) return undefined;
  const win = moves.find((m) => takesKing(game, m));
  if (win !== undefined) return win;
  const anyDuck = (m) => {
    const open = game.duckSquares(m);
    return withDuck(m, open[Math.floor(Math.random() * open.length)]);
  };
  if (Math.random() < how.careless) return anyDuck(moves[Math.floor(Math.random() * moves.length)]);

  const deadline = performance.now() + (budget ? Math.min(budget, how.time) : how.time);
  // First a quick look at every move, so the good ones are judged carefully while there is time.
  const quick = [];
  for (const m of moves) {
    const was = game.duck;
    game.make(m);
    const ducks = duckIdeas(game, was, how.ducks);
    let first = null;
    for (const sq of ducks) {
      game.putDuck(sq);
      const score = -settle(game, -WIN, WIN, 1);
      if (!first || score > first.score) first = { score, move: withDuck(m, sq) };
      game.putDuck(was);
    }
    game.undo();
    if (first) quick.push({ ...first, m, ducks });
  }
  if (!quick.length) return anyDuck(moves[0]);
  quick.sort((a, b) => b.score - a.score);

  let best = null;
  for (const entry of quick) {
    if (best && performance.now() > deadline) break;
    for (const sq of entry.ducks) {
      const full = withDuck(entry.m, sq);
      game.make(full);
      // Once something is as good as the best, the rest of the replies need not be counted.
      const score = -look(game, how.reply, -WIN, best ? -(best.score - how.noise) : WIN, 1) + (Math.random() - 0.5) * how.noise;
      game.undo();
      if (!best || score > best.score) best = { score, move: full };
    }
  }
  return best.move;
}
