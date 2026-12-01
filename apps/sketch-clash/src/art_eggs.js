import { TAU } from './config.js?v=297';
import { makeLayer, rr, OUT } from './sprites.js?v=297';
import { eggBody, bigEyes, feetSet, eggSet, ghostBody, GAZE3, DROPS } from './art_units.js?v=297';

// The egg-shaped mythical units: zombie, mage, Bubble Witch, necromancer and the necromancer's skeletons.

function vg(g, y0, y1, c0, c1) {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, c0);
  gr.addColorStop(1, c1);
  return gr;
}

function star5(g, cx, cy, outer, inner) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU - Math.PI / 2;
    const r = i % 2 === 0 ? outer : inner;
    if (i === 0) g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    else g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  g.closePath();
}

// ------------------------------------------------------------ zombie
// A green egg with wisps of hair, mismatched eyes, a gaping mouth and two arms held straight out.
function drawZombieBody(g, front, gz) {
  eggBody(g, '#83a352', '#5a7538');
  g.fillStyle = 'rgba(60, 84, 38, 0.45)';
  g.beginPath();
  g.ellipse(-9, 12, 7, 5, 0.4, 0, TAU);
  g.ellipse(10, 14, 6, 3.4, -0.2, 0, TAU);
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.3;
  g.beginPath();
  for (const [x, h] of [[-5, 9], [1, 11], [7, 8]]) {
    g.moveTo(x, -22);
    g.quadraticCurveTo(x - 1.5, -22 - h * 0.5, x - 2.4, -22 - h);
  }
  g.stroke();
  const xs = front ? [-8.4, 8.4] : [-2.6, 11.4];
  bigEyes(g, [xs[0]], gz, -7, 4.9, 5.1, 1.6, 2.4);
  bigEyes(g, [xs[1]], gz, -3.4, 3.7, 3.9, 1.5, 2.2);
  const mx = front ? 0 : 6.4;
  g.fillStyle = '#24121a';
  g.strokeStyle = OUT;
  g.lineWidth = 1.2;
  g.beginPath();
  g.ellipse(mx, 10.4, 3.6, 4.6, 0, 0, TAU);
  g.fill();
  g.stroke();
  g.fillStyle = '#e9e3c0';
  g.fillRect(mx - 2.2, 6.6, 1.6, 2.2);
  g.fillRect(mx + 0.6, 6.6, 1.6, 2.2);
  const arm = (y, fill, stripe) => {
    g.fillStyle = fill;
    g.strokeStyle = OUT;
    g.lineWidth = 1.6;
    rr(g, 9, y, 28, 6.4, 3);
    g.fill();
    g.stroke();
    g.strokeStyle = stripe;
    g.lineWidth = 1.5;
    g.beginPath();
    for (const x of [16, 23, 30]) {
      g.moveTo(x, y + 0.9);
      g.lineTo(x, y + 5.5);
    }
    g.stroke();
  };
  arm(16.8, '#6a8a42', '#4a6430');
  arm(4.6, '#83a352', '#5a7538');
}

// ------------------------------------------------------------ the wizard
// The original's mage, to its measure: a purple egg with a gold band, big eyes looking up from under a wide flat navy
// brim, a straight pointed hat leaning back with a gold band and star, a white beard shaped like a drop, and a plain
// staff with a glowing orb. His beard is longer than the original's, and two white tufts of brow show his age.
function drawWizardBody(g, front, gz) {
  const cx = front ? 0 : 5.4;
  eggBody(g, '#a754bd', '#8c339f');
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 20.2, 22.5, 0, 0, TAU);
  g.clip();
  g.fillStyle = '#f1bd36';
  g.fillRect(-24, 14.6, 48, 4.4);
  g.restore();

  // big eyes, their tops under the brim, looking up out of its shade
  const xs = [cx - 7.6, cx + 7.5];
  for (const x of xs) {
    g.beginPath();
    g.arc(x, -3.7, 4.9, 0, TAU);
    g.fillStyle = '#ffffff';
    g.fill();
    g.strokeStyle = OUT;
    g.lineWidth = 1.4;
    g.stroke();
    g.beginPath();
    g.arc(x + 0.6 + gz[0] * 0.5, -5.6 + gz[1] * 0.18, 2.3, 0, TAU);
    g.fillStyle = OUT;
    g.fill();
  }

  // the beard: one smooth white drop, rounded under his eyes and drawn down to a point below his feet
  g.beginPath();
  g.moveTo(cx + 3, 32);
  g.bezierCurveTo(cx - 0.4, 25, cx - 7.8, 16.6, cx - 7.8, 8.4);
  g.bezierCurveTo(cx - 7.8, 3.4, cx - 4, -0.2, cx + 0.6, -0.2);
  g.bezierCurveTo(cx + 5.4, -0.2, cx + 9.2, 3.4, cx + 9.2, 8.4);
  g.bezierCurveTo(cx + 9.2, 16.4, cx + 5.2, 24.6, cx + 3, 32);
  g.closePath();
  g.fillStyle = '#fbfaf5';
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.lineJoin = 'round';
  g.stroke();

  drawWizardHat(g, 0);

  // two little white tufts of brow, just under the brim
  g.fillStyle = '#fbfaf5';
  g.strokeStyle = OUT;
  g.lineWidth = 1;
  for (const [x, side] of [[xs[0], -1], [xs[1], 1]]) {
    g.beginPath();
    g.moveTo(x - side * 3.4, -7.4);
    g.quadraticCurveTo(x + side * 2, -9, x + side * 6.6, -4.6);
    g.quadraticCurveTo(x + side * 2.4, -6.2, x - side * 3.4, -5.9);
    g.closePath();
    g.fill();
    g.stroke();
  }
}

// the wide flat brim and a straight pointed cone leaning back, with a gold band and star
function drawWizardHat(g, cx) {
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(cx + 15.6, -13);
  g.lineTo(cx - 10.4, -37.6);
  g.lineTo(cx - 14, -13);
  g.closePath();
  g.fillStyle = '#2c3573';
  g.fill();
  g.stroke();
  g.fillStyle = '#f1bd36';
  g.beginPath();
  g.moveTo(cx - 13.9, -18.8);
  g.lineTo(cx + 11, -18.8);
  g.lineTo(cx + 14.8, -15.2);
  g.lineTo(cx - 14, -15.2);
  g.closePath();
  g.fill();
  g.beginPath();
  g.ellipse(cx, -11.6, 29.4, 4.6, 0, 0, TAU);
  g.fillStyle = '#2c3573';
  g.fill();
  g.stroke();
  g.fillStyle = '#f4c23c';
  star5(g, cx - 4, -25.4, 4.8, 2.1);
  g.fill();
}

// A plain wooden staff topped by an orb in the colour of the spell. Origin: its foot.
function drawWizardStaff(g, orb) {
  g.lineCap = 'round';
  for (const [col, wide] of [[OUT, 5.4], ['#c8964e', 3.4]]) {
    g.strokeStyle = col;
    g.lineWidth = wide;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -WIZ_STAFF);
    g.stroke();
  }
  g.beginPath();
  g.arc(0, -WIZ_STAFF, 6.2, 0, TAU);
  g.fillStyle = orb;
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.6;
  g.stroke();
  g.beginPath();
  g.arc(2, -WIZ_STAFF + 1.8, 1.8, 0, TAU);
  g.fillStyle = '#ffffff';
  g.fill();
}

export const WIZ_STAFF = 56;

// ------------------------------------------------------------ the Bubble Witch
// The Wizard's build: a green egg with a purple sash and a gold buckle, purple hair, a little pointed nose, and a tall
// black hat whose tip bends over backwards. `blowing`: her lips are pursed to blow.
const WITCH = { skin: '#a3d65c', shade: '#6ea53c', nose: '#8cc24a', black: '#2b2438', purple: '#8a44b4', hair: '#6a2f8c', gold: '#f2bc38' };

function drawWitchBody(g, front, gz, blowing) {
  const cx = front ? 0 : 5.4;
  // long ragged locks of hair behind her
  g.lineJoin = 'round';
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.fillStyle = WITCH.hair;
  for (const [side, out] of [[-1, front ? 0 : 1.4], [1, front ? 0 : -2.6]]) {
    const X = (x) => side * (x + out);
    g.beginPath();
    g.moveTo(X(13), -12);
    g.bezierCurveTo(X(23), -8, X(22), 2, X(25), 9);
    g.lineTo(X(30.5), 16);
    g.lineTo(X(24.5), 14.5);
    g.lineTo(X(24.5), 21.5);
    g.lineTo(X(19.5), 15.5);
    g.quadraticCurveTo(X(14), 13, X(13), 6);
    g.closePath();
    g.fill();
    g.stroke();
  }
  eggBody(g, WITCH.skin, WITCH.shade);
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 20.2, 22.5, 0, 0, TAU);
  g.clip();
  g.fillStyle = WITCH.black;
  g.fillRect(-24, 13.4, 48, 6);
  g.restore();
  // a gold buckle on her sash
  witchBuckle(g, cx + 0.6, 16.4, 8.4, 7);

  const xs = [cx - 6.8, cx + 7.4];
  for (const x of xs) {
    g.beginPath();
    g.arc(x, -2.8, 4.9, 0, TAU);
    g.fillStyle = '#ffffff';
    g.fill();
    g.strokeStyle = OUT;
    g.lineWidth = 1.4;
    g.stroke();
    g.beginPath();
    g.arc(x + 0.7 + gz[0] * 0.55, -2.8 + gz[1] * 0.22, 2.6, 0, TAU);
    g.fillStyle = OUT;
    g.fill();
    g.beginPath();
    g.arc(x + 1.6 + gz[0] * 0.55, -3.9 + gz[1] * 0.22, 0.85, 0, TAU);
    g.fillStyle = '#ffffff';
    g.fill();
  }
  // an eyelash at each outer corner
  g.strokeStyle = OUT;
  g.lineCap = 'round';
  g.lineWidth = 1.2;
  g.beginPath();
  for (const [x, side] of [[xs[0], -1], [xs[1], 1]]) {
    g.moveTo(x + side * 4.2, -5.2);
    g.lineTo(x + side * 7.2, -6.6);
    g.moveTo(x + side * 4.8, -3.2);
    g.lineTo(x + side * 7.8, -3.4);
  }
  g.stroke();
  g.fillStyle = 'rgba(255, 122, 150, 0.45)';
  g.beginPath();
  g.ellipse(cx - 10, 4.8, 3.3, 2.1, 0, 0, TAU);
  g.ellipse(cx + 11.4, 4.8, 3.1, 2.1, 0, 0, TAU);
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.4;
  g.beginPath();
  if (blowing) {
    g.ellipse(cx + 1.8, 9, 2.1, 2.4, 0, 0, TAU);
    g.fillStyle = '#4a1b3c';
    g.fill();
  } else {
    g.moveTo(cx - 2.8, 7.8);
    g.quadraticCurveTo(cx + 0.8, 11.4, cx + 4.6, 7.8);
  }
  g.stroke();
  // her pointed nose, with a little turn down at the end
  g.beginPath();
  g.moveTo(cx - 0.6, -0.6);
  g.quadraticCurveTo(cx + 5.4, 0.8, cx + 8.2, 5.4);
  g.quadraticCurveTo(cx + 4, 5.8, cx - 0.2, 4);
  g.fillStyle = WITCH.nose;
  g.fill();
  g.lineWidth = 1.3;
  g.stroke();

  drawWitchHat(g, 0);
}

// a square gold buckle
function witchBuckle(g, x, y, w, h) {
  g.lineJoin = 'round';
  g.strokeStyle = OUT;
  g.lineWidth = 1.2;
  g.fillStyle = WITCH.gold;
  g.beginPath();
  g.roundRect(x - w / 2, y - h / 2, w, h, 1.4);
  g.fill();
  g.stroke();
  g.fillStyle = WITCH.black;
  g.beginPath();
  g.rect(x - w * 0.22, y - h * 0.2, w * 0.44, h * 0.4);
  g.fill();
  g.lineWidth = 0.8;
  g.stroke();
}

// a wide black brim, and a tall pointed cone whose tip bends over backwards, with a purple band and a gold buckle
function drawWitchHat(g, cx) {
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(cx + 15, -13);
  g.bezierCurveTo(cx + 9, -23, cx + 6, -36, cx + 1, -44.5);
  g.quadraticCurveTo(cx - 8, -43, cx - 25.5, -33);
  g.quadraticCurveTo(cx - 15, -37, cx - 8, -34.5);
  g.bezierCurveTo(cx - 10, -27, cx - 12.5, -20, cx - 14.5, -13);
  g.closePath();
  g.fillStyle = WITCH.black;
  g.fill();
  g.stroke();
  // the crease where it bends, and a shine up its front
  g.beginPath();
  g.moveTo(cx - 8, -34.5);
  g.quadraticCurveTo(cx - 3.5, -37, cx + 1.5, -35.5);
  g.lineWidth = 1.1;
  g.stroke();
  g.strokeStyle = 'rgba(190, 170, 235, 0.5)';
  g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(cx + 8.6, -23);
  g.quadraticCurveTo(cx + 5.4, -31, cx + 1.8, -39);
  g.stroke();
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.fillStyle = WITCH.purple;
  g.beginPath();
  g.moveTo(cx - 13.6, -20);
  g.quadraticCurveTo(cx, -22.4, cx + 11.4, -20);
  g.lineTo(cx + 13.8, -15);
  g.lineTo(cx - 14.4, -15);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = WITCH.black;
  g.beginPath();
  g.moveTo(cx - 29, -10);
  g.bezierCurveTo(cx - 24, -17.6, cx + 22, -18, cx + 29, -12.2);
  g.bezierCurveTo(cx + 22, -5.4, cx - 22, -5.2, cx - 29, -10);
  g.closePath();
  g.fill();
  g.stroke();
  witchBuckle(g, cx + 1, -18.2, 9, 7.6);
}

// Her wand: a short handle with a big ring on top, a film of soap stretched across it. Origin: the foot of the handle.
function drawBubbleWand(g) {
  const top = -WITCH_WAND;
  g.lineCap = 'round';
  for (const [col, wide] of [[OUT, 5.4], ['#8a5a36', 3.2]]) {
    g.strokeStyle = col;
    g.lineWidth = wide;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, top + 9);
    g.stroke();
  }
  g.beginPath();
  g.arc(0, top, 9.4, 0, TAU);
  const film = g.createLinearGradient(-8, top - 8, 8, top + 8);
  film.addColorStop(0, 'rgba(255, 150, 218, 0.8)');
  film.addColorStop(0.36, 'rgba(255, 224, 150, 0.55)');
  film.addColorStop(0.66, 'rgba(150, 232, 255, 0.6)');
  film.addColorStop(1, 'rgba(188, 160, 255, 0.82)');
  g.fillStyle = film;
  g.fill();
  for (const [col, wide] of [[OUT, 5.2], ['#a456cc', 2.8]]) {
    g.strokeStyle = col;
    g.lineWidth = wide;
    g.beginPath();
    g.arc(0, top, 9.4, 0, TAU);
    g.stroke();
  }
  g.strokeStyle = '#ffffff';
  g.lineWidth = 1.8;
  g.beginPath();
  g.arc(0, top, 5.4, Math.PI * 1.1, Math.PI * 1.42);
  g.stroke();
}

export const WITCH_WAND = 46;

// ------------------------------------------------------------ necromancer
function drawNecroBody(g, front, gz) {
  const cx = front ? 0 : 3;
  g.fillStyle = '#2a1f42';
  g.strokeStyle = OUT;
  g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(cx - 15, -14);
  g.quadraticCurveTo(cx - 8, -34, cx - 2, -36);
  g.quadraticCurveTo(cx + 8, -31, cx + 15, -14);
  g.closePath();
  g.fill();
  g.stroke();
  eggBody(g, '#33264f', '#1c1430');
  g.fillStyle = 'rgba(255, 255, 255, 0.05)';
  g.beginPath();
  g.ellipse(0, 11, 17, 10, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#0c0714';
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.beginPath();
  g.ellipse(cx, -4, front ? 15 : 13, 11.5, 0, 0, TAU);
  g.fill();
  g.stroke();
  const xs = front ? [-6.2, 6.2] : [-2, 9];
  for (const x of xs) {
    const gr = g.createRadialGradient(x, -4.4, 0.5, x, -4.4, 5.6);
    gr.addColorStop(0, 'rgba(210, 150, 255, 0.85)');
    gr.addColorStop(1, 'rgba(210, 150, 255, 0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, -4.4, 5.6, 0, TAU);
    g.fill();
    g.fillStyle = '#c590ff';
    g.beginPath();
    g.ellipse(x, -4.4, 2.5, 1.8, 0, 0, TAU);
    g.fill();
  }
  g.fillStyle = '#4b3a68';
  g.strokeStyle = OUT;
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(-20, 8);
  g.quadraticCurveTo(0, 12, 20, 8);
  g.lineTo(19.4, 13.6);
  g.quadraticCurveTo(0, 17.4, -19.4, 13.6);
  g.closePath();
  g.fill();
  g.stroke();
}

function drawNecroStaff(g, glow) {
  g.lineCap = 'round';
  g.strokeStyle = OUT;
  g.lineWidth = 4.6;
  g.beginPath();
  g.moveTo(0, -34);
  g.lineTo(0.4, 26);
  g.stroke();
  g.strokeStyle = '#3d2f52';
  g.lineWidth = 2.8;
  g.beginPath();
  g.moveTo(0, -34);
  g.lineTo(0.4, 26);
  g.stroke();
  if (glow) {
    const gr = g.createRadialGradient(0, -43, 1, 0, -43, 17);
    gr.addColorStop(0, 'rgba(150, 255, 150, 0.7)');
    gr.addColorStop(1, 'rgba(150, 255, 150, 0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, -43, 17, 0, TAU);
    g.fill();
  }
  g.fillStyle = '#f1ecdc';
  g.strokeStyle = OUT;
  g.lineWidth = 1.6;
  g.beginPath();
  g.arc(0, -44, 7.4, Math.PI * 0.92, Math.PI * 2.08);
  g.lineTo(5, -36);
  g.lineTo(-5, -36);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = glow ? '#7dff7d' : '#120d1c';
  g.beginPath();
  g.ellipse(-2.9, -44, 2, 2.4, 0, 0, TAU);
  g.ellipse(2.9, -44, 2, 2.4, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#120d1c';
  g.beginPath();
  g.moveTo(0, -41.4);
  g.lineTo(-1.2, -39.2);
  g.lineTo(1.2, -39.2);
  g.closePath();
  g.fill();
  g.strokeStyle = '#120d1c';
  g.lineWidth = 0.8;
  g.beginPath();
  for (const x of [-2.4, 0, 2.4]) {
    g.moveTo(x, -37.6);
    g.lineTo(x, -36);
  }
  g.stroke();
}

// ------------------------------------------------------------ skeleton
function drawSkelBody(g, front, gz) {
  eggBody(g, '#f1eddf', '#cdc6b0');
  g.strokeStyle = 'rgba(70, 64, 50, 0.65)';
  g.lineWidth = 1.2;
  g.beginPath();
  for (const y of [10, 15, 20]) {
    g.moveTo(-14 + (y - 10) * 0.2, y);
    g.quadraticCurveTo(0, y + 3, 14 - (y - 10) * 0.2, y);
  }
  g.moveTo(0, 8);
  g.lineTo(0, 22);
  g.stroke();
  const xs = front ? [-7.6, 7.6] : [-2.4, 11.6];
  for (const x of xs) {
    g.fillStyle = '#17141a';
    g.beginPath();
    g.ellipse(x, -4.6, 5.2, 5.8, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#fdfdf8';
    g.beginPath();
    g.arc(x + gz[0] * 0.9 + 1, -4 + gz[1] * 0.7, 1.4, 0, TAU);
    g.fill();
  }
  const mx = front ? 0 : 4.6;
  g.fillStyle = '#17141a';
  g.beginPath();
  g.moveTo(mx, 1.6);
  g.lineTo(mx - 1.9, 4.8);
  g.lineTo(mx + 1.9, 4.8);
  g.closePath();
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.1;
  g.beginPath();
  g.moveTo(mx - 6.5, 7.4);
  g.quadraticCurveTo(mx, 9.6, mx + 6.5, 7.4);
  for (let x = -5; x <= 5; x += 2.5) {
    g.moveTo(mx + x, 7.9);
    g.lineTo(mx + x, 9.6);
  }
  g.stroke();
}

function drawBoneSword(g) {
  g.lineCap = 'round';
  g.strokeStyle = OUT;
  g.lineWidth = 3.6;
  g.beginPath();
  g.moveTo(-6, 0);
  g.lineTo(30, 0);
  g.stroke();
  g.strokeStyle = '#a9adb8';
  g.lineWidth = 1.9;
  g.beginPath();
  g.moveTo(2, 0);
  g.lineTo(30, 0);
  g.stroke();
  g.strokeStyle = '#6b4a2a';
  g.lineWidth = 2.2;
  g.beginPath();
  g.moveTo(-5, 0);
  g.lineTo(0, 0);
  g.stroke();
  g.strokeStyle = OUT;
  g.lineWidth = 3.2;
  g.beginPath();
  g.moveTo(1.4, -4);
  g.lineTo(1.4, 4);
  g.stroke();
  g.strokeStyle = '#d6b24a';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(1.4, -4);
  g.lineTo(1.4, 4);
  g.stroke();
}

// ------------------------------------------------------------ the Magician
// A masked showman: a deep ruby egg in a white tail coat with a tall stand-up collar lined in crimson, a black mask over
// his eyes, a knowing half smile, and a tall white top hat with a crimson band and a gold star.
const SHOW = { white: '#f7f4fc', shade: '#d6cfe6', crimson: '#d62f45', gold: '#ffc531', night: '#241f30' };

function drawMagicianBody(g, front, gz) {
  const cx = front ? 0 : 4.6;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  // the collar standing up behind him in two sharp wings
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  for (const side of [-1, 1]) {
    const out = front ? 0 : side < 0 ? 1 : -1.6;
    const X = (x) => side * (x + out);
    g.beginPath();
    g.moveTo(X(11), 15);
    g.quadraticCurveTo(X(22), 9, X(32), -11);
    g.quadraticCurveTo(X(23.5), -5.5, X(14), -8);
    g.closePath();
    g.fillStyle = SHOW.white;
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(X(17), 6);
    g.quadraticCurveTo(X(24), 1, X(28.4), -7.4);
    g.quadraticCurveTo(X(22.6), -3.6, X(17.5), -4.6);
    g.closePath();
    g.fillStyle = SHOW.crimson;
    g.fill();
  }
  eggBody(g, '#b92c50', '#79142f');
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 20.2, 22.5, 0, 0, TAU);
  g.clip();
  // his white coat, its lapels cut away over a dark waistcoat
  g.fillStyle = SHOW.white;
  g.fillRect(-24, 8.6, 48, 20);
  g.beginPath();
  g.moveTo(cx - 9, 8.6);
  g.lineTo(cx + 9, 8.6);
  g.lineTo(cx, 23);
  g.closePath();
  g.fillStyle = SHOW.night;
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.2;
  g.stroke();
  g.beginPath();
  g.moveTo(-24, 8.6);
  g.lineTo(24, 8.6);
  g.stroke();
  g.fillStyle = SHOW.gold;
  for (const y of [16.6, 20]) {
    g.beginPath();
    g.arc(cx, y, 1, 0, TAU);
    g.fill();
  }
  g.restore();
  // a crimson bow tie with a gold knot
  g.fillStyle = SHOW.crimson;
  g.strokeStyle = OUT;
  g.lineWidth = 1.2;
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx, 11);
    g.lineTo(cx + side * 6.8, 7.8);
    g.lineTo(cx + side * 6.8, 14.2);
    g.closePath();
    g.fill();
    g.stroke();
  }
  g.beginPath();
  g.arc(cx, 11, 2.1, 0, TAU);
  g.fillStyle = SHOW.gold;
  g.fill();
  g.stroke();
  // the mask, drawn up to a point at each side
  g.beginPath();
  g.moveTo(cx - 16.6, -10.6);
  g.quadraticCurveTo(cx - 8, -11, cx, -7.4);
  g.quadraticCurveTo(cx + 8, -11, cx + 16.6, -10.6);
  g.quadraticCurveTo(cx + 15.4, 2, cx + 7.6, 2.2);
  g.quadraticCurveTo(cx + 2.4, 2, cx, -1.4);
  g.quadraticCurveTo(cx - 2.4, 2, cx - 7.6, 2.2);
  g.quadraticCurveTo(cx - 15.4, 2, cx - 16.6, -10.6);
  g.closePath();
  g.fillStyle = SHOW.night;
  g.fill();
  g.lineWidth = 1.2;
  g.stroke();
  bigEyes(g, [cx - 7.4, cx + 7.4], gz, -3.8, 4.1, 4.2, 1.2, 2.6);
  // half a smile, higher on one side
  g.strokeStyle = OUT;
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(cx - 2.6, 4.9);
  g.quadraticCurveTo(cx + 2, 6.9, cx + 5.8, 3.4);
  g.stroke();
  drawTopHat(g, 0);
}

// a tall white top hat, tipped back a little, with a crimson band and a gold star on it
function drawTopHat(g, cx) {
  g.save();
  g.translate(cx, -12.5);
  g.rotate(-0.1);
  g.lineJoin = 'round';
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.fillStyle = SHOW.white;
  g.beginPath();
  g.moveTo(-12.4, -2);
  g.lineTo(-14, -27);
  g.quadraticCurveTo(0, -31, 14, -27);
  g.lineTo(12.4, -2);
  g.closePath();
  g.fill();
  g.stroke();
  // shaded down one side
  g.fillStyle = SHOW.shade;
  g.beginPath();
  g.moveTo(5.4, -28.6);
  g.quadraticCurveTo(10, -28.4, 13.2, -26.8);
  g.lineTo(11.7, -3);
  g.lineTo(5, -3.6);
  g.closePath();
  g.fill();
  g.fillStyle = SHOW.crimson;
  g.beginPath();
  g.moveTo(-13, -11.6);
  g.quadraticCurveTo(0, -13.4, 13, -11.6);
  g.lineTo(12.4, -3.4);
  g.quadraticCurveTo(0, -5, -12.4, -3.4);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = SHOW.gold;
  star5(g, 1.5, -8.2, 4.4, 1.95);
  g.fill();
  g.lineWidth = 0.9;
  g.stroke();
  g.lineWidth = 1.5;
  g.fillStyle = SHOW.white;
  g.beginPath();
  g.ellipse(0, -0.6, 22, 3.9, 0, 0, TAU);
  g.fill();
  g.stroke();
  g.restore();
}

// his wand, black with white ends, held in a white glove. Origin: his grip
function drawMagicWand(g) {
  g.lineCap = 'round';
  for (const [col, wide, from, to] of [[OUT, 5.6, 7, -30], ['#2b2636', 3.4, 7, -30], ['#fbfaf5', 3.4, -22, -30], ['#fbfaf5', 3.4, 7, 4]]) {
    g.strokeStyle = col;
    g.lineWidth = wide;
    g.beginPath();
    g.moveTo(0, from);
    g.lineTo(0, to);
    g.stroke();
  }
  g.beginPath();
  g.arc(0, 0, 4.6, 0, TAU);
  g.fillStyle = '#fbfaf5';
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.stroke();
}

export const MAGIC_WAND = 30;

// What the Wizard, the Bubble Witch and the Magician drop, and the ghosts they all leave behind.
export const EGG_DROPS = {
  magician(g) {
    g.scale(0.58, 0.58);
    g.translate(0, 26);
    drawTopHat(g, 0);
  },
  bubblewitch(g) {
    g.scale(0.55, 0.55);
    g.translate(0, 20);
    drawWitchHat(g, 0);
  },
  mage(g) {
    g.scale(0.55, 0.55);
    g.translate(0, 20);
    drawWizardHat(g, 0);
  },
};

const GHOSTS = {
  zombie: ['#eef3e8', '#c4d2b8', (g) => {
    g.strokeStyle = '#a3b494';
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(-3, -17);
    g.lineTo(-5, -25);
    g.moveTo(2, -18);
    g.lineTo(1, -27);
    g.stroke();
  }],
  mage: ['#f4eff9', '#d1c4e0', (g) => {
    g.fillStyle = '#b9bde6';
    g.strokeStyle = '#8f93c4';
    g.lineWidth = 1;
    g.beginPath();
    g.ellipse(0, -9, 15, 3.6, 0, 0, TAU);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(-8, -9);
    g.quadraticCurveTo(-3, -22, 3, -28);
    g.quadraticCurveTo(5, -20, 8, -9);
    g.closePath();
    g.fill();
    g.stroke();
  }],
  bubblewitch: ['#eef9fb', '#c4dde4', () => {}],
  magician: ['#f7f4fc', '#d6cfe6', () => {}],
  necromancer: ['#ece8f4', '#c8bfd9', (g) => {
    g.fillStyle = '#c3b8d8';
    g.strokeStyle = '#a094ba';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(-9, -12);
    g.quadraticCurveTo(-4, -26, 0, -27);
    g.quadraticCurveTo(5, -22, 9, -12);
    g.closePath();
    g.fill();
    g.stroke();
  }],
  skeleton: ['#faf8f0', '#dcd8c8', (g) => {
    g.fillStyle = '#6b6860';
    g.beginPath();
    g.ellipse(-4, -14, 2.2, 2.6, 0, 0, TAU);
    g.ellipse(4, -14, 2.2, 2.6, 0, 0, TAU);
    g.fill();
  }],
};

export function buildEggArt() {
  // (so their ghosts, and a hat knocked flying, are their own hats and not a soldier's helmet)
  Object.assign(DROPS, EGG_DROPS);
  const witch = (front, gz, blowing) => makeLayer(-40, -48, 40, 36, (g) => drawWitchBody(g, front, gz, blowing));
  const art = {
    zombie: { feet: feetSet('#4d6630'), ...eggSet(drawZombieBody) },
    mage: {
      feet: feetSet('#25232e'),
      // taller layers than the other eggs, for his hat above and his beard below
      torso: makeLayer(-40, -48, 40, 36, (g) => drawWizardBody(g, false, GAZE3[0])),
      torsoAngry: makeLayer(-40, -48, 40, 36, (g) => drawWizardBody(g, false, GAZE3[0])),
      torsoSide: GAZE3.map((gz) => makeLayer(-40, -48, 40, 36, (g) => drawWizardBody(g, false, gz))),
      staff: makeLayer(-10, -66, 10, 6, (g) => drawWizardStaff(g, '#8ff0fb')),
      staffPink: makeLayer(-10, -66, 10, 6, (g) => drawWizardStaff(g, '#ff62ea')),
    },
    magician: {
      feet: feetSet('#241f30'),
      torso: makeLayer(-40, -48, 40, 36, (g) => drawMagicianBody(g, false, GAZE3[0])),
      torsoAngry: makeLayer(-40, -48, 40, 36, (g) => drawMagicianBody(g, false, GAZE3[0])),
      torsoSide: GAZE3.map((gz) => makeLayer(-40, -48, 40, 36, (g) => drawMagicianBody(g, false, gz))),
      wand: makeLayer(-8, -36, 8, 12, drawMagicWand),
    },
    bubblewitch: {
      feet: feetSet('#1f1a2a'),
      torso: witch(false, GAZE3[0], false),
      torsoAngry: witch(false, GAZE3[0], false),
      torsoSide: GAZE3.map((gz) => witch(false, gz, false)),
      torsoBlow: witch(false, GAZE3[0], true),
      wand: makeLayer(-16, -62, 16, 6, drawBubbleWand),
    },
    necromancer: {
      feet: feetSet('#1c1430'),
      ...eggSet(drawNecroBody),
      staff: makeLayer(-12, -56, 12, 28, (g) => drawNecroStaff(g, false)),
      staffGlow: makeLayer(-22, -64, 22, 28, (g) => drawNecroStaff(g, true)),
    },
    skeleton: {
      feet: feetSet('#d9d3bd'),
      ...eggSet(drawSkelBody),
      sword: makeLayer(-8, -6, 34, 6, drawBoneSword),
    },
  };
  for (const [id, [tint, edge, head]] of Object.entries(GHOSTS)) {
    art[id].ghost = makeLayer(-26, -30, 26, 26, (g) => ghostBody(g));
  }
  art.magicdouble = art.magician; // (the whole point: you can't tell them apart)
  return art;
}
