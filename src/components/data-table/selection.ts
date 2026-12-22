import { useCallback, useState } from 'react'

/** The most ids the contract takes in one request. */
export const IDS_AT_ONCE = 100
const NOTHING: ReadonlySet<string> = new Set()

/** The rows ticked in a list. They stay ticked from one page to the next. */
export function useSelection() {
  const [ids, setIds] = useState(NOTHING)
  const forget = useCallback(
    (gone: readonly string[]) =>
      setIds((previous) => new Set([...previous].filter((id) => !gone.includes(id)))),
    [],
  )
  return { ids, setIds, forget }
}

/** `onDeleted` hears of each batch, so a failure halfway does not leave deleted rows selected. */
export async function deleteInBatches(
  ids: readonly string[],
  send: (batch: string[]) => Promise<{ deleted: number }>,
  onDeleted: (batch: string[]) => void,
): Promise<number> {
  let count = 0
  for (let start = 0; start < ids.length; start += IDS_AT_ONCE) {
    const batch = ids.slice(start, start + IDS_AT_ONCE)
    count += (await send(batch)).deleted
    onDeleted(batch)
  }
  return count
}
