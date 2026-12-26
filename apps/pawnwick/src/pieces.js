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

const NAMES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];

export function pieceName(piece) {
  return `${piece >> 3 ? 'Black' : 'White'} ${NAMES[piece & 7]}`;
}

let clips = 0; // every drawing needs its own names for its clipping shapes

export function pieceSVG(piece) {
  const art = PIECES[piece & 7];
  const outline = art.parts.map((d) => `<path class="edge" d="${d}"/>`).join('');
  const faces = art.parts.map((d) => {
    const id = `pc${++clips}`;
    return `<clipPath id="${id}"><path d="${d}"/></clipPath><path class="shade" d="${d}"/>
      <g clip-path="url(#${id})"><path class="lit" d="${d}" transform="translate(-10 -2)"/></g><path class="seam" d="${d}"/>`;
  }).join('');
  return `<svg class="piece-art ${piece >> 3 ? 'pc-b' : 'pc-w'}" viewBox="0 0 150 150" aria-hidden="true">${outline}${faces}<path class="shine" d="${art.light}"/>${art.marks || ''}</svg>`;
}
