// A very small MQTT client: enough to join one topic on a free public broker, post to it and hear what is posted.
// (Nothing here is trusted: broadcast.js obeys only what the owner has signed.)
const WAIT = 6000; // how long a post waits to be taken before it is given up
const PING = 30000;

const text = (s) => new TextEncoder().encode(s);
const field = (s) => {
  const b = text(s);
  return [b.length >> 8, b.length & 255, ...b];
};
// one packet: its kind, how long the rest is (seven bits at a time), then the rest
function packet(kind, body) {
  const size = [];
  let n = body.length;
  do {
    size.push((n % 128) | (n >= 128 ? 128 : 0));
    n = Math.floor(n / 128);
  } while (n);
  return new Uint8Array([kind, ...size, ...body]);
}

export function mqtt(url, topic, onMessage) {
  let ws = null;
  let ready = false;
  let held = new Uint8Array(0); // the start of a packet whose end has not arrived
  let retry = 1000;
  let id = 0;
  let ping = 0;
  const taken = new Map(); // packet number -> to call when the broker takes it
  let joined = []; // to call once connected

  function read(kind, body) {
    const type = kind >> 4;
    if (type === 2 && body[1] === 0) {
      // let in: join the topic
      ready = true;
      retry = 1000;
      id = (id % 65535) + 1;
      ws.send(packet(0x82, [id >> 8, id & 255, ...field(topic), 0]));
      ping = setInterval(() => ws.readyState === 1 && ws.send(new Uint8Array([0xc0, 0])), PING);
      for (const go of joined) go();
      joined = [];
    } else if (type === 4) {
      taken.get((body[0] << 8) | body[1])?.();
    } else if (type === 3 && !(kind & 1)) {
      // (one the broker kept from before is left alone)
      const skip = 2 + ((body[0] << 8) | body[1]) + (kind & 6 ? 2 : 0);
      onMessage(new TextDecoder().decode(body.subarray(skip)));
    }
  }

  function feed(chunk) {
    const all = new Uint8Array(held.length + chunk.length);
    all.set(held);
    all.set(chunk, held.length);
    let at = 0;
    for (;;) {
      let i = at + 1;
      let size = 0;
      let by = 1;
      while (i < all.length && all[i] & 128 && by < 128 ** 3) {
        size += (all[i++] & 127) * by;
        by *= 128;
      }
      if (i >= all.length) break;
      size += (all[i++] & 127) * by;
      if (i + size > all.length) break;
      read(all[at], all.subarray(i, i + size));
      at = i + size;
    }
    held = all.slice(at);
  }

  function open() {
    try {
      ws = new WebSocket(url, 'mqtt');
    } catch {
      return;
    }
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => {
      const name = `sc-${Math.random().toString(36).slice(2, 12)}`;
      ws.send(packet(0x10, [...field('MQTT'), 4, 2, 0, 60, ...field(name)]));
    };
    ws.onmessage = (e) => feed(new Uint8Array(e.data));
    ws.onclose = () => {
      ready = false;
      held = new Uint8Array(0);
      clearInterval(ping);
      setTimeout(open, retry);
      retry = Math.min(60000, retry * 2);
    };
  }
  open();

  return {
    // true once the broker has taken it
    publish(message) {
      return new Promise((done) => {
        let mine = 0;
        const finish = (ok) => {
          clearTimeout(timer);
          if (mine) taken.delete(mine);
          joined = joined.filter((go) => go !== post); // (given up on: it must not go out later)
          done(ok);
        };
        const timer = setTimeout(() => finish(false), WAIT);
        const post = () => {
          id = (id % 65535) + 1;
          mine = id;
          taken.set(mine, () => finish(true));
          ws.send(packet(0x32, [...field(topic), mine >> 8, mine & 255, ...text(message)]));
        };
        if (ready && ws.readyState === 1) post();
        else joined.push(post);
      });
    },
  };
}
