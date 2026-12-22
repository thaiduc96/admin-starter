import { z } from 'zod'
import { listSearchSchema } from '@/components/data-table/list-search'

export const notificationSearchSchema = listSearchSchema.pick({ page: true, per_page: true }).extend({
  /** true shows only what was not read yet. */
  unread: z.literal(true).optional().catch(undefined),
})
export type NotificationSearch = z.infer<typeof notificationSearchSchema>
