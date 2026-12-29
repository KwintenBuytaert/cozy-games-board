# Cozy Games Board: notes for agents

## Goal

A place to collect simple, formatted rules for board games, and to track plays during a
"session" (a week or any other period): who played, who won and all the points.

- Each game has a configurable score section: position only, or numbers.
- Each game has a formula that transforms/rebases its score to a general score system.
- The session board uses those converted scores. It shows most plays, most wins and a
  leaderboard based on the relative scores.

## Status

Only the project setup exists: an installable, offline-capable start page. No features yet.

## Storage: Firebase

The Firebase project exists, but the app doesn't use it yet.

- Firestore, Standard edition, on the free Spark plan. Don't use anything that needs billing.
- Google sign-in. Security rules protect the data. The owner pastes them into the Firebase
  console.
- Pictures: Cloud Storage needs billing, so compress them in the browser and store them in
  Firestore (documents are limited to 1 MiB). Aim for about 150 KB, plus a small thumbnail.
- Config comes from four `VITE_FIREBASE_*` variables: `.env.local` on this computer (ignored by
  git) and GitHub Actions variables for the deploy. Don't print or commit the values.
- Never use a service account key.

Open decision, ask the owner: who may enter scores, and who may only view?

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

Keep dependencies minimal: Vue is the only runtime dependency. Prefer a small piece of own code
or a browser feature, and ask before adding a package.

## Commands

```bash
npm install
npm run dev       # local development, without the service worker
npm run check     # type check
npm run build     # production build in dist/
npm run preview   # serve the build, including offline support
```

Run `check` and `build` before calling a change done. The deploy runs both.

## Things to know

- **Deploy:** the owner's push to `main` runs `.github/workflows/deploy.yml` and publishes to
  https://kwintenbuytaert.github.io/cozy-games-board/
- **Paths:** the app runs in a subfolder, so `base` is `./`. Use relative URLs. GitHub Pages has
  no server-side rewrites, so use hash-based URLs if the app gets multiple pages.
- **Offline:** `src/sw.js` is a template. `vite.config.js` fills in the version and file list at
  build time. It only picks up files directly in `public/`, not in subfolders.
- **Browser storage:** all projects on `kwintenbuytaert.github.io` share it. Prefix every key and
  cache name with `cozy-games-board-`.
- **Score formulas:** users will type these. Parse them; never use `eval` or `new Function`.
