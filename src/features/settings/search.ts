import { z } from 'zod'

export const settingsSearchSchema = z.object({
  /** The open tab; the profile when it is left out. */
  tab: z.enum(['appearance', 'security']).optional().catch(undefined),
})
export type SettingsTab = NonNullable<z.infer<typeof settingsSearchSchema>['tab']>
