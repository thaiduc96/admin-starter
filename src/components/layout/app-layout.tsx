import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Outlet, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { MeContext } from '@/app/auth'
import { ME_KEY, meQuery } from '@/app/session'
import { useTheme } from '@/app/theme'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { SessionDialog } from '@/features/auth/session-dialog'
import { AppBreadcrumb } from './app-breadcrumb'
import { AppSidebar } from './app-sidebar'
import { CommandMenu } from './command-menu'
import { NotificationBell } from './notification-bell'
import { UserMenu } from './user-menu'

const WIDE_SCREEN = '(min-width: 1024px)'

/** As the user left it; at first folded on a tablet, where it would take a third of the page. */
const isSidebarOpen = () =>
  document.cookie.includes('sidebar_state=')
    ? document.cookie.includes('sidebar_state=true')
    : window.matchMedia(WIDE_SCREEN).matches

/**
 * Asks who is signed in on every return to this window, since another one may have signed in as somebody
 * else. TanStack Query would ask only when its answer is old, and not after a window beside this one.
 */
function useAskWhoIsSignedIn() {
  const queryClient = useQueryClient()
  useEffect(() => {
    const ask = () => {
      if (document.visibilityState === 'visible')
        void queryClient.refetchQueries({ queryKey: ME_KEY }, { cancelRefetch: false })
    }
    document.addEventListener('visibilitychange', ask)
    window.addEventListener('focus', ask)
    return () => {
      document.removeEventListener('visibilitychange', ask)
      window.removeEventListener('focus', ask)
    }
  }, [queryClient])
}

/**
 * The account the pages below are for. Without one, after signing out, it leaves for the login page. When
 * somebody else has signed in, it takes the pages off the screen and begins again at the start page.
 */
function useAccountOfPages() {
  useAskWhoIsSignedIn()
  const { data: me } = useQuery(meQuery)
  const navigate = useNavigate()
  const id = me?.id
  const [shownId, setShownId] = useState(id)

  useEffect(() => {
    if (id === shownId && id !== undefined) return
    toast.dismiss()
    // The pages are gone by now, so none of their forms asks about unsaved input.
    void navigate({ to: id === undefined ? '/login' : '/', replace: true }).then(() => setShownId(id))
  }, [id, shownId, navigate])

  return id === shownId ? me : undefined
}

export function AppLayout() {
  const { t } = useTranslation()
  const me = useAccountOfPages()
  const { setAccent } = useTheme()
  const accent = me?.accent_color

  // The account's colour wins over what this browser remembers of somebody else.
  useEffect(() => {
    if (accent !== undefined) setAccent(accent)
  }, [accent, setAccent])

  if (!me) return null

  return (
    <MeContext value={me}>
      <SidebarProvider defaultOpen={isSidebarOpen()}>
        <a
          href="#content"
          className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
        >
          {t('nav.skipToContent')}
        </a>
        <AppSidebar />
        <SidebarInset className="min-w-0">
          <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-card px-4 print:hidden">
            <SidebarTrigger aria-label={t('common.openMenu')} />
            <AppBreadcrumb />
            <div className="ml-auto flex items-center gap-1.5">
              <CommandMenu />
              <NotificationBell />
              <UserMenu />
            </div>
          </header>
          <div
            id="content"
            tabIndex={-1}
            className="mx-auto w-full max-w-[1600px] space-y-5 p-4 outline-none md:p-6 print:p-0"
          >
            <Outlet />
          </div>
        </SidebarInset>
        {me.hasEnded && <SessionDialog email={me.email} />}
      </SidebarProvider>
    </MeContext>
  )
}
