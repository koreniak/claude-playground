import { useCallback, useSyncExternalStore } from 'react'

import { getTheme, setTheme, subscribeToTheme, type Theme } from './theme'

const getServerTheme = (): Theme => 'light'

/** The current theme and a function that switches between light and dark. */
export function useTheme(): { theme: Theme; toggleTheme: () => void } {
  const theme = useSyncExternalStore(subscribeToTheme, getTheme, getServerTheme)

  const toggleTheme = useCallback(() => {
    setTheme(getTheme() === 'dark' ? 'light' : 'dark')
  }, [])

  return { theme, toggleTheme }
}
