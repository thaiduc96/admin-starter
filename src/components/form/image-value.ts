import type { TFunction } from 'i18next'
import { z } from 'zod'
import { checkImage } from '@/lib/file-checks'

/** What a form does to the picture of a record: nothing, a new file in its place, or none at all. */
export interface ImageValue {
  file: File | null
  isRemoved: boolean
}

export const UNCHANGED_IMAGE: ImageValue = { file: null, isRemoved: false }

/** A file that fails the check stays in the field with its message, so the form is not sent without it. */
export const imageSchema = (t: TFunction) =>
  z.custom<ImageValue>().superRefine(({ file }, context) => {
    const problem = file && checkImage(file, t)
    if (problem) context.addIssue({ code: 'custom', message: problem })
  })
