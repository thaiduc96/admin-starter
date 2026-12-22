import { api, multipart, unwrap } from './client'
import type { StoredFile } from './types'

const uploaded = new WeakMap<File, StoredFile>()

/**
 * Stores an image and gives the id a record refers to it by. Check it with `checkImage` first. The same
 * file is sent once: a form that was refused sends its picture again with every attempt.
 */
export async function uploadImage(file: File): Promise<StoredFile> {
  const stored = uploaded.get(file) ?? (await unwrap(api.POST('/files', multipart({ file })))).data
  uploaded.set(file, stored)
  return stored
}
