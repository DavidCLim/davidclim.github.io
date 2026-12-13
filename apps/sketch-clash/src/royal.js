// The two kings do not fall over like everyone else. The Gobling Gizard is laid to rest as a pharaoh: a golden
// sarcophagus rises out of the sand behind him, its lid comes down over him, and the sand swallows the lot. King
// Dracula is caught in a shaft of sunlight, burns away to ash from the head down, and his bats make off without him.
// Each still gets his ghost afterwards. (A unit's def says which: rite: { kind, life, ghost }.)
import { TAU, K, FEET } from './config.js?v=532';
import { paintPit, cloud, SAND } from './genie.js?v=532';
import { drawBat } from './vampire.js?v=532';
import { drawLayer } from './sprites.js?v=532';

const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v) => v * v * (3 - 2 * v);
const span = (age, from, till) => clamp((age - from) / (till - from));
const lerp = (a, b, q) => a + (b - a) * q;
const hash = (n) => {
  const v = Math.sin(n * 12.9898 + 4.137) * 43758.5453;
  return v - Math.floor(v);
};

// what is kept of him to be drawn: standing still, with whatever he was in the middle of forgotten
export function makeRite(u) {
  const rite = u.def.rite;
  return {
    kind: rite.kind,
    life: rite.life,
    age: 0,
    u: {
      ...u, dead: false, moving: false, hit: 0, flash: 0, burn: 0, slip: 0, roll: 0, breath: 0, charred: false,
      tilt: 0, castT: 0, castFire: null, castFlash: 0, popT: null, lamped: false, flight: null, sip: null, calling: 0,
      reform: 0, satisfied: 0, lift: 0,
    },
  };
}

export function stepRites(world, dt) {
  if (!world.rites.length) return;
  for (const r of world.rites) r.age += dt;
  if (world.rites.some((r) => r.age > r.life)) world.rites = world.rites.filter((r) => r.age <= r.life);
}

// on the ground under everyone: the pool of quicksand the sarcophagus comes up out of and goes back into
export function drawRitePools(ctx, world) {
  if (!world.rites) return;
  for (const r of world.rites) {
    if (r.kind !== 'tomb') continue;
    const grown = smooth(span(r.age, 0, 0.45)) * (1 - smooth(span(r.age, 3.15, r.life)));
    if (grown > 0.02) paintPit(ctx, r.u.x, r.u.y + FEET + 1, 34 * (0.55 + 0.45 * grown), 0, r.age, grown, 1);
  }
}

// ---------------------------------------------------------------- the pharaoh's burial
const GOLD = '#f4c54a';
const GOLD_LIGHT = '#ffe08a';
const GOLD_DARK = '#c98f2c';
const BLUE = '#2b4a94';
const INK = '#2a2140';

// the outline of the sarcophagus, standing: in art units, from the middle of its foot
function coffin(g, inset) {
  const k = 1 - inset / 52;
  g.beginPath();
  g.moveTo(-28 * k, -inset);
  g.lineTo(-50 * k, -74);
  g.quadraticCurveTo(-52 * k, -87, -41 * k, -91);
  g.bezierCurveTo(-47 * k, -112, -35 * k, -138 + inset, 0, -138 + inset);
  g.bezierCurveTo(35 * k, -138 + inset, 47 * k, -112, 41 * k, -91);
  g.quadraticCurveTo(52 * k, -87, 50 * k, -74);
  g.lineTo(28 * k, -inset);
  g.closePath();
}

const fillStroke = (g, fill, line = 1.8) => {
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = line;
  g.stroke();
};

// the half behind him: gold without, dark within
function coffinCase(g) {
  coffin(g, 0);
  fillStroke(g, GOLD_DARK);
  coffin(g, 7);
  fillStroke(g, '#3a2650', 1.5);
}

// the lid: a king's face in a striped headcloth, a cobra at the brow, crook and flail crossed on the chest
function coffinLid(g) {
  coffin(g, 0);
  fillStroke(g, GOLD);
  // the headcloth, in blue and gold bands
  g.save();
  coffin(g, 0);
  g.clip();
  g.fillStyle = BLUE;
  for (let y = -136; y < -80; y += 11) g.fillRect(-55, y, 110, 5.5);
  // and the bands round the body
  g.fillRect(-55, -30, 110, 6);
  g.fillRect(-55, -16, 110, 4);
  // lit down one side
  g.fillStyle = 'rgba(255, 244, 190, 0.3)';
  g.beginPath();
  g.ellipse(-30, -66, 11, 60, 0.12, 0, TAU);
  g.fill();
  g.restore();
  // the face
  g.beginPath();
  g.ellipse(0, -100, 20, 23, 0, 0, TAU);
  fillStroke(g, GOLD_LIGHT, 1.5);
  // eyes shut, drawn out with kohl
  g.strokeStyle = INK;
  g.lineWidth = 2.6;
  g.lineCap = 'round';
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(side * 4, -103);
    g.quadraticCurveTo(side * 9, -99.5, side * 14, -103);
    g.lineTo(side * 18, -104.5);
    g.stroke();
  }
  g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(-5, -89);
  g.quadraticCurveTo(0, -87, 5, -89);
  g.stroke();
  // the plaited beard
  g.beginPath();
  g.moveTo(-5.5, -77);
  g.lineTo(5.5, -77);
  g.lineTo(3.6, -62);
  g.lineTo(-3.6, -62);
  g.closePath();
  fillStroke(g, BLUE, 1.5);
  // the cobra
  g.beginPath();
  g.moveTo(-3, -119);
  g.quadraticCurveTo(-7, -131, 0, -133);
  g.quadraticCurveTo(7, -131, 3, -119);
  g.closePath();
  fillStroke(g, GOLD_LIGHT, 1.5);
  // crook and flail, crossed
  g.lineCap = 'round';
  for (const [wide, colour] of [[7.5, INK], [4.6, GOLD_LIGHT]]) {
    g.strokeStyle = colour;
    g.lineWidth = wide;
    g.beginPath();
    g.moveTo(-20, -38);
    g.lineTo(18, -64);
    g.quadraticCurveTo(28, -72, 30, -62);
    g.moveTo(20, -38);
    g.lineTo(-22, -68);
    g.stroke();
  }
  for (const [x, y] of [[-33, -60], [-29, -55], [-25, -51]]) {
    g.beginPath();
    g.moveTo(-22, -68);
    g.lineTo(x, y);
    g.strokeStyle = BLUE;
    g.lineWidth = 3;
    g.stroke();
  }
}

function drawTomb(ctx, dpr, r, body) {
  const { age, u } = r;
  const floor = u.y + FEET;
  const rise = smooth(span(age, 0.25, 1.0));
  const close = span(age, 1.05, 1.5);
  const sink = span(age, 2.0, 3.15) ** 1.6;
  const big = K * 1.18;
  const at = (dy = 0) => ctx.setTransform(dpr * big, 0, 0, dpr * big, u.x * dpr, (floor + dy * K) * dpr);
  // (nothing below the sand is seen)
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.beginPath();
  ctx.rect(u.x - 80, floor - 150, 160, 150 + 1);
  ctx.clip();
  const down = sink * 172;
  if (rise > 0) {
    at((1 - rise) * 172 + down);
    coffinCase(ctx);
  }
  if (close < 1) {
    // he stands in it a moment, and goes down with it
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    body({ ...u, y: u.y + down * K });
  }
  if (close > 0) {
    at(-190 * (1 - close * close) + down);
    ctx.globalAlpha = span(age, 1.05, 1.2);
    coffinLid(ctx);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // sand heaped round its foot, and thrown up as it moves
  const heap = smooth(span(age, 0.2, 0.45)) * (1 - span(age, 3.15, 3.6));
  cloud(ctx, u.x, floor + 1, 29, 8, SAND.body, 0.9 * heap);
  cloud(ctx, u.x, floor, 20, 5, SAND.light, 0.9 * heap);
  // dust puffing out as the lid shuts
  const shut = span(age, 1.5, 2.1);
  if (shut > 0 && shut < 1) {
    for (let n = 0; n < 8; n++) {
      const a = (n / 8) * TAU + 0.3;
      const far = 12 + 20 * (1 - (1 - shut) ** 2);
      cloud(ctx, u.x + Math.cos(a) * far, floor - 3 + Math.sin(a) * far * 0.4, 7, 5, n % 2 ? SAND.light : SAND.pale, 0.8 * (1 - shut));
    }
  }
  // gold catching the light
  const gleam = span(age, 1.5, 2.2);
  if (gleam > 0 && gleam < 1) {
    for (const [x, y, late] of [[-10, -36, 0], [11, -26, 0.2], [2, -44, 0.4]]) {
      const q = span(gleam, late, late + 0.6);
      const size = Math.sin(q * Math.PI) * 4.6;
      if (size <= 0.2) continue;
      ctx.fillStyle = '#fff6cc';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        const far = i % 2 ? size * 0.24 : size;
        ctx.lineTo(u.x + x + Math.cos(a) * far, floor + y + Math.sin(a) * far);
      }
      ctx.closePath();
      ctx.fill();
    }
  }
}

// ---------------------------------------------------------------- the sunrise
const ASH = '122, 116, 128';
const ASH_DARK = '74, 68, 82';

function drawSun(ctx, dpr, sprites, r, body) {
  const { age, u } = r;
  const floor = u.y + FEET;
  const flat = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const light = smooth(span(age, 0, 0.4)) * (1 - smooth(span(age, 2.3, 3.0)));
  const burn = smooth(span(age, 0.55, 1.75)); // (how far down him it has eaten)
  const fade = 1 - span(age, r.life - 0.6, r.life);
  const tall = 40;
  const line = floor - tall + burn * tall;
  flat();
  // what is left of him
  if (burn < 1) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(u.x - 70, line, 140, 90);
    ctx.clip();
    body({ ...u, tilt: 0.001 });
    ctx.restore();
    flat();
  }
  // embers along where he is burning away
  if (burn > 0 && burn < 1) {
    cloud(ctx, u.x, line, 15, 4.5, '255, 150, 60', 0.85);
    cloud(ctx, u.x, line, 9, 2.6, '255, 236, 150', 0.95);
  }
  // smoke, and flakes of ash drifting off him
  for (let n = 0; n < 9; n++) {
    const q = span(age, 0.3 + n * 0.14, 1.4 + n * 0.14);
    if (q <= 0 || q >= 1) continue;
    const from = floor - tall * (1 - smooth(span(0.3 + n * 0.14, 0.55, 1.75))) - 6;
    cloud(ctx, u.x + (hash(n) - 0.5) * 18 + q * 9, from - q * 26, 4 + q * 6, 4 + q * 6, ASH, 0.55 * Math.sin(q * Math.PI));
  }
  for (let n = 0; n < 34; n++) {
    const born = 0.55 + hash(n + 20) * 1.15;
    const q = span(age, born, born + 0.9);
    if (q <= 0 || q >= 1) continue;
    const y = floor - tall * (1 - smooth(span(born, 0.55, 1.75)));
    const size = 0.8 + hash(n + 21) * 1.2;
    ctx.fillStyle = `rgba(${n % 4 ? ASH_DARK : '255, 150, 60'}, ${1 - q})`;
    ctx.fillRect(u.x + (hash(n + 22) - 0.5) * 20 + q * (6 + hash(n + 23) * 14), y - q * (8 + hash(n + 24) * 16), size, size);
  }
  // the heap of ash, and his scepter fallen across it
  if (burn > 0) {
    const s = sprites.kingdracula;
    if (s && s.scepter) {
      const fall = span(age, 0.9, 1.5) ** 2;
      ctx.save();
      ctx.globalAlpha = fade * span(age, 0.8, 1.0);
      ctx.setTransform(dpr, 0, 0, dpr, (u.x + u.facing * 9) * dpr, (lerp(floor - 8, floor - 1, fall)) * dpr);
      ctx.rotate(u.facing * (0.1 + 1.42 * fall));
      drawLayer(ctx, s.scepter);
      ctx.restore();
      flat();
    }
    ctx.globalAlpha = fade;
    cloud(ctx, u.x, floor - 1, 17 * burn, 6 * burn, ASH_DARK, 0.9);
    ctx.beginPath();
    ctx.moveTo(u.x - 12 * burn, floor + 1);
    ctx.quadraticCurveTo(u.x - 4 * burn, floor - 10 * burn, u.x + 1, floor - 8 * burn);
    ctx.quadraticCurveTo(u.x + 7 * burn, floor - 6 * burn, u.x + 12 * burn, floor + 1);
    ctx.quadraticCurveTo(u.x, floor + 4 * burn, u.x - 12 * burn, floor + 1);
    ctx.fillStyle = '#8a8490';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.6;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // his bats, out of the ash and away
  for (let n = 0; n < 14; n++) {
    const q = span(age, 1.55 + hash(n + 40) * 0.45, 3.1 + hash(n + 41) * 0.5);
    if (q <= 0 || q >= 1) continue;
    const out = 1 - (1 - q) ** 2;
    const side = n % 2 ? 1 : -1;
    const x = u.x + side * out * (14 + hash(n + 42) * 62) + Math.sin(q * 9 + n) * 4;
    const y = floor - 6 - out * (26 + hash(n + 43) * 56) - q * q * 26;
    ctx.globalAlpha = 1 - span(q, 0.7, 1);
    drawBat(ctx, x, y, 0.5 + hash(n + 44) * 0.35, age * 26 + n * 2);
  }
  ctx.globalAlpha = 1;
  // the sunlight itself, over everything: wider toward the ground, falling on him from up and to one side
  if (light > 0.01) {
    for (const [wide, a] of [[1.35, 0.14], [1, 0.16], [0.6, 0.18]]) {
      const gr = ctx.createLinearGradient(u.x + 46, floor - 130, u.x, floor);
      gr.addColorStop(0, 'rgba(255, 214, 110, 0)');
      gr.addColorStop(0.45, `rgba(255, 214, 110, ${a * light})`);
      gr.addColorStop(1, `rgba(255, 226, 130, ${a * 1.6 * light})`);
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.moveTo(u.x + 46 - 9 * wide, floor - 130);
      ctx.lineTo(u.x + 46 + 9 * wide, floor - 130);
      ctx.lineTo(u.x + 22 * wide, floor + 1);
      ctx.ellipse(u.x, floor + 1, 22 * wide, 7 * wide, 0, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
    }
  }
}

export function drawRite(ctx, dpr, sprites, r, body) {
  ctx.save();
  if (r.kind === 'tomb') drawTomb(ctx, dpr, r, body);
  else drawSun(ctx, dpr, sprites, r, body);
  ctx.restore();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
