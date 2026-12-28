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
  { // knight: a long head swept back to a point, a feeler where the ears were
    parts: [
      'M55 40L43 17L49 13L64 35Z', circle(44, 14, 7.5),
      'M47 43C54 31 68 26 82 29C92 17 108 11 127 13C114 24 111 35 112 46C117 60 117 72 114 85C113 98 107 103 106 118H49C49 100 59 93 69 86C77 80 80 74 78 65C70 73 61 72 53 74C49 82 41 89 32 85C25 82 21 75 25 68L40 52Q43 47 47 43Z',
      STEP, BASE,
    ],
    marks: KNIGHT_ART.marks,
  },
  { // bishop: a rocket, nose up, with the usual slit
    parts: [
      'M56 68L35 94Q33 97 33 101V116L60 103Z', 'M94 68L115 94Q117 97 117 101V116L90 103Z',
      circle(75, 15, 8),
      'M75 19C94 33 103 56 99 80Q97 96 90 110H60Q53 96 51 80C47 56 56 33 75 19Z',
      STEP, BASE,
    ],
    marks: BISHOP_ART.marks,
  },
  { // rook: a waisted tower with three rounded pods for battlements
    parts: [
      'M54 54H96C87 76 89 98 106 120H44C61 98 63 76 54 54Z',
      'M35 29Q35 19 46 19Q57 19 58 30V37H64V27Q64 17 75 17Q86 17 86 27V37H92V30Q93 19 104 19Q115 19 115 29C115 46 110 60 97 60H53C40 60 35 46 35 29Z',
      STEP, BASE,
    ],
    marks: '<path class="cut" d="M50 58Q75 66 100 58"/>',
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
  { // rook: a crow's nest on its mast
    parts: [
      'M64 62H86L95 112H55Z',
      'M35 29Q35 25 39 25H49Q52 25 52 29V39H65V23Q65 19 69 19H81Q85 19 85 23V39H98V29Q98 25 101 25H111Q115 25 115 29L108 63Q107 68 102 68H48Q43 68 42 63Z',
      STEP, BASE,
    ],
    marks: '<path class="cut" d="M42 49Q75 56 108 49"/>',
  },
  { // queen: the classic crown, each point a tentacle curling where its ball would be
    parts: [
      'M68.8 98.4L67.5 95.7L66.2 93.1L64.8 90.5L63.5 87.8L62.2 85.2L60.9 82.6L59.6 79.9L58.3 77.3L57 74.6L55.6 72L54.3 69.4L53 66.7L51.7 64.1L50.4 61.5L49.1 58.8L47.7 56.2L46.4 53.5L45.1 50.9L43.8 48.3L42.5 45.6L41.2 43.6L39.7 41.7L38 40.1L36.1 38.8L34 37.9L31.8 37.2L29.6 36.8L27.4 36.8L25.3 37.1L23.2 37.7L21.3 38.6L19.6 39.7L18 41.1L16.7 42.6L15.7 44.3L14.9 46.1L14.4 48L14.1 49.9L14.2 51.7L14.5 53.5L15.1 55.3L15.9 56.8L16.9 58.3L18.1 59.5L19.4 60.6L20.8 61.4L22.3 62L23.9 62.3L25.4 62.5L27 62.4L28.5 62.1L29.8 61.5L31.1 60.8L32.2 60L33.2 59L34 57.9L34.5 56.6L33.5 54L30.8 53.7L29.6 54.5L29.3 54.9L28.9 55.3L28.4 55.6L27.9 55.8L27.3 56L26.7 56L26.1 56L25.5 55.9L24.9 55.8L24.4 55.5L23.8 55.1L23.4 54.7L22.9 54.2L22.6 53.6L22.3 53L22.1 52.3L22.1 51.6L22.1 50.9L22.2 50.2L22.4 49.5L22.7 48.9L23.2 48.2L23.7 47.7L24.3 47.2L25 46.8L25.7 46.5L26.5 46.3L27.3 46.2L28.1 46.2L28.9 46.4L29.7 46.7L30.5 47.1L31.2 47.6L31.8 48.2L32.3 48.8L32.8 49.6L33.7 52.4L34.6 55.2L35.5 58L36.5 60.8L37.4 63.6L38.3 66.4L39.2 69.2L40.2 72L41.1 74.8L42 77.6L42.9 80.4L43.8 83.2L44.8 86L45.7 88.8L46.6 91.6L47.5 94.4L48.4 97.2L49.4 100L50.3 102.8L51.2 105.6Z',
      'M81.2 98.4L82.5 95.7L83.8 93.1L85.2 90.5L86.5 87.8L87.8 85.2L89.1 82.6L90.4 79.9L91.7 77.3L93 74.6L94.4 72L95.7 69.4L97 66.7L98.3 64.1L99.6 61.5L100.9 58.8L102.3 56.2L103.6 53.5L104.9 50.9L106.2 48.3L107.5 45.6L108.8 43.6L110.3 41.7L112 40.1L113.9 38.8L116 37.9L118.2 37.2L120.4 36.8L122.6 36.8L124.7 37.1L126.8 37.7L128.7 38.6L130.4 39.7L132 41.1L133.3 42.6L134.3 44.3L135.1 46.1L135.6 48L135.9 49.9L135.8 51.7L135.5 53.5L134.9 55.3L134.1 56.8L133.1 58.3L131.9 59.5L130.6 60.6L129.2 61.4L127.7 62L126.1 62.3L124.6 62.5L123 62.4L121.5 62.1L120.2 61.5L118.9 60.8L117.8 60L116.8 59L116 57.9L115.5 56.6L116.5 54L119.2 53.7L120.4 54.5L120.7 54.9L121.1 55.3L121.6 55.6L122.1 55.8L122.7 56L123.3 56L123.9 56L124.5 55.9L125.1 55.8L125.6 55.5L126.2 55.1L126.6 54.7L127.1 54.2L127.4 53.6L127.7 53L127.9 52.3L127.9 51.6L127.9 50.9L127.8 50.2L127.6 49.5L127.3 48.9L126.8 48.2L126.3 47.7L125.7 47.2L125 46.8L124.3 46.5L123.5 46.3L122.7 46.2L121.9 46.2L121.1 46.4L120.3 46.7L119.5 47.1L118.8 47.6L118.2 48.2L117.7 48.8L117.2 49.6L116.3 52.4L115.4 55.2L114.5 58L113.5 60.8L112.6 63.6L111.7 66.4L110.8 69.2L109.8 72L108.9 74.8L108 77.6L107.1 80.4L106.2 83.2L105.2 86L104.3 88.8L103.4 91.6L102.5 94.4L101.6 97.2L100.6 100L99.7 102.8L98.8 105.6Z',
      'M75.4 98.7L74.8 95.5L74.1 92.3L73.5 89.2L72.9 86L72.2 82.8L71.6 79.6L70.9 76.4L70.3 73.2L69.7 70L69 66.8L68.4 63.6L67.7 60.4L67.1 57.2L66.4 54L65.8 50.8L65.2 47.6L64.5 44.4L63.9 41.2L63.2 38L62.6 34.8L61.9 32.5L60.9 30.3L59.7 28.3L58.1 26.6L56.4 25.1L54.5 23.9L52.4 23L50.3 22.4L48.1 22.2L46 22.2L43.9 22.6L41.9 23.2L40.1 24.2L38.4 25.3L37 26.7L35.8 28.2L34.8 29.9L34.1 31.6L33.7 33.5L33.5 35.3L33.6 37.1L34 38.8L34.6 40.5L35.4 42L36.5 43.3L37.6 44.5L38.9 45.5L40.4 46.2L41.8 46.7L43.3 47L44.8 47.1L46.3 47L47.7 46.6L49 46.1L50.2 45.4L51.3 44.5L52.1 43.4L51.8 40.6L49.2 39.6L47.9 40.1L47.5 40.4L47 40.7L46.4 40.8L45.9 40.9L45.3 40.9L44.7 40.8L44.1 40.7L43.6 40.4L43 40.1L42.6 39.7L42.1 39.2L41.8 38.7L41.5 38.1L41.3 37.4L41.2 36.8L41.2 36.1L41.3 35.4L41.5 34.7L41.8 34L42.2 33.4L42.7 32.9L43.3 32.4L43.9 32L44.6 31.7L45.4 31.4L46.1 31.3L46.9 31.3L47.7 31.5L48.5 31.7L49.3 32.1L50 32.5L50.6 33.1L51.2 33.8L51.6 34.5L52 35.3L52.2 36.2L52.4 39.4L52.6 42.7L52.9 45.9L53.1 49.2L53.3 52.4L53.5 55.7L53.7 59L54 62.2L54.2 65.5L54.4 68.7L54.6 72L54.8 75.2L55 78.5L55.3 81.7L55.5 85L55.7 88.2L55.9 91.5L56.1 94.7L56.4 98L56.6 101.3Z',
      'M74.6 98.7L75.2 95.5L75.9 92.3L76.5 89.2L77.1 86L77.8 82.8L78.4 79.6L79.1 76.4L79.7 73.2L80.3 70L81 66.8L81.6 63.6L82.3 60.4L82.9 57.2L83.6 54L84.2 50.8L84.8 47.6L85.5 44.4L86.1 41.2L86.8 38L87.4 34.8L88.1 32.5L89.1 30.3L90.3 28.3L91.9 26.6L93.6 25.1L95.5 23.9L97.6 23L99.7 22.4L101.9 22.2L104 22.2L106.1 22.6L108.1 23.2L109.9 24.2L111.6 25.3L113 26.7L114.2 28.2L115.2 29.9L115.9 31.6L116.3 33.5L116.5 35.3L116.4 37.1L116 38.8L115.4 40.5L114.6 42L113.5 43.3L112.4 44.5L111.1 45.5L109.6 46.2L108.2 46.7L106.7 47L105.2 47.1L103.7 47L102.3 46.6L101 46.1L99.8 45.4L98.7 44.5L97.9 43.4L98.2 40.6L100.8 39.6L102.1 40.1L102.5 40.4L103 40.7L103.6 40.8L104.1 40.9L104.7 40.9L105.3 40.8L105.9 40.7L106.4 40.4L107 40.1L107.4 39.7L107.9 39.2L108.2 38.7L108.5 38.1L108.7 37.4L108.8 36.8L108.8 36.1L108.7 35.4L108.5 34.7L108.2 34L107.8 33.4L107.3 32.9L106.7 32.4L106.1 32L105.4 31.7L104.6 31.4L103.9 31.3L103.1 31.3L102.3 31.5L101.5 31.7L100.7 32.1L100 32.5L99.4 33.1L98.8 33.8L98.4 34.5L98 35.3L97.8 36.2L97.6 39.4L97.4 42.7L97.1 45.9L96.9 49.2L96.7 52.4L96.5 55.7L96.3 59L96 62.2L95.8 65.5L95.6 68.7L95.4 72L95.2 75.2L95 78.5L94.7 81.7L94.5 85L94.3 88.2L94.1 91.5L93.9 94.7L93.6 98L93.4 101.3Z',
      'M84.4 98.6L83.7 95.1L82.9 91.6L82.2 88L81.5 84.5L80.8 80.9L80 77.4L79.3 73.9L78.6 70.3L77.8 66.8L77.1 63.3L76.4 59.7L75.6 56.2L74.9 52.7L74.2 49.1L73.5 45.6L72.7 42L72 38.5L71.3 35L70.5 31.4L69.8 27.9L69.8 27L69.9 26.1L70.2 25.3L70.5 24.5L71 23.8L71.5 23.1L72.1 22.6L72.8 22.2L73.6 21.8L74.3 21.6L75.1 21.5L75.9 21.5L76.6 21.6L77.4 21.8L78.1 22.1L78.7 22.5L79.2 23L79.7 23.6L80.1 24.2L80.3 24.8L80.5 25.5L80.6 26.1L80.6 26.8L80.5 27.5L80.3 28.1L80 28.7L79.7 29.2L79.3 29.6L78.8 30L78.3 30.3L77.8 30.6L77.2 30.7L76.6 30.8L76.1 30.8L75.5 30.7L75 30.5L73.6 30.4L71.5 32.1L71.9 34.8L73 35.6L74.2 36.2L75.6 36.5L77 36.7L78.4 36.7L79.9 36.4L81.3 35.9L82.7 35.2L84 34.3L85.1 33.2L86.1 31.9L86.9 30.5L87.5 28.9L87.9 27.2L88 25.5L87.9 23.7L87.5 22L86.9 20.2L86 18.6L84.8 17.1L83.4 15.8L81.8 14.6L80.1 13.7L78.2 13L76.1 12.7L74.1 12.6L72 12.8L69.9 13.3L67.9 14.2L66 15.3L64.3 16.7L62.8 18.4L61.5 20.3L60.5 22.4L59.8 24.6L59.4 27L59.4 29.4L59.7 33L60 36.6L60.4 40.2L60.7 43.8L61 47.4L61.3 51L61.6 54.6L61.9 58.2L62.2 61.8L62.5 65.4L62.8 69L63.1 72.6L63.4 76.2L63.7 79.8L64.1 83.4L64.4 87L64.7 90.6L65 94.2L65.3 97.8L65.6 101.4Z',
      'M48 110L36 68L54 80L66 70L75 77L84 70L96 80L114 68L102 110Z',
      QUEEN_ART.parts.at(-2), BASE,
    ],
    marks: QUEEN_ART.marks + [[43.2, 61.2, 2.5], [106.8, 61.2, 2.5], [37.6, 47.6, 2.1], [112.4, 47.6, 2.1], [59.5, 51.6, 2.5], [90.5, 51.6, 2.5], [57.4, 35.5, 2.1], [92.6, 35.5, 2.1], [69.3, 60.8, 2.6], [66.2, 39.4, 2.2]].map(([x, y, r]) => `<path class="mark" d="${circle(x, y, r)}"/>`).join(''),
  },
  { // king: an anchor, with its stock and shank making the cross
    parts: [
      'M67 4H83V18H98V32H83V110H67V32H52V18H67Z',
      'M17 72L44 76L35 84C42 98 56 106 75 106C94 106 108 98 115 84L106 76L133 72L128 99L122 92C113 111 96 123 75 123C54 123 37 111 28 92L22 99Z',
      BASE,
    ],
  },
];

const SETS = { default: PIECES, ancient: ANCIENT, alien: ALIEN, mechanical: MECHANICAL, pirate: PIRATE };
let chosen = 'default';
export function setPieces(id) {
  chosen = SETS[id] ? id : 'default';
}

const NAMES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];

export function pieceName(piece) {
  return `${piece >> 3 ? 'Black' : 'White'} ${NAMES[piece & 7]}`;
}

let clips = 0; // every drawing needs its own names for its clipping shapes

// `set` is the one in use unless asked otherwise: profile pictures and the logo always keep the classic pieces.
export function pieceSVG(piece, set = chosen) {
  const art = SETS[set][piece & 7];
  const outline = art.parts.map((d) => `<path class="edge" d="${d}"/>`).join('');
  const faces = art.parts.map((d) => {
    const id = `pc${++clips}`;
    return `<clipPath id="${id}"><path d="${d}"/></clipPath><path class="shade" d="${d}"/>
      <g clip-path="url(#${id})"><path class="lit" d="${d}" transform="translate(-10 -2)"/></g><path class="seam" d="${d}"/>`;
  }).join('');
  return `<svg class="piece-art set-${set} ${piece >> 3 ? 'pc-b' : 'pc-w'}" viewBox="0 0 150 150" aria-hidden="true">${outline}${faces}${art.marks || ''}</svg>`;
}
