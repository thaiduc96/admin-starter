import type { LucideIcon } from 'lucide-react'
import { cn } from 'cn'

const TONES = {
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
  neutral: 'bg-neutral-soft text-neutral',
} as const

export type Tone = keyof typeof TONES

/** A state. The label says it, the colour only helps to find it. */
export function StatusBadge({
  tone,
  icon: Icon,
  isSpinning = false,
  children,
}: {
  tone: Tone
  icon?: LucideIcon
  /** Turns the icon, for a state that is still under way. */
  isSpinning?: boolean
  children: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        TONES[tone],
      )}
    >
      {Icon ? (
        <Icon className={cn('size-3', isSpinning && 'animate-spin')} aria-hidden />
      ) : (
        <span className="size-1.5 rounded-full bg-current" aria-hidden />
      )}
      {children}
    </span>
  )
}
