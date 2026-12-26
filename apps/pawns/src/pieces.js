// Original artwork: the classic chess pieces and the player avatars.

// Each piece is a stack of rounded parts, back to front. Every part gets a soft shadow down its right side
// and an outline, so the set reads as solid, chunky pieces.

const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

// The wide two-step foot that the pieces stand on.
const foot = (half) => [
  `M${50 - half + 6} 76H${50 + half - 6}Q${50 + half - 2} 76 ${50 + half - 2} 80V85H${50 - half + 2}V80Q${50 - half + 2} 76 ${50 - half + 6} 76Z`,
  `M${50 - half + 3} 83H${50 + half - 3}Q${50 + half + 1} 83 ${50 + half + 1} 88V89Q${50 + half + 1} 95 ${50 + half - 5} 95H${50 - half + 5}Q${50 - half - 1} 95 ${50 - half - 1} 89V88Q${50 - half - 1} 83 ${50 - half + 3} 83Z`,
];

const COLLAR = 'M33 61H67Q72 61 72 65.5Q72 70 67 70H33Q28 70 28 65.5Q28 61 33 61Z';
const SKIRT = 'M36 67C36 73 32 76 28 79H72C68 76 64 73 64 67Z';

const PARTS = [
  [],
  // pawn
  [
    'M41 43C42 58 37 66 29 73Q25 79 33 80H67Q75 79 71 73C63 66 58 58 59 43Z',
    ...foot(27),
    'M36 46Q36 41 44 41H56Q64 41 64 46Q64 51 56 51H44Q36 51 36 46Z',
    circle(50, 28, 15.5),
  ],
  // knight
  [
    'M76 79C79 61 83 43 71 29C64 20 56 17 48 16L45 7Q42 3 39 8L34 17C29 20 26 24 24 30L13 51C9 58 12 65 19 67C24 68 28 65 32 62C37 59 43 60 49 54C48 66 31 67 30 79Z',
    ...foot(29),
  ],
  // bishop
  [
    SKIRT,
    ...foot(29),
    'M50 17C37 25 28 38 29 49C30 57 36 62 40 64H60C64 62 70 57 71 49C72 38 63 25 50 17Z',
    COLLAR,
    circle(50, 12, 6.5),
  ],
  // rook
  [
    'M33 34H67L70 73H30Z',
    'M29 68H71Q73 68 73.5 71L75 79H25L26.5 71Q27 68 29 68Z',
    ...foot(30),
    'M22 15Q22 12 25 12H35Q38 12 38 15V21H43V15Q43 12 46 12H54Q57 12 57 15V21H62V15Q62 12 65 12H75Q78 12 78 15V31Q78 34 75 36L68 40H32L25 36Q22 34 22 31Z',
  ],
  // queen
  [
    SKIRT,
    ...foot(30),
    'M30 63L15 33Q15 29 19 31L33 43L31 22Q33 18 36 22L45 42L47 17Q50 13 53 17L55 42L64 22Q67 18 69 22L67 43L81 31Q85 29 85 33L70 63Z',
    COLLAR,
    circle(15, 29, 6), circle(32, 19, 6), circle(50, 14, 6), circle(68, 19, 6), circle(85, 29, 6),
  ],
  // king
  [
    SKIRT,
    ...foot(30),
    'M50 36C55 28 67 26 76 32C88 41 83 54 70 64H30C17 54 12 41 24 32C33 26 45 28 50 36Z',
    COLLAR,
    'M45 7Q45 4 48 4H52Q55 4 55 7V12H61Q63 12 63 14V19Q63 21 61 21H55V33H45V21H39Q37 21 37 19V14Q37 12 39 12H45Z',
  ],
];

// Marks drawn on top of the parts.
const MARKS = [
  '', '',
  `<circle class="mark" cx="36" cy="31" r="3.8"/><ellipse class="mark" cx="19" cy="56" rx="2" ry="3" transform="rotate(35 19 56)"/>
   <path class="line" d="M17 61L27 58M50 22C66 27 74 48 68 72"/>`,
  '<path class="line slit" d="M62 30L50 46"/>',
  '', '', '',
];

const NAMES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];

export function pieceName(piece) {
  return `${piece >> 3 ? 'Black' : 'White'} ${NAMES[piece & 7]}`;
}

let clips = 0; // every drawing needs its own names for its clipping shapes

export function pieceSVG(piece) {
  const parts = PARTS[piece & 7].map((d) => {
    const id = `pc${++clips}`;
    return `<clipPath id="${id}"><path d="${d}"/></clipPath><path class="shade" d="${d}"/>
      <g clip-path="url(#${id})"><path class="lit" d="${d}" transform="translate(-6.5 -1.5)"/></g><path class="edge" d="${d}"/>`;
  }).join('');
  return `<svg class="piece-art ${piece >> 3 ? 'pc-b' : 'pc-w'}" viewBox="0 0 100 100" aria-hidden="true">${parts}${MARKS[piece & 7]}</svg>`;
}

const face = (back, inner) => `<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="${back}"/>${inner}</svg>`;
const eyes = '<circle cx="25" cy="33" r="2.6" fill="#1e2024"/><circle cx="39" cy="33" r="2.6" fill="#1e2024"/>';

export const AVATARS = {
  sam: face('#3d7ea6', `<circle cx="32" cy="36" r="17" fill="#f0c29a"/>
    <path d="M15 31Q16 14 32 14Q48 14 49 31Z" fill="#d9573c"/><path d="M40 27H57Q57 32 50 31H40Z" fill="#d9573c"/>${eyes}
    <path d="M25 43Q32 49 39 43" fill="none" stroke="#1e2024" stroke-width="2.4" stroke-linecap="round"/>`),
  maya: face('#8a5cb8', `<circle cx="32" cy="13" r="8" fill="#3a2418"/><circle cx="32" cy="34" r="20" fill="#3a2418"/>
    <circle cx="32" cy="37" r="15" fill="#c98d64"/><path d="M17 34Q19 20 32 20Q45 20 47 34Q38 33 33 26Q27 34 17 34Z" fill="#3a2418"/>
    <circle cx="26" cy="37" r="2.6" fill="#1e2024"/><circle cx="38" cy="37" r="2.6" fill="#1e2024"/>
    <path d="M27 45Q32 48 37 45" fill="none" stroke="#1e2024" stroke-width="2.4" stroke-linecap="round"/>`),
  viktor: face('#4d6b50', `<circle cx="32" cy="34" r="18" fill="#e8b996"/>
    <path d="M14 34Q11 15 32 15Q53 15 50 34Q47 24 38 24Q22 23 14 34Z" fill="#b9bcc2"/>
    <path d="M18 40Q20 56 32 56Q44 56 46 40Q39 46 32 43Q25 46 18 40Z" fill="#b9bcc2"/>${eyes}
    <g fill="none" stroke="#1e2024" stroke-width="2"><circle cx="25" cy="33" r="6"/><circle cx="39" cy="33" r="6"/><path d="M31 33H33"/></g>
    <path d="M27 48H37" stroke="#1e2024" stroke-width="2.4" stroke-linecap="round"/>`),
  white: face('#5a6070', '<circle cx="32" cy="24" r="12" fill="#f7f5ee"/><path d="M11 56Q13 38 32 38Q51 38 53 56Z" fill="#f7f5ee"/>'),
  black: face('#8b919e', '<circle cx="32" cy="24" r="12" fill="#26282d"/><path d="M11 56Q13 38 32 38Q51 38 53 56Z" fill="#26282d"/>'),
};
