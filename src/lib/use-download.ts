import { useMutation } from '@tanstack/react-query'
import { download } from '@/api/download'

interface Download {
  /** A call of the API client with `parseAs: 'blob'`. */
  request: () => Promise<{ data?: unknown; response: Response }>
  /** For an answer that does not name its file. */
  fallbackName: string
}

/** Saves a file of the API. A refusal shows as a toast, like that of any other mutation. */
export const useDownload = () =>
  useMutation({
    mutationFn: ({ request, fallbackName }: Download) => download(request(), fallbackName),
  })
