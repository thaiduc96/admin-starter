import type { UseQueryResult } from '@tanstack/react-query'
import { cn } from 'cn'
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronsUpDownIcon,
  InboxIcon,
  SearchXIcon,
  SlidersHorizontalIcon,
  TriangleAlertIcon,
  XIcon,
} from 'lucide-react'
import { Fragment, useCallback, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { PageMeta } from '@/api/types'
import { EmptyState } from '@/components/empty-state'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useFocusAfterRemoval } from '@/lib/use-focus-after-removal'
import { hasFilters, nextSort, type ListSearch } from './list-search'
import { TextFilter } from './filters'
import { Pagination, useLastPageWhenBeyond } from './pagination'

export interface Column<Row> {
  id: string
  header: string
  cell: (row: Row) => ReactNode
  /** The API sorts by this column's id. */
  sortable?: boolean
  align?: 'right'
  /** Hidden until the user turns it on in the column menu. */
  hidden?: boolean
}

interface Selection {
  ids: ReadonlySet<string>
  onChange: (ids: ReadonlySet<string>) => void
  actions: ReactNode
}

interface DataTableProps<Row extends { id: string }, Search extends ListSearch> {
  /** Remembers the visible columns of this list in the browser. */
  name: string
  columns: Column<Row>[]
  query: UseQueryResult<{ data: Row[]; meta: PageMeta }>
  search: Search
  onSearchChange: (patch: Partial<Search>) => void
  /** What the search looks at. Left out when the list has no search. */
  searchPlaceholder?: string
  filters?: ReactNode
  onClearFilters: () => void
  rowActions?: (row: Row) => ReactNode
  selection?: Selection
}

const SKELETON_ROWS = 8
/** Keeps the actions in sight while a wide list scrolls sideways under them. */
const ACTIONS_CELL =
  'sticky right-0 bg-inherit before:absolute before:inset-y-0 before:-left-4 before:w-4 before:bg-inherit before:mask-l-from-0% before:mask-l-to-100%'

/** What the browser remembers under the key, unless somebody else wrote something there. */
function storedIds(storageKey: string): string[] | undefined {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    return Array.isArray(stored) ? stored.map(String) : undefined
  } catch {
    return undefined
  }
}

function useHiddenColumns<Row>(name: string, columns: Column<Row>[]) {
  const storageKey = `columns:${name}`
  const [hidden, setHidden] = useState<ReadonlySet<string>>(
    () => new Set(storedIds(storageKey) ?? columns.filter((column) => column.hidden).map(({ id }) => id)),
  )
  const toggle = (id: string) => {
    const next = new Set(hidden)
    if (!next.delete(id)) next.add(id)
    localStorage.setItem(storageKey, JSON.stringify([...next]))
    setHidden(next)
  }
  return { hidden, toggle }
}

function ColumnMenu<Row>({
  columns,
  hidden,
  onToggle,
}: {
  columns: Column<Row>[]
  hidden: ReadonlySet<string>
  onToggle: (id: string) => void
}) {
  const { t } = useTranslation()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="ml-auto">
          <SlidersHorizontalIcon />
          {t('table.columns')}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {columns.map((column, index) => (
          <DropdownMenuCheckboxItem
            key={column.id}
            checked={!hidden.has(column.id)}
            // The first column names the row, so it always stays.
            disabled={index === 0}
            onCheckedChange={() => onToggle(column.id)}
            onSelect={(event) => event.preventDefault()}
          >
            {column.header}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function SortableHeader({
  label,
  direction,
  onSort,
}: {
  label: string
  direction?: 'ascending' | 'descending'
  onSort: () => void
}) {
  const { t } = useTranslation()
  const Icon =
    direction === 'ascending' ? ArrowUpIcon : direction === 'descending' ? ArrowDownIcon : ChevronsUpDownIcon
  return (
    <button
      type="button"
      onClick={onSort}
      aria-label={t('table.sortBy', { column: label })}
      className={cn(
        'inline-flex items-center gap-1 rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
        direction && 'text-foreground',
      )}
    >
      {label}
      <Icon className={cn('size-3.5', !direction && 'opacity-40')} aria-hidden />
    </button>
  )
}

function SelectionBar({ selection }: { selection: Selection }) {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-13 flex-wrap items-center gap-2 border-b bg-accent px-4 py-2 text-accent-foreground">
      <span className="font-medium" aria-live="polite">
        {t('table.selected', { count: selection.ids.size })}
      </span>
      <Button variant="ghost" size="sm" onClick={() => selection.onChange(new Set())}>
        <XIcon />
        {t('table.clearSelection')}
      </Button>
      <div className="ml-auto flex items-center gap-2">{selection.actions}</div>
    </div>
  )
}

function sortDirection(sort: string | undefined, id: string) {
  if (sort === id) return 'ascending' as const
  return sort === `-${id}` ? ('descending' as const) : undefined
}

export function DataTable<Row extends { id: string }, Search extends ListSearch>(
  props: DataTableProps<Row, Search>,
) {
  const {
    name,
    columns,
    query,
    search,
    onSearchChange,
    searchPlaceholder,
    filters,
    onClearFilters,
    rowActions,
    selection,
  } = props
  const { t } = useTranslation()
  const { hidden, toggle } = useHiddenColumns(name, columns)
  const visible = columns.filter((column, index) => index === 0 || !hidden.has(column.id))
  const rows = query.data?.data ?? []
  const isFiltered = hasFilters(search)
  const columnCount = visible.length + (selection ? 1 : 0) + (rowActions ? 1 : 0)
  const pageIds = rows.map((row) => row.id)
  const selectedOnPage = pageIds.filter((id) => selection?.ids.has(id)).length

  const [timesCleared, setTimesCleared] = useState(0)
  const clearFilters = () => {
    setTimesCleared(timesCleared + 1)
    onClearFilters()
  }
  const list = useFocusAfterRemoval<HTMLElement>()

  const goToPage = useCallback(
    (page: number) => onSearchChange({ page: page === 1 ? undefined : page } as Partial<Search>),
    [onSearchChange],
  )
  useLastPageWhenBeyond(query.data?.meta, query.isFetching, goToPage)

  const toggleRow = (id: string) => {
    const next = new Set(selection?.ids)
    if (!next.delete(id)) next.add(id)
    selection?.onChange(next)
  }
  const togglePage = () => {
    const isWholePage = selectedOnPage === pageIds.length
    const others = [...(selection?.ids ?? [])].filter((id) => !pageIds.includes(id))
    selection?.onChange(new Set(isWholePage ? others : [...others, ...pageIds]))
  }

  const message = () => {
    if (query.isError) {
      return (
        <EmptyState icon={TriangleAlertIcon} title={t('table.loadFailed')} hint={query.error.message}>
          <Button variant="outline" onClick={() => void query.refetch()}>
            {t('common.retry')}
          </Button>
        </EmptyState>
      )
    }
    if (isFiltered) {
      return (
        <EmptyState icon={SearchXIcon} title={t('table.noMatch')} hint={t('table.noMatchHint')}>
          <Button variant="outline" onClick={clearFilters}>
            {t('table.clearFilters')}
          </Button>
        </EmptyState>
      )
    }
    return <EmptyState icon={InboxIcon} title={t('table.empty')} hint={t('table.emptyHint')} />
  }

  return (
    <section
      {...list}
      className="overflow-hidden rounded-lg border bg-card outline-none"
      aria-busy={query.isFetching}
    >
      {selection && selection.ids.size > 0 ? (
        <SelectionBar selection={selection} />
      ) : (
        <div className="flex min-h-13 flex-wrap items-center gap-2 border-b px-4 py-2">
          {/* The key makes the fields anew: one that is being typed in has not told anybody yet. */}
          <Fragment key={timesCleared}>
            {searchPlaceholder && (
              <TextFilter
                label={searchPlaceholder}
                value={search.q}
                onChange={(q) => onSearchChange({ q } as Partial<Search>)}
                className="sm:w-64"
              />
            )}
            {filters}
          </Fragment>
          {isFiltered && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <XIcon />
              {t('table.clearFilters')}
            </Button>
          )}
          <ColumnMenu columns={columns} hidden={hidden} onToggle={toggle} />
        </div>
      )}

      <Table className={cn('transition-opacity', query.isPlaceholderData && 'opacity-60')}>
        <TableHeader>
          <TableRow className="bg-muted hover:bg-muted">
            {selection && (
              <TableHead className="w-10 pl-4">
                <Checkbox
                  aria-label={t('table.selectAll')}
                  disabled={rows.length === 0}
                  checked={selectedOnPage > 0 && (selectedOnPage === rows.length || 'indeterminate')}
                  onCheckedChange={togglePage}
                />
              </TableHead>
            )}
            {visible.map((column) => (
              <TableHead
                key={column.id}
                aria-sort={sortDirection(search.sort, column.id)}
                className={cn(
                  'h-10 px-4 text-xs font-medium text-muted-foreground',
                  column.align === 'right' && 'text-right',
                )}
              >
                {column.sortable ? (
                  <SortableHeader
                    label={column.header}
                    direction={sortDirection(search.sort, column.id)}
                    onSort={() =>
                      onSearchChange({
                        sort: nextSort(search.sort, column.id),
                      } as Partial<Search>)
                    }
                  />
                ) : (
                  column.header
                )}
              </TableHead>
            ))}
            {rowActions && (
              <TableHead className={cn('w-12', ACTIONS_CELL)}>
                <span className="sr-only">{t('common.actions')}</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {query.isPending &&
            Array.from({ length: SKELETON_ROWS }, (_, index) => (
              <TableRow key={index}>
                <TableCell colSpan={columnCount} className="px-4 py-3">
                  <Skeleton className="h-5 w-full" />
                </TableCell>
              </TableRow>
            ))}
          {rows.map((row) => (
            <TableRow
              key={row.id}
              data-state={selection?.ids.has(row.id) ? 'selected' : undefined}
              className="bg-card hover:bg-muted has-aria-expanded:bg-muted"
            >
              {selection && (
                <TableCell className="pl-4">
                  <Checkbox
                    aria-label={t('table.selectRow')}
                    checked={selection.ids.has(row.id)}
                    onCheckedChange={() => toggleRow(row.id)}
                  />
                </TableCell>
              )}
              {visible.map((column) => (
                <TableCell
                  key={column.id}
                  className={cn('px-4 py-2.5', column.align === 'right' && 'text-right tabular-nums')}
                >
                  {column.cell(row)}
                </TableCell>
              ))}
              {rowActions && (
                <TableCell className={cn('pr-3 text-right', ACTIONS_CELL)}>{rowActions(row)}</TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {/* Outside the table, which is wider than a phone and scrolls sideways. */}
      {!query.isPending && rows.length === 0 && message()}

      {query.data && query.data.meta.total > 0 && (
        <Pagination
          meta={query.data.meta}
          onPageChange={goToPage}
          onPageSizeChange={(per_page) => onSearchChange({ per_page } as Partial<Search>)}
        />
      )}
    </section>
  )
}
