import { act, render, screen } from '@testing-library/react'
import { createBrowserRouter, createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

import { useSearchQuery } from './useSearchQuery'

function SearchBox() {
  const [query, setQuery] = useSearchQuery()
  return <input aria-label="search" value={query} onChange={(event) => setQuery(event.target.value)} />
}

function renderSearchBox(path = '/pokemon') {
  const router = createMemoryRouter([{ path: '/pokemon', element: <SearchBox /> }], {
    initialEntries: [path],
  })
  render(<RouterProvider router={router} />)
  return router
}

/** Types like a real keyboard: each letter is a native input event, not wrapped in `act`. */
function typeQuickly(input: HTMLInputElement, text: string) {
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
  for (const letter of text) {
    setValue.call(input, input.value + letter)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }
}

describe('useSearchQuery', () => {
  it('keeps every letter when the user types faster than the address updates', async () => {
    const router = renderSearchBox()
    const input = screen.getByRole('textbox', { name: 'search' })

    typeQuickly(input as HTMLInputElement, 'char')

    await vi.waitFor(() => expect(input).toHaveValue('char'))
    await vi.waitFor(() => expect(router.state.location.search).toBe('?q=char'))
  })

  it('reads the query from the address and follows changes made from outside', async () => {
    const router = renderSearchBox('/pokemon?q=pika')
    const input = screen.getByRole('textbox', { name: 'search' })
    expect(input).toHaveValue('pika')

    await act(() => router.navigate('/pokemon'))

    expect(input).toHaveValue('')
  })
})

describe('useSearchQuery with pauses between letters', () => {
  // A pause lets the address update for one letter land while the next letters are typed.
  // 0 ms lands between microtasks; the longer ones let one or more updates finish first.
  const pauses = [0, 1, 5, 20]

  async function typeWithPause(input: HTMLInputElement, text: string, pause: number) {
    for (const letter of text.split('')) {
      typeQuickly(input, letter)
      await new Promise((resolve) => setTimeout(resolve, pause))
    }
  }

  for (const pause of pauses) {
    it(`keeps every letter with ${pause} ms between letters (memory router)`, async () => {
      const router = renderSearchBox()
      const input = screen.getByRole('textbox', { name: 'search' }) as HTMLInputElement

      await typeWithPause(input, 'charmander', pause)

      await vi.waitFor(() => expect(router.state.location.search).toBe('?q=charmander'))
      expect(input).toHaveValue('charmander')
    })

    it(`keeps every letter with ${pause} ms between letters (browser router)`, async () => {
      window.history.replaceState(null, '', '/pokemon')
      const router = createBrowserRouter([{ path: '/pokemon', element: <SearchBox /> }])
      render(<RouterProvider router={router} />)
      const input = screen.getByRole('textbox', { name: 'search' }) as HTMLInputElement

      await typeWithPause(input, 'charmander', pause)

      await vi.waitFor(() => expect(window.location.search).toBe('?q=charmander'))
      expect(input).toHaveValue('charmander')
      router.dispose()
    })
  }
})

describe('useSearchQuery with Back and Forward', () => {
  it('shows the query of the history entry the user goes back or forward to', async () => {
    const router = renderSearchBox()
    const input = screen.getByRole('textbox', { name: 'search' }) as HTMLInputElement

    typeQuickly(input, 'pika')
    await vi.waitFor(() => expect(router.state.location.search).toBe('?q=pika'))

    // A link to the same page, like "Pokémon" in the header, adds a history entry.
    await act(() => router.navigate('/pokemon'))
    expect(input).toHaveValue('')

    await act(() => router.navigate(-1))
    await vi.waitFor(() => expect(router.state.location.search).toBe('?q=pika'))
    expect(input).toHaveValue('pika')

    await act(() => router.navigate(1))
    await vi.waitFor(() => expect(router.state.location.search).toBe(''))
    expect(input).toHaveValue('')
  })
})
