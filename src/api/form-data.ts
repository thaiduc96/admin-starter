type FormValue = string | number | boolean | null | undefined | File | readonly string[]

/**
 * Writes a record as a form, for a backend that takes a file together with the other fields. A form holds
 * only text and files: a boolean becomes 1 or 0, null and an empty list an empty text. A field that is
 * undefined is left out.
 */
export function toFormData(values: object): FormData {
  const form = new FormData()
  for (const [name, value] of Object.entries(values) as [string, FormValue][]) {
    if (value === undefined) continue
    if (value instanceof File) form.set(name, value, value.name)
    else if (typeof value === 'boolean') form.set(name, value ? '1' : '0')
    else if (value === null || typeof value !== 'object') form.set(name, String(value ?? ''))
    else if (value.length === 0) form.set(name, '')
    else value.forEach((item) => form.append(`${name}[]`, item))
  }
  return form
}
