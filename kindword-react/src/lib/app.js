/*
  The Android apps open the website itself, and say which app they are: 'site' or 'admin'.
  The copy of the pages stored inside an app is built with VITE_APP.
*/
const app = window.KindwordApp
const kind = import.meta.env.VITE_APP || (app ? app.kind?.() || 'site' : '')
/** True inside the Android apps. */
export const IN_APP = !!kind
/** True in the Android admin app, which contains only the admin pages. */
export const ADMIN_APP = kind === 'admin'

// An app's page cannot share or copy by itself, so the app does it.
if (IN_APP && window.KindwordApp?.share) {
  Object.defineProperty(navigator, 'share', { value: async ({ text }) => window.KindwordApp.share(text) })
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text) => window.KindwordApp.copy(text) } })
}

/** The app opens files with other apps on the phone, because its page cannot show or download them. */
export const canOpenInApp = () => IN_APP && typeof window.KindwordApp?.openFile === 'function'

/* The "Web client" of Google sign-in in the Firebase project. It is public, not a password. */
const GOOGLE_CLIENT = '471384049117-24jni93vi5t4cduv8it5tp326nfjs8vu.apps.googleusercontent.com'
/** The app shows the Google accounts on the phone, because Google does not allow its login page inside an app's page. */
export const canUseGoogleInApp = () => IN_APP && typeof window.KindwordApp?.googleSignIn === 'function'

/** Resolves with Google's proof of who this is. Rejects with a code: app/canceled, app/network or app/setup. */
export const googleTokenFromApp = () =>
  new Promise((resolve, reject) => {
    window.kindwordGoogle = (token, problem) => (token ? resolve(token) : reject({ code: `app/${problem}` }))
    window.KindwordApp.googleSignIn(GOOGLE_CLIENT)
  })

export async function openInApp(blob, name) {
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '')
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
  window.KindwordApp.openFile(name, blob.type, base64)
}
