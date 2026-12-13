import type { PokemonDetailResponse, PokemonListResponse } from '../model/types'

const TYPES = ['grass', 'fire', 'water', 'electric']

export function makeDetail(id: number): PokemonDetailResponse {
  return {
    id,
    name: `pokemon-${id}`,
    sprites: {
      front_default: `https://img.test/sprite/${id}.png`,
      other: { 'official-artwork': { front_default: `https://img.test/art/${id}.png` } },
    },
    types: [
      { slot: 2, type: { name: 'flying', url: '' } },
      { slot: 1, type: { name: TYPES[id % TYPES.length], url: '' } },
    ],
  }
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

/** A fake PokéAPI with `total` Pokémon, served through `fetch`. */
export function fakePokeApi(total: number) {
  return async (input: RequestInfo | URL): Promise<Response> => {
    const url = new URL(String(input))
    const detail = url.pathname.match(/\/pokemon\/pokemon-(\d+)$/)
    if (detail) return json(makeDetail(Number(detail[1])))

    const limit = Number(url.searchParams.get('limit'))
    const offset = Number(url.searchParams.get('offset'))
    const end = Math.min(offset + limit, total)
    const list: PokemonListResponse = {
      count: total,
      next: end < total ? `${url.origin}${url.pathname}?offset=${end}&limit=${limit}` : null,
      previous: null,
      results: Array.from({ length: end - offset }, (_, index) => ({
        name: `pokemon-${offset + index + 1}`,
        url: `${url.origin}/api/v2/pokemon/${offset + index + 1}/`,
      })),
    }
    return json(list)
  }
}
