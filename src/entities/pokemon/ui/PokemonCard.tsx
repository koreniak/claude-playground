import type { CSSProperties } from 'react'
import { ImageOff } from 'lucide-react'

import { Badge, Card, CardContent } from '@/shared/ui'
import { formatPokemonName, formatPokemonNumber } from '../lib/format'
import type { Pokemon } from '../model/types'

const KNOWN_TYPES = new Set([
  'normal', 'fire', 'water', 'electric', 'grass', 'ice',
  'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug',
  'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
])

function typeColor(type: string): string {
  return KNOWN_TYPES.has(type) ? `var(--color-type-${type})` : 'var(--color-type-unknown)'
}

export function PokemonCard({ pokemon }: { pokemon: Pokemon }) {
  const name = formatPokemonName(pokemon.name)
  const style = { '--type': typeColor(pokemon.primaryType) } as CSSProperties

  return (
    <Card
      style={style}
      data-testid="pokemon-card"
      className="group h-full gap-0 overflow-hidden border-border/60 py-0 shadow-card transition-[translate,box-shadow,border-color] duration-300 ease-out hover:-translate-y-1 hover:border-(--type)/40 hover:shadow-card-hover motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <div className="relative flex aspect-square items-center justify-center bg-[radial-gradient(circle_at_50%_40%,color-mix(in_oklch,var(--type)_22%,var(--card)),color-mix(in_oklch,var(--type)_8%,var(--card))_70%)]">
        {pokemon.imageUrl ? (
          <img
            src={pokemon.imageUrl}
            alt={name}
            loading="lazy"
            decoding="async"
            width={475}
            height={475}
            className="size-4/5 object-contain drop-shadow-[0_8px_12px_rgb(0_0_0/0.12)] transition-transform duration-300 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <ImageOff className="size-8" aria-hidden="true" />
            <span className="text-xs">No image</span>
          </div>
        )}
        <span className="absolute top-3 left-3 rounded-full bg-card/75 px-2 py-0.5 font-mono text-xs font-medium text-muted-foreground tabular-nums backdrop-blur-sm">
          {formatPokemonNumber(pokemon.id)}
        </span>
      </div>

      <CardContent className="flex items-center justify-between gap-3 px-4 py-3.5">
        <h2 className="truncate text-base font-semibold tracking-tight text-foreground">
          {name}
        </h2>
        <Badge
          className="bg-(--type) text-[0.6875rem] font-semibold tracking-wide text-white uppercase shadow-sm"
        >
          {pokemon.primaryType}
        </Badge>
      </CardContent>
    </Card>
  )
}
