import { describe, expect, it } from 'vitest'
import { ACCENTS, accentTokens, contrast } from './accent'

const AA = 4.5
const AA_SHAPE = 3
const HARD_COLOURS = ['#ffffff', '#000000', '#ffff00', '#7fffd4', '#0000ff', '#808080', '#7a7a7a', '#e0452b']
const CARDS = { light: '#ffffff', dark: '#151929' } as const

describe.each(['light', 'dark'] as const)('accentTokens in %s mode', (mode) => {
  it.each([...Object.values(ACCENTS), ...HARD_COLOURS])('keeps every text readable for %s', (color) => {
    const tokens = accentTokens(color, mode)
    const pairs = [
      [tokens['--primary-text'], CARDS[mode]],
      [tokens['--primary-foreground'], tokens['--primary']],
      [tokens['--accent-foreground'], tokens['--accent']],
      [tokens['--sidebar-primary-foreground'], tokens['--sidebar-primary']],
      ['#f0f2f8', tokens['--sidebar-accent']],
    ]
    for (const [text, background] of pairs) expect(contrast(text!, background!)).toBeGreaterThanOrEqual(AA)
    expect(contrast(tokens['--primary']!, CARDS[mode])).toBeGreaterThanOrEqual(AA_SHAPE)
  })
})

it.each(['light', 'dark'] as const)('fills buttons with the exact default orange in %s mode', (mode) => {
  expect(accentTokens(ACCENTS.orange, mode)['--primary']).toBe('#f26524')
})
