/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Overrides the PokéAPI base URL, e.g. to simulate a network failure. */
  readonly VITE_POKEAPI_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
