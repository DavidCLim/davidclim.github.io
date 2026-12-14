// Undo and redo for what a player puts on the field or takes off it: units, the single pieces of terrain and the painted
// strokes. There is one history to a player (in a group the host keeps everybody's), and each step is one press of the
// brush, one erasing drag or one Clear.
const MOST = 100;

let tags = 0; // a unit a player put down keeps its tag, even when it is taken off and put back as a new one
let era = 0;

// a fresh field: no history has anything to go back to
export const forgetHistory = () => {
  era++;
};

const blank = () => ({ units: [], props: [], strokes: [], goneUnits: [], goneProps: [], goneStrokes: [] });
const empty = (r) => !(r.units.length || r.props.length || r.strokes.length || r.goneUnits.length || r.goneProps.length || r.goneStrokes.length);
const spec = (u) => ({ tag: u.tag, sp: (u.was || u).species, team: u.team, x: u.x, y: u.y, owner: u.mpOwner });

export function makeHistory(world) {
  const done = [];
  const undone = [];
  let open = null; // the step being made
  let mine = era;

  const fresh = () => {
    if (mine === era) return;
    mine = era;
    done.length = undone.length = 0;
    open = null;
  };

  const keep = (r) => {
    if (empty(r)) return;
    done.push(r);
    if (done.length > MOST) done.shift();
    undone.length = 0;
  };

  const commit = () => {
    fresh();
    if (open) keep(open);
    open = null;
  };

  // takes off what a step put down and puts back what it took away; what comes back is the step that undoes that again
  function flip(r) {
    const back = blank();
    const tagged = new Set(r.units);
    for (const u of world.units) {
      if (!tagged.has(u.tag) || u.dead) continue;
      back.goneUnits.push(spec(u));
      u.dead = true;
    }
    world.units = world.units.filter((u) => !u.dead);
    back.goneProps = world.props.filter((p) => r.props.includes(p));
    world.props = world.props.filter((p) => !r.props.includes(p));
    const t = world.terrain;
    back.goneStrokes = t.strokes.filter((s) => r.strokes.includes(s));
    let painted = back.goneStrokes.length > 0;
    if (painted) t.strokes = t.strokes.filter((s) => !r.strokes.includes(s));
    for (const s of r.goneUnits) {
      if (world.atLimit(s.sp)) continue;
      const u = world.addUnit(s.sp, s.team, s.x, s.y);
      u.tag = s.tag;
      if (s.owner) u.mpOwner = s.owner;
      back.units.push(s.tag);
    }
    for (const p of r.goneProps) {
      if (world.props.includes(p)) continue;
      world.props.push(p);
      back.props.push(p);
    }
    for (const s of r.goneStrokes) {
      if (t.strokes.includes(s)) continue;
      t.strokes.push(s);
      back.strokes.push(s);
      painted = true;
    }
    if (painted) {
      t.restamp();
      t.version++;
    }
    world.rebuild();
    return back;
  }

  return {
    begin() {
      commit();
      open = blank();
    },
    end: commit,
    unit(u) {
      fresh();
      if (!u || u.id === -1) return;
      if (!u.tag) u.tag = ++tags;
      if (open) open.units.push(u.tag);
    },
    prop(p) {
      fresh();
      if (p && open) open.props.push(p);
    },
    stroke(s) {
      fresh();
      if (s && open) open.strokes.push(s);
    },
    // runs `fn` (an erase or a Clear), noting what it took away and what it left behind
    change(fn) {
      fresh();
      // (only the ones players put down can be brought back, and not one that fell in the fighting)
      const units = world.units.filter((u) => u.tag && !u.dead && u.hp > 0);
      const props = [...world.props];
      const strokes = [...world.terrain.strokes];
      fn();
      const r = open || blank();
      const left = new Set(world.units);
      for (const u of units) {
        if (left.has(u)) continue;
        const i = r.units.indexOf(u.tag);
        if (i >= 0) r.units.splice(i, 1);
        else r.goneUnits.push(spec(u));
      }
      // (something that came and went within the one step is nothing at all)
      const sort = (before, after, added, gone) => {
        const was = new Set(before);
        const is = new Set(after);
        for (const x of before) {
          if (is.has(x)) continue;
          const i = added.indexOf(x);
          if (i >= 0) added.splice(i, 1);
          else gone.push(x);
        }
        for (const x of after) if (!was.has(x)) added.push(x);
      };
      sort(props, world.props, r.props, r.goneProps);
      sort(strokes, world.terrain.strokes, r.strokes, r.goneStrokes);
      if (!open) keep(r);
    },
    undo() {
      commit();
      const r = done.pop();
      if (r) undone.push(flip(r));
    },
    redo() {
      commit();
      const r = undone.pop();
      if (r) done.push(flip(r));
    },
    get canUndo() {
      fresh();
      return done.length > 0 || !!(open && !empty(open));
    },
    get canRedo() {
      fresh();
      return undone.length > 0;
    },
  };
}
