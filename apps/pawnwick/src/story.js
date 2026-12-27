// The Story tab: its chapters, act by act, the talking before and after each one, and the puzzle chapters. A game
// chapter is played on the usual game screen; main.js runs it and asks here how the story takes it. The words and
// set-ups are in story-data.js. Progress is a list of ids ('story:done:clive'), kept with the finished lessons so
// that an account remembers it too.

import { Game, BLACK, WHITE, PAWN, KNIGHT, ROOK, QUEEN, CASTLE, moveFrom, moveTo, movePromo, sqFrom, uci } from './rules.js?v=71';
import { AVATARS } from './avatars.js?v=71';
import { PUZZLES } from './puzzle-data.js?v=71';
import { ACTS, BEATS, CHAPTERS, COLOURS, GOAL_TEXT, HINTS, NAMES, SECRET } from './story-data.js?v=71';

const REPLY_AFTER = 420; // ms before the other side answers in a puzzle
const LETTER = 16; // ms for each letter of somebody talking
const CUT_IN = 4200; // ms something said during a game stays up
const NOT_THAT = ['Nope.', 'Not that one.', 'Eh... no.', "Close. It isn't, but close."];
const BACK_AFTER = 650; // ms a wrong move stays on the board
const STARS = ['done', 'clean', 'goal']; // won, won without taking a move back, won with the chapter's own goal
const GAMES = CHAPTERS.filter((chapter) => !chapter.puzzles);

export const chapterOf = (id) => (id === SECRET.id ? SECRET : CHAPTERS.find((chapter) => chapter.id === id));

/* ---------- the rules of it ---------- */

// Where somebody is in the story, from the ids they have collected.
export function progress(ids) {
  const has = new Set(ids);
  const done = (id) => has.has(`story:done:${id}`);
  const stars = (id) => STARS.map((star) => has.has(`story:${star}:${id}`));
  const total = GAMES.reduce((sum, chapter) => sum + stars(chapter.id).filter(Boolean).length, 0);
  const most = GAMES.length * STARS.length;
  return {
    done,
    stars,
    total,
    most,
    hints: HINTS - Array.from({ length: HINTS }, (_, i) => `story:hint:${i + 1}`).filter((id) => has.has(id)).length,
    // Chapters open one after another. The secret one wants every star.
    open: (id) => {
      if (id === SECRET.id) return total === most;
      const at = CHAPTERS.findIndex((chapter) => chapter.id === id);
      return at === 0 || (at > 0 && done(CHAPTERS[at - 1].id));
    },
    finished: done(CHAPTERS.at(-1).id),
  };
}

const taken = (log, player) => log.filter((entry, i) => i % 2 === player && entry.captured && (entry.captured & 7) !== PAWN).length;

// Who is across the board just now. The calm Admiral turns desperate when pieces are lost or the game drags on.
export function opponent(id, start, log, player) {
  const { switches } = chapterOf(id);
  if (!switches || start !== switches.from) return start;
  return taken(log, player) >= 2 || log.length >= switches.afterPlies ? switches.to : switches.from;
}

const count = (board, type, color) => board.reduce((n, piece, sq) => n + (!(sq & 0x88) && piece === (type | (color << 3)) ? 1 : 0), 0);

// A chapter's own way of ending a game, asked after every move. Big Dennis sits down once he has had his turn and
// is still a queen short, so an even swap of queens does not count.
export function ruling(id, board, mover, player) {
  if (!chapterOf(id).queenWins || mover === player) return null;
  return !count(board, QUEEN, player ^ 1) && count(board, QUEEN, player) ? { type: 'queen', winner: player } : null;
}

// What is worth saying about the move just played, the biggest news first: null if nothing is, or it has all been
// said. `heard` is the moments already spoken about.
export function beat(id, { entry, mover, player, check, plies }, heard, random) {
  const mine = mover === player;
  const what = entry.captured & 7;
  const moments = [
    mine && what === QUEEN && 'queen',
    !mine && what === QUEEN && 'oops',
    mine && check && 'check',
    mine && entry.flags & CASTLE && 'castle',
    mine && what && what !== PAWN && 'took',
    !mine && what && what !== PAWN && 'lost',
    plies >= 30 && 'long',
  ];
  const moment = moments.find((each) => each && BEATS[id]?.[each] && !heard.includes(each));
  return moment ? remarkFor(id, moment, heard, random) : null;
}

// One way of saying something about a moment, if there is anything to say and it has not been said.
export function remarkFor(id, moment, heard, random = Math.random) {
  const found = BEATS[id]?.[moment];
  if (!found || heard.includes(moment)) return null;
  const [who, ...ways] = found;
  return [moment, who, ways[Math.floor(random() * ways.length)]];
}

// The talk before a chapter, leaving out what answers a reply you never gave. `notes` are the ones you have left.
export const introOf = (chapter, notes) => chapter.intro.filter(([, , note]) => !note || notes.includes(`story:note:${note}`));

// What there is to say about the way a game was won, if anything.
export function manner(id, { board, log, player, over }) {
  const { how } = chapterOf(id);
  if (!how || over.winner !== player || over.type === 'shortcut') return '';
  const moves = log.filter((_, i) => i % 2 === player).length;
  if (!count(board, QUEEN, player) && log.some((entry, i) => i % 2 !== player && (entry.captured & 7) === QUEEN)) return how.noqueen;
  return moves <= 20 ? how.quick : moves >= 50 ? how.long : '';
}

// The ids a won game earns. `undid` is whether a move was taken back.
export function earned(id, { board, log, player, over, undid }) {
  const { goal } = chapterOf(id);
  if (over.winner !== player) return [];
  if (!goal) return [`story:done:${id}`];
  const met = {
    castle: () => log.some((entry, i) => i % 2 === player && entry.flags & CASTLE),
    knights: () => count(board, KNIGHT, player) >= 2,
    rooks: () => count(board, ROOK, player) >= 2,
    mate: () => over.type === 'checkmate',
    quick: () => log.filter((_, i) => i % 2 === player).length <= 40,
  }[goal]();
  return [`story:done:${id}`, ...(undid ? [] : [`story:clean:${id}`]), ...(met ? [`story:goal:${id}`] : [])];
}

/* ---------- the screens ---------- */

/* host: { view, icon, done, add, play, renderEval, closePromotion, askPromotion, showScreen, showing, startGame,
   current, seeBoard } */
export function createStory(host) {
  const $ = (selector) => document.querySelector(selector);
  const { view } = host;
  const dialog = $('#dlg-story');
  const state = () => progress(host.done());

  /* ----- talking ----- */

  let talk = null; // { lines, at, end, buttons, title, you }
  let typing = 0;
  let speaker = '';

  // `end` is a function saying what is offered after the last line. `title` heads the talk, and `you` is what you
  // just said.
  function tell(lines, end, { title = '', you = '' } = {}) {
    talk = { lines, at: 0, end, buttons: [], title, you };
    speaker = '';
    if (!dialog.open) dialog.showModal();
    draw();
  }

  // The words arrive a letter at a time. The rest is there all along, unseen, so that nothing moves about.
  function type(words) {
    clearInterval(typing);
    const line = $('#story-line');
    const shown = document.createElement('span');
    const rest = document.createElement('span');
    rest.className = 'unsaid';
    line.replaceChildren(shown, rest);
    let at = matchMedia('(prefers-reduced-motion: reduce)').matches ? words.length : 0;
    const step = () => {
      shown.textContent = words.slice(0, at);
      rest.textContent = words.slice(at);
      if (at >= words.length) {
        clearInterval(typing);
        typing = 0;
      }
      at++;
    };
    typing = setInterval(step, LETTER);
    step();
  }

  // Says the rest of the line at once. False if it had all been said.
  function hurry() {
    if (!typing) return false;
    clearInterval(typing);
    typing = 0;
    const [shown, rest] = $('#story-line').children;
    shown.textContent += rest.textContent;
    rest.textContent = '';
    return true;
  }

  function draw() {
    const { lines, at, end } = talk;
    const [who, words] = lines[at];
    const last = at === lines.length - 1;
    const { choices = [], stars = [], buttons = [] } = last ? end() : {
      buttons: [{ label: 'Skip', run: skip }, { label: 'Next', primary: true, run: next }],
    };
    $('#story-chapter').textContent = talk.title;
    $('#story-you').textContent = talk.you && `You: “${talk.you}”`;
    // Somebody new steps in; the same one carries on where they are.
    if (who !== speaker) {
      speaker = who;
      $('#story-face').innerHTML = AVATARS[who];
      $('#story-name').textContent = NAMES[who];
      dialog.style.setProperty('--who', COLOURS[who]);
      const head = dialog.querySelector('.story-speaker');
      head.classList.remove('enter');
      void head.offsetWidth; // starts the entrance again
      head.classList.add('enter');
    }
    type(words);
    $('#story-stars').innerHTML = stars.map(([name, got], i) => `<li class="${got ? 'got' : ''}" style="--i: ${i}"><i>${got ? '★' : '☆'}</i>${name}</li>`).join('');
    talk.buttons = [...choices.map((choice) => ({ label: choice.say, choice: true, run: choice.pick })), ...buttons];
    $('#story-choices').innerHTML = '';
    $('#story-buttons').innerHTML = '';
    talk.buttons.forEach((button, i) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.dataset.say = i;
      el.textContent = button.label;
      if (button.primary) el.className = 'primary';
      $(button.choice ? '#story-choices' : '#story-buttons').append(el);
    });
    ($('#story-buttons .primary') || $('#story-choices button'))?.focus();
  }

  // Next, pressed while somebody is still talking, only finishes the line.
  function next() {
    if (hurry()) return;
    talk.at++;
    draw();
  }

  function skip() {
    talk.at = talk.lines.length - 1;
    draw();
  }

  function close() {
    talk = null;
    clearInterval(typing);
    typing = 0;
    hush();
    if (dialog.open) dialog.close();
  }

  /* ----- said during a game ----- */

  let leaving = 0;

  // Somebody butts in over the board. It does not stop the game; a tap sends it away.
  function cutIn(who, words, shout = '') {
    const box = $('#cutin');
    box.hidden = true;
    void box.offsetWidth; // so that it slides in again
    box.style.setProperty('--who', COLOURS[who]);
    box.querySelector('.avatar').innerHTML = AVATARS[who];
    box.querySelector('b').textContent = shout || NAMES[who];
    box.querySelector('span:last-child').textContent = words;
    box.classList.toggle('shout', !!shout);
    box.hidden = false;
    clearTimeout(leaving);
    leaving = setTimeout(hush, CUT_IN);
  }

  function hush() {
    clearTimeout(leaving);
    $('#cutin').hidden = true;
  }

  $('#cutin').addEventListener('click', hush);

  dialog.addEventListener('click', (event) => {
    if (event.target.closest('#story-line')) return hurry();
    const button = event.target.closest('[data-say]');
    if (button && talk) talk.buttons[button.dataset.say].run();
  });

  const toStory = () => {
    close();
    host.showScreen('story');
  };

  const onward = (label, run) => ({ buttons: [{ label: 'Not now', run: close }, { label, primary: true, run: () => { close(); run(); } }] });

  const tried = new Set(); // chapters lost since the page was opened

  // The talk before a chapter, ending in a choice of reply when it is a game.
  function begin(id) {
    const chapter = chapterOf(id);
    const at = CHAPTERS.indexOf(chapter);
    const title = `${at < 0 ? 'Secret chapter' : `Chapter ${at + 1}`} · ${chapter.title}`;
    // Somebody who has played it before is not told it all again.
    const lines = chapter.again && (tried.has(id) || state().done(id)) ? [chapter.again] : introOf(chapter, host.done());
    const start = (choice) => {
      const note = `story:note:${choice.note}`;
      if (choice.note && !host.done().includes(note)) host.add([note]); // remembered for later chapters
      host.startGame(id, choice);
    };
    tell(lines, () => (chapter.puzzles ? onward('Solve', () => startQuest(chapter)) : {
      choices: chapter.choices.map((choice) => ({
        say: choice.say,
        pick: () => tell([[chapter.who, choice.reply]], () => onward('Play', () => start(choice)), { title, you: choice.say }),
      })),
    }), { title });
  }

  // The talk after a chapter. `fresh` is what had not been earned before.
  function after(id, won, fresh = [], about = '') {
    const chapter = chapterOf(id);
    const now = state();
    if (!won) tried.add(id);
    const lines = [...(about ? [[chapter.who, about]] : []), ...(won ? chapter.win : chapter.lose)];
    const unlocked = fresh.includes(`story:done:${CHAPTERS.at(-1).id}`);
    if (unlocked) lines.push(['priya', 'You got the Alien Board! It’s under Boards.']);
    if (fresh.length && now.open(SECRET.id) && !now.done(SECRET.id)) lines.push(['priya', 'Every star?! ...Radio’s going again. It says it’s his mum.']);
    const got = now.stars(id);
    tell(lines, () => ({
      stars: won && chapter.goal ? [['Win the game', got[0]], ['No takebacks', got[1]], [GOAL_TEXT[chapter.goal], got[2]]] : [],
      buttons: !won ? [{ label: 'Story', run: toStory }, { label: 'Try again', primary: true, run: () => { close(); begin(id); } }]
        : [...(unlocked ? [{ label: 'See the board', run: () => { close(); host.seeBoard('alien'); } }] : []), { label: 'Continue', primary: true, run: toStory }],
    }), { title: won ? `Chapter complete · ${chapter.title}` : `Not this time · ${chapter.title}` });
  }

  /* ----- the chapter list ----- */

  function card(chapter, number, now) {
    const open = now.open(chapter.id);
    const beaten = now.done(chapter.id);
    const playing = host.current() === chapter.id;
    const about = chapter.puzzles ? `${chapter.puzzles.length} puzzles from Priya` : `A game against ${NAMES[chapter.who]}`;
    const got = now.stars(chapter.id);
    const stars = chapter.goal ? `<span class="chapter-stars" aria-label="${got.filter(Boolean).length} of 3 stars">${got.map((each) => (each ? '★' : '☆')).join('')}</span>` : '';
    const does = playing ? 'Continue' : !open ? 'Locked' : beaten ? (chapter.goal ? 'Play again' : 'Done ✓') : 'Play';
    const nextUp = open && !beaten;
    return `<li style="--i: ${number}"><button type="button" class="chapter${open ? '' : ' locked'}${nextUp ? ' next' : ''}" data-chapter="${chapter.id}"${open ? '' : ' disabled'}>
      <span class="avatar">${AVATARS[chapter.who]}</span>
      <span class="chapter-text"><small>${number ? `Chapter ${number}` : 'Secret'}</small><b>${chapter.title}</b><em>${about}</em></span>
      <span class="chapter-state">${stars}<span>${does}</span></span>
    </button></li>`;
  }

  function render() {
    const now = state();
    $('#story-score').textContent = `★ ${now.total} of ${now.most} · Priya’s hints left: ${now.hints} of ${HINTS}`;
    // The way to the Admiral, with your saucer at the stop you have reached.
    const here = CHAPTERS.findIndex((chapter) => !now.done(chapter.id));
    $('#story-route').innerHTML = CHAPTERS.map((chapter, i) => `<li class="${now.done(chapter.id) ? 'done' : ''}${i === (here < 0 ? CHAPTERS.length - 1 : here) ? ' here' : ''}">
      <span class="saucer">${host.icon}</span><i></i></li>`).join('');
    $('#story-acts').innerHTML = ACTS.map((name, act) => `<section class="act"><h3>${name}</h3><ol>${CHAPTERS
      .map((chapter, i) => (chapter.act === act ? card(chapter, i + 1, now) : '')).join('')}${act === ACTS.length - 1 && now.open(SECRET.id) ? card(SECRET, 0, now) : ''}</ol></section>`).join('');
  }

  $('#story-acts').addEventListener('click', (event) => {
    const button = event.target.closest('[data-chapter]');
    if (!button || button.disabled) return;
    if (host.current() === button.dataset.chapter) host.showScreen('game');
    else begin(button.dataset.chapter);
  });

  /* ----- puzzle chapters ----- */

  let quest = null;
  let turn = 0; // stops a late reply from touching another puzzle
  const squares = (text) => [sqFrom(text.slice(0, 2)), sqFrom(text.slice(2, 4))];

  function load(chapter, n) {
    const puzzle = PUZZLES.find((p) => p.id === chapter.puzzles[n]);
    const last = puzzle.last ? squares(puzzle.last) : [];
    quest = {
      chapter, n, puzzle, game: new Game(puzzle.fen), line: puzzle.moves.split(' '), step: 0, busy: false, solved: false, hint: false,
      say: n ? chapter.words[n - 1] : chapter.intro.at(-1)[1], feedback: ['', ''], last, slide: last.length ? [[...last]] : null,
    };
    turn++;
  }

  function startQuest(chapter) {
    load(chapter, 0);
    host.showScreen('quest');
  }

  function renderQuest() {
    host.closePromotion();
    const { chapter, n, puzzle, game, line, step, busy, solved } = quest;
    const solver = new Game(puzzle.fen).turn;
    const targets = new Map();
    if (!solved && !busy) {
      for (const m of game.legal()) {
        if (!targets.has(moveFrom(m))) targets.set(moveFrom(m), new Map());
        targets.get(moveFrom(m)).set(moveTo(m), !!game.board[moveTo(m)]);
      }
    }
    const marks = {};
    if (quest.hint && !solved) marks[squares(line[step])[0]] = 'hint';
    view.show({ board: game.board, targets, marks, last: quest.last, slide: quest.slide || [], dots: true, flipped: solver === BLACK, key: `quest:${chapter.id}:${n}` });
    quest.slide = null;
    host.renderEval(null);
    $('#player-top').innerHTML = '';
    $('#player-bottom').innerHTML = '';

    const { hints } = state();
    $('#quest-title').textContent = `${chapter.title} · ${n + 1} of ${chapter.puzzles.length}`;
    $('#quest-face').innerHTML = AVATARS[chapter.who];
    $('#quest-say').textContent = solved ? chapter.words[n] : quest.say;
    $('#quest-goal').textContent = `${solver === WHITE ? 'White' : 'Black'} to move. Checkmate in ${puzzle.theme.split(' ').at(-1)}.`;
    $('#quest-feedback').textContent = quest.feedback[0];
    $('#quest-feedback').className = `cheer${quest.feedback[1] ? ` ${quest.feedback[1]}` : ''}`;
    $('#quest-hint').textContent = `Priya’s hint (${hints} left)`;
    $('#quest-hint').hidden = solved;
    $('#quest-hint').disabled = busy || quest.hint || !hints;
    $('#quest-next').hidden = !solved;
    $('#quest-next').textContent = n === chapter.puzzles.length - 1 ? 'Finish' : 'Next';
  }

  const show = () => {
    if (host.showing()) renderQuest();
  };

  function right(m) {
    const { game } = quest;
    host.play(game.board[moveTo(m)] ? 'capture' : 'move');
    game.make(m);
    quest.last = [moveFrom(m), moveTo(m)];
    quest.step++;
    quest.hint = false;
    if (quest.step >= quest.line.length || game.status()?.type === 'checkmate') {
      quest.solved = true;
      quest.feedback = ['Checkmate!', ''];
      host.play('chime');
    } else {
      // The other side answers a moment later.
      quest.feedback = ['Yes! Keep going.', ''];
      quest.busy = true;
      const at = turn;
      setTimeout(() => {
        if (at !== turn) return;
        const reply = quest.game.findUci(quest.line[quest.step]);
        host.play(quest.game.board[moveTo(reply)] ? 'capture' : 'move');
        quest.game.make(reply);
        quest.step++;
        quest.busy = false;
        quest.last = [moveFrom(reply), moveTo(reply)];
        quest.slide = [[...quest.last]];
        show();
      }, REPLY_AFTER);
    }
    renderQuest();
  }

  // The position as it stands, rebuilt from the start of the puzzle.
  function standing() {
    const game = new Game(quest.puzzle.fen);
    for (const text of quest.line.slice(0, quest.step)) game.make(game.findUci(text));
    return game;
  }

  function wrong(m, dragged) {
    const from = moveFrom(m), to = moveTo(m);
    const before = quest.last;
    const at = turn;
    host.play(quest.game.board[to] ? 'capture' : 'move');
    quest.game.make(m);
    quest.last = [from, to];
    if (!dragged) quest.slide = [[from, to]];
    quest.feedback = [`Priya: ${NOT_THAT[Math.floor(Math.random() * NOT_THAT.length)]}`, 'stuck'];
    quest.busy = true;
    renderQuest();
    setTimeout(() => {
      if (at !== turn) return;
      quest.game = standing();
      quest.busy = false;
      quest.slide = [[to, from]];
      quest.last = before;
      show();
    }, BACK_AFTER);
  }

  // The move in the book, or any other move that is checkmate on the spot.
  function judge(m, dragged) {
    if (uci(m) === quest.line[quest.step]) return right(m);
    quest.game.make(m);
    const mates = quest.game.status()?.type === 'checkmate';
    quest.game = standing();
    return mates ? right(m) : wrong(m, dragged);
  }

  function move(from, to, dragged) {
    if (quest.solved || quest.busy) return renderQuest();
    const options = quest.game.legal().filter((m) => moveFrom(m) === from && moveTo(m) === to);
    if (!options.length) return renderQuest();
    if (movePromo(options[0])) {
      const at = turn;
      return host.askPromotion(options, to, (chosen) => {
        if (turn === at) judge(chosen, false);
      }, quest.game, renderQuest);
    }
    return judge(options[0], dragged);
  }

  // Uses up one of Priya's hints, if there is one left.
  function spendHint() {
    const { hints } = state();
    if (!hints) return false;
    host.add([`story:hint:${HINTS - hints + 1}`]);
    return true;
  }

  return {
    render,
    close,
    begin,
    move,
    press: () => renderQuest(),
    showQuest() {
      if (!quest) return host.showScreen('story');
      renderQuest();
    },
    questHint() {
      if (!quest || quest.busy || quest.solved || quest.hint || !spendHint()) return;
      quest.hint = true;
      quest.feedback = ['Priya: that one. The lit up one.', 'hint'];
      renderQuest();
    },
    questNext() {
      if (!quest?.solved) return;
      const { chapter, n } = quest;
      if (n + 1 < chapter.puzzles.length) {
        load(chapter, n + 1);
        return renderQuest();
      }
      const fresh = state().done(chapter.id) ? [] : [`story:done:${chapter.id}`];
      host.add(fresh);
      after(chapter.id, true, fresh);
    },
    hints: () => state().hints,
    spendHint,
    cutIn,
    hush,
    // A word from somebody about the move just played. `heard` is kept by the game.
    react(id, move, heard) {
      const found = beat(id, move, heard);
      if (!found) return;
      const [moment, who, words] = found;
      heard.push(moment);
      cutIn(who, words);
    },
    // The same for something that is not a move: a takeback, or a long think.
    remark(id, moment, heard) {
      const found = remarkFor(id, moment, heard);
      if (!found) return;
      heard.push(moment);
      cutIn(found[1], found[2]);
    },
    // TEMPORARY, for the H key: the puzzle on the board counts as solved.
    cheat() {
      if (!quest || quest.solved) return;
      turn++;
      Object.assign(quest, { solved: true, busy: false, hint: false, feedback: ['Solved with H.', ''] });
      renderQuest();
    },
    // A game of the story has ended: keeps what it earned, and says what of it is new.
    finished(id, game) {
      const had = new Set(host.done());
      const fresh = earned(id, game).filter((each) => !had.has(each));
      host.add(fresh);
      return fresh;
    },
    after,
  };
}
