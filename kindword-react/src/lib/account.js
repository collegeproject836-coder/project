import { GoogleAuthProvider, createUserWithEmailAndPassword, onAuthStateChanged, sendPasswordResetEmail, signInWithCredential, signInWithEmailAndPassword, signInWithPopup, signOut } from '@firebase/auth'
import { doc, getDoc } from '@firebase/firestore'
import { auth, db } from '../firebase'
import { IN_APP, canUseGoogleInApp, googleTokenFromApp } from './app'
import { createStore } from './createStore'

/**
 * The Firebase user that the admin page logs in as, so it only has to ask for the password.
 * It is a login name, not a mailbox: addresses ending in .invalid can never exist.
 */
export const ADMIN_LOGIN = 'admin@kindword.invalid'

/* user is null when logged out. email is empty for the admin login. isAdmin is null while it is being checked. */
const store = createStore({ ready: false, user: null, isAdmin: null })
export const useAccount = store.use
export const getAccount = store.get
export const onAccount = store.subscribe

onAuthStateChanged(auth, async (user) => {
  if (!user) return store.set({ ready: true, user: null, isAdmin: false })
  const adminLogin = user.email === ADMIN_LOGIN
  const person = { uid: user.uid, adminLogin, email: adminLogin ? '' : user.email, name: user.displayName || '' }
  store.set({ ready: true, user: person, isAdmin: null })
  // firestore.rules decides who is an admin, and lets only admins read this, even when it is empty.
  const isAdmin = await getDoc(doc(db, 'admins', user.uid)).then(() => true, () => false)
  if (store.get().user === person) store.set({ ready: true, user: person, isAdmin })
})


export const logIn = (email, password) => signInWithEmailAndPassword(auth, email, password)
export const signUp = (email, password) => createUserWithEmailAndPassword(auth, email, password)
export const CAN_USE_GOOGLE = !IN_APP || canUseGoogleInApp()
export async function logInWithGoogle() {
  if (IN_APP) {
    const token = await googleTokenFromApp()
    return signInWithCredential(auth, GoogleAuthProvider.credential(token)).catch((error) => {
      throw error.code === 'auth/invalid-credential' ? { code: 'app/setup' } : error
    })
  }
  const google = new GoogleAuthProvider()
  google.setCustomParameters({ prompt: 'select_account' })
  return signInWithPopup(auth, google)
}
export const resetPassword = (email) => sendPasswordResetEmail(auth, email)

export async function logOut() {
  await signOut(auth)
  // A fresh start, so nothing this person typed or saw stays on a shared computer.
  location.hash = 'home'
  location.reload()
}

export function whyNot(error) {
  switch (error?.code) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'That email or password is not right.'
    case 'auth/email-already-in-use':
      return 'This email already has an account. Log in instead.'
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return 'Choose a longer password, with at least 8 characters.'
    case 'auth/invalid-email':
      return 'Check the email address.'
    case 'auth/too-many-requests':
      return 'Too many tries. Wait a few minutes, then try again.'
    case 'auth/user-disabled':
      return 'This account has been turned off.'
    case 'auth/cancelled-popup-request': // the button was pressed again, and the newer window goes on
    case 'app/canceled':
      return ''
    case 'auth/popup-closed-by-user':
      return 'The Google window closed before the login was finished. Try again, and keep that window open until it closes by itself.'
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google window. Allow pop-ups for this site, then try again.'
    case 'auth/unauthorized-domain':
      return `Google sign-in does not work on ${location.host}. Open the main Kindword address, or use your email and password.`
    case 'auth/operation-not-supported-in-this-environment':
    case 'auth/web-storage-unsupported':
      return 'This browser cannot open Google sign-in. Open Kindword in Chrome or Safari, or use your email and password.'
    case 'auth/operation-not-allowed':
    case 'app/setup':
      return 'Google sign-in is not available here yet. Use your email and password.'
    case 'auth/network-request-failed':
    case 'app/network':
      return 'No connection. Check your internet and try again.'
    default:
      return `Something went wrong. Please try again.${error?.code ? ` (${error.code})` : ''}`
  }
}
