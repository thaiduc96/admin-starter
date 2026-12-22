import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react'
import { config } from '@/app/config'
import { accentTokens, isHexColor } from '@/lib/accent'

export const THEMES = ['light', 'dark', 'system'] as const
export type Theme = (typeof THEMES)[number]

interface ThemeContextValue {
  theme: Theme
  setTheme: (theme: Theme) => void
  /** #rrggbb, or null for the default of the app. */
  accent: string | null
  setAccent: (accent: string | null) => void
}

const THEME_KEY = 'theme'
/** The account holds the choice; this copy colours the page before the account has loaded. */
const ACCENT_KEY = 'accent'
const ThemeContext = createContext<ThemeContextValue | null>(null)

const storedTheme = (): Theme => THEMES.find((theme) => theme === localStorage.getItem(THEME_KEY)) ?? 'system'

function storedAccent(): string | null {
  const stored = localStorage.getItem(ACCENT_KEY)
  return stored && isHexColor(stored) ? stored : null
}

function paint(isDark: boolean, accent: string) {
  const root = document.documentElement
  root.classList.toggle('dark', isDark)
  // public/theme.js coloured the page before the styles arrived; they take over from here.
  root.style.removeProperty('background-color')
  Object.entries(accentTokens(accent, isDark ? 'dark' : 'light')).forEach(([token, value]) =>
    root.style.setProperty(token, value),
  )
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(storedTheme)
  const [accent, setAccent] = useState<string | null>(storedAccent)

  useEffect(() => localStorage.setItem(THEME_KEY, theme), [theme])
  useEffect(() => {
    if (accent) localStorage.setItem(ACCENT_KEY, accent)
    else localStorage.removeItem(ACCENT_KEY)
  }, [accent])

  useEffect(() => {
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () =>
      paint(theme === 'dark' || (theme === 'system' && systemDark.matches), accent ?? config.accentColor)
    apply()
    systemDark.addEventListener('change', apply)
    return () => systemDark.removeEventListener('change', apply)
  }, [theme, accent])

  const value = useMemo(() => ({ theme, setTheme, accent, setAccent }), [theme, accent])
  return <ThemeContext value={value}>{children}</ThemeContext>
}

export function useTheme() {
  const context = use(ThemeContext)
  if (!context) throw new Error('useTheme needs a ThemeProvider above it')
  return context
}
