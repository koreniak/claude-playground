import { useCallback, useEffect, useRef, useState } from 'react'

import { fetchPokemonPage, type Pokemon } from '@/entities/pokemon'
import { ApiError, isAbortError } from '@/shared/api'

export type CatalogStatus = 'loading' | 'success' | 'error'

export interface PokemonCatalog {
  items: Pokemon[]
  status: CatalogStatus
  error: string | null
  isLoadingMore: boolean
  loadMoreError: string | null
  hasMore: boolean
  /** Loads the next page; returns false when it did not start, e.g. a load is running. */
  loadMore: () => boolean
  retry: () => void
}

function toMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  return 'Something went wrong while loading Pokémon. Please try again.'
}

export function usePokemonCatalog(): PokemonCatalog {
  const [items, setItems] = useState<Pokemon[]>([])
  const [status, setStatus] = useState<CatalogStatus>('loading')
  const [error, setError] = useState<string | null>(null)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [attempt, setAttempt] = useState(0)

  const controllerRef = useRef<AbortController | null>(null)

  const startRequest = useCallback(() => {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    return controller
  }, [])

  // First page; runs again when `retry` bumps `attempt`.
  // A cancelled request must never change state, whatever it resolves or rejects with,
  // so each handler checks `signal.aborted` instead of trusting the error type alone.
  useEffect(() => {
    const controller = startRequest()

    fetchPokemonPage(0, undefined, controller.signal)
      .then((page) => {
        if (controller.signal.aborted) return
        setItems(page.items)
        setHasMore(page.hasMore)
        setStatus('success')
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted || isAbortError(caught)) return
        setError(toMessage(caught))
        setStatus('error')
      })

    return () => controller.abort()
  }, [attempt, startRequest])

  const retry = useCallback(() => {
    setError(null)
    setStatus('loading')
    setAttempt((value) => value + 1)
  }, [])

  const loadMore = useCallback((): boolean => {
    if (isLoadingMore) return false
    const controller = startRequest()
    setIsLoadingMore(true)
    setLoadMoreError(null)

    fetchPokemonPage(items.length, undefined, controller.signal)
      .then((page) => {
        if (controller.signal.aborted) return
        setItems((current) => [...current, ...page.items])
        setHasMore(page.hasMore)
        setIsLoadingMore(false)
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted || isAbortError(caught)) return
        setLoadMoreError(toMessage(caught))
        setIsLoadingMore(false)
      })
    return true
  }, [isLoadingMore, items.length, startRequest])

  // Cancel any request still running when the page unmounts.
  useEffect(() => () => controllerRef.current?.abort(), [])

  return {
    items,
    status,
    error,
    isLoadingMore,
    loadMoreError,
    hasMore,
    loadMore,
    retry,
  }
}
