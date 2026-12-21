import { TAU, K } from './config.js?v=714';
import { makeLayer, rr, OUT, drawSniperEyes, withArtFiner } from './sprites.js?v=714';
import { FEET_POSES, drawFeet } from './sprites.js?v=714';
import { drawLimpyBody, drawLimpyFeet, drawLimpyDrop } from './art_limpy.js?v=714';
import { drawGoalieBody, drawGoalieStick, drawGoalieDrop } from './art_goalie.js?v=714';
import { drawPantheonBody, drawPantheonFeet, drawPantheonCape, drawPantheonFlame, PANTHEON_FLAMES, drawPantheonSword, drawPantheonDrop } from './art_pantheon.js?v=714';
import { eggBody, bigEyes, feetSet, eggSet, ghostBody, GAZE3, DROPS } from './art_units.js?v=714';
import { drawOrb } from './gravity.js?v=714';
import { drawSnoozeBody, drawSnoozeCap, drawBedpost, drawPillow } from './art_snooze.js?v=714';
import { drawSaltBody, drawSaltCutlass, drawSaltAnchor, drawDeckBody, drawDeckSword, saltDrop, deckDrop } from './art_salt.js?v=714';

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
// The Wizard's build: a green egg with a purple sash and a gold buckle, purple hair, no nose, and a tall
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
// A teal egg in a midnight coat edged with flame, a gold monocle on a chain and a fine curled moustache, under a
// midnight top hat with a flame-coloured band and a long phoenix feather.
const SHOW = { skin: '#35c6bd', shade: '#17848c', coat: '#14293f', coatLite: '#25476a', flame: '#ff7a1c', ember: '#e23d1c', gold: '#ffc531' };

function drawMagicianBody(g, front, gz, bare) {
  const cx = front ? 0 : 4.8;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  eggBody(g, SHOW.skin, SHOW.shade);
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 20.2, 22.5, 0, 0, TAU);
  g.clip();
  // his coat, cut low in a deep V
  g.fillStyle = SHOW.coat;
  g.beginPath();
  g.moveTo(-26, 4);
  g.quadraticCurveTo(cx - 14, 6, cx, 19.5);
  g.quadraticCurveTo(cx + 14, 6, 26, 4);
  g.lineTo(26, 28);
  g.lineTo(-26, 28);
  g.closePath();
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.3;
  g.stroke();
  // edged with flame
  g.strokeStyle = SHOW.flame;
  g.lineWidth = 2.6;
  g.beginPath();
  g.moveTo(-24, 6.6);
  g.quadraticCurveTo(cx - 14, 8.4, cx, 22);
  g.quadraticCurveTo(cx + 14, 8.4, 24, 6.6);
  g.stroke();
  g.restore();
  // a flame-shaped clasp where the coat closes
  g.beginPath();
  g.moveTo(cx, 13);
  g.bezierCurveTo(cx + 5.4, 18, cx + 4.6, 23, cx, 23);
  g.bezierCurveTo(cx - 4.6, 23, cx - 5.2, 18.6, cx - 1.8, 16.2);
  g.quadraticCurveTo(cx - 1.2, 18, cx, 18.2);
  g.quadraticCurveTo(cx + 1.2, 16.4, cx, 13);
  g.closePath();
  g.fillStyle = SHOW.gold;
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.2;
  g.stroke();
  const xs = [cx - 7.4, cx + 7.4];
  bigEyes(g, xs, gz, -3.8, 4.3, 4.4, 1.4, 2.7);
  // one eyebrow up
  g.strokeStyle = OUT;
  g.lineWidth = 1.7;
  g.beginPath();
  g.moveTo(xs[0] - 4, -9.4);
  g.quadraticCurveTo(xs[0], -10, xs[0] + 3.8, -8.8);
  g.moveTo(xs[1] - 3.8, -9.8);
  g.quadraticCurveTo(xs[1] + 0.4, -12.2, xs[1] + 4.6, -10);
  g.stroke();
  // the monocle over his near eye, with its chain looping down to his coat
  for (const [col, wide] of [[OUT, 3], [SHOW.gold, 1.5]]) {
    g.strokeStyle = col;
    g.lineWidth = wide;
    g.beginPath();
    g.arc(xs[1], -3.8, 6.1, 0, TAU);
    g.moveTo(xs[1] + 5.4, -1);
    g.bezierCurveTo(xs[1] + 11, 5, xs[1] + 7, 12, cx + 4, 15.4);
    g.stroke();
  }
  g.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  g.lineWidth = 1.1;
  g.beginPath();
  g.arc(xs[1], -3.8, 4.6, Math.PI * 1.12, Math.PI * 1.4);
  g.stroke();
  // a small smile under a fine moustache curled up at both ends
  g.strokeStyle = OUT;
  g.lineWidth = 1.4;
  g.beginPath();
  g.arc(cx + 0.4, 5.4, 2.8, Math.PI * 0.2, Math.PI * 0.8);
  g.stroke();
  g.fillStyle = '#10202e';
  for (const side of [-1, 1]) {
    const X = (x) => cx + 0.4 + side * x;
    g.beginPath();
    g.moveTo(X(0), 3.2);
    g.quadraticCurveTo(X(3.4), 1.8, X(6), 3.9);
    g.quadraticCurveTo(X(9.4), 5.4, X(10), 1.6);
    g.quadraticCurveTo(X(11.2), 6.6, X(6.4), 6.2);
    g.quadraticCurveTo(X(3), 5.8, X(0), 4.9);
    g.closePath();
    g.fill();
  }
  if (!bare) {
    drawTopHat(g, 0);
    return;
  }
  // with his hat off: a neat curl of dark hair
  g.fillStyle = '#10202e';
  g.beginPath();
  g.moveTo(cx - 11, -18.6);
  g.quadraticCurveTo(cx - 4, -28.4, cx + 7, -24.4);
  g.quadraticCurveTo(cx + 13.4, -22, cx + 9.6, -18.6);
  g.quadraticCurveTo(cx + 9, -22, cx + 4.4, -21.4);
  g.quadraticCurveTo(cx - 3, -23, cx - 11, -18.6);
  g.closePath();
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.1;
  g.stroke();
}

// a midnight top hat with a curled brim, leaning back, with a flame-coloured band and a long feather swept up out of it
function drawTopHat(g, cx) {
  g.save();
  g.translate(cx, -12.5);
  g.rotate(-0.13);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  // the feather, behind the crown: red, with an orange middle and a gold heart, and an eye near its tip
  for (const [fill, k] of [[SHOW.ember, 1], [SHOW.flame, 0.66], [SHOW.gold, 0.3]]) {
    g.save();
    g.translate(-9, -8);
    g.beginPath();
    g.moveTo(0, 1);
    g.bezierCurveTo(-8 * k - 5, -4, -17 - 3 * k, -13 + 4 * (1 - k), -22 * (0.5 + 0.5 * k), -28 * (0.45 + 0.55 * k));
    g.bezierCurveTo(-9 * k - 3, -26 * k, -2 + 5 * k, -16 * k - 3, 3 * k + 1, -3);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    if (k === 1) {
      g.strokeStyle = OUT;
      g.lineWidth = 1.3;
      g.stroke();
    }
    g.restore();
  }
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.fillStyle = SHOW.coat;
  g.beginPath();
  g.moveTo(-12.2, -2);
  g.quadraticCurveTo(-10.6, -13, -13.6, -24.6);
  g.quadraticCurveTo(0, -30.4, 13.6, -24.6);
  g.quadraticCurveTo(10.6, -13, 12.2, -2);
  g.closePath();
  g.fill();
  g.stroke();
  g.strokeStyle = SHOW.coatLite;
  g.lineWidth = 2.4;
  g.beginPath();
  g.moveTo(-7.8, -22.4);
  g.quadraticCurveTo(-6.4, -17, -7.2, -13);
  g.stroke();
  // the band, its top edge licking up like flames
  g.beginPath();
  g.moveTo(-12, -3.2);
  g.lineTo(-11.6, -10);
  for (const [px, py] of [[-8, -8.4], [-5, -13.4], [-1.6, -8.8], [2.4, -14.6], [5.4, -8.8], [8.6, -12.6], [11.6, -9]]) g.lineTo(px, py);
  g.lineTo(12, -3.2);
  g.quadraticCurveTo(0, -5, -12, -3.2);
  g.closePath();
  g.fillStyle = SHOW.flame;
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.2;
  g.stroke();
  // the brim, turned up at its ends
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(-22.5, -4.6);
  g.quadraticCurveTo(-18, -6.4, -13, -3);
  g.quadraticCurveTo(0, -5.2, 13, -3);
  g.quadraticCurveTo(18, -6.4, 22.5, -4.6);
  g.quadraticCurveTo(18, 3.6, 0, 3.2);
  g.quadraticCurveTo(-18, 3.6, -22.5, -4.6);
  g.closePath();
  g.fillStyle = SHOW.coat;
  g.fill();
  g.stroke();
  g.restore();
}

// the same hat as his ghost wears it: the origin is the middle of the brim
export function drawMagicHatWorn(g) {
  g.save();
  g.translate(0, 12.5);
  drawTopHat(g, 0);
  g.restore();
}

// his wand, midnight with gold ends and a flame-coloured crystal at its tip, held in a midnight glove. Origin: his grip
function drawMagicWand(g) {
  g.lineCap = 'round';
  for (const [col, wide, from, to] of [[OUT, 5.6, 7, -27], ['#14293f', 3.4, 7, -27], ['#ffc531', 3.4, -23, -27], ['#ffc531', 3.4, 7, 4.4]]) {
    g.strokeStyle = col;
    g.lineWidth = wide;
    g.beginPath();
    g.moveTo(0, from);
    g.lineTo(0, to);
    g.stroke();
  }
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(0, -35);
  g.lineTo(4.2, -29.6);
  g.lineTo(0, -25.4);
  g.lineTo(-4.2, -29.6);
  g.closePath();
  g.fillStyle = '#ff7a1c';
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.4;
  g.stroke();
  g.fillStyle = '#fff0a8';
  g.beginPath();
  g.arc(-0.9, -30.4, 1.3, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(0, 0, 4.6, 0, Math.PI * 2);
  g.fillStyle = '#25476a';
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.stroke();
}

export const MAGIC_WAND = 30;

// ------------------------------------------------------------ the Genie
// A rose-pink egg in an open violet waistcoat with pointed gold shoulders and a gold sash, a long black topknot flowing
// back from a gold band, sharp brows, a smirk and a pointed goatee, and a gold hoop in his ear, on little violet feet
// like everyone else's. Put down, he is only his golden lamp.
const GENIE = { skin: '#f47ab4', shade: '#c23f80', vest: '#4a2f8c', gold: '#ffc531', goldDark: '#d98f12', hair: '#241a33' };

// the topknot: a great mane of it flowing up and back from the top of his head, parting into two tails
function drawGenieKnot(g, cx) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.fillStyle = GENIE.hair;
  g.beginPath();
  g.moveTo(cx - 3, -27);
  g.bezierCurveTo(cx - 3, -41.6, cx - 18.4, -46.8, cx - 28.6, -40);
  g.bezierCurveTo(cx - 36, -35, cx - 33.4, -27.6, cx - 42.6, -21.4);
  g.bezierCurveTo(cx - 35.6, -19.6, cx - 30.6, -22, cx - 28.6, -27.2);
  g.bezierCurveTo(cx - 27, -21.8, cx - 28, -16.6, cx - 32.8, -11);
  g.bezierCurveTo(cx - 23.2, -13.8, cx - 18.4, -21, cx - 19.4, -30);
  g.bezierCurveTo(cx - 14.4, -35, cx - 11, -31, cx - 10, -26);
  g.closePath();
  g.fill();
  g.stroke();
  // the light running along it
  g.strokeStyle = '#6a559a';
  g.lineWidth = 1.7;
  g.beginPath();
  g.moveTo(cx - 8.4, -34.6);
  g.bezierCurveTo(cx - 15, -42.8, cx - 27, -39.8, cx - 30.4, -31.4);
  g.bezierCurveTo(cx - 31.8, -27.4, cx - 34, -24.8, cx - 37.2, -23);
  g.moveTo(cx - 15.6, -35);
  g.bezierCurveTo(cx - 23, -35.4, cx - 23, -27, cx - 24.2, -22);
  g.quadraticCurveTo(cx - 25.4, -18.2, cx - 28, -15.6);
  g.stroke();
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.beginPath();
  g.ellipse(cx - 6.4, -23.6, 8.6, 4.6, -0.12, 0, TAU);
  g.fill();
  g.stroke();
  // the gold band round it
  g.beginPath();
  g.roundRect(cx - 12.8, -30.2, 12.8, 6, 2.4);
  g.fillStyle = GENIE.gold;
  g.fill();
  g.stroke();
}

// the gold shoulders of his waistcoat, sweeping out to a point on either side
function drawGenieShoulders(g, cx) {
  for (const side of [-1, 1]) {
    const x = cx * 0.3;
    g.beginPath();
    g.moveTo(x + side * 12.8, 5.6);
    g.quadraticCurveTo(side * 21, 4.6, side * 30, -1.8);
    g.quadraticCurveTo(side * 28.2, 5.8, side * 21.6, 9.8);
    g.quadraticCurveTo(x + side * 16.4, 10.2, x + side * 12.8, 5.6);
    g.closePath();
    g.fillStyle = GENIE.gold;
    g.fill();
    g.strokeStyle = OUT;
    g.lineWidth = 1.5;
    g.stroke();
    g.strokeStyle = GENIE.goldDark;
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(x + side * 17, 7.4);
    g.quadraticCurveTo(side * 22.8, 7, side * 26.4, 2.6);
    g.stroke();
  }
}

function drawGenieBody(g, front, gz, casting) {
  const cx = front ? 0 : 4.8;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  eggBody(g, GENIE.skin, GENIE.shade);
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 20.2, 22.5, 0, 0, TAU);
  g.clip();
  // the two halves of his waistcoat, open down the front
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx + side * 27, 0);
    g.quadraticCurveTo(cx + side * 17, 4, cx + side * 12.6, 3.4);
    g.quadraticCurveTo(cx + side * 4.4, 11, cx + side * 6.4, 27);
    g.lineTo(cx + side * 30, 27);
    g.closePath();
    g.fillStyle = GENIE.vest;
    g.fill();
    g.strokeStyle = OUT;
    g.lineWidth = 3.4;
    g.stroke();
    g.strokeStyle = GENIE.gold;
    g.lineWidth = 1.7;
    g.stroke();
  }
  // his sash
  g.fillStyle = GENIE.gold;
  g.fillRect(-24, 15.4, 48, 6);
  g.strokeStyle = OUT;
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(-24, 15.4);
  g.lineTo(24, 15.4);
  g.moveTo(-24, 21.4);
  g.lineTo(24, 21.4);
  g.stroke();
  g.restore();
  g.beginPath();
  g.ellipse(cx, 19.4, 3.2, 3.2, 0, 0, TAU);
  g.fillStyle = '#35d6c4';
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.2;
  g.stroke();
  drawGenieShoulders(g, cx);
  const xs = [cx - 7.4, cx + 7.4];
  bigEyes(g, xs, gz, -4, 4.4, 4.5, 1.4, 2.7);
  // sharp brows, low toward the middle and flicked up at the ends (more so as he casts)
  const keen = casting ? 0.9 : 0;
  g.fillStyle = GENIE.hair;
  g.strokeStyle = OUT;
  g.lineWidth = 1;
  for (const [x, side] of [[xs[0], -1], [xs[1], 1]]) {
    g.beginPath();
    g.moveTo(x - side * 4.2, -7.4 + keen * 0.7);
    g.quadraticCurveTo(x - side * 4.8, -9.8, x - side * 3, -10.6 + keen * 0.5);
    g.quadraticCurveTo(x + side * 0.6, -13.2, x + side * 4, -14.4 - keen);
    g.lineTo(x + side * 7.6, -13.2 - keen);
    g.quadraticCurveTo(x + side * 3, -11.4, x - side * 4.2, -7.4 + keen * 0.7);
    g.closePath();
    g.fill();
    g.stroke();
  }
  // a knowing smirk, higher on one side; a wide open grin as he casts
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.beginPath();
  if (casting) {
    g.moveTo(cx - 5.4, 3);
    g.quadraticCurveTo(cx + 0.6, 4.4, cx + 7, 2.2);
    g.quadraticCurveTo(cx + 5, 8.6, cx + 0.8, 8.4);
    g.quadraticCurveTo(cx - 3.4, 8.4, cx - 5.4, 3);
    g.closePath();
    g.fillStyle = '#5a1434';
    g.fill();
  } else {
    g.moveTo(cx - 4.2, 5);
    g.quadraticCurveTo(cx + 1.4, 7.6, cx + 6.6, 2.4);
    g.moveTo(cx + 5.2, 1.7);
    g.quadraticCurveTo(cx + 7.2, 1.8, cx + 7.8, 3.8);
  }
  g.stroke();
  // his pointed goatee, its tip flicked forward
  g.beginPath();
  g.moveTo(cx - 3.8, 9.4);
  g.quadraticCurveTo(cx + 0.8, 8.4, cx + 5.2, 9.2);
  g.bezierCurveTo(cx + 5, 12, cx + 3.4, 14.2, cx + 6.8, 16.8);
  g.bezierCurveTo(cx + 1.4, 17.4, cx - 3, 13.8, cx - 3.8, 9.4);
  g.closePath();
  g.fillStyle = GENIE.hair;
  g.fill();
  g.lineWidth = 1.3;
  g.stroke();
  drawGenieKnot(g, 0);
  // the hoop in his ear, on the side nearer us as he stands side on
  for (const [col, wide] of [[OUT, 3.6], [GENIE.gold, 1.9]]) {
    g.strokeStyle = col;
    g.lineWidth = wide;
    g.beginPath();
    g.arc(front ? -20 : -17.2, 0.6, 4, 0, TAU);
    g.stroke();
  }
}

// one of his hands, with a gold cuff at the wrist. Origin: its middle; the wrist is behind it
function drawGenieHand(g) {
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.lineJoin = 'round';
  g.beginPath();
  g.roundRect(-9.4, -4.4, 6, 8.8, 1.6);
  g.fillStyle = GENIE.gold;
  g.fill();
  g.stroke();
  g.beginPath();
  g.ellipse(0, 0, 5.4, 5, 0, 0, TAU);
  g.fillStyle = GENIE.skin;
  g.fill();
  g.stroke();
  // his thumb
  g.beginPath();
  g.ellipse(1.2, -4.6, 2, 2.6, 0.5, 0, TAU);
  g.fill();
  g.stroke();
}

// ------------------------------------------------------------ the Gobling Gizard
// Half genie, half wizard: the Genie's rose-pink egg, gold shoulders and hoop, in a wizard's long violet robe and white
// beard, with four of the Genie's ponytails fanned out of the top of his head.
const ROBE = '#5b2f9e';

// one ponytail, gathered in a gold band at (x, y): up, and curling over to `side` (-1 left, 1 right)
function drawPonytail(g, x, y, turn, side) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(side, 1);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.fillStyle = GENIE.hair;
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(-3.6, 0);
  g.bezierCurveTo(-6.4, -11, 0, -20.6, 10, -20.4);
  g.bezierCurveTo(19, -20, 20.6, -13, 27, -8);
  g.bezierCurveTo(21, -6.6, 17, -8.6, 15, -12.6);
  g.bezierCurveTo(10, -14.4, 5, -10, 3.6, 0);
  g.closePath();
  g.fill();
  g.stroke();
  g.strokeStyle = '#6a559a';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(-1.4, -8);
  g.bezierCurveTo(0, -16, 8, -19, 13.6, -16.6);
  g.quadraticCurveTo(18, -14.4, 20.6, -10.6);
  g.stroke();
  g.beginPath();
  g.roundRect(-5, -3.6, 10, 5.4, 2.2);
  g.fillStyle = GENIE.gold;
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.stroke();
  g.restore();
}

function drawPonytails(g, cx) {
  drawPonytail(g, cx - 13.6, -16.4, -0.62, -1);
  drawPonytail(g, cx + 13.6, -16.4, 0.62, 1);
  drawPonytail(g, cx - 5, -21.6, -0.14, -1);
  drawPonytail(g, cx + 5, -21.6, 0.14, 1);
}

function drawGizardBody(g, front, gz, casting) {
  const cx = front ? 0 : 4.8;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  eggBody(g, GENIE.skin, GENIE.shade);
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 20.2, 22.5, 0, 0, TAU);
  g.clip();
  // his robe, gold at the collar and dusted with stars, with a sash
  g.beginPath();
  g.moveTo(-26, 4);
  g.quadraticCurveTo(cx, 20, 26, 4);
  g.lineTo(26, 28);
  g.lineTo(-26, 28);
  g.closePath();
  g.fillStyle = ROBE;
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 3.6;
  g.stroke();
  g.strokeStyle = GENIE.gold;
  g.lineWidth = 1.9;
  g.stroke();
  g.fillStyle = GENIE.gold;
  g.fillRect(-24, 16.6, 48, 4.6);
  g.strokeStyle = OUT;
  g.lineWidth = 1.1;
  g.beginPath();
  g.moveTo(-24, 16.6);
  g.lineTo(24, 16.6);
  g.moveTo(-24, 21.2);
  g.lineTo(24, 21.2);
  g.stroke();
  g.fillStyle = '#ffe46b';
  for (const [x, y, r] of [[cx - 13, 12.6, 2.6], [cx + 13.4, 13, 2.2], [cx - 9, 24, 1.8], [cx + 11, 24.4, 2]]) {
    star5(g, x, y, r, r * 0.45);
    g.fill();
  }
  g.restore();
  drawGenieShoulders(g, cx);
  const xs = [cx - 7.4, cx + 7.4];
  bigEyes(g, xs, gz, -4, 4.4, 4.5, 1.4, 2.7);
  // bushy white brows, the Genie's shape (low in the middle as he casts)
  const keen = casting ? 1.4 : 0;
  g.fillStyle = '#fbfaf5';
  g.strokeStyle = OUT;
  g.lineWidth = 1;
  for (const [x, side] of [[xs[0], -1], [xs[1], 1]]) {
    g.beginPath();
    g.moveTo(x - side * 4.4, -8 + keen);
    g.quadraticCurveTo(x + side * 0.4, -13.4, x + side * 8, -13.6 - keen);
    g.quadraticCurveTo(x + side * 3.4, -9.6, x - side * 4.4, -6.6 + keen);
    g.closePath();
    g.fill();
    g.stroke();
  }
  // the wizard's beard, down to a point, and a curling moustache over it
  g.beginPath();
  g.moveTo(cx + 3.4, 28.6);
  g.bezierCurveTo(cx - 0.4, 23, cx - 9, 15, cx - 8.4, 7);
  g.bezierCurveTo(cx - 5, 3.4, cx + 6, 3.4, cx + 9.6, 7);
  g.bezierCurveTo(cx + 9.8, 15, cx + 6, 22.6, cx + 3.4, 28.6);
  g.closePath();
  g.fillStyle = '#fbfaf5';
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.stroke();
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx + 0.6, 4.2);
    g.quadraticCurveTo(cx + 0.6 + side * 6, 2.6, cx + 0.6 + side * 12, 8.6);
    g.quadraticCurveTo(cx + 0.6 + side * 6, 9.4, cx + 0.6, 7.2);
    g.closePath();
    g.fill();
    g.stroke();
  }
  drawPonytails(g, 0);
  // the hoop in his ear
  for (const [col, wide] of [[OUT, 3.6], [GENIE.gold, 1.9]]) {
    g.strokeStyle = col;
    g.lineWidth = wide;
    g.beginPath();
    g.arc(front ? -20 : -17.6, 0.6, 4, 0, TAU);
    g.stroke();
  }
}

// his staff: dark wood bound in gold, with a gold cup at the top for the little tornado to stand in. Origin: the grip
function drawGizardStaff(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  for (const [col, wide] of [[OUT, 5.6], ['#8a5a2b', 3]]) {
    g.strokeStyle = col;
    g.lineWidth = wide;
    g.beginPath();
    g.moveTo(0, 23);
    g.quadraticCurveTo(1.6, 0, 0, -21);
    g.stroke();
  }
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.fillStyle = GENIE.gold;
  for (const y of [-13, 9]) {
    g.beginPath();
    g.roundRect(-3, y, 6.4, 3.6, 1.4);
    g.fill();
    g.stroke();
  }
  g.beginPath();
  g.moveTo(-6.6, -27);
  g.quadraticCurveTo(-5.4, -20, 0, -20);
  g.quadraticCurveTo(5.4, -20, 6.6, -27);
  g.quadraticCurveTo(0, -23.6, -6.6, -27);
  g.closePath();
  g.fill();
  g.stroke();
}

// what his ghost keeps
export function drawGizardTailsWorn(g) {
  g.save();
  g.translate(0, 20);
  drawPonytails(g, 0);
  g.restore();
}

// his lamp. Origin: the middle of its foot. The spout curls up in front, and its tip is at GENIE_SPOUT
export const GENIE_SPOUT = [20, -13];
export function drawGenieLamp(g, lw = 1) { // (lw: thins the outline, for one drawn large)
  g.lineJoin = 'round';
  g.lineCap = 'round';
  // the handle behind
  for (const [col, wide] of [[OUT, 2.8 + 2.6 * lw], [GENIE.gold, 2.8]]) {
    g.strokeStyle = col;
    g.lineWidth = wide;
    g.beginPath();
    g.moveTo(-9, -9.4);
    g.bezierCurveTo(-19, -14, -21, -3, -10, -4.6);
    g.stroke();
  }
  g.strokeStyle = OUT;
  g.lineWidth = 1.5 * lw;
  g.fillStyle = GENIE.goldDark;
  g.beginPath();
  g.moveTo(-5.6, 0);
  g.quadraticCurveTo(-4, -4, 0, -4);
  g.quadraticCurveTo(4, -4, 5.6, 0);
  g.closePath();
  g.fill();
  g.stroke();
  // the bowl, drawn out into the spout
  g.fillStyle = GENIE.gold;
  g.beginPath();
  g.moveTo(-11.4, -7.4);
  g.quadraticCurveTo(-11, -12.6, 0, -12.6);
  g.quadraticCurveTo(9, -12.2, 13, -9);
  g.quadraticCurveTo(17, -9.6, 18, -14.4);
  g.lineTo(22.4, -12.6);
  g.quadraticCurveTo(19, -3, 8, -3);
  g.quadraticCurveTo(0, -2.4, -6, -3.4);
  g.quadraticCurveTo(-11, -4.4, -11.4, -7.4);
  g.closePath();
  g.fill();
  g.stroke();
  // its lid and knob
  g.beginPath();
  g.moveTo(-5.4, -12.2);
  g.quadraticCurveTo(0, -17.6, 5.4, -12.2);
  g.closePath();
  g.fill();
  g.stroke();
  g.beginPath();
  g.arc(0, -17.4, 2, 0, TAU);
  g.fill();
  g.stroke();
  g.strokeStyle = 'rgba(255, 246, 190, 0.95)';
  g.lineWidth = 1.7;
  g.beginPath();
  g.moveTo(-7.4, -8.6);
  g.quadraticCurveTo(-3, -10.8, 3, -10.4);
  g.stroke();
}

// the topknot as his ghost wears it: the origin sits on the crown of its head
export function drawGenieKnotWorn(g) {
  g.save();
  g.translate(6.4, 23);
  drawGenieKnot(g, 0);
  g.restore();
}

// ------------------------------------------------------------ the Druid
// An old moss wizard, in the Wizard's build: a warm tan egg with a long mossy beard and moustache, bushy brows, and a
// weathered brown hat with a bent tip and vines wound round it. His staff is a gnarled root that curls over at the top.
// (He wears an earthy brown cape, drawn live behind him.)
// (the colours are set well apart: light skin under a near-black hat, bright vines on it, and a deep green beard with a
// lime moustache and brows)
const DRUID = { skin: '#fbd29a', shade: '#d6975a', hat: '#4b2a18', hatDeep: '#241106', wood: '#6b3c1b', woodLite: '#e8ad62', vine: '#5ccc1f', vineLite: '#d2fb62', leaf: '#35b836', pale: '#bdf23a', moss: '#2f7d2c', mossLite: '#cdef4c', mossDeep: '#154d17' };

function blade(g, x, y, angle, long, wide, fill, line = 1.5) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(long * 0.22, -wide, long * 0.72, -wide * 0.82, long, 0);
  g.bezierCurveTo(long * 0.72, wide * 0.82, long * 0.22, wide, 0, 0);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = line;
  g.lineJoin = 'round';
  g.stroke();
  g.strokeStyle = 'rgba(236, 255, 196, 0.75)';
  g.lineWidth = 0.9;
  g.beginPath();
  g.moveTo(long * 0.16, 0);
  g.lineTo(long * 0.72, 0);
  g.stroke();
  g.restore();
}

// a branch or root: dark round the edge, brown within, with a line of light along it
function bough(g, wide, path) {
  for (const [col, w] of [[OUT, wide + 3], [DRUID.wood, wide], [DRUID.woodLite, wide * 0.3]]) {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.beginPath();
    path();
    g.stroke();
  }
}

// His hat: weathered brown, its tip bent over forwards, with two vines twisted round it for a band, another winding up
// the cone and a few leaves growing off them. Origin: the middle of his body
function drawDruidHat(g) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const cone = () => {
    g.beginPath();
    g.moveTo(15.4, -12.6);
    g.bezierCurveTo(10, -19, 6.4, -26.4, 5.4, -31.4);
    g.quadraticCurveTo(12.4, -35.4, 21.4, -31.2);
    g.bezierCurveTo(18.4, -39.6, 9.6, -45, 0.4, -43.4);
    g.bezierCurveTo(-6.4, -41.6, -8.4, -31, -10.4, -24);
    g.quadraticCurveTo(-12, -18, -14.8, -12.6);
    g.closePath();
  };
  cone();
  g.fillStyle = DRUID.hat;
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.6;
  g.stroke();
  // the creases of an old hat, where it bends
  g.strokeStyle = DRUID.hatDeep;
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(5.4, -31.4);
  g.quadraticCurveTo(1.6, -35, -3.6, -34.2);
  g.moveTo(8, -38);
  g.quadraticCurveTo(11.4, -37.8, 13.6, -35.8);
  g.moveTo(-10, -25);
  g.quadraticCurveTo(-7, -23.4, -4, -24.2);
  g.stroke();

  const vine = (wide, path) => {
    for (const [col, w] of [[OUT, wide + 2.4], [DRUID.vine, wide], [DRUID.vineLite, wide * 0.34]]) {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.beginPath();
      path();
      g.stroke();
    }
  };
  // one winding on up the cone
  vine(1.5, () => {
    g.moveTo(9.4, -19.6);
    g.bezierCurveTo(3, -22, -4, -26, -8.8, -29.4);
  });
  vine(1.3, () => {
    g.moveTo(-6.6, -35.4);
    g.bezierCurveTo(-1, -36.4, 5, -37, 10.6, -38.2);
    g.bezierCurveTo(14.8, -39, 15.6, -42.4, 12.6, -42.6);
    g.bezierCurveTo(10.8, -42.4, 11, -40.2, 12.8, -40.4);
  });
  blade(g, -8.4, -29.4, -2.75, 9.6, 3.9, DRUID.pale, 1.3);
  blade(g, 4, -38.6, -0.72, 7, 3.2, DRUID.leaf, 1.3);

  // the wide brim, drooping and uneven with age
  g.beginPath();
  g.moveTo(-30.4, -9.4);
  g.bezierCurveTo(-24, -17.6, 22, -18.6, 30.2, -12.6);
  g.quadraticCurveTo(25, -6.8, 16, -8.2);
  g.quadraticCurveTo(8.6, -5.8, 0, -7.8);
  g.quadraticCurveTo(-9, -5.8, -17.4, -8.2);
  g.quadraticCurveTo(-25, -5.6, -30.4, -9.4);
  g.closePath();
  g.fillStyle = DRUID.hat;
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.6;
  g.stroke();

  // the band: two vines twisted together
  const strand = (way) => () => {
    for (let i = 0; i <= 36; i++) {
      const u = i / 18 - 1;
      const x = u * 13.4;
      const y = -15.6 - u * u * 1.6 + Math.sin((u + 1) * Math.PI * 2) * 1.6 * way;
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
  };
  vine(2.1, strand(-1));
  vine(2.1, strand(1));
  blade(g, -12.4, -17, -2.5, 11, 4.4, DRUID.leaf, 1.3);
  blade(g, -11, -17.4, -1.85, 8.6, 3.6, DRUID.pale, 1.3);
  blade(g, 13, -17, -0.45, 9.4, 3.8, DRUID.pale, 1.3);
}

function drawDruidBody(g, front, gz) {
  const cx = front ? 0 : 5;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  eggBody(g, DRUID.skin, DRUID.shade);

  // big eyes under the brim
  const xs = [cx - 7.6, cx + 7.5];
  bigEyes(g, xs, gz, -2.8, 4.5, 4.4, 1.5, 2.6);

  // a long beard of moss, growing in tufts down to a point below his feet
  g.beginPath();
  g.moveTo(cx - 10.4, 3);
  g.quadraticCurveTo(cx - 15.4, 8.4, cx - 10.2, 11.6);
  g.quadraticCurveTo(cx - 13.6, 17.6, cx - 7.4, 19);
  g.quadraticCurveTo(cx - 9.4, 24.8, cx - 3.4, 25.2);
  g.quadraticCurveTo(cx - 2.8, 29.4, cx + 3, 32);
  g.quadraticCurveTo(cx + 4.2, 27.6, cx + 8.2, 25.2);
  g.quadraticCurveTo(cx + 13.6, 24.4, cx + 10.2, 19);
  g.quadraticCurveTo(cx + 15.8, 16.4, cx + 11.4, 11.6);
  g.quadraticCurveTo(cx + 15.8, 7.4, cx + 10.8, 3);
  g.quadraticCurveTo(cx, -0.4, cx - 10.4, 3);
  g.closePath();
  g.fillStyle = DRUID.moss;
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.stroke();
  // locks running down through it
  g.strokeStyle = DRUID.mossDeep;
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(cx - 5.6, 10);
  g.quadraticCurveTo(cx - 7.4, 15, cx - 4.4, 19.6);
  g.moveTo(cx + 0.8, 12);
  g.quadraticCurveTo(cx - 1.4, 20, cx + 2, 28);
  g.moveTo(cx + 6.4, 10.4);
  g.quadraticCurveTo(cx + 8.4, 15.4, cx + 5.4, 20.4);
  g.stroke();

  drawDruidHat(g);

  // a long moustache drooping either side
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx + side * 0.2, 2.6);
    g.bezierCurveTo(cx + side * 3.4, -0.2, cx + side * 9.4, 1.4, cx + side * 11.4, 6.2);
    g.quadraticCurveTo(cx + side * 13, 10.2, cx + side * 16.6, 10.6);
    g.bezierCurveTo(cx + side * 12.4, 14, cx + side * 8.4, 11.2, cx + side * 6.8, 8.4);
    g.quadraticCurveTo(cx + side * 4, 8, cx + side * 0.2, 5.8);
    g.closePath();
    g.fillStyle = DRUID.mossLite;
    g.fill();
    g.strokeStyle = OUT;
    g.lineWidth = 1.4;
    g.stroke();
  }

  // bushy brows, jutting out from under the brim and sweeping down at the ends
  for (const [x, side] of [[xs[0], -1], [xs[1], 1]]) {
    g.beginPath();
    g.moveTo(x - side * 4, -6.8);
    g.quadraticCurveTo(x + side * 0.6, -10.6, x + side * 5, -8);
    g.quadraticCurveTo(x + side * 8.6, -7, x + side * 9.4, -2.6);
    g.quadraticCurveTo(x + side * 6.4, -5, x + side * 4.6, -4.4);
    g.quadraticCurveTo(x + side * 3.4, -6, x + side * 1, -5.2);
    g.quadraticCurveTo(x - side * 1.4, -5.8, x - side * 4, -4.4);
    g.closePath();
    g.fillStyle = DRUID.mossLite;
    g.fill();
    g.strokeStyle = OUT;
    g.lineWidth = 1.2;
    g.stroke();
  }
}

export const DRUID_STAFF = 54;
// a gnarled root of a staff, twisting as it goes and curling over on itself at the top, with one leaf on a side shoot.
// Origin: its foot
function drawDruidStaff(g) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  // the side shoot
  bough(g, 2.2, () => {
    g.moveTo(-0.4, -42);
    g.quadraticCurveTo(-3.4, -47, -7.4, -49);
  });
  blade(g, -7, -48.8, -2.7, 9.4, 3.8, DRUID.pale, 1.3);
  // the curl
  bough(g, 3.6, () => {
    g.moveTo(0.4, -46);
    g.bezierCurveTo(-2.4, -56, 1.4, -63.4, 8, -63.4);
    g.bezierCurveTo(14.6, -63.2, 15.6, -54.6, 10, -52.8);
    g.bezierCurveTo(5.6, -51.8, 4, -57, 7.8, -58);
  });
  bough(g, 4.2, () => {
    g.moveTo(0, 0);
    g.bezierCurveTo(3.4, -9, -2.8, -17, 0.4, -25);
    g.bezierCurveTo(3.2, -33, -2.4, -39, 0.4, -46);
  });
  // the twists and a knot in the wood
  g.strokeStyle = DRUID.hatDeep;
  g.lineWidth = 1.2;
  g.beginPath();
  for (const y of [-9, -19, -33]) {
    g.moveTo(-1.6, y);
    g.quadraticCurveTo(0.6, y - 1, 2, y - 3.4);
  }
  g.stroke();
}

// his old hat as his ghost wears it: the origin sits on the crown of its head
export function drawDruidHatWorn(g) {
  g.save();
  g.translate(0, 17);
  drawDruidHat(g);
  g.restore();
}

// ------------------------------------------------------------ the Gravity Wizard
// A slate-blue egg whose white hair floats straight up, as though nothing pulled on it: a tall dark collar edged in
// orange, a dark sash with a little ringed world for a clasp, and calm white brows. (His cape is drawn live behind him,
// with the stones that circle him and the dark orb he keeps at his side.)
const GRAV = { skin: '#93a6e6', shade: '#5260a6', hair: '#f6f4ff', strand: '#bdb6e4', dark: '#262040', orange: '#ff9a2e', gold: '#ffd58a' };

// the hair, rising off the top of his head in locks. Origin: the middle of his body
function drawGravityHair(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-18.4, -11.6);
  g.bezierCurveTo(-24.6, -19, -17.6, -26.4, -26, -34.6);
  g.bezierCurveTo(-16.4, -32.4, -14.6, -27, -12.6, -26);
  g.bezierCurveTo(-16.4, -34, -8, -37.4, -11.4, -44);
  g.bezierCurveTo(-1.6, -41, 0.8, -33, 1, -29.4);
  g.bezierCurveTo(1.4, -36.4, 9.4, -37, 7.6, -43.4);
  g.bezierCurveTo(16.8, -37, 13.8, -29.6, 12.4, -25.4);
  g.bezierCurveTo(15.4, -29, 18.8, -29.4, 20.4, -33);
  g.bezierCurveTo(24.4, -24, 21.4, -17, 18.4, -11.8);
  g.quadraticCurveTo(12.4, -17.6, 4.6, -14.6);
  g.quadraticCurveTo(0.6, -17.8, -5, -14.4);
  g.quadraticCurveTo(-12, -17.4, -18.4, -11.6);
  g.closePath();
  g.fillStyle = GRAV.hair;
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.6;
  g.stroke();
  g.strokeStyle = GRAV.strand;
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(-14.6, -17.6);
  g.bezierCurveTo(-18, -23, -17.4, -27, -21.4, -31.4);
  g.moveTo(-5.4, -19.4);
  g.bezierCurveTo(-9.4, -28, -4, -33.4, -8.4, -39.6);
  g.moveTo(5.4, -20.4);
  g.bezierCurveTo(3.4, -29, 10, -32.6, 9, -39);
  g.moveTo(14.4, -18.4);
  g.quadraticCurveTo(17.6, -23, 19, -29);
  g.stroke();
}

// his tall collar, standing up behind him on either side
function drawGravityCollar(g) {
  g.lineJoin = 'round';
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(side * 12, 6);
    g.quadraticCurveTo(side * 24, 2, side * 28.6, -13);
    g.quadraticCurveTo(side * 29, 5, side * 20, 15);
    g.closePath();
    g.fillStyle = GRAV.dark;
    g.fill();
    g.strokeStyle = OUT;
    g.lineWidth = 3.8;
    g.stroke();
    g.strokeStyle = GRAV.orange;
    g.lineWidth = 1.7;
    g.stroke();
  }
}

function drawGravityBody(g, front, gz, casting) {
  const cx = front ? 0 : 4.6;
  drawGravityCollar(g);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  eggBody(g, GRAV.skin, GRAV.shade);
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 20.2, 22.5, 0, 0, TAU);
  g.clip();
  g.fillStyle = GRAV.dark;
  g.fillRect(-24, 12.4, 48, 7);
  g.strokeStyle = GRAV.orange;
  g.lineWidth = 1.3;
  g.beginPath();
  g.moveTo(-24, 12.9);
  g.lineTo(24, 12.9);
  g.moveTo(-24, 18.9);
  g.lineTo(24, 18.9);
  g.stroke();
  g.restore();
  // the clasp: a little world with a ring round it
  g.beginPath();
  g.arc(cx, 15.9, 3.8, 0, TAU);
  g.fillStyle = GRAV.orange;
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.2;
  g.stroke();
  for (const [colour, wide] of [[OUT, 3], [GRAV.gold, 1.3]]) {
    g.strokeStyle = colour;
    g.lineWidth = wide;
    g.beginPath();
    g.ellipse(cx, 15.9, 6.8, 2, -0.3, 0, TAU);
    g.stroke();
  }
  const xs = [cx - 7.2, cx + 7.4];
  bigEyes(g, xs, gz, -3.4, 4.4, 4.5, 1.5, 2.6);
  // calm white brows, drawn down toward the middle as he throws
  g.fillStyle = GRAV.hair;
  g.strokeStyle = OUT;
  g.lineWidth = 1.1;
  for (const [x, side] of [[xs[0], -1], [xs[1], 1]]) {
    const dip = casting ? 1.5 : 0;
    g.beginPath();
    g.moveTo(x - side * 4.2, -9.2 + dip);
    g.quadraticCurveTo(x + side * 0.4, -12.6 + dip * 0.4, x + side * 6.4, -11.2 - dip * 0.4);
    g.quadraticCurveTo(x + side * 0.6, -10.2 + dip * 0.4, x - side * 4.2, -7.8 + dip);
    g.closePath();
    g.fill();
    g.stroke();
  }
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.beginPath();
  if (casting) g.ellipse(cx + 0.6, 5.6, 2.2, 2.6, 0, 0, TAU);
  else g.arc(cx + 0.4, 2.8, 3.8, Math.PI * 0.22, Math.PI * 0.78);
  g.stroke();
  drawGravityHair(g);
}

// his hair as his ghost wears it: the origin sits on the crown of its head
export function drawGravityHairWorn(g) {
  g.save();
  g.translate(0, 19);
  drawGravityHair(g);
  g.restore();
}

// ------------------------------------------------------------ the Bard
// A golden egg with rosy cheeks, a floppy green cap with a long red feather, and a white ruffled collar. (His wine-red
// cape and his lute are drawn live.) `singing`: eyes shut tight with joy and mouth wide open.
const BARDIC = { skin: '#fdc54c', shade: '#cf8220', cap: '#2f8a58', capLite: '#4bae74', band: '#1f6240', feather: '#ec4458', quill: '#ffd3cc', gold: '#ffd23f' };

// Origin: the middle of his body
function drawBardCap(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  // the soft crown, flopping back
  g.beginPath();
  g.moveTo(-23, -12);
  g.bezierCurveTo(-31.6, -23.4, -17, -34.6, 1.6, -32.6);
  g.bezierCurveTo(19, -31.4, 26.6, -23, 20.4, -13.4);
  g.quadraticCurveTo(0, -19.4, -23, -12);
  g.closePath();
  g.fillStyle = BARDIC.cap;
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.6;
  g.stroke();
  g.strokeStyle = BARDIC.capLite;
  g.lineWidth = 2.2;
  g.beginPath();
  g.moveTo(-20.6, -19.6);
  g.quadraticCurveTo(-14.6, -29.4, -1, -29.4);
  g.stroke();
  // its band
  g.beginPath();
  g.moveTo(-23, -12);
  g.quadraticCurveTo(0, -19.6, 20.4, -13.4);
  g.lineTo(19.6, -9.4);
  g.quadraticCurveTo(0, -15, -21.8, -8);
  g.closePath();
  g.fillStyle = BARDIC.band;
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.stroke();
  // the long feather, sweeping up and back out of it
  g.beginPath();
  g.moveTo(8.6, -15);
  g.bezierCurveTo(12.4, -33.4, -5.4, -46.2, -29.4, -40.6);
  g.bezierCurveTo(-21.4, -39.6, -18.4, -38, -19.4, -35.6);
  g.bezierCurveTo(-13.4, -37, -10, -35.2, -10.6, -32);
  g.bezierCurveTo(-3.4, -33.4, 3.6, -26.4, 5.6, -15);
  g.closePath();
  g.fillStyle = BARDIC.feather;
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.stroke();
  g.strokeStyle = BARDIC.quill;
  g.lineWidth = 1.1;
  g.beginPath();
  g.moveTo(7.2, -17);
  g.bezierCurveTo(8, -31.4, -6, -41.4, -25, -40.4);
  g.stroke();
  // and the gold button that holds it
  g.beginPath();
  g.arc(7.2, -14.4, 3, 0, TAU);
  g.fillStyle = BARDIC.gold;
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.3;
  g.stroke();
}

function drawBardBody(g, front, gz, singing) {
  const cx = front ? 0 : 4.8;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  eggBody(g, BARDIC.skin, BARDIC.shade);
  // his ruffled collar
  g.beginPath();
  g.moveTo(cx - 10.6, 9.4);
  g.quadraticCurveTo(cx, 7.6, cx + 10.6, 9.4);
  g.quadraticCurveTo(cx + 11.4, 14, cx + 7, 13.8);
  g.quadraticCurveTo(cx + 6, 18.4, cx + 1.8, 16.2);
  g.quadraticCurveTo(cx - 1.6, 19.8, cx - 4.8, 16);
  g.quadraticCurveTo(cx - 9.4, 17, cx - 8.4, 12.6);
  g.quadraticCurveTo(cx - 11.8, 12.4, cx - 10.6, 9.4);
  g.closePath();
  g.fillStyle = '#fbfaf5';
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.4;
  g.stroke();
  const xs = [cx - 7.4, cx + 7.4];
  if (singing) {
    g.strokeStyle = OUT;
    g.lineWidth = 2;
    g.beginPath();
    for (const x of xs) {
      g.moveTo(x - 3.8, -2.4);
      g.quadraticCurveTo(x, -8, x + 3.8, -2.4);
    }
    g.stroke();
  } else bigEyes(g, xs, gz, -3.4, 4.4, 4.5, 1.5, 2.8);
  g.fillStyle = 'rgba(236, 84, 70, 0.42)';
  g.beginPath();
  g.ellipse(cx - 11.4, 3.2, 3.4, 2.1, 0, 0, TAU);
  g.ellipse(cx + 12, 3.2, 3.4, 2.1, 0, 0, TAU);
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.beginPath();
  if (singing) {
    g.ellipse(cx + 0.4, 3.8, 3.5, 3.9, 0, 0, TAU);
    g.fillStyle = '#5a1a24';
    g.fill();
  } else {
    g.moveTo(cx - 3.8, 2.4);
    g.quadraticCurveTo(cx + 0.6, 7.6, cx + 5, 2.4);
  }
  g.stroke();
  drawBardCap(g);
}

// His lute, lying along x with the neck to the right. Origin: the middle of its belly
function drawLute(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeStyle = OUT;
  // the neck and its bent-back head
  g.lineWidth = 1.5;
  g.fillStyle = '#7a4a24';
  g.beginPath();
  g.roundRect(7.6, -2.1, 15, 4.2, 1.2);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(21.4, -2.1);
  g.lineTo(27.4, -7);
  g.lineTo(29.8, -3.8);
  g.lineTo(23, 2.1);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#ffd23f';
  g.lineWidth = 1;
  for (const [x, y] of [[23.6, -6], [26.4, -8.2], [27, 0]]) {
    g.beginPath();
    g.arc(x, y, 1.6, 0, TAU);
    g.fill();
    g.stroke();
  }
  // its round belly
  const belly = () => {
    g.beginPath();
    g.moveTo(-11.4, 0);
    g.bezierCurveTo(-11.4, -9.8, -1.8, -11, 3.4, -6.6);
    g.quadraticCurveTo(6.4, -3.4, 9.6, -2.8);
    g.lineTo(9.6, 2.8);
    g.quadraticCurveTo(6.4, 3.4, 3.4, 6.6);
    g.bezierCurveTo(-1.8, 11, -11.4, 9.8, -11.4, 0);
    g.closePath();
  };
  belly();
  g.fillStyle = '#b0662c';
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = '#f2b866';
  g.beginPath();
  g.ellipse(-1.8, -1, 8.4, 7.2, 0, 0, TAU);
  g.fill();
  g.restore();
  belly();
  g.lineWidth = 1.6;
  g.stroke();
  g.beginPath();
  g.arc(-0.6, 0, 3, 0, TAU);
  g.fillStyle = '#4a2610';
  g.fill();
  g.strokeStyle = '#ffd23f';
  g.lineWidth = 1.1;
  g.stroke();
  // the strings and the bridge
  g.strokeStyle = '#fff4d8';
  g.lineWidth = 0.7;
  g.beginPath();
  for (const y of [-1.2, 1.2]) {
    g.moveTo(-7.4, y);
    g.lineTo(22, y * 0.7);
  }
  g.stroke();
  g.strokeStyle = OUT;
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(-7.4, -3);
  g.lineTo(-7.4, 3);
  g.stroke();
}

// his cap as his ghost wears it: the origin sits on the crown of its head
export function drawBardCapWorn(g) {
  g.save();
  g.translate(0, 17);
  drawBardCap(g);
  g.restore();
}

// ------------------------------------------------------------ the Vampire
// A pale lilac egg with slick black hair coming to a point between his eyes, pointed ears, red eyes and two little
// fangs, a tall collar lined in red, a black waistcoat over a white shirt front, and a red jewel at his throat. (His
// cape is drawn live.) `sipping`: eyes shut in contentment and mouth open.
const VAMP = { skin: '#ddd6f4', shade: '#9a8fc4', hair: '#231c33', shine: '#6a5a92', black: '#201929', vest: '#55407e', red: '#c1203c', gem: '#ff3f5e', gold: '#ffc94a' };

// Origin: the middle of his body
function drawVampHair(g, cx) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.fillStyle = VAMP.hair;
  g.strokeStyle = OUT;
  g.lineWidth = 1.6;
  // a swept-back lock behind
  g.beginPath();
  g.moveTo(-9, -26.4);
  g.bezierCurveTo(-18, -32.6, -27.4, -29.4, -30, -20.4);
  g.bezierCurveTo(-24.6, -23.8, -21, -22.4, -17.4, -17.4);
  g.closePath();
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(-20.8, -5.6);
  g.bezierCurveTo(-23.6, -19.4, -13.4, -28.4, 1, -28.2);
  g.bezierCurveTo(14.6, -28.2, 23, -19.4, 20.8, -5.6);
  g.bezierCurveTo(19, -11.6, 15.8, -15, 11.4, -15.4);
  g.quadraticCurveTo(cx + 3.4, -16, cx, -8.4);
  g.quadraticCurveTo(cx - 3.4, -16, -11.4, -15.4);
  g.bezierCurveTo(-15.8, -15, -19, -11.6, -20.8, -5.6);
  g.closePath();
  g.fill();
  g.stroke();
  g.strokeStyle = VAMP.shine;
  g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(-13.6, -19.6);
  g.bezierCurveTo(-8, -26.4, 6, -27, 13.6, -21);
  g.moveTo(-20.4, -26.2);
  g.quadraticCurveTo(-25, -25.4, -26.8, -23);
  g.stroke();
}

function drawVampBody(g, front, gz, mood) {
  const sipping = mood === 'sip';
  const fierce = mood === 'bite';
  const cx = front ? 0 : 4.6;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  // the tall collar behind him, then his ears
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(side * 10, 13);
    g.quadraticCurveTo(side * 22.4, 6, side * 31, -17);
    g.quadraticCurveTo(side * 32.4, 6, side * 20.4, 19);
    g.closePath();
    g.fillStyle = VAMP.black;
    g.fill();
    g.strokeStyle = OUT;
    g.lineWidth = 1.6;
    g.stroke();
    g.beginPath();
    g.moveTo(side * 15, 10);
    g.quadraticCurveTo(side * 23.6, 3.6, side * 29, -10.6);
    g.quadraticCurveTo(side * 29.4, 5.4, side * 20.4, 15);
    g.closePath();
    g.fillStyle = VAMP.red;
    g.fill();
  }
  eggBody(g, VAMP.skin, VAMP.shade);
  // his waistcoat and the white shirt front
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 20.2, 22.5, 0, 0, TAU);
  g.clip();
  g.fillStyle = VAMP.vest;
  g.beginPath();
  g.moveTo(-26, 9.4);
  g.quadraticCurveTo(cx, 12.4, 26, 9.4);
  g.lineTo(26, 28);
  g.lineTo(-26, 28);
  g.closePath();
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.3;
  g.stroke();
  g.fillStyle = '#fbfaf5';
  g.beginPath();
  g.moveTo(cx - 7.6, 10.4);
  g.quadraticCurveTo(cx, 11.8, cx + 7.6, 10.4);
  g.lineTo(cx, 23);
  g.closePath();
  g.fill();
  g.stroke();
  g.strokeStyle = VAMP.red;
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(cx - 9.4, 11.4);
  g.lineTo(cx - 1.2, 24);
  g.moveTo(cx + 9.4, 11.4);
  g.lineTo(cx + 1.2, 24);
  g.stroke();
  g.restore();
  g.beginPath();
  g.arc(cx, 12.4, 3.1, 0, TAU);
  g.fillStyle = VAMP.gem;
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 3;
  g.stroke();
  g.strokeStyle = VAMP.gold;
  g.lineWidth = 1.2;
  g.stroke();

  const xs = [cx - 7.4, cx + 7.4];
  if (sipping) {
    g.strokeStyle = OUT;
    g.lineWidth = 2;
    g.beginPath();
    for (const x of xs) {
      g.moveTo(x - 3.8, -4.6);
      g.quadraticCurveTo(x, 0.2, x + 3.8, -4.6);
    }
    g.stroke();
  } else if (fierce) {
    // narrowed eyes burning red, each with a slit down it
    for (const [x, side] of [[xs[0], -1], [xs[1], 1]]) {
      g.beginPath();
      g.moveTo(x - side * 4.6, -2.6);
      g.quadraticCurveTo(x - side * 0.6, -6.2, x + side * 5, -6.6);
      g.quadraticCurveTo(x + side * 3.4, 1, x - side * 4.6, -2.6);
      g.closePath();
      g.fillStyle = '#ff2442';
      g.fill();
      g.strokeStyle = OUT;
      g.lineWidth = 1.6;
      g.stroke();
      g.beginPath();
      g.ellipse(x + 0.6, -3.2, 0.9, 2.1, 0, 0, TAU);
      g.fillStyle = '#4a0010';
      g.fill();
    }
  } else {
    // red eyes with a bright glint
    xs.forEach((x) => {
      g.beginPath();
      g.ellipse(x, -3.2, 4.4, 4.5, 0, 0, TAU);
      g.fillStyle = '#ffffff';
      g.fill();
      g.strokeStyle = OUT;
      g.lineWidth = 1.5;
      g.stroke();
      const px = x + 0.7 + gz[0] * 0.5;
      const py = -2.6 + gz[1] * 0.2;
      g.beginPath();
      g.arc(px, py, 2.7, 0, TAU);
      g.fillStyle = '#c3142f';
      g.fill();
      g.beginPath();
      g.arc(px, py, 1.4, 0, TAU);
      g.fillStyle = OUT;
      g.fill();
      g.beginPath();
      g.arc(px - 0.9, py - 1.1, 0.8, 0, TAU);
      g.fillStyle = '#ffffff';
      g.fill();
    });
  }
  // his pointed ears
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(side * 18.4, -8.4);
    g.quadraticCurveTo(side * 25, -9.6, side * 30.4, -17.4);
    g.quadraticCurveTo(side * 29.4, -3.4, side * 19.8, 2.6);
    g.fillStyle = '#c9c0ea';
    g.fill();
    g.strokeStyle = OUT;
    g.lineWidth = 1.5;
    g.stroke();
    g.strokeStyle = '#8d7fbc';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(side * 21.6, -4.6);
    g.quadraticCurveTo(side * 25.6, -7, side * 27.6, -11.4);
    g.stroke();
  }
  drawVampHair(g, cx);
  // thin brows, arched high toward the outside
  g.strokeStyle = OUT;
  g.lineWidth = 1.7;
  g.beginPath();
  for (const [x, side] of [[xs[0], -1], [xs[1], 1]]) {
    g.moveTo(x - side * 3.4, -9);
    g.quadraticCurveTo(x + side * 1.4, -12.6, x + side * 5.6, -10.6);
  }
  g.stroke();
  // a sly smile with two little fangs showing under it
  g.lineWidth = 1.5;
  if (sipping || fierce) {
    g.beginPath();
    g.moveTo(cx - 5, 2.6);
    g.quadraticCurveTo(cx + 0.4, 3.4, cx + 6, 2.4);
    g.quadraticCurveTo(cx + 4, 8.6, cx + 0.5, 8.6);
    g.quadraticCurveTo(cx - 3.2, 8.6, cx - 5, 2.6);
    g.closePath();
    g.fillStyle = '#5a0e22';
    g.fill();
    g.stroke();
  }
  g.fillStyle = '#ffffff';
  g.lineWidth = 0.9;
  for (const [x, y] of sipping || fierce ? [[cx - 2.4, 3.1], [cx + 3.4, 3]] : [[cx - 2.4, 4.7], [cx + 3.2, 4.5]]) {
    const long = fierce ? 6.4 : 3.5;
    g.beginPath();
    g.moveTo(x - 1.4, y);
    g.lineTo(x + 1.4, y);
    g.lineTo(x, y + long);
    g.closePath();
    g.fill();
    g.stroke();
  }
  if (!sipping && !fierce) {
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(cx - 5.2, 3);
    g.quadraticCurveTo(cx + 0.4, 6.6, cx + 6.2, 2.4);
    g.stroke();
  }
}

// ------------------------------------------------------------ King Dracula
// The Vampire, crowned: royal purple instead of black and red, gold on his collar, a tall crown with balls on its points,
// and (as their own layers) great bat wings to stand out behind him and a scepter with a crown of its own to hold.
const KING_PALETTE = { red: '#f2c14e', vest: '#4a2f8f', black: '#1c1233', shade: '#8f84c4' };
function drawKingCrown(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(-11, 0);
  g.lineTo(-13, -14);
  g.lineTo(-6.5, -7.6);
  g.lineTo(0, -19.4);
  g.lineTo(6.5, -7.6);
  g.lineTo(13, -14);
  g.lineTo(11, 0);
  g.quadraticCurveTo(0, 3, -11, 0);
  g.closePath();
  g.fillStyle = '#ffc94a';
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.5 / s;
  g.stroke();
  // a shade down one side, a band across the foot, and a red jewel in it
  g.beginPath();
  g.moveTo(3.4, -8.6);
  g.lineTo(6.5, -7.6);
  g.lineTo(13, -14);
  g.lineTo(11, 0);
  g.quadraticCurveTo(7, 1.4, 3.6, 1.6);
  g.closePath();
  g.fillStyle = '#e2a42a';
  g.fill();
  g.beginPath();
  g.arc(0, -2.4, 2.1, 0, TAU);
  g.fillStyle = '#ff3f5e';
  g.fill();
  g.stroke();
  for (const [bx, by] of [[-13, -15.6], [0, -21.2], [13, -15.6]]) {
    g.beginPath();
    g.arc(bx, by, 1.9, 0, TAU);
    g.fillStyle = '#ffd966';
    g.fill();
    g.stroke();
  }
  g.restore();
}

function drawKingBody(g, front, gz, mood) {
  const was = {};
  for (const k of Object.keys(KING_PALETTE)) {
    was[k] = VAMP[k];
    VAMP[k] = KING_PALETTE[k];
  }
  drawVampBody(g, front, gz, mood);
  Object.assign(VAMP, was);
  drawKingCrown(g, 1.5, -24.6, 1);
}

// Bat wings behind him: purple skin stretched on dark bones, three points to each
function drawKingWings(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(side * 14, -4);
    g.lineTo(side * 29, -24);
    g.lineTo(side * 38, -32);
    g.quadraticCurveTo(side * 34, -26, side * 34.4, -19);
    g.lineTo(side * 41, -12.6);
    g.quadraticCurveTo(side * 35, -11, side * 32, -8);
    g.lineTo(side * 36, 1);
    g.quadraticCurveTo(side * 28, -3, side * 24, -2);
    g.lineTo(side * 16, 9);
    g.closePath();
    g.fillStyle = '#4a2f8f';
    g.fill();
    g.strokeStyle = OUT;
    g.lineWidth = 1.7;
    g.stroke();
    // the bones through the skin
    g.strokeStyle = '#2a1856';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(side * 14, -4);
    g.lineTo(side * 38, -31);
    g.moveTo(side * 22, -14);
    g.lineTo(side * 40.4, -12.8);
    g.moveTo(side * 19, -6);
    g.lineTo(side * 35.4, 0.4);
    g.stroke();
  }
}

// The scepter: a gold pole to lean on, with a crown of its own on top. Origin: his grip
function drawKingScepter(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.fillStyle = '#e0a82e';
  g.strokeStyle = OUT;
  g.lineWidth = 1.6;
  g.beginPath();
  g.roundRect(-1.5, -36, 3, 56, 1.4);
  g.fill();
  g.stroke();
  g.strokeStyle = '#ffe48a';
  g.lineWidth = 0.9;
  g.beginPath();
  g.moveTo(-0.3, -33);
  g.lineTo(-0.3, 16);
  g.stroke();
  // a knob on the pole, and the crown over it
  g.beginPath();
  g.arc(0, -7, 2.6, 0, TAU);
  g.fillStyle = '#ffc94a';
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.4;
  g.stroke();
  drawKingCrown(g, 0, -36, 0.62);
}

// his hair as his ghost wears it: the origin sits on the crown of its head
export function drawVampHairWorn(g) {
  g.save();
  g.translate(0, 17);
  drawVampHair(g, 0);
  g.restore();
}

// What the Wizard, the Bubble Witch and the Magician drop, and the ghosts they all leave behind.
// Mr Moneyman: the same egg as the rest, only bigger. A gold egg with white whiskers, brows and mustache, one
// monocle, a navy coat with gold trim and a red tie. On him a tall
// top hat (its own layer, so that he can raise it), and in front his staff with a golden cup on it.
function puffs(g, spots, r, fill) {
  // a soft shape made of rounds, with one line round the lot of it
  g.strokeStyle = OUT;
  g.lineWidth = 3.4;
  for (const [x, y] of spots) {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.stroke();
  }
  g.fillStyle = fill;
  for (const [x, y] of spots) {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }
}

function drawMoneyBody(g, look) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  eggBody(g, '#ffdc66', '#d99c1e');
  g.fillStyle = '#ffeea8';
  g.beginPath();
  g.ellipse(-10.7, -11, 2.8, 2.5, 0, 0, TAU);
  g.fill();
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 20.2, 22.5, 0, 0, TAU);
  g.clip();
  // the coat
  g.fillStyle = '#232c4a';
  g.beginPath();
  g.moveTo(-26, 8.6);
  g.quadraticCurveTo(4, 12.6, 26, 8.6);
  g.lineTo(26, 28);
  g.lineTo(-26, 28);
  g.closePath();
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.3;
  g.stroke();
  g.strokeStyle = '#46558a';
  g.lineWidth = 0.9;
  for (const x of [-15, -10, -5, 18]) {
    g.beginPath();
    g.moveTo(x, 12);
    g.lineTo(x * 0.92, 25);
    g.stroke();
  }
  // the shirt front, the tie and the gold edges of his lapels
  g.fillStyle = '#fbfaf5';
  g.strokeStyle = OUT;
  g.lineWidth = 1.3;
  g.beginPath();
  g.moveTo(-2.4, 10.4);
  g.quadraticCurveTo(5, 12, 12.6, 10.4);
  g.lineTo(5, 23);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#c3203c';
  g.beginPath();
  g.moveTo(3, 11.4);
  g.lineTo(7, 11.4);
  g.lineTo(8.2, 18);
  g.lineTo(5, 21.4);
  g.lineTo(1.8, 18);
  g.closePath();
  g.fill();
  g.stroke();
  g.strokeStyle = '#ffc93a';
  g.lineWidth = 1.7;
  g.beginPath();
  g.moveTo(-4.4, 11);
  g.lineTo(3.6, 24);
  g.moveTo(14.6, 11);
  g.lineTo(6.4, 24);
  g.stroke();
  g.restore();
  // white whiskers puffed out at each side
  for (const side of [-1, 1]) puffs(g, [[side * 19.6, -7], [side * 22, -2], [side * 19.8, 2.6]], 3.6, '#f7f7f2');
  drawSniperEyes(g, [-1.5, 14.2], look, false);
  // bushy white brows
  for (const [x, side] of [[-1.5, -1], [14.2, 1]]) {
    for (const [w, c] of [[4.4, OUT], [2.2, '#f7f7f2']]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x - side * 3.6, -11);
      g.quadraticCurveTo(x + side * 1.4, -14.6, x + side * 6, -12.2);
      g.stroke();
    }
  }
  // a great white mustache, curled at the ends
  g.fillStyle = '#f7f7f2';
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(-6.6, 3.2);
  g.quadraticCurveTo(-6, 8.6, -0.6, 7.4);
  g.quadraticCurveTo(3, 7.4, 6.4, 5);
  g.quadraticCurveTo(9.8, 7.4, 13.4, 7.4);
  g.quadraticCurveTo(18.8, 8.6, 19.4, 3.2);
  g.quadraticCurveTo(17.4, 5.4, 15.4, 3.6);
  g.quadraticCurveTo(10.4, -0.6, 6.4, 2.2);
  g.quadraticCurveTo(2.4, -0.6, -2.6, 3.6);
  g.quadraticCurveTo(-4.6, 5.4, -6.6, 3.2);
  g.closePath();
  g.fill();
  g.stroke();
  // one gold monocle, on its cord
  g.strokeStyle = OUT;
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(20.4, -1.2);
  g.quadraticCurveTo(23.6, 9, 14, 14.4);
  g.stroke();
  for (const [w, c] of [[3.2, OUT], [1.6, '#ffc93a']]) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    g.arc(14.2, -4.8, 7.2, 0, TAU);
    g.stroke();
  }
}

// His staff: a gold rod with a great golden cup on top. Origin: where he holds it
function drawMoneyStaff(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.fillStyle = '#e0a82e';
  g.strokeStyle = OUT;
  g.lineWidth = 1.6;
  g.beginPath();
  g.roundRect(-1.7, -25, 3.4, 45, 1.5);
  g.fill();
  g.stroke();
  g.strokeStyle = '#ffe48a';
  g.lineWidth = 0.9;
  g.beginPath();
  g.moveTo(-0.3, -22);
  g.lineTo(-0.3, 16);
  g.stroke();
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  // the foot and the stem of the cup
  g.fillStyle = '#ffc93a';
  g.beginPath();
  g.moveTo(-5.6, -23.4);
  g.quadraticCurveTo(-1.6, -25.4, -1.8, -29);
  g.lineTo(1.8, -29);
  g.quadraticCurveTo(1.6, -25.4, 5.6, -23.4);
  g.closePath();
  g.fill();
  g.stroke();
  // the bowl
  g.beginPath();
  g.moveTo(-9.6, -43);
  g.quadraticCurveTo(-9.2, -28.6, 0, -28.6);
  g.quadraticCurveTo(9.2, -28.6, 9.6, -43);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#e2a42a';
  g.beginPath();
  g.moveTo(3.4, -41);
  g.lineTo(8.6, -42);
  g.quadraticCurveTo(7.8, -31.4, 2, -29.8);
  g.quadraticCurveTo(4.6, -34, 3.4, -41);
  g.closePath();
  g.fill();
  g.beginPath();
  g.ellipse(0, -43, 9.6, 2.9, 0, 0, TAU);
  g.fillStyle = '#b97c12';
  g.fill();
  g.stroke();
  g.strokeStyle = '#fff2b8';
  g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(-6.4, -39);
  g.quadraticCurveTo(-6, -34, -3.4, -31.8);
  g.stroke();
}

// Origin: the middle of the brim. A tall top hat, broad enough to suit him, with a gold band and a gold coin on it
function drawTallHat(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeStyle = OUT;
  g.lineWidth = 1.7;
  g.fillStyle = '#2b2836';
  g.beginPath();
  g.ellipse(0, 0.6, 24, 4.8, 0, 0, TAU);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(-13.6, 0);
  g.quadraticCurveTo(-12.4, -15, -16, -29);
  g.lineTo(16, -29);
  g.quadraticCurveTo(12.4, -15, 13.6, 0);
  g.quadraticCurveTo(0, 3.2, -13.6, 0);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#ffc93a';
  g.beginPath();
  g.moveTo(-13.4, -9.4);
  g.quadraticCurveTo(0, -6.4, 13.4, -9.4);
  g.lineTo(13.6, -2);
  g.quadraticCurveTo(0, 1, -13.6, -2);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#4a455e';
  g.beginPath();
  g.ellipse(0, -29, 16, 3.6, 0, 0, TAU);
  g.fill();
  g.stroke();
  g.strokeStyle = 'rgba(255, 255, 255, 0.26)';
  g.lineWidth = 2.2;
  g.beginPath();
  g.moveTo(-10, -22);
  g.quadraticCurveTo(-8.6, -17, -9, -13);
  g.stroke();
  // the coin on the band
  g.beginPath();
  g.arc(5.6, -5, 5.2, 0, TAU);
  g.fillStyle = '#ffe07a';
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.stroke();
  g.beginPath();
  g.arc(5.6, -5, 2.8, 0, TAU);
  g.strokeStyle = '#c8901a';
  g.lineWidth = 1.1;
  g.stroke();
}

export const EGG_DROPS = {
  moneyman(g) {
    // his top hat
    g.scale(0.45, 0.45);
    g.translate(0, 13);
    drawTallHat(g);
  },
  saltbeard: saltDrop,
  deckhand: deckDrop,
  kingdracula(g) {
    // the crown from his head
    g.scale(0.8, 0.8);
    drawKingCrown(g, 0, 8, 1);
  },
  vampire(g) {
    // the jewel from his throat
    g.beginPath();
    g.arc(0, 0, 5.4, 0, TAU);
    g.fillStyle = '#ff3f5e';
    g.fill();
    g.strokeStyle = OUT;
    g.lineWidth = 5;
    g.stroke();
    g.strokeStyle = '#ffc94a';
    g.lineWidth = 2.2;
    g.stroke();
    g.beginPath();
    g.arc(-1.8, -1.8, 1.4, 0, TAU);
    g.fillStyle = '#ffffff';
    g.fill();
  },
  bard(g) {
    g.scale(0.55, 0.55);
    g.translate(2, 20);
    drawBardCap(g);
  },
  gravity(g) {
    // the dark orb, gone to rest on the ground
    g.scale(1 / K, 1 / K);
    drawOrb(g, 0, -1.6 * K, 6.4 * K, 0.9);
  },
  druid(g) {
    g.scale(0.55, 0.55);
    g.translate(1, 20);
    drawDruidHat(g);
  },
  genie(g) {
    // his gold earring
    for (const [col, wide] of [[OUT, 4.6], ['#ffc531', 2.4]]) {
      g.strokeStyle = col;
      g.lineWidth = wide;
      g.beginPath();
      g.ellipse(0, 0, 7.4, 5.6, 0, 0, TAU);
      g.stroke();
    }
  },
  pantheon: drawPantheonDrop,
  limpy: drawLimpyDrop,
  goalie: drawGoalieDrop,
  snoozalot(g) {
    g.scale(0.55, 0.55);
    g.translate(2, 6);
    drawSnoozeCap(g);
  },
  gizard(g) {
    // his gold earring
    for (const [col, wide] of [[OUT, 4.6], ['#ffc531', 2.4]]) {
      g.strokeStyle = col;
      g.lineWidth = wide;
      g.beginPath();
      g.ellipse(0, 0, 7.4, 5.6, 0, 0, TAU);
      g.stroke();
    }
  },
  magician(g) {
    g.scale(0.54, 0.54);
    g.translate(5, 27);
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
  magician: ['#e8f8f6', '#bfe2de', () => {}],
  genie: ['#fdeaf4', '#f0c0da', () => {}],
  gizard: ['#fdeaf4', '#f0c0da', () => {}],
  snoozalot: ['#eef4ff', '#c9d9f4', () => {}],
  pantheon: ['#4d5ba8', '#2f8cf0', () => {}],
  limpy: ['#34323c', '#0b0a0e', () => {}],
  goalie: ['#eceef3', '#c3c8d4', () => {}],
  druid: ['#f0f8e4', '#cfe2ba', () => {}],
  gravity: ['#eef0ff', '#cdd2f2', () => {}],
  bard: ['#fff5e2', '#f2dcb2', () => {}],
  vampire: ['#f3effc', '#d4cbec', () => {}],
  kingdracula: ['#f3effc', '#d4cbec', () => {}],
  saltbeard: ['#d8ffc8', '#8fe58a', () => {}],
  deckhand: ['#d8ffc8', '#8fe58a', () => {}],
  moneyman: ['#fff6da', '#f2df9e', () => {}],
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
      feet: feetSet('#14293f'),
      // (room above for the feather)
      torso: makeLayer(-44, -52, 40, 36, (g) => drawMagicianBody(g, false, GAZE3[0])),
      torsoAngry: makeLayer(-44, -52, 40, 36, (g) => drawMagicianBody(g, false, GAZE3[0])),
      torsoSide: GAZE3.map((gz) => makeLayer(-44, -52, 40, 36, (g) => drawMagicianBody(g, false, gz))),
      bare: makeLayer(-44, -52, 40, 36, (g) => drawMagicianBody(g, false, GAZE3[0], true)),
      hat: makeLayer(-44, -56, 40, 12, (g) => drawTopHat(g, 0)),
      wand: makeLayer(-8, -36, 8, 12, drawMagicWand),
    },
    goalie: withArtFiner(1.45, () => ({
      feet: FEET_POSES.map((pose) => makeLayer(-30, 16, 32, 37, (g) => drawFeet(g, pose, false))),
      torso: makeLayer(-31, -35, 30, 23, (g) => drawGoalieBody(g, false, GAZE3[0])),
      torsoAngry: makeLayer(-31, -35, 30, 23, (g) => drawGoalieBody(g, false, GAZE3[0])),
      torsoSide: GAZE3.map((gz) => makeLayer(-31, -35, 30, 23, (g) => drawGoalieBody(g, false, gz))),
      stick: makeLayer(-6, -53, 26, 22, drawGoalieStick),
    })),
    limpy: withArtFiner(1.45, () => ({
      feet: FEET_POSES.map((pose) => makeLayer(-30, 16, 32, 37, (g) => drawLimpyFeet(g, pose))),
      torso: makeLayer(-31, -35, 30, 23, (g) => drawLimpyBody(g, true)),
      torsoAngry: makeLayer(-31, -35, 30, 23, (g) => drawLimpyBody(g, true)),
      torsoSide: GAZE3.map(() => makeLayer(-31, -35, 30, 23, (g) => drawLimpyBody(g, false))),
    })),
    pantheon: withArtFiner(2.2, () => ({
      feet: [0, 1, 2, 3].map((i) => makeLayer(-34, 16, 36, 38, (g) => drawPantheonFeet(g, i))),
      torso: makeLayer(-31, -34, 31, 28, (g) => drawPantheonBody(g, true, GAZE3[0])),
      torsoAngry: makeLayer(-31, -34, 31, 28, (g) => drawPantheonBody(g, true, GAZE3[0])),
      torsoSide: GAZE3.map((gz) => makeLayer(-31, -34, 31, 28, (g) => drawPantheonBody(g, false, gz))),
      cape: makeLayer(-34, -12, 34, 28, drawPantheonCape),
      flames: Array.from({ length: PANTHEON_FLAMES }, (_, i) => makeLayer(-24, -54, 24, -6, (g) => drawPantheonFlame(g, i))),
      sword: makeLayer(-15, -58, 15, 16, drawPantheonSword),
    })),
    snoozalot: {
      feet: feetSet('#8a5a3c'),
      torso: makeLayer(-40, -38, 36, 30, (g) => drawSnoozeBody(g, false, GAZE3[0], null)),
      torsoAngry: makeLayer(-40, -38, 36, 30, (g) => drawSnoozeBody(g, false, GAZE3[0], 'awake')),
      torsoSide: GAZE3.map((gz) => makeLayer(-40, -38, 36, 30, (g) => drawSnoozeBody(g, false, gz, null))),
      awake: makeLayer(-40, -38, 36, 30, (g) => drawSnoozeBody(g, false, GAZE3[0], 'awake')),
      cap: makeLayer(-34, -22, 20, 18, drawSnoozeCap),
      post: makeLayer(-10, -52, 10, 20, drawBedpost),
      yawns: [0.15, 0.35, 0.55, 0.72, 0.88, 1].map((k) => makeLayer(-40, -38, 36, 30, (g) => drawSnoozeBody(g, false, GAZE3[0], 'yawn', k))),
      smacks: [0, 1].map((k) => makeLayer(-40, -38, 36, 30, (g) => drawSnoozeBody(g, false, GAZE3[0], 'smack', k))),
      pillow: makeLayer(-22, -16, 22, 16, drawPillow),
    },
    gizard: {
      // (room above for his ponytails)
      torso: makeLayer(-56, -60, 56, 36, (g) => drawGizardBody(g, false, GAZE3[0], false)),
      torsoAngry: makeLayer(-56, -60, 56, 36, (g) => drawGizardBody(g, false, GAZE3[0], false)),
      torsoSide: GAZE3.map((gz) => makeLayer(-56, -60, 56, 36, (g) => drawGizardBody(g, false, gz, false))),
      cast: makeLayer(-56, -60, 56, 36, (g) => drawGizardBody(g, false, GAZE3[0], true)),
      hand: makeLayer(-12, -10, 8, 8, drawGenieHand),
      staff: makeLayer(-10, -30, 10, 27, drawGizardStaff),
      feet: feetSet('#4a2f8c'),
    },
    genie: {
      // (room above for his topknot)
      torso: makeLayer(-50, -56, 40, 36, (g) => drawGenieBody(g, false, GAZE3[0], false)),
      torsoAngry: makeLayer(-50, -56, 40, 36, (g) => drawGenieBody(g, false, GAZE3[0], false)),
      torsoSide: GAZE3.map((gz) => makeLayer(-50, -56, 40, 36, (g) => drawGenieBody(g, false, gz, false))),
      cast: makeLayer(-50, -56, 40, 36, (g) => drawGenieBody(g, false, GAZE3[0], true)),
      hand: makeLayer(-12, -10, 8, 8, drawGenieHand),
      lamp: makeLayer(-24, -22, 26, 3, drawGenieLamp),
      feet: feetSet('#4a2f8c'),
    },
    gravity: {
      feet: feetSet('#262040'),
      // (room above for his hair)
      torso: makeLayer(-40, -52, 40, 36, (g) => drawGravityBody(g, false, GAZE3[0], false)),
      torsoAngry: makeLayer(-40, -52, 40, 36, (g) => drawGravityBody(g, false, GAZE3[0], false)),
      torsoSide: GAZE3.map((gz) => makeLayer(-40, -52, 40, 36, (g) => drawGravityBody(g, false, gz, false))),
      cast: makeLayer(-40, -52, 40, 36, (g) => drawGravityBody(g, false, GAZE3[0], true)),
    },
    bard: {
      feet: feetSet('#5a2a1c'),
      // (room above for his feather)
      torso: makeLayer(-40, -52, 40, 36, (g) => drawBardBody(g, false, GAZE3[0], false)),
      torsoAngry: makeLayer(-40, -52, 40, 36, (g) => drawBardBody(g, false, GAZE3[0], false)),
      torsoSide: GAZE3.map((gz) => makeLayer(-40, -52, 40, 36, (g) => drawBardBody(g, false, gz, false))),
      sing: makeLayer(-40, -52, 40, 36, (g) => drawBardBody(g, false, GAZE3[0], true)),
      lute: makeLayer(-14, -13, 34, 13, drawLute),
    },
    vampire: {
      feet: feetSet('#201929'),
      // (room above for his hair, and to the sides for his collar)
      torso: makeLayer(-42, -48, 42, 36, (g) => drawVampBody(g, false, GAZE3[0], null)),
      torsoAngry: makeLayer(-42, -48, 42, 36, (g) => drawVampBody(g, false, GAZE3[0], null)),
      torsoSide: GAZE3.map((gz) => makeLayer(-42, -48, 42, 36, (g) => drawVampBody(g, false, gz, null))),
      sip: makeLayer(-42, -48, 42, 36, (g) => drawVampBody(g, false, GAZE3[0], 'sip')),
      bite: makeLayer(-42, -48, 42, 36, (g) => drawVampBody(g, false, GAZE3[0], 'bite')),
    },
    kingdracula: {
      feet: feetSet('#1c1233'),
      // (room above for his crown, and to the sides for his collar)
      torso: makeLayer(-42, -48, 42, 36, (g) => drawKingBody(g, false, GAZE3[0], null)),
      torsoAngry: makeLayer(-42, -48, 42, 36, (g) => drawKingBody(g, false, GAZE3[0], null)),
      torsoSide: GAZE3.map((gz) => makeLayer(-42, -48, 42, 36, (g) => drawKingBody(g, false, gz, null))),
      sip: makeLayer(-42, -48, 42, 36, (g) => drawKingBody(g, false, GAZE3[0], 'sip')),
      bite: makeLayer(-42, -48, 42, 36, (g) => drawKingBody(g, false, GAZE3[0], 'bite')),
      wings: makeLayer(-44, -40, 44, 14, drawKingWings),
      scepter: makeLayer(-10, -60, 10, 24, drawKingScepter),
    },
    saltbeard: {
      feet: feetSet('#2fa04a'),
      // (room above for his hat, and to the sides for his beard)
      torso: makeLayer(-56, -54, 56, 36, (g) => drawSaltBody(g, false, GAZE3[0])),
      torsoAngry: makeLayer(-56, -54, 56, 36, (g) => drawSaltBody(g, false, GAZE3[0])),
      torsoSide: GAZE3.map((gz) => makeLayer(-56, -54, 56, 36, (g) => drawSaltBody(g, false, gz))),
      cutlass: makeLayer(-12, -44, 12, 14, drawSaltCutlass),
      anchor: makeLayer(-12, -8, 12, 22, drawSaltAnchor),
    },
    deckhand: {
      feet: feetSet('#2fa04a'),
      ...eggSet(drawDeckBody),
      sword: makeLayer(-6, -24, 6, 8, drawDeckSword),
    },
    moneyman: {
      feet: feetSet('#1a2038'),
      // (room to the sides for his collar and whiskers)
      torso: makeLayer(-42, -34, 42, 32, (g) => drawMoneyBody(g, 1)),
      torsoAngry: makeLayer(-42, -34, 42, 32, (g) => drawMoneyBody(g, 1)),
      torsoSide: [1, 0, -1].map((look) => makeLayer(-42, -34, 42, 32, (g) => drawMoneyBody(g, look))),
      hat: makeLayer(-27, -35, 27, 8, drawTallHat),
      staff: makeLayer(-12, -48, 12, 22, drawMoneyStaff),
    },
    druid: {
      feet: feetSet('#2c170a'),
      // (room above for his hat and the top of his staff)
      torso: makeLayer(-44, -52, 44, 36, (g) => drawDruidBody(g, false, GAZE3[0])),
      torsoAngry: makeLayer(-44, -52, 44, 36, (g) => drawDruidBody(g, false, GAZE3[0])),
      torsoSide: GAZE3.map((gz) => makeLayer(-44, -52, 44, 36, (g) => drawDruidBody(g, false, gz))),
      staff: makeLayer(-18, -74, 18, 6, drawDruidStaff),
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
export { drawSnoozeCap as drawSnoozeCapWorn };
