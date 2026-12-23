import { createContext, use, useEffect, useRef, useState } from 'react'

const TYPING_PAUSE_MS = 300

/**
 * How often the filters around a field were cleared. The address does not tell a field that was only being
 * typed in, so each time this changes the field forgets what it has not applied yet.
 */
export const TimesCleared = createContext(0)

/**
 * The text of a filter that applies once the typing pauses. `value` is what the address holds.
 *
 * With `appliesOnLeave`, what is typed also applies when the field goes away before the pause is over: a
 * popover closes at once.
 */
export function useTypedFilter(
  value: string,
  onChange: (value: string | undefined) => void,
  { appliesOnLeave = false }: { appliesOnLeave?: boolean } = {},
) {
  const [text, setText] = useState(value)
  const wanted = text.trim()
  const [applied, setApplied] = useState(value)
  /** What this field asked for and has not come back yet. */
  const [sent, setSent] = useState<readonly string[]>([])
  const pending = useRef<() => void>(undefined)
  const timesCleared = use(TimesCleared)
  const [clearedBefore, setClearedBefore] = useState(timesCleared)

  if (timesCleared !== clearedBefore) {
    setClearedBefore(timesCleared)
    setSent([])
    setText(value)
  }

  if (value !== applied) {
    setApplied(value)
    const arrived = sent.indexOf(value)
    setSent(arrived < 0 || value === wanted ? [] : sent.slice(arrived + 1))
    // Not its own doing: "clear filters", a link, or the browser's back button. What it sent itself may come
    // back late, on a slow machine even two at a time, and must not undo what was typed since.
    if (arrived < 0) setText(value)
  }

  // Stands before the effect below, whose clean-up forgets what is pending.
  useEffect(
    () => () => {
      if (appliesOnLeave) pending.current?.()
    },
    [appliesOnLeave],
  )

  useEffect(() => {
    if (wanted === value) return
    const apply = () => {
      pending.current = undefined
      onChange(wanted || undefined)
    }
    const timer = setTimeout(() => {
      setSent((previous) => (previous.at(-1) === wanted ? previous : [...previous, wanted]))
      apply()
    }, TYPING_PAUSE_MS)
    pending.current = apply
    return () => {
      clearTimeout(timer)
      pending.current = undefined
    }
  }, [wanted, value, onChange])

  return [text, setText] as const
}
