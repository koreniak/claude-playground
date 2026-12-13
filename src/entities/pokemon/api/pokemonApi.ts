import { getJson } from '@/shared/api'
import { POKEAPI_BASE_URL } from '@/shared/config'

import type {
  Pokemon,
  PokemonDetailResponse,
  PokemonIndexEntry,
  PokemonListResponse,
  PokemonPage,
} from '../model/types'

export const PAGE_SIZE = 24

/** Larger than the number of Pokémon in PokéAPI, so one request returns them all. */
const INDEX_LIMIT = 100000

const ID_IN_URL = /\/pokemon\/(\d+)\/?$/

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

/** Loads the details of the named Pokémon in parallel, in the given order. */
export async function fetchPokemonDetails(
  names: string[],
  signal?: AbortSignal,
): Promise<Pokemon[]> {
  const details = await Promise.all(
    names.map((name) =>
      getJson<PokemonDetailResponse>(`${POKEAPI_BASE_URL}/pokemon/${name}`, signal),
    ),
  )
  return details.map(toPokemon)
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

  const items = await fetchPokemonDetails(
    list.results.map((entry) => entry.name),
    signal,
  )

  return { items, hasMore: list.next !== null }
}

/** Loads the name and number of every Pokémon in one request. */
export async function fetchPokemonIndex(signal?: AbortSignal): Promise<PokemonIndexEntry[]> {
  const list = await getJson<PokemonListResponse>(
    `${POKEAPI_BASE_URL}/pokemon?limit=${INDEX_LIMIT}&offset=0`,
    signal,
  )

  return list.results.flatMap((entry) => {
    const id = ID_IN_URL.exec(entry.url)
    return id ? [{ id: Number(id[1]), name: entry.name }] : []
  })
}
