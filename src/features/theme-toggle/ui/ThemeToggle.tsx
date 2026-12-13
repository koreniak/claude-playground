import { AnimatePresence, motion } from 'motion/react'
import { Moon, Sun } from 'lucide-react'

import { useTheme } from '@/shared/lib/theme'
import { Button } from '@/shared/ui'

/** Round icon button in the header that switches between the light and dark theme. */
export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'
  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme'
  const Icon = isDark ? Sun : Moon

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className="overflow-hidden rounded-full text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-ring/50"
    >
      {/* MotionConfig reducedMotion="user" (app/App.tsx) drops the turn and scale, keeping the fade. */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={theme}
          className="flex"
          initial={{ opacity: 0, rotate: -90, scale: 0.6 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 90, scale: 0.6 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          <Icon className="size-[1.125rem]" aria-hidden="true" />
        </motion.span>
      </AnimatePresence>
    </Button>
  )
}
