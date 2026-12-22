import i18n from '@/app/i18n'
import { api, fileForm, unwrap } from './client'
import type { StoredFile } from './types'

const MAX_IMAGE_MEGABYTES = 5

/** Stores an image and gives the id a record refers to it by. Refuses a too large one before sending it. */
export async function uploadImage(file: File): Promise<StoredFile> {
  if (file.size > MAX_IMAGE_MEGABYTES * 1024 * 1024)
    throw new Error(i18n.t('upload.tooLarge', { size: MAX_IMAGE_MEGABYTES }))
  return (await unwrap(api.POST('/files', fileForm(file)))).data
}

export const IMAGE_TYPES = 'image/png,image/jpeg,image/webp'
