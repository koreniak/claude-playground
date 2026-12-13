import type { CSSProperties, MouseEvent } from 'react'
import { ImageOff } from 'lucide-react'

import { Badge, Card, CardContent } from '@/shared/ui'
import { formatPokemonName, formatPokemonNumber } from '../lib/format'
import { typeColor } from '../lib/typeColor'
import type { Pokemon } from '../model/types'

interface PokemonCardProps {
  pokemon: Pokemon
  /** Makes the whole card a button that calls this. */
  onSelect?: () => void
}

/** Shows the full name on hover, only when it does not fit and ends with "…". */
function showFullNameIfCut(event: MouseEvent<HTMLElement>, name: string) {
  const element = event.currentTarget
  const isCut = element.scrollWidth > element.clientWidth
  if (isCut) element.title = name
  else element.removeAttribute('title')
}

export function PokemonCard({ pokemon, onSelect }: PokemonCardProps) {
  const name = formatPokemonName(pokemon.name)
  const style = { '--type': typeColor(pokemon.primaryType) } as CSSProperties

  return (
    <Card
      style={style}
      data-testid="pokemon-card"
      className="group relative h-full gap-0 overflow-hidden border-border/60 py-0 shadow-card transition-[translate,box-shadow,border-color] duration-300 ease-out hover:-translate-y-1 hover:border-(--type)/40 hover:shadow-card-hover has-focus-visible:border-ring has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <div className="relative flex aspect-square items-center justify-center bg-[radial-gradient(circle_at_50%_40%,color-mix(in_oklab,var(--type)_22%,var(--card)),color-mix(in_oklab,var(--type)_8%,var(--card))_70%)]">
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
        <h2
          className="min-w-0 truncate text-base font-semibold tracking-tight text-foreground"
          onMouseEnter={onSelect ? undefined : (event) => showFullNameIfCut(event, name)}
        >
          {onSelect ? (
            // The ::after layer stretches over the card, so a click anywhere opens it,
            // while the button keeps a valid structure and the name as its label.
            <button
              type="button"
              onClick={onSelect}
              onMouseEnter={(event) => showFullNameIfCut(event, name)}
              className="block max-w-full truncate text-left outline-none after:absolute after:inset-0 after:content-['']"
            >
              {name}
            </button>
          ) : (
            name
          )}
        </h2>
        <Badge
          className="shrink-0 bg-(--type) text-[0.6875rem] font-semibold tracking-wide text-white uppercase shadow-sm"
        >
          {pokemon.primaryType}
        </Badge>
      </CardContent>
    </Card>
  )
}
