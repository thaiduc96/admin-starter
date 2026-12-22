import { useEffect, useState } from 'react'

/** An address an <img> can show the content by; it is given back when the content is no longer on screen. */
export function useObjectUrl(content: Blob | null | undefined): string | undefined {
  const [address, setAddress] = useState<string>()
  useEffect(() => {
    if (!content) return
    const created = URL.createObjectURL(content)
    // oxlint-disable-next-line react/set-state-in-effect -- the address is a resource, given back below
    setAddress(created)
    return () => {
      URL.revokeObjectURL(created)
      setAddress(undefined)
    }
  }, [content])
  return address
}
