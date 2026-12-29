// Draws the board and lets a player pick pieces up (click or drag) and scribble arrows with the right button.

import { pieceSVG, pieceName, duckSVG, snailSVG, potatoSVG } from './pieces.js?v=111';
import { sqName } from './rules.js?v=111';

export class BoardView {
  constructor(root, { onMove, onIllegal, onRightClick }) {
    this.onMove = onMove;
    this.onIllegal = onIllegal;
    this.onRightClick = onRightClick;
    this.flipped = false;
    this.targets = new Map();
    this.selected = -1;
    this.position = null;
    this.drawnArrows = new Set();
    this.drawnSquares = new Set();
    this.sprites = new Map();

    root.classList.add('board-wrap');
    root.innerHTML = '<div class="board"><div class="squares"></div><div class="ranks"></div><div class="files"></div><div class="pieces"></div><svg class="arrows" viewBox="0 0 8 8"></svg><div class="fx"></div><div class="badge" hidden></div></div>';
    this.root = root;
    this.board = root.querySelector('.board');
    this.ranks = root.querySelector('.ranks');
    this.files = root.querySelector('.files');
    this.pieces = root.querySelector('.pieces');
    this.arrows = root.querySelector('.arrows');
    this.badge = root.querySelector('.badge');
    this.fx = root.querySelector('.fx');
    this.cells = [];
    const squares = root.querySelector('.squares');
    for (let i = 0; i < 64; i++) {
      const cell = document.createElement('div');
      squares.append(cell);
      this.cells.push(cell);
    }
    this.listen();
  }

  // Screen column and row (0 is top-left) for a square, and back again.
  place(sq) {
    const file = sq & 7, rank = sq >> 4;
    return this.flipped ? [7 - file, rank] : [file, 7 - rank];
  }

  square(col, row) {
    return this.flipped ? row * 16 + (7 - col) : (7 - row) * 16 + col;
  }

  /* position: { board, flipped, key, last: [from, to], targets: Map(from -> Map(to -> isCapture)), dots,
     marks: { square: class }, arrows: [{ from, to, color }], badge: { sq, sign, color }, slide: [[from, to]] } */
  show(position) {
    const keep = this.selected;
    if (this.position?.key !== position.key) {
      this.drawnArrows.clear();
      this.drawnSquares.clear();
    }
    this.position = position;
    this.flipped = !!position.flipped;
    this.targets = position.targets || new Map();
    this.selected = this.targets.has(keep) ? keep : -1;
    this.drag = null;

    this.ranks.innerHTML = [...Array(8).keys()].map((row) => `<span>${this.flipped ? row + 1 : 8 - row}</span>`).join('');
    this.files.innerHTML = [...Array(8).keys()].map((col) => `<span>${'abcdefgh'[this.flipped ? 7 - col : col]}</span>`).join('');

    this.pieces.textContent = '';
    this.sprites = new Map();
    for (let rank = 0; rank < 8; rank++) {
      for (let file = 0; file < 8; file++) {
        const sq = rank * 16 + file;
        const piece = position.board[sq];
        if (!piece) continue;
        const el = document.createElement('div');
        el.className = 'sprite';
        el.title = `${pieceName(piece)} on ${sqName(sq)}`;
        el.innerHTML = pieceSVG(piece);
        // The jester about to move wears a small picture of what it is copying.
        const { mimic } = position;
        if (mimic?.type && (piece & 7) === 7 && piece >> 3 === mimic.color) {
          const copied = mimic.type | (mimic.color << 3);
          el.innerHTML += `<span class="mimic">${pieceSVG(copied)}</span>`;
          el.title += `, moving like a ${pieceName(copied).split(' ')[1]}`;
        }
        if (position.potato?.sq === sq) {
          const { left } = position.potato;
          el.innerHTML += `<span class="spud">${potatoSVG(false)}<b class="${left <= 2 ? 'now' : ''}">${left}</b></span>`;
          el.title += `, holding the potato: ${left} ${left === 1 ? 'move' : 'moves'} left`;
        }
        if (position.frozen?.includes(sq)) {
          el.classList.add('frozen');
          el.title += ', frozen';
        }
        this.moveSprite(el, sq);
        this.pieces.append(el);
        this.sprites.set(sq, el);
      }
    }

    if (position.duck >= 0) {
      const el = document.createElement('div');
      el.className = 'sprite duck';
      el.title = `Duck on ${sqName(position.duck)}`;
      el.innerHTML = duckSVG();
      this.moveSprite(el, position.duck);
      this.pieces.append(el);
      this.sprites.set(position.duck, el);
    }

    // Snails are drawn apart from the pieces: they are not picked up, and each wears its countdown.
    for (const snail of position.snails || []) {
      const el = document.createElement('div');
      const [col] = this.place(snail.sq);
      const [kingCol] = this.place(snail.after);
      const second = snail.color === 1 && position.snails[0].sq === snail.sq;
      el.className = `sprite snail${kingCol < col ? ' leftward' : ''}${second ? ' second' : ''}`;
      el.title = `${snail.color ? 'Black' : 'White'} snail on ${sqName(snail.sq)}, crawls in ${snail.count} ${snail.count === 1 ? 'move' : 'moves'}`;
      el.innerHTML = `${snailSVG(snail.color)}<span class="snail-count${snail.count === 1 ? ' now' : ''}">${snail.count}</span>`;
      const moving = snail.from !== undefined && snail.from !== snail.sq;
      this.moveSprite(el, moving ? snail.from : snail.sq);
      this.pieces.append(el);
      if (!moving) continue;
      el.getBoundingClientRect();
      el.classList.add('sliding');
      this.moveSprite(el, snail.sq);
    }

    if (position.boom) this.burst(position.boom);

    for (const [from, to] of position.slide || []) {
      const el = this.sprites.get(to);
      if (!el) continue;
      this.moveSprite(el, from);
      el.getBoundingClientRect(); // make the browser register the start point
      el.classList.add('sliding');
      this.moveSprite(el, to);
    }
    this.mark();
    this.drawArrows();
    this.drawBadge();
  }

  drawBadge() {
    const badge = this.position.badge;
    this.badge.hidden = !badge;
    if (badge) {
      const [col, row] = this.place(badge.sq);
      this.badge.style.left = `${Math.min(col + 0.72, 7.62) * 12.5}%`;
      this.badge.style.top = `${Math.max(row - 0.14, 0) * 12.5}%`;
      this.badge.style.background = badge.color;
      this.badge.textContent = badge.sign;
    }
  }

  /* A potato going off over `blast`, a list of [square, piece] with its holder first: a flash and a ring, a cartoon
     cloud, bits of potato, and every piece it caught thrown clear. It has its own layer, so a redraw does not cut it
     short. Everything is placed in squares from the middle of the blast. */
  burst(blast) {
    const [col, row] = this.place(blast[0][0]);
    const el = document.createElement('div');
    el.className = 'boom';
    el.style.left = `${col * 12.5}%`;
    el.style.top = `${row * 12.5}%`;
    const fly = (name, art, x, y, dx, dy, spin) => `<span class="${name}" style="--x: ${x * 100}%; --y: ${y * 100}%; --dx: ${dx * 100}%; --dy: ${dy * 100}%; --spin: ${spin}deg">${art}</span>`;
    const caught = blast.map(([sq, piece], i) => {
      const [c, r] = this.place(sq);
      const x = c - col, y = r - row;
      // The holder goes straight up; the rest are thrown away from it.
      return i ? fly('flung', pieceSVG(piece), x, y, x * 2.4, y * 2.4 - 0.4, (x || y) > 0 ? 540 : -540)
        : fly('flung', pieceSVG(piece), 0, 0, 0.3, -3.4, 720);
    }).join('');
    const bits = [[0, 3], [47, 2.4], [92, 3.2], [133, 2.6], [181, 2.9], [228, 3.3], [271, 2.3], [318, 3]].map(([angle, reach], i) => {
      const turn = (angle * Math.PI) / 180;
      return fly('bit', potatoSVG(false), 0, 0, Math.cos(turn) * reach, Math.sin(turn) * reach, i % 2 ? 620 : -620);
    }).join('');
    // The cloud is drawn like the pieces are: all the outlines first, so the puffs melt into one shape.
    const puffs = (list) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
    const outer = [[50, 50, 27], [27, 40, 16], [48, 23, 17], [73, 34, 18], [78, 60, 16], [60, 77, 17], [33, 72, 16], [22, 58, 13]];
    const inner = [[50, 51, 19], [37, 42, 11], [55, 35, 11], [65, 52, 12], [53, 66, 11], [38, 62, 10]];
    const cloud = `<svg class="cloud" viewBox="0 0 100 100"><g class="rim">${puffs(outer)}</g><g class="heat">${puffs(outer)}</g><g class="core">${puffs(inner)}</g></svg>`;
    el.innerHTML = `<i class="scorch"></i><i class="flash"></i><i class="ring"></i><i class="ring late"></i>${cloud}${bits}${caught}<b class="word">BOOM!</b>`;
    this.fx.append(el);
    setTimeout(() => el.remove(), 2200);
    this.board.classList.remove('jolt');
    this.board.getBoundingClientRect();
    this.board.classList.add('jolt');
    setTimeout(() => this.board.classList.remove('jolt'), 500);
  }

  moveSprite(el, sq) {
    const [col, row] = this.place(sq);
    el.style.transform = `translate(${col * 100}%, ${row * 100}%)`;
  }

  mark() {
    const { last = [], marks = {}, dots = true } = this.position;
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const sq = this.square(col, row);
        let name = (col + row) % 2 ? 'sq dark' : 'sq light';
        if (last.includes(sq)) name += ' last';
        if (marks[sq]) name += ` ${marks[sq]}`;
        if (this.drawnSquares.has(sq)) name += ' drawn';
        if (sq === this.selected) name += ' selected';
        const to = this.targets.get(this.selected);
        if (dots && to && to.has(sq)) name += to.get(sq) ? ' ring' : ' dot';
        if (this.targets.has(sq)) name += ' movable';
        this.cells[row * 8 + col].className = name;
      }
    }
  }

  flash(sq) {
    const [col, row] = this.place(sq);
    const cell = this.cells[row * 8 + col];
    cell.classList.remove('flash');
    cell.getBoundingClientRect();
    cell.classList.add('flash');
    setTimeout(() => cell.classList.remove('flash'), 900);
  }

  drawArrows() {
    const list = [...(this.position.arrows || [])];
    for (const key of this.drawnArrows) {
      const [from, to] = key.split('-').map(Number);
      list.push({ from, to, color: '#e4579b' });
    }
    this.arrows.innerHTML = list.map(({ from, to, color }) => {
      const [ax, ay] = this.place(from).map((v) => v + 0.5);
      const [bx, by] = this.place(to).map((v) => v + 0.5);
      const dx = bx - ax, dy = by - ay;
      // A knight's arrow turns the corner, long side first.
      const bent = Math.abs(dx * dy) === 2;
      const cx = bent ? (Math.abs(dx) === 2 ? bx : ax) : ax;
      const cy = bent ? (Math.abs(dy) === 2 ? by : ay) : ay;
      const angle = Math.atan2(by - cy, bx - cx);
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const sx = bent ? ax + Math.sign(cx - ax) * 0.3 : ax + cos * 0.3;
      const sy = bent ? ay + Math.sign(cy - ay) * 0.3 : ay + sin * 0.3;
      const hx = bx - cos * 0.42, hy = by - sin * 0.42;
      const head = `${bx},${by} ${hx - sin * 0.24},${hy + cos * 0.24} ${hx + sin * 0.24},${hy - cos * 0.24}`;
      return `<g fill="${color}" stroke="${color}" opacity="0.8"><polyline points="${sx},${sy} ${bent ? `${cx},${cy} ` : ''}${hx},${hy}" fill="none" stroke-width="0.17" stroke-linejoin="miter"/><polygon points="${head}" stroke="none"/></g>`;
    }).join('');
  }

  listen() {
    const squareAt = (event) => {
      const box = this.board.getBoundingClientRect();
      const col = Math.floor(((event.clientX - box.left) / box.width) * 8);
      const row = Math.floor(((event.clientY - box.top) / box.height) * 8);
      return col < 0 || col > 7 || row < 0 || row > 7 ? -1 : this.square(col, row);
    };
    const canGo = (from, to) => this.targets.get(from)?.has(to);
    const follow = (event) => {
      const box = this.board.getBoundingClientRect();
      const size = box.width / 8;
      this.drag.el.style.transform = `translate(${event.clientX - box.left - size / 2}px, ${event.clientY - box.top - size / 2}px)`;
    };
    let scribble = -1;

    this.board.addEventListener('contextmenu', (event) => event.preventDefault());

    this.board.addEventListener('pointerdown', (event) => {
      if (!this.position) return;
      event.preventDefault();
      const sq = squareAt(event);
      if (event.button === 2) {
        scribble = sq;
        return;
      }
      if (event.button > 0) return;
      if (this.drawnArrows.size || this.drawnSquares.size) {
        this.drawnArrows.clear();
        this.drawnSquares.clear();
        this.drawArrows();
      }
      if (canGo(this.selected, sq)) {
        const from = this.selected;
        this.selected = -1;
        this.mark();
        this.onMove(from, sq, false);
        return;
      }
      if (!this.targets.has(sq)) {
        this.onIllegal(this.selected >= 0, sq);
        this.selected = -1;
        this.mark();
        return;
      }
      const again = this.selected === sq;
      this.selected = sq;
      this.mark();
      const el = this.sprites.get(sq);
      if (!el) return;
      el.classList.remove('sliding');
      this.drag = { from: sq, el, again, x: event.clientX, y: event.clientY, moved: false };
      try {
        this.board.setPointerCapture(event.pointerId);
      } catch {
        // the pointer is already gone
      }
    });

    this.board.addEventListener('pointermove', (event) => {
      if (!this.drag) return;
      if (!this.drag.moved && Math.hypot(event.clientX - this.drag.x, event.clientY - this.drag.y) < 4) return;
      this.drag.moved = true;
      this.drag.el.classList.add('dragging');
      follow(event);
    });

    const drop = (event, cancelled) => {
      if (event.button === 2 && scribble >= 0) {
        const from = scribble;
        const to = squareAt(event);
        scribble = -1;
        if (to < 0 || this.onRightClick()) return;
        const set = from === to ? this.drawnSquares : this.drawnArrows;
        const key = from === to ? from : `${from}-${to}`;
        if (!set.delete(key)) set.add(key);
        this.mark();
        this.drawArrows();
        return;
      }
      const drag = this.drag;
      if (!drag) return;
      this.drag = null;
      drag.el.classList.remove('dragging');
      const sq = cancelled ? -1 : squareAt(event);
      if (drag.moved && canGo(drag.from, sq)) {
        this.selected = -1;
        this.moveSprite(drag.el, sq);
        this.mark();
        this.onMove(drag.from, sq, true);
        return;
      }
      this.moveSprite(drag.el, drag.from);
      if (drag.moved && sq >= 0 && sq !== drag.from) this.onIllegal(true, sq);
      if (!drag.moved && drag.again) this.selected = -1;
      this.mark();
    };
    this.board.addEventListener('pointerup', (event) => drop(event, false));
    this.board.addEventListener('pointercancel', (event) => drop(event, true));
  }
}
