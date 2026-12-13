import type {
  PokemonDetailResponse,
  PokemonListResponse,
  PokemonSpeciesResponse,
} from '../model/types'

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
    height: 7,
    weight: 69,
    stats: [
      { base_stat: 45, stat: { name: 'hp', url: '' } },
      { base_stat: 49, stat: { name: 'attack', url: '' } },
      { base_stat: 65, stat: { name: 'special-attack', url: '' } },
    ],
    abilities: [
      { ability: { name: 'chlorophyll', url: '' }, is_hidden: true, slot: 3 },
      { ability: { name: 'overgrow', url: '' }, is_hidden: false, slot: 1 },
    ],
    species: { name: `pokemon-${id}`, url: `https://pokeapi.test/api/v2/pokemon-species/${id}/` },
  }
}

export function makeSpecies(id: number): PokemonSpeciesResponse {
  return {
    flavor_text_entries: [
      { flavor_text: `Old entry\nabout pokemon ${id}.`, language: { name: 'en', url: '' } },
      { flavor_text: `Newest entry\fabout\npokemon ${id}.`, language: { name: 'en', url: '' } },
      { flavor_text: 'Ein Eintrag.', language: { name: 'de', url: '' } },
    ],
    genera: [
      { genus: 'Testmon', language: { name: 'de', url: '' } },
      { genus: 'Test Pokémon', language: { name: 'en', url: '' } },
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
    const detail = url.pathname.match(/\/pokemon\/(?:pokemon-)?(\d+)\/?$/)
    if (detail) {
      const id = Number(detail[1])
      return id <= total ? json(makeDetail(id)) : json({ detail: 'Not found' }, 404)
    }
    const species = url.pathname.match(/\/pokemon-species\/(\d+)\/?$/)
    if (species) return json(makeSpecies(Number(species[1])))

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
