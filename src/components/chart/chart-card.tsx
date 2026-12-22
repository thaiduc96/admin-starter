import { ChartColumnIcon, TableIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatNumber } from '@/lib/format'

interface ChartCardProps {
  title: string
  labelHeader: string
  valueHeader: string
  rows: { label: string; value: number }[]
  /** How the table writes a value; a plain number by default. */
  formatValue?: (value: number) => string
  children: ReactNode
}

/** A chart with the same figures as a table, for screen readers and for exact values. */
export function ChartCard({
  title,
  labelHeader,
  valueHeader,
  rows,
  formatValue = formatNumber,
  children,
}: ChartCardProps) {
  const { t } = useTranslation()
  const [isTable, setIsTable] = useState(false)
  return (
    <section className="flex min-w-0 flex-col rounded-lg border bg-card">
      <div className="flex items-center justify-between gap-2 px-5 pt-4">
        <h2 className="font-semibold">{title}</h2>
        <Button
          variant="ghost"
          size="icon-sm"
          className="print:hidden"
          aria-label={`${title}: ${isTable ? t('chart.showChart') : t('chart.showTable')}`}
          onClick={() => setIsTable(!isTable)}
        >
          {isTable ? <ChartColumnIcon /> : <TableIcon />}
        </Button>
      </div>
      <div className="h-72 px-5 pt-3 pb-4">
        {isTable ? (
          <div className="h-full overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{labelHeader}</TableHead>
                  <TableHead className="text-right">{valueHeader}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.label}>
                    <TableCell>{row.label}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatValue(row.value)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  )
}
