import { ArrowUpDown } from 'lucide-react'

import { isPokemonSort, SORT_OPTIONS, type PokemonSort } from '@/entities/pokemon'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui'

interface PokemonSortSelectProps {
  value: PokemonSort
  onChange: (value: PokemonSort) => void
}

export function PokemonSortSelect({ value, onChange }: PokemonSortSelectProps) {
  return (
    <Select
      value={value}
      onValueChange={(next) => {
        if (isPokemonSort(next)) onChange(next)
      }}
    >
      <SelectTrigger
        aria-label="Sort Pokémon"
        className="w-full data-[size=default]:h-12 rounded-full border-border/60 bg-card px-4 shadow-card transition-[color,box-shadow,border-color] focus-visible:border-primary/50 sm:w-52 dark:bg-card"
      >
        <span className="flex items-center gap-2">
          <ArrowUpDown className="size-4 text-muted-foreground" aria-hidden="true" />
          <SelectValue />
        </span>
      </SelectTrigger>
      <SelectContent position="popper" align="end" className="rounded-xl">
        {SORT_OPTIONS.map((option) => (
          <SelectItem key={option.value} value={option.value} className="rounded-lg">
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
