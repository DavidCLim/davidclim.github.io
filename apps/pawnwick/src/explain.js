// Game Review's reasons: why a move was good or bad, in a sentence. Everything said here is read off the board
// and the engine's expected moves, so nothing is guessed: if there is no clear reason, it says what the reply is.

import { Game, WHITE, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, CAPTURE, CASTLE, moveFrom, moveTo, movePromo, moveFlags, sqName } from './rules.js?v=134';

const NEAR = 99000; // scores past this are forced mates
const NAMES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
const WORTH = [0, 1, 3, 3, 5, 9, 100];
const SIDES = ['White', 'Black'];
const BAD = ['inaccuracy', 'mistake', 'blunder'];

const mateIn = (score) => Math.ceil((100000 - Math.abs(score)) / 2);

// "a knight", "two pawns", "a rook and a pawn"
function describe(types) {
  const count = new Map();
  for (const type of [...types].sort((a, b) => b - a)) count.set(type, (count.get(type) || 0) + 1);
  const words = [...count].map(([type, n]) => (n > 1 ? `${['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][n]} ${NAMES[type]}s`
    : `${type === QUEEN ? 'the' : 'a'} ${NAMES[type]}`));
  return words.length < 2 ? words[0] || '' : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;
}

/* Plays `line` from here and counts what changes hands, as the first mover sees it, stopping where the
   exchanges have settled. The board is left as it was. */
function trade(game, line) {
  const side = game.turn;
  const plies = [];
  for (const text of line.slice(0, 9)) {
    const m = game.findUci(text);
    if (!m) break;
    const mine = game.turn === side;
    const capture = !!(moveFlags(m) & CAPTURE);
    game.make(m);
    plies.push({ mine, capture, to: moveTo(m), taken: game.history.at(-1).captured & 7, promo: movePromo(m) });
  }
  const last = plies.at(-1);
  const open = !!last?.capture && game.legal().some((m) => moveTo(m) === last.to);
  for (let i = 0; i < plies.length; i++) game.undo();

  // Quiet points: nothing is waiting to be taken back.
  const quiet = [];
  for (let k = 1; k <= plies.length; k++) if (k === plies.length ? !open : !plies[k].capture) quiet.push(k);
  const end = quiet.find((k) => k >= 5) ?? quiet.at(-1) ?? 0;

  const won = [];
  const lost = [];
  let extra = 0; // what promotions add
  for (const ply of plies.slice(0, end)) {
    if (ply.taken) (ply.mine ? won : lost).push(ply.taken);
    if (ply.promo) extra += (ply.mine ? 1 : -1) * (WORTH[ply.promo] - 1);
  }
  // Like for like cancels out (a knight for a bishop counts as even).
  for (let i = won.length - 1; i >= 0; i--) {
    const at = lost.findIndex((type) => WORTH[type] === WORTH[won[i]]);
    if (at >= 0) {
      lost.splice(at, 1);
      won.splice(i, 1);
    }
  }
  const sum = (list) => list.reduce((total, type) => total + WORTH[type], 0);
  return { net: sum(won) - sum(lost) + extra, won, lost, settled: end > 0 };
}

// Whether, whatever the side to move does, the piece on `from` can still win something next.
function inescapable(game, from) {
  const worth = WORTH[game.board[from] & 7];
  return game.legal().every((answer) => {
    game.make(answer);
    const still = game.legal().some((m) => {
      if (moveFrom(m) !== from || !(moveFlags(m) & CAPTURE)) return false;
      const victim = WORTH[game.board[moveTo(m)] & 7];
      game.make(m);
      const retaken = game.legal().some((r) => moveTo(r) === moveTo(m));
      game.undo();
      return victim > worth || !retaken;
    });
    game.undo();
    return still;
  });
}

// The pieces of `color` (to move) that the piece on `from` forks: two or more, one of which must fall.
function forked(game, from, color) {
  const forker = game.board[from] & 7;
  const hit = [];
  for (let sq = 0; sq < 120; sq++) {
    const piece = sq & 0x88 ? 0 : game.board[sq];
    if (!piece || piece >> 3 !== color || !game.attackers(sq, color ^ 1).includes(from)) continue;
    const type = piece & 7;
    if (type === KING || WORTH[type] > WORTH[forker] || (type !== PAWN && !game.attackers(sq, color).length)) hit.push(type);
  }
  // Only a fork if the forking piece cannot simply be taken by something cheaper.
  const takers = game.attackers(from, color);
  const safe = !takers.some((sq) => WORTH[game.board[sq] & 7] <= WORTH[forker]) && (!takers.length || game.attackers(from, color ^ 1).length > 0);
  return hit.length > 1 && safe && inescapable(game, from) ? hit.sort((a, b) => b - a) : null;
}

// Something true and worth knowing about a weak move that loses nothing at once.
function habit(game, m, ply, moves) {
  const from = moveFrom(m), to = moveTo(m), us = game.turn;
  const type = game.board[from] & 7;
  const rights = us === WHITE ? 3 : 12;
  if (type === KING && !(moveFlags(m) & CASTLE) && game.castling & rights && !game.inCheck()) return 'It gives up the right to castle.';
  if (moveFlags(m) & CAPTURE) return '';
  const attacked = game.attackers(from, us ^ 1).length > 0;
  if (type === QUEEN && ply <= 12 && !attacked) return 'It brings the queen out early, where it can be chased.';
  if (type === KNIGHT && ((to & 7) === 0 || (to & 7) === 7)) return 'A knight on the edge of the board reaches fewer squares.';
  if ((type === KNIGHT || type === BISHOP) && ply <= 20 && !attacked
    && moves.slice(0, ply - 1).some((text, i) => i % 2 === us && text.slice(2, 4) === sqName(from))) {
    return `It moves the same ${NAMES[type]} again instead of bringing out a new piece.`;
  }
  const king = game.kings[us];
  const home = us === WHITE ? 0 : 7;
  if (type === PAWN && king >> 4 === home && [1, 2, 6].includes(king & 7) && Math.abs((from & 7) - (king & 7)) <= 1 && Math.abs((from >> 4) - home) === 1) {
    return 'It loosens the pawns in front of the king.';
  }
  return '';
}

/* `moves`: the game so far; `ply`: which move (1 is White's first); `before` and `after`: the engine's answer
   { score (White's side), best, line } for the positions either side of it; `kind`: the verdict on the move.
   Answers { text, saidBest }: saidBest when the sentence already names the best move. */
export function explain({ moves, ply, before, after, kind }) {
  const say = (text, saidBest = false) => ({ text, saidBest });
  if (kind === 'book' || !before || !after) return say('');
  const game = new Game();
  for (const text of moves.slice(0, ply - 1)) game.make(game.findUci(text));
  const played = game.findUci(moves[ply - 1]);
  if (!played) return say('');

  const us = game.turn;
  const them = us ^ 1;
  const sign = us === WHITE ? 1 : -1;
  const had = before.score * sign;
  const has = after.score * sign;
  const bad = BAD.includes(kind);
  const best = before.best && before.best !== moves[ply - 1] ? game.findUci(before.best) : 0;
  const bestSan = best ? game.san(best) : '';
  const previous = game.history.at(-1);
  const retakes = (m) => !!(previous?.captured && m && moveTo(m) === moveTo(previous.m));

  // What the move and the engine's answer to it do with the material.
  const mine = trade(game, [moves[ply - 1], ...(after.line || [])]);
  const theirs = best ? trade(game, before.line?.[0] === before.best ? before.line : [before.best]) : null;
  const threatened = new Set(game.threats(us).map((threat) => threat.to));
  const early = bad ? habit(game, played, ply, moves) : '';
  const recapture = retakes(played);

  game.make(played);
  if (!game.legal().length && game.inCheck()) return say('It is checkmate.');
  const reply = after.line?.[0] ? game.findUci(after.line[0]) : 0;
  const replySan = reply ? game.san(reply) : '';

  // Mates come before anything about pieces.
  if (has <= -NEAR) {
    if (had <= -NEAR) return say('');
    const n = mateIn(has);
    if (n <= 1) return say(replySan ? `It allows checkmate in one: ${replySan}.` : 'It allows checkmate in one.');
    return say(`It lets ${SIDES[them]} force checkmate in ${n}${replySan ? `, starting with ${replySan}` : ''}.`);
  }
  if (had >= NEAR && has < NEAR) {
    if (mateIn(had) <= 1 && bestSan) return say(`${SIDES[us]} could have given checkmate with ${bestSan}.`, true);
    return say(`${SIDES[us]} had a checkmate in ${mateIn(had)}${bestSan ? `, starting with ${bestSan}` : ''}.`, !!bestSan);
  }
  if (has >= NEAR) return say(`It forces checkmate in ${mateIn(has)}.`);

  if (!bad) {
    const fork = forked(game, moveTo(played), them);
    if (fork && mine.net > 0) return say(`It forks the ${NAMES[fork[0]]} and the ${NAMES[fork[1]]}.`);
    if (recapture) return say('');
    // Only a capture is said to win something: what a quiet move leads to later is not its doing alone.
    if (moveFlags(game.history.at(-1).m) & CAPTURE && mine.settled && mine.net > 0 && mine.won.length) return say(`It wins ${describe(mine.won)}.`);
    return say('');
  }

  if (mine.settled && mine.net < 0 && reply) {
    const to = moveTo(reply);
    const victim = game.board[to] & 7;
    const attacker = game.board[moveFrom(reply)] & 7;
    const takes = !!(moveFlags(reply) & CAPTURE);
    game.make(reply);
    const fork = forked(game, to, us);
    game.undo();
    const forks = fork && `It allows ${replySan}, which forks the ${NAMES[fork[0]]} and the ${NAMES[fork[1]]}.`;
    // A fork that hits more than the reply takes on the way is the bigger news.
    if (fork && (!takes || WORTH[fork[1]] > WORTH[victim])) return say(forks);
    if (takes && moveFlags(played) & CAPTURE && mine.won.length && mine.lost.length) {
      return say(`It gives up ${describe(mine.lost)} for ${describe(mine.won)}, starting with ${replySan}.`);
    }
    if (victim && takes) {
      game.make(reply);
      const defended = game.legal().some((m) => moveTo(m) === to);
      game.undo();
      // A piece left loose is the reason, even if more goes later. A pawn is only the reason if it is all that goes.
      if (!defended && (WORTH[victim] === -mine.net || (WORTH[victim] >= 3 && -mine.net > WORTH[victim]))) {
        if (to === moveTo(played)) return say(`The ${NAMES[victim]} on ${sqName(to)} can simply be taken: ${replySan}.`);
        return say(threatened.has(to) ? `It does not save the ${NAMES[victim]} on ${sqName(to)}: ${replySan} takes it.`
          : `It leaves the ${NAMES[victim]} on ${sqName(to)} undefended, and ${replySan} takes it.`);
      }
      if (WORTH[attacker] < WORTH[victim]) return say(`The ${NAMES[victim]} on ${sqName(to)} can be taken by a ${NAMES[attacker]}: ${replySan}.`);
    }
    if (forks) return say(forks);
    if (mine.lost.length) {
      return say(mine.won.length ? `It gives up ${describe(mine.lost)} for ${describe(mine.won)}, starting with ${replySan}.`
        : `It loses ${describe(mine.lost)}, starting with ${replySan}.`);
    }
  }

  if (theirs?.settled && theirs.net > Math.max(0, mine.net)) {
    if (retakes(best)) return say(`${SIDES[us]} needed to take back with ${bestSan}.`, true);
    if (theirs.won.length) return say(`${SIDES[us]} could have won ${describe(theirs.won)} with ${bestSan}.`, true);
  }

  if (early) return say(early);
  if (!reply) return say('');
  if (/[+#]$/.test(replySan)) return say(`It allows ${replySan}, a check.`);
  const taken = moveFlags(reply) & CAPTURE ? game.board[moveTo(reply)] & 7 : 0;
  return say(`${SIDES[them]}'s best answer is ${replySan}${taken ? `, taking the ${NAMES[taken]}` : ''}.`);
}
