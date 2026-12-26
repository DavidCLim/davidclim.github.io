// Original artwork: a portrait for every bot and player, in flat shaded shapes, and small flags.

const art = (inner) => `<svg viewBox="0 0 100 100" aria-hidden="true">${inner}</svg>`;
const fill = (d, color) => `<path d="${d}" fill="${color}"/>`;
const line = (d, color, width) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const oval = (cx, cy, rx, ry, color, extra = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${color}"${extra}/>`;

/* ---------- people ---------- */

// Bust portraits on a 200 x 200 square: a lit side and a shaded side, built up back to front.
const bust = (inner) => `<svg viewBox="0 0 200 200" aria-hidden="true">${inner}</svg>`;

// Head outlines, each with the shade that follows its right edge.
const HEADS = {
  oval: ['M62 72C62 46 78 34 100 34C122 34 138 46 138 72C138 90 135 104 127 117C118 129 109 136 100 136C91 136 82 129 73 117C65 104 62 90 62 72Z',
    'M138 72C138 90 135 104 127 117C118 129 109 136 100 136C112 127 122 112 125 92C127 72 125 56 116 40C130 46 138 58 138 72Z'],
  square: ['M62 72C62 46 78 34 100 34C122 34 138 46 138 72C138 90 137 102 132 114L117 132Q100 142 83 132L68 114C63 102 62 90 62 72Z',
    'M138 72C138 90 137 102 132 114L117 132Q109 137 100 137C113 129 123 114 125 94C127 72 125 56 116 40C130 46 138 58 138 72Z'],
  round: ['M61 76C61 48 78 36 100 36C122 36 139 48 139 76C139 102 128 118 116 127Q100 139 84 127C72 118 61 102 61 76Z',
    'M139 76C139 102 128 118 116 127Q108 133 100 133C115 122 125 108 126 90C127 72 124 56 115 42C130 48 139 62 139 76Z'],
  soft: ['M63 72C63 47 79 35 100 35C121 35 137 47 137 72C137 90 133 103 123 117C114 128 107 134 100 134C93 134 86 128 77 117C67 103 63 90 63 72Z',
    'M137 72C137 90 133 103 123 117C114 128 107 134 100 134C112 124 121 110 124 92C126 72 124 56 116 41C129 47 137 59 137 72Z'],
};

const eyes = (iris, shade, lashes) => [84, 116].map((x) => {
  const out = x < 100 ? -1 : 1;
  return `${fill(`M${x - 10} 85Q${x} 77 ${x + 10} 85Q${x} 90.5 ${x - 10} 85Z`, '#fbf7f2')}
    ${oval(x + 0.5, 84.6, 4.3, 4.3, iris)}${oval(x + 0.5, 84.6, 2.1, 2.1, '#1a110c')}${oval(x + 2, 83, 1.2, 1.2, '#fff')}
    ${line(`M${x - 11} 85.4Q${x} 74.8 ${x + 11} 84.6`, '#2a1a12', 2.6)}
    ${lashes ? line(`M${x + out * 10.5} 84.6L${x + out * 14.5} 80.6`, '#2a1a12', 2.2) : ''}
    ${line(`M${x - 9} 76.4Q${x} 71.4 ${x + 9} 75.4`, shade, 1.5)}${line(`M${x - 7} 89.4Q${x} 92.4 ${x + 7} 89`, shade, 1.2)}`;
}).join('');

// lift raises the right eyebrow
const brows = (color, weight, lift = 0) => `${fill(`M72 ${74}Q82 ${67} 95 ${71}L94.4 ${71 + weight}Q83 ${69 + weight * 0.4} 73 ${76}Z`, color)}
  ${fill(`M128 ${74 - lift}Q118 ${67 - lift * 1.6} 105 ${71}L105.6 ${71 + weight}Q117 ${69 + weight * 0.4 - lift} 127 ${76 - lift}Z`, color)}`;

const nose = (shade) => `${fill('M101 84C102 94 108 101 109.5 105.5Q107 110.5 99 108.5Q104.5 106 103.4 102C102 96 100.6 90 101 84Z', shade)}
  ${line('M93 106Q96.4 109.4 100 108.6Q103.6 109.6 107 106.6', '#8a4f38', 1.5)}${line('M98 88L97.4 101', '#ffffff55', 2)}`;

const MOUTHS = {
  smile: (lip, low) => `${fill('M86 119Q93 114.6 100 117.4Q107 114.6 114 119Q100 122 86 119Z', lip)}${fill('M89 120.4Q100 123 111 120.4Q106 126.6 100 126.6Q94 126.6 89 120.4Z', low)}${line('M84.6 118Q100 124 115.4 118', '#6e2f2a', 1.6)}`,
  teeth: (lip, low) => `${fill('M84.4 117Q100 120 115.6 117Q111 129.4 100 129.4Q89 129.4 84.4 117Z', '#6e2420')}${fill('M87.6 118.2Q100 120.8 112.4 118.2L110 122Q100 124.4 90 122Z', '#fdf8f2')}
    ${fill('M84.4 117Q92 113.4 100 116Q108 113.4 115.6 117Q100 119.4 84.4 117Z', lip)}${fill('M91 126.6Q100 123.6 109 126.6Q105.4 131.6 100 131.6Q94.6 131.6 91 126.6Z', low)}`,
  calm: (lip, low) => `${fill('M88 119.4Q94 116.6 100 118.4Q106 116.6 112 119.4Q100 121.4 88 119.4Z', lip)}${fill('M91 121Q100 122.6 109 121Q105 125.4 100 125.4Q95 125.4 91 121Z', low)}${line('M87 119.6Q100 121.4 113 119.6', '#6e2f2a', 1.5)}`,
  smirk: (lip, low) => `${fill('M87 120.4Q94 116.6 100 118.6Q108 115.4 114.6 114.6Q104 123 87 120.4Z', lip)}${fill('M91 122Q101 124 110.6 119Q107 126.4 100 126.4Q94 126.4 91 122Z', low)}${line('M86 120.6Q102 123.4 116 113.6', '#6e2f2a', 1.6)}${line('M117.6 111Q119.6 113.4 118.4 116', '#8a4f38', 1.3)}`,
};

// The shoulders fill the bottom of the frame; the shirt is shaded down the right.
const torso = (shirt, shade) => `${fill('M10 200C14 168 40 155 80 146Q100 156 120 146C160 155 186 168 190 200Z', shirt)}
  ${fill('M120 146C160 155 186 168 190 200H152C152 176 142 158 120 146Z', shade)}
  ${line('M46 200C46 186 50 174 56 168M154 200C154 188 151 177 146 170', shade, 2.4)}`;

function person({ head = 'oval', skin, shade, lip, low, iris, brow, weight = 3.6, lift = 0, lashes = false, shirt, shirtShade,
  mouth = 'smile', back = '', collar = '', face = '', beard = '', front = '', over = '' }) {
  const [outline, side] = HEADS[head];
  return bust(`
    ${back}
    ${torso(shirt, shirtShade)}
    ${fill('M83 112H117V150Q100 165 83 150Z', skin)}
    ${fill('M83 116Q100 142 117 116V133Q100 150 83 133Z', shade)}
    ${collar}
    ${fill('M65 77C51 71 51 101 67 102Z', skin)}${line('M61 83C57 84 58.6 93 63.4 95', shade, 2)}
    ${fill('M135 77C149 71 149 101 133 102Z', shade)}${line('M139 83C143 84 141.4 93 136.6 95', skin, 2)}
    ${fill(outline, skin)}${fill(side, shade)}
    ${face}
    ${oval(75, 103, 8, 4.6, '#d4604c', ' opacity="0.16"')}${oval(123, 103, 7, 4.6, '#d4604c', ' opacity="0.16"')}
    ${eyes(iris, shade, lashes)}
    ${brows(brow, weight, lift)}
    ${nose(shade)}
    ${beard}
    ${MOUTHS[mouth](lip, low)}
    ${front}
    ${over}`);
}

const ring = (x, y, r, color, width) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const puff = (cx, cy, color) => `${oval(cx, cy, 24, 24, color)}${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => oval(
  (cx + 21 * Math.cos((a * Math.PI) / 180)).toFixed(1), (cy + 21 * Math.sin((a * Math.PI) / 180)).toFixed(1), 9, 9, color)).join('')}`;

/* ---------- everyone ---------- */

const silhouette = (back, figure) => art(`<rect width="100" height="100" rx="10" fill="${back}"/>
  ${oval(50, 39, 19, 21, figure)}${fill('M14 100C16 74 32 64 50 64C68 64 84 74 86 100Z', figure)}`);

export const AVATARS = {
  milo: person({
    head: 'round', skin: '#f8d1ad', shade: '#e2a983', lip: '#c9685c', low: '#e28a7c', iris: '#4f8a45', brow: '#a4571f', weight: 3,
    shirt: '#3f7fd0', shirtShade: '#2f62a6', mouth: 'teeth',
    collar: `${fill('M80 144Q100 168 120 144L127 149Q100 184 73 149Z', '#f4f2ee')}${line('M100 174V200', '#2f62a6', 2.4)}`,
    face: [[72, 97], [78, 101], [70, 104], [128, 97], [122, 101], [129, 105], [96, 99], [105, 98]].map(([x, y]) => oval(x, y, 1.4, 1.4, '#c37a4c')).join(''),
    front: `${fill('M58 82C46 46 66 24 94 24C98 10 118 12 120 24C146 24 158 52 142 86C142 70 137 60 130 56C114 68 86 66 76 49C70 60 62 66 58 82Z', '#c9682a')}
      ${fill('M120 24C146 24 158 52 142 86C142 70 137 60 130 56C138 46 133 31 120 24Z', '#a24f1c')}
      ${line('M76 42Q88 30 106 31M82 52Q98 44 116 43M100 22Q104 17 112 18', '#ea9148', 3)}`,
  }),
  sam: person({
    head: 'oval', skin: '#f3c6a0', shade: '#d9a07a', lip: '#b86458', low: '#d58678', iris: '#3d719f', brow: '#4f301d',
    shirt: '#35975f', shirtShade: '#267047', mouth: 'smile',
    back: fill('M54 160C62 128 138 128 146 160L136 172H64Z', '#267047'),
    collar: `${fill('M80 145Q100 166 120 145L126 150Q100 180 74 150Z', '#267047')}${line('M91 166Q89 178 90 190M109 166Q111 178 110 190', '#f4f2ee', 2.6)}${oval(90, 192, 2.6, 3.4, '#f4f2ee')}${oval(110, 192, 2.6, 3.4, '#f4f2ee')}`,
    front: `${fill('M62 62Q58 86 66 97L69 74ZM138 62Q142 86 134 97L131 74Z', '#5d3a25')}
      ${fill('M64 56Q80 48 108 56Q94 57 86 68Q80 57 64 62Z', '#5d3a25')}
      ${fill('M58 60C54 28 76 16 100 16C124 16 146 28 142 60Q100 46 58 60Z', '#d94a35')}
      ${fill('M100 16C124 16 146 28 142 60Q133 57 123 55C129 37 118 22 100 16Z', '#b33a29')}
      ${line('M100 17Q89 32 87 51M76 24Q68 36 68 54', '#b33a29', 2)}${oval(100, 16, 5, 3.4, '#b33a29')}
      ${fill('M52 62Q100 38 148 62Q160 70 150 73Q100 55 50 73Q40 70 52 62Z', '#a93525')}
      ${line('M56 62Q100 41 144 62', '#f07a63', 2.2)}`,
  }),
  nia: person({
    head: 'soft', skin: '#a2673f', shade: '#7f4c2d', lip: '#7e342d', low: '#b05a4c', iris: '#4a2a14', brow: '#22140d', lashes: true,
    shirt: '#f0b932', shirtShade: '#c9931f', mouth: 'teeth',
    back: `${puff(52, 46, '#241611')}${puff(148, 46, '#1b100c')}${line('M36 38Q44 28 56 29M140 29Q152 28 160 38', '#4b3225', 3)}`,
    collar: `${line('M78 146Q100 182 122 146', '#f6d46a', 2.6)}${fill('M100 167L106 176L100 186L94 176Z', '#3fb6a8')}`,
    front: `${fill('M60 84C52 46 72 26 100 26C128 26 148 46 140 84C137 64 130 52 120 48C104 59 80 55 72 52C66 60 62 70 60 84Z', '#241611')}
      ${line('M76 40Q88 32 104 33M84 48Q98 44 112 40M122 38Q132 44 136 54', '#4b3225', 3)}
      ${oval(66, 45, 6, 9, '#3fb6a8', ' transform="rotate(38 66 45)"')}${oval(134, 45, 6, 9, '#2f8f84', ' transform="rotate(-38 134 45)"')}
      ${oval(60, 103, 4.4, 4.4, '#f6c945')}${oval(140, 103, 4.4, 4.4, '#dba92c')}`,
  }),
  maya: person({
    head: 'soft', skin: '#cf956a', shade: '#ab724b', lip: '#9c3f3a', low: '#c76a5c', iris: '#543219', brow: '#2d1a0f', weight: 3.2, lashes: true,
    shirt: '#2b9a88', shirtShade: '#1f7567', mouth: 'smile',
    back: `${oval(100, 28, 24, 21, '#3b2417')}${line('M84 20Q98 8 116 16', '#6a452c', 3)}
      ${fill('M52 92C42 40 66 26 100 26C134 26 158 40 148 92C146 120 158 142 142 154C130 140 134 112 132 90H68C66 112 70 140 58 154C42 142 54 118 52 92Z', '#3b2417')}
      ${line('M58 102Q56 124 62 142', '#6a452c', 3)}`,
    collar: `${fill('M80 144L100 180L120 144L128 149L100 194L72 149Z', '#1f7567')}${fill('M80 144L100 180L120 144Q100 160 80 144Z', '#cf956a')}`,
    front: `${fill('M61 86C55 46 74 29 100 29C126 29 145 46 139 86C133 64 118 50 104 44C96 59 74 62 61 86Z', '#4a2e1d')}
      ${line('M104 34Q96 52 74 62M110 38Q126 46 133 62', '#74492f', 2.8)}${line('M104 30V45', '#2c1a10', 2)}
      ${ring(58, 110, 8, '#f6c945', 3)}${ring(142, 110, 8, '#dba92c', 3)}`,
  }),
  omar: person({
    head: 'square', skin: '#cc986d', shade: '#a9754d', lip: '#8d463a', low: '#b8705c', iris: '#3b2412', brow: '#1a110b', weight: 4.6,
    shirt: '#e8e2d5', shirtShade: '#c6bdaa', mouth: 'smile',
    collar: `${fill('M80 143L100 170L84 180L68 152Z', '#faf7f0')}${fill('M120 143L100 170L116 180L132 152Z', '#d8d0bf')}${line('M100 170V200', '#b7ad98', 2.4)}${oval(105, 182, 2.4, 2.4, '#9c927e')}${oval(105, 196, 2.4, 2.4, '#9c927e')}`,
    beard: `${fill('M63 90C63 122 78 144 100 144C122 144 137 122 137 90C133 108 127 108 119 109Q110 105 100 108Q90 105 81 109C73 108 67 108 63 90Z', '#221813')}
      ${fill('M137 90C137 122 122 144 100 144C118 134 127 122 128 108C133 107 136 101 137 90Z', '#15100d')}
      ${fill('M83 116Q92 106.6 100 111Q108 106.6 117 116Q108 113 100 115Q92 113 83 116Z', '#221813')}`,
    front: `${fill('M62 72C55 38 76 21 104 23C132 23 149 40 138 76C136 60 130 52 124 47C106 55 80 49 72 58C66 62 63 66 62 72Z', '#221813')}
      ${line('M76 40Q92 27 118 31M80 48Q98 40 122 38', '#4d3a2d', 3)}`,
  }),
  viktor: person({
    head: 'square', skin: '#ecc0a0', shade: '#cd9673', lip: '#a8625a', low: '#c48176', iris: '#57768a', brow: '#9a9da4', weight: 4.4,
    shirt: '#3d4560', shirtShade: '#2b3147', mouth: 'calm',
    collar: `${fill('M80 144L100 188L120 144Q100 160 80 144Z', '#f4f2ee')}${fill('M94 160H106L109 196L100 200L91 196Z', '#8e2e3d')}${fill('M94 156H106L103 164H97Z', '#72222f')}
      ${fill('M80 144L100 188L82 200L62 156L74 158Z', '#4a5373')}${fill('M120 144L100 188L118 200L138 156L126 158Z', '#333a53')}`,
    face: `${line('M80 54Q100 49 120 54M84 62Q100 58 116 62', '#cd9673', 1.8)}${line('M69 94L74 97M131 94L126 97M87 108Q82 114 81 121M113 108Q118 114 119 121', '#b9805f', 1.5)}`,
    beard: `${fill('M65 96C67 122 80 143 100 143C120 143 133 122 135 96C130 110 124 110 118 111Q100 104 82 111C76 110 70 110 65 96Z', '#c3c6cd')}
      ${fill('M135 96C133 122 120 143 100 143C117 132 124 122 126 109C130 108 133 104 135 96Z', '#a4a8b1')}
      ${fill('M81 119Q90 107.6 100 112Q110 107.6 119 119Q109 115.6 100 117Q91 115.6 81 119Z', '#e2e4e8')}`,
    front: `${fill('M63 90C54 66 58 46 76 37C66 50 70 66 68 76L66 94ZM137 90C146 66 142 46 124 37C134 50 130 66 132 76L134 94Z', '#c3c6cd')}
      ${line('M80 40Q96 30 118 38', '#c3c6cd', 3)}${line('M88 37Q100 31 112 34', '#e2e4e8', 2)}`,
    over: `<g fill="#bfe2f0" fill-opacity="0.18" stroke="#34343c" stroke-width="3"><rect x="70" y="74" width="28" height="21" rx="8"/><rect x="102" y="74" width="28" height="21" rx="8"/></g>
      ${line('M98 82Q100 79.6 102 82M70 81L62 84M130 81L138 84', '#34343c', 3)}${line('M75 79L81 77M107 79L113 77', '#ffffffaa', 2)}`,
  }),
  ines: person({
    head: 'oval', skin: '#eab691', shade: '#c98d68', lip: '#98324a', low: '#bd5a68', iris: '#566b38', brow: '#8b8780', weight: 3, lift: 3.4, lashes: true,
    shirt: '#98314e', shirtShade: '#72223a', mouth: 'smirk',
    back: `${fill('M46 114C36 52 60 24 100 24C140 24 164 52 154 114Q140 126 128 114L134 68H66L72 114Q60 126 46 114Z', '#dcd8d0')}
      ${fill('M100 24C140 24 164 52 154 114Q146 121 138 119C150 80 142 44 100 24Z', '#b9b4aa')}`,
    collar: `${fill('M80 144L100 182L120 144Q100 160 80 144Z', '#f1e9dc')}${fill('M80 144L100 182L86 192L66 154L76 154Z', '#ab3b5a')}${fill('M120 144L100 182L114 192L134 154L124 154Z', '#7f2741')}${oval(130, 172, 4.6, 4.6, '#f6c945')}`,
    front: `${fill('M62 86C52 46 72 28 104 28C134 28 149 46 140 86C136 64 124 50 110 43C101 62 80 66 62 86Z', '#eae7e1')}
      ${line('M74 46Q90 34 112 34M80 58Q96 52 106 40M122 40Q134 48 138 62', '#ffffff', 3)}
      ${oval(59, 104, 3.6, 3.6, '#f4f2ee')}${oval(141, 104, 3.6, 3.6, '#d9d6cf')}`,
  }),
  you: silhouette('#8b8987', '#f4f3f1'),
  friend: silhouette('#5d5b59', '#e9e7e4'),
  black: silhouette('#d9d6d1', '#3a3835'),
};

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
