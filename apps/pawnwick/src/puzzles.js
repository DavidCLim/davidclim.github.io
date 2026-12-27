// Puzzles: a position where one move wins, to be found. The positions are in puzzle-data.js, each checked when it
// was made, so no engine is asked anything here. Practice puzzles move your puzzle rating; the daily one is the
// same for everybody and builds a streak of days. All of it is kept on this device only.

import { Game, WHITE, moveFrom, moveTo, movePromo, sqFrom, uci } from './rules.js?v=53';
import { PUZZLES } from './puzzle-data.js?v=53';

export const START_RATING = 800;
const REPLY_AFTER = 420; // ms before the other side answers
const BACK_AFTER = 650; // ms a wrong move stays on the board

export function tidyPuzzles(data) {
  const whole = (n, fallback = 0) => (Number.isInteger(n) && n >= 0 ? n : fallback);
  const ids = (list) => (Array.isArray(list) ? list.filter((id) => typeof id === 'string') : []);
  return {
    rating: Math.max(100, whole(data?.rating, START_RATING)),
    solved: whole(data?.solved),
    streak: whole(data?.streak),
    best: whole(data?.best),
    seen: ids(data?.seen),
    current: typeof data?.current === 'string' ? data.current : '',
    missed: !!data?.missed, // the current puzzle has already counted against you
    day: typeof data?.day === 'string' ? data.day : '', // the last day whose puzzle was solved
    days: whole(data?.days),
  };
}

// How the rating moves: as in Elo, and faster while you are new.
export function rate(rating, puzzle, won, solved) {
  const expected = 1 / (1 + 10 ** ((puzzle - rating) / 400));
  return Math.max(100, Math.round(rating + (solved < 10 ? 64 : 32) * ((won ? 1 : 0) - expected)));
}

// A puzzle near your rating that you have not had. Once you have had them all, they come round again.
export function choose(list, rating, seen, random = Math.random) {
  const used = new Set(seen);
  let fresh = list.filter((p) => !used.has(p.id));
  if (!fresh.length) fresh = list;
  for (let range = 100; ; range += 100) {
    const near = fresh.filter((p) => Math.abs(p.rating - rating) <= range);
    if (near.length >= Math.min(5, fresh.length)) return near[Math.floor(random() * near.length)];
  }
}

export const dayName = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const dayBefore = (name) => {
  const [y, m, d] = name.split('-').map(Number);
  return dayName(new Date(y, m - 1, d - 1));
};

// The same puzzle for everyone on a given day: never the easiest or the very hardest.
export function dailyPuzzle(list, day = dayName()) {
  const middle = list.filter((p) => p.rating >= 800 && p.rating <= 1700);
  const pool = middle.length ? middle : list;
  const n = Math.round(Date.parse(`${day}T00:00:00Z`) / 86400000);
  return pool[(n * 37) % pool.length];
}

/* host: { view, store, load, play, renderEval, closePromotion, askPromotion, showing } */
export function createPuzzles(host) {
  const $ = (selector) => document.querySelector(selector);
  const { view } = host;
  const saved = tidyPuzzles(host.load('pawns-puzzles', {}));
  let mode = 'rated'; // or 'daily'
  let puzzle = null;
  let game = null;
  let line = [];
  let step = 0; // moves of the line that have been played
  let done = false;
  let busy = false; // waiting on the other side, or showing a wrong move
  let failed = false; // a wrong move, a hint or the answer, on this go
  let replay = false; // another go at one already finished, which counts for nothing
  let hint = false;
  let feedback = ['', ''];
  let last = [];
  let slide = null;
  let turn = 0; // stops a late reply from touching a different puzzle

  const save = () => host.store('pawns-puzzles', saved);
  const squares = (text) => [sqFrom(text.slice(0, 2)), sqFrom(text.slice(2, 4))];
  const mine = () => new Game(puzzle.fen).turn;

  function load(next) {
    puzzle = next;
    game = new Game(puzzle.fen);
    line = puzzle.moves.split(' ');
    step = 0;
    done = busy = failed = hint = false;
    feedback = ['', ''];
    last = puzzle.last ? squares(puzzle.last) : [];
    slide = puzzle.last ? [[...last]] : null;
    turn++;
  }

  // The puzzle for the tab in use: the one you were on, or a new one.
  function start(fresh = false) {
    replay = false;
    if (mode === 'daily') {
      load(dailyPuzzle(PUZZLES));
      replay = saved.day === dayName();
      return;
    }
    let next = !fresh && PUZZLES.find((p) => p.id === saved.current);
    if (!next) {
      next = choose(PUZZLES, saved.rating, saved.seen);
      saved.current = next.id;
      saved.missed = false;
      save();
    }
    load(next);
  }

  // Counts against you once, at the first thing that goes wrong.
  function miss() {
    failed = true;
    if (mode !== 'rated' || replay || saved.missed) return;
    const before = saved.rating;
    saved.rating = rate(saved.rating, puzzle.rating, false, saved.solved);
    saved.streak = 0;
    saved.missed = true;
    save();
    return saved.rating - before;
  }

  function finish() {
    done = true;
    let change = '';
    if (!replay && mode === 'rated') {
      if (!saved.missed && !failed) {
        const before = saved.rating;
        saved.rating = rate(saved.rating, puzzle.rating, true, saved.solved);
        saved.streak++;
        saved.best = Math.max(saved.best, saved.streak);
        change = ` +${saved.rating - before}`;
      }
      saved.solved++;
      saved.seen = [...saved.seen.filter((id) => id !== puzzle.id), puzzle.id];
      saved.current = '';
      save();
    } else if (!replay) {
      const today = dayName();
      saved.days = saved.day === dayBefore(today) ? saved.days + 1 : 1;
      saved.day = today;
      save();
    }
    feedback = [`Solved!${change}`, ''];
  }

  function statLines() {
    if (mode === 'daily') {
      const alive = saved.day === dayName() || saved.day === dayBefore(dayName());
      return [['Day streak', alive ? saved.days : 0], ['Today', saved.day === dayName() ? '✓' : '–']];
    }
    return [['Rating', saved.rating], ['Solved', saved.solved], ['In a row', saved.streak]];
  }

  function render() {
    host.closePromotion();
    const solver = mine();
    const targets = new Map();
    if (!done && !busy) {
      for (const m of game.legal()) {
        if (!targets.has(moveFrom(m))) targets.set(moveFrom(m), new Map());
        targets.get(moveFrom(m)).set(moveTo(m), !!game.board[moveTo(m)]);
      }
    }
    const marks = {};
    if (hint && !done) marks[squares(line[step])[0]] = 'hint';
    view.show({ board: game.board, targets, marks, last, slide: slide || [], dots: true, flipped: solver !== WHITE, key: `puzzle:${puzzle.id}:${mode}` });
    slide = null;
    host.renderEval(null);
    $('#player-top').innerHTML = '';
    $('#player-bottom').innerHTML = '';

    for (const tab of document.querySelectorAll('[data-puzzles]')) {
      tab.classList.toggle('picked', tab.dataset.puzzles === mode);
      tab.setAttribute('aria-pressed', tab.dataset.puzzles === mode);
    }
    $('#puzzle-stats').innerHTML = statLines().map(([name, value]) => `<li><b>${value}</b><span>${name}</span></li>`).join('');
    const side = solver === WHITE ? 'White' : 'Black';
    const mate = puzzle.theme.startsWith('Mate') ? `Checkmate in ${puzzle.theme.split(' ').at(-1)}` : 'Find the best move';
    $('#puzzle-side').className = `puzzle-side ${solver === WHITE ? 'white' : 'black'}`;
    $('#puzzle-turn').textContent = `${side} to move`;
    $('#puzzle-goal').textContent = mate;
    $('#puzzle-feedback').textContent = feedback[0] || (replay && mode === 'daily' ? 'Already solved today. Play it again if you like.' : '');
    $('#puzzle-feedback').className = `cheer${feedback[1] ? ` ${feedback[1]}` : ''}`;
    // What the puzzle was is only said once it is over.
    $('#puzzle-about').textContent = done ? `${puzzle.theme} · puzzle rating ${puzzle.rating}` : '';
    $('#puzzle-hint').hidden = $('#puzzle-answer').hidden = done;
    $('#puzzle-hint').disabled = hint || busy;
    $('#puzzle-answer').disabled = busy;
    $('#puzzle-retry').hidden = !done;
    $('#puzzle-next').hidden = !done || mode === 'daily';
  }

  const show = () => {
    if (host.showing()) render();
  };

  // The other side's move, a moment after yours.
  function answer(then) {
    const at = turn;
    busy = true;
    setTimeout(() => {
      if (at !== turn) return;
      const reply = game.findUci(line[step]);
      host.play(game.board[moveTo(reply)] ? 'capture' : 'move');
      game.make(reply);
      step++;
      busy = false;
      last = [moveFrom(reply), moveTo(reply)];
      slide = [[...last]];
      then?.();
      show();
    }, REPLY_AFTER);
  }

  function right(m) {
    const from = moveFrom(m);
    const to = moveTo(m);
    host.play(game.board[to] ? 'capture' : 'move');
    game.make(m);
    last = [from, to];
    step++;
    hint = false;
    if (step >= line.length || game.status()?.type === 'checkmate') {
      finish();
      host.play('chime');
    } else {
      feedback = ['Good. Keep going.', ''];
      answer();
    }
    render();
  }

  function wrong(m, dragged) {
    const from = moveFrom(m);
    const to = moveTo(m);
    const fen = puzzle.fen;
    const back = step;
    const before = last;
    const at = turn;
    host.play(game.board[to] ? 'capture' : 'move');
    game.make(m);
    last = [from, to];
    if (!dragged) slide = [[from, to]];
    const lost = miss();
    feedback = [`Not that one. Try again.${lost ? ` ${lost}` : ''}`, 'stuck'];
    busy = true;
    render();
    setTimeout(() => {
      if (at !== turn) return;
      // Back to where it was, by playing the line again up to there.
      game = new Game(fen);
      for (const text of line.slice(0, back)) game.make(game.findUci(text));
      busy = false;
      slide = [[to, from]];
      last = before;
      show();
    }, BACK_AFTER);
  }

  function judge(m, dragged) {
    if (uci(m) === line[step]) return right(m);
    // Any checkmate is as good as the one in the book.
    game.make(m);
    const mates = game.status()?.type === 'checkmate';
    game = copy();
    return mates ? right(m) : wrong(m, dragged);
  }

  // The position as it stands, rebuilt from the start of the puzzle.
  function copy() {
    const next = new Game(puzzle.fen);
    for (const text of line.slice(0, step)) next.make(next.findUci(text));
    return next;
  }

  function move(from, to, dragged) {
    if (done || busy) return render();
    const options = game.legal().filter((m) => moveFrom(m) === from && moveTo(m) === to);
    if (!options.length) return render();
    if (movePromo(options[0])) {
      const at = turn;
      return host.askPromotion(options, to, (chosen) => {
        if (turn === at) judge(chosen, false);
      }, game, render);
    }
    return judge(options[0], dragged);
  }

  // The rest of the line, played out for you.
  function reveal() {
    miss();
    feedback = ['Here is how it goes.', 'hint'];
    const next = () => {
      if (step >= line.length) {
        done = true;
        feedback = ['That was the answer.', 'hint'];
        if (mode === 'rated' && !replay) {
          saved.seen = [...saved.seen.filter((id) => id !== puzzle.id), puzzle.id];
          saved.current = '';
          save();
        }
        return;
      }
      answer(() => next());
    };
    next();
    render();
  }

  return {
    open() {
      if (!puzzle) start();
      else slide = null;
      render();
    },
    mode(name) {
      if (name === mode) return;
      mode = name;
      start();
      render();
    },
    move,
    press: () => render(),
    hint() {
      if (done || busy) return;
      miss();
      hint = true;
      feedback = ['Move the piece that is lit up.', 'hint'];
      render();
    },
    answer() {
      if (!done && !busy) reveal();
    },
    retry() {
      load(puzzle);
      replay = true;
      render();
    },
    next() {
      start(true);
      render();
    },
    summary: () => (saved.solved ? `Rating ${saved.rating}` : 'Find the best move'),
  };
}
