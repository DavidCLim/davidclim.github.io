// Optional accounts. Everyone can play as a guest; an account gives you a name nobody else can have,
// and makes your record and lessons follow you from one device to another.

const EMPTY = () => ({ name: '', bot: { w: 0, l: 0, d: 0 }, online: { w: 0, l: 0, d: 0 }, versus: {}, streak: { now: 0, best: 0 }, lessons: [] });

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
  lessons: Array.isArray(data?.lessons) ? data.lessons.filter((id) => typeof id === 'string').slice(0, 100) : [],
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
  if (owner === uid && dirty) {
    const mine = tidy(local);
    // Counts only ever go up, so the larger one is the newer one.
    const run = { now: mine.streak.now, best: Math.max(mine.streak.best, theirs.streak.best) };
    return { data: { name: mine.name, bot: most(mine.bot, theirs.bot), online: most(mine.online, theirs.online), versus: mostScores(mine.versus, theirs.versus), streak: run, lessons: both(mine.lessons, theirs.lessons) }, upload: true };
  }
  if (!owner) {
    // Logging in to an existing account: its record wins, and lessons done as a guest are not lost.
    const lessons = both(theirs.lessons, tidy(local).lessons);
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
  signup: { title: 'Sign up', go: 'Create account', switch: 'Log in instead', intro: 'Do not use your real name. There is no password reset, so keep your password safe.' },
  login: { title: 'Log in', go: 'Log in', switch: 'Sign up instead', intro: '' },
  delete: { title: 'Delete account', go: 'Delete for good', switch: 'Keep my account', intro: 'This removes your account, record and lessons, and frees your name. It cannot be undone.' },
};
const goodName = (name) => /^[A-Za-z0-9_]{3,16}$/.test(name);

/* host: { read, write, open, close, load, store, escape } */
export function createAccounts(backend, host) {
  const $ = (selector) => document.querySelector(selector);
  const saved = host.load('pawns-account', null);
  let meta = { uid: typeof saved?.uid === 'string' ? saved.uid : null, dirty: !!saved?.dirty };
  let user = null;
  let mode = 'signup';
  let note = '';
  let busy = false;
  let revision = 0; // counts local changes, to notice any made while saving
  let timer = 0;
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
    if (user) host.write({ ...host.read(), name: user.name });
    render();
    if (user) sync();
  }

  function render() {
    const box = $('#account-box');
    box.hidden = false;
    // Signed in, you go by your account's name.
    $('#nickname').readOnly = !!user;
    const button = (action, label, primary) => `<button type="button" data-account="${action}"${primary ? ' class="primary"' : ''}>${label}</button>`;
    const [text, buttons] = user
      ? [`Signed in as <b>${host.escape(user.name)}</b>`, button('out', 'Sign out') + button('delete', 'Delete account')]
      : ['Playing as guest. An account gets you your own name and keeps your record.', button('signup', 'Sign up', true) + button('login', 'Log in')];
    box.innerHTML = `<p>${text}</p><div class="account-buttons">${buttons}</div><p class="account-note">${note}</p>`;
  }

  function form(next) {
    mode = next;
    const words = MODES[mode];
    $('#account-title').textContent = words.title;
    $('#account-go').textContent = words.go;
    $('#account-switch').textContent = words.switch;
    $('#account-intro').textContent = words.intro;
    $('#account-name-row').hidden = mode === 'delete';
    const typed = host.read().name;
    $('#account-name').value = mode === 'signup' && goodName(typed) ? typed : '';
    $('#account-password').autocomplete = mode === 'signup' ? 'new-password' : 'current-password';
    $('#account-password').value = '';
    $('#account-error').textContent = '';
  }

  // One thing at a time, with any problem written in the form.
  async function attempt(work) {
    if (busy) return false;
    busy = true;
    $('#account-go').disabled = true;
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

  async function submit() {
    const name = $('#account-name').value.trim();
    const password = $('#account-password').value;
    const fail = (text) => { $('#account-error').textContent = text; };
    if (mode !== 'delete' && !goodName(name)) return fail(MESSAGES['bad-name']);
    if (mode === 'signup' && password.length < 8) return fail('Use a password of at least 8 characters.');
    if (!password) return fail('Type your password.');
    if (mode === 'signup') { if (await attempt(() => backend.signUp(name, password))) host.close(); }
    else if (mode === 'login') { if (await attempt(() => backend.signIn(name, password))) host.close(); }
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

  async function signOut() {
    if (meta.dirty) {
      const warned = note.startsWith('Sign out anyway');
      if (!warned) await sync();
      if (meta.dirty && !warned) {
        note = 'Sign out anyway? Your latest games are not saved yet. Press Sign out again.';
        return render();
      }
    }
    clearTimeout(timer);
    await queue;
    const owned = !!meta.uid;
    const done = backend.signOut();
    if (owned) forget();
    await done;
    return undefined;
  }

  $('#account-box').addEventListener('click', (event) => {
    const action = event.target.closest('[data-account]')?.dataset.account;
    if (action === 'out') signOut();
    else if (action) {
      form(action);
      host.open();
    }
  });
  $('#account-form').addEventListener('submit', (event) => {
    event.preventDefault();
    submit();
  });
  $('#account-switch').addEventListener('click', () => {
    if (mode === 'delete') host.close();
    else form(mode === 'login' ? 'signup' : 'login');
  });
  window.addEventListener('online', sync);

  backend.start(onUser);
  if (!user) checkName(host.read().name);

  return { changed, checkName };
}
