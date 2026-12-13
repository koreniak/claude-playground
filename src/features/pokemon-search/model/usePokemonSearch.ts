import { useCallback, useEffect, useRef, useState } from 'react'

import {
  fetchPokemonDetails,
  fetchPokemonIndex,
  PAGE_SIZE,
  type Pokemon,
  type PokemonIndexEntry,
} from '@/entities/pokemon'
import { ApiError, isAbortError } from '@/shared/api'

import { matchPokemon } from '../lib/matchPokemon'

/** Debounce: wait this long after the last letter before searching. */
export const SEARCH_DELAY_MS = 300

export type SearchStatus = 'idle' | 'loading' | 'success' | 'error'

export interface PokemonSearch {
  status: SearchStatus
  items: Pokemon[]
  matchCount: number
  error: string | null
  hasMore: boolean
  isLoadingMore: boolean
  loadMoreError: string | null
  /** Loads the next results; returns false when it did not start, e.g. a load is running. */
  loadMore: () => boolean
  retry: () => void
}

// The full list of names is the same for every search, so it is loaded once per page visit.
let indexPromise: Promise<PokemonIndexEntry[]> | null = null

function loadIndex(): Promise<PokemonIndexEntry[]> {
  if (!indexPromise) {
    // No abort signal: other searches may share this request.
    indexPromise = fetchPokemonIndex().catch((error: unknown) => {
      indexPromise = null // let the next search try again
      throw error
    })
  }
  return indexPromise
}

/** Test-only: forget the loaded list of names. */
export function resetPokemonIndex() {
  indexPromise = null
}

function toMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  return 'Something went wrong while searching. Please try again.'
}

interface SearchState {
  /** The query these results belong to. */
  query: string
  status: 'success' | 'error'
  /** Every match of `query`, so "Load more" always continues the results on screen. */
  matches: PokemonIndexEntry[]
  items: Pokemon[]
  error: string | null
  isLoadingMore: boolean
  loadMoreError: string | null
}

const EMPTY: SearchState = {
  query: '',
  status: 'success',
  matches: [],
  items: [],
  error: null,
  isLoadingMore: false,
  loadMoreError: null,
}

/** Searches every Pokémon in PokéAPI by name or number, 24 results at a time. */
export function usePokemonSearch(query: string): PokemonSearch {
  const needle = query.trim()
  const [state, setState] = useState<SearchState>(EMPTY)
  const [attempt, setAttempt] = useState(0)
  // Search and "Load more" have their own controllers, so neither cancels the other.
  const loadMoreControllerRef = useRef<AbortController | null>(null)
  // The latest state, for loadMore and the search effect. It changes together with the state,
  // not in an effect after the render: a "Load more" right after the previous one has
  // rendered its cards must not see the old isLoadingMore: true.
  const stateRef = useRef(state)

  const applyState = useCallback((change: (current: SearchState) => SearchState) => {
    stateRef.current = change(stateRef.current)
    setState(stateRef.current)
  }, [])

  // A new query, or leaving the page, makes a running "Load more" useless.
  useEffect(() => () => loadMoreControllerRef.current?.abort(), [needle])

  useEffect(() => {
    if (needle === '') return
    // Going back to the query on screen: its results are still valid, no need to search again.
    const shown = stateRef.current
    if (shown.query === needle && shown.status === 'success') return

    const controller = new AbortController()
    const timer = setTimeout(() => {
      loadIndex()
        .then((index) => {
          if (controller.signal.aborted) return null
          const matches = index.filter((entry) => matchPokemon(entry, needle))
          return fetchPokemonDetails(
            matches.slice(0, PAGE_SIZE).map((entry) => entry.name),
            controller.signal,
          ).then((items) => ({ matches, items }))
        })
        .then((result) => {
          // A cancelled search must never change state.
          if (!result || controller.signal.aborted) return
          applyState(() => ({ ...EMPTY, query: needle, ...result }))
        })
        .catch((caught: unknown) => {
          if (controller.signal.aborted || isAbortError(caught)) return
          applyState(() => ({ ...EMPTY, query: needle, status: 'error', error: toMessage(caught) }))
        })
    }, SEARCH_DELAY_MS)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [needle, attempt, applyState])

  const retry = useCallback(() => {
    // Results for no query make the current query count as still loading.
    applyState(() => EMPTY)
    setAttempt((value) => value + 1)
  }, [applyState])

  const loadMore = useCallback((): boolean => {
    const shown = stateRef.current
    if (shown.query !== needle || shown.status !== 'success' || shown.isLoadingMore) return false

    const controller = new AbortController()
    loadMoreControllerRef.current = controller
    const next = shown.matches.slice(shown.items.length, shown.items.length + PAGE_SIZE)
    // Every update below applies only while the results still belong to this query.
    const update = (change: (current: SearchState) => SearchState) =>
      applyState((current) => (current.query === shown.query ? change(current) : current))

    update((current) => ({ ...current, isLoadingMore: true, loadMoreError: null }))

    fetchPokemonDetails(
      next.map((entry) => entry.name),
      controller.signal,
    )
      .then((items) => {
        if (controller.signal.aborted) throw new DOMException('Aborted', 'AbortError')
        update((current) => ({
          ...current,
          items: [...current.items, ...items],
          isLoadingMore: false,
        }))
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted || isAbortError(caught)) {
          // Cancelled: the results stay as they were, with a usable "Load more".
          update((current) => ({ ...current, isLoadingMore: false }))
          return
        }
        update((current) => ({
          ...current,
          isLoadingMore: false,
          loadMoreError: toMessage(caught),
        }))
      })
    return true
  }, [needle, applyState])

  // While the results belong to an older query, the new search is still loading.
  const status: SearchStatus =
    needle === '' ? 'idle' : state.query !== needle ? 'loading' : state.status
  const current = status === 'success' || status === 'error'

  return {
    status,
    items: status === 'success' ? state.items : [],
    matchCount: status === 'success' ? state.matches.length : 0,
    error: status === 'error' ? state.error : null,
    hasMore: status === 'success' && state.items.length < state.matches.length,
    isLoadingMore: current && state.isLoadingMore,
    loadMoreError: current ? state.loadMoreError : null,
    loadMore,
    retry,
  }
}
