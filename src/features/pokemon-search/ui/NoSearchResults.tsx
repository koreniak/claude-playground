import { SearchX } from 'lucide-react'

import { Button, Card } from '@/shared/ui'

interface NoSearchResultsProps {
  query: string
  onClear: () => void
}

export function NoSearchResults({ query, onClear }: NoSearchResultsProps) {
  return (
    <Card
      role="status"
      className="mx-auto max-w-xl items-center gap-3 border-border/60 px-6 py-10 text-center shadow-card"
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <SearchX className="size-6" aria-hidden="true" />
      </span>
      <h2 className="text-lg font-semibold tracking-tight text-foreground">No Pokémon found</h2>
      <p className="text-sm text-muted-foreground">
        No Pokémon match “{query.trim()}”. Try another name or number.
      </p>
      <Button variant="outline" size="sm" className="mt-1 rounded-full" onClick={onClear}>
        Clear search
      </Button>
    </Card>
  )
}
