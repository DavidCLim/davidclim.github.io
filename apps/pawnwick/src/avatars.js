// Original artwork: a portrait for every bot and player, in flat shaded shapes, and small flags.

const art = (inner) => `<svg viewBox="0 0 100 100" aria-hidden="true">${inner}</svg>`;
const fill = (d, color) => `<path d="${d}" fill="${color}"/>`;
const line = (d, color, width) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const oval = (cx, cy, rx, ry, color, extra = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${color}"${extra}/>`;

/* ---------- people ---------- */

const eye = (x, iris) => `${oval(x, 44, 5.2, 4, '#fff')}${oval(x, 44.4, 3, 3.1, iris)}${oval(x, 44.6, 1.6, 1.7, '#1c1410')}
  ${oval(x + 1.2, 43, 0.9, 0.9, '#fff')}${line(`M${x - 5.6} 43Q${x} 38.6 ${x + 5.6} 43`, '#3a2318', 1.7)}`;

const MOUTHS = {
  grin: (s) => `${fill('M40 58Q50 61 60 58Q58 68 50 68Q42 68 40 58Z', '#7a2e28')}${fill('M42 59Q50 61.5 58 59L57 61.5Q50 63.5 43 61.5Z', '#fff')}${fill('M45 65.5Q50 63 55 65.5Q53 67.6 50 67.6Q47 67.6 45 65.5Z', '#e2756c')}`,
  smile: (s) => `${line('M42 60Q50 66 58 60', '#8a3d34', 2.4)}${line('M46 66Q50 67.6 54 66', s, 1.4)}`,
  smirk: (s) => `${line('M43 62Q52 65 58 59', '#8a3d34', 2.4)}${line('M59 57.6Q60 59 59.4 60.4', s, 1.4)}`,
  calm: (s) => `${line('M43 62Q50 63.5 57 62', '#8a3d34', 2.4)}${line('M46 66Q50 67 54 66', s, 1.4)}`,
};

function person({ skin, shade, iris = '#5b3a23', brow, shirt, shirtShade, collar = '', back = '', front = '', face = '', over = '', mouth = 'smile', browTilt = 0 }) {
  return art(`
    ${back}
    ${fill('M8 100C10 82 25 76 39 73Q50 80 61 73C75 76 90 82 92 100Z', shirt)}
    ${fill('M61 73C75 76 90 82 92 100H74C74 89 70 79 61 73Z', shirtShade)}
    ${fill('M41 58H59V75Q50 82 41 75Z', shade)}
    ${collar}
    ${oval(28.5, 46, 4.5, 7, skin)}${oval(71.5, 46, 4.5, 7, shade)}
    ${fill('M29 38C29 20 39 14 50 14C61 14 71 20 71 38C71 45 70 54 66 60C62 67 56 72 50 72C44 72 38 67 34 60C30 54 29 45 29 38Z', skin)}
    ${fill('M71 38C71 45 70 54 66 60C62 67 56 72 50 72C58 66 64 57 65 43C65.6 33 63 24 57 16C66 19 71 27 71 38Z', shade)}
    ${face}
    ${eye(40.5, iris)}${eye(59.5, iris)}
    ${fill(`M33 ${36 + browTilt}Q40 ${32 + browTilt * 0.5} 47 ${36 - browTilt}L46.6 ${38 - browTilt}Q40 ${35 + browTilt * 0.5} 33.6 ${38 + browTilt}Z`, brow)}
    ${fill(`M67 ${36 + browTilt}Q60 ${32 + browTilt * 0.5} 53 ${36 - browTilt}L53.4 ${38 - browTilt}Q60 ${35 + browTilt * 0.5} 66.4 ${38 + browTilt}Z`, brow)}
    ${fill('M50 45C50.5 49 53 52 54 54Q51 57 46.5 55Q50 54.6 50.6 53Q50 50 50 45Z', shade)}
    ${MOUTHS[mouth](shade)}
    ${front}
    ${over}`);
}

/* ---------- everyone ---------- */

const silhouette = (back, figure) => art(`<rect width="100" height="100" rx="10" fill="${back}"/>
  ${oval(50, 39, 19, 21, figure)}${fill('M14 100C16 74 32 64 50 64C68 64 84 74 86 100Z', figure)}`);

export const AVATARS = {
  milo: person({
    skin: '#f7cfa6', shade: '#e3ab80', iris: '#4a7a3a', brow: '#9a4f22', shirt: '#4d86d6', shirtShade: '#3567ab', mouth: 'grin',
    collar: fill('M39 73Q50 86 61 73L64 77Q50 93 36 77Z', '#f4f3f1'),
    face: `${[[35, 52], [39, 55], [33, 56], [65, 52], [61, 55], [67, 56]].map(([x, y]) => oval(x, y, 1, 1, '#c8845a')).join('')}`,
    front: `${fill('M25 40C20 22 32 8 48 8C50 3 58 4 58 9C72 8 82 22 75 42C74 32 70 28 66 28C58 34 40 34 36 24C34 30 28 32 25 40Z', '#c4652b')}
      ${fill('M58 9C72 8 82 22 75 42C74 32 70 28 66 28C70 20 66 13 58 9Z', '#a5501f')}${line('M36 17Q44 11 54 13', '#e58a48', 3)}`,
  }),
  sam: person({
    skin: '#f2c29c', shade: '#da9d76', iris: '#3d6e9c', brow: '#4a2e1d', shirt: '#3fa36a', shirtShade: '#2e7f50', mouth: 'smile',
    collar: `${fill('M39 73Q50 84 61 73L60 70Q50 79 40 70Z', '#2e7f50')}${line('M45 82V92M55 82V92', '#f4f3f1', 2)}`,
    front: fill('M29 34Q33 30 36 40L32 46Q29 40 29 34ZM71 34Q67 30 64 40L68 46Q71 40 71 34Z', '#5b3a26'),
    over: `${fill('M26 34C24 14 37 7 50 7C63 7 76 14 74 34Q50 25 26 34Z', '#e0533b')}${fill('M50 7C63 7 76 14 74 34Q66 31 58 30C64 22 60 12 50 7Z', '#bf3d29')}
      ${fill('M24 33Q50 22 76 33Q84 36 80 39Q50 29 20 39Q16 36 24 33Z', '#c23f2a')}${oval(50, 8, 3, 2, '#bf3d29')}`,
  }),
  nia: person({
    skin: '#9a623f', shade: '#7b4a2d', iris: '#3a2414', brow: '#1e130d', shirt: '#f2bd3d', shirtShade: '#d09a22', mouth: 'grin',
    collar: line('M39 73Q50 86 61 73', '#b4571f', 3),
    back: `${oval(20, 30, 14, 14, '#241610')}${oval(80, 30, 14, 14, '#1a100b')}${line('M13 25Q17 20 23 21', '#4a3024', 3)}`,
    front: `${fill('M27 44C22 20 36 9 50 9C64 9 78 20 73 44C70 32 66 26 60 24C52 30 38 28 34 27C30 32 28 36 27 44Z', '#241610')}
      ${line('M36 18Q44 12 56 14', '#4a3024', 3)}${oval(29, 24, 4, 4, '#3fb6a8')}${oval(71, 24, 4, 4, '#3fb6a8')}`,
    over: `${oval(28, 54, 2.2, 2.2, '#ffd86b')}${oval(72, 54, 2.2, 2.2, '#ffd86b')}`,
  }),
  maya: person({
    skin: '#c98e65', shade: '#aa714a', iris: '#4b2d18', brow: '#2b180d', shirt: '#2fa08c', shirtShade: '#21796a', mouth: 'smile',
    collar: `${fill('M39 73L50 88L61 73L66 76L50 96L34 76Z', '#21796a')}`,
    back: `${oval(50, 10, 13, 11, '#3b2417')}${fill('M22 46C16 20 32 10 50 10C68 10 84 20 78 46C76 62 80 74 72 78C66 70 68 56 66 46H34C32 56 34 70 28 78C20 74 24 62 22 46Z', '#3b2417')}`,
    front: `${fill('M28 42C26 22 36 13 50 13C64 13 74 22 72 42C68 30 58 22 52 20C48 30 36 30 28 42Z', '#4a2e1d')}${line('M38 20Q46 15 56 17', '#70482d', 3)}`,
    over: `${oval(27.5, 55, 3, 3, 'none', ' stroke="#ffd86b" stroke-width="1.8"')}${oval(72.5, 55, 3, 3, 'none', ' stroke="#ffd86b" stroke-width="1.8"')}`,
  }),
  omar: person({
    skin: '#c8946a', shade: '#a9764e', iris: '#33200f', brow: '#17100c', shirt: '#e9e4d8', shirtShade: '#c9c2b0', mouth: 'smile',
    collar: `${fill('M39 72L50 84L43 90L35 76ZM61 72L50 84L57 90L65 76Z', '#f8f6f0')}`,
    face: `${fill('M30 46C31 64 40 76 50 76C60 76 69 64 70 46C66 56 62 55 58 55Q50 51 42 55C38 55 34 56 30 46Z', '#1f1712')}`,
    front: `${fill('M28 40C25 18 37 8 52 8C68 8 77 20 72 40C70 30 66 26 62 24C50 28 38 24 32 30C30 33 29 36 28 40Z', '#1f1712')}${line('M38 16Q48 10 62 14', '#4a382c', 3)}`,
    over: `${line('M43 62Q50 66 57 62', '#f3d9c4', 2.2)}`,
  }),
  viktor: person({
    skin: '#eabb96', shade: '#cf9570', iris: '#56707f', brow: '#8d9096', shirt: '#434b63', shirtShade: '#313850', mouth: 'calm',
    collar: `${fill('M39 72L50 86L61 72L58 70Q50 79 42 70Z', '#f4f3f1')}${fill('M47 80H53L55 100H45Z', '#8c2f3c')}`,
    face: `${fill('M31 48C32 66 40 78 50 78C60 78 68 66 69 48C65 58 60 56 57 56Q50 53 43 56C40 56 35 58 31 48Z', '#c6c9d0')}${line('M32 39Q34 41 37 40M68 39Q66 41 63 40', '#cf9570', 1.4)}`,
    front: fill('M28 46C22 24 34 14 40 16C34 22 34 32 32 38ZM72 46C78 24 66 14 60 16C66 22 66 32 68 38Z', '#c6c9d0'),
    over: `${oval(40.5, 44, 8, 7.4, '#bfe2f0', ' opacity="0.22"')}${oval(59.5, 44, 8, 7.4, '#bfe2f0', ' opacity="0.22"')}
      ${line('M32.5 44a8 7.4 0 1 0 16 0a8 7.4 0 1 0 -16 0M51.500 44a8 7.4 0 1 0 16 0a8 7.4 0 1 0 -16 0M48.5 43Q50 41 51.5 43M32.5 43L28 42M67.500 43L72 42', '#3a3a40', 1.8)}
      ${line('M42 59Q50 55 58 59', '#dfe1e6', 3.6)}`,
  }),
  ines: person({
    skin: '#e7b28d', shade: '#c98a66', iris: '#4a5a32', brow: '#8d8a86', shirt: '#9c3450', shirtShade: '#76243b', mouth: 'smirk', browTilt: -1.6,
    collar: `${fill('M39 72Q50 82 61 72L60 68Q50 76 40 68Z', '#76243b')}${oval(50, 84, 2.6, 2.6, '#ffd86b')}`,
    back: `${fill('M20 70C14 40 22 8 50 8C78 8 86 40 80 70Q72 76 66 68L68 40H32L34 68Q28 76 20 70Z', '#d9d5ce')}${fill('M50 8C78 8 86 40 80 70Q74 74 70 70C76 44 72 20 50 8Z', '#bbb6ad')}`,
    front: `${fill('M27 46C24 22 36 12 52 12C68 12 76 24 73 46C70 34 62 26 56 22C52 32 36 34 27 46Z', '#e9e6e0')}${line('M36 20Q48 12 62 17', '#fff', 3)}`,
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
