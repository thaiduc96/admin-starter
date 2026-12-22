import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { isRefusal } from '@/api/client'

/**
 * Shows in the form why the server refused it, each message on its field. `aliases` maps a field of the
 * API to a form field with another name. A field the form does not have goes on the form itself (`root`).
 */
export function showServerErrors<Values extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<Values>,
  fieldNames: readonly Path<Values>[],
  aliases: Record<string, Path<Values>> = {},
) {
  if (!isRefusal(error)) return
  const messagesOf = new Map<Path<Values> | 'root', Set<string>>()
  for (const [key, messages] of Object.entries(error.fields)) {
    // `role_ids.0` is the first value of the list `role_ids`.
    const [name = key] = key.split('.')
    const field = fieldNames.find((candidate) => candidate === (aliases[name] ?? name)) ?? 'root'
    messagesOf.set(field, new Set([...(messagesOf.get(field) ?? []), ...messages]))
  }
  // A broken rule names no field, nor does a body the server did not read, such as one that is too large.
  if (messagesOf.size === 0) messagesOf.set('root', new Set([error.message]))
  for (const [field, messages] of messagesOf) {
    setError(field, { type: 'server', message: [...messages].join(' ') }, { shouldFocus: field !== 'root' })
  }
}
