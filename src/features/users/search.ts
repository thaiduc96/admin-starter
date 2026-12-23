import { z } from 'zod'
import { listSearchSchema, optionalText } from '@/components/data-table/list-search'

export const USER_STATUSES = ['active', 'locked'] as const

export const userSearchSchema = listSearchSchema.extend({
  role_id: optionalText,
  status: z.enum(USER_STATUSES).optional().catch(undefined),
  email: optionalText,
  id: optionalText,
})
export type UserSearch = z.infer<typeof userSearchSchema>
