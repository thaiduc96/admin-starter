import { useNavigate } from '@tanstack/react-router'
import { useCallback, useMemo } from 'react'
import { z } from 'zod'
import { useIsOpenPage } from '@/lib/use-is-open-page'

export const PAGE_SIZES = [10, 20, 50, 100] as const

/** The router reads `?view=12` as a number; an id is a text all the same. */
export const optionalText = z.coerce.string().optional().catch(undefined)
export const optionalFlag = z.boolean().optional().catch(undefined)

const MINUTE = /^([01]\d|2[0-3]):[0-5]\d$/
/** A day, or a minute of it: "2026-12-22", "2026-12-22T08:30". */
export const optionalMoment = z
  .string()
  .refine((text) => {
    const [day, minute, ...rest] = text.split('T')
    const isMinute = minute === undefined || (MINUTE.test(minute) && rest.length === 0)
    return isMinute && z.iso.date().safeParse(day).success
  })
  .optional()
  .catch(undefined)

/** The state of a list lives in the address, so it survives a reload and can be sent to somebody. */
export const listSearchSchema = z.object({
  page: z.number().int().min(1).optional().catch(undefined),
  per_page: z.literal(PAGE_SIZES).optional().catch(undefined),
  sort: optionalText,
  q: optionalText,
})
export const periodSearchSchema = z.object({ created_from: optionalMoment, created_to: optionalMoment })

/** What is open over a list: the details of a record, or a form (`new`, or the id of the record). */
export const panelSearchSchema = z.object({ view: optionalText, form: optionalText })
export const NEW_RECORD = 'new'

export type ListSearch = z.infer<typeof listSearchSchema>
type Panels = z.infer<typeof panelSearchSchema>
const NO_PANEL: Panels = { view: undefined, form: undefined }

const LIST_KEYS = new Set(['page', 'per_page', 'sort'])

export const hasFilters = (search: ListSearch) =>
  Object.entries(search).some(([key, value]) => !LIST_KEYS.has(key) && value !== undefined && value !== '')

/** Changes some of the list's state. Anything but paging itself goes back to the first page. */
export function useListSearchUpdate<Search extends ListSearch>() {
  const navigate = useNavigate()
  const isOpenPage = useIsOpenPage()
  return useCallback(
    (patch: Partial<Search>) => {
      if (!isOpenPage()) return
      const search = (previous: Search) => ({ ...previous, page: undefined, ...patch })
      // The hook serves every list route, so the router cannot know which search schema applies.
      void navigate({ to: '.', search: search as never, replace: true })
    },
    [navigate, isOpenPage],
  )
}

/** Opens and closes what lies over a list. One panel at a time, named by the address. */
export function usePanels() {
  const navigate = useNavigate()
  return useMemo(() => {
    const go = (panel: Panels, replace: boolean) => {
      const search = (previous: object) => ({ ...previous, ...NO_PANEL, ...panel })
      void navigate({ to: '.', search: search as never, replace })
    }
    return {
      openView: (id: string) => go({ view: id }, false),
      openForm: (form: string) => go({ form }, false),
      // Replaces the address, so the back button does not open the panel again.
      close: () => go({}, true),
    }
  }, [navigate])
}

export function nextSort(current: string | undefined, column: string): string | undefined {
  if (current === column) return `-${column}`
  return current === `-${column}` ? undefined : column
}
