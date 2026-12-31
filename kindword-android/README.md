# Kindword for Android

Two apps made from `kindword-react`, for Android 8 or newer. The pages are inside the apps. Jobs and applications come from Firestore.

| App | File | Build it from the main folder |
| --- | --- | --- |
| Kindword, for everyone | `Kindword.apk` | `node kindword-android/build.mjs site` |
| Kindword Admin | `Kindword-Admin.apk` | `node kindword-android/build.mjs admin` |

## Update an app

Do this after changing the website or `kindword-react/.env`:

1. In `apps.json`, raise that app's `code` by 1, and change `version` if you like.
2. Build it, then install the new file over the old app.

## Google sign-in

The app shows the Google accounts on the phone. This only works when the Firebase project knows the app: Project settings > Your apps > Android, package name `com.refer.app` (the same as `id` in `apps.json`), with the SHA-1 of the signing key:

`7F:D1:A2:DB:C8:C7:AF:19:2E:08:D6:EC:36:24:4B:9F:31:16:8D:B4`

If you publish on Google Play, also add the SHA-1 that Play Console shows under App signing.

## Signing key

Both apps are signed with `D:/android-keys/kindword-admin.jks`. Its password is in `kindword-admin.properties`. Back up both files somewhere private. Without them you cannot update installed apps. Never upload them.
