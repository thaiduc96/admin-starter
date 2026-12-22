import type { ComponentProps } from 'react'

interface ChoiceCardsProps<Value extends string> {
  legend: string
  options: readonly { value: Value; label: string; description: string }[]
  /** `form.register(...)` of the field the choice belongs to. */
  field: ComponentProps<'input'>
  error?: string
}

/** One of a few options, each with room for what it means. With more options, or none to explain, use a Select. */
export function ChoiceCards<Value extends string>({
  legend,
  options,
  field,
  error,
}: ChoiceCardsProps<Value>) {
  return (
    <fieldset>
      <legend className="mb-1.5 leading-none font-medium">{legend}</legend>
      <div className="grid gap-2">
        {options.map(({ value, label, description }) => (
          <label
            key={value}
            className="flex items-start gap-3 rounded-lg border px-4 py-3 has-checked:border-primary has-checked:bg-accent has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50"
          >
            <input {...field} type="radio" value={value} className="mt-0.5 size-4 shrink-0 accent-primary" />
            <span className="min-w-0">
              <span className="font-medium">{label}</span>
              <span className="mt-1 block text-muted-foreground">{description}</span>
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      )}
    </fieldset>
  )
}
