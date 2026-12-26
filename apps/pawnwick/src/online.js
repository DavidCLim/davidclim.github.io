// Online play with a friend. PeerJS's free public broker introduces the two browsers using a 6-digit code;
// after that the moves go straight from one to the other. PeerJS is only fetched when somebody plays online.
// This file only carries messages. What they mean is decided in main.js.

const PEER_SRC = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
const PEER_SRI = 'sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR';
export const OPTIONS = {
  debug: 0,
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' },
    ],
    sdpSemantics: 'unified-plan',
  },
};

const BEAT = 3000; // how often each side says it is still there
const SILENCE = 15000; // this long without a word means the line is gone
const DIAL_WAIT = 12000;

const idFor = (code) => `pawnschess-${code}`;

export const newCode = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
export const newToken = () => Array.from(crypto.getRandomValues(new Uint32Array(3)), (n) => n.toString(36)).join('');

let library = null;

export function loadPeer() {
  if (window.Peer) return Promise.resolve();
  library ||= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = PEER_SRC;
    script.integrity = PEER_SRI;
    script.crossOrigin = 'anonymous';
    script.onload = resolve;
    script.onerror = () => {
      library = null;
      script.remove();
      reject(new Error('load'));
    };
    document.head.append(script);
  });
  return library;
}

/* Open one end of a game.
   role: 'host' | 'guest'. token: proves a returning guest is the same person.
   friend: (host) the token of the guest already in this game, if any.
   onStatus: 'connecting' | 'waiting' | 'connected' | 'lost' | 'notfound' | 'full' | 'blocked' | 'offline'
   onGuest(token): (host) somebody has taken the other seat. onMessage(message): anything the other side sent. */
export function openLink({ role, code, token, friend = null, onStatus, onGuest, onMessage }) {
  let peer = null;
  let line = null; // the open connection to the other player
  let dialling = null;
  let closed = false;
  let everConnected = false;
  let heard = 0;
  let dialTimer = 0;
  let retryTimer = 0;

  const status = (value) => {
    if (!closed) onStatus(value);
  };

  const later = (job, ms) => {
    clearTimeout(retryTimer);
    retryTimer = setTimeout(() => {
      if (!closed) job();
    }, ms);
  };

  function lose(connection) {
    if (connection !== line) return;
    line = null;
    connection.close();
    status('lost');
    if (role === 'guest') later(dial, 2000);
  }

  function receive(connection, message) {
    if (closed || connection !== line || !message || typeof message.t !== 'string') return;
    heard = Date.now();
    if (message.t === 'ping') return;
    if (message.t === 'full') {
      status('full');
      close();
      return;
    }
    if (message.t === 'bye') {
      friend = null;
      line = null;
      connection.close();
    }
    onMessage(message);
  }

  // The host: somebody is knocking.
  function welcome(connection) {
    connection.on('data', (message) => {
      if (connection === line) return receive(connection, message);
      if (closed || !message || message.t !== 'hello' || typeof message.token !== 'string') return;
      if (friend && message.token !== friend) {
        connection.send({ t: 'full' });
        setTimeout(() => connection.close(), 500);
        return;
      }
      const old = line;
      line = connection;
      old?.close();
      friend = message.token;
      heard = Date.now();
      everConnected = true;
      onGuest(friend);
      status('connected');
    });
    connection.on('close', () => lose(connection));
    connection.on('error', () => lose(connection));
  }

  // The guest: knock on the host's door.
  function dial() {
    if (closed || line || !peer || peer.destroyed) return;
    dialling?.close();
    const connection = peer.connect(idFor(code), { reliable: true });
    dialling = connection;
    status(everConnected ? 'lost' : 'connecting');
    clearTimeout(dialTimer);
    dialTimer = setTimeout(() => {
      if (closed || line || dialling !== connection) return;
      connection.close();
      status(everConnected ? 'lost' : 'blocked');
      later(dial, 3000);
    }, DIAL_WAIT);
    connection.on('open', () => {
      if (closed || dialling !== connection) return;
      clearTimeout(dialTimer);
      line = connection;
      heard = Date.now();
      everConnected = true;
      connection.send({ t: 'hello', token });
      status('connected');
    });
    connection.on('data', (message) => receive(connection, message));
    connection.on('close', () => lose(connection));
    connection.on('error', () => lose(connection));
  }

  function start() {
    if (closed) return;
    peer?.destroy();
    peer = role === 'host' ? new window.Peer(idFor(code), OPTIONS) : new window.Peer(OPTIONS);
    const mine = peer;
    mine.on('open', () => {
      if (mine !== peer) return;
      if (role === 'guest') dial();
      else status(line ? 'connected' : 'waiting');
    });
    if (role === 'host') mine.on('connection', welcome);
    mine.on('error', (error) => {
      if (closed || mine !== peer) return;
      if (error.type === 'peer-unavailable') {
        clearTimeout(dialTimer);
        status(everConnected ? 'lost' : 'notfound');
        later(dial, 4000);
      } else if (error.type === 'unavailable-id') {
        // Usually our own old page, not yet forgotten by the broker after a refresh.
        status('connecting');
        later(start, 3000);
      } else if (!line) {
        status('offline');
        later(start, 4000);
      }
    });
    mine.on('disconnected', () => {
      // Lost the broker, not necessarily the other player.
      setTimeout(() => {
        if (!closed && mine === peer && !mine.destroyed && mine.disconnected) mine.reconnect();
      }, 2000);
    });
  }

  const heartbeat = setInterval(() => {
    if (!line) return;
    if (Date.now() - heard > SILENCE) lose(line);
    else if (line.open) line.send({ t: 'ping' });
  }, BEAT);

  function close(goodbye = false) {
    if (closed) return;
    closed = true;
    clearInterval(heartbeat);
    clearTimeout(dialTimer);
    clearTimeout(retryTimer);
    if (goodbye && line?.open) line.send({ t: 'bye' });
    const old = peer;
    // A moment for the goodbye to leave before the line is cut.
    setTimeout(() => old?.destroy(), 400);
  }

  status('connecting');
  loadPeer().then(start, () => status('offline'));

  return {
    send(message) {
      if (line?.open) line.send(message);
    },
    close,
  };
}
