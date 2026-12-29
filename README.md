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
npm run test:unit # unit tests, without Firebase
npm run check     # type check
npm run build     # production build in dist/
npm run preview   # serve the build, including offline support
```

Everything needs Node 22.18 or newer. `dev:local` and `test` download the Firebase emulator on
first use, and also need Java 25 or newer. The test accounts are Ada (admin), Pip (player) and Wes (waiting),
with players, games, two sessions and 60 plays (`scripts/seed-data.js`). Changes are gone when you
stop. The emulator's own pages are at http://localhost:4000.

`dev`, `build` and `preview` need the four `VITE_FIREBASE_*` values in `.env.local`.

Every push to `main` is type-checked, unit tested, built and deployed to GitHub Pages.

All text on screen is in Dutch (Belgium) and lives in `src/text.ts`.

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

- **Games:** a shared list, each scored by order, highest points or lowest points, and played solo,
  in teams or cooperatively. Formatted rules may follow later.
- **Sessions:** plays with players, places and points, visible only to the people in the session.
  Others see just its name and dates.
- **Leaderboard:** per session, on wins, win rate, average ranking and more.
