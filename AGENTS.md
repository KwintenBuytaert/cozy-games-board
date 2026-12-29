# Cozy Games Board: notes for agents

## Goal

A place to collect simple, formatted rules for board games, and to track plays during a
"session" (a week or any other period): who played, who won and all the points.

- Each game has a configurable score section: position only, or numbers.
- Each game has a formula that transforms/rebases its score to a general score system.
- The session board uses those converted scores. It shows most plays, most wins and a
  leaderboard based on the relative scores.

## Status

An installable, offline-capable app with Google sign-in and approval of players. Games, plays,
sessions and pictures don't exist yet.

## Access

- People sign in with Google (`src/account.ts`) and get a `members/{uid}` document with role
  `pending`. An admin approves them in the app (`src/MemberList.vue`), which makes them `player`.
- Approved players may see everything and add plays, scores and pictures. Everyone else sees
  nothing. An account is not the same as a player in a game: people can play without one.
- The first admin was set by hand in the Firebase console. The app can't make admins.
- Sign in with a popup, never a redirect: redirects break because the app runs on `github.io`
  and not on the Firebase domain.
- Email addresses are visible only to the person and to admins. Keep it that way.

## Storage: Firebase

- Firestore, Standard edition, on the free Spark plan. Don't use anything that needs billing.
- `firestore.rules` protects the data and closes everything it doesn't mention, so each new
  collection needs rules and tests. The owner publishes the file by pasting it into the Firebase
  console: say so whenever it changes.
- Pictures: Cloud Storage needs billing, so compress them in the browser and store them in
  Firestore (documents are limited to 1 MiB). Aim for about 150 KB, plus a small thumbnail.
- Config comes from four `VITE_FIREBASE_*` variables: `.env.local` on this computer (ignored by
  git) and GitHub Actions variables for the deploy. Don't print or commit the values. The build
  fails if one is missing.
- Never use a service account key.

## Git: the owner pushes

- **Never push, pull or fetch.** The remote uses HTTPS with the owner's personal fine-grained
  access token, which agents don't have. The owner runs `git push`.
- Commit your own finished changes locally, after `check` and `build` pass. Leave the owner's
  unrelated changes alone. Don't amend or rewrite commits that may already be pushed.
- Never ask for the token, and never write it to a file, a command or the git config.
- This computer's `gh` login and SSH keys belong to a work account. Don't use them here, and
  don't change the remote to SSH.
- Keep this folder's local git config: the personal name, the no-reply email and the empty
  `credential.helper` line, which blocks the work login.
- The repo is public. Commit no secrets, private email addresses or personal data.
- If a check prints git config or logs, mask anything starting with `github_pat_` or `ghp_`.

## Deleting files

Ask the owner explicitly before deleting any file, and name the files. This holds even when the
tools already allow deletion. Git's own temporary files in `.git` and build output in `dist/`
are the only exceptions.

## Stack

Vue 3 (`<script setup lang="ts">`), Vite and TypeScript. The owner chose Vue and doesn't want
Svelte.

Keep dependencies minimal: Vue and Firebase are the only runtime dependencies. Prefer a small piece of own code
or a browser feature, and ask before adding a package.

## Commands

```bash
npm install
npm run dev:local # local Firebase with test accounts; use this for development
npm run dev       # the real Firebase project, with real data
npm test          # security rules, against a local Firebase
npm run check     # type check
npm run build     # production build in dist/
npm run preview   # serve the build, including offline support
```

Run `check` and `build` before calling a change done. The deploy runs both. Run `npm test` after
changing `firestore.rules`. It needs Java 25 or newer and downloads the Firebase emulator. If you
can't run it, say so and ask the owner to.

## Things to know

- **Deploy:** the owner's push to `main` runs `.github/workflows/deploy.yml` and publishes to
  https://kwintenbuytaert.github.io/cozy-games-board/
- **Paths:** the app runs in a subfolder, so `base` is `./`. Use relative URLs. GitHub Pages has
  no server-side rewrites, so use hash-based URLs if the app gets multiple pages.
- **Offline:** `src/sw.js` is a template. `vite.config.js` fills in the version and file list at
  build time. Don't load code with `import()`: a tab left open during an update would fail.
- **Browser storage:** all projects on `kwintenbuytaert.github.io` share it. Prefix every key and
  cache name with `cozy-games-board-`.
- **Score formulas:** users will type these. Parse them; never use `eval` or `new Function`.
