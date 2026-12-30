// Short lessons played on the board: first how each piece moves (stars to reach, pawns to take),
// then check, checkmate and the special moves, which use the real rules of chess.

import { Game, WHITE, BLACK, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, KNIGHT_STEPS, KING_STEPS, DIAGONALS, STRAIGHTS, CASTLE, EP, moveFrom, moveTo, moveFlags, movePromo, uci } from './rules.js?v=120';
import { toFen } from './notation.js?v=120';
import { pieceSVG } from './pieces.js?v=120';

const LETTERS = { P: PAWN, N: KNIGHT, B: BISHOP, R: ROOK, Q: QUEEN, K: KING };

/* In a piece lesson's step, `pieces` lists White's pieces (the first one is the one you move) and then, after a slash,
   Black's. `stars` are squares to land on. */
const PIECE_LESSONS = [
  {
    id: 'rook', piece: ROOK, name: 'The Rook', about: 'Straight lines',
    steps: [
      { text: 'This is a rook. It slides in straight lines, up, down, left or right, as far as you like. Take it to the star.', pieces: 'Ra1', stars: 'a6' },
      { text: 'It can go a different way each turn, but only one straight line per turn. Collect both stars.', pieces: 'Rb2', stars: 'b7 g7' },
      { text: 'A rook cannot jump. Your own pawn is in the way, so find a way round it.', pieces: 'Rd2 Pd4', stars: 'd7' },
      { text: 'To take an enemy piece, move onto its square. Take all three black pawns.', pieces: 'Ra1 / Pa5 Pe5 Pe2' },
    ],
  },
  {
    id: 'bishop', piece: BISHOP, name: 'The Bishop', about: 'Diagonals',
    steps: [
      { text: 'This is a bishop. It slides diagonally, as far as you like. Reach the star.', pieces: 'Bc1', stars: 'g5' },
      { text: 'A bishop stays on the same colour of square all game. Collect both stars.', pieces: 'Bf1', stars: 'b5 e8' },
      { text: 'Take all three black pawns, one diagonal at a time.', pieces: 'Bc1 / Pf4 Pd6 Pb4' },
    ],
  },
  {
    id: 'queen', piece: QUEEN, name: 'The Queen', about: 'Straight and diagonal',
    steps: [
      { text: 'The queen is the strongest piece. It moves like a rook and a bishop together. Collect both stars.', pieces: 'Qd1', stars: 'd7 h3' },
      { text: 'Use straight lines and diagonals to take all three black pawns.', pieces: 'Qa1 / Pd4 Pd7 Pg4' },
    ],
  },
  {
    id: 'king', piece: KING, name: 'The King', about: 'One square at a time',
    steps: [
      { text: 'The king moves one square at a time. Walk it to the star.', pieces: 'Ke1', stars: 'e4' },
      { text: 'One square in any direction, diagonals too. Collect the three stars.', pieces: 'Kc2', stars: 'd3 e3 f4' },
      { text: 'The king takes pieces the same way it moves. Take all three black pawns.', pieces: 'Kc6 / Pd5 Pe5 Pe3' },
    ],
  },
  {
    id: 'knight', piece: KNIGHT, name: 'The Knight', about: 'Jumps in an L',
    steps: [
      { text: 'This is a knight. It jumps in an L shape: two squares one way, then one to the side. Jump to the star.', pieces: 'Nb1', stars: 'c3' },
      { text: 'Keep making L shapes until you have all three stars.', pieces: 'Nb1', stars: 'd2 e4 f6' },
      { text: 'Only the knight can jump over other pieces. Get out past your own pawns.', pieces: 'Nd4 Pc3 Pd3 Pe3 Pc4 Pe4 Pc5 Pd5 Pe5', stars: 'e6 g5' },
      { text: 'Take all three black pawns.', pieces: 'Na1 / Pb3 Pd4 Pf5' },
    ],
  },
  {
    id: 'pawn', piece: PAWN, name: 'The Pawn', about: 'Forwards only',
    steps: [
      { text: 'A pawn moves one square forward, and never backwards. March it to the star.', pieces: 'Pd3', stars: 'd6' },
      { text: 'On its very first move, a pawn may go two squares. Jump straight to the star.', pieces: 'Pb2', stars: 'b4' },
      { text: 'Pawns take differently: one square diagonally forward, never straight ahead. Take both black pawns.', pieces: 'Pc2 / Pd3 Pc4' },
      { text: 'A pawn that reaches the far side is promoted. Here it becomes a queen (in a game you may pick a rook, bishop or knight instead). Promote, then collect the star.', pieces: 'Pb6', stars: 'h2' },
    ],
  },
];

/* Here a step is a position and a `goal`: give check, get out of check, or checkmate. Black never moves.
   `threat` is the piece giving check, and `only` is the one way out that the position allows. */
const CHECK_LESSONS = [
  {
    id: 'check', piece: KING | (BLACK << 3), name: 'Check', short: 'Check', about: 'Attack the king',
    steps: [
      { goal: 'check', fen: '4k3/8/8/8/8/8/8/R5K1 w - - 0 1', text: 'When a king is attacked, it is in check. Move your rook so that it attacks the black king.' },
      { goal: 'check', fen: '6k1/8/8/8/8/8/8/5BK1 w - - 0 1', text: 'Now give check with your bishop. Line it up on a diagonal with the king.' },
      { goal: 'check', fen: '4k3/8/8/1N6/8/8/8/6K1 w - - 0 1', text: 'A knight can give check too. Find the jump that attacks the king.' },
      { goal: 'check', fen: '8/4k3/8/3P4/8/8/8/6K1 w - - 0 1', text: 'Even a pawn can give check. Remember that it attacks diagonally.' },
    ],
  },
  {
    id: 'escape', piece: KING, name: 'Getting out of check', short: 'Escaping', about: 'Move, block or take',
    steps: [
      { goal: 'escape', only: 'move', threat: 'e8', fen: '4r1k1/8/8/8/8/8/8/4K3 w - - 0 1', text: 'You are in check, and you have to get out at once. The first way: move your king to a safe square.' },
      { goal: 'escape', only: 'block', threat: 'a1', fen: '6k1/8/8/8/8/3B4/5PPP/r5K1 w - - 0 1', text: 'The second way: put a piece in between. Your king is stuck, so block the rook.' },
      { goal: 'escape', only: 'capture', threat: 'f2', fen: '6k1/8/8/8/8/4B3/5nPP/6RK w - - 0 1', text: 'The third way: take the piece that is attacking you. A knight cannot be blocked.' },
    ],
  },
  {
    id: 'mate', piece: QUEEN, name: 'Checkmate', short: 'Checkmate', about: 'Win the game',
    steps: [
      { goal: 'mate', fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', text: 'Checkmate is a check with no way out, and it wins the game. Find the checkmate with your rook.' },
      { goal: 'mate', fen: '6k1/Q7/5K2/8/8/8/8/8 w - - 0 1', text: 'Your king can protect your queen. Give checkmate.' },
      { goal: 'mate', fen: '7k/R7/8/8/8/8/8/1R4K1 w - - 0 1', text: 'Two rooks make a great team. One already guards a row, so finish with the other.' },
      { goal: 'mate', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', text: 'The black king is boxed in by its own pieces. Give checkmate with your knight.' },
    ],
  },
];

/* `watch` draws an attack that matters, `blocked` explains a move the rules will not allow, `jump` is
   Black's move just before the step, and `prepare` lets you make other moves before castling. */
const SPECIAL_LESSONS = [
  {
    id: 'castling', piece: ROOK, name: 'Castling', short: 'Castling', about: 'Tuck your king away',
    steps: [
      { goal: 'castle', fen: '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1', text: 'Castling moves your king and a rook at once. Move your king two squares toward the rook, and the rook hops over it.' },
      { goal: 'castle', fen: '4k3/8/8/8/8/8/PPP5/R3K3 w Q - 0 1', text: 'You can castle on the long side too. The king still moves just two squares.' },
      { goal: 'castle', watch: 'f8 f1', blocked: 'The king cannot cross a square that is attacked.', fen: '5rk1/8/8/8/8/8/PPPPP1PP/R3K2R w KQ - 0 1', text: 'A king may not castle through check. The black rook guards one side, so castle on the other.' },
      { goal: 'castle', prepare: true, fen: 'k3r3/8/8/8/8/8/5PPP/4KB1R w K - 0 1', threat: 'e8', text: 'You cannot castle while your king is in check. Block the rook with your bishop first, then castle.' },
      { goal: 'castle', prepare: true, blocked: 'The squares between your king and rook must be empty.', fen: '7k/8/8/8/8/6P1/5P1P/4KB1R w K - 0 1', text: 'The squares between must be empty, and neither piece may have moved. Clear the way, then castle.' },
    ],
  },
  {
    id: 'enpassant', piece: PAWN, name: 'En passant', short: 'En passant', about: 'A special pawn capture',
    steps: [
      { goal: 'enpassant', jump: 'd7 d5', fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2', text: 'A black pawn just jumped two squares and landed beside yours. Take it as if it had moved one: go diagonally behind it.' },
      { goal: 'enpassant', jump: 'b7 b5', fen: '4k3/8/8/1pP5/8/8/8/4K3 w - b6 0 2', text: 'It works on either side. You only get one chance, on the very next move.' },
      { goal: 'enpassant', jump: 'f7 f5', blocked: 'Only the pawn that just jumped can be taken this way.', fen: '4k3/8/8/3pPp2/8/8/8/4K3 w - f6 0 2', text: 'Two black pawns are beside yours, but only one has just jumped. Take that one.' },
    ],
  },
  {
    id: 'promotion', piece: PAWN, name: 'Promotion', short: 'Promotion', about: 'A pawn changes piece',
    steps: [
      { goal: 'promote', become: QUEEN, fen: '7k/4P3/8/8/8/8/8/4K3 w - - 0 1', text: 'A pawn that reaches the far side turns into another piece. Move it up and pick the queen, the strongest choice.' },
      { goal: 'promote', become: KNIGHT, fen: '8/2q1P1k1/8/8/8/8/8/6K1 w - - 0 1', text: 'You do not have to pick a queen. Here a new knight attacks the king and the queen at once. Choose the knight.' },
      { goal: 'promote', become: QUEEN, takes: true, fen: '2r4k/1P6/8/8/8/8/8/6K1 w - - 0 1', text: 'A pawn can be promoted while it takes. Take the rook and make a queen.' },
    ],
  },
];

/* Draws. `draw` is the kind the step must end in, and `dance` lists White's moves, each with Black's answer. */
const DRAW_LESSONS = [
  {
    id: 'stalemate', piece: KING | (BLACK << 3), name: 'Stalemate', short: 'Stalemate', about: 'No move, no check',
    steps: [
      { goal: 'stalemate', fen: '7k/8/5K2/8/8/8/8/6Q1 w - - 0 1', text: 'Stalemate is when a player has no legal move but is not in check. The game is a draw. Make one on purpose, so you know it when you see it.' },
      { goal: 'mate', fen: '7k/8/5K2/8/8/8/6Q1/8 w - - 0 1', text: 'When you are winning, do not stalemate. Give checkmate, and make sure it really is check.' },
      { goal: 'mate', fen: 'k7/8/2K5/8/8/8/1Q6/8 w - - 0 1', text: 'One queen move here is checkmate and another throws the win away. Find the checkmate.' },
    ],
  },
  {
    id: 'draws', piece: KING, name: 'Other draws', short: 'Draws', about: 'Nobody wins',
    steps: [
      { goal: 'draw', draw: 'insufficient', miss: 'Take the black rook.', fen: '4k3/8/8/8/8/8/3r4/4K3 w - - 0 1', text: 'Two lone kings can never checkmate, so the game is a draw. Take the last black piece.' },
      { goal: 'draw', draw: 'insufficient', miss: 'Take the black pawn.', fen: '4k3/8/8/8/2p5/8/4B3/4K3 w - - 0 1', text: 'A king and one bishop, or one knight, cannot force checkmate either. Take the pawn.' },
      { goal: 'draw', draw: 'threefold', miss: 'Move the same knight out, then straight back, each time.', dance: ['b1c3 b8c6', 'c3b1 c6b8', 'b1c3 b8c6', 'c3b1 c6b8'], fen: '1n2k3/p7/P7/8/8/8/8/1N2K3 w - - 0 1', text: 'If the same position comes up three times, it is a draw. Move your knight out and back, twice. Black will copy you.' },
      { goal: 'draw', draw: 'fifty', fen: '4k3/8/8/8/8/8/8/R3K3 w - - 99 80', text: 'If 50 moves each pass with no capture and no pawn move, it is a draw. Only one quiet move is left to go. Make it.' },
    ],
  },
];

/* Tactics. `answer` holds the move (or moves) that work, and `hits` the attacks to show afterwards:
   a star stands for the square you moved to. */
const TACTIC_LESSONS = [
  {
    id: 'values', piece: QUEEN, name: 'Piece values', short: 'Values', about: 'What each is worth',
    steps: [
      { goal: 'take', answer: 'e4f6', fen: '4k3/8/3r1q2/8/4N3/8/8/6K1 w - - 0 1', miss: 'The queen is worth more than the rook.', text: 'Pieces have points: pawn 1, knight 3, bishop 3, rook 5, queen 9. Your knight can take two things. Take the one worth more.' },
      { goal: 'take', answer: 'd3e4', fen: '4k3/8/8/8/2n1r3/3P4/8/6K1 w - - 0 1', miss: 'A rook is worth 5 and a knight 3.', text: 'Your pawn can take a knight or a rook. Which is the better trade?' },
      { goal: 'take', answer: 'c3f6', fen: '6k1/8/1p3n2/2r5/8/2Q5/8/6K1 w - - 0 1', miss: 'That rook is guarded by a pawn, so you would lose your queen.', text: 'A guarded piece costs you whatever you take it with. Take the one nobody is guarding.' },
    ],
  },
  {
    id: 'fork', piece: KNIGHT, name: 'Forks', short: 'Forks', about: 'Attack two at once',
    steps: [
      { goal: 'fork', answer: 'b5c7', hits: '*e8 *a8', fen: 'r3k3/8/8/1N6/8/8/8/6K1 w - - 0 1', text: 'A fork attacks two pieces at once, so only one can get away. Find the knight move that attacks the king and the rook.' },
      { goal: 'fork', answer: 'e2e4', hits: '*d5 *f5', fen: '4k3/8/8/3n1r2/8/8/4P3/6K1 w - - 0 1', text: 'Even a pawn can fork. Push it so that it attacks the knight and the rook.' },
      { goal: 'fork', answer: 'd1d5', hits: '*g8 *a5', fen: '6k1/8/8/n7/8/8/8/3Q2K1 w - - 0 1', text: 'The queen is a great forker. Attack the king and the knight together.' },
    ],
  },
  {
    id: 'pin', piece: BISHOP, name: 'Pins', short: 'Pins', about: 'It cannot move away',
    steps: [
      { goal: 'pin', answer: 'f1b5', hits: '*e8', fen: '4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', text: 'A pinned piece cannot move without leaving a better one behind it open to attack. Pin the knight to its king.' },
      { goal: 'attack', answer: 'd4d5', hits: '*c6', fen: '4k3/8/2n5/1B6/3P4/8/8/4K3 w - - 0 1', text: 'This knight is pinned, so it cannot run. Attack it with your pawn.' },
      { goal: 'pin', answer: 'a1e1', hits: '*e8', fen: '4k3/8/8/4q3/8/8/5K2/R7 w - - 0 1', text: 'Pin the queen to the king with your rook. Your own king guards it, so taking the rook costs the queen.' },
    ],
  },
  {
    id: 'skewer', piece: ROOK, name: 'Skewers', short: 'Skewers', about: 'Front one moves, take the next',
    steps: [
      { goal: 'skewer', answer: 'a1a8', hits: '*h8', fen: '4k2q/8/8/8/8/8/8/R5K1 w - - 0 1', text: 'A skewer is a pin the other way round: the bigger piece is in front and has to move. Check the king so the queen behind it falls.' },
      { goal: 'skewer', answer: 'e1c3', hits: '*h8', fen: '7r/8/8/4k3/8/8/8/4B1K1 w - - 0 1', text: 'Now use your bishop. Check the king on the long diagonal, with the rook behind it.' },
    ],
  },
  {
    id: 'discovered', piece: KNIGHT | (BLACK << 3), name: 'Discovered attacks', short: 'Discovery', about: 'Move one, another strikes',
    steps: [
      { goal: 'discover', answer: 'e4f6', hits: '*g8 e1e8', fen: '4q1k1/8/8/8/4N3/8/8/4R1K1 w - - 0 1', text: 'Your knight is standing in front of your rook. Move it with check, and the rook will be attacking the queen.' },
      { goal: 'discover', answer: 'g3c7 g3e1', hits: '*a5 g1g8', fen: '6k1/8/8/q7/8/6B1/8/6RK w - - 0 1', text: 'Move the bishop so that it attacks the queen. That also opens your rook on to the king.' },
    ],
  },
];

export const COURSES = [
  { name: 'How the pieces move', lessons: PIECE_LESSONS },
  { name: 'Check and checkmate', lessons: CHECK_LESSONS },
  { name: 'Special moves', lessons: SPECIAL_LESSONS },
  { name: 'Draws', lessons: DRAW_LESSONS },
  { name: 'Tactics', lessons: TACTIC_LESSONS },
];
export const LESSONS = COURSES.flatMap((course) => course.lessons);

const GOALS = { check: 'Goal: give check', escape: 'Goal: get out of check', mate: 'Goal: checkmate in one move', castle: 'Goal: castle', enpassant: 'Goal: capture en passant', stalemate: 'Goal: make a stalemate', draw: 'Goal: draw the game', take: 'Goal: make the best capture', fork: 'Goal: fork', pin: 'Goal: pin', attack: 'Goal: attack the pinned piece', skewer: 'Goal: skewer', discover: 'Goal: discovered attack' };
const MISSED = { take: 'There is a better capture.', fork: 'That does not attack both.', pin: 'That does not pin it.', attack: 'That does not attack the pinned piece.', skewer: 'That is not a skewer: check the king with something behind it.', discover: 'That does not open up both attacks.' };
const PRAISE = { mate: 'Checkmate!', check: 'Check! Well done.', castle: 'Castled! Well done.', enpassant: 'Taken! Well done.', promote: 'Promoted! Well done.', stalemate: 'Stalemate: a draw.', draw: 'It is a draw.', take: 'Good choice!', fork: 'Fork! Well done.', pin: 'Pinned! Well done.', skewer: 'Skewer! Well done.' };
const BLOCKED = { escape: 'That does not get your king out of check.' };
const THREAT = '#e0457a';

const RULES = {
  [ROOK]: 'A rook moves in straight lines and cannot jump.',
  [BISHOP]: 'A bishop moves only diagonally and cannot jump.',
  [QUEEN]: 'A queen moves straight or diagonally and cannot jump.',
  [KING]: 'A king moves just one square.',
  [KNIGHT]: 'A knight moves in an L: two squares, then one to the side.',
  [PAWN]: 'A pawn moves forward, and only takes diagonally.',
};

export const square = (name) => (name.charCodeAt(1) - 49) * 16 + name.charCodeAt(0) - 97;

export function setUp(step) {
  const board = new Int8Array(128);
  let hero = -1;
  step.pieces.split('/').forEach((side, color) => {
    for (const text of side.trim().split(/\s+/).filter(Boolean)) {
      const sq = square(text.slice(1));
      board[sq] = LETTERS[text[0]] | (color << 3);
      if (hero < 0) hero = sq;
    }
  });
  return { board, hero, stars: new Set((step.stars || '').split(' ').filter(Boolean).map(square)) };
}

// Where the piece you are moving may go. There are no kings to protect here, only the way each piece moves.
export function reach({ board, hero }) {
  const type = board[hero] & 7;
  const out = [];
  const enemy = (sq) => board[sq] && board[sq] >> 3 === BLACK;
  if (type === PAWN) {
    if (!board[hero + 16] && !((hero + 16) & 0x88)) {
      out.push(hero + 16);
      if (hero >> 4 === 1 && !board[hero + 32]) out.push(hero + 32);
    }
    for (const side of [15, 17]) if (!((hero + side) & 0x88) && enemy(hero + side)) out.push(hero + side);
    return out;
  }
  const steps = { [KNIGHT]: KNIGHT_STEPS, [BISHOP]: DIAGONALS, [ROOK]: STRAIGHTS, [QUEEN]: KING_STEPS, [KING]: KING_STEPS }[type];
  const slides = type === BISHOP || type === ROOK || type === QUEEN;
  for (const step of steps) {
    for (let to = hero + step; !(to & 0x88); to += step) {
      if (!board[to] || enemy(to)) out.push(to);
      if (!slides || board[to]) break;
    }
  }
  return out;
}

export function advance(state, to) {
  const board = state.board.slice();
  const captured = board[to];
  let piece = board[state.hero];
  const promoted = (piece & 7) === PAWN && to >> 4 === 7;
  if (promoted) piece = QUEEN | (WHITE << 3);
  board[state.hero] = 0;
  board[to] = piece;
  const stars = new Set(state.stars);
  const starred = stars.delete(to);
  return { board, hero: to, stars, captured, promoted, starred };
}

const enemies = (board) => board.reduce((n, p) => n + (p && p >> 3 === BLACK ? 1 : 0), 0);
export const solved = (state) => !state.stars.size && !enemies(state.board);

// Whether the step can still be finished from here (a pawn can walk past what it needed).
export function solvable(state, seen = new Set()) {
  if (solved(state)) return true;
  const key = `${state.hero}:${state.board[state.hero]}:${[...state.stars]}:${state.board.join('')}`;
  if (seen.has(key)) return false;
  seen.add(key);
  return reach(state).some((to) => solvable(advance(state, to), seen));
}

/* host: { view, store, load, play, renderEval, closePromotion, showScreen, showing } */
export function createLessons(host) {
  const $ = (selector) => document.querySelector(selector);
  const { view } = host;
  const stored = host.load('pawns-lessons', []);
  const done = new Set(Array.isArray(stored) ? stored : []);
  let lesson = null;
  let index = 0;
  let state = null;
  let finished = false; // this step is solved
  let stuck = false;
  let tried = false; // showing the rule after a move that is not allowed
  let slide = null;
  let last = [];
  let moved = false;
  let wrong = ''; // why the last move was not what was asked, while it is still on the board
  let arrows = [];
  let turn = 0; // stops a late take-back from touching a different step
  let ply = 0; // how far through a `dance` we are
  let waiting = false; // for Black to answer

  const count = () => LESSONS.filter((l) => done.has(l.id)).length;
  const nextLesson = () => LESSONS[LESSONS.indexOf(lesson) + 1];

  const playing = () => !!lesson.steps[index].fen; // a step with the real rules

  function begin(step) {
    index = step;
    const { fen } = lesson.steps[step];
    state = fen ? { game: new Game(fen) } : setUp(lesson.steps[step]);
    finished = stuck = tried = moved = waiting = false;
    ply = 0;
    wrong = '';
    arrows = [];
    turn++;
    slide = null;
    last = [];
    showJump();
  }

  // Black's pawn jumping, which is what makes en passant possible.
  function showJump() {
    const { jump } = lesson.steps[index];
    if (!jump) return;
    last = jump.split(' ').map(square);
    slide = [[...last]];
  }

  // The board, the line of stars and pawns left, and the words under it.
  function draw() {
    const step = lesson.steps[index];
    const key = `lesson:${lesson.id}:${index}`;
    const targets = new Map();
    const marks = {};
    if (playing()) {
      const { game } = state;
      let shown = arrows;
      if (!finished && !wrong && !waiting) {
        for (const m of game.legal()) {
          if (!targets.has(moveFrom(m))) targets.set(moveFrom(m), new Map());
          targets.get(moveFrom(m)).set(moveTo(m), !!game.board[moveTo(m)]);
        }
        if (step.threat && game.inCheck()) shown = [{ from: square(step.threat), to: game.kings[WHITE], color: THREAT }];
        if (step.watch) {
          const [from, to] = step.watch.split(' ').map(square);
          shown = [{ from, to, color: THREAT }];
        }
      }
      view.show({ board: game.board, targets, arrows: shown, last, slide: slide || [], dots: true, flipped: false, key });
      const refused = step.goal === 'castle' && game.inCheck() ? 'You cannot castle while you are in check.'
        : step.blocked || BLOCKED[step.goal] || 'That piece cannot go there.';
      const goal = step.goal === 'promote' ? `Goal: make a ${step.become === KNIGHT ? 'knight' : 'queen'}`
        : step.dance ? `Goal: the same position three times (${1 + Math.floor(ply / 2)} of 3)`
          : GOALS[step.goal];
      return { goal: finished ? '' : goal, note: wrong || (tried ? refused : ''), style: wrong ? ' stuck' : tried ? ' hint' : '' };
    }
    for (const sq of state.stars) marks[sq] = 'star';
    if (!finished && !stuck) {
      const to = reach(state);
      targets.set(state.hero, new Map(to.map((sq) => [sq, !!state.board[sq]])));
      // The first step of each lesson shows where the piece can go before you touch it.
      if (index === 0 && !moved) for (const sq of to) marks[sq] = `${marks[sq] || ''} ${state.board[sq] ? 'ring' : 'dot'}`;
    }
    view.show({ board: state.board, targets, marks, last, slide: slide || [], dots: true, flipped: false, key });
    const left = state.stars.size;
    const pawns = enemies(state.board);
    return {
      goal: finished ? '' : [left ? `Stars left: ${left}` : '', pawns ? `Pawns to take: ${pawns}` : ''].filter(Boolean).join(' · '),
      note: stuck ? 'You cannot finish from here. Start over.' : tried ? RULES[state.board[state.hero] & 7] : '',
      style: stuck ? ' stuck' : tried ? ' hint' : '',
    };
  }

  function render() {
    host.closePromotion();
    const step = lesson.steps[index];
    const { goal, note, style } = draw();
    slide = null;
    host.renderEval(null);
    $('#player-top').innerHTML = '';
    $('#player-bottom').innerHTML = '';

    $('#lesson-name').textContent = lesson.name;
    $('#lesson-pips').innerHTML = lesson.steps.map((_, i) => `<i class="${i < index || (i === index && finished) ? 'done' : i === index ? 'now' : ''}"></i>`).join('');
    $('#lesson-face').innerHTML = pieceSVG(lesson.piece);
    $('#lesson-text').textContent = step.text;
    $('#lesson-goal').textContent = goal;

    const feedback = $('#lesson-feedback');
    const complete = finished && index === lesson.steps.length - 1;
    const praise = PRAISE[step.goal] || 'Well done!';
    feedback.textContent = complete ? `${step.goal === 'mate' ? 'Checkmate! ' : ''}Lesson complete!` : finished ? praise : note;
    feedback.className = `cheer${finished ? '' : style}`;

    const next = $('#lesson-next');
    next.disabled = !finished;
    const after = nextLesson();
    next.textContent = !complete ? 'Next' : after ? `Next: ${after.short || after.name.replace('The ', '')}` : 'All lessons';
  }

  function record() {
    if (index !== lesson.steps.length - 1) return;
    done.add(lesson.id);
    host.store('pawns-lessons', [...done]);
  }

  // A move in a step with the real rules. A move that misses the goal is shown, explained and taken back.
  function playReal(from, to, dragged) {
    const { game } = state;
    const step = lesson.steps[index];
    if (finished || wrong || waiting) return render();
    const options = game.legal().filter((move) => moveFrom(move) === from && moveTo(move) === to);
    if (!options.length) return render();
    // A pawn reaching the far side: ask what it should become.
    if (movePromo(options[0])) {
      const mine = turn;
      return host.askPromotion(options, to, (chosen) => {
        if (turn === mine) settle(chosen, from, to, false);
      }, game, render);
    }
    return settle(options[0], from, to, dragged);
  }

  // Black's answer in a `dance`, a moment after your move.
  function answer(step) {
    const mine = turn;
    waiting = true;
    setTimeout(() => {
      if (turn !== mine) return;
      const { game } = state;
      const reply = game.findUci(step.dance[ply].split(' ')[1]);
      game.make(reply);
      ply++;
      waiting = false;
      last = [moveFrom(reply), moveTo(reply)];
      slide = [[...last]];
      finished = game.status()?.type === step.draw;
      if (finished) record();
      if (!host.showing()) return;
      host.play(finished ? 'chime' : 'move');
      render();
    }, 450);
  }

  // Which attacks to draw after a tactic has worked.
  const attacks = (step, to) => (step.hits || '').split(' ').filter(Boolean).map((hit) => (hit[0] === '*'
    ? { from: to, to: square(hit.slice(1)), color: THREAT }
    : { from: square(hit.slice(0, 2)), to: square(hit.slice(2)), color: THREAT }));

  function settle(m, from, to, dragged) {
    const { game } = state;
    const step = lesson.steps[index];
    const taken = !!game.board[to];
    if (step.dance) {
      tried = false;
      if (uci(m) !== step.dance[ply].split(' ')[0]) return takeBack(m, from, to, step.miss, dragged);
    }
    game.make(m);
    if (!dragged) slide = [[from, to]];
    last = [from, to];
    tried = false;
    const check = game.inCheck();
    const status = game.status();
    if (step.dance) {
      host.play('move');
      answer(step);
      return render();
    }
    const special = { castle: CASTLE, enpassant: EP }[step.goal];
    if (special) finished = !!(moveFlags(m) & special);
    else if (step.goal === 'check') finished = check;
    else if (step.goal === 'mate') finished = status?.type === 'checkmate';
    else if (step.goal === 'promote') finished = movePromo(m) === step.become && (!step.takes || taken);
    else if (step.goal === 'stalemate') finished = status?.type === 'stalemate';
    else if (step.goal === 'draw') finished = status?.type === step.draw;
    else if (step.answer) finished = step.answer.split(' ').includes(uci(m));
    else finished = true; // getting out of check: every legal move does
    // Clearing the way for castling: the move stands and it is White's turn again.
    if (!finished && step.prepare && game.castling & 3 && !check) {
      const parts = toFen(game).split(' ');
      parts[1] = 'w';
      parts[3] = '-';
      state.game = new Game(parts.join(' '));
      host.play('move');
      return render();
    }
    if (finished) {
      if (step.goal === 'check' || step.goal === 'mate') arrows = [{ from: to, to: game.kings[game.turn], color: THREAT }];
      else arrows = attacks(step, to);
      host.play('chime');
      record();
    } else {
      wrong = step.miss || MISSED[step.goal] ? step.miss || MISSED[step.goal]
        : step.goal === 'promote' ? (movePromo(m) ? `Pick the ${step.become === KNIGHT ? 'knight' : 'queen'} this time.` : 'Promote the pawn.')
        : step.goal === 'stalemate' ? (check ? 'That is check, not stalemate.' : 'Black can still move. Leave the king no square, without checking it.')
        : step.goal === 'draw' ? 'That does not draw the game yet.'
        : step.goal === 'castle' ? (step.prepare ? (game.castling & 3 ? 'Castle first, before anything else.' : 'Once your king or rook has moved, you cannot castle.') : 'That is not castling: move your king two squares.')
        : step.goal === 'enpassant' ? 'En passant only works right away. Take that pawn now.'
        : step.goal === 'check' ? 'That is not check: the king is not attacked.'
        : status?.type === 'stalemate' ? 'Careful: no move and no check is stalemate, only a draw.'
          : check ? 'Check, but not mate. The king can still get out.' : 'That is not even check.';
      // Show the way out.
      if (step.goal === 'mate' && check) {
        const out = game.legal()[0];
        arrows = [{ from: moveFrom(out), to: moveTo(out), color: THREAT }];
      }
      host.play(taken ? 'capture' : 'move');
      return revert(from, to);
    }
    return render();
  }

  // A move that is not the one for this step, shown briefly and then undone.
  function takeBack(m, from, to, note, dragged) {
    state.game.make(m);
    if (!dragged) slide = [[from, to]];
    last = [from, to];
    wrong = note;
    host.play('move');
    return revert(from, to);
  }

  function revert(from, to) {
    const step = lesson.steps[index];
    const { game } = state;
    const mine = ++turn;
    setTimeout(() => {
      if (turn !== mine) return;
      game.undo();
      arrows = [];
      last = [];
      const note = wrong;
      wrong = '';
      if (!host.showing()) return;
      if (step.jump) last = step.jump.split(' ').map(square);
      slide = [[to, from]];
      render();
      // Keep the reason on screen after the piece has gone back.
      $('#lesson-feedback').textContent = note;
      $('#lesson-feedback').className = 'cheer stuck';
    }, 1400);
    return render();
  }

  function move(from, to, dragged) {
    if (playing()) return playReal(from, to, dragged);
    if (finished || stuck || from !== state.hero || !reach(state).includes(to)) return render();
    const after = advance(state, to);
    if (!dragged) slide = [[from, to]];
    last = [from, to];
    state = after;
    moved = true;
    tried = false;
    finished = solved(state);
    stuck = !finished && !solvable(state);
    host.play(finished ? 'chime' : after.promoted ? 'promote' : after.captured || after.starred ? 'capture' : 'move');
    if (finished) record();
    render();
  }

  return {
    get current() {
      return lesson;
    },
    // The finished lessons, for an account to save or replace.
    get done() {
      return [...done];
    },
    set done(ids) {
      done.clear();
      for (const id of ids) done.add(id);
    },
    move,
    // A press on a square with nothing to pick up: go there if the piece can, otherwise say how it moves.
    press(sq) {
      if (finished || stuck || wrong || waiting || sq < 0) return;
      if (!playing()) {
        if (sq === state.hero) return;
        if (reach(state).includes(sq)) return move(state.hero, sq, false);
      }
      tried = true;
      render();
    },
    start(id) {
      lesson = LESSONS.find((l) => l.id === id) || LESSONS[0];
      begin(0);
    },
    open: render,
    restart() {
      begin(index);
      render();
    },
    next() {
      if (!finished) return;
      if (index < lesson.steps.length - 1) begin(index + 1);
      else if (nextLesson()) {
        lesson = nextLesson();
        begin(0);
      } else return host.showScreen('learn');
      render();
    },
    summary: () => `${count()} of ${LESSONS.length} done`,
    list() {
      $('#courses').innerHTML = COURSES.map(({ name, lessons }) => {
        const finishedHere = lessons.filter((l) => done.has(l.id)).length;
        return `<section class="course">
          <header><strong>${name}</strong><span>${finishedHere} of ${lessons.length} done</span>
            <div class="progress"><span style="width: ${(finishedHere / lessons.length) * 100}%"></span></div></header>
          <ol class="lessons">${lessons.map((l) => `<li><button type="button" data-lesson="${l.id}">
            <span class="face">${pieceSVG(l.piece)}</span><span><strong>${l.name}</strong><small>${l.about}</small></span>
            ${done.has(l.id) ? '<span class="tick" title="Done">✓</span>' : ''}</button></li>`).join('')}</ol>
        </section>`;
      }).join('');
    },
  };
}
