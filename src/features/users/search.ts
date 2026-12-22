import { z } from 'zod'
import { listSearchSchema } from '@/components/data-table/list-search'

export const USER_STATUSES = ['active', 'locked'] as const

export const userSearchSchema = listSearchSchema.extend({
  role_id: z.coerce.string().optional().catch(undefined),
  status: z.enum(USER_STATUSES).optional().catch(undefined),
})
export type UserSearch = z.infer<typeof userSearchSchema>
