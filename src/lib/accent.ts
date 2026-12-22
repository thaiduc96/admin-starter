/** Turns one colour picked by a user into the tokens the interface needs, in both colour modes. */

export const ACCENTS = {
  orange: '#f26524',
  indigo: '#4d44e3',
  blue: '#2563eb',
  teal: '#0f766e',
  green: '#15803d',
  red: '#dc2626',
  pink: '#be185d',
  slate: '#475569',
} as const

type Rgb = readonly [number, number, number]

/** WCAG AA for normal text. */
const MIN_CONTRAST = 4.5
/** WCAG AA for a shape, such as a button on its card. */
const MIN_SHAPE_CONTRAST = 3
const STEP = 0.04
const WHITE = '#ffffff'
const BLACK = '#000000'
const INK = '#0b1220'
const SIDEBAR = '#0b1220'
const CARD = { light: '#ffffff', dark: '#151929' } as const

export const isHexColor = (value: string) => /^#[0-9a-f]{6}$/i.test(value)

function toRgb(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

const toHex = (rgb: Rgb) =>
  `#${rgb.map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`

function mix(color: string, other: string, otherShare: number): string {
  const [a, b] = [toRgb(color), toRgb(other)]
  const blend = (index: 0 | 1 | 2) => a[index] * (1 - otherShare) + b[index] * otherShare
  return toHex([blend(0), blend(1), blend(2)])
}

function luminance(hex: string): number {
  const linear = (channel: number) => {
    const share = channel / 255
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
  }
  const [red, green, blue] = toRgb(hex)
  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue)
}

export function contrast(a: string, b: string): number {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (lighter + 0.05) / (darker + 0.05)
}

/** The colour itself when it can be read on the background, otherwise the nearest shade towards `target` that can. */
function readable(color: string, background: string, target: string, minimum = MIN_CONTRAST): string {
  let shade = color
  for (let share = STEP; contrast(shade, background) < minimum && share <= 1; share += STEP) {
    shade = mix(color, target, share)
  }
  return shade
}

const inkOn = (background: string) => (contrast(WHITE, background) >= MIN_CONTRAST ? WHITE : INK)

/** The picked colour, changed only if the shape or the text on it would be lost. */
function fillOn(card: string, color: string, away: string): string {
  const fill = readable(color, card, away, MIN_SHAPE_CONTRAST)
  return contrast(inkOn(fill), fill) >= MIN_CONTRAST ? fill : readable(fill, WHITE, away)
}

export function accentTokens(color: string, mode: 'light' | 'dark'): Record<string, string> {
  const card = CARD[mode]
  const away = mode === 'light' ? BLACK : WHITE
  const primary = fillOn(card, color, away)
  const text = readable(color, card, away)
  const soft = mix(card, primary, mode === 'light' ? 0.09 : 0.24)
  const onSidebar = readable(color, SIDEBAR, WHITE)
  return {
    '--primary': primary,
    '--primary-foreground': inkOn(primary),
    '--primary-text': text,
    '--ring': primary,
    '--chart-1': primary,
    '--accent': soft,
    '--accent-foreground': readable(text, soft, away),
    '--sidebar-primary': onSidebar,
    '--sidebar-primary-foreground': inkOn(onSidebar),
    '--sidebar-accent': mix(SIDEBAR, onSidebar, 0.2),
    '--sidebar-ring': onSidebar,
  }
}
