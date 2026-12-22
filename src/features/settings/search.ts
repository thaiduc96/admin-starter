import { z } from 'zod'

export const settingsSearchSchema = z.object({
  tab: z.enum(['profile', 'appearance', 'security']).optional().catch(undefined),
})
export type SettingsTab = NonNullable<z.infer<typeof settingsSearchSchema>['tab']>
