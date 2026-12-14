// The sights that mark where a strike is coming down: a sniper's reticle that flies in, turns into place, locks on and
// counts down. It lies flat on the ground (squashed), and nothing in it flickers: it only turns, closes and reddens.
import { glow } from './smoke.js?v=583';

const TAU = Math.PI * 2;
const SQ = 0.58; // how flat a circle lies on the ground
const INK = 'rgba(23, 20, 26, 0.8)';
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => 1 - (1 - clamp01(v)) ** 3;
const at = (x, y, a, r) => [x + Math.cos(a) * r, y + Math.sin(a) * r * SQ];

// strokes a path twice, dark underneath and then in colour, so that it reads on white and on smoke alike
function inked(ctx, colour, width, path) {
  ctx.beginPath();
  path();
  ctx.strokeStyle = INK;
  ctx.lineWidth = width + 1.8;
  ctx.stroke();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
}
const arc = (ctx, x, y, r, a0, a1) => {
  ctx.moveTo(...at(x, y, a0, r));
  ctx.ellipse(x, y, r, r * SQ, 0, a0, a1);
};
const line = (ctx, a, b) => {
  ctx.moveTo(...a);
  ctx.lineTo(...b);
};
// an arrowhead out at `r` along the angle `a`, pointing in at the middle
function chevron(ctx, x, y, a, r, size, colour) {
  const tip = at(x, y, a, r);
  const back = at(x, y, a, r + size);
  const side = [-Math.sin(a) * size * 0.6, Math.cos(a) * size * 0.6 * SQ];
  ctx.beginPath();
  ctx.moveTo(...tip);
  ctx.lineTo(back[0] + side[0], back[1] + side[1]);
  ctx.lineTo(back[0] - side[0], back[1] - side[1]);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

// the world going dim all round a spot, as it does looking down a scope
export function drawScope(ctx, world, x, y, r, dark) {
  if (dark <= 0.01) return;
  const g = ctx.createRadialGradient(x, y, r * 1.5, x, y, r * 4.6);
  g.addColorStop(0, 'rgba(12, 8, 22, 0)');
  g.addColorStop(1, `rgba(12, 8, 22, ${dark})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, world.w + 2, world.h + 2);
}

// the big one: `q` is how far the bomb has come (0 to 1), `t` the seconds since it was called
export function drawSight(ctx, x, y, R, q, t) {
  const inn = ease(t / 0.55);
  const lock = ease((q - 0.72) / 0.1);
  const wide = 1 + (1 - inn) * 1.7; // (it comes in from large)
  const turn = (1 - clamp01(q / 0.76)) ** 2 * 5; // and turns until it is square on
  const red = lock > 0.5 ? '#ff2016' : '#ee4a39';
  ctx.save();
  const was = ctx.globalAlpha; // (so that it can be faded out from outside)
  ctx.lineCap = 'butt';
  ctx.globalAlpha = was * inn;
  glow(ctx, x, y, R * 2.4 * wide, '255, 40, 24', 0.42 + 0.3 * lock, SQ);

  ctx.fillStyle = `rgba(255, 36, 24, ${0.05 + 0.1 * q + 0.09 * lock})`;
  ctx.beginPath();
  ctx.ellipse(x, y, R * wide, R * wide * SQ, 0, 0, TAU);
  ctx.fill();

  // the countdown: a ring of blocks going out one after another
  const left = Math.ceil(32 * (1 - q));
  inked(ctx, red, 4, () => {
    for (let i = 0; i < left; i++) {
      const a = -Math.PI / 2 + (i / 32) * TAU;
      arc(ctx, x, y, R * 1.3 * wide, a, a + (TAU / 32) * 0.6);
    }
  });
  // three heavy arcs
  inked(ctx, red, 5, () => {
    for (let i = 0; i < 4; i++) {
      const a = turn + (i / 4) * TAU + 0.3;
      arc(ctx, x, y, R * 1.05 * wide, a, a + TAU / 4 - 0.6);
    }
  });
  // the marked ring, turning the other way
  inked(ctx, red, 1.3, () => {
    arc(ctx, x, y, R * 0.84 * wide, 0, TAU);
    for (let i = 0; i < 60; i++) {
      const a = -turn * 1.4 + (i / 60) * TAU;
      line(ctx, at(x, y, a, R * 0.84 * wide), at(x, y, a, R * (i % 5 ? 0.78 : 0.7) * wide));
    }
  });
  inked(ctx, red, 1.6, () => arc(ctx, x, y, R * 0.42 * wide, 0, TAU));
  // the cross hairs: heavy outside, fine within, with range dots along them
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + turn * 0.35;
    inked(ctx, red, 4.6, () => line(ctx, at(x, y, a, R * 1.46 * wide), at(x, y, a, R * 0.92 * wide)));
    inked(ctx, red, 1.5, () => line(ctx, at(x, y, a, R * 0.92 * wide), at(x, y, a, R * 0.16)));
    ctx.fillStyle = INK;
    for (const d of [0.28, 0.56, 0.68]) {
      const [px, py] = at(x, y, a, R * d * wide);
      ctx.beginPath();
      ctx.arc(px, py, 2.1, 0, TAU);
      ctx.fill();
    }
    chevron(ctx, x, y, a, R * (1.78 - 0.26 * q - 0.04 * lock) * wide, R * 0.2, red);
  }
  inked(ctx, red, 2, () => arc(ctx, x, y, R * 0.11, 0, TAU));
  ctx.fillStyle = red;
  ctx.beginPath();
  ctx.arc(x, y, 3.2, 0, TAU);
  ctx.fill();

  // corner brackets closing round the lot
  const bw = R * (1.72 - 0.16 * q - 0.16 * lock) * wide;
  const bh = bw * SQ;
  const arm = R * 0.34;
  inked(ctx, red, 3.6, () => {
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      ctx.moveTo(x + sx * bw, y + sy * (bh - arm * SQ * 1.4));
      ctx.lineTo(x + sx * bw, y + sy * bh);
      ctx.lineTo(x + sx * (bw - arm), y + sy * bh);
    }
  });
  // one ring thrown out as it locks
  const ping = (q - 0.72) / 0.18;
  if (ping > 0 && ping < 1) {
    ctx.globalAlpha = was * (1 - ping);
    inked(ctx, '#ff2016', 4 * (1 - ping) + 1, () => arc(ctx, x, y, R * (1.05 + ping * 1.2), 0, TAU));
  }
  ctx.restore();
}

// the small one, for a meteor
export function drawMark(ctx, x, y, q, size = 1) {
  const inn = ease(q / 0.3);
  const R = 21 * (1.9 - 0.9 * ease(q)) * size;
  const turn = (1 - q) * 3.5;
  const red = q > 0.72 ? '#ff2016' : '#ee4a39';
  ctx.save();
  ctx.lineCap = 'butt';
  ctx.globalAlpha = inn;
  glow(ctx, x, y, R * 2.1, '255, 40, 24', 0.45, SQ);
  ctx.fillStyle = `rgba(255, 36, 24, ${0.08 + 0.16 * q})`;
  ctx.beginPath();
  ctx.ellipse(x, y, R, R * SQ, 0, 0, TAU);
  ctx.fill();
  inked(ctx, red, 2.6, () => {
    for (let i = 0; i < 4; i++) {
      const a = turn + (i / 4) * TAU + 0.35;
      arc(ctx, x, y, R, a, a + TAU / 4 - 0.7);
    }
  });
  inked(ctx, red, 1.3, () => {
    arc(ctx, x, y, R * 0.5, 0, TAU);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU;
      line(ctx, at(x, y, a, R * 1.35), at(x, y, a, R * 0.28));
    }
  });
  for (let i = 0; i < 4; i++) chevron(ctx, x, y, (i / 4) * TAU + turn * 0.3 + Math.PI / 4, R * 1.12, 7, red);
  ctx.fillStyle = red;
  ctx.beginPath();
  ctx.arc(x, y, 2.2, 0, TAU);
  ctx.fill();
  ctx.restore();
}
