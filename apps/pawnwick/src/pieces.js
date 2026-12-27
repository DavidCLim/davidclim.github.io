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

// The Ancient set, for the Ancient Board. Every piece is a dinosaur that suits its job, standing on the usual chess
// base and keeping the outline a player already reads: a small round pawn, a head in profile for the knight, a
// pointed bishop, a rook with battlements, a many-pointed queen and a king with a cross.
const STALK = 'M55 96H95L105 112H45Z';
const ANCIENT = [
  null,
  { // pawn: a hatchling, still in its egg
    parts: [
      'M63 88C63 101 50 107 44 122H106C100 107 87 101 87 88Z',
      'M75 18C92 18 99 32 97 48C95 64 88 72 75 72C62 72 55 64 53 48C51 32 58 18 75 18Z',
      'M48 60L57 69L66 59L75 68L84 59L93 69L102 60C104 82 93 94 75 94C57 94 46 82 48 60Z',
      BASE,
    ],
    light: 'M60 36Q64 25 74 23M55 74Q58 85 66 89',
    marks: `<path class="mark" d="${circle(71, 55, 2.2)}"/><path class="mark" d="${circle(79, 55, 2.2)}"/>`,
    eyes: [[64, 41, 7.5], [86, 41, 7.5]],
  },
  { // knight: a raptor, crested, with its jaws open
    parts: [
      'M25 56C29 45 43 40 57 39C62 30 70 24 80 26L87 10L93 30L108 17L106 40L123 36L111 55C119 72 117 96 106 112H52C52 101 59 94 69 89C60 91 47 91 38 87C31 84 32 77 40 77L73 72L32 67C25 66 23 62 25 56Z',
      STEP, BASE,
    ],
    light: 'M32 55Q41 46 55 45M60 106Q64 99 75 92',
    teeth: 'M36 68L40 78L45 69ZM49 69L53 78L58 70ZM45 77L49 68L53 76Z',
    marks: `<path class="mark" d="${circle(35, 53, 3)}"/><path class="cut" d="M58 39Q72 37 82 46M88 40C100 54 106 74 102 96"/>`,
    eyes: [[69, 50, 7]],
  },
  { // bishop: a pterodactyl with its wings folded round it, which makes the bishop's pointed shape
    parts: [
      'M75 30C96 46 112 72 108 92C106 103 98 108 90 110H60C52 108 44 103 42 92C38 72 54 46 75 30Z',
      'M75 50C63 46 58 36 62 27C65 19 76 17 99 3C90 17 90 24 89 30C88 42 83 48 75 50Z',
      'M67 37Q75 33 83 37L77 68Q75 72 73 68Z',
      STEP, BASE,
    ],
    light: 'M50 82Q51 68 60 56M70 23Q77 18 85 13',
    marks: '<path class="cut" d="M75 44V58M57 56C66 70 68 90 58 104M93 56C84 70 82 90 92 104M57 56L47 60M93 56L103 60"/>',
    eyes: [[68, 31, 5.5], [82, 31, 5.5]],
  },
  { // rook: a triceratops, whose frill is the battlements
    parts: [
      'M33 22H49V33H63V19H87V33H101V22H117V34C117 60 108 78 96 86H54C42 78 33 60 33 34Z',
      STALK,
      'M53 56Q75 44 97 56L92 90Q87 108 75 110Q63 108 58 90Z',
      'M57 62C45 55 39 42 41 27C49 40 60 44 69 54Z',
      'M93 62C105 55 111 42 109 27C101 40 90 44 81 54Z',
      'M68 88L75 63L82 88Q75 92 68 88Z',
      STEP, BASE,
    ],
    light: 'M39 37Q39 55 47 68',
    marks: '<path class="cut" d="M63 96Q75 90 87 96"/>',
    eyes: [[62, 71, 6], [88, 71, 6]],
  },
  { // queen: a dilophosaurus with its frill fanned out into a crown
    parts: [
      'M18 40L47 50L42 18L64 37L75 6L86 37L108 18L103 50L132 40C130 72 114 94 96 100H54C36 94 20 72 18 40Z',
      STALK,
      'M75 40C89 40 95 51 92 63L86 90Q83 102 75 102Q67 102 64 90L58 63C55 51 61 40 75 40Z',
      'M64 49C57 40 59 31 68 26C67 36 70 41 74 45Z',
      'M86 49C93 40 91 31 82 26C83 36 80 41 76 45Z',
      BASE,
    ],
    light: 'M26 49Q29 68 42 81M64 62L69 83',
    teeth: 'M67 86L70 95L74 87ZM76 87L80 95L83 86Z',
    marks: `<path class="cut" d="M28 48L54 66M48 29L60 42M75 17V34M102 29L90 42M122 48L96 66"/><path class="mark" d="${circle(71, 79, 2.2)}"/><path class="mark" d="${circle(79, 79, 2.2)}"/>`,
    eyes: [[66, 60, 6], [84, 60, 6]],
  },
  { // king: tyrannosaurus rex, head on, crowned with a cross of bone
    parts: [
      'M69 17C60 20 59 9 67 10C65 1 74 -2 75 5C76 -2 85 1 83 10C91 9 90 20 81 17V20H90C88 12 98 11 97 19C105 20 105 26 97 27C98 35 88 34 90 27H81V46H69V27H60C62 34 52 35 53 27C45 26 45 20 53 19C52 11 62 12 60 20H69Z',
      'M75 36C85 36 92 39 96 45C108 41 118 50 114 60C112 65 108 68 106 70L111 96C108 108 94 112 75 112C56 112 42 108 39 96L44 70C42 68 38 65 36 60C32 50 42 41 54 45C58 39 65 36 75 36Z',
      STEP, BASE,
    ],
    light: 'M41 54Q44 47 52 48M73 24V12',
    marks: `<path class="mark" d="M45 82Q75 74 105 82L102 101Q75 108 48 101Z"/><path class="cut" d="M42 50L66 61M108 50L84 61M64 45Q62 62 58 72M86 45Q88 62 92 72"/><path class="mark" d="${circle(68, 72, 2.6)}"/><path class="mark" d="${circle(82, 72, 2.6)}"/>`,
    teeth: 'M46 82L52 95L58 80L65 93L72 78L75 84L78 78L85 93L92 80L98 95L104 82Q75 74 46 82ZM54 102L60 92L66 104ZM84 104L90 92L96 102Z',
    eyes: [[54, 60, 6.5], [96, 60, 6.5]],
  },
];

const SETS = { default: PIECES, ancient: ANCIENT };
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
  // Amber eyes with a slit pupil.
  const eyes = (art.eyes || []).map(([x, y, r]) => `<circle class="eye" cx="${x}" cy="${y}" r="${r}"/><ellipse class="pupil" cx="${x}" cy="${y}" rx="${r * 0.3}" ry="${r * 0.82}"/>`).join('');
  const teeth = art.teeth ? `<path class="tooth" d="${art.teeth}"/>` : '';
  return `<svg class="piece-art set-${set} ${piece >> 3 ? 'pc-b' : 'pc-w'}" viewBox="0 0 150 150" aria-hidden="true">${outline}${faces}<path class="shine" d="${art.light}"/>${art.marks || ''}${eyes}${teeth}</svg>`;
}
