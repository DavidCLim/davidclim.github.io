// The bot ladder. To add a bot, add an entry here and an avatar in pieces.js.
// depth: moves looked ahead. noise: how far off a judgement can be (hundredths of a pawn).
// thorough: also judges pawn structure, mobility and king safety. book: opening moves known.

export const BOTS = {
  sam: {
    name: 'Sam', elo: 900, blurb: 'Knows the opening basics and grabs free pieces.',
    depth: 1, noise: 45, thorough: false, book: 4, time: 1000, pause: 600,
  },
  maya: {
    name: 'Maya', elo: 1300, blurb: 'Looks ahead, guards her pieces and spots forks.',
    depth: 3, noise: 14, thorough: false, book: 8, time: 2000, pause: 700,
  },
  viktor: {
    name: 'Viktor', elo: 1700, blurb: 'Patient and solid, with tidy endgames.',
    depth: 9, noise: 0, thorough: true, book: 12, time: 2200, pause: 900,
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
