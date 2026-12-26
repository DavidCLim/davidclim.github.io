// The bots. To add one, add an entry here and a portrait in avatars.js.
// A bot with `skill` plays like a person of that strength: on each move it may blunder (lose 200 or more, in
// hundredths of a pawn), slip (lose 60 to 200), or play a good move, chosen looser the higher `loose` is.
// miss: chance of not noticing something it could take. mate: chance of seeing a checkmate it has.
// names: what this bot calls a pawn, knight, bishop, rook, queen and king; `{piece}` and `{king}` in a line use them.
// Bots rated 900 and up use the proper names; only the weaker ones have nicknames.
// favourite: an opening this bot steers for, whichever colour it has. depth: moves looked ahead. thorough: also judges pawn structure, mobility and king safety. book: opening moves
// known. style: 'push' pawns, 'attack' or 'defend'. pause: shortest wait before moving (ms). time: thinking limit (ms).

// Set this to false to hide everything about the bots.
export const BOTS_ON = true;

export const GROUPS = [['dino', 'Dinosaurs'], ['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']];

export const BOTS = {
  ollie: {
    group: 'beginner', flag: 'se', name: 'Ollie', elo: 500,
    blurb: "Twelve years old, moves fast and loves the Fried Liver.",
    depth: 2, skill: { blunder: 0.36, slip: 0.35, loose: 175, miss: 0.42, mate: 0.4 }, style: 'attack', favourite: 'friedLiver', book: 0, pause: 300, time: 900,
    names: ['pawn', 'horse', 'bishop', 'castle', 'queen', 'king'],
    lines: {
      start: "Do you know the Fried Liver? I love the Fried Liver!",
      capture: "Ha! Your {piece} is mine!",
      lost: "Hey, my {piece}! I went too fast.",
      check: "Check! Run, {king}, run!",
      win: "Yes! Did you see that?!",
      lose: "Aw. Again? I will get you this time.",
    },
  },
  tess: {
    group: 'beginner', flag: 'nl', name: 'Tess', elo: 750,
    blurb: "Takes her time and likes her knights.",
    depth: 2, skill: { blunder: 0.17, slip: 0.29, loose: 88, miss: 0.2, mate: 0.72 }, book: 2, pause: 700, time: 1000,
    names: ['pawn', 'pony', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "Hello. My ponies are ready.",
      capture: "Your {piece} was asking for it.",
      lost: "Hmm. You took my {piece}.",
      check: "Check.",
      win: "A good day for the ponies.",
      lose: "Well done. You were careful.",
    },
  },
  theo: {
    group: 'intermediate', flag: 'de', name: 'Theo', elo: 1000,
    blurb: "Castles early and waits for your mistakes.",
    depth: 2, skill: { blunder: 0.095, slip: 0.245, loose: 56, miss: 0.11, mate: 0.9 }, style: 'defend', book: 5, pause: 800, time: 1200,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "King safety first.",
      capture: "Thank you for the {piece}.",
      lost: "You took my {piece}. I will manage.",
      check: "Check. Is your {king} safe?",
      win: "Patience paid off.",
      lose: "You broke through. Nice.",
    },
  },
  lucia: {
    group: 'intermediate', flag: 'es', name: 'Lucia', elo: 1400,
    blurb: "Quick to spot a pin and happy to trade.",
    depth: 3, skill: { blunder: 0.065, slip: 0.2, loose: 44, miss: 0.06, mate: 0.97 }, thorough: true, book: 9, pause: 600, time: 2000,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "Shall we trade a few pieces?",
      capture: "Your {piece}, please. Mostly fair.",
      lost: "Take my {piece}, then. I will want something back.",
      check: "Check. Look carefully.",
      win: "A tidy game. Thank you.",
      lose: "You played that very well.",
    },
  },
  kenji: {
    group: 'advanced', flag: 'jp', name: 'Kenji', elo: 2000,
    blurb: "Calm, exact and very hard to trick.",
    depth: 4, skill: { blunder: 0.018, slip: 0.12, loose: 18, miss: 0, mate: 1 }, thorough: true, book: 13, pause: 900, time: 3500,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "Let us begin.",
      capture: "I accept your {piece}.",
      lost: "My {piece} is yours. It happens.",
      check: "Check.",
      win: "Thank you for the game.",
      lose: "Excellent. I learned something.",
    },
  },
  fern: {
    group: 'dino', flag: 'world', name: 'Fern', elo: 700, species: 'Stegosaurus',
    blurb: "Slow and gentle, but watch that spiky tail.",
    depth: 2, skill: { blunder: 0.185, slip: 0.3, loose: 95, miss: 0.22, mate: 0.68 }, style: 'defend', book: 2, pause: 1100, time: 1000,
    names: ['little sprout', 'hoppy one', 'tall one', 'big rock', 'fancy one', 'sleepy king'],
    lines: {
      start: "Hrrrooom... munch... oh! A game?",
      capture: "Hrrm. I stepped on your {piece}. Sorry.",
      lost: "Mroooo! You took my {piece}.",
      check: "Grrrm. My tail says check, {king}.",
      win: "HRRROOOM! I won? How nice.",
      lose: "Hrrm... good game. Back to my leaves.",
    },
  },
  pebble: {
    group: 'dino', flag: 'world', name: 'Pebble', elo: 300, species: 'Baby Triceratops',
    blurb: 'Sweet and distracted. Wanders about pushing pawns.',
    depth: 1, skill: { blunder: 0.4, slip: 0.36, loose: 200, miss: 0.45, mate: 0.3 }, book: 0, style: 'push', pause: 900, time: 1000,
    names: ['little guy', 'horsey', 'pointy hat', 'tower', 'queenie', 'crown guy'],
    lines: {
      start: "Rawr! Ooh, little wooden guys! Can I push one?",
      capture: "Rawr! I bumped your {piece}. Can I keep it?",
      lost: "Oh no, you took my {piece}! Mrrrooo...",
      check: "Rrr-rawr! Look out, your {king} is in trouble!",
      win: "RAWR! I didn't even know I was winning!",
      lose: "Aww... rawr. Can we line them up again?",
    },
  },
  chomp: {
    group: 'dino', flag: 'world', name: 'Chomp', elo: 1050, species: 'Velociraptor',
    blurb: 'Fast and impatient. Jumps at any attack.',
    depth: 2, skill: { blunder: 0.115, slip: 0.27, loose: 62, miss: 0.08, mate: 0.9 }, book: 4, style: 'attack', pause: 250, time: 1500,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "SKREEE! Let's go, let's go! Move already.",
      capture: "Kek-kek-kek! Your {piece} is mine!",
      lost: "SKRAAA! You took my {piece}?!",
      check: "Grrrk! Gotcha, {king}. Where you running?",
      win: "SKREEEE! Clean hunt. You never stood a chance.",
      lose: "Grrr... lucky trap. Rematch, right now.",
    },
  },
  ank: {
    group: 'dino', flag: 'world', name: 'Ank', elo: 1600, species: 'Ankylosaurus',
    blurb: 'Calm, armoured and completely unbothered.',
    depth: 3, skill: { blunder: 0.042, slip: 0.17, loose: 30, miss: 0.03, mate: 1 }, thorough: true, book: 10, style: 'defend', pause: 1100, time: 2500,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "Hrrmph. Take your time. I'm not going anywhere.",
      capture: "Grrrum. I'll take that {piece}. Solid.",
      lost: "Hrrrgh. You took my {piece}. Cracked my shell a little.",
      check: "GRRRUM. Step carefully, {king}.",
      win: "Hrrroom. Patience always wins out.",
      lose: "Hrrmph. Fair play. You actually broke through.",
    },
  },
  rex: {
    group: 'dino', flag: 'world', name: 'Rex', elo: 2100, species: 'T-Rex',
    blurb: "Heavy and dominant. Doesn't waste words.",
    depth: 40, thorough: true, book: 13, pause: 900, time: 4500,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "GRRRRR... Let's see how long you last.",
      capture: "CHOMP. Your {piece} is mine now.",
      lost: "RRRAAAH! You dare take my {piece}?",
      check: "ROOOAAAR! Nowhere left to hide, {king}.",
      win: "RAAAWR! Expected. Thanks for the warmup.",
      lose: "Grrrr... Enjoy that while it lasts.",
    },
  },
  milo: {
    group: 'beginner', flag: 'it', name: 'Milo', elo: 600,
    blurb: 'Just learned the rules and loves a check.',
    depth: 2, skill: { blunder: 0.22, slip: 0.31, loose: 110, miss: 0.27, mate: 0.6 }, book: 2, pause: 700, time: 1000,
    names: ['little guy', 'horsey', 'pointy one', 'castle', 'queen', 'king'],
    lines: {
      start: "Hi! I learned this last week.",
      capture: "Got your {piece}!",
      lost: "Oh no, my {piece}! I needed that.",
      check: "Check, {king}! I love saying that.",
      win: "I won? I won!",
      lose: "You are really good. One more?",
    },
  },
  sam: {
    group: 'beginner', flag: 'ie', name: 'Sam', elo: 900,
    blurb: 'Knows the opening basics and grabs free pieces.',
    depth: 2, skill: { blunder: 0.135, slip: 0.28, loose: 72, miss: 0.16, mate: 0.8 }, book: 3, pause: 600, time: 1000,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "Good luck. No takebacks in my head.",
      capture: "Your {piece}? Do not mind if I do.",
      lost: "There goes my {piece}. That one was on me.",
      check: "Check. Careful now.",
      win: "Nice game. That one went my way.",
      lose: "Well played. I will get you next time.",
    },
  },
  nia: {
    group: 'intermediate', flag: 'ng', name: 'Nia', elo: 1150,
    blurb: 'Cheerful club player who likes open games.',
    depth: 2, skill: { blunder: 0.088, slip: 0.23, loose: 52, miss: 0.1, mate: 0.92 }, book: 6, pause: 700, time: 1500,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "Ready when you are!",
      capture: "I will take that {piece}, thank you.",
      lost: "Ah, there goes my {piece}!",
      check: "Check! Your move.",
      win: "That was a fun one. Thanks!",
      lose: "Brilliant. You earned that.",
    },
  },
  maya: {
    group: 'intermediate', flag: 'in', name: 'Maya', elo: 1300,
    blurb: 'Looks ahead, guards her pieces and spots forks.',
    depth: 3, skill: { blunder: 0.054, slip: 0.19, loose: 38, miss: 0.05, mate: 0.96 }, book: 8, pause: 700, time: 2000,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "Let us have a good game.",
      capture: "You left your {piece} for me.",
      lost: "My {piece}! I see what you did.",
      check: "Check. Look at what else I am hitting.",
      win: "Good fight. I enjoyed that.",
      lose: "You saw further than I did.",
    },
  },
  omar: {
    group: 'intermediate', flag: 'fr', name: 'Omar', elo: 1500,
    blurb: 'Plays sensible plans and punishes loose pieces.',
    depth: 3, skill: { blunder: 0.046, slip: 0.17, loose: 34, miss: 0.04, mate: 1 }, thorough: true, book: 9, pause: 800, time: 2000,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "Develop first, attack later.",
      capture: "Your {piece}. Everything counts.",
      lost: "There goes my {piece}.",
      check: "Check. Mind your {king}.",
      win: "Small edges add up. Good game.",
      lose: "A fine game from you.",
    },
  },
  viktor: {
    group: 'advanced', flag: 'ua', name: 'Viktor', elo: 1700,
    blurb: 'Patient and solid, with tidy endgames.',
    depth: 4, skill: { blunder: 0.045, slip: 0.18, loose: 30, miss: 0.02, mate: 1 }, thorough: true, book: 12, pause: 900, time: 2200,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "Sit. We have time.",
      capture: "Your {piece}, I keep.",
      lost: "My {piece}. Old eyes.",
      check: "Check.",
      win: "The endgame decides.",
      lose: "Good. Very good.",
    },
  },
  ines: {
    group: 'advanced', flag: 'at', name: 'Ines', elo: 1900,
    blurb: 'Tournament player. Sharp and precise.',
    depth: 4, skill: { blunder: 0.03, slip: 0.15, loose: 24, miss: 0.01, mate: 1 }, thorough: true, book: 13, pause: 900, time: 3000,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "Show me what you have prepared.",
      capture: "Thank you for the {piece}.",
      lost: "You have my {piece}. Noted.",
      check: "Check. Count carefully.",
      win: "Well contested.",
      lose: "Excellent calculation.",
    },
  },
};

// Well-known openings, as from-square/to-square pairs.
export const BOOK = [
  'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3',
  'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6 e1g1 e8g8',
  'e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3 f6e4 d2d4 d6d5 f1d3',
  'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6',
  'e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3 e7e5',
  'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 c1g5 f8e7 e4e5 f6d7',
  'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5 e4g3 f5g6',
  'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8 g1f3',
  'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 d5c4 a2a4 c8f5',
  'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 e7e5',
  'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 e8g8 f1d3 d7d5',
  'c2c4 e7e5 b1c3 g8f6 g1f3 b8c6 g2g3 d7d5 c4d5 f6d5',
  'g1f3 d7d5 g2g3 g8f6 f1g2 e7e6 e1g1 f8e7 d2d3 e8g8',
];
