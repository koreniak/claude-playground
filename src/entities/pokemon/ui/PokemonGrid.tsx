import type { ReactNode } from 'react'
import { motion } from 'motion/react'

import { Card, Skeleton } from '@/shared/ui'

import { PAGE_SIZE } from '../api/pokemonApi'
import type { Pokemon } from '../model/types'
import { PokemonCard } from './PokemonCard'

const GRID =
  'grid grid-cols-1 gap-5 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6'

function GridList({ children, label }: { children: ReactNode; label: string }) {
  return (
    <ul className={GRID} aria-label={label}>
      {children}
    </ul>
  )
}

interface PokemonGridProps {
  items: Pokemon[]
  /** Makes each card a button that calls this with its Pokémon. */
  onSelect?: (pokemon: Pokemon) => void
}

export function PokemonGrid({ items, onSelect }: PokemonGridProps) {
  return (
    <GridList label="Pokémon">
      {items.map((pokemon, index) => (
        // Keys are stable, so only newly added cards run the entrance animation.
        <motion.li
          key={pokemon.id}
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.4, ease: 'easeOut', delay: (index % PAGE_SIZE) * 0.025 }}
        >
          <PokemonCard
            pokemon={pokemon}
            onSelect={onSelect ? () => onSelect(pokemon) : undefined}
          />
        </motion.li>
      ))}
    </GridList>
  )
}

export function PokemonGridSkeleton({ count }: { count: number }) {
  return (
    <div aria-hidden="true">
      <GridList label="Loading placeholders">
        {Array.from({ length: count }, (_, index) => (
          <li key={index}>
            <Card className="gap-0 overflow-hidden border-border/60 py-0 shadow-card">
              <Skeleton className="aspect-square rounded-none" />
              <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-5 w-14 rounded-full" />
              </div>
            </Card>
          </li>
        ))}
      </GridList>
    </div>
  )
}
