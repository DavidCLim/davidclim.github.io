// Chess rules: board, legal moves, game endings and notation.
// Squares use the 0x88 layout: square = rank * 16 + file, rank 0 is White's back rank.
// A piece is type | colour << 3, and 0 is an empty square.

export const WHITE = 0, BLACK = 1;
export const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6, JESTER = 7;
export const CAPTURE = 1, EP = 2, CASTLE = 4, DOUBLE = 8;
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const KNIGHT_STEPS = [31, 33, 14, 18, -31, -33, -14, -18];
export const KING_STEPS = [1, -1, 16, -16, 15, 17, -15, -17];
export const DIAGONALS = [15, 17, -15, -17];
export const STRAIGHTS = [1, -1, 16, -16];
const LETTERS = ['', '', 'N', 'B', 'R', 'Q', 'K', 'J'];

/* Fuse Chess: what two kinds of piece make together, as [main, other half], or null if they cannot be fused. A king
   never fuses, and a fusion has to add a move neither had alone. A bishop and a rook make a plain queen. So the other
   half is only ever a pawn or a knight. */
export function fuseOf(a, b) {
  if (!a || !b || a === b || a === KING || b === KING) return null;
  const main = Math.max(a, b), other = Math.min(a, b);
  if (main === QUEEN) return other === KNIGHT ? [QUEEN, KNIGHT] : null;
  if (main === ROOK && other === BISHOP) return [QUEEN, 0];
  return [main, other];
}

export const moveFrom = (m) => m & 127;
export const moveTo = (m) => (m >>> 7) & 127;
export const movePromo = (m) => (m >>> 14) & 7;
export const moveFlags = (m) => (m >>> 17) & 15;
// In Duck Chess a move also says where the duck goes, or -1 if it does not (yet).
export const moveDuck = (m) => ((m >>> 21) & 127) - 1;
export const withDuck = (m, sq) => (m & 0x1fffff) | ((sq + 1) << 21);
const pack = (from, to, promo = 0, flags = 0) => from | (to << 7) | (promo << 14) | (flags << 17);

export const sqName = (s) => 'abcdefgh'[s & 7] + ((s >> 4) + 1);
export const sqFrom = (n) => (n.charCodeAt(1) - 49) * 16 + n.charCodeAt(0) - 97;
// King of the Hill's four middle squares.
export const HILL = ['d4', 'e4', 'd5', 'e5'].map(sqFrom);
// Hot Potato: how many moves (both sides' together) it has once lit, and which piece it would sooner jump to.
export const FUSE = 8;
const SPUD_WORTH = [0, 1, 3, 3, 5, 9, 0];
// Raccoon Chess: which lost piece the raccoon gives back first, by kind (a bishop before a knight).
const PRIZED = [0, 1, 3, 4, 5, 9, 0, 0];
// Jester Chess: the home squares of the knights and bishops, for White then Black. The first of them to move leaves
// its side's jester behind.
export const JESTER_HOMES = [['b1', 'c1', 'f1', 'g1'], ['b8', 'c8', 'f8', 'g8']].map((list) => list.map(sqFrom));
// Immortal Snail Chess: where White's snail and Black's start, how often they crawl, and how (a king's step).
export const SNAIL_HOMES = [sqFrom('a5'), sqFrom('a4')];
export const CRAWL = 3;
export const snailStep = (at, to) => at + Math.sign((to >> 4) - (at >> 4)) * 16 + Math.sign((to & 7) - (at & 7));
export const kingSteps = (a, b) => Math.max(Math.abs((a >> 4) - (b >> 4)), Math.abs((a & 7) - (b & 7)));
export const uci = (m) => sqName(moveFrom(m)) + sqName(moveTo(m)) + (movePromo(m) ? LETTERS[movePromo(m)].toLowerCase() : '') + (moveDuck(m) < 0 ? '' : `@${sqName(moveDuck(m))}`);

let seed = 0x2545f491;
const random = () => {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return seed | 0;
};
const table = (n) => Int32Array.from({ length: n }, random);
const Z_PIECE = [table(16 * 128), table(16 * 128)];
const Z_SIDE = [random(), random()];
const Z_CASTLE = [table(16), table(16)];
const Z_EP = [table(8), table(8)];
const Z_ICE = [table(128), table(128)];
const Z_DUCK = [table(128), table(128)];
const Z_SNAIL = [[table(128), table(128)], [table(128), table(128)]]; // by whose snail it is
const Z_PHASE = [[table(3), table(3)], [table(3), table(3)]]; // how far each side is from its next crawl
const Z_MIMIC = [table(8), table(8)]; // what the jester of the side to move is copying
const Z_POTATO = [table(128), table(128)];
const Z_FUSE = [table(16), table(16)];
const Z_COON = [table(128), table(128)];
const Z_EXTRA = [table(8 * 128), table(8 * 128)]; // the other half of a fused piece

// Which castling rights survive a move touching each square.
const KEEP = new Uint8Array(128).fill(15);
KEEP[0] = 13; KEEP[4] = 12; KEEP[7] = 14;
KEEP[112] = 7; KEEP[116] = 3; KEEP[119] = 11;

export class Game {
  /* `ice` is the pieces that start frozen: they cannot move or give check until they thaw, though they can be taken.
     Each is { sq: 'd1', after: n } to thaw once its side has made n moves, or { sq: 'd1', crossed: true } to thaw
     once one of its side's pawns is over the middle. A piece thaws straight after its own side's move, so a check it
     gives is always one the other side can answer.

     `variant` is '', 'duck', 'hill', 'snail', 'jester', 'potato', 'raccoon' or 'fuse'.
     Fuse Chess: a piece moved onto another of its own (neither a king, nor already fused) becomes one with it, and
     moves as either. `board` holds the main half and `extra` the other, which is a pawn or a knight. A pawn half steps
     one square on or takes diagonally; it never promotes, and has no double step or en passant.
     Duck Chess: after every move the duck goes to an empty square, where nothing can land or pass (knights jump it).
     There is no check: a game is won by taking the king, and a side with no move at all wins.
     King of the Hill: chess as usual, and a king that reaches a middle square wins too.
     Immortal Snail Chess: each side has a snail after its king. After every third move that side makes, its snail
     crawls one square closer. Whatever is in the way is destroyed, and a king it reaches dies there and then. A snail
     cannot be taken, and nothing moves onto it or through it, though knights jump past.
     Jester Chess: when a side first moves a knight or bishop from home, its jester appears on the square left behind.
     A jester moves like the piece the other side moved last (`mimic`), so a move may not be made if their jester,
     copying it, could then reach your king. A jester that moves passes on the shape it was using.
     Hot Potato: the first piece to take something picks the potato up. When its holder moves next to an enemy piece
     it jumps to that piece, and whoever takes the holder gets it (a king puts it out). After FUSE moves the holder and
     everything next to it are destroyed, and the next take lights another. Kings never hold it.
     Raccoon Chess: after a take, a raccoon turns up on the empty middle square nearest to it (never where it would
     block a check). It is in the way like a duck. Taking it, which only a side that has lost something can do, brings
     that side's best lost piece back to where it started, and sends the raccoon off until the next take. */
  constructor(fen = START, ice = null, variant = '') {
    this.ice = ice;
    this.ducky = variant === 'duck';
    this.hill = variant === 'hill';
    this.snaily = variant === 'snail';
    this.jesty = variant === 'jester';
    this.spicy = variant === 'potato';
    this.raccoony = variant === 'raccoon';
    this.fusey = variant === 'fuse';
    this.load(fen);
  }

  freeze(sq, on) {
    if (this.frozen[sq] === on) return;
    this.frozen[sq] = on;
    this.iced += on ? 1 : -1;
    this.lo ^= Z_ICE[0][sq];
    this.hi ^= Z_ICE[1][sq];
  }

  // The squares with a frozen piece on them.
  frozenSquares() {
    const out = [];
    if (this.iced) for (let sq = 0; sq < 120; sq++) if (this.frozen[sq]) out.push(sq);
    return out;
  }

  load(fen) {
    const [rows, turn, castling, ep, half, full] = fen.split(' ');
    this.board = new Uint8Array(128);
    this.extra = new Uint8Array(128); // the other half of a fused piece on a square, or 0
    this.kings = [0, 0];
    this.history = [];
    this.lo = 0;
    this.hi = 0;
    this.frozen = new Uint8Array(128);
    this.iced = 0;
    this.made = [0, 0]; // moves made by each side
    this.mimic = 0; // the kind of piece the jester of the side to move is copying
    this.jesters = [-1, -1]; // where each jester is, or -1
    this.spawned = [false, false]; // whether each side's jester has arrived yet
    this.potato = -1; // the square of the piece holding it, or -1
    this.fuse = 0; // and how many moves it has left
    this.raccoon = -1; // where the raccoon is sitting, or -1
    this.lost = [[], []]; // what each side has lost and the raccoon can give back, as { type, home }
    this.home = new Uint8Array(128); // for the piece on a square: the square it started on
    this.born = new Uint8Array(128); // and what it started as, so a promoted piece comes back a pawn
    this.duck = -1; // not on the board until White has moved
    this.snails = this.snaily ? [...SNAIL_HOMES] : null;
    if (this.snaily) for (const color of [WHITE, BLACK]) { this.hashSnail(color, this.snails[color]); this.hashPhase(color, 0); }
    rows.split('/').forEach((row, i) => {
      let file = 0;
      for (const ch of row) {
        if (ch >= '1' && ch <= '8') { file += Number(ch); continue; }
        const type = ' pnbrqkj'.indexOf(ch.toLowerCase());
        const color = ch === ch.toLowerCase() ? BLACK : WHITE;
        const sq = (7 - i) * 16 + file++;
        this.set(sq, type | (color << 3));
        this.home[sq] = sq;
        this.born[sq] = type;
        if (type === KING) this.kings[color] = sq;
        if (type === JESTER) { this.jesters[color] = sq; this.spawned[color] = true; }
      }
    });
    this.turn = turn === 'b' ? BLACK : WHITE;
    this.castling = 0;
    for (const [ch, bit] of [['K', 1], ['Q', 2], ['k', 4], ['q', 8]]) if ((castling || '').includes(ch)) this.castling |= bit;
    this.ep = ep && ep !== '-' ? sqFrom(ep) : -1;
    this.half = Number(half || 0);
    this.full = Number(full || 1);
    if (this.turn === BLACK) this.flipSideHash();
    this.lo ^= Z_CASTLE[0][this.castling];
    this.hi ^= Z_CASTLE[1][this.castling];
    this.hashEp();
    this.thaws = [];
    for (const each of this.ice || []) {
      const sq = sqFrom(each.sq);
      if (!this.board[sq]) continue;
      this.freeze(sq, 1);
      this.thaws.push({ ...each, at: sq, color: this.board[sq] >> 3 });
    }
  }

  crossed(color) {
    const pawn = PAWN | (color << 3);
    for (let sq = 0; sq < 120; sq++) if (!(sq & 0x88) && this.board[sq] === pawn && (color === WHITE ? sq >> 4 >= 4 : sq >> 4 <= 3)) return true;
    return false;
  }

  // Put a piece (or 0) on a square, keeping the position hash up to date.
  set(sq, piece) {
    const old = this.board[sq];
    if (old) { this.lo ^= Z_PIECE[0][old * 128 + sq]; this.hi ^= Z_PIECE[1][old * 128 + sq]; }
    if (piece) { this.lo ^= Z_PIECE[0][piece * 128 + sq]; this.hi ^= Z_PIECE[1][piece * 128 + sq]; }
    this.board[sq] = piece;
  }

  // The other half of a fused piece (or 0), keeping the hash up to date.
  setExtra(sq, type) {
    const old = this.extra[sq];
    if (old) { this.lo ^= Z_EXTRA[0][old * 128 + sq]; this.hi ^= Z_EXTRA[1][old * 128 + sq]; }
    if (type) { this.lo ^= Z_EXTRA[0][type * 128 + sq]; this.hi ^= Z_EXTRA[1][type * 128 + sq]; }
    this.extra[sq] = type;
  }

  // The board as it is drawn and counted: a fused piece carries its other half in the higher bits.
  pieces() {
    const out = this.board.slice();
    if (this.fusey) for (let sq = 0; sq < 120; sq++) if (this.extra[sq]) out[sq] |= this.extra[sq] << 4;
    return out;
  }

  // Whether the side to move would be fusing two of its own pieces with this move.
  merges(m) {
    const target = this.board[moveTo(m)];
    return this.fusey && !!target && target >> 3 === this.turn;
  }

  flipSideHash() {
    this.lo ^= Z_SIDE[0];
    this.hi ^= Z_SIDE[1];
  }

  hashEp() {
    if (this.ep < 0) return;
    this.lo ^= Z_EP[0][this.ep & 7];
    this.hi ^= Z_EP[1][this.ep & 7];
  }

  attacked(sq, by, as = 0) {
    if (as && this.jesterReaches(sq, by, as)) return true;
    const board = this.board;
    const color = by << 3;
    const back = by === WHITE ? -16 : 16;
    const frozen = this.frozen;
    const [a = -1, b = -1] = this.snails || []; // a snail is a wall
    const coon = this.raccoon; // and so is a raccoon
    const extra = this.extra;
    for (const s of [sq + back - 1, sq + back + 1]) if (!(s & 0x88) && (board[s] === (PAWN | color) || (extra[s] === PAWN && board[s] >> 3 === by)) && !frozen[s]) return true;
    for (const d of KNIGHT_STEPS) { const s = sq + d; if (!(s & 0x88) && (board[s] === (KNIGHT | color) || (extra[s] === KNIGHT && board[s] >> 3 === by)) && !frozen[s]) return true; }
    for (const d of KING_STEPS) { const s = sq + d; if (!(s & 0x88) && board[s] === (KING | color) && !frozen[s]) return true; }
    for (const d of DIAGONALS) {
      for (let s = sq + d; !(s & 0x88) && s !== a && s !== b && s !== coon; s += d) {
        const p = board[s];
        if (!p) continue;
        if ((p === (BISHOP | color) || p === (QUEEN | color)) && !frozen[s]) return true;
        break;
      }
    }
    for (const d of STRAIGHTS) {
      for (let s = sq + d; !(s & 0x88) && s !== a && s !== b && s !== coon; s += d) {
        const p = board[s];
        if (!p) continue;
        if ((p === (ROOK | color) || p === (QUEEN | color)) && !frozen[s]) return true;
        break;
      }
    }
    return false;
  }

  // Whether the `by` jester, moving like a piece of type `as`, could take on a square.
  jesterReaches(sq, by, as) {
    const from = this.jesters[by];
    if (from < 0 || this.board[from] !== (JESTER | (by << 3))) return false;
    const gap = sq - from;
    if (as === PAWN) {
      const ahead = by === WHITE ? 16 : -16;
      return gap === ahead - 1 || gap === ahead + 1;
    }
    if (as === KNIGHT) return KNIGHT_STEPS.includes(gap);
    if (as === KING) return KING_STEPS.includes(gap);
    const steps = as === BISHOP ? DIAGONALS : as === ROOK ? STRAIGHTS : KING_STEPS;
    return steps.some((d) => {
      for (let s = from + d; !(s & 0x88); s += d) {
        if (s === sq) return true;
        if (this.board[s]) break;
      }
      return false;
    });
  }

  // Whether a piece has a move (to `to`, if given) that is refused only because of the other side's jester.
  barred(from, to = -1) {
    if (!this.jesty) return false;
    const them = this.turn ^ 1;
    return this.pseudo().some((m) => {
      if (moveFrom(m) !== from || (to >= 0 && moveTo(m) !== to)) return false;
      if (this.make(m)) {
        this.undo();
        return false;
      }
      const at = this.jesters[them];
      this.jesters[them] = -1;
      const fine = this.make(m);
      if (fine) this.undo();
      this.jesters[them] = at;
      return fine;
    });
  }

  putDuck(sq) {
    if (this.duck >= 0) { this.lo ^= Z_DUCK[0][this.duck]; this.hi ^= Z_DUCK[1][this.duck]; }
    if (sq >= 0) { this.lo ^= Z_DUCK[0][sq]; this.hi ^= Z_DUCK[1][sq]; }
    this.duck = sq;
  }

  setRaccoon(sq) {
    if (this.raccoon >= 0) { this.lo ^= Z_COON[0][this.raccoon]; this.hi ^= Z_COON[1][this.raccoon]; }
    if (sq >= 0) { this.lo ^= Z_COON[0][sq]; this.hi ^= Z_COON[1][sq]; }
    this.raccoon = sq;
  }

  // Where a lost piece can come back to: the square it started on, or the nearest free one in that row (or, if the
  // whole row is full, in the row in front). -1 if there is none.
  seat(color, home) {
    const file = home & 7;
    for (const row of [home - file, home - file + (color === WHITE ? 16 : -16)]) {
      for (const d of [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6, -7, 7]) {
        const sq = row + file + d;
        if (file + d >= 0 && file + d <= 7 && !(sq & 0x88) && !this.board[sq] && sq !== this.raccoon) return sq;
      }
    }
    return -1;
  }

  // What a side would get back by catching the raccoon, as { type, home, sq, index }, or null.
  prize(color = this.turn) {
    let best = null;
    for (let i = this.lost[color].length - 1; i >= 0; i--) {
      const each = this.lost[color][i];
      if (best && PRIZED[each.type] <= PRIZED[best.type]) continue;
      const sq = this.seat(color, each.home);
      if (sq >= 0) best = { type: each.type, home: each.home, sq, index: i };
    }
    return best;
  }

  // A take has just been made, so the raccoon turns up, for whoever lost the piece to have the first go at.
  arrive(at) {
    const loser = this.turn; // the turn has already passed
    const away = (sq) => Math.abs((sq >> 4) - (at >> 4)) + Math.abs((sq & 7) - (at & 7));
    const near = (sq) => (loser === WHITE ? sq >> 4 : 7 - (sq >> 4));
    const checked = this.attacked(this.kings[loser], loser ^ 1);
    for (const sq of [...HILL].sort((a, b) => away(a) - away(b) || near(a) - near(b))) {
      if (this.board[sq]) continue;
      this.raccoon = sq;
      const same = this.attacked(this.kings[loser], loser ^ 1) === checked;
      this.raccoon = -1;
      if (same) return this.setRaccoon(sq);
    }
  }

  // Whether the side that has just moved has walked its king up the hill.
  onHill() {
    return this.hill && HILL.includes(this.kings[this.turn ^ 1]);
  }

  hashSnail(color, sq) {
    this.lo ^= Z_SNAIL[color][0][sq];
    this.hi ^= Z_SNAIL[color][1][sq];
  }

  hashPhase(color, made) {
    this.lo ^= Z_PHASE[color][0][made % CRAWL];
    this.hi ^= Z_PHASE[color][1][made % CRAWL];
  }

  // How many of its own moves a side has until its snail next crawls: 1 means on the very next one.
  crawlsIn(color = this.turn) {
    return CRAWL - (this.made[color] % CRAWL);
  }

  // Whether the snail will be on its king after this move unless the king gets out of the way.
  snailClose() {
    return this.snaily && this.crawlsIn() === 1 && kingSteps(this.snails[this.turn], this.kings[this.turn]) === 1;
  }

  // Whose king a snail or a potato has got to: WHITE, BLACK or null.
  deadKing() {
    if (!this.snaily && !this.spicy) return null;
    for (const color of [WHITE, BLACK]) if (this.board[this.kings[color]] !== (KING | (color << 3))) return color;
    return null;
  }

  // A snail crawls, destroying whatever is there. Returns what undo needs.
  crawl(color) {
    const from = this.snails[color];
    const to = snailStep(from, this.kings[color]);
    const eaten = this.board[to];
    this.hashSnail(color, from);
    this.hashSnail(color, to);
    this.snails[color] = to;
    if (eaten) {
      this.set(to, 0);
      this.half = 0;
    }
    // A rook that has been destroyed cannot be castled with.
    this.lo ^= Z_CASTLE[0][this.castling];
    this.hi ^= Z_CASTLE[1][this.castling];
    this.castling &= KEEP[to];
    this.lo ^= Z_CASTLE[0][this.castling];
    this.hi ^= Z_CASTLE[1][this.castling];
    // Nor can a pawn that is gone be taken in passing, or one be taken over a snail.
    if (this.ep >= 0) {
      const pawn = this.ep + (this.ep >> 4 === 2 ? 16 : -16);
      if (!this.board[pawn] || this.ep === to) {
        this.hashEp();
        this.ep = -1;
      }
    }
    return { color, from, to, eaten };
  }

  // Whether one blast took both kings, which is a draw.
  bothDead() {
    return this.spicy && [WHITE, BLACK].every((color) => this.board[this.kings[color]] !== (KING | (color << 3)));
  }

  setPotato(sq, fuse) {
    if (this.potato >= 0) { this.lo ^= Z_POTATO[0][this.potato] ^ Z_FUSE[0][this.fuse]; this.hi ^= Z_POTATO[1][this.potato] ^ Z_FUSE[1][this.fuse]; }
    if (sq >= 0) { this.lo ^= Z_POTATO[0][sq] ^ Z_FUSE[0][fuse]; this.hi ^= Z_POTATO[1][sq] ^ Z_FUSE[1][fuse]; }
    this.potato = sq;
    this.fuse = sq >= 0 ? fuse : 0;
  }

  // The most valuable piece of `color` next to a square that can be handed the potato, or -1.
  nextHand(sq, color) {
    let best = -1;
    for (const d of KING_STEPS) {
      const s = sq + d;
      const p = s & 0x88 ? 0 : this.board[s];
      if (!p || p >> 3 !== color || (p & 7) === KING) continue;
      if (best < 0 || SPUD_WORTH[p & 7] > SPUD_WORTH[this.board[best] & 7]) best = s;
    }
    return best;
  }

  // Hot Potato, once a piece has moved: the potato may be lit or change hands, then it ticks and may go off.
  toss(entry, from, to, flags, capturedAt) {
    const mover = this.turn ^ 1; // the turn has already passed
    let at = this.potato;
    let left = this.fuse;
    if (at >= 0) {
      const rook = flags & CASTLE ? (to > from ? from + 3 : from - 4) : -1;
      if (at === from || at === rook) {
        // It goes with its holder, and jumps to whatever enemy the holder has ended up beside.
        at = at === from ? to : (to > from ? from + 1 : from - 1);
        const hand = this.nextHand(at, mover ^ 1);
        if (hand >= 0) at = hand;
      } else if (at === capturedAt) {
        at = (this.board[to] & 7) === KING ? -1 : to;
      }
      left--;
    } else if (entry.captured && (this.board[to] & 7) !== KING) {
      at = to;
      left = FUSE;
    }
    if (at >= 0 && left === 0) {
      this.explode(entry, at);
      at = -1;
    }
    this.setPotato(at, left);
  }

  // The holder and everything next to it go. Records them for undo.
  explode(entry, at) {
    entry.blast = [];
    this.lo ^= Z_CASTLE[0][this.castling];
    this.hi ^= Z_CASTLE[1][this.castling];
    for (const d of [0, ...KING_STEPS]) {
      const sq = at + d;
      if (sq & 0x88 || !this.board[sq]) continue;
      entry.blast.push([sq, this.board[sq]]);
      this.set(sq, 0);
      this.castling &= KEEP[sq];
    }
    this.lo ^= Z_CASTLE[0][this.castling];
    this.hi ^= Z_CASTLE[1][this.castling];
    // A pawn that has been blown up cannot be taken in passing.
    if (this.ep >= 0 && !this.board[this.ep + (this.ep >> 4 === 2 ? 16 : -16)]) {
      this.hashEp();
      this.ep = -1;
    }
    this.half = 0;
  }

  inCheck(color = this.turn) {
    if (this.ducky || this.deadKing() === color) return false;
    return this.attacked(this.kings[color], color ^ 1);
  }

  // Moves that follow how pieces move but may leave the king in check.
  pseudo(noisyOnly = false) {
    const out = [];
    const board = this.board;
    const us = this.turn;
    const forward = us === WHITE ? 16 : -16;
    const startRank = us === WHITE ? 1 : 6;
    const lastRank = us === WHITE ? 7 : 0;
    const duck = this.duck; // -1 outside Duck Chess, which no square is
    const [a = -1, b = -1] = this.snails || [];
    // A raccoon is in the way too, but a side that has lost something may take it.
    const coon = this.raccoon;
    const catching = coon >= 0 && !!this.prize(us);
    const wall = (sq) => sq === duck || sq === a || sq === b || sq === coon;
    const addPawn = (from, to, flags) => {
      if (to >> 4 === lastRank) for (let promo = QUEEN; promo >= KNIGHT; promo--) out.push(pack(from, to, promo, flags));
      else out.push(pack(from, to, 0, flags));
    };

    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const piece = board[sq];
      if (!piece || piece >> 3 !== us || this.frozen[sq]) continue;
      // A jester is whatever it is copying, and nothing at all before there is something to copy.
      const fool = (piece & 7) === JESTER;
      const type = fool ? this.mimic : piece & 7;
      if (!type) continue;
      const other = this.extra[sq];
      const first = out.length;
      // Moving onto this square would fuse the two.
      const joins = (to) => this.fusey && !noisyOnly && !other && !this.extra[to] && board[to] && board[to] >> 3 === us && !!fuseOf(type, board[to] & 7);

      if (type === PAWN) {
        const one = sq + forward;
        if (fool) {
          // Playing pawn, it steps on by one or takes diagonally. It never promotes.
          if (!noisyOnly && !(one & 0x88) && !board[one]) out.push(pack(sq, one));
          for (const to of [one - 1, one + 1]) if (!(to & 0x88) && board[to] && board[to] >> 3 !== us) out.push(pack(sq, to, 0, CAPTURE));
          continue;
        }
        if (!(one & 0x88) && joins(one)) out.push(pack(sq, one));
        if (!board[one] && !wall(one) && (!noisyOnly || one >> 4 === lastRank)) {
          addPawn(sq, one, 0);
          if (sq >> 4 === startRank && !board[one + forward] && !wall(one + forward) && !noisyOnly) out.push(pack(sq, one + forward, 0, DOUBLE));
        }
        for (const to of [one - 1, one + 1]) {
          if (to & 0x88) continue;
          if (board[to] && board[to] >> 3 !== us) addPawn(sq, to, CAPTURE);
          else if (to === this.ep && !wall(to)) out.push(pack(sq, to, 0, CAPTURE | EP));
          else if (catching && to === coon) out.push(pack(sq, to));
          else if (joins(to)) out.push(pack(sq, to));
        }
        continue;
      }

      const slides = type === BISHOP || type === ROOK || type === QUEEN;
      const steps = type === KNIGHT ? KNIGHT_STEPS : type === BISHOP ? DIAGONALS : type === ROOK ? STRAIGHTS : KING_STEPS;
      for (const d of steps) {
        for (let to = sq + d; !(to & 0x88); to += d) {
          if (catching && to === coon) out.push(pack(sq, to));
          if (wall(to)) break;
          const target = board[to];
          if (!target) {
            if (!noisyOnly) out.push(pack(sq, to));
          } else {
            if (target >> 3 !== us) out.push(pack(sq, to, 0, CAPTURE));
            else if (joins(to)) out.push(pack(sq, to));
            break;
          }
          if (!slides) break;
        }
      }

      if (!other) continue;
      // The other half of a fused piece adds whatever the main one could not do.
      const had = new Set(out.slice(first).map(moveTo));
      const add = (to, flags = 0) => { if (!had.has(to)) out.push(pack(sq, to, 0, flags)); };
      if (other === KNIGHT) {
        for (const d of KNIGHT_STEPS) {
          const to = sq + d;
          if (to & 0x88 || wall(to)) continue;
          if (!board[to]) { if (!noisyOnly) add(to); } else if (board[to] >> 3 !== us) add(to, CAPTURE);
        }
      } else {
        const one = sq + forward;
        if (!noisyOnly && !(one & 0x88) && !board[one] && !wall(one)) add(one);
        for (const to of [one - 1, one + 1]) if (!(to & 0x88) && board[to] && board[to] >> 3 !== us) add(to, CAPTURE);
      }
    }

    if (!noisyOnly) this.castles(out);
    return out;
  }

  castles(out) {
    const us = this.turn;
    const them = us ^ 1;
    const home = us === WHITE ? 4 : 116;
    const short = us === WHITE ? 1 : 4;
    const long = us === WHITE ? 2 : 8;
    const board = this.board;
    const rook = ROOK | (us << 3);
    // In Duck Chess there is no check to castle out of or through, but the duck can stand in the way.
    const unsafe = (sq, as = this.jesty ? KING : 0) => !this.ducky && this.attacked(sq, them, as);
    const free = (sq) => !board[sq] && sq !== this.duck && sq !== this.raccoon && !this.snails?.includes(sq);
    if (!(this.castling & (short | long)) || board[home] !== (KING | (us << 3)) || this.frozen[home] || unsafe(home, 0)) return;
    if (this.castling & short && board[home + 3] === rook && !this.frozen[home + 3] && free(home + 1) && free(home + 2)
      && !unsafe(home + 1) && !unsafe(home + 2)) {
      out.push(pack(home, home + 2, 0, CASTLE));
    }
    if (this.castling & long && board[home - 4] === rook && !this.frozen[home - 4] && free(home - 1) && free(home - 2) && free(home - 3)
      && !unsafe(home - 1) && !unsafe(home - 2)) {
      out.push(pack(home, home - 2, 0, CASTLE));
    }
  }

  // Play a move. Returns false, leaving the position as it was, if it exposes the king.
  make(m) {
    const from = moveFrom(m), to = moveTo(m), promo = movePromo(m), flags = moveFlags(m);
    const us = this.turn;
    const piece = this.board[from];
    const capturedAt = flags & EP ? to + (us === WHITE ? -16 : 16) : to;
    // In Fuse Chess, what is on the square may be your own piece, which is joined rather than taken.
    const fused = this.merges(m) ? this.board[to] : 0;
    const captured = fused ? 0 : this.board[capturedAt];
    const halves = this.fusey ? [this.extra[from], this.extra[to], this.extra[capturedAt]] : null;
    const entry = { m, piece, captured, capturedAt, castling: this.castling, ep: this.ep, half: this.half, lo: this.lo, hi: this.hi, thawed: null, duck: this.duck, crawled: null, mimic: this.mimic, jesters: this.jesty ? [...this.jesters] : null, spawned: false, potato: this.potato, fuse: this.fuse, blast: null, raccoon: this.raccoon, kin: null, back: null, fused, halves };
    this.history.push(entry);
    this.made[us]++;

    this.hashEp();
    this.ep = -1;
    const caught = this.raccoony && to === this.raccoon;
    if (this.raccoony) {
      // Who started where goes along with each piece, and what is taken is remembered.
      entry.kin = [this.home[from], this.born[from], this.home[capturedAt], this.born[capturedAt]];
      if (captured) this.lost[us ^ 1].push({ type: this.born[capturedAt], home: this.home[capturedAt] });
      this.home[to] = entry.kin[0];
      this.born[to] = entry.kin[1];
    }
    if (captured) this.set(capturedAt, 0);
    if (this.frozen[capturedAt]) {
      this.freeze(capturedAt, 0);
      entry.thawed = [capturedAt];
    }
    if (halves) { this.setExtra(capturedAt, 0); this.setExtra(from, 0); }
    this.set(from, 0);
    if (fused) {
      const [main, other] = fuseOf(piece & 7, fused & 7);
      this.set(to, main | (us << 3));
      this.setExtra(to, other);
    } else {
      this.set(to, promo ? promo | (us << 3) : piece);
      if (halves) this.setExtra(to, halves[0]);
    }
    if (flags & CASTLE) {
      const [a, b] = to > from ? [from + 3, from + 1] : [from - 4, from - 1];
      const rook = this.board[a];
      this.set(a, 0);
      this.set(b, rook);
      this.home[b] = this.home[a];
      this.born[b] = this.born[a];
    }
    if ((piece & 7) === KING) this.kings[us] = to;
    if (caught) {
      this.setRaccoon(-1);
      const prize = this.prize(us);
      if (prize) {
        this.lost[us].splice(prize.index, 1);
        this.set(prize.sq, prize.type | (us << 3));
        this.home[prize.sq] = prize.home;
        this.born[prize.sq] = prize.type;
        entry.back = prize;
      }
    }
    if (this.jesty) this.jest(entry, piece & 7, from, to);

    this.lo ^= Z_CASTLE[0][this.castling];
    this.hi ^= Z_CASTLE[1][this.castling];
    this.castling &= KEEP[from] & KEEP[to];
    this.lo ^= Z_CASTLE[0][this.castling];
    this.hi ^= Z_CASTLE[1][this.castling];

    // Only remember an en passant square if a pawn is there to use it, so repeats are counted properly.
    if (flags & DOUBLE) {
      const enemy = PAWN | ((us ^ 1) << 3);
      if ((!((to - 1) & 0x88) && this.board[to - 1] === enemy) || (!((to + 1) & 0x88) && this.board[to + 1] === enemy)) {
        this.ep = (from + to) >> 1;
        this.hashEp();
      }
    }

    this.half = (piece & 7) === PAWN || captured || fused || entry.spawned || entry.back ? 0 : this.half + 1;
    if (us === BLACK) this.full++;
    this.turn = us ^ 1;
    this.flipSideHash();
    if (moveDuck(m) >= 0) this.putDuck(moveDuck(m));
    if (this.spicy) this.toss(entry, from, to, flags, capturedAt);
    if (this.snaily) {
      this.hashPhase(us, this.made[us] - 1);
      this.hashPhase(us, this.made[us]);
      if (this.made[us] % CRAWL === 0) entry.crawled = this.crawl(us);
    }

    if (this.iced) {
      for (const each of this.thaws) {
        if (each.color !== us || !this.frozen[each.at]) continue;
        if (each.crossed ? !this.crossed(us) : this.made[us] < each.after) continue;
        this.freeze(each.at, 0);
        (entry.thawed ||= []).push(each.at);
      }
    }

    // Once a snail has a king the game is over, so there is no check left to worry about.
    if (!this.ducky && this.deadKing() === null && this.attacked(this.kings[us], us ^ 1, this.mimic)) { this.undo(); return false; }
    // Only now, so that a raccoon turning up can never be what saves your own king.
    if (this.raccoony && captured && this.raccoon < 0) this.arrive(capturedAt);
    return true;
  }

  // What a move does to the jesters: one may move, be taken or arrive, and the other side's learns something new.
  jest(entry, type, from, to) {
    const us = this.turn;
    if (type === JESTER) this.jesters[us] = to;
    if ((entry.captured & 7) === JESTER) this.jesters[us ^ 1] = -1;
    if ((type === KNIGHT || type === BISHOP) && !this.spawned[us] && JESTER_HOMES[us].includes(from)) {
      this.set(from, JESTER | (us << 3));
      this.jesters[us] = from;
      this.spawned[us] = true;
      entry.spawned = true;
    }
    // When a jester moves, the other one takes on the same shape it was using.
    const mimic = type === JESTER ? this.mimic : type;
    this.lo ^= Z_MIMIC[0][this.mimic] ^ Z_MIMIC[0][mimic];
    this.hi ^= Z_MIMIC[1][this.mimic] ^ Z_MIMIC[1][mimic];
    this.mimic = mimic;
  }

  undo() {
    const h = this.history.pop();
    const from = moveFrom(h.m), to = moveTo(h.m), flags = moveFlags(h.m);
    this.turn ^= 1;
    const us = this.turn;
    if (us === BLACK) this.full--;
    if (h.crawled) {
      // The snail goes back first, and what it destroyed with it, before the move itself is taken back.
      this.board[h.crawled.to] = h.crawled.eaten;
      this.snails[h.crawled.color] = h.crawled.from;
    }
    // What a potato destroyed comes back first, before the move itself is taken back.
    if (h.blast) for (const [sq, piece] of h.blast) this.board[sq] = piece;
    this.raccoon = h.raccoon;
    // What the raccoon gave back goes first: it may be standing where the move came from.
    if (h.back) {
      this.board[h.back.sq] = 0;
      this.lost[us].splice(h.back.index, 0, { type: h.back.type, home: h.back.home });
    }
    this.board[to] = h.fused;
    this.board[from] = h.piece;
    if (h.captured) this.board[h.capturedAt] = h.captured;
    if (h.halves) [this.extra[from], this.extra[to], this.extra[h.capturedAt]] = [h.halves[0], h.halves[1], h.halves[2]];
    if (flags & CASTLE) {
      const [a, b] = to > from ? [from + 3, from + 1] : [from - 4, from - 1];
      this.board[a] = this.board[b];
      this.board[b] = 0;
      this.home[a] = this.home[b];
      this.born[a] = this.born[b];
    }
    if ((h.piece & 7) === KING) this.kings[us] = from;
    if (h.kin) {
      if (h.captured) this.lost[us ^ 1].pop();
      [this.home[from], this.born[from], this.home[h.capturedAt], this.born[h.capturedAt]] = h.kin;
    }
    this.castling = h.castling;
    this.ep = h.ep;
    this.half = h.half;
    this.made[us]--;
    if (h.thawed) for (const sq of h.thawed) this.freeze(sq, 1);
    this.duck = h.duck;
    this.mimic = h.mimic;
    this.potato = h.potato;
    this.fuse = h.fuse;
    if (h.jesters) this.jesters = h.jesters;
    if (h.spawned) this.spawned[us] = false;
    this.lo = h.lo;
    this.hi = h.hi;
  }

  // Pass the turn without moving (used by the bots to skim hopeless lines).
  makeNull() {
    this.history.push({ m: 0, piece: 0, captured: 0, ep: this.ep, half: this.half, lo: this.lo, hi: this.hi });
    this.hashEp();
    this.ep = -1;
    this.half = 0;
    this.turn ^= 1;
    this.flipSideHash();
  }

  undoNull() {
    const h = this.history.pop();
    this.turn ^= 1;
    this.ep = h.ep;
    this.half = h.half;
    this.lo = h.lo;
    this.hi = h.hi;
  }

  // Where the duck may go once `m` has been made: any empty square but the one it is on.
  duckSquares(m) {
    const was = this.duck;
    const out = [];
    this.make(withDuck(m, -1));
    for (let sq = 0; sq < 120; sq++) if (!(sq & 0x88) && !this.board[sq] && sq !== was) out.push(sq);
    this.undo();
    return out;
  }

  // The piece moves. In Duck Chess a move is only whole once withDuck has said where the duck goes.
  legal() {
    const out = [];
    if (this.ducky && this.board[this.kings[this.turn]] !== (KING | (this.turn << 3))) return out;
    if (this.deadKing() !== null) return out;
    for (const m of this.pseudo()) {
      if (this.make(m)) { out.push(m); this.undo(); }
    }
    return out;
  }

  // How many times the current position has appeared, including now.
  repeats() {
    let count = 1;
    const end = Math.max(0, this.history.length - this.half);
    for (let i = this.history.length - 2; i >= end; i -= 2) {
      if (this.history[i].lo === this.lo && this.history[i].hi === this.hi) count++;
    }
    return count;
  }

  insufficient() {
    if (this.fusey && this.extra.some(Boolean)) return false;
    let knights = 0;
    const bishops = [0, 0];
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const type = this.board[sq] & 7;
      if (type === PAWN || type === ROOK || type === QUEEN) return false;
      if (type === KNIGHT) knights++;
      if (type === BISHOP) bishops[((sq >> 4) + (sq & 7)) & 1]++;
    }
    const total = knights + bishops[0] + bishops[1];
    // A jester cannot give check, but it can help a knight or bishop to mate.
    if (this.jesty) return total === 0;
    // With a potato, any take can lead to a blast that wins.
    if (this.spicy) return this.potato < 0 && total <= 1;
    // With a raccoon, what was lost can come back.
    if (this.raccoony) return this.raccoon < 0 && total === 0;
    if (total <= 1) return true;
    // Any number of bishops that all sit on one square colour can never give mate.
    return knights === 0 && (bishops[0] === 0 || bishops[1] === 0);
  }

  // Squares of the `by` pieces that attack a square.
  attackers(sq, by) {
    const out = [];
    const board = this.board;
    const color = by << 3;
    const back = by === WHITE ? -16 : 16;
    const frozen = this.frozen;
    const extra = this.extra;
    for (const s of [sq + back - 1, sq + back + 1]) if (!(s & 0x88) && (board[s] === (PAWN | color) || (extra[s] === PAWN && board[s] >> 3 === by)) && !frozen[s]) out.push(s);
    for (const d of KNIGHT_STEPS) { const s = sq + d; if (!(s & 0x88) && (board[s] === (KNIGHT | color) || (extra[s] === KNIGHT && board[s] >> 3 === by)) && !frozen[s]) out.push(s); }
    for (const d of KING_STEPS) { const s = sq + d; if (!(s & 0x88) && board[s] === (KING | color) && !frozen[s]) out.push(s); }
    // A fused piece may reach it both ways round; it is still one attacker.
    const seen = new Set(out);
    for (const [steps, type] of [[DIAGONALS, BISHOP], [STRAIGHTS, ROOK]]) {
      for (const d of steps) {
        for (let s = sq + d; !(s & 0x88); s += d) {
          const p = board[s];
          if (!p) continue;
          if ((p === (type | color) || p === (QUEEN | color)) && !frozen[s] && !seen.has(s)) out.push(s);
          break;
        }
      }
    }
    return out;
  }

  // Pieces of `color` that are in danger, as { from: attacker, to: victim }.
  threats(color) {
    const worth = [0, 1, 3, 3, 5, 9, 100];
    const out = [];
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = this.board[sq];
      if (!p || p >> 3 !== color || (p & 7) === KING) continue;
      const value = worth[p & 7] + worth[this.extra[sq]];
      const enemies = this.attackers(sq, color ^ 1);
      if (!enemies.length) continue;
      enemies.sort((a, b) => worth[this.board[a] & 7] - worth[this.board[b] & 7]);
      if (worth[this.board[enemies[0]] & 7] < value || !this.attackers(sq, color).length) out.push({ from: enemies[0], to: sq });
    }
    return out;
  }

  // Whether a side still has enough to win on the clock: more than a lone king, one minor piece or two knights.
  canMate(color) {
    if (this.fusey && this.extra.some((other, sq) => other && this.board[sq] >> 3 === color)) return true;
    let knights = 0;
    let bishops = 0;
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = this.board[sq];
      if (!p || p >> 3 !== color) continue;
      const type = p & 7;
      if (type === PAWN || type === ROOK || type === QUEEN) return true;
      if (type === KNIGHT) knights++;
      if (type === BISHOP) bishops++;
    }
    return bishops >= 2 || (bishops === 1 && knights >= 1) || knights >= 3;
  }

  // null while the game goes on, otherwise { type, winner }.
  status() {
    if (this.ducky) {
      if (this.board[this.kings[this.turn]] !== (KING | (this.turn << 3))) return { type: 'duckking', winner: this.turn ^ 1 };
      if (!this.legal().length) return { type: 'duckstuck', winner: this.turn };
      if (this.repeats() >= 3) return { type: 'threefold', winner: null };
      return this.half >= 100 ? { type: 'fifty', winner: null } : null;
    }
    if (this.onHill()) return { type: 'hill', winner: this.turn ^ 1 };
    const dead = this.deadKing();
    if (this.bothDead()) return { type: 'boomboth', winner: null };
    if (dead !== null) return { type: this.spicy ? 'boom' : 'snail', winner: dead ^ 1 };
    if (!this.legal().length) {
      return this.inCheck() ? { type: 'checkmate', winner: this.turn ^ 1 } : { type: 'stalemate', winner: null };
    }
    // Bare kings can still reach a hill, or be caught by a snail.
    if (!this.hill && !this.snaily && this.insufficient()) return { type: 'insufficient', winner: null };
    if (this.repeats() >= 3) return { type: 'threefold', winner: null };
    if (this.half >= 100) return { type: 'fifty', winner: null };
    return null;
  }

  // Standard notation for a legal move in the current position.
  san(m) {
    const from = moveFrom(m), to = moveTo(m), flags = moveFlags(m), promo = movePromo(m);
    const type = this.board[from] & 7;
    // Catching the raccoon is written as a take, with what it gives back after.
    const catching = this.raccoony && to === this.raccoon;
    const takes = flags & CAPTURE || catching;
    let text;
    if (flags & CASTLE) {
      text = to > from ? 'O-O' : 'O-O-O';
    } else if (this.merges(m)) {
      // Fusing is written with an &, as in N&d2 or e&d3.
      const alike = this.legal().filter((o) => moveTo(o) === to && moveFrom(o) !== from && (this.board[moveFrom(o)] & 7) === type);
      const which = !alike.length ? '' : !alike.some((o) => (moveFrom(o) & 7) === (from & 7)) ? 'abcdefgh'[from & 7] : sqName(from);
      text = (type === PAWN ? 'abcdefgh'[from & 7] : LETTERS[type] + which) + '&' + sqName(to);
    } else if (type === PAWN) {
      text = (takes ? 'abcdefgh'[from & 7] + 'x' : '') + sqName(to) + (promo ? '=' + LETTERS[promo] : '');
    } else {
      const rivals = this.legal().filter((o) => moveTo(o) === to && moveFrom(o) !== from && (this.board[moveFrom(o)] & 7) === type);
      let which = '';
      if (rivals.length) {
        if (!rivals.some((o) => (moveFrom(o) & 7) === (from & 7))) which = 'abcdefgh'[from & 7];
        else if (!rivals.some((o) => moveFrom(o) >> 4 === from >> 4)) which = String((from >> 4) + 1);
        else which = sqName(from);
      }
      const other = this.extra[from];
      text = LETTERS[type] + (other ? (other === PAWN ? 'P' : LETTERS[other]) : '') + which + (takes ? 'x' : '') + sqName(to);
    }
    if (this.ducky) return moveDuck(m) < 0 ? text : `${text}@${sqName(moveDuck(m))}`;
    if (this.make(m)) {
      const { back } = this.history[this.history.length - 1];
      if (back) text += `(+${' PNBRQ'[back.type]})`;
      if (this.deadKing() !== null) text += '#';
      else if (this.inCheck()) text += this.legal().length ? '+' : '#';
      this.undo();
    }
    return text;
  }

  findUci(text) {
    if (!this.ducky) return this.legal().find((m) => uci(m) === text);
    const [head, duck = ''] = String(text).split('@');
    const m = this.legal().find((o) => uci(o) === head);
    if (m === undefined || !duck) return m;
    const sq = /^[a-h][1-8]$/.test(duck) ? sqFrom(duck) : -1;
    return this.duckSquares(m).includes(sq) ? withDuck(m, sq) : undefined;
  }

  findSan(text) {
    return this.legal().find((m) => this.san(m).replace(/[+#]$/, '') === text);
  }

  // Count of positions `depth` moves ahead; used by the tests to check move generation.
  perft(depth) {
    if (depth === 0) return 1;
    let n = 0;
    for (const m of this.pseudo()) {
      if (!this.make(m)) continue;
      n += this.perft(depth - 1);
      this.undo();
    }
    return n;
  }
}
