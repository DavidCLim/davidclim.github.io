// The Story tab: its chapters, act by act. The words and set-ups are in story-data.js.

import { AVATARS } from './avatars.js?v=68';
import { ACTS, CHAPTERS, NAMES } from './story-data.js?v=68';

export function createStory() {
  const $ = (selector) => document.querySelector(selector);

  function card(chapter, number) {
    const about = chapter.puzzles ? `${chapter.puzzles.length} puzzles from Priya` : `A game against ${NAMES[chapter.who]}`;
    return `<li class="chapter locked">
      <span class="avatar">${AVATARS[chapter.who]}</span>
      <span class="chapter-text"><small>Chapter ${number}</small><b>${chapter.title}</b><em>${about}</em></span>
      <span class="chapter-state">Opening soon</span>
    </li>`;
  }

  return {
    render() {
      $('#story-acts').innerHTML = ACTS.map((name, act) => `<section class="act"><h3>${name}</h3><ol>${CHAPTERS
        .map((chapter, i) => (chapter.act === act ? card(chapter, i + 1) : '')).join('')}</ol></section>`).join('');
    },
  };
}
