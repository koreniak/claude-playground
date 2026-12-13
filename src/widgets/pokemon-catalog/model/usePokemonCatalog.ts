import { useCallback, useEffect, useRef, useState } from 'react'

import {
  DEFAULT_SORT,
  fetchPokemonDetails,
  loadPokemonIndex,
  PAGE_SIZE,
  sortPokemonIndex,
  type Pokemon,
  type PokemonIndexEntry,
  type PokemonSort,
} from '@/entities/pokemon'
import { ApiError, isAbortError } from '@/shared/api'

export type CatalogStatus = 'loading' | 'success' | 'error'

export interface PokemonCatalog {
  items: Pokemon[]
  status: CatalogStatus
  error: string | null
  isLoadingMore: boolean
  loadMoreError: string | null
  hasMore: boolean
  /** Number of Pokémon in PokéAPI; 0 until the first page has loaded. */
  total: number
  /** Loads the next page; returns false when it did not start, e.g. a load is running. */
  loadMore: () => boolean
  retry: () => void
}

function toMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  return 'Something went wrong while loading Pokémon. Please try again.'
}

/**
 * The catalog in the given order, 24 Pokémon at a time. PokéAPI cannot sort, so the full list
 * of names and numbers is sorted here, and the details are loaded page by page in that order.
 */
export function usePokemonCatalog(sort: PokemonSort = DEFAULT_SORT): PokemonCatalog {
  const [items, setItems] = useState<Pokemon[]>([])
  const [order, setOrder] = useState<PokemonIndexEntry[]>([])
  const [status, setStatus] = useState<CatalogStatus>('loading')
  const [error, setError] = useState<string | null>(null)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  // The order the state belongs to; a new order shows the loading state until its first page.
  const [loadedSort, setLoadedSort] = useState(sort)

  const controllerRef = useRef<AbortController | null>(null)

  const startRequest = useCallback(() => {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    return controller
  }, [])

  // A new order starts again from its first page. Updated during render, as React recommends
  // for state that follows a changing input.
  if (loadedSort !== sort) {
    setLoadedSort(sort)
    setItems([])
    setOrder([])
    setError(null)
    setStatus('loading')
    setIsLoadingMore(false)
    setLoadMoreError(null)
  }

  // First page; runs again when the order changes or `retry` bumps `attempt`.
  // A cancelled request must never change state, whatever it resolves or rejects with,
  // so each handler checks `signal.aborted` instead of trusting the error type alone.
  useEffect(() => {
    const controller = startRequest()

    loadPokemonIndex()
      .then((index) => {
        if (controller.signal.aborted) return null
        const sorted = sortPokemonIndex(index, sort)
        return fetchPokemonDetails(
          sorted.slice(0, PAGE_SIZE).map((entry) => entry.name),
          controller.signal,
        ).then((page) => ({ sorted, page }))
      })
      .then((result) => {
        if (!result || controller.signal.aborted) return
        setOrder(result.sorted)
        setItems(result.page)
        setStatus('success')
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted || isAbortError(caught)) return
        setError(toMessage(caught))
        setStatus('error')
      })

    return () => controller.abort()
  }, [sort, attempt, startRequest])

  const retry = useCallback(() => {
    setError(null)
    setStatus('loading')
    setAttempt((value) => value + 1)
  }, [])

  const loadMore = useCallback((): boolean => {
    if (isLoadingMore || status !== 'success') return false
    const controller = startRequest()
    setIsLoadingMore(true)
    setLoadMoreError(null)

    const next = order.slice(items.length, items.length + PAGE_SIZE)
    fetchPokemonDetails(
      next.map((entry) => entry.name),
      controller.signal,
    )
      .then((page) => {
        if (controller.signal.aborted) return
        setItems((current) => [...current, ...page])
        setIsLoadingMore(false)
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted || isAbortError(caught)) return
        setLoadMoreError(toMessage(caught))
        setIsLoadingMore(false)
      })
    return true
  }, [isLoadingMore, status, order, items.length, startRequest])

  // Cancel any request still running when the page unmounts.
  useEffect(() => () => controllerRef.current?.abort(), [])

  return {
    items,
    status,
    error,
    isLoadingMore,
    loadMoreError,
    hasMore: status === 'success' && items.length < order.length,
    total: order.length,
    loadMore,
    retry,
  }
}
