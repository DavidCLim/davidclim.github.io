// The story, "The Misunderstanding": what is said, and how each chapter is set up. A chapter is a game against
// somebody (its choices say which bot, which colour and from what position) or a few puzzles. Ids are saved as
// progress, so they stay as they are.

export const HINTS = 3; // Priya's, for the whole story

export const NAMES = { priya: 'Priya', clive: 'Clive', marjorie: 'Marjorie', dennis: 'Big Dennis', admiral: 'Admiral Pickering', mum: "The Admiral's Mum" };

export const ACTS = ['Act 1 · The Landing', 'Act 2 · The Mothership', 'Act 3 · The Admiral'];

export const GOAL_TEXT = {
  castle: 'Castle your king', knights: 'Keep both your knights', queen: 'Keep your queen',
  rooks: 'Keep both your rooks', quick: 'Win within 40 moves',
};

// Positions that are not the usual start.
const TWELVE = 'rnbqkbnr/pppppppp/1p1pp1p1/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const TEN = 'rnbqkbnr/pppppppp/1p4p1/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const NO_KNIGHT = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/R1BQKBNR w KQkq - 0 1';
const BEGUN = 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';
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
    id: 'dennis', act: 1, title: 'Big Dennis', who: 'dennis', goal: 'queen', queenWins: true,
    intro: [
      ['dennis', 'Oh! Hello. I am Dennis. I am the guard. I am so sorry about all this.'],
      ['dennis', 'I have to stop you. But if you take my queen I will have to sit down, and that is the end of it.'],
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
      { say: 'That is cheating!', reply: 'Fine. Have your knight back. I suppose I shall have to try.', bot: 'admiralsharp', side: 'w', fen: BEGUN },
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
