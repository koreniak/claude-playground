/** PokéAPI base URL. Override with VITE_POKEAPI_BASE_URL, e.g. to simulate a network failure. */
export const POKEAPI_BASE_URL: string =
  import.meta.env.VITE_POKEAPI_BASE_URL ?? 'https://pokeapi.co/api/v2'
