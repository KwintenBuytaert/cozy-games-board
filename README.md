# Cozy Games Board

A place to collect simple board game rules and to track plays, winners and points
per session (a week or any other period).

Live at https://kwintenbuytaert.github.io/cozy-games-board/

## Development

```bash
npm install
npm run dev       # local development
npm run check     # type check
npm run build     # production build in dist/
npm run preview   # serve the build, including offline support
```

Every push to `main` is checked, built and deployed to GitHub Pages.

## Stack

Vue, Vite and TypeScript. Vue is the only runtime dependency.
Offline support is a small hand-written service worker: `src/sw.js` is the template
and `vite.config.js` fills in the list of files to cache.

After a new version is deployed, an installed app downloads it in the background and
shows it the next time it is opened.

## Planned

- **Games:** formatted rules, plus a score setup per game (position or points).
- **Score formula:** converts a game's result to a common scale.
- **Sessions:** plays with players, winner and points.
- **Session board:** most plays, most wins and a leaderboard on converted scores.
