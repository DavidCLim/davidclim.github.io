// Runs the bots and the analysis off the main thread so the page stays responsive.

import { Game, uci } from './rules.js?v=35';
import { chooseMove, analyse } from './ai.js?v=35';
import { setLevel } from './bots.js?v=35';

function replay(moves, fen) {
  const game = new Game(fen);
  for (const text of moves) game.make(game.findUci(text));
  return game;
}

onmessage = ({ data }) => {
  if (data.type === 'move') {
    if (data.level) setLevel(data.level);
    const move = chooseMove(replay(data.moves), data.bot, data.budget);
    postMessage({ id: data.id, move: move ? uci(move) : null });
  } else if (data.type === 'analyse') {
    const { score, move, line = [] } = analyse(replay(data.moves, data.fen), data.time);
    postMessage({ id: data.id, score, best: move ? uci(move) : null, line: line.map(uci) });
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
