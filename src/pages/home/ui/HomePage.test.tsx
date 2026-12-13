import { fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'

import { HomePage } from './HomePage'

function renderHome() {
  const router = createMemoryRouter(
    [
      { path: '/', element: <HomePage /> },
      { path: '/pokemon', element: <p>Catalog page</p> },
    ],
    { initialEntries: ['/'] },
  )
  render(<RouterProvider router={router} />)
  return router
}

describe('HomePage', () => {
  it('describes the site in English', () => {
    renderHome()

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Explore the world of Pokémon',
    )
    expect(screen.getByText(/catalog of Pokémon/i)).toBeInTheDocument()
  })

  it('leads to the catalog with the "Go to Pokémon" button', async () => {
    const router = renderHome()

    const cta = screen.getByRole('link', { name: 'Go to Pokémon' })
    expect(cta).toHaveAttribute('href', '/pokemon')

    fireEvent.click(cta)

    expect(await screen.findByText('Catalog page')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/pokemon')
  })
})
