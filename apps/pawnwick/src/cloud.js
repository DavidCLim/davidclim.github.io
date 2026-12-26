// The only file that talks to Pawnwick's own sign-in server (server/worker.js).

const SESSION = 'pawns-session';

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
      throw Object.assign(new Error(answer.error), { code: answer.error || 'failed' });
    }
    return answer;
  }

  return {
    async start(onUser) {
      tell = onUser;
      tell(who());
    },
    async signUp(name, password) {
      remember(await ask('POST', '/signup', { name, key: await stretch(name, password) }));
    },
    async signIn(name, password) {
      remember(await ask('POST', '/login', { name, key: await stretch(name, password) }));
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
  };
}
