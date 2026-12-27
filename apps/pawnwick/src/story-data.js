// The story, "The Misunderstanding": what is said, and how each chapter is set up. A chapter is a game against
// somebody (its choices say which bot, which colour and from what position) or a few puzzles. Ids are saved as
// progress, so they stay as they are.

export const HINTS = 3; // Priya's, for the whole story

export const NAMES = { priya: 'Priya', clive: 'Clive', marjorie: 'Marjorie', dennis: 'Big Dennis', admiral: 'Admiral Pickering', mum: "The Admiral's Mum" };

export const COLOURS = { priya: '#4666ad', clive: '#2f7d6b', marjorie: '#7a5aa6', dennis: '#3d6fa8', admiral: '#9c4a55', mum: '#a8668f' };

// Things said in the middle of a game, each once a game, when the moment first comes: you take a piece (`took`) or
// lose one (`lost`), give check, castle, take their queen (`queen`), lose yours (`oops`), take a move back (`undo`),
// sit thinking (`slow`), or the game runs long. Who says it, then the ways of putting it.
export const BEATS = {
  clive: {
    took: ['clive', 'Did you get a receipt for that?', "Hey! I hadn't finished with him."],
    check: ['priya', "That's check! Look at his face.", "He's in check. He doesn't have a form for this."],
    castle: ['clive', 'Ooh, castling. Very tidy.', 'Moved house, have we? Fill this in.'],
    oops: ['priya', "Your queen! Okay. Don't panic.", "...That was your queen. It's fine. It's fine!"],
    undo: ['clive', "You can't un-arrive somewhere.", "I saw that. It's going in the file."],
    slow: ['clive', "Any time today. There's a queue.", 'Is this your first time through customs?'],
    long: ['clive', 'My shift ended ten minutes ago.'],
  },
  marjorie: {
    took: ['marjorie', "Oi, that's part of the sample!", "You removed one. I'll have to redo the chart."],
    lost: ['marjorie', "Don't worry, I've labelled it.", "Into the jar. It's a nice jar."],
    check: ['marjorie', 'Ooh, the boss one looks upset.', 'Is that stress? That looks like stress.'],
    queen: ['priya', 'You got her tall one!', "Her queen's gone. She's actually sniffing."],
    undo: ['marjorie', 'Did time just go backwards?', "Hang on, I've already written that down."],
    slow: ['marjorie', 'Are you asleep? Is that what that looks like?', 'Fascinating. It just sits there.'],
    long: ['priya', "She's on her third notebook. Finish her off."],
  },
  dennis: {
    took: ['dennis', 'Oh, nice one.', "Yeah, I didn't see that."],
    lost: ['dennis', 'Sorry. Sorry!', "I feel bad. He had a little face."],
    check: ['dennis', 'Um. Am I in trouble?', 'Oh. Oh dear.'],
    queen: ['dennis', "My queen... If I can't get yours, I'm sitting down."],
    oops: ['dennis', 'She was just there. I panicked.'],
    undo: ['dennis', "Are we doing that one again? That's okay.", "It's fine, I wasn't looking."],
    slow: ['dennis', "No rush. I like it here.", 'Do you want a chair? I have a big one.'],
  },
  headstart: {
    took: ['admiral', "I wasn't using that.", 'Take it. See if I care.'],
    lost: ['admiral', 'One fewer. This is easy.', 'Bye bye.'],
    check: ['admiral', 'Check? In MY game?', "Excuse me, that's my king."],
    castle: ['admiral', 'Hiding already?'],
    undo: ['admiral', 'No! That happened! I saw it!', "Oh, so YOU'RE allowed to fiddle."],
    slow: ['admiral', 'Hello? Did you die?', 'I could have started another one without you.'],
  },
  admiral: {
    took: ['admiral', '...Lucky.', "That's... fine. That's fine."],
    check: ['priya', "He's sweating. Can they sweat?", "Check! Don't look so pleased. Okay, look a bit pleased."],
    queen: ['priya', 'HIS QUEEN. Nobody has ever done that. Nobody!'],
    undo: ['admiral', "Four hundred years and I've never once taken one back. Out loud."],
    slow: ['admiral', "Tired? You look tired. Resign. Have a nap.", "Tick tock. Metaphorically. I hid the clock."],
    long: ['admiral', "Aren't you bored? I'm not. I'm never bored."],
  },
  mum: {
    took: ['mum', 'Ooh, nicely done.'],
    lost: ['mum', 'I did say, love.'],
    check: ['mum', 'Check? Look at you.'],
    undo: ['mum', 'I saw that.'],
    slow: ['mum', "Take your time. I've got knitting."],
  },
};

export const ACTS = ['Act 1 · The Landing', 'Act 2 · The Mothership', 'Act 3 · The Admiral'];

export const GOAL_TEXT = {
  castle: 'Castle your king', knights: 'Keep both your knights', mate: 'Win by checkmate',
  rooks: 'Keep both your rooks', quick: 'Win within 40 moves',
};

const PROPER = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
const skill = (blunder, slip, loose, miss, mate) => ({ blunder, slip, loose, miss, mate });
// Everybody the story puts across the board from you. They are bots like the others, but are only met here.
const alien = (face, name, elo, how, names, lines) => ({ group: 'story', flag: 'space', face, name, elo, blurb: '', book: 0, pause: 600, time: 900, ...how, names, lines });

const CLIVE_WORDS = ['little guy', 'horse', 'pointy hat', 'tower', 'missus', 'gentleman'];
const CLIVE_LINES = {
  start: 'Passport first. Kidding. Sort of.',
  capture: "That {piece} didn't have a visa.",
  lost: 'Oi. That {piece} was stamped.',
  check: 'Stop right there, {king}.',
  win: 'Nope. Next!',
  lose: 'Oh, come on.',
};
const MARJORIE_WORDS = ['little one', 'horsey one', 'pointy one', 'square one', 'tall one', 'boss one'];
const MARJORIE_LINES = {
  start: "Go on, I've got my pencil.",
  capture: "Got your {piece}! Ooh, it's heavier than mine.",
  lost: 'My {piece}! Hang on, writing that down.',
  check: "Your {king}'s stuck. How's that feel, one to ten?",
  win: 'Lovely. Lovely result.',
  lose: 'No, no. Check the numbers.',
};
const DENNIS_LINES = {
  start: 'Sorry. Here goes.',
  capture: "Sorry, I've got your {piece}.",
  lost: 'Aw, my {piece}. No, good move.',
  check: 'Um. Check. Sorry, {king}.',
  win: "Oh no. I didn't mean to.",
  lose: "Yep. That's fair.",
};
const SMUG = {
  start: 'Go on, then.',
  capture: 'Your {piece}. Ta.',
  lost: 'Keep the {piece}. I hated it.',
  check: 'Check. Obviously.',
  win: 'Shocking. Nobody saw that coming.',
  lose: 'What. No.',
};
// What the Admiral says as more and more is taken.
const FLUSTERED = [
  'I LET you have that {piece}.',
  'That one was on purpose too.',
  'Stop touching my things!',
  'Who taught you this?',
  'FOUR. HUNDRED. YEARS.',
];
const DESPERATE = {
  start: 'No more Mr Nice Admiral.',
  capture: 'HA! {piece}! Did everyone see?',
  lost: 'NOT the {piece}!',
  check: 'Run, {king}, run!',
  win: 'YES. Still got it!',
  lose: 'No no no no no.',
};
const admiral = (elo, how, lines) => alien('admiral', 'Admiral Pickering', elo, how, PROPER, lines);

export const OPPONENTS = {
  clive: alien('clive', 'Clive', 400, { depth: 1, skill: skill(0.37, 0.355, 185, 0.43, 0.35), style: 'castle' }, CLIVE_WORDS, CLIVE_LINES),
  clivecross: alien('clive', 'Clive', 550, { depth: 2, skill: skill(0.32, 0.34, 160, 0.38, 0.45), style: 'castle' }, CLIVE_WORDS, CLIVE_LINES),
  marjorie: alien('marjorie', 'Marjorie', 800, { depth: 2, skill: skill(0.16, 0.29, 85, 0.19, 0.74), style: 'push' }, MARJORIE_WORDS, MARJORIE_LINES),
  marjoriewild: alien('marjorie', 'Marjorie', 600, { depth: 2, skill: skill(0.28, 0.33, 142, 0.34, 0.52), style: 'push' }, MARJORIE_WORDS, MARJORIE_LINES),
  dennis: alien('dennis', 'Big Dennis', 1100, { depth: 2, skill: skill(0.095, 0.24, 55, 0.11, 0.9), style: 'trade' }, PROPER, DENNIS_LINES),
  admiralsharp: admiral(1300, { depth: 3, skill: skill(0.058, 0.195, 40, 0.055, 0.96), style: 'attack', time: 2000 }, { ...SMUG, start: 'Your go. Allegedly.' }),
  admiralsmug: admiral(1000, { depth: 2, skill: skill(0.11, 0.25, 62, 0.13, 0.87), style: 'attack' }, { ...SMUG, start: "I'm not even looking." }),
  pickering: { ...admiral(1500, { depth: 3, skill: skill(0.046, 0.17, 34, 0.04, 1), style: 'defend', thorough: true, book: 10, time: 2000 }, SMUG), flustered: FLUSTERED },
  desperate: { ...admiral(1700, { depth: 4, skill: skill(0.045, 0.18, 30, 0.02, 1), style: 'attack', thorough: true, time: 2500 }, DESPERATE), flustered: FLUSTERED },
  mum: alien('mum', "The Admiral's Mum", 2000, { depth: 4, skill: skill(0.018, 0.12, 18, 0, 1), thorough: true, book: 13, time: 3500 }, PROPER, {
    start: 'Sit up straight, love.',
    capture: "I'll have that {piece}. You weren't using it.",
    lost: 'My {piece}! Oh, well spotted.',
    check: 'Check, love. Mind your {king}.',
    win: 'Never mind. Biscuit?',
    lose: "Well! Aren't you clever.",
  }),
};

// Positions that are not the usual start.
const TWELVE = 'rnbqkbnr/pppppppp/1p1pp1p1/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const TEN = 'rnbqkbnr/pppppppp/1p4p1/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const NO_KNIGHT = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/R1BQKBNR w KQkq - 0 1';
const BEGUN = 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPP2PPP/RNBQK2R w KQkq - 0 4';
const BEGUN_SHORT = 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/R1BQK2R w KQkq - 4 4';

// A line is who says it, what they say, and sometimes a `note`: it is only said if an earlier reply of yours left
// that note. `again` is what you get instead of the whole talk when you come back. `how` is what is said about the
// way you won: in a hurry (`quick`), without your queen (`noqueen`), or after an age (`long`).
export const CHAPTERS = [
  {
    id: 'clive', act: 0, title: 'Passports, Please', who: 'clive', goal: 'castle',
    intro: [
      ['priya', "Okay, you're here. My radio picked this up last night."],
      ['priya', '“Send your best player.” That’s it. That’s the whole message.'],
      ['priya', "I think they reckon we sort everything out with chess. I didn't have the heart to tell them."],
      ['clive', 'Passport.'],
      ['priya', 'Clive. We live here.'],
      ['clive', "Then you won't mind showing me."],
      ['priya', "Ugh. I've got three hints for you. Don't blow them all on this guy."],
    ],
    again: ['clive', 'You again. Still no passport?'],
    choices: [
      { say: 'Nice uniform.', reply: '...Really? Nobody ever says. Go on, you start.', bot: 'clive', side: 'w' },
      { say: "I'm not showing you anything.", reply: "Right. Then I'm going first.", bot: 'clivecross', side: 'b', note: 'rude' },
    ],
    how: { quick: "Already? I'd only just found my pen.", noqueen: 'Without your missus? Show off.', long: 'That took all day. My feet hurt.' },
    win: [['clive', 'Fine. Stamp. In you go.'], ['priya', "One down! Hang on, the radio's going again."]],
    lose: [['clive', 'Nope. Back of the queue.']],
  },
  {
    id: 'message', act: 0, title: 'The Message', who: 'priya',
    intro: [['priya', "It's in code. Chess code, obviously."], ['priya', "Find the mates and I'll read you what comes out."]],
    puzzles: ['p45', 'p47', 'p40'],
    words: ['“...the Admiral...”', '“...has not lost...”', '“...in four hundred years.”'],
    win: [['priya', 'Four hundred YEARS?'], ['priya', "Okay. Don't think about it. Up you go."]],
  },
  {
    id: 'marjorie', act: 1, title: 'The Experiment', who: 'marjorie', goal: 'knights',
    intro: [
      ['marjorie', 'Ooh, a big one! Hang on, pen.'],
      ['marjorie', "Clive says you wouldn't show him anything. Very territorial. I've noted it.", 'rude'],
      ['marjorie', "I've been studying your little round ones. I borrowed some spares."],
      ['priya', "They're pawns, Marjorie."],
      ['marjorie', "Is that what they call themselves?"],
    ],
    again: ['marjorie', "Round two! I've sharpened my pencil."],
    choices: [
      { say: "Careful, they're people.", reply: 'PEOPLE? Oh no. Right. Just ten, and gently.', bot: 'marjorie', side: 'w', fen: TEN },
      { say: "They're plastic. Go nuts.", reply: "Brilliant. All twelve. I'm going to try SO many things.", bot: 'marjoriewild', side: 'w', fen: TWELVE, note: 'plastic' },
    ],
    how: { quick: "Wait, I haven't written anything yet.", noqueen: 'And without your tall one! Is that normal?', long: "I've run out of paper." },
    win: [
      ['marjorie', "“Big one beats all my little ones.” I can't publish that. They'd laugh me off the ship."],
      ['marjorie', "Also, um. Winners go in the display cell. It's policy. Sorry!"],
    ],
    lose: [['marjorie', 'Great. Same again? I need a second result.']],
  },
  {
    id: 'cell', act: 1, title: 'The Locked Cell', who: 'priya',
    intro: [
      ['priya', 'Kssh. Did she seriously lock you in?'],
      ['priya', "Okay, I've found the door on the plans. Chess lock. Two of them, mate in two each."],
    ],
    puzzles: ['p169', 'p171'],
    words: ['Clunk. One to go.', "It's open!"],
    win: [['priya', 'Go go go.'], ['priya', 'Wait. Stop. There is something enormous out there.']],
  },
  {
    id: 'dennis', act: 1, title: 'Big Dennis', who: 'dennis', goal: 'mate', queenWins: true,
    intro: [
      ['dennis', 'Oh! Um. Hi.'],
      ['dennis', "I'm meant to stop you. I'm really sorry."],
      ['dennis', "Marjorie's still going on about plastic. I didn't follow it.", 'plastic'],
      ['priya', 'Could you just... not stop us?'],
      ['dennis', "I promised. But if you get my queen and keep yours, I'll sit down. That's fair, right?"],
    ],
    again: ['dennis', 'You came back! Sorry in advance. Again.'],
    choices: [
      { say: 'Fair. Play properly.', reply: 'Okay. You go first, then.', bot: 'dennis', side: 'w' },
      { say: 'Go easy on me?', reply: "I'll leave a horse out. I'd better go first though, or it's weird.", bot: 'dennis', side: 'b', fen: NO_KNIGHT, note: 'easy' },
    ],
    how: { quick: 'Oh! That was fast.', noqueen: "And you didn't even have your queen. Wow.", long: 'That was a really nice long one.' },
    win: [['dennis', "I'm going to sit down now."], ['dennis', 'Careful in there. Sometimes the game’s already started when you walk in.']],
    lose: [['dennis', 'Oh no. I won. Sorry!']],
  },
  {
    id: 'headstart', act: 2, title: 'A Head Start', who: 'admiral', goal: 'rooks',
    intro: [
      ['admiral', "So you're the champion."],
      ['admiral', 'Clive tells me you were rude to him. Good. He needs it.', 'rude'],
      ['admiral', 'I got bored waiting, so I started without you.'],
      ['admiral', 'I did your moves too. You played very badly.'],
    ],
    again: ['admiral', "Back? I've started without you. Again."],
    choices: [
      { say: "That's cheating!", reply: "Ugh. Fine, have your horse back. You're still a pawn down.", bot: 'admiralsharp', side: 'w', fen: BEGUN },
      { say: "Doesn't matter.", reply: "Doesn't it? Then you won't miss that knight.", bot: 'admiralsmug', side: 'w', fen: BEGUN_SHORT },
    ],
    how: { quick: "Wait. We'd barely started. I'd barely started!", noqueen: "You don't even have a queen. How.", long: "You're very annoying. Has anyone said?" },
    win: [['admiral', "That didn't count. I wasn't sitting properly."], ['priya', 'It counted.']],
    lose: [['admiral', 'Shoo.']],
  },
  {
    id: 'admiral', act: 2, title: 'The Admiral', who: 'admiral', goal: 'quick',
    intro: [
      ['admiral', 'Fine. Proper game. From the start.'],
      ['admiral', 'I heard you asked my guard to go easy on you. Adorable.', 'easy'],
      ['admiral', 'Why do you think I told everyone chess decides things?'],
      ['priya', '...You made that up?'],
      ['admiral', "I've been practising for four hundred years."],
    ],
    again: ['admiral', 'Four hundred years and one afternoon. Sit.'],
    choices: [
      { say: 'And you still cheat?', reply: "HOW DARE... Sit down. I'm going first.", bot: 'desperate', side: 'b' },
      { say: "It's an honour.", reply: "It is, isn't it. Have White. You'll need it.", bot: 'pickering', side: 'w' },
    ],
    // The calm Admiral loses that calm when you take a piece, or when the game goes on too long.
    switches: { from: 'pickering', to: 'desperate', afterPlies: 40, line: "Right. That's IT." },
    how: { quick: "That was... no. That was a practice one. No?", noqueen: 'Without a queen. You beat me without a QUEEN.', long: "My legs have gone to sleep and I've LOST." },
    win: [
      ['admiral', '...'],
      ['priya', 'So chess decides it, yeah? Off you go, then.'],
      ['admiral', "Chess doesn't decide anything! I made it up!"],
      ['priya', 'Too late. Everyone saw. Look, they’re packing.'],
      ['priya', 'Aw. They left you a present.'],
    ],
    lose: [['admiral', 'Four hundred and one.']],
  },
];

// Only for somebody with every star.
export const SECRET = {
  id: 'mum', title: 'A Word From Mum', who: 'mum',
  intro: [
    ['mum', 'Are you the one who upset my Pickering?'],
    ['admiral', 'Mum. Not now.'],
    ['mum', "I'm not cross with you, love. I'm cross somebody lost."],
  ],
  again: ['mum', "Back already? Kettle's on."],
  choices: [{ say: 'Yes. Sorry.', reply: "Don't be. Sit. You go first.", bot: 'mum', side: 'w' }],
  how: { quick: 'Goodness, that was brisk.', noqueen: 'And you gave your queen away first. Cheeky.', long: 'Lovely long game, that.' },
  win: [['mum', 'PICKERING. Come and see how it’s done.']],
  lose: [['mum', 'Not bad, love. Better than some.']],
};
