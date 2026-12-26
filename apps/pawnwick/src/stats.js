// The Stats page: your picture and name, your record, the bots you have played and your lessons.

import { AVATARS, FLAGS, pictureSVG, setPicture, goodPicture } from './avatars.js?v=25';
import { BOTS, BOTS_ON } from './bots.js?v=25';
import { LESSONS } from './lessons.js?v=25';
import { pieceName } from './pieces.js?v=25';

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

  function render() {
    const { profile } = host;
    const all = totals(profile.bot, profile.online);
    $('#stats-face').innerHTML = AVATARS.you;
    $('#stats-name').value = profile.name;
    $('#stats-name').readOnly = $('#nickname').readOnly;
    renderPicker();

    $('#stats-numbers').innerHTML = [['Games', all.w + all.l + all.d], ['Wins', all.w], ['Win rate', winRate(all)], ['Best streak', profile.streak.best]]
      .map(([label, value]) => `<div><strong>${value}</strong><span>${label}</span></div>`).join('');
    $('#stats-record').innerHTML = [['Bots', profile.bot], ['Online', profile.online], ['Total', all]]
      .filter(([label]) => BOTS_ON || label !== 'Bots')
      .map(([label, t]) => `<tr><th scope="row">${label}</th><td>${t.w}</td><td>${t.l}</td><td>${t.d}</td><td>${winRate(t)}</td></tr>`).join('');
    $('#stats-streak').textContent = `Current win streak: ${profile.streak.now}`;

    const bots = Object.entries(BOTS).sort((a, b) => a[1].elo - b[1].elo);
    $('#stats-bots-box').hidden = !BOTS_ON;
    $('#stats-beaten').textContent = `${bots.filter(([id]) => profile.versus[id]?.w).length} of ${bots.length} beaten`;
    $('#stats-bots').innerHTML = bots.map(([id, bot]) => {
      const t = profile.versus[id];
      return `<li><span class="avatar">${AVATARS[id]}</span>
        <span class="bot-who"><b>${bot.name}</b> ${FLAGS[bot.flag]}<small>${bot.elo}</small></span>
        <span class="bot-score">${t ? `${t.w}W ${t.l}L ${t.d}D` : 'Not played'}</span></li>`;
    }).join('');

    const done = LESSONS.filter((l) => host.lessonsDone().includes(l.id)).length;
    $('#stats-lessons').textContent = `${done} of ${LESSONS.length} done`;
    $('#stats-bar').style.width = `${(100 * done) / LESSONS.length}%`;
  }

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
    // Forget the picture, for when an account's things are cleared off this device.
    reset: () => use(''),
  };
}
