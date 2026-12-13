import { useCallback } from 'react'
import { useSearchParams } from 'react-router'

import { DEFAULT_SORT, isPokemonSort, type PokemonSort } from '@/entities/pokemon'
import { OTHER_PARAMS_UPDATE } from '@/shared/lib/router'

const PARAM = 'sort'

/**
 * The order of the cards, kept in the `?sort=` part of the address. The default order leaves
 * the address without it; an unknown value counts as the default.
 */
export function useSortParam(): [PokemonSort, (value: PokemonSort) => void] {
  const [searchParams, setSearchParams] = useSearchParams()
  const value = searchParams.get(PARAM)
  const sort = isPokemonSort(value) ? value : DEFAULT_SORT

  const setSort = useCallback(
    (next: PokemonSort) => {
      setSearchParams(
        (current) => {
          const params = new URLSearchParams(current)
          if (next === DEFAULT_SORT) params.delete(PARAM)
          else params.set(PARAM, next)
          return params
        },
        // Changing the order is not a new page: Back leaves the catalog as before.
        // The mark keeps letters just typed in the search field that the address lacks yet.
        { replace: true, state: OTHER_PARAMS_UPDATE },
      )
    },
    [setSearchParams],
  )

  return [sort, setSort]
}
