import { TAU } from './config.js?v=286';
import { makeLayer, rr, OUT } from './sprites.js?v=286';
import { eggBody, bigEyes, feetSet, eggSet, ghostBody, GAZE3, DROPS } from './art_units.js?v=286';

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
// The Wizard's build: a round teal egg with a plum sash, ginger hair, rosy cheeks, and a floppy plum hat whose tip
// flops over backwards. `blowing`: her lips are pursed to blow.
function drawWitchBody(g, front, gz, blowing) {
  const cx = front ? 0 : 5.4;
  // two locks of hair behind her, curling out at the ends
  g.lineJoin = 'round';
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.fillStyle = '#ee8a3e';
  for (const [side, out] of [[-1, front ? 0 : 1.4], [1, front ? 0 : -2.6]]) {
    const X = (x) => side * (x + out);
    g.beginPath();
    g.moveTo(X(13), -12);
    g.bezierCurveTo(X(23), -8, X(22), 2, X(24.5), 8);
    g.quadraticCurveTo(X(27), 13.5, X(30), 12);
    g.quadraticCurveTo(X(28), 19, X(21), 16.5);
    g.quadraticCurveTo(X(15), 14, X(13), 6);
    g.closePath();
    g.fill();
    g.stroke();
  }
  eggBody(g, '#63cac7', '#419fac');
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 20.2, 22.5, 0, 0, TAU);
  g.clip();
  g.fillStyle = '#7d3f86';
  g.fillRect(-24, 13.8, 48, 5.2);
  g.restore();
  // a little round clasp on her sash, like a bubble
  g.beginPath();
  g.arc(cx + 0.6, 16.4, 3.7, 0, TAU);
  g.fillStyle = '#c4f2fb';
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.3;
  g.stroke();
  g.beginPath();
  g.arc(cx - 0.6, 15.2, 1.1, 0, TAU);
  g.fillStyle = '#ffffff';
  g.fill();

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
  g.fillStyle = 'rgba(255, 122, 150, 0.55)';
  g.beginPath();
  g.ellipse(cx - 10, 4.2, 3.3, 2.1, 0, 0, TAU);
  g.ellipse(cx + 10.4, 4.2, 3.1, 2.1, 0, 0, TAU);
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.4;
  g.beginPath();
  if (blowing) {
    g.ellipse(cx + 2.4, 6.2, 2.1, 2.5, 0, 0, TAU);
    g.fillStyle = '#5a1f3a';
    g.fill();
  } else {
    g.moveTo(cx - 2.4, 4.8);
    g.quadraticCurveTo(cx + 0.6, 8.4, cx + 3.6, 4.8);
  }
  g.stroke();

  drawWitchHat(g, 0);
}

// a wide brim, and a soft cone that sags over backwards near its tip, with a pale band and a bubble on it
function drawWitchHat(g, cx) {
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(cx + 15, -13);
  g.bezierCurveTo(cx + 9, -23, cx + 8, -34, cx - 2, -38);
  g.bezierCurveTo(cx - 12, -42, cx - 21, -37, cx - 24, -28);
  g.quadraticCurveTo(cx - 18, -32.5, cx - 11.5, -29.5);
  g.bezierCurveTo(cx - 11, -23, cx - 13, -18, cx - 14.5, -13);
  g.closePath();
  g.fillStyle = '#7d3f86';
  g.fill();
  g.stroke();
  // the crease where it sags
  g.beginPath();
  g.moveTo(cx - 11.5, -29.5);
  g.quadraticCurveTo(cx - 6.5, -32.5, cx - 1.5, -31);
  g.lineWidth = 1.1;
  g.stroke();
  g.lineWidth = 1.5;
  g.fillStyle = '#a8e9f4';
  g.beginPath();
  g.moveTo(cx - 13.8, -19);
  g.quadraticCurveTo(cx, -21, cx + 11.6, -19);
  g.lineTo(cx + 13.8, -15);
  g.lineTo(cx - 14.4, -15);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(cx - 28.5, -10.2);
  g.bezierCurveTo(cx - 24, -17.6, cx + 22, -18, cx + 28.5, -12.4);
  g.bezierCurveTo(cx + 22, -5.4, cx - 22, -5.2, cx - 28.5, -10.2);
  g.closePath();
  g.fillStyle = '#7d3f86';
  g.fill();
  g.stroke();
  g.beginPath();
  g.arc(cx - 3.5, -18.6, 3.6, 0, TAU);
  g.fillStyle = '#dff8fd';
  g.fill();
  g.lineWidth = 1.2;
  g.stroke();
  g.beginPath();
  g.arc(cx - 4.7, -19.8, 1.1, 0, TAU);
  g.fillStyle = '#ffffff';
  g.fill();
}

// Her wand: a short handle with a big ring on top, a film of soap stretched across it. Origin: the foot of the handle.
function drawBubbleWand(g) {
  const top = -WITCH_WAND;
  g.lineCap = 'round';
  for (const [col, wide] of [[OUT, 5.4], ['#b98fe0', 3.2]]) {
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
  for (const [col, wide] of [[OUT, 5.2], ['#ff8fc4', 2.8]]) {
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

// What the Wizard and the Bubble Witch drop, and the ghosts they all leave behind.
export const EGG_DROPS = {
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
    bubblewitch: {
      feet: feetSet('#3d2447'),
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
  return art;
}
