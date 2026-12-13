import { StrictMode } from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { fakePokeApi, makeDetail } from '@/entities/pokemon/testing'
import { resetPokemonProfiles } from '@/features/pokemon-details/testing'
import { resetPokemonIndex, SEARCH_DELAY_MS } from '@/features/pokemon-search/testing'
import { useSortParam } from '@/features/pokemon-sort'

import { PokemonCatalog } from './PokemonCatalog'

/** The browser's Forward button. */
function ForwardButton() {
  const navigate = useNavigate()
  return (
    <button type="button" onClick={() => navigate(1)}>
      Forward
    </button>
  )
}

/** Text queries that skip the counter under the grid, which repeats the search summary. */
const summaryOnly = { ignore: '[data-testid="grid-counter"], script, style' }

/** A detail request of the catalog or the search, such as `/pokemon/pokemon-25`. */
const isDetailRequest = (input: unknown) => /\/pokemon\/pokemon-\d+$/.test(String(input))

/** Moves to another order, as a link to `?sort=` would. */
function SortLink({ sort }: { sort: string }) {
  const navigate = useNavigate()
  return (
    <button type="button" onClick={() => navigate(`/pokemon?sort=${sort}`)}>
      {`Sort ${sort}`}
    </button>
  )
}

/** Changes the order the way the sort menu does. */
function SortButton() {
  const [, setSort] = useSortParam()
  return (
    <button type="button" onClick={() => setSort('name-desc')}>
      Sort by name
    </button>
  )
}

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
  resetPokemonProfiles()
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
    // A new order cancels the first page of the old one. This fetch ignores the abort signal,
    // so the old request still fails later.
    const working = fakePokeApi(100)
    let sortChanged = false
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(async (input) => {
        if (isDetailRequest(input) && !sortChanged) {
          await new Promise((resolve) => setTimeout(resolve, 50))
          throw new TypeError('Failed to fetch')
        }
        return working(input as RequestInfo)
      }),
    )

    render(
      <StrictMode>
        <MemoryRouter initialEntries={['/pokemon']}>
          <PokemonCatalog />
          <SortLink sort="name-desc" />
        </MemoryRouter>
      </StrictMode>,
    )

    await vi.waitFor(() =>
      expect(vi.mocked(fetch).mock.calls.some(([input]) => isDetailRequest(input))).toBe(true),
    )
    sortChanged = true
    fireEvent.click(screen.getByRole('button', { name: 'Sort name-desc' }))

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
    expect(screen.getByText('Showing 11 of 11 matches', summaryOnly)).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/pokemon?q=pokemon+5')
  })

  it('finds one Pokémon by its exact number', async () => {
    await renderLoadedCatalog()

    fireEvent.change(searchBox(), { target: { value: '#077' } })

    await vi.waitFor(() => expect(cardNames()).toEqual(['Pokemon 77']))
    expect(screen.getByText('Showing 1 of 1 match', summaryOnly)).toBeInTheDocument()
  })

  it('shows 24 results at a time and loads the next 24 with "Load more"', async () => {
    await renderLoadedCatalog(300)

    fireEvent.change(searchBox(), { target: { value: 'pokemon 1' } })

    // 1, 10–19 and 100–199 match.
    expect(await screen.findByText('Showing 24 of 111 matches', summaryOnly)).toBeInTheDocument()
    expect(cardNames()).toHaveLength(24)

    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))

    expect(await screen.findByText('Showing 48 of 111 matches', summaryOnly)).toBeInTheDocument()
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
    // The full list is already loaded for the catalog, so the details of the matches fail.
    fetchMock.mockImplementation(async (input) =>
      isDetailRequest(input) ? new Response('', { status: 500 }) : working(input as RequestInfo),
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
    // The catalog has loaded the full list already; a search loads the details of its matches.
    fetchMock.mockClear()
    const detailCalls = () => fetchMock.mock.calls.filter(([input]) => isDetailRequest(input)).length

    for (const value of ['p', 'po', 'pok', 'poke']) {
      fireEvent.change(searchBox(), { target: { value } })
    }
    await new Promise((resolve) => setTimeout(resolve, SEARCH_DELAY_MS - 100))
    expect(detailCalls()).toBe(0)

    await vi.waitFor(() => expect(detailCalls()).toBe(24))
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(detailCalls()).toBe(24)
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
    expect(await screen.findByText(summary, summaryOnly)).toBeInTheDocument()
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

    expect(screen.getByText('Showing 24 of 111 matches', summaryOnly)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))

    expect(await screen.findByText('Showing 48 of 111 matches', summaryOnly)).toBeInTheDocument()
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
    expect(await screen.findByText('Showing 48 of 111 matches', summaryOnly)).toBeInTheDocument()
  })
})

describe('PokemonCatalog details dialog', () => {
  const dialog = () => screen.getByRole('dialog')
  const location = () => screen.getByTestId('location')

  async function openFromCard(name: string) {
    const button = await screen.findByRole('button', { name })
    button.focus()
    fireEvent.click(button)
    await within(await screen.findByRole('dialog')).findByRole('heading', { name, level: 2 })
    return button
  }

  async function expectClosed() {
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  }

  it('opens on a card click and shows only the values PokéAPI has', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    renderCatalog()

    await openFromCard('Pokemon 1')

    const details = within(dialog())
    expect(location()).toHaveTextContent('/pokemon?pokemon=1')
    expect(details.getByRole('img', { name: 'Pokemon 1' })).toHaveAttribute('src', 'https://img.test/art/1.png')
    expect(details.getByText('#001')).toBeInTheDocument()
    expect(details.getByText('Test Pokémon')).toBeInTheDocument()
    expect(details.getByRole('list', { name: 'Types' })).toHaveTextContent('fireflying')
    expect(details.getByText('0.7 m')).toBeInTheDocument()
    expect(details.getByText('6.9 kg')).toBeInTheDocument()
    expect(details.getByText('Newest entry about pokemon 1.')).toBeInTheDocument()
    expect(details.getByText('Sp. Atk')).toBeInTheDocument()
    expect(details.getByText('159')).toBeInTheDocument() // total of 45 + 49 + 65
    expect(details.getByText('Overgrow')).toBeInTheDocument()
    expect(details.getByText(/Chlorophyll/)).toHaveTextContent('Chlorophyll· Hidden')
    expect(dialog().textContent).not.toMatch(/undefined|null|NaN/)
  })

  it('leaves out the sections PokéAPI has no data for', async () => {
    const api = fakePokeApi(100)
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input).includes('pokemon-species')) return new Response('', { status: 500 })
        if (String(input).endsWith('/pokemon/2')) {
          return Response.json({ ...makeDetail(2), height: null, weight: 0, stats: [], abilities: [] })
        }
        return api(input)
      }),
    )
    renderCatalog()

    await openFromCard('Pokemon 2')

    const text = dialog().textContent
    for (const missing of ['Height', 'Weight', 'Base stats', 'Abilities', 'Total', 'Pokémon.']) {
      expect(text).not.toContain(missing)
    }
    expect(text).not.toMatch(/undefined|null|NaN/)
  })

  it('closes with Escape and returns focus to the card', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    renderCatalog()
    const card = await openFromCard('Pokemon 1')

    fireEvent.keyDown(dialog(), { key: 'Escape' })

    await expectClosed()
    expect(location()).toHaveTextContent(/^\/pokemon$/)
    // Radix moves focus on unmount in a timeout.
    await vi.waitFor(() => expect(card).toHaveFocus())
  })

  it('closes with the close button', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    renderCatalog()
    await openFromCard('Pokemon 1')

    fireEvent.click(within(dialog()).getByRole('button', { name: 'Close' }))

    await expectClosed()
    expect(location()).toHaveTextContent(/^\/pokemon$/)
  })

  it('closes on a click on the backdrop', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    renderCatalog()
    await openFromCard('Pokemon 1')

    const overlay = document.querySelector('[data-slot="dialog-overlay"]')
    expect(overlay).not.toBeNull()
    fireEvent.pointerDown(overlay!)
    fireEvent.click(overlay!)

    await expectClosed()
    expect(location()).toHaveTextContent(/^\/pokemon$/)
  })

  it('moves to the neighbouring cards with Previous, Next and the arrow keys', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    renderCatalog()
    await openFromCard('Pokemon 1')

    expect(within(dialog()).getByRole('button', { name: 'Previous' })).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Next: Pokemon 2' }))
    await within(dialog()).findByRole('heading', { name: 'Pokemon 2', level: 2 })
    expect(location()).toHaveTextContent('/pokemon?pokemon=2')

    fireEvent.keyDown(within(dialog()).getByRole('heading', { name: 'Pokemon 2', level: 2 }), { key: 'ArrowRight' })
    await within(dialog()).findByRole('heading', { name: 'Pokemon 3', level: 2 })

    fireEvent.keyDown(dialog().firstElementChild!, { key: 'ArrowLeft' })
    await within(dialog()).findByRole('heading', { name: 'Pokemon 2', level: 2 })

    // Neighbours replace the entry, so one close goes back to the catalog.
    fireEvent.keyDown(dialog(), { key: 'Escape' })
    await expectClosed()
    expect(location()).toHaveTextContent(/^\/pokemon$/)
  })

  it('opens from a link, without Previous and Next for a Pokémon outside the grid', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    renderCatalog('/pokemon?pokemon=50')

    await within(await screen.findByRole('dialog')).findByRole('heading', { name: 'Pokemon 50', level: 2 })
    expect(within(dialog()).queryByRole('button', { name: /Next/ })).not.toBeInTheDocument()

    fireEvent.click(within(dialog()).getByRole('button', { name: 'Close' }))
    await expectClosed()
    expect(location()).toHaveTextContent(/^\/pokemon$/)
  })

  it('ignores an invalid number in the address', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    renderCatalog('/pokemon?pokemon=abc')

    await screen.findAllByTestId('pokemon-card')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps the search query when the dialog opens and closes', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    renderCatalog('/pokemon?q=pokemon+5')
    const searchBox = screen.getByRole('searchbox', { name: 'Search Pokémon by name or number' })

    await openFromCard('Pokemon 50')
    expect(location()).toHaveTextContent('/pokemon?q=pokemon+5&pokemon=50')
    // Previous and Next move through the search results, not the catalog.
    expect(within(dialog()).getByRole('button', { name: 'Previous: Pokemon 5' })).toBeEnabled()

    fireEvent.keyDown(dialog(), { key: 'Escape' })
    await expectClosed()
    expect(location()).toHaveTextContent('/pokemon?q=pokemon+5')
    expect(searchBox).toHaveValue('pokemon 5')
    expect(screen.getAllByTestId('pokemon-card')).toHaveLength(11)
  })

  it('goes back only once when the dialog is closed twice in a row', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    render(
      <MemoryRouter initialEntries={['/', '/pokemon']} initialIndex={1}>
        <PokemonCatalog />
        <LocationProbe />
      </MemoryRouter>,
    )
    await openFromCard('Pokemon 1')
    const close = within(dialog()).getByRole('button', { name: 'Close' })

    // A double click: the second close lands before the address has changed.
    act(() => {
      close.click()
      close.click()
    })

    await expectClosed()
    expect(location()).toHaveTextContent(/^\/pokemon$/)
  })

  it('closes again after Forward reopens the dialog', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    render(
      <MemoryRouter initialEntries={['/pokemon']}>
        <PokemonCatalog />
        <LocationProbe />
        <ForwardButton />
      </MemoryRouter>,
    )
    await openFromCard('Pokemon 1')
    fireEvent.keyDown(dialog(), { key: 'Escape' })
    await expectClosed()

    // Forward lands on the same history entry the first close left.
    fireEvent.click(screen.getByRole('button', { name: 'Forward' }))
    await within(await screen.findByRole('dialog')).findByRole('heading', { name: 'Pokemon 1', level: 2 })

    fireEvent.keyDown(dialog(), { key: 'Escape' })
    await expectClosed()
    expect(location()).toHaveTextContent(/^\/pokemon$/)
  })

  it('keeps keyboard focus in the dialog when Previous reaches the first card', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    renderCatalog()
    await openFromCard('Pokemon 2')

    const previous = within(dialog()).getByRole('button', { name: 'Previous: Pokemon 1' })
    previous.focus()
    fireEvent.click(previous)
    await within(dialog()).findByRole('heading', { name: 'Pokemon 1', level: 2 })

    // A disabled button would lose focus to <body>, outside the dialog and its arrow keys.
    const first = within(dialog()).getByRole('button', { name: 'Previous' })
    expect(first).toHaveAttribute('aria-disabled', 'true')
    expect(first).not.toBeDisabled()
    expect(first).toHaveFocus()

    fireEvent.click(first) // does nothing at the first card
    expect(location()).toHaveTextContent('/pokemon?pokemon=1')

    fireEvent.keyDown(first, { key: 'ArrowRight' })
    await within(dialog()).findByRole('heading', { name: 'Pokemon 2', level: 2 })
  })

  it('loads the description again after a failed species request', async () => {
    const api = fakePokeApi(100)
    let speciesFails = true
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) =>
        speciesFails && String(input).includes('pokemon-species')
          ? new Response('', { status: 500 })
          : api(input),
      ),
    )
    renderCatalog()

    await openFromCard('Pokemon 1')
    expect(within(dialog()).queryByText('Newest entry about pokemon 1.')).not.toBeInTheDocument()
    fireEvent.keyDown(dialog(), { key: 'Escape' })
    await expectClosed()

    speciesFails = false
    await openFromCard('Pokemon 1')

    expect(await within(dialog()).findByText('Newest entry about pokemon 1.')).toBeInTheDocument()
  })

  it('says a Pokémon does not exist, without a "Try again" that cannot help', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    renderCatalog('/pokemon?pokemon=999')

    const alert = await within(await screen.findByRole('dialog')).findByRole('alert')
    expect(alert).toHaveTextContent('Pokémon not found')
    expect(alert).toHaveTextContent('PokéAPI has no Pokémon #999.')
    expect(within(alert).queryByRole('button', { name: /try again/i })).not.toBeInTheDocument()
  })

  it('leaves arrow keys with a modifier, such as Alt+Left for Back, to the browser', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    renderCatalog()
    await openFromCard('Pokemon 2')
    const heading = within(dialog()).getByRole('heading', { name: 'Pokemon 2', level: 2 })

    for (const modifier of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey']) {
      fireEvent.keyDown(heading, { key: 'ArrowLeft', [modifier]: true })
    }

    expect(location()).toHaveTextContent('/pokemon?pokemon=2')
    expect(within(dialog()).getByRole('heading', { name: 'Pokemon 2', level: 2 })).toBeInTheDocument()
  })

  it('loads more cards when Next is pressed on the last loaded card', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(30)))
    renderCatalog()
    await openFromCard('Pokemon 24')

    const next = within(dialog()).getByRole('button', { name: 'Next' })
    expect(next).toHaveAttribute('aria-disabled', 'false')
    fireEvent.click(next)

    await within(dialog()).findByRole('heading', { name: 'Pokemon 25', level: 2 })
    expect(location()).toHaveTextContent('/pokemon?pokemon=25')
    expect(screen.getAllByTestId('pokemon-card')).toHaveLength(30)
  })

  it('moves with the arrow keys when the dialog itself has focus, e.g. after a click on it', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    renderCatalog()
    await openFromCard('Pokemon 1')

    // A click on the artwork or the text moves focus to the dialog container.
    dialog().focus()
    expect(dialog()).toHaveFocus()
    fireEvent.keyDown(dialog(), { key: 'ArrowRight' })

    await within(dialog()).findByRole('heading', { name: 'Pokemon 2', level: 2 })
  })

  it('forgets a pending Next once the user moves to another Pokémon', async () => {
    const api = fakePokeApi(30)
    let releaseSecondPage = () => {}
    const secondPage = new Promise<void>((resolve) => {
      releaseSecondPage = resolve
    })
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input).endsWith('/pokemon/pokemon-25')) await secondPage
        return api(input)
      }),
    )
    renderCatalog()
    await openFromCard('Pokemon 24')

    // Next on the last loaded card starts loading more; Previous leaves before it ends.
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Next' }))
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Previous: Pokemon 23' }))
    await within(dialog()).findByRole('heading', { name: 'Pokemon 23', level: 2 })

    releaseSecondPage()
    await vi.waitFor(() => expect(screen.getAllByTestId('pokemon-card')).toHaveLength(30))
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Next: Pokemon 24' }))
    await within(dialog()).findByRole('heading', { name: 'Pokemon 24', level: 2 })

    // Give a wrong jump to 25 the time to happen.
    await new Promise((resolve) => setTimeout(resolve, 300))
    expect(location()).toHaveTextContent('/pokemon?pokemon=24')
    expect(within(dialog()).getByRole('heading', { name: 'Pokemon 24', level: 2 })).toBeInTheDocument()
  })

  it('shows in the dialog that Next could not load more, and retries on the next press', async () => {
    const api = fakePokeApi(30)
    let pageFails = true
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) =>
        pageFails && String(input).endsWith('/pokemon/pokemon-25')
          ? new Response('', { status: 500 })
          : api(input),
      ),
    )
    renderCatalog()
    await openFromCard('Pokemon 24')

    fireEvent.click(within(dialog()).getByRole('button', { name: 'Next' }))

    const alert = await within(dialog()).findByRole('alert')
    expect(alert).toHaveTextContent("Couldn't load more Pokémon")
    const next = within(dialog()).getByRole('button', { name: 'Next' })
    expect(next).toHaveAttribute('aria-disabled', 'false')
    expect(next).not.toHaveAttribute('aria-busy', 'true')

    pageFails = false
    fireEvent.click(next)
    await within(dialog()).findByRole('heading', { name: 'Pokemon 25', level: 2 })
    expect(within(dialog()).queryByRole('alert')).not.toBeInTheDocument()
  })

  it('keeps Next inactive on the very last Pokémon', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(24)))
    renderCatalog()
    await openFromCard('Pokemon 24')

    expect(within(dialog()).getByRole('button', { name: 'Next' })).toHaveAttribute('aria-disabled', 'true')
  })

  it('shows an error when the details fail to load, and recovers on retry', async () => {
    const fetchMock = vi.fn<typeof fetch>(fakePokeApi(100))
    vi.stubGlobal('fetch', fetchMock)
    renderCatalog()
    const button = await screen.findByRole('button', { name: 'Pokemon 1' })

    fetchMock.mockImplementation(async () => Promise.reject(new TypeError('Failed to fetch')))
    fireEvent.click(button)

    const alert = await within(await screen.findByRole('dialog')).findByRole('alert')
    expect(alert).toHaveTextContent("Couldn't load Pokémon details")
    expect(alert).toHaveTextContent("Can't reach PokéAPI")

    fetchMock.mockImplementation(fakePokeApi(100))
    fireEvent.click(within(alert).getByRole('button', { name: /try again/i }))

    await within(dialog()).findByRole('heading', { name: 'Pokemon 1', level: 2 })
    expect(within(dialog()).queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('PokemonCatalog counter and order', () => {
  const counter = () => screen.getByTestId('grid-counter')
  const cardNames = () =>
    screen.queryAllByTestId('pokemon-card').map((card) => within(card).getByRole('heading').textContent)
  const searchBox = () => screen.getByRole('searchbox', { name: 'Search Pokémon by name or number' })

  it('shows under the grid how many Pokémon are shown out of all', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(1350)))
    renderCatalog()

    await screen.findAllByTestId('pokemon-card')
    expect(counter()).toHaveTextContent('Showing 24 of 1,350 Pokémon')

    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))
    await vi.waitFor(() => expect(counter()).toHaveTextContent('Showing 48 of 1,350 Pokémon'))
  })

  it('keeps the counter when everything is loaded', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(30)))
    renderCatalog()

    await screen.findAllByTestId('pokemon-card')
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))

    await vi.waitFor(() => expect(counter()).toHaveTextContent('Showing 30 of 30 Pokémon'))
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
  })

  it('counts the matches of a search', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    renderCatalog('/pokemon?q=%23077')

    await vi.waitFor(() => expect(counter()).toHaveTextContent('Showing 1 of 1 match'))
  })

  it('shows the order from the address, and "Load more" continues it', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(30)))
    renderCatalog('/pokemon?sort=number-desc')

    await vi.waitFor(() => expect(cardNames()[0]).toBe('Pokemon 30'))
    expect(screen.getByRole('combobox', { name: 'Sort Pokémon' })).toHaveTextContent('Highest number')
    expect(cardNames()[23]).toBe('Pokemon 7')

    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))
    await vi.waitFor(() => expect(cardNames()).toHaveLength(30))
    expect(cardNames().slice(24)).toEqual(Array.from({ length: 6 }, (_, i) => `Pokemon ${6 - i}`))
  })

  it('sorts by name', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(12)))
    renderCatalog('/pokemon?sort=name-desc')

    // "pokemon-9" > "pokemon-8" > … > "pokemon-2" > "pokemon-12" > "pokemon-11" > …
    await vi.waitFor(() => expect(cardNames()[0]).toBe('Pokemon 9'))
    expect(cardNames().slice(7)).toEqual(['Pokemon 2', 'Pokemon 12', 'Pokemon 11', 'Pokemon 10', 'Pokemon 1'])
  })

  it('reloads the first page in the new order and keeps it in the address', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    render(
      <MemoryRouter initialEntries={['/pokemon']}>
        <PokemonCatalog />
        <SortLink sort="number-desc" />
        <LocationProbe />
      </MemoryRouter>,
    )

    await vi.waitFor(() => expect(cardNames()[0]).toBe('Pokemon 1'))
    fireEvent.click(screen.getByRole('button', { name: 'Sort number-desc' }))

    await vi.waitFor(() => expect(cardNames()[0]).toBe('Pokemon 100'))
    expect(cardNames()).toHaveLength(24)
    expect(counter()).toHaveTextContent('Showing 24 of 100 Pokémon')
    expect(screen.getByTestId('location')).toHaveTextContent('/pokemon?sort=number-desc')
  })

  it('uses the number order for an unknown order in the address', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    renderCatalog('/pokemon?sort=type')

    await vi.waitFor(() => expect(cardNames()[0]).toBe('Pokemon 1'))
    expect(screen.getByRole('combobox', { name: 'Sort Pokémon' })).toHaveTextContent('Lowest number')
  })

  it('sorts the search results too', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    renderCatalog('/pokemon?q=pokemon+5&sort=number-desc')

    expect(searchBox()).toHaveValue('pokemon 5')
    await vi.waitFor(() =>
      expect(cardNames()).toEqual([
        ...Array.from({ length: 10 }, (_, i) => `Pokemon ${59 - i}`),
        'Pokemon 5',
      ]),
    )
  })
})

describe('PokemonCatalog order and search together', () => {
  it('keeps a letter typed just before the order changes', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    render(
      <MemoryRouter initialEntries={['/pokemon']}>
        <PokemonCatalog />
        <SortButton />
        <LocationProbe />
      </MemoryRouter>,
    )
    await screen.findAllByTestId('pokemon-card')
    const searchBox = screen.getByRole('searchbox', { name: 'Search Pokémon by name or number' })
    fireEvent.change(searchBox, { target: { value: 'pik' } })
    expect(screen.getByTestId('location')).toHaveTextContent('/pokemon?q=pik')

    // The order changes before the address has the last letter.
    act(() => {
      fireEvent.change(searchBox, { target: { value: 'pika' } })
      fireEvent.click(screen.getByRole('button', { name: 'Sort by name' }))
    })

    expect(searchBox).toHaveValue('pika')
    await vi.waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent('/pokemon?q=pika&sort=name-desc'),
    )
  })
})
