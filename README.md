# Pokédex

A small, animated Pokémon catalog. The home page introduces the site; the catalog shows
Pokémon cards (official artwork, number, name and primary type) loaded live from
[PokéAPI](https://pokeapi.co/docs/v2), 24 at a time.

Live site: https://koreniak.github.io/claude-playground/

## Stack

- [Vite](https://vite.dev) + [React](https://react.dev) + TypeScript
- [Tailwind CSS](https://tailwindcss.com) v4 with custom CSS variables
- [shadcn/ui](https://ui.shadcn.com) components and [lucide-react](https://lucide.dev) icons
- [React Router](https://reactrouter.com) for pages, [Motion](https://motion.dev) for animations
- [Vitest](https://vitest.dev) + [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [Oxlint](https://oxc.rs/docs/guide/usage/linter) for linting

## Getting started

Requires Node.js 24.

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

## Scripts

| Script            | What it does                         |
| ----------------- | ------------------------------------ |
| `npm run dev`     | Start the dev server                 |
| `npm run build`   | Type-check and build to `dist/`      |
| `npm run preview` | Serve the production build locally at http://localhost:4173/claude-playground/ |
| `npm run lint`    | Lint with Oxlint                     |
| `npm test`        | Run the tests once with Vitest       |

## Pages

| Route      | Page                                              |
| ---------- | ------------------------------------------------- |
| `/`        | Home: what the site is, and a "Go to Pokémon" button |
| `/pokemon` | The Pokémon catalog with "Load more"              |

The app uses client-side routing. See [Deploy](#deploy) for how direct links and reloads
work on GitHub Pages.

## Configuration

| Variable                | Default                     | Purpose                                                  |
| ----------------------- | --------------------------- | -------------------------------------------------------- |
| `VITE_POKEAPI_BASE_URL` | `https://pokeapi.co/api/v2` | PokéAPI base URL; point it at an unreachable host to test the error state |

## Project structure

The code follows [Feature-Sliced Design](https://feature-sliced.design):

```
src/
  app/        app setup: providers, router, layout, global styles
  pages/      route pages: home, pokemon-catalog
  widgets/    large page blocks: header, pokemon-catalog
  entities/   business entities: pokemon (API, types, card UI)
  shared/     reusable code without business logic: ui (shadcn), api, config, lib, test
```

Rules:

- A layer may import only from layers below it: `app → pages → widgets → features → entities → shared`.
- Import a slice only through its public API (`index.ts`), e.g. `@/entities/pokemon`.
  Tests may also use `@/entities/pokemon/testing`.
- Add shadcn components with `npx shadcn@latest add <name>`; `components.json` puts them in `src/shared/ui`.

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
