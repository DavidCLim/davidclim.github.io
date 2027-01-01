// The computer's variants, all but Duck Chess. Game already knows their rules, so this is an ordinary search with a
// sense of the hill, the snails, the potato and the raccoon.

import { KING, KNIGHT, CAPTURE, HILL, kingSteps, moveFrom, moveTo, moveFlags, FUSE } from './rules.js?v=134';
import { evaluate } from './ai.js?v=134';
import { playing } from './strength.js?v=134';

const WORTH = [0, 1, 3, 3, 5, 9, 100, 3];
const WIN = 100000;
// A little extra for catching the raccoon at once: a search that sees it can do so later would put it off for ever.
const NOW = 90;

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
  // The other half of a fused piece is material too, and a little more for being handy.
  if (game.fusey) for (let sq = 0; sq < 120; sq++) if (game.extra[sq]) score += (game.board[sq] >> 3 === us ? 1 : -1) * (game.extra[sq] === KNIGHT ? 345 : 120);
  if (game.hill) score += (climb(game, us) - climb(game, them)) * 22;
  if (game.snaily) score += safety(game, us) - safety(game, them);
  // Holding the potato is bad, and worse the less time is left on it.
  if (game.spicy && game.potato >= 0) {
    const holder = game.board[game.potato];
    score += (holder >> 3 === us ? -1 : 1) * (WORTH[holder & 7] * 60 + 40) * ((FUSE + 1 - game.fuse) / FUSE);
  }
  return score;
}

// What catching the raccoon would bring back to the side to move, or null.
const treat = (game) => (game.raccoony && game.raccoon >= 0 ? game.prize() : null);

const order = (game) => {
  const prize = treat(game);
  const worth = (m) => (moveFlags(m) & CAPTURE ? 100 + (WORTH[game.board[moveTo(m)] & 7] + WORTH[game.extra[moveTo(m)]]) * 10 - WORTH[game.board[moveFrom(m)] & 7] : 0)
    + (prize && moveTo(m) === game.raccoon ? 100 + WORTH[prize.type] * 10 : 0)
    + (game.hill && (game.board[moveFrom(m)] & 7) === KING && HILL.includes(moveTo(m)) ? 1000 : 0);
  return (a, b) => worth(b) - worth(a);
};

// Takes only (and a step up the hill), until things settle down.
function settle(game, alpha, beta, ply) {
  if (game.onHill()) return -WIN + ply;
  const dead = game.deadKing();
  if (dead !== null) return game.bothDead() ? 0 : dead === game.turn ? -WIN + ply : WIN - ply;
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
  const coon = treat(game) ? game.raccoon : -1;
  for (const m of game.pseudo(true).filter((o) => moveFlags(o) & CAPTURE || moveTo(o) === coon).sort(order(game))) {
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
  if (dead !== null) return game.bothDead() ? 0 : dead === game.turn ? -WIN + ply : WIN - ply;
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
export function wildMove(game, elo = 1200, budget = 0) {
  const how = playing(elo);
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
    // Careless, but not so careless as to walk into a snail or blow up its own king.
    const alive = moves.filter((m) => {
      game.make(m);
      const lost = game.bothDead() || game.deadKing() === (game.turn ^ 1);
      game.undo();
      return !lost;
    });
    const pick = alive.length ? alive : moves;
    return pick[Math.floor(Math.random() * pick.length)];
  }

  const deadline = performance.now() + (budget ? Math.min(budget, how.time) : how.time);
  let best = moves[0];
  const coon = treat(game) ? game.raccoon : -1;
  for (let depth = 1; depth <= how.depth; depth++) {
    let found = null;
    // The best from the shallower look goes first, so a look cut short is still worth something.
    for (const m of [best, ...moves.filter((o) => o !== best)]) {
      game.make(m);
      const keen = moveTo(m) === coon ? NOW : 0;
      const floor = found ? found.score - how.noise - keen : -WIN;
      const score = -look(game, depth - 1, -WIN, -floor, 1, deadline) + keen + (Math.random() - 0.5) * how.noise;
      game.undo();
      if (depth > 1 && performance.now() > deadline) break;
      if (!found || score > found.score) found = { score, move: m };
    }
    if (found) best = found.move;
    if (performance.now() > deadline) break;
  }
  return best;
}
