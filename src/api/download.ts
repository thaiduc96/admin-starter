/** Safari cancels a download whose address is revoked right after the click. */
const KEEP_ADDRESS_MS = 60_000

export function saveAs(content: Blob, fileName: string) {
  const address = URL.createObjectURL(content)
  const link = document.createElement('a')
  link.href = address
  link.download = fileName
  link.click()
  setTimeout(() => URL.revokeObjectURL(address), KEEP_ADDRESS_MS)
}

function decoded(name: string): string | undefined {
  try {
    return decodeURIComponent(name)
  } catch {
    return undefined
  }
}

/** The name in a Content-Disposition header: the UTF-8 one (`filename*`) before the ASCII one. */
function fileNameIn(disposition: string | null): string | undefined {
  if (!disposition) return undefined
  const [, encoded] = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(disposition) ?? []
  const [, quoted, plain] = /filename\s*=\s*(?:"((?:[^"\\]|\\.)*)"|([^;]+))/i.exec(disposition) ?? []
  return (encoded && decoded(encoded.trim())) || quoted?.replace(/\\(.)/g, '$1') || plain?.trim() || undefined
}

/** Saves a file fetched through the API client, so a refusal shows its message instead of an error page. */
export async function download(
  request: Promise<{ data?: unknown; response: Response }>,
  fallbackName: string,
) {
  const { data, response } = await request
  // The client gives no body for an empty file.
  const content = (data as Blob | undefined) ?? new Blob()
  saveAs(content, fileNameIn(response.headers.get('Content-Disposition')) ?? fallbackName)
}
