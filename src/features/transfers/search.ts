import { z } from 'zod'
import type { TransferStatus, TransferType } from '@/api/types'
import { listSearchSchema } from '@/components/data-table/list-search'

export const TRANSFER_TYPES = ['import', 'export'] as const satisfies readonly TransferType[]
export const TRANSFER_STATUSES = [
  'queued',
  'running',
  'completed',
  'failed',
] as const satisfies readonly TransferStatus[]

export const transferSearchSchema = listSearchSchema.extend({
  type: z.enum(TRANSFER_TYPES).optional().catch(undefined),
  status: z.enum(TRANSFER_STATUSES).optional().catch(undefined),
})
export type TransferSearch = z.infer<typeof transferSearchSchema>
