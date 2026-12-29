# Cozy Games Board: notes for agents

## Goal

A place to collect simple, formatted rules for board games, and to track plays during a
"session" (a week or any other period): who played, who won and all the points.

- Place decides everything; there are no score formulas. A game is scored by order, by highest
  points or by lowest points.
- A game lists the modes it supports: solo, teams, cooperative. Every play chooses one. The first in the
  list is the default, chosen in advance in the wizard.
- Each session has its own leaderboard, with metrics such as wins, win rate and average ranking.
  There is no leaderboard across sessions.
- Metrics are stored and updated when a play is saved, not recomputed on each visit.

## Status

An installable, offline-capable app in Dutch, with Google sign-in, approval of accounts and pages. The
navigation bar has the played games and the leaderboard; the menu button at the top right of every
page (`src/AppShell.vue`) opens the rest. Players can be listed, added and edited, with a picture, and the admin
links each account to a player. Games can be listed, added and edited by everyone approved. Sessions
can be created and edited, with players added and removed, and `src/data/sessions.ts` knows which one
is current (`currentSession`, `participants`). Everyone in a session can log a play with the wizard
in `src/wizard/`: `openWizard()` starts it, `steps.ts` holds its rules without Vue or Firebase, and
`savePlay()` in `src/data/plays.ts` saves the play together with the metrics (`src/scoring.ts`).
The landing page lists the plays of the current session, to search, sort by score, correct and delete:
`PlayHistory.vue` combines the pure `src/play-history.ts` with `src/data/play-pages.ts`, which reads 20
plays at a time. Those lists aren't live: raise `playChanges` after writing plays without `savePlay()`.
Searching on a game or player needs the indexes of `firestore.indexes.json` in the Firebase console.
The leaderboard ranks the players of the current session, also for a single game: `src/leaderboard.ts`
has the metrics and the sorting.
A player's page shows their metrics, relations (`src/relations.ts`: nemesis, squire and who they played
with most) and own history in the current session. The figures come from the participant document that is
already loaded, so they cost no extra reads.
The menu and the sign-in screen have an install button (`src/install.ts`) and "Weergave": three color
combinations, and light, dark or automatic, remembered per device (`src/theme.ts`).
From Beheer, the admin can recalculate a session and merge two players who are the same person:
`src/data/maintenance.ts` with the pure `src/maintenance.ts`. A merge takes many transactions; every step
must stay safe to repeat, because running it again is how an interrupted one is finished. Something new that
refers to a player ID must be added to the merge.

## Access

- People sign in with Google (`src/account.ts`) and get a `members/{uid}` document with role
  `pending`. An admin approves them in the app (`src/MemberList.vue`), which makes them `player` and
  links them to a player.
- Everyone else sees nothing. An account is not the same as a player in a game: people can play
  without one.
- Approved people see the name and picture of everyone in the app. They can add and edit games,
  which all sessions share, and create sessions. They edit only their own profile; the admin can
  edit all of them.
- Sessions are private. Everyone in a session can add players to it, and log, correct or delete
  its plays. Someone who is not in it sees only its name and dates. The admin sees and manages all.
- An invite link (`src/data/invites.ts`, `JoinSessionPage.vue`) lets approved people add themselves to a
  session. It holds a secret code, works until someone in the session turns it off, and never replaces
  the approval by the admin: a new person signs in, waits, and can then join. Joining opens their own profile, to
  choose a name and picture.
- The first admin was set by hand in the Firebase console. The app can't make admins.
- Sign in with a popup, never a redirect: redirects break because the app runs on `github.io`
  and not on the Firebase domain.
- Email addresses are visible only to the person and to admins. Keep it that way.

## Storage: Firebase

- Firestore, Standard edition, on the free Spark plan. Don't use anything that needs billing.
- `firestore.rules` protects the data and closes everything it doesn't mention, so each new
  collection needs rules and tests. The owner publishes the file by pasting it into the Firebase
  console: say so whenever it changes.
- Every write goes through `save()` in `src/data/save.ts`. A plain `setDoc` or `updateDoc` queues
  silently when offline, and its promise then never settles.
- Writing many documents: in groups of `DOCUMENTS_AT_ONCE` (`src/groups.ts`), because of the limits on
  rules, and so that doing it again finishes the rest. Only a play is saved in one transaction as a whole.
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
npm run test:unit # unit tests, without Firebase
npm run check     # type check
npm run build     # production build in dist/
npm run preview   # serve the build, including offline support
```

Run `check`, `test:unit` and `build` before calling a change done. The deploy runs all three. Unit
tests load `.ts` files directly, which needs Node 22.18 or newer. A file that is unit tested imports
others with their extension (`'./scoring.ts'`), and never imports Firebase or `.vue` files. Run `npm test` after
changing `firestore.rules`. It needs Java 25 or newer and downloads the Firebase emulator. If you
can't run it, say so and ask the owner to.

## Things to know

- **Deploy:** the owner's push to `main` runs `.github/workflows/deploy.yml` and publishes to
  https://kwintenbuytaert.github.io/cozy-games-board/
- **Paths:** the app runs in a subfolder, so `base` is `./`. Use relative URLs. GitHub Pages has
  no server-side rewrites, so pages live in the URL hash (`src/router.ts`). Register a page in
  `src/routes.ts`; its links in the navigation and menu then appear by themselves.
- **Text:** everything on screen is in Dutch (Belgium), informal, and lives in `src/text.ts`. Code,
  comments and commits are in English.
- **Lists:** follow a collection with `liveList()` (`src/data/live.ts`), wrap it in `LiveContent.vue`,
  and use the `.list` and `.row` styles in `src/app.css`: compact rows, not a card per item.
- **Colors and buttons:** all colors are tokens in `src/app.css`; `tests/unit/contrast.test.js` checks them
  for every theme. Only the one main button of a screen is solid, the rest is `class="quiet"`.
- **Dialogs:** use `ModalDialog.vue`, `ChoiceDialog.vue` or `ConfirmDialog.vue`, never a bare `<dialog>`.
- **Icons:** after changing `public/icon.svg`, run `node scripts/make-icons.js` for the phone icons.
- **Offline:** `src/sw.js` is a template. `vite.config.js` fills in the version and file list at
  build time. Don't load code with `import()`: a tab left open during an update would fail.
- **Browser storage:** all projects on `kwintenbuytaert.github.io` share it. Prefix every key and
  cache name with `cozy-games-board-`.
