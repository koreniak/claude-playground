import type { PokemonIndexEntry } from '../model/types'

/** The orders the catalog and the search results can be shown in. */
export type PokemonSort = 'number-asc' | 'number-desc' | 'name-asc' | 'name-desc'

/** PokéAPI's own order. */
export const DEFAULT_SORT: PokemonSort = 'number-asc'

export const SORT_OPTIONS: ReadonlyArray<{ value: PokemonSort; label: string }> = [
  { value: 'number-asc', label: 'Lowest number' },
  { value: 'number-desc', label: 'Highest number' },
  { value: 'name-asc', label: 'Name A–Z' },
  { value: 'name-desc', label: 'Name Z–A' },
]

export function isPokemonSort(value: unknown): value is PokemonSort {
  return SORT_OPTIONS.some((option) => option.value === value)
}

/** PokéAPI numbers alternate forms (Mega, Gmax, regional) from here, after the Pokédex. */
export const FIRST_FORM_ID = 10001

const isForm = (entry: PokemonIndexEntry) => entry.id >= FIRST_FORM_ID

/** Pokédex species first, then forms, in both directions: "Highest number" starts at #1025. */
function byNumber(direction: 1 | -1) {
  return (a: PokemonIndexEntry, b: PokemonIndexEntry) =>
    Number(isForm(a)) - Number(isForm(b)) || direction * (a.id - b.id)
}

const byName = (a: PokemonIndexEntry, b: PokemonIndexEntry) =>
  a.name.localeCompare(b.name, 'en') || a.id - b.id

/** A sorted copy of the list; the list itself is not changed. */
export function sortPokemonIndex<T extends PokemonIndexEntry>(entries: readonly T[], sort: PokemonSort): T[] {
  const sorted = [...entries]
  switch (sort) {
    case 'number-asc':
      return sorted.sort(byNumber(1))
    case 'number-desc':
      return sorted.sort(byNumber(-1))
    case 'name-asc':
      return sorted.sort(byName)
    case 'name-desc':
      return sorted.sort((a, b) => byName(b, a))
  }
}
