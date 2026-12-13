import { useCallback, useState } from 'react'
import { NavigationType, useLocation, useNavigationType, useSearchParams } from 'react-router'

const PARAM = 'q'

/** Marks the address updates made by the search field itself. */
const FROM_SEARCH_FIELD = { fromSearchField: true }

function isFromSearchField(state: unknown): boolean {
  return typeof state === 'object' && state !== null && 'fromSearchField' in state
}

/**
 * The search query, kept in the `?q=` part of the address.
 *
 * The field reads a local copy: the router updates the address asynchronously, and a field
 * bound to the address directly loses letters typed before the address catches up.
 */
export function useSearchQuery(): [string, (value: string) => void] {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const navigationType = useNavigationType()
  const urlQuery = searchParams.get(PARAM) ?? ''
  // The field writes the address only by replacing the entry, with its own mark. Back and
  // Forward (POP) can land on such an entry too, so they always count as outside changes.
  const ownUpdate =
    navigationType === NavigationType.Replace && isFromSearchField(location.state)

  const [query, setLocalQuery] = useState(urlQuery)
  const [syncedKey, setSyncedKey] = useState(location.key)

  // Follow address changes that did not come from this field: a link to `/pokemon`, Back or
  // Forward. The field's own updates can land after later letters, so comparing values is not
  // enough: they are told apart by navigation type and state. Updated during render, as React
  // recommends for state that follows a changing input.
  if (!ownUpdate && location.key !== syncedKey) {
    setSyncedKey(location.key)
    setLocalQuery(urlQuery)
  }

  const setQuery = useCallback(
    (value: string) => {
      setLocalQuery(value)
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          if (value === '') next.delete(PARAM)
          else next.set(PARAM, value)
          return next
        },
        // Typing must not add one history entry per letter.
        { replace: true, state: FROM_SEARCH_FIELD },
      )
    },
    [setSearchParams],
  )

  return [query, setQuery]
}
