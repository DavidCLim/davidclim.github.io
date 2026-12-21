// Limpy's looks: an original shadow figure, an egg like the rest of the cast but black all over, with two plain white eyes. He
// hovers, with little black oval feet dangling, and two round hands floating at his sides, each holding a tall scythe (one black,
// one white). (Art units: the egg is centred on the origin, y down. He is drawn LIMPY.size times the size, so his lines are drawn
// that much thinner to come out like everyone else's. The shadow, feet and arms are drawn straight onto the canvas, where `K`
// is one art unit: in the game by draw_units.js, and in the toolbox picture.)
import { TAU, K, LIMPY } from './config.js?v=721';
import { OUT, FEET_POSES } from './sprites.js?v=721';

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

// the two hands and their scythes. A hand is a plain black circle, not joined to him, hanging at his side; the scythe stands
// up through it, leaning a little outwards, its blade curving in over his shoulder. They sway a little, and lean back when he moves.
const SCYTHES = [
  { s: -1, blade: BLACK, pole: BLACK },
  { s: 1, blade: '#f5f5f8', pole: '#e8e9ee' },
];
export function drawLimpyArms(g, t, up, mv) {
  const fl = Math.max(0, Math.min(1, up));
  g.lineJoin = 'round';
  g.lineCap = 'round';
  SCYTHES.forEach(({ s, blade, pole }, i) => {
    const hy = 9 + Math.sin(t * 2.2 + i * 2.1) * (0.5 + 1.0 * fl);
    g.save();
    g.translate(s * 27.5 * K, hy * K);
    g.rotate(s * 0.14 - 0.1 * mv + Math.sin(t * 1.6 + i * 1.3) * 0.025 * (0.4 + fl));
    g.scale(K, K);
    g.strokeStyle = OUT;
    // the pole
    g.fillStyle = pole;
    g.lineWidth = W(1.4);
    g.beginPath();
    g.rect(-1.3, -40, 2.6, 56);
    g.fill();
    g.stroke();
    // the blade, a crescent that starts at the top of the pole and curves in towards him
    const k = -s;
    g.fillStyle = blade;
    g.lineWidth = W(1.5);
    g.beginPath();
    g.moveTo(0, -41);
    g.bezierCurveTo(k * 4, -48, k * 17, -48, k * 26, -36);
    g.bezierCurveTo(k * 17, -41, k * 8, -41, 0, -32);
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
