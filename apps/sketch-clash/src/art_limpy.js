// Limpy's looks: an original shadow figure, an egg like the rest of the cast but black all over, with two plain white eyes. He
// hovers, with little black oval feet dangling, and two round hands floating at his sides, each holding a tall scythe (one black,
// one white). (Art units: the egg is centred on the origin, y down. He is drawn LIMPY.size times the size, so his lines are drawn
// that much thinner to come out like everyone else's. The shadow, feet and arms are drawn straight onto the canvas, where `K`
// is one art unit: in the game by draw_units.js, and in the toolbox picture.)
import { TAU, K, LIMPY } from './config.js?v=723';
import { OUT, FEET_POSES } from './sprites.js?v=723';

const BLACK = '#050407';
const W = (w) => w / LIMPY.size;

// the egg, face on (`front`) or turned to the side as he walks, the eyes plain white shapes with no ring and no pupil
export function drawLimpyBody(g, front) {
  g.fillStyle = BLACK;
  g.strokeStyle = OUT;
  g.lineWidth = W(1.8);
  g.beginPath();
  g.ellipse(0, 0, 20.7, 23, 0, 0, TAU);
  g.fill();
  g.stroke();
  g.fillStyle = '#ffffff';
  for (const ex of front ? [-8.2, 8.2] : [-2.6, 11.4]) {
    g.beginPath();
    g.ellipse(ex, -4.4, 3.9, 4.9, 0, 0, TAU);
    g.fill();
  }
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
const TIP = Math.atan2(-29, 22); // (where the blade's tip lies, from the hand, along the pole)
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
        g.arc(0, 0, 36, TIP - back * (0.7 + 0.9 * fast), TIP);
        g.stroke();
      }
    }
    g.strokeStyle = OUT;
    // the pole, with a knob on its end behind the hand and two rings round it
    g.fillStyle = pole;
    g.lineWidth = W(1.4);
    g.beginPath();
    g.rect(-14, -1.3, 42, 2.6);
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(-14, 0, 2.6, 0, TAU);
    g.fill();
    g.stroke();
    g.strokeStyle = edge;
    g.lineWidth = W(1.2);
    g.beginPath();
    for (const rx of [8, 16]) {
      g.moveTo(rx, -1.3);
      g.lineTo(rx, 1.3);
    }
    g.stroke();
    g.strokeStyle = OUT;
    // the blade: a big crescent standing up from the end of the pole, sweeping up and back to a hooked point
    g.fillStyle = blade;
    g.lineWidth = W(1.5);
    g.beginPath();
    g.moveTo(26, 3.4);
    g.bezierCurveTo(44, -3, 44, -22, 22, -29);
    g.lineTo(14, -27);
    g.bezierCurveTo(28, -22, 30, -10, 24, -3.4);
    g.closePath();
    g.fill();
    g.stroke();
    // a bright line along the blade's edge
    g.strokeStyle = edge;
    g.lineWidth = W(1.1);
    g.beginPath();
    g.moveTo(30, -1.5);
    g.bezierCurveTo(40, -5, 39, -19, 23, -26);
    g.stroke();
    g.strokeStyle = OUT;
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
