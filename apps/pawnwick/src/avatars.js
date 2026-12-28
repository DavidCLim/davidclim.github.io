// Original artwork: a portrait for every bot and player, in flat shaded shapes, and small flags.

import { pieceSVG } from './pieces.js?v=97';

const art = (inner) => `<svg viewBox="0 0 100 100" aria-hidden="true">${inner}</svg>`;
const fill = (d, color) => `<path d="${d}" fill="${color}"/>`;
const line = (d, color, width) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const oval = (cx, cy, rx, ry, color, extra = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${color}"${extra}/>`;

/* ---------- people ---------- */

// Three-quarter portraits on a white 200 x 200 tile, facing right (or left when flipped). Soft gradients and no
// outlines. Every face is built on one head: eyes level at 84, the far eye a narrower copy of the near one,
// the nose between them running down to 106, the mouth at 120, the chin at 146 and the ear by the back edge.
// '§' stands for a prefix that is made unique each time a portrait is used, so gradients never clash.
const gradient = (id, from, to, x1, y1, x2, y2) => `<linearGradient id="§${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">
  <stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;
const SKIN = 'url(#§skin)';
const HAIR = 'url(#§hair)';
const SHIRT = 'url(#§shirt)';

const HEADS = {
  lean: 'M98 34C126 34 142 52 142 76C142 86 144 94 143 102C141 118 132 132 119 141C113 146 105 147 99 144C86 138 74 126 68 112C60 100 56 84 58 68C60 48 76 34 98 34Z',
  square: 'M98 34C126 34 142 52 142 76C142 86 144 94 143 104C142 120 136 134 124 143L111 148Q99 150 88 142C78 134 70 124 67 112C60 100 56 84 58 68C60 48 76 34 98 34Z',
  soft: 'M98 36C124 36 140 52 140 76C140 86 142 94 141 101C139 116 130 130 118 139C112 144 105 145 100 142C88 136 76 125 70 112C62 100 58 84 60 69C62 49 78 36 98 36Z',
};

const INK = '#2a1a1c';

const eyes = (iris, closed, lashes) => {
  const flicks = lashes ? line('M89.4 82.6L84.6 79.4M133.8 80.4L137.6 77.4', INK, 2.2) : '';
  if (closed) return `${line('M89 85Q98 76 107.6 84', INK, 2.8)}${line('M121 83.6Q128 76 135 82.4', INK, 2.6)}${flicks}`;
  const eye = (white, cx, cy, r, lid) => `${fill(white, '#fff')}${oval(cx, cy, r, r, iris)}${oval(cx + 0.3, cy, r * 0.52, r * 0.52, INK)}
    ${oval(cx + r * 0.38, cy - r * 0.4, r * 0.28, r * 0.28, '#fff')}${line(lid, INK, 2.4)}`;
  return `${eye('M89 84.6C91 79.4 95 77.6 99.4 77.8C104 78 107 80.6 107.6 84C104 89 100 90.4 96.6 89.8C93 89.2 90.6 87.4 89 84.6Z', 100, 83.8, 5.2, 'M88.6 84.6C92 76 103 75 108.2 83.6')}
    ${eye('M121 83.4C122.4 79.4 125 77.6 128.2 77.6C131.4 77.8 133.8 79.8 134.8 82.4C132.6 86.8 129.8 88.6 127 88.4C124.4 88 122.4 86 121 83.4Z', 129, 82.8, 4.6, 'M120.6 83.6C124 75.6 131.6 75.4 135.2 82.2')}
    ${flicks}`;
};

// lift raises the near eyebrow
const brows = (color, thick, lift = 0) => `${fill(`M86 ${74 - lift}Q96 ${65 - lift * 1.5} 110 ${70 - lift}L108.8 ${70 + thick - lift}Q97 ${66.6 + thick - lift} 87.6 ${75 + thick * 0.4 - lift}Z`, color)}
  ${fill(`M119.6 69Q128 65 137 71L135.8 ${71 + thick * 0.8}Q128 ${67 + thick * 0.8} 120.4 ${69 + thick * 0.9}Z`, color)}`;

// The bridge starts between the eyes; a soft shadow gives the side and underside of the nose.
const nose = (shade, deep) => `${fill('M113.6 82C114.4 92 121 98 124.6 102.4C127 106.4 123 109.6 117.6 108.6C114 109.4 110.4 108 110 105.4C114 106 118.4 104.4 118 101C116.6 94 113.4 89 113.6 82Z', shade)}
  ${oval(121, 103.4, 4.6, 3.6, '#e8776a', ' opacity="0.28"')}${line('M111.6 106.4Q114.4 109.2 118 108', deep, 1.6)}`;

const MOUTHS = {
  smile: (lip) => line('M100 119Q111 128 124 116.6', lip, 2.8),
  grin: (lip) => `${fill('M98.4 116.6Q111 121.6 125.4 114Q123 129.6 111.4 130.4Q101 129.6 98.4 116.6Z', lip)}
    ${fill('M101 118.4Q111.4 122.2 123 116.4Q120 127.6 111.4 128Q103.6 127.4 101 118.4Z', '#fff')}`,
  laugh: (lip) => `${fill('M97 115Q111 120 126.6 111.6Q126 135 111.6 136.4Q99 135 97 115Z', lip)}${fill('M99.6 117Q111.4 120.8 124.2 114.4L122.4 121.4Q111 126.6 101.6 122Z', '#fff')}
    ${fill('M103 130.4Q111.6 124.6 120.4 128Q116.4 134.4 111.4 134.4Q106 134.4 103 130.4Z', '#e0707a')}`,
  smirk: (lip) => line('M101 122Q115 125 126 114', lip, 2.8),
  // just the lower lip, under a moustache
  lip: (lip) => fill('M103.4 118.6Q112 121.4 121 117Q118.4 124.4 112.4 124.6Q106 124.2 103.4 118.6Z', lip),
};

const EAR = (shade) => `${fill('M72 89C66 79 54 82 55.6 95C57 107 65 114 74 109Z', SKIN)}
  ${fill('M68 91C62 86 59 93 62.6 98C65 101 63.4 105 69.6 106.4C67 101 71 97 68 91Z', shade)}`;

function person({ flip = false, head = 'lean', skin, shade, deep, hair, shirt, lip, iris, brow, thick = 5, lift = 0, closed = false,
  lashes = false, mouth = 'smile', back = '', collar = '', face = '', beard = '', front = '', ear = '', over = '' }) {
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><rect width="200" height="200" fill="#fff"/><defs>
    ${gradient('skin', skin[0], skin[1], 112, 60, 62, 175)}${gradient('hair', hair[0], hair[1], 110, 14, 70, 150)}
    ${gradient('shirt', shirt[0], shirt[1], 130, 160, 50, 205)}</defs><g transform="${flip ? 'translate(200 0) scale(-1 1)' : ''}">
    ${back}
    ${fill('M80 116L118 138C115 150 117 160 124 170Q102 188 78 172C82 156 83 138 80 116Z', SKIN)}
    ${fill('M80.4 122C90 139 104 147.6 118 141L116.6 150C105 160 89 152 81.6 140Z', deep)}
    ${fill('M30 200C35 182 54 171 79 165Q101 184 123 165C148 171 166 183 171 200Z', SHIRT)}
    ${collar}
    ${fill(HEADS[head], SKIN)}
    ${face}
    ${oval(96, 104, 9, 5.4, '#e8776a', ' opacity="0.2"')}
    ${eyes(iris, closed, lashes)}
    ${brows(brow, thick, lift)}
    ${nose(shade, deep)}
    ${beard}
    ${MOUTHS[mouth](lip)}
    ${front}
    ${EAR(shade)}
    ${ear}
    ${over}</g></svg>`;
}

const ring = (x, y, r, color, width) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const curls = (cx, cy, r, color) => `${oval(cx, cy, r, r, color)}${[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((a) => oval(
  (cx + r * 0.9 * Math.cos((a * Math.PI) / 180)).toFixed(1), (cy + r * 0.9 * Math.sin((a * Math.PI) / 180)).toFixed(1), r * 0.3, r * 0.3, color)).join('')}`;

/* ---------- everyone ---------- */

const silhouette = (back, figure) => art(`<rect width="100" height="100" rx="10" fill="${back}"/>
  ${oval(50, 39, 19, 21, figure)}${fill('M14 100C16 74 32 64 50 64C68 64 84 74 86 100Z', figure)}`);

const PEOPLE = {
  milo: person({
    skin: ['#ffe2cc', '#f4b594'], shade: '#eba489', deep: '#d98568', hair: ['#f59140', '#a93f1c'], shirt: ['#4d93dc', '#2c5a9c'],
    lip: '#b4524a', iris: '#4a8a55', brow: '#b1531f', thick: 4.6, lift: 2, mouth: 'grin',
    collar: `${fill('M80 164L101 184L88 190L72 172Z', '#fff')}${fill('M122 164L101 184L116 191L133 172Z', '#e9e7ee')}`,
    face: [[88, 101], [94, 105], [100, 99], [92, 110], [132, 98], [136, 104]].map(([x, y]) => oval(x, y, 1.3, 1.3, '#d98a62')).join(''),
    front: `${fill('M57 90C44 62 50 36 80 30C86 14 112 12 122 22C140 20 154 36 148 54C150 62 146 70 142 74C140 64 136 58 130 54C124 62 108 66 94 62C100 58 104 54 106 50C94 60 80 64 70 62C66 70 66 80 68 90Z', HAIR)}
      ${fill('M76 40C88 24 110 20 126 28C110 30 94 40 82 56C82 50 80 44 76 40Z', '#ffab55')}${fill('M122 36Q140 40 144 58Q134 46 120 46Z', '#c65420')}`,
  }),
  sam: person({
    flip: true, skin: ['#fdd8b6', '#e8a178'], shade: '#da906a', deep: '#bf704c', hair: ['#80502f', '#3a1f1a'], shirt: ['#3fa56b', '#1f6344'],
    lip: '#9c473d', iris: '#3f78a8', brow: '#4a2a1c', thick: 5.4, mouth: 'smirk',
    back: fill('M54 184C56 160 74 154 88 164H114C128 154 146 160 148 184Z', '#24704c'),
    collar: `${fill('M77 165Q101 196 125 164L136 170Q104 208 66 171Z', '#2b7d54')}${line('M92 185Q89 192 90 201M112 185Q115 192 114 201', '#f4f2ee', 2.4)}`,
    front: `${fill('M58 74C55 92 61 100 70 94C68 84 72 74 82 66L66 62Z', HAIR)}${fill('M98 58C106 46 122 46 134 56L124 56L130 66C120 58 112 58 108 64Z', HAIR)}
      ${fill('M57 72C52 40 74 22 101 23C129 24 146 44 143 70C136 58 122 50 108 50C100 50 96 56 96 62C82 60 68 64 57 72Z', '#e0503a')}
      ${fill('M101 23C129 24 146 44 143 70C139 63 134 58 128 55C134 40 120 27 101 23Z', '#b8382a')}
      ${fill('M62 62C48 60 33 68 31 79C45 82 57 76 68 68Z', '#a93023')}`,
  }),
  nia: person({
    head: 'soft', skin: ['#c5855a', '#8f4f2c'], shade: '#8d4b2b', deep: '#70391f', hair: ['#4d2c40', '#1c0f16'], shirt: ['#ffcb45', '#d8920f'],
    lip: '#5c1d1c', iris: '#3a1e10', brow: '#24121a', thick: 4.2, lashes: true, closed: true, mouth: 'laugh',
    back: `${curls(58, 46, 30, HAIR)}${curls(130, 30, 20, HAIR)}`,
    collar: `${line('M80 169Q101 196 122 168', '#fbe08a', 2.6)}${oval(101, 186, 4.6, 6, '#2fb3a6')}`,
    front: `${fill('M58 92C48 56 68 32 100 32C130 32 147 52 142 76C136 62 126 53 112 50C98 60 82 58 73 60C66 70 65 80 67 92Z', HAIR)}
      ${fill('M68 48Q98 62 134 45L139 55Q102 74 64 60Z', '#2fb3a6')}${line('M84 38Q102 33 120 39', '#70485f', 3)}`,
    ear: ring(65, 117, 9.4, '#f4bd3a', 3),
  }),
  maya: person({
    flip: true, head: 'soft', skin: ['#ecb88e', '#bd7850'], shade: '#bd764f', deep: '#9c5b38', hair: ['#704230', '#2b1620'], shirt: ['#34ab98', '#1b6a60'],
    lip: '#97302f', iris: '#5a3018', brow: '#321a16', thick: 3.6, lift: 2.6, lashes: true, mouth: 'smile',
    back: fill('M62 56C40 78 46 116 56 132C68 140 84 138 92 130L96 60Z', HAIR),
    collar: `${fill('M80 167L101 197L122 167L131 170L101 208L71 171Z', '#1d7267')}${fill('M80 167L101 197L122 167Q101 184 80 167Z', SKIN)}`,
    front: `${fill('M57 96C46 58 66 32 100 32C132 32 148 54 142 82C136 66 128 56 116 50C106 66 90 72 74 73C70 80 68 88 68 96Z', HAIR)}
      ${line('M108 38Q96 60 76 68M120 42Q136 52 140 68', '#96603f', 3)}`,
    over: `${[[62, 122, 12], [57, 141, 11], [57, 159, 10], [61, 176, 9]].map(([x, y, r]) => `${oval(x, y, r, r + 2, HAIR)}${line(`M${x - r * 0.7} ${y - 4}Q${x} ${y + 5} ${x + r * 0.8} ${y - 6}`, '#82503a', 2)}`).join('')}
      ${fill('M55 182H69L65 189H59Z', '#34ab98')}${fill('M59 189Q52 202 62 206Q73 202 65 189Z', HAIR)}`,
  }),
  omar: person({
    head: 'square', skin: ['#e0a87c', '#ab6e46'], shade: '#ab6c44', deep: '#8d5332', hair: ['#47293c', '#160c10'], shirt: ['#84944a', '#4c5a24'],
    lip: '#c4806a', iris: '#3a2010', brow: '#1f1014', thick: 6, mouth: 'lip',
    collar: `${fill('M76 166Q101 196 126 165L134 170Q103 210 68 171Z', '#9aaa5c')}${line('M79 176L85 172M88 186L93 180M101 191L101 184M113 188L109 181M123 180L117 175', '#66752f', 2.2)}`,
    beard: `${fill('M67 108C72 130 86 147 101 150L111 149C128 146 140 128 143 106L137 108C131 116 122 117 112 115Q100 112 89 117C80 120 72 116 67 108Z', HAIR)}
      ${fill('M97 117Q106 108 112 113Q119 108.6 127 112Q120 119 112 117Q104 121 97 117Z', '#1c0f12')}`,
    front: `${fill('M57 92C46 66 54 40 74 34C76 24 88 24 92 28C98 18 112 20 116 27C124 20 138 26 137 35C148 42 150 60 142 74C138 60 130 52 118 50C102 54 86 50 78 45C70 56 66 70 68 90Z', HAIR)}
      ${line('M82 34Q92 28 102 32M108 34Q120 28 131 38M114 46Q130 44 141 56', '#6d465c', 3)}`,
  }),
  viktor: person({
    flip: true, head: 'square', skin: ['#f9d7bd', '#dc9e7d'], shade: '#dd9b7a', deep: '#c17f5c', hair: ['#eef0f6', '#989bae'], shirt: ['#46527a', '#232b47'],
    lip: '#d98a7a', iris: '#4a7390', brow: '#aeb0c0', thick: 5.6, mouth: 'lip',
    collar: `${fill('M80 167L101 200L122 167Q101 184 80 167Z', '#fff')}${fill('M96 182H106L111 201H91Z', '#a03446')}${fill('M95 178H107L104 187H98Z', '#7d2334')}
      ${fill('M80 167L101 200L84 205L63 178L76 179Z', '#56628c')}${fill('M122 167L101 200L118 205L139 178L126 179Z', '#353f62')}`,
    face: line('M90 58Q106 54 122 58M96 64Q107 62 118 64', '#dd9f7e', 1.6),
    beard: `${fill('M67 106C70 134 86 160 104 164C126 160 141 134 143 106L137 106C131 115 122 117 112 114Q100 111 88 117C80 120 72 115 67 106Z', HAIR)}
      ${fill('M94 118Q104 105 112 112Q121 105.6 131 113Q122 121 112 116.6Q103 123 94 118Z', '#fbfcff')}`,
    front: `${fill('M58 92C45 58 60 30 92 27C122 20 148 40 143 70C136 54 124 46 108 46C90 46 76 54 72 66C68 74 68 82 68 92Z', HAIR)}
      ${line('M76 44Q96 30 126 36M70 58Q78 46 92 42', '#fff', 2.6)}`,
    over: `<g fill="#cfe9f7" fill-opacity="0.2" stroke="#3b3346" stroke-width="2.6"><circle cx="98" cy="83.6" r="13"/><circle cx="129" cy="82.6" r="10"/></g>
      ${line('M111 81.6Q115 78.6 119 81.4M85 82L65 93', '#3b3346', 2.6)}`,
  }),
  ines: person({
    head: 'soft', skin: ['#fdd9bd', '#e29c7a'], shade: '#df9674', deep: '#c47a58', hair: ['#f8f4f1', '#b0a6b8'], shirt: ['#b03a5c', '#661c37'],
    lip: '#a0253f', iris: '#5a7a3c', brow: '#928891', thick: 3.4, lift: 5, lashes: true, mouth: 'smirk',
    back: fill('M58 58C40 82 50 116 36 138C56 154 88 144 90 126L96 60Z', HAIR),
    collar: `${fill('M80 167L101 196L122 167Q101 184 80 167Z', '#f6eee2')}${fill('M80 167L101 196L87 206L65 179L77 178Z', '#c04a6c')}
      ${fill('M122 167L101 196L115 206L137 179L125 178Z', '#8c2a48')}${oval(132, 189, 4.6, 4.6, '#f4bd3a')}`,
    front: `${fill('M57 98C44 56 66 30 100 30C134 30 152 52 145 80C126 76 104 62 98 48C92 64 80 74 70 77C68 84 68 90 68 98Z', HAIR)}
      ${line('M72 52Q84 36 106 34M106 40Q120 62 140 70', '#fff', 3)}`,
    ear: `${oval(65, 112, 4.2, 4.2, '#fff')}${ring(65, 112, 4.2, '#c9c1c6', 1.2)}`,
  }),
  you: silhouette('#8b8987', '#f4f3f1'),
  friend: silhouette('#5d5b59', '#e9e7e4'),
  white: silhouette('#8b8987', '#f4f3f1'),
  black: silhouette('#d9d6d1', '#3a3835'),
};

let copies = 0;
// For now the bots have no portraits, just a tile saying what they are.
const tile = (word, color) => `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${color}"/><text x="50" y="59" text-anchor="middle" font-family="system-ui, 'Segoe UI', sans-serif" font-size="26" font-weight="800" fill="#fff">${word}</text></svg>`;
// The fish's tile once he has shown what he is: "Stock" over "fish", lettered like the other tiles. The two words
// are separate so that they can move as his name does (see .avatar.reveal in styles.css).
const STOCKFISH = `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#2c6f99"/><g text-anchor="middle" font-family="system-ui, 'Segoe UI', sans-serif" font-size="26" font-weight="800" fill="#fff"><text class="t-stock" x="50" y="45">Stock</text><text class="t-fish" x="50" y="74">fish</text></g></svg>`;
const PLAIN = Object.fromEntries([
  ...['poppy', 'ollie', 'milo', 'tess', 'walter', 'sam', 'theo', 'nia', 'maya', 'lucia', 'omar', 'viktor', 'ines', 'kenji', 'rafael', 'timothy', 'mikael', 'astrid'].map((id) => [id, tile('Human', '#4666ad')]),
  ...['pebble', 'fern', 'chomp', 'ank', 'rex'].map((id) => [id, tile('Dino', '#3f8059')]),
  ['engine', tile('Engine', '#55607a')],
  ['fish', tile('Fish', '#2c6f99')],
  ['stockfish', STOCKFISH],
  ...['bolt', 'rivet', 'cog', 'gizmo', 'servo', 'mainframe'].map((id) => [id, tile('Robot', '#6b5b8f')]),
  ...['zorp', 'blip', 'mimi', 'quasar', 'vexa', 'xyl'].map((id) => [id, tile('Alien', '#2c7d86')]),
  // The story's people, for what they say during a game.
  ...['clive', 'gary', 'marjorie', 'dennis', 'bev', 'admiral', 'mum'].map((id) => [id, tile('Alien', '#2c7d86')]),
  ['priya', tile('Human', '#4666ad')],
  ...['tobias', 'bellamy', 'barnaby', 'silas', 'maud'].map((id) => [id, tile('Pirate', '#8a3b4a')]),
  ['sheila', tile('Parrot', '#2f8a5b')],
  ...['kofi', 'hollis', 'price'].map((id) => [id, tile('Human', '#4666ad')]),
  ...['sten', 'gudrun', 'orm', 'knut', 'frida', 'ulf', 'hild'].map((id) => [id, tile('Viking', '#3d6c8c')]),
  ...['dot', 'keith', 'pip'].map((id) => [id, tile('Human', '#4666ad')]),
  ...['duck', 'hill', 'snail'].flatMap((v) => ['easy', 'medium', 'hard'].map((s) => v + s)).map((id) => [id, tile('Bot', '#8a6d1f')]),
]);

// Your own picture: nothing (the plain figure), 'piece:1' to 'piece:6', or a photo from your device.
export const PIECE_COLOURS = ['#4666ad', '#3f8059', '#7a55b0', '#a8485f', '#2f7f95', '#55607a'];
const PHOTO = /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/;
export const goodPicture = (value) => (typeof value === 'string' && (/^piece:[1-6]$/.test(value) || PHOTO.test(value)) ? value : '');

export function pictureSVG(value) {
  if (!goodPicture(value)) return PEOPLE.you;
  if (value.startsWith('piece:')) {
    const type = Number(value.slice(6));
    return `<svg viewBox="0 0 150 150" aria-hidden="true"><rect width="150" height="150" fill="${PIECE_COLOURS[type - 1]}"/>${pieceSVG(type, 'default')}</svg>`;
  }
  return art(`<image href="${value}" width="100" height="100" preserveAspectRatio="xMidYMid slice"/>`);
}

let picture = '';
export function setPicture(value) {
  picture = goodPicture(value);
  return picture;
}

export const AVATARS = Object.defineProperties({}, Object.fromEntries(Object.entries({ ...PEOPLE, ...PLAIN }).map(([id, svg]) => [
  id, { enumerable: true, get: () => (id === 'you' && picture ? pictureSVG(picture) : svg.replaceAll('§', `av${++copies}-`)) },
])));

/* ---------- flags ---------- */

const flag = (inner) => `<svg class="flag" viewBox="0 0 30 20" role="img">${inner}</svg>`;
const rect = (x, y, w, h, color) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`;
const down = (a, b, c) => `${rect(0, 0, 10, 20, a)}${rect(10, 0, 10, 20, b)}${rect(20, 0, 10, 20, c)}`;
const across = (a, b, c) => `${rect(0, 0, 30, 6.67, a)}${rect(0, 6.67, 30, 6.67, b)}${rect(0, 13.34, 30, 6.66, c)}`;

export const FLAGS = {
  se: flag(`${rect(0, 0, 30, 20, '#006aa7')}${rect(8, 0, 4, 20, '#fecc00')}${rect(0, 8, 30, 4, '#fecc00')}`),
  nl: flag(across('#ae1c28', '#fff', '#21468b')),
  no: flag(`${rect(0, 0, 30, 20, '#ba0c2f')}${rect(8, 0, 5, 20, '#fff')}${rect(0, 7.5, 30, 5, '#fff')}${rect(9.25, 0, 2.5, 20, '#00205b')}${rect(0, 8.75, 30, 2.5, '#00205b')}`),
  de: flag(across('#111', '#dd0000', '#ffce00')),
  es: flag(`${rect(0, 0, 30, 20, '#aa151b')}${rect(0, 5, 30, 10, '#f1bf00')}`),
  jp: flag(`${rect(0, 0, 30, 20, '#fff')}<circle cx="15" cy="10" r="6" fill="#bc002d"/>`),
  ca: flag(`${rect(0, 0, 30, 20, '#fff')}${rect(0, 0, 7.5, 20, '#d80621')}${rect(22.5, 0, 7.5, 20, '#d80621')}<path fill="#d80621" d="M15 3L16.4 6L18 5.2L17.4 9.4L19.6 7.4L20.1 8.8L22 8.4L21 11.4L21.8 12L18 14.4L18.4 15.8L15.4 15.3L15.5 17.6H14.5L14.6 15.3L11.6 15.8L12 14.4L8.2 12L9 11.4L8 8.4L9.9 8.8L10.4 7.4L12.6 9.4L12 5.2L13.6 6Z"/>`),
  sg: flag(`${rect(0, 0, 30, 20, '#fff')}${rect(0, 0, 30, 10, '#ee2536')}<circle cx="6" cy="5" r="3.6" fill="#fff"/><circle cx="7.6" cy="5" r="3.6" fill="#ee2536"/>${[[9.6, 2.6], [7.4, 4.2], [11.8, 4.2], [8.2, 6.8], [11, 6.8]].map(([x, y]) => `<path fill="#fff" d="M${x} ${y - 1}L${x + 0.3} ${y - 0.3}H${x + 1}L${x + 0.45} ${y + 0.15}L${x + 0.65} ${y + 0.85}L${x} ${y + 0.45}L${x - 0.65} ${y + 0.85}L${x - 0.45} ${y + 0.15}L${x - 1} ${y - 0.3}H${x - 0.3}Z"/>`).join('')}`),
  br: flag(`${rect(0, 0, 30, 20, '#009b3a')}<path fill="#fedf00" d="M15 2L27.5 10L15 18L2.5 10Z"/><circle cx="15" cy="10" r="4.6" fill="#002776"/><path fill="none" stroke="#fff" stroke-width="0.9" d="M10.6 9Q15.5 7.6 19.4 11.3"/>`),
  us: flag(`${rect(0, 0, 30, 20, '#fff')}${[0, 2, 4, 6, 8, 10, 12].map((i) => rect(0, (i * 20) / 13, 30, 20 / 13, '#b22234')).join('')}${rect(0, 0, 13, 10.77, '#3c3b6e')}<g fill="#fff">${[2, 4.5, 7, 9].flatMap((y) => [2, 5, 8, 11].map((x) => `<circle cx="${x}" cy="${y}" r="0.6"/>`)).join('')}</g>`),
  // The Vikings carry a painted round shield.
  viking: flag(`${rect(0, 0, 30, 20, '#24455e')}<circle cx="15" cy="10" r="8" fill="#e9dcc0"/><path fill="#9c3a32" d="M15 10V2A8 8 0 0 1 23 10ZM15 10V18A8 8 0 0 1 7 10Z"/>
    <circle cx="15" cy="10" r="8" fill="none" stroke="#14222e" stroke-width="1.2"/><circle cx="15" cy="10" r="2.2" fill="#c9ced6" stroke="#14222e" stroke-width="0.8"/>`),
  // The pirates fly the usual thing, drawn our way.
  pirate: flag(`${rect(0, 0, 30, 20, '#17151c')}<g stroke="#f4efe2" stroke-width="1.8" stroke-linecap="round"><path d="M7 5L23 16M23 5L7 16"/></g>
    <path fill="#f4efe2" d="M15 4.2a5 4.6 0 0 1 3.2 8.2V14h-6.400V12.400A5 4.600 0 0 1 15 4.2Z"/><g fill="#17151c"><circle cx="13.200" cy="9" r="1.200"/><circle cx="16.800" cy="9" r="1.200"/></g>`),
  // The aliens fly a ringed planet of their own.
  space: flag(`${rect(0, 0, 30, 20, '#1b1440')}<g fill="#fff"><circle cx="4" cy="4" r="0.8"/><circle cx="25" cy="3.5" r="0.6"/><circle cx="27" cy="15" r="0.8"/><circle cx="6" cy="16" r="0.6"/></g>
    <circle cx="15" cy="10" r="5.2" fill="#7fe08a"/><ellipse cx="15" cy="10" rx="9.5" ry="2.6" fill="none" stroke="#f2c94c" stroke-width="1.3" transform="rotate(-18 15 10)"/>`),
  // The dinosaurs fly a map of the whole world.
  world: flag(`${rect(0, 0, 30, 20, '#1f6fd0')}<path fill="#5fd06a" d="M1.5 4L5 2.2L10.5 2.8L11.8 4.8L9.8 6.8L10.6 8L8.8 10L6.8 8.8L4.8 8.4L3.6 6L1.5 5.6Z
    M12.2 1.6L15 1.4L13.6 4Z M8.4 10.4L11 10.6L13 12.6L11.4 15L10 18.4L9 15.6L7.8 12.4Z M14 6.6L14.6 4.4L17.4 3.2L18.4 5.6L16.2 7.2Z
    M13.8 8.2L17 7.8L18.8 9L20.4 10.2L18.8 12L18 15L16.4 16L15.6 12.6L13.8 11.6L13 9.6Z M18 3.4L22.6 2L28.6 3.2L29 5.2L26.4 6.8L26.4 9L24.4 11L23.2 9L21.6 11.6L20.2 8.4L18.4 7.6L18.8 5.4Z
    M23.4 13.4L26 12L28.4 13.6L27.6 16.2L24 15.8Z"/>`),
  it: flag(down('#009246', '#fff', '#ce2b37')),
  ie: flag(down('#169b62', '#fff', '#ff883e')),
  ng: flag(down('#008751', '#fff', '#008751')),
  in: flag(`${across('#ff9933', '#fff', '#138808')}<circle cx="15" cy="10" r="2.6" fill="none" stroke="#000080" stroke-width="0.8"/><circle cx="15" cy="10" r="0.7" fill="#000080"/>`),
  fr: flag(down('#0055a4', '#fff', '#ef4135')),
  ua: flag(`${rect(0, 0, 30, 10, '#0057b7')}${rect(0, 10, 30, 10, '#ffd700')}`),
  at: flag(across('#ed2939', '#fff', '#ed2939')),
};
