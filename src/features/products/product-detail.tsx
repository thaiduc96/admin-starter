import { PencilIcon, Trash2Icon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { Product } from '@/api/types'
import { Can } from '@/app/auth'
import { CopyButton } from '@/components/copy-button'
import { DetailSheet, Facts } from '@/components/detail-sheet'
import { Picture } from '@/components/picture'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { formatDateTime, formatMoney, formatNumber, orDash } from '@/lib/format'
import { STATUS_TONES } from './options'

interface ProductDetailProps {
  product: Product
  onEdit: () => void
  onDelete: () => void
  onClose: () => void
}

/** The sample of a record that can be read without its form. */
export function ProductDetail({ product, onEdit, onDelete, onClose }: ProductDetailProps) {
  const { t } = useTranslation()
  const { sku, status } = product
  return (
    <DetailSheet
      title={product.name}
      description={t(`products.categories.${product.category}`)}
      onClose={onClose}
      footer={
        <>
          <Can permission="products.delete">
            <Button variant="outline" className="text-destructive" onClick={onDelete}>
              <Trash2Icon />
              {t('common.delete')}
            </Button>
          </Can>
          <Can permission="products.update">
            <Button onClick={onEdit}>
              <PencilIcon />
              {t('common.edit')}
            </Button>
          </Can>
        </>
      }
    >
      {product.image && (
        <Picture
          url={product.image.url}
          alt={t('products.image')}
          className="h-48 w-full border object-contain"
        />
      )}
      <Facts
        items={[
          [
            t('products.sku'),
            <span key="sku" className="flex items-center gap-1">
              {sku}
              <CopyButton text={sku} label={`${t('common.copy')}: ${sku}`} />
            </span>,
          ],
          [
            t('products.status'),
            <StatusBadge key="status" tone={STATUS_TONES[status]}>
              {t(`products.statuses.${status}`)}
            </StatusBadge>,
          ],
          [t('products.price'), formatMoney(product.price)],
          [t('products.stock'), formatNumber(product.stock)],
          [t('products.description'), orDash(product.description)],
          [t('common.createdAt'), formatDateTime(product.created_at)],
          [t('common.updatedAt'), formatDateTime(product.updated_at)],
        ]}
      />
    </DetailSheet>
  )
}
