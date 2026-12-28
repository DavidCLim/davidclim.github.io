// How a bot's rating turns into the way it plays a variant. Stockfish and the ordinary bots' engine do not know these
// rules, so every bot plays them with the variant computers (duck.js, wild.js), tuned here. These ratings are the
// bots' chess ratings: their strength at a variant has not been measured.

/* noise: how far off its judging can be, in hundredths of a pawn. careless: how often it just plays something.
   reply / depth: how far it looks. ducks: how many places it tries the duck. time: the most it thinks, in ms. */
const ROWS = [
  { elo: 200, depth: 1, reply: 0, ducks: 2, noise: 260, careless: 0.35, time: 500 },
  { elo: 600, depth: 1, reply: 0, ducks: 2, noise: 170, careless: 0.2, time: 600 },
  { elo: 1000, depth: 2, reply: 1, ducks: 4, noise: 80, careless: 0.05, time: 1000 },
  { elo: 1400, depth: 3, reply: 1, ducks: 5, noise: 35, careless: 0, time: 1300 },
  { elo: 1900, depth: 4, reply: 2, ducks: 7, noise: 12, careless: 0, time: 2500 },
  { elo: 2500, depth: 6, reply: 2, ducks: 9, noise: 2, careless: 0, time: 4000 },
];

export function playing(elo) {
  const at = ROWS.findIndex((row) => row.elo > elo);
  if (at === 0) return ROWS[0];
  if (at < 0) return ROWS[ROWS.length - 1];
  const low = ROWS[at - 1], high = ROWS[at];
  const share = (elo - low.elo) / (high.elo - low.elo);
  const mix = (key) => low[key] + (high[key] - low[key]) * share;
  // How far it looks goes up in steps; the rest slides.
  return { ...low, noise: mix('noise'), careless: mix('careless'), time: mix('time') };
}
