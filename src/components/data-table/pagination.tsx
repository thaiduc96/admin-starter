import { ChevronLeftIcon, ChevronRightIcon, ChevronsLeftIcon, ChevronsRightIcon } from 'lucide-react'
import { useEffect, useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { PageMeta } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatNumber } from '@/lib/format'
import { PAGE_SIZES } from './list-search'

type PageSize = (typeof PAGE_SIZES)[number]

interface PaginationProps {
  meta: PageMeta
  onPageChange: (page: number) => void
  onPageSizeChange: (size: PageSize) => void
}

/** Goes back to the last page when the one asked for no longer exists, e.g. after its rows were deleted. */
export function useLastPageWhenBeyond(
  meta: PageMeta | undefined,
  isStale: boolean,
  onPageChange: (page: number) => void,
) {
  const lastPage = meta ? Math.max(1, Math.ceil(meta.total / meta.per_page)) : undefined
  const isBeyond = !isStale && meta !== undefined && lastPage !== undefined && meta.page > lastPage
  useEffect(() => {
    if (isBeyond) onPageChange(lastPage)
  }, [isBeyond, lastPage, onPageChange])
}

export function Pagination({
  meta: { page, per_page, total },
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const { t } = useTranslation()
  const pageSizeLabelId = useId()
  const lastPage = Math.max(1, Math.ceil(total / per_page))
  const from = Math.min((page - 1) * per_page + 1, total)
  const to = Math.min(page * per_page, total)
  const buttons = [
    { label: t('table.first'), icon: ChevronsLeftIcon, target: 1, disabled: page <= 1 },
    { label: t('table.previous'), icon: ChevronLeftIcon, target: page - 1, disabled: page <= 1 },
    { label: t('table.next'), icon: ChevronRightIcon, target: page + 1, disabled: page >= lastPage },
    { label: t('table.last'), icon: ChevronsRightIcon, target: lastPage, disabled: page >= lastPage },
  ]

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-2 text-muted-foreground">
      <span className="tabular-nums">
        {t('table.range', { from: formatNumber(from), to: formatNumber(to), total: formatNumber(total) })}
      </span>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center gap-2">
          <span id={pageSizeLabelId}>{t('table.perPage')}</span>
          <Select
            value={String(per_page)}
            onValueChange={(value) => onPageSizeChange(Number(value) as PageSize)}
          >
            <SelectTrigger size="sm" aria-labelledby={pageSizeLabelId}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZES.map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-1">
          {buttons.map(({ label, icon: Icon, target, disabled }) => (
            <Button
              key={label}
              variant="outline"
              size="icon-sm"
              aria-label={label}
              disabled={disabled}
              onClick={() => onPageChange(target)}
            >
              <Icon />
            </Button>
          ))}
        </div>
      </div>
    </div>
  )
}
