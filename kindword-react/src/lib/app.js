/** True inside the Android apps. */
export const IN_APP = !!import.meta.env.VITE_APP
/** True in the Android admin app, which contains only the admin pages. */
export const ADMIN_APP = import.meta.env.VITE_APP === 'admin'

// An app's page cannot share or copy by itself, so the app does it.
if (IN_APP && window.KindwordApp?.share) {
  Object.defineProperty(navigator, 'share', { value: async ({ text }) => window.KindwordApp.share(text) })
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text) => window.KindwordApp.copy(text) } })
}

/** The app opens files with other apps on the phone, because its page cannot show or download them. */
export const canOpenInApp = () => IN_APP && typeof window.KindwordApp?.openFile === 'function'

export async function openInApp(blob, name) {
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '')
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
  window.KindwordApp.openFile(name, blob.type, base64)
}
