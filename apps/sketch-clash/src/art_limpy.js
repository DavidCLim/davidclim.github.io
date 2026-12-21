// Limpy's looks: an original shadow figure, an egg like the rest of the cast but black all over, with two plain white eyes. He
// hovers, with little black oval feet dangling, and two round hands floating at his sides, each holding a tall scythe (one black,
// one white). (Art units: the egg is centred on the origin, y down. He is drawn LIMPY.size times the size, so his lines are drawn
// that much thinner to come out like everyone else's. The shadow, feet and arms are drawn straight onto the canvas, where `K`
// is one art unit: in the game by draw_units.js, and in the toolbox picture.)
import { TAU, K, LIMPY } from './config.js?v=755';
import { OUT, FEET_POSES } from './sprites.js?v=755';

const BLACK = '#050407';
const W = (w) => w / LIMPY.size;

// the crown: a ring of thorny black twigs set on his head, with a deep red vein through the twigs and a red glint on the tips of
// its thorns. Drawn in two halves, the far half behind the egg and the near half in front of it (`near`), so that it sits round the
// head. `cx` is the middle of the head (the egg turned to the side has its head to the right), `rx` how wide the ring looks.
const THORNS = [[-2.9, 5], [-2.35, 7.5], [-1.75, 6], [-1.2, 8.5], [-0.6, 6.5], [0, 8], [0.6, 6.5], [1.2, 8.5], [1.75, 6], [2.35, 7.5], [2.9, 5]];
function crownHalf(g, cx, rx, near) {
  const cy = -19, ry = 4.6;
  g.save();
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const arc = (from, to) => {
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, from, to);
  };
  const [from, to] = near ? [0, Math.PI] : [Math.PI, TAU];
  // the thorns of this half (the ring is round, so each leans out from its middle, and up)
  THORNS.forEach(([a, l], i) => {
    const len = near ? l * 0.72 : l;
    const ang = near ? Math.PI / 2 + a * 0.52 : -Math.PI / 2 + a * 0.52;
    if ((Math.sin(ang) > 0) !== near) return;
    const bx = cx + Math.cos(ang) * rx, by = cy + Math.sin(ang) * ry;
    const lean = Math.cos(ang) * 0.45 + ((i % 3) - 1) * 0.22; // (outward, each a little crooked)
    const tx = bx + lean * len, ty = by - len * (near ? 0.9 : 1);
    g.beginPath();
    g.moveTo(bx - 1.5, by);
    g.quadraticCurveTo(bx - 1.2 + lean * len * 0.3, by - len * 0.5, tx, ty);
    g.quadraticCurveTo(bx + 1.2 + lean * len * 0.3, by - len * 0.5, bx + 1.5, by);
    g.closePath();
    g.fillStyle = BLACK;
    g.strokeStyle = OUT;
    g.lineWidth = W(1);
    g.fill();
    g.stroke();
    g.fillStyle = '#c4222f';
    g.beginPath();
    g.arc(tx, ty + 0.3, 0.55, 0, TAU);
    g.fill();
  });
  // the band: two twisted twigs
  arc(from, to);
  g.strokeStyle = OUT;
  g.lineWidth = W(4.2);
  g.stroke();
  arc(from, to);
  g.strokeStyle = BLACK;
  g.lineWidth = W(3);
  g.stroke();
  arc(from, to);
  g.strokeStyle = '#8e1626';
  g.lineWidth = 0.7;
  g.setLineDash([3.2, 2.2]);
  g.stroke();
  g.restore();
}

// the egg, face on (`front`) or turned to the side as he walks, with his crown. The eyes are white almond shapes slanted in
// towards the nose, and from each a thin white tear runs down the black, ending in a drop.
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
  const eyes = front ? [[-8.2, 1], [8.2, -1]] : [[-2.6, 1], [11.4, -1]];
  eyes.forEach(([ex, side], i) => {
    // (side: +1 the left eye, -1 the right, which lean the other way)
    g.save();
    g.translate(ex, -4.4);
    g.rotate(side * 0.38);
    g.beginPath();
    g.moveTo(-4.6, 0);
    g.quadraticCurveTo(0, -4.2, 4.6, 0.6);
    g.quadraticCurveTo(0.4, 3.9, -4.6, 0);
    g.closePath();
    g.fill();
    g.restore();
    // the tears
    const long = i === 0 ? 1 : 0.8;
    g.lineWidth = 1.25;
    g.beginPath();
    g.moveTo(ex + side * 0.4, -1.4);
    g.quadraticCurveTo(ex + side * 1.6, 3.5, ex + side * 0.8, 6 + 5.5 * long);
    g.stroke();
    g.beginPath();
    g.ellipse(ex + side * 0.8, 8 + 5.5 * long, 1.15, 1.6, 0, 0, TAU);
    g.fill();
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(ex - side * 1.4, -1);
    g.quadraticCurveTo(ex - side * 0.6, 3, ex - side * 1.4, 5.2);
    g.stroke();
  });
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
export function drawLimpyArms(g, t, up, mv, spin = 0, fast = 0) {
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
    if (fast > 0.12) {
      for (const [width, alpha, back] of [[5, 0.12, 1.5], [2.4, 0.3, 1.0]]) {
        g.strokeStyle = `rgba(${trail}, ${(alpha * Math.min(1, fast * 1.4)).toFixed(3)})`;
        g.lineWidth = width;
        g.beginPath();
        g.arc(0, 0, 40, TIP - back * (0.7 + 0.9 * fast), TIP);
        g.stroke();
      }
    }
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
    // the hand over it
    g.fillStyle = BLACK;
    g.lineWidth = W(1.8);
    g.beginPath();
    g.arc(0, 0, 5.2, 0, TAU);
    g.fill();
    g.stroke();
    g.restore();
  });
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
