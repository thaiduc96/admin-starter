import { useEffect } from 'react'
import { config } from '@/app/config'

/** Names the browser tab after the page. */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} | ${config.appName}`
  }, [title])
}
