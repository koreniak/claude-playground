import type { CSSProperties, ReactNode } from 'react'
import { ImageOff } from 'lucide-react'

import { Badge, Skeleton } from '@/shared/ui'

import {
  formatHeight,
  formatPokemonName,
  formatPokemonNumber,
  formatStatName,
  formatWeight,
} from '../lib/format'
import { typeColor } from '../lib/typeColor'
import type { PokemonProfile } from '../model/types'

/** The highest base stat any Pokémon has; the stat bars are drawn against it. */
const MAX_BASE_STAT = 255

const NAME_CLASS = 'text-2xl font-semibold tracking-tight text-foreground'

/**
 * The artwork keeps one size whatever the content: a short strip on narrow screens, a square
 * in the left column from md up.
 */
const ARTWORK_BOX = 'h-40 shrink-0 md:h-auto md:aspect-square md:self-start'

/** Artwork left, details right; only the details below the name scroll. */
const LAYOUT =
  'flex h-full min-h-0 flex-col gap-5 md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:grid-rows-[minmax(0,1fr)] md:gap-6'

/** The right column: a fixed header, then the details that scroll. */
const DETAILS = 'flex min-h-0 flex-1 flex-col gap-4'

/**
 * Leaves room for the dialog's close button at the top right. The scrolling part starts
 * below the header, so its scrollbar never runs under that button.
 */
const HEADER = 'shrink-0 space-y-2 pr-10'

/** The stable gutter keeps the text in place whether or not the details overflow. */
const SCROLL_AREA = 'scrollbar-subtle min-h-0 flex-1 space-y-5 overflow-y-auto pr-2 [scrollbar-gutter:stable]'

interface PokemonProfileViewProps {
  profile: PokemonProfile
  /** Renders the name, e.g. as a dialog title. Defaults to an `<h2>`. */
  renderName?: (name: string, className: string) => ReactNode
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2.5">
      <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        {title}
      </h3>
      {children}
    </section>
  )
}

function Artwork({ imageUrl, id, name }: { imageUrl: string | null; id: number; name: string }) {
  return (
    <div className={`${ARTWORK_BOX} relative flex items-center justify-center rounded-xl bg-[radial-gradient(circle_at_50%_40%,color-mix(in_oklab,var(--type)_26%,var(--card)),color-mix(in_oklab,var(--type)_8%,var(--card))_70%)]`}>
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={name}
          decoding="async"
          width={475}
          height={475}
          className="size-4/5 object-contain drop-shadow-[0_10px_16px_rgb(0_0_0/0.16)]"
        />
      ) : (
        <div className="flex flex-col items-center gap-2 text-muted-foreground">
          <ImageOff className="size-10" aria-hidden="true" />
          <span className="text-sm">No image</span>
        </div>
      )}
      <span className="absolute top-3 left-3 rounded-full bg-card/75 px-2.5 py-0.5 font-mono text-sm font-medium text-muted-foreground tabular-nums backdrop-blur-sm">
        {formatPokemonNumber(id)}
      </span>
    </div>
  )
}

/** The details of one Pokémon; every section is shown only when it has data. */
export function PokemonProfileView({ profile, renderName }: PokemonProfileViewProps) {
  const name = formatPokemonName(profile.name)
  const style = { '--type': typeColor(profile.types[0] ?? 'unknown') } as CSSProperties
  const total = profile.stats.reduce((sum, stat) => sum + stat.value, 0)
  const measures = [
    profile.heightM !== undefined && { label: 'Height', value: formatHeight(profile.heightM) },
    profile.weightKg !== undefined && { label: 'Weight', value: formatWeight(profile.weightKg) },
  ].filter((measure): measure is { label: string; value: string } => Boolean(measure))

  return (
    <div style={style} className={LAYOUT}>
      <Artwork imageUrl={profile.imageUrl} id={profile.id} name={name} />

      <div className={DETAILS}>
        <div className={HEADER}>
          {renderName ? renderName(name, NAME_CLASS) : <h2 className={NAME_CLASS}>{name}</h2>}
          {profile.genus && <p className="text-sm text-muted-foreground">{profile.genus}</p>}
          <ul className="flex flex-wrap gap-1.5" aria-label="Types">
            {profile.types.map((type) => (
              <li key={type}>
                <Badge
                  style={{ '--type': typeColor(type) } as CSSProperties}
                  className="bg-(--type) text-[0.6875rem] font-semibold tracking-wide text-white uppercase shadow-sm"
                >
                  {type}
                </Badge>
              </li>
            ))}
          </ul>
        </div>

        <div className={SCROLL_AREA} data-testid="pokemon-details-scroll">
          {profile.description && (
            <p className="text-sm leading-relaxed text-foreground/85">{profile.description}</p>
          )}

          {measures.length > 0 && (
            <dl className="grid grid-cols-2 gap-3">
              {measures.map((measure) => (
                <div key={measure.label} className="rounded-lg border border-border/60 bg-muted/50 px-3 py-2">
                  <dt className="text-xs text-muted-foreground">{measure.label}</dt>
                  <dd className="font-semibold tabular-nums">{measure.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {profile.stats.length > 0 && (
            <Section title="Base stats">
              <dl className="space-y-1.5">
                {profile.stats.map((stat) => (
                  <div key={stat.name} className="grid grid-cols-[4.5rem_2.25rem_1fr] items-center gap-2 text-sm">
                    <dt className="text-muted-foreground">{formatStatName(stat.name)}</dt>
                    <dd className="col-span-2 grid grid-cols-subgrid items-center">
                      <span className="text-right font-semibold tabular-nums">{stat.value}</span>
                      <span className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                        <span
                          className="block h-full rounded-full bg-(--type)"
                          style={{ width: `${Math.min(100, (stat.value / MAX_BASE_STAT) * 100)}%` }}
                        />
                      </span>
                    </dd>
                  </div>
                ))}
                <div className="grid grid-cols-[4.5rem_2.25rem_1fr] items-center gap-2 border-t border-border/60 pt-1.5 text-sm">
                  <dt className="font-medium">Total</dt>
                  <dd className="text-right font-semibold tabular-nums">{total}</dd>
                </div>
              </dl>
            </Section>
          )}

          {profile.abilities.length > 0 && (
            <Section title="Abilities">
              <ul className="flex flex-wrap gap-1.5">
                {profile.abilities.map((ability) => (
                  <li key={ability.name}>
                    <Badge variant="outline" className="px-2.5 py-1 text-xs">
                      {formatPokemonName(ability.name)}
                      {ability.isHidden && (
                        <span className="text-muted-foreground">· Hidden</span>
                      )}
                    </Badge>
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>
      </div>
    </div>
  )
}

export function PokemonProfileSkeleton() {
  return (
    <div className={LAYOUT} aria-hidden="true">
      <Skeleton className={`${ARTWORK_BOX} rounded-xl`} />
      <div className={`${DETAILS} overflow-hidden`}>
        <div className={HEADER}>
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-5 w-24 rounded-full" />
        </div>
        <Skeleton className="h-14 w-full" />
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
        <div className="space-y-2">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-4 w-full" />
          ))}
        </div>
      </div>
    </div>
  )
}
