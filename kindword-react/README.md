# Kindword

A job referral website, built with React and Vite.

## Start it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```
npm install
npm start
```

The site opens in your browser. Changes to the code show up straight away.

## Put it online

```
npm run build
```

Upload everything inside the `dist` folder to your web host. Opening `dist/index.html` by double-clicking does not work; it needs a web server. To check the build on your computer, run `npm run preview`.

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/pages` | One file per page |
| `src/components` | Parts used on several pages: header, footer, menu, job cards, email box |
| `src/lib` | Database, accounts, email, résumé files, page links |
| `src/styles` | Design. The order in `index.css` matters |
| `src/assets` | Pictures and fonts |
| `src/firebase.js` | Connection to the Firebase project |
| `firestore.rules` | Database security rules. Publish them after every change with `firebase deploy --only firestore:rules` |
| `storage.rules` | Not used now. Résumés are kept in Firestore |
| `email-service` | Google Apps Script that emails applications automatically |

## Admin page

Add `/admin` to the site address, for example `http://localhost:5173/admin`, and enter the admin password.

The password is the one of the Firebase user `admin@kindword.invalid` (`ADMIN_LOGIN` in `src/lib/account.js`). That is only a login name, not a real mailbox, so no email can reset it. Its User UID must be in `isAdmin()` in `firestore.rules`. To change the password, delete that user in the Firebase console and add it again with the new one. It then gets a new UID, so change the rules too.

To add another admin, add a document to the `admins` collection in Firestore with that person's User UID as its ID. They log in on the site first, then open `/admin`.

## Data

Jobs, applications and résumé PDFs are in Firestore. People need an account to post or apply. Saved and rejected jobs stay in each person's browser.

## Privacy and cookies

Visits are counted with Google Analytics only after the visitor allows it (`src/lib/cookies.js`). The text is in `src/pages/Privacy.jsx`. Keep it true when you change what the site collects or shares.

## Automatic email

Follow the steps at the top of `email-service/Kindword-Email-Service.gs`. Then either:

- paste the Web app URL in Admin > Overview > Email service, which turns it on in that browser only, or
- copy `.env.example` to `.env`, paste the URL there and build again, which turns it on for every visitor.

## Before real people use it

- Set `VITE_CONTACT_EMAIL` in `.env`, so the privacy page says who to ask about personal details.
- Accounts work without confirming the email address.
- The free Firebase plan has daily limits and 1 GB of storage. Watch Usage in the console.
