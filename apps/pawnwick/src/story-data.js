// The story, "The Misunderstanding": what is said, and how each chapter is set up. A chapter is a game against
// somebody (its choices say which bot, which colour and from what position) or a few puzzles. Ids are saved as
// progress, so they stay as they are.

export const HINTS = 3; // Priya's, for the whole story

export const NAMES = { priya: 'Priya', clive: 'Clive', marjorie: 'Marjorie', dennis: 'Big Dennis', admiral: 'Admiral Pickering', mum: "The Admiral's Mum" };

export const COLOURS = { priya: '#4666ad', clive: '#2f7d6b', marjorie: '#7a5aa6', dennis: '#3d6fa8', admiral: '#9c4a55', mum: '#a8668f' };

// Things said in the middle of a game, each once, when the moment first comes: you take a piece (`took`) or lose
// one (`lost`), give check, castle, take their queen (`queen`), lose yours (`oops`), or the game runs long.
export const BEATS = {
  clive: {
    took: ['clive', 'You took that without a receipt!'],
    check: ['priya', 'He is in check! He has not brought a form for this.'],
    castle: ['clive', 'Castling. Very orderly. Stamped.'],
    oops: ['priya', 'Your queen! Stay calm. He cannot even find his own stamp.'],
    long: ['clive', 'This is taking longer than the queue at window three.'],
  },
  marjorie: {
    took: ['marjorie', 'You removed one from the sample!'],
    lost: ['marjorie', 'Do not worry, I have labelled it.'],
    check: ['marjorie', 'Oh! The leader is distressed. Writing that down.'],
    queen: ['priya', 'Her tall one is gone. Science is crying.'],
    long: ['priya', 'She has filled three notebooks. Finish her off.'],
  },
  dennis: {
    took: ['dennis', 'That was a very nice take. Well done.'],
    lost: ['dennis', 'Sorry. Sorry. I am so sorry.'],
    check: ['dennis', 'Oh. Am I in trouble?'],
    queen: ['dennis', 'My queen. If I cannot get yours back, I shall have to sit down.'],
    oops: ['dennis', 'I did not want to take her. She was right there.'],
  },
  headstart: {
    took: ['admiral', 'I was not using that.'],
    lost: ['admiral', 'One fewer. How easy.'],
    check: ['admiral', 'Check? In MY game?'],
    castle: ['admiral', 'Hiding already?'],
  },
  admiral: {
    took: ['admiral', '...Lucky.'],
    check: ['priya', 'The Admiral is sweating. Can aliens sweat?'],
    queen: ['priya', 'The queen! Four hundred years and nobody has done that.'],
    long: ['admiral', 'Surely you are tired. Are you not tired?'],
  },
  mum: {
    took: ['mum', 'Oh, nicely done, dear.'],
    lost: ['mum', 'I did warn you, dear.'],
    check: ['mum', 'Check? Good for you.'],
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

const CLIVE_WORDS = ['small citizen', 'horse', 'pointed hat', 'tower', 'important lady', 'gentleman'];
const CLIVE_LINES = {
  start: 'Papers, please. Then the game.',
  capture: 'Your {piece} has been confiscated.',
  lost: 'My {piece}! Did it have a stamp to leave?',
  check: 'Halt! Your {king} is in check.',
  win: 'Entry denied.',
  lose: 'I shall have to stamp that.',
};
const MARJORIE_WORDS = ['little person', 'long-faced one', 'pointy one', 'square one', 'tall one', 'leader'];
const MARJORIE_LINES = {
  start: 'Notebook ready. Begin, large one.',
  capture: 'One {piece}, collected. Fascinating.',
  lost: 'Oh! My {piece}. I will note that it did not suffer.',
  check: 'Your {king} is cornered. How does it feel?',
  win: 'A conclusive result. Again, for science?',
  lose: 'My hypothesis is in ruins.',
};
const DENNIS_LINES = {
  start: 'Sorry in advance.',
  capture: 'Sorry. I have taken your {piece}.',
  lost: 'You took my {piece}. No, that is fair.',
  check: 'So sorry, but your {king} is in check.',
  win: 'Oh no. I did not mean to.',
  lose: 'I will sit down now.',
};
const SMUG = {
  start: 'Do try to keep up.',
  capture: 'Your {piece}. Thank you.',
  lost: 'You may keep my {piece}. I was tired of it.',
  check: 'Check. Naturally.',
  win: 'Inevitable.',
  lose: 'Impossible!',
};
// What the Admiral says as more and more is taken.
const FLUSTERED = [
  'A {piece}? I let you have that.',
  'That was also deliberate.',
  'Stop touching my things!',
  'Who taught you this? WHO?',
  'Four hundred years. FOUR HUNDRED.',
];
const DESPERATE = {
  start: 'No more games. Well. One more game.',
  capture: 'HA! Your {piece}! Did everyone see?',
  lost: 'Not my {piece}!',
  check: 'CHECK! Run, little {king}!',
  win: 'YES! Still unbeaten! Write that down!',
  lose: 'No, no, NO.',
};
const admiral = (elo, how, lines) => alien('admiral', 'Admiral Pickering', elo, how, PROPER, lines);

export const OPPONENTS = {
  clive: alien('clive', 'Clive', 400, { depth: 1, skill: skill(0.37, 0.355, 185, 0.43, 0.35), style: 'castle' }, CLIVE_WORDS, CLIVE_LINES),
  clivecross: alien('clive', 'Clive', 550, { depth: 2, skill: skill(0.32, 0.34, 160, 0.38, 0.45), style: 'castle' }, CLIVE_WORDS, CLIVE_LINES),
  marjorie: alien('marjorie', 'Marjorie', 800, { depth: 2, skill: skill(0.16, 0.29, 85, 0.19, 0.74), style: 'push' }, MARJORIE_WORDS, MARJORIE_LINES),
  marjoriewild: alien('marjorie', 'Marjorie', 600, { depth: 2, skill: skill(0.28, 0.33, 142, 0.34, 0.52), style: 'push' }, MARJORIE_WORDS, MARJORIE_LINES),
  dennis: alien('dennis', 'Big Dennis', 1100, { depth: 2, skill: skill(0.095, 0.24, 55, 0.11, 0.9), style: 'trade' }, PROPER, DENNIS_LINES),
  admiralsharp: admiral(1300, { depth: 3, skill: skill(0.058, 0.195, 40, 0.055, 0.96), style: 'attack', time: 2000 }, { ...SMUG, start: 'Your move. Allegedly.' }),
  admiralsmug: admiral(1000, { depth: 2, skill: skill(0.11, 0.25, 62, 0.13, 0.87), style: 'attack' }, { ...SMUG, start: 'I am barely looking.' }),
  pickering: { ...admiral(1500, { depth: 3, skill: skill(0.046, 0.17, 34, 0.04, 1), style: 'defend', thorough: true, book: 10, time: 2000 }, SMUG), flustered: FLUSTERED },
  desperate: { ...admiral(1700, { depth: 4, skill: skill(0.045, 0.18, 30, 0.02, 1), style: 'attack', thorough: true, time: 2500 }, DESPERATE), flustered: FLUSTERED },
  mum: alien('mum', "The Admiral's Mum", 2000, { depth: 4, skill: skill(0.018, 0.12, 18, 0, 1), thorough: true, book: 13, time: 3500 }, PROPER, {
    start: 'Sit up straight, dear.',
    capture: 'I will take that {piece}. You were not using it properly.',
    lost: 'My {piece}. Well spotted, dear.',
    check: 'Check, dear. Mind your {king}.',
    win: 'Never mind. You did try.',
    lose: 'Lovely. Simply lovely.',
  }),
};

// Positions that are not the usual start.
const TWELVE = 'rnbqkbnr/pppppppp/1p1pp1p1/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const TEN = 'rnbqkbnr/pppppppp/1p4p1/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const NO_KNIGHT = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/R1BQKBNR w KQkq - 0 1';
const BEGUN = 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPP2PPP/RNBQK2R w KQkq - 0 4';
const BEGUN_SHORT = 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/R1BQK2R w KQkq - 4 4';

export const CHAPTERS = [
  {
    id: 'clive', act: 0, title: 'Passports, Please', who: 'clive', goal: 'castle',
    intro: [
      ['priya', 'You came! My radio picked this up last night: “Send your best player. We will settle it the usual way.”'],
      ['priya', 'They think everything on Earth is decided by chess. Nobody has had the heart to correct them.'],
      ['priya', 'I can help you three times in the whole story. That is the Hint button, so do not waste them.'],
      ['clive', 'Halt. Border control. State the purpose of your visit to... your own planet.'],
      ['clive', 'Before any game, I must see your passport.'],
    ],
    choices: [
      { say: 'That is a very smart uniform.', reply: 'Oh! Nobody ever notices the buttons. You may move first.', bot: 'clive', side: 'w' },
      { say: 'I live here. Why would I need one?', reply: 'Suspicious. Very suspicious. I move first, and I shall be thorough.', bot: 'clivecross', side: 'b' },
    ],
    win: [['clive', 'Everything appears to be in order. Welcome to Earth. Your Earth.'], ['priya', 'One down! And they have sent another message.']],
    lose: [['clive', 'Entry denied. You may apply again.']],
  },
  {
    id: 'message', act: 0, title: 'The Message', who: 'priya',
    intro: [['priya', 'It is in code. Chess code, obviously. Find each checkmate and the words fall out.']],
    puzzles: ['p45', 'p47', 'p40'],
    words: ['“THE ADMIRAL...”', '“...HAS NOT LOST...”', '“...IN FOUR HUNDRED YEARS.”'],
    win: [['priya', '“The Admiral has not lost in four hundred years.” Well. Now you know. Up we go.']],
  },
  {
    id: 'marjorie', act: 1, title: 'The Experiment', who: 'marjorie', goal: 'knights',
    intro: [
      ['marjorie', 'Oh, wonderful, a large one! I have been studying the little ones.'],
      ['marjorie', 'Your small round-headed people. So brave. I have recruited a few extra for my experiment.'],
    ],
    choices: [
      { say: 'They are tiny people. Please be gentle.', reply: 'People?! Oh dear. Ten, then, no more, and I shall be very careful with them.', bot: 'marjorie', side: 'w', fen: TEN },
      { say: 'They are just bits of plastic.', reply: 'No feelings? Marvellous. All twelve, and I shall try absolutely anything.', bot: 'marjoriewild', side: 'w', fen: TWELVE },
    ],
    win: [['marjorie', 'I shall have to publish this. “Large one beats all my small ones.” My career is over.'], ['marjorie', 'Oh, and the rules say a winning specimen goes in the display cell. Sorry!']],
    lose: [['marjorie', 'Excellent data. Shall we run it again?']],
  },
  {
    id: 'cell', act: 1, title: 'The Locked Cell', who: 'priya',
    intro: [['priya', 'Radio check. They locked you in? The door has a chess lock: two moves to mate. It has two of them.']],
    puzzles: ['p169', 'p171'],
    words: ['One lock open.', 'The door slides up.'],
    win: [['priya', 'You are out. Er. Something very large is standing outside.']],
  },
  {
    id: 'dennis', act: 1, title: 'Big Dennis', who: 'dennis', goal: 'mate', queenWins: true,
    intro: [
      ['dennis', 'Oh! Hello. I am Dennis. I am the guard. I am so sorry about all this.'],
      ['dennis', 'I have to stop you. But if you take my queen, and still have yours, I will have to sit down.'],
    ],
    choices: [
      { say: 'It is only a game. Take whatever you like.', reply: 'Really? That is so kind. You go first, then.', bot: 'dennis', side: 'w' },
      { say: 'Could you go easy on me?', reply: 'Of course. I will leave a horse at home. I had better go first, so I do not feel rude.', bot: 'dennis', side: 'b', fen: NO_KNIGHT },
    ],
    win: [['dennis', 'Well done. I will sit down now.'], ['dennis', 'The Admiral is through there. Watch out: some games start before you arrive.']],
    lose: [['dennis', 'Oh no, I won. I am so sorry. Please try again.']],
  },
  {
    id: 'headstart', act: 2, title: 'A Head Start', who: 'admiral', goal: 'rooks',
    intro: [
      ['admiral', 'Ah. The planet’s champion. How sweet.'],
      ['admiral', 'I grew bored of waiting, so I started without you. I made a few moves for both of us.'],
    ],
    choices: [
      { say: 'That is cheating!', reply: 'Fine. Have your knight back. You are only a pawn short. I suppose I shall have to try.', bot: 'admiralsharp', side: 'w', fen: BEGUN },
      { say: 'I will beat you anyway.', reply: 'Oh, delightful. Then I shall hardly look at the board. You are a knight short, by the way.', bot: 'admiralsmug', side: 'w', fen: BEGUN_SHORT },
    ],
    win: [['admiral', 'That one did not count. I was not sitting properly.'], ['priya', 'It counted. Now the real one.']],
    lose: [['admiral', 'As expected. Run along.']],
  },
  {
    id: 'admiral', act: 2, title: 'The Admiral', who: 'admiral', goal: 'quick',
    intro: [
      ['admiral', 'Very well. A real game, from the start.'],
      ['admiral', 'I have practised for four hundred years. Do you know why I told everyone that chess settles things?'],
      ['admiral', 'Because I never lose.'],
    ],
    choices: [
      { say: 'Four hundred years and you still had to cheat?', reply: 'HOW DARE you. I shall go first and crush you at once!', bot: 'desperate', side: 'b' },
      { say: 'It is an honour to play you.', reply: 'Yes. It is. You may have White. You will need it.', bot: 'pickering', side: 'w' },
    ],
    // The calm Admiral loses that calm when you take a piece, or when the game goes on too long.
    switches: { from: 'pickering', to: 'desperate', afterPlies: 40, line: 'Now see here. No more being nice!' },
    win: [
      ['admiral', '...You beat me.'],
      ['priya', 'So chess settles it, right? Off you go home.'],
      ['admiral', 'Obviously chess settles nothing. I made that up.'],
      ['priya', 'Too late. Everyone saw. Look, they are leaving you a present.'],
    ],
    lose: [['admiral', 'Four hundred years and counting. Again, if you must.']],
  },
];

// Only for somebody with every star.
export const SECRET = {
  id: 'mum', title: 'A Word From Mum', who: 'mum',
  intro: [
    ['mum', 'Are you the one who upset my child?'],
    ['mum', 'Oh, I am not cross with you, dear. I am cross that the Admiral lost. Sit down.'],
  ],
  choices: [{ say: 'Sit down.', reply: 'Good. White for you. Manners.', bot: 'mum', side: 'w' }],
  win: [['mum', 'Lovely game, dear. PICKERING! Come and watch how it is done.']],
  lose: [['mum', 'Good try. Still better than SOMEONE I could mention.']],
};
