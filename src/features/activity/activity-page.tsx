import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import type { TFunction } from 'i18next'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { api, unwrap } from '@/api/client'
import type { Activity } from '@/api/types'
import { DataTable, type Column } from '@/components/data-table/data-table'
import { FilterChip, PeriodFilter, SelectFilter } from '@/components/data-table/filters'
import { useListSearchUpdate, usePanels } from '@/components/data-table/list-search'
import { DetailSheet, Facts } from '@/components/detail-sheet'
import { PageHeader } from '@/components/page-header'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDateTime, orDash } from '@/lib/format'
import { useOpenRecord } from '@/lib/use-open-record'
import { ACTION_TONES, ACTIVITY_ACTIONS, type ActivityListSearch } from './search'

const route = getRouteApi('/app/activity')
const NO_FILTERS = {
  q: undefined,
  action: undefined,
  user_id: undefined,
  created_from: undefined,
  created_to: undefined,
}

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
  return (
    <DetailSheet
      title={`${t(`activity.actions.${entry.action}`)}: ${t(`activity.subjects.${entry.subject_type}`)}`}
      description={entry.subject_label}
      onClose={onClose}
    >
      <Facts
        items={[
          [t('activity.time'), formatDateTime(entry.created_at)],
          [t('activity.user'), entry.user?.name ?? t('common.system')],
          [t('activity.ip'), orDash(entry.ip)],
        ]}
      />
      <section>
        <h3 className="mb-2 font-medium">{t('activity.changes')}</h3>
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
                    <TableCell className="break-words whitespace-normal text-muted-foreground">
                      {orDash(change.before)}
                    </TableCell>
                    <TableCell className="break-words whitespace-normal">{orDash(change.after)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </DetailSheet>
  )
}

const readEntry = async (id: string) =>
  (await unwrap(api.GET('/activity/{id}', { params: { path: { id } } }))).data

export function ActivityPage() {
  const { t } = useTranslation()
  const { view, ...search } = route.useSearch()
  const update = useListSearchUpdate<ActivityListSearch>()
  const { openView, close } = usePanels()
  const columns = useMemo(() => activityColumns(t), [t])
  const query = useQuery({
    queryKey: ['activity', 'list', search],
    queryFn: () => unwrap(api.GET('/activity', { params: { query: search } })),
    placeholderData: keepPreviousData,
  })
  const entries = query.data?.data
  const opened = useOpenRecord({
    id: view,
    listed: entries,
    queryKey: ['activity', 'one'],
    read: readEntry,
    onClose: close,
  })
  /** The address holds only the id of the account; its name is in what it did. */
  const actor = entries?.find(({ user }) => user?.id === search.user_id)?.user?.name

  return (
    <>
      <PageHeader title={t('activity.title')} description={t('activity.subtitle')} />
      <DataTable
        name="activity"
        columns={columns}
        query={query}
        search={search}
        onSearchChange={update}
        onClearFilters={() => update(NO_FILTERS)}
        searchPlaceholder={t('activity.searchHint')}
        filters={
          <>
            <SelectFilter
              label={t('activity.action')}
              value={search.action}
              onChange={(action) => update({ action })}
              options={ACTIVITY_ACTIONS.map((value) => ({ value, label: t(`activity.actions.${value}`) }))}
            />
            <PeriodFilter
              label={t('activity.time')}
              value={{ from: search.created_from, to: search.created_to }}
              onChange={({ from, to }) => update({ created_from: from, created_to: to })}
            />
            {search.user_id && (
              <FilterChip
                label={actor ? `${t('activity.user')}: ${actor}` : t('activity.oneUser')}
                onRemove={() => update({ user_id: undefined })}
              />
            )}
          </>
        }
        rowActions={(row) => (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => openView(row.id)}
            aria-label={`${t('activity.detail')}: ${row.subject_label}`}
          >
            {t('activity.detail')}
          </Button>
        )}
      />
      {opened && <ActivityDetail entry={opened} onClose={close} />}
    </>
  )
}
