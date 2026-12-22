import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { ApiError } from '@/api/client'

/**
 * Puts the messages of a rejected request on the fields of the form. `aliases` maps a field of the
 * API to a form field with another name. A field the form does not have goes on the form itself (`root`).
 */
export function showServerErrors<Values extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<Values>,
  fieldNames: readonly Path<Values>[],
  aliases: Record<string, Path<Values>> = {},
) {
  if (!(error instanceof ApiError) || error.code !== 'validation_failed') return
  for (const [name, messages] of Object.entries(error.fields)) {
    const field = fieldNames.find((candidate) => candidate === (aliases[name] ?? name))
    setError(
      field ?? 'root',
      { type: 'server', message: messages.join(' ') },
      { shouldFocus: field !== undefined },
    )
  }
}
