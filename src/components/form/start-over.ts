import { useRef, type RefObject } from 'react'
import type { FieldValues, UseFormReturn } from 'react-hook-form'

export interface StartOver {
  /** For the <form>, whose first field gets the focus. */
  form: RefObject<HTMLFormElement | null>
  /** Puts every field, files included, back to what the form was opened with. */
  startOver: () => void
}

const FIELDS = 'input:not([type="hidden"]):enabled, textarea:enabled, select:enabled'

/** Behind the buttons "Reset" and "Save and add another" of a form. */
export function useStartOver<Values extends FieldValues>({
  reset,
}: Pick<UseFormReturn<Values>, 'reset'>): StartOver {
  const form = useRef<HTMLFormElement>(null)
  const startOver = () => {
    reset()
    form.current?.querySelector<HTMLElement>(FIELDS)?.focus()
  }
  return { form, startOver }
}
