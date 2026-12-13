import { StrictMode } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { fakePokeApi } from '@/entities/pokemon/testing'
import { resetPokemonIndex, SEARCH_DELAY_MS } from '@/features/pokemon-search/testing'

import { PokemonCatalog } from './PokemonCatalog'

/** Shows the current address, so tests can check the `?q=` part. */
function LocationProbe() {
  const location = useLocation()
  return <span data-testid="location">{location.pathname + location.search}</span>
}

function renderCatalog(path = '/pokemon') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <PokemonCatalog />
      <LocationProbe />
    </MemoryRouter>,
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
  resetPokemonIndex()
})

describe('PokemonCatalog', () => {
  it('shows a loading indicator, then a grid of Pokémon cards', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    renderCatalog()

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
    renderCatalog()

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
    renderCatalog()

    await screen.findAllByTestId('pokemon-card')
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))

    await vi.waitFor(() => expect(screen.getAllByTestId('pokemon-card')).toHaveLength(30))
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
  })

  it('keeps the cards and shows an error when loading more fails', async () => {
    const fetchMock = vi.fn<typeof fetch>(fakePokeApi(100))
    vi.stubGlobal('fetch', fetchMock)
    renderCatalog()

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
        <MemoryRouter>
          <PokemonCatalog />
        </MemoryRouter>
      </StrictMode>,
    )

    expect(await screen.findAllByTestId('pokemon-card')).toHaveLength(24)
    await new Promise((resolve) => setTimeout(resolve, 100))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getAllByTestId('pokemon-card')).toHaveLength(24)
  })
})

describe('PokemonCatalog search across all of PokéAPI', () => {
  const searchBox = () => screen.getByRole('searchbox', { name: 'Search Pokémon by name or number' })
  const cardNames = () =>
    screen.queryAllByTestId('pokemon-card').map((card) => within(card).getByRole('heading').textContent)
  const isIndexRequest = (input: unknown) => String(input).includes('limit=100000')

  async function renderLoadedCatalog(total = 100, path = '/pokemon') {
    const fetchMock = vi.fn<typeof fetch>(fakePokeApi(total))
    vi.stubGlobal('fetch', fetchMock)
    renderCatalog(path)
    await screen.findAllByTestId('pokemon-card')
    return fetchMock
  }

  it('finds Pokémon that are not on the first catalog page', async () => {
    await renderLoadedCatalog()

    fireEvent.change(searchBox(), { target: { value: 'pokemon 5' } })

    expect(screen.getByText('Searching all Pokémon…')).toBeInTheDocument()
    await vi.waitFor(() =>
      expect(cardNames()).toEqual([
        'Pokemon 5',
        ...Array.from({ length: 10 }, (_, i) => `Pokemon 5${i}`),
      ]),
    )
    expect(screen.getByText('Showing 11 of 11 matches')).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/pokemon?q=pokemon+5')
  })

  it('finds one Pokémon by its exact number', async () => {
    await renderLoadedCatalog()

    fireEvent.change(searchBox(), { target: { value: '#077' } })

    await vi.waitFor(() => expect(cardNames()).toEqual(['Pokemon 77']))
    expect(screen.getByText('Showing 1 of 1 match')).toBeInTheDocument()
  })

  it('shows 24 results at a time and loads the next 24 with "Load more"', async () => {
    await renderLoadedCatalog(300)

    fireEvent.change(searchBox(), { target: { value: 'pokemon 1' } })

    // 1, 10–19 and 100–199 match.
    expect(await screen.findByText('Showing 24 of 111 matches')).toBeInTheDocument()
    expect(cardNames()).toHaveLength(24)

    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))

    expect(await screen.findByText('Showing 48 of 111 matches')).toBeInTheDocument()
    expect(cardNames()).toHaveLength(48)
  })

  it('shows a message when nothing matches, and "Clear search" brings the catalog back', async () => {
    await renderLoadedCatalog()

    fireEvent.change(searchBox(), { target: { value: 'zzz' } })

    await screen.findByText('No Pokémon found')
    const message = screen.getByRole('status')
    expect(message).toHaveTextContent('No Pokémon match “zzz”')
    expect(cardNames()).toHaveLength(0)
    expect(screen.getByText('No matches')).toBeInTheDocument()

    fireEvent.click(within(message).getByRole('button', { name: 'Clear search' }))

    expect(cardNames()).toHaveLength(24)
    expect(searchBox()).toHaveValue('')
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/pokemon$/)
  })

  it('shows an error when the search request fails, and recovers on retry', async () => {
    const fetchMock = await renderLoadedCatalog()
    const working = fakePokeApi(100)
    fetchMock.mockImplementation(async (input) =>
      isIndexRequest(input) ? new Response('', { status: 500 }) : working(input as RequestInfo),
    )

    fireEvent.change(searchBox(), { target: { value: 'pokemon 5' } })

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent("Couldn't search Pokémon")
    expect(alert).toHaveTextContent('HTTP 500')

    fetchMock.mockImplementation(working)
    fireEvent.click(within(alert).getByRole('button', { name: /try again/i }))

    await vi.waitFor(() => expect(cardNames()).toHaveLength(11))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it(`waits ${SEARCH_DELAY_MS} ms after the last letter, then searches once`, async () => {
    const fetchMock = await renderLoadedCatalog()
    const indexCalls = () => fetchMock.mock.calls.filter(([input]) => isIndexRequest(input)).length

    for (const value of ['p', 'po', 'pok', 'poke']) {
      fireEvent.change(searchBox(), { target: { value } })
    }
    await new Promise((resolve) => setTimeout(resolve, SEARCH_DELAY_MS - 100))
    expect(indexCalls()).toBe(0)

    await vi.waitFor(() => expect(indexCalls()).toBe(1))
    expect(SEARCH_DELAY_MS).toBe(300)
  })

  it('loads the list of all names only once for several searches', async () => {
    const fetchMock = await renderLoadedCatalog()

    fireEvent.change(searchBox(), { target: { value: 'pokemon 5' } })
    await vi.waitFor(() => expect(cardNames()).toHaveLength(11))
    fireEvent.change(searchBox(), { target: { value: '#077' } })
    await vi.waitFor(() => expect(cardNames()).toEqual(['Pokemon 77']))

    expect(fetchMock.mock.calls.filter(([input]) => isIndexRequest(input))).toHaveLength(1)
  })

  it('clears the query with the ✕ button and with Escape', async () => {
    await renderLoadedCatalog()

    fireEvent.change(searchBox(), { target: { value: '#003' } })
    await vi.waitFor(() => expect(cardNames()).toEqual(['Pokemon 3']))
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }))
    expect(cardNames()).toHaveLength(24)
    expect(searchBox()).toHaveFocus()

    fireEvent.change(searchBox(), { target: { value: '#003' } })
    fireEvent.keyDown(searchBox(), { key: 'Escape' })
    expect(searchBox()).toHaveValue('')
    expect(cardNames()).toHaveLength(24)
  })

  it('searches right away when the address already has a query', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    renderCatalog('/pokemon?q=pokemon-1')

    expect(searchBox()).toHaveValue('pokemon-1')
    // 1, 10–19 and 100.
    await vi.waitFor(() => expect(cardNames()).toHaveLength(12))
    expect(cardNames()[11]).toBe('Pokemon 100')
  })
})
describe('PokemonCatalog search when the user goes back to an earlier query', () => {
  const searchBox = () => screen.getByRole('searchbox', { name: 'Search Pokémon by name or number' })
  const cardNames = () =>
    screen.queryAllByTestId('pokemon-card').map((card) => within(card).getByRole('heading').textContent)
  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

  /** A fake PokéAPI whose detail requests can be made slow. */
  function slowDetailsApi(total: number) {
    const working = fakePokeApi(total)
    const control = { detailDelay: 0 }
    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      const isDetail = /\/pokemon\/pokemon-\d+$/.test(String(input))
      if (isDetail && control.detailDelay > 0) {
        // Like the real fetch, reject as soon as the request is cancelled.
        await new Promise((resolve, reject) => {
          setTimeout(resolve, control.detailDelay)
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError')),
          )
        })
      }
      return working(input as RequestInfo)
    })
    vi.stubGlobal('fetch', fetchMock)
    return control
  }

  async function searchFor(query: string, summary: string) {
    fireEvent.change(searchBox(), { target: { value: query } })
    expect(await screen.findByText(summary)).toBeInTheDocument()
  }

  it('"Load more" adds only the next matches of the query on screen', async () => {
    const api = slowDetailsApi(300)
    renderCatalog()
    await screen.findAllByTestId('pokemon-card')
    // 1, 10–19 and 100–199 match "pokemon 1".
    await searchFor('pokemon 1', 'Showing 24 of 111 matches')

    // Start a search for "pokemon 12", then go back before its cards arrive.
    api.detailDelay = 400
    fireEvent.change(searchBox(), { target: { value: 'pokemon 12' } })
    await wait(SEARCH_DELAY_MS + 50)
    fireEvent.change(searchBox(), { target: { value: 'pokemon 1' } })
    api.detailDelay = 0

    expect(screen.getByText('Showing 24 of 111 matches')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))

    expect(await screen.findByText('Showing 48 of 111 matches')).toBeInTheDocument()
    expect(cardNames()[24]).toBe('Pokemon 113')
    expect(cardNames()[47]).toBe('Pokemon 136')
  })

  it('keeps "Load more" usable after a new query cancels it', async () => {
    const api = slowDetailsApi(300)
    renderCatalog()
    await screen.findAllByTestId('pokemon-card')
    await searchFor('pokemon 1', 'Showing 24 of 111 matches')

    api.detailDelay = 400
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))
    expect(screen.getByRole('button', { name: /Loading/ })).toBeDisabled()

    // A new query cancels the running "Load more"; then the user goes back.
    fireEvent.change(searchBox(), { target: { value: 'pokemon 12' } })
    fireEvent.change(searchBox(), { target: { value: 'pokemon 1' } })
    api.detailDelay = 0

    // Within moments, not after a new search: the results on screen are still valid.
    const button = await screen.findByRole('button', { name: 'Load more' }, { timeout: 100 })
    expect(button).toBeEnabled()
    fireEvent.click(button)
    expect(await screen.findByText('Showing 48 of 111 matches')).toBeInTheDocument()
  })
})
