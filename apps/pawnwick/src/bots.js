// The bots. To add one, add an entry here and a portrait in avatars.js.
// A bot with `skill` plays like a person of that strength: on each move it may blunder (lose 200 or more, in
// hundredths of a pawn), slip (lose 60 to 200), or play a good move, chosen looser the higher `loose` is.
// miss: chance of not noticing something it could take. mate: chance of seeing a checkmate it has.
// names: what this bot calls a pawn, knight, bishop, rook, queen and king; `{piece}` and `{king}` in a line use them.
// Bots rated 900 and up use the proper names; only the weaker ones have nicknames.
// favourite: an opening this bot steers for, whichever colour it has. depth: moves looked ahead. thorough: also judges pawn structure, mobility and king safety. book: opening moves
// known. style: 'push' pawns, 'attack', 'defend', lead with the 'knights', 'trade' pieces, hug the 'edge', 'stroll' with the king, use the 'queen' or hold the 'centre'.
// noPassant: does not believe in en passant: never takes that way, and objects when you do (lines.passant).
// copies: how many of your moves it mirrors at the start. pause: shortest wait before moving (ms). time: thinking limit (ms).

import { OPPONENTS } from './story-data.js?v=97';

// Set this to false to hide everything about the bots.
export const BOTS_ON = true;

export const GROUPS = [['dino', 'Dinosaurs'], ['robot', 'Robots'], ['alien', 'Aliens'], ['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced'], ['engine', 'Engine']];

export const BOTS = {
  poppy: {
    group: 'beginner', flag: 'se', name: 'Poppy', elo: 200,
    blurb: "Six years old. Learned how the pieces move last week.",
    depth: 1, skill: { blunder: 0.52, slip: 0.35, loose: 300, miss: 0.58, mate: 0.2 }, book: 0, pause: 600, time: 900,
    names: ['little guy', 'horsey', 'pointy hat', 'tower', 'queen', 'king'],
    lines: {
      start: "I learned chess last week! I know how nearly all of them move.",
      capture: "I got your {piece}! Can I keep it?",
      lost: "Oh. Where did my {piece} go?",
      check: "Check! Did I do it right, {king}?",
      win: "I won? I WON! I am telling everybody.",
      lose: "That was fun. Can we play again?",
    },
  },
  ollie: {
    group: 'beginner', flag: 'ca', name: 'Ollie', elo: 500,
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
  timothy: {
    group: 'advanced', flag: 'sg', name: 'Timothy', elo: 2500,
    blurb: "Plays the Ruy Lopez and gives nothing away.",
    depth: 40, thorough: true, favourite: 'ruyLopez', book: 13, pause: 900, time: 7000,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "The Ruy Lopez has never let me down.",
      capture: "That {piece} was loose. Thank you.",
      lost: "You got my {piece}. I did not plan that.",
      check: "Check. Look after your {king}.",
      win: "Good game. Your opening was fine, it was the middle.",
      lose: "Well played. I want a rematch.",
    },
  },
  rafael: {
    group: 'advanced', flag: 'br', name: 'Rafael', elo: 2300,
    blurb: "Makes no careless moves and waits for yours.",
    depth: 40, thorough: true, book: 13, pause: 900, time: 5500,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "Good to meet you. Take all the time you need.",
      capture: "I will have that {piece}, thank you.",
      lost: "My {piece}. Well spotted.",
      check: "Check. No hurry.",
      win: "A good fight. Come back for another.",
      lose: "Superb. That was all yours.",
    },
  },
  astrid: {
    group: 'advanced', flag: 'no', name: 'Astrid', elo: 2700,
    blurb: 'Thinks longer than anyone here. The strongest human there is.',
    depth: 40, thorough: true, book: 13, pause: 900, time: 12000,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "Take your time. I certainly will.",
      capture: "Your {piece} had nowhere to go.",
      lost: "You have my {piece}. Interesting.",
      check: "Check. Think carefully about your {king}.",
      win: "A long game, and a good one.",
      lose: "That was remarkable. Truly.",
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
  walter: {
    group: 'beginner', flag: 'us', name: 'Walter', elo: 850,
    blurb: "Says there is no such thing as en passant.",
    depth: 2, skill: { blunder: 0.152, slip: 0.283, loose: 80, miss: 0.18, mate: 0.76 }, noPassant: true, book: 3, pause: 700, time: 1000,
    names: ['footman', 'horse', 'bishop', 'castle', 'queen', 'king'],
    lines: {
      start: "We play by the real rules here. No funny business.",
      capture: "I will take that {piece}, fair and square.",
      lost: "Hmph. There goes my {piece}.",
      check: "Check, {king}. Now that is a real rule.",
      win: "See? Proper chess wins.",
      lose: "Well played. All by the rules, too.",
      // Said when you take en passant, and at the end of a game you won after doing so.
      passant: "HEY! You cannot take a {piece} you went right past. That is ILLEGAL!",
      disputed: "That does not count. En passant is not a real move and you know it!",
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
  mikael: {
    group: 'intermediate', flag: 'ca', name: 'Mikael', elo: 1200,
    blurb: 'Twelve years old. Fits in a game between hockey practices.',
    depth: 2, skill: { blunder: 0.077, slip: 0.218, loose: 48, miss: 0.083, mate: 0.93 }, style: 'knights', book: 6, pause: 450, time: 1600,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "I've got hockey practice after this, so let's go.",
      capture: "Got your {piece}! Top shelf!",
      lost: "Aw, my {piece}. That one's on me.",
      check: "Check. Heads up, your {king}!",
      win: "Good game! Wait till I tell my coach.",
      lose: "Nice one. Can we do overtime?",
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
  bolt: {
    group: 'robot', flag: 'world', name: 'Toaster', elo: 400,
    blurb: 'Has one idea: send the pawns forward.',
    depth: 1, skill: { blunder: 0.37, slip: 0.355, loose: 185, miss: 0.43, mate: 0.35 }, style: 'push', book: 0, pause: 500, time: 900,
    names: ['small unit', 'horse unit', 'slant unit', 'tower unit', 'queen unit', 'king unit'],
    lines: {
      start: "BEEP. Program loaded: push pawns.",
      capture: "Clank. {piece} removed.",
      lost: "Bzzt! My {piece} is missing.",
      check: "BEEP BEEP. Your {king} is in check.",
      win: "Result: Toaster wins. Surprise level: high.",
      lose: "Powering down. Good game.",
    },
  },
  rivet: {
    group: 'robot', flag: 'world', name: 'Alarm Clock', elo: 800,
    blurb: 'Always tries the four-move checkmate. Watch your f-pawn.',
    depth: 2, skill: { blunder: 0.19, slip: 0.295, loose: 95, miss: 0.22, mate: 0.74 }, style: 'attack', favourite: 'fourMove', book: 0, pause: 400, time: 900,
    names: ['rivet', 'horse unit', 'slant unit', 'tower unit', 'queen unit', 'king unit'],
    lines: {
      start: "Objective: checkmate in four moves. Please do not look.",
      capture: "Clunk. I have collected your {piece}.",
      lost: "Error: {piece} not found.",
      check: "Alert. {king} in check.",
      win: "Objective complete. Beep.",
      lose: "Objective failed. Trying again next game.",
    },
  },
  cog: {
    group: 'robot', flag: 'world', name: 'Stapler', elo: 1100,
    blurb: 'Sends its knights in first, looking for forks.',
    depth: 2, skill: { blunder: 0.1, slip: 0.25, loose: 55, miss: 0.09, mate: 0.91 }, style: 'knights', book: 4, pause: 600, time: 1300,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "Ka-chunk. Knights loaded.",
      capture: "Ka-chunk. Your {piece} is attached to me now.",
      lost: "Staple remover detected. My {piece}!",
      check: "Check. Also look at what else I am touching.",
      win: "Stapled shut. I win.",
      lose: "I have jammed. Well played.",
    },
  },
  gizmo: {
    group: 'robot', flag: 'world', name: 'Vacuum', elo: 1350,
    blurb: 'Swaps pieces whenever it can and keeps things simple.',
    depth: 3, skill: { blunder: 0.055, slip: 0.19, loose: 40, miss: 0.05, mate: 0.96 }, style: 'trade', book: 8, pause: 700, time: 2000,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "Hello. Shall we make this board emptier?",
      capture: "Fair exchange pending. Your {piece}, please.",
      lost: "My {piece} is gone. I will collect one back.",
      check: "Check. Please respond.",
      win: "Fewer pieces, one winner. Me.",
      lose: "Calculation was wrong. Yours was right.",
    },
  },
  servo: {
    group: 'robot', flag: 'world', name: 'Lawnmower', elo: 1650,
    blurb: 'Points everything at your king.',
    depth: 3, skill: { blunder: 0.044, slip: 0.175, loose: 30, miss: 0.025, mate: 1 }, thorough: true, style: 'attack', book: 10, pause: 700, time: 2500,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "Target located: your king.",
      capture: "{piece} eliminated. Advancing.",
      lost: "Damage report: my {piece}. Continuing.",
      check: "Check. Your {king} has been located.",
      win: "Target reached.",
      lose: "Target escaped. Impressive.",
    },
  },
  mainframe: {
    group: 'robot', flag: 'world', name: 'Printer', elo: 2050,
    blurb: 'Huge, slow and very hard to beat.',
    depth: 4, skill: { blunder: 0.012, slip: 0.1, loose: 14, miss: 0, mate: 1 }, thorough: true, book: 13, pause: 1200, time: 3500,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "Warming up. Please make your first move.",
      capture: "Your {piece} has been printed and filed.",
      lost: "My {piece}. Unexpected. Recalculating.",
      check: "Check.",
      win: "Outcome matched prediction.",
      lose: "Prediction failed. Saving your game to memory.",
    },
  },
  zorp: {
    group: 'alien', flag: 'space', name: 'Gary', elo: 250,
    blurb: "Thinks the middle of the board is dangerous. Hugs the edges.",
    depth: 1, skill: { blunder: 0.47, slip: 0.36, loose: 245, miss: 0.52, mate: 0.25 }, style: 'edge', book: 0, pause: 800, time: 900,
    names: ['tiny earthling', 'horse creature', 'pointy being', 'square house', 'big boss', 'hat man'],
    lines: {
      start: "Greetings. What is chess? I will touch everything.",
      capture: "I have borrowed your {piece} for science.",
      lost: "My {piece}! It was my favourite shape.",
      check: "Is this check? Your {king} looks worried.",
      win: "I won? Earth is strange.",
      lose: "You win. I will report this to my planet.",
    },
  },
  blip: {
    group: 'alien', flag: 'space', name: 'Susan', elo: 650,
    blurb: "Takes its king out for walks.",
    depth: 2, skill: { blunder: 0.22, slip: 0.31, loose: 110, miss: 0.27, mate: 0.66 }, style: 'stroll', book: 0, pause: 600, time: 1000,
    names: ['little walker', 'horse creature', 'slider', 'tower thing', 'royal lady', 'hat man'],
    lines: {
      start: "My {king} wants some fresh air.",
      capture: "Blip blip! Your {piece} is coming with me.",
      lost: "You took my {piece}. Rude planet.",
      check: "Check, earthling.",
      win: "Victory lap for the {king}!",
      lose: "My {king} walked too far. Good game.",
    },
  },
  mimi: {
    group: 'alien', flag: 'space', name: 'Kevin', elo: 950,
    blurb: "Learning to be human by copying your first moves.",
    depth: 2, skill: { blunder: 0.165, slip: 0.29, loose: 85, miss: 0.18, mate: 0.84 }, copies: 8, book: 0, pause: 900, time: 1200,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "You move, I move. This is how humans do it, yes?",
      capture: "I take your {piece}. Was that very human?",
      lost: "You took my {piece}. I did not copy that.",
      check: "Check. I thought of this one myself.",
      win: "The copy beat the original.",
      lose: "You are still the better human.",
    },
  },
  quasar: {
    group: 'alien', flag: 'space', name: 'Gerald', elo: 1250,
    blurb: "Aims both bishops down the long diagonals from far away.",
    depth: 3, skill: { blunder: 0.035, slip: 0.16, loose: 30, miss: 0.03, mate: 0.97 }, favourite: 'longDiagonals', book: 0, pause: 700, time: 1800,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "I watch from very far away.",
      capture: "Your {piece} was in range.",
      lost: "You found my {piece}. Sharp eyes, earthling.",
      check: "Check, from across the galaxy.",
      win: "The long way wins.",
      lose: "You blocked my view. Well done.",
    },
  },
  vexa: {
    group: 'alien', flag: 'space', name: 'Brenda', elo: 1550,
    blurb: "Cannot stop moving her queen.",
    depth: 3, skill: { blunder: 0.046, slip: 0.175, loose: 34, miss: 0.035, mate: 1 }, thorough: true, style: 'queen', book: 4, pause: 600, time: 2200,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "My queen is bored. Entertain her.",
      capture: "Her Majesty collects your {piece}.",
      lost: "My {piece}! You will answer to the queen.",
      check: "Check. Kneel, {king}.",
      win: "As the queen expected.",
      lose: "The queen is not amused. Rematch soon.",
    },
  },
  xyl: {
    group: 'alien', flag: 'space', name: 'Nigel', elo: 1950,
    blurb: "Wants to rule the middle of the board, then your planet.",
    depth: 4, skill: { blunder: 0.024, slip: 0.135, loose: 22, miss: 0.008, mate: 1 }, thorough: true, style: 'centre', book: 12, pause: 1000, time: 3200,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "First the centre. Then the planet.",
      capture: "Your {piece} now serves me.",
      lost: "You took my {piece}. I have many more plans.",
      check: "Check. Surrender is permitted.",
      win: "The centre is mine.",
      lose: "Invasion postponed. You have defended Earth.",
    },
  },
  engine: {
    group: 'engine', flag: 'world', name: 'Engine',
    blurb: 'Plays at whatever strength you choose.',
    pause: 500,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "Ready when you are.",
      capture: "I took your {piece}.",
      lost: "You took my {piece}.",
      check: "Check.",
      win: "Game over. I win.",
      lose: "Game over. You win.",
    },
  },
  // Listed as a fish rated 1, and turns out to be Stockfish once the game starts (`reveal`). He is the one bot
  // that really is Stockfish; depth, book and time are for the game's own engine, should Stockfish not run.
  fish: {
    group: 'engine', flag: 'world', name: 'Fish', elo: 1, reveal: { name: 'Stockfish', elo: 3000 },
    blurb: 'Just a fish.',
    depth: 40, thorough: true, book: 13, pause: 700, time: 2000,
    names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
    lines: {
      start: "Blub.",
      capture: "Blub. Your {piece} is mine.",
      lost: "Blub. You took my {piece}.",
      check: "Check. Blub.",
      win: "Blub blub. Game over.",
      lose: "Blub?!",
    },
  },
};

// The story's opponents are found by name like any bot, but are kept out of every list of bots.
for (const [id, bot] of Object.entries(OPPONENTS)) Object.defineProperty(BOTS, id, { value: bot });

// The computer's three strengths at each variant (see duck.js and wild.js). Like the story's characters, they are not
// in the lists.
const VARIANT_LINES = {
  duck: { start: 'Watch out for the duck.', win: 'Got your king.', lose: 'You got my king. Well played.' },
  hill: { start: 'First one to the middle wins.', win: 'That is my game.', lose: 'You win. Well played.' },
  snail: { start: 'Mind the snail.', win: 'That is my game.', lose: 'You win. Well played.' },
};
for (const [variant, lines] of Object.entries(VARIANT_LINES)) {
  for (const [strength, label] of [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']]) {
    Object.defineProperty(BOTS, `${variant}${strength}`, {
      value: {
        group: 'variant', strength, flag: 'world', name: `Computer (${label})`, pause: 500, time: 1000,
        names: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'],
        lines: { capture: 'I took your {piece}.', lost: 'There goes my {piece}.', check: 'Watch your {king}.', ...lines },
      },
    });
  }
}

// The aliens are switched off for now. Set this to true to bring them back.
export const ALIENS_ON = false;
if (!ALIENS_ON) {
  GROUPS.splice(GROUPS.findIndex(([group]) => group === 'alien'), 1);
  for (const [id, bot] of Object.entries(BOTS)) if (bot.group === 'alien') delete BOTS[id];
}

// The engine plays at whatever strength the slider says. Its settings are blended from bots whose
// strength was measured: rating, depth, blunder, slip, loose, miss, mate, book, time.
export const LEVELS = { min: 200, max: 2800, step: 100 };
const FULL = 2100; // from here up there are no deliberate mistakes, only more time to think
export const goodLevel = (value) => Number.isInteger(value) && value >= LEVELS.min && value <= LEVELS.max && value % LEVELS.step === 0;

const CURVE = [
  [200, 1, 0.52, 0.35, 300, 0.58, 0.2, 0, 900],
  [300, 1, 0.4, 0.36, 200, 0.45, 0.3, 0, 900],
  [500, 2, 0.33, 0.34, 162, 0.39, 0.43, 0, 900],
  [600, 2, 0.28, 0.33, 142, 0.34, 0.52, 1, 900],
  [700, 2, 0.185, 0.3, 95, 0.22, 0.68, 2, 900],
  [900, 2, 0.135, 0.28, 72, 0.16, 0.8, 3, 1000],
  [1100, 2, 0.095, 0.24, 55, 0.11, 0.9, 5, 1200],
  [1300, 3, 0.058, 0.195, 40, 0.055, 0.96, 8, 2000],
  [1400, 3, 0.072, 0.21, 48, 0.07, 0.96, 9, 2000],
  [1500, 3, 0.046, 0.17, 34, 0.04, 1, 9, 2000],
  [1700, 4, 0.045, 0.18, 30, 0.02, 1, 12, 2500],
  [1900, 4, 0.03, 0.15, 24, 0.01, 1, 13, 3000],
  [2000, 4, 0.018, 0.12, 18, 0, 1, 13, 3500],
];

export function setLevel(value) {
  const elo = goodLevel(value) ? value : 800;
  if (elo >= FULL) {
    const time = Math.round(4500 + ((elo - FULL) / (LEVELS.max - FULL)) * 7500);
    return Object.assign(BOTS.engine, { elo, depth: 40, thorough: true, book: 13, time, skill: null });
  }
  const at = CURVE.findIndex(([rating]) => rating > elo);
  const low = CURVE[at < 0 ? CURVE.length - 1 : at - 1], high = CURVE[at < 0 ? CURVE.length - 1 : at];
  const t = high[0] === low[0] ? 0 : (elo - low[0]) / (high[0] - low[0]);
  const mix = (i) => low[i] + (high[i] - low[i]) * t;
  return Object.assign(BOTS.engine, {
    elo, depth: low[1], thorough: elo >= 1400, book: Math.round(mix(7)), time: Math.round(mix(8)),
    skill: { blunder: mix(2), slip: mix(3), loose: mix(4), miss: mix(5), mate: mix(6) },
  });
}
setLevel(800);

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
