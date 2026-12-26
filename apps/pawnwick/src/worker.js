// Runs the bots and the analysis off the main thread so the page stays responsive.

import { Game, uci } from './rules.js?v=11';
import { chooseMove, analyse } from './ai.js?v=11';

function replay(moves) {
  const game = new Game();
  for (const text of moves) game.make(game.findUci(text));
  return game;
}

onmessage = ({ data }) => {
  if (data.type === 'move') {
    const move = chooseMove(replay(data.moves), data.bot, data.budget);
    postMessage({ id: data.id, move: move ? uci(move) : null });
  } else if (data.type === 'analyse') {
    const { score, move } = analyse(replay(data.moves), data.time);
    postMessage({ id: data.id, score, best: move ? uci(move) : null });
  } else if (data.type === 'review') {
    // Every position of a finished game, one answer at a time.
    const game = new Game();
    for (let ply = 0; ply <= data.moves.length; ply++) {
      if (ply) game.make(game.findUci(data.moves[ply - 1]));
      const { score, move } = analyse(game, data.time);
      postMessage({ id: data.id, ply, score, best: move ? uci(move) : null });
    }
  }
};
