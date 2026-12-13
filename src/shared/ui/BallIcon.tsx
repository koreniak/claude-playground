import type { SVGProps } from 'react'

/** The site's ball logo (same drawing as public/favicon.svg). */
export function BallIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" {...props}>
      <circle cx="16" cy="16" r="14" fill="#fff" stroke="currentColor" strokeWidth="2.5" />
      <path d="M2 16a14 14 0 0 1 28 0Z" fill="var(--primary)" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="16" cy="16" r="4" fill="#fff" stroke="currentColor" strokeWidth="2.5" />
    </svg>
  )
}
