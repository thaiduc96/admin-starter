import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import type { TFunction } from 'i18next'
import { useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { api, unwrap } from '@/api/client'
import type { Activity } from '@/api/types'
import { DataTable, type Column } from '@/components/data-table/data-table'
import { PeriodFilter, SelectFilter } from '@/components/data-table/filters'
import { useListSearchUpdate } from '@/components/data-table/list-search'
import { PageHeader } from '@/components/page-header'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDateTime } from '@/lib/format'
import { useCloseOnError } from '@/lib/use-close-on-error'
import { ACTION_TONES, ACTIVITY_ACTIONS, type ActivitySearch } from './search'

const route = getRouteApi('/app/activity')

const activityColumns = (t: TFunction): Column<Activity>[] => [
  {
    id: 'created_at',
    header: t('activity.time'),
    sortable: true,
    cell: ({ created_at }) => formatDateTime(created_at),
  },
  { id: 'user', header: t('activity.user'), cell: ({ user }) => user?.name ?? t('common.system') },
  {
    id: 'action',
    header: t('activity.action'),
    cell: ({ action }) => (
      <StatusBadge tone={ACTION_TONES[action]}>{t(`activity.actions.${action}`)}</StatusBadge>
    ),
  },
  {
    id: 'subject',
    header: t('activity.subject'),
    cell: (entry) => (
      <>
        <span className="text-muted-foreground">{t(`activity.subjects.${entry.subject_type}`)}: </span>
        {entry.subject_label}
      </>
    ),
  },
  { id: 'ip', header: t('activity.ip'), hidden: true, cell: ({ ip }) => ip },
]

function ActivityDetail({ entry, onClose }: { entry: Activity; onClose: () => void }) {
  const { t } = useTranslation()
  const facts = [
    [t('activity.time'), formatDateTime(entry.created_at)],
    [t('activity.user'), entry.user?.name ?? t('common.system')],
    [t('activity.ip'), entry.ip ?? '–'],
  ]
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full gap-0 bg-card sm:max-w-xl">
        <SheetHeader className="border-b px-6 py-4">
          <SheetTitle>
            {t(`activity.actions.${entry.action}`)}: {t(`activity.subjects.${entry.subject_type}`)}
          </SheetTitle>
          <SheetDescription>{entry.subject_label}</SheetDescription>
        </SheetHeader>
        <div className="space-y-4 overflow-y-auto px-6 py-5">
          <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2">
            {facts.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-muted-foreground">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <h3 className="font-medium">{t('activity.changes')}</h3>
          {entry.changes.length === 0 ? (
            <p className="text-muted-foreground">{t('activity.noChanges')}</p>
          ) : (
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('activity.field')}</TableHead>
                    <TableHead>{t('activity.before')}</TableHead>
                    <TableHead>{t('activity.after')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entry.changes.map((change) => (
                    <TableRow key={change.field}>
                      <TableCell className="font-medium">{change.field}</TableCell>
                      <TableCell className="whitespace-normal text-muted-foreground">
                        {change.before ?? '–'}
                      </TableCell>
                      <TableCell className="whitespace-normal">{change.after ?? '–'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

/** The entry named by `?entry=`: from the page that is on screen, or else from the server. */
function useEntryFromAddress(id: string | undefined, listed: Activity[] | undefined, onClose: () => void) {
  const fromList = listed?.find((entry) => entry.id === id)
  const { data, error } = useQuery({
    queryKey: ['activity', 'entry', id],
    enabled: id !== undefined && !fromList,
    queryFn: async () =>
      (await unwrap(api.GET('/activity/{id}', { params: { path: { id: id ?? '' } } }))).data,
  })
  useCloseOnError(error, onClose)
  return id === undefined ? undefined : (fromList ?? data)
}

export function ActivityPage() {
  const { t } = useTranslation()
  const { entry: entryId, ...search } = route.useSearch()
  const navigate = route.useNavigate()
  const update = useListSearchUpdate<ActivitySearch>()
  const openEntry = (id: string) => void navigate({ search: (previous) => ({ ...previous, entry: id }) })
  // Replaces the address, so the back button does not open the details again.
  const closeEntry = useCallback(
    () => void navigate({ search: (previous) => ({ ...previous, entry: undefined }), replace: true }),
    [navigate],
  )
  const columns = useMemo(() => activityColumns(t), [t])
  const query = useQuery({
    queryKey: ['activity', search],
    queryFn: () => unwrap(api.GET('/activity', { params: { query: search } })),
    placeholderData: keepPreviousData,
  })
  const entry = useEntryFromAddress(entryId, query.data?.data, closeEntry)

  return (
    <>
      <PageHeader title={t('activity.title')} description={t('activity.subtitle')} />
      <DataTable
        name="activity"
        columns={columns}
        query={query}
        search={search}
        onSearchChange={update}
        onClearFilters={() =>
          update({ q: undefined, action: undefined, created_from: undefined, created_to: undefined })
        }
        searchPlaceholder={t('activity.searchHint')}
        filters={
          <>
            <SelectFilter
              label={t('activity.action')}
              value={search.action}
              onChange={(action) => update({ action })}
              options={ACTIVITY_ACTIONS.map((value) => ({ value, label: t(`activity.actions.${value}`) }))}
            />
            <PeriodFilter value={search} onChange={update} />
          </>
        }
        rowActions={(row) => (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => openEntry(row.id)}
            aria-label={`${t('activity.detail')}: ${row.subject_label}`}
          >
            {t('activity.detail')}
          </Button>
        )}
      />
      {entry && <ActivityDetail entry={entry} onClose={closeEntry} />}
    </>
  )
}
