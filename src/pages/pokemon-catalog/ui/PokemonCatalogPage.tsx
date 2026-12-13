import { motion } from 'motion/react'

import { ScrollToTopButton } from '@/shared/ui'
import { PokemonCatalog } from '@/widgets/pokemon-catalog'

export function PokemonCatalogPage() {
  return (
    <main className="mx-auto max-w-7xl px-5 pt-8 pb-16 sm:px-8">
      <motion.div
        className="mb-8"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
      >
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Pokémon</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Browse by number, name and primary type. Data from PokéAPI.
        </p>
      </motion.div>
      <PokemonCatalog />
      <ScrollToTopButton />
    </main>
  )
}
