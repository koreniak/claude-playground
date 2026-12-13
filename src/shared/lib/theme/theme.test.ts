import { afterEach, describe, expect, it, vi } from 'vitest'

import { getTheme, setTheme, subscribeToTheme, THEME_STORAGE_KEY } from './theme'
import { resetThemeChoice } from './testing'

const originalMatchMedia = window.matchMedia

function mockSystemTheme(dark: boolean) {
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
    ...originalMatchMedia(query),
    matches: dark,
  }))
}

/** Makes every localStorage call throw, as in browsers that block site storage. */
function blockStorage() {
  const blocked = () => {
    throw new DOMException('The operation is insecure.', 'SecurityError')
  }
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked)
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked)
}

afterEach(() => {
  vi.restoreAllMocks()
  window.localStorage.clear()
  resetThemeChoice()
  document.documentElement.classList.remove('dark')
})

describe('getTheme', () => {
  it('follows the OS setting when nothing is saved', () => {
    mockSystemTheme(true)
    expect(getTheme()).toBe('dark')

    mockSystemTheme(false)
    expect(getTheme()).toBe('light')
  })

  it('prefers the saved choice over the OS setting', () => {
    mockSystemTheme(true)
    window.localStorage.setItem(THEME_STORAGE_KEY, 'light')

    expect(getTheme()).toBe('light')
  })

  it('ignores a saved value that is not a theme', () => {
    mockSystemTheme(true)
    window.localStorage.setItem(THEME_STORAGE_KEY, 'purple')

    expect(getTheme()).toBe('dark')
  })
})

describe('setTheme', () => {
  it('saves the choice and toggles the dark class on <html>', () => {
    setTheme('dark')
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(document.documentElement).toHaveClass('dark')

    setTheme('light')
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
    expect(document.documentElement).not.toHaveClass('dark')
  })

  it('notifies subscribers until they unsubscribe', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeToTheme(listener)

    setTheme('dark')
    expect(listener).toHaveBeenCalledTimes(1)

    unsubscribe()
    setTheme('light')
    expect(listener).toHaveBeenCalledTimes(1)
  })
})

describe('blocked storage', () => {
  it('still switches both ways for this visit', () => {
    blockStorage()
    mockSystemTheme(false)

    setTheme('dark')
    expect(getTheme()).toBe('dark')
    expect(document.documentElement).toHaveClass('dark')

    setTheme('light')
    expect(getTheme()).toBe('light')
    expect(document.documentElement).not.toHaveClass('dark')
  })

  it('keeps the choice when the OS theme changes', () => {
    blockStorage()
    let systemDark = true
    let onSystemChange: (() => void) | undefined
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          media: query,
          matches: systemDark,
          addEventListener: (_type: string, listener: () => void) => {
            onSystemChange = listener
          },
          removeEventListener: () => {},
        }) as unknown as MediaQueryList,
    )
    const unsubscribe = subscribeToTheme(() => {})

    setTheme('dark')
    // The OS switches to light after the user picked dark.
    systemDark = false
    onSystemChange?.()

    expect(getTheme()).toBe('dark')
    expect(document.documentElement).toHaveClass('dark')
    unsubscribe()
  })
})

describe('subscribeToTheme', () => {
  it('applies a theme saved by another tab', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeToTheme(listener)

    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    window.dispatchEvent(new StorageEvent('storage', { key: THEME_STORAGE_KEY, newValue: 'dark' }))

    expect(listener).toHaveBeenCalled()
    expect(document.documentElement).toHaveClass('dark')
    unsubscribe()
  })

  it('ignores storage changes to other keys', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeToTheme(listener)

    window.dispatchEvent(new StorageEvent('storage', { key: 'something-else' }))

    expect(listener).not.toHaveBeenCalled()
    unsubscribe()
  })
})
