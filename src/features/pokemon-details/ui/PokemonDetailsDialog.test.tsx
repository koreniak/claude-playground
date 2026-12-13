import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { toPokemon } from '@/entities/pokemon'
import { fakePokeApi, makeDetail } from '@/entities/pokemon/testing'

import { resetPokemonProfiles } from '../model/usePokemonProfile'
import { PokemonDetailsDialog } from './PokemonDetailsDialog'

afterEach(() => {
  vi.unstubAllGlobals()
  resetPokemonProfiles()
})

describe('PokemonDetailsDialog', () => {
  it('does not wait on Next when loading more did not start', async () => {
    vi.stubGlobal('fetch', vi.fn(fakePokeApi(100)))
    const onLoadMore = vi.fn(() => false)
    render(
      <MemoryRouter initialEntries={['/pokemon?pokemon=2']}>
        <PokemonDetailsDialog
          items={[toPokemon(makeDetail(1)), toPokemon(makeDetail(2))]}
          hasMore
          isLoadingMore={false}
          loadMoreError={null}
          onLoadMore={onLoadMore}
        />
      </MemoryRouter>,
    )
    const dialog = await screen.findByRole('dialog')
    await within(dialog).findByRole('heading', { name: 'Pokemon 2', level: 2 })

    const next = within(dialog).getByRole('button', { name: 'Next' })
    fireEvent.click(next)

    expect(onLoadMore).toHaveBeenCalledTimes(1)
    expect(next).not.toHaveAttribute('aria-busy', 'true')
    // Next still works: another press asks again.
    fireEvent.click(next)
    expect(onLoadMore).toHaveBeenCalledTimes(2)
  })
})
