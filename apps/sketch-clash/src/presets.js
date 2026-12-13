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
