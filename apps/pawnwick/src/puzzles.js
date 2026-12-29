// Puzzles: a position where one move wins, to be found. The positions are in puzzle-data.js, each checked when it
// was made, so no engine is asked anything here. Practice gives one you have not had; the daily one is the same
// for everybody and builds a streak of days; Rush gives one after another until the clock or three mistakes end
// it. All of it is kept on this device only.

import { Game, WHITE, moveFrom, moveTo, movePromo, sqFrom, uci } from './rules.js?v=116';
import { PUZZLES } from './puzzle-data.js?v=116';

const REPLY_AFTER = 420; // ms before the other side answers
const BACK_AFTER = 650; // ms a wrong move stays on the board
const NEXT_AFTER = 600; // Rush: ms a solved puzzle stays before the next
const MISS_AFTER = 900; // and a missed one

export const RUSH_TIMES = [180, 300, 0]; // seconds; 0 is no clock
export const RUSH_LIVES = 3;
const TIME_NAMES = { 180: '3 min', 300: '5 min', 0: 'No clock' };
// What Rush deals from, by how many you have solved: they get harder as you go.
const TIERS = [
  [0, ['Free piece', 'Mate in 1']],
  [5, ['Mate in 1', 'Fork', 'Win material']],
  [10, ['Fork', 'Win material', 'Sacrifice', 'Mate in 2']],
  [20, ['Mate in 2', 'Mate in 3']],
];

export function rushPuzzle(list, score, used, random = Math.random) {
  const themes = TIERS.findLast(([from]) => score >= from)[1];
  const pool = list.filter((p) => themes.includes(p.theme));
  return choose(pool.length ? pool : list, used, random);
}

export const clockText = (ms) => {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

export function tidyPuzzles(data) {
  const whole = (n, fallback = 0) => (Number.isInteger(n) && n >= 0 ? n : fallback);
  const ids = (list) => (Array.isArray(list) ? list.filter((id) => typeof id === 'string') : []);
  return {
    solved: whole(data?.solved),
    streak: whole(data?.streak),
    best: whole(data?.best),
    seen: ids(data?.seen),
    current: typeof data?.current === 'string' ? data.current : '',
    missed: !!data?.missed, // the current puzzle has already counted against you
    day: typeof data?.day === 'string' ? data.day : '', // the last day whose puzzle was solved
    days: whole(data?.days),
    rush: Object.fromEntries(RUSH_TIMES.map((time) => [time, whole(data?.rush?.[time])])), // best score for each
  };
}

// A puzzle you have not had. Once you have had them all, they come round again.
export function choose(list, seen, random = Math.random) {
  const used = new Set(seen);
  let fresh = list.filter((p) => !used.has(p.id));
  if (!fresh.length) fresh = list;
  return fresh[Math.floor(random() * fresh.length)];
}

export const dayName = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const dayBefore = (name) => {
  const [y, m, d] = name.split('-').map(Number);
  return dayName(new Date(y, m - 1, d - 1));
};

// The same puzzle for everyone on a given day, and never a mate in one: it should take a moment.
export function dailyPuzzle(list, day = dayName()) {
  const harder = list.filter((p) => p.theme !== 'Mate in 1' && p.theme !== 'Free piece');
  const pool = harder.length ? harder : list;
  const n = Math.round(Date.parse(`${day}T00:00:00Z`) / 86400000);
  return pool[(n * 37) % pool.length];
}

/* host: { view, store, load, play, renderEval, closePromotion, askPromotion, showing } */
export function createPuzzles(host) {
  const $ = (selector) => document.querySelector(selector);
  const { view } = host;
  const saved = tidyPuzzles(host.load('pawns-puzzles', {}));
  let mode = 'practice'; // or 'daily', or 'rush'
  let run = null; // the Rush in progress or just over
  let time = RUSH_TIMES[0];
  let ticker = 0;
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
      next = choose(PUZZLES, saved.seen);
      saved.current = next.id;
      saved.missed = false;
      save();
    }
    load(next);
  }

  // Ends the run, once, at the first thing that goes wrong.
  function miss() {
    failed = true;
    if (mode !== 'practice' || replay || saved.missed) return;
    saved.streak = 0;
    saved.missed = true;
    save();
  }

  const running = () => !!run && !run.over;

  function deal() {
    const next = rushPuzzle(PUZZLES, run.score, run.used);
    run.used.push(next.id);
    load(next);
  }

  function startRush() {
    run = { time, score: 0, strikes: 0, used: [], endsAt: time ? Date.now() + time * 1000 : 0, over: '', record: false };
    clearInterval(ticker);
    if (time) ticker = setInterval(tick, 200);
    deal();
    render();
  }

  // Why it ended: 'time', 'strikes' or 'stopped'.
  function endRush(why) {
    if (!running()) return;
    run.over = why;
    run.left = why === 'time' ? 0 : run.endsAt - Date.now(); // the clock stops here
    run.record = run.score > saved.rush[run.time];
    if (run.record) {
      saved.rush[run.time] = run.score;
      save();
    }
    clearInterval(ticker);
    turn++; // whatever was on its way is dropped
    busy = false;
    done = true;
    host.play('chime');
    show();
  }

  function tick() {
    if (Date.now() >= run.endsAt) return endRush('time');
    const clock = $('#rush-clock');
    if (clock && host.showing() && mode === 'rush') clock.textContent = clockText(run.endsAt - Date.now());
  }

  // In a moment: the next puzzle, or the end of the run.
  function moveOn(after) {
    const at = turn;
    busy = true;
    setTimeout(() => {
      if (at !== turn) return;
      if (run.strikes >= RUSH_LIVES) return endRush('strikes');
      deal();
      show();
    }, after);
  }

  function finish() {
    done = true;
    if (mode === 'rush') {
      run.score++;
      moveOn(NEXT_AFTER);
    } else if (!replay && mode === 'practice') {
      if (!saved.missed && !failed) {
        saved.streak++;
        saved.best = Math.max(saved.best, saved.streak);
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
    feedback = ['Solved!', ''];
  }

  function statLines() {
    if (mode === 'rush') {
      if (!run) return RUSH_TIMES.map((t) => [`Best, ${TIME_NAMES[t].toLowerCase()}`, saved.rush[t]]);
      const crosses = '✕'.repeat(run.strikes) + '·'.repeat(RUSH_LIVES - run.strikes);
      const left = run.time ? clockText(run.over ? run.left : run.endsAt - Date.now()) : '∞';
      return [['Solved', run.score], ['Mistakes', crosses], ['Time', `<span id="rush-clock">${left}</span>`]];
    }
    if (mode === 'daily') {
      const alive = saved.day === dayName() || saved.day === dayBefore(dayName());
      return [['Day streak', alive ? saved.days : 0], ['Today', saved.day === dayName() ? '✓' : '–']];
    }
    return [['Solved', saved.solved], ['In a row', saved.streak], ['Best run', saved.best]];
  }

  // The tabs, the figures and which buttons there are.
  function panel() {
    const setup = mode === 'rush' && !run;
    for (const tab of document.querySelectorAll('[data-puzzles]')) {
      tab.classList.toggle('picked', tab.dataset.puzzles === mode);
      tab.setAttribute('aria-pressed', tab.dataset.puzzles === mode);
      tab.disabled = running() && tab.dataset.puzzles !== 'rush';
    }
    $('#puzzle-stats').innerHTML = statLines().map(([name, value]) => `<li><b>${value}</b><span>${name}</span></li>`).join('');
    $('#rush-setup').hidden = !setup;
    for (const button of document.querySelectorAll('[data-rush]')) {
      button.classList.toggle('picked', +button.dataset.rush === time);
      button.setAttribute('aria-pressed', +button.dataset.rush === time);
    }
    $('#puzzle-side').hidden = setup;
    $('#puzzle-hint').hidden = $('#puzzle-answer').hidden = mode === 'rush' || done;
    $('#puzzle-retry').hidden = mode === 'rush' || !done;
    $('#puzzle-next').hidden = mode !== 'practice' || !done;
    $('#rush-start').hidden = !setup;
    $('#rush-stop').hidden = !(mode === 'rush' && running());
    $('#rush-again').hidden = $('#rush-menu').hidden = !(mode === 'rush' && run?.over);
  }

  function render() {
    host.closePromotion();
    host.renderEval(null);
    $('#player-top').innerHTML = '';
    $('#player-bottom').innerHTML = '';
    panel();
    if (mode === 'rush' && !run) {
      view.show({ board: new Game().board, targets: new Map(), marks: {}, last: [], slide: [], dots: true, flipped: false, key: 'puzzle:rush' });
      $('#puzzle-feedback').textContent = $('#puzzle-about').textContent = '';
      return;
    }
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
    const side = solver === WHITE ? 'White' : 'Black';
    const mate = puzzle.theme.startsWith('Mate') ? `Checkmate in ${puzzle.theme.split(' ').at(-1)}` : 'Find the best move';
    $('#puzzle-side').className = `puzzle-side ${solver === WHITE ? 'white' : 'black'}`;
    $('#puzzle-turn').textContent = `${side} to move`;
    $('#puzzle-goal').textContent = mate;
    $('#puzzle-feedback').textContent = feedback[0] || (replay && mode === 'daily' ? 'Already solved today. Play it again if you like.' : '');
    $('#puzzle-feedback').className = `cheer${feedback[1] ? ` ${feedback[1]}` : ''}`;
    // What the puzzle was is only said once it is over.
    $('#puzzle-about').textContent = done && mode !== 'rush' ? puzzle.theme : '';
    $('#puzzle-hint').disabled = hint || busy;
    $('#puzzle-answer').disabled = busy;
    if (run?.over && mode === 'rush') {
      const why = { time: 'Time is up!', strikes: 'Three mistakes!', stopped: 'Run over.' }[run.over];
      $('#puzzle-feedback').textContent = `${why} You solved ${run.score}.`;
      $('#puzzle-feedback').className = 'cheer';
      $('#puzzle-about').textContent = run.record ? 'A new best!' : `Your best is ${saved.rush[run.time]}.`;
    }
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
    miss();
    if (mode === 'rush') {
      run.strikes++;
      feedback = ['Wrong!', 'stuck'];
      moveOn(MISS_AFTER);
      return render();
    }
    feedback = ['Not that one. Try again.', 'stuck'];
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
    if (done || busy || (mode === 'rush' && !running())) return render();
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
        if (mode === 'practice' && !replay) {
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
      if (running() && run.time && Date.now() >= run.endsAt) endRush('time');
      if (!puzzle && mode !== 'rush') start();
      else slide = null;
      render();
    },
    mode(name) {
      if (name === mode || running()) return;
      mode = name;
      turn++;
      run = null;
      if (mode !== 'rush') start();
      render();
    },
    rushTime(seconds) {
      time = seconds;
      render();
    },
    rushStart: startRush,
    rushStop: () => endRush('stopped'),
    rushMenu() {
      run = null;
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
    summary: () => (saved.solved ? `${saved.solved} solved` : 'Find the best move'),
  };
}
