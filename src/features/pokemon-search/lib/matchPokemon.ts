import { formatPokemonName, type PokemonIndexEntry } from '@/entities/pokemon'

const NUMBER_QUERY = /^#?(\d+)$/

/**
 * Whether a Pokémon (a card or an entry of the full list) matches a search query.
 * A number (`25`, `025`, `#25`) matches that exact Pokémon number.
 * Any other text matches part of the name, case-insensitive; `mr mime` and `mr-mime` both work.
 */
export function matchPokemon(pokemon: PokemonIndexEntry, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (needle === '') return true

  const rawName = pokemon.name.toLowerCase()
  const displayName = formatPokemonName(pokemon.name).toLowerCase()

  const number = NUMBER_QUERY.exec(needle)
  if (number) {
    // Digits can also be part of a name, such as `porygon2`.
    return pokemon.id === Number(number[1]) || rawName.includes(number[1])
  }

  return rawName.includes(needle) || displayName.includes(needle)
}
