// Original line icons for the buttons.

const icon = (inner) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

export const ICONS = {
  play: icon('<path d="M8 5l11 7-11 7z"/>'),
  online: icon('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'),
  bot: icon('<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M9 13v1M15 13v1M9 17h6M2 13v3M22 13v3"/>'),
  people: icon('<circle cx="8" cy="8" r="3.5"/><circle cx="17" cy="9" r="3"/><path d="M2 20c0-4 3-6 6-6s6 2 6 6M15 14c4-1 7 2 7 6"/>'),
  settings: icon('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/>'),
  help: icon('<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1 .9-1 1.7M12 17h.01"/>'),
  flip: icon('<path d="M7 4v16M7 4L3 8M7 4l4 4M17 20V4M17 20l-4-4M17 20l4-4"/>'),
  focus: icon('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'),
  undo: icon('<path d="M9 7L4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2"/>'),
  resign: icon('<path d="M5 22V3M5 4h13l-3 4.5 3 4.5H5"/>'),
  abort: icon('<path d="M6 6l12 12M18 6L6 18"/>'),
  draw: icon('<path d="M5 9h14M5 15h14"/>'),
  hint: icon('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V15h7v-1.1A6 6 0 0 0 12 3z"/>'),
  time: icon('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>'),
  plus: icon('<path d="M12 5v14M5 12h14"/>'),
  link: icon('<path d="M10 14a4 4 0 0 0 6 .5l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5M14 10a4 4 0 0 0-6-.5l-3 3a4 4 0 0 0 5.7 5.7l1.500-1.5"/>'),
  copy: icon('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h9"/>'),
  again: icon('<path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4"/>'),
  review: icon('<circle cx="11" cy="11" r="7"/><path d="M16 16l5 5M8 11l2 2 4-4"/>'),
  first: icon('<path d="M6 5v14M19 5l-9 7 9 7z"/>'),
  prev: icon('<path d="M15 5l-9 7 9 7z"/>'),
  next: icon('<path d="M9 5l9 7-9 7z"/>'),
  last: icon('<path d="M18 5v14M5 5l9 7-9 7z"/>'),
  analysis: icon('<path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/>'),
  setup: icon('<path d="M4 20l4-1 11-11-3-3L5 16zM13 7l3 3"/>'),
  load: icon('<path d="M12 3v11M7 9l5 5 5-5M4 20h16"/>'),
  send: icon('<path d="M4 12l16-8-6 16-2-6z"/>'),
};
