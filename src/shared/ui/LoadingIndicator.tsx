import { Loader2 } from 'lucide-react'

export function LoadingIndicator({ label = 'Loading Pokémon…' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-3 py-6 text-sm font-medium text-muted-foreground"
    >
      <Loader2 className="size-5 animate-spin text-primary" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}
