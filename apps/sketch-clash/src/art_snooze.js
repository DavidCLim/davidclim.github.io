// Sir Snoozalot: an egg like the rest, in a striped nightshirt, a purple cape tied in a bow and a long nightcap, fast asleep,
// with a bedpost for a club.
// Same conventions as the other eggs: art px, origin at the body centre, y down, facing right.
import { TAU, K } from './config.js?v=734';
import { OUT, rr } from './sprites.js?v=734';

const SKIN = ['#f7ccaa', '#ebb993'];
const CLOTH = '#8fb6ea';
const STRIPE = '#eef5ff';
const POM = '#e2584f';
const CAPE = '#925fb8';
const CAPE_DARK = '#613f95';

// mood: null asleep, 'awake' startled, 'yawn' with his mouth `open` (0 to 1), 'smack' his lips after (open 0 or 1)
export function drawSnoozeBody(g, front, gz, mood, open = 1) {
  const cx = front ? 0 : 5;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const egg = () => {
    g.beginPath();
    g.ellipse(0, 0, 20.7, 23, 0, 0, TAU);
  };
  // the cape trailing off his left side: its outer fold, and the darker inside of it showing under his arm
  const piece = (fill, make) => {
    g.beginPath();
    make();
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    g.strokeStyle = OUT;
    g.lineWidth = 1.7;
    g.stroke();
  };
  piece(CAPE_DARK, () => {
    g.moveTo(-19, 7);
    g.lineTo(-23, 22.4);
    g.quadraticCurveTo(-16, 20.4, -8, 22);
    g.lineTo(-12, 14);
  });
  piece(CAPE, () => {
    g.moveTo(-19.6, 0.4);
    g.quadraticCurveTo(-25, 10, -29, 21.6);
    g.quadraticCurveTo(-27, 25.4, -22.4, 27);
    g.quadraticCurveTo(-23.4, 24, -22.6, 22);
    g.quadraticCurveTo(-22, 14, -18.6, 8);
  });
  const skin = g.createLinearGradient(0, -23, 0, 23);
  skin.addColorStop(0, SKIN[0]);
  skin.addColorStop(1, SKIN[1]);
  egg();
  g.fillStyle = skin;
  g.fill();
  // the nightshirt under the cape, in broad stripes
  g.save();
  egg();
  g.clip();
  g.beginPath();
  g.moveTo(-24, 6);
  g.quadraticCurveTo(cx - 2, 17, 24, 6);
  g.lineTo(24, 26);
  g.lineTo(-24, 26);
  g.closePath();
  g.fillStyle = CLOTH;
  g.fill();
  g.clip();
  g.fillStyle = STRIPE;
  for (let x = -21.6; x < 24; x += 8.7) g.fillRect(x, 0, 3.4, 28);
  g.restore();
  egg();
  g.strokeStyle = OUT;
  g.lineWidth = 1.8;
  g.stroke();
  // two white buttons
  g.fillStyle = '#ffffff';
  g.lineWidth = 1.4;
  for (const y of [16.4, 20.8]) {
    g.beginPath();
    g.arc(cx + 1.2, y, 1.8, 0, TAU);
    g.fill();
    g.stroke();
  }
  // the cape drawn round his front and tied under his chin
  const knot = cx + 1;
  piece(CAPE, () => {
    g.moveTo(-21, 0.8);
    g.quadraticCurveTo(-10, 9.6, knot, 10.6);
    g.quadraticCurveTo(14, 10.2, 20.2, 5);
    g.quadraticCurveTo(21.4, 8, 19, 10.4);
    g.quadraticCurveTo(13, 13.4, knot, 13.6);
    g.quadraticCurveTo(-9, 13.4, -20.6, 7);
  });
  for (const side of [-1, 1]) {
    piece(CAPE, () => {
      g.moveTo(knot, 12);
      g.quadraticCurveTo(knot + side * 6.4, 12.6, knot + side * 5.4, 16);
      g.quadraticCurveTo(knot + side * 2, 16, knot, 12);
    });
  }
  g.beginPath();
  g.arc(knot, 12, 2.2, 0, TAU);
  g.fillStyle = CAPE;
  g.fill();
  g.stroke();

  const xs = [cx - 7.4, cx + 7.2];
  if (mood === 'awake') {
    // wide awake and none too pleased
    for (const x of xs) {
      g.beginPath();
      g.arc(x, -3.4, 4.8, 0, TAU);
      g.fillStyle = '#ffffff';
      g.fill();
      g.lineWidth = 1.5;
      g.stroke();
      g.beginPath();
      g.arc(x + 0.6, -3, 1.6, 0, TAU);
      g.fillStyle = OUT;
      g.fill();
    }
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(xs[0] - 4.6, -11);
    g.lineTo(xs[0] + 3.6, -8.6);
    g.moveTo(xs[1] + 4.6, -11);
    g.lineTo(xs[1] - 3.6, -8.6);
    g.stroke();
  } else if (mood === 'yawn' && open > 0.45) {
    // screwed tight: > <, with the brows raised high over them
    g.lineWidth = 1.9;
    xs.forEach((x, i) => {
      const way = i ? -1 : 1;
      g.beginPath();
      g.moveTo(x - 3.6 * way, -8.4);
      g.lineTo(x + 3 * way, -5);
      g.lineTo(x - 3.6 * way, -2);
      g.stroke();
      g.beginPath();
      g.moveTo(x - 4, -12 - 2 * open + (i ? -1.2 : 0.6));
      g.quadraticCurveTo(x, -14 - 2 * open, x + 4, -12 - 2 * open + (i ? 0.6 : -1.2));
      g.stroke();
    });
  } else {
    // eyes shut tight in contented curves
    g.lineWidth = 2.3;
    for (const x of xs) {
      g.beginPath();
      g.arc(x, -5.4, 4.5, Math.PI * 0.14, Math.PI * 0.86);
      g.stroke();
    }
  }
  g.fillStyle = 'rgba(236, 110, 116, 0.6)';
  for (const x of [xs[0] - 2.4, xs[1] + 2.4]) {
    g.beginPath();
    g.ellipse(x, 2.6, 3.5, 2.3, 0, 0, TAU);
    g.fill();
  }
  // his mouth: a little round snore; a great cavern of a yawn; or the lip smacking after one
  if (mood === 'smack') {
    g.lineWidth = 1.6;
    g.beginPath();
    if (open > 0.5) {
      g.ellipse(cx + 0.4, 5.6, 3.4, 2, 0, 0, TAU);
      g.fillStyle = '#7a3038';
      g.fill();
    } else {
      g.moveTo(cx - 4.4, 5);
      g.quadraticCurveTo(cx - 2, 7.6, cx + 0.4, 5.2);
      g.quadraticCurveTo(cx + 2.8, 7.6, cx + 5.2, 5);
    }
    g.stroke();
    return;
  }
  const yawn = mood === 'yawn';
  const mouth = () => {
    g.beginPath();
    if (yawn) g.ellipse(cx + 0.4, 5 + 2.6 * open, 2.4 + 6 * open, 2.8 + 7.6 * open, 0, 0, TAU);
    else g.ellipse(cx + 0.6, 5.6, mood === 'awake' ? 3.6 : 2.7, mood === 'awake' ? 3 : 3.3, 0, 0, TAU);
  };
  mouth();
  g.fillStyle = '#7a3038';
  g.fill();
  if (yawn && open > 0.3) {
    // his tongue, lying in the bottom of it
    g.save();
    mouth();
    g.clip();
    g.fillStyle = '#e8737c';
    g.beginPath();
    g.ellipse(cx + 0.4, 6 + 9.4 * open, 2 + 4.6 * open, 1.6 + 3 * open, 0, 0, TAU);
    g.fill();
    g.restore();
  }
  mouth();
  g.lineWidth = yawn ? 1.6 : 1.8;
  g.stroke();
  if (yawn && open > 0.8) {
    // and a sleepy tear squeezed out of one eye
    g.beginPath();
    g.moveTo(xs[1] + 6.4, -6.5);
    g.quadraticCurveTo(xs[1] + 10.6, -0.6, xs[1] + 7.4, 0.8);
    g.quadraticCurveTo(xs[1] + 4.2, -0.6, xs[1] + 6.4, -6.5);
    g.fillStyle = '#9fd8ff';
    g.fill();
    g.lineWidth = 1.1;
    g.stroke();
  }
}

// The nightcap, on its own so that its tail can sway. Origin: the middle of its band.
export function drawSnoozeCap(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const cone = () => {
    g.beginPath();
    g.moveTo(-14.6, -1);
    g.bezierCurveTo(-13, -11, -7, -16.6, 1, -16.6);
    g.bezierCurveTo(9, -16.6, 14.6, -10, 16.2, -1);
    g.quadraticCurveTo(0, -7, -14.6, -1);
    g.closePath();
  };
  const tail = () => {
    g.beginPath();
    g.moveTo(3, -15.6);
    g.bezierCurveTo(-13, -23.6, -28, -13, -30, 6);
    g.lineTo(-21.8, 7.4);
    g.bezierCurveTo(-21, -2, -15, -10, -4, -11.6);
    g.closePath();
  };
  for (const shape of [tail, cone]) {
    shape();
    g.fillStyle = CLOTH;
    g.fill();
    g.save();
    shape();
    g.clip();
    g.strokeStyle = STRIPE;
    g.lineWidth = 3.8;
    g.beginPath();
    for (let x = -40; x < 30; x += 9) {
      g.moveTo(x, 10);
      g.lineTo(x + 15, -28);
    }
    g.stroke();
    g.restore();
    shape();
    g.strokeStyle = OUT;
    g.lineWidth = 1.7;
    g.stroke();
  }
  // the turned-up band, and the bobble
  g.beginPath();
  g.moveTo(-16.6, -1.6);
  g.quadraticCurveTo(0, -8.8, 16.8, -1.6);
  g.quadraticCurveTo(19, 1.8, 16.2, 3.6);
  g.quadraticCurveTo(0, -2.4, -16, 3.6);
  g.quadraticCurveTo(-18.8, 1.8, -16.6, -1.6);
  g.closePath();
  g.fillStyle = '#ffffff';
  g.fill();
  g.stroke();
  g.beginPath();
  g.arc(-26.4, 10.4, 5.2, 0, TAU);
  g.fillStyle = POM;
  g.fill();
  g.stroke();
}

// The bedpost: turned wood with a round knob. Origin: where he grips it; it stands up from there.
export function drawBedpost(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeStyle = OUT;
  g.lineWidth = 1.5;
  const wood = g.createLinearGradient(-6, 0, 6, 0);
  wood.addColorStop(0, '#bd8249');
  wood.addColorStop(1, '#85552a');
  g.fillStyle = wood;
  const piece = (x, y, w, h, r) => {
    rr(g, x, y, w, h, r);
    g.fill();
    g.stroke();
  };
  piece(-3.6, -32, 7.2, 48, 3); // the shaft
  piece(-5.6, -18, 11.2, 5, 2.2); // turnings
  piece(-5.6, -34, 11.2, 5, 2.2);
  g.beginPath();
  g.ellipse(0, -41, 7.6, 8, 0, 0, TAU);
  g.fill();
  g.stroke();
  g.fillStyle = 'rgba(255, 240, 210, 0.55)';
  g.beginPath();
  g.ellipse(-2.6, -44, 2, 3, 0.4, 0, TAU);
  g.fill();
}

// a letter Z, its middle at (x, y) in world units, `size` across
export function drawZ(ctx, x, y, size, alpha) {
  const h = size / 2;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const [colour, wide] of [[OUT, size * 0.46], ['#bcd6ff', size * 0.2]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = wide;
    ctx.beginPath();
    ctx.moveTo(x - h, y - h);
    ctx.lineTo(x + h, y - h);
    ctx.lineTo(x - h, y + h);
    ctx.lineTo(x + h, y + h);
    ctx.stroke();
  }
  ctx.restore();
}
// Z after Z drifting up from a sleeper at (x, y); t in seconds
export function drawSnores(ctx, x, y, t, fade = 1) {
  for (let i = 0; i < 3; i++) {
    const q = (t * 0.45 + i / 3) % 1;
    drawZ(ctx, x + (6 + q * 12 + Math.sin(q * 6) * 2) * 1, y - 6 - q * 24, (2.6 + q * 4) , Math.sin(q * Math.PI) * fade);
  }
}
export const CAP_AT = [1.5, -18]; // where the band of his cap sits on him, art px

// his pillow, its middle at the origin: plump, pinched in at the sides, a tuft at each corner
export function drawPillow(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-19, -12);
  g.quadraticCurveTo(0, -6, 19, -12);
  g.quadraticCurveTo(14, 0, 19, 12);
  g.quadraticCurveTo(0, 6, -19, 12);
  g.quadraticCurveTo(-14, 0, -19, -12);
  g.closePath();
  g.fillStyle = '#ffffff';
  g.fill();
  g.strokeStyle = OUT;
  g.lineWidth = 1.8;
  g.stroke();
  g.strokeStyle = CLOTH;
  g.lineWidth = 2.2;
  g.beginPath();
  g.moveTo(-9, -5.5);
  g.quadraticCurveTo(0, -3.5, 9, -5.5);
  g.moveTo(-9, 5.5);
  g.quadraticCurveTo(0, 3.5, 9, 5.5);
  g.stroke();
}
