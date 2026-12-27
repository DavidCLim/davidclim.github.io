// The boards you can play on. A board is its squares (see [data-board] in styles.css) and its set of pieces (see
// pieces.js). Which one you use is only how the game looks to you: whoever you play sees their own.

import { BOTS } from './bots.js?v=47';
import { COURSES } from './lessons.js?v=47';

export const BOARDS = [
  { id: 'default', name: 'Default', about: 'Teal and cream, with the classic pieces.' },
  { id: 'school', name: 'Schoolhouse', about: 'Chalkboard green and cream, with pieces shaped like geometry blocks.', lessons: true, goal: 'Finish all the lessons' },
  { id: 'ancient', name: 'Ancient Board', about: 'Light and dark brown, with a prehistoric touch.', beat: 'dino', goal: 'Beat the dino bots' },
];

// Whether a board is yours to use, and how far you are. `versus` is your score against each bot and `lessons` the
// ids of the lessons you have finished. `list` is what is asked for, one line each; `beaten` of `total` are done.
export function boardProgress(board, { versus, lessons } = {}) {
  if (board.lessons) {
    const done = new Set(lessons);
    const list = COURSES.map((course) => {
      const count = course.lessons.filter((lesson) => done.has(lesson.id)).length;
      return { name: course.name, done: count === course.lessons.length, note: `${count} of ${course.lessons.length}`, count, of: course.lessons.length };
    });
    const beaten = list.reduce((n, line) => n + line.count, 0);
    const total = list.reduce((n, line) => n + line.of, 0);
    return { open: beaten === total, total, beaten, list };
  }
  const need = board.beat ? Object.entries(BOTS).filter(([, bot]) => bot.group === board.beat).sort((a, b) => a[1].elo - b[1].elo) : [];
  const list = need.map(([id, bot]) => ({ name: bot.name, done: !!versus?.[id]?.w, note: versus?.[id]?.w ? 'Beaten' : `${bot.elo}` }));
  const beaten = list.filter((line) => line.done).length;
  return { open: beaten === list.length, total: list.length, beaten, list };
}

// The board to show: the one chosen, as long as it has been unlocked.
export const boardInUse = (chosen, record) => BOARDS.find((b) => b.id === chosen && boardProgress(b, record).open)?.id || 'default';
