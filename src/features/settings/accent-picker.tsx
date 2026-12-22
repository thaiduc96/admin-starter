import { cn } from 'cn'
import { CheckIcon, PipetteIcon } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useMe } from '@/app/auth'
import { config } from '@/app/config'
import { useTheme } from '@/app/theme'
import { ACCENTS, contrast } from '@/lib/accent'
import { useUpdateMe } from './api'

const SAVE_PAUSE_MS = 500

/** Repaints at once, and saves when the user stops: the colour dialog reports every colour it passes. */
function useAccentChoice() {
  const { accent, setAccent } = useTheme()
  const { mutate } = useUpdateMe()
  const saved = useMe().accent_color
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const choose = (color: string | null, pause = 0) => {
    setAccent(color)
    clearTimeout(timer.current)
    timer.current = setTimeout(
      () => mutate({ accent_color: color }, { onError: () => setAccent(saved) }),
      pause,
    )
  }
  return { accent: accent ?? config.accentColor, isDefault: accent === null, choose }
}

function Swatch({
  color,
  label,
  isChosen,
  onChoose,
}: {
  color: string
  label: string
  isChosen: boolean
  onChoose: () => void
}) {
  return (
    <label
      title={label}
      style={{ backgroundColor: color }}
      className={cn(
        'relative flex size-9 items-center justify-center rounded-full ring-offset-2 ring-offset-card has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
        isChosen && 'ring-2 ring-foreground',
      )}
    >
      <input
        type="radio"
        name="accent"
        aria-label={label}
        checked={isChosen}
        onChange={onChoose}
        className="absolute inset-0 size-full cursor-pointer appearance-none rounded-full outline-none"
      />
      {isChosen && (
        <CheckIcon
          className={cn('size-4', contrast(color, '#ffffff') > 3 ? 'text-white' : 'text-black')}
          aria-hidden
        />
      )}
    </label>
  )
}

export function AccentPicker() {
  const { t } = useTranslation()
  const { accent, isDefault, choose } = useAccentChoice()
  const isCustom = !Object.values<string>(ACCENTS).includes(accent)

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <div role="radiogroup" aria-label={t('settings.accent')} className="flex flex-wrap gap-3">
          {Object.entries(ACCENTS).map(([name, color]) => (
            <Swatch
              key={name}
              color={color}
              label={t(`settings.accents.${name as keyof typeof ACCENTS}`)}
              isChosen={accent === color}
              onChoose={() => choose(color)}
            />
          ))}
        </div>
        <label
          className={cn(
            'relative flex h-9 items-center gap-2 rounded-full border px-3 hover:bg-muted has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
            isCustom && 'ring-2 ring-foreground ring-offset-2 ring-offset-card',
          )}
        >
          {isCustom ? (
            <span className="size-4 rounded-full" style={{ backgroundColor: accent }} aria-hidden />
          ) : (
            <PipetteIcon className="size-4" aria-hidden />
          )}
          {t('settings.accentCustom')}
          <input
            type="color"
            value={accent}
            onChange={(event) => choose(event.target.value, SAVE_PAUSE_MS)}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </label>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        {t('settings.accentHint')}{' '}
        {!isDefault && (
          <button
            type="button"
            onClick={() => choose(null)}
            className="text-primary underline underline-offset-2"
          >
            {t('settings.accentReset')}
          </button>
        )}
      </p>
    </div>
  )
}
