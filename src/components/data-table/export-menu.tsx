import { ChevronDownIcon, DownloadIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { ListExport } from './use-list-export'

/** Saves a list as a file, whole or only the page on screen. */
export function ExportMenu({ list }: { list: ListExport }) {
  const { t } = useTranslation()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={list.isPending}>
          <DownloadIcon />
          {t('table.export')}
          <ChevronDownIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={list.exportAll}>{t('table.exportAll')}</DropdownMenuItem>
        <DropdownMenuItem disabled={!list.hasRows} onSelect={list.exportPage}>
          {t('table.exportPage')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The same for the ticked rows, in the bar over the table. */
export function ExportSelectedButton({ list }: { list: ListExport }) {
  const { t } = useTranslation()
  return (
    <Button variant="outline" size="sm" disabled={list.isPending} onClick={list.exportSelected}>
      <DownloadIcon />
      {t('table.exportSelected')}
    </Button>
  )
}
