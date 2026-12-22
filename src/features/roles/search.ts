import { z } from 'zod'

/** The value of `?form=` that opens an empty form. */
export const NEW_ROLE = 'new'

export const roleSearchSchema = z.object({
  /** The open form: `new`, or the id of the role being edited. */
  form: z.coerce.string().optional().catch(undefined),
})
