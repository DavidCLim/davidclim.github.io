// Original artwork: the chess pieces, drawn on a 150 x 150 square in the classic rounded tournament shapes.
// A piece is a few parts stacked back to front. All the outlines are drawn first, so parts that touch melt
// into one shape; each part then has its own soft shade down the right side. Black and white are the same drawing in different colours.

const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

const BASE = 'M36 137Q32 137 32 131Q32 121 46 121H104Q118 121 118 131Q118 137 114 137Z';
const STEP = 'M47 108Q75 103 103 108Q109 111 109 116Q109 122 101 123H49Q41 122 41 116Q41 111 47 108Z';

const PIECES = [
  null,
  { // pawn
    parts: [
      'M63 74C63 94 49 100 44 122H106C101 100 87 94 87 74Z',
      'M55 73Q55 66 68 66H82Q95 66 95 73Q95 80 82 80H68Q55 80 55 73Z',
      circle(75, 49, 20),
      BASE,
    ],
  },
  { // knight: our own head, with a long nose and two pricked ears
    parts: [
      'M51 37L53 15Q62 18 67 28L77 17Q84 22 83 32C104 40 115 61 114 84C113 98 107 102 106 112H49C49 98 59 92 69 85C77 79 80 74 78 65C70 73 61 72 53 74C49 82 41 89 32 85C25 82 21 75 25 68L42 49Q45 41 51 37Z',
      STEP, BASE,
    ],
    marks: `<path class="mark" d="M48 49Q55 41 63 45Q59 53 48 49Z"/><path class="mark" d="${circle(33, 73, 2.8)}"/><path class="cut" d="M80 37C98 47 105 66 102 89"/>`,
  },
  { // bishop
    parts: [
      'M75 29C93 43 107 60 107 77C107 89 99 97 93 102H57C51 97 43 89 43 77C43 60 57 43 75 29Z',
      circle(75, 22, 9),
      'M56 99Q75 95 94 99Q99 101 99 106Q99 112 92 112H58Q51 112 51 106Q51 101 56 99Z',
      STEP, BASE,
    ],
    marks: '<path class="cut" d="M88 49L71 70"/>',
  },
  { // rook
    parts: [
      'M51 55H99C96 75 98 92 104 111H46C52 92 54 75 51 55Z',
      'M41 27Q41 23 45 23H55Q59 23 59 27V36H66V25Q66 21 70 21H80Q84 21 84 25V36H91V27Q91 23 95 23H105Q109 23 109 27V50Q109 59 99 59H51Q41 59 41 50Z',
      STEP, BASE,
    ],
    marks: '<path class="cut" d="M53 60H97"/>',
  },
  { // queen
    parts: [
      'M48 110L30 53L54 76L53 37L69 72L75 30L81 72L97 37L96 76L120 53L102 110Z',
      circle(29, 48, 9), circle(52, 33, 9.5), circle(75, 25, 10), circle(98, 33, 9.5), circle(121, 48, 9),
      'M49 107Q75 102 101 107Q108 109 108 115Q108 121 99 122H51Q42 121 42 115Q42 109 49 107Z',
      BASE,
    ],
    marks: '<path class="cut" d="M52 97Q75 91 98 97"/>',
  },
  { // king
    parts: [
      'M70 7H80Q82 7 82 9V18H91Q93 18 93 20V29Q93 31 91 31H82V46H68V31H59Q57 31 57 29V20Q57 18 59 18H68V9Q68 7 70 7Z',
      'M75 46C83 37 104 37 116 49C129 66 117 87 100 110H50C33 87 21 66 34 49C46 37 67 37 75 46Z',
      'M49 107Q75 102 101 107Q108 109 108 115Q108 121 99 122H51Q42 121 42 115Q42 109 49 107Z',
      BASE,
    ],
    marks: '<path class="cut" d="M75 52V84M50 96Q75 89 100 96"/>',
  },
];

// The jester of Jester Chess: a three-belled cap, a ruff and a round face, on the pieces' own base. There is one
// drawing for every board, in that board's colours.
const JESTER_ART = {
  parts: [
    'M57 62C52 48 42 45 33 57L23 52C30 30 55 27 66 44C67 33 70 25 75 19C80 25 83 33 84 44C95 27 120 30 127 52L117 57C108 45 98 48 93 62Z',
    circle(28, 58, 9), circle(75, 18, 9), circle(122, 58, 9),
    circle(75, 66, 19),
    'M66 90C65 105 52 109 47 122H103C98 109 85 105 84 90Z',
    'M49 84Q75 75 101 84Q104 97 91 96Q84 105 75 97Q66 105 59 96Q46 97 49 84Z',
    BASE,
  ],
  marks: `<path class="mark" d="${circle(68, 64, 3)}${circle(82, 64, 3)}"/><path class="cut" d="M67 73Q75 79 83 73"/>`,
};

// The Ancient set, for the Ancient Board: the classic pieces, each with one small prehistoric touch. They stay chess
// pieces first, so what is what never needs a second look.
const [, PAWN_ART, KNIGHT_ART, BISHOP_ART, ROOK_ART, QUEEN_ART, KING_ART] = PIECES;
const ANCIENT = [
  null,
  { // pawn: its head is an egg
    parts: [PAWN_ART.parts[0], PAWN_ART.parts[1], 'M75 24C88 24 96 43 96 54C96 66 86 73 75 73C64 73 54 66 54 54C54 43 62 24 75 24Z', BASE],
  },
  { // knight: a ridge of small plates down its neck
    parts: ['M94 43L113 41L106 57Z', 'M107 60L125 62L114 76Z', 'M112 80L128 87L113 97Z', ...KNIGHT_ART.parts],
    marks: KNIGHT_ART.marks,
  },
  { // bishop: a claw where the bead was, and a crack where the slit was
    parts: [BISHOP_ART.parts[0], 'M66 32C65 19 74 9 88 8C81 15 81 22 84 32Z', ...BISHOP_ART.parts.slice(2)],
    marks: '<path class="cut" d="M93 49L81 53L86 60L74 62L72 72"/>',
  },
  { // rook: a three-toed footprint
    parts: ROOK_ART.parts,
    marks: `${ROOK_ART.marks}<path class="mark" d="M75 70L79 84H71ZM63 76L74 85L68 90ZM87 76L76 85L82 90Z${circle(75, 91, 5.5)}"/>`,
  },
  { // queen: claws on the points of the crown
    parts: [
      QUEEN_ART.parts[0],
      'M21 56Q29 46 39 52Q32 39 17 34Q19 46 21 56Z',
      'M43 39Q52 31 61 38Q55 23 45 15Q43 27 43 39Z',
      'M65 30Q75 24 85 30Q81 14 75 6Q69 14 65 30Z',
      'M89 38Q98 31 107 39Q107 27 105 15Q95 23 89 38Z',
      'M111 52Q121 46 129 56Q131 46 133 34Q118 39 111 52Z',
      ...QUEEN_ART.parts.slice(6),
    ],
    marks: QUEEN_ART.marks,
  },
  { // king: its cross is made of bone
    parts: [
      'M69 21C60 24 59 13 67 14C65 5 74 2 75 9C76 2 85 5 83 14C91 13 90 24 81 21V24H90C88 16 98 15 97 23C105 24 105 30 97 31C98 39 88 38 90 31H81V46H69V31H60C62 38 52 39 53 31C45 30 45 24 53 23C52 15 62 16 60 24H69Z',
      ...KING_ART.parts.slice(1),
    ],
    marks: KING_ART.marks,
  },
];

// The Alien set, for the Alien Board. Each piece stands on the same base as the classic and Ancient ones; above it,
// each keeps its chess shape, bent a little out of this world.
const ALIEN = [
  null,
  { // pawn: a wide head on a narrow chin, with slanted eyes
    parts: [
      'M67 80C66 99 57 110 49 120H101C93 110 84 99 83 80Z',
      'M56 83Q56 76 68 76H82Q94 76 94 83Q94 90 82 90H68Q56 90 56 83Z',
      'M75 80C65 80 46 60 46 44C46 28 59 19 75 19C91 19 104 28 104 44C104 60 85 80 75 80Z',
      BASE,
    ],
    marks: `<path class="mark" d="M54 45Q67 45 71 61Q57 61 54 45ZM96 45Q83 45 79 61Q93 61 96 45Z"/>`,
  },
  { // knight: a long round head, a feeler where the ears were
    parts: [
      'M55 40L43 17L49 13L64 35Z', circle(44, 14, 7.5),
      'M47 43C54 31 68 26 83 29C103 35 117 57 114 85C113 98 107 103 106 118H49C49 100 59 93 69 86C77 80 80 74 78 65C70 73 61 72 53 74C49 82 41 89 32 85C25 82 21 75 25 68L40 52Q43 47 47 43Z',
      STEP, BASE,
    ],
    marks: KNIGHT_ART.marks,
  },
  { // bishop: the classic mitre, with the set's own slanted eyes
    parts: BISHOP_ART.parts,
    marks: '<path class="mark" d="M53 68Q68 68 72 85Q56 85 53 68ZM97 68Q82 68 78 85Q94 85 97 68Z"/>',
  },
  { // rook: the classic tower, a little waisted, its battlements domed
    parts: [
      'M51 55H99C93 76 95 93 105 111H45C55 93 57 76 51 55Z',
      'M41 30Q41 20 50 20Q59 20 59 30V36H66V27Q66 17 75 17Q84 17 84 27V36H91V30Q91 20 100 20Q109 20 109 30V50Q109 59 99 59H51Q41 59 41 50Z',
      STEP, BASE,
    ],
    marks: ROOK_ART.marks,
  },
  { // queen: the pawns' own queen, a long face under a tall crown
    parts: [
      'M64 92H86L92 112H58Z',
      'M46 56L31 27L54 41L54 17L69 38L75 11L81 38L96 17L96 41L119 27L104 56Q105 60 105 65C105 80 88 103 75 103C62 103 45 80 45 65Q45 60 46 56Z',
      circle(30, 25, 7.5), circle(53, 15, 8), circle(75, 10, 8.5), circle(97, 15, 8), circle(120, 25, 7.5),
      'M49 107Q75 102 101 107Q108 109 108 115Q108 121 99 122H51Q42 121 42 115Q42 109 49 107Z',
      BASE,
    ],
    marks: '<path class="mark" d="M53 63Q68 63 72 80Q56 80 53 63ZM97 63Q82 63 78 80Q94 80 97 63Z"/>',
  },
  { // king: a ringed planet with the cross on top
    parts: [
      'M61 90H89L97 112H53Z',
      'M24.5 84.6A52 16 -14 1 1 125.5 59.4A52 16 -14 1 1 24.5 84.6Z',
      'M70 7H80V18H91V30H80V45H70V30H59V18H70Z',
      circle(75, 68, 29),
      'M24.5 84.6A52 16 -14 0 0 125.5 59.4A52 5 -14 0 1 24.5 84.6Z',
      'M49 108Q75 103 101 108Q108 110 108 115Q108 121 99 122H51Q42 121 42 115Q42 110 49 108Z',
      BASE,
    ],
  },
];

// The Mechanical set, for the Mechanical Board: the same bases again, with each shape above them cut as if it came
// off a workbench: nuts, plates, ribs and gear teeth.
const MECHANICAL = [
  null,
  { // pawn: its head is a nut
    parts: [PAWN_ART.parts[0], PAWN_ART.parts[1], 'M94.9 60.5L75 72L55.1 60.5L55.1 37.5L75 26L94.9 37.5Z', BASE],
    marks: `<path class="cut" d="${circle(75, 49, 9)}"/>`,
  },
  { // knight: the same head, with gear teeth for a mane
    parts: [
      'M51 37L53 15Q62 18 67 28L77 17Q84 22 83 32L94 36L101 29L111 39L105 47L110 55L121 53L125 66L114 70L115 80L126 84L122 97L111 95L106 112H49C49 98 59 92 69 85C77 79 80 74 78 65C70 73 61 72 53 74C49 82 41 89 32 85C25 82 21 75 25 68L42 49Q45 41 51 37Z',
      STEP, BASE,
    ],
    marks: KNIGHT_ART.marks,
  },
  { // bishop: flat sides, a bolt on top and a keyhole where the slit was
    parts: [
      'M75 28L105 60V84L93 102H57L45 84V60Z',
      'M75 11L85 17V28L75 34L65 28V17Z',
      BISHOP_ART.parts[2], STEP, BASE,
    ],
    marks: `<path class="mark" d="${circle(75, 62, 8.5)}"/><path class="mark" d="M71 65H79L83 87H67Z"/>`,
  },
  { // rook: a ribbed piston under the usual battlements
    parts: [
      'M61 54H89V112H61Z',
      ...[61, 79, 97].map((y) => `M55 ${y}H95Q101 ${y} 101 ${y + 6}Q101 ${y + 12} 95 ${y + 12}H55Q49 ${y + 12} 49 ${y + 6}Q49 ${y} 55 ${y}Z`),
      ROOK_ART.parts[1], STEP, BASE,
    ],
  },
  { // queen: a fan of gear teeth for a crown
    parts: [
      'M54 110L36.1 74L21 70.1L23.6 55.3L39.1 56.8L43.9 48.5L34.9 35.9L46.4 26.2L57.3 37.3L66.2 34L67.5 18.5L82.5 18.5L83.8 34L92.7 37.3L103.6 26.2L115.1 35.9L106.1 48.5L110.9 56.8L126.4 55.3L129 70.1L113.9 74L96 110Z',
      circle(75, 13, 8),
      QUEEN_ART.parts.at(-2), BASE,
    ],
    marks: `<path class="cut" d="${circle(75, 72, 13)}"/>`,
  },
  { // king: a whole gear with the cross on top
    parts: [
      'M62 98H88L97 114H53Z',
      'M69.7 44.5L70.5 35.3L79.5 35.3L80.3 44.5L86.8 46.6L92.9 39.6L100.2 44.9L95.5 52.9L99.5 58.4L108.5 56.4L111.3 64.9L102.8 68.6L102.8 75.4L111.3 79.1L108.5 87.6L99.5 85.6L95.5 91.1L100.2 99.1L92.9 104.4L86.8 97.4L80.3 99.5L79.5 108.7L70.5 108.7L69.7 99.5L63.2 97.4L57.1 104.4L49.8 99.1L54.5 91.1L50.5 85.6L41.5 87.6L38.7 79.1L47.2 75.4L47.2 68.6L38.7 64.9L41.5 56.4L50.5 58.4L54.5 52.9L49.8 44.9L57.1 39.6L63.2 46.6Z',
      'M70 6H80V16H90V27H80V39H70V27H60V16H70Z',
      KING_ART.parts[2], BASE,
    ],
    marks: `<path class="cut" d="${circle(75, 72, 14)}"/>`,
  },
];

// The Pirate set, for the Pirate Board: the same bases, with shapes off a ship and out of the sea above them.
const PIRATE = [
  null,
  { // pawn: its head is a little barrel
    parts: [PAWN_ART.parts[0], PAWN_ART.parts[1], 'M63 27H87Q99 38 99 49Q99 60 87 71H63Q51 60 51 49Q51 38 63 27Z', BASE],
    marks: '<path class="cut" d="M55 39Q75 44 95 39M55 58Q75 63 95 58"/>',
  },
  { // knight: a sea horse, with a fin crest and a long snout
    parts: [
      'M50 40L47 20L58 30L65 13L72 27L85 17L84 34C97 36 103 43 101 51C112 51 117 63 108 69C118 74 118 87 107 89C115 97 109 108 99 108L103 116H51C49 98 59 91 69 83C76 77 78 70 72 65C66 70 60 69 55 67L33 84Q24 90 19 83Q15 74 24 71L44 54Q43 45 50 40Z',
      STEP, BASE,
    ],
    marks: `<path class="mark" d="M48 49Q55 41 63 45Q59 53 48 49Z"/><path class="mark" d="${circle(25, 77, 2.8)}"/><path class="cut" d="M80 39C96 52 102 72 96 100"/>`,
  },
  { // bishop: a corked bottle
    parts: [
      'M68 7H82Q85 7 84 11L81 22H69L66 11Q65 7 68 7Z',
      'M66 27H84V45C85 54 105 60 105 76V95Q105 102 97 102H53Q45 102 45 95V76C45 60 65 54 66 45Z',
      'M62 19H88Q92 19 92 24Q92 29 88 29H62Q58 29 58 24Q58 19 62 19Z',
      BISHOP_ART.parts[2], STEP, BASE,
    ],
  },
  { // rook: the classic tower, its top flared like a crow's nest
    parts: [
      ROOK_ART.parts[0],
      'M37 27Q37 23 41 23H53Q57 23 57 27V36H66V25Q66 21 70 21H80Q84 21 84 25V36H93V27Q93 23 97 23H109Q113 23 113 27L109 51Q108 59 99 59H51Q42 59 41 51Z',
      STEP, BASE,
    ],
    marks: '<path class="cut" d="M41 46Q75 53 109 46"/>',
  },
  { // queen: a round belly with arms swaying up out of it, each ending in a little curl
    parts: [
      'M52 110C38 101 37 86 49 76C45 66 36 62 30 53Q45 58 56 70Q60 55 53 37Q66 52 68 70Q69 48 75 30Q81 48 82 70Q84 52 97 37Q90 55 94 70Q105 58 120 53C114 62 105 66 101 76C113 86 112 101 98 110Z',
      'M35 53.9L34.8 53.5L34.5 53.2L34.3 52.8L34.1 52.5L33.9 52.1L33.7 51.7L33.5 51.4L33.3 51L33 50.7L32.8 50.3L32.6 49.9L32.4 49.6L31.1 47.9L29.6 46.4L27.9 45.2L26.1 44.3L24.2 43.7L22.2 43.4L20.3 43.5L18.4 43.8L16.6 44.4L14.9 45.3L13.5 46.4L12.2 47.7L11.2 49.1L10.4 50.7L9.9 52.3L9.7 54L9.7 55.6L10 57.2L10.5 58.7L11.2 60.1L12.2 61.3L13.2 62.4L14.4 63.2L15.7 63.8L17.1 64.3L18.5 64.4L19.8 64.4L21.1 64.2L22.3 63.8L23.4 63.2L24.6 62.1L24.7 59.1L22.1 57.5L20.6 57.9L20.3 58L20 58.1L19.7 58.2L19.3 58.2L19 58.1L18.6 58L18.2 57.8L17.9 57.6L17.5 57.3L17.3 56.9L17 56.5L16.9 56L16.8 55.5L16.8 55L16.8 54.4L17 53.9L17.3 53.4L17.6 52.9L18 52.4L18.5 52L19.1 51.7L19.7 51.5L20.4 51.4L21.1 51.4L21.8 51.4L22.5 51.7L23.2 52L23.8 52.4L24.4 52.9L24.9 53.6L25.1 54L25.3 54.3L25.4 54.7L25.6 55.1L25.8 55.5L26 55.8L26.1 56.2L26.3 56.6L26.5 57L26.7 57.4L26.8 57.7L27 58.1Z',
      'M115 53.9L115.2 53.5L115.5 53.2L115.7 52.8L115.9 52.5L116.1 52.1L116.3 51.7L116.5 51.4L116.7 51L117 50.7L117.2 50.3L117.4 49.9L117.6 49.6L118.9 47.9L120.4 46.4L122.1 45.2L123.9 44.3L125.8 43.7L127.8 43.4L129.7 43.5L131.6 43.8L133.4 44.4L135.1 45.3L136.5 46.4L137.8 47.7L138.8 49.1L139.6 50.7L140.1 52.3L140.3 54L140.3 55.6L140 57.2L139.5 58.7L138.8 60.1L137.8 61.3L136.8 62.4L135.6 63.2L134.3 63.8L132.9 64.3L131.5 64.4L130.2 64.4L128.9 64.2L127.7 63.8L126.6 63.2L125.4 62.1L125.3 59.1L127.9 57.5L129.4 57.9L129.7 58L130 58.1L130.3 58.2L130.7 58.2L131 58.1L131.4 58L131.8 57.8L132.1 57.6L132.5 57.3L132.7 56.9L133 56.5L133.1 56L133.2 55.5L133.2 55L133.2 54.4L133 53.9L132.7 53.4L132.4 52.9L132 52.4L131.5 52L130.9 51.7L130.3 51.5L129.6 51.4L128.9 51.4L128.2 51.4L127.5 51.7L126.8 52L126.2 52.4L125.6 52.9L125.1 53.6L124.9 54L124.7 54.3L124.6 54.7L124.4 55.1L124.2 55.5L124 55.8L123.9 56.2L123.7 56.6L123.5 57L123.3 57.4L123.2 57.7L123 58.1Z',
      'M58 41.5L57.9 41.1L57.8 40.7L57.8 40.3L57.7 39.9L57.7 39.5L57.6 39.1L57.5 38.6L57.5 38.2L57.4 37.8L57.3 37.4L57.3 37L57.2 36.6L56.7 34.5L55.8 32.6L54.7 30.8L53.3 29.3L51.8 28.1L50.1 27.1L48.2 26.3L46.4 25.9L44.5 25.8L42.6 26L40.8 26.5L39.2 27.2L37.7 28.2L36.4 29.3L35.3 30.7L34.5 32.1L33.9 33.7L33.6 35.3L33.5 36.8L33.6 38.4L34 39.9L34.6 41.3L35.4 42.5L36.4 43.6L37.5 44.4L38.7 45.1L40 45.6L41.3 45.9L42.5 45.9L43.8 45.8L45.3 45.3L46.5 42.5L44.7 40.1L43.2 39.8L42.9 39.9L42.5 39.9L42.2 39.8L41.9 39.6L41.5 39.5L41.2 39.2L41 38.9L40.7 38.5L40.5 38.1L40.4 37.7L40.4 37.2L40.4 36.7L40.5 36.2L40.7 35.7L41 35.2L41.3 34.8L41.7 34.4L42.2 34.1L42.8 33.8L43.4 33.6L44.1 33.6L44.7 33.6L45.4 33.7L46.1 34L46.7 34.3L47.3 34.8L47.8 35.3L48.2 36L48.5 36.7L48.8 37.5L48.8 37.9L48.8 38.3L48.8 38.7L48.8 39.1L48.9 39.6L48.9 40L48.9 40.4L48.9 40.8L49 41.2L49 41.6L49 42.1L49 42.5Z',
      'M92 41.5L92.1 41.1L92.2 40.7L92.2 40.3L92.3 39.9L92.3 39.5L92.4 39.1L92.5 38.6L92.5 38.2L92.6 37.8L92.7 37.4L92.7 37L92.8 36.6L93.3 34.5L94.2 32.6L95.3 30.8L96.7 29.3L98.2 28.1L99.9 27.1L101.8 26.3L103.6 25.9L105.5 25.8L107.4 26L109.2 26.5L110.8 27.2L112.3 28.2L113.6 29.3L114.7 30.7L115.5 32.1L116.1 33.7L116.4 35.3L116.5 36.8L116.4 38.4L116 39.9L115.4 41.3L114.6 42.5L113.6 43.6L112.5 44.4L111.3 45.1L110 45.6L108.7 45.9L107.5 45.9L106.2 45.8L104.7 45.3L103.5 42.5L105.3 40.1L106.8 39.8L107.1 39.9L107.5 39.9L107.8 39.8L108.1 39.6L108.5 39.5L108.8 39.2L109 38.9L109.3 38.5L109.5 38.1L109.6 37.7L109.6 37.2L109.6 36.7L109.5 36.2L109.3 35.7L109 35.2L108.7 34.8L108.3 34.4L107.8 34.1L107.2 33.8L106.6 33.6L105.9 33.6L105.3 33.6L104.6 33.7L103.9 34L103.3 34.3L102.7 34.8L102.2 35.3L101.8 36L101.5 36.7L101.2 37.5L101.2 37.9L101.2 38.3L101.2 38.7L101.2 39.1L101.1 39.6L101.1 40L101.1 40.4L101.1 40.8L101 41.2L101 41.6L101 42.1L101 42.5Z',
      'M79.5 34L79.5 33.6L79.5 33.2L79.4 32.8L79.4 32.3L79.4 31.9L79.4 31.5L79.4 31.1L79.3 30.7L79.3 30.2L79.3 29.8L79.3 29.4L79.2 29L79.4 28.2L79.6 27.5L80 26.8L80.4 26.2L81 25.7L81.6 25.2L82.2 24.9L82.8 24.7L83.5 24.6L84.2 24.6L84.8 24.7L85.4 24.9L85.9 25.2L86.4 25.6L86.8 26L87.1 26.4L87.3 26.9L87.5 27.4L87.6 27.9L87.6 28.3L87.5 28.8L87.3 29.2L87.1 29.6L86.9 29.9L86.6 30.2L86.3 30.4L86 30.6L85.7 30.7L85.4 30.8L85 30.8L83.5 31.2L82 33.8L83.5 36.4L85 36.8L86.3 36.8L87.6 36.6L88.8 36.2L90 35.6L91.2 34.8L92.2 33.8L93 32.6L93.7 31.3L94.1 29.9L94.4 28.3L94.4 26.8L94.1 25.2L93.6 23.7L92.9 22.2L91.9 20.8L90.7 19.6L89.3 18.6L87.7 17.8L86 17.3L84.2 17L82.3 17L80.4 17.3L78.6 17.9L76.9 18.8L75.3 19.9L73.8 21.4L72.6 23L71.7 24.9L71.1 26.9L70.8 29L70.7 29.4L70.7 29.8L70.7 30.2L70.7 30.7L70.6 31.1L70.6 31.5L70.6 31.9L70.6 32.3L70.6 32.8L70.5 33.2L70.5 33.6L70.5 34Z',
      QUEEN_ART.parts.at(-2), BASE,
    ],
    marks: QUEEN_ART.marks,
  },
  { // king: an anchor, with its stock and shank making the cross
    parts: [
      'M67 4H83V18H98V32H83V110H67V32H52V18H67Z',
      'M17 72L44 76L35 84C42 98 56 106 75 106C94 106 108 98 115 84L106 76L133 72L128 99L122 92C113 111 96 123 75 123C54 123 37 111 28 92L22 99Z',
      BASE,
    ],
  },
];

// The Frost set, for the Frost Board: the classic shapes, hardened in the freezer.
const FROST = [
  null,
  { // pawn: a round helmet with a knob on top
    parts: [
      PAWN_ART.parts[0], PAWN_ART.parts[1],
      circle(75, 24, 6),
      'M53 58C53 40 62 28 75 28C88 28 97 40 97 58V62Q97 68 91 68H59Q53 68 53 62Z',
      BASE,
    ],
  },
  { // knight: two horns where the ears were
    parts: [
      'M68 34C69 19 82 9 103 9C91 15 85 23 86 36Z', // the far horn, sweeping back
      'M49 41C36 33 33 19 39 7C43 20 54 27 68 29Z', // the near horn, curling forward
      'M51 37Q58 27 70 27Q79 28 83 32C104 40 115 61 114 84C113 98 107 102 106 112H49C49 98 59 92 69 85C77 79 80 74 78 65C70 73 61 72 53 74C49 82 41 89 32 85C25 82 21 75 25 68L42 49Q45 41 51 37Z',
      STEP, BASE,
    ],
    marks: KNIGHT_ART.marks,
  },
  { // bishop: one tall icicle
    parts: [
      'M75 9L96 49Q108 68 100 82Q96 90 86 96V102H64V96Q54 90 50 82Q42 68 54 49Z',
      ...BISHOP_ART.parts.slice(2),
    ],
  },
  { // rook: the classic tower, its outer battlements swept out like a longship's ends
    parts: [
      ROOK_ART.parts[0],
      'M41 50V40Q41 29 30 20Q40 15 49 22H55Q59 22 59 26V36H66V25Q66 21 70 21H80Q84 21 84 25V36H91V26Q91 22 95 22H101Q110 15 120 20Q109 29 109 40V50Q109 59 99 59H51Q41 59 41 50Z',
      STEP, BASE,
    ],
    marks: ROOK_ART.marks,
  },
  { // queen: the classic crown, tipped with crystals of ice
    parts: [
      QUEEN_ART.parts[0],
      'M29 34L40 48L29 62L18 48Z', 'M52 17L64 33L52 49L40 33Z', 'M75 8L88 25L75 42L62 25Z', 'M98 17L110 33L98 49L86 33Z', 'M121 34L132 48L121 62L110 48Z',
      ...QUEEN_ART.parts.slice(6),
    ],
    marks: QUEEN_ART.marks,
  },
  { // king: a horned crown under the cross
    parts: [
      KING_ART.parts[0],
      'M54 62C36 62 22 50 20 24C30 38 42 44 60 46Z', 'M96 62C114 62 128 50 130 24C120 38 108 44 90 46Z',
      'M50 46Q75 38 100 46L106 110H44Z',
      KING_ART.parts[2], BASE,
    ],
    marks: '<path class="cut" d="M75 52V84M50 96Q75 89 100 96"/>',
  },
];

// The Impossible set, for the Impossible Board (the prize for beating Fish): the classic shapes, pulled apart and
// left hanging in the air. Each keeps its own shape; only the gap is new.
const IMPOSSIBLE = [
  null,
  { // pawn: its head floats clear of the collar
    parts: [PAWN_ART.parts[0], PAWN_ART.parts[1], circle(75, 34, 19), BASE],
  },
  { // knight: the head has come off the neck
    parts: [
      'M54 101Q80 93 111 95Q108 102 106 112H49Q50 106 54 101Z',
      'M51 37L53 15Q62 18 67 28L77 17Q84 22 83 32C101 40 113 56 114 79L77 84Q80 75 78 65C70 73 61 72 53 74C49 82 41 89 32 85C25 82 21 75 25 68L42 49Q45 41 51 37Z',
      STEP, BASE,
    ],
    marks: `<path class="mark" d="M48 49Q55 41 63 45Q59 53 48 49Z"/><path class="mark" d="${circle(33, 73, 2.8)}"/><path class="cut" d="M80 37C94 45 102 57 103 72"/>`,
  },
  { // bishop: its slit goes all the way through
    parts: [
      'M75 24C86 31 95 40 101 49L47 61C53 46 62 33 75 24Z',
      circle(75, 16, 8),
      'M43 75L106 62Q107 70 107 77C107 89 99 97 93 102H57C51 97 43 89 43 77Z',
      BISHOP_ART.parts[2], STEP, BASE,
    ],
  },
  { // rook: the battlements hover over the tower
    parts: [
      'M52 65H98C95 82 97 96 104 111H46C53 96 55 82 52 65Z',
      'M41 19Q41 15 45 15H55Q59 15 59 19V28H66V17Q66 13 70 13H80Q84 13 84 17V28H91V19Q91 15 95 15H105Q109 15 109 19V42Q109 51 99 51H51Q41 51 41 42Z',
      STEP, BASE,
    ],
  },
  { // queen: the pearls of her crown float over its points
    parts: [
      'M48 110L32 68L54 86L54 57L69 82L75 49L81 82L96 57L96 86L118 68L102 110Z',
      circle(27, 46, 9), circle(51, 34, 9.5), circle(75, 25, 10), circle(99, 34, 9.5), circle(123, 46, 9),
      ...QUEEN_ART.parts.slice(6),
    ],
    marks: QUEEN_ART.marks,
  },
  { // king: split down the middle, the cross hovering in the gap
    parts: [
      'M70 4H80Q82 4 82 6V16H91Q93 16 93 18V27Q93 29 91 29H82V74Q82 77 79 77H71Q68 77 68 74V29H59Q57 29 57 27V18Q57 16 59 16H68V6Q68 4 70 4Z',
      'M60 60C51 51 42 52 34 63C21 79 33 94 50 110H64C56 94 55 76 60 60Z',
      'M90 60C99 51 108 52 116 63C129 79 117 94 100 110H86C94 94 95 76 90 60Z',
      STEP, BASE,
    ],
  },
];

// The duck of Duck Chess: a golden rubber duck standing on the same base as the pieces. It belongs to neither side,
// so it looks the same on every board.
const DUCK_BODY = 'M50 72C40 80 36 90 42 98C50 108 64 111 78 111C102 111 118 102 122 86C124 75 122 63 116 52C110 66 100 72 88 72C76 71 66 66 50 72Z';
const DUCK_HEAD = circle(63, 54, 21);
const DUCK_BILL = 'M46 52C39 56 31 55 24 52C23 62 33 69 48 66Z';

const SETS = { impossible: IMPOSSIBLE, frost: FROST, default: PIECES, ancient: ANCIENT, alien: ALIEN, mechanical: MECHANICAL, pirate: PIRATE };
let chosen = 'default';
export function setPieces(id) {
  chosen = SETS[id] ? id : 'default';
}

const NAMES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king', 'jester'];

export function pieceName(piece) {
  const other = piece >> 4 ? ` + ${NAMES[piece >> 4]}` : '';
  return `${(piece >> 3) & 1 ? 'Black' : 'White'} ${NAMES[piece & 7]}${other}`;
}

let clips = 0; // every drawing needs its own names for its clipping shapes

// The outlines, shaded faces and details of one drawing.
function layers(art) {
  const outline = art.parts.map((d) => `<path class="edge" d="${d}"/>`).join('');
  const faces = art.parts.map((d) => {
    const id = `pc${++clips}`;
    return `<clipPath id="${id}"><path d="${d}"/></clipPath><path class="shade" d="${d}"/>
      <g clip-path="url(#${id})"><path class="lit" d="${d}" transform="translate(-10 -2)"/></g><path class="seam" d="${d}"/>`;
  }).join('');
  return `${outline}${faces}${art.marks || ''}`;
}

/* A fused piece of Fuse Chess: the smaller of the two is the body, and it wears the top of the bigger one. So a knight
   wears the queen's crown, the bishop's mitre or the rook's battlements, and a pawn the mitre, the battlements or a
   pair of the knight's ears. The tops are cut from that board's own pieces, at these heights (bishop, rook, queen). */
const BRIMS = { 3: 68, 4: 59, 5: 80 };
// The top of each board's pawn head, where a hat has to sit.
const CROWNS = { default: 29, ancient: 24, alien: 19 };
// The knight's ears as a pawn wears them: pricked ears, or whatever that board's knight has instead.
const EARS = {
  default: ['M60 44L49 10Q68 15 73 32Z', 'M90 44L101 10Q82 15 77 32Z'],
  frost: ['M62 44C44 36 40 20 48 6C50 22 62 28 74 32Z', 'M88 44C106 36 110 20 102 6C100 22 88 28 76 32Z'],
  alien: ['M64 38L47 14L53 10L72 32Z', circle(48, 11, 7), 'M86 38L103 14L97 10L78 32Z', circle(102, 11, 7)],
};

// Everything stands a touch shorter, to leave room for what is on its head.
const stoop = (scale, inner) => `<g transform="translate(75 137) scale(${scale}) translate(-75 -137)">${inner}</g>`;

function wearing(piece, set) {
  const body = piece >> 4, top = piece & 7;
  const pawn = body === 1;
  const head = CROWNS[set] ?? CROWNS.default;
  // Ears go behind the head, so that they grow out of it.
  if (pawn && top === 2) return stoop(0.9, layers({ parts: EARS[set] || EARS.default }) + layers(SETS[set][body]));
  const donor = SETS[set][top];
  const brim = BRIMS[top];
  const clip = (inner) => {
    const id = `pc${++clips}`;
    return { url: `url(#${id})`, def: `<clipPath id="${id}">${inner}</clipPath>` };
  };
  const above = clip(`<rect x="-40" y="-40" width="230" height="${brim + 40}"/>`);
  const shape = clip(donor.parts.map((d) => `<path d="${d}"/>`).join(''));
  const [x, y, lean] = pawn ? [75, head + 11, 0] : [69, 40, 10];
  const hat = `<g class="hat" transform="translate(${x} ${y}) rotate(${lean}) scale(0.72) translate(-75 ${-brim})">${above.def}${shape.def}
    <g clip-path="${above.url}">${layers(donor)}</g><path class="join" d="M-20 ${brim}H170" clip-path="${shape.url}"/></g>`;
  return stoop(pawn ? 0.86 : 0.88, layers(SETS[set][body]) + hat);
}

// `set` is the one in use unless asked otherwise: profile pictures and the logo always keep the classic pieces.
export function pieceSVG(piece, set = chosen) {
  const inner = piece >> 4 ? wearing(piece, set) : layers((piece & 7) === 7 ? JESTER_ART : SETS[set][piece & 7]);
  return `<svg class="piece-art set-${set} ${(piece >> 3) & 1 ? 'pc-b' : 'pc-w'}" viewBox="0 0 150 150" aria-hidden="true">${inner}</svg>`;
}

export function duckSVG() {
  const groups = [[DUCK_BODY, DUCK_HEAD], [DUCK_BILL], [STEP, BASE]];
  const outline = groups.flat().map((d) => `<path class="edge" d="${d}"/>`).join('');
  const face = (d) => {
    const id = `pc${++clips}`;
    return `<clipPath id="${id}"><path d="${d}"/></clipPath><path class="shade" d="${d}"/>
      <g clip-path="url(#${id})"><path class="lit" d="${d}" transform="translate(-10 -2)"/></g><path class="seam" d="${d}"/>`;
  };
  const [body, bill, base] = groups.map((group) => group.map(face).join(''));
  return `<svg class="piece-art set-duck" viewBox="0 0 150 150" aria-hidden="true">${outline}${body}<g class="bill">${bill}</g>${base}
    <path class="mark" d="${circle(59, 49, 4.8)}"/>
    <path class="glint" d="${circle(60.6, 47.2, 1.6)}"/><path class="glint" d="M68 37Q77 41 79 50Q73 44 66 41Z"/></svg>`;
}

// A snail of Immortal Snail Chess, in the colour of the king it is after. It is built like a piece: the same base,
// outline and shading, in the colours of the board you are using.
const SNAIL_STALKS = ['M95 40L102 66H112L105 36Z', 'M120 38L108 66H118L131 42Z', circle(98, 33, 9.5), circle(127, 35, 9.5)];
const SNAIL_HEAD = 'M56 111Q56 99 74 99H90Q94 96 94 88V74Q94 58 108 58Q122 58 122 74V88Q122 104 112 111Z';
const SNAIL_SHELL = circle(64, 76, 35);

export function snailSVG(color, set = chosen) {
  const parts = [...SNAIL_STALKS, SNAIL_HEAD, SNAIL_SHELL, STEP, BASE];
  const outline = parts.map((d) => `<path class="edge" d="${d}"/>`).join('');
  const faces = parts.map((d) => {
    const id = `pc${++clips}`;
    return `<clipPath id="${id}"><path d="${d}"/></clipPath><path class="shade" d="${d}"/>
      <g clip-path="url(#${id})"><path class="lit" d="${d}" transform="translate(-10 -2)"/></g><path class="seam" d="${d}"/>`;
  }).join('');
  return `<svg class="piece-art set-${set} ${color ? 'pc-b' : 'pc-w'}" viewBox="0 0 150 150" aria-hidden="true">${outline}${faces}
    <path class="mark" d="${circle(99, 32, 3.4)}${circle(128, 34, 3.4)}"/></svg>`;
}

// Hot Potato: a round, very slightly uneven potato with a lit fuse, drawn the way the pieces are (the same dark outline and a soft
// shade down the right side), but with no base: it is not a piece. It belongs to neither side.
const SPUD = 'M76 37C103 36 128 56 127 84C126 114 104 133 77 137C47 142 19 122 20 93C20 72 32 62 44 51C54 41 63 37 76 37Z';
const FLAME = 'M122 1C131 10 137 23 126 31C114 37 105 26 111 16C114 10 119 6 122 1Z';
const SPECKLES = [[46, 78, 5], [58, 113, 3.6], [68, 66, 3], [84, 100, 5.5], [98, 70, 3.4], [103, 110, 3], [40, 101, 2.6], [75, 125, 2.8]]
  .map(([x, y, r]) => circle(x, y, r)).join('');
const FUSE_LINE = 'M74 37Q73 11 111 17';

export function potatoSVG() {
  const face = (d) => {
    const id = `pc${++clips}`;
    return `<clipPath id="${id}"><path d="${d}"/></clipPath><path class="shade" d="${d}"/>
      <g clip-path="url(#${id})"><path class="lit" d="${d}" transform="translate(-10 -2)"/></g><path class="seam" d="${d}"/>`;
  };
  const outline = [SPUD, FLAME].map((d) => `<path class="edge" d="${d}"/>`).join('');
  return `<svg class="piece-art set-spud" viewBox="0 0 150 150" aria-hidden="true">
    <path class="fuse" d="${FUSE_LINE}"/><path class="wick" d="${FUSE_LINE}"/>${outline}${face(SPUD)}
    <path class="mark" d="${SPECKLES}"/><g class="flame">${face(FLAME)}</g></svg>`;
}

// The raccoon of Raccoon Chess, sitting with its ringed tail curled up beside it, on the same base as the pieces and
// drawn the way they are. It belongs to neither side.
const COON_TAIL = 'M92 140C128 142 146 118 138 90C134 74 114 73 111 87C110 96 121 98 119 107C116 118 104 116 92 114Z';
const COON_BODY = 'M44 140C32 140 30 128 35 117C39 94 52 80 72 80C92 80 105 94 109 117C114 128 112 140 100 140Z';
const COON_EARS = ['M30 50L25 17Q25 9 33 13L62 30Z', 'M114 50L119 17Q119 9 111 13L82 30Z'];
const COON_HEAD = 'M72 24C95 24 111 37 115 55L130 70Q117 72 110 79C101 92 88 98 72 98C56 98 43 92 34 79Q27 72 14 70L29 55C33 37 49 24 72 24Z';
const COON_MASK = 'M70 56C62 46 46 45 36 56C31 66 37 76 48 76C60 76 68 68 70 56ZM74 56C82 46 98 45 108 56C113 66 107 76 96 76C84 76 76 68 74 56Z';
const COON_MUZZLE = 'M55 80C58 68 64 63 72 63C80 63 86 68 89 80C86 92 58 92 55 80Z';

export function raccoonSVG() {
  const clip = (d) => {
    const id = `pc${++clips}`;
    return [id, `<clipPath id="${id}"><path d="${d}"/></clipPath>`];
  };
  const face = (d, extra = '') => {
    const [id, shape] = clip(d);
    return `${shape}<path class="shade" d="${d}"/><g clip-path="url(#${id})"><path class="lit" d="${d}" transform="translate(-10 -2)"/>${extra}</g><path class="seam" d="${d}"/>`;
  };
  const edges = (list) => list.map((d) => `<path class="edge" d="${d}"/>`).join('');
  // It is drawn a size down, to leave room for the base under it.
  const sit = (art) => `<g class="sitter" transform="translate(14.5 -3.6) scale(0.84)">${art}</g>`;
  const rings = '<path class="stripe" d="M100 135L150 135M104 104L150 122M108 80L142 92"/>';
  return `<svg class="piece-art set-coon" viewBox="0 0 150 150" aria-hidden="true">${sit(edges([COON_TAIL, COON_BODY, ...COON_EARS, COON_HEAD]))}${edges([STEP, BASE])}${sit(`${face(COON_TAIL, rings)}${face(COON_BODY)}
    ${COON_EARS.map((d) => face(d)).join('')}<path class="mark" d="M35 40L33 22L49 31ZM109 40L111 22L95 31Z"/>${face(COON_HEAD)}
    <path class="mask" d="${COON_MASK}"/><path class="muzzle" d="${COON_MUZZLE}"/>
    <path class="eye" d="${circle(52, 60, 6.5)}${circle(92, 60, 6.5)}"/><path class="mark" d="${circle(53.5, 61, 3.6)}${circle(90.5, 61, 3.6)}M64 70Q72 66 80 70Q78 79 72 79Q66 79 64 70Z"/>
    <path class="cut" d="M72 79V83M65 84Q72 89 79 84"/>`)}${face(STEP)}${face(BASE)}</svg>`;
}

// King of the Hill: a flag on a mound.
export function hillSVG() {
  return `<svg viewBox="0 0 150 150" aria-hidden="true"><g stroke="#2f5a2a" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
    <path fill="#7cbf5c" d="M10 134Q34 70 75 68Q116 70 140 134Z"/><path fill="none" stroke="#5e9a45" d="M48 118Q60 92 84 88"/>
    <path fill="none" stroke="#6b4a1f" d="M75 70V14"/><path fill="#ffc62e" stroke="#5b3f04" d="M78 16L122 30L78 46Z"/></g></svg>`;
}

