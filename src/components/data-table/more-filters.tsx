import { cn } from 'cn'
import { ListFilterIcon } from 'lucide-react'
import { use, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useFocusAfterRemoval } from '@/lib/use-focus-after-removal'
import { TimesCleared, useTypedFilter } from './use-typed-filter'

function FilterField({
  label,
  value = '',
  onChange,
}: {
  label: string
  value: string | undefined
  onChange: (value: string | undefined) => void
}) {
  const id = useId()
  const [text, setText] = useTypedFilter(value, onChange, { appliesOnLeave: true })
  return (
    <div>
      <Label htmlFor={id} className="mb-1.5 text-xs">
        {label}
      </Label>
      <Input
        id={id}
        type="search"
        autoComplete="off"
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="h-8"
      />
    </div>
  )
}

type Values<Key extends string> = { [Name in Key]?: string | undefined }

/** The filters of a list that are needed less often, behind one button that says how many are set. */
export function MoreFilters<Key extends string>({
  fields,
  values,
  onChange,
}: {
  fields: readonly { key: Key; label: string }[]
  /** The state of the list, which holds these filters among others. */
  values: Values<Key>
  onChange: (patch: Values<Key>) => void
}) {
  const { t } = useTranslation()
  const count = fields.filter(({ key }) => values[key]).length
  const box = useFocusAfterRemoval<HTMLDivElement>()
  const clearedAround = use(TimesCleared)
  const [timesCleared, setTimesCleared] = useState(0)
  const clear = () => {
    setTimesCleared(timesCleared + 1)
    onChange(Object.fromEntries(fields.map(({ key }) => [key, undefined])) as Values<Key>)
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn('font-normal', count > 0 && 'border-primary bg-accent text-accent-foreground')}
        >
          <ListFilterIcon />
          {t('table.moreFilters')}
          {count > 0 && (
            <Badge className="px-1.5" aria-label={t('table.filtersSet', { count })}>
              {count}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        {...box}
        align="start"
        collisionPadding={8}
        aria-label={t('table.moreFilters')}
        className="max-h-(--radix-popover-content-available-height) w-72 space-y-3 overflow-y-auto"
      >
        <TimesCleared value={clearedAround + timesCleared}>
          {fields.map(({ key, label }) => (
            <FilterField
              key={key}
              label={label}
              value={values[key]}
              onChange={(value) => onChange({ [key]: value } as Values<Key>)}
            />
          ))}
        </TimesCleared>
        {count > 0 && (
          <Button variant="ghost" size="sm" className="w-full" onClick={clear}>
            {t('table.clearThese')}
          </Button>
        )}
      </PopoverContent>
    </Popover>
  )
}
