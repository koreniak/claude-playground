import { describe, expect, it } from 'vitest'

import { formatHeight, formatStatName, formatWeight } from './format'

describe('formatHeight and formatWeight', () => {
  it('adds the unit and keeps at most one decimal', () => {
    expect(formatHeight(0.7)).toBe('0.7 m')
    expect(formatHeight(2)).toBe('2 m')
    expect(formatWeight(6.9)).toBe('6.9 kg')
    expect(formatWeight(999.9)).toBe('999.9 kg')
    expect(formatWeight(1000)).toBe('1,000 kg')
  })
})

describe('formatStatName', () => {
  it('uses short names for the six base stats', () => {
    expect(formatStatName('hp')).toBe('HP')
    expect(formatStatName('special-attack')).toBe('Sp. Atk')
    expect(formatStatName('special-defense')).toBe('Sp. Def')
    expect(formatStatName('speed')).toBe('Speed')
  })

  it('title-cases names it does not know', () => {
    expect(formatStatName('accuracy-bonus')).toBe('Accuracy Bonus')
  })
})
