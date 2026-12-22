import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import type { TFunction } from 'i18next'
import { CheckIcon, ClockIcon, DownloadIcon, LoaderCircleIcon, XIcon, type LucideIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api, unwrap } from '@/api/client'
import type { Transfer, TransferStatus } from '@/api/types'
import { DataTable, type Column } from '@/components/data-table/data-table'
import { SelectFilter } from '@/components/data-table/filters'
import { useListSearchUpdate } from '@/components/data-table/list-search'
import { PageHeader } from '@/components/page-header'
import { StatusBadge, type Tone } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDateTime, formatNumber } from '@/lib/format'
import { useReturnFocus } from '@/lib/return-focus'
import { useDownload } from '@/lib/use-download'
import { TRANSFER_STATUSES, TRANSFER_TYPES, type TransferSearch } from './search'

const route = getRouteApi('/app/transfers')
const REFRESH_WHILE_RUNNING_MS = 2000

const STATUS_LOOK: Record<TransferStatus, { tone: Tone; icon: LucideIcon; isSpinning?: boolean }> = {
  queued: { tone: 'neutral', icon: ClockIcon },
  running: { tone: 'info', icon: LoaderCircleIcon, isSpinning: true },
  completed: { tone: 'success', icon: CheckIcon },
  failed: { tone: 'danger', icon: XIcon },
}

const requestTransferFile = (id: string) =>
  api.GET('/transfers/{id}/download', { params: { path: { id } }, parseAs: 'blob' })

const isUnfinished = ({ status }: Transfer) => status === 'queued' || status === 'running'

function TransferProgress({ transfer, onShowErrors }: { transfer: Transfer; onShowErrors: () => void }) {
  const { t } = useTranslation()
  const done = transfer.succeeded + transfer.failed
  return (
    <div className="w-44 space-y-1">
      <span className="tabular-nums">
        {formatNumber(done)} / {formatNumber(transfer.total)}
      </span>
      {isUnfinished(transfer) && (
        <Progress
          value={transfer.total ? (done / transfer.total) * 100 : 0}
          className="h-1.5"
          aria-label={transfer.file_name}
        />
      )}
      {transfer.errors.length > 0 && (
        <button
          type="button"
          onClick={onShowErrors}
          className="block text-xs text-danger underline underline-offset-2"
        >
          {transfer.failed > 0
            ? t('transfers.failedRows', { count: transfer.failed })
            : t('transfers.errorsTitle')}
        </button>
      )}
    </div>
  )
}

const transferColumns = (t: TFunction, showErrors: (transfer: Transfer) => void): Column<Transfer>[] => [
  {
    id: 'file_name',
    header: t('transfers.file'),
    cell: ({ file_name }) => <span className="font-medium">{file_name}</span>,
  },
  { id: 'type', header: t('transfers.type'), cell: ({ type }) => t(`transfers.types.${type}`) },
  {
    id: 'status',
    header: t('transfers.status'),
    cell: ({ status }) => (
      <StatusBadge {...STATUS_LOOK[status]}>{t(`transfers.statuses.${status}`)}</StatusBadge>
    ),
  },
  {
    id: 'progress',
    header: t('transfers.progress'),
    cell: (transfer) => <TransferProgress transfer={transfer} onShowErrors={() => showErrors(transfer)} />,
  },
  { id: 'user', header: t('transfers.user'), cell: ({ user }) => user?.name ?? t('common.system') },
  {
    id: 'created_at',
    header: t('transfers.createdAt'),
    sortable: true,
    cell: ({ created_at }) => formatDateTime(created_at),
  },
]

function RowErrorsDialog({ transfer, onClose }: { transfer: Transfer; onClose: () => void }) {
  const { t } = useTranslation()
  const returnFocus = useReturnFocus()
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent {...returnFocus}>
        <DialogHeader>
          <DialogTitle>{t('transfers.errorsTitle')}</DialogTitle>
          <DialogDescription>{transfer.file_name}</DialogDescription>
        </DialogHeader>
        <div className="max-h-96 overflow-y-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-20">{t('transfers.row')}</TableHead>
                <TableHead>{t('transfers.message')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transfer.errors.map((error, index) => (
                <TableRow key={index}>
                  <TableCell className="tabular-nums">{error.row}</TableCell>
                  <TableCell className="whitespace-normal">{error.message}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function TransfersPage() {
  const { t } = useTranslation()
  const search = route.useSearch()
  const update = useListSearchUpdate<TransferSearch>()
  const [withErrors, setWithErrors] = useState<Transfer>()
  const columns = useMemo(() => transferColumns(t, setWithErrors), [t])
  const query = useQuery({
    queryKey: ['transfers', search],
    queryFn: () => unwrap(api.GET('/transfers', { params: { query: search } })),
    placeholderData: keepPreviousData,
    refetchInterval: ({ state }) => (state.data?.data.some(isUnfinished) ? REFRESH_WHILE_RUNNING_MS : false),
  })

  const download = useDownload()

  return (
    <>
      <PageHeader title={t('transfers.title')} description={t('transfers.subtitle')} />
      <DataTable
        name="transfers"
        columns={columns}
        query={query}
        search={search}
        onSearchChange={update}
        onClearFilters={() => update({ q: undefined, type: undefined, status: undefined })}
        searchPlaceholder={t('transfers.searchHint')}
        filters={
          <>
            <SelectFilter
              label={t('transfers.type')}
              value={search.type}
              onChange={(type) => update({ type })}
              options={TRANSFER_TYPES.map((value) => ({ value, label: t(`transfers.types.${value}`) }))}
            />
            <SelectFilter
              label={t('transfers.status')}
              value={search.status}
              onChange={(status) => update({ status })}
              options={TRANSFER_STATUSES.map((value) => ({ value, label: t(`transfers.statuses.${value}`) }))}
            />
          </>
        }
        rowActions={(transfer) =>
          (transfer.type === 'import' || transfer.status === 'completed') && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`${t('transfers.download')}: ${transfer.file_name}`}
              disabled={download.isPending}
              onClick={() =>
                download.mutate({
                  request: () => requestTransferFile(transfer.id),
                  fallbackName: transfer.file_name,
                })
              }
            >
              <DownloadIcon />
            </Button>
          )
        }
      />
      {withErrors && <RowErrorsDialog transfer={withErrors} onClose={() => setWithErrors(undefined)} />}
    </>
  )
}
