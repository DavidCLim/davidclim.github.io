// Original artwork: a portrait for every bot and player, in flat shaded shapes, and small flags.

const art = (inner) => `<svg viewBox="0 0 100 100" aria-hidden="true">${inner}</svg>`;
const fill = (d, color) => `<path d="${d}" fill="${color}"/>`;
const line = (d, color, width) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const oval = (cx, cy, rx, ry, color, extra = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${color}"${extra}/>`;

/* ---------- people ---------- */

// Three-quarter portraits on a white 200 x 200 tile, facing left (or right when flipped). Soft gradients, no
// outlines, small simple features, thick brows, a long neck and one bold shape for the hair.
// '§' stands for a prefix that is made unique each time a portrait is used, so gradients never clash.
const gradient = (id, from, to, x1, y1, x2, y2) => `<linearGradient id="§${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">
  <stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;
const SKIN = 'url(#§skin)';
const HAIR = 'url(#§hair)';
const SHIRT = 'url(#§shirt)';

const HEADS = {
  lean: 'M104 36C130 36 146 54 146 79C146 93 142 103 135 112C126 125 110 141 97 144C86 146 79 139 76 127C74 119 67 109 68 101C69 95 73 93 72 88C71 83 69 79 69 73C69 51 83 36 104 36Z',
  square: 'M104 36C131 36 147 54 146 80C146 96 143 107 137 117L112 140Q100 147 86 143Q77 139 75 126C73 117 68 110 68 101C69 95 73 93 72 88C71 83 69 79 69 73C69 51 83 36 104 36Z',
  soft: 'M104 36C130 36 145 54 145 79C145 94 140 105 132 115C122 127 108 140 95 141C85 141 78 134 75 123C72 114 68 108 69 100C70 95 73 93 72 88C71 83 69 79 69 73C69 51 83 36 104 36Z',
};

const INK = '#2a1a1c';

const eyes = (iris, closed, lashes) => {
  if (closed) return `${line('M73 82Q79 76 86 81', INK, 2.4)}${line('M98 81Q106 74 115 80', INK, 2.6)}${lashes ? line('M114 79L118.6 77', INK, 1.8) : ''}`;
  return `${fill('M73 81Q79 75.4 86 80.6Q80 85 73 81Z', '#fff')}${fill('M98 81Q106 73.6 115 79.6Q108 86 98 81Z', '#fff')}
    ${oval(78.4, 80.2, 2.6, 3, iris)}${oval(104.6, 80, 3.3, 3.6, iris)}${oval(79.3, 79, 0.8, 0.8, '#fff')}${oval(105.8, 78.6, 1, 1, '#fff')}
    ${line('M72.6 81Q79 74.4 86.4 80.4', INK, 1.7)}${line('M97.6 80.8Q106 72.4 115.4 79.4', INK, 2)}
    ${lashes ? line('M115 79.2L119 76.6M112 75.8L114.6 72.6', INK, 1.7) : ''}`;
};

// lift raises the near eyebrow
const brows = (color, thick, lift = 0) => `${fill(`M69 ${72}Q76 ${65} 87 ${70}L85.6 ${70 + thick}Q77 ${67 + thick * 0.6} 70.4 ${74.6}Z`, color)}
  ${fill(`M97 ${70 - lift}Q108 ${62 - lift * 1.5} 121 ${69 - lift}L119.6 ${69 + thick - lift}Q108 ${65 + thick - lift} 98 ${70 + thick - lift}Z`, color)}`;

// A soft wedge of shadow, no line round it.
const nose = (shade) => `${fill('M89 79C89 87 92 93 93 99C93 104 85 106 79 102C79 98 85 92 87 87C88 84 88 81 89 79Z', shade)}`;

const MOUTHS = {
  smile: (lip) => `${line('M79 116Q89 123 102 112', lip, 2.6)}${line('M86 126Q90 127 94 125', lip, 1.6)}`,
  grin: (lip) => `${fill('M77 113Q90 118 105 108Q102 124 90 125Q80 124 77 113Z', lip)}${fill('M79.4 114.6Q90 118.6 102.6 110.8Q99 122 90 122.6Q82.6 122 79.4 114.6Z', '#fff')}`,
  laugh: (lip) => `${fill('M76 111Q90 116 106 106Q105 130 90 131Q78 130 76 111Z', lip)}${fill('M78.6 112.8Q90 116.6 103.6 108.8L101.6 116Q90 121.4 80.6 118Z', '#fff')}${fill('M82 125Q90 120 99 123Q95 129 90 129Q85 129 82 125Z', '#d96a6a')}`,
  calm: (lip) => `${line('M80 117Q90 120 101 115', lip, 2.8)}${line('M86 124Q90 125 94 123.6', lip, 1.6)}`,
  smirk: (lip) => `${line('M80 119Q93 121 105 110', lip, 2.8)}${line('M104.6 106Q108 108.6 107.4 112', lip, 1.6)}`,
};

const EAR = (shade) => `${fill('M135 82C141 71 156 75 154 89C152 101 145 109 135 105Z', SKIN)}
  ${fill('M140 85C145 80 150 86 146 92C143 95 146 99 140 101C142 96 139 91 140 85Z', shade)}`;

function person({ flip = false, head = 'lean', skin, shade, hair, shirt, lip, iris, brow, thick = 5, lift = 0, closed = false,
  lashes = false, mouth = 'smile', back = '', collar = '', face = '', beard = '', front = '', ear = '', over = '' }) {
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><rect width="200" height="200" fill="#fff"/><defs>
    ${gradient('skin', skin[0], skin[1], 76, 50, 150, 165)}${gradient('hair', hair[0], hair[1], 80, 10, 130, 140)}
    ${gradient('shirt', shirt[0], shirt[1], 70, 155, 150, 205)}</defs><g transform="${flip ? 'translate(200 0) scale(-1 1)' : ''}">
    ${back}
    ${fill('M95 122L132 108C129 130 130 148 135 163Q117 182 99 165C100 150 99 136 95 122Z', SKIN)}
    ${fill('M95 141C110 138 123 126 133 108C130 120 129 130 129.6 138C121 151 109 156 99 153Z', shade)}
    ${fill('M36 200C41 179 63 169 99 160Q116 180 134 157C165 166 182 181 186 200Z', SHIRT)}
    ${collar}
    ${fill(HEADS[head], SKIN)}
    ${face}
    ${eyes(iris, closed, lashes)}
    ${brows(brow, thick, lift)}
    ${nose(shade)}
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
    skin: ['#ffe0c8', '#f5b594'], shade: '#e59a7e', hair: ['#f08a35', '#a93f1c'], shirt: ['#4d93dc', '#2c5a9c'],
    lip: '#b4524a', iris: '#3f7a4a', brow: '#b1531f', thick: 4.2, lift: 3, mouth: 'grin',
    collar: `${fill('M97 156L113 172L101 182L86 166Z', '#fff')}${fill('M134 154L113 172L128 183L146 164Z', '#e9e7ee')}`,
    face: [[109, 95], [115, 99], [121, 94], [112, 103], [72, 97], [75, 103]].map(([x, y]) => oval(x, y, 1.3, 1.3, '#d98a62')).join(''),
    front: `${fill('M66 80C54 56 62 34 86 30C92 16 112 14 122 22C144 20 160 40 154 62C158 74 152 88 144 94C144 80 140 70 132 66L128 76C122 62 116 56 108 52C96 62 82 66 70 64C68 69 67 74 66 80Z', HAIR)}
      ${fill('M78 40C92 26 112 24 128 30C110 34 96 44 84 56C84 50 82 45 78 40Z', '#f8a552')}${fill('M122 40Q142 44 148 62Q136 50 122 48Z', '#c0521f')}`,
  }),
  sam: person({
    flip: true, skin: ['#fbd2ae', '#e9a178'], shade: '#d18660', hair: ['#7a4a2e', '#3a1f1a'], shirt: ['#3fa56b', '#1f6344'],
    lip: '#9c473d', iris: '#3b6f9e', brow: '#4a2a1c', thick: 5.4, mouth: 'smirk',
    back: fill('M84 154C100 134 146 128 164 166L138 180H98Z', '#24704c'),
    collar: `${fill('M95 158Q116 184 136 154L148 163Q118 200 84 165Z', '#2b7d54')}${line('M106 179Q103 188 104 198M126 177Q130 187 129 197', '#f4f2ee', 2.4)}`,
    front: `${fill('M146 70C154 86 150 102 138 108C140 96 136 84 128 76Z', HAIR)}${fill('M70 62C76 46 96 42 110 48L96 66Q90 58 84 70Q80 62 72 72Z', HAIR)}
      ${fill('M68 62C66 30 90 16 112 18C138 20 156 40 150 74C126 56 100 50 68 62Z', '#e0503a')}
      ${fill('M112 18C138 20 156 40 150 74C144 68 138 64 132 62C142 44 132 24 112 18Z', '#b8382a')}
      ${fill('M146 58C160 58 174 64 176 74C162 76 152 74 146 70Z', '#a93023')}
      ${fill('M80 56Q94 40 110 52Q94 52 80 56Z', '#fff')}${line('M82 54Q95 44 108 52', '#b8382a', 2.6)}`,
  }),
  nia: person({
    head: 'soft', skin: ['#c17e52', '#93532f'], shade: '#7d4126', hair: ['#4a2a3c', '#1c0f16'], shirt: ['#ffc93e', '#d8920f'],
    lip: '#5c1d1c', iris: '#3a1e10', brow: '#24121a', thick: 4.6, lashes: true, closed: true, mouth: 'laugh',
    back: `${curls(70, 34, 22, HAIR)}${curls(148, 42, 31, HAIR)}`,
    collar: `${line('M98 162Q116 184 136 156', '#fbe08a', 2.6)}${oval(117, 175, 4.6, 6, '#2fb3a6')}`,
    front: `${fill('M68 78C60 46 80 28 106 28C136 28 156 50 148 92C144 74 138 62 126 54C108 62 88 58 80 50C74 58 70 68 68 78Z', HAIR)}
      ${fill('M76 46Q102 58 134 44L139 53Q106 70 72 57Z', '#2fb3a6')}${line('M88 36Q104 30 122 36', '#6b4258', 3)}`,
    ear: ring(143, 112, 9.4, '#f4bd3a', 3),
  }),
  maya: person({
    flip: true, head: 'soft', skin: ['#e8b186', '#c17c55'], shade: '#a9633f', hair: ['#6a3d2c', '#2b1620'], shirt: ['#34ab98', '#1b6a60'],
    lip: '#97302f', iris: '#4a2612', brow: '#321a16', thick: 4.4, lift: 3.4, lashes: true, mouth: 'smile',
    back: fill('M92 34C130 16 166 40 162 84C160 110 166 126 178 138C160 146 138 140 134 122L130 70Z', HAIR),
    collar: `${fill('M99 160L114 190L134 157L142 162L113 200L90 164Z', '#1d7267')}${fill('M99 160L114 190L134 157Q118 176 99 160Z', SKIN)}`,
    front: `${fill('M66 90C54 54 74 30 108 28C138 26 158 48 150 88C146 70 138 60 126 52C112 68 90 74 74 70C70 76 68 82 66 90Z', HAIR)}
      ${line('M112 34Q100 56 80 66', '#90583c', 3)}${line('M124 40Q142 50 146 68', '#90583c', 2.4)}`,
    over: `${[[150, 110, 13], [156, 130, 12], [158, 149, 11], [155, 167, 10]].map(([x, y, r]) => `${oval(x, y, r, r + 2, HAIR)}${line(`M${x - r * 0.7} ${y - 4}Q${x} ${y + 5} ${x + r * 0.8} ${y - 6}`, '#7c4a34', 2)}`).join('')}
      ${fill('M148 174H162L158 181H152Z', '#34ab98')}${fill('M152 181Q146 196 156 200Q166 194 158 181Z', HAIR)}`,
  }),
  omar: person({
    head: 'square', skin: ['#dca275', '#ae7048'], shade: '#965b36', hair: ['#43283a', '#160c10'], shirt: ['#84944a', '#4c5a24'],
    lip: '#6b2b24', iris: '#2c180c', brow: '#1f1014', thick: 6, mouth: 'calm',
    collar: `${fill('M95 159Q116 184 137 154L145 161Q117 200 86 165Z', '#9aaa5c')}${line('M97 169L103 165M106 178L111 172M118 182L119 175M129 176L126 170M138 167L133 163', '#66752f', 2.2)}`,
    beard: `${fill('M71 108C74 132 82 147 96 147C112 147 132 130 139 106L137 98C131 108 122 112 112 110Q98 104 86 111C80 113 74 112 71 108Z', HAIR)}
      ${fill('M77 109Q88 103 93 108Q101 104 108 108Q101 113 92 112Q84 114 77 109Z', '#1c0f12')}${fill('M80 115Q90 119 102 113Q99 122 90 123Q83 122 80 115Z', '#c98a64')}`,
    front: `${fill('M68 76C60 52 70 34 84 30C86 20 96 22 100 26C104 18 116 18 120 24C128 18 140 24 140 32C154 36 160 52 152 64C158 74 152 90 143 96C143 80 138 68 130 62C112 62 92 56 82 46C76 54 71 64 68 76Z', HAIR)}
      ${line('M90 34Q100 28 110 32M116 36Q128 30 138 38M122 48Q136 46 146 58', '#6a4458', 3)}`,
  }),
  viktor: person({
    flip: true, head: 'square', skin: ['#f8d3b8', '#dd9f7e'], shade: '#c4825f', hair: ['#eceef4', '#9a9db0'], shirt: ['#46527a', '#232b47'],
    lip: '#8d453f', iris: '#3f5f74', brow: '#b4b6c4', thick: 5.6, mouth: 'calm',
    collar: `${fill('M99 161L114 192L135 156Q118 176 99 161Z', '#fff')}${fill('M110 175H120L124 200H108Z', '#a03446')}${fill('M109 171H121L118 180H112Z', '#7d2334')}
      ${fill('M99 161L114 192L97 200L80 173L92 173Z', '#56628c')}${fill('M135 156L114 192L131 200L154 167L142 170Z', '#353f62')}`,
    face: `${line('M84 54Q100 49 118 53M90 62Q100 59 112 61', '#dd9f7e', 1.8)}`,
    beard: `${fill('M71 104C72 134 82 160 97 162C118 158 137 134 140 104L137 96C130 108 122 112 112 110Q98 104 86 112C80 114 74 110 71 104Z', HAIR)}
      ${fill('M75 112Q86 101 93 108Q101 101 111 110Q102 116 93 113Q84 118 75 112Z', '#f7f8fb')}${fill('M80 117Q90 120 102 115Q99 123 90 124Q83 123 80 117Z', '#e3a58c')}`,
    front: `${fill('M124 40C146 46 158 68 150 96C146 98 144 98 141 96C142 74 136 56 124 40Z', HAIR)}
      ${fill('M70 74C64 58 72 42 86 38C78 50 76 62 76 74Z', HAIR)}${fill('M80 40C92 24 118 22 136 40C118 32 98 34 80 40Z', HAIR)}`,
    over: `<g fill="#cfe9f7" fill-opacity="0.22" stroke="#3b3346" stroke-width="2.6"><circle cx="79" cy="81" r="10.5"/><circle cx="107" cy="80" r="13"/></g>
      ${line('M89.5 80Q92 77 94 80M120 79L140 86', '#3b3346', 2.6)}`,
  }),
  ines: person({
    skin: ['#fcd4b6', '#e49d7a'], shade: '#cc8260', hair: ['#f6f2ee', '#b3a9ba'], shirt: ['#b03a5c', '#661c37'],
    lip: '#a0253f', iris: '#4c6432', brow: '#938a92', thick: 3.8, lift: 6, lashes: true, mouth: 'smirk',
    back: fill('M76 50C84 20 150 16 164 62C172 98 156 120 174 138C154 152 126 144 130 116L132 70Z', HAIR),
    collar: `${fill('M99 161L114 190L135 157Q118 176 99 161Z', '#f6eee2')}${fill('M99 161L114 190L100 199L82 172L91 172Z', '#c04a6c')}
      ${fill('M135 157L114 190L129 199L153 166L142 169Z', '#8c2a48')}${oval(147, 184, 4.6, 4.6, '#f4bd3a')}`,
    front: `${fill('M65 96C54 54 74 28 108 28C140 28 160 48 156 76C134 74 108 62 100 46C92 64 80 74 70 78C68 82 66 88 65 96Z', HAIR)}
      ${line('M80 48Q92 36 112 34M112 40Q130 60 150 66', '#fff', 3)}`,
    ear: `${oval(142, 110, 4.2, 4.2, '#fff')}${ring(142, 110, 4.2, '#c9c1c6', 1.2)}`,
  }),
  you: silhouette('#8b8987', '#f4f3f1'),
  friend: silhouette('#5d5b59', '#e9e7e4'),
  black: silhouette('#d9d6d1', '#3a3835'),
};

let copies = 0;
export const AVATARS = Object.defineProperties({}, Object.fromEntries(Object.entries(PEOPLE).map(([id, svg]) => [
  id, { enumerable: true, get: () => svg.replaceAll('§', `av${++copies}-`) },
])));

/* ---------- flags ---------- */

const flag = (inner) => `<svg class="flag" viewBox="0 0 30 20" role="img">${inner}</svg>`;
const rect = (x, y, w, h, color) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`;
const down = (a, b, c) => `${rect(0, 0, 10, 20, a)}${rect(10, 0, 10, 20, b)}${rect(20, 0, 10, 20, c)}`;
const across = (a, b, c) => `${rect(0, 0, 30, 6.67, a)}${rect(0, 6.67, 30, 6.67, b)}${rect(0, 13.34, 30, 6.66, c)}`;

export const FLAGS = {
  us: flag(`${rect(0, 0, 30, 20, '#fff')}${[0, 2, 4, 6, 8].map((i) => rect(0, i * 20 / 9, 30, 20 / 9, '#c8313e')).join('')}${rect(0, 0, 13, 11, '#2c3c78')}
    ${[[3, 3], [7, 3], [11, 3], [5, 6], [9, 6], [3, 9], [7, 9], [11, 9]].map(([x, y]) => `<circle cx="${x - 0.5}" cy="${y - 0.5}" r="0.8" fill="#fff"/>`).join('')}`),
  mn: flag(`${down('#c4272f', '#015197', '#c4272f')}<circle cx="5" cy="7" r="2.4" fill="#f9cf02"/>${rect(3, 11, 4, 5, '#f9cf02')}`),
  ca: flag(`${rect(0, 0, 30, 20, '#fff')}${rect(0, 0, 7.5, 20, '#d52b1e')}${rect(22.5, 0, 7.5, 20, '#d52b1e')}
    <path d="M15 3L16.6 7L19 6L18 11L22 9.6L20 13L15.6 12.6L16 17H14L14.4 12.6L10 13L8 9.600L12 11L11 6L13.4 7Z" fill="#d52b1e"/>`),
  it: flag(down('#009246', '#fff', '#ce2b37')),
  ie: flag(down('#169b62', '#fff', '#ff883e')),
  ng: flag(down('#008751', '#fff', '#008751')),
  in: flag(`${across('#ff9933', '#fff', '#138808')}<circle cx="15" cy="10" r="2.6" fill="none" stroke="#000080" stroke-width="0.8"/><circle cx="15" cy="10" r="0.7" fill="#000080"/>`),
  fr: flag(down('#0055a4', '#fff', '#ef4135')),
  ua: flag(`${rect(0, 0, 30, 10, '#0057b7')}${rect(0, 10, 30, 10, '#ffd700')}`),
  at: flag(across('#ed2939', '#fff', '#ed2939')),
};
