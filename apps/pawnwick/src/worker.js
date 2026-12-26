// Runs the bots and the analysis off the main thread so the page stays responsive.

import { Game, uci } from './rules.js?v=36';
import { chooseMove, analyse, explore } from './ai.js?v=36';
import { setLevel } from './bots.js?v=36';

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
  } else if (data.type === 'explore') {
    explore(replay(data.moves, data.fen), data.count, data.time, ({ depth, score, lines }) => {
      postMessage({ id: data.id, depth, score, lines: lines.map((l) => ({ move: uci(l.move), score: l.score, line: l.line.map(uci) })) });
    });
    postMessage({ id: data.id, done: true });
  } else if (data.type === 'review') {
    // The positions of a finished game, one answer at a time. Several workers share them: each takes every `step`th.
    const game = new Game();
    for (let ply = 0; ply <= data.moves.length; ply++) {
      if (ply) game.make(game.findUci(data.moves[ply - 1]));
      if (ply % data.step !== data.offset) continue;
      const { score, move } = analyse(game, data.time);
      postMessage({ id: data.id, ply, score, best: move ? uci(move) : null });
    }
  }
};
