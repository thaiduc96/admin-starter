import { getRouteApi } from '@tanstack/react-router'
import type { TFunction } from 'i18next'
import {
  BanknoteIcon,
  BoxesIcon,
  DownloadIcon,
  PackageIcon,
  PackageXIcon,
  PrinterIcon,
  SearchXIcon,
  TriangleAlertIcon,
  XIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { ProductCategory, ProductReport, ProductStatus } from '@/api/types'
import { RankedBars } from '@/components/chart/ranked-bars'
import { PeriodFilter } from '@/components/data-table/filters'
import { EmptyState } from '@/components/empty-state'
import { PageHeader } from '@/components/page-header'
import { StatTile } from '@/components/stat-tile'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { downloadCsv } from '@/lib/csv'
import { formatCompact, formatDay, formatMoney, formatNumber, toIsoDay } from '@/lib/format'
import { useProductReport } from './api'
import { REPORT_GROUPS, type ReportSearch } from './search'

const route = getRouteApi('/app/reports')

type Row = ProductReport['rows'][number]

const groupLabel = (t: TFunction, { group_by }: ProductReport, group: string) =>
  group_by === 'category'
    ? t(`products.categories.${group as ProductCategory}`)
    : t(`products.statuses.${group as ProductStatus}`)

function periodLabel(t: TFunction, { created_from: from, created_to: to }: ReportSearch) {
  if (from && to) return t('reports.periodBetween', { from: formatDay(from), to: formatDay(to) })
  if (from) return t('reports.periodFrom', { from: formatDay(from) })
  return to ? t('reports.periodTo', { to: formatDay(to) }) : t('reports.periodAll')
}

const shareOf = (row: Row, report: ProductReport) =>
  report.totals.stock_value ? row.stock_value / report.totals.stock_value : 0

const formatShare = (share: number) => `${formatNumber(Math.round(share * 1000) / 10)}%`

function exportReport(t: TFunction, report: ProductReport, period: string) {
  const figures = (row: ProductReport['totals']) => [
    row.products,
    row.out_of_stock,
    row.stock,
    row.stock_value,
  ]
  downloadCsv(`${t('reports.fileName')}-${toIsoDay(new Date())}.csv`, [
    [t('reports.title'), period],
    [
      t(`reports.groups.${report.group_by}`),
      t('reports.products'),
      t('reports.outOfStock'),
      t('reports.stock'),
      t('reports.stockValue'),
    ],
    ...report.rows.map((row) => [groupLabel(t, report, row.group), ...figures(row)]),
    [t('reports.total'), ...figures(report.totals)],
  ])
}

function Totals({ report }: { report: ProductReport | undefined }) {
  const { t } = useTranslation()
  const totals = report?.totals
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatTile
        label={t('reports.products')}
        value={totals && formatNumber(totals.products)}
        icon={PackageIcon}
      />
      <StatTile
        label={t('reports.outOfStock')}
        value={totals && formatNumber(totals.out_of_stock)}
        icon={PackageXIcon}
      />
      <StatTile label={t('reports.stock')} value={totals && formatNumber(totals.stock)} icon={BoxesIcon} />
      <StatTile
        label={t('reports.stockValue')}
        value={totals && formatMoney(totals.stock_value)}
        icon={BanknoteIcon}
      />
    </div>
  )
}

function ReportTable({ report }: { report: ProductReport }) {
  const { t } = useTranslation()
  const numeric = 'text-right tabular-nums'
  return (
    <section className="overflow-hidden rounded-lg border bg-card">
      <h2 className="px-5 pt-4 pb-3 font-semibold">{t('reports.tableTitle')}</h2>
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/60 hover:bg-muted/60">
            <TableHead className="px-5">{t(`reports.groups.${report.group_by}`)}</TableHead>
            <TableHead className={numeric}>{t('reports.products')}</TableHead>
            <TableHead className={numeric}>{t('reports.outOfStock')}</TableHead>
            <TableHead className={numeric}>{t('reports.stock')}</TableHead>
            <TableHead className={numeric}>{t('reports.stockValue')}</TableHead>
            <TableHead className={`${numeric} px-5`}>{t('reports.share')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {report.rows.map((row) => (
            <TableRow key={row.group}>
              <TableCell className="px-5 font-medium">{groupLabel(t, report, row.group)}</TableCell>
              <TableCell className={numeric}>{formatNumber(row.products)}</TableCell>
              <TableCell className={numeric}>{formatNumber(row.out_of_stock)}</TableCell>
              <TableCell className={numeric}>{formatNumber(row.stock)}</TableCell>
              <TableCell className={numeric}>{formatMoney(row.stock_value)}</TableCell>
              <TableCell className={`${numeric} px-5`}>{formatShare(shareOf(row, report))}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell className="px-5">{t('reports.total')}</TableCell>
            <TableCell className={numeric}>{formatNumber(report.totals.products)}</TableCell>
            <TableCell className={numeric}>{formatNumber(report.totals.out_of_stock)}</TableCell>
            <TableCell className={numeric}>{formatNumber(report.totals.stock)}</TableCell>
            <TableCell className={numeric}>{formatMoney(report.totals.stock_value)}</TableCell>
            <TableCell className={`${numeric} px-5`}>
              {formatShare(report.totals.stock_value ? 1 : 0)}
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </section>
  )
}

function ReportBody({ report }: { report: ProductReport }) {
  const { t } = useTranslation()
  if (report.totals.products === 0) {
    return (
      <div className="rounded-lg border bg-card">
        <EmptyState icon={SearchXIcon} title={t('table.noMatch')} hint={t('reports.emptyHint')} />
      </div>
    )
  }
  return (
    <>
      <RankedBars
        title={t('reports.chartTitle', { group: t(`reports.groups.${report.group_by}`).toLowerCase() })}
        labelHeader={t(`reports.groups.${report.group_by}`)}
        valueHeader={t('reports.stockValue')}
        rows={report.rows.map((row) => ({ label: groupLabel(t, report, row.group), value: row.stock_value }))}
        formatValue={formatCompact}
      />
      <ReportTable report={report} />
    </>
  )
}

/** The sample report: filters in the address, figures, a chart, a table with totals, export and print. */
export function ReportsPage() {
  const { t } = useTranslation()
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const { data: report, error, isPlaceholderData, refetch } = useProductReport(search)
  const update = (patch: ReportSearch) =>
    void navigate({ search: (previous) => ({ ...previous, ...patch }), replace: true })
  const period = periodLabel(t, search)
  // While the figures of a new filter load, the ones on screen still belong to the old one.
  const isCurrent = report !== undefined && !isPlaceholderData
  const hasPeriod = Boolean(search.created_from ?? search.created_to)

  return (
    <>
      <PageHeader title={t('reports.title')} description={period}>
        <Button
          variant="outline"
          className="print:hidden"
          disabled={!isCurrent}
          onClick={() => report && exportReport(t, report, period)}
        >
          <DownloadIcon />
          {t('reports.exportCsv')}
        </Button>
        <Button
          variant="outline"
          className="print:hidden"
          disabled={!isCurrent}
          onClick={() => window.print()}
        >
          <PrinterIcon />
          {t('reports.print')}
        </Button>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card px-4 py-2 print:hidden">
        <Select
          value={search.group_by ?? 'category'}
          onValueChange={(group_by) => update({ group_by: group_by as ReportSearch['group_by'] })}
        >
          <SelectTrigger size="sm" aria-label={t('reports.groupBy')}>
            <span className="text-muted-foreground">{t('reports.groupBy')}:</span>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {REPORT_GROUPS.map((group) => (
              <SelectItem key={group} value={group}>
                {t(`reports.groups.${group}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <PeriodFilter value={search} onChange={update} />
        {hasPeriod && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => update({ created_from: undefined, created_to: undefined })}
          >
            <XIcon />
            {t('table.clearFilters')}
          </Button>
        )}
      </div>

      {error ? (
        <div className="rounded-lg border bg-card">
          <EmptyState icon={TriangleAlertIcon} title={t('table.loadFailed')} hint={error.message}>
            <Button variant="outline" onClick={() => void refetch()}>
              {t('common.retry')}
            </Button>
          </EmptyState>
        </div>
      ) : (
        <div
          className={`space-y-5 transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}
          aria-busy={isPlaceholderData}
        >
          <Totals report={report} />
          {report ? <ReportBody report={report} /> : <Skeleton className="h-84" />}
        </div>
      )}
    </>
  )
}
