// The stories: what is said, and how each chapter is set up. A chapter is a game against somebody (its `choices` say
// which bot, which colour and from what position), a few `puzzles`, or just the story itself. Ids are saved as
// progress, so they stay as they are.

import * as PIRATES from './story-pirates.js?v=124';
import * as VIKINGS from './story-vikings.js?v=124';

export const HINTS = 3; // for a whole story, from whoever is helping you through it

export const NAMES = { priya: 'Priya', clive: 'Clive', gary: 'Gary', marjorie: 'Marjorie', dennis: 'Big Dennis', bev: 'Bev', admiral: 'Admiral Pickering', mum: "The Admiral's Mum", ...PIRATES.NAMES, ...VIKINGS.NAMES };

// The colour each name is written in.
export const COLOURS = { priya: '#8fb4ff', clive: '#6fd3b4', gary: '#f5b56a', marjorie: '#c3a5ff', dennis: '#84c5f5', bev: '#a9d977', admiral: '#ff96a2', mum: '#f2a6d6', ...PIRATES.COLOURS, ...VIKINGS.COLOURS };

// Things said in the middle of a game, each once a game, when the moment first comes: you take a piece (`took`) or
// lose one (`lost`), give check, castle, take their queen (`queen`), lose yours (`oops`), take a move back (`undo`),
// sit thinking (`slow`), or the game runs long. Who says it, then the ways of putting it.
export const BEATS = {
  ...PIRATES.BEATS, ...VIKINGS.BEATS,
  clive: {
    took: ['clive', 'Did you get a receipt for that?', "Hey! I hadn't finished with him."],
    check: ['priya', "That's check! Look at his face.", "He's in check. He doesn't have a form for this."],
    castle: ['clive', 'Ooh, castling. Very tidy.', 'Moved house, have we? Fill this in.'],
    oops: ['priya', "Your queen! Okay. Don't panic.", "...That was your queen. It's fine. It's fine!"],
    undo: ['clive', "You can't un-arrive somewhere.", "I saw that. It's going in the file."],
    slow: ['clive', "Any time today. There's a queue.", 'Is this your first time through customs?'],
    long: ['clive', 'My shift ended ten minutes ago.'],
  },
  gary: {
    took: ['gary', "Oi, that's my good one.", 'Steady! I was leaning on that.'],
    lost: ['gary', "That's going on the fare.", 'Yoink.'],
    check: ['gary', "Whoa, I'm trying to drive here.", "Check? We're in a no-check zone."],
    queen: ['priya', "You got his queen! He's swerving."],
    oops: ['priya', 'Your queen. Okay. We can walk home. From space.'],
    undo: ['gary', "No reversing. This isn't that kind of shuttle.", "You can't U-turn up here."],
    slow: ['gary', 'Tick tock. Meter.', 'Any thoughts? At all?'],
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
  bev: {
    took: ['bev', "Careful, you'll spill it.", 'Had that one saved.'],
    lost: ['bev', 'Waste not.', "That's in the pot now."],
    check: ['bev', "Not while I'm stirring.", 'Oh, you cheeky thing.'],
    castle: ['bev', 'Hiding behind the fridge, are we?'],
    undo: ['bev', "You can't un-eat it, love.", 'Put it back, then. Go on.'],
    slow: ['bev', "It's going cold.", 'Eat something. You think better.'],
    long: ['priya', "She's started on tomorrow's soup."],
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

export const GOAL_TEXT = {
  castle: 'Castle your king', knights: 'Keep both your knights', mate: 'Win by checkmate',
  rooks: 'Keep both your rooks', quick: 'Win within 40 moves', spare: 'Win with a minute to spare', promote: 'Make a new queen',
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
const GARY_LINES = {
  start: "Meter's running.",
  capture: "I'll have that {piece}. Call it a tip.",
  lost: 'My {piece}! Mind the upholstery.',
  check: 'Belt up, {king}.',
  win: 'Back down you go.',
  lose: 'Fine. Free ride. Tell nobody.',
};
const BEV_LINES = {
  start: 'Elbows off the table.',
  capture: "I'll clear that {piece} away.",
  lost: "Oi. I'd only just washed that {piece}.",
  check: 'Eat up, {king}.',
  win: 'Soup?',
  lose: 'Well. You earned pudding.',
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
  ...PIRATES.OPPONENTS, ...VIKINGS.OPPONENTS,
  clive: alien('clive', 'Clive', 400, { depth: 1, skill: skill(0.37, 0.355, 185, 0.43, 0.35), style: 'castle' }, CLIVE_WORDS, CLIVE_LINES),
  clivecross: alien('clive', 'Clive', 550, { depth: 2, skill: skill(0.32, 0.34, 160, 0.38, 0.45), style: 'castle' }, CLIVE_WORDS, CLIVE_LINES),
  marjorie: alien('marjorie', 'Marjorie', 800, { depth: 2, skill: skill(0.16, 0.29, 85, 0.19, 0.74), style: 'push' }, MARJORIE_WORDS, MARJORIE_LINES),
  marjoriewild: alien('marjorie', 'Marjorie', 600, { depth: 2, skill: skill(0.28, 0.33, 142, 0.34, 0.52), style: 'push' }, MARJORIE_WORDS, MARJORIE_LINES),
  dennis: alien('dennis', 'Big Dennis', 1100, { depth: 2, skill: skill(0.095, 0.24, 55, 0.11, 0.9), style: 'trade' }, PROPER, DENNIS_LINES),
  gary: alien('gary', 'Gary', 700, { depth: 2, skill: skill(0.21, 0.31, 105, 0.24, 0.66), style: 'push' }, PROPER, GARY_LINES),
  garyrush: alien('gary', 'Gary', 900, { depth: 2, skill: skill(0.13, 0.27, 70, 0.15, 0.82), style: 'attack' }, PROPER, GARY_LINES),
  denniseasy: alien('dennis', 'Big Dennis', 900, { depth: 2, skill: skill(0.13, 0.27, 70, 0.15, 0.82), style: 'trade' }, PROPER, DENNIS_LINES),
  dennisfine: alien('dennis', 'Big Dennis', 1200, { depth: 2, skill: skill(0.075, 0.22, 46, 0.08, 0.93), style: 'trade' }, PROPER, DENNIS_LINES),
  bevbusy: alien('bev', 'Bev', 850, { depth: 2, skill: skill(0.15, 0.28, 80, 0.17, 0.78) }, PROPER, BEV_LINES),
  bev: alien('bev', 'Bev', 1000, { depth: 2, skill: skill(0.11, 0.25, 62, 0.13, 0.87) }, PROPER, BEV_LINES),
  bevsharp: alien('bev', 'Bev', 1150, { depth: 2, skill: skill(0.085, 0.23, 50, 0.095, 0.92) }, PROPER, BEV_LINES),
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
const NO_QUEENS = 'rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w KQkq - 0 1';
const BEGUN = 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPP2PPP/RNBQK2R w KQkq - 0 4';
const BEGUN_SHORT = 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/R1BQK2R w KQkq - 4 4';

// A line is who says it and what they say; with nobody saying it, it is the story being told. A third part is a
// `note`: the line is only there if an earlier answer of yours left that note. `{ choose }` stops to ask you, and what
// follows depends on what you say (an answer with `needs` is only offered if you have that note). In a game chapter,
// `ask` is a question put to you partway through, and your answer can change how they play. `again` is what you get
// instead of the whole opening when you come back, and `how` is what is said about the way you won.
export const CHAPTERS = [
  {
    id: 'clive', act: 0, title: 'Passports, Please', who: 'clive', goal: 'castle',
    where: 'The field behind the library. Twenty to ten.',
    recap: 'Clive stamped your hand and let you past the barrier.',
    intro: [
      ['', 'The thing in the field is the size of a bus shelter, if a bus shelter hummed.'],
      ['', 'Priya’s already there with her radio, in a coat over her pyjamas.'],
      ['priya', "Okay, you're here. Listen. This came through last night."],
      ['priya', '“Send your best player.” That’s it. That’s the whole message.'],
      { choose: [
        { say: 'Why me?', then: [['priya', 'You beat me twice on Sunday. You’re all I’ve got.']] },
        { say: 'Best player at what?', then: [['priya', 'What do you think? Look what’s painted on the side.'], ['', 'A chess knight. Very large, slightly crooked.']] },
      ] },
      ['priya', 'They think Earth settles everything with chess. I didn’t have the heart to tell them.'],
      ['', 'At the foot of the ramp there’s a booth, a striped barrier and a very small window.'],
      ['', 'The one behind the window has a badge that says CLIVE. He’s polished it.'],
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
    ask: { at: 8, who: 'clive', words: 'Anything to declare, while you’re sitting there?', answers: [
      { say: 'Only a biscuit.', reply: '...Is it for me? Oh. Go on, then.', bot: 'clive' },
      { say: 'Just a checkmate.', reply: 'That goes on the form. In red.', bot: 'clivecross' },
    ] },
    how: { quick: "Already? I'd only just found my pen.", noqueen: 'Without your missus? Show off.', long: 'That took all day. My feet hurt.' },
    win: [['clive', 'Fine.'], ['', 'He stamps the back of your hand. It says APPROVED, upside down.'], ['clive', 'In you go.'], ['priya', "One down! Hang on, the radio's going again."]],
    lose: [['clive', 'Nope. Back of the queue.']],
  },
  {
    id: 'message', act: 0, title: 'The Message', who: 'priya',
    where: 'The same field, sitting on an upturned crate.',
    recap: 'The message said the Admiral hasn’t lost in four hundred years.',
    intro: [
      ['', 'The radio spits out clicks and squares. Priya writes them on the back of a receipt.'],
      ['priya', "It's in code. Chess code, obviously."],
      ['priya', "Find the mates and I'll read you what comes out."],
    ],
    puzzles: ['p45', 'p47', 'p40'],
    words: ['“...the Admiral...”', '“...has not lost...”', '“...in four hundred years.”'],
    win: [['priya', 'Four hundred YEARS?'], ['', 'For a while neither of you says anything. The ramp hums.'], ['priya', "Okay. Don't think about it. We're going up."]],
  },
  {
    id: 'gary', act: 0, title: 'The Fare', who: 'gary', goal: 'spare', tc: '5|0',
    where: 'The shuttle up. It smells of crisps.',
    recap: 'Gary flew you up to the mothership for free.',
    intro: [
      ['', 'The shuttle has seven seats, two working lights and a driver eating crisps.'],
      ['gary', 'Mothership, yeah? That’s a fare.'],
      ['priya', 'We don’t have any... what do you even use?'],
      ['gary', 'Games. Win and it’s free. Lose and I drop you back.'],
      { choose: [
        { say: 'Seems fair.', then: [['gary', 'It’s not. Traffic’s shocking.']] },
        { say: 'Do you know the Admiral?', then: [['gary', 'Drove him once.'], ['gary', 'Didn’t tip. Lost at snap and blamed the seat.']] },
      ] },
      ['', 'He flips the crisp tray over. There’s a board on the other side, and a clock.'],
      ['gary', 'Five minutes each. Meter’s running.'],
    ],
    again: ['gary', 'Back again? Meter’s running.'],
    choices: [
      { say: 'Deal.', reply: 'Lovely. You’re White. Customer’s always White.', bot: 'gary', side: 'w' },
      { say: 'Can’t we pay you later?', reply: 'Nobody pays later. For that, I’m White.', bot: 'garyrush', side: 'b', note: 'haggled' },
    ],
    ask: { at: 10, who: 'gary', words: 'Want the radio on?', answers: [
      { say: 'Go on, then.', reply: 'Long song, this one. Have an extra thirty seconds.', time: 30000 },
      { say: 'Just drive.', reply: 'Right. Foot down.', bot: 'garyrush' },
    ] },
    how: { quick: 'Blimey. We’re not even off the ground.', noqueen: 'No queen? On my shuttle?', long: 'We’ve been round the moon twice.' },
    win: [['gary', 'Go on, that one’s free.'], ['', 'The Earth drops away. For once, Priya doesn’t say a word.'], ['gary', 'Tell Marjorie she owes me a fiver.']],
    lose: [['gary', 'Back down we go. Mind the step.']],
  },
  {
    id: 'marjorie', act: 1, title: 'The Experiment', who: 'marjorie', goal: 'knights',
    where: 'A laboratory. Everything is labelled, including the chair.',
    recap: 'You beat Marjorie’s experiment, and she locked you up anyway.',
    intro: [
      ['', 'The doors open on shelves of jars. In each jar, one white pawn and a very neat label.'],
      ['marjorie', 'Ooh, a big one! Hang on, pen.'],
      ['marjorie', 'Gary says you haggled. I’ve written “careful with money”.', 'haggled'],
      ['marjorie', "Clive says you wouldn't show him anything. Very territorial. Noted.", 'rude'],
      ['marjorie', "I've been studying your little round ones. I borrowed some spares."],
      ['priya', "They're pawns, Marjorie."],
      ['marjorie', 'Is that what they call themselves?'],
    ],
    again: ['marjorie', "Round two! I've sharpened my pencil."],
    choices: [
      { say: "Careful, they're people.", reply: 'PEOPLE? Oh no. Right. Just ten, and gently.', bot: 'marjorie', side: 'w', fen: TEN },
      { say: "They're plastic. Go nuts.", reply: "Brilliant. All twelve. I'm going to try SO many things.", bot: 'marjoriewild', side: 'w', fen: TWELVE, note: 'plastic' },
    ],
    ask: { at: 8, who: 'marjorie', words: 'Can I keep one of yours? After. As a souvenir.', answers: [
      { say: 'If you’re gentle.', reply: 'So gentle. I’ll get it a little bed.', bot: 'marjoriewild' },
      { say: 'Absolutely not.', reply: 'Then I’ll have to try properly.', bot: 'marjorie' },
    ] },
    how: { quick: "Wait, I haven't written anything yet.", noqueen: 'And without your tall one! Is that normal?', long: "I've run out of paper." },
    win: [
      ['marjorie', '“Big one beats all my little ones.” They’ll laugh me off the ship.'],
      ['marjorie', "Also, um. Winners go in the display cell. It's policy. Sorry!"],
      ['', 'She doesn’t look sorry. She looks like she’s already drawing the diagram.'],
    ],
    lose: [['marjorie', 'Great. Same again? I need a second result.']],
  },
  {
    id: 'cell', act: 1, title: 'The Locked Cell', who: 'priya',
    where: 'The display cell. There’s a card with your name spelt wrong.',
    recap: 'Priya talked you out of the display cell.',
    intro: [
      ['', 'The bars hum. There’s a bench, a window the size of a plate and a sign: DO NOT TAP GLASS.'],
      ['', 'Then your pocket crackles. You forgot she gave you the spare radio.'],
      ['priya', 'Kssh. Did she seriously lock you in?'],
      ['priya', "Okay, I've got the plans. The door's a chess lock. Two of them, mate in two each."],
    ],
    puzzles: ['p169', 'p171'],
    words: ['Clunk. One to go.', "It's open!"],
    win: [['', 'The door slides up with a noise like a tired lift.'], ['priya', 'Go go go.'], ['priya', 'Wait. Stop. There is something enormous out there.']],
  },
  {
    id: 'dennis', act: 1, title: 'Big Dennis', who: 'dennis', goal: 'mate', queenWins: true,
    where: 'The long corridor. At the far end, a red door.',
    recap: 'Big Dennis sat down and let you by.',
    intro: [
      ['', 'The enormous thing is sitting on a stool that has given up. He stands. It takes a while.'],
      ['dennis', 'Oh! Um. Hi.'],
      ['dennis', "I'm meant to stop you. I'm really sorry."],
      ['dennis', "Marjorie's still going on about plastic. I didn't follow it.", 'plastic'],
      ['priya', 'Could you just... not stop us?'],
      ['dennis', "I promised. But if you get my queen and keep yours, I'll sit down. That's fair, right?"],
      { choose: [
        { say: 'What’s behind the door?', then: [['dennis', 'Lunch. Then the Admiral. Mostly the Admiral.']] },
        { say: 'How long have you been here?', note: 'biscuit', then: [
          ['dennis', 'Since the Tuesday before last. I think they forgot.'],
          ['', 'Without a word, Priya hands him a biscuit. He holds it like it’s made of glass.'],
        ] },
      ] },
    ],
    again: ['dennis', 'You came back! Sorry in advance. Again.'],
    choices: [
      { say: 'Fair. Play properly.', reply: 'Okay. You go first, then.', bot: 'dennis', side: 'w' },
      { say: 'Go easy on me?', reply: "I'll leave a horse out. I'd better go first though, or it's weird.", bot: 'dennis', side: 'b', fen: NO_KNIGHT, note: 'easy' },
    ],
    ask: { at: 10, who: 'dennis', words: 'Can I ask? Am I doing all right?', answers: [
      { say: 'You’re doing great.', reply: 'Really? Right. I’ll try even harder, then.', bot: 'dennisfine' },
      { say: 'Bit shaky, honestly.', reply: 'Yeah. Thought so. I’ve gone all wobbly now.', bot: 'denniseasy' },
    ] },
    how: { quick: 'Oh! That was fast.', noqueen: "And you didn't even have your queen. Wow.", long: 'That was a really nice long one.' },
    win: [['dennis', "I'm going to sit down now."], ['', 'He does. The floor complains.'], ['dennis', 'Canteen’s through there. Don’t let Bev give you seconds.']],
    lose: [['dennis', 'Oh no. I won. Sorry!']],
  },
  {
    id: 'bev', act: 1, title: 'Lunch', who: 'bev', goal: 'promote',
    where: 'The ship’s canteen, somewhere between lunch and also lunch.',
    recap: 'Bev let you through her kitchen, with something wrapped in foil.',
    intro: [
      ['', 'You smell it before you see it. A cook is standing in front of the only way out.'],
      ['bev', 'Nobody walks through my kitchen hungry.'],
      ['priya', 'We’re really not hungry.'],
      ['bev', 'Then nobody walks through my kitchen.'],
      ['bev', 'Dennis says you gave him a biscuit. Before lunch. I heard.', 'biscuit'],
      ['bev', 'One game. The queens are in the wash, so we’ll manage without.'],
    ],
    again: ['bev', 'Sit. Same table.'],
    choices: [
      { say: 'No queens? Fine.', reply: 'Good. Wipe your hands first.', bot: 'bev', side: 'w', fen: NO_QUEENS },
      { say: 'Will this take long?', reply: 'Long as it takes to go cold. I’ll start.', bot: 'bev', side: 'b', fen: NO_QUEENS },
    ],
    ask: { at: 8, who: 'bev', words: 'Soup or pudding? I’m doing both. I need to know.', answers: [
      { say: 'Soup.', reply: 'Sensible. Brain food. I’ve had some already.', bot: 'bevsharp' },
      { say: 'Pudding.', reply: 'Ooh. Now I’ve got to keep an eye on the oven.', bot: 'bevbusy' },
    ] },
    how: { quick: 'Soup’s not even hot yet.', noqueen: 'Made a queen and lost her? Butterfingers.', long: 'It’s stone cold. Look at it.' },
    win: [['bev', 'All right. Through you go.'], ['', 'She wraps something in foil and puts it in your coat pocket without asking.'], ['bev', 'For after. You’ll want it. He goes on a bit.']],
    lose: [['bev', 'Sit down. Have some soup. Try again.']],
  },
  {
    id: 'night', act: 2, title: 'The Night Before', who: 'priya',
    where: 'A spare bunk, late. The Admiral sees people in the morning.',
    recap: 'You spent a night on the mothership, waiting.',
    intro: [
      ['', 'A note on the red door says BACK AT NINE. NO CHEATING. The last two words are crossed out.'],
      ['', 'Dennis finds you two bunks and a lamp. Out of the window, the Earth is very small.'],
      ['priya', 'You all right?'],
      ['priya', 'I keep thinking, what if I’ve got this wrong and it isn’t just chess.'],
      { choose: [
        { say: 'It’ll be fine.', then: [['priya', 'You don’t know that.'], ['priya', '...Say it again, though.']] },
        { say: 'I’m scared too.', then: [['priya', 'Good. I mean, not good. You know.'], ['', 'She bumps your shoulder and leaves hers there.']] },
      ] },
      ['', 'She falls asleep with the radio on her chest. You’ve got a few hours left.'],
      { choose: [
        { say: 'Read the Admiral’s old games.', note: 'studied', then: [
          ['', 'Four hundred years of them, in one drawer. In every single one, somebody lets him win.'],
          ['', 'You copy the good bits onto your arm. That’s one more hint.'],
        ] },
        { say: 'Go and find Dennis.', note: 'friend', then: [
          ['', 'He’s awake, doing a jigsaw of the Earth with no edge pieces.'],
          ['dennis', 'He moves your bits about before you get there.'],
          ['dennis', 'I could move them back. If you want. Don’t tell him.'],
        ] },
        { say: 'Get some sleep.', note: 'slept', then: [['', 'You sleep. You dream about soup.']] },
      ] },
    ],
    win: [['', 'At nine exactly, the red door opens.']],
  },
  {
    id: 'headstart', act: 2, title: 'A Head Start', who: 'admiral', goal: 'rooks',
    where: 'The bridge. There’s a throne, up on a box so it’s higher.',
    recap: 'You beat the Admiral’s head start. He said it didn’t count.',
    intro: [
      ['', 'The Admiral is smaller than you expected. The hat is not.'],
      ['admiral', "So you're the champion."],
      ['admiral', 'Clive tells me you were rude to him. Good. He needs it.', 'rude'],
      ['admiral', 'I got bored waiting, so I started without you.'],
      ['admiral', 'I did your moves too. You played very badly.'],
      ['', 'Somebody has been very busy on that board.'],
    ],
    again: ['admiral', "Back? I've started without you. Again."],
    choices: [
      { say: "That's cheating!", reply: "Ugh. Fine, have your horse back. You're still a pawn down.", bot: 'admiralsharp', side: 'w', fen: BEGUN },
      { say: "Doesn't matter.", reply: "Doesn't it? Then you won't miss that knight.", bot: 'admiralsmug', side: 'w', fen: BEGUN_SHORT },
      { say: 'Nod at Dennis.', reply: 'WHO put those back? Fine. FINE. From the start, then.', bot: 'admiralsharp', side: 'w', needs: 'friend' },
    ],
    ask: { at: 8, who: 'admiral', words: 'Want to give up now? Save us both the bother.', answers: [
      { say: 'After you.', reply: 'Cheek.', bot: 'admiralsharp' },
      { say: 'Are you nervous?', reply: 'ME? I’m not even looking. Look. Not looking.', bot: 'admiralsmug' },
    ] },
    how: { quick: "Wait. We'd barely started. I'd barely started!", noqueen: "You don't even have a queen. How.", long: "You're very annoying. Has anyone said?" },
    win: [['admiral', "That didn't count. I wasn't sitting properly."], ['priya', 'It counted.'], ['', 'The Admiral climbs down off the box and takes the hat off.']],
    lose: [['admiral', 'Shoo.']],
  },
  {
    id: 'admiral', act: 2, title: 'The Admiral', who: 'admiral', goal: 'quick',
    where: 'Same bridge. Same board. The hat’s on the table.',
    recap: 'You beat the Admiral, and the crew took that as settled.',
    intro: [
      ['admiral', 'Fine. Proper game. From the start.'],
      ['admiral', 'You look rested. I hate that.', 'slept'],
      ['admiral', 'I heard you asked my guard to go easy on you. Adorable.', 'easy'],
      ['', 'The whole crew has squeezed in at the back. Clive has brought a folding chair.'],
      ['admiral', 'Why do you think I told everyone chess decides things?'],
      ['priya', '...You made that up?'],
      ['admiral', "I've been practising for four hundred years."],
    ],
    again: ['admiral', 'Four hundred years and one afternoon. Sit.'],
    choices: [
      { say: 'And you still cheat?', reply: "HOW DARE... Sit down. I'm going first.", bot: 'desperate', side: 'b' },
      { say: "It's an honour.", reply: "It is, isn't it. Have White. You'll need it.", bot: 'pickering', side: 'w' },
    ],
    ask: { at: 12, who: 'admiral', words: 'Why do you care so much? It’s one small planet.', answers: [
      { say: 'It’s my planet.', reply: 'Hm. Fair.' },
      { say: 'Why do YOU care?', reply: '...Nobody’s asked me that. Move.', note: 'asked' },
    ] },
    // The calm Admiral loses that calm when you take a piece, or when the game goes on too long.
    switches: { from: 'pickering', to: 'desperate', afterPlies: 40, line: "Right. That's IT.", shout: 'The Admiral has had enough!' },
    how: { quick: "That was... no. That was a practice one. No?", noqueen: 'Without a queen. You beat me without a QUEEN.', long: "My legs have gone to sleep and I've LOST." },
    win: [
      ['admiral', '...'],
      ['', 'Nobody breathes. At the back, Dennis starts to clap, and stops.'],
      ['priya', 'So chess decides it, yeah? Off you go, then.'],
      ['admiral', "Chess doesn't decide anything! I made it up!"],
      ['priya', 'Too late. Everyone saw. Look, they’re packing.'],
      ['', 'By the time the Admiral turns round, Marjorie is taking down her jars.'],
    ],
    lose: [['admiral', 'Four hundred and one.']],
  },
  {
    id: 'home', act: 2, title: 'Home', who: 'admiral',
    where: 'The field behind the library, just after six.',
    recap: 'The aliens went home and left you the board.',
    intro: [
      ['', 'Gary lands badly on purpose. The grass is wet and the library clock says six.'],
      ['clive', 'Passport.'],
      ['priya', 'Clive.'],
      ['clive', 'Joking. Mostly.'],
      ['', 'The Admiral comes down the ramp last, with something flat wrapped in a tablecloth.'],
      ['admiral', 'It’s the board. You may as well. I never liked it.'],
      ['admiral', 'Well. Say something.'],
      { choose: [
        { say: 'Come back and visit.', then: [['admiral', 'To lose again? ...Which day?']] },
        { say: 'Don’t do that again.', then: [['admiral', 'Invade, or cheat?'], ['priya', 'Both.'], ['admiral', 'You ask a lot.']] },
        { say: 'You could just play for fun.', needs: 'asked', then: [
          ['', 'The Admiral looks at you for a long time.'],
          ['admiral', 'I wouldn’t know what to do if I lost.'],
          ['priya', 'You just did it. You’re fine.'],
          ['admiral', '...Sunday, then.'],
        ] },
      ] },
      ['', 'The ramp folds up. The field is just a field again, apart from the burnt bit.'],
      ['priya', 'Nobody is going to believe a word of this.'],
      ['', 'The radio clicks once in her pocket. She pretends not to hear it.'],
    ],
    win: [['', 'The end. Mostly.']],
  },
];

// Only for somebody with every star.
export const SECRET = {
  id: 'mum', title: 'A Word From Mum', who: 'mum',
  where: 'The field again. Something pink is parked on it.',
  recap: 'Then the Admiral’s mum came round.',
  intro: [
    ['', 'So the radio wasn’t joking.'],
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

// Every story, in the order they are listed. `reward` names the chapter that earns it. `bonus` is a note that is
// worth one more hint. A new story needs chapter ids of its own, and its own `hintKey`.
export const STORIES = [
  {
    id: 'misunderstanding', title: 'Otherworldly',
    blurb: 'Aliens have landed. They think we settle everything with chess. Guess who’s playing.',
    acts: ['Act 1 · The Landing', 'Act 2 · The Mothership', 'Act 3 · The Admiral'],
    chapters: CHAPTERS, secret: SECRET,
    reward: { chapter: 'admiral', board: 'alien', name: 'Alien Board' },
    hintKey: 'story:hint:', bonus: 'studied', helper: 'priya',
    secretCall: 'Every star?! ...Radio’s going again. It says it’s his mum.',
  },
  PIRATES.STORY,
  VIKINGS.STORY,
];
