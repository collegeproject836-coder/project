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
| `src/lib` | Saved data, email, résumé files, page links |
| `src/styles` | Design. The order in `index.css` matters |
| `src/assets` | Pictures and fonts |
| `src/firebase.js` | Connection to the Firebase project |
| `firestore.rules` | Database security rules, to paste in the Firebase console |
| `storage.rules` | Résumé file security rules, to paste in the Firebase console |
| `email-service` | Google Apps Script that emails applications automatically |

## Admin page

Add `/admin` to the site address, for example `http://localhost:5173/admin`, and enter the admin password. How to change the password is explained in `src/lib/adminLogin.js`.

## Automatic email

Follow the steps at the top of `email-service/Kindword-Email-Service.gs`. Then either:

- paste the Web app URL in Admin > Overview > Email service, which turns it on in that browser only, or
- copy `.env.example` to `.env`, paste the URL there and build again, which turns it on for every visitor.

## Before real people use it

- Jobs and applications are saved in each visitor's own browser. Visitors do not see each other's jobs until there is an online database.
- The admin password is checked in the browser, so it does not protect private data. Use Firebase Authentication once the site uses the online database.
