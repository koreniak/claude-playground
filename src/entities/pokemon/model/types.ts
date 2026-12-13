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

/** The fields of `GET /pokemon/{name}` that the catalog uses. */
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
