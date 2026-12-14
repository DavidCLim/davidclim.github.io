// The shapes the admin's effects are drawn with, in the game's own manner: flat colour inside a thin dark outline.
export const TAU = Math.PI * 2;
export const INK = '#17141a';
export const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const ease = (v) => 1 - (1 - clamp01(v)) ** 3;
export const frac = (v) => v - Math.floor(v);
export const hash = (n) => {
  const s = Math.sin(n * 91.3 + 7.7) * 43758.5453;
  return s - Math.floor(s);
};

export function paint(ctx, fill, line = 1.8, ink = INK) {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (line) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = line;
    ctx.stroke();
  }
}

// a cloud of round lumps [x, y, r]: all inked first and then filled, so that only the outline of the whole of it shows
export function lumps(ctx, list, fill, light, line = 1.8) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = line * 2;
  for (const [x, y, r] of list) {
    if (r <= 0.3) continue;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.stroke();
  }
  for (const [colour, shrink, lift] of [[fill, 1, 0], [light, 0.62, 0.2]]) {
    if (!colour) continue;
    ctx.fillStyle = colour;
    for (const [x, y, r] of list) {
      if (r <= 0.3) continue;
      ctx.beginPath();
      ctx.arc(x - r * lift, y - r * lift, r * shrink, 0, TAU);
      ctx.fill();
    }
  }
}

// a star of `n` points between `out` and `inn`; uneven if given a seed, and `flat` squashes it
export function star(ctx, x, y, n, out, inn, turn = 0, seed = 0, flat = 1) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = turn + (i / (n * 2)) * TAU;
    const r = i % 2 ? inn : out * (seed ? 0.72 + 0.56 * hash(seed + i) : 1);
    ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r * flat);
  }
  ctx.closePath();
}

// a lumpy rock of nine corners, turned `turn`
export function rock(ctx, x, y, r, turn, seed) {
  ctx.beginPath();
  for (let i = 0; i < 9; i++) {
    const a = turn + (i / 9) * TAU;
    const rr = r * (0.78 + 0.34 * hash(seed + i * 3));
    ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}
