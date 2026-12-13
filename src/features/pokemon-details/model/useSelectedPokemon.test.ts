import { describe, expect, it } from 'vitest'

import { parsePokemonId } from './useSelectedPokemon'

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
