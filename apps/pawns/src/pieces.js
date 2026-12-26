// Original artwork: the chess pieces, drawn on a 150 x 150 square.
// A piece is a few groups stacked back to front. Parts in one group melt into a single outline;
// each part has its own soft shade down the right side, and black pieces catch a little light.

const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

const BASE = 'M32 137V125C32 113 41 110 54 109Q75 107 96 109C109 110 118 113 118 125V137Z';

const PIECES = [
  null,
  { // pawn
    groups: [[
      'M64 83C63 101 38 103 36 128V137H114V128C112 103 87 101 86 83Z',
      'M52 77L64 68H86L98 77Q100 85 92 85H58Q50 85 52 77Z',
      circle(75, 53, 20),
    ]],
    light: 'M62 47Q67 39 76 37M47 122Q52 110 62 103',
  },
  { // knight
    groups: [[
      'M59 16L71 28C100 31 117 53 118 79C118 93 115 100 112 114H49C50 96 63 89 71 80C76 74 77 69 74 64C68 72 60 77 50 78C45 79 44 83 41 87C38 92 30 89 24 84C20 80 21 77 24 73L38 53C43 44 44 37 49 32C54 27 55 21 59 16Z',
    ], [BASE]],
    light: 'M29 75L42 55Q48 40 57 30M38 119Q42 114 56 113',
    marks: '<path class="mark" d="M54 47C56 40 64 39 65 44C62 49 58 46 54 47Z"/>',
  },
  { // bishop
    groups: [[
      'M67 31C52 43 39 61 39 79C39 94 46 103 55 112H95C104 103 111 94 111 79C111 62 100 48 89 37C83 50 81 63 81 78H67C68 60 72 45 80 30Z',
      circle(73, 23, 11),
    ], [BASE]],
    light: 'M46 78Q47 62 62 45M67 20Q69 16 73 15M38 119Q42 114 56 113',
  },
  { // rook
    groups: [[
      'M50 58H100L107 114H43Z',
      'M38 27Q46 24 54 25L56 40H64L65 24Q75 21 85 24L86 40H94L96 25Q104 24 112 27L110 51Q109 59 101 61Q75 56 49 61Q41 59 40 51Z',
    ], [BASE]],
    light: 'M44 32V50M55 68L50 106M38 119Q42 114 56 113',
  },
  { // queen
    groups: [[
      'M46 114L23 56L34 50L53 73L52 34L62 32L76 70L88 32L98 34L97 73L116 50L127 56L104 114Z',
      circle(28, 52, 11), circle(57, 29, 12), circle(93, 29, 12), circle(122, 52, 11),
    ], [BASE]],
    light: 'M22 49Q24 45 29 45M50 25Q53 21 58 21M86 25Q89 21 94 21M38 119Q42 114 56 113',
  },
  { // king
    groups: [[
      // the two openings in the crown are cut out of the body, so the square shows through them
      'M75 49C66 40 47 39 34 45C20 52 16 66 19 77C22 91 37 99 48 114H102C113 99 128 91 131 77C134 66 130 52 116 45C103 39 84 40 75 49ZM65 92V70C58 63 48 63 43 69C40 76 45 81 55 92ZM85 92H95C105 81 110 76 107 69C102 63 92 63 85 70Z',
      'M68 12H82V23H93V37H82V52H68V37H57V23H68Z',
    ], [BASE]],
    light: 'M27 74Q24 57 40 49M63 28H71V18H76M38 119Q42 114 56 113',
  },
];

const NAMES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];

export function pieceName(piece) {
  return `${piece >> 3 ? 'Black' : 'White'} ${NAMES[piece & 7]}`;
}

let clips = 0; // every drawing needs its own names for its clipping shapes

export function pieceSVG(piece) {
  const art = PIECES[piece & 7];
  const body = art.groups.map((parts) => {
    const outline = parts.map((d) => `<path class="edge" d="${d}"/>`).join('');
    const fills = parts.map((d) => {
      const id = `pc${++clips}`;
      return `<clipPath id="${id}"><path d="${d}" clip-rule="evenodd"/></clipPath><path class="shade" d="${d}"/>
        <g clip-path="url(#${id})"><path class="lit" d="${d}" transform="translate(-9 -2)"/></g>`;
    }).join('');
    return outline + fills;
  }).join('');
  return `<svg class="piece-art ${piece >> 3 ? 'pc-b' : 'pc-w'}" viewBox="0 0 150 150" aria-hidden="true">${body}<path class="shine" d="${art.light}"/>${art.marks || ''}</svg>`;
}
