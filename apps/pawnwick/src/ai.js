// The computer player: scores positions and searches ahead.

import {
  WHITE, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, CAPTURE,
  CASTLE, EP, KNIGHT_STEPS, DIAGONALS, STRAIGHTS, moveFrom, moveTo, movePromo, moveFlags, uci,
} from './rules.js?v=122';
import { BOTS, BOOK } from './bots.js?v=122';

const VALUE = [0, 100, 320, 330, 500, 900, 0, 350]; // the last is a jester
const MATE = 100000;
const MATE_NEAR = MATE - 1000;
const INF = 1000000;

// Square bonuses, written as White sees the board (rank 8 first).
const PST = {
  [PAWN]: [
    0, 0, 0, 0, 0, 0, 0, 0,
    60, 60, 60, 60, 60, 60, 60, 60,
    20, 20, 28, 40, 40, 28, 20, 20,
    6, 8, 14, 30, 30, 14, 8, 6,
    0, 0, 8, 26, 26, 4, 0, 0,
    4, -2, -6, 6, 6, -10, -2, 4,
    4, 8, 8, -24, -24, 10, 10, 4,
    0, 0, 0, 0, 0, 0, 0, 0,
  ],
  [KNIGHT]: [
    -50, -36, -28, -26, -26, -28, -36, -50,
    -36, -18, 0, 2, 2, 0, -18, -36,
    -26, 4, 14, 18, 18, 14, 4, -26,
    -24, 6, 18, 24, 24, 18, 6, -24,
    -24, 2, 16, 22, 22, 16, 2, -24,
    -26, 4, 14, 14, 14, 14, 4, -26,
    -36, -18, 0, 6, 6, 0, -18, -36,
    -50, -32, -24, -22, -22, -24, -32, -50,
  ],
  [BISHOP]: [
    -18, -10, -10, -10, -10, -10, -10, -18,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 6, 10, 10, 6, 0, -10,
    -10, 8, 6, 12, 12, 6, 8, -10,
    -10, 0, 14, 12, 12, 14, 0, -10,
    -10, 10, 10, 8, 8, 10, 10, -10,
    -10, 10, 0, 4, 4, 0, 10, -10,
    -18, -10, -14, -10, -10, -14, -10, -18,
  ],
  [ROOK]: [
    0, 0, 0, 0, 0, 0, 0, 0,
    8, 14, 14, 14, 14, 14, 14, 8,
    -4, 0, 0, 0, 0, 0, 0, -4,
    -4, 0, 0, 0, 0, 0, 0, -4,
    -4, 0, 0, 0, 0, 0, 0, -4,
    -4, 0, 0, 0, 0, 0, 0, -4,
    -4, 0, 0, 0, 0, 0, 0, -4,
    -2, -2, 4, 8, 8, 4, -2, -2,
  ],
  [QUEEN]: [
    -16, -10, -8, -4, -4, -8, -10, -16,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -8, 0, 4, 4, 4, 4, 0, -8,
    -4, 0, 4, 6, 6, 4, 0, -4,
    -4, 0, 4, 6, 6, 4, 0, -4,
    -8, 4, 4, 4, 4, 4, 0, -8,
    -10, 0, 4, 0, 0, 0, 0, -10,
    -16, -10, -8, -2, -4, -8, -10, -16,
  ],
};
// A jester likes the middle, much as a knight does.
PST[7] = PST[KNIGHT];
const KING_MIDDLE = [
  -40, -50, -50, -60, -60, -50, -50, -40,
  -40, -50, -50, -60, -60, -50, -50, -40,
  -40, -50, -50, -60, -60, -50, -50, -40,
  -40, -50, -50, -60, -60, -50, -50, -40,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -14, -24, -28, -32, -32, -28, -24, -14,
  16, 14, -8, -16, -16, -8, 14, 16,
  18, 32, 10, -8, 0, -6, 34, 20,
];
const KING_END = [
  -50, -36, -26, -20, -20, -26, -36, -50,
  -28, -14, -4, 4, 4, -4, -14, -28,
  -24, -2, 20, 28, 28, 20, -2, -24,
  -24, -2, 28, 36, 36, 28, -2, -24,
  -24, -2, 28, 36, 36, 28, -2, -24,
  -24, -2, 18, 26, 26, 18, -2, -24,
  -28, -24, 0, 2, 2, 0, -24, -28,
  -50, -34, -26, -24, -24, -26, -34, -50,
];
const PASSED = [0, 10, 14, 22, 38, 62, 100, 0];

const slot = (sq, color) => (color === WHITE ? (7 - (sq >> 4)) * 8 + (sq & 7) : (sq >> 4) * 8 + (sq & 7));
const centreDistance = (sq) => Math.max(3 - (sq & 7), (sq & 7) - 4) + Math.max(3 - (sq >> 4), (sq >> 4) - 4);

// Score in hundredths of a pawn, from the side to move's point of view.
export function evaluate(game, thorough) {
  const board = game.board;
  let score = 0;
  let phase = 0;
  const material = [0, 0];
  const bishops = [0, 0];
  const pawns = [[], []];
  const pieces = [];

  for (let sq = 0; sq < 120; sq++) {
    if (sq & 0x88) { sq += 7; continue; }
    const p = board[sq];
    if (!p) continue;
    const type = p & 7;
    const color = p >> 3;
    const sign = color === WHITE ? 1 : -1;
    if (type === KING) continue;
    score += sign * (VALUE[type] + PST[type][slot(sq, color)]);
    material[color] += VALUE[type];
    if (type === PAWN) pawns[color].push(sq);
    else {
      phase += type === QUEEN ? 4 : type === ROOK ? 2 : 1;
      if (type === BISHOP) bishops[color]++;
      pieces.push(sq);
    }
  }

  const middle = Math.min(phase, 24) / 24;
  for (const color of [0, 1]) {
    const sign = color === WHITE ? 1 : -1;
    const at = slot(game.kings[color], color);
    score += sign * (KING_MIDDLE[at] * middle + KING_END[at] * (1 - middle));
  }

  if (thorough) {
    // Ranks counted from each side's own back rank.
    const own = (sq, color) => (color === WHITE ? sq >> 4 : 7 - (sq >> 4));
    const files = [new Array(10).fill(0), new Array(10).fill(0)];
    for (const color of [0, 1]) for (const sq of pawns[color]) files[color][(sq & 7) + 1]++;

    for (const color of [0, 1]) {
      const sign = color === WHITE ? 1 : -1;
      const them = color ^ 1;
      let extra = 0;
      if (bishops[color] >= 2) extra += 32;
      for (const sq of pawns[color]) {
        const f = (sq & 7) + 1;
        if (files[color][f] > 1) extra -= 10;
        if (!files[color][f - 1] && !files[color][f + 1]) extra -= 14;
        const rank = own(sq, color);
        const blocked = pawns[them].some((o) => Math.abs((o & 7) - (sq & 7)) <= 1 && 7 - own(o, them) > rank);
        if (!blocked) extra += PASSED[rank] * (1.4 - middle);
      }
      for (const sq of pieces) {
        const p = board[sq];
        if (p >> 3 !== color) continue;
        const type = p & 7;
        const f = (sq & 7) + 1;
        if (type === ROOK && !files[color][f]) extra += files[them][f] ? 10 : 22;
        const steps = type === KNIGHT ? KNIGHT_STEPS : type === BISHOP ? DIAGONALS : type === ROOK ? STRAIGHTS : null;
        if (!steps) continue;
        let free = 0;
        for (const d of steps) {
          for (let to = sq + d; !(to & 0x88); to += d) {
            if (!board[to]) free++;
            else { if (board[to] >> 3 !== color) free++; break; }
            if (type === KNIGHT) break;
          }
        }
        extra += free * (type === ROOK ? 2 : 3);
      }
      const king = game.kings[color];
      const forward = color === WHITE ? 16 : -16;
      for (const d of [forward - 1, forward, forward + 1]) {
        const s = king + d;
        if (!(s & 0x88) && board[s] === (PAWN | (color << 3))) extra += 12 * middle;
      }
      // With a big lead and nothing left to fight back with, drive the king to the edge.
      if (material[color] - material[them] >= 400 && !pawns[them].length && middle < 0.4) {
        const enemy = game.kings[them];
        const gap = Math.abs((enemy & 7) - (king & 7)) + Math.abs((enemy >> 4) - (king >> 4));
        extra += 12 * centreDistance(enemy) + 5 * (14 - gap);
      }
      score += sign * extra;
    }
  }

  return Math.round(game.turn === WHITE ? score : -score);
}

class TimeUp extends Error {}

class Search {
  constructor(game, thorough, deadline) {
    this.game = game;
    this.thorough = thorough;
    this.deadline = deadline;
    this.nodes = 0;
    this.table = new Map();
    this.killers = [];
    this.history = new Int32Array(128 * 128);
  }

  tick() {
    if ((++this.nodes & 1023) === 0 && performance.now() > this.deadline) throw new TimeUp();
  }

  order(moves, first, ply) {
    const board = this.game.board;
    const killers = this.killers[ply];
    const scored = moves.map((m) => {
      let s;
      if (m === first) s = 1e9;
      else if (moveFlags(m) & CAPTURE) s = 1e7 + VALUE[(board[moveTo(m)] & 7) || PAWN] * 10 - VALUE[board[moveFrom(m)] & 7];
      else if (movePromo(m)) s = 9e6 + movePromo(m);
      else if (killers && (killers[0] === m || killers[1] === m)) s = 8e6;
      else s = this.history[moveFrom(m) * 128 + moveTo(m)];
      return [s, m];
    });
    scored.sort((a, b) => b[0] - a[0]);
    return scored.map((x) => x[1]);
  }

  // Only look at captures until the position is calm, so trades are not cut off half way.
  quiet(alpha, beta, ply) {
    this.tick();
    const game = this.game;
    const check = ply < 12 && game.inCheck();
    let stand = 0;
    if (!check) {
      stand = evaluate(game, this.thorough);
      if (stand >= beta) return stand;
      if (stand > alpha) alpha = stand;
      if (ply > 24) return alpha;
    }
    let played = 0;
    for (const m of this.order(game.pseudo(!check), 0, ply)) {
      // A capture that cannot lift the score back up is not worth following.
      if (this.thorough && !check && !movePromo(m) && stand + VALUE[(game.board[moveTo(m)] & 7) || PAWN] + 200 < alpha) continue;
      if (!game.make(m)) continue;
      played++;
      const score = -this.quiet(-beta, -alpha, ply + 1);
      game.undo();
      if (score >= beta) return score;
      if (score > alpha) alpha = score;
    }
    if (check && !played) return -MATE + ply;
    return alpha;
  }

  negamax(depth, alpha, beta, ply, canPass = true) {
    this.tick();
    const game = this.game;
    if (game.half >= 100 || game.repeats() > 1 || (game.half === 0 && game.insufficient())) return 0;
    const check = game.inCheck();
    if (check && ply < 20) depth++;
    if (depth <= 0) return this.quiet(alpha, beta, ply);

    const key = this.key();
    const hit = this.table.get(key);
    let first = 0;
    if (hit) {
      first = hit.move;
      if (hit.depth >= depth) {
        let s = hit.score;
        if (s > MATE_NEAR) s -= ply;
        if (s < -MATE_NEAR) s += ply;
        if (hit.flag === 0 || (hit.flag === 1 && s >= beta) || (hit.flag === 2 && s <= alpha)) return s;
      }
    }

    // Far ahead close to the end of a line: stop looking.
    if (this.thorough && !check && ply > 0 && depth <= 3 && Math.abs(beta) < MATE_NEAR) {
      const stand = evaluate(game, false);
      if (stand - 130 * depth >= beta) return stand;
    }

    // If passing the turn would still be good enough, this line is not worth a full look.
    if (this.thorough && canPass && !check && depth >= 3 && beta < MATE_NEAR && this.hasPieces()) {
      game.makeNull();
      const score = -this.negamax(depth - 3, -beta, -beta + 1, ply + 1, false);
      game.undoNull();
      if (score >= beta) return beta;
    }

    let best = -INF;
    let bestMove = 0;
    let played = 0;
    const low = alpha;
    for (const m of this.order(game.pseudo(), first, ply)) {
      if (!game.make(m)) continue;
      played++;
      let score;
      if (played === 1) {
        score = -this.negamax(depth - 1, -beta, -alpha, ply + 1);
      } else {
        const late = played > 4 && depth >= 3 && !check && !(moveFlags(m) & CAPTURE) && !movePromo(m) ? 1 : 0;
        score = -this.negamax(depth - 1 - late, -alpha - 1, -alpha, ply + 1);
        if (score > alpha && (late || score < beta)) score = -this.negamax(depth - 1, -beta, -alpha, ply + 1);
      }
      game.undo();
      if (score > best) { best = score; bestMove = m; }
      if (score > alpha) alpha = score;
      if (alpha >= beta) {
        if (!(moveFlags(m) & CAPTURE)) {
          const k = this.killers[ply] || (this.killers[ply] = [0, 0]);
          if (k[0] !== m) { k[1] = k[0]; k[0] = m; }
          this.history[moveFrom(m) * 128 + moveTo(m)] += depth * depth;
        }
        break;
      }
    }
    if (!played) return check ? -MATE + ply : 0;

    let stored = best;
    if (stored > MATE_NEAR) stored += ply;
    if (stored < -MATE_NEAR) stored -= ply;
    if (this.table.size > 300000) this.table.clear();
    this.table.set(key, { depth, score: stored, move: bestMove, flag: best >= beta ? 1 : best <= low ? 2 : 0 });
    return best;
  }

  key() {
    return (this.game.hi >>> 0) * 2097152 + (this.game.lo >>> 11);
  }

  // The moves the search expects, starting with `first`, read back out of what it remembered.
  follow(first, length) {
    const line = [];
    let m = first;
    while (m && line.length < length && this.game.legal().includes(m)) {
      line.push(m);
      this.game.make(m);
      if (this.game.repeats() > 1) break;
      m = this.table.get(this.key())?.move;
    }
    for (let i = 0; i < line.length; i++) this.game.undo();
    return line;
  }

  hasPieces() {
    const game = this.game;
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = game.board[sq];
      if (p && p >> 3 === game.turn && (p & 7) !== PAWN && (p & 7) !== KING) return true;
    }
    return false;
  }
}

function fromBook(game, bot) {
  const played = game.history.map((h) => uci(h.m));
  if (played.length >= bot.book) return 0;
  const next = [];
  for (const line of BOOK) {
    const moves = line.split(' ');
    if (moves.length > played.length && played.every((m, i) => moves[i] === m)) next.push(moves[played.length]);
  }
  if (!next.length) return 0;
  return game.findUci(next[Math.floor(Math.random() * next.length)]) || 0;
}

const distance = (a, b) => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 4) - (b >> 4)));

// Favourite openings, as a bot's own moves in order: first with White, then with Black.
const FAVOURITES = {
  ruyLopez: [
    ['e2e4', 'g1f3', 'f1b5', 'b5a4', 'e1g1'],
    ['e7e5', 'b8c6', 'a7a6', 'g8f6', 'f8e7', 'e8g8'],
  ],
  // Both bishops tucked in beside the knights, looking along the long diagonals.
  longDiagonals: [
    ['g2g3', 'f1g2', 'b2b3', 'c1b2', 'g1f3', 'e1g1'],
    ['g7g6', 'f8g7', 'b7b6', 'c8b7', 'g8f6', 'e8g8'],
  ],
  // The four-move checkmate, aimed at the pawn beside the king.
  fourMove: [
    ['e2e4', 'f1c4', 'd1h5', 'h5f7'],
    ['e7e5', 'f8c5', 'd8h4', 'h4f2'],
  ],
  friedLiver: [
    ['e2e4', 'g1f3', 'f1c4', 'f3g5', 'e4d5', 'g5f7', 'd1f3', 'b1c3'],
    ['e7e5', 'b8c6', 'g8f6', 'd7d5', 'f6d5', 'e8f7', 'f7e6', 'c6b4'],
  ],
};

// The next move of the bot's favourite opening, if it still makes sense on this board.
export function favouriteMove(game, bot) {
  const us = game.turn;
  const plan = FAVOURITES[bot.favourite]?.[us];
  if (!plan) return 0;
  // As Black the Ruy Lopez only exists after 1.e4.
  if (bot.favourite === 'ruyLopez' && us && !(game.history[0] && uci(game.history[0].m) === 'e2e4')) return 0;
  // Every move so far has to belong to the plan, in order; a step that was never possible may be passed over.
  let at = 0;
  for (let i = us; i < game.history.length; i += 2) {
    const k = plan.indexOf(uci(game.history[i].m), at);
    if (k < 0) return 0;
    at = k + 1;
  }
  const mine = (type, sq) => game.board[sq] === (type | (us << 3));
  const theirs = (type, sq) => game.board[sq] === (type | ((us ^ 1) << 3));
  for (const text of plan.slice(at, at + 2)) {
    const m = game.findUci(text);
    if (!m) continue;
    const to = moveTo(m);
    const takes = !!(moveFlags(m) & CAPTURE);
    const attackers = game.attackers(to, us ^ 1);
    let fits;
    if (text === 'f1b5') fits = !attackers.length && theirs(KNIGHT, 82); // a knight on c6 to lean on
    else if (text === 'b5a4') fits = theirs(PAWN, 80); // only when pushed by a6
    else if (text === 'a7a6') fits = theirs(BISHOP, 65);
    else if (text === 'f3g5') fits = !attackers.length && theirs(KNIGHT, 85) && theirs(PAWN, 101); // f6 and f7
    else if (text === 'd7d5') fits = theirs(KNIGHT, 70); // only to answer a knight on g5
    else if (['e4d5', 'f6d5', 'g5f7', 'e8f7'].includes(text)) fits = takes;
    else if (text === 'f7e6') fits = game.inCheck();
    else if (text === 'h5f7' || text === 'h4f2') { // only when it really is checkmate
      fits = takes && game.make(m);
      if (fits) {
        fits = game.status()?.type === 'checkmate';
        game.undo();
      }
    }
    else if (text === 'd1f3') {
      fits = game.make(m);
      if (fits) {
        fits = game.inCheck() && !game.attackers(to, us ^ 1).length;
        game.undo();
      }
    } else if (mine(PAWN, moveFrom(m))) fits = !attackers.some((sq) => theirs(PAWN, sq));
    else fits = !attackers.length;
    if (fits) return m;
  }
  return 0;
}

// Your last move, turned round to Black's side of the board or back: what a copying bot plays.
export function copiedMove(game, bot) {
  const last = game.history[game.history.length - 1];
  if (!bot.copies || !last || game.history.length >= bot.copies * 2 || game.inCheck()) return 0;
  const us = game.turn;
  const worth = (sq) => VALUE[game.board[sq] & 7];
  // No copying while there is something big to grab, or something of its own to rescue.
  if (game.legal().some((m) => moveFlags(m) & CAPTURE && worth(moveTo(m)) >= 300 && !game.attackers(moveTo(m), us ^ 1).length)) return 0;
  for (let sq = 0; sq < 120; sq++) {
    const p = game.board[sq];
    if (sq & 0x88 || !p || p >> 3 !== us || (p & 7) === PAWN || (p & 7) === KING) continue;
    const threats = game.attackers(sq, us ^ 1);
    if (threats.length && (!game.attackers(sq, us).length || threats.some((from) => worth(from) && worth(from) < worth(sq) - 30))) return 0;
  }
  const from = moveFrom(last.m) ^ 0x70, to = moveTo(last.m) ^ 0x70;
  const m = game.legal().find((move) => moveFrom(move) === from && moveTo(move) === to && !movePromo(move));
  if (!m) return 0;
  const danger = game.attackers(to, us ^ 1).length;
  const guarded = game.attackers(to, us).some((sq) => sq !== from);
  return !danger || ((game.board[from] & 7) === PAWN && guarded) ? m : 0;
}

// What a bot's temperament adds to a move, in hundredths of a pawn.
function temperament(game, m, style) {
  if (!style) return 0;
  const from = moveFrom(m), to = moveTo(m), us = game.turn;
  const type = game.board[from] & 7;
  if (style === 'push') return type === PAWN ? 60 : 0;
  if (style === 'castle') {
    if (moveFlags(m) & CASTLE) return 250;
    // Until the king has left home: bring the pieces in between out, and leave him and the rooks alone.
    if (game.kings[us] !== (us === WHITE ? 4 : 116)) return 0;
    if (type === KING || type === ROOK) return -90;
    return type === KNIGHT || type === BISHOP ? 45 : 0;
  }
  let bonus = 0;
  if (style === 'edge') return (to & 7) === 0 || (to & 7) === 7 ? 90 : 0;
  if (style === 'stroll') {
    if (moveFlags(m) & CASTLE) return -60;
    return type === KING ? 90 : 0;
  }
  if (style === 'queen') return type === QUEEN ? 45 : 0;
  if (style === 'centre') {
    // How many steps a square is from the four in the middle.
    const out = (sq) => Math.max(0, Math.abs((sq & 7) - 3.5) - 0.5) + Math.max(0, Math.abs((sq >> 4) - 3.5) - 0.5);
    return type === KING ? 0 : 12 * (out(from) - out(to)) + (out(to) === 0 ? 20 : 0);
  }
  if (style === 'knights') {
    if (type !== KNIGHT) return 0;
    // Extra for a square from which two or more big pieces are hit at once.
    let hits = 0;
    for (const step of KNIGHT_STEPS) {
      const sq = to + step;
      const target = sq & 0x88 ? 0 : game.board[sq];
      if (target && target >> 3 !== us && (target & 7) >= ROOK) hits++;
    }
    return 35 + (hits > 1 ? 60 : 0);
  }
  if (style === 'trade') {
    if (!(moveFlags(m) & CAPTURE)) return 0;
    // An even swap: what is taken is worth about the same as what takes it.
    return Math.abs(VALUE[game.board[to] & 7] - VALUE[type]) <= 30 ? 70 : 10;
  }
  if (style === 'attack') {
    const king = game.kings[us ^ 1];
    if (moveFlags(m) & CAPTURE) bonus += 30;
    if (type !== KING && type !== PAWN) bonus += 7 * (distance(from, king) - distance(to, king));
    if (game.make(m)) {
      if (game.inCheck()) bonus += 45;
      game.undo();
    }
  } else {
    if (moveFlags(m) & CASTLE) bonus += 60;
    const king = game.kings[us];
    if (type === PAWN && distance(from, king) === 1 && (king & 7) !== 4) bonus -= 30;
    if (type !== KING && game.attackers(to, us).filter((s) => s !== from).length) bonus += 10;
  }
  return bonus;
}

// Search deeper and deeper until the depth limit or the clock stops it. Returns the best move and its score.
function deepen(search, game, legal, maxDepth) {
  let pick = search.order(legal, 0, 0)[0];
  let score = 0;
  const length = game.history.length;
  try {
    for (let depth = 1; depth <= maxDepth; depth++) {
      let alpha = -INF;
      for (const m of search.order(legal, pick, 0)) {
        game.make(m);
        let value;
        if (alpha === -INF) value = -search.negamax(depth - 1, -INF, INF, 1);
        else {
          value = -search.negamax(depth - 1, -alpha - 1, -alpha, 1);
          if (value > alpha) value = -search.negamax(depth - 1, -INF, -alpha, 1);
        }
        game.undo();
        if (value > alpha) { alpha = value; pick = m; score = value; }
      }
      score = alpha;
      if (Math.abs(alpha) > MATE_NEAR) break;
    }
  } catch (error) {
    if (!(error instanceof TimeUp)) throw error;
    while (game.history.length > length) {
      if (game.history[game.history.length - 1].m) game.undo();
      else game.undoNull();
    }
  }
  return { move: pick, score };
}

// Choose among moves, favouring higher values; the larger `spread` is, the less it matters.
function sample(list, value, spread) {
  const top = Math.max(...list.map(value));
  const weights = list.map((item) => Math.exp((value(item) - top) / spread));
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) {
    r -= weights[i];
    if (r <= 0) return list[i];
  }
  return list[list.length - 1];
}

// A move the way a person of the bot's strength would find it: usually sensible, sometimes careless.
function humanMove(game, bot, legal, search) {
  const skill = bot.skill;
  const moves = [];
  let best = -INF;
  const length = game.history.length;
  try {
    for (const m of search.order(legal, 0, 0)) {
      const flavour = temperament(game, m, bot.style);
      game.make(m);
      // `looks` is the first impression (no thought for the reply); `score` is what the move is really worth.
      let looks = game.inCheck() ? 40 : 0;
      looks += -evaluate(game, false) + flavour;
      // Moves far worse than the best one so far need no exact number.
      const score = -search.negamax(Math.max(0, bot.depth - 1), -INF, best === -INF ? INF : -(best - 800), 1);
      game.undo();
      best = Math.max(best, score);
      moves.push({ m, score, looks, flavour });
    }
  } catch (error) {
    if (!(error instanceof TimeUp)) throw error;
    while (game.history.length > length) {
      if (game.history[game.history.length - 1].m) game.undo();
      else game.undoNull();
    }
    if (!moves.length) return legal[0];
  }

  const mate = moves.find((c) => c.score > MATE_NEAR);
  if (mate && Math.random() < skill.mate) return mate.m;

  // Almost anyone takes straight back, and sometimes a free piece goes unnoticed.
  const last = game.history[game.history.length - 1];
  const back = last && last.captured ? moveTo(last.m) : -1;
  const retake = moves.find((c) => moveTo(c.m) === back && c.score >= best - 60);
  if (retake && Math.random() > skill.miss / 2) return retake.m;
  let pool = moves.filter((c) => c !== mate);
  if (Math.random() < skill.miss) {
    const quiet = pool.filter((c) => !(moveFlags(c.m) & CAPTURE));
    if (quiet.length) pool = quiet;
  }
  if (!pool.length) pool = moves;
  const top = Math.max(...pool.map((c) => Math.min(c.score, 1500)));
  const loss = (c) => top - Math.min(c.score, 1500);

  const roll = Math.random();
  let band = [];
  if (roll < skill.blunder) band = pool.filter((c) => loss(c) >= 180 && loss(c) <= 700);
  if (!band.length && roll < skill.blunder + skill.slip) band = pool.filter((c) => loss(c) >= 50 && loss(c) < 220);
  // A mistake is a move that looked tempting.
  if (band.length) return sample(band, (c) => c.looks, 90).m;
  return sample(pool.filter((c) => loss(c) < 120), (c) => c.flavour - loss(c), skill.loose).m;
}

// Pick the move a bot would play. `game` must have been built from the starting position.
// `budget` is how long it may think, when its clock is short.
export function chooseMove(game, botId, budget) {
  const bot = BOTS[botId];
  let legal = game.legal();
  // A bot that does not believe in en passant only takes that way when it has no other move.
  if (bot.noPassant) {
    const others = legal.filter((m) => !(moveFlags(m) & EP));
    if (others.length) legal = others;
  }
  if (legal.length < 2) return legal[0] || 0;
  const booked = favouriteMove(game, bot) || fromBook(game, bot) || copiedMove(game, bot);
  if (booked) return booked;

  const time = Math.min(bot.time, budget || bot.time);
  const search = new Search(game, !!bot.thorough, performance.now() + time);
  return bot.skill ? humanMove(game, bot, legal, search) : deepen(search, game, legal, bot.depth).move;
}

/* The analysis board's look at a position: the best few moves, each with its own score and line, searched one
   move deeper at a time. `report` is called after every depth with { depth, score, lines: [{ move, score, line }] }.
   Scores are from White's side. */
export function explore(game, count, time, report) {
  const sign = game.turn === WHITE ? 1 : -1;
  const over = game.status();
  if (over) return report({ depth: 99, score: over.type === 'checkmate' ? -sign * MATE : 0, lines: [] });
  const search = new Search(game, true, performance.now() + time);
  let order = search.order(game.legal(), 0, 0);
  const length = game.history.length;
  try {
    for (let depth = 1; depth <= 40; depth++) {
      const best = [];
      for (const m of order) {
        game.make(m);
        // Once there are enough moves, another only needs an exact score if it beats the last of them.
        const floor = best.length < count ? -INF : best[best.length - 1].score;
        let score;
        if (floor === -INF) score = -search.negamax(depth - 1, -INF, INF, 1);
        else {
          score = -search.negamax(depth - 1, -floor - 1, -floor, 1);
          if (score > floor) score = -search.negamax(depth - 1, -INF, -floor, 1);
        }
        game.undo();
        if (score > floor) {
          best.push({ m, score });
          best.sort((a, b) => b.score - a.score);
          if (best.length > count) best.pop();
        }
      }
      order = [...best.map((b) => b.m), ...order.filter((m) => !best.some((b) => b.m === m))];
      const lines = best.map(({ m, score }) => ({ move: m, score: score * sign, line: search.follow(m, 10) }));
      report({ depth, score: lines[0].score, lines });
      // A forced mate will not change by looking further.
      if (depth >= 8 && Math.abs(best[0].score) > MATE_NEAR) break;
    }
  } catch (error) {
    if (!(error instanceof TimeUp)) throw error;
    while (game.history.length > length) {
      if (game.history[game.history.length - 1].m) game.undo();
      else game.undoNull();
    }
  }
}

// How good a position is (from White's side, hundredths of a pawn) and the best move in it.
export function analyse(game, time) {
  const sign = game.turn === WHITE ? 1 : -1;
  const legal = game.legal();
  if (!legal.length) return { score: game.inCheck() ? -sign * MATE : 0, move: 0 };
  if (game.insufficient() || game.half >= 100 || game.repeats() >= 3) return { score: 0, move: legal[0] };
  const search = new Search(game, true, performance.now() + time);
  const found = deepen(search, game, legal, 30);
  return { score: found.score * sign, move: found.move, line: search.follow(found.move, 6) };
}
