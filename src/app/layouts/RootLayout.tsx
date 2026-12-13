import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useLocation, useOutlet } from 'react-router'

import { Header } from '@/widgets/header'

/** Header plus the current page, with a short fade between pages. */
export function RootLayout() {
  const location = useLocation()
  // Keep the outlet element of the leaving page so it can animate out.
  const outlet = useOutlet()

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [location.pathname])

  return (
    <div className="min-h-svh">
      <Header />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
          {outlet}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
