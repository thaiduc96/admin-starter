import { z } from 'zod'
import type { ActivityAction } from '@/api/types'
import type { Tone } from '@/components/status-badge'
import {
  listSearchSchema,
  optionalText,
  panelSearchSchema,
  periodSearchSchema,
} from '@/components/data-table/list-search'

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

export const activitySearchSchema = listSearchSchema
  .extend(periodSearchSchema.shape)
  .extend(panelSearchSchema.pick({ view: true }).shape)
  .extend({
    action: z.enum(ACTIVITY_ACTIONS).optional().catch(undefined),
    /** Comes with a link from the list of users. */
    user_id: optionalText,
    ip: optionalText,
    id: optionalText,
  })
export type ActivityListSearch = Omit<z.infer<typeof activitySearchSchema>, 'view'>
