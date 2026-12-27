// The boards you can play on. A board is its squares (see [data-board] in styles.css) and its set of pieces (see
// pieces.js). Which one you use is only how the game looks to you: whoever you play sees their own.

import { BOTS } from './bots.js?v=45';

export const BOARDS = [
  { id: 'default', name: 'Default', about: 'Teal and cream, with the classic pieces.' },
  { id: 'ancient', name: 'Ancient Board', about: 'Light and dark brown, with a prehistoric touch.', beat: 'dino' },
];

// Whether a board is yours to use. `versus` is your score against each bot; `beat` is a group of bots that all
// have to be beaten first.
export function boardProgress(board, versus) {
  const need = board.beat ? Object.entries(BOTS).filter(([, bot]) => bot.group === board.beat).sort((a, b) => a[1].elo - b[1].elo) : [];
  const list = need.map(([id, bot]) => ({ name: bot.name, done: !!versus?.[id]?.w }));
  const beaten = list.filter((bot) => bot.done).length;
  return { open: beaten === list.length, total: list.length, beaten, list };
}

// The board to show: the one chosen, as long as it has been unlocked.
export const boardInUse = (chosen, versus) => BOARDS.find((b) => b.id === chosen && boardProgress(b, versus).open)?.id || 'default';
