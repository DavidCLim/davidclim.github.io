// Screens, popups, turns and saving.

import {
  Game, WHITE, BLACK, CASTLE, PAWN, QUEEN, ROOK, BISHOP, KNIGHT,
  moveFrom, moveTo, movePromo, moveFlags, uci,
} from './rules.js?v=1';
import { BOTS } from './bots.js?v=1';
import { BoardView } from './board.js?v=1';
import { AVATARS, pieceSVG, pieceName } from './pieces.js?v=1';
import { play, setMuted } from './sound.js?v=1';

const $ = (selector) => document.querySelector(selector);
const WORTH = [0, 1, 3, 3, 5, 9, 0];
const THEMES = [['sage', 'Sage'], ['midnight', 'Midnight Slate'], ['paper', 'Paper & Ink'], ['contrast', 'High Contrast']];

const load = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const store = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private browsing or a full disk: the game still works, it just is not remembered.
  }
};

const settings = { theme: 'sage', muted: false, ...load('pawns-settings', {}) };
const beaten = new Set(load('pawns-beaten', []));

let match = null; // { mode, bot, side, moves, over, flipped } - this is what gets saved
let game = null;
let log = []; // one entry per move played: notation, squares and what was taken
let screen = 'home';

const view = new BoardView($('#board'), { coords: true, onMove: playerMove });
const preview = new BoardView($('#preview'));

/* ---------- the match ---------- */

const playerColor = () => (match.side === 'b' ? BLACK : WHITE);
const botsTurn = () => match.mode === 'bot' && !match.over && game.turn !== playerColor();

function record(m) {
  const san = game.san(m);
  if (!game.make(m)) throw new Error('illegal move');
  log.push({ san, from: moveFrom(m), to: moveTo(m), flags: moveFlags(m), captured: game.history[game.history.length - 1].captured });
}

function rebuild() {
  game = new Game();
  log = [];
  for (const text of match.moves) record(game.findUci(text));
}

function save() {
  store('pawns-save', match);
}

function newMatch({ mode, bot, side }) {
  stopBot();
  const chosen = side === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : side;
  match = { mode, bot, side: mode === 'bot' ? chosen : 'w', asked: side, moves: [], over: null, flipped: mode === 'bot' && chosen === 'b' };
  rebuild();
  save();
  play('chime');
  showScreen('game');
}

function playMove(m, animate) {
  record(m);
  match.moves.push(uci(m));
  const entry = log[log.length - 1];
  const status = game.status();
  if (status) finish(status);

  if (status) play('chime');
  else if (game.inCheck()) play('check');
  else if (entry.flags & CASTLE) play('chime');
  else play(entry.captured ? 'capture' : 'move');

  const slide = [];
  if (animate) slide.push([entry.from, entry.to]);
  if (entry.flags & CASTLE) {
    slide.push(entry.to > entry.from ? [entry.from + 3, entry.from + 1] : [entry.from - 4, entry.from - 1]);
  }
  render(slide);
  save();
  if (status) setTimeout(showResult, 700);
  else askBot();
}

function finish(result) {
  match.over = result;
  if (match.mode === 'bot' && result.winner === playerColor()) {
    beaten.add(match.bot);
    store('pawns-beaten', [...beaten]);
  }
}

function playerMove(from, to, dragged) {
  const options = game.legal().filter((m) => moveFrom(m) === from && moveTo(m) === to);
  if (!options.length) return render();
  if (movePromo(options[0])) return askPromotion(options, to);
  playMove(options[0], !dragged);
}

/* ---------- the bot ---------- */

let worker = null;
let request = 0;
let thinking = false;

function askBot() {
  if (!botsTurn() || thinking || screen !== 'game') return;
  thinking = true;
  const id = ++request;
  const started = performance.now();
  if (!worker) worker = new Worker(new URL('./worker.js?v=1', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    if (data.id !== id) return;
    setTimeout(() => {
      if (id !== request) return;
      thinking = false;
      playMove(game.findUci(data.move), true);
    }, Math.max(0, BOTS[match.bot].pause - (performance.now() - started)));
  };
  worker.postMessage({ id, moves: match.moves, bot: match.bot });
  renderPlayers();
}

function stopBot() {
  request++;
  if (thinking && worker) {
    worker.terminate();
    worker = null;
  }
  thinking = false;
}

/* ---------- the game screen ---------- */

function render(slide = []) {
  closePromotion();
  const targets = new Map();
  if (!match.over && !botsTurn()) {
    for (const m of game.legal()) {
      const from = moveFrom(m);
      if (!targets.has(from)) targets.set(from, new Map());
      targets.get(from).set(moveTo(m), !!game.board[moveTo(m)] || (moveFlags(m) & 2) !== 0);
    }
  }
  const last = log[log.length - 1];
  view.show({
    board: game.board,
    flipped: match.flipped,
    last: last ? [last.from, last.to] : [],
    check: game.inCheck() ? game.kings[game.turn] : -1,
    targets,
    slide,
  });
  renderPlayers();
  renderMoves();
  renderButtons();
}

function material(color) {
  let total = 0;
  for (let sq = 0; sq < 120; sq++) {
    const piece = game.board[sq];
    if (!(sq & 0x88) && piece && piece >> 3 === color) total += WORTH[piece & 7];
  }
  return total;
}

function renderPlayers() {
  const bottom = match.flipped ? BLACK : WHITE;
  for (const [id, color] of [['#player-top', bottom ^ 1], ['#player-bottom', bottom]]) {
    const isBot = match.mode === 'bot' && color !== playerColor();
    const bot = BOTS[match.bot];
    const name = isBot ? bot.name : match.mode === 'bot' ? 'You' : color === WHITE ? 'White' : 'Black';
    const avatar = isBot ? AVATARS[match.bot] : AVATARS[color === WHITE ? 'white' : 'black'];
    const taken = log.filter((e) => e.captured && e.captured >> 3 !== color).map((e) => e.captured);
    taken.sort((a, b) => WORTH[a & 7] - WORTH[b & 7] || (a & 7) - (b & 7));
    const icons = taken.map((p, i) => `<span class="taken${i && (taken[i - 1] & 7) === (p & 7) ? ' same' : ''}" title="${pieceName(p)}">${pieceSVG(p)}</span>`).join('');
    const lead = material(color) - material(color ^ 1);
    const turn = !match.over && game.turn === color;
    const el = $(id);
    el.classList.toggle('active', turn);
    el.innerHTML = `<div class="avatar">${avatar}</div>
      <div class="who">
        <div class="name">${name}${isBot ? ` <span class="elo">${bot.elo}</span>` : ''}${isBot && thinking ? ' <span class="thinking">thinking…</span>' : ''}</div>
        <div class="captured">${icons}${lead > 0 ? `<span class="lead">+${lead}</span>` : ''}</div>
      </div>`;
  }
}

const REASONS = {
  checkmate: 'Checkmate', stalemate: 'Stalemate', resign: 'Resignation',
  threefold: 'Threefold repetition', fifty: '50-move rule', insufficient: 'Insufficient material',
};

function renderMoves() {
  let html = '';
  for (let i = 0; i < log.length; i += 2) {
    const cell = (j) => (log[j] ? `<span class="san${j === log.length - 1 ? ' latest' : ''}">${log[j].san}</span>` : '<span></span>');
    html += `<li><span class="num">${i / 2 + 1}.</span>${cell(i)}${cell(i + 1)}</li>`;
  }
  if (match.over) {
    const score = match.over.winner === WHITE ? '1-0' : match.over.winner === BLACK ? '0-1' : '½-½';
    html += `<li class="result">${score} · ${REASONS[match.over.type]}</li>`;
  }
  const list = $('#moves');
  list.innerHTML = html || '<li class="empty">No moves yet</li>';
  list.scrollTop = list.scrollHeight;
  const last = log.length - 1;
  $('#drawer-last').textContent = last < 0 ? 'Moves' : `${Math.floor(last / 2) + 1}${last % 2 ? '…' : '.'} ${log[last].san}`;
}

// How many moves Undo would take back: in a bot game, your move and the reply to it.
function undoCount() {
  if (match.over) return 0;
  const moves = match.moves.length;
  if (match.mode !== 'bot') return Math.min(1, moves);
  const mine = playerColor(); // White's moves sit at even positions, Black's at odd ones.
  for (let i = moves - 1; i >= 0; i--) if (i % 2 === mine) return moves - i;
  return 0;
}

function renderButtons() {
  $('#btn-undo').disabled = !undoCount();
  const resign = $('#btn-resign');
  resign.disabled = !!match.over;
  resign.textContent = 'Resign';
  resign.classList.remove('sure');
}

/* ---------- promotion ---------- */

function closePromotion() {
  view.board.querySelector('.promo')?.remove();
}

function askPromotion(options, to) {
  closePromotion();
  const [col, row] = view.place(to);
  const color = game.turn;
  const overlay = document.createElement('div');
  overlay.className = 'promo';
  const picker = document.createElement('div');
  picker.className = 'promo-picker';
  picker.style.left = `${col * 12.5}%`;
  picker.style[row === 0 ? 'top' : 'bottom'] = '0';
  const order = [QUEEN, ROOK, BISHOP, KNIGHT];
  if (row !== 0) order.reverse();
  for (const type of order) {
    const button = document.createElement('button');
    button.type = 'button';
    button.title = pieceName(type | (color << 3)).split(' ')[1];
    button.setAttribute('aria-label', button.title);
    button.innerHTML = pieceSVG(type | (color << 3));
    button.addEventListener('click', () => {
      closePromotion();
      playMove(options.find((m) => movePromo(m) === type), false);
    });
    picker.append(button);
  }
  overlay.append(picker);
  overlay.addEventListener('pointerdown', (event) => {
    event.stopPropagation();
    if (event.target === overlay) render();
  });
  view.board.append(overlay);

  // Show the pawn waiting on the last rank while the player chooses.
  const from = moveFrom(options[0]);
  const pawn = view.sprites.get(from);
  if (pawn && (game.board[from] & 7) === PAWN) {
    view.sprites.get(to)?.classList.add('hidden');
    view.moveSprite(pawn, to);
  }
}

/* ---------- popups ---------- */

const dialogs = { new: $('#dlg-new'), over: $('#dlg-over'), settings: $('#dlg-settings'), help: $('#dlg-help') };

function open(name) {
  for (const dialog of Object.values(dialogs)) if (dialog.open) dialog.close();
  dialogs[name].showModal();
}

for (const dialog of Object.values(dialogs)) {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || event.target.closest('[data-close]')) dialog.close();
  });
}

const form = $('#new-form');

function openNewGame(mode) {
  $('#bot-list').innerHTML = Object.entries(BOTS).map(([id, bot]) => `
    <label class="bot">
      <input type="radio" name="bot" value="${id}">
      <span class="avatar">${AVATARS[id]}</span>
      <span class="bot-text"><strong>${bot.name} <span class="elo">${bot.elo}</span></strong><small>${bot.blurb}</small></span>
      ${beaten.has(id) ? '<span class="tick" title="You have beaten this bot">✓</span>' : ''}
    </label>`).join('');
  form.elements.mode.value = mode || match?.mode || 'bot';
  form.elements.side.value = match?.asked || 'w';
  form.elements.bot.value = BOTS[match?.bot] ? match.bot : 'sam';
  syncNewGame();
  open('new');
}

function syncNewGame() {
  $('#bot-options').hidden = form.elements.mode.value !== 'bot';
}

form.addEventListener('change', syncNewGame);
form.addEventListener('submit', (event) => {
  event.preventDefault();
  dialogs.new.close();
  newMatch({ mode: form.elements.mode.value, bot: form.elements.bot.value, side: form.elements.side.value });
});

function showResult() {
  const result = match?.over;
  if (!result || screen !== 'game') return;
  const winner = result.winner;
  const colorName = (c) => (c === WHITE ? 'White' : 'Black');
  let title = REASONS[result.type];
  let text = '';
  if (winner === null) {
    title = result.type === 'stalemate' ? 'Stalemate' : 'Draw';
    text = {
      stalemate: 'No legal moves, so it is a draw.',
      threefold: 'The same position came up three times.',
      fifty: '50 moves each with no capture or pawn move.',
      insufficient: 'Neither side has enough pieces to checkmate.',
    }[result.type];
  } else if (match.mode === 'bot') {
    const name = BOTS[match.bot].name;
    if (result.type === 'resign') text = `You resigned. ${name} wins.`;
    else text = winner === playerColor() ? 'You win!' : `${name} wins.`;
  } else {
    text = result.type === 'resign' ? `${colorName(winner ^ 1)} resigned. ${colorName(winner)} wins.` : `${colorName(winner)} wins.`;
  }
  $('#over-title').textContent = title;
  $('#over-text').textContent = text;
  open('over');
}

$('#btn-rematch').addEventListener('click', () => {
  dialogs.over.close();
  newMatch({ mode: match.mode, bot: match.bot, side: match.side });
});

function applySettings() {
  document.body.dataset.theme = settings.theme;
  setMuted(settings.muted);
  $('#sound-on').checked = !settings.muted;
  for (const button of document.querySelectorAll('.theme')) button.setAttribute('aria-pressed', String(button.dataset.value === settings.theme));
  store('pawns-settings', settings);
}

$('#themes').innerHTML = THEMES.map(([value, label]) => `
  <button type="button" class="theme" data-value="${value}">
    <span class="swatch" data-theme="${value}"><i></i><i></i><i></i><i></i></span>${label}
  </button>`).join('');
$('#themes').addEventListener('click', (event) => {
  const button = event.target.closest('.theme');
  if (!button) return;
  settings.theme = button.dataset.value;
  applySettings();
});
$('#sound-on').addEventListener('change', (event) => {
  settings.muted = !event.target.checked;
  applySettings();
  play('move');
});

/* ---------- home preview: two bots playing quietly ---------- */

let demo = null;

function startPreview() {
  if (demo || document.hidden) return;
  const state = { game: new Game(), moves: [], worker: new Worker(new URL('./worker.js?v=1', import.meta.url), { type: 'module' }) };
  demo = state;
  const draw = (slide = [], last = []) => preview.show({ board: state.game.board, last, slide });
  const ask = () => state.worker.postMessage({ id: 0, moves: state.moves, bot: state.moves.length % 2 ? 'sam' : 'maya' });
  state.worker.onmessage = ({ data }) => {
    const m = data.move && state.game.findUci(data.move);
    if (m) {
      state.game.make(m);
      state.moves.push(data.move);
      draw([[moveFrom(m), moveTo(m)]], [moveFrom(m), moveTo(m)]);
    }
    const done = !m || state.game.status() || state.moves.length >= 100;
    state.timer = setTimeout(() => {
      if (done) {
        state.game = new Game();
        state.moves = [];
        draw();
      }
      ask();
    }, done ? 4000 : 1300);
  };
  draw();
  state.timer = setTimeout(ask, 800);
}

function stopPreview() {
  if (!demo) return;
  clearTimeout(demo.timer);
  demo.worker.terminate();
  demo = null;
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopPreview();
  else if (screen === 'home') startPreview();
});

/* ---------- screens and buttons ---------- */

function showScreen(name) {
  screen = name;
  store('pawns-screen', name);
  $('#home').hidden = name !== 'home';
  $('#game').hidden = name !== 'game';
  if (name === 'game') {
    stopPreview();
    render();
    askBot();
  } else {
    stopBot();
    closePromotion();
    $('#resume').hidden = !match || !!match.over;
    startPreview();
  }
}

const actions = {
  home: () => showScreen('home'),
  resume: () => showScreen('game'),
  bot: () => openNewGame('bot'),
  pass: () => openNewGame('pass'),
  new: () => openNewGame(),
  settings: () => open('settings'),
  help: () => open('help'),
  flip: () => {
    match.flipped = !match.flipped;
    save();
    render();
  },
  undo: () => {
    const count = undoCount();
    if (!count) return;
    stopBot();
    match.moves.length -= count;
    rebuild();
    save();
    render();
    play('move');
    askBot();
  },
  resign: (button) => {
    if (match.over) return;
    // Ask twice, so a stray click does not throw the game away.
    if (!button.classList.contains('sure')) {
      button.classList.add('sure');
      button.textContent = 'Sure?';
      setTimeout(() => {
        if (!match.over) renderButtons();
      }, 3000);
      return;
    }
    const loser = match.mode === 'bot' ? playerColor() : game.turn;
    stopBot();
    finish({ type: 'resign', winner: loser ^ 1 });
    save();
    play('chime');
    render();
    showResult();
  },
  drawer: () => {
    const open = $('#panel').classList.toggle('open');
    $('#drawer-handle').setAttribute('aria-expanded', String(open));
  },
};

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-act]');
  if (button && !button.disabled) actions[button.dataset.act](button);
});

for (const el of document.querySelectorAll('[data-pawn]')) el.innerHTML = pieceSVG(PAWN);
applySettings();

// Bring back a game that was in progress when the page was closed or refreshed.
const saved = load('pawns-save', null);
if (saved) {
  try {
    match = saved;
    rebuild();
  } catch {
    match = null;
  }
}
showScreen(match && load('pawns-screen', 'home') === 'game' ? 'game' : 'home');
