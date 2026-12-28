// Runs the bots and the analysis off the main thread so the page stays responsive.
// Stockfish looks at positions for the analysis board and game review, and plays for the one bot that is Stockfish.
// Every other bot, hints and the score bar use the engine in ai.js, which also stands in wherever Stockfish
// cannot run.

import { Game, START, uci } from './rules.js?v=102';
import { chooseMove, analyse, explore } from './ai.js?v=102';
import { BOTS, setLevel } from './bots.js?v=102';
import { search, stop } from './stockfish.js?v=102';
import { duckMove } from './duck.js?v=102';
import { wildMove } from './wild.js?v=102';

function replay(moves, fen, ice, variant) {
  const game = new Game(fen, ice, variant);
  for (const text of moves) game.make(game.findUci(text));
  return game;
}

// Positions that need no search: there is nothing to move, or it is a draw already.
const settled = (game) => !game.legal().length || game.insufficient() || game.half >= 100 || game.repeats() >= 3;

// For game review: how good a position is (White's side), the best move, and the line expected from there.
async function assess(game, fen, moves, time) {
  if (!settled(game)) {
    const found = await search({ fen, moves, time });
    if (found?.lines?.length) return { score: found.lines[0].score, best: found.best, line: found.lines[0].line };
  }
  const { score, move, line = [] } = analyse(game, time);
  return { score, best: move ? uci(move) : null, line: line.map(uci) };
}

onmessage = async ({ data }) => {
  const { id } = data;
  if (data.type === 'stop') {
    stop();
  } else if (data.type === 'move') {
    if (data.level) setLevel(data.level);
    const game = replay(data.moves, data.fen, data.ice, data.variant);
    const bot = BOTS[data.bot];
    if (data.variant) {
      const think = data.variant === 'duck' ? duckMove : wildMove;
      const played = think(game, bot.reveal ? bot.reveal.elo : bot.elo, data.budget);
      return postMessage({ id, move: played ? uci(played) : null });
    }
    if (bot.reveal && game.legal().length) {
      const time = Math.min(bot.time, data.budget || bot.time);
      const found = await search({ fen: START, moves: data.moves, time, elo: bot.reveal.elo });
      if (found?.best) return postMessage({ id, move: found.best });
    }
    const move = chooseMove(game, data.bot, data.budget);
    postMessage({ id, move: move ? uci(move) : null });
  } else if (data.type === 'analyse') {
    const { score, move, line = [] } = analyse(replay(data.moves, data.fen, data.ice), data.time);
    postMessage({ id, score, best: move ? uci(move) : null, line: line.map(uci) });
  } else if (data.type === 'explore') {
    const game = replay(data.moves, data.fen);
    let found = null;
    if (!game.status()) {
      let sent = 0;
      let last = null;
      const send = ({ depth, lines }) => postMessage({ id, depth, score: lines[0].score, lines });
      // The first depths arrive in a flood, so only one answer in a while is passed on, and always the last.
      found = await search({ fen: data.fen || START, moves: data.moves, count: Math.min(data.count, game.legal().length), time: data.time }, (now) => {
        last = now;
        if (performance.now() - sent < 120) return;
        sent = performance.now();
        send(now);
      });
      if (found?.stopped) return;
      if (found && last) send(last);
    }
    if (!found) {
      explore(game, data.count, data.time, ({ depth, score, lines }) => {
        postMessage({ id, depth, score, fallback: true, lines: lines.map((l) => ({ move: uci(l.move), score: l.score, line: l.line.map(uci) })) });
      });
    }
    postMessage({ id, done: true });
  } else if (data.type === 'review') {
    // The positions of a finished game, one answer at a time. Several workers share them: each takes every `step`th.
    const game = new Game();
    for (let ply = 0; ply <= data.moves.length; ply++) {
      if (ply) game.make(game.findUci(data.moves[ply - 1]));
      if (ply % data.step !== data.offset) continue;
      const { score, best, line } = await assess(game, START, data.moves.slice(0, ply), data.time);
      postMessage({ id, ply, score, best, line });
    }
  }
};
