// Talks to Stockfish 19 (GPL-3, see ../stockfish/) in its own language, UCI. It runs in a worker of its own.
// One search at a time: the rest wait their turn. Where Stockfish cannot run, a search answers null.

const FILE = '../stockfish/stockfish-19-lite-single.js';
const MATE = 100000;

let engine = null; // a promise of the running worker, or of null
let heard = () => {};
let turn = Promise.resolve();
let generation = 0; // goes up when everything asked for so far is no longer wanted
let running = null;

function start() {
  return new Promise((resolve) => {
    let worker;
    try {
      worker = new Worker(new URL(FILE, import.meta.url));
    } catch {
      return resolve(null);
    }
    const fail = () => {
      clearTimeout(timer);
      worker.terminate();
      resolve(null);
    };
    const timer = setTimeout(fail, 20000);
    worker.onerror = fail;
    worker.onmessage = ({ data }) => {
      if (data === 'uciok') {
        worker.postMessage('setoption name Hash value 16');
        worker.postMessage('isready');
      } else if (data === 'readyok') {
        clearTimeout(timer);
        worker.onmessage = (event) => heard(String(event.data));
        resolve(worker);
      }
    };
    worker.postMessage('uci');
  });
}

export function stop() {
  generation++;
  running?.postMessage('stop');
}

/* Looks at the position after `moves` from `fen` for `time` ms. `count` asks for that many best lines; `elo`
   holds it back to that strength. `update` hears { depth, lines: [{ move, score, line }] } as it deepens, with
   scores from White's side. Answers { best, depth, lines }, { stopped: true } or null. */
export function search({ fen, moves = [], time, count = 1, elo = 0 }, update) {
  const asked = generation;
  const answer = turn.then(async () => {
    if (asked !== generation) return { stopped: true };
    const worker = await (engine ||= start());
    if (!worker) return null;
    if (asked !== generation) return { stopped: true };
    return new Promise((resolve) => {
      const sign = (fen.split(' ')[1] === 'b') === (moves.length % 2 === 1) ? 1 : -1;
      const lines = [];
      let now = { depth: 0, lines: [] };
      running = worker;
      worker.onerror = () => {
        worker.terminate();
        engine = null;
        running = null;
        resolve(null);
      };
      heard = (text) => {
        if (text.startsWith('bestmove')) {
          running = null;
          const best = text.split(' ')[1];
          return resolve(asked !== generation ? { stopped: true } : best === '(none)' ? null : { best, ...now });
        }
        const read = !/ (lower|upper)bound/.test(text) && text.match(/^info depth (\d+) .*?multipv (\d+) score (cp|mate) (-?\d+) .* pv (.+)$/);
        if (!read) return;
        const [, depth, rank, kind, value, pv] = read;
        const n = Number(value);
        const score = kind === 'cp' ? n : n > 0 ? MATE - (2 * n - 1) : -(MATE + 2 * n);
        const line = pv.split(' ');
        lines[rank - 1] = { depth: Number(depth), move: line[0], score: score * sign, line: line.slice(0, 10) };
        // Report once every line wanted has reached the same depth.
        if (lines.length >= count && lines.slice(0, count).every((l) => l?.depth === Number(depth))) {
          now = { depth: Number(depth), lines: lines.slice(0, count).map(({ move, score, line }) => ({ move, score, line })) };
          update?.(now);
        }
      };
      worker.postMessage(`setoption name MultiPV value ${count}`);
      worker.postMessage(`setoption name UCI_LimitStrength value ${!!elo}`);
      if (elo) worker.postMessage(`setoption name UCI_Elo value ${elo}`);
      worker.postMessage(`position fen ${fen}${moves.length ? ` moves ${moves.join(' ')}` : ''}`);
      worker.postMessage(`go movetime ${Math.round(time)}`);
    });
  });
  turn = answer.catch(() => {});
  return answer;
}
