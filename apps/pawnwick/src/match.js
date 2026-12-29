// Finding somebody to play. There is no server of our own for this: a player who is waiting takes a
// well-known PeerJS name for their timer, and the next player to look for that timer finds them there.
// The two only swap a few facts and a private game code, then play through online.js like friends do.

import { loadPeer, newToken, OPTIONS } from './online.js?v=111';
import { goodElo, START_ELO } from './rating.js?v=111';

const SLOTS = 3; // more than one, so a waiting player who has silently gone does not block everyone
const ANSWER_WAIT = 6000;
// Copies run on your own computer for testing wait in their own room, away from real players.
const ROOM = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) ? 'pawnwicktest' : 'pawnwick';
const lobby = (tc, slot) => `${ROOM}-lobby1-${tc.replace('|', 'x')}-${slot}`;

const person = (message) => ({
  name: typeof message.name === 'string' ? message.name.slice(0, 32) : '',
  elo: goodElo(message.elo) ? message.elo : START_ELO,
  rated: message.rated === true,
});
const goodCode = (code) => typeof code === 'string' && /^r[a-z0-9]{6,40}$/.test(code);

/* me(): { name, elo, rated }. onFound({ role, code, side, them, rated }): side is the colour you play, and the
   game is rated only if both players want it to be. onProblem(): the online service cannot be reached. */
export function findMatch({ tc, me, onFound, onProblem }) {
  let done = false;
  let caller = null; // used for knocking on waiting players
  let post = null; // our own waiting place, once we have one
  let answer = null; // settles the knock in progress
  let talking = null; // a caller we have made an offer to
  let timer = 0;
  let patience = 0;

  function stop() {
    done = true;
    clearTimeout(timer);
    clearTimeout(patience);
    answer?.(null);
    const gone = [caller, post];
    // A moment for the last message to leave before the lines are cut.
    setTimeout(() => gone.forEach((peer) => peer?.destroy()), 1500);
  }

  function found(result) {
    if (done) return;
    stop();
    onFound(result);
  }

  // Is anybody waiting at this place? Gives their offer, or null.
  function ask(slot) {
    return new Promise((resolve) => {
      if (done || !caller || caller.destroyed) return resolve(null);
      const mine = me();
      const line = caller.connect(lobby(tc, slot), { reliable: true });
      const wait = setTimeout(() => finish(null), ANSWER_WAIT);
      function finish(offer) {
        if (answer !== finish) return;
        answer = null;
        clearTimeout(wait);
        if (!offer) line.close();
        resolve(offer);
      }
      answer = finish;
      line.on('open', () => line.send({ t: 'seek', name: mine.name, elo: mine.elo, rated: mine.rated }));
      line.on('data', (message) => {
        if (message?.t !== 'match' || !goodCode(message.code) || answer !== finish) return finish(null);
        line.send({ t: 'ok' });
        const them = person(message);
        return finish({ role: 'guest', code: message.code, side: message.side === 'w' ? 'b' : 'w', them, rated: them.rated && mine.rated });
      });
      line.on('close', () => finish(null));
      line.on('error', () => finish(null));
      return undefined;
    });
  }

  // Somebody has come to our waiting place.
  function welcome(line) {
    let offer = null;
    line.on('data', (message) => {
      if (done) return;
      if (message?.t === 'seek' && !offer) {
        if (talking || answer) return void line.send({ t: 'busy' });
        talking = line;
        const mine = me();
        const them = person(message);
        offer = { role: 'host', code: `r${newToken()}`, side: Math.random() < 0.5 ? 'w' : 'b', them, rated: them.rated && mine.rated };
        line.send({ t: 'match', code: offer.code, side: offer.side, name: mine.name, elo: mine.elo, rated: mine.rated });
        patience = setTimeout(() => { if (talking === line) talking = null; }, 5000);
      } else if (message?.t === 'ok' && offer && talking === line) {
        found(offer);
      }
    });
    line.on('close', () => { if (talking === line) talking = null; });
  }

  // Take a waiting place. False if somebody else has it.
  function claim(slot) {
    return new Promise((resolve) => {
      if (done) return resolve(false);
      const peer = new window.Peer(lobby(tc, slot), OPTIONS);
      let mine = false;
      peer.on('open', () => {
        if (done) return peer.destroy();
        mine = true;
        post = peer;
        peer.on('connection', welcome);
        return resolve(true);
      });
      peer.on('error', () => {
        if (mine) return;
        peer.destroy();
        resolve(false);
      });
      peer.on('disconnected', () => {
        setTimeout(() => {
          if (!done && post === peer && !peer.destroyed && peer.disconnected) peer.reconnect();
        }, 2000);
      });
      return undefined;
    });
  }

  // While waiting further back in the line, keep looking for someone waiting ahead of us.
  function lookAhead(slot) {
    if (!slot) return;
    timer = setTimeout(async () => {
      for (let i = 0; i < slot && !done && !talking; i++) {
        const offer = await ask(i);
        if (offer) return found(offer);
      }
      if (!done) lookAhead(slot);
      return undefined;
    }, 4000 + Math.random() * 3000);
  }

  async function search() {
    for (let i = 0; i < SLOTS && !done; i++) {
      const offer = await ask(i);
      if (offer) return found(offer);
    }
    for (let i = 0; i < SLOTS && !done; i++) {
      if (await claim(i)) return lookAhead(i);
      // Somebody took that place while we were looking: it is them we want.
      const offer = await ask(i);
      if (offer) return found(offer);
    }
    if (!done) timer = setTimeout(search, 3000);
    return undefined;
  }

  function fail() {
    if (done) return;
    stop();
    onProblem();
  }

  loadPeer().then(() => {
    if (done) return;
    caller = new window.Peer(OPTIONS);
    let started = false;
    caller.on('open', () => {
      if (started) return;
      started = true;
      search();
    });
    caller.on('error', (error) => {
      if (error.type === 'peer-unavailable') answer?.(null);
      else if (!post) fail();
    });
  }, fail);

  return { cancel: stop };
}
