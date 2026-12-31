import { initializeApp } from '@firebase/app'
import { getAnalytics, isSupported } from '@firebase/analytics'

// The values are in .env (see .env.example). They are not secret: every visitor's browser receives them.
// Data is protected by the security rules in firestore.rules.
const env = import.meta.env
const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID,
}

if (!firebaseConfig.apiKey) console.warn('Firebase is off: the VITE_FIREBASE_ values are missing from .env')

export const app = firebaseConfig.apiKey ? initializeApp(firebaseConfig) : null

// Visitor statistics. Some browsers block this, and the site must still work there.
if (app)
  isSupported()
    .then((supported) => supported && getAnalytics(app))
    .catch(() => {})
