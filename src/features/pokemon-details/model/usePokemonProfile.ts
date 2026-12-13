import { useCallback, useEffect, useState } from 'react'

import { fetchPokemonProfile, type PokemonProfile } from '@/entities/pokemon'
import { ApiError } from '@/shared/api'

export type ProfileStatus = 'loading' | 'success' | 'error'

export interface PokemonProfileState {
  status: ProfileStatus
  profile: PokemonProfile | null
  error: string | null
  /** PokéAPI has no Pokémon with this number: trying again cannot help. */
  isNotFound: boolean
  retry: () => void
}

// Loaded profiles, kept for the page visit so reopening a Pokémon is instant.
const cache = new Map<number, Promise<PokemonProfile>>()

/** How long a profile request may take before it fails and "Try again" is offered. */
export const PROFILE_TIMEOUT_MS = 15_000

function loadProfile(id: number): Promise<PokemonProfile> {
  let promise = cache.get(id)
  if (!promise) {
    // Not cancelled when the dialog moves on: a later opening of the same Pokémon may share this
    // request. Only the timeout stops it, so a stalled request does not stay in the cache.
    const controller = new AbortController()
    const timer = setTimeout(
      () => controller.abort(new DOMException('The request took too long.', 'TimeoutError')),
      PROFILE_TIMEOUT_MS,
    )
    promise = fetchPokemonProfile(id, controller.signal)
      .finally(() => clearTimeout(timer))
      .then(
        ({ profile, isPartial }) => {
          // Without species data the description is missing: keep it out of the cache, so the
          // next opening asks for it again.
          if (isPartial) cache.delete(id)
          return profile
        },
        (error: unknown) => {
          cache.delete(id) // let "Try again" request it again
          throw error
        },
      )
    cache.set(id, promise)
  }
  return promise
}

/** Starts loading a profile in the background, e.g. a neighbour the user may open next. */
export function prefetchPokemonProfile(id: number) {
  // A failure is not shown here; opening that Pokémon requests it again.
  loadProfile(id).catch(() => undefined)
}

/** Test-only: forget the loaded profiles. */
export function resetPokemonProfiles() {
  cache.clear()
}

function toMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  return 'Something went wrong while loading this Pokémon. Please try again.'
}

interface LoadedState {
  /** The Pokémon and attempt this result belongs to. */
  id: number
  attempt: number
  status: 'success' | 'error'
  profile: PokemonProfile | null
  error: string | null
  isNotFound: boolean
}

/** Loads the details of one Pokémon; `id` null means nothing to load. */
export function usePokemonProfile(id: number | null): PokemonProfileState {
  const [attempt, setAttempt] = useState(0)
  const [loaded, setLoaded] = useState<LoadedState | null>(null)

  useEffect(() => {
    if (id === null) return
    let current = true
    loadProfile(id).then(
      (profile) => {
        if (current) {
          setLoaded({ id, attempt, status: 'success', profile, error: null, isNotFound: false })
        }
      },
      (error: unknown) => {
        if (!current) return
        setLoaded({
          id,
          attempt,
          status: 'error',
          profile: null,
          error: toMessage(error),
          isNotFound: error instanceof ApiError && error.status === 404,
        })
      },
    )
    // A result for a Pokémon that is no longer shown must not replace the current one.
    return () => {
      current = false
    }
  }, [id, attempt])

  const retry = useCallback(() => setAttempt((value) => value + 1), [])

  // Until the result for this Pokémon and attempt arrives, it is loading.
  if (id === null || !loaded || loaded.id !== id || loaded.attempt !== attempt) {
    return { status: 'loading', profile: null, error: null, isNotFound: false, retry }
  }
  const { status, profile, error, isNotFound } = loaded
  return { status, profile, error, isNotFound, retry }
}
