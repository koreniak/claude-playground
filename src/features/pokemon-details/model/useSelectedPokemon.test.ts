import { createElement, type ReactNode } from 'react'
import { act, renderHook } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import { describe, expect, it } from 'vitest'

import { parsePokemonId, useSelectedPokemon } from './useSelectedPokemon'

describe('parsePokemonId', () => {
  it('reads a positive whole number', () => {
    expect(parsePokemonId('25')).toBe(25)
    expect(parsePokemonId('10080')).toBe(10080)
  })

  it('ignores anything else, so the dialog stays closed', () => {
    for (const value of [null, '', 'abc', '0', '-1', '2.5', '25abc', ' 25', '1e3', '99999999999999999999']) {
      expect(parsePokemonId(value)).toBeNull()
    }
  })
})

describe('useSelectedPokemon', () => {
  it('ignores a select that comes after close, before the address has changed', () => {
    // The dialog was opened from a card, so close goes back one history entry.
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(
        MemoryRouter,
        {
          initialEntries: [
            '/pokemon',
            { pathname: '/pokemon', search: '?pokemon=24', state: { openedFromCard: true } },
          ],
          initialIndex: 1,
        },
        children,
      )
    const { result } = renderHook(() => ({ selected: useSelectedPokemon(), location: useLocation() }), {
      wrapper,
    })

    // A Next that waited for more cards finishes after the user closed the dialog.
    act(() => {
      const { close, select } = result.current.selected
      close()
      select(25)
    })

    expect(result.current.selected.selectedId).toBeNull()
    expect(result.current.location.search).toBe('')
  })
})
