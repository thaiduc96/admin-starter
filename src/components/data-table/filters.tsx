import { cn } from 'cn'
import { CalendarIcon, SearchIcon, XIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { enGB, vi } from 'react-day-picker/locale'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatDay, fromIsoDay, toIsoDay } from '@/lib/format'

const TYPING_PAUSE_MS = 300
/** Radix reserves the empty string for "nothing chosen", so "all" needs a value of its own. */
const ALL = '__all__'

/** Filters by what is typed, once the typing pauses. */
export function TextFilter({
  label,
  value = '',
  onChange,
  className,
}: {
  /** Says what is searched; also shown inside the empty field. */
  label: string
  value: string | undefined
  onChange: (value: string | undefined) => void
  className?: string
}) {
  const [text, setText] = useState(value)
  const wanted = text.trim()
  const [applied, setApplied] = useState(value)
  /** What this field asked for and has not come back yet. */
  const [sent, setSent] = useState<readonly string[]>([])

  if (value !== applied) {
    setApplied(value)
    const arrived = sent.indexOf(value)
    setSent(arrived < 0 || value === wanted ? [] : sent.slice(arrived + 1))
    // Not its own doing: "clear filters", a link, or the browser's back button. What it sent itself may come
    // back late, on a slow machine even two at a time, and must not undo what was typed since.
    if (arrived < 0) setText(value)
  }

  useEffect(() => {
    if (wanted === value) return
    const timer = setTimeout(() => {
      setSent((previous) => (previous.at(-1) === wanted ? previous : [...previous, wanted]))
      onChange(wanted || undefined)
    }, TYPING_PAUSE_MS)
    return () => clearTimeout(timer)
  }, [wanted, value, onChange])

  return (
    <div className={cn('relative w-full', className)}>
      <SearchIcon
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        type="search"
        aria-label={label}
        placeholder={label}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="h-8 pl-8"
      />
    </div>
  )
}

interface SelectFilterProps<Value extends string> {
  label: string
  value: Value | undefined
  options: readonly { value: Value; label: string }[]
  onChange: (value: Value | undefined) => void
}

export function SelectFilter<Value extends string>({
  label,
  value,
  options,
  onChange,
}: SelectFilterProps<Value>) {
  const { t } = useTranslation()
  return (
    <Select
      value={value ?? ALL}
      onValueChange={(next) => onChange(next === ALL ? undefined : (next as Value))}
    >
      <SelectTrigger
        size="sm"
        aria-label={label}
        className={value && 'border-primary bg-accent text-accent-foreground'}
      >
        <span className="text-muted-foreground">{label}:</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{t('common.all')}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export interface Period {
  from?: string
  to?: string
}

export function PeriodFilter({
  label,
  value: { from, to },
  onChange,
}: {
  label: string
  value: Period
  onChange: (period: Period) => void
}) {
  const { t, i18n } = useTranslation()
  const days = [from, to]
    .filter((day) => day !== undefined)
    .map(formatDay)
    .join(' – ')

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn('font-normal', days && 'border-primary bg-accent text-accent-foreground')}
        >
          <CalendarIcon />
          {days ? `${label}: ${days}` : label}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="range"
          locale={i18n.language === 'en' ? enGB : vi}
          defaultMonth={from ? fromIsoDay(from) : undefined}
          selected={{
            from: from ? fromIsoDay(from) : undefined,
            to: to ? fromIsoDay(to) : undefined,
          }}
          onSelect={(range) =>
            onChange({
              from: range?.from && toIsoDay(range.from),
              to: range?.to && toIsoDay(range.to),
            })
          }
        />
        {days && (
          <div className="border-t p-2">
            <Button variant="ghost" size="sm" className="w-full" onClick={() => onChange({})}>
              {t('table.clearPeriod')}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}

/** A filter that is on or off. */
export function CheckFilter({
  label,
  isOn,
  onChange,
}: {
  label: string
  isOn: boolean
  onChange: (isOn: boolean) => void
}) {
  return (
    <Label
      className={cn(
        'h-8 rounded-md border px-2.5 font-normal shadow-xs dark:border-input dark:bg-input/30',
        isOn && 'border-primary bg-accent text-accent-foreground dark:border-primary dark:bg-accent',
      )}
    >
      <Checkbox checked={isOn} onCheckedChange={(checked) => onChange(checked === true)} />
      {label}
    </Label>
  )
}

/** A filter that comes from a link and can only be taken off. */
export function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  const { t } = useTranslation()
  return (
    <span className="inline-flex h-8 items-center gap-1 rounded-md border border-primary bg-accent pr-1 pl-2.5 text-accent-foreground">
      {label}
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label={`${t('table.removeFilter')}: ${label}`}
        onClick={onRemove}
      >
        <XIcon />
      </Button>
    </span>
  )
}
