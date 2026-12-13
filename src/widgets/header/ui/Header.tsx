import { useState } from 'react'
import { NavLink, Link } from 'react-router'
import { motion, useMotionValueEvent, useScroll } from 'motion/react'

import { ThemeToggle } from '@/features/theme-toggle'
import { cn } from '@/shared/lib/utils'
import { BallIcon } from '@/shared/ui'

const SCROLL_THRESHOLD = 16
const HEADER_HEIGHT = 64
const HEADER_HEIGHT_SCROLLED = 52
const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/pokemon', label: 'Pokémon' },
] as const

/**
 * Sticky header: 64 px at the top of the page, 52 px with a glass background after scrolling.
 *
 * The outer slot always takes 64 px in the layout; only the header inside it shrinks.
 * So the page height and content position never depend on the scroll position. If they
 * did, shrinking near the bottom of a short page would move the scroll back above the
 * threshold, and the header would grow and shrink in a loop.
 */
export function Header() {
  const { scrollY } = useScroll()
  const [scrolled, setScrolled] = useState(
    () => typeof window !== 'undefined' && window.scrollY > SCROLL_THRESHOLD,
  )

  useMotionValueEvent(scrollY, 'change', (y) => {
    setScrolled(y > SCROLL_THRESHOLD)
  })

  return (
    <div
      data-testid="header-slot"
      className="pointer-events-none sticky top-0 z-50"
      style={{ height: HEADER_HEIGHT }}
    >
      <motion.header
        data-scrolled={scrolled}
        initial={false}
        animate={{ height: scrolled ? HEADER_HEIGHT_SCROLLED : HEADER_HEIGHT }}
        transition={{ type: 'spring', stiffness: 320, damping: 32 }}
        className={cn(
          'pointer-events-auto flex items-center border-b transition-[background-color,border-color,box-shadow,backdrop-filter] duration-300',
          scrolled
            ? 'border-border/70 bg-background/75 shadow-[0_6px_24px_-12px_oklch(0.3_0.02_265/0.25)] backdrop-blur-md'
            : 'border-transparent bg-transparent',
        )}
      >
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link to="/" className="group flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
            {/* The logo keeps its dark outline in both themes, like public/favicon.svg. */}
            <motion.span
              className="text-[oklch(0.21_0.015_265)]"
              animate={{ scale: scrolled ? 0.85 : 1 }}
              whileHover={{ rotate: 180 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            >
              <BallIcon className="size-7" />
            </motion.span>
            <span className="text-lg font-bold tracking-tight text-foreground">Pokédex</span>
          </Link>

          <div className="flex items-center gap-2">
            <nav aria-label="Main">
              <ul className="flex items-center gap-1">
                {NAV_ITEMS.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end
                      className={({ isActive }) =>
                        cn(
                          'relative isolate block rounded-full px-3.5 py-1.5 text-sm font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50',
                          isActive ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <motion.span
                              layoutId="nav-active-pill"
                              className="absolute inset-0 -z-10 rounded-full bg-primary shadow-card"
                              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                            />
                          )}
                          {item.label}
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
            <ThemeToggle />
          </div>
        </div>
      </motion.header>
    </div>
  )
}
