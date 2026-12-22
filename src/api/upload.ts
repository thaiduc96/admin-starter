import { api, multipart, unwrap } from './client'
import type { StoredFile } from './types'

/** Stores an image and gives the id a record refers to it by. Check it with `checkImage` first. */
export const uploadImage = async (file: File): Promise<StoredFile> =>
  (await unwrap(api.POST('/files', multipart({ file })))).data
