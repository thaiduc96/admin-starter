import { z } from 'zod'
import {
  listSearchSchema,
  optionalFlag,
  optionalText,
  panelSearchSchema,
  periodSearchSchema,
} from '@/components/data-table/list-search'
import { PRODUCT_CATEGORIES, PRODUCT_STATUSES } from './options'

export const productSearchSchema = listSearchSchema
  .extend(periodSearchSchema.shape)
  .extend(panelSearchSchema.shape)
  .extend({
    status: z.enum(PRODUCT_STATUSES).optional().catch(undefined),
    category: z.enum(PRODUCT_CATEGORIES).optional().catch(undefined),
    out_of_stock: optionalFlag,
    sku: optionalText,
    description: optionalText,
    id: optionalText,
  })

export type ProductSearch = z.infer<typeof productSearchSchema>
/** What the list asks the API for: everything but the panel that lies over it. */
export type ProductListSearch = Omit<ProductSearch, 'view' | 'form'>
