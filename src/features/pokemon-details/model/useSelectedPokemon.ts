import { useCallback, useEffect, useRef } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'

const PARAM = 'pokemon'

/** Marks history entries added by opening the dialog from a card. */
const OPENED_FROM_CARD = { openedFromCard: true }

function isOpenedFromCard(state: unknown): boolean {
  return typeof state === 'object' && state !== null && 'openedFromCard' in state
}

/** `?pokemon=25` → 25; anything but a positive whole number → null. */
export function parsePokemonId(value: string | null): number | null {
  if (value === null || !/^\d+$/.test(value)) return null
  const id = Number(value)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

export interface SelectedPokemon {
  /** The Pokémon whose details are open, or null. */
  selectedId: number | null
  /** Opens the dialog in a new history entry, so Back closes it. */
  open: (id: number) => void
  /** Shows another Pokémon in the open dialog, without a new history entry. */
  select: (id: number) => void
  close: () => void
}

/** The Pokémon shown in the details dialog, kept in the `?pokemon=` part of the address. */
export function useSelectedPokemon(): SelectedPokemon {
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const selectedId = parsePokemonId(searchParams.get(PARAM))
  const openedFromCard = isOpenedFromCard(location.state)
  // The entry a close already left. The address changes only after popstate, so a second
  // close (a double click, Escape twice) would otherwise go back one entry too far.
  const closedKeyRef = useRef<string | null>(null)
  // Once the address has changed, the guard is done. Forward can return to the entry it
  // left, and a close there must work again.
  useEffect(() => {
    closedKeyRef.current = null
  }, [location.key])

  // Other parameters, such as the search `?q=`, are kept as they are.
  const withPokemon = useCallback(
    (id: number | null) => {
      const next = new URLSearchParams(location.search)
      if (id === null) next.delete(PARAM)
      else next.set(PARAM, String(id))
      const search = next.toString()
      return { pathname: location.pathname, search: search ? `?${search}` : '' }
    },
    [location.pathname, location.search],
  )

  const open = useCallback(
    (id: number) => {
      navigate(withPokemon(id), { state: OPENED_FROM_CARD, preventScrollReset: true })
    },
    [navigate, withPokemon],
  )

  const select = useCallback(
    (id: number) => {
      // After a close, the entry is on its way out: replacing it would put a Pokémon the user
      // did not pick behind Forward (e.g. a Next that waited for more cards and ended late).
      if (closedKeyRef.current === location.key) return
      navigate(withPokemon(id), {
        replace: true,
        state: openedFromCard ? OPENED_FROM_CARD : null,
        preventScrollReset: true,
      })
    },
    [navigate, withPokemon, openedFromCard, location.key],
  )

  const close = useCallback(() => {
    if (closedKeyRef.current === location.key) return
    closedKeyRef.current = location.key
    // Opened from a card: go back to the entry before it, so Forward could reopen it.
    // Opened from a link: there may be no such entry, so drop the parameter in place.
    if (openedFromCard) navigate(-1)
    else navigate(withPokemon(null), { replace: true, preventScrollReset: true })
  }, [navigate, withPokemon, openedFromCard, location.key])

  return { selectedId, open, select, close }
}
