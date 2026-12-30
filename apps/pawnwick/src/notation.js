// Reading and writing games (PGN) and positions (FEN).

import { Game, START, WHITE, PAWN, KING, uci, sqName } from './rules.js?v=125';

export function toFen(game) {
  const rows = [];
  for (let rank = 7; rank >= 0; rank--) {
    let row = '';
    let gap = 0;
    for (let file = 0; file < 8; file++) {
      const piece = game.board[rank * 16 + file];
      if (!piece) { gap++; continue; }
      if (gap) row += gap;
      gap = 0;
      const letter = ' pnbrqk'[piece & 7];
      row += piece >> 3 === WHITE ? letter.toUpperCase() : letter;
    }
    rows.push(row + (gap || ''));
  }
  const castling = ['K', 'Q', 'k', 'q'].filter((_, i) => game.castling & (1 << i)).join('') || '-';
  return `${rows.join('/')} ${game.turn === WHITE ? 'w' : 'b'} ${castling} ${game.ep < 0 ? '-' : sqName(game.ep)} ${game.half} ${game.full}`;
}

// The castling a board still allows: king and rook both on their home squares.
export function castlingFor(board) {
  let out = '';
  if (board[4] === KING && board[7] === 4) out += 'K';
  if (board[4] === KING && board[0] === 4) out += 'Q';
  if (board[116] === (KING | 8) && board[119] === (4 | 8)) out += 'k';
  if (board[116] === (KING | 8) && board[112] === (4 | 8)) out += 'q';
  return out || '-';
}

// Why a position cannot be played, or '' if it can.
export function checkFen(fen) {
  const [rows, turn] = String(fen).trim().split(/\s+/);
  const ranks = (rows || '').split('/');
  const width = (row) => [...row].reduce((sum, ch) => sum + (/[1-8]/.test(ch) ? Number(ch) : /[pnbrqk]/i.test(ch) ? 1 : 99), 0);
  if (ranks.length !== 8 || ranks.some((row) => width(row) !== 8) || !/^[wb]$/.test(turn || 'w')) return 'That position is not written correctly.';
  const count = (ch) => [...rows].filter((c) => c === ch).length;
  if (count('K') !== 1 || count('k') !== 1) return 'Each side needs exactly one king.';
  if (/p/i.test(ranks[0] + ranks[7])) return 'Pawns cannot stand on the first or last row.';
  for (const side of [/[PNBRQK]/g, /[pnbrqk]/g]) if ((rows.match(side) || []).length > 16) return 'A side cannot have more than 16 pieces.';
  const game = new Game(fen);
  if (game.inCheck(game.turn ^ 1)) return `${game.turn === WHITE ? 'Black' : 'White'} is in check, so it has to be their turn.`;
  return '';
}

// A full, tidy FEN from whatever was typed: missing parts are filled in and impossible castling dropped.
export function tidyFen(fen) {
  const [rows, turn = 'w', castling = '-', ep = '-', half = '0', full = '1'] = String(fen).trim().split(/\s+/);
  const game = new Game(`${rows} ${turn} - - 0 1`);
  const allowed = castlingFor(game.board);
  const rights = [...castling].filter((c) => 'KQkq'.includes(c) && allowed.includes(c)).join('') || '-';
  // En passant only counts when a pawn has just jumped past the square.
  let passing = '-';
  if (/^[a-h][36]$/.test(ep) && ep[1] === (turn === 'w' ? '6' : '3')) {
    const square = (ep.charCodeAt(1) - 49) * 16 + ep.charCodeAt(0) - 97;
    if (game.board[square + (turn === 'w' ? -16 : 16)] === (PAWN | (turn === 'w' ? 8 : 0))) passing = ep;
  }
  const number = (text, low) => (/^\d{1,4}$/.test(text) ? Math.max(low, Number(text)) : low);
  return `${rows} ${turn} ${rights} ${passing} ${number(half, 0)} ${number(full, 1)}`;
}

const plain = (san) => san.replace(/0/g, 'O').replace(/[+#!?]+$/g, '').replace(/e\.p\.$/, '').replace(/([18])([QRBN])$/, '$1=$2');

/* Read a pasted game or position. Gives { start, moves (as uci), names: { w, b } } or { error }. */
export function readText(text) {
  const source = String(text).trim();
  if (!source) return { error: 'Paste a game or a position first.' };
  if (/^[pnbrqkPNBRQK1-8]+(\/[pnbrqkPNBRQK1-8]+){7}(\s|$)/.test(source)) {
    const problem = checkFen(source);
    return problem ? { error: problem } : { start: tidyFen(source), moves: [], names: null };
  }
  const tags = {};
  let body = source.replace(/^\s*\[(\w+)\s+"((?:[^"\\]|\\.)*)"\]\s*$/gm, (_, key, value) => {
    tags[key] = value;
    return '';
  });
  // Comments and side lines are left out; only the moves that were played are kept.
  body = body.replace(/\{[^}]*\}/g, ' ').replace(/;.*$/gm, ' ');
  for (let before = ''; before !== body;) {
    before = body;
    body = body.replace(/\([^()]*\)/g, ' ');
  }
  let start = START;
  if (tags.FEN) {
    const problem = checkFen(tags.FEN);
    if (problem) return { error: problem };
    start = tidyFen(tags.FEN);
  }
  const game = new Game(start);
  const moves = [];
  for (const token of body.split(/\s+/)) {
    const word = token.replace(/^\d+\.+/, '');
    if (!word || /^(\$\d+|\*|1-0|0-1|1\/2-1\/2|[!?]+)$/.test(word)) continue;
    const wanted = plain(word);
    const move = game.legal().find((m) => plain(game.san(m)) === wanted || uci(m) === wanted.toLowerCase());
    if (!move) return { error: `Could not follow the game at "${word.slice(0, 12)}" (move ${game.full}).` };
    if (moves.length >= 600) return { error: 'That game is too long.' };
    game.make(move);
    moves.push(uci(move));
  }
  if (!moves.length && !tags.FEN) return { error: 'No moves or position found in that text.' };
  return { start, moves, names: tags.White || tags.Black ? { w: tags.White || 'White', b: tags.Black || 'Black' } : null };
}

// line: [{ san }], played from `start`.
export function toPgn(start, line, names) {
  const [, turn, , , , full] = start.split(' ');
  const tags = [['Event', 'Pawnwick analysis'], ['White', names?.w || '?'], ['Black', names?.b || '?'], ['Result', '*']];
  if (start !== START) tags.push(['SetUp', '1'], ['FEN', start]);
  const first = turn === 'b' ? 1 : 0;
  const moves = line.map((entry, i) => {
    const ply = i + first;
    const number = Number(full) + Math.floor(ply / 2);
    if (ply % 2 === 0) return `${number}. ${entry.san}`;
    return i === 0 ? `${number}... ${entry.san}` : entry.san;
  });
  return `${tags.map(([k, v]) => `[${k} "${String(v).replace(/["\\]/g, '')}"]`).join('\n')}\n\n${[...moves, '*'].join(' ')}\n`;
}
