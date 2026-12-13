import { getJson } from '@/shared/api'
import { POKEAPI_BASE_URL } from '@/shared/config'

import type {
  Pokemon,
  PokemonDetailResponse,
  PokemonListResponse,
  PokemonPage,
} from '../model/types'

export const PAGE_SIZE = 24

export function toPokemon(detail: PokemonDetailResponse): Pokemon {
  const primary =
    detail.types.find((entry) => entry.slot === 1) ?? detail.types[0]

  return {
    id: detail.id,
    name: detail.name,
    imageUrl:
      detail.sprites.other?.['official-artwork']?.front_default ??
      detail.sprites.front_default ??
      null,
    primaryType: primary?.type.name ?? 'unknown',
  }
}

/** Loads one page of the catalog: the list, then each Pokémon's details in parallel. */
export async function fetchPokemonPage(
  offset: number,
  limit: number = PAGE_SIZE,
  signal?: AbortSignal,
): Promise<PokemonPage> {
  const list = await getJson<PokemonListResponse>(
    `${POKEAPI_BASE_URL}/pokemon?limit=${limit}&offset=${offset}`,
    signal,
  )

  const details = await Promise.all(
    list.results.map((entry) =>
      getJson<PokemonDetailResponse>(`${POKEAPI_BASE_URL}/pokemon/${entry.name}`, signal),
    ),
  )

  return { items: details.map(toPokemon), hasMore: list.next !== null }
}
