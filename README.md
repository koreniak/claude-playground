# Pokédex

A small, animated Pokémon catalog. The home page introduces the site; the catalog shows
Pokémon cards (official artwork, number, name and primary type) loaded live from
[PokéAPI](https://pokeapi.co/docs/v2), 24 at a time.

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
| `npm run preview` | Serve the production build locally   |
| `npm run lint`    | Lint with Oxlint                     |
| `npm test`        | Run the tests once with Vitest       |

## Pages

| Route      | Page                                              |
| ---------- | ------------------------------------------------- |
| `/`        | Home: what the site is, and a "Go to Pokémon" button |
| `/pokemon` | The Pokémon catalog with "Load more"              |

The app uses client-side routing. When you deploy `dist/`, configure the host to serve
`index.html` for unknown paths, so that opening `/pokemon` directly works.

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
