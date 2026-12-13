import { useLayoutEffect, useRef } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { fakePokeApi, resetPokemonIndex } from '@/entities/pokemon/testing'

import { usePokemonSearch } from './usePokemonSearch'

afterEach(() => {
  vi.unstubAllGlobals()
  resetPokemonIndex()
})

/**
 * Calls loadMore again as soon as the first "Load more" has rendered its cards. A layout effect
 * runs before passive effects, like a click that lands right after the cards appear.
 */
function LoadMoreTwice({ onSecondCall }: { onSecondCall: (started: boolean) => void }) {
  const search = usePokemonSearch('pokemon')
  const askedRef = useRef(false)

  useLayoutEffect(() => {
    if (search.items.length === 48 && !askedRef.current) {
      askedRef.current = true
      onSecondCall(search.loadMore())
    }
  }, [search, onSecondCall])

  return (
    <>
      <p>{`${search.items.length} shown`}</p>
      <button type="button" onClick={search.loadMore}>
        Load more
      </button>
    </>
  )
}

describe('usePokemonSearch', () => {
  it('starts the next "Load more" right after the previous one has finished', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    const onSecondCall = vi.fn()
    render(<LoadMoreTwice onSecondCall={onSecondCall} />)

    await screen.findByText('24 shown')
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))

    await screen.findByText('72 shown')
    expect(onSecondCall).toHaveBeenCalledWith(true)
  })
})
