import { ICONS } from './icons.js?v=123';
import { freshRating, tidyRating } from './rating.js?v=123';
import { joinIds } from './story.js?v=123';

// Optional accounts. Everyone can play as a guest; an account gives you a name nobody else can have,
// and makes your record and lessons follow you from one device to another.

const EMPTY = () => ({ name: '', bot: { w: 0, l: 0, d: 0 }, online: { w: 0, l: 0, d: 0 }, versus: {}, streak: { now: 0, best: 0 }, rating: freshRating(), lessons: [] });

const count = (n) => (Number.isInteger(n) && n > 0 ? n : 0);
const tally = (t) => ({ w: count(t?.w), l: count(t?.l), d: count(t?.d) });

const scores = (v) => Object.fromEntries(Object.entries(v || {}).filter(([id]) => /^[a-z]{1,16}$/.test(id)).slice(0, 40).map(([id, t]) => [id, tally(t)]));
const streak = (s) => ({ now: count(s?.now), best: count(s?.best) });

// Whatever was stored, in the shape the game expects.
export const tidy = (data) => ({
  name: typeof data?.name === 'string' ? data.name.slice(0, 32) : '',
  bot: tally(data?.bot),
  online: tally(data?.online),
  versus: scores(data?.versus),
  streak: streak(data?.streak),
  rating: tidyRating(data?.rating),
  lessons: Array.isArray(data?.lessons) ? data.lessons.filter((id) => typeof id === 'string').slice(0, 400) : [],
});

const both = (a, b) => [...new Set([...a, ...b])];
const most = (a, b) => ({ w: Math.max(a.w, b.w), l: Math.max(a.l, b.l), d: Math.max(a.d, b.d) });

const mostScores = (a, b) => Object.fromEntries(both(Object.keys(a), Object.keys(b)).map((id) => [id, most(tally(a[id]), tally(b[id]))]));

/* What to keep when this device meets an account. `owner` is the account the progress on this device
   belongs to (null for a guest) and `dirty` means it has changes the account has not seen. */
export function reconcile({ local, cloud, owner, dirty, uid }) {
  // A new account takes the guest's progress, but never another account's.
  if (!cloud) return { data: owner && owner !== uid ? EMPTY() : tidy(local), upload: true };
  const theirs = tidy(cloud);
  // A server that has not been updated yet does not keep ratings: hold on to the one here.
  if (!cloud.rating && (!owner || owner === uid)) theirs.rating = tidy(local).rating;
  if (owner === uid && dirty) {
    const mine = tidy(local);
    // Counts only ever go up, so the larger one is the newer one.
    const run = { now: mine.streak.now, best: Math.max(mine.streak.best, theirs.streak.best) };
    return { data: { name: mine.name, bot: most(mine.bot, theirs.bot), online: most(mine.online, theirs.online), versus: mostScores(mine.versus, theirs.versus), streak: run, rating: mine.rating.games >= theirs.rating.games ? mine.rating : theirs.rating, lessons: joinIds(mine.lessons, theirs.lessons) }, upload: true };
  }
  if (!owner) {
    // Logging in to an existing account: its record wins, and lessons done as a guest are not lost.
    const lessons = joinIds(theirs.lessons, tidy(local).lessons);
    return { data: { ...theirs, lessons }, upload: lessons.length !== theirs.lessons.length };
  }
  return { data: theirs, upload: false };
}

const MESSAGES = {
  'name-taken': 'Someone already has that name. Try another.',
  'bad-name': 'Names are 3 to 16 letters, numbers or _.',
  'bad-login': 'That name or password is not right.',
  'wrong-password': 'That password is not right.',
  'too-many': 'Too many tries. Wait a few minutes and try again.',
  'signed-out': 'Please log in again.',
  network: 'Cannot reach the server. Check your internet and try again.',
};
const explain = (error) => MESSAGES[error?.code] || 'That did not work. Try again.';

const MODES = {
  signup: { title: 'Create your account', go: 'Create account', busy: 'Creating account…', icon: 'user', intro: 'Do not use your real name. There is no password reset, so keep your password safe.' },
  login: { title: 'Welcome back', go: 'Log in', busy: 'Logging in…', icon: 'user', intro: 'Log in to get your record and lessons back.' },
  out: { title: 'Log out?', go: 'Log out', busy: 'Logging out…', icon: 'logout', stay: 'Stay logged in', intro: 'Your record and lessons stay in your account. This device goes back to guest.' },
  delete: { title: 'Delete account?', go: 'Delete for good', busy: 'Deleting…', icon: 'user', stay: 'Keep my account', intro: 'This removes your account, record and lessons, and frees your name. It cannot be undone.' },
};
const goodName = (name) => /^[A-Za-z0-9_]{3,16}$/.test(name);

/* host: { read, write, open, close, load, store, escape, forgot } */
export function createAccounts(backend, host) {
  const $ = (selector) => document.querySelector(selector);
  const saved = host.load('pawns-account', null);
  let meta = { uid: typeof saved?.uid === 'string' ? saved.uid : null, dirty: !!saved?.dirty };
  let user = null;
  let mode = 'signup';
  let note = '';
  let busy = false;
  let warned = false; // told that logging out now would lose something
  let revision = 0; // counts local changes, to notice any made while saving
  let timer = 0;
  let looking = 0; // the wait before asking whether a name is free
  let queue = Promise.resolve();

  const keep = () => host.store('pawns-account', meta);

  // Bring this device and the account into line. Runs one at a time.
  function sync() {
    queue = queue.then(async () => {
      if (!user) return;
      const { uid, name } = user;
      try {
        const cloud = await backend.load(uid);
        if (user?.uid !== uid) return;
        const at = revision;
        const result = reconcile({ local: host.read(), cloud, owner: meta.uid, dirty: meta.dirty, uid });
        const data = { ...result.data, name };
        host.write(data);
        meta = { uid, dirty: result.upload };
        keep();
        if (result.upload) await backend.save(uid, data);
        meta.dirty = revision !== at;
        keep();
        note = '';
      } catch (error) {
        note = error?.code === 'signed-out' ? MESSAGES['signed-out'] : 'Not saved to your account yet. It will try again.';
      }
      render();
    });
    return queue;
  }

  // Something about the player changed.
  function changed() {
    revision++;
    if (!meta.uid) return;
    meta.dirty = true;
    keep();
    render();
    clearTimeout(timer);
    timer = setTimeout(sync, 800);
  }

  // A guest may not go by a name that belongs to an account.
  async function checkName(name) {
    if (user || !name) return;
    try {
      if (!(await backend.taken(name)) || user || host.read().name !== name) return;
    } catch {
      return; // no connection: nothing to check against
    }
    host.write({ ...host.read(), name: '' });
    note = `${host.escape(name)} belongs to someone else. Pick another nickname.`;
    render();
  }

  function onUser(next) {
    user = next;
    note = '';
    host.who?.(user?.name || '');
    if (user) host.write({ ...host.read(), name: user.name });
    render();
    if (user) sync();
  }

  /* The account lives in its own tab: the sign-up card for a guest, the account's row once logged in. The home
     screen only speaks up when there is something to say. */
  function render() {
    // Signed in, you go by your account's name.
    for (const input of document.querySelectorAll('#nickname, #stats-name')) input.readOnly = !!user;
    const button = (action, label, look = '') => `<button type="button" data-account="${action}"${look ? ` class="${look}"` : ''}>${label}</button>`;
    const home = $('#account-box');
    home.hidden = !!user || !note;
    home.innerHTML = home.hidden ? '' : `<p>${note}</p>`;
    const box = $('#account-box-login');
    $('#login-label').textContent = $('#login-title').textContent = user ? 'Account' : 'Log in';
    if (user) {
      const state = note || (meta.dirty ? 'Saving…' : 'Saved to your account');
      box.hidden = false;
      box.innerHTML = `<div class="account-row">
          <span class="account-who"><b>${host.escape(user.name)}</b><small class="${note || meta.dirty ? '' : 'good'}">${note || meta.dirty ? '' : '✓ '}${state}</small></span>
          ${button('out', `${ICONS.logout}<span>Log out</span>`, 'logout')}
        </div>${button('delete', 'Delete account', 'plain danger-link')}`;
    } else {
      box.hidden = !note;
      box.innerHTML = note ? `<p>${note}</p>` : '';
      // The card was last used to ask about logging out or deleting: bring it back.
      if (mode === 'out' || mode === 'delete') form('login');
    }
    // While the logging out or deleting question is up, the card is in its window and stays in sight.
    $('#account-card').hidden = !!user && (mode === 'signup' || mode === 'login');
  }

  function hint(id, text, look = '') {
    const line = $(id);
    line.textContent = text;
    line.className = `hint ${look}`.trim();
  }

  // Say whether the name is free while it is being typed.
  function lookUp() {
    clearTimeout(looking);
    if (mode !== 'signup') return hint('#account-name-note', '');
    const name = $('#account-name').value.trim();
    if (!goodName(name)) return hint('#account-name-note', '3 to 16 letters, numbers or _');
    hint('#account-name-note', 'Checking…');
    looking = setTimeout(async () => {
      let taken;
      try {
        taken = await backend.taken(name);
      } catch {
        return hint('#account-name-note', '');
      }
      if (mode !== 'signup' || $('#account-name').value.trim() !== name) return undefined;
      return hint('#account-name-note', taken ? '✗ Someone already has that name' : '✓ That name is free', taken ? 'bad' : 'good');
    }, 400);
    return undefined;
  }

  function measure() {
    if (mode !== 'signup') return hint('#account-password-note', '');
    const long = $('#account-password').value.length >= 8;
    return hint('#account-password-note', long ? '✓ Long enough' : 'At least 8 characters', long ? 'good' : '');
  }

  function peek(shown) {
    $('#account-password').type = shown ? 'text' : 'password';
    const button = $('#account-peek');
    button.innerHTML = shown ? ICONS.eyeOff : ICONS.eye;
    button.setAttribute('aria-pressed', String(shown));
    button.title = shown ? 'Hide password' : 'Show password';
    button.setAttribute('aria-label', button.title);
  }

  function form(next) {
    mode = next;
    warned = false;
    const words = MODES[mode];
    const entering = mode === 'signup' || mode === 'login';
    $('#account-badge').innerHTML = ICONS[words.icon];
    $('#account-title').textContent = words.title;
    $('#account-intro').textContent = words.intro;
    $('#account-go').textContent = words.go;
    $('#account-go').className = mode === 'delete' ? 'big danger' : 'primary big';
    $('#account-stay').textContent = words.stay || '';
    $('#account-stay').hidden = !words.stay;
    // Signing up and logging in happen in the tab; the two questions pop up over it.
    $(entering ? '#login-body' : '#dlg-account').append($('#account-card'));
    $('#account-card').hidden = false;
    $('#account-remember-row').hidden = !entering;
    $('#account-tabs').hidden = !entering;
    for (const tab of document.querySelectorAll('#account-tabs [data-mode]')) tab.setAttribute('aria-pressed', String(tab.dataset.mode === mode));
    $('#account-name-row').hidden = !entering;
    $('#account-password-row').hidden = mode === 'out';
    const typed = host.read().name;
    $('#account-name').value = mode === 'signup' && goodName(typed) ? typed : '';
    $('#account-password').autocomplete = mode === 'signup' ? 'new-password' : 'current-password';
    $('#account-password').value = '';
    $('#account-error').textContent = '';
    peek(false);
    lookUp();
    measure();
  }

  // One thing at a time, with any problem written in the form.
  async function attempt(work) {
    if (busy) return false;
    busy = true;
    $('#account-go').disabled = true;
    $('#account-go').textContent = MODES[mode].busy;
    $('#account-error').textContent = '';
    try {
      await work();
      return true;
    } catch (error) {
      $('#account-error').textContent = explain(error);
      return false;
    } finally {
      busy = false;
      $('#account-go').disabled = false;
      $('#account-go').textContent = MODES[mode].go;
    }
  }

  // Forget this account's progress on this device, so the next person starts as a fresh guest.
  function forget() {
    clearTimeout(timer);
    meta = { uid: null, dirty: false };
    keep();
    host.write(EMPTY());
    host.forgot?.();
  }

  // Logging out: first make sure the account has everything.
  async function askOut() {
    form('out');
    host.open();
    if (!meta.dirty) return;
    await sync();
    if (meta.dirty && mode === 'out') warn();
  }

  function warn() {
    warned = true;
    $('#account-intro').textContent = 'Your latest games are not saved yet. If you log out now, they are lost.';
    $('#account-go').textContent = 'Log out anyway';
    $('#account-go').className = 'big danger';
  }

  async function logOut() {
    if (busy) return;
    busy = true;
    $('#account-go').disabled = true;
    try {
      if (meta.dirty && !warned) {
        await sync();
        if (meta.dirty) return warn();
      }
      clearTimeout(timer);
      await queue;
      const owned = !!meta.uid;
      const done = backend.signOut();
      if (owned) forget();
      host.close();
      await done;
    } finally {
      busy = false;
      $('#account-go').disabled = false;
    }
  }

  async function submit() {
    if (mode === 'out') return logOut();
    const name = $('#account-name').value.trim();
    const password = $('#account-password').value;
    const stay = $('#account-remember').checked;
    const fail = (text) => { $('#account-error').textContent = text; };
    if (mode !== 'delete' && !goodName(name)) return fail(MESSAGES['bad-name']);
    if (mode === 'signup' && password.length < 8) return fail('Use a password of at least 8 characters.');
    if (!password) return fail('Type your password.');
    if (mode === 'signup') await attempt(() => backend.signUp(name, password, stay));
    else if (mode === 'login') await attempt(() => backend.signIn(name, password, stay));
    else {
      const gone = await attempt(async () => {
        clearTimeout(timer);
        await queue;
        await backend.remove(password);
      });
      if (gone) { forget(); render(); host.close(); }
    }
    return undefined;
  }

  $('#account-box-login').addEventListener('click', (event) => {
    const action = event.target.closest('[data-account]')?.dataset.account;
    if (action === 'out') askOut();
    else if (action === 'delete') {
      form('delete');
      host.open();
    }
  });
  $('#account-form').addEventListener('submit', (event) => {
    event.preventDefault();
    submit();
  });
  $('#account-tabs').addEventListener('click', (event) => {
    const tab = event.target.closest('[data-mode]');
    if (tab && !busy && tab.dataset.mode !== mode) form(tab.dataset.mode);
  });
  $('#account-stay').addEventListener('click', () => host.close());
  $('#account-name').addEventListener('input', lookUp);
  $('#account-password').addEventListener('input', measure);
  $('#account-peek').addEventListener('click', () => peek($('#account-password').type === 'password'));
  window.addEventListener('online', sync);

  backend.start(onUser);
  // Not remembered, and the browser has been closed since: the account's things leave this device with it.
  if (backend.lapsed && !meta.dirty) forget();
  if (!user) checkName(host.read().name);

  // The Log in tab was opened.
  function show() {
    if (!user) form('login');
    render();
  }

  return { changed, checkName, render, show };
}
