// Shots are worked out over the ground, but one up on a jetpack (or hovering) is drawn well above it, so everything sent
// at him seemed to stop at his shadow. While the field is drawn, whatever is coming at someone in the air is raised to
// his height, more the nearer it gets; afterwards it is all put back. Only the picture changes, never what gets hit.

const REACH = 70; // how far out from him a shot starts to climb
const FULL = 10; // and how near it is up at his height

// how far above the ground they are drawn just now
export const airLift = (u) => (u.alt > 0.15 ? u.alt * (u.def.fly ? u.def.fly.height : u.def.airborne ? u.def.hoverH : 0) : 0);

// raises what is coming at those in the air, and hands back what puts it all down again
export function liftShots(world) {
  const up = world.units.filter((u) => !u.dead && !u.buried && airLift(u) > 0);
  if (!up.length) return null;
  const moved = [];
  // (side: whose shot it is, as nobody's own shots need raising: they leave from up there already)
  const rise = (x, y, side) => {
    let most = 0;
    for (const u of up) {
      if (side !== undefined && u.side === side) continue;
      const d = Math.hypot(u.x - x, u.y - y);
      if (d < REACH) most = Math.max(most, airLift(u) * Math.min(1, (REACH - d) / (REACH - FULL)));
    }
    return most;
  };
  const set = (o, key, value) => {
    moved.push([o, key, o[key]]);
    o[key] = value;
  };
  const raise = (o, key, by) => {
    if (by > 0.5) set(o, key, o[key] - by);
  };

  for (const b of world.bullets) raise(b, 'y', rise(b.x, b.y, b.side));
  for (const k of world.rockets) raise(k, 'y', rise(k.x, k.y, k.side));
  for (const q of world.slapPucks || []) raise(q, 'y', rise(q.x, q.y, q.side));
  for (const o of world.orbs) raise(o, 'y', rise(o.x, o.y, o.side));
  // (arrows, stars and grenades fly an arc to a mark: raise the mark and the arc goes up to it)
  for (const a of world.arrows) raise(a, 'y1', rise(a.x1, a.y1, a.side));
  for (const b of world.bombs) raise(b, 'y1', rise(b.x1, b.y1, b.side));
  for (const f of world.flames) if (f.side !== undefined) raise(f, 'y', rise(f.x, f.y, f.side));
  for (const e of world.bursts) raise(e, 'y', rise(e.x, e.y));
  for (const a of world.arcs) for (const p of a.pts) raise(p, 1, rise(p[0], p[1]));
  // a sniper's round is a line from the muzzle: swing it up so that it ends on him
  for (const s of world.streaks) {
    const x = s.x0 + Math.cos(s.ang) * s.dist;
    const y = s.y0 + Math.sin(s.ang) * s.dist;
    const by = rise(x, y, s.owner ? s.owner.side : undefined);
    if (by <= 0.5) continue;
    set(s, 'ang', Math.atan2(y - by - s.y0, x - s.x0));
    set(s, 'dist', Math.hypot(x - s.x0, y - by - s.y0));
  }

  return () => {
    for (let i = moved.length - 1; i >= 0; i--) {
      const [o, key, was] = moved[i];
      o[key] = was;
    }
  };
}
