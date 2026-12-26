// Draws a board and lets a player pick a piece and a square, by clicking or dragging.

import { pieceSVG, pieceName } from './pieces.js?v=1';
import { sqName } from './rules.js?v=1';

export class BoardView {
  constructor(root, { coords = false, onMove = null } = {}) {
    this.onMove = onMove;
    this.flipped = false;
    this.targets = new Map();
    this.selected = -1;
    this.position = null;

    root.classList.add('board-wrap');
    root.classList.toggle('with-coords', coords);
    root.innerHTML = '<div class="ranks"></div><div class="board"><div class="squares"></div><div class="pieces"></div></div><div class="files"></div>';
    this.ranks = root.querySelector('.ranks');
    this.files = root.querySelector('.files');
    this.board = root.querySelector('.board');
    this.squares = root.querySelector('.squares');
    this.pieces = root.querySelector('.pieces');
    this.cells = [];
    for (let i = 0; i < 64; i++) {
      const cell = document.createElement('div');
      this.squares.append(cell);
      this.cells.push(cell);
    }
    if (onMove) this.listen();
  }

  // Screen column and row (0 is top-left) for a square, and back again.
  place(sq) {
    const file = sq & 7, rank = sq >> 4;
    return this.flipped ? [7 - file, rank] : [file, 7 - rank];
  }

  square(col, row) {
    return this.flipped ? row * 16 + (7 - col) : (7 - row) * 16 + col;
  }

  cell(sq) {
    const [col, row] = this.place(sq);
    return this.cells[row * 8 + col];
  }

  /* position: { board, flipped, last: [from, to], check: square,
     targets: Map(from -> Map(to -> isCapture)), slide: [[from, to], ...] } */
  show(position) {
    this.position = position;
    this.flipped = !!position.flipped;
    this.targets = position.targets || new Map();
    this.selected = -1;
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
        this.moveSprite(el, sq);
        this.pieces.append(el);
        this.sprites.set(sq, el);
      }
    }

    for (const [from, to] of position.slide || []) {
      const el = this.sprites.get(to);
      if (!el) continue;
      this.moveSprite(el, from);
      el.getBoundingClientRect(); // make the browser register the start point
      el.classList.add('sliding');
      this.moveSprite(el, to);
    }
    this.mark();
  }

  moveSprite(el, sq) {
    const [col, row] = this.place(sq);
    el.style.transform = `translate(${col * 100}%, ${row * 100}%)`;
  }

  mark() {
    const { last = [], check = -1 } = this.position;
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const sq = this.square(col, row);
        let name = (col + row) % 2 ? 'sq dark' : 'sq light';
        if (last.includes(sq)) name += ' last';
        if (sq === check) name += ' check';
        if (sq === this.selected) name += ' selected';
        const to = this.targets.get(this.selected);
        if (to && to.has(sq)) name += to.get(sq) ? ' ring' : ' dot';
        if (this.targets.has(sq)) name += ' movable';
        this.cells[row * 8 + col].className = name;
      }
    }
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

    this.board.addEventListener('pointerdown', (event) => {
      if (event.button > 0 || !this.position) return;
      event.preventDefault();
      const sq = squareAt(event);
      if (canGo(this.selected, sq)) {
        const from = this.selected;
        this.selected = -1;
        this.mark();
        this.onMove(from, sq, false);
        return;
      }
      if (!this.targets.has(sq)) {
        this.selected = -1;
        this.mark();
        return;
      }
      const again = this.selected === sq;
      this.selected = sq;
      this.mark();
      const el = this.sprites.get(sq);
      el.classList.remove('sliding');
      this.drag = { from: sq, el, again, x: event.clientX, y: event.clientY, moved: false };
      this.board.setPointerCapture(event.pointerId);
    });

    this.board.addEventListener('pointermove', (event) => {
      if (!this.drag) return;
      if (!this.drag.moved && Math.hypot(event.clientX - this.drag.x, event.clientY - this.drag.y) < 4) return;
      this.drag.moved = true;
      this.drag.el.classList.add('dragging');
      follow(event);
    });

    const drop = (event, cancelled) => {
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
      if (!drag.moved && drag.again) this.selected = -1;
      this.mark();
    };
    this.board.addEventListener('pointerup', (event) => drop(event, false));
    this.board.addEventListener('pointercancel', (event) => drop(event, true));
  }
}
