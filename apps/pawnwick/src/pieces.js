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

// The Alien set, for the Alien Board. Every piece stands on a flying saucer; above it, each keeps its chess shape,
// bent a little out of this world.
const SAUCER = 'M27 129C38 119 56 116 75 116C94 116 112 119 123 129C112 138 94 141 75 141C56 141 38 138 27 129Z';
const HULL = '<path class="cut" d="M36 129Q75 137 114 129"/>';
const ALIEN = [
  null,
  { // pawn: a wide head on a narrow chin, with slanted eyes
    parts: [
      'M67 80C66 99 57 110 49 120H101C93 110 84 99 83 80Z',
      'M56 83Q56 76 68 76H82Q94 76 94 83Q94 90 82 90H68Q56 90 56 83Z',
      'M75 80C65 80 46 60 46 44C46 28 59 19 75 19C91 19 104 28 104 44C104 60 85 80 75 80Z',
      SAUCER,
    ],
    marks: `<path class="mark" d="M54 45Q67 45 71 61Q57 61 54 45ZM96 45Q83 45 79 61Q93 61 96 45Z"/>${HULL}`,
  },
  { // knight: a long head swept back to a point, a feeler where the ears were
    parts: [
      'M55 40L43 17L49 13L64 35Z', circle(44, 14, 7.5),
      'M47 43C54 31 68 26 82 29C92 17 108 11 127 13C114 24 111 35 112 46C117 60 117 72 114 85C113 98 107 103 106 118H49C49 100 59 93 69 86C77 80 80 74 78 65C70 73 61 72 53 74C49 82 41 89 32 85C25 82 21 75 25 68L40 52Q43 47 47 43Z',
      SAUCER,
    ],
    marks: `<path class="mark" d="M46 53Q55 39 71 43Q64 58 46 53Z"/><path class="mark" d="${circle(33, 73, 2.8)}"/><path class="cut" d="M84 34C99 47 106 68 102 91"/>${HULL}`,
  },
  { // bishop: a drop-shaped dome with an orb on a stalk, and one slanted window
    parts: [
      'M72 34L71 15H79L78 34Z', circle(75, 13, 8.5),
      'M75 27C85 42 108 58 108 78C108 92 95 101 90 105H60C55 101 42 92 42 78C42 58 65 42 75 27Z',
      'M54 103Q75 98 96 103Q102 105 102 110Q102 116 93 116H57Q48 116 48 110Q48 105 54 103Z',
      'M58 114H92L98 121H52Z',
      SAUCER,
    ],
    marks: `<path class="mark" d="M90 55Q89 77 63 82Q67 60 90 55Z"/>${HULL}`,
  },
  { // rook: a waisted tower with three rounded pods for battlements
    parts: [
      'M54 54H96C87 76 89 98 106 120H44C61 98 63 76 54 54Z',
      'M35 29Q35 19 46 19Q57 19 58 30V37H64V27Q64 17 75 17Q86 17 86 27V37H92V30Q93 19 104 19Q115 19 115 29C115 46 110 60 97 60H53C40 60 35 46 35 29Z',
      SAUCER,
    ],
    marks: `<path class="cut" d="M50 58Q75 66 100 58"/>${HULL}`,
  },
  { // queen: the points of her crown curl like feelers
    parts: [
      'M51 118C47 96 36 76 27 52C41 56 50 68 56 77C57 62 51 48 48 37C62 44 68 60 69 73C73 58 72 43 75 27C78 43 77 58 81 73C82 60 88 44 102 37C99 48 93 62 94 77C100 68 109 56 123 52C114 76 103 96 99 118Z',
      circle(28, 50, 9), circle(49, 34, 9.5), circle(75, 23, 10.5), circle(101, 34, 9.5), circle(122, 50, 9),
      'M49 108Q75 103 101 108Q108 110 108 115Q108 121 99 122H51Q42 121 42 115Q42 110 49 108Z',
      SAUCER,
    ],
    marks: `<path class="cut" d="M52 98Q75 91 98 98"/>${HULL}`,
  },
  { // king: orbs at the ends of his cross, and a ring round him like a planet's
    parts: [
      'M70 16H80V48H70Z', 'M59 23H91V32H59Z', circle(75, 13, 7.5), circle(57, 27.5, 7.5), circle(93, 27.5, 7.5),
      'M75 43C99 43 116 57 116 76C116 91 103 98 99 120H51C47 98 34 91 34 76C34 57 51 43 75 43Z',
      'M17 73C28 85 50 91 75 91C100 91 122 85 133 73C136 90 110 106 75 106C40 106 14 90 17 73Z',
      SAUCER,
    ],
    marks: `<path class="cut" d="M75 56V80"/>${HULL}`,
  },
];

const SETS = { default: PIECES, ancient: ANCIENT, alien: ALIEN };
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
