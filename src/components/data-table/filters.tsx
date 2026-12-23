import { cn } from 'cn'
import { CalendarIcon, SearchIcon, XIcon } from 'lucide-react'
import { use, useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { enGB, vi } from 'react-day-picker/locale'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { dayOf, formatMoment, fromIsoDay, timeOf, toIsoDay } from '@/lib/format'
import { useFocusAfterRemoval } from '@/lib/use-focus-after-removal'
import { TimesCleared, useTypedFilter } from './use-typed-filter'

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
  const [text, setText] = useTypedFilter(value, onChange)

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

/** Each end is a day ("2026-12-22"), or a minute of it ("2026-12-22T08:30"). Both ends count. */
export interface Period {
  from?: string
  to?: string
}

/** Narrows an end of the period to a minute. Without a time it is the whole day. */
function TimeField({
  label,
  moment,
  onChange,
}: {
  label: string
  moment: string | undefined
  onChange: (moment: string) => void
}) {
  const id = useId()
  const day = moment && dayOf(moment)
  const [time, setTime] = useTypedFilter(
    timeOf(moment),
    (picked) => day && onChange(picked ? `${day}T${picked}` : day),
    { appliesOnLeave: true },
  )
  return (
    <div>
      <Label htmlFor={id} className="mb-1.5 text-xs">
        {label}
      </Label>
      <Input
        id={id}
        type="time"
        disabled={!day}
        value={time}
        onChange={(event) => setTime(event.target.value)}
        className="h-8 px-2"
      />
    </div>
  )
}

function usePeriodText({ from, to }: Period) {
  const { t } = useTranslation()
  if (from && to) {
    // A one-day period is shown as that day.
    return from === to ? formatMoment(from) : `${formatMoment(from)} – ${formatMoment(to)}`
  }
  if (from) return t('table.since', { moment: formatMoment(from) })
  return to && t('table.until', { moment: formatMoment(to) })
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
  /** What was asked for last. The two times may apply at once, before the first of them has come back. */
  const asked = useRef<Period>({ from, to })
  useEffect(() => {
    asked.current = { from, to }
  }, [from, to])
  const change = (patch: Period) => {
    asked.current = { ...asked.current, ...patch }
    onChange(asked.current)
  }
  const box = useFocusAfterRemoval<HTMLDivElement>()
  const clearedAround = use(TimesCleared)
  const [timesCleared, setTimesCleared] = useState(0)
  const clear = () => {
    setTimesCleared(timesCleared + 1)
    change({ from: undefined, to: undefined })
  }
  const shown = usePeriodText({ from, to })
  /** Another day keeps the time that was set for this end. */
  const onDay = (day: Date | undefined, moment: string | undefined) => {
    const time = timeOf(moment)
    return day && (time ? `${toIsoDay(day)}T${time}` : toIsoDay(day))
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn('font-normal', shown && 'border-primary bg-accent text-accent-foreground')}
        >
          <CalendarIcon />
          {shown ? `${label}: ${shown}` : label}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        {...box}
        align="start"
        collisionPadding={8}
        className="max-h-(--radix-popover-content-available-height) w-auto overflow-y-auto p-0"
      >
        <Calendar
          mode="range"
          locale={i18n.language === 'en' ? enGB : vi}
          defaultMonth={from ? fromIsoDay(dayOf(from)) : undefined}
          selected={{
            from: from ? fromIsoDay(dayOf(from)) : undefined,
            to: to ? fromIsoDay(dayOf(to)) : undefined,
          }}
          onSelect={(range) => change({ from: onDay(range?.from, from), to: onDay(range?.to, to) })}
        />
        <div className="space-y-2 border-t p-3">
          <div className="grid grid-cols-2 gap-3">
            <TimesCleared value={clearedAround + timesCleared}>
              <TimeField
                label={t('table.fromTime')}
                moment={from}
                onChange={(moment) => change({ from: moment })}
              />
              <TimeField
                label={t('table.toTime')}
                moment={to}
                onChange={(moment) => change({ to: moment })}
              />
            </TimesCleared>
          </div>
          {/* As wide as the calendar above it, not as the text would like. */}
          <p className="w-0 min-w-full text-xs text-muted-foreground">
            {from || to ? t('table.wholeDayHint') : t('table.pickDayFirst')}
          </p>
          {shown && (
            <Button variant="ghost" size="sm" className="w-full" onClick={clear}>
              {t('table.clearPeriod')}
            </Button>
          )}
        </div>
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
