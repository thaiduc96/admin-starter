import { Link, useMatchRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { isAllowed, useMe } from '@/app/auth'
import { config } from '@/app/config'
import { NAVIGATION } from '@/app/navigation'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar'

export function BrandMark({ className = 'size-8' }: { className?: string }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground ${className}`}
      aria-hidden
    >
      <svg
        viewBox="0 0 24 24"
        className="size-3/5"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 19 12 5l6 14M8.5 14h7" />
      </svg>
    </span>
  )
}

export function AppSidebar() {
  const { t } = useTranslation()
  const me = useMe()
  const matchRoute = useMatchRoute()
  const { setOpenMobile } = useSidebar()
  const groups = NAVIGATION.map((group) => ({
    ...group,
    items: group.items.filter((item) => isAllowed(me, item.anyOf)),
  })).filter((group) => group.items.length > 0)

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-14 justify-center">
        <Link
          to="/"
          className="flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <BrandMark />
          <span className="truncate font-semibold text-sidebar-accent-foreground group-data-[collapsible=icon]:hidden">
            {config.appName}
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label={t('nav.main')}>
          {groups.map((group) => (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel>{t(`nav.${group.label}`)}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map(({ label, to, icon: Icon }) => {
                    const isActive = Boolean(matchRoute({ to, fuzzy: to !== '/' }))
                    return (
                      <SidebarMenuItem key={to}>
                        <SidebarMenuButton asChild isActive={isActive} tooltip={t(`nav.${label}`)}>
                          <Link
                            to={to}
                            aria-current={isActive ? 'page' : undefined}
                            onClick={() => setOpenMobile(false)}
                          >
                            <Icon />
                            <span>{t(`nav.${label}`)}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    )
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>
      <SidebarRail aria-label={t('nav.resize')} title={t('nav.resize')} />
    </Sidebar>
  )
}
