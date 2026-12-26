// Original artwork: the chess pieces, drawn on a 150 x 150 square in a geometric style of our own:
// straight edges, a stepped base, and every part split into a lit face and a shaded face.
// Parts are outlined together first, so parts that touch melt into one shape.

const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
const diamond = (x, y, w, h) => `M${x} ${y - h}L${x + w} ${y}L${x} ${y + h}L${x - w} ${y}Z`;

const BASE = 'M42 112H108V124H118V138H32V124H42Z';
const RIGHT_HALF = 'M75 0H150V150H75Z'; // the shaded face, unless a piece gives its own

const PIECES = [
  null,
  { // pawn: a ball over a plain cone
    parts: [circle(75, 52, 19), 'M65 72H85L100 112H50Z', 'M49 112H101V124H111V138H39V124H49Z'],
    light: 'M62 50Q64 41 72 39',
  },
  { // knight: a horse's head cut in flat facets
    parts: ['M56 36L64 11L75 29L98 39L111 63L110 92L101 112H51L57 93L77 75L68 70L56 82L38 87L24 74L31 61L47 40Z', BASE],
    shade: 'M75 29L88 58L77 75L57 93L51 112L42 138H150V0H75Z',
    light: 'M36 66L51 46L60 39',
    marks: '<path class="mark" d="M50 52L60 46L65 53L55 57Z"/><path class="mark" d="M31 70L38 67L37 74Z"/><path class="cut" d="M80 31L90 45L106 51M90 45L98 68L111 72"/>',
  },
  { // bishop: a pointed arch with a slot, under a diamond
    parts: [diamond(75, 20, 9, 11), 'M75 31C97 47 108 68 99 88L90 98H60L51 88C42 68 53 47 75 31Z', 'M63 98H87L96 112H54Z', BASE],
    light: 'M58 78Q54 63 66 49',
    marks: '<path class="mark" d="M88 49L94 56L72 83L65 77Z"/>',
  },
  { // rook: a square tower with a doorway
    parts: ['M38 22H56V37H66V22H84V37H94V22H112V57H101V112H49V57H38Z', BASE],
    light: 'M46 30V49M57 66V103',
    marks: '<path class="mark" d="M67 112V90a8 9 0 0 1 16 0V112Z"/>',
  },
  { // queen: five diamonds floating over a flared cup
    parts: [diamond(29, 47, 9, 12), diamond(51, 31, 9, 13), diamond(75, 22, 10, 14), diamond(99, 31, 9, 13), diamond(121, 47, 9, 12),
      'M33 62H117L100 100H50Z', 'M57 100H93L98 112H52Z', BASE],
    light: 'M45 69L56 93',
    marks: '<path class="cut" d="M46 81H104"/>',
  },
  { // king: a tall column under a slab and a cross
    parts: ['M67 9H83V23H97V38H83V50H67V38H53V23H67Z', 'M40 50H110V65H40Z', 'M52 65H98L93 112H57Z', BASE],
    light: 'M62 73L65 104M47 55V60',
    marks: '<path class="cut" d="M54 88H96"/>',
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
    return `<clipPath id="${id}"><path d="${d}"/></clipPath><path class="lit" d="${d}"/>
      <path class="shade" d="${art.shade || RIGHT_HALF}" clip-path="url(#${id})"/><path class="seam" d="${d}"/>`;
  }).join('');
  return `<svg class="piece-art ${piece >> 3 ? 'pc-b' : 'pc-w'}" viewBox="0 0 150 150" aria-hidden="true">${outline}${faces}<path class="shine" d="${art.light}"/>${art.marks || ''}</svg>`;
}
