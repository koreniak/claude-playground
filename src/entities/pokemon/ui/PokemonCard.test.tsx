import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { PokemonCard } from './PokemonCard'

const pokemon = {
  id: 10086,
  name: 'zygarde-50-power-construct',
  imageUrl: null,
  primaryType: 'dragon',
}

/** jsdom has no layout, so the widths of a name that fits or not are set by hand. */
function setWidths(element: HTMLElement, scrollWidth: number, clientWidth: number) {
  Object.defineProperty(element, 'scrollWidth', { value: scrollWidth, configurable: true })
  Object.defineProperty(element, 'clientWidth', { value: clientWidth, configurable: true })
}

describe('PokemonCard', () => {
  it('shows the full name on hover when it is cut', () => {
    render(<PokemonCard pokemon={pokemon} onSelect={vi.fn()} />)
    const button = screen.getByRole('button', { name: 'Zygarde 50 Power Construct' })

    setWidths(button, 240, 120)
    fireEvent.mouseEnter(button)

    expect(button).toHaveAttribute('title', 'Zygarde 50 Power Construct')
  })

  it('adds no hover text when the name fits', () => {
    render(<PokemonCard pokemon={pokemon} onSelect={vi.fn()} />)
    const button = screen.getByRole('button', { name: 'Zygarde 50 Power Construct' })

    setWidths(button, 240, 120)
    fireEvent.mouseEnter(button)
    setWidths(button, 100, 120)
    fireEvent.mouseEnter(button)

    expect(button).not.toHaveAttribute('title')
  })

  it('shows the full name on hover without a button too', () => {
    render(<PokemonCard pokemon={pokemon} />)
    const heading = screen.getByRole('heading', { name: 'Zygarde 50 Power Construct' })

    setWidths(heading, 240, 120)
    fireEvent.mouseEnter(heading)

    expect(heading).toHaveAttribute('title', 'Zygarde 50 Power Construct')
  })
})
