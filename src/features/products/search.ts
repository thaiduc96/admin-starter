import { z } from 'zod'
import { listSearchSchema, periodSearchSchema } from '@/components/data-table/list-search'
import { PRODUCT_CATEGORIES, PRODUCT_STATUSES } from './options'

export const productSearchSchema = listSearchSchema.extend(periodSearchSchema.shape).extend({
  status: z.enum(PRODUCT_STATUSES).optional().catch(undefined),
  category: z.enum(PRODUCT_CATEGORIES).optional().catch(undefined),
  /** The open form: `new`, or the id of the product being edited. */
  form: z.coerce.string().optional().catch(undefined),
})

export type ProductSearch = z.infer<typeof productSearchSchema>
