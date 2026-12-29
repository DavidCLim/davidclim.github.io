// The sounds, made with the Web Audio API so there are no files to load.

let context = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

function audio() {
  if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
  if (context.state === 'suspended') context.resume();
  return context;
}

// Browsers only allow sound after the player has touched the page.
addEventListener('pointerdown', () => audio(), { once: true });

function tone(ctx, { type = 'sine', from, to = from, at = 0, length = 0.1, volume = 0.3 }) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const start = ctx.currentTime + at;
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + length + 0.02);
}

// A short burst of filtered noise: the "knock" of wood on wood.
function knock(ctx, { pitch, length, volume }) {
  const size = Math.floor(ctx.sampleRate * length);
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / size) ** 3;
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = buffer;
  filter.type = 'lowpass';
  filter.frequency.value = pitch;
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

const SOUNDS = {
  move(ctx) {
    knock(ctx, { pitch: 1800, length: 0.05, volume: 0.45 });
    tone(ctx, { from: 210, to: 140, length: 0.07, volume: 0.22 });
  },
  capture(ctx) {
    knock(ctx, { pitch: 2600, length: 0.09, volume: 0.85 });
    tone(ctx, { type: 'triangle', from: 150, to: 70, length: 0.14, volume: 0.45 });
  },
  boom(ctx) {
    knock(ctx, { pitch: 900, length: 0.5, volume: 0.9 });
    tone(ctx, { type: 'triangle', from: 110, to: 35, length: 0.45, volume: 0.5 });
  },
  check(ctx) {
    tone(ctx, { type: 'triangle', from: 880, length: 0.12, volume: 0.25 });
    tone(ctx, { type: 'triangle', from: 1320, at: 0.1, length: 0.28, volume: 0.22 });
  },
  promote(ctx) {
    tone(ctx, { type: 'triangle', from: 440, to: 880, length: 0.16, volume: 0.25 });
    tone(ctx, { type: 'triangle', from: 660, to: 1320, at: 0.09, length: 0.22, volume: 0.2 });
  },
  illegal(ctx) {
    tone(ctx, { type: 'square', from: 140, to: 110, length: 0.13, volume: 0.12 });
  },
  premove(ctx) {
    knock(ctx, { pitch: 3200, length: 0.03, volume: 0.3 });
  },
  lowtime(ctx) {
    for (let i = 0; i < 3; i++) tone(ctx, { from: 1000, at: i * 0.14, length: 0.08, volume: 0.25 });
  },
  chime(ctx) {
    tone(ctx, { from: 523, length: 0.16, volume: 0.22 });
    tone(ctx, { from: 784, at: 0.11, length: 0.34, volume: 0.22 });
  },
};

export function play(name) {
  if (muted) return;
  SOUNDS[name](audio());
}
