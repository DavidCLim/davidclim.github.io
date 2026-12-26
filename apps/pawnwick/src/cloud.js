// The only file that talks to Firebase: sign-in, and one saved document per player.
// The library is fetched from Google only when accounts are switched on.

const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';

const account = (u) => u && {
  uid: u.uid,
  email: u.email || '',
  verified: u.emailVerified,
  password: u.providerData.some((p) => p.providerId === 'password'),
};

export function firebaseBackend(config) {
  let api = null;
  let auth = null;
  let db = null;
  const player = (uid) => api.doc(db, 'players', uid);
  return {
    async start(onUser) {
      const [app, signIn, store] = await Promise.all(['app', 'auth', 'firestore-lite'].map((name) => import(`${SDK}firebase-${name}.js`)));
      const instance = app.initializeApp(config);
      api = { ...signIn, ...store };
      auth = api.getAuth(instance);
      db = api.getFirestore(instance);
      api.onAuthStateChanged(auth, (u) => onUser(account(u)));
    },
    async signUp(email, password) {
      const { user } = await api.createUserWithEmailAndPassword(auth, email, password);
      await api.sendEmailVerification(user);
    },
    async signIn(email, password) {
      await api.signInWithEmailAndPassword(auth, email, password);
    },
    // Has to be called straight from a click, or the browser blocks the window.
    // `mayCreate` is false on the log-in screen, so a new account is only ever made by signing up.
    async google(mayCreate) {
      const result = await api.signInWithPopup(auth, new api.GoogleAuthProvider());
      if (!mayCreate && api.getAdditionalUserInfo(result)?.isNewUser) {
        await api.deleteUser(result.user);
        throw Object.assign(new Error('no account yet'), { code: 'pawnwick/sign-up-first' });
      }
    },
    async reset(email) {
      await api.sendPasswordResetEmail(auth, email);
    },
    async resend() {
      await api.sendEmailVerification(auth.currentUser);
    },
    // Ask again whether the email has been confirmed, and get a token that says so.
    async refresh() {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      return account(auth.currentUser);
    },
    async signOut() {
      await api.signOut(auth);
    },
    // Deleting an account needs the person to prove again that it is theirs.
    async confirm(password) {
      const user = auth.currentUser;
      if (account(user).password) await api.reauthenticateWithCredential(user, api.EmailAuthProvider.credential(user.email, password));
      else await api.reauthenticateWithPopup(user, new api.GoogleAuthProvider());
    },
    async remove() {
      await api.deleteDoc(player(auth.currentUser.uid));
      await api.deleteUser(auth.currentUser);
    },
    async load(uid) {
      const found = await api.getDoc(player(uid));
      return found.exists() ? found.data() : null;
    },
    async save(uid, data) {
      await api.setDoc(player(uid), { ...data, updated: Date.now() });
    },
  };
}
