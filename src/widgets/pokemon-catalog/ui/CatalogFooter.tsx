import { LoadMoreControls } from './LoadMoreControls'

interface CatalogFooterProps {
  shownCount: number
  totalCount: number
  /** What the total counts, e.g. "Pokémon" or "matches". */
  noun: string
  /** Announce count changes to screen readers; off where another summary already does. */
  announce: boolean
  hasMore: boolean
  isLoading: boolean
  error: string | null
  errorTitle: string
  onLoadMore: () => void
}

const format = (value: number) => value.toLocaleString('en')

/** Under the grid: how many cards are shown out of how many, then "Load more". */
export function CatalogFooter({
  shownCount,
  totalCount,
  noun,
  announce,
  hasMore,
  isLoading,
  error,
  errorTitle,
  onLoadMore,
}: CatalogFooterProps) {
  return (
    <div className="flex flex-col items-center gap-4">
      <p
        data-testid="grid-counter"
        aria-live={announce ? 'polite' : undefined}
        className="text-sm text-muted-foreground tabular-nums"
      >
        Showing {format(shownCount)} of {format(totalCount)} {noun}
      </p>
      <div className="w-full">
        <LoadMoreControls
          hasMore={hasMore}
          isLoading={isLoading}
          error={error}
          errorTitle={errorTitle}
          onLoadMore={onLoadMore}
        />
      </div>
    </div>
  )
}
