/** Safari cancels a download whose address is revoked right after the click. */
const KEEP_ADDRESS_MS = 60_000

/** Saves a downloaded body as a file, so a refused download shows a message instead of an error page. */
export function saveAs(content: Blob, fileName: string) {
  const address = URL.createObjectURL(content)
  const link = document.createElement('a')
  link.href = address
  link.download = fileName
  link.click()
  setTimeout(() => URL.revokeObjectURL(address), KEEP_ADDRESS_MS)
}
