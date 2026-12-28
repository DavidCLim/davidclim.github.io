// Friends, a tab of the Stats page: your list (who is online, their stats, challenges), every player there is, and
// the requests waiting for you. Also the challenge card in the top corner. It only works for people with an
// account, and only once the server has the friend routes (server/worker.js).

const EVERY = 15000; // how often to look for requests and challenges while the game is in sight

const PROBLEMS = {
  'no-player': 'Nobody has that username.',
  'bad-name': 'Nobody has that username.',
  yourself: 'That is you!',
  already: 'That name is already on your list, or you have asked them.',
  'full-list': 'A friends list holds 100 names, and one of you is full.',
  'not-friends': 'You are not on each other’s list any more.',
  network: 'Cannot reach the server.',
};

export const record = ({ w, l, d }) => `${w} won · ${l} lost · ${d} drawn`;

/* host: { escape, timeLabel, challenge() -> { code, tc } or null, busy(), join(code), notice(text), count(requests),
   lessons (how many there are) } */
export function createFriends(backend, host) {
  const $ = (selector) => document.querySelector(selector);
  const safe = host.escape;
  let user = '';
  let list = null; // what the server last said
  let everyone = null; // every player's name, once asked for
  let missing = false; // the server has not been updated at all
  let noPlayers = false; // it has friends, but not the list of players
  let offline = false;
  let view = 'friends'; // or 'all', or 'requests'
  let shown = ''; // the friend whose stats are open
  let note = ''; // the answer to the last thing you did
  let timer = 0;
  let turn = 0; // only the newest look at the list counts
  let removing = ''; // the friend whose × has been pressed once
  let card = null; // the challenge being shown
  const answered = new Set(); // challenges already accepted or turned down
  let drawn = '';

  const button = (action, name, label, look = '', off = '') => `<button type="button" data-friend="${action}" data-name="${safe(name)}"${look ? ` class="${look}"` : ''}${off}>${label}</button>`;
  const row = (name, state, buttons, dot = '', more = '') => `<li><div class="friend-row">${dot}<span class="friend-who"><b>${safe(name)}</b><small>${state}</small></span>${buttons}</div>${more}</li>`;
  const rows = (items, empty) => (items.length ? `<ul class="friend-list">${items.join('')}</ul>` : `<p class="friend-empty">${empty}</p>`);

  const figures = (s) => `<dl class="friend-stats">${[
    ['Online rating', s.rating.now], ['Best rating', s.rating.peak], ['Online', record(s.online)], ['Against bots', record(s.bot)],
    ['Best win streak', s.streak], ['Bots beaten', s.beaten], ['Lessons done', `${s.lessons} of ${host.lessons}`],
  ].map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>`;

  function friendRows() {
    // Whoever can be challenged comes first.
    const sorted = [...list.friends].sort((a, b) => b.online - a.online);
    return rows(sorted.map((friend) => {
      const s = friend.stats;
      const open = !!s && shown === friend.name;
      return row(friend.name, `${friend.online ? 'Online' : 'Offline'}${s ? ` · ${s.rating.now} Elo` : ''}`,
        (s ? button('stats', friend.name, 'Stats', '', ` aria-expanded="${open}"`) : '')
          + button('challenge', friend.name, 'Challenge', 'primary', friend.online ? '' : ' disabled')
          + button('forget', friend.name, removing === friend.name ? 'Remove?' : '×', 'plain', ` title="Remove friend" aria-label="Remove ${safe(friend.name)}"`),
        `<i class="friend-dot${friend.online ? ' on' : ''}"></i>`, open ? figures(s) : '');
    }), 'No friends yet. Send someone a request by their username.');
  }

  function playerRows() {
    if (noPlayers) return '<p class="friend-empty">The list of players is not switched on yet.</p>';
    if (!everyone) return '<p class="friend-empty">Looking…</p>';
    const friends = new Set(list.friends.map((friend) => friend.name));
    const asked = new Set(list.asked);
    const sent = new Set(list.sent);
    return rows(everyone.map((name) => {
      if (friends.has(name)) return row(name, 'Your friend', '');
      if (asked.has(name)) return row(name, 'Wants to be friends', button('accept', name, 'Accept', 'primary'));
      if (sent.has(name)) return row(name, 'Request sent', button('remove', name, 'Cancel'));
      return row(name, '', button('add', name, 'Add friend'));
    }), 'Nobody else has an account yet.');
  }

  function requestRows() {
    const incoming = rows(list.asked.map((name) => row(name, 'Wants to be friends', button('accept', name, 'Accept', 'primary') + button('remove', name, 'Decline'))), 'No requests.');
    const sent = list.sent.length ? `<h4>Sent by you</h4>${rows(list.sent.map((name) => row(name, 'Has not answered yet', button('remove', name, 'Cancel'))), '')}` : '';
    return incoming + sent;
  }

  function render() {
    const working = !!user && !missing;
    const waiting = working && list ? list.asked.length : 0;
    $('#friends-login').hidden = !!user;
    $('#friend-add').hidden = $('#friends-tabs').hidden = !working;
    for (const tab of document.querySelectorAll('[data-friends]')) tab.setAttribute('aria-pressed', String(tab.dataset.friends === view));
    let text = note;
    if (!user) text = 'Log in to add friends.';
    else if (missing) text = 'Friends are not switched on yet.';
    else if (!text && offline) text = PROBLEMS.network;
    else if (!text && !list) text = 'Looking…';
    $('#friends-note').textContent = text;
    const html = !working || !list ? '' : view === 'all' ? playerRows() : view === 'requests' ? requestRows() : friendRows();
    // Only redrawn when something changed, so a button is not swapped out from under a finger.
    if (html !== drawn) $('#friends-lists').innerHTML = drawn = html;
    host.count(waiting);
    showCard();
  }

  function showCard() {
    const el = $('#invite-card');
    card = (user && list?.invites.find((invite) => !answered.has(invite.code))) || null;
    el.hidden = !card;
    if (!card) return;
    $('#invite-text').innerHTML = `<b>${safe(card.name)}</b> challenges you · ${safe(host.timeLabel(card.tc))}`;
  }

  async function poll() {
    clearTimeout(timer);
    const run = ++turn;
    if (!user || missing) return;
    if (!document.hidden) {
      try {
        const answer = await backend.friends();
        if (run !== turn) return;
        list = answer;
        offline = false;
      } catch (error) {
        if (run !== turn) return;
        if (error.status === 404) missing = true;
        else offline = true;
      }
      render();
    }
    timer = setTimeout(poll, EVERY);
  }

  async function lookUpPlayers() {
    if (!user || missing || noPlayers) return;
    const asker = user;
    try {
      const answer = await backend.players();
      if (asker !== user) return;
      everyone = answer.players;
    } catch (error) {
      if (asker !== user) return;
      if (error.status === 404) noPlayers = true;
      else offline = true;
    }
    render();
  }

  async function act(action, name) {
    note = '';
    try {
      await backend.friend(action, name);
    } catch (error) {
      note = PROBLEMS[error.code] || 'That did not work. Try again.';
      render();
      return false;
    }
    await poll();
    return true;
  }

  async function challenge(name) {
    const game = host.challenge();
    if (!game) return;
    try {
      await backend.invite(name, game.code, game.tc);
      host.notice(`Challenge sent to ${name}.`);
    } catch (error) {
      host.notice(PROBLEMS[error.code] || 'The challenge did not send. Give them the code instead.');
    }
  }

  // The tab was opened.
  function show() {
    note = '';
    removing = '';
    render();
    poll();
    if (view === 'all') lookUpPlayers();
  }

  $('#friends-tabs').addEventListener('click', (event) => {
    const pressed = event.target.closest('[data-friends]');
    if (!pressed) return;
    view = pressed.dataset.friends;
    show();
  });

  $('#friends-lists').addEventListener('click', (event) => {
    const pressed = event.target.closest('[data-friend]');
    if (!pressed) return;
    const { friend: action, name } = pressed.dataset;
    // Removing takes two presses.
    if (action === 'forget' && removing !== name) {
      removing = name;
      render();
      return;
    }
    removing = '';
    if (action === 'stats') {
      shown = shown === name ? '' : name;
      render();
    } else if (action === 'challenge') challenge(name);
    else act(action === 'forget' ? 'remove' : action, name);
  });

  $('#friend-add').addEventListener('submit', async (event) => {
    event.preventDefault();
    const input = $('#friend-name');
    const name = input.value.trim();
    if (!name) return;
    if (await act('add', name)) {
      input.value = '';
      note = list?.friends.some((friend) => friend.name.toLowerCase() === name.toLowerCase()) ? `You and ${name} are friends.` : `Request sent to ${name}.`;
      render();
    }
  });

  function answer(accept) {
    if (!card) return;
    const { name, code } = card;
    if (accept && host.busy()) {
      $('#invite-text').textContent = 'Finish your game first, then press Accept.';
      return;
    }
    answered.add(code);
    backend.inviteDone(name).catch(() => {});
    showCard();
    if (accept) host.join(code);
  }
  $('#invite-yes').addEventListener('click', () => answer(true));
  $('#invite-no').addEventListener('click', () => answer(false));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });

  return {
    // Somebody logged in or out.
    who(name) {
      if (name === user) return;
      user = name;
      list = null;
      everyone = null;
      missing = false;
      noPlayers = false;
      offline = false;
      note = '';
      shown = '';
      removing = '';
      turn++;
      clearTimeout(timer);
      render();
      if (user) poll();
    },
    show,
  };
}
