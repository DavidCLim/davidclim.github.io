// Limpy's looks: an original shadow figure, an egg like the rest of the cast but black all over, with two plain white eyes. He
// hovers, with little black oval feet dangling, and two round hands floating at his sides, each holding a tall scythe (one black,
// one white). (Art units: the egg is centred on the origin, y down. He is drawn LIMPY.size times the size, so his lines are drawn
// that much thinner to come out like everyone else's. The shadow, feet and arms are drawn straight onto the canvas, where `K`
// is one art unit: in the game by draw_units.js, and in the toolbox picture.)
import { TAU, K, LIMPY } from './config.js?v=779';
import { OUT, FEET_POSES } from './sprites.js?v=779';

const BLACK = '#050407';
const W = (w) => w / LIMPY.size;

// the crown: a thick twisted band of crimson twigs with big thorns standing out of it, set on his head. (Black on his black head it
// read as hair, so it is crimson with a dark outline, so that it stands out and is plainly a crown.) Drawn in two halves, the far half
// behind the egg and the near half in front of it (`near`), so that it sits round the head. `cx` is the middle of the head (the egg
// turned to the side has his head to the right), `rx` how wide the ring looks.
const CROWN = '#a31d30';
const CROWN_DARK = '#5e0f1c';
const CROWN_LIGHT = '#e0586a';
// where each thorn stands on the ring (an angle round it: 0 to the right, up the page at -PI/2, towards us at PI/2) and its length
const THORNS = [[-2.95, 6], [-2.4, 9], [-1.9, 7], [-1.5, 10.5], [-1.05, 7.5], [-0.55, 9], [-0.1, 6], [0.35, 5], [0.95, 4.2], [2.2, 4.2], [2.8, 5]];
function crownHalf(g, cx, rx, near) {
  const cy = -19.5, ry = 4.8;
  g.save();
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const arc = () => {
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, near ? 0 : Math.PI, near ? Math.PI : TAU);
  };
  // the thorns of this half: each stands out from the ring, up and away from the middle of the head
  THORNS.forEach(([a, len]) => {
    if ((Math.sin(a) > 0) !== near) return;
    const bx = cx + Math.cos(a) * rx, by = cy + Math.sin(a) * ry;
    const dx = Math.cos(a) * 0.85, dy = -0.8 + Math.sin(a) * 0.3;
    const n = Math.hypot(dx, dy);
    const tx = bx + (dx / n) * len, ty = by + (dy / n) * len;
    const px = -dy / n * 2.1, py = dx / n * 2.1; // (half the width of its base)
    g.beginPath();
    g.moveTo(bx - px, by - py);
    g.quadraticCurveTo(bx + (dx / n) * len * 0.5 - px * 0.5, by + (dy / n) * len * 0.5 - py * 0.5, tx, ty);
    g.quadraticCurveTo(bx + (dx / n) * len * 0.5 + px * 0.5, by + (dy / n) * len * 0.5 + py * 0.5, bx + px, by + py);
    g.closePath();
    g.fillStyle = CROWN;
    g.strokeStyle = OUT;
    g.lineWidth = W(1.2);
    g.fill();
    g.stroke();
    // a lighter edge down one side of it
    g.strokeStyle = CROWN_LIGHT;
    g.lineWidth = 0.6;
    g.beginPath();
    g.moveTo(bx - px * 0.4, by - py * 0.4);
    g.lineTo(bx + (dx / n) * len * 0.8 - px * 0.1, by + (dy / n) * len * 0.8 - py * 0.1);
    g.stroke();
  });
  // the band: a thick twisted rope
  arc();
  g.strokeStyle = OUT;
  g.lineWidth = W(5.6);
  g.stroke();
  arc();
  g.strokeStyle = CROWN;
  g.lineWidth = W(4.2);
  g.stroke();
  arc();
  g.strokeStyle = CROWN_LIGHT;
  g.lineWidth = 1;
  g.setLineDash([2.6, 2.6]);
  g.stroke();
  arc();
  g.strokeStyle = CROWN_DARK;
  g.lineWidth = 1;
  g.lineDashOffset = 2.6;
  g.setLineDash([2.6, 2.6]);
  g.stroke();
  g.restore();
}

// his scarf: a charcoal wrap round him under the face, edged top and bottom in the crown's crimson. No
// hanging end
function scarf(g, cx) {
  g.save();
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const paint = (path) => {
    path();
    g.fillStyle = '#3b3a45';
    g.fill();
    g.strokeStyle = OUT;
    g.lineWidth = W(1.6);
    g.stroke();
  };
  const red = (path, width = 1.7) => {
    path();
    g.strokeStyle = CROWN;
    g.lineWidth = width;
    g.stroke();
  };
  const band = () => {
    g.beginPath();
    g.moveTo(-21.3, 6);
    g.quadraticCurveTo(cx, 14.5, 21.3, 6);
    g.quadraticCurveTo(22.6, 10.5, 19, 15);
    g.quadraticCurveTo(cx, 25.5, -19, 15);
    g.quadraticCurveTo(-22.6, 10.5, -21.3, 6);
    g.closePath();
  };
  paint(band);
  red(() => {
    g.beginPath();
    g.moveTo(-20.4, 7.2);
    g.quadraticCurveTo(cx, 15.9, 20.4, 7.2);
  });
  red(() => {
    g.beginPath();
    g.moveTo(-18.3, 14.1);
    g.quadraticCurveTo(cx, 23.9, 18.3, 14.1);
  });
  // a fold across it
  g.strokeStyle = '#24232c';
  g.lineWidth = 1.1;
  g.beginPath();
  g.moveTo(-17, 10.6);
  g.quadraticCurveTo(cx + 2, 19.5, 18, 9.6);
  g.stroke();
  g.restore();
}

// the egg, face on (`front`) or turned to the side as he walks, with his crown. The eyes are big white almond shapes, the inner
// ends low so he looks fierce. No tears.
export function drawLimpyBody(g, front) {
  const cx = front ? 0 : 4;
  const rx = front ? 14.5 : 11.5;
  crownHalf(g, cx, rx, false);
  g.fillStyle = BLACK;
  g.strokeStyle = OUT;
  g.lineWidth = W(1.8);
  g.beginPath();
  g.ellipse(0, 0, 20.7, 23, 0, 0, TAU);
  g.fill();
  g.stroke();
  g.fillStyle = '#ffffff';
  g.strokeStyle = '#ffffff';
  g.lineCap = 'round';
  const eyes = front ? [[-8.4, 1], [8.4, -1]] : [[-2.8, 1], [11.6, -1]];
  eyes.forEach(([ex, side]) => {
    // (side: +1 the left eye, -1 the right: the inner end of each sits low, so he looks fierce, not sad)
    g.save();
    g.translate(ex, -4.8);
    g.rotate(side * 0.3);
    g.beginPath();
    g.moveTo(-6.6, 0.4);
    g.quadraticCurveTo(-0.4, -6.4, 6.8, 0.2);
    g.quadraticCurveTo(0.6, 5.4, -6.6, 0.4);
    g.closePath();
    g.fill();
    g.restore();
  });
  scarf(g, cx);
  crownHalf(g, cx, rx, true);
}

// his shadow on the ground: it stays where it is as he rises, and thins and shrinks a little the higher he is (`up`: 0 on the ground, 1 hovering)
export function drawLimpyShadow(g, up) {
  const h = Math.max(0, Math.min(1.2, up));
  g.save();
  g.translate(1 * K, 28 * K);
  g.scale(1 - 0.12 * h, 0.27 * (1 - 0.12 * h));
  const r = 27 * K;
  const gr = g.createRadialGradient(0, 0, 2 * K, 0, 0, r);
  gr.addColorStop(0, `rgba(0, 0, 0, ${(0.34 - 0.1 * h).toFixed(3)})`);
  gr.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.fillStyle = gr;
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  g.fill();
  g.restore();
}

// his two little oval feet, black, hanging from him: once he is up they swing a little, each in its own time, and trail behind
// when he moves (`mv`: 0 standing, 1 on his way)
export function drawLimpyHang(g, t, up, mv) {
  const fl = Math.max(0, Math.min(1, up));
  g.fillStyle = BLACK;
  g.strokeStyle = OUT;
  g.lineWidth = W(1.3) * K;
  FEET_POSES[0].forEach(([x, y], i) => {
    const fx = x + (Math.sin(t * 1.9 + i * 1.7) * 1.1 - mv * 2.4) * fl;
    const fy = y + (Math.cos(t * 2.3 + i * 2.1) * 0.5 + mv * 0.6) * fl;
    g.beginPath();
    g.ellipse(fx * K, fy * K, 6.2 * K, 3.4 * K, -mv * 0.3 * fl, 0, TAU);
    g.fill();
    g.stroke();
  });
}

// the two hands and their scythes. A hand is a plain black circle, not joined to him, hanging at his side. A scythe is a long pole
// through the hand with a big hooked blade at the far end. At rest he holds them across, in a menacing way, the poles running out
// and down to the blades standing near the ground. Once he is up he swings them round in circles about his hands, slowly when he
// floats and in a blur when he goes, with a pale swish behind each blade (`spin`: the angle they have turned through, `fast`: 0..1).
const SCYTHES = [
  { s: -1, blade: BLACK, pole: BLACK, edge: '#d8d8e4', trail: '40, 40, 60' },
  { s: 1, blade: '#f5f5f8', pole: '#e8e9ee', edge: '#7c7f92', trail: '120, 125, 145' },
];
const REST = 0.95; // (how far down the pole points when he holds them across)
const TIP = Math.atan2(-37, 14); // (where the blade's tip lies, from the hand, along the pole)
export function drawLimpyArms(g, t, up, mv, spin = 0, fast = 0, empty = false) {
  const fl = Math.max(0, Math.min(1, up));
  g.lineJoin = 'round';
  g.lineCap = 'round';
  SCYTHES.forEach(({ s, blade, pole, edge, trail }, i) => {
    const hy = 8 + Math.sin(t * 2.2 + i * 2.1) * (0.5 + 1.0 * fl);
    g.save();
    g.translate(s * 27 * K, hy * K);
    g.scale(s, 1); // (so that +x is out from him, on either side)
    g.rotate(REST + spin + mv * 0.1 * (1 - fast) + Math.sin(t * 1.6 + i * 1.3) * 0.035 * (0.4 + fl) * (1 - fast));
    g.scale(K, K);
    // the swish: where the blade has just been
    if (fast > 0.12 && !empty) {
      for (const [width, alpha, back] of [[5, 0.12, 1.5], [2.4, 0.3, 1.0]]) {
        g.strokeStyle = `rgba(${trail}, ${(alpha * Math.min(1, fast * 1.4)).toFixed(3)})`;
        g.lineWidth = width;
        g.beginPath();
        g.arc(0, 0, 40, TIP - back * (0.7 + 0.9 * fast), TIP);
        g.stroke();
      }
    }
    if (!empty) scythe(g, blade, pole);
    // the hand over it
    g.fillStyle = BLACK;
    g.strokeStyle = OUT;
    g.lineWidth = W(1.8);
    g.beginPath();
    g.arc(0, 0, 5.2, 0, TAU);
    g.fill();
    g.stroke();
    g.restore();
  });
}

// one scythe, in art units, the place a hand holds it at the origin
function scythe(g, blade, pole) {
    g.strokeStyle = OUT;
    // the pole, and the blade: a plain crescent standing up from its end
    g.fillStyle = pole;
    g.lineWidth = W(1.4);
    g.beginPath();
    g.rect(-12, -1.2, 40, 2.4);
    g.fill();
    g.stroke();
    const [cx, cy, rad] = [6, -15, 25];
    const a0 = 0.85, a1 = -1.2; // (swept round from its root at the pole to its tip)
    const at = (t, r) => {
      const a = a0 + (a1 - a0) * t;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    };
    g.fillStyle = blade;
    g.lineWidth = W(1.5);
    g.beginPath();
    for (let k = 0; k <= 12; k++) {
      const [x, y] = at(k / 12, rad);
      if (k) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    for (let k = 12; k >= 0; k--) {
      const t = k / 12;
      const [x, y] = at(t, rad - 8 * Math.pow(Math.sin(Math.PI * t), 0.8));
      g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
    g.stroke();
}

// the two of them in the air: each at its place on the spiral (`at(t, i)`, from him), whirling, with a fading streak along the way
// it has come. `g` is set to world units with him at the origin.
export function drawLimpyThrown(g, t, at) {
  g.save();
  g.lineCap = 'round';
  SCYTHES.forEach(({ blade, pole, trail }, i) => {
    for (let k = 0; k < 10; k++) {
      const t1 = t - k * 0.022, t0 = t1 - 0.022;
      if (t0 < 0) break;
      const [x0, y0] = at(t0, i);
      const [x1, y1] = at(t1, i);
      g.strokeStyle = `rgba(${trail}, ${(0.34 * (1 - k / 10)).toFixed(3)})`;
      g.lineWidth = 5.5 * (1 - k / 12);
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    }
    const [x, y] = at(t, i);
    g.save();
    g.translate(x, y);
    g.rotate(t * 26 + i * Math.PI);
    g.scale(K * 1.2, K * 1.2);
    g.translate(-10, 13); // (whirling about its own middle)
    g.lineJoin = 'round';
    scythe(g, blade, pole);
    g.restore();
  });
  g.restore();
}

// what he leaves on the ground when he goes: a small black patch with the eyes still in it
export function drawLimpyDrop(g) {
  g.fillStyle = BLACK;
  g.beginPath();
  g.ellipse(0, 0, 12, 8, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#ffffff';
  for (const ex of [-4, 4]) {
    g.beginPath();
    g.ellipse(ex, -1, 1.7, 2.3, 0, 0, TAU);
    g.fill();
  }
}
