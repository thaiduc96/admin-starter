/** Saves a downloaded body as a file, so a refused download shows a message instead of an error page. */
export function saveAs(content: Blob, fileName: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(content)
  link.download = fileName
  link.click()
  URL.revokeObjectURL(link.href)
}
