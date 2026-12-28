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
  { // queen: five tentacles curling up out of the deep, with suckers down them
    parts: [
      'M68.8 99.4L67.3 98.2L65.7 97L64.3 95.7L62.8 94.4L61.4 93L59.9 91.7L58.5 90.3L57.1 88.8L55.6 87.4L54.2 85.9L52.7 84.4L51.3 82.9L49.8 81.4L48.2 79.9L46.7 78.4L45.1 76.9L43.4 75.4L41.6 73.9L39.8 72.5L37.9 71.1L35.9 69.8L33.8 68.6L31.6 67.6L29.3 66.7L26.9 65.9L24.4 65.4L21.8 65.1L19.2 65.1L16.6 65.4L14 66.1L11.5 67.2L9.1 68.6L7 70.4L5.2 72.6L3.9 75.1L3.1 77.9L2.9 80.7L3.4 83.6L4.6 86.3L6.5 88.6L9 90.2L11.8 91.1L14.8 91.1L17.6 90.1L18.5 89L18.4 86.3L15.9 85.1L14.5 85.5L13.4 85.5L12.3 85.2L11.4 84.5L10.6 83.5L10.2 82.5L10 81.3L10.2 80.1L10.5 78.9L11.2 77.8L12 76.9L13.1 76.1L14.2 75.4L15.5 75L16.9 74.7L18.3 74.6L19.7 74.7L21.2 75L22.7 75.4L24.1 76L25.5 76.7L26.9 77.5L28.3 78.4L29.6 79.5L30.9 80.6L32.2 81.9L33.4 83.2L34.6 84.5L35.8 86L37 87.4L38.1 89L39.3 90.5L40.4 92.1L41.6 93.8L42.8 95.4L43.9 97.1L45.1 98.8L46.3 100.5L47.5 102.2L48.8 103.9L50 105.6L51.3 107.4L52.6 109.1L53.9 110.8L55.2 112.6Z',
      'M81.2 99.4L82.7 98.2L84.3 97L85.7 95.7L87.2 94.4L88.6 93L90.1 91.7L91.5 90.3L92.9 88.8L94.4 87.4L95.8 85.9L97.3 84.4L98.7 82.9L100.2 81.4L101.8 79.9L103.3 78.4L104.9 76.9L106.6 75.4L108.4 73.9L110.2 72.5L112.1 71.1L114.1 69.8L116.2 68.6L118.4 67.6L120.7 66.7L123.1 65.9L125.6 65.4L128.2 65.1L130.8 65.1L133.4 65.4L136 66.1L138.5 67.2L140.9 68.6L143 70.4L144.8 72.6L146.1 75.1L146.9 77.9L147.1 80.7L146.6 83.6L145.4 86.3L143.5 88.6L141 90.2L138.2 91.1L135.2 91.1L132.4 90.1L131.5 89L131.6 86.3L134.1 85.1L135.5 85.5L136.6 85.5L137.7 85.2L138.6 84.5L139.4 83.5L139.8 82.5L140 81.3L139.8 80.1L139.5 78.9L138.8 77.8L138 76.9L136.9 76.1L135.8 75.4L134.5 75L133.1 74.7L131.7 74.6L130.3 74.7L128.8 75L127.3 75.4L125.9 76L124.5 76.7L123.1 77.5L121.7 78.4L120.4 79.5L119.1 80.6L117.8 81.9L116.6 83.2L115.4 84.5L114.2 86L113 87.4L111.9 89L110.7 90.5L109.6 92.1L108.4 93.8L107.2 95.4L106.1 97.1L104.9 98.8L103.7 100.5L102.5 102.2L101.2 103.9L100 105.6L98.7 107.4L97.4 109.1L96.1 110.8L94.8 112.6Z',
      'M77.2 101.5L76.1 98.7L75.1 95.9L74.1 93.1L73.1 90.3L72.1 87.4L71 84.6L70 81.8L68.9 78.9L67.9 76L66.7 73.2L65.5 70.3L64.3 67.5L63 64.6L61.6 61.8L60.1 58.9L58.5 56.1L56.7 53.4L54.9 50.7L52.8 48.1L50.6 45.6L48.2 43.2L45.7 40.9L42.9 38.9L39.9 37.1L36.7 35.6L33.4 34.4L29.9 33.6L26.3 33.3L22.7 33.4L19 34.1L15.6 35.4L12.3 37.3L9.5 39.7L7.1 42.7L5.4 46.1L4.5 49.9L4.6 53.7L5.6 57.5L7.5 60.9L10.4 63.5L13.9 65.3L17.8 65.8L21.7 65.1L25.1 63L25.7 61.7L24.9 59.1L22.2 58.6L21 59.3L19.1 59.9L17.1 59.9L15.2 59.2L13.7 57.9L12.5 56.3L11.8 54.4L11.7 52.3L12 50.3L12.9 48.4L14.1 46.7L15.7 45.2L17.5 44.1L19.5 43.3L21.7 42.8L23.9 42.7L26.2 42.9L28.5 43.4L30.7 44.2L32.8 45.2L34.8 46.5L36.8 48L38.6 49.7L40.3 51.5L41.9 53.5L43.4 55.6L44.7 57.8L46 60.1L47.2 62.5L48.3 65L49.3 67.5L50.2 70.1L51.1 72.7L51.9 75.4L52.7 78.1L53.4 80.9L54.1 83.6L54.8 86.4L55.5 89.2L56.1 92.1L56.7 94.9L57.3 97.8L57.9 100.7L58.4 103.5L58.8 106.5Z',
      'M72.8 101.5L73.9 98.7L74.9 95.9L75.9 93.1L76.9 90.3L77.9 87.4L79 84.6L80 81.8L81.1 78.9L82.1 76L83.3 73.2L84.5 70.3L85.7 67.5L87 64.6L88.4 61.8L89.9 58.9L91.5 56.1L93.3 53.4L95.1 50.7L97.2 48.1L99.4 45.6L101.8 43.2L104.3 40.9L107.1 38.9L110.1 37.1L113.3 35.6L116.6 34.4L120.1 33.6L123.7 33.3L127.3 33.4L131 34.1L134.4 35.4L137.7 37.3L140.5 39.7L142.9 42.7L144.6 46.1L145.5 49.9L145.4 53.7L144.4 57.5L142.5 60.9L139.6 63.5L136.1 65.3L132.2 65.8L128.3 65.1L124.9 63L124.3 61.7L125.1 59.1L127.8 58.6L129 59.3L130.9 59.9L132.9 59.9L134.8 59.2L136.3 57.9L137.5 56.3L138.2 54.4L138.3 52.3L138 50.3L137.1 48.4L135.9 46.7L134.3 45.2L132.5 44.1L130.5 43.3L128.3 42.8L126.1 42.7L123.8 42.9L121.5 43.4L119.3 44.2L117.2 45.2L115.2 46.5L113.2 48L111.4 49.7L109.7 51.5L108.1 53.5L106.6 55.6L105.3 57.8L104 60.1L102.8 62.5L101.7 65L100.7 67.5L99.8 70.1L98.9 72.7L98.1 75.4L97.3 78.1L96.6 80.9L95.9 83.6L95.2 86.4L94.5 89.2L93.9 92.1L93.3 94.9L92.7 97.8L92.1 100.7L91.6 103.5L91.2 106.5Z',
      'M87 105.1L86.3 101.8L85.8 98.4L85.2 95.1L84.7 91.7L84.2 88.4L83.8 85.1L83.3 81.8L82.9 78.5L82.5 75.2L82.1 71.9L81.8 68.7L81.5 65.4L81.3 62.2L81.2 59L81.2 55.9L81.3 52.7L81.5 49.6L81.8 46.6L82.3 43.6L82.9 40.6L83.7 37.8L84.6 35L85.8 32.3L87.2 29.8L88.8 27.4L90.5 25.3L92.5 23.4L94.7 21.7L97.1 20.4L99.5 19.4L102.1 18.8L104.7 18.6L107.3 18.9L109.7 19.7L112 20.9L113.8 22.6L115.3 24.6L116.2 26.9L116.5 29.4L116.1 31.8L115.1 34L113.4 35.7L111.2 36.9L108.8 37.2L107.4 37.1L105.3 38.9L105.8 41.6L107 42.4L111.3 42.6L115.5 41.4L119.1 38.8L121.6 35.3L123.1 31.2L123.3 26.9L122.4 22.6L120.5 18.8L117.7 15.5L114.4 12.9L110.5 11.1L106.5 10.1L102.3 9.8L98.2 10.2L94.2 11.2L90.4 12.8L87 14.8L83.8 17.3L80.9 20L78.4 23.1L76.2 26.3L74.2 29.7L72.6 33.1L71.2 36.7L70.1 40.3L69.2 43.9L68.4 47.5L67.8 51.2L67.4 54.8L67 58.4L66.8 62L66.7 65.5L66.6 69.1L66.6 72.6L66.6 76.1L66.6 79.5L66.7 83L66.8 86.4L66.8 89.8L66.9 93.3L67 96.7L67.1 100.1L67.1 103.5L67 106.9Z',
      'M46 116C46 96 58 88 75 88C92 88 104 96 104 116Z',
      QUEEN_ART.parts.at(-2), BASE,
    ],
    marks: [[72.3,82.6,3], [71.9,58.6,2.7], [76.4,34.7,2.3], [88.9,17.7,2], [61.9,74.9,2.6], [51.4,53.1,2.2], [35.4,38.9,1.9], [46.2,84.5,2.4], [31.9,72,2], [88.1,74.9,2.6], [98.6,53.1,2.2], [114.6,38.9,1.9], [103.8,84.5,2.4], [118.1,72,2]].map(([x, y, r]) => `<path class="mark" d="${circle(x, y, r)}"/>`).join(''),
  },
  { // king: an anchor, its stock and shank making the cross
    parts: [
      'M68 3H82V13H93V26H82V40H68V26H57V13H68Z',
      circle(75, 48, 13),
      circle(43, 65, 7.5), circle(107, 65, 7.5), 'M43 59H107V71H43Z',
      'M66 56H84V112H66Z',
      'M16 86L41 70L47 90L39 89C44 101 57 108 75 108C93 108 106 101 111 89L103 90L109 70L134 86L126 89C119 110 100 122 75 122C50 122 31 110 24 89Z',
      BASE,
    ],
    marks: `<path class="mark" d="${circle(75, 48, 5.5)}"/>`,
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
