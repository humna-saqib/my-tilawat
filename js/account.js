// Login. Uses Firebase only when js/config.js holds a project, and loads it only then.
import { firebaseConfig } from './config.js';
import * as store from './store.js';
export const available = !!firebaseConfig;
export let user = null, settled = !available, failed = false;
const listeners = new Set(); export const onChange = fn => listeners.add(fn);
const tell = () => listeners.forEach(f => f());
let fb = null, loading = null;

const load = () => loading ??= (async () => {
  const [{ initializeApp }, A, D] = await Promise.all([import('../firebase/app.js'), import('../firebase/auth.js'), import('../firebase/firestore-lite.js')]);
  const app = initializeApp(firebaseConfig), auth = A.getAuth(app), db = D.getFirestore(app);
  if (firebaseConfig.emulator) { A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); D.connectFirestoreEmulator(db, '127.0.0.1', 8085); } // for tests on a computer
  fb = { A, D, auth, db }; A.onAuthStateChanged(auth, u => { if (!start.hold) use(u); }); failed = false; return fb;
})().catch(e => { loading = null; throw e; });

// One document per person. The progress is kept as text inside it, because it holds lists inside lists.
function remote(uid) {
  const { D, db } = fb, ref = D.doc(db, 'progress', uid);
  return {
    // Reads the newest copy, lets the page join its changes, and writes back in one step, so two devices cannot overwrite each other.
    join: fn => D.runTransaction(db, async t => {
      const snap = await t.get(ref), theirs = snap.exists() ? JSON.parse(snap.data().data) : null, next = fn(theirs);
      if (next) t.set(ref, { data: JSON.stringify(next), saved: D.serverTimestamp() });
    })
  };
}
const nameOf = u => u.displayName || u.email?.split('@')[0] || 'You';
// Until the email is confirmed, this person's progress is kept in the browser only.
function use(u) { user = u ? { id: u.uid, name: nameOf(u), email: u.email, confirmed: u.emailVerified } : null; store.openPerson(user?.id || null, user?.confirmed ? remote(user.id) : null); settled = true; tell(); }

export async function start() {
  if (!available) return;
  const known = store.lastPerson(); if (known) store.openPerson(known, null); // shows this person's own copy at once, also offline
  try { await load(); } catch { failed = true; tell(); clearTimeout(start.t); start.t = setTimeout(start, 15000); }
}
export async function withGoogle() {
  await load(); const p = new fb.A.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); // on a shared phone, always ask who it is
  use((await fb.A.signInWithPopup(fb.auth, p)).user);
}
export async function signIn(email, password) { await load(); use((await fb.A.signInWithEmailAndPassword(fb.auth, email.trim(), password)).user); }
export async function signUp(name, email, password) {
  await load(); start.hold = true;
  try { const { user: u } = await fb.A.createUserWithEmailAndPassword(fb.auth, email.trim(), password); await fb.A.updateProfile(u, { displayName: name.trim().slice(0, 40) }).catch(() => {}); await fb.A.sendEmailVerification(u).catch(() => {}); use(fb.auth.currentUser); }
  finally { start.hold = false; }
}
export const sendAgain = () => fb.A.sendEmailVerification(fb.auth.currentUser);
export async function checkConfirmed() { const u = fb.auth.currentUser; await u.reload(); if (!u.emailVerified) return false; await u.getIdToken(true); use(u); return true; }
export async function resetPassword(email) { await load(); await fb.A.sendPasswordResetEmail(fb.auth, email.trim()); }
export async function signOut() { await store.flush(); const id = user?.id, clean = !store.unsaved(); await load(); await fb.A.signOut(fb.auth); if (id && clean) store.forget(id); }
export const why = e => ({
  'auth/invalid-credential': 'The email or password is not right.', 'auth/wrong-password': 'The email or password is not right.', 'auth/user-not-found': 'The email or password is not right.',
  'auth/invalid-email': 'Type a full email, like name@example.com.', 'auth/missing-email': 'Type your email first.', 'auth/missing-password': 'Type your password.',
  'auth/email-already-in-use': 'This email already has an account. Choose Sign in instead.', 'auth/weak-password': 'Use at least 6 letters or numbers for the password.', 'auth/password-does-not-meet-requirements': 'Use a longer password, with letters and numbers.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes, then try again.', 'auth/network-request-failed': 'No internet connection. Check it and try again.',
  'auth/popup-blocked': 'The browser blocked the Google window. Allow pop ups for this site and try again.', 'auth/popup-closed-by-user': 'The Google window was closed before you signed in.', 'auth/cancelled-popup-request': 'The Google window was closed before you signed in.',
  'auth/operation-not-allowed': 'This way of signing in is not turned on yet.', 'auth/unauthorized-domain': 'This website address is not allowed in Firebase yet.',
  'auth/user-disabled': 'This account was turned off. Ask the person who runs this website.', 'auth/configuration-not-found': 'Login is not fully set up yet.',
  'auth/operation-not-supported-in-this-environment': 'This browser cannot sign in. Open the page in Chrome or Safari.', 'auth/web-storage-unsupported': 'This browser blocks saved data. Turn off private mode, or use another browser.'
})[e?.code] || (e?.code ? 'Sign in did not work. Please try again in a minute.' : 'The login did not load. Check your internet connection and try again.');
