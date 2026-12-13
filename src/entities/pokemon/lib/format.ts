/** `1` → `#001`, `1025` → `#1025`. */
export function formatPokemonNumber(id: number): string {
  return `#${String(id).padStart(3, '0')}`
}

/** `mr-mime` → `Mr Mime`. */
export function formatPokemonName(name: string): string {
  return name
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

/** `0.7` → `0.7 m`. */
export function formatHeight(metres: number): string {
  return `${metres.toLocaleString('en-US', { maximumFractionDigits: 1 })} m`
}

/** `6.9` → `6.9 kg`, `1000` → `1,000 kg`. */
export function formatWeight(kilograms: number): string {
  return `${kilograms.toLocaleString('en-US', { maximumFractionDigits: 1 })} kg`
}

const STAT_NAMES: Record<string, string> = {
  hp: 'HP',
  attack: 'Attack',
  defense: 'Defense',
  'special-attack': 'Sp. Atk',
  'special-defense': 'Sp. Def',
  speed: 'Speed',
}

/** `special-attack` → `Sp. Atk`; unknown names are title-cased. */
export function formatStatName(name: string): string {
  return STAT_NAMES[name] ?? formatPokemonName(name)
}
