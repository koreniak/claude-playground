import { PAGE_SIZE, PokemonGrid, PokemonGridSkeleton, type Pokemon } from '@/entities/pokemon'
import { PokemonDetailsDialog, useSelectedPokemon } from '@/features/pokemon-details'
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
  const { open } = useSelectedPokemon()
  const onSelect = (pokemon: Pokemon) => open(pokemon.id)
  // The cards on screen: the catalog, or the search results.
  const grid = search.status === 'idle' ? catalog : search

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
        <CatalogContent catalog={catalog} onSelect={onSelect} />
      ) : (
        <SearchResults
          search={search}
          query={query}
          onClearSearch={() => setQuery('')}
          onSelect={onSelect}
        />
      )}
      {/* Previous and Next move through the cards on screen, and load more at the end. */}
      <PokemonDetailsDialog
        items={grid.items}
        hasMore={grid.hasMore}
        isLoadingMore={grid.isLoadingMore}
        loadMoreError={grid.loadMoreError}
        onLoadMore={grid.loadMore}
      />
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

interface CatalogContentProps {
  catalog: CatalogState
  onSelect: (pokemon: Pokemon) => void
}

function CatalogContent({ catalog, onSelect }: CatalogContentProps) {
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
      <PokemonGrid items={catalog.items} onSelect={onSelect} />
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
  onSelect: (pokemon: Pokemon) => void
}

function SearchResults({ search, query, onClearSearch, onSelect }: SearchResultsProps) {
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
      <PokemonGrid items={search.items} onSelect={onSelect} />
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
