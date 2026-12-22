import type { TFunction } from 'i18next'

/** What is wrong with a file, in words for the user, or undefined when it may be sent. */
export type FileCheck = (file: File, t: TFunction) => string | undefined

/**
 * What the server takes. Checked before sending too, so nobody waits for an upload that will be refused.
 * `accept` alone is not enough: it filters the file picker, not a file that is dropped.
 */
const MAX_IMAGE_MEGABYTES = 5
const MAX_SHEET_MEGABYTES = 20
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp']

export const IMAGE_ACCEPT = IMAGE_TYPES.join()
export const SHEET_ACCEPT = '.xlsx,.csv'

const checkSize = (file: File, megabytes: number, t: TFunction) =>
  file.size > megabytes * 1024 * 1024 ? t('upload.tooLarge', { size: megabytes }) : undefined

export const checkImage: FileCheck = (file, t) =>
  IMAGE_TYPES.includes(file.type) ? checkSize(file, MAX_IMAGE_MEGABYTES, t) : t('upload.notImage')

export const checkSheet: FileCheck = (file, t) =>
  /\.(xlsx|csv)$/i.test(file.name) ? checkSize(file, MAX_SHEET_MEGABYTES, t) : t('upload.notSheet')
