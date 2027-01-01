// Draws the board and lets a player pick pieces up (click or drag) and scribble arrows with the right button.

import { pieceSVG, pieceName, duckSVG, snailSVG, potatoSVG, raccoonSVG } from './pieces.js?v=134';
import { sqName } from './rules.js?v=134';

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
    this.motions = []; // slides and fades under way, see runMotions
    this.dropped = null; // where a dragged piece was let go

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

    const before = this.sprites;
    this.pieces.textContent = '';
    this.sprites = new Map();
    for (let rank = 0; rank < 8; rank++) {
      for (let file = 0; file < 8; file++) {
        const sq = rank * 16 + file;
        const piece = position.board[sq];
        if (!piece) continue;
        const el = document.createElement('div');
        el.className = 'sprite';
        el.dataset.piece = piece;
        el.title = `${pieceName(piece)} on ${sqName(sq)}`;
        el.innerHTML = pieceSVG(piece);
        // The jester about to move wears a small picture of what it is copying.
        const { mimic } = position;
        if (mimic?.type && (piece & 7) === 7 && ((piece >> 3) & 1) === mimic.color) {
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
        // What the raccoon has just given back pops up where it lands.
        if (position.back === sq) el.classList.add('popping');
        this.moveSprite(el, sq);
        this.pieces.append(el);
        this.sprites.set(sq, el);
      }
    }

    if (position.raccoon?.sq >= 0) {
      const el = document.createElement('div');
      el.className = `sprite raccoon${position.raccoon.fresh ? ' popping' : ''}`;
      el.title = `Raccoon on ${sqName(position.raccoon.sq)}`;
      el.innerHTML = raccoonSVG();
      this.moveSprite(el, position.raccoon.sq);
      this.pieces.append(el);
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

    if (position.slide?.length) this.startSlides(position, before);
    this.runMotions();
    this.settle();
    this.mark();
    this.drawArrows();
    this.drawBadge();
  }

  // Pieces glide unless animations are switched off, here or on the device.
  animates() {
    return !document.body.classList.contains('no-animate') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // A new move: note what has to glide, and keep hold of whatever it takes so that it can fade out underneath.
  startSlides(position, before) {
    this.motions = [];
    if (!this.animates()) return;
    const now = performance.now(), { slide, key } = position;
    for (const [from, to] of slide) {
      const [a, b] = this.place(from), [c, d] = this.place(to);
      // A longer journey takes a little longer.
      const time = Math.round(Math.min(360, 210 + 26 * Math.hypot(c - a, d - b)));
      this.motions.push({ from, to, start: now, time, key });
    }
    // Only a board that carries on from the last one has anything to take away: not a new game or puzzle.
    const squares = new Set([...before.keys(), ...this.sprites.keys()]);
    const changed = [...squares].filter((sq) => before.get(sq)?.dataset.piece !== this.sprites.get(sq)?.dataset.piece);
    if (changed.length > 4 || position.boom) return;
    const origins = new Set(slide.map(([from]) => from));
    const time = Math.max(...this.motions.map((m) => m.time));
    for (const [sq, el] of before) {
      const landedOn = slide.some(([, to]) => to === sq);
      if (!el.dataset.piece || origins.has(sq) || (this.sprites.has(sq) && !landedOn)) continue;
      el.className = 'sprite leaving';
      this.motions.push({ ghost: el, to: sq, start: now, time, key });
    }
  }

  // The board is often drawn again while a piece is still on its way. Each glide is picked up where it had got to,
  // so nothing jumps to the end.
  runMotions() {
    const now = performance.now();
    this.motions = this.motions.filter((m) => now - m.start < m.time && m.key === this.position.key);
    for (const m of this.motions) {
      let el, frames;
      if (m.ghost) {
        el = m.ghost;
        el.getAnimations().forEach((a) => a.cancel());
        this.moveSprite(el, m.to);
        this.pieces.prepend(el);
        // It stays put until the other piece is nearly there.
        frames = [{ opacity: 1 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }];
      } else {
        el = this.sprites.get(m.to);
        if (!el) continue;
        el.classList.add('sliding');
        frames = [{ transform: this.spot(m.from) }, { transform: this.spot(m.to) }];
      }
      const run = el.animate(frames, { duration: m.time, easing: m.ghost ? 'linear' : 'cubic-bezier(0.4, 0, 0.2, 1)', fill: m.ghost ? 'forwards' : 'none' });
      run.currentTime = now - m.start;
      run.onfinish = () => (m.ghost ? el.remove() : el.classList.remove('sliding'));
    }
  }

  // A piece let go on its new square eases into the middle of it.
  settle() {
    const { dropped } = this;
    this.dropped = null;
    const el = dropped && !this.position.slide?.length && this.sprites.get(dropped.sq);
    if (el) this.glide(el, dropped.at, dropped.sq, 100);
  }

  glide(el, start, sq, time) {
    if (this.animates()) el.animate([{ transform: start }, { transform: this.spot(sq) }], { duration: time, easing: 'ease-out' });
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

  /* A potato going off over `blast`, a list of [square, piece] with its holder first: a flash, one shockwave, and
     every piece it caught thrown up and out, towards the player. It has its own layer, so a redraw does not cut it
     short. Everything is placed in squares from the middle of the blast. */
  burst(blast) {
    const [col, row] = this.place(blast[0][0]);
    const el = document.createElement('div');
    el.className = 'boom';
    el.style.left = `${col * 12.5}%`;
    el.style.top = `${row * 12.5}%`;
    const caught = blast.map(([sq, piece], i) => {
      const [c, r] = this.place(sq);
      const x = c - col, y = r - row;
      // The holder goes straight up; the rest are thrown away from it.
      const [dx, dy] = i ? [x * 1.8, y * 1.8 - 0.5] : [0, -2.2];
      const spin = x > 0 || !i ? 300 : -300;
      return `<span class="flung" style="--x: ${x * 100}%; --y: ${y * 100}%; --dx: ${dx * 100}%; --dy: ${dy * 100}%; --spin: ${spin}deg">${pieceSVG(piece)}</span>`;
    }).join('');
    el.innerHTML = `<i class="flash"></i><i class="ring"></i>${caught}`;
    this.fx.append(el);
    setTimeout(() => el.remove(), 1200);
    this.board.classList.remove('jolt');
    this.board.getBoundingClientRect();
    this.board.classList.add('jolt');
    setTimeout(() => this.board.classList.remove('jolt'), 500);
  }

  spot(sq) {
    const [col, row] = this.place(sq);
    return `translate(${col * 100}%, ${row * 100}%)`;
  }

  moveSprite(el, sq) {
    el.style.transform = this.spot(sq);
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
        if (dots && to && to.has(sq)) name += to.get(sq) === 'fuse' ? ' fuse' : to.get(sq) ? ' ring' : ' dot';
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
      // Picked up mid-glide: it goes with the pointer from here.
      el.getAnimations().forEach((a) => a.cancel());
      this.motions = this.motions.filter((m) => m.to !== sq);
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
      const at = drag.el.style.transform;
      if (drag.moved && canGo(drag.from, sq)) {
        this.selected = -1;
        this.dropped = { sq, at };
        this.moveSprite(drag.el, sq);
        this.glide(drag.el, at, sq, 100);
        this.mark();
        this.onMove(drag.from, sq, true);
        return;
      }
      this.moveSprite(drag.el, drag.from);
      if (drag.moved) this.glide(drag.el, at, drag.from, 180);
      if (drag.moved && sq >= 0 && sq !== drag.from) this.onIllegal(true, sq);
      if (!drag.moved && drag.again) this.selected = -1;
      this.mark();
    };
    this.board.addEventListener('pointerup', (event) => drop(event, false));
    this.board.addEventListener('pointercancel', (event) => drop(event, true));
  }
}
