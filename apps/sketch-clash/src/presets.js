// Presets: maps the player has saved, kept in this browser. A preset is the ground and every piece of terrain on the field
// (not the units), with the size of the field it was saved on, so that on another size of window it is stretched to fit.
const KEY = 'sketch-clash-presets';
const EXTRAS = ['size', 'pine', 'bare', 'mangrove', 'char', 'seed']; // (what makes one tree look unlike the next)

const sound = (p) => !!p && typeof p.id === 'number' && typeof p.name === 'string' && p.w > 0 && p.h > 0 && Array.isArray(p.strokes) && Array.isArray(p.props);

export function readPresets() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(list) ? list.filter(sound) : [];
  } catch {
    return [];
  }
}

// false if the browser would not keep them (no room, or storage is blocked)
export function writePresets(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

const tidy = (n) => Math.round(n * 10) / 10;

// what is on the field now, as a new preset to go after those in `list`
export function takePreset(world, list, map, w, h, thumb) {
  const number = 1 + list.reduce((top, p) => Math.max(top, Number(/^Preset (\d+)$/.exec(p.name)?.[1]) || 0), 0);
  return {
    id: Date.now(),
    name: `Preset ${number}`,
    map,
    w,
    h,
    thumb,
    strokes: world.terrain.strokes.map((s) => ({ kind: s.kind, w: s.w, pts: s.pts.map(([x, y]) => [tidy(x), tidy(y)]), oval: s.oval })),
    props: world.props
      .filter((p) => !p.dead)
      .map((p) => {
        const out = { type: p.type, x: tidy(p.x), y: tidy(p.y) };
        for (const k of EXTRAS) if (p[k] !== undefined) out[k] = p[k];
        return out;
      }),
  };
}

// ---------- taking a preset to another browser or device ----------
// There is no server, so the whole map travels in the link itself: everything but its picture, packed small. What comes
// back in may have been typed or tampered with by anyone, so every part of it is checked before it is believed.
const KINDS = ['wall', 'water', 'ice', 'lily'];
const TYPES = ['tree', 'tower', 'barrel', 'mine'];
const MOST = { code: 300000, bytes: 3000000, strokes: 3000, points: 60000, props: 900, oval: 900, ovals: 300 };

// the ground and terrain alone, in whole units, each stroke's points as steps from the one before
const slim = (p) => [
  Math.round(p.w),
  Math.round(p.h),
  p.map,
  p.strokes.map((s) => {
    let lx = 0;
    let ly = 0;
    const steps = [];
    for (const [x, y] of s.pts) {
      const rx = Math.round(x);
      const ry = Math.round(y);
      steps.push(rx - lx, ry - ly);
      lx = rx;
      ly = ry;
    }
    const out = [KINDS.indexOf(s.kind), tidy(s.w), steps];
    if (s.oval) out.push([tidy(s.oval.rx), tidy(s.oval.ry), Math.round((s.oval.rot || 0) * 1000) / 1000]);
    return out;
  }),
  p.props.map((q) => {
    const more = {};
    for (const k of EXTRAS) if (q[k] !== undefined) more[k] = typeof q[k] === 'number' ? Math.round(q[k] * 1000) / 1000 : q[k];
    return [TYPES.indexOf(q.type), Math.round(q.x), Math.round(q.y), more];
  }),
];

// the same terrain on the same size of field
export const sameMap = (a, b) => JSON.stringify(slim(a)) === JSON.stringify(slim(b));

async function pipe(bytes, stream) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MOST.bytes) throw new Error('too big');
    parts.push(value);
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}

const toText = (bytes) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromText = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export async function packPreset(p) {
  const bytes = new TextEncoder().encode(JSON.stringify([p.name, ...slim(p)]));
  if (typeof CompressionStream === 'undefined') return `SC0.${toText(bytes)}`;
  return `SC1.${toText(await pipe(bytes, new CompressionStream('deflate-raw')))}`;
}

const num = (v, low, high) => {
  if (typeof v !== 'number' || !(v >= low && v <= high)) throw new Error('bad number');
  return v;
};
const list = (v, most) => {
  if (!Array.isArray(v) || v.length > most) throw new Error('bad list');
  return v;
};

function read([name, w, h, map, strokes, props]) {
  num(w, 100, 10000);
  num(h, 100, 10000);
  if (typeof name !== 'string' || typeof map !== 'string') throw new Error('bad words');
  let points = 0;
  let ovals = 0;
  return {
    name: name.trim().slice(0, 24) || 'Shared map',
    map: map.slice(0, 24),
    w,
    h,
    strokes: list(strokes, MOST.strokes).map(([k, wide, steps, oval]) => {
      list(steps, MOST.points * 2);
      points += steps.length / 2;
      if (!KINDS[k] || !steps.length || steps.length % 2 || points > MOST.points) throw new Error('bad stroke');
      let x = 0;
      let y = 0;
      const pts = [];
      for (let i = 0; i < steps.length; i += 2) {
        x += num(steps[i], -20000, 20000);
        y += num(steps[i + 1], -20000, 20000);
        pts.push([num(x, -400, w + 400), num(y, -400, h + 400)]);
      }
      const out = { kind: KINDS[k], w: num(wide, 1, 2000), pts };
      if (oval) {
        if (++ovals > MOST.ovals) throw new Error('too many ovals');
        out.oval = { rx: num(oval[0], 4, MOST.oval), ry: num(oval[1], 4, MOST.oval), rot: num(oval[2], -7, 7) };
      }
      return out;
    }),
    props: list(props, MOST.props).map(([t, x, y, more]) => {
      if (!TYPES[t]) throw new Error('bad prop');
      const out = { type: TYPES[t], x: num(x, -400, w + 400), y: num(y, -400, h + 400) };
      if (more && more.size !== undefined) out.size = num(more.size, 0.2, 3);
      if (more && more.seed !== undefined) out.seed = num(more.seed, -1e12, 1e12);
      for (const k of ['pine', 'bare', 'mangrove', 'char']) if (more && more[k] === true) out[k] = true;
      return out;
    }),
  };
}

// a map link or the code out of one, back into a preset (without id or picture). Null if it isn't one
export async function unpackPreset(typed) {
  try {
    const code = String(typed).replace(/\s+/g, '').split('#map=').pop();
    const found = /^SC([01])\.([A-Za-z0-9_-]+)$/.exec(code);
    if (!found || code.length > MOST.code) return null;
    let bytes = fromText(found[2]);
    if (found[1] === '1') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    return read(JSON.parse(new TextDecoder().decode(bytes)));
  } catch {
    return null;
  }
}

// puts a preset's terrain down on a cleared field; it is the map's own, as with any other map
export function layPreset(world, preset, w, h) {
  const sx = w / preset.w;
  const sy = h / preset.h;
  const T = world.terrain;
  for (const s of preset.strokes) {
    const st = { kind: s.kind, w: s.w, pts: s.pts.map(([x, y]) => [x * sx, y * sy]), scenery: true };
    if (s.oval) {
      st.oval = { rx: s.oval.rx * sx, ry: s.oval.ry * sy, rot: s.oval.rot };
      st.w = 2 * Math.max(st.oval.rx, st.oval.ry);
    }
    T.strokes.push(st);
  }
  T.restamp();
  T.version++;
  for (const p of preset.props) {
    const put = world.addProp(p.type, p.x * sx, p.y * sy);
    if (!put) continue;
    for (const k of EXTRAS) if (p[k] !== undefined) put[k] = p[k];
    put.scenery = true;
  }
  world.rebuild();
}
