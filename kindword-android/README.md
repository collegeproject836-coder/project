# Kindword for Android

Two apps made from `kindword-react`, for Android 8 or newer. They open the website (`url` in `apps.json`), so a change to the website shows in the apps by itself. A copy of the pages is stored inside each app for when the website cannot be reached.

| App | File | Build it from the main folder |
| --- | --- | --- |
| Kindword, for everyone | `Kindword.apk` | `node kindword-android/build.mjs site` |
| Kindword Admin | `Kindword-Admin.apk` | `node kindword-android/build.mjs admin` |

## Update an app

Changes to the website need no new APK. Build a new one after changing this folder, when the website gets a new address, or now and then to refresh the stored copy:

1. In `apps.json`, raise that app's `code` by 1, and change `version` if you like.
2. Build it, then install the new file over the old app.

## Google sign-in

The app shows the Google accounts on the phone. This only works when the Firebase project knows the app: Project settings > Your apps > Android, package name `com.refer.app` (the same as `id` in `apps.json`), with the SHA-1 of the signing key:

`7F:D1:A2:DB:C8:C7:AF:19:2E:08:D6:EC:36:24:4B:9F:31:16:8D:B4`

If you publish on Google Play, also add the SHA-1 that Play Console shows under App signing.

## Notifications

`News.java` asks Firestore for news with the login of the person who uses the app. It does that:

- at once, when the website's sender (`kindword-react/api/ping.js`, on Vercel) signals the phone through Firebase Cloud Messaging (`Push.java`). The signal has no details in it.
- about every 30 minutes (15 in the admin app), in case the signal did not arrive or the sender is not set up.

The sender needs `FIREBASE_SERVICE_ACCOUNT` in the Vercel project: Settings > Environment Variables, with the whole text of the service account file (Firebase > Project settings > Service accounts). This is a secret. Never put it in `.env`, in a name that starts with `VITE_`, or on GitHub.

Google's messaging library is listed in `libraries.json`. The build downloads it once.

What people are told:

- Kindword: someone applied to your job, or your application moved to another stage.
- Kindword Admin: a new job, or a new application.

The question, and the switch in Profile (Overview in the admin app), are in `kindword-react/src/lib/news.js` and `components/News.jsx`.

## Signing key

Both apps are signed with `D:/android-keys/kindword-admin.jks`. Its password is in `kindword-admin.properties`. Back up both files somewhere private. Without them you cannot update installed apps. Never upload them.
