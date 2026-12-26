// Elo ratings for games against people found online.

export const START_ELO = 800;
const FLOOR = 100;

export const goodElo = (n) => Number.isInteger(n) && n >= FLOOR && n <= 4000;
const count = (n) => (Number.isInteger(n) && n > 0 ? n : 0);

export const freshRating = () => ({ now: START_ELO, games: 0, peak: START_ELO });

// Whatever was stored, in the shape the game expects.
export function tidyRating(r) {
  if (!goodElo(r?.now)) return freshRating();
  return { now: r.now, games: count(r.games), peak: goodElo(r.peak) && r.peak > r.now ? r.peak : r.now };
}

/* The rating after one game. `score` is 1 for a win, 0.5 for a draw and 0 for a loss. New players move faster,
   so they reach their level sooner. */
export function rate(mine, theirs, score) {
  const expected = 1 / (1 + 10 ** ((theirs - mine.now) / 400));
  const speed = mine.games < 20 ? 40 : 20;
  const now = Math.min(4000, Math.max(FLOOR, Math.round(mine.now + speed * (score - expected))));
  return { now, games: mine.games + 1, peak: Math.max(mine.peak, now) };
}
