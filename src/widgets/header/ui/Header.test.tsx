import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'

import { Header } from './Header'

function renderHeaderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/', element: <Header /> },
      { path: '/pokemon', element: <Header /> },
    ],
    { initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)
}

describe('Header', () => {
  it('links to the home page and the catalog', () => {
    renderHeaderAt('/')

    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(nav).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Pokémon' })).toHaveAttribute('href', '/pokemon')
    expect(screen.getByRole('link', { name: 'Pokédex' })).toHaveAttribute('href', '/')
  })

  it('marks the current page as active', () => {
    renderHeaderAt('/pokemon')

    expect(screen.getByRole('link', { name: 'Pokémon' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current')
  })

  it('has a theme switch', () => {
    renderHeaderAt('/')

    expect(screen.getByRole('button', { name: /Switch to (dark|light) theme/ })).toBeInTheDocument()
  })

  it('is not in the scrolled state at the top of the page', () => {
    renderHeaderAt('/')

    expect(screen.getByRole('banner')).toHaveAttribute('data-scrolled', 'false')
  })
})

describe('Header layout', () => {
  it('keeps a fixed 64 px slot in the page flow, so shrinking never changes the page height', () => {
    renderHeaderAt('/')

    const slot = screen.getByTestId('header-slot')
    const header = screen.getByRole('banner')

    expect(slot).toContainElement(header)
    expect(slot).toHaveClass('sticky')
    expect(slot).toHaveStyle({ height: '64px' })
    // The header itself must not be the sticky element that takes space in the flow.
    expect(header).not.toHaveClass('sticky')
  })
})
