import { useRef } from 'react'
import { Search, X } from 'lucide-react'

import { Input } from '@/shared/ui'

import type { SearchStatus } from '../model/usePokemonSearch'

interface PokemonSearchProps {
  query: string
  onQueryChange: (value: string) => void
  status: SearchStatus
  /** Number of result cards shown. */
  shownCount: number
  /** Number of Pokémon in PokéAPI that match the query. */
  matchCount: number
}

function summary(status: SearchStatus, shownCount: number, matchCount: number): string {
  if (status === 'loading') return 'Searching all Pokémon…'
  if (status === 'success') {
    if (matchCount === 0) return 'No matches'
    return `Showing ${shownCount} of ${matchCount} ${matchCount === 1 ? 'match' : 'matches'}`
  }
  return ''
}

export function PokemonSearch({
  query,
  onQueryChange,
  status,
  shownCount,
  matchCount,
}: PokemonSearchProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const hasQuery = query !== ''

  const clear = () => {
    onQueryChange('')
    inputRef.current?.focus()
  }

  return (
    <div className="w-full space-y-2">
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && hasQuery) {
              event.preventDefault()
              onQueryChange('')
            }
          }}
          placeholder="Search all Pokémon by name or number…"
          aria-label="Search Pokémon by name or number"
          autoComplete="off"
          spellCheck={false}
          className="h-12 rounded-full border-border/60 bg-card pr-12 pl-11 shadow-card transition-[color,box-shadow,border-color] focus-visible:border-primary/50 [&::-webkit-search-cancel-button]:appearance-none"
        />
        {hasQuery && (
          <button
            type="button"
            onClick={clear}
            aria-label="Clear search"
            className="absolute top-1/2 right-2.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
      <p aria-live="polite" className="min-h-5 px-5 text-sm text-muted-foreground">
        {hasQuery && summary(status, shownCount, matchCount)}
      </p>
    </div>
  )
}
