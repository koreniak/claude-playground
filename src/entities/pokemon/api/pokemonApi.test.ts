import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/shared/api'

import {
  fetchPokemonDetails,
  fetchPokemonIndex,
  fetchPokemonProfile,
  loadPokemonIndex,
  resetPokemonIndex,
  toPokemon,
  toPokemonProfile,
} from './pokemonApi'
import { fakePokeApi, makeDetail, makeSpecies } from './fixtures'

describe('toPokemon', () => {
  it('uses the type in slot 1 as the primary type', () => {
    const pokemon = toPokemon(makeDetail(1))
    expect(pokemon.primaryType).toBe('fire')
  })

  it('prefers the official artwork and falls back to the default sprite', () => {
    expect(toPokemon(makeDetail(7)).imageUrl).toBe('https://img.test/art/7.png')

    const detail = makeDetail(7)
    detail.sprites.other = { 'official-artwork': { front_default: null } }
    expect(toPokemon(detail).imageUrl).toBe('https://img.test/sprite/7.png')

    detail.sprites.front_default = null
    expect(toPokemon(detail).imageUrl).toBeNull()
  })
})

describe('loadPokemonIndex', () => {
  afterEach(() => resetPokemonIndex())

  it('loads the full list once and shares it', async () => {
    const fetchMock = vi.fn(fakePokeApi(30))
    vi.stubGlobal('fetch', fetchMock)

    const [first, second] = await Promise.all([loadPokemonIndex(), loadPokemonIndex()])

    expect(first).toHaveLength(30)
    expect(second).toBe(first)
    expect(await loadPokemonIndex()).toBe(first)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('loads again after a failed request', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response('', { status: 500 }))
    vi.stubGlobal('fetch', fetchMock)
    await expect(loadPokemonIndex()).rejects.toThrow(/HTTP 500/)

    fetchMock.mockImplementation(fakePokeApi(30))
    expect(await loadPokemonIndex()).toHaveLength(30)
  })
})

describe('fetchPokemonDetails', () => {
  it('loads the details of each Pokémon in the given order', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(30)))

    const items = await fetchPokemonDetails(['pokemon-27', 'pokemon-3'])

    expect(items.map((pokemon) => pokemon.id)).toEqual([27, 3])
  })

  it('throws a readable ApiError on a non-OK status', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('oops', { status: 503 })))

    const error = await fetchPokemonDetails(['pokemon-1']).catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(503)
    expect((error as ApiError).message).toMatch(/HTTP 503/)
  })

  it('throws a readable ApiError on a network failure', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))))

    await expect(fetchPokemonDetails(['pokemon-1'])).rejects.toThrow(/Can't reach PokéAPI/)
  })
})

describe('fetchPokemonIndex', () => {
  it('loads every Pokémon in one request and reads each number from its URL', async () => {
    const fetchMock = vi.fn<typeof fetch>(fakePokeApi(30))
    vi.stubGlobal('fetch', fetchMock)

    const index = await fetchPokemonIndex()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(index).toHaveLength(30)
    expect(index[24]).toEqual({ id: 25, name: 'pokemon-25' })
  })

  it('skips entries whose URL has no number', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json({
          count: 2,
          next: null,
          previous: null,
          results: [
            { name: 'pikachu', url: 'https://pokeapi.co/api/v2/pokemon/25/' },
            { name: 'broken', url: 'https://pokeapi.co/api/v2/pokemon/broken/' },
          ],
        }),
      ),
    )

    expect(await fetchPokemonIndex()).toEqual([{ id: 25, name: 'pikachu' }])
  })
})

describe('toPokemonProfile', () => {
  it('converts units, orders types and abilities by slot, and reads English texts', () => {
    const profile = toPokemonProfile(makeDetail(1), makeSpecies(1))

    expect(profile).toEqual({
      id: 1,
      name: 'pokemon-1',
      imageUrl: 'https://img.test/art/1.png',
      types: ['fire', 'flying'],
      heightM: 0.7,
      weightKg: 6.9,
      genus: 'Test Pokémon',
      description: 'Newest entry about pokemon 1.',
      stats: [
        { name: 'hp', value: 45 },
        { name: 'attack', value: 49 },
        { name: 'special-attack', value: 65 },
      ],
      abilities: [
        { name: 'overgrow', isHidden: false },
        { name: 'chlorophyll', isHidden: true },
      ],
    })
  })

  it('leaves out every missing, null, zero or empty value', () => {
    const detail = makeDetail(1)
    detail.height = 0
    detail.weight = null
    detail.stats = [
      { base_stat: null, stat: { name: 'hp', url: '' } },
      { base_stat: 10, stat: null },
      { base_stat: 20, stat: { name: 'speed', url: '' } },
      { base_stat: 30, stat: { name: 'speed', url: '' } },
    ]
    detail.abilities = [{ ability: null, is_hidden: false, slot: 1 }]
    const species = {
      flavor_text_entries: [{ flavor_text: ' \n\f ', language: { name: 'en', url: '' } }],
      genera: [{ genus: '', language: { name: 'en', url: '' } }],
    }

    const profile = toPokemonProfile(detail, species)

    expect(profile).not.toHaveProperty('heightM')
    expect(profile).not.toHaveProperty('weightKg')
    expect(profile).not.toHaveProperty('genus')
    expect(profile).not.toHaveProperty('description')
    expect(profile.stats).toEqual([{ name: 'speed', value: 20 }])
    expect(profile.abilities).toEqual([])
    expect(JSON.stringify(profile)).not.toMatch(/null|undefined/)
  })

  it('works without species data and without optional fields', () => {
    const detail = makeDetail(1)
    delete detail.stats
    delete detail.abilities
    delete detail.height
    detail.types = []

    const profile = toPokemonProfile(detail)

    expect(profile.types).toEqual(['unknown'])
    expect(profile.stats).toEqual([])
    expect(profile.abilities).toEqual([])
    expect(profile).not.toHaveProperty('description')
    expect(profile).not.toHaveProperty('heightM')
  })
})

describe('fetchPokemonProfile', () => {
  it('loads the Pokémon by number, then its species', async () => {
    const fetchMock = vi.fn<typeof fetch>(fakePokeApi(30))
    vi.stubGlobal('fetch', fetchMock)

    const { profile, isPartial } = await fetchPokemonProfile(4)

    expect(isPartial).toBe(false)
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual([
      expect.stringMatching(/\/pokemon\/4$/),
      'https://pokeapi.test/api/v2/pokemon-species/4/',
    ])
    expect(profile.name).toBe('pokemon-4')
    expect(profile.description).toBe('Newest entry about pokemon 4.')
  })

  it('shows the rest when the species request fails', async () => {
    const api = fakePokeApi(30)
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) =>
        String(input).includes('pokemon-species') ? new Response('oops', { status: 500 }) : api(input),
      ),
    )

    const { profile, isPartial } = await fetchPokemonProfile(4)

    expect(isPartial).toBe(true)
    expect(profile.name).toBe('pokemon-4')
    expect(profile).not.toHaveProperty('description')
    expect(profile).not.toHaveProperty('genus')
  })

  it('throws a readable ApiError when the Pokémon is not found', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(30)))

    await expect(fetchPokemonProfile(99)).rejects.toThrow(/HTTP 404/)
  })
})
