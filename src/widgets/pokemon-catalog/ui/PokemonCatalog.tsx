import { PAGE_SIZE, PokemonGrid, PokemonGridSkeleton } from '@/entities/pokemon'
import {
  NoSearchResults,
  PokemonSearch,
  usePokemonSearch,
  useSearchQuery,
  type PokemonSearchState,
} from '@/features/pokemon-search'
import { ErrorMessage, LoadingIndicator } from '@/shared/ui'

import { usePokemonCatalog, type PokemonCatalog as CatalogState } from '../model/usePokemonCatalog'
import { LoadMoreControls } from './LoadMoreControls'

/**
 * The search field above the Pokémon grid.
 * Without a query it shows the catalog; with one, the matches from all of PokéAPI.
 */
export function PokemonCatalog() {
  // The catalog stays loaded while searching, so clearing the query brings it back as it was.
  const catalog = usePokemonCatalog()
  const [query, setQuery] = useSearchQuery()
  const search = usePokemonSearch(query)

  return (
    <div className="space-y-6">
      <PokemonSearch
        query={query}
        onQueryChange={setQuery}
        status={search.status}
        shownCount={search.items.length}
        matchCount={search.matchCount}
      />
      {search.status === 'idle' ? (
        <CatalogContent catalog={catalog} />
      ) : (
        <SearchResults search={search} query={query} onClearSearch={() => setQuery('')} />
      )}
    </div>
  )
}

function LoadingState({ label }: { label: string }) {
  return (
    <div className="space-y-6">
      <LoadingIndicator label={label} />
      <PokemonGridSkeleton count={PAGE_SIZE} />
    </div>
  )
}

function CatalogContent({ catalog }: { catalog: CatalogState }) {
  if (catalog.status === 'loading') return <LoadingState label="Loading Pokémon…" />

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
      <LoadMoreControls
        hasMore={catalog.hasMore}
        isLoading={catalog.isLoadingMore}
        error={catalog.loadMoreError}
        errorTitle="Couldn't load more Pokémon"
        onLoadMore={catalog.loadMore}
      />
    </div>
  )
}

interface SearchResultsProps {
  search: PokemonSearchState
  query: string
  onClearSearch: () => void
}

function SearchResults({ search, query, onClearSearch }: SearchResultsProps) {
  if (search.status === 'loading') return <LoadingState label="Searching Pokémon…" />

  if (search.status === 'error') {
    return (
      <div className="py-10">
        <ErrorMessage
          title="Couldn't search Pokémon"
          message={search.error ?? 'Something went wrong. Please try again.'}
          onRetry={search.retry}
        />
      </div>
    )
  }

  if (search.items.length === 0) {
    return <NoSearchResults query={query} onClear={onClearSearch} />
  }

  return (
    <div className="space-y-10">
      <PokemonGrid items={search.items} />
      <LoadMoreControls
        hasMore={search.hasMore}
        isLoading={search.isLoadingMore}
        error={search.loadMoreError}
        errorTitle="Couldn't load more results"
        onLoadMore={search.loadMore}
      />
    </div>
  )
}
