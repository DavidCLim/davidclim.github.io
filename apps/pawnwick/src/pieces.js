// Original artwork: the chess pieces, drawn on a 150 x 150 square in the classic rounded tournament shapes.
// A piece is a few parts stacked back to front. All the outlines are drawn first, so parts that touch melt
// into one shape; each part then has its own soft shade down the right side, and black pieces catch light.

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
    light: 'M62 45Q65 35 75 33M54 115Q58 104 65 97',
  },
  { // knight: our own head, with a long nose and two pricked ears
    parts: [
      'M51 37L53 15Q62 18 67 28L77 17Q84 22 83 32C104 40 115 61 114 84C113 98 107 102 106 112H49C49 98 59 92 69 85C77 79 80 74 78 65C70 73 61 72 53 74C49 82 41 89 32 85C25 82 21 75 25 68L42 49Q45 41 51 37Z',
      STEP, BASE,
    ],
    light: 'M31 68L45 52Q50 41 58 37M58 104Q62 97 72 90',
    marks: `<path class="mark" d="M48 49Q55 41 63 45Q59 53 48 49Z"/><path class="mark" d="${circle(33, 73, 2.8)}"/><path class="cut" d="M80 37C98 47 105 66 102 89"/>`,
  },
  { // bishop
    parts: [
      'M75 29C93 43 107 60 107 77C107 89 99 97 93 102H57C51 97 43 89 43 77C43 60 57 43 75 29Z',
      circle(75, 22, 9),
      'M56 99Q75 95 94 99Q99 101 99 106Q99 112 92 112H58Q51 112 51 106Q51 101 56 99Z',
      STEP, BASE,
    ],
    light: 'M52 76Q53 61 68 46M71 20Q72 17 75 17',
    marks: '<path class="cut" d="M88 49L71 70"/>',
  },
  { // rook
    parts: [
      'M51 55H99C96 75 98 92 104 111H46C52 92 54 75 51 55Z',
      'M41 27Q41 23 45 23H55Q59 23 59 27V36H66V25Q66 21 70 21H80Q84 21 84 25V36H91V27Q91 23 95 23H105Q109 23 109 27V50Q109 59 99 59H51Q41 59 41 50Z',
      STEP, BASE,
    ],
    light: 'M47 29V49M60 68Q61 87 56 103',
    marks: '<path class="cut" d="M53 60H97"/>',
  },
  { // queen
    parts: [
      'M48 110L30 53L54 76L53 37L69 72L75 30L81 72L97 37L96 76L120 53L102 110Z',
      circle(29, 48, 9), circle(52, 33, 9.5), circle(75, 25, 10), circle(98, 33, 9.5), circle(121, 48, 9),
      'M49 107Q75 102 101 107Q108 109 108 115Q108 121 99 122H51Q42 121 42 115Q42 109 49 107Z',
      BASE,
    ],
    light: 'M24 46Q25 43 29 43M47 31Q48 28 52 28M70 22Q71 19 75 19M57 89L63 103',
    marks: '<path class="cut" d="M52 97Q75 91 98 97"/>',
  },
  { // king
    parts: [
      'M70 7H80Q82 7 82 9V18H91Q93 18 93 20V29Q93 31 91 31H82V46H68V31H59Q57 31 57 29V20Q57 18 59 18H68V9Q68 7 70 7Z',
      'M75 46C83 37 104 37 116 49C129 66 117 87 100 110H50C33 87 21 66 34 49C46 37 67 37 75 46Z',
      'M49 107Q75 102 101 107Q108 109 108 115Q108 121 99 122H51Q42 121 42 115Q42 109 49 107Z',
      BASE,
    ],
    light: 'M37 67Q35 52 50 47M62 27V23H71V13',
    marks: '<path class="cut" d="M75 52V84M50 96Q75 89 100 96"/>',
  },
];

// The Ancient set, for the Ancient Board: the classic pieces, each with one small prehistoric touch. They stay chess
// pieces first, so what is what never needs a second look.
const [, PAWN_ART, KNIGHT_ART, BISHOP_ART, ROOK_ART, QUEEN_ART, KING_ART] = PIECES;
const ANCIENT = [
  null,
  { // pawn: its head is an egg, just beginning to crack
    parts: [PAWN_ART.parts[0], PAWN_ART.parts[1], 'M75 24C88 24 96 43 96 54C96 66 86 73 75 73C64 73 54 66 54 54C54 43 62 24 75 24Z', BASE],
    light: PAWN_ART.light,
    marks: '<path class="cut" d="M57 49L66 44L74 52L84 45L93 50"/>',
  },
  { // knight: a ridge of small plates down its neck
    parts: ['M94 43L113 41L106 57Z', 'M107 60L125 62L114 76Z', 'M112 80L128 87L113 97Z', ...KNIGHT_ART.parts],
    light: KNIGHT_ART.light,
    marks: KNIGHT_ART.marks,
  },
  { // bishop: a claw where the bead was
    parts: [BISHOP_ART.parts[0], 'M66 32C65 19 74 9 88 8C81 15 81 22 84 32Z', ...BISHOP_ART.parts.slice(2)],
    light: 'M52 76Q53 61 68 46M71 25Q72 18 78 13',
    marks: BISHOP_ART.marks,
  },
  { // rook: a three-toed footprint
    parts: ROOK_ART.parts,
    light: ROOK_ART.light,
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
    light: 'M57 89L63 103',
    marks: QUEEN_ART.marks,
  },
  { // king: its cross is made of bone
    parts: [
      'M69 21C60 24 59 13 67 14C65 5 74 2 75 9C76 2 85 5 83 14C91 13 90 24 81 21V24H90C88 16 98 15 97 23C105 24 105 30 97 31C98 39 88 38 90 31H81V46H69V31H60C62 38 52 39 53 31C45 30 45 24 53 23C52 15 62 16 60 24H69Z',
      ...KING_ART.parts.slice(1),
    ],
    light: 'M37 67Q35 52 50 47M73 40V30',
    marks: KING_ART.marks,
  },
];

// The Schoolhouse set: chess pieces cut like the shapes in a geometry class (cones, blocks and straight edges), on a
// flat slab. Nothing is added to them: only the shapes differ.
const SLAB = 'M34 123H116Q119 123 119 126V134Q119 137 116 137H34Q31 137 31 134V126Q31 123 34 123Z';
const PLINTH = 'M46 106H104L109 123H41Z';
const SCHOOL = [
  null,
  { // pawn: a ball on a cone
    parts: ['M75 56L104 123H46Z', circle(75, 48, 21), SLAB],
    light: 'M62 45Q64 34 75 32M68 89L57 115',
  },
  { // knight: a head in straight cuts
    parts: ['M49 40L54 13L68 30L81 15L87 34L107 52L115 82L107 112H49L57 93L77 78L74 66L54 74L42 89L23 78V67L43 45Z', PLINTH, SLAB],
    light: 'M30 69L48 48L57 42M61 103L65 94L76 86',
    marks: `<path class="mark" d="M47 51L57 44L64 50L55 55Z"/><path class="mark" d="M29 71H35V77H29Z"/><path class="cut" d="M85 41L101 58L106 82L101 101"/>`,
  },
  { // bishop: a long diamond with a square-set point
    parts: ['M75 28L105 72L90 110H60L45 72Z', 'M75 9L86 21L75 33L64 21Z', PLINTH, SLAB],
    light: 'M54 70L70 45M71 19L75 15',
    marks: '<path class="cut" d="M90 56L70 76"/>',
  },
  { // rook: blocks stacked
    parts: ['M51 56H99V112H51Z', 'M39 24H57V37H66V24H84V37H93V24H111V60H39Z', PLINTH, SLAB],
    light: 'M46 31V52M58 67V99',
    marks: '<path class="cut" d="M54 60H96"/>',
  },
  { // queen: five sharp points
    parts: ['M49 110L23 41L52 68L54 27L68 63L75 15L82 63L96 27L98 68L127 41L101 110Z', PLINTH, SLAB],
    light: 'M32 52L52 100M57 40L58 62',
    marks: '<path class="cut" d="M53 96H97"/>',
  },
  { // king: a plain cross on a many-sided body
    parts: [
      'M68 7H82V19H93V32H82V48H68V32H57V19H68Z',
      'M39 53L60 44L75 53L90 44L111 53L116 69L99 110H51L34 69Z',
      PLINTH, SLAB,
    ],
    light: 'M41 66L43 59L58 51M62 23H72V13',
    marks: '<path class="cut" d="M75 57V85M55 96H95"/>',
  },
];

const SETS = { default: PIECES, school: SCHOOL, ancient: ANCIENT };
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
  return `<svg class="piece-art set-${set} ${piece >> 3 ? 'pc-b' : 'pc-w'}" viewBox="0 0 150 150" aria-hidden="true">${outline}${faces}<path class="shine" d="${art.light}"/>${art.marks || ''}</svg>`;
}
