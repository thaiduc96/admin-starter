import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api, unwrap } from '@/api/client'
import type { ReportSearch } from './search'

export const useProductReport = (query: ReportSearch) =>
  useQuery({
    queryKey: ['reports', 'products', query],
    queryFn: () => unwrap(api.GET('/reports/products', { params: { query } })),
    placeholderData: keepPreviousData,
  })
