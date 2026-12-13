import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { SCROLL_TO_TOP_OFFSET, ScrollToTopButton } from './ScrollToTopButton'

function scrollTo(y: number) {
  act(() => {
    Object.defineProperty(window, 'scrollY', { value: y, configurable: true })
    window.dispatchEvent(new Event('scroll'))
  })
}

afterEach(() => {
  Object.defineProperty(window, 'scrollY', { value: 0, configurable: true })
  vi.unstubAllGlobals()
})

describe('ScrollToTopButton', () => {
  it('is hidden at the top and shows up after scrolling down', () => {
    render(<ScrollToTopButton />)
    expect(screen.queryByRole('button', { name: 'Back to top' })).not.toBeInTheDocument()

    scrollTo(SCROLL_TO_TOP_OFFSET + 1)
    expect(screen.getByRole('button', { name: 'Back to top' })).toBeInTheDocument()
  })

  it('scrolls the page back to the top', () => {
    const scroll = vi.fn()
    vi.stubGlobal('scrollTo', scroll)
    render(<ScrollToTopButton />)
    scrollTo(2000)

    fireEvent.click(screen.getByRole('button', { name: 'Back to top' }))

    expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }))
  })
})
