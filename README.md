# Pokédex

A small, animated Pokémon catalog with data loaded live from [PokéAPI](https://pokeapi.co/docs/v2).

Live site: https://koreniak.github.io/claude-playground/

## Features

- **Catalog**: cards with official artwork, number, name and primary type, 24 at a time,
  with "Load more" and a "Showing X of Y Pokémon" counter. Long names end with "…" and show
  in full on hover. Loading skeletons and clear error messages with "Try again".
- **Sorting** of the whole catalog and of search results: lowest or highest number, name A–Z or
  Z–A. PokéAPI cannot sort, so the full list of names is sorted in the browser. In number order,
  alternate forms (Mega, Gmax, regional; numbers from 10001) come after the Pokédex.
- **Back to top** button in the bottom-right corner after scrolling down.
- **Search** across all Pokémon in PokéAPI, not only the loaded cards: by part of the name
  (`char`, `mr mime`) or by number (`25`, `025`, `#25`). Results also come 24 at a time.
- **Details dialog**: artwork, genus, description, height, weight, base stats and abilities.
  Previous / Next buttons and the ← → keys move between Pokémon; Esc or Back closes it.
- **Light and dark theme**: follows the system setting until you pick one; the choice is saved.
- Search text, order and the open Pokémon live in the address, so links and Back / Forward work.
- Animations respect the system "reduce motion" setting.

## Stack

- [Vite](https://vite.dev) 8 + [React](https://react.dev) 19 + TypeScript
- [Tailwind CSS](https://tailwindcss.com) v4 with custom CSS variables
- [shadcn/ui](https://ui.shadcn.com) components (Radix UI) and [lucide-react](https://lucide.dev) icons
- [React Router](https://reactrouter.com) for pages, [Motion](https://motion.dev) for animations
- [Vitest](https://vitest.dev) + [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) in jsdom
- [Oxlint](https://oxc.rs/docs/guide/usage/linter) for linting

## Getting started

Requires Node.js 24.

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

## Scripts

| Script            | What it does                                                          |
| ----------------- | --------------------------------------------------------------------- |
| `npm run dev`     | Start the dev server at http://localhost:5173                         |
| `npm run build`   | Type-check and build to `dist/`                                       |
| `npm run preview` | Serve the build locally at http://localhost:4173/claude-playground/   |
| `npm run lint`    | Lint with Oxlint                                                      |
| `npm test`        | Run the tests once with Vitest                                        |

## Pages and addresses

| Address                 | What it shows                                          |
| ----------------------- | ------------------------------------------------------ |
| `/`                     | Home: what the site is, and a "Go to Pokémon" button   |
| `/pokemon`              | The catalog                                            |
| `/pokemon?q=<text>`     | Search results for `<text>`                            |
| `/pokemon?sort=<order>` | The catalog in `number-desc`, `name-asc` or `name-desc` order |
| `/pokemon?pokemon=<id>` | The catalog with the details dialog of Pokémon `<id>`  |
| any other path          | Redirects to `/`                                       |

`q`, `sort` and `pokemon` can be combined. Without `sort` the order is `number-asc`. On the live site all addresses start with `/claude-playground`.

## Configuration

| Variable                | Default                     | Purpose                                                  |
| ----------------------- | --------------------------- | -------------------------------------------------------- |
| `VITE_POKEAPI_BASE_URL` | `https://pokeapi.co/api/v2` | PokéAPI base URL; point it at an unreachable host to test the error state |

The theme is stored in `localStorage` under `pokedex-theme`.

## Architecture

The code follows [Feature-Sliced Design](https://feature-sliced.design).

```
src/
  main.tsx              entry point
  app/                  app setup: router, root layout, global styles
  pages/
    home/               home page
    pokemon-catalog/    catalog page
  widgets/
    header/             logo, navigation, theme toggle
    pokemon-catalog/    catalog: paging, search results and details dialog together
  features/
    pokemon-search/     search field, `?q=` state, search across the full Pokémon list
    pokemon-details/    details dialog, `?pokemon=` state, profile loading
    theme-toggle/       light / dark switch button
  entities/
    pokemon/            PokéAPI requests, types, formatting, card, grid and profile views
  shared/
    api/                `getJson` and `ApiError`: user-readable network and HTTP errors
    config/             environment values (`POKEAPI_BASE_URL`)
    lib/                `cn` helper, theme storage and `useTheme`
    ui/                 shadcn components and small shared UI (loading, error, icon)
    test/               Vitest setup
```

### Rules

- A layer may import only from layers below it: `app → pages → widgets → features → entities → shared`.
- Import a slice only through its public API (`index.ts`), e.g. `@/entities/pokemon`.
  Tests may also use a slice's `testing.ts` (fixtures and helpers), e.g. `@/entities/pokemon/testing`.
- `@/` points to `src/`.
- Add shadcn components with `npx shadcn@latest add <name>`; `components.json` puts them in `src/shared/ui`.

### Data flow

- All requests go through `getJson` in `src/shared/api/http.ts`. It turns network failures
  and non-OK statuses into an `ApiError` with a message the UI shows as is.
- The catalog (`widgets/pokemon-catalog/model/usePokemonCatalog.ts`) loads a page of 24
  names, then the details of each Pokémon. A new request cancels the previous one.
- Search (`features/pokemon-search`) loads the full list of names once per visit, filters it
  with `matchPokemon`, and loads details for 24 matches at a time. It waits 300 ms after
  the last key press.
- The details dialog (`features/pokemon-details`) loads the Pokémon, then its species for the
  description. If the species request fails, the dialog shows the rest. Loaded profiles are
  cached for the visit. A request that takes more than 15 s fails and offers "Try again".
- The theme script in `index.html` applies the saved theme before the first paint;
  keep it in step with `src/shared/lib/theme/theme.ts`.

## Tests

Tests sit next to the code as `*.test.ts(x)`. They run in jsdom and mock `fetch` or the
API functions with fixtures, so they need no network. `vite.config.test.ts` checks the `base` path for dev,
build and preview.

## CI

`.github/workflows/ci.yml` runs lint, tests and the build on every push and pull request.

## Deploy

`.github/workflows/deploy.yml` deploys the site to GitHub Pages on every push to `main`
(or by hand with "Run workflow"). It runs the tests, builds, and uploads `dist/`.

- The site lives under `/claude-playground/`. `vite.config.ts` sets this `base` for
  `vite build` and `vite preview`; the dev server and tests stay on `/`.
  React Router gets the same path as `basename` (`src/app/router.tsx`).
- GitHub Pages cannot rewrite unknown paths to `index.html`. The workflow copies
  `index.html` to `404.html`, so opening `/claude-playground/pokemon` directly or reloading
  it shows the app. Such pages still return HTTP status 404.
- If the repository is renamed, update `base` in `vite.config.ts` and the test in
  `vite.config.test.ts`.

## Branches and releases

- `main` is the deployed branch. It is protected: changes come only through a pull request
  with a passing "Lint, test and build" check; force pushes and deletion are blocked.
- `dev` collects changes and is checked before a release.
- Each commit goes on its own branch from `dev` → pull request into `dev` → check `dev` →
  pull request from `dev` into `main`.
- Each commit bumps the version in `package.json` and `package-lock.json`:

  ```bash
  npm version patch --no-git-tag-version
  ```
