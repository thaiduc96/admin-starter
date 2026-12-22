import { z } from 'zod'
import type { ProductReportGroup } from '@/api/types'
import { periodSearchSchema } from '@/components/data-table/list-search'

export const REPORT_GROUPS = ['category', 'status'] as const satisfies readonly ProductReportGroup[]

export const reportSearchSchema = periodSearchSchema.extend({
  group_by: z.enum(REPORT_GROUPS).optional().catch(undefined),
})
export type ReportSearch = z.infer<typeof reportSearchSchema>
