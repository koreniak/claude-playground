export type Theme = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'pokedex-theme'

const DARK_QUERY = '(prefers-color-scheme: dark)'

function isTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark'
}

/** The theme the user picked, or null if they have not picked one (or storage is blocked). */
export function getSavedTheme(): Theme | null {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY)
    return isTheme(value) ? value : null
  } catch {
    return null
  }
}

function getSystemTheme(): Theme {
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light'
}

/**
 * The choice made during this visit. It is the source of truth while the page is open,
 * so switching still works when the browser blocks localStorage.
 */
let currentChoice: Theme | null = null

/**
 * The theme to show: the choice made during this visit, else the saved choice, else the OS
 * setting. Keep in step with the inline script in index.html, which applies it before React
 * renders.
 */
export function getTheme(): Theme {
  return currentChoice ?? getSavedTheme() ?? getSystemTheme()
}

/** Puts the `dark` class on <html>; the CSS tokens in app/styles/index.css follow it. */
export function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

/** Forgets the choice made during this visit. Test-only: exported through ./testing.ts. */
export function resetThemeChoice(): void {
  currentChoice = null
}

const listeners = new Set<() => void>()

function notify(): void {
  listeners.forEach((listener) => listener())
}

/** Saves the choice, applies it and tells every subscriber. */
export function setTheme(theme: Theme): void {
  currentChoice = theme
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Storage can be blocked (for example, in some private modes): still switch for this visit.
  }
  applyTheme(theme)
  notify()
}

/**
 * Calls `listener` when the theme changes: from this page, from another tab
 * (the `storage` event), or from the OS while the user has not picked a theme.
 */
export function subscribeToTheme(listener: () => void): () => void {
  listeners.add(listener)

  const onOutsideChange = () => {
    applyTheme(getTheme())
    listener()
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY && event.key !== null) return
    // Another tab saved or cleared the choice: follow it instead of this tab's own choice.
    currentChoice = isTheme(event.newValue) ? event.newValue : null
    onOutsideChange()
  }
  const media = window.matchMedia(DARK_QUERY)

  window.addEventListener('storage', onStorage)
  media.addEventListener('change', onOutsideChange)

  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
    media.removeEventListener('change', onOutsideChange)
  }
}
