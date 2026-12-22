import { useQuery, type QueryKey } from '@tanstack/react-query'
import { useCloseOnError } from './use-close-on-error'

interface OpenRecordOptions<Row> {
  /** From the address; undefined when nothing is open. */
  id: string | undefined
  /** The rows of the list on screen, which usually hold the record already. */
  listed: Row[] | undefined
  queryKey: QueryKey
  read: (id: string) => Promise<Row>
  onClose: () => void
}

/** The record whose details the address names: from the list on screen, or else from the server. */
export function useOpenRecord<Row extends { id: string }>({
  id,
  listed,
  queryKey,
  read,
  onClose,
}: OpenRecordOptions<Row>): Row | undefined {
  const fromList = listed?.find((row) => row.id === id)
  const { data, error } = useQuery({
    queryKey: [...queryKey, id],
    enabled: id !== undefined && listed !== undefined && !fromList,
    queryFn: () => read(id ?? ''),
  })
  useCloseOnError(error, onClose)
  return id === undefined ? undefined : (fromList ?? data)
}
