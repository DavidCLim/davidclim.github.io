// Pantheon's looks: an egg like the rest under a horned gold war-mask with blazing eyes and a crest of feathers, a mane of
// pale fur, great round shoulder plates, and a jewelled sword of crystal planted beside him. (Art units: the egg is centred
// on the origin, y down. He is drawn 2.2 times the size, so his lines are thinner here to come out like everyone else's.)
import { TAU } from './config.js?v=656';
import { OUT } from './sprites.js?v=656';
import { eggBody } from './art_units.js?v=656';

const LINE = 1;
const FINE = 0.75;
const GOLD = '#f6c955';
const DEEP = '#b47a24';
const SHINE = '#ffeeb0';

const path = (g, points) => {
  g.beginPath();
  points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
  g.closePath();
};
const ink = (g, fill, width = LINE) => {
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = width;
  g.strokeStyle = OUT;
  g.stroke();
};
const gold = (g, top, bottom) => {
  const gr = g.createLinearGradient(0, top, 0, bottom);
  gr.addColorStop(0, SHINE);
  gr.addColorStop(0.35, GOLD);
  gr.addColorStop(1, DEEP);
  return gr;
};
const gem = (g, x, y, r, colour) => {
  path(g, [[x, y - r], [x + r * 0.8, y], [x, y + r], [x - r * 0.8, y]]);
  ink(g, colour, FINE);
  g.fillStyle = 'rgba(255, 255, 255, 0.85)';
  path(g, [[x, y - r * 0.62], [x + r * 0.2, y - r * 0.1], [x - r * 0.36, y]]);
  g.fill();
};

// the mane: tufts blown back behind him
export function drawPantheonMane(g) {
  const fur = g.createLinearGradient(-44, -18, 20, 22);
  fur.addColorStop(0, '#8d97d6');
  fur.addColorStop(0.6, '#c9d2fb');
  fur.addColorStop(1, '#eef1ff');
  for (const tufts of [
    [[-8, -17], [-23, -21], [-21, -13], [-35, -15], [-30, -8], [-42, -3], [-33, 1], [-44, 10], [-33, 9], [-40, 21], [-28, 16], [-29, 26], [-18, 18], [-6, 19]],
    [[8, -17], [23, -18], [21, -10], [31, -8], [24, -3], [30, 5], [21, 4], [23, 13], [10, 12]],
  ]) {
    path(g, tufts);
    ink(g, fur);
  }
  g.strokeStyle = '#7c86c4';
  g.lineWidth = FINE;
  g.beginPath();
  for (const [x0, y0, x1, y1] of [[-20, -9, -32, -10], [-24, -1, -37, 2], [-23, 8, -35, 13], [-21, 14, -27, 21], [19, -8, 26, -7], [18, 2, 24, 7]]) {
    g.moveTo(x0, y0);
    g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - 2, x1, y1);
  }
  g.stroke();
}

// one horn, sweeping out from the temple and up to an ivory point
function horn(g, side, cx) {
  const x = (v) => cx * 0.4 + side * v;
  const shape = () => {
    g.beginPath();
    g.moveTo(x(8), -20);
    g.bezierCurveTo(x(21), -32, x(33), -27, x(29), -46);
    g.bezierCurveTo(x(42), -34, x(35), -12, x(16), -9);
    g.closePath();
  };
  shape();
  ink(g, '#4a2752');
  g.save();
  shape();
  g.clip();
  g.fillStyle = '#f7e8c4';
  g.fillRect(x(0) - 45, -50, 90, 13.5);
  // gold rings round it, and the light along its top
  g.strokeStyle = GOLD;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x(19), -30);
  g.quadraticCurveTo(x(23), -18, x(20), -7);
  g.moveTo(x(26), -36);
  g.quadraticCurveTo(x(33), -28, x(38), -24);
  g.stroke();
  g.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(x(14), -23);
  g.bezierCurveTo(x(24), -28, x(31), -28, x(31), -38);
  g.stroke();
  g.restore();
  shape();
  g.lineWidth = LINE;
  g.strokeStyle = OUT;
  g.stroke();
}

export function drawPantheonBody(g, front, gz) {
  const cx = front ? 0 : 4.6;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  horn(g, -1, cx);
  horn(g, 1, cx);
  eggBody(g, '#4a9be8', '#271d66');
  // a breastplate of night sky, with gold closing round it from below
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 20.7, 23, 0, 0, TAU);
  g.clip();
  path(g, [[-24, 14], [cx - 11, 15.5], [cx, 23], [cx + 11, 15.5], [24, 14], [24, 26], [-24, 26]]);
  ink(g, gold(g, 13, 24), FINE);
  g.fillStyle = '#eafaff';
  for (const [x, y, r] of [[-12, 10, 1.4], [13, 11.5, 1.1], [-6.5, 14, 0.8], [8, 8.6, 0.8], [-16, 6, 0.7]]) {
    path(g, [[x, y - r * 1.6], [x + r * 0.35, y - r * 0.35], [x + r * 1.6, y], [x + r * 0.35, y + r * 0.35], [x, y + r * 1.6], [x - r * 0.35, y + r * 0.35], [x - r * 1.6, y], [x - r * 0.35, y - r * 0.35]]);
    g.fill();
  }
  g.restore();

  // the war-mask: a dome over the head, coming down to a point at the chin
  const mask = () => {
    g.beginPath();
    g.ellipse(0, 0, 21.3, 23.7, 0, Math.PI, TAU);
    g.lineTo(cx + 10, 4);
    g.lineTo(cx + 4, 12.6);
    g.lineTo(cx, 15);
    g.lineTo(cx - 4, 12.6);
    g.lineTo(cx - 10, 4);
    g.closePath();
  };
  mask();
  ink(g, gold(g, -23, 14));
  g.save();
  mask();
  g.clip();
  // the sides of it turn away from the light
  g.fillStyle = 'rgba(120, 70, 20, 0.3)';
  for (const side of [-1, 1]) {
    path(g, [[cx + side * 16, -13], [side * 26, -18], [side * 26, 6], [cx + side * 10, 4]]);
    g.fill();
  }
  g.restore();
  // plates and rivets
  g.strokeStyle = DEEP;
  g.lineWidth = FINE;
  g.beginPath();
  g.moveTo(cx, -22);
  g.lineTo(cx, -9);
  for (const side of [-1, 1]) {
    g.moveTo(cx + side * 16, -12);
    g.quadraticCurveTo(cx + side * 17, -2, cx + side * 10, 4);
    g.moveTo(cx + side * 4, -19.6);
    g.quadraticCurveTo(cx + side * 11, -18, cx + side * 15, -13);
  }
  g.stroke();
  // the eyes: deep sockets, a fire in each
  const look = gz ? gz[0] * 0.25 : 0;
  for (const side of [-1, 1]) {
    const eye = (grow) => path(g, [[cx + side * (2.2 - grow), -3 + grow * 0.3], [cx + side * (8 + grow * 0.2), -5.6 - grow], [cx + side * (14.6 + grow), -9.4 - grow], [cx + side * (13 + grow * 0.6), -1.6 + grow * 0.6], [cx + side * 7, 1.4 + grow]]);
    eye(1.3);
    g.fillStyle = '#35142a';
    g.fill();
    const glow = g.createRadialGradient(cx + side * 8, -3, 0, cx + side * 8, -3, 9.5);
    glow.addColorStop(0, 'rgba(255, 150, 30, 0.75)');
    glow.addColorStop(1, 'rgba(255, 90, 20, 0)');
    g.fillStyle = glow;
    g.beginPath();
    g.arc(cx + side * 8, -3, 9.5, 0, TAU);
    g.fill();
    eye(0);
    g.fillStyle = '#ff6a14';
    g.fill();
    path(g, [[cx + side * 4.4 + look, -2.6], [cx + side * 12.4 + look, -7.2], [cx + side * 11 + look, -2.2], [cx + side * 7 + look, -0.4]]);
    g.fillStyle = '#ffe766';
    g.fill();
    g.fillStyle = '#fffdf0';
    g.beginPath();
    g.ellipse(cx + side * 8.6 + look, -2.9, 1.7, 1.2, -side * 0.5, 0, TAU);
    g.fill();
  }
  // the heavy brow, drawn down to the bridge of the nose
  path(g, [[cx - 18, -13.6], [cx - 6, -11], [cx, -8], [cx + 6, -11], [cx + 18, -13.6], [cx + 14.6, -9.6], [cx + 5, -6.6], [cx, -2.4], [cx - 5, -6.6], [cx - 14.6, -9.6]]);
  ink(g, gold(g, -14, -2), FINE);
  // the long nose guard and the slits of the mouth
  path(g, [[cx - 2.2, -4], [cx + 2.2, -4], [cx + 1.3, 9], [cx, 11.2], [cx - 1.3, 9]]);
  ink(g, gold(g, -4, 11), FINE);
  g.strokeStyle = '#4a2416';
  g.lineWidth = 1;
  g.beginPath();
  for (const side of [-1, 1]) {
    for (const k of [0, 1]) {
      g.moveTo(cx + side * (3.6 + k * 2.4), 6.2 - k * 1.3);
      g.lineTo(cx + side * (3 + k * 2.2), 9.6 - k * 2);
    }
  }
  g.stroke();

  // the crest: feathers of gold fanned up from the forehead
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx + side * 1.5, -17);
    g.quadraticCurveTo(cx + side * 12, -21, cx + side * 14.5, -33);
    g.quadraticCurveTo(cx + side * 9, -29, cx + side * 8, -30.5);
    g.quadraticCurveTo(cx + side * 6, -26, cx, -22);
    g.closePath();
    ink(g, gold(g, -33, -17), FINE);
  }
  g.beginPath();
  g.moveTo(cx - 3.4, -16);
  g.quadraticCurveTo(cx - 5.6, -28, cx, -38);
  g.quadraticCurveTo(cx + 5.6, -28, cx + 3.4, -16);
  g.quadraticCurveTo(cx, -13.6, cx - 3.4, -16);
  g.closePath();
  ink(g, gold(g, -38, -14));
  g.strokeStyle = DEEP;
  g.lineWidth = FINE;
  g.beginPath();
  g.moveTo(cx, -34);
  g.lineTo(cx, -21);
  g.stroke();
  gem(g, cx, -17.2, 3, '#ff3f6c');

  // the shoulder plates, round and layered
  for (const side of [-1, 1]) {
    const x = side * 20.5;
    g.beginPath();
    g.ellipse(x, 10.5, 8.6, 7.4, side * 0.45, 0, TAU);
    ink(g, gold(g, 3, 18));
    g.beginPath();
    g.ellipse(x + side * 0.6, 10, 5, 4.4, side * 0.45, 0, TAU);
    ink(g, DEEP, FINE);
    g.beginPath();
    g.ellipse(x + side * 0.9, 9.8, 2.6, 2.3, side * 0.45, 0, TAU);
    ink(g, '#2a1b4a', FINE);
  }
  // a star on his breast with a blue stone in it
  const sx = cx;
  const sy = 18.4;
  const rays = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU - Math.PI / 2;
    const r = i % 2 ? 2.6 : 5;
    rays.push([sx + Math.cos(a) * r, sy + Math.sin(a) * r]);
  }
  path(g, rays);
  ink(g, '#e9edff', FINE);
  g.beginPath();
  g.arc(sx, sy, 2, 0, TAU);
  ink(g, '#3fc4ff', FINE);
}

// The sword, stood point down, his gauntlets folded on the grip. Origin: the middle of the crossguard
export function drawPantheonSword(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  // the light of the blade
  const halo = g.createRadialGradient(0, 11, 0, 0, 11, 13);
  halo.addColorStop(0, 'rgba(120, 225, 255, 0.55)');
  halo.addColorStop(1, 'rgba(150, 120, 255, 0)');
  g.fillStyle = halo;
  g.beginPath();
  g.ellipse(0, 11, 9, 14, 0, 0, TAU);
  g.fill();
  const blade = g.createLinearGradient(0, 2, 0, 22);
  blade.addColorStop(0, '#eafcff');
  blade.addColorStop(0.45, '#7fdcff');
  blade.addColorStop(1, '#a57cff');
  path(g, [[-4.8, 2], [-4, 15], [0, 22], [4, 15], [4.8, 2]]);
  ink(g, blade);
  g.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(0, 4);
  g.lineTo(0, 19);
  g.stroke();
  g.lineWidth = FINE;
  g.beginPath();
  g.moveTo(-3, 6);
  g.lineTo(0, 10);
  g.lineTo(3, 6);
  g.stroke();
  // the grip and its pommel
  g.beginPath();
  g.roundRect(-1.7, -13, 3.4, 11, 1);
  ink(g, '#7a3f52', FINE);
  g.beginPath();
  g.arc(0, -15, 3, 0, TAU);
  ink(g, gold(g, -18, -12), FINE);
  gem(g, 0, -15, 1.8, '#ff9a2e');
  // two dark gauntlets clasped about it, clawed in gold
  for (const [y, side] of [[-10, -1], [-6, 1]]) {
    g.beginPath();
    g.ellipse(side * 0.6, y, 4.4, 2.7, side * 0.2, 0, TAU);
    ink(g, '#2f2647', FINE);
    for (const k of [-1, 0, 1]) {
      path(g, [[side * 3.4, y - 0.9 + k * 1.5], [side * 6.6, y + k * 1.7], [side * 3.4, y + 0.9 + k * 1.5]]);
      ink(g, GOLD, 0.55);
    }
  }
  // the crossguard, swept like two wings, set with stones
  g.beginPath();
  g.moveTo(-14.5, -3.4);
  g.quadraticCurveTo(-8, -5.6, 0, -4);
  g.quadraticCurveTo(8, -5.6, 14.5, -3.4);
  g.quadraticCurveTo(10.4, 0, 10, 4.6);
  g.quadraticCurveTo(5, 1.6, 0, 5);
  g.quadraticCurveTo(-5, 1.6, -10, 4.6);
  g.quadraticCurveTo(-10.4, 0, -14.5, -3.4);
  g.closePath();
  ink(g, gold(g, -5, 5));
  gem(g, 0, 0, 3.4, '#ff3f6c');
  gem(g, -7.4, -1.4, 2, '#4fb4ff');
  gem(g, 7.4, -1.4, 2, '#53d67a');
}

// what falls from him: the crest off his mask
export function drawPantheonDrop(g) {
  g.scale(0.7, 0.7);
  g.translate(0, 22);
  path(g, [[-3, -14], [-13, -30], [-3, -24], [0, -37], [3, -24], [13, -30], [3, -14]]);
  ink(g, GOLD, 1.8);
  gem(g, 0, -17, 3.4, '#ff3f6c');
}
