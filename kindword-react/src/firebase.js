import { initializeApp } from '@firebase/app'
import { browserLocalPersistence, browserPopupRedirectResolver, indexedDBLocalPersistence, initializeAuth } from '@firebase/auth'
import { getFirestore } from '@firebase/firestore'
import { IN_APP } from './lib/app'

// The values are in .env (see .env.example). They are not secret: every visitor's browser receives them.
// Data is protected by the security rules in firestore.rules.
const env = import.meta.env
export const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID,
})
export const db = getFirestore(app)
export const auth = initializeAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence],
  popupRedirectResolver: IN_APP ? undefined : browserPopupRedirectResolver, // opens the Google window
})
