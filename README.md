<img src="public/icons/splat-icon-192x192.png" alt="Smeerbeer logo: a white bear with a hand on its belly, a splat of ointment, on a berry red tile" width="96" height="96">

# Smeerbeer

Keeps track of medicines and supplements: what to take today, what was taken, and which
packages are at hand. Phone first, installable as a PWA, and fully offline.

Everything stays on the device, in IndexedDB and unencrypted. There is no server, no account
and no analytics. Clearing the browser's data also clears Smeerbeer,
so Settings can save a backup file and restore it.

## Development

```bash
npm ci
npm start               # dev server on http://localhost:4200
npm test                # unit tests (Vitest)
npm run build
npm run e2e             # Playwright + axe accessibility checks against the production build
npm run format          # Prettier
node scripts/icons.mjs  # redraw the PNG icons after changing public/favicon.svg
```

Stack: Angular (standalone components, signals), TypeScript strict, and Rubik bundled locally
through Fontsource. A strict Content Security Policy blocks any outside connection.

- `src/app/core`: data and rules, without any screens
- `src/app/features`: the screens
- `src/app/shared`: reusable parts, such as the medicine icon and the body figure

## How the data works

- **A dose is planned, not stored.** `core/schedule.ts` works out the doses of a day from a
  medicine's plans. Only what the user logs is stored, so a dose counts as missed when its day
  is over and nothing was logged. Optional schedules are the exception: their doses are never
  missed.
- **Plans are kept.** Changing a schedule adds a plan from today on, so past days keep the
  schedule they had.
- **Body parts are stored by name.** `shared/body-shape.ts` holds the drawing and the names.
  The drawing can change freely, but renaming an area needs a step that updates the log.
- **Storage names are the app's own, and keep the old name.** Apps on the same github.io address share browser storage,
  so the database is called `doosje` and the theme setting `doosje-theme`. The app was called Doosje before 0.25.0. Renaming these, or
  `app: 'doosje'` in backup files, would lose the stored data or refuse older backups.

## Languages

The app is in English and Dutch. The English text is the key: `tr('Add a step')` shows it, or its
Dutch text from `core/nl.ts`. The build fails on a text without a Dutch one. Texts that are the same
in English only are told apart by what follows a `|`, as in `tr('Back|body')`.

Texts are translated when they are shown and never stored. Body parts and the places "Home" and
"Work bag" are stored in English, so a log and a backup work in both languages. The choice is kept
as `smeerbeer-language`.

## Themes

The colors are CSS variables in `src/styles.css`. Raspbearry is the default and the others override
it, each in light and dark. The choice is kept as `smeerbeer-palette`. The names are puns,
with their own Dutch versions in `core/nl.ts`. The logo in the app follows the theme (`--logo`, drawn
from `shared/bear-shape.ts`). The installed icon and the favicon stay berry red: Chrome wants one
manifest at a fixed address and asks the user before it changes an icon.
A new theme also needs its page color in `theme.js`, `index.html` and `theme.service.ts`.

## Colors of the installed app

Android colors the strip behind its gesture bar with `theme_color` from `manifest.webmanifest`. It
takes one color for all themes, and the page can't change it, so it is a neutral dark gray, close to
the tab bar (`--card`) in every dark theme. `background_color` is the same, because some versions of
Chrome show that one in the strip. An installed app picks up a change late, or after installing it again.

## Deployment

GitHub Actions runs the unit tests, the build and the browser tests on every pull request.
Pushes to `main` deploy to GitHub Pages under `/med-app/`. Pages must be set to **Source:
GitHub Actions** in the repository settings. Hash routing (`/#/week`) keeps links working there.

Every pull request that changes the app raises the version in `package.json` and adds a section
to `CHANGELOG.md`; `npm run version:check` checks both.
