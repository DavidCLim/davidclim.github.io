// Multiplayer. Up to four people share one battlefield over the internet, put in touch with a 6-digit code.
//   the host     runs the whole battle on their own computer and sends everyone a live picture of it (and its sound)
//   the joiners  watch that picture and paint units and terrain onto it: what they draw goes to the host, who puts it
//                on the field. Their units have a green outline, the host's a yellow one (drawn in main.js)
// People find each other through PeerJS's free public broker; after that the game goes straight between browsers.
// PeerJS is only fetched when somebody opens the Multiplayer window.
import { SPECIES, TABS } from './config.js?v=339';

const PEER_SRC = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
const PEER_SRI = 'sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR';
const MAX_JOINERS = 3;
const STATE_EVERY = 200; // ms between the host's reports of the score board
const MAX_VIDEO_W = 1280;

const STROKES = new Set(['wall', 'water', 'ice']);
const PROPS = new Set(['mine', 'barrel', 'tree', 'tower']);
const PLACEABLE = new Set(TABS.flatMap((t) => t.items).filter((id) => SPECIES[id] && !STROKES.has(id) && !PROPS.has(id)));

// what main.js reads: who we are, and what the host has told us
export const mp = {
  role: null, // null (on our own) | 'host' | 'joiner'
  side: null, // in a Red vs Blue group: 'red' for the host, 'blue' for joiners
  code: '',
  hostW: 0, // the host's field, in world units (a joiner sees that same field)
  hostH: 0,
  uniques: new Set(), // one-of-a-kind units already out on the host's field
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
const guests = new Map(); // (the host's joiners) id -> { conn, call, side, strokes }
let queue = []; // (a joiner's drawing, waiting to go to the host)
let strokeSeq = 0;
let comp = null; // (the host's picture of the field, for sending)
let stream = null;
let lastState = 0;
let flip = false;
let panel;
let card;
let view = 'menu';
let status = '';
let pill;
let toastEl;
let peerLoad = null;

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

function toast(text) {
  toastEl.textContent = text;
  toastEl.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => {
    toastEl.hidden = true;
  }, 3500);
}

// ---------------------------------------------------------------- the host
function makeStream() {
  if (stream) return stream;
  comp = document.createElement('canvas');
  comp.width = 16;
  comp.height = 16;
  stream = comp.captureStream(30);
  // thin outlines matter more here than a perfectly smooth picture
  for (const t of stream.getVideoTracks()) t.contentHint = 'detail';
  const sound = api.sfx.tap();
  if (sound) for (const t of sound.getAudioTracks()) stream.addTrack(t);
  return stream;
}

// the field as one picture: the water, the ground and the units, drawn together
function compose() {
  const { water, ground, stage } = api.canvases;
  const k = Math.min(1, MAX_VIDEO_W / stage.width);
  const w = Math.max(2, Math.round(stage.width * k)) & ~1;
  const h = Math.max(2, Math.round(stage.height * k)) & ~1;
  if (comp.width !== w || comp.height !== h) {
    comp.width = w;
    comp.height = h;
  }
  const g = comp.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, w, h);
  g.drawImage(water, 0, 0, w, h);
  g.drawImage(ground, 0, 0, w, h);
  g.drawImage(stage, 0, 0, w, h);
  // (a picture that has not changed is not sent at all, so a still field would show a joiner nothing: one corner pixel
  // flips between two whites to keep the frames coming)
  flip = !flip;
  g.fillStyle = flip ? '#fdfdfd' : '#ffffff';
  g.fillRect(0, 0, 1, 1);
}

function stateMessage() {
  const { W, H } = api.field();
  const { over, winner } = api.result();
  const w = api.world;
  return {
    t: 'st',
    mode: w.mode,
    started: w.started,
    over,
    winner,
    paused: api.paused(),
    counts: w.counts,
    sp: w.speciesCounts,
    ss: w.sideSpecies,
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
  compose();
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
  // (in Red vs Blue nothing goes down once the battle has begun, nor on the other side)
  const open = !(team && world.started);
  for (const op of ops.slice(0, 400)) {
    if (!op || typeof op !== 'object') continue;
    if (op.o === 'e') {
      if (num(op.x) && num(op.y) && num(op.r)) world.eraseAt(op.x, op.y, Math.min(120, Math.max(1, op.r)), team ? g.side : null);
      continue;
    }
    if (!open || !num(op.x) || !num(op.y)) continue;
    if (op.o === 'u') {
      if (!PLACEABLE.has(op.sp)) continue;
      if (op.x < 14 || op.x > W - 14 || op.y < 24 || op.y > H - 24) continue;
      if (team && (op.team !== g.side || op.x < W / 2 + 10)) continue;
      if (world.atLimit(op.sp)) continue;
      const u = world.addUnit(op.sp, team ? g.side : null, op.x, op.y);
      u.mpOwner = 'joiner';
    } else if (op.o === 'p') {
      if (!PROPS.has(op.kind) || op.x < 8 || op.x > W - 8 || op.y < 12 || op.y > H - 12) continue;
      if (world.propFits(op.kind, op.x, op.y)) world.addProp(op.kind, op.x, op.y);
    } else if (op.o === 'tb') {
      if (!STROKES.has(op.kind) || !num(op.id) || !num(op.w)) continue;
      if (g.strokes.size > 40) g.strokes.delete(g.strokes.keys().next().value);
      g.strokes.set(op.id, world.terrain.begin(op.kind, Math.min(W - 8, Math.max(8, op.x)), Math.min(H - 12, Math.max(12, op.y)), Math.min(200, Math.max(1, op.w))));
    } else if (op.o === 'te') {
      const st = g.strokes.get(op.id);
      if (st) world.terrain.extend(st, Math.min(W - 8, Math.max(8, op.x)), Math.min(H - 12, Math.max(12, op.y)));
    }
  }
}

function hostConnection(c) {
  c.on('open', () => {
    if (guests.size >= MAX_JOINERS) {
      c.send({ t: 'full' });
      setTimeout(() => c.close(), 300);
      return;
    }
    const g = { conn: c, call: null, side: api.world.mode === 'team' ? 'blue' : null, strokes: new Map() };
    guests.set(c.peer, g);
    const { W, H } = api.field();
    c.send({ t: 'hi', mode: api.world.mode, side: g.side, w: round1(W), h: round1(H) });
    g.call = peer.call(c.peer, makeStream());
    // a clear picture matters more than a smooth one, so give the video room
    setTimeout(() => {
      try {
        for (const s of g.call.peerConnection.getSenders()) {
          const p = s.getParameters();
          if (!p.encodings || !p.encodings.length) p.encodings = [{}];
          p.encodings[0].maxBitrate = 5e6;
          s.setParameters(p).catch(() => {});
        }
      } catch {
        // the browser keeps its own settings
      }
    }, 800);
    toast('A player joined the group');
    refresh();
  });
  c.on('data', (msg) => {
    const g = guests.get(c.peer);
    if (g && msg && msg.t === 'ops') takeOps(g, msg.ops);
  });
  const gone = () => {
    const g = guests.get(c.peer);
    if (!g) return;
    guests.delete(c.peer);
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
    const p = id ? new window.Peer(id, { debug: 0 }) : new window.Peer({ debug: 0 });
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

async function createGroup(mode) {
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
  if (m.mode !== world.mode) api.newField(m.mode);
  world.started = !!m.started;
  world.counts = m.counts || {};
  world.speciesCounts = m.sp || {};
  world.sideSpecies = m.ss || {};
  mp.uniques = new Set(m.uq || []);
  api.setPaused(!!m.paused);
  api.setResult(!!m.over, m.winner);
  if (num(m.w) && num(m.h) && (m.w !== mp.hostW || m.h !== mp.hostH)) {
    mp.hostW = m.w;
    mp.hostH = m.h;
    api.refit();
  }
}

function enterJoiner(m, code) {
  mp.role = 'joiner';
  mp.code = code;
  mp.side = m.side || null;
  mp.hostW = m.w;
  mp.hostH = m.h;
  mp.uniques = new Set();
  document.body.classList.add('mp-on', 'mp-joiner');
  installStubs();
  api.newField(m.mode);
  api.refit();
  closePanel();
  refresh();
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
  guests.clear();
  queue = [];
  if (video) {
    video.srcObject = null;
    video.remove();
    video = null;
  }
  stream = null;
  comp = null;
}

export function leave(why) {
  const was = mp.role;
  if (was === 'host') broadcast({ t: 'bye' });
  const wasJoiner = was === 'joiner';
  const bye = was === 'host' ? new Promise((r) => setTimeout(r, 150)) : Promise.resolve();
  bye.then(() => stop());
  if (wasJoiner) removeStubs();
  mp.role = null;
  mp.side = null;
  mp.code = '';
  mp.hostW = 0;
  mp.hostH = 0;
  mp.uniques = new Set();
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

function button(label, cls, onClick, sub) {
  const b = el('button', `mp-btn ${cls || ''}`);
  b.type = 'button';
  b.append(el('b', '', label));
  if (sub) b.append(el('small', '', sub));
  b.addEventListener('click', onClick);
  return b;
}

function closePanel() {
  panel.hidden = true;
}

function openPanel() {
  view = mp.role ? 'wait' : 'menu';
  status = '';
  panel.hidden = false;
  draw();
}

function draw() {
  card.textContent = '';
  const close = el('button', 'modal-close mp-close');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close');
  close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  close.addEventListener('click', closePanel);
  card.append(close, el('h2', 'settings-title', 'Multiplayer'));

  if (mp.role) {
    const host = mp.role === 'host';
    card.append(el('p', 'mp-note', host ? 'Your group is open. Give this code to the people joining:' : 'You are in this group:'));
    card.append(el('div', 'mp-code', pretty(mp.code)));
    if (host) {
      const n = guests.size;
      card.append(el('p', 'mp-note', n ? `${n} ${n === 1 ? 'player has' : 'players have'} joined. You are the host.` : 'Waiting for players to join…'));
      const copy = button('Copy code', '', () => {
        try {
          navigator.clipboard.writeText(mp.code);
          copy.firstChild.textContent = 'Copied!';
        } catch {
          copy.firstChild.textContent = 'Copy it by hand';
        }
      });
      card.append(copy);
    }
    card.append(button(host ? 'Close group' : 'Leave group', 'mp-quiet', () => {
      leave();
      closePanel();
    }));
    return;
  }

  if (view === 'menu') {
    card.append(el('p', 'mp-note', 'Play with people anywhere in the world using a 6-digit code.'));
    card.append(button('Create Group', 'mp-main', () => {
      view = 'mode';
      status = '';
      draw();
    }));
    card.append(button('Join Group', '', () => {
      view = 'join';
      status = '';
      draw();
    }));
  } else if (view === 'mode') {
    card.append(el('p', 'mp-note', 'Pick how your group plays:'));
    card.append(button('Red vs Blue', 'mp-main', () => createGroup('team'), 'You are Red and everyone who joins is Blue. Each side places units on its own half, then you press Start.'));
    card.append(button('Sandbox', '', () => createGroup('free'), 'Everyone paints on the same field, with no teams.'));
    card.append(button('Back', 'mp-quiet', () => {
      view = 'menu';
      draw();
    }));
  } else if (view === 'join') {
    card.append(el('p', 'mp-note', 'Type the 6-digit code from the person who made the group.'));
    const input = el('input', 'mp-input');
    input.type = 'text';
    input.inputMode = 'numeric';
    input.maxLength = 7;
    input.placeholder = '000 000';
    input.autocomplete = 'off';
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
    const go = button('Join', 'mp-main', () => {
      const d = input.value.replace(/\D/g, '');
      if (d.length !== 6) {
        status = 'The code has 6 digits.';
        note.textContent = status;
        return;
      }
      joinGroup(d);
    });
    const note = el('p', 'mp-status', status);
    card.append(input, go, note);
    card.append(button('Back', 'mp-quiet', () => {
      stop();
      view = 'menu';
      status = '';
      draw();
    }));
    if (status !== 'Connecting…') setTimeout(() => input.focus(), 0);
    else {
      input.disabled = true;
      go.disabled = true;
    }
    return;
  } else if (view === 'wait') {
    card.append(el('p', 'mp-note', status || 'Setting up your group…'));
  }
  if (status && view !== 'join' && view !== 'wait') card.append(el('p', 'mp-status', status));
}

// the little tag on the field while in a group
function refresh() {
  if (!pill) return;
  pill.hidden = !mp.role;
  if (mp.role) {
    const n = mp.role === 'host' ? guests.size + 1 : 0;
    pill.firstChild.textContent = mp.role === 'host' ? `Group ${pretty(mp.code)} · ${n} ${n === 1 ? 'player' : 'players'}` : `Group ${pretty(mp.code)} · joined`;
  }
  if (!panel.hidden) draw();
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
  document.getElementById('multiplayer').addEventListener('click', () => {
    if (panel.hidden) openPanel();
    else closePanel();
  });
  window.addEventListener('pagehide', () => {
    if (mp.role === 'host') broadcast({ t: 'bye' });
  });
}
