import { StrictMode } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { fakePokeApi } from '@/entities/pokemon/testing'

import { PokemonCatalog } from './PokemonCatalog'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('PokemonCatalog', () => {
  it('shows a loading indicator, then a grid of Pokémon cards', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    render(<PokemonCatalog />)

    expect(screen.getByRole('status')).toHaveTextContent('Loading Pokémon…')

    const cards = await screen.findAllByTestId('pokemon-card')
    expect(cards).toHaveLength(24)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    const first = within(cards[0])
    expect(first.getByRole('img', { name: 'Pokemon 1' })).toHaveAttribute(
      'src',
      'https://img.test/art/1.png',
    )
    expect(first.getByText('#001')).toBeInTheDocument()
    expect(first.getByRole('heading', { name: 'Pokemon 1' })).toBeInTheDocument()
    expect(first.getByText('fire')).toBeInTheDocument()
  })

  it('shows a clear error message when the request fails, and recovers on retry', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => Promise.reject(new TypeError('Failed to fetch')))
    vi.stubGlobal('fetch', fetchMock)
    render(<PokemonCatalog />)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent("Couldn't load Pokémon")
    expect(alert).toHaveTextContent("Can't reach PokéAPI")

    fetchMock.mockImplementation(fakePokeApi(100))
    fireEvent.click(screen.getByRole('button', { name: /try again/i }))

    expect(await screen.findAllByTestId('pokemon-card')).toHaveLength(24)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('appends the next page on "Load more" and hides the button at the end', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(30)))
    render(<PokemonCatalog />)

    await screen.findAllByTestId('pokemon-card')
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))

    await vi.waitFor(() => expect(screen.getAllByTestId('pokemon-card')).toHaveLength(30))
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
  })

  it('keeps the cards and shows an error when loading more fails', async () => {
    const fetchMock = vi.fn<typeof fetch>(fakePokeApi(100))
    vi.stubGlobal('fetch', fetchMock)
    render(<PokemonCatalog />)

    await screen.findAllByTestId('pokemon-card')
    fetchMock.mockImplementation(async () => new Response('', { status: 500 }))
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load more Pokémon")
    expect(screen.getAllByTestId('pokemon-card')).toHaveLength(24)
  })
})

describe('PokemonCatalog with cancelled requests', () => {
  it('ignores a cancelled request that fails late with a non-abort error', async () => {
    // StrictMode mounts twice: the first request is cancelled and a second one starts.
    // This fetch ignores the abort signal, so the first request still fails later.
    const working = fakePokeApi(100)
    let calls = 0
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(async (input) => {
        calls += 1
        if (calls === 1) {
          await new Promise((resolve) => setTimeout(resolve, 50))
          throw new TypeError('Failed to fetch')
        }
        return working(input as RequestInfo)
      }),
    )

    render(
      <StrictMode>
        <PokemonCatalog />
      </StrictMode>,
    )

    expect(await screen.findAllByTestId('pokemon-card')).toHaveLength(24)
    await new Promise((resolve) => setTimeout(resolve, 100))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getAllByTestId('pokemon-card')).toHaveLength(24)
  })
})
