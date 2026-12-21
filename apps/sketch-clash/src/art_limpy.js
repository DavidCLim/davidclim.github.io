// Limpy's looks: an original shadow figure, an egg like the rest of the cast but black all over, with two plain white eyes and
// nothing else on him. (Art units: the egg is centred on the origin, y down. He is drawn LIMPY.size times the size, so his
// lines are drawn that much thinner to come out like everyone else's.)
import { TAU, LIMPY } from './config.js?v=719';
import { OUT, FEET_POSES, drawFeet } from './sprites.js?v=719';

const BLACK = '#050407';
const W = (w) => w / LIMPY.size;

// the egg, face on (`front`) or turned to the side as he walks, the eyes plain white shapes with no ring and no pupil
export function drawLimpyBody(g, front) {
  // little oval feet, the same as everyone's but black: they go with him as he hovers, so they are drawn with the body, behind it
  drawFeet(g, FEET_POSES[0], false, BLACK, false);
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

// on the ground there is only his shadow: he hovers, with his feet going up with him
export const drawLimpyFeet = (g) => drawFeet(g, [], false, BLACK);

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
