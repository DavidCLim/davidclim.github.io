// Game Review: turns the engine's opinion of every position into a verdict on every move.

export const KINDS = {
  book: { label: 'Book', sign: '○', color: '#8b79ba' },
  best: { label: 'Best', sign: '◆', color: '#23927f' },
  excellent: { label: 'Excellent', sign: '▲', color: '#3b87bd' },
  good: { label: 'Good', sign: '●', color: '#6b7596' },
  inaccuracy: { label: 'Inaccuracy', sign: '?!', color: '#b8901c' },
  mistake: { label: 'Mistake', sign: '?', color: '#cf6a2a' },
  blunder: { label: 'Blunder', sign: '??', color: '#b93a5a' },
};

// The chance White wins, from a score in hundredths of a pawn.
export const winChance = (score) => 1 / (1 + 10 ** (-score / 400));

// The verdict on a move that was not the best one, from the winning chance it gave away.
export const gradeOf = (loss) => (loss < 0.02 ? 'excellent' : loss < 0.06 ? 'good' : loss < 0.11 ? 'inaccuracy' : loss < 0.2 ? 'mistake' : 'blunder');

/* evals[i]: { score (White's side), best } for the position after i moves. moves: the moves played.
   booked: how many opening moves are theory. */
export function judge(evals, moves, booked) {
  const verdicts = [];
  const totals = [[], []];
  moves.forEach((move, i) => {
    const color = i % 2;
    const sign = color ? -1 : 1;
    const before = winChance(evals[i].score * sign);
    const after = winChance(evals[i + 1].score * sign);
    const loss = Math.max(0, before - after);
    let kind;
    if (i < booked) kind = 'book';
    else if (move === evals[i].best) kind = 'best';
    else kind = gradeOf(loss);
    verdicts.push({ kind, best: evals[i].best });
    const accuracy = kind === 'book' || kind === 'best' ? 100 : 103.17 * Math.exp(-4.354 * loss) - 3.17;
    totals[color].push(Math.min(100, Math.max(0, accuracy)));
  });
  const average = (list) => (list.length ? Math.round((list.reduce((a, b) => a + b, 0) / list.length) * 10) / 10 : 100);
  return { verdicts, accuracy: [average(totals[0]), average(totals[1])] };
}
