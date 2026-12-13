import { describe, expect, it } from 'vitest'

import type { PokemonIndexEntry } from '@/entities/pokemon'

import { matchPokemon } from './matchPokemon'

function pokemon(id: number, name: string): PokemonIndexEntry {
  return { id, name }
}

const pikachu = pokemon(25, 'pikachu')
const mrMime = pokemon(122, 'mr-mime')
const porygon2 = pokemon(233, 'porygon2')

describe('matchPokemon', () => {
  it('matches every Pokémon when the query is empty or only spaces', () => {
    expect(matchPokemon(pikachu, '')).toBe(true)
    expect(matchPokemon(pikachu, '   ')).toBe(true)
  })

  it('matches part of the name, ignoring case and surrounding spaces', () => {
    expect(matchPokemon(pikachu, 'pika')).toBe(true)
    expect(matchPokemon(pikachu, '  CHU ')).toBe(true)
    expect(matchPokemon(pikachu, 'char')).toBe(false)
  })

  it('matches names with a hyphen whether the query uses a hyphen or a space', () => {
    expect(matchPokemon(mrMime, 'mr-mime')).toBe(true)
    expect(matchPokemon(mrMime, 'Mr Mime')).toBe(true)
  })

  it('matches the exact number with or without leading zeros and "#"', () => {
    for (const query of ['25', '025', '#25', '#025']) {
      expect(matchPokemon(pikachu, query)).toBe(true)
    }
  })

  it('does not match part of a number', () => {
    expect(matchPokemon(pikachu, '2')).toBe(false)
    expect(matchPokemon(pikachu, '5')).toBe(false)
    expect(matchPokemon(pikachu, '250')).toBe(false)
  })

  it('matches digits that are part of the name', () => {
    expect(matchPokemon(porygon2, '2')).toBe(true)
  })
})
