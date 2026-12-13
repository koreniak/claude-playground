import { Loader2 } from 'lucide-react'

import { PAGE_SIZE, PokemonGrid, PokemonGridSkeleton } from '@/entities/pokemon'
import { Button, ErrorMessage, LoadingIndicator } from '@/shared/ui'

import { usePokemonCatalog } from '../model/usePokemonCatalog'

/** The Pokémon grid with its loading, error and "Load more" states. */
export function PokemonCatalog() {
  const catalog = usePokemonCatalog()

  if (catalog.status === 'loading') {
    return (
      <div className="space-y-6">
        <LoadingIndicator />
        <PokemonGridSkeleton count={PAGE_SIZE} />
      </div>
    )
  }

  if (catalog.status === 'error') {
    return (
      <div className="py-10">
        <ErrorMessage
          title="Couldn't load Pokémon"
          message={catalog.error ?? 'Something went wrong. Please try again.'}
          onRetry={catalog.retry}
        />
      </div>
    )
  }

  return (
    <div className="space-y-10">
      <PokemonGrid items={catalog.items} />

      {catalog.loadMoreError && (
        <ErrorMessage
          title="Couldn't load more Pokémon"
          message={catalog.loadMoreError}
          onRetry={catalog.loadMore}
        />
      )}

      {catalog.hasMore && !catalog.loadMoreError && (
        <div className="flex justify-center">
          <Button
            size="lg"
            className="min-w-44 rounded-full shadow-card"
            onClick={catalog.loadMore}
            disabled={catalog.isLoadingMore}
          >
            {catalog.isLoadingMore ? (
              <>
                <Loader2 className="animate-spin" aria-hidden="true" />
                Loading…
              </>
            ) : (
              'Load more'
            )}
          </Button>
        </div>
      )}
    </div>
  )
}
