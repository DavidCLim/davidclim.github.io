// The only file that talks to Pawnwick's own sign-in server (server/worker.js).

const SESSION = 'pawns-session';
// A login that is not to be remembered ends with the browser. This cookie holds nothing; it vanishes when the
// browser closes, which is how that is noticed.
const OPEN = 'pawns-open';
const stillOpen = () => document.cookie.split('; ').includes(`${OPEN}=1`);

/* The password never leaves the browser. It is stretched into a key first, slowly on purpose, so that
   guessing passwords is expensive even for someone who got hold of the database. */
export async function stretch(name, password) {
  const bytes = (text) => new TextEncoder().encode(text);
  const base = await crypto.subtle.importKey('raw', bytes(password), 'PBKDF2', false, ['deriveBits']);
  const key = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(`pawnwick:${name.toLowerCase()}`), iterations: 600000 }, base, 256);
  return [...new Uint8Array(key)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function serverBackend(url, fetcher = (...args) => fetch(...args)) {
  let session = null;
  let tell = () => {};
  try {
    session = JSON.parse(localStorage.getItem(SESSION));
  } catch {
    // Nothing remembered: start as a guest.
  }
  const lapsed = session?.passing && !stillOpen() ? session : null;
  if (lapsed) session = null;

  const who = () => session && { uid: session.uid, name: session.name };
  function remember(next) {
    session = next;
    try {
      if (next) localStorage.setItem(SESSION, JSON.stringify(next));
      else localStorage.removeItem(SESSION);
    } catch {
      // Private browsing: signed in until the page is closed.
    }
    tell(who());
  }

  async function ask(method, path, body) {
    const token = session?.token;
    let response;
    try {
      response = await fetcher(url + path, {
        method,
        headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) },
        body: body && JSON.stringify(body),
      });
    } catch {
      throw Object.assign(new Error('network'), { code: 'network' });
    }
    const answer = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (answer.error === 'signed-out' && session?.token === token) remember(null);
      throw Object.assign(new Error(answer.error), { code: answer.error || 'failed', status: response.status });
    }
    return answer;
  }

  if (lapsed) {
    // Close the old login at the server too.
    session = lapsed;
    ask('POST', '/logout').catch(() => {});
    remember(null);
  }

  // Keep the login the server handed out, marked to end with the browser if asked.
  function enter(answer, stay) {
    if (!stay) document.cookie = `${OPEN}=1; path=/; SameSite=Strict`;
    remember({ ...answer, passing: !stay });
  }

  return {
    lapsed: !!lapsed,
    async start(onUser) {
      tell = onUser;
      tell(who());
    },
    async signUp(name, password, stay = true) {
      enter(await ask('POST', '/signup', { name, key: await stretch(name, password) }), stay);
    },
    async signIn(name, password, stay = true) {
      enter(await ask('POST', '/login', { name, key: await stretch(name, password) }), stay);
    },
    async signOut() {
      const goodbye = session ? ask('POST', '/logout').catch(() => {}) : null;
      remember(null);
      await goodbye;
    },
    async remove(password) {
      await ask('POST', '/delete', { key: await stretch(session.name, password) });
      remember(null);
    },
    async load() {
      return (await ask('GET', '/me')).data;
    },
    async save(uid, data) {
      await ask('PUT', '/me', { data });
    },
    async taken(name) {
      return (await ask('GET', `/taken?name=${encodeURIComponent(name)}`)).taken;
    },
    // Friends: the list, what to do about a name ('add', 'accept' or 'remove'), and challenges.
    friends: () => ask('GET', '/friends'),
    players: () => ask('GET', '/players'),
    friend: (action, name) => ask('POST', `/friends/${action}`, { name }),
    invite: (name, code, tc) => ask('POST', '/invite', { name, code, tc }),
    inviteDone: (name) => ask('POST', '/invite/done', { name }),
  };
}
