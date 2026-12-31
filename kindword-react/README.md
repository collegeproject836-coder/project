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

Add `/admin` to the site address, for example `http://localhost:5173/admin`, and log in with an admin account.

To make someone an admin, open Firestore Database in the Firebase console and add a document to the `admins` collection. Its ID must be that person's User UID, from Authentication > Users.

## Data

Jobs, applications and résumé PDFs are in Firestore. People need an account to post or apply. Saved and rejected jobs stay in each person's browser.

## Automatic email

Follow the steps at the top of `email-service/Kindword-Email-Service.gs`. Then either:

- paste the Web app URL in Admin > Overview > Email service, which turns it on in that browser only, or
- copy `.env.example` to `.env`, paste the URL there and build again, which turns it on for every visitor.

## Before real people use it

- Add a privacy notice: the site stores names, emails and résumés, and counts visits.
- Accounts work without confirming the email address.
- The free Firebase plan has daily limits and 1 GB of storage. Watch Usage in the console.
