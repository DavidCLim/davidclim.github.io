// The analysis board: move either side, step through a game, set up a position and see what the engine thinks.

import { Game, START, WHITE, BLACK, PAWN, KING, CASTLE, EP, moveFrom, moveTo, movePromo, moveFlags, uci, sqFrom } from './rules.js?v=106';
import { readText, toPgn, toFen, checkFen, tidyFen, castlingFor } from './notation.js?v=106';
import { openingName, bookLength } from './openings.js?v=106';
import { KINDS, winChance, gradeOf } from './review.js?v=106';
import { pieceSVG, pieceName } from './pieces.js?v=106';

const MATE = 100000;
const ARROWS = ['#ffd23f', '#9fc3ff', '#c9cde0']; // the best move, then the next two
const THINK = 8000; // how long one position is looked at, ms
const EARLIER = 1500; // for the position before, when it has not been looked at yet

/* host: what the rest of the game lends us: { view, settings, playerBar, avatars, renderEval, askPromotion,
   closePromotion, slidesFor, play } */
export function createAnalysis(host) {
  const $ = (selector) => document.querySelector(selector);
  const { view } = host;

  const lab = {
    start: START,
    line: [], // { uci, san, from, to, flags, captured }
    ply: 0,
    flipped: false,
    engine: true,
    names: null, // { w, b } from a loaded game
    loaded: null, // the line of a loaded game, so side lines can be left again
    editing: null, // { board, turn, tool } while setting up a position
  };

  let slide = null;
  let shown = false;
  let worker = null;
  let busy = false;
  let fallback = false; // Stockfish cannot run here, so the worker is using the engine of its own
  let asked = 0;
  let lastScore = 0; // the bar holds still while the next answer is worked out
  const cache = new Map(); // position → the engine's answer

  const position = (ply = lab.ply) => {
    const game = new Game(lab.start);
    for (const entry of lab.line.slice(0, ply)) game.make(game.findUci(entry.uci));
    return game;
  };
  const key = (ply = lab.ply) => `${lab.start}|${lab.line.slice(0, ply).map((e) => e.uci).join(' ')}`;

  function entryFor(game, m) {
    const entry = { uci: uci(m), san: game.san(m), from: moveFrom(m), to: moveTo(m), flags: moveFlags(m) };
    game.make(m);
    entry.captured = game.history[game.history.length - 1].captured;
    return entry;
  }

  function entries(start, moves) {
    const game = new Game(start);
    return moves.map((text) => entryFor(game, game.findUci(text)));
  }

  /* ---------- the engine ---------- */

  function stop() {
    asked++;
    if (busy) {
      // Stockfish can be told to stop; the other engine only stops with its worker.
      if (fallback) {
        worker.terminate();
        worker = null;
      } else worker.postMessage({ type: 'stop' });
      busy = false;
    }
  }

  // Looks at the position before this one first if it is new, so the move just made can be graded.
  function think() {
    stop();
    if (!shown || !lab.engine || lab.editing) return;
    const wanted = [];
    if (lab.ply && !(cache.get(key(lab.ply - 1))?.depth >= 5)) wanted.push([lab.ply - 1, EARLIER]);
    if (!cache.get(key())?.done) wanted.push([lab.ply, THINK]);
    if (!wanted.length) return;
    worker ||= new Worker(new URL('./worker.js?v=106', import.meta.url), { type: 'module' });
    const id = asked;
    const ask = () => {
      const [ply, time] = wanted.shift();
      const at = key(ply);
      worker.onmessage = ({ data }) => {
        if (data.fallback) fallback = true;
        if (data.id !== id || id !== asked) return;
        if (!data.done) {
          if (cache.size > 400) cache.clear();
          if (!cache.get(at) || data.depth >= cache.get(at).depth) cache.set(at, { depth: data.depth, score: data.score, lines: data.lines });
          showEngine();
          return;
        }
        // Only a full-length look counts as finished.
        if (time === THINK && cache.get(at)) cache.get(at).done = true;
        if (wanted.length) return ask();
        busy = false;
        showEngine();
      };
      busy = true;
      worker.postMessage({ type: 'explore', id, fen: lab.start, moves: lab.line.slice(0, ply).map((e) => e.uci), count: 3, time });
    };
    ask();
  }

  const scoreText = (value) => {
    if (Math.abs(value) > MATE - 1000) return `${value > 0 ? '' : '-'}M${Math.ceil((MATE - Math.abs(value)) / 2)}`;
    return `${value > 0 ? '+' : ''}${(value / 100).toFixed(1)}`;
  };

  // A line of moves from this position, numbered the usual way.
  function words(moves) {
    const game = position();
    const out = [];
    let number = game.full;
    for (const [i, move] of moves.entries()) {
      const m = game.findUci(move);
      if (!m) break;
      if (game.turn === WHITE) out.push(`${number}.`);
      else if (i === 0) out.push(`${number}…`);
      out.push(game.san(m));
      if (game.turn === BLACK) number++;
      game.make(m);
    }
    return out.join(' ');
  }

  // What the engine thinks of the move that led here.
  function grade() {
    if (!lab.engine || lab.editing || !lab.ply) return null;
    const before = cache.get(key(lab.ply - 1));
    const now = cache.get(key());
    if (!before?.lines.length || before.depth < 5 || !now || now.depth < 5) return null;
    const entry = lab.line[lab.ply - 1];
    if (lab.start === START && lab.ply <= bookLength(lab.line.slice(0, lab.ply).map((e) => e.san))) return { entry, kind: 'book' };
    const earlier = position(lab.ply - 1);
    const sign = earlier.turn === WHITE ? 1 : -1;
    const [first] = before.lines;
    if (first.move === entry.uci) return { entry, kind: 'best' };
    // A move among the engine's own choices keeps the score it had in that same search.
    const known = before.lines.find((l) => l.move === entry.uci);
    const after = known ? known.score : now.score;
    const kind = gradeOf(Math.max(0, winChance(before.score * sign) - winChance(after * sign)));
    const m = earlier.findUci(first.move);
    return { entry, kind, better: m ? earlier.san(m) : '' };
  }

  function showGrade() {
    const verdict = grade();
    const note = $('#lab-grade');
    note.hidden = !verdict;
    let badge = null;
    if (verdict) {
      const { entry, kind, better } = verdict;
      const { label, sign, color } = KINDS[kind];
      let text = kind === 'book' ? `${entry.san} is a book move.` : kind === 'best' ? `${entry.san} is the best move.`
        : `${entry.san} is ${/^[aeiou]/i.test(label) ? 'an' : 'a'} ${label.toLowerCase()}${kind === 'good' || kind === 'excellent' ? ' move' : ''}.`;
      if (better && kind !== 'excellent') text += ` Best was ${better}.`;
      note.innerHTML = '<b></b><span></span>';
      note.firstChild.textContent = sign;
      note.firstChild.style.background = color;
      note.lastChild.textContent = text;
      badge = { sq: entry.to, sign, color };
    }
    if (view.position) {
      view.position.badge = badge;
      view.drawBadge();
    }
  }

  // The score, the best few moves and their arrows.
  function showEngine() {
    const answer = lab.engine && !lab.editing ? cache.get(key()) : null;
    $('#lab-engine').checked = lab.engine;
    const score = $('#lab-score');
    const text = $('#lab-line');
    const list = $('#lab-lines');
    let arrows = [];
    let html = '';
    $('#lab-depth').textContent = '';
    if (!lab.engine) {
      score.textContent = '–';
      text.textContent = 'Engine off';
    } else if (!answer) {
      score.textContent = '…';
      text.textContent = 'Thinking…';
    } else {
      const over = position().status();
      if (over) {
        score.textContent = over.type === 'checkmate' ? (over.winner === WHITE ? '1-0' : '0-1') : '½';
        text.textContent = over.type === 'checkmate' ? 'Checkmate' : over.type === 'stalemate' ? 'Stalemate' : 'Drawn position';
      } else {
        score.textContent = scoreText(answer.score);
        text.textContent = '';
        $('#lab-depth').textContent = `Depth ${answer.depth}`;
        html = answer.lines.map((l) => `<li><button type="button" data-move="${l.move}" title="Play this move"><b>${scoreText(l.score)}</b><span>${words(l.line.length ? l.line : [l.move])}</span></button></li>`).join('');
        // Drawn last to first, so the best one lies on top.
        arrows = answer.lines.map((l, i) => ({ from: sqFrom(l.move), to: sqFrom(l.move.slice(2)), color: ARROWS[i] })).reverse();
      }
    }
    text.hidden = !text.textContent;
    // Left alone when nothing changed, so a press on a line is not lost while the engine keeps thinking.
    if (list.dataset.html !== html) {
      list.innerHTML = html;
      list.dataset.html = html;
    }
    if (answer) lastScore = answer.score;
    host.renderEval(lab.engine && !lab.editing ? lastScore : null, lab.flipped);
    if (view.position) {
      view.position.arrows = arrows;
      view.drawArrows();
    }
    showGrade();
  }

  /* ---------- drawing ---------- */

  const diverged = () => lab.loaded && (lab.line.length > lab.loaded.length || lab.line.some((e, i) => e.uci !== lab.loaded[i].uci));

  function players(board) {
    const bottom = lab.flipped ? BLACK : WHITE;
    for (const [id, color] of [['#player-top', bottom ^ 1], ['#player-bottom', bottom]]) {
      const name = (lab.names && (color === WHITE ? lab.names.w : lab.names.b)) || (color === WHITE ? 'White' : 'Black');
      const turn = board === color ? '<span class="lead">to move</span>' : '';
      $(id).innerHTML = host.playerBar({ name, avatar: color === WHITE ? host.avatars.white : host.avatars.black }, turn);
    }
  }

  function moveList() {
    const [, turn, , , , full] = lab.start.split(' ');
    const first = turn === 'b' ? 1 : 0;
    const cell = (i) => (lab.line[i] ? `<button type="button" data-ply="${i + 1}" class="${lab.ply === i + 1 ? 'current' : ''}">${lab.line[i].san}</button>` : '<span></span>');
    let html = '';
    for (let slot = 0; slot < lab.line.length + first; slot += 2) {
      const i = slot - first;
      html += `<li><span class="num">${Number(full) + slot / 2}.</span>${i < 0 ? '<span class="num">…</span>' : cell(i)}${cell(i + 1)}</li>`;
    }
    const list = $('#lab-moves');
    list.innerHTML = html || '<li class="empty">Move either side to start exploring</li>';
    const current = list.querySelector('.current');
    if (!current) list.scrollTop = 0;
    else if (current.offsetTop - list.offsetTop < list.scrollTop || current.offsetTop - list.offsetTop > list.scrollTop + list.clientHeight - 30) {
      list.scrollTop = current.offsetTop - list.offsetTop - list.clientHeight / 2;
    }
  }

  function renderSetup() {
    const { board, turn, tool } = lab.editing;
    view.show({ board, flipped: lab.flipped, key: 'setup', dots: false });
    players(-1);
    host.renderEval(null);
    for (const button of document.querySelectorAll('#lab-palette [data-piece]')) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.piece) === tool));
    }
    for (const input of document.querySelectorAll('#lab-setup [name=lab-turn]')) input.checked = Number(input.value) === turn;
  }

  function render() {
    if (!shown) return;
    host.closePromotion();
    const editing = !!lab.editing;
    $('#lab-setup').hidden = !editing;
    $('#lab-main').hidden = editing;
    $('#lab-nav').hidden = editing;
    $('#lab-actions').hidden = editing;
    if (editing) return renderSetup();

    const game = position();
    const last = lab.line[lab.ply - 1];
    const targets = new Map();
    for (const m of game.legal()) {
      const from = moveFrom(m);
      if (!targets.has(from)) targets.set(from, new Map());
      targets.get(from).set(moveTo(m), !!game.board[moveTo(m)] || (moveFlags(m) & EP) !== 0);
    }
    view.show({
      board: game.board, targets, dots: host.settings.dots, flipped: lab.flipped, key: `lab:${key()}`,
      last: last ? [last.from, last.to] : [], slide: slide || [],
    });
    slide = null;
    players(game.turn);
    moveList();
    const name = lab.start === START ? openingName(lab.line.slice(0, lab.ply).map((e) => e.san)) : 'Custom position';
    $('#lab-opening').textContent = name;
    $('#lab-back').hidden = !diverged();
    $('#lab-actions [data-act=labPgn]').disabled = !lab.line.length;
    showEngine();
    think();
  }

  /* ---------- moving about ---------- */

  const sound = (entry) => host.play(entry.flags & CASTLE ? 'chime' : entry.captured ? 'capture' : 'move');

  function goTo(ply) {
    if (lab.editing) return;
    const next = Math.max(0, Math.min(lab.line.length, ply));
    if (next === lab.ply) return;
    if (next === lab.ply + 1) {
      slide = host.slidesFor(lab.line[next - 1]);
      sound(lab.line[next - 1]);
    } else if (next === lab.ply - 1) slide = host.slidesFor(lab.line[lab.ply - 1]).map(([a, b]) => [b, a]);
    lab.ply = next;
    render();
  }

  function make(m, animate) {
    const game = position();
    const entry = entryFor(game, m);
    // Playing the move that is already next just steps forward; a different one starts a new line from here.
    if (lab.line[lab.ply]?.uci !== entry.uci) lab.line = [...lab.line.slice(0, lab.ply), entry];
    lab.ply++;
    if (animate) slide = host.slidesFor(entry);
    sound(entry);
    render();
  }

  function move(from, to, dragged) {
    const game = position();
    const options = game.legal().filter((m) => moveFrom(m) === from && moveTo(m) === to);
    if (!options.length) return render();
    if (movePromo(options[0])) return host.askPromotion(options, to, (m) => make(m, false), game, render);
    make(options[0], !dragged);
  }

  // A square was pressed that has no move to offer: while setting up, that is where pieces go.
  function press(sq) {
    if (!lab.editing || sq < 0) return;
    const { board, tool } = lab.editing;
    board[sq] = board[sq] === tool ? 0 : tool;
    $('#lab-error').textContent = '';
    renderSetup();
  }

  /* ---------- setting up and loading ---------- */

  function load({ start, moves, names = null, flipped = lab.flipped, atEnd = true }) {
    lab.start = start;
    lab.line = entries(start, moves);
    lab.loaded = moves.length ? lab.line : null;
    lab.ply = atEnd ? lab.line.length : 0;
    lab.names = names;
    lab.flipped = flipped;
    lab.editing = null;
    render();
  }

  const reset = () => load({ start: START, moves: [], flipped: lab.flipped });

  function setUp() {
    stop();
    const game = position();
    lab.editing = { board: game.board.slice(), turn: game.turn, tool: PAWN };
    $('#lab-error').textContent = '';
    render();
  }

  function finishSetUp() {
    const { board, turn } = lab.editing;
    const fen = toFen({ board, turn, castling: 0, ep: -1, half: 0, full: 1 }).replace(' - ', ` ${castlingFor(board)} `);
    const problem = checkFen(fen);
    if (problem) {
      $('#lab-error').textContent = problem;
      return;
    }
    load({ start: tidyFen(fen), moves: [] });
  }

  const palette = $('#lab-palette');
  palette.innerHTML = [WHITE, BLACK].map((color) => [6, 5, 4, 3, 2, 1].map((type) => {
    const piece = type | (color << 3);
    return `<button type="button" data-piece="${piece}" title="${pieceName(piece)}" aria-label="${pieceName(piece)}">${pieceSVG(piece)}</button>`;
  }).join('')).join('') + '<button type="button" class="eraser" data-piece="0">Eraser</button>';
  palette.addEventListener('click', (event) => {
    const button = event.target.closest('[data-piece]');
    if (!button || !lab.editing) return;
    lab.editing.tool = Number(button.dataset.piece);
    renderSetup();
  });
  $('#lab-setup').addEventListener('change', (event) => {
    if (event.target.name !== 'lab-turn' || !lab.editing) return;
    lab.editing.turn = Number(event.target.value);
    $('#lab-error').textContent = '';
  });
  $('#lab-lines').addEventListener('click', (event) => {
    const button = event.target.closest('[data-move]');
    if (!button || lab.editing) return;
    const m = position().findUci(button.dataset.move);
    if (m) make(m, true);
  });
  $('#lab-engine').addEventListener('change', (event) => {
    lab.engine = event.target.checked;
    if (!lab.engine) stop();
    showEngine();
    think();
  });

  return {
    open() {
      shown = true;
      render();
    },
    close() {
      if (!shown) return;
      shown = false;
      lab.editing = null;
      stop();
    },
    move,
    press,
    goTo,
    ply: () => lab.ply,
    length: () => lab.line.length,
    flip() {
      lab.flipped = !lab.flipped;
      render();
    },
    load,
    // Returns a message when the text cannot be read.
    paste(text) {
      const read = readText(text);
      if (read.error) return read.error;
      load({ ...read, atEnd: false });
      return '';
    },
    pgn: () => toPgn(lab.start, lab.line, lab.names),
    fen: () => toFen(position()),
    reset,
    setUp,
    finishSetUp,
    cancelSetUp() {
      lab.editing = null;
      render();
    },
    emptyBoard() {
      if (!lab.editing) return;
      lab.editing.board.fill(0);
      lab.editing.board[4] = KING;
      lab.editing.board[116] = KING | 8;
      renderSetup();
    },
    startingBoard() {
      if (!lab.editing) return;
      const game = new Game();
      lab.editing.board.set(game.board);
      lab.editing.turn = WHITE;
      renderSetup();
    },
    backToGame() {
      if (!diverged()) return;
      const split = lab.loaded.findIndex((e, i) => lab.line[i]?.uci !== e.uci);
      lab.ply = split < 0 ? lab.loaded.length : split;
      lab.line = lab.loaded;
      render();
    },
  };
}
