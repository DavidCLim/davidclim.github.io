// The computer's King of the Hill and Immortal Snail Chess. Game already knows both sets of rules, so this is an
// ordinary search with a sense of the hill and of the snails.

import { KING, CAPTURE, HILL, kingSteps, moveFrom, moveTo, moveFlags } from './rules.js?v=97';
import { evaluate } from './ai.js?v=97';

const WORTH = [0, 1, 3, 3, 5, 9, 100];
const WIN = 100000;

/* depth: how many moves ahead it looks, at most. noise: how far off its judging can be, in hundredths of a pawn.
   careless: how often it just plays something. */
export const WILD_LEVELS = {
  easy: { depth: 1, noise: 150, careless: 0.2, time: 600 },
  medium: { depth: 3, noise: 30, careless: 0, time: 1500 },
  hard: { depth: 6, noise: 4, careless: 0, time: 3500 },
};

const climb = (game, color) => 3 - Math.min(...HILL.map((sq) => kingSteps(sq, game.kings[color])));

// How comfortable a king is about its snail: the further off it is, in squares and in moves, the better.
function safety(game, color) {
  const away = (kingSteps(game.snails[color], game.kings[color]) - 1) * 3 + game.crawlsIn(color);
  return Math.min(away, 9) * 12;
}

// How good the position looks for the side to move.
function judge(game) {
  const us = game.turn, them = us ^ 1;
  let score = evaluate(game);
  if (game.hill) score += (climb(game, us) - climb(game, them)) * 22;
  if (game.snaily) score += safety(game, us) - safety(game, them);
  return score;
}

const order = (game) => {
  const worth = (m) => (moveFlags(m) & CAPTURE ? 100 + WORTH[game.board[moveTo(m)] & 7] * 10 - WORTH[game.board[moveFrom(m)] & 7] : 0)
    + (game.hill && (game.board[moveFrom(m)] & 7) === KING && HILL.includes(moveTo(m)) ? 1000 : 0);
  return (a, b) => worth(b) - worth(a);
};

// Takes only (and a step up the hill), until things settle down.
function settle(game, alpha, beta, ply) {
  if (game.onHill()) return -WIN + ply;
  const dead = game.deadKing();
  if (dead !== null) return dead === game.turn ? -WIN + ply : WIN - ply;
  if (game.hill && climb(game, game.turn) === 2) {
    for (const m of game.pseudo()) {
      if (moveFrom(m) !== game.kings[game.turn] || !HILL.includes(moveTo(m)) || !game.make(m)) continue;
      game.undo();
      return WIN - ply - 1;
    }
  }
  const stand = judge(game);
  if (stand >= beta || ply > 10) return stand;
  alpha = Math.max(alpha, stand);
  let best = stand;
  for (const m of game.pseudo(true).filter((o) => moveFlags(o) & CAPTURE).sort(order(game))) {
    if (!game.make(m)) continue;
    const score = -settle(game, -beta, -alpha, ply + 1);
    game.undo();
    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }
  return best;
}

function look(game, depth, alpha, beta, ply, deadline) {
  if (game.onHill()) return -WIN + ply;
  const dead = game.deadKing();
  if (dead !== null) return dead === game.turn ? -WIN + ply : WIN - ply;
  if (depth <= 0 || performance.now() > deadline) return settle(game, alpha, beta, ply);
  let best = -WIN;
  let any = false;
  for (const m of game.pseudo().sort(order(game))) {
    if (!game.make(m)) continue;
    any = true;
    const score = -look(game, depth - 1, -beta, -alpha, ply + 1, deadline);
    game.undo();
    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }
  if (!any) return game.inCheck() ? -WIN + ply : 0;
  return best;
}

// The move to play, or undefined if there is none.
export function wildMove(game, level = 'medium', budget = 0) {
  const how = WILD_LEVELS[level] || WILD_LEVELS.medium;
  const moves = game.legal().sort(order(game));
  if (!moves.length) return undefined;
  // A move that wins there and then is never missed.
  const wins = moves.find((m) => {
    game.make(m);
    const over = game.status();
    game.undo();
    return !!over && over.winner === game.turn;
  });
  if (wins !== undefined) return wins;
  if (Math.random() < how.careless) {
    // Careless, but not so careless as to walk into a snail.
    const alive = moves.filter((m) => {
      game.make(m);
      const lost = game.deadKing() === (game.turn ^ 1);
      game.undo();
      return !lost;
    });
    const pick = alive.length ? alive : moves;
    return pick[Math.floor(Math.random() * pick.length)];
  }

  const deadline = performance.now() + (budget ? Math.min(budget, how.time) : how.time);
  let best = moves[0];
  for (let depth = 1; depth <= how.depth; depth++) {
    let found = null;
    // The best from the shallower look goes first, so a look cut short is still worth something.
    for (const m of [best, ...moves.filter((o) => o !== best)]) {
      game.make(m);
      const floor = found ? found.score - how.noise : -WIN;
      const score = -look(game, depth - 1, -WIN, -floor, 1, deadline) + (Math.random() - 0.5) * how.noise;
      game.undo();
      if (depth > 1 && performance.now() > deadline) break;
      if (!found || score > found.score) found = { score, move: m };
    }
    if (found) best = found.move;
    if (performance.now() > deadline) break;
  }
  return best;
}
