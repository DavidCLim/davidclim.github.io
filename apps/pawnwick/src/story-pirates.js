// The second story: pirates have taken over the leisure centre. It is laid out like the first (see story-data.js,
// which puts the two together): ids are saved as progress, so they stay as they are.

export const NAMES = {
  kofi: 'Kofi', hollis: 'Mr Hollis', tobias: 'Tobias Crumb', sheila: 'Sheila', bellamy: 'Dr Bellamy', barnaby: 'Barnaby Flint',
  silas: 'Silas Thorne', maud: 'Captain Maud', price: 'Mrs Price',
};

export const COLOURS = {
  kofi: '#ff9d7a', hollis: '#b8c4d8', tobias: '#ffd166', sheila: '#7fe08a', bellamy: '#f3a6c8', barnaby: '#d9b38c', silas: '#9fb6ff', maud: '#ff8f8f', price: '#7fd8e0',
};

export const BEATS = {
  lookout: {
    took: ['tobias', 'I saw that. Very small, but I saw it.', 'Man overboard!'],
    check: ['kofi', "That's check! He's looking the wrong way.", "Check! Tell him, he can't see it."],
    castle: ['tobias', "A castle! At sea! That's not allowed, is it?"],
    oops: ['kofi', "Your queen! Okay. It's fine. I've seen worse. I haven't."],
    undo: ['tobias', 'Did we go backwards? Are we reversing?', "I saw that. I think. What was it?"],
    slow: ['tobias', 'Is it still your go? I can see it from here.', 'My arms are getting tired.'],
    long: ['kofi', "He's been up there an hour. Finish him."],
  },
  parrot: {
    took: ['sheila', 'Oi! Out the pool!', 'No running!'],
    lost: ['sheila', 'Mine.', 'Finders keepers!'],
    check: ['sheila', 'Lifeguard! LIFEGUARD!', 'Blimey O’Reilly!'],
    queen: ['kofi', "You got her queen. She's saying words I didn't teach her."],
    oops: ['sheila', 'Who’s a silly sausage?'],
    undo: ['sheila', 'Have you got a pound for that?', 'No refunds.'],
    slow: ['sheila', 'Closing in ten minutes!', 'Come on, love, some of us have homes.'],
  },
  surgeon: {
    took: ['bellamy', 'That was attached!', 'Careful. I only just bandaged that.'],
    lost: ['bellamy', 'He won’t be needing that leg.', 'Into the recovery position with you.'],
    check: ['bellamy', 'Your patient, not mine. Oh. That is mine.', 'Is that a rash on my king?'],
    queen: ['kofi', "Her queen's gone. She's filling in a form."],
    undo: ['bellamy', 'You can’t take back a plaster.', 'Relapse, is it?'],
    slow: ['bellamy', 'Are you feeling faint?', 'Blink if you can hear me.'],
    long: ['kofi', "She's started taking your pulse. Win, quick."],
  },
  change: {
    took: ['barnaby', 'That cost me a pound!', 'Oi, I’d counted that.'],
    lost: ['barnaby', 'In the sock.', 'Ka-ching.'],
    check: ['barnaby', 'My king! He’s not insured.', 'Steady! He’s worth two doubloons.'],
    queen: ['kofi', "His queen! He's gone all pale."],
    castle: ['barnaby', 'Locking your valuables away? Sensible.'],
    undo: ['barnaby', 'That’ll be a takeback fee.', 'No returns without a receipt.'],
    slow: ['barnaby', 'Time is doubloons.', 'This clock’s eating my change.'],
  },
  waves: {
    took: ['silas', 'I’ve written that down.', 'Unprofessional.'],
    lost: ['silas', 'As planned.', 'Item: one of yours. Tick.'],
    check: ['silas', 'That’s not on the schedule.', 'Check? During MY meeting?'],
    queen: ['kofi', 'His queen! His clipboard’s gone in the water!'],
    undo: ['silas', 'No amendments without a second signature.', 'The minutes will show that.'],
    slow: ['silas', 'Tick tock. Tide’s coming.', 'Shall I just put you down as lost?'],
  },
  mutiny: {
    took: ['silas', 'I’d only just moved that there!', 'That was one of my best moved ones.'],
    lost: ['silas', 'Demoted.', 'Walk the plank. The little one.'],
    check: ['silas', 'You can’t check an acting captain.', 'The hat! Mind the hat!'],
    queen: ['kofi', "Got her! I mean his. I mean the queen!"],
    undo: ['silas', 'So YOU may move things back. I see.', 'Hypocrisy. Noted.'],
    slow: ['silas', 'Mutinies run to a timetable.', 'I’ve a speech at half past.'],
  },
  captain: {
    took: ['maud', 'Good. Don’t stop.', 'Ooh. That went right through me.'],
    lost: ['maud', 'Sorry. Well. Not very.', 'Taken. Don’t look at me like that.'],
    check: ['kofi', "That's check! Is she all right? She's gone green.", 'Check! Barnaby owes someone money.'],
    queen: ['kofi', 'THE QUEEN. Tobias has dropped his telescope.'],
    undo: ['maud', 'No. Sea doesn’t go backwards.', 'Once more. I didn’t see it. I was being sick.'],
    slow: ['maud', 'Don’t sit still. When you sit still I notice the water.', 'Play. Please. Anything.'],
    long: ['maud', 'How long have we been on this pedalo?'],
  },
  price: {
    took: ['price', 'Ooh, you little madam.'],
    lost: ['price', 'Mine now, dear.'],
    check: ['price', 'Check? At my age?'],
    undo: ['price', 'In my class we live with our choices.'],
    slow: ['price', "Don't rush. I've only got one hip."],
  },
};

const PROPER = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
const skill = (blunder, slip, loose, miss, mate) => ({ blunder, slip, loose, miss, mate });
const pirate = (face, elo, how, lines, names = PROPER) => ({ group: 'story', flag: 'pirate', face, name: NAMES[face], elo, blurb: '', book: 0, pause: 600, time: 900, ...how, names, lines });

const TOBIAS_WORDS = ['little sailor', 'seahorse', 'bottle', 'crow’s nest', 'lady', 'captain'];
const TOBIAS_LINES = {
  start: 'I can see you. You’re tiny.',
  capture: 'Got your {piece}! It was further off than it looked.',
  lost: 'My {piece}! Where’s it gone?',
  check: 'Ahoy, {king}!',
  win: 'Land ho! I won ho!',
  lose: 'I wasn’t looking. I was looking the wrong way.',
};
const SHEILA_LINES = {
  start: 'No diving!',
  capture: 'Pretty {piece}.',
  lost: 'Bad {piece}! Bad!',
  check: 'Out the pool, {king}!',
  win: 'Who’s a clever girl?',
  lose: 'That’s me Friday ruined.',
};
const BELLAMY_LINES = {
  start: 'Deep breath.',
  capture: 'I’ll have that {piece} off.',
  lost: 'Nurse! My {piece}!',
  check: 'Hold still, {king}.',
  win: 'Operation successful.',
  lose: 'I’m prescribing myself a lie down.',
};
const BARNABY_LINES = {
  start: 'Coins in. Clock’s on.',
  capture: 'One {piece}. That’s going in the sock.',
  lost: 'That {piece} had a deposit on it!',
  check: 'Pay up, {king}.',
  win: 'No refunds!',
  lose: 'Daylight robbery. I’d know.',
};
const SILAS_LINES = {
  start: 'Item one. I win.',
  capture: 'Confiscating your {piece}.',
  lost: 'That {piece} was in the plan!',
  check: 'Stand to attention, {king}.',
  win: 'Minuted. Approved.',
  lose: 'This wasn’t on the agenda.',
};
const MAUD_LINES = {
  start: 'Right. Before I change colour.',
  capture: 'I’ll take that {piece}.',
  lost: 'My {piece}. Good. Proper game.',
  check: 'Look sharp, {king}.',
  win: 'Still Captain. Still ill.',
  lose: 'Well. There it is.',
};
const WILD_LINES = {
  start: 'Who turned that ON?',
  capture: 'Your {piece}! Overboard!',
  lost: 'Not the {piece}!',
  check: 'Batten down, {king}!',
  win: 'I AM THE SEA. Oh no. Bucket.',
  lose: 'Turn it off. Please turn it off.',
};
const PRICE_LINES = {
  start: 'Sit up. Shoulders back.',
  capture: 'I’ll have that {piece}, dear.',
  lost: 'Cheeky. That was my {piece}.',
  check: 'Look lively, {king}.',
  win: 'Never mind. Again Tuesday.',
  lose: 'Well. I’ve been beaten by worse.',
};

const tobias = (elo, how) => pirate('tobias', elo, how, TOBIAS_LINES, TOBIAS_WORDS);
const sheila = (elo, how) => pirate('sheila', elo, { copies: 8, ...how }, SHEILA_LINES);
const bellamy = (elo, how) => pirate('bellamy', elo, how, BELLAMY_LINES);
const barnaby = (elo, how) => pirate('barnaby', elo, how, BARNABY_LINES);
const silas = (elo, how) => pirate('silas', elo, how, SILAS_LINES);

export const OPPONENTS = {
  tobias: tobias(400, { depth: 1, skill: skill(0.37, 0.355, 185, 0.43, 0.35) }),
  tobiasbig: tobias(550, { depth: 2, skill: skill(0.32, 0.34, 160, 0.38, 0.45) }),
  sheila: sheila(700, { depth: 2, skill: skill(0.21, 0.31, 105, 0.24, 0.66) }),
  sheiladizzy: sheila(600, { depth: 2, skill: skill(0.28, 0.33, 142, 0.34, 0.52) }),
  sheilacross: sheila(850, { depth: 2, skill: skill(0.15, 0.28, 80, 0.17, 0.78), style: 'attack' }),
  bellamy: bellamy(900, { depth: 2, skill: skill(0.13, 0.27, 70, 0.15, 0.82), style: 'trade' }),
  bellamysoft: bellamy(800, { depth: 2, skill: skill(0.16, 0.29, 85, 0.19, 0.74) }),
  bellamysharp: bellamy(1100, { depth: 2, skill: skill(0.095, 0.24, 55, 0.11, 0.9), style: 'trade' }),
  barnaby: barnaby(1000, { depth: 2, skill: skill(0.11, 0.25, 62, 0.13, 0.87), style: 'push' }),
  barnabyfast: barnaby(1100, { depth: 2, skill: skill(0.095, 0.24, 55, 0.11, 0.9), style: 'attack', pause: 250 }),
  silas: silas(1200, { depth: 2, skill: skill(0.075, 0.22, 46, 0.08, 0.93), style: 'defend' }),
  silaseasy: silas(1000, { depth: 2, skill: skill(0.11, 0.25, 62, 0.13, 0.87) }),
  mutineer: silas(1300, { depth: 3, skill: skill(0.058, 0.195, 40, 0.055, 0.96), style: 'attack', time: 2000 }),
  mutineersmug: silas(1100, { depth: 2, skill: skill(0.095, 0.24, 55, 0.11, 0.9), style: 'attack' }),
  maud: pirate('maud', 1500, { depth: 3, skill: skill(0.046, 0.17, 34, 0.04, 1), thorough: true, book: 10, time: 2000 }, MAUD_LINES),
  maudwild: pirate('maud', 1700, { depth: 4, skill: skill(0.045, 0.18, 30, 0.02, 1), style: 'attack', thorough: true, time: 2500 }, WILD_LINES),
  price: pirate('price', 2000, { depth: 4, skill: skill(0.018, 0.12, 18, 0, 1), thorough: true, book: 13, time: 3500 }, PRICE_LINES),
};

// Positions that are not the usual start.
const NO_BISHOP = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RN1QKBNR w KQkq - 0 1';
const MOVED = 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPP2PPP/RNBQK2R w KQkq - 0 4';
const MOVED_SHORT = 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/R1BQK2R w KQkq - 4 4';

export const CHAPTERS = [
  {
    id: 'lookout', act: 0, title: 'No Diving', who: 'tobias', goal: 'castle',
    where: 'The foyer. Monday.',
    recap: 'Tobias let you past the diving board and told you to mind the verruca bath.',
    intro: [
      ['', 'A rowing boat is wedged in the turnstile.'],
      ['', 'Behind the front desk stands Mr Hollis, the manager, holding a mop like he means it.'],
      ['', 'Kofi, the lifeguard, is sixteen and three weeks into the job.'],
      ['hollis', "They've got until Thursday. I've got eighteen pensioners and a foam noodle delivery."],
      ['kofi', 'I blew my whistle. They blew a bigger one.'],
      ['hollis', 'They only listen to chess. Do you do chess?'],
      { choose: [
        { say: 'A bit.', then: [['hollis', "A bit's more than me. In you go."]] },
        { say: 'Why me?', then: [['hollis', "You're the only one here with dry socks."]] },
      ] },
      ['', 'On the high diving board, a very small man is looking through a telescope. The wrong way round.'],
      ['tobias', 'Land ho!'],
      ['kofi', "That's the vending machine."],
      ['tobias', 'VENDING MACHINE HO! And who’s that tiny person?'],
      ['kofi', "Right. I've got three hints in me. Don't use them all on him."],
    ],
    again: ['tobias', 'The tiny one’s back!'],
    choices: [
      { say: 'Ahoy.', reply: 'Oh, they speak Sailor! You go first, shipmate.', bot: 'tobias', side: 'w' },
      { say: 'Turn your telescope round.', reply: "...You're ENORMOUS. I'm going first.", bot: 'tobiasbig', side: 'b', note: 'scope' },
    ],
    ask: { at: 8, who: 'tobias', words: 'Can you see land from down there?', answers: [
      { say: 'Loads of it.', reply: 'Where? WHERE?', bot: 'tobias' },
      { say: 'Just concentrate.', reply: 'Aye. Sorry. Concentrating.', bot: 'tobiasbig' },
    ] },
    how: { quick: 'Already? I was still looking for the board.', noqueen: 'You left your lady at home!', long: 'My arms ache.' },
    win: [['tobias', 'Come aboard. Mind the verruca bath.'], ['kofi', "There's a map. It's in the footbath. Don't ask."]],
    lose: [['tobias', 'Back to shore! Which is that way. Or that way.']],
  },
  {
    id: 'map', act: 0, title: 'The Map', who: 'kofi',
    where: 'The poolside, under the hand dryer.',
    recap: 'The map said the treasure is forty paces from the rock, beneath the blue.',
    intro: [
      ['', 'The crew’s treasure map has been in the footbath. Kofi is drying it, one corner at a time.'],
      ['kofi', "There's writing coming up. But it's in chess."],
      ['kofi', "Of course it's in chess."],
    ],
    puzzles: ['p150', 'p154', 'p264'],
    words: ['“Where gulls once sat...”', '“...forty paces from the rock...”', '“...beneath the blue.”'],
    win: [
      ['kofi', "Forty paces. That's the deep end."],
      ['kofi', "They built this place on a beach, didn't they?"],
      ['kofi', "Don't tell them. Or do. I don't know!"],
    ],
  },
  {
    id: 'parrot', act: 0, title: 'Pretty Bird', who: 'sheila', goal: 'knights',
    where: 'The café. Somebody is on the till.',
    recap: 'Sheila told you the Captain is in the flume, and has been sick.',
    intro: [
      ['', 'Sheila is sitting on the till. She’s the only one who knows where the Captain is.'],
      ['', 'She talks entirely in other people’s sentences.'],
      ['sheila', 'No running!'],
      ['kofi', "That's mine. She got that off me."],
      ['sheila', 'Have you got a pound for the locker?'],
    ],
    again: ['sheila', 'Oh, NOT you again.'],
    choices: [
      { say: "Who's a clever girl?", reply: 'Me. Obviously me. Off you go.', bot: 'sheila', side: 'w' },
      { say: "Where's your captain?", reply: "NOSY. I'll start.", bot: 'sheilacross', side: 'b' },
    ],
    ask: { at: 8, who: 'sheila', words: 'Cracker?', answers: [
      { say: 'Give her one.', reply: 'Mmf. Mm. ...Where was I?', bot: 'sheiladizzy' },
      { say: 'After the game.', reply: 'LIAR.', bot: 'sheilacross' },
    ] },
    how: { quick: 'Blimey O’Reilly!', noqueen: "Where's your mum gone?", long: 'Closing time. Closing time.' },
    win: [['sheila', "Captain's in the flume. Captain's been sick."], ['kofi', "...She didn't get that one off me."]],
    lose: [['sheila', 'Unlucky, sunshine!']],
  },
  {
    id: 'surgeon', act: 1, title: 'Hold Still', who: 'bellamy', goal: 'mate',
    where: 'The first aid room.',
    recap: 'Dr Bellamy gave you ginger biscuits for the Captain, and said not to say who they’re from.',
    intro: [
      ['', 'Dr Bellamy has used every plaster in the building. Two are on a chair.'],
      ['bellamy', 'You look poorly.'],
      ['kofi', "They're fine."],
      ['bellamy', "That's how it starts."],
      ['bellamy', "One of your bishops has a nasty cough. I've put him to bed."],
    ],
    again: ['bellamy', 'Back already? I knew you weren’t well.'],
    choices: [
      { say: "Fine, I'll play without him.", reply: 'Sensible patient. You go first.', bot: 'bellamysoft', side: 'w', fen: NO_BISHOP },
      { say: 'Give him back.', reply: "Against medical advice! Then I'm going first.", bot: 'bellamy', side: 'b' },
      { say: 'Is the Captain ill?', reply: '...Who told you? Sit down. Quietly.', bot: 'bellamy', side: 'w', note: 'pknows' },
    ],
    ask: { at: 10, who: 'bellamy', words: 'Say aah.', answers: [
      { say: 'Aah.', reply: 'Lovely tonsils. Where was I?', bot: 'bellamysoft' },
      { say: 'No.', reply: 'A difficult case.', bot: 'bellamysharp' },
    ] },
    how: { quick: "You're discharged.", noqueen: "And we've lost the lady. Time of death, just now.", long: "I've missed my rounds." },
    win: [['bellamy', 'Take these.'], ['', 'A bag of ginger biscuits.'], ['bellamy', "For her. Don't say they're from me."]],
    lose: [['bellamy', "Lie down. We'll try again when you've had fluids."]],
  },
  {
    id: 'lockers', act: 1, title: 'Locker Thirty-Two', who: 'kofi',
    where: 'The changing rooms. The door has just banged shut.',
    recap: 'You got out of the changing rooms with the key from locker thirty-two.',
    intro: [
      ['', 'The door bangs shut behind you. Someone has tied it with a pirate knot and a swimming band.'],
      ['kofi', 'The lockers are all chess locks now. Don’t ask. The spare key’s in thirty-two.'],
      ['kofi', 'Two mates in two. No pressure, but it smells in there.'],
    ],
    puzzles: ['p208', 'p212'],
    words: ['Clunk.', "That's it! Push!"],
    win: [
      ['', 'Inside thirty-two there’s a key, one flip-flop and a letter.'],
      ['', 'It starts: Dear Mum, I’ve been sick again.'],
      { choose: [
        { say: 'Read it.', note: 'letter', then: [
          ['', 'I’m doing my best at the captaining. I don’t think it’s doing its best at me.'],
          ['', 'You fold it very carefully and don’t look at Kofi.'],
        ] },
        { say: 'Put it back.', then: [['', 'You put it back. It’s not yours.']] },
      ] },
    ],
  },
  {
    id: 'change', act: 1, title: 'Exact Change', who: 'barnaby', goal: 'spare', tc: '5|0',
    where: 'The vending machines.',
    recap: 'Barnaby let you by, and let you take one coin.',
    intro: [
      ['', 'Barnaby has every pound coin in the building in a sock.'],
      ['barnaby', 'Doubloons.'],
      ['kofi', "They're pound coins."],
      ['barnaby', 'Little fat doubloons.'],
      ['barnaby', "Want to get past? It's a game. The clock takes coins."],
    ],
    again: ['barnaby', 'Another five minutes? That’s another coin.'],
    choices: [
      { say: 'Deal.', reply: "Grand. You're White, seeing as you're paying.", bot: 'barnaby', side: 'w' },
      { say: "You can't keep those.", reply: "Finders keepers! I'm White.", bot: 'barnabyfast', side: 'b' },
    ],
    ask: { at: 10, who: 'barnaby', words: 'Fancy a crisp? Only a doubloon.', answers: [
      { say: 'Buy it.', reply: 'Pleasure doing business. Thirty seconds, on the house.', time: 30000 },
      { say: 'No thanks.', reply: 'Tight.', bot: 'barnabyfast' },
    ] },
    how: { quick: 'I only paid for five minutes!', noqueen: 'Sold her, did you? What did you get?', long: "That's three coins of clock." },
    win: [['barnaby', 'Take the sock. No. Take ONE.'], ['', 'From the wave pool comes the sound of someone testing a microphone.']],
    lose: [['barnaby', 'No change given.']],
  },
  {
    id: 'waves', act: 1, title: "Surf's Up", who: 'silas', goal: 'rooks', tc: '5|0',
    // The wave machine: every so many moves (counting both sides'), both clocks lose this much.
    wave: { every: 10, ms: 10000, words: "That's ten seconds off you both." },
    where: 'The wave pool.',
    recap: 'Silas lost, and wrote down that it isn’t over.',
    intro: [
      ['', 'Silas has a tidy beard, a clipboard and plans.'],
      ['silas', "The Captain's resting."],
      ['kofi', 'The Captain’s in the flume going “ohhh”.'],
      ['silas', "RESTING. You'll deal with me."],
      ['', 'He nods. Someone hits a big red button. Somewhere, a motor starts.'],
    ],
    again: ['silas', 'Item one, again. Press the button.'],
    choices: [
      { say: 'Is that the wave machine?', reply: "That is the TIDE. White's yours.", bot: 'silaseasy', side: 'w' },
      { say: 'You want her job.', reply: 'I want it done PROPERLY.', bot: 'silas', side: 'b' },
    ],
    ask: { at: 12, who: 'silas', words: 'You could just back me for Captain.', answers: [
      { say: 'Never.', reply: 'Then drown. In one metre ten.', bot: 'silas' },
      { say: 'Maybe.', reply: 'Excellent!', bot: 'silaseasy' },
    ] },
    how: { quick: "The tide wasn't even in!", noqueen: "Careless. I'd have logged her.", long: 'My trousers are ruined.' },
    win: [['silas', "This isn't over. I've written that down."]],
    lose: [['silas', 'Noted. Initialled. Goodbye.']],
  },
  {
    id: 'lights', act: 2, title: 'Lights Out', who: 'maud',
    where: 'The bottom of the flume, after closing.',
    recap: 'You found the Captain, who knows perfectly well it’s a swimming pool.',
    intro: [
      ['', 'The pool lights are off. A long, green-faced woman in a very good coat lies at the foot of the slide.'],
      ['maud', "If you're the mutiny, do it quietly."],
      ['kofi', "We're not. We're, um. Staff."],
      ['', 'You hand her the biscuits. She eats three without opening her eyes.'],
      ['maud', "Who made these? ...Don't tell me. I know who."],
      ['maud', 'Bellamy says you asked after me. Nobody asks after me.', 'pknows'],
      ['maud', "You want to know something? Don't laugh."],
      ['maud', "I know it's a swimming pool."],
      ['kofi', 'WHAT.'],
      ['maud', "It's got tiles. It's got a sign about bombing. I'm sick, not stupid."],
      ['maud', "It's the first sea I've ever had that holds still."],
      { choose: [
        { say: 'Does your crew know?', then: [['maud', "They think it's a very calm ocean. Let them."]] },
        { say: 'You could just tell them.', then: [['maud', "My mother took this crew round the Horn. Twice. I'm sick on a puddle."]] },
        { say: 'Have you told your mum?', needs: 'letter', note: 'pmum', then: [['', 'She’s quiet for ages.'], ['maud', '...No.']] },
      ] },
      ['', 'She falls asleep on a float. There are a few hours until morning.'],
      { choose: [
        { say: 'Study the map.', note: 'map', then: [['', 'The X is under the deep end drain. You remember a few other things too. That’s one more hint.']] },
        { say: 'Talk to Sheila.', note: 'sheila', then: [['sheila', 'Silas moves things at night.'], ['', 'She says it in Silas’s own voice.']] },
        { say: 'Sleep on a float.', note: 'floated', then: [['', 'You drift. You wake up in the shallow end.']] },
      ] },
    ],
    win: [['', 'Somewhere above you, Silas is trying on the hat.']],
  },
  {
    id: 'mutiny', act: 2, title: 'Mutiny', who: 'silas', goal: 'promote',
    where: 'The diving platform. Wednesday morning.',
    recap: 'You put down the mutiny, and Silas asked if he could keep the clipboard.',
    intro: [
      ['', 'Silas is wearing Maud’s hat. It comes down over his ears.'],
      ['silas', "I've taken the liberty of starting."],
      ['kofi', "You've moved our pieces!"],
      ['silas', "I've OPTIMISED them."],
    ],
    again: ['silas', 'Captain Thorne, second attempt.'],
    choices: [
      { say: 'Put them back.', reply: 'Fine. Have your horse. Keep the rest.', bot: 'mutineer', side: 'w', fen: MOVED },
      { say: 'Keep your head start.', reply: 'Then keep your one horse.', bot: 'mutineersmug', side: 'w', fen: MOVED_SHORT },
      { say: 'Whistle for Sheila.', reply: 'TRAITOR. Put those down. Oh, fine. From the start.', bot: 'mutineer', side: 'w', needs: 'sheila' },
    ],
    ask: { at: 8, who: 'silas', words: "Surrender and you can be second mate's mate.", answers: [
      { say: 'No.', reply: "It's a good job!", bot: 'mutineer' },
      { say: 'Does the hat fit?', reply: 'PERFECTLY. Which one’s my king?', bot: 'mutineersmug' },
    ] },
    how: { quick: "I hadn't finished my speech.", noqueen: "Without a queen? That isn't in the plan.", long: "I've had this hat on for an hour and I've got a headache." },
    win: [['', 'He hands the hat back.'], ['silas', 'Can I still do the clipboard?']],
    lose: [['silas', 'Captain Thorne. Write it down, someone.']],
  },
  {
    id: 'captain', act: 2, title: 'The Captain', who: 'maud', goal: 'quick',
    where: 'A pedalo, in the middle of the pool. Wednesday night.',
    recap: 'You beat Captain Maud, and she said to pack up.',
    intro: [
      ['', 'The whole crew’s on the poolside. Barnaby’s selling seats.'],
      ['maud', 'They want a proper game. Loser leaves the sea.'],
      ['maud', "So I've got to win, haven't I? Where else am I going to go?"],
      ['maud', 'I feel almost human. Bad luck for you.'],
      ['maud', "Tobias says you told him to turn his telescope round. Nobody's dared.", 'scope'],
      ['maud', "You've got float marks all over your face.", 'floated'],
    ],
    again: ['maud', 'Again? Fine. Somebody hold the pedalo.'],
    choices: [
      { say: "I won't go easy.", reply: "Good. I'd know. You go first.", bot: 'maud', side: 'w' },
      { say: 'I could let you win.', reply: "Don't you DARE.", bot: 'maud', side: 'b' },
    ],
    ask: { at: 12, who: 'maud', words: 'Is it wrong? Wanting to stay somewhere flat?', answers: [
      { say: 'Not at all.', reply: 'Hm.', bot: 'maud' },
      { say: "You're a pirate.", reply: 'I KNOW.', bot: 'maudwild' },
    ] },
    // Somebody starts the wave machine when you take something, or when the game goes on too long.
    switches: { from: 'maud', to: 'maudwild', afterPlies: 40, line: 'Who turned that ON?', shout: 'The wave machine is on!' },
    how: { quick: 'That was before the biscuits kicked in.', noqueen: 'No queen. You absolute show-off.', long: "Are we still moving? Tell me we're not moving." },
    win: [['', 'Nobody cheers. Tobias cries into his telescope.'], ['maud', 'Right. Pack up, then.']],
    lose: [['maud', 'I stay! We stay! Somebody tell the pensioners.']],
  },
  {
    id: 'thursday', act: 2, title: "Thursday, Ten O'Clock", who: 'maud',
    where: 'The deep end.',
    recap: 'The treasure was a chessboard, and the Captain gave it to you.',
    intro: [
      ['', 'Mr Hollis pulls the plug for cleaning. The water goes down.'],
      ['', 'Under the drain there’s a lid, and under the lid there’s a box.'],
      ['', 'Inside: no gold. A chessboard wrapped in oilcloth, and a note.'],
      ['', 'For whoever stops being sick. Love, Great-Gran.'],
      ['maud', "That's it? That's the treasure?"],
      ['barnaby', "What's it worth in doubloons?"],
      ['maud', "Here. You won. I can't look at it without feeling the swell."],
      { choose: [
        { say: 'Stay. Mr Hollis needs a night guard.', then: [['hollis', 'Do I? ...Can you do Tuesdays?']] },
        { say: 'Take your crew home.', then: [['maud', "Which home? We're from the sea."], ['', 'A pause.'], ['maud', 'Near the sea.']] },
        { say: 'Ring your mum.', needs: 'pmum', then: [
          ['', 'She borrows Kofi’s phone.'],
          ['maud', "Mum? It's me. I'm in a swimming pool."],
          ['', 'A long pause.'],
          ['maud', "No. I'm not sick at all."],
        ] },
      ] },
      ['', 'The pedalo goes back in the cupboard. Kofi blows his whistle, just because.'],
    ],
    win: [['', 'The end. No diving.']],
  },
];

// Only for somebody with every star.
export const SECRET = {
  id: 'price', title: 'Aqua Aerobics', who: 'price',
  where: 'The edge of an empty pool.',
  recap: 'Then the aqua aerobics class turned up.',
  intro: [
    ['', 'Eighteen people in flowery caps are standing at the edge of an empty pool.'],
    ['price', "Ten o'clock, Mr Hollis. Where's my water?"],
    ['silas', 'Madam, this vessel is under...'],
    ['price', 'Sit down, sweetheart.'],
    ['silas', 'Yes, miss.'],
    ['price', 'Which one of you do I have to beat to get a swim?'],
  ],
  again: ['price', "You again. I've kept my cap on."],
  choices: [{ say: 'Me, I think.', reply: "Lovely. Don't rush, I've got until quarter past.", bot: 'price', side: 'w' }],
  how: { quick: "Well, somebody's had their breakfast.", noqueen: 'Gave her away? My husband was like that.', long: "I've missed the bus now." },
  win: [['price', "Not bad. You'd manage in the Tuesday class."]],
  lose: [['price', 'Thank you, dear. Now fill it up.']],
};

export const STORY = {
  off: true, // switched off for now: not listed on the Story tab. Take this line away to bring it back.
  id: 'allaboard', title: 'All Aboard the Leisure Centre',
  blurb: 'Pirates have taken over the leisure centre. They’re sure it’s the sea. Aqua aerobics is on Thursday.',
  acts: ['Act 1 · The Shallow End', 'Act 2 · The Deep End', 'Act 3 · The Captain'],
  chapters: CHAPTERS, secret: SECRET,
  reward: { chapter: 'captain', board: 'pirate', name: 'Pirate Board' },
  hintKey: 'story:pirate-hint:', bonus: 'map', helper: 'kofi',
  secretCall: "All twenty-one stars?! ...There's an old lady at the door. She's brought a float.",
};
