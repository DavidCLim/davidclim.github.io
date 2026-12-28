// The third and last story: Vikings have thawed out at the ice rink. It is laid out like the first (see
// story-data.js, which puts them together): ids are saved as progress, so they stay as they are.
// A chapter may have `ice`: pieces that start frozen (see the Game in rules.js).

export const NAMES = {
  dot: 'Dot', keith: 'Keith', pip: 'Pip', sten: 'Sten', gudrun: 'Gudrun', orm: 'Orm', knut: 'Big Knut', frida: 'Frida',
  ulf: 'King Ulf', hild: 'Old Hild',
};

export const COLOURS = {
  dot: '#8fe3c8', keith: '#b8c4d8', pip: '#ffd166', sten: '#ff9d7a', gudrun: '#f3a6c8', orm: '#c3a5ff', knut: '#d9b38c', frida: '#9fb6ff', ulf: '#ff8f8f', hild: '#a9d977',
};

export const BEATS = {
  closed: {
    took: ['sten', 'You bit me! With the little man!', 'Hey! I was watching that one.'],
    check: ['dot', "That's check. He's looking at the vending machine.", 'Check. Somebody tell him.'],
    castle: ['sten', 'Your king moved into a house. Is that allowed here?'],
    oops: ['dot', 'Your queen. Right. I once drove into the barrier. You recover.'],
    undo: ['sten', 'Did that go back? Can the food box do that?', 'I saw that. I see everything. It’s my job.'],
    slow: ['sten', 'Is it still you? The box is humming at me.', 'Hurry. It blinked.'],
    long: ['dot', "He's been humming a while. Finish him off."],
  },
  wally: {
    took: ['gudrun', 'That was fresh!', 'Oi. I was saving him.'],
    lost: ['gudrun', 'In the pot.', 'That’ll make stock.'],
    check: ['gudrun', 'My king! He’s not been fed!', 'Watch it. He bruises.'],
    queen: ['dot', "Her queen's gone. She's sharpening something."],
    undo: ['gudrun', "You can't uncook a thing.", 'Back in the pot, is it?'],
    slow: ['gudrun', 'Water’s boiling.', 'I could roast a walrus in this time.'],
  },
  rhyme: {
    took: ['orm', 'Oh, that’s a whole new verse.', 'Stop it. I’d finished that bit.'],
    lost: ['orm', 'Fell the foe, as foretold. By me. Just now.', 'That one scans beautifully.'],
    check: ['orm', 'Check? Nothing rhymes with check. Neck. Deck. Oh.', 'Not my king, I’ve only just described him.'],
    queen: ['dot', "His queen's gone. He's crossing out."],
    castle: ['orm', '“Behind a wall the coward went.” Lovely.'],
    undo: ['orm', 'You’re EDITING? Mid-saga?', 'Then I have to change the tense.'],
    slow: ['orm', '“And then, for ages, nothing happened.”', 'I’m running out of adjectives.'],
  },
  skates: {
    took: ['knut', 'Good throw!', 'He was my favourite small one.'],
    lost: ['knut', 'PINNED.', 'Over you go!'],
    check: ['knut', 'Get off my king! I’ll get off my king.', 'Ooh. Headlock.'],
    queen: ['dot', "His queen! He's gone very quiet. That's a first."],
    undo: ['knut', 'No getting up once you’re down.', 'You tapped out and came back?'],
    slow: ['knut', 'Wrestle faster.', 'My feet are getting bigger.'],
  },
  melting: {
    took: ['frida', 'That wasn’t on my chart.', 'Fine. Fair.'],
    lost: ['frida', 'Plotted that.', 'You drifted.'],
    check: ['frida', 'I didn’t see that coming. I’m the one who looks.', 'Check. Noted.'],
    queen: ['dot', "Got her queen. She's checking the ceiling for omens."],
    undo: ['frida', 'Turning the ship round, are we?', 'Wind doesn’t do that.'],
    slow: ['frida', 'The tide won’t wait. Is there a tide?', 'The bus goes in two minutes.'],
  },
  hometime: {
    took: ['frida', 'I need that for the oars!', 'You’re making this a long voyage.'],
    lost: ['frida', 'One less to row against.', 'Lashed to the mast.'],
    check: ['frida', 'Not now. I’m packing.', 'He can’t be checked, he’s coming with me.'],
    queen: ['dot', "Her queen's off. The boat's staying a bit."],
    undo: ['frida', 'So you can sail backwards and I can’t?', 'Again? We’ll miss the night.'],
    slow: ['frida', 'I leave at dark. It’s February. That’s soon.'],
  },
  longnap: {
    took: ['ulf', 'Mm. Wake me if it matters.', 'That tickled.'],
    lost: ['ulf', 'Careless. I did that once. With Norway.', 'Mine.'],
    check: ['dot', "That's check! He actually opened both eyes.", 'Check! Pip, look!'],
    queen: ['dot', "HIS QUEEN. Keith's dropped his tea."],
    oops: ['ulf', 'Sit with that a moment.'],
    undo: ['ulf', 'I’d take back the whole century, if we’re doing that.'],
    slow: ['ulf', 'Don’t rush. I’ve had practice waiting.', 'Are you frozen?'],
    long: ['pip', 'My penguin feet are cold. Are you winning?'],
  },
  hild: {
    took: ['hild', 'Did you wash your hands first?'],
    lost: ['hild', 'I’ll look after that for you.'],
    check: ['hild', 'Don’t you point that at my king.'],
    undo: ['hild', 'No. You made your bed.'],
    slow: ['hild', 'I’ve been frozen a thousand years. Take your time.'],
  },
};

const PROPER = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
const skill = (blunder, slip, loose, miss, mate) => ({ blunder, slip, loose, miss, mate });
const viking = (face, elo, how, lines, names = PROPER) => ({ group: 'story', flag: 'viking', face, name: NAMES[face], elo, blurb: '', book: 0, pause: 600, time: 900, ...how, names, lines });

const STEN_WORDS = ['little lad', 'horse', 'pointy one', 'tower', 'lady', 'chief'];
const STEN_LINES = {
  start: 'I’ve got my eye on you. And on the box.',
  capture: 'Spotted your {piece}. Took it.',
  lost: 'My {piece}! I looked away for one second!',
  check: 'Ho, {king}!',
  win: 'Now tell me the secret.',
  lose: 'I should have seen that. That’s the one thing I do.',
};
const GUDRUN_LINES = {
  start: 'Right. Who’s hungry?',
  capture: 'Your {piece}. Plenty of meat on that.',
  lost: 'Not my {piece}! I hadn’t basted it!',
  check: 'Into the pot, {king}.',
  win: 'Supper’s on.',
  lose: 'Burnt it.',
};
const ORM_LINES = {
  start: '“The stranger sat, and soon was sorry.”',
  capture: '“The {piece} fell, and no one minded.”',
  lost: 'My {piece}! That’s going to be a sad verse.',
  check: '“Tremble, {king}.” Too much?',
  win: 'Done. And it practically wrote itself.',
  lose: 'I’ll need a new ending.',
};
const KNUT_LINES = {
  start: 'BIG GAME.',
  capture: 'Got your {piece} in a headlock.',
  lost: 'My {piece}! Who taught you that?',
  check: 'Grab the {king}!',
  win: 'Skates. Now.',
  lose: 'I was sitting wrong.',
};
const FRIDA_LINES = {
  start: 'Let’s get our bearings.',
  capture: 'Your {piece} goes over the side.',
  lost: 'That {piece} was steering!',
  check: 'Heave to, {king}.',
  win: 'On course.',
  lose: 'Lost. That’s a first for me.',
};
const ULF_LINES = {
  start: 'Go on. I’m listening.',
  capture: 'I’ll keep your {piece}.',
  lost: 'My {piece}. Hm.',
  check: 'Your {king} should sit down.',
  win: 'So we stay.',
  lose: 'Well. That’s that, then.',
};
const WARM_LINES = {
  start: 'Warm. I’m AWAKE.',
  capture: 'MINE. The {piece}.',
  lost: 'Who touched my {piece}?',
  check: 'On your knees, {king}!',
  win: 'Nine hundred years of practice.',
  lose: 'It’s too hot in here to lose properly.',
};
const HILD_LINES = {
  start: 'Sit up straight.',
  capture: 'I’ll have that {piece}, poppet.',
  lost: 'Cheeky. That was my {piece}.',
  check: 'Mind yourself, {king}.',
  win: 'Never mind. Have some stew.',
  lose: 'Well. Somebody raised you right.',
};

const sten = (elo, how) => viking('sten', elo, how, STEN_LINES, STEN_WORDS);
const gudrun = (elo, how) => viking('gudrun', elo, how, GUDRUN_LINES);
const orm = (elo, how) => viking('orm', elo, how, ORM_LINES);
const knut = (elo, how) => viking('knut', elo, how, KNUT_LINES);
const frida = (elo, how) => viking('frida', elo, how, FRIDA_LINES);

export const OPPONENTS = {
  sten: sten(400, { depth: 1, skill: skill(0.37, 0.355, 185, 0.43, 0.35) }),
  stenbold: sten(550, { depth: 2, skill: skill(0.32, 0.34, 160, 0.38, 0.45) }),
  gudrun: gudrun(700, { depth: 2, skill: skill(0.21, 0.31, 105, 0.24, 0.66) }),
  gudrunsoft: gudrun(600, { depth: 2, skill: skill(0.28, 0.33, 142, 0.34, 0.52) }),
  gudruncross: gudrun(850, { depth: 2, skill: skill(0.15, 0.28, 80, 0.17, 0.78), style: 'attack' }),
  orm: orm(900, { depth: 2, skill: skill(0.13, 0.27, 70, 0.15, 0.82), style: 'attack' }),
  ormsoft: orm(800, { depth: 2, skill: skill(0.16, 0.29, 85, 0.19, 0.74) }),
  ormsharp: orm(1100, { depth: 2, skill: skill(0.095, 0.24, 55, 0.11, 0.9), style: 'trade' }),
  knut: knut(1000, { depth: 2, skill: skill(0.11, 0.25, 62, 0.13, 0.87), style: 'push' }),
  knutfast: knut(1100, { depth: 2, skill: skill(0.095, 0.24, 55, 0.11, 0.9), style: 'attack', pause: 250 }),
  frida: frida(1200, { depth: 2, skill: skill(0.075, 0.22, 46, 0.08, 0.93), style: 'defend' }),
  fridasoft: frida(1000, { depth: 2, skill: skill(0.11, 0.25, 62, 0.13, 0.87) }),
  fridaboat: frida(1300, { depth: 3, skill: skill(0.058, 0.195, 40, 0.055, 0.96), style: 'attack', time: 2000 }),
  fridacalm: frida(1100, { depth: 2, skill: skill(0.095, 0.24, 55, 0.11, 0.9) }),
  ulf: viking('ulf', 1500, { depth: 3, skill: skill(0.046, 0.17, 34, 0.04, 1), thorough: true, time: 2000 }, ULF_LINES),
  ulfwarm: viking('ulf', 1700, { depth: 4, skill: skill(0.045, 0.18, 30, 0.02, 1), style: 'attack', thorough: true, time: 2500 }, WARM_LINES),
  hild: viking('hild', 2000, { depth: 4, skill: skill(0.018, 0.12, 18, 0, 1), thorough: true, book: 13, time: 3500 }, HILD_LINES),
};

// Which pieces start frozen.
const QUEENS_ICED = [{ sq: 'd1', after: 9 }, { sq: 'd8', after: 9 }];
// Rooks and bishops, one thawing every five moves: bishops first.
const HEAVY_ICED = [1, 8].flatMap((rank) => [['f', 5], ['c', 10], ['h', 15], ['a', 20]].map(([file, after]) => ({ sq: `${file}${rank}`, after })));
const OWN_QUEEN_ICED = [{ sq: 'd1', crossed: true }]; // you are White in that game
const EDGES_ICED = ['a2', 'h2', 'a7', 'h7'].map((sq) => ({ sq, after: 20 }));

export const CHAPTERS = [
  {
    id: 'closed', act: 0, title: 'Closed for Maintenance', who: 'sten', goal: 'castle',
    where: 'The front doors of the ice rink. Monday.',
    recap: 'Sten lost, and learnt about coins.',
    intro: [
      ['', 'There’s a sign on the rink door: CLOSED. FREEZER FAULT. Under it, a wet footprint.'],
      ['dot', "Don't go in yet."],
      ['', 'Dot drives the ice-smoothing machine. She’s holding a flask like she’s had a morning.'],
      { choose: [
        { say: 'Why?', then: [['dot', "There's a man in there shouting at the vending machine."]] },
        { say: "I've got the gala on Saturday.", then: [['dot', "So's he, by the look of it."]] },
      ] },
      ['sten', 'It HAS the food! It shows me the food!'],
      ['dot', 'Been like that since six.'],
      ['sten', 'You. Do you serve the glass beast?'],
      { choose: [
        { say: 'You need coins.', then: [['sten', "Coins. You know its ways. Sit."]] },
        { say: 'Yes. Fear it.', then: [['sten', 'I KNEW it.']] },
      ] },
      ['sten', 'Play me. If I lose, you tell me its secret.'],
      ['dot', "I've got three hints in me. Don't spend them all on him."],
    ],
    again: ['sten', 'You again. The box still won’t talk.'],
    choices: [
      { say: 'You go first, then.', reply: 'A guest who gives the wind away. Good.', bot: 'stenbold', side: 'b' },
      { say: "I'll start.", reply: 'Start. I’ll watch. I’m very good at it.', bot: 'sten', side: 'w' },
    ],
    ask: { at: 8, who: 'sten', words: 'Is the food in there trapped?', answers: [
      { say: 'Very.', reply: 'Then we rescue it. After this.', bot: 'sten' },
      { say: "It's fine.", reply: 'That’s what somebody would say.', bot: 'stenbold' },
    ] },
    how: { quick: 'I blinked. I’m not allowed to blink.', noqueen: 'No lady, and you still got me.', long: 'My legs have gone to sleep.' },
    win: [['sten', 'Coins. Little round ones. And then it just GIVES it to you?'], ['dot', "There's more of them downstairs."]],
    lose: [['sten', 'Now tell me. Tell me the secret.']],
  },
  {
    id: 'boat', act: 0, title: 'Under the Penalty Box', who: 'dot',
    where: 'Below the penalty box, where the floor has given way.',
    recap: 'You found a boat under the ice, with thirty seats.',
    intro: [
      ['', 'Under the penalty box there’s a hole, and in the hole there’s the front half of a longship.'],
      ['dot', "There's a whole boat down here."],
      ['dot', 'Somebody carved puzzles up the side. Solve them and we get the hatch open.'],
    ],
    puzzles: ['p223', 'p224', 'p225'],
    words: ['Crack.', 'Crack. That’s the second one.', 'The hatch comes up.'],
    win: [
      ['', 'Rows of benches, and frost on all of them.'],
      ['dot', "Thirty seats. I've counted six of them upstairs."],
      ['dot', "The rest are still in the ice. Don't lean on anyone."],
    ],
  },
  {
    id: 'wally', act: 0, title: 'Wally', who: 'gudrun', goal: 'knights', ice: QUEENS_ICED,
    where: 'The café kitchen. Something is on the boil.',
    recap: 'Gudrun let Wally go, and asked about hot dogs.',
    intro: [
      ['', 'Wally the walrus, the rink’s mascot, is lying on the counter with an apple in his mouth.'],
      ['gudrun', "Big fellow. Plenty on him. He'll feed us all week."],
      ['pip', "There's nobody in him! He's a costume!"],
      ['gudrun', "Then he won't mind."],
      ['dot', "Look at the board. Both queens are iced over."],
      ['dot', "Can't move, can't bite. You can still take them. They thaw on move ten."],
    ],
    again: ['gudrun', 'Back for the walrus?'],
    choices: [
      { say: 'Put the walrus down.', reply: 'Make me. You first.', bot: 'gudrun', side: 'w' },
      { say: "He's very chewy.", reply: "How would you know? ...I'll go first.", bot: 'gudrunsoft', side: 'b' },
    ],
    ask: { at: 8, who: 'gudrun', words: 'Do you eat the whiskers, here?', answers: [
      { say: 'Never.', reply: 'Waste.', bot: 'gudruncross' },
      { say: 'Only on Fridays.', reply: 'Civilised.', bot: 'gudrunsoft' },
    ] },
    how: { quick: "I haven't even got the water hot.", noqueen: 'Lost your lady and still won. Greedy.', long: 'The stew’s gone to glue.' },
    win: [['gudrun', "Fine. What's this “hot dog”, and is it what I think?"], ['dot', "It isn't. Mostly."]],
    lose: [['gudrun', 'Pip, love, fetch me a bigger pan.'], ['pip', 'NO.']],
  },
  {
    id: 'rhyme', act: 1, title: 'Rhyme Scheme', who: 'orm', goal: 'mate',
    where: 'The skate hire desk.',
    recap: 'Orm lost, and now has to write you winning.',
    intro: [
      ['', 'Orm is sitting in the skate rack with a marker pen, writing on a pizza box.'],
      ['orm', "I'm composing your defeat. Don't mind me."],
      ['pip', "They haven't been beaten yet."],
      ['orm', 'I work ahead. What was your name again?'],
      ['', 'You tell him. He is quiet for a very long time.'],
      ['orm', 'Nothing rhymes with it. Nothing!'],
    ],
    again: ['orm', 'Verse two. Sit.'],
    choices: [
      { say: "Try 'orange'.", reply: "Orange. Yes! What's an orange? You start.", bot: 'ormsoft', side: 'w' },
      { say: 'Use a different word.', reply: 'A DIFFERENT word. I’ll go first, you monster.', bot: 'orm', side: 'b' },
    ],
    ask: { at: 10, who: 'orm', words: 'Want to hear what I’ve got?', answers: [
      { say: 'Go on.', reply: '“The one whose name I cannot say sat down.” Good?', bot: 'ormsoft' },
      { say: 'Not now.', reply: 'Critics.', bot: 'ormsharp' },
    ] },
    how: { quick: 'I’d only done the title.', noqueen: 'No queen! That’s a saga on its own.', long: 'This is going on two pizza boxes.' },
    win: [['orm', 'Now I’ve got to write one where YOU win.'], ['orm', "That's double the work."]],
    lose: [['orm', '“And lo.” That’s it. That’s the whole last verse.']],
  },
  {
    id: 'lostprop', act: 1, title: 'Lost Property', who: 'dot',
    where: 'The cupboard behind the desk.',
    recap: 'You found the king’s comb, and something he had carved.',
    intro: [
      ['', 'King Ulf has lost his comb, and won’t be seen by anyone until it’s found.'],
      ['keith', 'Try the lost property box. Everything ends up there.'],
      ['dot', 'Keith put a chess lock on it. Of course Keith did.'],
    ],
    puzzles: ['p226', 'p228'],
    words: ['The lid shifts.', 'Open.'],
    win: [
      ['dot', 'One glove. A retainer. A comb. A rune stone.'],
      ['keith', "That's not ours."],
      { choose: [
        { say: 'Read it.', note: 'stone', then: [
          ['dot', "It's in the king's own marks. I did a night class."],
          ['dot', '“Nine hundred is long gone. Don’t tell the lads.”'],
        ] },
        { say: 'Leave it.', then: [['', 'You put the stone back under the glove.']] },
      ] },
    ],
  },
  {
    id: 'skates', act: 1, title: 'Skate Hire', who: 'knut', goal: 'spare', tc: '5|0', ice: HEAVY_ICED,
    where: 'Skate hire, size by size.',
    recap: 'Big Knut lost, and took two left skates anyway.',
    intro: [
      ['knut', 'I want the knife shoes.'],
      ['keith', 'We stop at size thirteen.'],
      ['knut', 'THEN I WILL WRESTLE FOR THEM.'],
      ['pip', 'Or play for them?'],
      ['knut', '...Is that like wrestling?'],
      ['pip', 'Sitting down.'],
      ['dot', 'Rooks and bishops are iced this time. One comes loose every five moves.'],
    ],
    again: ['knut', 'Rematch. Same feet.'],
    choices: [
      { say: 'Sit down, then.', reply: 'Sitting. You go.', bot: 'knut', side: 'w' },
      { say: "You'd fall over.", reply: 'I NEVER FALL. Me first.', bot: 'knutfast', side: 'b' },
    ],
    ask: { at: 10, who: 'knut', words: 'Is the ice always this hard?', answers: [
      { say: "That's the point.", reply: 'Terrible. I love it.', bot: 'knut' },
      { say: 'Take a minute.', reply: 'Kind. Have thirty seconds back.', time: 30000 },
    ] },
    how: { quick: 'I hadn’t got my boots off!', noqueen: 'You threw your own queen? Bold.', long: 'My bottom is numb.' },
    win: [['knut', "I'll wear two on one foot."], ['keith', "That's not how — fine."]],
    lose: [['knut', 'GIVE ME THE KNIFE SHOES.']],
  },
  {
    id: 'melting', act: 1, title: 'Melting Point', who: 'frida', goal: 'rooks',
    where: 'The car park, after dark.',
    recap: 'Frida worked out that it isn’t nine hundred.',
    intro: [
      ['', 'Frida is on the roof of Keith’s car, looking at the sky with a ruler.'],
      ['frida', "The North Star's moved."],
      ['dot', "That's the floodlight."],
      ['frida', 'And this? “Number 42 bus, every twelve minutes.” What sea is that?'],
    ],
    again: ['frida', 'Again. I want a better reading.'],
    choices: [
      { say: 'Sit down, Frida.', reply: 'Fine. Show me on the board.', bot: 'frida', side: 'w' },
      { say: "It's a very small sea.", reply: 'Don’t. I’ll go first.', bot: 'frida', side: 'b' },
    ],
    ask: { at: 12, who: 'frida', words: 'What year do you think it is?', answers: [
      { say: 'Guess.', reply: 'I’m a navigator. I don’t guess.', bot: 'frida' },
      { say: 'Not nine hundred.', reply: '...', bot: 'fridasoft' },
    ] },
    how: { quick: 'I hadn’t taken a bearing.', noqueen: 'Sailed home without your queen.', long: 'We’ve been round this bay before.' },
    win: [
      ['frida', "It isn't nine hundred, is it?"],
      ['frida', "He knows. Doesn't he.", 'stone'],
    ],
    lose: [['frida', 'The stars are wrong. I’m not.']],
  },
  {
    id: 'icelights', act: 2, title: 'Lights On the Ice', who: 'ulf',
    where: 'The rink, at night, beside the longship.',
    recap: 'King Ulf told you why he claimed a skating rink.',
    intro: [
      ['', 'One floodlight is on. A very large, very tired man sits on an upturned bucket.'],
      ['ulf', "You've been talking to my navigator."],
      { choose: [
        { say: 'How long have you known?', then: [['ulf', 'Since the hand dryer.']] },
        { say: 'I read your stone.', needs: 'stone', then: [['ulf', '...That was private. It’s carved very small.']] },
      ] },
      ['ulf', "If they find out, there's no home to sail to. So we claim this one."],
      ['ulf', 'It’s cold and it’s flat. We’ve had worse.'],
      { choose: [
        { say: "There's a gala on Saturday.", note: 'gala', then: [['ulf', 'For small ones? Dancing on knives?'], ['ulf', 'Hm. Then they’ll have to fight me for it.']] },
        { say: 'Tell them the truth.', note: 'truth', then: [['ulf', 'You do it. I’ve got a face for bad news and they all know it.']] },
        { say: 'Stay, then. Just not like this.', note: 'stayon', then: [['', 'He looks at you for a long while.'], ['ulf', 'Like what, then?'], ['', 'You tell him. He listens to all of it.']] },
      ] },
      ['', 'He pulls his cloak round and shuts his eyes. He does not freeze again. You check.'],
    ],
    win: [['', 'Upstairs, somebody is loading oars.']],
  },
  {
    id: 'hometime', act: 2, title: 'Home Time', who: 'frida', goal: 'promote', ice: OWN_QUEEN_ICED,
    where: 'The loading doors. Friday.',
    recap: 'Frida agreed to give the king one more night.',
    intro: [
      ['', 'The longship is on four trolleys, pointing at the road.'],
      ['frida', "I'm taking the boat. Tonight."],
      ['dot', "Through what? It's a car park."],
      ['frida', "Then we'll carry it."],
      ['dot', "Your queen's iced. Get a pawn over the middle and she'll thaw."],
    ],
    again: ['frida', 'Still here. Still going.'],
    choices: [
      { say: 'Beat me first.', reply: 'Quickly, then.', bot: 'fridaboat', side: 'w' },
      { say: 'Stay till Saturday.', reply: 'Win it off me.', bot: 'fridacalm', side: 'w' },
    ],
    ask: { at: 8, who: 'frida', words: 'Would you want to live where you don’t know anyone?', answers: [
      { say: "You'd know us.", reply: 'Hm.', bot: 'fridacalm' },
      { say: 'No.', reply: 'Then let me go.', bot: 'fridaboat' },
    ] },
    how: { quick: 'We hadn’t even got the ropes on.', noqueen: 'You never even woke your queen.', long: 'It’s morning. We’ve missed the night.' },
    win: [['frida', "Fine. One more night. He'd better talk."]],
    lose: [['frida', 'Heave!'], ['dot', 'You’ll never get it past the barrier.']],
  },
  {
    id: 'longnap', act: 2, title: 'The Longest Nap', who: 'ulf', goal: 'quick', ice: EDGES_ICED,
    where: 'Centre ice. Everyone is watching.',
    recap: 'You beat King Ulf, and the ice stayed with the skaters.',
    intro: [
      ['', 'A table has been put on the ice. Sten is selling places along the barrier.'],
      ['ulf', 'If I lose, we leave the ice to your small ones.'],
      ['pip', "I'm not small. I'm a penguin."],
      ['ulf', '...To the penguin.'],
      ['ulf', 'You told me about a gala. I have been thinking about knives.', 'gala'],
      ['dot', 'The pawns on the edges are iced. Don’t expect anything from them for a while.'],
    ],
    again: ['ulf', 'Again. Somebody hold my cloak.'],
    choices: [
      { say: "I won't go easy.", reply: "Good. I've slept through easier ones. You first.", bot: 'ulf', side: 'w' },
      { say: 'Are you awake enough?', reply: "We'll see. I'll start.", bot: 'ulf', side: 'b' },
    ],
    ask: { at: 12, who: 'ulf', words: 'Is it cowardly? Not wanting to tell them?', answers: [
      { say: "No. It's hard.", reply: 'Mm.', bot: 'ulf' },
      { say: "You're a king.", reply: 'I KNOW.', bot: 'ulfwarm' },
    ] },
    // Keith turns the heating on: every pawn has thawed by then, and Ulf wakes up properly.
    switches: { from: 'ulf', to: 'ulfwarm', afterPlies: 40, taken: 99, line: 'Warm. I’m AWAKE.', cut: ['keith', 'Is that better for everyone?'], shout: 'Heating’s on!' },
    how: { quick: 'I was still getting comfortable.', noqueen: 'No queen. My mother would like you.', long: 'I’ve had shorter winters.' },
    win: [['ulf', 'Nine hundred years, and I lose to someone in socks.']],
    lose: [['ulf', 'The ice is ours. Somebody tell the penguin gently.']],
  },
  {
    id: 'gala', act: 2, title: 'Saturday', who: 'keith',
    where: 'The gala.',
    recap: 'The gala went ahead, with a longship in it.',
    intro: [
      ['keith', 'Why is there a longship on the ice?'],
      ['dot', "It's the set."],
      ['', 'Sten is selling the tickets. He only takes coins.'],
      ['ulf', 'I told them myself. All of it.', 'stayon'],
      ['gudrun', 'Is the café hiring?', 'stayon'],
      ['', 'Frida tells the crew. It goes quiet, and then Big Knut picks the king up and holds him.', 'truth'],
      ['ulf', 'Put me down. ...In a minute.', 'truth'],
      ['', 'Halfway through, Ulf skates on to claim the ice, falls over, and gets the biggest cheer.', 'gala'],
      ['pip', 'Did you see me? Did you SEE?'],
      ['orm', "I've done the poem."],
      { choose: [
        { say: 'Did you find a rhyme?', then: [['orm', 'I changed your name.']] },
        { say: 'Read it, then.', then: [['orm', '“And Gerald won.” I’m calling you Gerald.']] },
      ] },
      ['', 'Wally gets through the whole afternoon without being cooked.'],
    ],
    win: [['', 'The end. Mind the ice.']],
  },
];

// Only for somebody with every star.
export const SECRET = {
  id: 'hild', title: 'One More in the Freezer', who: 'hild',
  where: 'The back of the freezer.',
  recap: 'Then the king’s mum thawed out.',
  intro: [
    ['dot', "There's one still thawing."],
    ['hild', 'Ulfie? Have you got a vest on?'],
    ['ulf', 'Mum.'],
    ['hild', 'And who let him sit on ice? You? Sit down.'],
  ],
  again: ['hild', 'Back again. Have you eaten?'],
  choices: [{ say: 'Yes, ma’am.', reply: 'Good manners. You may go first.', bot: 'hild', side: 'w' }],
  how: { quick: 'My goodness. In a hurry?', noqueen: 'Gave her away, did you? Silly.', long: 'That was a good long sit.' },
  win: [['hild', "You'll do. Ulfie, this one gets a cloak."]],
  lose: [['hild', 'Never mind, poppet. Stew first, then again.']],
};

export const STORY = {
  id: 'defrosted', title: 'Defrosted',
  blurb: 'Vikings have thawed out at the ice rink. They think it’s the year 900. The under-tens’ gala is on Saturday.',
  acts: ['Act 1 · Thin Ice', 'Act 2 · The Thaw', 'Act 3 · The King'],
  chapters: CHAPTERS, secret: SECRET,
  reward: { chapter: 'longnap', board: 'frost', name: 'Frost Board' },
  hintKey: 'story:viking-hint:', bonus: 'stone', helper: 'dot',
  secretCall: 'All twenty-one stars?! ...Something in the freezer just knocked.',
};
