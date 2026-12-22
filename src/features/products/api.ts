import { keepPreviousData, useMutation, useQuery, useQueryClient, type Query } from '@tanstack/react-query'
import { api, multipart, unwrap } from '@/api/client'
import type { Product, ProductInput, StoredFile } from '@/api/types'
import { uploadImage } from '@/api/upload'
import { deleteInBatches } from '@/components/data-table/selection'
import { READ_FOR_FORM } from '@/lib/read-for-form'
import type { ImageValue } from '@/components/form/image-value'
import type { ProductListSearch } from './search'

const PRODUCTS_KEY = ['products']
export const PRODUCT_KEY = [...PRODUCTS_KEY, 'one']
const TRANSFERS_KEY = ['transfers']

export const useProducts = (query: ProductListSearch) =>
  useQuery({
    queryKey: [...PRODUCTS_KEY, 'list', query],
    queryFn: () => unwrap(api.GET('/products', { params: { query } })),
    placeholderData: keepPreviousData,
  })

export const readProduct = async (id: string) =>
  (await unwrap(api.GET('/products/{id}', { params: { path: { id } } }))).data

export const useStoredProduct = (id: string | undefined) =>
  useQuery({
    queryKey: ['stored-product', id],
    enabled: id !== undefined,
    queryFn: () => readProduct(id ?? ''),
    ...READ_FOR_FORM,
  })

/** Reads again what a product change shows up in. The products that are gone are not asked for, but forgotten. */
function useRefresh() {
  const queryClient = useQueryClient()
  return async (gone: readonly string[] = []) => {
    const isGone = ({ queryKey: [, kind, id] }: Query) => kind === 'one' && gone.includes(String(id))
    await Promise.all(
      [PRODUCTS_KEY, ['dashboard'], ['activity']].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey, predicate: (query) => !isGone(query) }),
      ),
    )
    // Not before: details that are still closing would read their record again.
    queryClient.removeQueries({ queryKey: PRODUCT_KEY, predicate: isGone })
  }
}

/** What the form holds: the fields of the contract, with a new picture not uploaded yet. */
export type ProductChange = Omit<ProductInput, 'image_id' | 'seen_updated_at'> & { image: ImageValue }

async function imageIdOf({ file, isRemoved }: ImageValue, current: StoredFile | null | undefined) {
  if (file) return (await uploadImage(file)).id
  return isRemoved ? null : (current?.id ?? null)
}

/** Creates a product, or changes the given one. */
export function useSaveProduct(product: Product | undefined) {
  const refresh = useRefresh()
  return useMutation({
    meta: { showsFieldErrors: true },
    mutationFn: async ({ image, ...fields }: ProductChange) => {
      const image_id = await imageIdOf(image, product?.image)
      const body = { ...fields, image_id, seen_updated_at: product?.updated_at }
      return unwrap(
        product
          ? api.PUT('/products/{id}', { params: { path: { id: product.id } }, body })
          : api.POST('/products', { body }),
      )
    },
    onSuccess: () => refresh(),
  })
}

/** `onDeleted` hears of each batch, before the lists are read again. */
export function useDeleteProducts(onDeleted: (ids: string[]) => void) {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (ids: string[]) =>
      deleteInBatches(
        ids,
        (batch) => unwrap(api.POST('/products/bulk-delete', { body: { ids: batch } })),
        onDeleted,
      ),
    // Also after a failure: the batches before it are gone.
    onSettled: (_count, _error, ids) => refresh(ids),
  })
}

export function useImportProducts() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { showsOwnError: true },
    mutationFn: (file: File) => unwrap(api.POST('/products/import', multipart({ file }))),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: TRANSFERS_KEY }),
  })
}

type ProductExport = ProductListSearch & { ids?: string[] }

/** Exports the products of a filtered list, or only the given ones. */
export function useExportProducts() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ page: _page, per_page: _perPage, sort: _sort, ...body }: ProductExport) =>
      unwrap(api.POST('/products/export', { body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: TRANSFERS_KEY }),
  })
}
