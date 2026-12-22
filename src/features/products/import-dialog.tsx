import { useNavigate } from '@tanstack/react-router'
import { Loader2Icon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ApiError } from '@/api/client'
import { Field } from '@/components/form/field'
import { FileDrop } from '@/components/form/file-drop'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useImportProducts } from './api'

/** A button for a toast. Not a <Link>: toasts are drawn outside the router. */
export function useViewTransfers() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  return { label: t('products.viewTransfers'), onClick: () => void navigate({ to: '/transfers' }) }
}

export function ImportDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation()
  const [file, setFile] = useState<File>()
  const importProducts = useImportProducts()
  const viewTransfers = useViewTransfers()
  const { error } = importProducts
  const message = error instanceof ApiError ? (error.fields.file?.join(' ') ?? error.message) : error?.message

  const start = (picked: File) =>
    importProducts.mutate(picked, {
      onSuccess: () => {
        toast.success(t('products.importStarted'), { action: viewTransfers })
        onClose()
      },
    })

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('products.importTitle')}</DialogTitle>
          <DialogDescription>{t('products.importBody')}</DialogDescription>
        </DialogHeader>
        <Field label={t('transfers.file')} error={message}>
          {(control) => (
            <FileDrop
              {...control}
              accept=".xlsx,.csv"
              hint=".xlsx, .csv"
              fileName={file?.name}
              onPick={(picked) => {
                importProducts.reset()
                setFile(picked)
              }}
            />
          )}
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button disabled={!file || importProducts.isPending} onClick={() => file && start(file)}>
            {importProducts.isPending && <Loader2Icon className="animate-spin" />}
            {t('products.import')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
