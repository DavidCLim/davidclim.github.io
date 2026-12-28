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
  { // queen: a crown of curling tentacles, a sucker on the tip of each
    parts: [
      'M52 108C49 92 31 80 25 50C35 58 41 68 51 71C47 57 39 43 45 28C55 38 57 53 64 63C66 48 63 32 75 16C87 32 84 48 86 63C93 53 95 38 105 28C111 43 103 57 99 71C109 68 115 58 125 50C119 80 101 92 98 108Z',
      circle(24, 47, 8), circle(44, 26, 8.5), circle(75, 14, 9), circle(106, 26, 8.5), circle(126, 47, 8),
      QUEEN_ART.parts.at(-2), BASE,
    ],
    marks: `<path class="mark" d="${circle(62, 87, 3.6)}"/><path class="mark" d="${circle(75, 81, 4.4)}"/><path class="mark" d="${circle(88, 87, 3.6)}"/>`,
  },
  { // king: a ship's wheel, with the cross where the top handle would be
    parts: [
      'M63 92H87L95 114H55Z',
      'M36 64H114V72H36Z',
      'M48.2 39.3L53.8 33.7L106.8 86.7L101.2 92.3Z', 'M96.2 33.7L101.8 39.3L48.8 92.3L43.2 86.7Z',
      circle(36, 68, 7), circle(114, 68, 7), circle(48.5, 41.5, 7), circle(101.5, 41.5, 7), circle(48.5, 94.5, 7), circle(101.5, 94.5, 7),
      'M70 4H80V14H90V24H80V44H70V24H60V14H70Z',
      circle(75, 68, 29),
      KING_ART.parts[2], BASE,
    ],
    marks: `<path class="cut" d="${circle(75, 68, 17)}"/><path class="cut" d="M75 51V85M58 68H92M63 56L87 80M87 56L63 80"/><path class="mark" d="${circle(75, 68, 6)}"/>`,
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
