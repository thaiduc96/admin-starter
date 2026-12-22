import { useQuery } from '@tanstack/react-query'
import { Outlet, useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { MeContext, meQuery } from '@/app/auth'
import { useTheme } from '@/app/theme'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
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

export function AppLayout() {
  const { t } = useTranslation()
  const { data: me } = useQuery(meQuery)
  const { setAccent } = useTheme()
  const router = useRouter()
  const accent = me?.accent_color

  // The account's colour wins over what this browser remembers of somebody else.
  useEffect(() => {
    if (accent !== undefined) setAccent(accent)
  }, [accent, setAccent])

  // Signed out, or the session ended: the route's own check then sends the user to the login page.
  const isGuest = !me
  useEffect(() => {
    if (isGuest) void router.invalidate()
  }, [isGuest, router])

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
      </SidebarProvider>
    </MeContext>
  )
}
