// The world-wide admin: what the game's owner does in the admin panel reaches every copy of the game that is open. Free
// public relays pass each order on (ntfy.sh, and two message brokers, so that one refusing does not stop it), and as anyone
// at all can post to them, each order is signed: the owner's code makes the signing key, and only its public half is written
// here, so nothing unsigned by the owner is obeyed.
import { mqtt } from './relay.js?v=714';

const RELAY = 'https://ntfy.sh';
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const TOPIC = 'sketch-clash-world-20e22521f4ccfc8f';
const PUBLIC_KEY = 'zj0CAjN8Yk2fku763SOBkWOp6PxBkUiegzLCwT0YdUc';
const KEEP = 'sketch-clash-owner';
const LATE = 120000; // an order older than this (or that far in the future) is left alone
const DRIFT = 600000; // (the brokers have no clock to go by, only this computer's, which may be a few minutes out)

// what an Ed25519 private key is wrapped in, before its 32 bytes
const WRAP = [0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20];

const bytes = (text) => new TextEncoder().encode(text);
const toText = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const fromText = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

let signer = null; // the owner's key, once their code has been given
const seen = new Set();
let brokers = [];

async function keyFrom(code) {
  const seed = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes(code)));
  const key = await crypto.subtle.importKey('pkcs8', new Uint8Array([...WRAP, ...seed]), { name: 'Ed25519' }, true, ['sign']);
  const { x } = await crypto.subtle.exportKey('jwk', key);
  return x === PUBLIC_KEY ? key : null;
}

export const isOwner = () => !!signer;

// whether this browser is able to sign at all (older ones are not)
export async function canSign() {
  try {
    await crypto.subtle.generateKey({ name: 'Ed25519' }, false, ['sign', 'verify']);
    return true;
  } catch {
    return false;
  }
}

// true if `code` is the owner's: from then on this browser may send orders (and remembers it)
export async function claimOwner(code) {
  try {
    const key = await keyFrom(code);
    if (!key) return false;
    signer = key;
    try {
      localStorage.setItem(KEEP, code);
    } catch {
      /* not kept: give the code again next time */
    }
    return true;
  } catch {
    return false; // (a browser too old to sign with)
  }
}

export async function recallOwner() {
  try {
    const code = localStorage.getItem(KEEP);
    return code ? await claimOwner(code) : false;
  } catch {
    return false;
  }
}

// sends an order round the world; false if it could not be sent
export async function send(order) {
  if (!signer) return false;
  try {
    const n = toText(crypto.getRandomValues(new Uint8Array(12)));
    seen.add(n); // (done here already)
    const p = JSON.stringify({ ...order, at: Date.now(), n });
    const s = toText(await crypto.subtle.sign({ name: 'Ed25519' }, signer, bytes(p)));
    const message = JSON.stringify({ p, s });
    const ways = [fetch(`${RELAY}/${TOPIC}?cache=no&firebase=no`, { method: 'POST', body: message }).then((res) => res.ok), ...brokers.map((b) => b.publish(message))];
    // sent as soon as any one of them has taken it
    return await Promise.any(ways.map(async (way) => (await way) || Promise.reject(new Error('refused'))));
  } catch {
    return false;
  }
}

// what another admin types, sent round when the owner has allowed it. Nothing signs it (they have no key), so it can only ever be
// a line of text, and every game shows it only while the owner's switch is on (see `chat` in main.js)
export async function post(chat) {
  try {
    const n = toText(crypto.getRandomValues(new Uint8Array(12)));
    seen.add(n);
    const message = JSON.stringify({ p: JSON.stringify({ ...chat, k: 'chat', at: Date.now(), n }) });
    const ways = [fetch(`${RELAY}/${TOPIC}?cache=no&firebase=no`, { method: 'POST', body: message }).then((res) => res.ok), ...brokers.map((b) => b.publish(message))];
    return await Promise.any(ways.map(async (way) => (await way) || Promise.reject(new Error('refused'))));
  } catch {
    return false;
  }
}

// calls onOrder with each of the owner's orders as it arrives, and onChat with each admin's line of text
export async function listen(onOrder, onChat = () => {}) {
  if (!window.EventSource || !window.crypto || !crypto.subtle) return;
  let key;
  try {
    key = await crypto.subtle.importKey('jwk', { kty: 'OKP', crv: 'Ed25519', x: PUBLIC_KEY }, { name: 'Ed25519' }, false, ['verify']);
  } catch {
    return; // (a browser too old to check signatures takes no orders)
  }
  // obeys a signed order, once, whichever relay brings it first
  const take = async (message, when, slack) => {
    try {
      const { p, s } = JSON.parse(message);
      if (!s) {
        // (unsigned: only a line of text, and only if it is new)
        const chat = JSON.parse(p);
        if (chat.k !== 'chat' || seen.has(chat.n) || Math.abs(when - chat.at) > slack) return;
        seen.add(chat.n);
        onChat({ text: chat.text, who: chat.who });
        return;
      }
      if (!(await crypto.subtle.verify({ name: 'Ed25519' }, key, fromText(s), bytes(p)))) return;
      const order = JSON.parse(p);
      // (an old order posted again is no use)
      if (seen.has(order.n) || Math.abs(when - order.at) > slack) return;
      seen.add(order.n);
      onOrder(order);
    } catch {
      /* not one of ours */
    }
  };
  const stream = new EventSource(`${RELAY}/${TOPIC}/sse`);
  stream.onmessage = (event) => {
    try {
      const m = JSON.parse(event.data);
      if (m.event === 'message') take(m.message, m.time * 1000, LATE); // (by the relay's own clock)
    } catch {
      /* not one of ours */
    }
  };
  if (window.WebSocket) brokers = BROKERS.map((url) => mqtt(url, TOPIC, (message) => take(message, Date.now(), DRIFT)));
}

// back to an admin of this game only
export function forgetOwner() {
  signer = null;
  try {
    localStorage.removeItem(KEEP);
  } catch {
    /* nothing was kept */
  }
}
