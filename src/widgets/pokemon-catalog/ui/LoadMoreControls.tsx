import { Loader2 } from 'lucide-react'

import { Button, ErrorMessage } from '@/shared/ui'

interface LoadMoreControlsProps {
  hasMore: boolean
  isLoading: boolean
  error: string | null
  errorTitle: string
  onLoadMore: () => void
}

/** The "Load more" button, or the error of the last attempt with a retry. */
export function LoadMoreControls({
  hasMore,
  isLoading,
  error,
  errorTitle,
  onLoadMore,
}: LoadMoreControlsProps) {
  if (error) {
    return <ErrorMessage title={errorTitle} message={error} onRetry={onLoadMore} />
  }

  if (!hasMore) return null

  return (
    <div className="flex justify-center">
      <Button
        size="lg"
        className="min-w-44 rounded-full shadow-card"
        onClick={onLoadMore}
        disabled={isLoading}
      >
        {isLoading ? (
          <>
            <Loader2 className="animate-spin" aria-hidden="true" />
            Loading…
          </>
        ) : (
          'Load more'
        )}
      </Button>
    </div>
  )
}
