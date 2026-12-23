import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { ListSearch } from './list-search'
import { IDS_AT_ONCE } from './selection'

interface ListExportOptions<Search> {
  search: Search
  /** The rows of the page on screen. */
  rows: readonly { id: string }[] | undefined
  selected: ReadonlySet<string>
  /**
   * Exports everything the filters match, or these rows only. How is up to the list: the file of a short one
   * is the answer (users), that of a long one is made in the background (products).
   */
  start: (filters: Search, ids?: string[]) => void
  isPending: boolean
}

export interface ListExport {
  isPending: boolean
  hasRows: boolean
  exportAll: () => void
  exportPage: () => void
  exportSelected: () => void
}

/** The three ways to save a list as a file: everything that matches, this page, or the ticked rows. */
export function useListExport<Search extends ListSearch>({
  search,
  rows = [],
  selected,
  start,
  isPending,
}: ListExportOptions<Search>): ListExport {
  const { t } = useTranslation()
  // The filters stay out: a ticked row may be hidden by filters that came later, e.g. with the back button.
  const exportRows = (ids: string[]) => start({ sort: search.sort } as Search, ids)

  return {
    isPending,
    hasRows: rows.length > 0,
    exportAll: () => start(search),
    exportPage: () => exportRows(rows.map(({ id }) => id)),
    exportSelected: () => {
      if (selected.size > IDS_AT_ONCE) toast.error(t('table.tooManyToExport', { count: IDS_AT_ONCE }))
      else exportRows([...selected])
    },
  }
}

/** The state of a list as the query of its export, which has no pages. */
export const exportQuery = <Search extends ListSearch>(
  { page: _page, per_page: _perPage, ...filters }: Search,
  ids: readonly string[] = [],
) => ({ ...filters, 'ids[]': [...ids] })
