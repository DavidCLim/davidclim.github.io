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

// The Schoolhouse set: short, chunky, rounded pieces like a classroom's wooden set. Nothing is added to them: only
// the shapes differ.
const PILL = 'M43 118H107Q120 118 120 128Q120 138 107 138H43Q30 138 30 128Q30 118 43 118Z';
const SCHOOL = [
  null,
  { // pawn: a big round head on a dome
    parts: ['M47 122C47 93 58 74 75 74C92 74 103 93 103 122Z', circle(75, 56, 25), PILL],
    light: 'M58 52Q60 40 71 38M57 112Q59 98 65 91',
  },
  { // knight: a round-nosed horse with stubby ears
    parts: [
      'M55 37Q52 15 64 14Q75 14 77 31Q85 16 94 21Q101 28 92 40C111 50 118 68 116 87C114 103 108 110 107 122H45C45 103 56 97 68 91C77 86 80 80 77 73C70 79 61 80 53 80C50 93 37 97 29 90C19 82 19 69 28 61L43 48Q47 41 55 37Z',
      PILL,
    ],
    light: 'M29 72Q29 66 34 62L47 50M57 112Q61 104 72 98',
    marks: `<path class="mark" d="${circle(58, 53, 6.5)}"/><path class="mark" d="${circle(33, 76, 3.6)}"/><path class="cut" d="M94 52C105 67 106 86 101 103"/>`,
  },
  { // bishop: an egg with a knob on top
    parts: ['M75 30C96 39 110 62 110 83C110 108 94 122 75 122C56 122 40 108 40 83C40 62 54 39 75 30Z', circle(75, 23, 12), PILL],
    light: 'M51 82Q52 62 67 48M69 21Q71 16 76 16',
    marks: '<path class="cut" d="M90 58L70 80M52 104Q75 96 98 104"/>',
  },
  { // rook: a squat tower with round battlements
    parts: [
      'M47 62H103Q101 96 110 122H40Q49 96 47 62Z',
      'M34 36Q34 25 45 25Q56 25 56 36V42H64V34Q64 23 75 23Q86 23 86 34V42H94V36Q94 25 105 25Q116 25 116 36V56Q116 68 104 68H46Q34 68 34 56Z',
      PILL,
    ],
    light: 'M41 38Q41 32 45 32M41 46V55M59 80Q59 98 54 111',
  },
  { // queen: a crown of five round puffs
    parts: [
      'M47 122L31 62Q75 46 119 62L103 122Z',
      circle(33, 58, 13), circle(117, 58, 13), circle(52, 44, 14), circle(98, 44, 14), circle(75, 36, 16),
      PILL,
    ],
    light: 'M27 55Q28 50 33 49M45 41Q47 35 53 35M66 33Q68 25 76 25M50 82L57 108',
    marks: '<path class="cut" d="M53 104Q75 97 97 104"/>',
  },
  { // king: a rounded cross on a wide dome
    parts: [
      'M66 14Q66 6 75 6Q84 6 84 14V19H90Q98 19 98 28Q98 37 90 37H84V52H66V37H60Q52 37 52 28Q52 19 60 19H66Z',
      'M75 45C105 45 124 61 120 84C117 100 105 107 102 122H48C45 107 33 100 30 84C26 61 45 45 75 45Z',
      PILL,
    ],
    light: 'M39 78Q37 60 56 53M61 26H66',
    marks: '<path class="cut" d="M75 60V86M53 105Q75 97 97 105"/>',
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
