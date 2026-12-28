// The boards you can play on. A board is its squares (see [data-board] in styles.css) and its set of pieces (see
// pieces.js). Which one you use is only how the game looks to you: whoever you play sees their own.

import { BOTS } from './bots.js?v=100';

const ALL = [
  { id: 'default', name: 'Default', about: 'Teal and cream, with the classic pieces.' },
  { id: 'ancient', name: 'Ancient Board', about: 'Light and dark brown, with a prehistoric touch.', beat: 'dino', goal: 'Beat the dino bots', gift: ['david'] },
  { id: 'alien', name: 'Alien Board', about: 'Deep space blue, with pieces from the mothership.', story: 'misunderstanding', last: 'Beat Admiral Pickering', goal: 'Finish Otherworldly' },
  { id: 'pirate', name: 'Pirate Board', about: 'Sail red and old parchment, with pieces off the ship.', story: 'allaboard', last: 'Beat Captain Maud', goal: 'Finish Overboard' },
  { id: 'frost', name: 'Frost Board', about: 'Ice blue and slate, with pieces out of the freezer.', story: 'defrosted', last: 'Beat King Ulf', goal: 'Finish Defrosted' },
  { id: 'impossible', name: 'Impossible Board', about: 'The classic squares, with the sharpest pieces there are.', bots: ['fish'], goal: 'Beat Fish' },
  // Switched off for now: take `off` away to bring it back. Its pieces and squares are still in place.
  { off: true, id: 'mechanical', name: 'Mechanical Board', about: 'Brass and slate, straight from the workshop.', beat: 'robot', goal: 'Beat the robot bots', gift: ['david'] },
];
export const BOARDS = ALL.filter((board) => !board.off);

// Whether a board is yours to use, and how far you are. `versus` is your score against each bot. `list` is what is
// asked for, one line each; `beaten` of `total` are done. A board can also be a gift to an account, by its name
// (`gift`, in small letters): only the logged-in account counts, as nobody else can have that name.
export function boardProgress(board, { versus, account, stories } = {}) {
  const given = !!account && !!board.gift?.includes(account.toLowerCase());
  // `beat` asks for a whole group of bots, `bots` for the ones named.
  const need = Object.entries(BOTS).filter(([id, bot]) => (board.beat && bot.group === board.beat) || board.bots?.includes(id)).sort((a, b) => a[1].elo - b[1].elo);
  const list = need.map(([id, bot]) => ({ name: bot.name, done: !!versus?.[id]?.w, note: versus?.[id]?.w ? 'Beaten' : `${bot.reveal?.elo ?? bot.elo}` }));
  // Others are the prize for reaching the end of a story.
  if (board.story) {
    const done = !!stories?.includes(board.story);
    list.push({ name: board.last, done, note: done ? 'Done' : 'Story' });
  }
  const beaten = list.filter((line) => line.done).length;
  return { open: given || beaten === list.length, given, total: list.length, beaten, list };
}

// The board to show: the one chosen, as long as it has been unlocked.
export const boardInUse = (chosen, record) => BOARDS.find((b) => b.id === chosen && boardProgress(b, record).open)?.id || 'default';
