// Multiplayer. Up to four people share one battlefield over the internet, put in touch with a 6-digit code.
//   the host     runs the whole battle on their own computer and sends everyone a live picture of it (and its sound)
//   the joiners  watch that picture and paint units and terrain onto it: what they draw goes to the host, who puts it
//                on the field. Each player has an outline colour (the host yellow, then green, orange, violet), shown on their
//                units only while that player has a finger or the mouse button down (drawn in main.js)
// People find each other through PeerJS's free public broker; after that the game goes straight between browsers.
// PeerJS is only fetched when somebody opens the Multiplayer window.
import { PHEONIX_ON, SPECIES, TABS } from './config.js?v=780';
import { makeHistory } from './history.js?v=780';

const PEER_SRC = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
const PEER_SRI = 'sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR';
const SLOTS = [2, 3, 4]; // a joiner's place in the group: Player 2, 3 or 4 (the host is Player 1)
// every player's colour: the outline on their units and their dot in the lobby
export const MP_COLOURS = { host: '#ffd21f', j2: '#27c24c', j3: '#ff8a1f', j4: '#8a3ffc' };
const COMPOSE_EVERY = 31; // ms between pictures of the field for the stream
const STATE_EVERY = 200; // ms between the host's reports of the score board
const MAX_VIDEO_W = 1920;

const STROKES = new Set(['wall', 'water', 'ice']);
const PROPS = new Set(['mine', 'barrel', 'tree', 'tower']);
const PLACEABLE = new Set([...TABS.flatMap((t) => t.items), 'kingdracula', 'snoozalot', 'saltbeard', 'moneyman', 'limpy', 'fortune', 'pheonix'].filter((id) => SPECIES[id] && !STROKES.has(id) && !PROPS.has(id) && (id !== 'pheonix' || PHEONIX_ON)));

// what main.js reads: who we are, and what the host has told us
export const mp = {
  role: null, // null (on our own) | 'host' | 'joiner'
  side: null, // in a Red vs Blue group: 'red' for the host, 'blue' for joiners
  code: '',
  fieldW: 0, // the group's field in world units, when it is smaller than a window (0: the window is the field)
  fieldH: 0,
  uniques: new Set(), // one-of-a-kind units already out on the host's field
  players: 0, // how many are in the group, as the host last said
  max: 4, // the most people the group takes (a Sandbox group can be made for 2, 3 or 4)
  slot: 0, // a joiner's own place (2, 3 or 4)
  slots: [], // the places the joiners hold, as the host last said
};

const newCode = () => {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return String(a[0] % 1000000).padStart(6, '0');
};
const idFor = (code) => `sketchclash-${code}`;
const pretty = (code) => `${code.slice(0, 3)} ${code.slice(3)}`;
const round1 = (n) => Math.round(n * 10) / 10;
const num = (n) => typeof n === 'number' && Number.isFinite(n);

let api = null;
let peer = null;
let conn = null; // (a joiner's line to the host)
let video = null;
const guests = new Map(); // (the host's joiners) id -> { conn, call, side, strokes, slot, owner, down }
let queue = []; // (a joiner's drawing, waiting to go to the host)
let strokeSeq = 0;
const feeds = new Map(); // (the host's pictures of the field) window size -> { w, h, canvas, stream, flip }
let lastState = 0;
let lastCompose = 0;
let panel;
let card;
let view = 'menu';
let status = '';
let pill;
let toastEl;
let peerLoad = null;
let watchTimer = 0;

// How two browsers find a path to each other. Only STUN here: PeerJS's own free relay servers (turn:*.turn.peerjs.com) no longer
// exist (their names do not resolve), so two computers whose networks block direct connections (phone data, school, work, some
// home routers) could talk through the broker but never get the picture. A TURN relay with a working login would go in this list
// as { urls: 'turn:host:3478', username, credential }.
const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];
const PEER_OPTIONS = { debug: 0, config: { iceServers: ICE_SERVERS, sdpSemantics: 'unified-plan' } };

// ---------------------------------------------------------------- PeerJS
function loadPeer() {
  if (window.Peer) return Promise.resolve();
  if (!peerLoad) {
    peerLoad = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = PEER_SRC;
      s.integrity = PEER_SRI;
      s.crossOrigin = 'anonymous';
      s.onload = () => resolve();
      s.onerror = () => {
        peerLoad = null;
        reject(new Error('load'));
      };
      document.head.append(s);
    });
  }
  return peerLoad;
}

function toast(text, ms = 3500) {
  toastEl.textContent = text;
  toastEl.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => {
    toastEl.hidden = true;
  }, ms);
}

// ---------------------------------------------------------------- the host
// Every joiner is sent a picture of the field cut to their own window, so it fits their screen exactly. Joiners whose windows
// are the same size share one picture (a "feed"), so the host only makes as many as there are different sizes.
function makeFeed(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const stream = canvas.captureStream(30);
  // thin outlines and small units need a sharp picture: under strain it drops frames, not detail
  for (const t of stream.getVideoTracks()) t.contentHint = 'detail';
  const sound = api.sfx.tap();
  if (sound) for (const t of sound.getAudioTracks()) stream.addTrack(t);
  return { w, h, canvas, stream, flip: false };
}

function feedFor(win) {
  const key = `${win.w}x${win.h}`;
  let f = feeds.get(key);
  if (!f) {
    f = makeFeed(win.w, win.h);
    feeds.set(key, f);
  }
  return f;
}

// drops the pictures nobody is being sent any more
function pruneFeeds() {
  const used = new Set([...guests.values()].map((g) => g.feed));
  for (const [key, f] of feeds) {
    if (used.has(f)) continue;
    for (const t of f.stream.getVideoTracks()) t.stop();
    feeds.delete(key);
  }
}

// the field as one picture: the water, the ground and the units, drawn together, cut to the window the picture is for
function compose(f) {
  const { floor, water, ground, stage } = api.canvases;
  const { W } = api.field();
  const perCss = stage.width / Math.max(1, W * api.zoom); // field-picture pixels for one screen pixel
  const sw = f.w * perCss;
  const sh = f.h * perCss;
  // (the middle of the field, as big as that window)
  const sx = (stage.width - sw) / 2;
  const sy = (stage.height - sh) / 2;
  const k = Math.min(1, MAX_VIDEO_W / sw);
  const w = Math.max(2, Math.round(sw * k)) & ~1;
  const h = Math.max(2, Math.round(sh * k)) & ~1;
  if (f.canvas.width !== w || f.canvas.height !== h) {
    f.canvas.width = w;
    f.canvas.height = h;
  }
  const g = f.canvas.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, w, h);
  if (!floor.hidden) g.drawImage(floor, sx, sy, sw, sh, 0, 0, w, h);
  g.drawImage(water, sx, sy, sw, sh, 0, 0, w, h);
  g.drawImage(ground, sx, sy, sw, sh, 0, 0, w, h);
  g.drawImage(stage, sx, sy, sw, sh, 0, 0, w, h);
  // (a picture that has not changed is not sent at all, so a still field would show a joiner nothing: one corner pixel
  // flips between two whites to keep the frames coming)
  f.flip = !f.flip;
  g.fillStyle = f.flip ? '#fdfdfd' : '#ffffff';
  g.fillRect(0, 0, 1, 1);
}

// gives a joiner the picture for their window: the first time by calling them, after that by swapping what the call carries
function sendPicture(g, peerId) {
  const f = feedFor(g.win || { w: window.innerWidth, h: window.innerHeight });
  if (g.feed === f) return;
  g.feed = f;
  if (!g.call) {
    g.call = peer.call(peerId, f.stream);
    watchLink(g.call, () => toast(`Player ${g.slot} connected but their network is blocking the picture`, 9000));
    // enough room for a clear picture, but not so much that a slow line backs it up and makes everyone wait
    setTimeout(() => {
      try {
        for (const s of g.call.peerConnection.getSenders()) {
          const p = s.getParameters();
          if (!p.encodings || !p.encodings.length) p.encodings = [{}];
          p.encodings[0].maxBitrate = 8e6;
          p.degradationPreference = 'maintain-resolution';
          p.encodings[0].maxFramerate = 30;
          s.setParameters(p).catch(() => {});
        }
      } catch {
        // the browser keeps its own settings
      }
    }, 800);
  } else {
    try {
      const track = f.stream.getVideoTracks()[0];
      const sender = g.call.peerConnection.getSenders().find((x) => x.track && x.track.kind === 'video');
      if (sender && track) sender.replaceTrack(track).catch(() => {});
    } catch {
      // the old picture keeps going
    }
  }
  pruneFeeds();
}

// tells when a call's line cannot be made (a network that blocks direct connections and has no relay to fall back on)
function watchLink(call, failed) {
  let tries = 0;
  const t = setInterval(() => {
    const pc = call.peerConnection;
    tries++;
    if (!pc || tries > 60) return clearInterval(t);
    const st = pc.iceConnectionState;
    if (st === 'failed') {
      clearInterval(t);
      failed();
    } else if (st === 'connected' || st === 'completed') clearInterval(t);
  }, 500);
}

// ---- a joiner can ask for another map; the host has to say yes
let ask = null; // { g, id }: the request on the host's screen
let askEl = null;

function hideAsk() {
  ask = null;
  if (askEl) askEl.hidden = true;
}

function answerAsk(ok) {
  const a = ask;
  if (!a) return;
  hideAsk();
  try {
    if (a.g.conn.open) a.g.conn.send({ t: 'mapres', ok });
  } catch {
    // they have gone
  }
  if (ok && mp.role === 'host') api.setMap(a.id);
}

function askMap(g, id) {
  const map = api.maps().find((m) => m.id === id);
  if (!map || id === api.mapId()) return;
  if (ask && ask.g !== g) {
    // (one request at a time: the new one waits its turn as a no)
    try {
      g.conn.send({ t: 'mapres', ok: false });
    } catch {
      // they have gone
    }
    return;
  }
  ask = { g, id };
  askEl.firstChild.textContent = `Player ${g.slot} wants the ${map.label} map. It will clear the field.`;
  askEl.hidden = false;
}

// (a joiner) steps back or forward through their own doings
export function mpUndo(redo) {
  if (mp.role === 'joiner') queue.push({ o: redo ? 'y' : 'z' });
}

// (a joiner) takes their own side off the host's field
export function mpClear() {
  if (mp.role === 'joiner') queue.push({ o: 'c' });
}

// (a joiner) asks the host for a map
export function mpAskMap(id) {
  if (mp.role !== 'joiner' || !conn || !conn.open) return;
  conn.send({ t: 'mapreq', id });
  toast('Asked the host to change the map');
}

function stateMessage() {
  const { W, H } = api.field();
  const { over, winner } = api.result();
  const w = api.world;
  return {
    t: 'st',
    map: api.mapId(),
    mode: w.mode,
    started: w.started,
    over,
    winner,
    paused: api.paused(),
    counts: w.counts,
    sp: w.speciesCounts,
    ss: w.sideSpecies,
    n: guests.size + 1,
    ps: [...guests.values()].map((g) => g.slot).sort(),
    uq: [...PLACEABLE].filter((id) => SPECIES[id].def.unique && w.atLimit(id)),
    w: round1(W),
    h: round1(H),
  };
}

function broadcast(msg) {
  for (const g of guests.values()) {
    try {
      if (g.conn.open) g.conn.send(msg);
    } catch {
      // a line that has just dropped is cleaned up when it reports closing
    }
  }
}

function hostFrame(now) {
  if (!guests.size) return;
  // (the picture goes out at 30 a second, so there is no use drawing it more often than that)
  if (now - lastCompose >= COMPOSE_EVERY) {
    lastCompose = now;
    for (const f of feeds.values()) compose(f);
  }
  if (now - lastState < STATE_EVERY) return;
  lastState = now;
  broadcast(stateMessage());
}

// what a joiner has drawn, put on the field if it is allowed
function takeOps(g, ops) {
  if (!Array.isArray(ops)) return;
  const world = api.world;
  const { W, H } = api.field();
  const team = world.mode === 'team';
  const past = g.past || (g.past = makeHistory(world));
  for (const op of ops.slice(0, 400)) {
    if (!op || typeof op !== 'object') continue;
    if (op.o === 'dn') {
      g.down = !!op.d; // (their finger or mouse button is down: their outline shows)
      if (g.down) past.begin();
      else past.end();
      continue;
    }
    if (op.o === 'z' || op.o === 'y') {
      if (!(team && api.result().over)) {
        if (op.o === 'z') past.undo();
        else past.redo();
      }
      continue;
    }
    if (op.o === 'c') {
      if (team && g.side) past.change(() => api.clearSide(g.side));
      continue;
    }
    if (op.o === 'e') {
      if (num(op.x) && num(op.y) && num(op.r)) past.change(() => world.eraseAt(op.x, op.y, Math.min(120, Math.max(1, op.r)), team ? g.side : null));
      continue;
    }
    if (!num(op.x) || !num(op.y)) continue;
    if (op.o === 'u') {
      if (!PLACEABLE.has(op.sp)) continue;
      if (op.x < 14 || op.x > W - 14 || op.y < 24 || op.y > H - 24) continue;
      if (team && (op.team !== g.side || op.x < W / 2 + 10)) continue;
      if (world.atLimit(op.sp)) continue;
      const u = world.addUnit(op.sp, team ? g.side : null, op.x, op.y);
      u.mpOwner = g.owner;
      past.unit(u);
    } else if (op.o === 'p') {
      if (!PROPS.has(op.kind) || op.x < 8 || op.x > W - 8 || op.y < 12 || op.y > H - 12) continue;
      const p = world.propFits(op.kind, op.x, op.y) ? world.addProp(op.kind, op.x, op.y) : null;
      if (p && team) p.by = g.side;
      past.prop(p);
    } else if (op.o === 'tb') {
      if (!STROKES.has(op.kind) || !num(op.id) || !num(op.w)) continue;
      if (g.strokes.size > 40) g.strokes.delete(g.strokes.keys().next().value);
      const st = world.terrain.begin(op.kind, Math.min(W - 8, Math.max(8, op.x)), Math.min(H - 12, Math.max(12, op.y)), Math.min(200, Math.max(1, op.w)));
      if (team) st.by = g.side;
      past.stroke(st);
      g.strokes.set(op.id, st);
    } else if (op.o === 'te') {
      const st = g.strokes.get(op.id);
      if (st) world.terrain.extend(st, Math.min(W - 8, Math.max(8, op.x)), Math.min(H - 12, Math.max(12, op.y)));
    }
  }
}

// The battlefield is as big as the biggest window in the group (the host's own window while nobody has joined), so that every
// screen can fill its window with units at the normal size; a smaller window shows the middle part of it
function applyField() {
  let w = 0;
  let h = 0;
  for (const g of guests.values()) {
    if (!g.win) continue;
    w = Math.max(w, g.win.w);
    h = Math.max(h, g.win.h);
  }
  const fw = w ? round1(Math.max(w, window.innerWidth) / api.zoom) : 0;
  const fh = h ? round1(Math.max(h, window.innerHeight) / api.zoom) : 0;
  if (fw !== mp.fieldW || fh !== mp.fieldH) {
    mp.fieldW = fw;
    mp.fieldH = fh;
    api.refit();
  }
}

function hostConnection(c) {
  c.on('open', () => {
    const taken = new Set([...guests.values()].map((x) => x.slot));
    const slot = SLOTS.find((s) => !taken.has(s));
    if (!slot || guests.size >= mp.max - 1) {
      c.send({ t: 'full' });
      setTimeout(() => c.close(), 300);
      return;
    }
    const g = { conn: c, call: null, side: api.world.mode === 'team' ? 'blue' : null, strokes: new Map(), win: null, feed: null, slot, owner: `j${slot}`, down: false };
    guests.set(c.peer, g);
    const { W, H } = api.field();
    c.send({ t: 'hi', mode: api.world.mode, side: g.side, w: round1(W), h: round1(H), slot, max: mp.max });
    // (the picture is sent once they have said how big their window is; if they never do, it is cut to the host's window)
    setTimeout(() => {
      if (guests.get(c.peer) === g) sendPicture(g, c.peer);
    }, 3000);
    toast('A player joined the group');
    refresh();
  });
  c.on('data', (msg) => {
    const g = guests.get(c.peer);
    if (g && msg && msg.t === 'mapreq' && typeof msg.id === 'string') askMap(g, msg.id);
    else if (g && msg && msg.t === 'ops') takeOps(g, msg.ops);
    else if (g && msg && msg.t === 'win' && num(msg.w) && num(msg.h) && msg.w > 300 && msg.h > 250 && msg.w < 8000 && msg.h < 8000) {
      g.win = { w: Math.round(msg.w), h: Math.round(msg.h) };
      applyField();
      sendPicture(g, c.peer);
    }
  });
  const gone = () => {
    const g = guests.get(c.peer);
    if (!g) return;
    guests.delete(c.peer);
    if (ask && ask.g === g) hideAsk();
    pruneFeeds();
    applyField();
    try {
      if (g.call) g.call.close();
    } catch {
      // already closed
    }
    toast('A player left the group');
    refresh();
  };
  c.on('close', gone);
  c.on('error', gone);
}

function openPeerAs(id) {
  return new Promise((resolve, reject) => {
    const p = id ? new window.Peer(id, PEER_OPTIONS) : new window.Peer(PEER_OPTIONS);
    let opened = false;
    const timer = setTimeout(() => {
      if (!opened) {
        p.destroy();
        reject(Object.assign(new Error('timeout'), { type: 'timeout' }));
      }
    }, 12000);
    p.on('open', () => {
      opened = true;
      clearTimeout(timer);
      resolve(p);
    });
    p.on('error', (err) => {
      if (!opened) {
        clearTimeout(timer);
        p.destroy();
        reject(err);
      }
    });
  });
}

async function createGroup(mode, max) {
  view = 'wait';
  status = 'Setting up your group…';
  draw();
  try {
    await loadPeer();
    let p = null;
    let code = '';
    for (let tries = 0; tries < 6 && !p; tries++) {
      code = newCode();
      try {
        p = await openPeerAs(idFor(code));
      } catch (e) {
        if (e.type !== 'unavailable-id') throw e;
      }
    }
    if (!p) throw new Error('codes');
    peer = p;
    mp.role = 'host';
    mp.code = code;
    mp.max = mode === 'team' ? 4 : max || 4;
    mp.side = mode === 'team' ? 'red' : null;
    api.newField(mode);
    peer.on('connection', hostConnection);
    peer.on('disconnected', () => {
      try {
        peer.reconnect();
      } catch {
        // it will be tried again when the broker answers
      }
    });
    peer.on('error', () => {});
    document.body.classList.add('mp-on');
    status = '';
    refresh();
  } catch {
    stop();
    view = 'menu';
    status = "Couldn't set up a group. Check your connection and try again.";
    draw();
  }
}

// ---------------------------------------------------------------- a joiner
function attachVideo(s) {
  if (!video) {
    video = document.createElement('video');
    video.className = 'mp-video';
    video.autoplay = true;
    video.playsInline = true;
    api.wrap.prepend(video);
  }
  video.srcObject = s;
  video.muted = false;
  video.play().catch(() => {
    // browsers hold back sound until a click; start it silent and let the next click turn it up
    video.muted = true;
    video.play().catch(() => {});
    document.addEventListener(
      'pointerdown',
      () => {
        video.muted = api.sfx.muted;
      },
      { once: true },
    );
  });
  video.muted = api.sfx.muted;
}

export function mpMute(m) {
  if (video) video.muted = m;
}

function installStubs() {
  const world = api.world;
  world.addUnit = (sp, team, x, y) => {
    queue.push({ o: 'u', sp, team, x: round1(x), y: round1(y) });
    if (SPECIES[sp] && SPECIES[sp].def.unique) mp.uniques.add(sp);
    return { id: -1, species: sp };
  };
  world.atLimit = (sp) => mp.uniques.has(sp);
  world.eraseAt = (x, y, r) => {
    queue.push({ o: 'e', x: round1(x), y: round1(y), r: round1(r) });
  };
  world.propFits = () => true;
  world.addProp = (kind, x, y) => {
    queue.push({ o: 'p', kind, x: round1(x), y: round1(y) });
  };
  world.terrain.begin = (kind, x, y, w) => {
    const id = ++strokeSeq;
    queue.push({ o: 'tb', id, kind, x: round1(x), y: round1(y), w: round1(w) });
    return { id };
  };
  world.terrain.extend = (st, x, y) => {
    queue.push({ o: 'te', id: st.id, x: round1(x), y: round1(y) });
  };
}

function removeStubs() {
  const world = api.world;
  for (const k of ['addUnit', 'atLimit', 'eraseAt', 'propFits', 'addProp']) delete world[k];
  delete world.terrain.begin;
  delete world.terrain.extend;
}

function applyState(m) {
  const world = api.world;
  if (typeof m.map === 'string') api.noteMap(m.map);
  if (m.mode !== world.mode) api.newField(m.mode);
  world.started = !!m.started;
  world.counts = m.counts || {};
  world.speciesCounts = m.sp || {};
  world.sideSpecies = m.ss || {};
  mp.uniques = new Set(m.uq || []);
  const slots = Array.isArray(m.ps) ? m.ps.filter((s) => SLOTS.includes(s)) : [];
  if ((num(m.n) && m.n !== mp.players) || slots.join() !== mp.slots.join()) {
    mp.players = num(m.n) ? m.n : mp.players;
    mp.slots = slots;
    refresh();
  }
  api.setPaused(!!m.paused);
  api.setResult(!!m.over, m.winner);
  if (num(m.w) && num(m.h) && (m.w !== mp.fieldW || m.h !== mp.fieldH)) {
    mp.fieldW = m.w;
    mp.fieldH = m.h;
    api.refit();
  }
}

function enterJoiner(m, code) {
  mp.role = 'joiner';
  mp.code = code;
  mp.side = m.side || null;
  mp.slot = SLOTS.includes(m.slot) ? m.slot : 2;
  mp.max = num(m.max) && m.max >= 2 && m.max <= 4 ? m.max : 4;
  mp.slots = [];
  mp.fieldW = m.w;
  mp.fieldH = m.h;
  mp.uniques = new Set();
  document.body.classList.add('mp-on', 'mp-joiner');
  sendWindow();
  installStubs();
  api.newField(m.mode);
  api.refit();
  closePanel();
  refresh();
  watchPicture();
}

// a joiner sees nothing but the host's picture, so say so when it is slow to arrive
function watchPicture() {
  clearTimeout(watchTimer);
  const t0 = performance.now();
  const check = () => {
    if (mp.role !== 'joiner') return;
    if (video && video.videoWidth > 0) return;
    if (performance.now() - t0 > 10000) {
      toast("No picture from the host yet. If it stays blank, your two networks can't connect directly", 12000);
      return;
    }
    watchTimer = setTimeout(check, 1000);
  };
  watchTimer = setTimeout(check, 1000);
}

async function joinGroup(code) {
  view = 'join';
  status = 'Connecting…';
  draw();
  try {
    await loadPeer();
    peer = await openPeerAs(null);
    peer.on('call', (call) => {
      call.answer();
      call.on('stream', attachVideo);
      watchLink(call, () => toast("Can't get the host's picture: your two networks are blocking the connection", 12000));
      // show each picture the moment it arrives instead of holding some back to smooth things out
      const lowDelay = () => {
        try {
          for (const r of call.peerConnection.getReceivers()) {
            r.jitterBufferTarget = 0;
            if ('playoutDelayHint' in r) r.playoutDelayHint = 0;
          }
        } catch {
          // the browser keeps its own settings
        }
      };
      call.on('stream', lowDelay);
      setTimeout(lowDelay, 1500);
    });
    peer.on('error', (e) => {
      if (mp.role) return;
      status = e.type === 'peer-unavailable' ? 'No group has that code. Check it and try again.' : "Couldn't connect. Try again.";
      stop();
      draw();
    });
    conn = peer.connect(idFor(code), { reliable: true });
    const timer = setTimeout(() => {
      if (!mp.role) {
        status = "Couldn't connect. Check the code and try again.";
        stop();
        draw();
      }
    }, 15000);
    conn.on('data', (m) => {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'hi' && !mp.role && num(m.w) && num(m.h)) {
        clearTimeout(timer);
        enterJoiner(m, code);
      } else if (m.t === 'st' && mp.role === 'joiner') applyState(m);
      else if (m.t === 'mapres' && mp.role === 'joiner') toast(m.ok ? 'The host changed the map' : 'The host said no to the map change', 4500);
      else if (m.t === 'full') {
        clearTimeout(timer);
        status = 'That group is full.';
        stop();
        draw();
      } else if (m.t === 'bye') leave('The host closed the group');
    });
    conn.on('close', () => {
      clearTimeout(timer);
      if (mp.role === 'joiner') leave('The host left the group');
    });
    conn.on('error', () => {});
  } catch {
    status = "Couldn't connect. Check your connection and try again.";
    stop();
    draw();
  }
}

// (a joiner tells the host how big their screen is, so that the field can be made to fit it)
function sendWindow() {
  if (mp.role !== 'joiner' || !conn || !conn.open) return;
  conn.send({ t: 'win', w: window.innerWidth, h: window.innerHeight });
}

function joinerFrame() {
  if (!queue.length || !conn || !conn.open) return;
  try {
    conn.send({ t: 'ops', ops: queue.splice(0, 400) });
  } catch {
    queue = [];
  }
}

// ---------------------------------------------------------------- leaving
function stop() {
  try {
    if (conn) conn.close();
  } catch {
    // gone already
  }
  try {
    if (peer) peer.destroy();
  } catch {
    // gone already
  }
  conn = null;
  peer = null;
  pressed = false;
  guests.clear();
  queue = [];
  if (video) {
    video.srcObject = null;
    video.remove();
    video = null;
  }
  for (const f of feeds.values()) for (const t of f.stream.getVideoTracks()) t.stop();
  feeds.clear();
}

export function leave(why) {
  const was = mp.role;
  if (was === 'host') broadcast({ t: 'bye' });
  const wasJoiner = was === 'joiner';
  const bye = was === 'host' ? new Promise((r) => setTimeout(r, 150)) : Promise.resolve();
  bye.then(() => stop());
  if (wasJoiner) {
    removeStubs();
    api.noteMap('plain'); // (their own field is plain again)
  }
  hideAsk();
  mp.role = null;
  mp.side = null;
  mp.code = '';
  mp.fieldW = 0;
  mp.fieldH = 0;
  mp.uniques = new Set();
  mp.players = 0;
  mp.max = 4;
  mp.slot = 0;
  mp.slots = [];
  document.body.classList.remove('mp-on', 'mp-joiner');
  for (const u of api.world.units) delete u.mpOwner;
  if (wasJoiner) {
    api.setPaused(false);
    api.setResult(false, null);
    api.newField('free');
  }
  api.refit();
  view = 'menu';
  status = '';
  refresh();
  if (why) toast(why);
}

// ---------------------------------------------------------------- the window
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

const svg = (inner) => `<svg viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
const ICON = {
  create: svg('<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>'),
  join: svg('<path d="M14 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5"/><path d="m10 8 4 4-4 4"/><path d="M14 12H4"/>'),
  versus: svg('<circle cx="7.5" cy="12" r="4.6" fill="#ef4444"/><circle cx="16.5" cy="12" r="4.6" fill="#2f6bf0"/>'),
  sandbox: svg('<circle cx="7" cy="8" r="3" fill="#ffd21f"/><circle cx="16" cy="7" r="2.6" fill="#27c24c"/><circle cx="12" cy="16" r="3.2" fill="#ffd21f"/><circle cx="19" cy="15" r="2.4" fill="#27c24c"/>'),
  back: svg('<path d="M15 5l-7 7 7 7"/>'),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  copy: svg('<rect x="8" y="8" width="11" height="12" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>'),
};

const COLOUR = MP_COLOURS;

function iconButton(cls, icon, label, onClick) {
  const b = el('button', cls);
  b.type = 'button';
  b.innerHTML = icon;
  b.setAttribute('aria-label', label);
  b.addEventListener('click', onClick);
  return b;
}

// a plain white button with a black outline: the one look every button in this window has
function button(label, onClick, cls) {
  const b = el('button', `mp-btn ${cls || ''}`, label);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

// a big card to pick between two things
function choice(icon, title, sub, onClick) {
  const b = el('button', 'mp-choice');
  b.type = 'button';
  const pic = el('span', 'mp-choice-icon');
  pic.innerHTML = icon;
  b.append(pic, el('b', '', title), el('small', '', sub));
  b.addEventListener('click', onClick);
  return b;
}

function closePanel() {
  panel.hidden = true;
}

function openPanel() {
  view = mp.role ? 'lobby' : 'menu';
  status = '';
  panel.hidden = false;
  draw();
}

const goto = (v) => () => {
  if (v !== 'join') stop();
  view = v;
  status = '';
  draw();
};

function head(title, back) {
  const h = el('div', 'mp-head');
  if (back) h.append(iconButton('mp-round', ICON.back, 'Back', back));
  h.append(el('h2', 'mp-title', title));
  h.append(iconButton('mp-round mp-x', ICON.close, 'Close', closePanel));
  return h;
}

// n dots in the players' colours, for the player-count cards
function dotsIcon(n) {
  const spots = { 2: [[7, 12], [17, 12]], 3: [[12, 7], [7, 16], [17, 16]], 4: [[7, 7], [17, 7], [7, 17], [17, 17]] }[n];
  const colours = [MP_COLOURS.host, MP_COLOURS.j2, MP_COLOURS.j3, MP_COLOURS.j4];
  return svg(spots.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4" fill="${colours[i]}"/>`).join(''));
}

function playerRow(who, name, tag) {
  const row = el('li', 'mp-player');
  const dot = el('i', 'mp-dot');
  dot.style.background = COLOUR[who];
  row.append(dot, el('span', 'mp-player-name', name));
  if (tag) row.append(el('em', '', tag));
  return row;
}

function lobby() {
  const host = mp.role === 'host';
  const team = api.world.mode === 'team';
  card.append(head(host ? 'Your group' : 'Joined group'));

  const box = el('div', 'mp-codebox');
  box.append(el('span', 'mp-label', 'Group code'), el('b', 'mp-code', pretty(mp.code)));
  const copy = el('button', 'mp-copy');
  copy.type = 'button';
  copy.innerHTML = `${ICON.copy}<span>Copy</span>`;
  copy.addEventListener('click', () => {
    try {
      navigator.clipboard.writeText(mp.code);
      copy.lastChild.textContent = 'Copied!';
    } catch {
      copy.lastChild.textContent = 'Select it';
    }
  });
  box.append(copy);
  card.append(box);

  card.append(el('div', 'mp-chip', team ? 'Red vs Blue' : 'Sandbox'));

  const count = host ? guests.size + 1 : Math.max(2, mp.players);
  const list = el('ul', 'mp-players');
  const side = team ? 'Blue' : '';
  if (host) {
    list.append(playerRow('host', 'You', team ? 'Host · Red' : 'Host'));
    const mine = [...guests.values()].sort((x, y) => x.slot - y.slot);
    for (const g of mine) list.append(playerRow(g.owner, `Player ${g.slot}`, side));
    if (!guests.size) list.append(el('li', 'mp-waiting', 'Waiting for people to join…'));
  } else {
    list.append(playerRow('host', 'Host', team ? 'Red' : ''));
    const slots = mp.slots.length ? mp.slots : [mp.slot];
    for (const n of slots) list.append(playerRow(`j${n}`, n === mp.slot ? 'You' : `Player ${n}`, side));
  }
  const heading = el('div', 'mp-subhead');
  heading.append(el('span', '', 'Players'), el('b', '', `${count} / ${mp.max}`));
  card.append(heading, list);

  card.append(el('p', 'mp-tip', host ? (team ? 'Share the code. When everyone has placed their units, press START on the field.' : 'Share the code. Everyone can start painting straight away.') : team ? 'Place your units on the Blue half. The host presses START.' : 'Everyone can paint straight away.'));

  const row = el('div', 'mp-actions');
  row.append(button('Back to game', closePanel));
  row.append(
    button(host ? 'Close group' : 'Leave group', () => {
      leave();
      closePanel();
    }),
  );
  card.append(row);
}

function draw() {
  card.textContent = '';
  if (mp.role) {
    lobby();
    return;
  }
  if (view === 'menu') {
    card.append(head('Multiplayer'));
    card.append(el('p', 'mp-lead', "Play with people anywhere in the world. Make a group and share its 6-digit code, or join one with a friend's code."));
    const row = el('div', 'mp-choices');
    row.append(choice(ICON.create, 'Create Group', 'Start a group and get a code to share.', goto('mode')));
    row.append(choice(ICON.join, 'Join Group', 'Type the code a friend gave you.', goto('join')));
    card.append(row);
    if (status) card.append(el('p', 'mp-status', status));
  } else if (view === 'mode') {
    card.append(head('Create Group', goto('menu')));
    card.append(el('p', 'mp-lead', 'How will your group play?'));
    const row = el('div', 'mp-choices');
    row.append(choice(ICON.versus, 'Red vs Blue', 'You are Red and everyone who joins is Blue. Each side places units on its own half, then you press START.', () => createGroup('team')));
    row.append(choice(ICON.sandbox, 'Sandbox', 'Everyone paints on one shared field. No teams.', goto('players')));
    card.append(row);
  } else if (view === 'players') {
    card.append(head('Sandbox', goto('mode')));
    card.append(el('p', 'mp-lead', 'How many people can play?'));
    const row = el('div', 'mp-choices mp-three');
    for (const n of [2, 3, 4]) row.append(choice(dotsIcon(n), `${n} players`, n === 2 ? 'You and one friend.' : `You and ${n - 1} friends.`, () => createGroup('free', n)));
    card.append(row);
  } else if (view === 'wait') {
    card.append(head('Create Group'));
    const w = el('div', 'mp-wait');
    w.append(el('span', 'mp-spin'), el('p', '', status || 'Setting up your group…'));
    card.append(w);
  } else if (view === 'join') {
    const busy = status === 'Connecting…';
    card.append(head('Join Group', busy ? null : goto('menu')));
    card.append(el('p', 'mp-lead', 'Type the 6-digit code from the person who made the group.'));
    const input = el('input', 'mp-input');
    input.type = 'text';
    input.inputMode = 'numeric';
    input.maxLength = 7;
    input.placeholder = '000 000';
    input.autocomplete = 'off';
    input.disabled = busy;
    input.setAttribute('aria-label', '6-digit group code');
    // (the number keys pick units in the game, so typing here keeps them to itself)
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') go.click();
      else if (e.key === 'Escape') closePanel();
    });
    input.addEventListener('input', () => {
      const d = input.value.replace(/\D/g, '').slice(0, 6);
      input.value = d.length > 3 ? `${d.slice(0, 3)} ${d.slice(3)}` : d;
    });
    const go = button(
      'Join',
      () => {
        const d = input.value.replace(/\D/g, '');
        if (d.length !== 6) {
          note.textContent = 'The code has 6 digits.';
          return;
        }
        joinGroup(d);
      },
      'mp-wide',
    );
    go.disabled = busy;
    const note = el('p', busy ? 'mp-status mp-busy' : 'mp-status', status);
    card.append(input, go, note);
    if (!busy) setTimeout(() => input.focus(), 0);
  }
}

// the little tag on the field while in a group
function refresh() {
  if (!pill) return;
  pill.hidden = !mp.role;
  if (mp.role) {
    const host = mp.role === 'host';
    const n = host ? guests.size + 1 : Math.max(2, mp.players);
    pill.firstChild.textContent = `Group ${pretty(mp.code)} · ${n} ${n === 1 ? 'player' : 'players'}`;
  }
  if (!panel.hidden) draw();
}

// Outlines show only while their player has a finger or the mouse button down. A joiner says when theirs goes down and comes up
// (in step with their drawing, so the host sees them in order); the host knows its own.
let pressed = false;
export function mpPress(down) {
  if (mp.role !== 'joiner' || down === pressed) return;
  pressed = down;
  queue.push({ o: 'dn', d: down });
}

// is this player (an outline owner: 'host', 'j2', 'j3', 'j4') pressing right now?
export function mpHeld(owner) {
  if (mp.role === 'host') {
    if (owner === 'host') return api.pressed();
    for (const g of guests.values()) if (g.owner === owner) return g.down;
  }
  return false;
}

// The parts of the field somebody can see, as rectangles in world units: what each joiner's window shows. (The host adds its own.)
// Empty when nobody is joined.
export function mpSeen() {
  const out = [];
  if (mp.role !== 'host') return out;
  const { W, H } = api.field();
  for (const g of guests.values()) {
    if (!g.win) continue;
    const w = g.win.w / api.zoom;
    const h = g.win.h / api.zoom;
    const x = (W - w) / 2;
    const y = (H - h) / 2;
    out.push({ x0: x, y0: y, x1: x + w, y1: y + h });
  }
  return out;
}

export function mpFrame(now) {
  if (mp.role === 'host') hostFrame(now);
  else if (mp.role === 'joiner') joinerFrame();
}

export function initMultiplayer(hooks) {
  api = hooks;
  panel = el('div', 'settings mp-panel');
  panel.hidden = true;
  card = el('div', 'settings-card mp-card');
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  panel.append(card);
  document.body.append(panel);
  panel.addEventListener('pointerdown', (e) => {
    if (e.target === panel) closePanel();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePanel();
  });
  pill = el('div', 'mp-pill');
  pill.append(el('span', ''));
  const out = el('button', 'mp-leave', 'Leave');
  out.type = 'button';
  out.addEventListener('click', () => leave());
  pill.append(out);
  pill.hidden = true;
  api.wrap.append(pill);
  toastEl = el('div', 'mp-toast');
  toastEl.hidden = true;
  api.wrap.append(toastEl);
  // the host's question when a joiner asks for another map
  askEl = el('div', 'mp-ask');
  askEl.setAttribute('role', 'alertdialog');
  askEl.hidden = true;
  const askText = el('span', 'mp-ask-text');
  const yes = el('button', 'mp-btn mp-ask-btn', 'Accept');
  const no = el('button', 'mp-btn mp-ask-btn', 'No');
  yes.type = no.type = 'button';
  yes.addEventListener('click', () => answerAsk(true));
  no.addEventListener('click', () => answerAsk(false));
  const row = el('div', 'mp-ask-row');
  row.append(yes, no);
  askEl.append(askText, row);
  document.body.append(askEl); // (on top of every window)
  document.getElementById('multiplayer').addEventListener('click', () => {
    if (panel.hidden) openPanel();
    else closePanel();
  });
  window.addEventListener('resize', () => {
    if (mp.role === 'joiner') sendWindow();
    else if (mp.role === 'host') applyField();
  });
  // (a window that loses focus mid-press never sees the finger lift: count that as lifted)
  window.addEventListener('blur', () => mpPress(false));
  window.addEventListener('pagehide', () => {
    if (mp.role === 'host') broadcast({ t: 'bye' });
  });
}
