import { describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/shared/api'

import { fetchPokemonIndex, fetchPokemonPage, toPokemon } from './pokemonApi'
import { fakePokeApi, makeDetail } from './fixtures'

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

describe('fetchPokemonPage', () => {
  it('loads the list and the details of each Pokémon', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(30)))

    const page = await fetchPokemonPage(24, 24)

    expect(page.items.map((pokemon) => pokemon.id)).toEqual([25, 26, 27, 28, 29, 30])
    expect(page.hasMore).toBe(false)
  })

  it('throws a readable ApiError on a non-OK status', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('oops', { status: 503 })))

    const error = await fetchPokemonPage(0).catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(503)
    expect((error as ApiError).message).toMatch(/HTTP 503/)
  })

  it('throws a readable ApiError on a network failure', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))))

    await expect(fetchPokemonPage(0)).rejects.toThrow(/Can't reach PokéAPI/)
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
