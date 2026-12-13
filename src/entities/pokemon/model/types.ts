/** One entry of `GET /pokemon?limit=&offset=`. */
export interface NamedApiResource {
  name: string
  url: string
}

/** Response of `GET /pokemon?limit=&offset=`. */
export interface PokemonListResponse {
  count: number
  next: string | null
  previous: string | null
  results: NamedApiResource[]
}

/** The fields of `GET /pokemon/{name}` that the catalog and the details dialog use. */
export interface PokemonDetailResponse {
  id: number
  name: string
  sprites: {
    front_default: string | null
    other?: {
      'official-artwork'?: {
        front_default: string | null
      }
    }
  }
  types: Array<{
    slot: number
    type: NamedApiResource
  }>
  /** In decimetres. */
  height?: number | null
  /** In hectograms. */
  weight?: number | null
  stats?: Array<{
    base_stat: number | null
    stat: NamedApiResource | null
  }>
  abilities?: Array<{
    ability: NamedApiResource | null
    is_hidden: boolean
    slot: number
  }>
  species?: NamedApiResource | null
}

/** The fields of `GET /pokemon-species/{id}` that the details dialog uses. */
export interface PokemonSpeciesResponse {
  flavor_text_entries?: Array<{
    flavor_text: string | null
    language: NamedApiResource | null
  }>
  genera?: Array<{
    genus: string | null
    language: NamedApiResource | null
  }>
}

export interface PokemonStat {
  /** PokéAPI name, e.g. `special-attack`. */
  name: string
  value: number
}

export interface PokemonAbility {
  /** PokéAPI name, e.g. `solar-power`. */
  name: string
  isHidden: boolean
}

/**
 * View model for the details dialog. Missing values are left out (optional fields, empty
 * lists), so the UI never has to show `null`, `undefined` or an empty string.
 */
export interface PokemonProfile {
  id: number
  name: string
  imageUrl: string | null
  /** In slot order; at least the primary type, or `unknown`. */
  types: string[]
  heightM?: number
  weightKg?: number
  /** E.g. `Seed Pokémon`. */
  genus?: string
  description?: string
  stats: PokemonStat[]
  abilities: PokemonAbility[]
}

/** Name and number of one Pokémon, from the full list. */
export interface PokemonIndexEntry {
  id: number
  name: string
}

/** View model for one catalog card. */
export interface Pokemon {
  id: number
  name: string
  imageUrl: string | null
  primaryType: string
}

export interface PokemonPage {
  items: Pokemon[]
  hasMore: boolean
}
