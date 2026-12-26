// Original artwork: the classic chess pieces and the player avatars.

const base = (top) => `<path class="body" d="M27 ${top}H73Q78 ${top} 78 ${top + 5}V88Q78 93 72 93H28Q22 93 22 88V${top + 5}Q22 ${top} 27 ${top}Z"/>`;

const SHAPES = [
  '',
  // pawn
  `<path class="body" d="M43 47C42 62 37 71 30 79H70C63 71 58 62 57 47Z"/>
   <path class="body" d="M35 45Q35 40 42 40H58Q65 40 65 45Q65 50 58 50H42Q35 50 35 45Z"/>
   <circle class="body" cx="50" cy="28" r="14"/>
   ${base(79)}`,
  // knight
  `<path class="body" d="M71 80C73 63 79 45 69 31C63 22 55 18 47 17L45 7L36 17C31 19 29 22 27 27L14 50C10 56 14 65 21 65C26 65 28 62 32 60C38 58 43 58 48 52C47 64 33 66 31 80Z"/>
   <circle class="mark" cx="36" cy="30" r="3.4"/>
   <circle class="mark" cx="19" cy="55" r="2.2"/>
   <path class="line" d="M16 59L25 57M57 24C69 35 70 55 64 74"/>
   ${base(80)}`,
  // bishop
  `<path class="body" d="M42 66C41 72 36 77 30 80H70C64 77 59 72 58 66Z"/>
   <path class="body" d="M50 17C36 27 30 39 33 49C35 55 39 58 41 61H59C61 58 65 55 67 49C70 39 64 27 50 17Z"/>
   <path class="line" d="M57 27L46 43"/>
   <path class="body" d="M37 60H63Q68 60 68 64Q68 68 63 68H37Q32 68 32 64Q32 60 37 60Z"/>
   <circle class="body" cx="50" cy="12" r="6"/>
   ${base(80)}`,
  // rook
  `<path class="body" d="M35 40H65L69 75H31Z"/>
   <path class="body" d="M25 16H36V24H44V16H56V24H64V16H75V35L66 42H34L25 35Z"/>
   <path class="body" d="M29 73H71V81H29Z"/>
   ${base(80)}`,
  // queen
  `<path class="body" d="M31 63C34 71 33 76 28 80H72C67 76 66 71 69 63Z"/>
   <path class="body" d="M29 58L18 32L34 45L34 22L45 43L50 18L55 43L66 22L66 45L82 32L71 58Z"/>
   <path class="body" d="M29 58Q50 52 71 58L69 66Q50 61 31 66Z"/>
   <circle class="body" cx="17" cy="29" r="5"/><circle class="body" cx="34" cy="19" r="5"/><circle class="body" cx="50" cy="14" r="5"/><circle class="body" cx="66" cy="19" r="5"/><circle class="body" cx="83" cy="29" r="5"/>
   ${base(80)}`,
  // king
  `<path class="body" d="M32 72H68L72 81H28Z"/>
   <path class="body" d="M50 29C58 29 61 35 58 42C65 33 83 34 83 48C83 57 73 61 68 69H32C27 61 17 57 17 48C17 34 35 33 42 42C39 35 42 29 50 29Z"/>
   <path class="body" d="M30 68Q50 62 70 68V75Q50 69 30 75Z"/>
   <path class="body" d="M46 5H54V12H62V20H54V31H46V20H38V12H46Z"/>
   ${base(80)}`,
];

const NAMES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];

export function pieceName(piece) {
  return `${piece >> 3 ? 'Black' : 'White'} ${NAMES[piece & 7]}`;
}

export function pieceSVG(piece) {
  return `<svg class="piece-art ${piece >> 3 ? 'pc-b' : 'pc-w'}" viewBox="0 0 100 100" aria-hidden="true">${SHAPES[piece & 7]}</svg>`;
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
