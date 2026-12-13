import { getJson, isAbortError } from '@/shared/api'
import { POKEAPI_BASE_URL } from '@/shared/config'

import type {
  Pokemon,
  PokemonAbility,
  PokemonDetailResponse,
  PokemonIndexEntry,
  PokemonListResponse,
  PokemonProfile,
  PokemonSpeciesResponse,
  PokemonStat,
} from '../model/types'

export const PAGE_SIZE = 24

/** Larger than the number of Pokémon in PokéAPI, so one request returns them all. */
const INDEX_LIMIT = 100000

const ID_IN_URL = /\/pokemon\/(\d+)\/?$/

function imageUrlOf(detail: PokemonDetailResponse): string | null {
  return (
    detail.sprites.other?.['official-artwork']?.front_default ??
    detail.sprites.front_default ??
    null
  )
}

export function toPokemon(detail: PokemonDetailResponse): Pokemon {
  const primary =
    detail.types.find((entry) => entry.slot === 1) ?? detail.types[0]

  return {
    id: detail.id,
    name: detail.name,
    imageUrl: imageUrlOf(detail),
    primaryType: primary?.type.name ?? 'unknown',
  }
}

/** Trimmed text with line breaks and form feeds collapsed, or undefined when empty. */
function cleanText(text: string | null | undefined): string | undefined {
  const clean = text?.replace(/\s+/g, ' ').trim()
  return clean ? clean : undefined
}

/** A positive number divided by 10 (decimetres → m, hectograms → kg), else undefined. */
function tenths(value: number | null | undefined): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? value / 10
    : undefined
}

function isEnglish(entry: { language: { name: string } | null }): boolean {
  return entry.language?.name === 'en'
}

/** Builds the details view model, leaving out every missing or empty value. */
export function toPokemonProfile(
  detail: PokemonDetailResponse,
  species?: PokemonSpeciesResponse | null,
): PokemonProfile {
  const types = [...detail.types]
    .sort((a, b) => a.slot - b.slot)
    .map((entry) => entry.type?.name)
    .filter((name): name is string => Boolean(name))

  const stats: PokemonStat[] = []
  for (const entry of detail.stats ?? []) {
    const name = entry.stat?.name
    const value = entry.base_stat
    if (!name || typeof value !== 'number' || !Number.isFinite(value)) continue
    if (stats.some((stat) => stat.name === name)) continue
    stats.push({ name, value })
  }

  const abilities: PokemonAbility[] = []
  for (const entry of [...(detail.abilities ?? [])].sort((a, b) => a.slot - b.slot)) {
    const name = entry.ability?.name
    if (!name || abilities.some((ability) => ability.name === name)) continue
    abilities.push({ name, isHidden: entry.is_hidden })
  }

  // The newest English entry is the last one; older games repeat with odd line breaks.
  const description = cleanText(
    species?.flavor_text_entries?.filter(isEnglish).at(-1)?.flavor_text,
  )
  const genus = cleanText(species?.genera?.find(isEnglish)?.genus)

  const profile: PokemonProfile = {
    id: detail.id,
    name: detail.name,
    imageUrl: imageUrlOf(detail),
    types: types.length > 0 ? types : ['unknown'],
    stats,
    abilities,
  }
  const heightM = tenths(detail.height)
  const weightKg = tenths(detail.weight)
  if (heightM !== undefined) profile.heightM = heightM
  if (weightKg !== undefined) profile.weightKg = weightKg
  if (genus) profile.genus = genus
  if (description) profile.description = description
  return profile
}

export interface PokemonProfileResult {
  profile: PokemonProfile
  /** True when the species request failed, so the description and genus are missing. */
  isPartial: boolean
}

/**
 * Loads everything the details dialog shows: the Pokémon, then its species for the
 * description. The species is optional: if it fails, the dialog shows the rest.
 */
export async function fetchPokemonProfile(
  id: number,
  signal?: AbortSignal,
): Promise<PokemonProfileResult> {
  const detail = await getJson<PokemonDetailResponse>(`${POKEAPI_BASE_URL}/pokemon/${id}`, signal)

  let species: PokemonSpeciesResponse | null = null
  let isPartial = false
  if (detail.species?.url) {
    try {
      species = await getJson<PokemonSpeciesResponse>(detail.species.url, signal)
    } catch (error) {
      if (isAbortError(error)) throw error
      isPartial = true
    }
  }

  return { profile: toPokemonProfile(detail, species), isPartial }
}

/** Loads the details of the named Pokémon in parallel, in the given order. */
export async function fetchPokemonDetails(
  names: string[],
  signal?: AbortSignal,
): Promise<Pokemon[]> {
  const details = await Promise.all(
    names.map((name) =>
      getJson<PokemonDetailResponse>(`${POKEAPI_BASE_URL}/pokemon/${name}`, signal),
    ),
  )
  return details.map(toPokemon)
}

/** Loads the name and number of every Pokémon in one request. */
export async function fetchPokemonIndex(signal?: AbortSignal): Promise<PokemonIndexEntry[]> {
  const list = await getJson<PokemonListResponse>(
    `${POKEAPI_BASE_URL}/pokemon?limit=${INDEX_LIMIT}&offset=0`,
    signal,
  )

  return list.results.flatMap((entry) => {
    const id = ID_IN_URL.exec(entry.url)
    return id ? [{ id: Number(id[1]), name: entry.name }] : []
  })
}

// The full list is the same for the catalog and every search, so it is loaded once per page visit.
let indexPromise: Promise<PokemonIndexEntry[]> | null = null

/** The full list of names and numbers, loaded once and shared. */
export function loadPokemonIndex(): Promise<PokemonIndexEntry[]> {
  if (!indexPromise) {
    // No abort signal: other callers may share this request.
    indexPromise = fetchPokemonIndex().catch((error: unknown) => {
      indexPromise = null // let the next caller try again
      throw error
    })
  }
  return indexPromise
}

/** Test-only: forget the loaded list of names. */
export function resetPokemonIndex() {
  indexPromise = null
}
