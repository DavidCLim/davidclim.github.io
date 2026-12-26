// Optional accounts. Everyone can play as a guest; an account only makes your nickname, record and
// lessons follow you from one device to another.

const EMPTY = () => ({ name: '', bot: { w: 0, l: 0, d: 0 }, online: { w: 0, l: 0, d: 0 }, lessons: [] });

const count = (n) => (Number.isInteger(n) && n > 0 ? n : 0);
const tally = (t) => ({ w: count(t?.w), l: count(t?.l), d: count(t?.d) });

// Whatever was stored, in the shape the game expects.
export const tidy = (data) => ({
  name: typeof data?.name === 'string' ? data.name.slice(0, 32) : '',
  bot: tally(data?.bot),
  online: tally(data?.online),
  lessons: Array.isArray(data?.lessons) ? data.lessons.filter((id) => typeof id === 'string').slice(0, 100) : [],
});

const both = (a, b) => [...new Set([...a, ...b])];
const most = (a, b) => ({ w: Math.max(a.w, b.w), l: Math.max(a.l, b.l), d: Math.max(a.d, b.d) });

/* What to keep when this device meets an account. `owner` is the account the progress on this device
   belongs to (null for a guest) and `dirty` means it has changes the account has not seen. */
export function reconcile({ local, cloud, owner, dirty, uid }) {
  // A new account takes the guest's progress, but never another account's.
  if (!cloud) return { data: owner && owner !== uid ? EMPTY() : tidy(local), upload: true };
  const theirs = tidy(cloud);
  if (owner === uid && dirty) {
    const mine = tidy(local);
    // Counts only ever go up, so the larger one is the newer one.
    return { data: { name: mine.name, bot: most(mine.bot, theirs.bot), online: most(mine.online, theirs.online), lessons: both(mine.lessons, theirs.lessons) }, upload: true };
  }
  if (!owner) {
    // Logging in to an existing account: its record wins, and lessons done as a guest are not lost.
    const lessons = both(theirs.lessons, tidy(local).lessons);
    return { data: { ...theirs, lessons }, upload: lessons.length !== theirs.lessons.length };
  }
  return { data: theirs, upload: false };
}

const MESSAGES = {
  'auth/email-already-in-use': 'There is already an account with that email. Try logging in.',
  'auth/invalid-email': 'That email address does not look right.',
  'auth/weak-password': 'Pick a longer password.',
  'auth/invalid-credential': 'That email or password is not right.',
  'auth/wrong-password': 'That password is not right.',
  'auth/user-not-found': 'That email or password is not right.',
  'auth/too-many-requests': 'Too many tries. Wait a little and try again.',
  'auth/network-request-failed': 'No connection. Check your internet and try again.',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups and try again.',
  'auth/unauthorized-domain': 'Google sign-in is not set up for this website yet.',
  'pawnwick/sign-up-first': 'There is no account for that Google address yet. Choose Sign up.',
};
const QUIET = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];
const explain = (error) => (QUIET.includes(error?.code) ? '' : MESSAGES[error?.code] || 'That did not work. Try again.');

const MODES = {
  signup: { title: 'Sign up', go: 'Create account', switch: 'Log in instead' },
  login: { title: 'Log in', go: 'Log in', switch: 'Sign up instead' },
  reset: { title: 'Reset password', go: 'Email me a link', switch: 'Back to log in' },
  delete: { title: 'Delete account', go: 'Delete for good', switch: 'Keep my account' },
};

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
  const usable = () => !!user?.verified;

  // Bring this device and the account into line. Runs one at a time.
  function sync() {
    queue = queue.then(async () => {
      if (!usable()) return;
      const { uid } = user;
      try {
        const cloud = await backend.load(uid);
        if (user?.uid !== uid) return;
        const at = revision;
        const { data, upload } = reconcile({ local: host.read(), cloud, owner: meta.uid, dirty: meta.dirty, uid });
        host.write(data);
        meta = { uid, dirty: upload };
        keep();
        if (upload) await backend.save(uid, data);
        meta.dirty = revision !== at;
        keep();
        note = '';
      } catch {
        note = 'Not saved to your account yet. It will try again.';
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

  function onUser(next) {
    user = next;
    note = '';
    render();
    if (usable()) sync();
  }

  function render() {
    const box = $('#account-box');
    box.hidden = false;
    const button = (action, label, primary) => `<button type="button" data-account="${action}"${primary ? ' class="primary"' : ''}>${label}</button>`;
    const who = user ? `<b>${host.escape(user.email)}</b>` : '';
    const [text, buttons] = !user
      ? ['Playing as guest. An account keeps your record and lessons on any device.', button('signup', 'Sign up', true) + button('login', 'Log in')]
      : !user.verified
        ? [`Open the link we emailed to ${who} to activate your account.`, button('check', 'I have activated it', true) + button('resend', 'Send again') + button('out', 'Sign out')]
        : [`Signed in as ${who}`, button('out', 'Sign out') + button('delete', 'Delete account')];
    box.innerHTML = `<p>${text}</p><div class="account-buttons">${buttons}</div><p class="account-note">${note}</p>`;
  }

  function form(next, message = '') {
    mode = next;
    const words = MODES[mode];
    const password = mode === 'signup' || mode === 'login' || (mode === 'delete' && user?.password);
    $('#account-title').textContent = words.title;
    $('#account-go').textContent = words.go;
    $('#account-switch').textContent = words.switch;
    $('#account-intro').textContent = mode === 'delete' ? `This removes your account${user?.password ? '' : ' (Google will ask you to confirm)'}, record and lessons. It cannot be undone.` : '';
    $('#account-google').hidden = $('#account-or').hidden = !(mode === 'signup' || mode === 'login');
    $('#account-email-row').hidden = mode === 'delete';
    $('#account-password-row').hidden = !password;
    $('#account-age-row').hidden = mode !== 'signup';
    $('#account-forgot').hidden = mode !== 'login';
    $('#account-password').autocomplete = mode === 'signup' ? 'new-password' : 'current-password';
    $('#account-password').value = '';
    $('#account-error').textContent = message;
  }

  // One thing at a time, with any problem written in the form.
  async function attempt(work) {
    if (busy) return false;
    busy = true;
    $('#account-go').disabled = $('#account-google').disabled = true;
    $('#account-error').textContent = '';
    try {
      await work();
      return true;
    } catch (error) {
      $('#account-error').textContent = explain(error);
      return false;
    } finally {
      busy = false;
      $('#account-go').disabled = $('#account-google').disabled = false;
    }
  }

  // Forget this account's progress on this device, so the next person starts as a fresh guest.
  function forget() {
    clearTimeout(timer);
    meta = { uid: null, dirty: false };
    keep();
    host.write(EMPTY());
  }

  const ageMissing = () => {
    if (mode !== 'signup' || $('#account-age').checked) return false;
    $('#account-error').textContent = 'Accounts are for ages 13 and up. You can still play as a guest.';
    return true;
  };

  async function submit() {
    const email = $('#account-email').value.trim();
    const password = $('#account-password').value;
    const fail = (text) => { $('#account-error').textContent = text; };
    if (mode !== 'delete' && !/^\S+@\S+\.\S+$/.test(email)) return fail('Type your email address.');
    if (mode === 'signup' && password.length < 8) return fail('Use a password of at least 8 characters.');
    if (mode === 'login' && !password) return fail('Type your password.');
    if (ageMissing()) return undefined;
    if (mode === 'signup') { if (await attempt(() => backend.signUp(email, password))) host.close(); }
    else if (mode === 'login') { if (await attempt(() => backend.signIn(email, password))) host.close(); }
    else if (mode === 'reset') { if (await attempt(() => backend.reset(email))) form('login', 'If that email has an account, a reset link is on its way.'); }
    else {
      const gone = await attempt(async () => {
        await backend.confirm(password);
        clearTimeout(timer);
        await queue;
        await backend.remove();
      });
      if (gone) { forget(); host.close(); }
    }
    return undefined;
  }

  async function signOut() {
    if (usable() && meta.dirty) {
      await sync();
      if (meta.dirty && !note.startsWith('Sign out anyway')) {
        note = 'Sign out anyway? Your latest games are not saved yet. Press Sign out again.';
        return render();
      }
    }
    clearTimeout(timer);
    await queue;
    const owned = !!meta.uid;
    await backend.signOut();
    if (owned) forget();
    return undefined;
  }

  $('#account-box').addEventListener('click', async (event) => {
    const action = event.target.closest('[data-account]')?.dataset.account;
    if (!action) return;
    if (action === 'signup' || action === 'login' || action === 'delete') {
      form(action);
      host.open();
      return;
    }
    try {
      if (action === 'out') await signOut();
      if (action === 'resend') {
        await backend.resend();
        note = 'Sent. Check your spam folder too.';
        render();
      }
      if (action === 'check') {
        onUser(await backend.refresh());
        if (!user.verified) {
          note = 'Not activated yet. Open the link in the email first.';
          render();
        }
      }
    } catch (error) {
      note = explain(error);
      render();
    }
  });
  $('#account-form').addEventListener('submit', (event) => {
    event.preventDefault();
    submit();
  });
  $('#account-google').addEventListener('click', async () => {
    if (ageMissing()) return;
    if (await attempt(() => backend.google(mode === 'signup'))) host.close();
  });
  $('#account-forgot').addEventListener('click', () => form('reset'));
  $('#account-switch').addEventListener('click', () => {
    if (mode === 'delete') host.close();
    else form(mode === 'login' ? 'signup' : 'login');
  });
  window.addEventListener('online', sync);

  // If the sign-in library cannot be reached, the game carries on for guests.
  backend.start(onUser).then(undefined, () => { $('#account-box').hidden = true; });

  return { changed };
}
