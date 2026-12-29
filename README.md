# Cozy Games Board

A place to collect simple board game rules and to track plays, winners and points
per session (a week or any other period).

Live at https://kwintenbuytaert.github.io/cozy-games-board/

## Development

```bash
npm install
npm run dev:local # develop with a local Firebase and test accounts, no real data
npm run dev       # develop with the real Firebase project
npm test          # test the security rules against a local Firebase
npm run check     # type check
npm run build     # production build in dist/
npm run preview   # serve the build, including offline support
```

`dev:local` and `test` download the Firebase emulator on first use. They need Node 22 or
newer and Java 25 or newer. The test accounts are Ada (admin), Pip (player) and Wes (waiting);
their data is gone when you stop. The emulator's own pages are at http://localhost:4000.

`dev`, `build` and `preview` need the four `VITE_FIREBASE_*` values in `.env.local`.

Every push to `main` is type-checked, built and deployed to GitHub Pages.

## Access

People sign in with Google and then wait until an admin approves them in the app.
`firestore.rules` enforces this. After changing it, run `npm test`, then paste the file in the
Firebase console under **Firestore Database > Rules** and publish it.

The first admin is set by hand: sign in once, then change `role` to `admin` in your document
under `members` in the Firebase console.

## Stack

Vue, Vite and TypeScript, with Firebase for sign-in and data.
Offline support is a small hand-written service worker: `src/sw.js` is the template
and `vite.config.js` fills in the list of files to cache.

After a new version is deployed, an installed app downloads it in the background and
shows it the next time it is opened.

## Planned

- **Games:** formatted rules, plus a score setup per game (position or points).
- **Score formula:** converts a game's result to a common scale.
- **Sessions:** plays with players, winner and points.
- **Session board:** most plays, most wins and a leaderboard on converted scores.
