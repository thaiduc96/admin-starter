import { CalendarIcon, SearchIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { enGB, vi } from 'react-day-picker/locale'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatDate, fromIsoDay, toIsoDay } from '@/lib/format'

const TYPING_PAUSE_MS = 300
/** Radix reserves the empty string for "nothing chosen", so "all" needs a value of its own. */
const ALL = '__all__'

export function SearchFilter({
  value,
  placeholder,
  onChange,
}: {
  value: string
  placeholder: string
  onChange: (value: string) => void
}) {
  const [text, setText] = useState(value)
  const [applied, setApplied] = useState(value)

  // Changed from outside: "clear filters", or the browser's back button.
  if (value !== applied) {
    setApplied(value)
    if (value !== text.trim()) setText(value)
  }

  useEffect(() => {
    if (text.trim() === value) return
    const timer = setTimeout(() => onChange(text.trim()), TYPING_PAUSE_MS)
    return () => clearTimeout(timer)
  }, [text, value, onChange])

  return (
    <div className="relative w-full sm:w-64">
      <SearchIcon
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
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

interface Period {
  created_from?: string
  created_to?: string
}

export function PeriodFilter({ value, onChange }: { value: Period; onChange: (period: Period) => void }) {
  const { t, i18n } = useTranslation()
  const { created_from: from, created_to: to } = value
  const label = [from, to]
    .filter((day) => day !== undefined)
    .map((day) => formatDate(`${day}T00:00:00`))
    .join(' – ')

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={label && 'border-primary bg-accent text-accent-foreground'}
        >
          <CalendarIcon />
          {label || t('table.dateRange')}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="range"
          locale={i18n.language === 'en' ? enGB : vi}
          defaultMonth={from ? fromIsoDay(from) : undefined}
          selected={{ from: from ? fromIsoDay(from) : undefined, to: to ? fromIsoDay(to) : undefined }}
          onSelect={(range) =>
            onChange({
              created_from: range?.from && toIsoDay(range.from),
              created_to: range?.to && toIsoDay(range.to),
            })
          }
        />
      </PopoverContent>
    </Popover>
  )
}
