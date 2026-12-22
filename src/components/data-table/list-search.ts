import { useNavigate } from '@tanstack/react-router'
import { useCallback } from 'react'
import { z } from 'zod'

export const PAGE_SIZES = [10, 20, 50, 100] as const
export const DEFAULT_PAGE_SIZE = 20

const optionalText = z.coerce.string().optional().catch(undefined)
const optionalDay = z.iso.date().optional().catch(undefined)

/** The state of a list lives in the address, so it survives a reload and can be sent to somebody. */
export const listSearchSchema = z.object({
  page: z.number().int().min(1).optional().catch(undefined),
  per_page: z.literal(PAGE_SIZES).optional().catch(undefined),
  sort: optionalText,
  q: optionalText,
})
export const periodSearchSchema = z.object({ created_from: optionalDay, created_to: optionalDay })

export type ListSearch = z.infer<typeof listSearchSchema>

const LIST_KEYS = new Set(['page', 'per_page', 'sort'])

export const hasFilters = (search: ListSearch) =>
  Object.entries(search).some(([key, value]) => !LIST_KEYS.has(key) && value !== undefined && value !== '')

/** Changes some of the list's state. Anything but paging itself goes back to the first page. */
export function useListSearchUpdate<Search extends ListSearch>() {
  const navigate = useNavigate()
  return useCallback(
    (patch: Partial<Search>) => {
      const search = (previous: Search) => ({ ...previous, page: undefined, ...patch })
      // The hook serves every list route, so the router cannot know which search schema applies.
      void navigate({ to: '.', search: search as never, replace: true })
    },
    [navigate],
  )
}

export function nextSort(current: string | undefined, column: string): string | undefined {
  if (current === column) return `-${column}`
  return current === `-${column}` ? undefined : column
}
