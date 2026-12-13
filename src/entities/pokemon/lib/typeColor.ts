const KNOWN_TYPES = new Set([
  'normal', 'fire', 'water', 'electric', 'grass', 'ice',
  'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug',
  'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
])

/** CSS color of a Pokémon type, from the `--color-type-*` theme variables. */
export function typeColor(type: string): string {
  return KNOWN_TYPES.has(type) ? `var(--color-type-${type})` : 'var(--color-type-unknown)'
}
