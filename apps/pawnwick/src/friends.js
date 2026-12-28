// Your friends list, at the top of Play a Friend: who is online, requests, and challenges. It only works for people
// with an account, and only once the server has the friend routes (server/worker.js).

const EVERY = 15000; // how often to look for requests and challenges while the game is in sight

const PROBLEMS = {
  'no-player': 'Nobody has that name.',
  'bad-name': 'Nobody has that name.',
  yourself: 'That is you!',
  already: 'That name is already on your list.',
  'full-list': 'A friends list holds 100 names, and one of you is full.',
  'not-friends': 'You are not on each other’s list any more.',
  network: 'Cannot reach the server.',
};

/* host: { escape, timeLabel, challenge() -> { code, tc } or null, busy(), join(code), notice(text), count(requests) } */
export function createFriends(backend, host) {
  const $ = (selector) => document.querySelector(selector);
  let user = '';
  let list = null; // what the server last said
  let missing = false; // the server has not been updated yet
  let offline = false;
  let note = ''; // the answer to the last thing you did
  let timer = 0;
  let turn = 0; // only the newest look at the list counts
  let removing = ''; // the friend whose × has been pressed once
  let card = null; // the challenge being shown
  const answered = new Set(); // challenges already accepted or turned down
  let drawn = '';

  const button = (action, name, label, look = '', off = '') => `<button type="button" data-friend="${action}" data-name="${host.escape(name)}"${look ? ` class="${look}"` : ''}${off}>${label}</button>`;
  const row = (name, state, buttons, dot = '') => `<li>${dot}<span class="friend-who"><b>${host.escape(name)}</b><small>${state}</small></span>${buttons}</li>`;

  function lists() {
    if (!list) return '';
    const rows = [
      ...list.asked.map((name) => row(name, 'Wants to be friends', button('accept', name, 'Accept', 'primary') + button('remove', name, 'No'))),
      // Whoever can be challenged comes first.
      ...[...list.friends].sort((a, b) => b.online - a.online).map((friend) => row(friend.name, friend.online ? 'Online' : 'Offline',
        button('challenge', friend.name, 'Challenge', 'primary', friend.online ? '' : ' disabled')
          + button('forget', friend.name, removing === friend.name ? 'Remove?' : '×', 'plain', ` title="Remove friend" aria-label="Remove ${host.escape(friend.name)}"`),
        `<i class="friend-dot${friend.online ? ' on' : ''}"></i>`)),
      ...list.sent.map((name) => row(name, 'Has not answered yet', button('remove', name, 'Cancel'))),
    ];
    return rows.length ? `<ul class="friend-list">${rows.join('')}</ul>` : '<p>Add someone by the name on their account.</p>';
  }

  function render() {
    const box = $('#friends-box');
    const working = !!user && !missing;
    $('#friends-login').hidden = !!user;
    $('#friend-add').hidden = !working;
    let text = note;
    if (!user) text = 'Log in to keep a friends list.';
    else if (missing) text = 'Friends are not switched on yet.';
    else if (!text && offline) text = PROBLEMS.network;
    else if (!text && !list) text = 'Looking…';
    $('#friends-note').textContent = text;
    const html = working ? lists() : '';
    // Only redrawn when something changed, so a button is not swapped out from under a finger.
    if (html !== drawn) $('#friends-lists').innerHTML = drawn = html;
    box.hidden = false;
    host.count(working && list ? list.asked.length : 0);
    showCard();
  }

  function showCard() {
    const el = $('#invite-card');
    card = (user && list?.invites.find((invite) => !answered.has(invite.code))) || null;
    el.hidden = !card;
    if (!card) return;
    $('#invite-text').innerHTML = `<b>${host.escape(card.name)}</b> challenges you · ${host.escape(host.timeLabel(card.tc))}`;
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
    if (action === 'challenge') challenge(name);
    else act(action === 'forget' ? 'remove' : action, name);
  });

  $('#friend-add').addEventListener('submit', async (event) => {
    event.preventDefault();
    const input = $('#friend-name');
    const name = input.value.trim();
    if (!name) return;
    if (await act('add', name)) input.value = '';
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
      missing = false;
      offline = false;
      note = '';
      removing = '';
      turn++;
      clearTimeout(timer);
      render();
      if (user) poll();
    },
    // Play a Friend was opened.
    show() {
      note = '';
      removing = '';
      render();
      poll();
    },
  };
}
