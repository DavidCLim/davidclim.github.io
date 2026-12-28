// The Story tab: the stories there are, the reading that goes with each chapter, and the puzzle chapters. A game
// chapter is played on the usual game screen; main.js runs it and asks here how the story takes it. The words and
// set-ups are in story-data.js. Progress is a list of ids ('story:done:clive'), kept with the finished lessons so
// that an account remembers it too.

import { Game, BLACK, WHITE, PAWN, KNIGHT, ROOK, QUEEN, CASTLE, moveFrom, moveTo, movePromo, sqFrom, uci } from './rules.js?v=100';
import { PUZZLES } from './puzzle-data.js?v=100';
import { BEATS, COLOURS, GOAL_TEXT, HINTS, NAMES, STORIES } from './story-data.js?v=100';
import { AVATARS } from './avatars.js?v=100';

const REPLY_AFTER = 420; // ms before the other side answers in a puzzle
const LETTER = 16; // ms for each letter of somebody talking
const CUT_IN = 4200; // ms something said during a game stays up
const ASK_FOR = 20000; // ms a question put to you during a game waits for an answer
const NOT_THAT = ['Nope.', 'Not that one.', 'Eh... no.', "Close. It isn't, but close."];
const BACK_AFTER = 650; // ms a wrong move stays on the board
const STARS = ['done', 'clean', 'goal']; // won, won without taking a move back, won with the chapter's own goal
const SPARE = 60000; // ms still on your clock to count as having time to spare

const chaptersOf = (story) => [...story.chapters, story.secret].filter(Boolean);
const isGame = (chapter) => !!chapter.choices;
export const storyOf = (id) => STORIES.find((story) => chaptersOf(story).some((chapter) => chapter.id === id));
export const chapterOf = (id) => chaptersOf(storyOf(id)).find((chapter) => chapter.id === id);

/* ---------- the rules of it ---------- */

/* Starting a story over clears which chapters are done, the answers remembered and the hints used. Stars stay: a win
   is also kept as 'story:won:…', and so the reward stays too. 'story:run:<story>:<n>' counts the times through, so
   that an account which has not heard of the new start does not bring the old chapters back. */

const notesOf = (story) => chaptersOf(story).flatMap((chapter) => [
  ...(chapter.choices || []), ...(chapter.ask?.answers || []), ...[...chapter.intro, ...(chapter.win || [])].flatMap((line) => line.choose || []),
]).map((answer) => answer.note).filter(Boolean);

export const runOf = (ids, story) => Math.max(0, ...ids.filter((id) => id.startsWith(`story:run:${story.id}:`)).map((id) => Number(id.split(':')[3]) || 0));

// The ids without this time through: the wins are remembered as wins.
function wipe(ids, story) {
  const chapters = chaptersOf(story);
  const passing = new Set([
    ...chapters.map((chapter) => `story:done:${chapter.id}`),
    ...notesOf(story).map((note) => `story:note:${note}`),
    ...Array.from({ length: HINTS + 1 }, (_, i) => `${story.hintKey}${i + 1}`),
  ]);
  const won = chapters.filter((chapter) => chapter.goal && ids.includes(`story:done:${chapter.id}`)).map((chapter) => `story:won:${chapter.id}`);
  return [...new Set([...ids.filter((id) => !passing.has(id)), ...won])];
}

export const restart = (ids, story) => [
  ...wipe(ids, story).filter((id) => !id.startsWith(`story:run:${story.id}:`)),
  `story:run:${story.id}:${runOf(ids, story) + 1}`,
];

// Two records of the same player, put together. One from an earlier time through only hands on its wins.
export function joinIds(mine, theirs) {
  let [a, b] = [mine, theirs];
  for (const story of STORIES) {
    const [first, second] = [runOf(a, story), runOf(b, story)];
    if (first < second) a = wipe(a, story);
    if (second < first) b = wipe(b, story);
  }
  return [...new Set([...a, ...b])];
}

// Where somebody is in a story, from the ids they have collected.
export function progress(ids, story = STORIES[0]) {
  const has = new Set(ids);
  const list = story.chapters;
  const done = (id) => has.has(`story:done:${id}`);
  const won = (id) => done(id) || has.has(`story:won:${id}`); // this time through or any other
  const stars = (id) => STARS.map((star) => (star === 'done' ? won(id) : has.has(`story:${star}:${id}`)));
  const games = list.filter((chapter) => chapter.goal);
  const total = games.reduce((sum, chapter) => sum + stars(chapter.id).filter(Boolean).length, 0);
  const most = games.length * STARS.length;
  const given = HINTS + (has.has(`story:note:${story.bonus}`) ? 1 : 0);
  return {
    done,
    stars,
    total,
    most,
    hintsGiven: given,
    hints: given - Array.from({ length: given }, (_, i) => `${story.hintKey}${i + 1}`).filter((id) => has.has(id)).length,
    // Chapters open one after another. One you have already done stays open, whatever has since been put before it.
    // The secret one wants every star.
    open: (id) => {
      if (id === story.secret?.id) return (total === most && done(story.reward.chapter)) || done(id);
      const at = list.findIndex((chapter) => chapter.id === id);
      return at === 0 || (at > 0 && (done(id) || done(list[at - 1].id)));
    },
    finished: won(story.reward.chapter),
  };
}

const taken = (log, player) => log.filter((entry, i) => i % 2 === player && entry.captured && (entry.captured & 7) !== PAWN).length;

// Who is across the board just now. The calm Admiral turns desperate when pieces are lost or the game drags on.
export function opponent(id, start, log, player) {
  const { switches } = chapterOf(id);
  if (!switches || start !== switches.from) return start;
  return taken(log, player) >= (switches.taken ?? 2) || log.length >= switches.afterPlies ? switches.to : switches.from;
}

const count = (board, type, color) => board.reduce((n, piece, sq) => n + (!(sq & 0x88) && piece === (type | (color << 3)) ? 1 : 0), 0);

// What the clocks read after a wave: each loses `ms`, but a wave never takes anybody below five seconds.
export const washed = (left, ms) => left.map((time) => Math.max(Math.min(time, 5000), time - ms));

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

// Whether something is yours to hear: it may wait for a note that an earlier answer left.
const heldBy = (notes) => (note) => !note || notes.includes(`story:note:${note}`);

// The lines a chapter opens with, leaving out what answers a reply you never gave. `notes` are the ones you have left.
export const introOf = (chapter, notes) => chapter.intro.filter((line) => Array.isArray(line) && heldBy(notes)(line[2]));

// What there is to say about the way a game was won, if anything.
export function manner(id, { board, log, player, over }) {
  const { how } = chapterOf(id);
  if (!how || over.winner !== player || over.type === 'shortcut') return '';
  const moves = log.filter((_, i) => i % 2 === player).length;
  if (!count(board, QUEEN, player) && log.some((entry, i) => i % 2 !== player && (entry.captured & 7) === QUEEN)) return how.noqueen;
  return moves <= 20 ? how.quick : moves >= 50 ? how.long : '';
}

// The ids a won game earns. `undid` is whether a move was taken back, and `left` what was left on your clock.
export function earned(id, { board, log, player, over, undid, left }) {
  const { goal } = chapterOf(id);
  if (over.winner !== player) return [];
  if (!goal) return [`story:done:${id}`];
  const yours = () => log.filter((_, i) => i % 2 === player);
  const met = {
    castle: () => yours().some((entry) => entry.flags & CASTLE),
    knights: () => count(board, KNIGHT, player) >= 2,
    rooks: () => count(board, ROOK, player) >= 2,
    mate: () => over.type === 'checkmate',
    quick: () => yours().length <= 40,
    spare: () => left >= SPARE,
    promote: () => yours().some((entry) => entry.san?.includes('=Q')),
  }[goal]();
  return [`story:done:${id}`, ...(undid ? [] : [`story:clean:${id}`]), ...(met ? [`story:goal:${id}`] : [])];
}

/* ---------- the screens ---------- */

/* host: { view, done, add, replace, play, renderEval, closePromotion, askPromotion, showScreen, showing, startGame, current,
   seeBoard } */
export function createStory(host) {
  const $ = (selector) => document.querySelector(selector);
  const { view } = host;
  const dialog = $('#dlg-story');
  const state = (story) => progress(host.done(), story);
  const helperOf = (chapter) => NAMES[storyOf(chapter.id).helper];
  const keep = (note) => {
    const id = `story:note:${note}`;
    if (note && !host.done().includes(id)) host.add([id]); // remembered for later chapters
  };

  /* ----- reading ----- */

  // A page is read a paragraph at a time: what is still to come is `queue`, and `end` says what is offered after it.
  let page = null; // { queue, end, buttons, more: whether there is reading on to do }
  let typing = 0;

  function openPage(script, end, { label = '', title = '', where = '' } = {}) {
    stopTyping();
    page = { queue: [...script], end, buttons: [] };
    $('#story-chapter').textContent = label;
    $('#story-title').textContent = title;
    $('#story-where').textContent = where;
    $('#story-page').replaceChildren();
    $('#story-stars').innerHTML = '';
    if (!dialog.open) dialog.showModal();
    advance();
  }

  function stopTyping() {
    clearInterval(typing);
    typing = 0;
  }

  // The newest words arrive a letter at a time. The rest is there all along, unseen, so that nothing moves about.
  function type(line, words) {
    const shown = document.createElement('span');
    const rest = document.createElement('span');
    rest.className = 'unsaid';
    line.append(shown, rest);
    let at = matchMedia('(prefers-reduced-motion: reduce)').matches ? words.length : 0;
    const step = () => {
      shown.textContent = words.slice(0, at);
      rest.textContent = words.slice(at);
      if (at >= words.length) stopTyping();
      at++;
    };
    typing = setInterval(step, LETTER);
    step();
  }

  // Says the rest of the line at once. False if it had all been said.
  function hurry() {
    if (!typing) return false;
    stopTyping();
    const [shown, rest] = $('#story-page').lastElementChild.querySelectorAll('span');
    shown.textContent += rest.textContent;
    rest.textContent = '';
    return true;
  }

  // Puts a paragraph on the page. With nobody saying it, it is the story being told.
  function write([who, words]) {
    hurry();
    const line = document.createElement('p');
    line.className = !who ? 'tale' : who === 'you' ? 'said you' : 'said';
    if (who) {
      const name = document.createElement('b');
      name.textContent = who === 'you' ? 'You' : NAMES[who];
      if (who !== 'you') line.style.setProperty('--who', COLOURS[who]);
      line.append(name);
    }
    $('#story-page').append(line);
    type(line, words);
    $('#story-page').scrollTop = $('#story-page').scrollHeight;
  }

  // Passes over lines that were never earned.
  function trim() {
    const mine = heldBy(host.done());
    while (Array.isArray(page.queue[0]) && !mine(page.queue[0][2])) page.queue.shift();
  }

  function advance() {
    trim();
    if (Array.isArray(page.queue[0])) write(page.queue.shift());
    settle();
  }

  // What can be done now: read on, answer, or whatever comes at the end.
  function settle() {
    trim();
    const next = page.queue[0];
    page.more = !!next && !next.choose; // a question waits for its answer
    if (next?.choose) {
      page.queue.shift();
      return offer({
        choices: next.choose.filter((option) => heldBy(host.done())(option.needs)).map((option) => ({
          say: option.say,
          pick: () => {
            write(['you', option.say]);
            keep(option.note);
            page.queue.unshift(...option.then);
            advance(); // they answer at once
          },
        })),
      });
    }
    if (next) return offer({ buttons: [{ label: 'Skip', run: skip }, { label: 'Next', primary: true, run: readOn }] });
    return offer(page.end());
  }

  function offer({ choices = [], stars = [], buttons = [] }) {
    page.buttons = [...choices.map((choice) => ({ label: choice.say, choice: true, run: choice.pick })), ...buttons];
    $('#story-stars').innerHTML = stars.map(([name, got], i) => `<li class="${got ? 'got' : ''}" style="--i: ${i}"><i>${got ? '★' : '☆'}</i>${name}</li>`).join('');
    $('#story-choices').innerHTML = '';
    $('#story-buttons').innerHTML = '';
    page.buttons.forEach((button, i) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.dataset.say = i;
      el.textContent = button.label;
      if (button.primary) el.className = 'primary';
      $(button.choice ? '#story-choices' : '#story-buttons').append(el);
    });
    // Never an answer: somebody leaning on Enter should not be choosing what you say.
    ($('#story-buttons .primary') || $('#story-page')).focus();
    $('#story-page').scrollTop = $('#story-page').scrollHeight; // the buttons take room from the page
  }

  // Next, pressed while the words are still arriving, only finishes them.
  function readOn() {
    if (!hurry()) advance();
  }

  // Everything up to the next thing you are asked.
  function skip() {
    hurry();
    for (trim(); Array.isArray(page.queue[0]); trim()) {
      write(page.queue.shift());
      hurry();
    }
    settle();
  }

  function close() {
    page = null;
    sure = false;
    stopTyping();
    hush();
    if (dialog.open) dialog.close();
  }

  /* ----- said during a game ----- */

  let leaving = 0;
  let asked = null; // the question waiting for an answer: { answers, onAnswer }

  function butt(who, words, shout, answers = []) {
    const box = $('#cutin');
    box.hidden = true;
    void box.offsetWidth; // so that it slides in again
    box.querySelector('.avatar').innerHTML = AVATARS[who];
    box.querySelector('b').textContent = shout || NAMES[who];
    box.querySelector('.bubble span').textContent = words;
    box.querySelector('.cutin-answers').innerHTML = answers.map((answer, i) => `<button type="button" data-answer="${i}">${answer.say}</button>`).join('');
    box.classList.toggle('shout', !!shout);
    box.hidden = false;
  }

  // Somebody butts in over the board. It does not stop the game; a tap sends it away. A question is not talked over.
  function cutIn(who, words, shout = '') {
    if (asked) return;
    butt(who, words, shout);
    clearTimeout(leaving);
    leaving = setTimeout(hush, CUT_IN);
  }

  // A question during a game, with the answers to tap. It is dropped if you carry on without answering.
  function ask({ who, words, answers }, onAnswer) {
    asked = { answers, onAnswer };
    butt(who, words, '', answers);
    clearTimeout(leaving);
    leaving = setTimeout(hush, ASK_FOR);
  }

  function hush() {
    clearTimeout(leaving);
    asked = null;
    $('#cutin').hidden = true;
  }

  $('#cutin').addEventListener('click', (event) => {
    const button = event.target.closest('[data-answer]');
    const waiting = asked;
    hush();
    if (!button || !waiting) return;
    const answer = waiting.answers[button.dataset.answer];
    keep(answer.note);
    waiting.onAnswer(answer);
  });

  dialog.addEventListener('click', (event) => {
    const button = event.target.closest('[data-say]');
    if (button && page) return page.buttons[button.dataset.say].run();
    // Tapping the page reads on.
    if (page && event.target.closest('#story-page') && !hurry() && page.more) advance();
  });

  const toStory = () => {
    close();
    host.showScreen('story');
  };

  const onward = (label, run) => ({ buttons: [{ label: 'Not now', run: close }, { label, primary: true, run: () => { close(); run(); } }] });

  const tried = new Set(); // chapters lost since the page was opened
  const labelOf = (story, chapter) => (chapter === story.secret ? 'Secret chapter' : `${story.title} · Chapter ${story.chapters.indexOf(chapter) + 1}`);

  // Opens a chapter: the story so far, ending in a game, a puzzle, or the end of the chapter.
  function begin(id) {
    const story = storyOf(id);
    const chapter = chapterOf(id);
    if (!state(story).open(id)) return host.showScreen('story'); // the story has been started over since
    const head = { label: labelOf(story, chapter), title: chapter.title, where: chapter.where };

    if (chapter.puzzles) return openPage(chapter.intro, () => onward('Solve', () => startQuest(chapter)), head);

    // Just the story: it is done when you have read it, and can be read again to answer differently.
    if (!isGame(chapter)) {
      return openPage([...chapter.intro, ...chapter.win], () => ({
        buttons: [{ label: 'Done', primary: true, run: () => {
          if (!state(story).done(id)) host.add([`story:done:${id}`]);
          toStory();
        } }],
      }), head);
    }

    // Somebody who has played it before is not told it all again.
    const lines = chapter.again && (tried.has(id) || state(story).done(id)) ? [chapter.again] : chapter.intro;
    const start = (choice) => {
      keep(choice.note);
      host.startGame(id, choice);
    };
    openPage(lines, () => ({
      choices: chapter.choices.filter((choice) => heldBy(host.done())(choice.needs)).map((choice) => ({
        say: choice.say,
        pick: () => {
          write(['you', choice.say]);
          page.queue = [[chapter.who, choice.reply]];
          page.end = () => onward('Play', () => start(choice));
          advance();
        },
      })),
    }), head);
  }

  // The reading after a game or a puzzle. `fresh` is what had not been earned before.
  function after(id, won, fresh = [], about = '') {
    const story = storyOf(id);
    const chapter = chapterOf(id);
    const now = state(story);
    if (!won) tried.add(id);
    const lines = [...(about ? [[chapter.who, about]] : []), ...(won ? chapter.win : chapter.lose)];
    // The reward is only news the first time it is earned.
    const unlocked = fresh.includes(`story:done:${story.reward.chapter}`) && !host.done().includes(`story:won:${story.reward.chapter}`);
    if (unlocked) lines.push(['', `The ${story.reward.name} is yours. It’s under Boards.`]);
    const secret = story.secret?.id;
    if (fresh.length && secret && now.open(secret) && !now.done(secret)) lines.push([story.helper, story.secretCall]);
    const got = now.stars(id);
    openPage(lines, () => ({
      stars: won && chapter.goal ? [['Win the game', got[0]], ['No takebacks', got[1]], [GOAL_TEXT[chapter.goal], got[2]]] : [],
      buttons: !won ? [{ label: 'Stories', run: toStory }, { label: 'Try again', primary: true, run: () => { close(); begin(id); } }]
        : [...(unlocked ? [{ label: 'See the board', run: () => { close(); host.seeBoard(story.reward.board); } }] : []), { label: 'Continue', primary: true, run: toStory }],
    }), { label: won ? 'Chapter complete' : 'Not this time', title: chapter.title });
  }

  /* ----- the Story tab: the stories down one side, the chosen one beside them ----- */

  let looking = STORIES[0].id;
  let sure = false; // asking whether you really want to start over

  // What a story has to show for itself.
  function standingIn(story) {
    const now = state(story);
    const read = story.chapters.filter((chapter) => now.done(chapter.id));
    return { now, read, of: story.chapters.length };
  }

  function row(story, chapter, number, now) {
    const open = now.open(chapter.id);
    const beaten = now.done(chapter.id);
    const playing = host.current() === chapter.id;
    const about = chapter.puzzles ? `${chapter.puzzles.length} puzzles` : isGame(chapter) ? `A game against ${NAMES[chapter.who]}` : 'Story';
    const got = now.stars(chapter.id);
    const stars = chapter.goal ? `<span class="chapter-stars" aria-label="${got.filter(Boolean).length} of 3 stars">${got.map((each) => (each ? '★' : '☆')).join('')}</span>` : '';
    const does = playing ? 'Continue' : !open ? 'Locked' : beaten ? (chapter.puzzles ? 'Done ✓' : 'Again') : isGame(chapter) || chapter.puzzles ? 'Play' : 'Read';
    return `<li><button type="button" class="chapter${open ? '' : ' locked'}${open && !beaten ? ' next' : ''}" data-chapter="${chapter.id}"${open ? '' : ' disabled'}>
      <span class="chapter-no">${number || '★'}</span>
      <span class="chapter-text"><b>${open ? chapter.title : '???'}</b><em>${about}</em></span>
      <span class="chapter-state">${stars}<span>${does}</span></span>
    </button></li>`;
  }

  function render() {
    $('#story-shelf').innerHTML = STORIES.filter((story) => !story.off).map((story) => {
      const { read, of } = standingIn(story);
      return `<li><button type="button" class="tome" data-story="${story.id}" aria-pressed="${story.id === looking}">
        <b>${story.title}</b><span>${read.length === of ? 'Finished' : `${read.length} of ${of} chapters`}</span>
        <i class="tome-bar"><i style="width: ${(read.length / of) * 100}%"></i></i>
      </button></li>`;
    }).join('');

    const story = STORIES.find((each) => each.id === looking);
    const { now, read, of } = standingIn(story);
    const { secret } = story;
    const playing = story.chapters.concat(secret || []).find((chapter) => chapter.id === host.current());
    const next = playing || story.chapters.find((chapter) => !now.done(chapter.id))
      || (secret && now.open(secret.id) && !now.done(secret.id) ? secret : null);
    const label = next && `${playing ? 'Back to your game' : read.length ? 'Continue' : 'Begin'}: ${next.title}`;
    const told = [...read, ...(secret && now.done(secret.id) ? [secret] : [])].map((chapter) => chapter.recap).join(' ');
    $('#story-detail').innerHTML = `
      <header><h3>${story.title}</h3><p>${story.blurb}</p>
        <p class="story-facts"><span>Chapter ${Math.min(read.length + 1, of)} of ${of}</span><span>★ ${now.total} of ${now.most}</span><span>${NAMES[story.helper]}’s hints: ${now.hints} of ${now.hintsGiven}</span><span>Reward: ${story.reward.name}${now.finished ? ' ✓' : ''}</span></p>
        ${next ? `<button type="button" class="primary big" data-chapter="${next.id}">${label}</button>` : ''}
        ${now.finished && read.length && !playing ? `<div class="restart">${sure
          ? '<p>Start again from chapter 1? Your stars and rewards stay.</p><button type="button" data-restart="yes">Yes, start over</button><button type="button" data-restart="no">Cancel</button>'
          : '<button type="button" data-restart="ask">Start over</button>'}</div>` : ''}
      </header>
      ${told ? `<section class="so-far"><h4>The story so far</h4><p>${told}</p></section>` : ''}
      ${story.acts.map((name, act) => `<section class="act"><h4>${name}</h4><ol>${story.chapters
        .map((chapter, i) => (chapter.act === act ? row(story, chapter, i + 1, now) : '')).join('')}${secret && act === story.acts.length - 1 && now.open(secret.id) ? row(story, secret, 0, now) : ''}</ol></section>`).join('')}`;
  }

  $('#view-story').addEventListener('click', (event) => {
    const again = event.target.closest('[data-restart]');
    if (again) {
      sure = again.dataset.restart === 'ask';
      if (again.dataset.restart === 'yes') startOver(STORIES.find((story) => story.id === looking));
      render();
      return $('#story-detail [data-restart], #story-detail .big')?.focus();
    }
    const tome = event.target.closest('[data-story]');
    if (tome) {
      sure = false;
      looking = tome.dataset.story;
      render();
      return $(`#story-shelf [data-story="${looking}"]`).focus();
    }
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
      say: n ? chapter.words[n - 1] : introOf(chapter, host.done()).at(-1)[1], feedback: ['', ''], last, slide: last.length ? [[...last]] : null,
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

    const { hints } = state(storyOf(chapter.id));
    $('#quest-title').textContent = `${chapter.title} · ${n + 1} of ${chapter.puzzles.length}`;
    $('#quest-who').textContent = NAMES[chapter.who];
    $('#quest-who').style.color = COLOURS[chapter.who];
    $('#quest-say').textContent = solved ? chapter.words[n] : quest.say;
    $('#quest-goal').textContent = `${solver === WHITE ? 'White' : 'Black'} to move. Checkmate in ${puzzle.theme.split(' ').at(-1)}.`;
    $('#quest-feedback').textContent = quest.feedback[0];
    $('#quest-feedback').className = `cheer${quest.feedback[1] ? ` ${quest.feedback[1]}` : ''}`;
    $('#quest-hint').textContent = `${helperOf(chapter)}’s hint (${hints} left)`;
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
    quest.feedback = [`${helperOf(quest.chapter)}: ${NOT_THAT[Math.floor(Math.random() * NOT_THAT.length)]}`, 'stuck'];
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

  // Back to chapter 1, told the way it was the first time.
  function startOver(story) {
    for (const chapter of chaptersOf(story)) tried.delete(chapter.id);
    quest = null;
    host.replace(restart(host.done(), story));
  }

  // Uses up one of the hints in a story, if there is one left.
  function spendHint(id) {
    const story = storyOf(id);
    const { hints, hintsGiven } = state(story);
    if (!hints) return false;
    host.add([`${story.hintKey}${hintsGiven - hints + 1}`]);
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
      if (!quest || quest.busy || quest.solved || quest.hint || !spendHint(quest.chapter.id)) return;
      quest.hint = true;
      quest.feedback = [`${helperOf(quest.chapter)}: that one. The lit up one.`, 'hint'];
      renderQuest();
    },
    questNext() {
      if (!quest?.solved) return;
      const { chapter, n } = quest;
      if (n + 1 < chapter.puzzles.length) {
        load(chapter, n + 1);
        return renderQuest();
      }
      const fresh = state(storyOf(chapter.id)).done(chapter.id) ? [] : [`story:done:${chapter.id}`];
      host.add(fresh);
      after(chapter.id, true, fresh);
    },
    hints: (id) => state(storyOf(id)).hints,
    spendHint,
    cutIn,
    ask,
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
