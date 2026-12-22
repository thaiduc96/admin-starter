import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, fileForm, unwrap } from '@/api/client'
import type { ProductCategory, ProductInput, ProductStatus } from '@/api/types'
import type { ListSearch } from '@/components/data-table/list-search'

export interface ProductFilters {
  q?: string
  status?: ProductStatus
  category?: ProductCategory
  created_from?: string
  created_to?: string
}

/** The most ids the contract takes in one bulk delete. */
const DELETE_AT_ONCE = 100

const PRODUCTS_KEY = ['products']
export const TRANSFERS_KEY = ['transfers']

export const useProducts = (query: ListSearch & ProductFilters) =>
  useQuery({
    queryKey: [...PRODUCTS_KEY, query],
    queryFn: () => unwrap(api.GET('/products', { params: { query } })),
    placeholderData: keepPreviousData,
  })

export const useProduct = (id: string | undefined) =>
  useQuery({
    queryKey: ['product', id],
    enabled: id !== undefined,
    // A form must start from what is stored now, never from an older copy.
    gcTime: 0,
    staleTime: Infinity,
    queryFn: async () =>
      (await unwrap(api.GET('/products/{id}', { params: { path: { id: id ?? '' } } }))).data,
  })

/** What a product change shows up in. */
function useRefresh() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all(
      [PRODUCTS_KEY, ['dashboard'], ['activity']].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    )
}

export function useSaveProduct(id: string | undefined) {
  const refresh = useRefresh()
  return useMutation({
    meta: { showsFieldErrors: true },
    mutationFn: (body: ProductInput) =>
      unwrap(
        id === undefined
          ? api.POST('/products', { body })
          : api.PUT('/products/{id}', { params: { path: { id } }, body }),
      ),
    onSuccess: refresh,
  })
}

/** `onDeleted` hears of each batch, so a failure halfway does not leave deleted products selected. */
export function useDeleteProducts(onDeleted: (ids: string[]) => void) {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: async (ids: string[]) => {
      let deleted = 0
      for (let start = 0; start < ids.length; start += DELETE_AT_ONCE) {
        const batch = ids.slice(start, start + DELETE_AT_ONCE)
        deleted += (await unwrap(api.POST('/products/bulk-delete', { body: { ids: batch } }))).deleted
        onDeleted(batch)
      }
      return { deleted }
    },
    // Also after a failure: the batches before it are gone.
    onSettled: refresh,
  })
}

export function useImportProducts() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { showsOwnError: true },
    mutationFn: (file: File) => unwrap(api.POST('/products/import', fileForm(file))),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: TRANSFERS_KEY }),
  })
}

export function useExportProducts() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: ProductFilters) => unwrap(api.POST('/products/export', { body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: TRANSFERS_KEY }),
  })
}
