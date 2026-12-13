import { AlertTriangle, RotateCw } from 'lucide-react'

import { Alert, AlertDescription, AlertTitle } from './alert'
import { Button } from './button'

interface ErrorMessageProps {
  title: string
  message: string
  onRetry: () => void
}

export function ErrorMessage({ title, message, onRetry }: ErrorMessageProps) {
  return (
    <Alert
      variant="destructive"
      className="mx-auto max-w-xl border-destructive/25 bg-destructive/5 px-5 py-4 shadow-card"
    >
      <AlertTriangle aria-hidden="true" />
      <AlertTitle className="text-base font-semibold">{title}</AlertTitle>
      <AlertDescription className="gap-3 text-foreground/80">
        <p>{message}</p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCw aria-hidden="true" />
          Try again
        </Button>
      </AlertDescription>
    </Alert>
  )
}
