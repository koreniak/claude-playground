import { describe, expect, it } from 'vitest'

import { isPokemonSort, sortPokemonIndex } from './sort'

const entries = [
  { id: 4, name: 'charmander' },
  { id: 1, name: 'bulbasaur' },
  { id: 10001, name: 'deoxys-attack' },
  { id: 25, name: 'pikachu' },
  { id: 1025, name: 'pecharunt' },
  { id: 10002, name: 'deoxys-defense' },
]

const ids = (list: { id: number }[]) => list.map((entry) => entry.id)

describe('sortPokemonIndex', () => {
  it('sorts by number, lowest or highest first, with alternate forms after the Pokédex', () => {
    expect(ids(sortPokemonIndex(entries, 'number-asc'))).toEqual([1, 4, 25, 1025, 10001, 10002])
    expect(ids(sortPokemonIndex(entries, 'number-desc'))).toEqual([1025, 25, 4, 1, 10002, 10001])
  })

  it('sorts by name, A–Z or Z–A', () => {
    expect(ids(sortPokemonIndex(entries, 'name-asc'))).toEqual([1, 4, 10001, 10002, 1025, 25])
    expect(ids(sortPokemonIndex(entries, 'name-desc'))).toEqual([25, 1025, 10002, 10001, 4, 1])
  })

  it('orders equal names by number', () => {
    const twins = [
      { id: 9, name: 'same' },
      { id: 3, name: 'same' },
    ]
    expect(ids(sortPokemonIndex(twins, 'name-asc'))).toEqual([3, 9])
    expect(ids(sortPokemonIndex(twins, 'name-desc'))).toEqual([9, 3])
  })

  it('does not change the list it is given', () => {
    const copy = [...entries]
    sortPokemonIndex(entries, 'name-desc')
    expect(entries).toEqual(copy)
  })
})

describe('isPokemonSort', () => {
  it('accepts only the known orders', () => {
    expect(isPokemonSort('name-asc')).toBe(true)
    expect(isPokemonSort('type-asc')).toBe(false)
    expect(isPokemonSort(null)).toBe(false)
  })
})
