// The Stats page: your picture and name, your record, the bots you have played and your lessons.

import { AVATARS, FLAGS, pictureSVG, setPicture, goodPicture } from './avatars.js?v=108';
import { ICONS } from './icons.js?v=108';
import { BOTS, BOTS_ON } from './bots.js?v=108';
import { LESSONS } from './lessons.js?v=108';
import { pieceName, pieceSVG } from './pieces.js?v=108';

const SIZE = 200; // a photo is kept as a small square

export const winRate = ({ w, l, d }) => (w + l + d ? `${Math.round((100 * w) / (w + l + d))}%` : '–');
export const totals = (a, b) => ({ w: a.w + b.w, l: a.l + b.l, d: a.d + b.d });

// Cuts the middle square out of a photo and shrinks it.
async function shrink(file) {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#fff';
  pen.fillRect(0, 0, SIZE, SIZE);
  pen.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  image.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}

/* host: { profile, lessonsDone, load, store, changed } */
export function createStats(host) {
  const $ = (selector) => document.querySelector(selector);
  let chosen = setPicture(host.load('pawns-picture', ''));

  function use(value) {
    chosen = setPicture(value);
    host.store('pawns-picture', chosen);
    $('#picture-error').textContent = '';
    render();
    host.changed();
  }

  function renderPicker() {
    const choice = (value, label) => `<button type="button" data-picture="${value}" title="${label}" aria-label="${label}" aria-pressed="${value === chosen}">
      <span class="avatar">${pictureSVG(value)}</span></button>`;
    $('#picture-choices').innerHTML = choice('', 'Plain')
      + [1, 2, 3, 4, 5, 6].map((type) => choice(`piece:${type}`, pieceName(type).replace('White ', ''))).join('')
      + (chosen.startsWith('data:') ? choice(chosen, 'Your photo') : '');
  }

  // A bar split into won, drawn and lost, with the counts under it.
  const PARTS = [['w', 'Won'], ['d', 'Drawn'], ['l', 'Lost']];
  const split = (t) => {
    const games = t.w + t.d + t.l;
    return `<div class="wdl" aria-hidden="true">${games ? PARTS.map(([k]) => `<i class="${k}" style="width:${(100 * t[k]) / games}%"></i>`).join('') : ''}</div>
      <p class="wdl-key">${PARTS.map(([k, label]) => `<span class="${k}">${t[k]} ${label}</span>`).join('')}</p>`;
  };

  function show(tab) {
    for (const button of document.querySelectorAll('#stats-tabs [data-tab]')) button.setAttribute('aria-pressed', String(button.dataset.tab === tab));
    for (const panel of document.querySelectorAll('.profile-page [data-panel]')) panel.hidden = panel.dataset.panel !== tab;
  }

  function render() {
    const { profile } = host;
    const all = totals(profile.bot, profile.online);
    const bots = Object.entries(BOTS).sort((a, b) => (a[1].group === 'engine') - (b[1].group === 'engine') || a[1].elo - b[1].elo);
    const beaten = bots.filter(([id]) => profile.versus[id]?.w).length;
    const done = LESSONS.filter((l) => host.lessonsDone().includes(l.id));
    const signedIn = $('#nickname').readOnly;

    $('#stats-face').innerHTML = AVATARS.you;
    $('#stats-name').value = profile.name;
    $('#stats-name').readOnly = signedIn;
    const games = all.w + all.l + all.d;
    $('#stats-status').textContent = `${signedIn ? 'Member' : 'Guest'} · ${games} ${games === 1 ? 'game' : 'games'} played`;
    renderPicker();

    $('#stats-cards').innerHTML = [['play', 'All games', all], ['bot', 'Against bots', profile.bot], ['online', 'Online', profile.online]]
      .filter(([icon]) => BOTS_ON || icon !== 'bot')
      .map(([icon, label, t]) => `<div class="box mode-card">
        <header data-tint="${icon}"><span class="ico">${ICONS[icon]}</span><h3>${label}</h3></header>
        <div class="mode-rate"><strong>${winRate(t)}</strong><span>win rate</span></div>
        ${split(t)}
      </div>`).join('');
    $('#stats-elo').textContent = profile.rating.now;
    $('#stats-elo-peak').textContent = profile.rating.peak;
    $('#stats-elo-games').textContent = profile.rating.games;
    $('#stats-streak-now').textContent = profile.streak.now;
    $('#stats-streak-best').textContent = profile.streak.best;

    $('#stats-strip-box').hidden = !BOTS_ON;
    document.querySelector('#stats-tabs [data-tab="bots"]').hidden = !BOTS_ON;
    $('#stats-beaten').textContent = `${beaten} of ${bots.length}`;
    $('#stats-strip').innerHTML = bots.map(([id, bot]) => {
      const won = !!profile.versus[id]?.w;
      return `<figure class="${won ? 'won' : ''}" title="${bot.name} ${id === 'engine' ? '' : bot.elo}${won ? ', beaten' : ''}">
        <span class="avatar">${AVATARS[id]}</span><figcaption>${bot.name}</figcaption></figure>`;
    }).join('');
    $('#stats-bots').innerHTML = bots.map(([id, bot]) => {
      const t = profile.versus[id];
      return `<li class="box">
        <div class="bot-id"><span class="avatar">${AVATARS[id]}</span>
          <span><b>${bot.name}</b> ${FLAGS[bot.flag]}<small>${id === 'engine' ? 'Any strength' : bot.elo}${t ? '' : ' · Not played'}</small></span></div>
        ${split(t || { w: 0, d: 0, l: 0 })}
      </li>`;
    }).join('');

    $('#stats-lessons').textContent = `${done.length} of ${LESSONS.length}`;
    $('#stats-bar').style.width = `${(100 * done.length) / LESSONS.length}%`;
    $('#stats-lesson-list').innerHTML = LESSONS.map((lesson) => {
      const finished = done.includes(lesson);
      return `<li class="box${finished ? ' done' : ''}"><span class="lesson-piece">${pieceSVG(lesson.piece)}</span>
        <span><b>${lesson.name}</b><small>${finished ? '✓ Done' : 'Not done yet'}</small></span></li>`;
    }).join('');
  }

  // The Friends tab needs a server to keep the lists on.
  $('#stats-tabs [data-tab="friends"]').hidden = !host.friends;

  $('#stats-tabs').addEventListener('click', (event) => {
    const button = event.target.closest('[data-tab]');
    if (button) show(button.dataset.tab);
  });
  $('#picture-change').addEventListener('click', () => {
    const panel = $('#picture-panel');
    panel.hidden = !panel.hidden;
    $('#picture-change').setAttribute('aria-expanded', String(!panel.hidden));
  });
  $('#picture-choices').addEventListener('click', (event) => {
    const button = event.target.closest('[data-picture]');
    if (button) use(button.dataset.picture);
  });
  $('#picture-upload').addEventListener('click', () => $('#picture-file').click());
  $('#picture-file').addEventListener('change', async (event) => {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;
    try {
      const small = goodPicture(await shrink(file));
      if (!small) throw new Error('not a picture');
      use(small);
    } catch {
      $('#picture-error').textContent = 'That file could not be used. Try a JPG or PNG photo.';
    }
  });

  return {
    render,
    open: (tab) => show(tab),
    // Forget the picture, for when an account's things are cleared off this device.
    reset: () => use(''),
  };
}
