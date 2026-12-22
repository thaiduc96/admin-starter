import { getRouteApi } from '@tanstack/react-router'
import type { TFunction } from 'i18next'
import { DownloadIcon, ImageIcon, PencilIcon, PlusIcon, Trash2Icon, UploadIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { Product } from '@/api/types'
import { Can, useCan } from '@/app/auth'
import { useConfirm } from '@/components/confirm'
import { DataTable, type Column } from '@/components/data-table/data-table'
import { PeriodFilter, SelectFilter } from '@/components/data-table/filters'
import { useListSearchUpdate } from '@/components/data-table/list-search'
import { RowMenu } from '@/components/data-table/row-menu'
import { PageHeader } from '@/components/page-header'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { formatDate, formatMoney, formatNumber } from '@/lib/format'
import { useCloseOnError } from '@/lib/use-close-on-error'
import { useDeleteProducts, useExportProducts, useProduct, useProducts } from './api'
import { ImportDialog, useViewTransfers } from './import-dialog'
import { PRODUCT_CATEGORIES, PRODUCT_STATUSES, STATUS_TONES } from './options'
import { ProductForm } from './product-form'
import type { ProductSearch } from './search'

const route = getRouteApi('/app/products')
const NOTHING: ReadonlySet<string> = new Set()
const NO_FILTERS = {
  q: undefined,
  status: undefined,
  category: undefined,
  created_from: undefined,
  created_to: undefined,
}

function ProductName({ product }: { product: Product }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted text-muted-foreground">
        {product.image ? (
          <img src={product.image.url} alt="" className="size-full object-cover" />
        ) : (
          <ImageIcon className="size-4" aria-hidden />
        )}
      </span>
      <div className="min-w-0">
        <p className="max-w-72 truncate font-medium" title={product.name}>
          {product.name}
        </p>
        <p className="text-xs text-muted-foreground">{product.sku}</p>
      </div>
    </div>
  )
}

const productColumns = (t: TFunction): Column<Product>[] => [
  {
    id: 'name',
    header: t('products.name'),
    sortable: true,
    cell: (product) => <ProductName product={product} />,
  },
  {
    id: 'category',
    header: t('products.category'),
    cell: ({ category }) => t(`products.categories.${category}`),
  },
  {
    id: 'status',
    header: t('products.status'),
    cell: ({ status }) => (
      <StatusBadge tone={STATUS_TONES[status]}>{t(`products.statuses.${status}`)}</StatusBadge>
    ),
  },
  {
    id: 'price',
    header: t('products.price'),
    sortable: true,
    align: 'right',
    cell: ({ price }) => formatMoney(price),
  },
  {
    id: 'stock',
    header: t('products.stock'),
    sortable: true,
    align: 'right',
    cell: ({ stock }) => (
      <span className={stock === 0 ? 'font-medium text-danger' : undefined}>{formatNumber(stock)}</span>
    ),
  },
  {
    id: 'created_at',
    header: t('products.createdAt'),
    sortable: true,
    cell: ({ created_at }) => formatDate(created_at),
  },
  {
    id: 'updated_at',
    header: t('products.updatedAt'),
    hidden: true,
    cell: ({ updated_at }) => formatDate(updated_at),
  },
]

/** The form named by `?form=`, so a link can open it and the back button closes it. */
function ProductFormFromAddress({
  form,
  onClose,
  onMissing,
}: {
  form: string | undefined
  onClose: () => void
  /** Replaces the address, so the back button does not return to a product that is gone. */
  onMissing: () => void
}) {
  const isNew = form === 'new'
  const canCreate = useCan('products.create')
  const canUpdate = useCan('products.update')
  const { data: product, error } = useProduct(isNew || !canUpdate ? undefined : form)

  useCloseOnError(error, onMissing)

  if (isNew) return canCreate ? <ProductForm onClose={onClose} /> : null
  return product && form ? <ProductForm key={product.id} product={product} onClose={onClose} /> : null
}

export function ProductsPage() {
  const { t } = useTranslation()
  const { form, ...search } = route.useSearch()
  const navigate = route.useNavigate()
  const update = useListSearchUpdate<ProductSearch>()
  const confirm = useConfirm()
  const query = useProducts(search)
  const remove = useDeleteProducts()
  const exportProducts = useExportProducts()
  const viewTransfers = useViewTransfers()
  const [selected, setSelected] = useState(NOTHING)
  const [isImporting, setIsImporting] = useState(false)
  const canUpdate = useCan('products.update')
  const canDelete = useCan('products.delete')
  const columns = useMemo(() => productColumns(t), [t])

  const { openForm, closeForm, dropForm } = useMemo(() => {
    const setForm = (next: string | undefined, replace = false) =>
      void navigate({ search: (previous) => ({ ...previous, form: next }), replace })
    return {
      openForm: (next: string) => setForm(next),
      closeForm: () => setForm(undefined),
      dropForm: () => setForm(undefined, true),
    }
  }, [navigate])

  const deleteProducts = async (ids: string[]) => {
    const question = {
      title: t('products.deleteTitle', { count: ids.length }),
      body: t('products.deleteBody'),
      confirmLabel: t('common.delete'),
    }
    if (!(await confirm(question))) return
    remove.mutate(ids, {
      onSuccess: ({ deleted }) => {
        toast.success(t('products.deleted', { count: deleted }))
        setSelected(new Set([...selected].filter((id) => !ids.includes(id))))
      },
    })
  }

  const startExport = () => {
    const { q, status, category, created_from, created_to } = search
    exportProducts.mutate(
      { q, status, category, created_from, created_to },
      {
        onSuccess: () => toast.success(t('products.exportStarted'), { action: viewTransfers }),
      },
    )
  }

  return (
    <>
      <PageHeader title={t('products.title')} description={t('products.subtitle')}>
        <Can permission="products.import">
          <Button variant="outline" onClick={() => setIsImporting(true)}>
            <UploadIcon />
            {t('products.import')}
          </Button>
        </Can>
        <Can permission="products.export">
          <Button variant="outline" disabled={exportProducts.isPending} onClick={startExport}>
            <DownloadIcon />
            {t('products.export')}
          </Button>
        </Can>
        <Can permission="products.create">
          <Button onClick={() => openForm('new')}>
            <PlusIcon />
            {t('products.create')}
          </Button>
        </Can>
      </PageHeader>

      <DataTable
        name="products"
        columns={columns}
        query={query}
        search={search}
        onSearchChange={update}
        onClearFilters={() => update(NO_FILTERS)}
        searchPlaceholder={t('products.searchHint')}
        filters={
          <>
            <SelectFilter
              label={t('products.status')}
              value={search.status}
              onChange={(status) => update({ status })}
              options={PRODUCT_STATUSES.map((value) => ({ value, label: t(`products.statuses.${value}`) }))}
            />
            <SelectFilter
              label={t('products.category')}
              value={search.category}
              onChange={(category) => update({ category })}
              options={PRODUCT_CATEGORIES.map((value) => ({
                value,
                label: t(`products.categories.${value}`),
              }))}
            />
            <PeriodFilter value={search} onChange={update} />
          </>
        }
        selection={
          canDelete
            ? {
                ids: selected,
                onChange: setSelected,
                actions: (
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={remove.isPending}
                    onClick={() => void deleteProducts([...selected])}
                  >
                    <Trash2Icon />
                    {t('common.delete')}
                  </Button>
                ),
              }
            : undefined
        }
        rowActions={
          canUpdate || canDelete
            ? (product) => (
                <RowMenu label={product.name}>
                  {canUpdate && (
                    <DropdownMenuItem onSelect={() => openForm(product.id)}>
                      <PencilIcon />
                      {t('common.edit')}
                    </DropdownMenuItem>
                  )}
                  {canDelete && (
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() => void deleteProducts([product.id])}
                    >
                      <Trash2Icon />
                      {t('common.delete')}
                    </DropdownMenuItem>
                  )}
                </RowMenu>
              )
            : undefined
        }
      />

      <ProductFormFromAddress form={form} onClose={closeForm} onMissing={dropForm} />
      {isImporting && <ImportDialog onClose={() => setIsImporting(false)} />}
    </>
  )
}
