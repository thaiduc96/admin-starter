import { getRouteApi } from '@tanstack/react-router'
import type { TFunction } from 'i18next'
import { EyeIcon, PackageIcon, PencilIcon, PlusIcon, Trash2Icon, UploadIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { Product } from '@/api/types'
import { Can, useCan } from '@/app/auth'
import { useConfirm } from '@/components/confirm'
import { DataTable, type Column } from '@/components/data-table/data-table'
import { ExportMenu, ExportSelectedButton } from '@/components/data-table/export-menu'
import { CheckFilter, PeriodFilter, SelectFilter } from '@/components/data-table/filters'
import { NEW_RECORD, useListSearchUpdate, usePanels } from '@/components/data-table/list-search'
import { MoreFilters } from '@/components/data-table/more-filters'
import { RecordName } from '@/components/data-table/record-name'
import { RowMenu } from '@/components/data-table/row-menu'
import { useSelection } from '@/components/data-table/selection'
import { useListExport } from '@/components/data-table/use-list-export'
import { PageHeader } from '@/components/page-header'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { formatDate, formatMoney, formatNumber } from '@/lib/format'
import { useCloseOnError } from '@/lib/use-close-on-error'
import { useOpenRecord } from '@/lib/use-open-record'
import {
  PRODUCT_KEY,
  readProduct,
  useDeleteProducts,
  useExportProducts,
  useProducts,
  useStoredProduct,
} from './api'
import { ImportDialog, useViewTransfers } from './import-dialog'
import { PRODUCT_CATEGORIES, PRODUCT_STATUSES, STATUS_TONES } from './options'
import { ProductDetail } from './product-detail'
import { ProductForm } from './product-form'
import type { ProductListSearch } from './search'

const route = getRouteApi('/app/products')
const NO_FILTERS = {
  q: undefined,
  status: undefined,
  category: undefined,
  out_of_stock: undefined,
  sku: undefined,
  description: undefined,
  id: undefined,
  created_from: undefined,
  created_to: undefined,
}

const productColumns = (t: TFunction, onOpen: (id: string) => void): Column<Product>[] => [
  {
    id: 'name',
    header: t('products.name'),
    sortable: true,
    cell: ({ id, name, sku, image }) => (
      <RecordName
        name={name}
        note={sku}
        pictureUrl={image?.url}
        icon={PackageIcon}
        onOpen={() => onOpen(id)}
      />
    ),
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
    header: t('common.createdAt'),
    sortable: true,
    cell: ({ created_at }) => formatDate(created_at),
  },
  {
    id: 'updated_at',
    header: t('common.updatedAt'),
    hidden: true,
    cell: ({ updated_at }) => formatDate(updated_at),
  },
  { id: 'id', header: t('common.id'), hidden: true, cell: ({ id }) => id },
]

/** The form named by `?form=`, so a link can open it and the back button closes it. */
function ProductFormFromAddress({ form, onClose }: { form: string | undefined; onClose: () => void }) {
  const isNew = form === NEW_RECORD
  const canCreate = useCan('products.create')
  const canUpdate = useCan('products.update')
  const { data: product, error } = useStoredProduct(isNew || !canUpdate ? undefined : form)

  useCloseOnError(error, onClose)

  if (isNew) return canCreate ? <ProductForm onClose={onClose} /> : null
  return product && form ? <ProductForm key={product.id} product={product} onClose={onClose} /> : null
}

export function ProductsPage() {
  const { t } = useTranslation()
  const { view, form, ...search } = route.useSearch()
  const update = useListSearchUpdate<ProductListSearch>()
  const { openView, openForm, close } = usePanels()
  const confirm = useConfirm()
  const query = useProducts(search)
  const exportProducts = useExportProducts()
  const viewTransfers = useViewTransfers()
  const { ids: selected, setIds: setSelected, forget } = useSelection()
  const remove = useDeleteProducts((gone) => {
    forget(gone)
    if (view && gone.includes(view)) close()
  })
  const [isImporting, setIsImporting] = useState(false)
  const canUpdate = useCan('products.update')
  const canDelete = useCan('products.delete')
  const canExport = useCan('products.export')
  const columns = useMemo(() => productColumns(t, openView), [t, openView])
  const opened = useOpenRecord({
    id: view,
    listed: query.data?.data,
    queryKey: PRODUCT_KEY,
    read: readProduct,
    onClose: close,
  })

  const deleteProducts = async (ids: string[]) => {
    const question = {
      title: t('products.deleteTitle', { count: ids.length }),
      body: t('products.deleteBody'),
      confirmLabel: t('common.delete'),
    }
    if (!(await confirm(question))) return
    remove.mutate(ids, {
      onSuccess: (count) =>
        count > 0 ? toast.success(t('products.deleted', { count })) : toast.info(t('table.alreadyDeleted')),
    })
  }

  const list = useListExport({
    search,
    rows: query.data?.data,
    selected,
    isPending: exportProducts.isPending,
    start: (filters, ids) =>
      exportProducts.mutate(
        { ...filters, ids },
        { onSuccess: () => toast.success(t('products.exportStarted'), { action: viewTransfers }) },
      ),
  })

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
          <ExportMenu list={list} />
        </Can>
        <Can permission="products.create">
          <Button onClick={() => openForm(NEW_RECORD)}>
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
            <PeriodFilter
              label={t('common.createdAt')}
              value={{ from: search.created_from, to: search.created_to }}
              onChange={({ from, to }) => update({ created_from: from, created_to: to })}
            />
            <CheckFilter
              label={t('products.outOfStock')}
              isOn={search.out_of_stock === true}
              onChange={(isOn) => update({ out_of_stock: isOn || undefined })}
            />
            <MoreFilters
              fields={[
                { key: 'sku', label: t('products.sku') },
                { key: 'description', label: t('products.description') },
                { key: 'id', label: t('common.id') },
              ]}
              values={search}
              onChange={update}
            />
          </>
        }
        selection={
          canExport || canDelete
            ? {
                ids: selected,
                onChange: setSelected,
                actions: (
                  <>
                    {canExport && <ExportSelectedButton list={list} />}
                    {canDelete && (
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={remove.isPending}
                        onClick={() => void deleteProducts([...selected])}
                      >
                        <Trash2Icon />
                        {t('common.delete')}
                      </Button>
                    )}
                  </>
                ),
              }
            : undefined
        }
        rowActions={({ id, name }) => (
          <RowMenu label={name}>
            <DropdownMenuItem onSelect={() => openView(id)}>
              <EyeIcon />
              {t('common.detail')}
            </DropdownMenuItem>
            {canUpdate && (
              <DropdownMenuItem onSelect={() => openForm(id)}>
                <PencilIcon />
                {t('common.edit')}
              </DropdownMenuItem>
            )}
            {canDelete && (
              <DropdownMenuItem variant="destructive" onSelect={() => void deleteProducts([id])}>
                <Trash2Icon />
                {t('common.delete')}
              </DropdownMenuItem>
            )}
          </RowMenu>
        )}
      />

      {opened && (
        <ProductDetail
          product={opened}
          onEdit={() => openForm(opened.id)}
          onDelete={() => void deleteProducts([opened.id])}
          onClose={close}
        />
      )}
      <ProductFormFromAddress form={form} onClose={close} />
      {isImporting && <ImportDialog onClose={() => setIsImporting(false)} />}
    </>
  )
}
