// The analysis board: move either side, step through a game, set up a position and see what the engine thinks.

import { Game, START, WHITE, BLACK, PAWN, KING, CASTLE, EP, moveFrom, moveTo, movePromo, moveFlags, uci, sqFrom } from './rules.js?v=26';
import { readText, toPgn, toFen, checkFen, tidyFen, castlingFor } from './notation.js?v=26';
import { openingName } from './openings.js?v=26';
import { pieceSVG, pieceName } from './pieces.js?v=26';

const MATE = 100000;
const BEST_COLOR = '#ffd23f';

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
  let asked = 0;
  let lastScore = 0; // the bar holds still while the next answer is worked out
  const cache = new Map(); // position → the engine's answer

  const position = (ply = lab.ply) => {
    const game = new Game(lab.start);
    for (const entry of lab.line.slice(0, ply)) game.make(game.findUci(entry.uci));
    return game;
  };
  const key = () => `${lab.start}|${lab.line.slice(0, lab.ply).map((e) => e.uci).join(' ')}`;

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
      worker.terminate();
      worker = null;
      busy = false;
    }
  }

  function think() {
    stop();
    if (!shown || !lab.engine || lab.editing || cache.has(key())) return;
    worker ||= new Worker(new URL('./worker.js?v=26', import.meta.url), { type: 'module' });
    const id = asked;
    const wanted = key();
    worker.onmessage = ({ data }) => {
      if (data.id !== id || id !== asked) return;
      busy = false;
      if (cache.size > 400) cache.clear();
      cache.set(wanted, data);
      showEngine();
    };
    busy = true;
    worker.postMessage({ type: 'analyse', id, fen: lab.start, moves: lab.line.slice(0, lab.ply).map((e) => e.uci), time: 1200 });
  }

  // The score, the line the engine likes and the arrow for its first move.
  function showEngine() {
    const answer = lab.engine && !lab.editing ? cache.get(key()) : null;
    $('#lab-engine').checked = lab.engine;
    const score = $('#lab-score');
    const text = $('#lab-line');
    let arrows = [];
    if (!lab.engine) {
      score.textContent = '–';
      text.textContent = 'Engine off';
    } else if (!answer) {
      score.textContent = '…';
      text.textContent = 'Thinking…';
    } else {
      const game = position();
      const over = game.status();
      const value = answer.score;
      if (over) {
        score.textContent = over.type === 'checkmate' ? (over.winner === WHITE ? '1-0' : '0-1') : '½';
        text.textContent = over.type === 'checkmate' ? 'Checkmate' : over.type === 'stalemate' ? 'Stalemate' : 'Drawn position';
      } else {
        if (Math.abs(value) > MATE - 1000) score.textContent = `${value > 0 ? '' : '-'}M${Math.ceil((MATE - Math.abs(value)) / 2)}`;
        else score.textContent = `${value > 0 ? '+' : ''}${(value / 100).toFixed(1)}`;
        const words = [];
        let number = game.full;
        for (const [i, move] of (answer.line || []).entries()) {
          const m = game.findUci(move);
          if (!m) break;
          if (game.turn === WHITE) words.push(`${number}.`);
          else if (i === 0) words.push(`${number}…`);
          words.push(game.san(m));
          if (game.turn === BLACK) number++;
          game.make(m);
        }
        text.textContent = words.join(' ');
        if (answer.best) arrows = [{ from: sqFrom(answer.best), to: sqFrom(answer.best.slice(2)), color: BEST_COLOR }];
      }
    }
    if (answer) lastScore = answer.score;
    host.renderEval(lab.engine && !lab.editing ? lastScore : null, lab.flipped);
    if (view.position) {
      view.position.arrows = arrows;
      view.drawArrows();
    }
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
