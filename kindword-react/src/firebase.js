import { initializeApp } from '@firebase/app'
import { getAnalytics, isSupported } from '@firebase/analytics'
import { browserLocalPersistence, indexedDBLocalPersistence, initializeAuth } from '@firebase/auth'
import { getFirestore } from '@firebase/firestore'

// These values identify the project. They are not secret: every visitor's browser receives them.
// Data is protected by the security rules set in the Firebase console.
const firebaseConfig = {
  apiKey: 'AIzaSyA5OBGwDcqeNO5kvEDBh8WNghooeHi2n7w',
  authDomain: 'college-42b61.firebaseapp.com',
  projectId: 'college-42b61',
  storageBucket: 'college-42b61.firebasestorage.app',
  messagingSenderId: '471384049117',
  appId: '1:471384049117:web:1d0652749f56ef35f66234',
  measurementId: 'G-W31P4K1TF6',
}

const app = initializeApp(firebaseConfig)
export const db = getFirestore(app)
export const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] })

// Visitor statistics. Some browsers block this, and the site must still work there.
isSupported()
  .then((supported) => supported && getAnalytics(app))
  .catch(() => {})
