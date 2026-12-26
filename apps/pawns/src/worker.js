// Runs the bot off the main thread so the page stays responsive while it thinks.

import { Game, uci } from './rules.js?v=1';
import { chooseMove } from './ai.js?v=1';

onmessage = ({ data }) => {
  const game = new Game();
  for (const text of data.moves) game.make(game.findUci(text));
  const move = chooseMove(game, data.bot);
  postMessage({ id: data.id, move: move ? uci(move) : null });
};
