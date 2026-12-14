// Sums and shapes the admin's effects share.
export const TAU = Math.PI * 2;
export const INK = '#17141a';
export const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const ease = (v) => 1 - (1 - clamp01(v)) ** 3;
export const frac = (v) => v - Math.floor(v);
export const hash = (n) => {
  const s = Math.sin(n * 91.3 + 7.7) * 43758.5453;
  return s - Math.floor(s);
};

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
