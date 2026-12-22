import { z } from 'zod'
import type { ActivityAction } from '@/api/types'
import type { Tone } from '@/components/status-badge'
import { listSearchSchema, periodSearchSchema } from '@/components/data-table/list-search'

export const ACTIVITY_ACTIONS = [
  'created',
  'updated',
  'deleted',
  'imported',
  'exported',
  'signed_in',
] as const satisfies readonly ActivityAction[]
export const ACTION_TONES: Record<ActivityAction, Tone> = {
  created: 'success',
  updated: 'info',
  deleted: 'danger',
  imported: 'info',
  exported: 'neutral',
  signed_in: 'neutral',
}

export const activitySearchSchema = listSearchSchema.extend(periodSearchSchema.shape).extend({
  action: z.enum(ACTIVITY_ACTIONS).optional().catch(undefined),
  /** The id of the entry whose details are open. */
  entry: z.coerce.string().optional().catch(undefined),
})
export type ActivitySearch = z.infer<typeof activitySearchSchema>
