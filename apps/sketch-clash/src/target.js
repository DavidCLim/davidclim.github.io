// The sight that marks where the nuke is coming down: a gun sight in glowing red that flies in, turns into place and locks
// on. It lies flat on the floor, and nothing in it flickers: it only turns, closes and reddens.
const TAU = Math.PI * 2;
const SQ = 0.58; // how flat a circle lies on the ground
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => 1 - (1 - clamp01(v)) ** 3;

// the world going dim all round a spot, as it does looking down a scope
export function drawScope(ctx, world, x, y, r, dark) {
  if (dark <= 0.01) return;
  const g = ctx.createRadialGradient(x, y, r * 1.5, x, y, r * 4.6);
  g.addColorStop(0, 'rgba(12, 8, 22, 0)');
  g.addColorStop(1, `rgba(12, 8, 22, ${dark})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, world.w + 2, world.h + 2);
}

// the big one: a gun sight in glowing red. `q` is how far the bomb has come (0 to 1), `t` the seconds since it was called
export function drawSight(ctx, x, y, R, q, t) {
  const inn = ease(t / 0.55);
  const lock = ease((q - 0.72) / 0.1);
  const turn = (1 - clamp01(q / 0.76)) ** 2 * 3.4; // the outer pieces turn until they are square on
  const U = R * 1.12 * (1 + (1 - inn) * 1.4); // (it comes in from large)
  ctx.save();
  ctx.globalAlpha *= inn;
  ctx.translate(x, y);
  ctx.scale(1, SQ); // (it lies flat on the floor)
  ctx.lineCap = 'butt';
  // dark red behind it, so that it burns
  const back = ctx.createRadialGradient(0, 0, 0, 0, 0, U * 2.3);
  back.addColorStop(0, `rgba(96, 0, 4, ${0.66 + 0.14 * lock})`);
  back.addColorStop(0.62, 'rgba(48, 0, 4, 0.62)');
  back.addColorStop(1, 'rgba(20, 0, 2, 0)');
  ctx.fillStyle = back;
  ctx.beginPath();
  ctx.arc(0, 0, U * 2.3, 0, TAU);
  ctx.fill();
  // neon: a wide faint stroke, a nearer one, and the bright line
  const neon = (width, path) => {
    ctx.beginPath();
    path();
    for (const [w, colour] of [[width * 4.2, 'rgba(255, 0, 0, 0.16)'], [width * 2.1, 'rgba(255, 24, 20, 0.45)'], [width, lock > 0.5 ? '#ff6a55' : '#ff3428']]) {
      ctx.lineWidth = w;
      ctx.strokeStyle = colour;
      ctx.stroke();
    }
  };
  const ring = (r, a0 = 0, a1 = TAU) => {
    ctx.moveTo(Math.cos(a0) * r, Math.sin(a0) * r);
    ctx.arc(0, 0, r, a0, a1);
  };
  const to = (a, r0, r1) => {
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
  };
  // the rim
  neon(1.6, () => ring(U * 1.55));
  // two curved bars down each side of it, and fine ones within
  neon(U * 0.075, () => {
    for (let i = 0; i < 4; i++) {
      const a = turn + (i / 4) * TAU + TAU / 8;
      ring(U * 1.3, a - 0.5, a + 0.5);
    }
  });
  neon(1.3, () => {
    for (let i = 0; i < 4; i++) {
      const a = -turn + (i / 4) * TAU + TAU / 8;
      ring(U * 1.15, a - 0.34, a + 0.34);
    }
  });
  // the main circle, pinned at the four quarters
  neon(2.2, () => ring(U));
  neon(U * 0.085, () => {
    for (let i = 0; i < 4; i++) to((i / 4) * TAU, U * 0.9, U * 1.24);
  });
  // the cross hairs and their marks
  neon(1.4, () => {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU;
      to(a, U * 0.19, U * 0.9);
      const c = Math.cos(a);
      const s = Math.sin(a);
      for (const [d, half] of [[0.36, 0.05], [0.52, 0.085], [0.68, 0.05], [0.82, 0.085]]) {
        ctx.moveTo(c * U * d - s * U * half, s * U * d + c * U * half);
        ctx.lineTo(c * U * d + s * U * half, s * U * d - c * U * half);
      }
    }
  });
  neon(1.8, () => ring(U * 0.19));
  ctx.fillStyle = '#ff6a55';
  ctx.beginPath();
  ctx.arc(0, 0, U * 0.045, 0, TAU);
  ctx.fill();
  // one ring thrown out as it locks
  const ping = (q - 0.72) / 0.18;
  if (ping > 0 && ping < 1) {
    ctx.globalAlpha *= 1 - ping;
    neon(3 * (1 - ping) + 1, () => ring(U * (1.55 + ping * 1.1)));
  }
  ctx.restore();
}
